import * as THREE from 'three';
import { createCloudTexture, createTriToneMaterial } from './materials';
import { getPalette, sampleChapterPalette } from './palette';
import { FLOOR_TEMPLATES, type AABB } from './templates';
import {
  pickNextFloorPlacement,
  planFloorClimbRoute,
  pruneDetourWhenBridgeConnected,
  transformBox,
  transformPoint,
  type ClimbWaypoint,
  type FloorPlacement,
} from './tower';
import type { LandmarkConfig, ThemeMode, Vec3 } from './types';

export interface WorldHeroCallbacks {
  onLandmarkChange?: (landmark: LandmarkConfig | null) => void;
  onLandmarkPosition?: (screenPos: { x: number; y: number } | null) => void;
  onBridgeToggle?: (spun: boolean) => void;
}

export interface WorldHeroOptions {
  container: HTMLElement;
  landmarks: LandmarkConfig[];
  initialTheme: ThemeMode;
  reducedMotion: boolean;
  callbacks?: WorldHeroCallbacks;
}

interface FloorInstance {
  floorIndex: number;
  placement: FloorPlacement;
  worldBoxes: AABB[];
  landmarkId: string;
  group: THREE.Group;
  landmarkMesh: THREE.Mesh;
  landmarkRing: THREE.Mesh;
  landmarkAnchor: THREE.Vector3;
  wheelPivot?: THREE.Group;
  wheelHitbox?: THREE.Mesh;
  bridgePivot?: THREE.Group;
  bridgeWorldAnchor?: Vec3;
  bridgeConnected: boolean;
  bridgeAnimProgress: number;
  disposables: Array<{ dispose(): void }>;
}

interface CloudItem {
  sprite: THREE.Sprite;
  baseX: number;
  relY: number;
  baseZ: number;
  speed: number;
  driftRange: number;
  phase: number;
}

function lerpChapterColorUniform(
  target: THREE.Color,
  dayFromHex: string,
  dayToHex: string,
  dayMix: number,
  nightFromHex: string,
  nightToHex: string,
  nightChapterMix: number,
  nightMix: number,
  scratchDay: THREE.Color,
  scratchNight: THREE.Color,
  scratchAux: THREE.Color
): void {
  scratchDay.set(dayFromHex);
  if (dayMix > 0.001) {
    scratchAux.set(dayToHex);
    scratchDay.lerp(scratchAux, dayMix);
  }
  scratchNight.set(nightFromHex);
  if (nightChapterMix > 0.001) {
    scratchAux.set(nightToHex);
    scratchNight.lerp(scratchAux, nightChapterMix);
  }
  target.copy(scratchDay).lerp(scratchNight, nightMix);
}

export class WorldHeroController {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly landmarkMap: Map<string, LandmarkConfig>;
  private readonly landmarkOrder: string[];
  private readonly callbacks: WorldHeroCallbacks;

  private readonly stoneMat: THREE.ShaderMaterial;
  private readonly accentMat: THREE.ShaderMaterial;
  private readonly windowMat: THREE.MeshBasicMaterial;
  private readonly cloudMat: THREE.SpriteMaterial;
  private readonly plateMat: THREE.MeshBasicMaterial;
  private readonly plateRingMat: THREE.MeshBasicMaterial;
  private readonly sharedDisposables: Array<{ dispose(): void }> = [];

  private readonly travelerRoot = new THREE.Group();
  private readonly travelerBody = new THREE.Group();
  private readonly leftLeg: THREE.Mesh;
  private readonly rightLeg: THREE.Mesh;
  private readonly rippleMesh: THREE.Mesh;
  private rippleLife = 0;

  private readonly floors = new Map<number, FloorInstance>();
  private readonly clouds: CloudItem[] = [];
  private readonly recentTemplateIndices: number[] = [];
  private highestFloorSpawned = -1;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2(-99, -99);
  private readonly scratchDay = new THREE.Color();
  private readonly scratchNight = new THREE.Color();
  private readonly scratchAux = new THREE.Color();
  private readonly scratchProj = new THREE.Vector3();
  private readonly heroHost: HTMLElement | null;
  private lastPaletteSyncAlt = -999;
  private lastPaletteSyncNight = -1;

  private rafId = 0;
  private lastTimestamp = 0;
  private elapsed = 0;
  private disposed = false;

  private visibleInViewport = true;
  private documentVisible =
    typeof document === 'undefined' ? true : document.visibilityState === 'visible';
  private userPaused: boolean;
  private viewportWidth = 300;
  private viewportHeight = 300;

  private targetNightMix: number;
  private currentNightMix: number;

  // Endless climbing state
  private climbQueue: ClimbWaypoint[] = [];
  private plannedUpToFloor = -1;
  private segmentFrom: Vec3 = { x: -1.25, y: 0, z: 1.75 };
  private segmentTo: Vec3 = { x: -1.25, y: 0, z: 1.75 };
  private segmentProgress = 1;
  private segmentDuration = 0.001;
  private travelerYaw = 0;
  private walkStepPhase = 0;
  private pauseTimer = 0;
  private pauseKind: 'cliff' | 'bridge' | null = null;
  private cameraFocusY = 1.4;

  private wheelSpinVelocity = 0;
  private wheelToggleState = false;
  private activeLandmarkId: string | null = null;
  private activeLandmarkFloor: number | null = null;
  private hoveredLandmarkId: string | null = null;
  private hoveredBridgeFloor: number | null = null;
  private cardHoldTimer = 0;

  private panTargetX = 0;
  private panTargetY = 0;
  private panX = 0;
  private panY = 0;

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;

  constructor(options: WorldHeroOptions) {
    this.container = options.container;
    this.heroHost = options.container.closest('.world-game-hero') as HTMLElement | null;
    this.callbacks = options.callbacks ?? {};
    this.userPaused = options.reducedMotion;
    this.targetNightMix = options.initialTheme === 'dark' ? 1 : 0;
    this.currentNightMix = this.targetNightMix;

    this.landmarkMap = new Map(options.landmarks.map((item) => [item.id, item]));
    this.landmarkOrder = options.landmarks.map((item) => item.id);

    const compact = window.innerWidth < 768;
    const width = Math.max(this.container.clientWidth, 300);
    const height = Math.max(this.container.clientHeight, 300);
    this.viewportWidth = width;
    this.viewportHeight = height;
    const portrait = height > width;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const maxDpr = compact ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    const canvas = this.renderer.domElement;
    canvas.className = 'world-hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();

    const aspect = width / height;
    const frustum = this.computeFrustum(width, height, compact);
    this.camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      90
    );

    const palette = getPalette(options.initialTheme);
    this.stoneMat = createTriToneMaterial(
      palette.stoneTop,
      palette.stoneLight,
      palette.stoneShadow,
      palette.stoneDeep,
      palette.skyTop,
      palette.skyBottom
    );
    this.accentMat = createTriToneMaterial(
      palette.accentTop,
      palette.accentLight,
      palette.accentShadow,
      palette.stoneDeep,
      palette.skyTop,
      palette.skyBottom
    );
    this.windowMat = new THREE.MeshBasicMaterial({ color: palette.windowColor });
    this.plateMat = new THREE.MeshBasicMaterial({ color: palette.plateBase });
    this.plateRingMat = new THREE.MeshBasicMaterial({
      color: palette.plateGlow,
      transparent: true,
      opacity: 0.72,
    });
    const cloudTex = createCloudTexture();
    this.cloudMat = new THREE.SpriteMaterial({
      map: cloudTex ?? undefined,
      color: palette.cloud,
      transparent: true,
      opacity: palette.cloudOpacity,
      depthWrite: false,
    });
    this.sharedDisposables.push(
      this.stoneMat,
      this.accentMat,
      this.windowMat,
      this.plateMat,
      this.plateRingMat,
      this.cloudMat
    );
    if (cloudTex) this.sharedDisposables.push(cloudTex);

    // Build minimalist white traveler
    const bodyMat = new THREE.MeshBasicMaterial({ color: palette.travelerBody });
    const headMat = new THREE.MeshBasicMaterial({ color: palette.travelerHead });
    const dressGeo = new THREE.ConeGeometry(0.18, 0.44, 12);
    const headGeo = new THREE.SphereGeometry(0.09, 12, 10);
    const hatGeo = new THREE.ConeGeometry(0.11, 0.34, 12);
    const legGeo = new THREE.CylinderGeometry(0.022, 0.018, 0.22, 6);
    this.sharedDisposables.push(bodyMat, headMat, dressGeo, headGeo, hatGeo, legGeo);

    const dress = new THREE.Mesh(dressGeo, bodyMat);
    dress.position.y = 0.38;
    this.travelerBody.add(dress);

    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 0.62;
    this.travelerBody.add(head);

    const hat = new THREE.Mesh(hatGeo, bodyMat);
    hat.position.set(0, 0.78, -0.02);
    hat.rotation.x = -0.18;
    this.travelerBody.add(hat);

    this.leftLeg = new THREE.Mesh(legGeo, bodyMat);
    this.leftLeg.position.set(-0.055, 0.11, 0);
    this.travelerBody.add(this.leftLeg);

    this.rightLeg = new THREE.Mesh(legGeo, bodyMat);
    this.rightLeg.position.set(0.055, 0.11, 0);
    this.travelerBody.add(this.rightLeg);

    this.travelerRoot.add(this.travelerBody);
    this.scene.add(this.travelerRoot);

    // Tap ripple ring
    const rippleGeo = new THREE.RingGeometry(0.18, 0.28, 24);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.sharedDisposables.push(rippleGeo, rippleMat);
    this.rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
    this.rippleMesh.rotation.x = -Math.PI / 2;
    this.rippleMesh.visible = false;
    this.scene.add(this.rippleMesh);

    // Layered sky clouds that recycle vertically as the camera ascends
    const cloudSpecs: Array<[number, number, number, number, number]> = [
      [-7.4, 4.2, -6.0, 6.2, 0.13],
      [2.6, 5.6, -7.2, 7.2, 0.1],
      [7.8, 2.0, -5.0, 5.8, 0.12],
      [-5.8, -1.2, -5.4, 5.6, 0.09],
      [6.2, -2.8, -4.4, 5.2, 0.11],
      [-2.8, -4.6, 3.0, 6.4, 0.08],
      [3.4, -5.0, 3.6, 6.8, 0.08],
    ];
    const cloudCount = compact ? 4 : cloudSpecs.length;
    for (let i = 0; i < cloudCount; i += 1) {
      const [cx, relY, cz, scale, speed] = cloudSpecs[i];
      const sprite = new THREE.Sprite(this.cloudMat);
      sprite.position.set(cx, relY, cz);
      sprite.scale.set(scale * 1.55, scale * 0.85, 1);
      this.scene.add(sprite);
      this.clouds.push({
        sprite,
        baseX: cx,
        relY,
        baseZ: cz,
        speed,
        driftRange: 1.4,
        phase: i * 1.35,
      });
    }

    // Spawn initial vertical stack of Monument Valley floors (Floor 0, 1, 2, 3)
    this.ensureFloorsAround(0);
    this.planNextFloorRoute();
    this.planNextFloorRoute();

    const firstWp = this.climbQueue.shift()!;
    this.segmentFrom = { ...firstWp.pos };
    this.segmentTo = { ...firstWp.pos };
    this.travelerRoot.position.set(firstWp.pos.x, firstWp.pos.y, firstWp.pos.z);
    this.cameraFocusY = firstWp.pos.y + 1.5;
    this.advanceNextSegment();

    this.updateCameraTransform(0, 0);
    this.applyThemeMix(this.currentNightMix);
    this.bindEvents();
    this.renderFrame();
    this.syncLoopState();
  }

  public setTheme(mode: ThemeMode): void {
    this.targetNightMix = mode === 'dark' ? 1 : 0;
    if (this.isPaused()) {
      this.currentNightMix = this.targetNightMix;
      this.applyThemeMix(this.currentNightMix);
      this.renderFrame();
    }
  }

  public setUserPaused(paused: boolean): void {
    this.userPaused = paused;
    this.syncLoopState();
  }

  public toggleBridge(targetFloorIndex?: number): void {
    this.wheelToggleState = !this.wheelToggleState;
    this.wheelSpinVelocity = 8.5;
    this.callbacks.onBridgeToggle?.(this.wheelToggleState);

    // Connect & lock the clicked floor's drawbridge (or all active unconnected drawbridges via keyboard R)
    let connectedAny = false;
    if (targetFloorIndex !== undefined) {
      connectedAny = this.connectFloorBridge(targetFloorIndex);
    } else {
      for (const floor of this.floors.values()) {
        if (this.connectFloorBridge(floor.floorIndex)) {
          connectedAny = true;
        }
      }
    }

    if (this.isPaused()) {
      for (const floor of this.floors.values()) {
        if (floor.wheelPivot) {
          floor.wheelPivot.rotation.z += Math.PI / 2;
        }
        if (floor.bridgePivot && floor.bridgeConnected) {
          floor.bridgeAnimProgress = 1;
          floor.bridgePivot.rotation.z = 0;
        }
      }
      this.renderFrame();
    } else if (connectedAny && this.pauseKind === 'bridge') {
      // If traveler was already waiting at the gap, let them cross smoothly once the bridge lowers
      this.pauseTimer = Math.min(this.pauseTimer, 0.55);
    }
  }

  public walkToLandmark(landmarkId: string): void {
    this.activeLandmarkId = landmarkId;
    this.cardHoldTimer = 5.0;
    // Find the closest currently spawned floor that carries this landmark
    let bestFloor: FloorInstance | null = null;
    let bestDist = Infinity;
    const ty = this.travelerRoot.position.y;
    for (const floor of this.floors.values()) {
      if (floor.landmarkId === landmarkId) {
        const d = Math.abs(floor.landmarkAnchor.y - ty);
        if (d < bestDist) {
          bestDist = d;
          bestFloor = floor;
        }
      }
    }

    const config = this.landmarkMap.get(landmarkId) ?? null;
    this.callbacks.onLandmarkChange?.(config);
    if (bestFloor) {
      this.activeLandmarkFloor = bestFloor.floorIndex;
      this.triggerRipple({
        x: bestFloor.landmarkAnchor.x,
        y: bestFloor.landmarkAnchor.y - 0.5,
        z: bestFloor.landmarkAnchor.z,
      });
      this.callbacks.onLandmarkPosition?.(this.projectAnchor(bestFloor.landmarkAnchor));
    } else if (config) {
      this.activeLandmarkFloor = null;
      this.callbacks.onLandmarkPosition?.({
        x: this.container.clientWidth * 0.52,
        y: this.container.clientHeight * 0.42,
      });
    }
  }

  public stepLandmark(delta: number): void {
    if (this.landmarkOrder.length === 0) return;
    const len = this.landmarkOrder.length;
    const nextIdx =
      this.activeLandmarkId === null
        ? delta >= 0
          ? 0
          : len - 1
        : (this.landmarkOrder.indexOf(this.activeLandmarkId) + delta + len) % len;
    this.walkToLandmark(this.landmarkOrder[nextIdx]);
  }

  public getActiveLandmark(): LandmarkConfig | null {
    return this.activeLandmarkId ? this.landmarkMap.get(this.activeLandmarkId) ?? null : null;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    canvas.removeEventListener('click', this.handleClick);
    for (const floor of this.floors.values()) {
      this.disposeFloor(floor);
    }
    this.floors.clear();
    for (const item of this.sharedDisposables) {
      item.dispose();
    }
    this.renderer.dispose();
    canvas.remove();
    if (this.heroHost) {
      this.heroHost.style.removeProperty('--w-sky-top');
      this.heroHost.style.removeProperty('--w-sky-mid');
      this.heroHost.style.removeProperty('--w-sky-bottom');
    }
  }

  private spawnFloor(floorIndex: number): void {
    if (this.floors.has(floorIndex)) return;
    const prevPlacement =
      floorIndex === 0 ? null : (this.floors.get(floorIndex - 1)?.placement ?? null);
    if (floorIndex > 0 && !prevPlacement) {
      throw new Error(`Cannot spawn floor ${floorIndex} before floor ${floorIndex - 1}`);
    }
    const recentWorldBoxes: AABB[] = [];
    for (let prevIdx = Math.max(0, floorIndex - 2); prevIdx < floorIndex; prevIdx += 1) {
      const prevFloor = this.floors.get(prevIdx);
      if (prevFloor) recentWorldBoxes.push(...prevFloor.worldBoxes);
    }

    const placement = pickNextFloorPlacement(
      FLOOR_TEMPLATES,
      floorIndex,
      prevPlacement,
      this.recentTemplateIndices,
      recentWorldBoxes
    );
    this.recentTemplateIndices.push(placement.templateIndex);
    if (this.recentTemplateIndices.length > 2) {
      this.recentTemplateIndices.shift();
    }

    const template = FLOOR_TEMPLATES[placement.templateIndex];
    const landmarkId =
      this.landmarkOrder[floorIndex % Math.max(this.landmarkOrder.length, 1)] ?? 'archives';

    const group = new THREE.Group();
    group.position.set(placement.anchorPos.x, placement.anchorPos.y, placement.anchorPos.z);
    group.rotation.y = placement.quarterTurns * (Math.PI / 2);

    const floorDisposables: Array<{ dispose(): void }> = [];
    const built = template.buildGeometry(
      group,
      { stoneMat: this.stoneMat, accentMat: this.accentMat, windowMat: this.windowMat },
      floorDisposables,
      floorIndex === 0
    );
    const worldBoxes = built.boxes.map((b) =>
      transformBox(b, placement.anchorPos, placement.quarterTurns)
    );

    // Place glowing landmark plate on this floor's landmark node
    const lmNode = template.nodes.find((n) => n.isLandmark) ?? template.nodes[0];
    const baseGeo = new THREE.BoxGeometry(0.62, 0.07, 0.62);
    const ringGeo = new THREE.RingGeometry(0.36, 0.48, 4);
    floorDisposables.push(baseGeo, ringGeo);

    const landmarkMesh = new THREE.Mesh(baseGeo, this.plateMat);
    landmarkMesh.position.set(lmNode.pos.x, lmNode.pos.y + 0.035, lmNode.pos.z);
    landmarkMesh.userData = { landmarkId };
    group.add(landmarkMesh);

    const landmarkRing = new THREE.Mesh(ringGeo, this.plateRingMat);
    landmarkRing.rotation.x = -Math.PI / 2;
    landmarkRing.rotation.z = Math.PI / 4;
    landmarkRing.position.set(lmNode.pos.x, lmNode.pos.y + 0.08, lmNode.pos.z);
    landmarkRing.userData = { landmarkId };
    group.add(landmarkRing);

    const worldLm = transformPoint(lmNode.pos, placement.anchorPos, placement.quarterTurns);
    const landmarkAnchor = new THREE.Vector3(worldLm.x, worldLm.y + 0.55, worldLm.z);
    const bridgeWorldAnchor = built.bridgeAnchor
      ? transformPoint(built.bridgeAnchor, placement.anchorPos, placement.quarterTurns)
      : undefined;
    if (built.wheelHitbox) {
      built.wheelHitbox.userData.floorIndex = floorIndex;
    }
    if (built.bridgePivot) {
      // Drawbridge starts raised into open air until the traveler or visitor triggers it
      built.bridgePivot.rotation.z = -Math.PI * 0.44;
      for (const child of built.bridgePivot.children) {
        child.userData.floorIndex = floorIndex;
      }
    }

    this.scene.add(group);
    this.floors.set(floorIndex, {
      floorIndex,
      placement,
      worldBoxes,
      landmarkId,
      group,
      landmarkMesh,
      landmarkRing,
      landmarkAnchor,
      wheelPivot: built.wheelPivot,
      wheelHitbox: built.wheelHitbox,
      bridgePivot: built.bridgePivot,
      bridgeWorldAnchor,
      bridgeConnected: !built.bridgePivot,
      bridgeAnimProgress: built.bridgePivot ? 0 : 1,
      disposables: floorDisposables,
    });
    this.highestFloorSpawned = Math.max(this.highestFloorSpawned, floorIndex);
  }

  private disposeFloor(floor: FloorInstance): void {
    this.scene.remove(floor.group);
    for (const item of floor.disposables) {
      item.dispose();
    }
  }

  private ensureFloorsAround(currentFloor: number): void {
    // Keep 3 floors below (safe for portrait frustum 13.8) and 3 floors above
    const minFloor = Math.max(0, currentFloor - 3);
    const maxFloor = currentFloor + 3;
    for (let f = Math.max(0, this.highestFloorSpawned + 1); f <= maxFloor; f += 1) {
      this.spawnFloor(f);
    }
    // Recycle old floors far below so memory stays flat forever
    for (const [idx, floor] of this.floors.entries()) {
      if (idx < minFloor) {
        this.disposeFloor(floor);
        this.floors.delete(idx);
      }
    }
  }

  private planNextFloorRoute(): void {
    const nextFloor = this.plannedUpToFloor + 1;
    this.ensureFloorsAround(nextFloor);
    const floor = this.floors.get(nextFloor);
    if (!floor) return;
    const template = FLOOR_TEMPLATES[floor.placement.templateIndex];
    const waypoints = planFloorClimbRoute(
      template,
      floor.placement,
      Math.random,
      false,
      floor.bridgeConnected
    );
    this.climbQueue.push(...waypoints);
    this.plannedUpToFloor = nextFloor;
  }

  private advanceNextSegment(): void {
    if (this.climbQueue.length < 3) {
      this.planNextFloorRoute();
    }
    const nextWp = this.climbQueue[0];
    if (!nextWp) return;

    const curPos = this.travelerRoot.position;
    this.segmentFrom = { x: curPos.x, y: curPos.y, z: curPos.z };
    this.segmentTo = { ...nextWp.pos };
    const dist = Math.hypot(
      nextWp.pos.x - curPos.x,
      nextWp.pos.y - curPos.y,
      nextWp.pos.z - curPos.z
    );
    this.segmentDuration = Math.max(dist / 1.85, 0.16);
    this.segmentProgress = 0;
    if (dist > 0.01) {
      this.travelerYaw = Math.atan2(nextWp.pos.x - curPos.x, nextWp.pos.z - curPos.z);
    }
  }

  private triggerRipple(pos: Vec3): void {
    this.rippleMesh.position.set(pos.x, pos.y + 0.1, pos.z);
    this.rippleMesh.scale.setScalar(0.5);
    this.rippleMesh.visible = true;
    this.rippleLife = 1.0;
  }

  private updateCameraTransform(offsetX: number, offsetY: number): void {
    const tx = offsetX * 0.65;
    const ty = this.cameraFocusY + offsetY * 0.65;
    const tz = -offsetX * 0.65;
    const dist = 16;
    this.camera.position.set(tx + dist, ty + dist * 0.82, tz + dist);
    this.camera.lookAt(tx, ty, tz);
    this.stoneMat.uniforms.uCameraFocusY.value = ty;
    this.accentMat.uniforms.uCameraFocusY.value = ty;
  }

  private isPaused(): boolean {
    return this.disposed || !this.visibleInViewport || !this.documentVisible || this.userPaused;
  }

  private syncLoopState(): void {
    if (this.isPaused()) {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      return;
    }
    if (!this.rafId) {
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    canvas.addEventListener('click', this.handleClick);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          this.visibleInViewport = entry ? entry.isIntersecting : true;
          this.syncLoopState();
        },
        { threshold: 0.05 }
      );
      this.intersectionObserver.observe(this.container);
    }
  }

  private readonly handleVisibilityChange = (): void => {
    this.documentVisible = document.visibilityState === 'visible';
    this.syncLoopState();
  };

  private computeFrustum(width: number, height: number, compact: boolean): number {
    const aspect = width / height;
    const portrait = height > width;
    if (portrait) {
      // Scale frustum inversely with narrow aspect so the horizontal climb envelope fits inside mobile screens
      return Math.min(19.0, Math.max(15.2, 8.8 / Math.max(aspect, 0.42)));
    }
    return compact ? 12.2 : 11.2;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 300);
    const height = Math.max(this.container.clientHeight, 300);
    this.viewportWidth = width;
    this.viewportHeight = height;
    const compact = window.innerWidth < 768;
    const frustum = this.computeFrustum(width, height, compact);
    const aspect = width / height;

    this.camera.left = (-frustum * aspect) / 2;
    this.camera.right = (frustum * aspect) / 2;
    this.camera.top = frustum / 2;
    this.camera.bottom = -frustum / 2;
    this.camera.updateProjectionMatrix();

    const maxDpr = compact ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(width, height, false);
    this.renderFrame();
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointer.set(nx, ny);
    this.panTargetX = nx * 0.32;
    this.panTargetY = ny * 0.22;
    this.updateHoverState();
  };

  private readonly handlePointerLeave = (): void => {
    this.pointer.set(-99, -99);
    this.panTargetX = 0;
    this.panTargetY = 0;
    this.hoveredBridgeFloor = null;
    this.hoveredLandmarkId = null;
    this.renderer.domElement.style.cursor = 'default';
  };

  private readonly handleClick = (): void => {
    this.updateHoverState();
    if (this.hoveredBridgeFloor !== null) {
      this.toggleBridge(this.hoveredBridgeFloor);
      return;
    }
    if (this.hoveredLandmarkId) {
      this.walkToLandmark(this.hoveredLandmarkId);
    }
  };

  private updateHoverState(): void {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets: THREE.Object3D[] = [];
    for (const floor of this.floors.values()) {
      targets.push(floor.landmarkMesh, floor.landmarkRing);
      if (floor.wheelHitbox) targets.push(floor.wheelHitbox);
      if (floor.bridgePivot && !floor.bridgeConnected) targets.push(...floor.bridgePivot.children);
    }
    const hits = this.raycaster.intersectObjects(targets, false);

    let nextBridgeFloor: number | null = null;
    let nextLandmark: string | null = null;
    for (const hit of hits) {
      if (
        (hit.object.userData?.isWheel || hit.object.userData?.isDrawbridge) &&
        typeof hit.object.userData?.floorIndex === 'number'
      ) {
        nextBridgeFloor = hit.object.userData.floorIndex;
        break;
      }
      if (typeof hit.object.userData?.landmarkId === 'string') {
        nextLandmark = hit.object.userData.landmarkId;
        break;
      }
    }

    this.hoveredBridgeFloor = nextBridgeFloor;
    this.hoveredLandmarkId = nextLandmark;
    this.renderer.domElement.style.cursor = nextBridgeFloor !== null || nextLandmark ? 'pointer' : 'default';
  }

  private projectAnchor(anchor: THREE.Vector3): { x: number; y: number } {
    this.scratchProj.copy(anchor).project(this.camera);
    return {
      x: (this.scratchProj.x * 0.5 + 0.5) * this.viewportWidth,
      y: (-this.scratchProj.y * 0.5 + 0.5) * this.viewportHeight,
    };
  }

  private readonly tick = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(Math.max((now - this.lastTimestamp) / 1000, 0), 0.05);
    this.lastTimestamp = now;
    this.elapsed += dt;

    // Smooth day/night & altitude chapter palette transition
    const themeChanging = Math.abs(this.targetNightMix - this.currentNightMix) > 0.001;
    if (themeChanging) {
      this.currentNightMix += (this.targetNightMix - this.currentNightMix) * Math.min(dt * 4.5, 1);
    }
    if (
      themeChanging ||
      Math.abs(this.cameraFocusY - this.lastPaletteSyncAlt) > 0.18 ||
      Math.abs(this.currentNightMix - this.lastPaletteSyncNight) > 0.002
    ) {
      this.applyThemeMix(this.currentNightMix);
    }

    // Spin mechanism wheels smoothly & lower any triggered drawbridges with crisp easeOutBack
    if (this.wheelSpinVelocity > 0.01) {
      for (const floor of this.floors.values()) {
        if (floor.wheelPivot) {
          floor.wheelPivot.rotation.z += this.wheelSpinVelocity * dt;
        }
      }
      this.wheelSpinVelocity *= Math.max(0, 1 - dt * 3.2);
    }
    for (const floor of this.floors.values()) {
      if (floor.bridgePivot && floor.bridgeConnected && floor.bridgeAnimProgress < 1) {
        floor.bridgeAnimProgress = Math.min(1, floor.bridgeAnimProgress + dt * 1.45);
        const t = floor.bridgeAnimProgress;
        const c1 = 1.70158;
        const c3 = c1 + 1;
        const eased = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
        floor.bridgePivot.rotation.z = -Math.PI * 0.44 * (1 - eased);
      }
    }

    // Update curious endlessly climbing traveler
    this.updateTraveler(dt);

    // Camera smoothly tracks the active landmark floor when inspecting, otherwise tracks the climbing traveler
    const activeFloor =
      this.cardHoldTimer > 0 && this.activeLandmarkFloor !== null
        ? this.floors.get(this.activeLandmarkFloor)
        : null;
    const desiredFocusY = activeFloor
      ? activeFloor.landmarkAnchor.y - 0.35
      : this.travelerRoot.position.y + 1.15;
    this.cameraFocusY += (desiredFocusY - this.cameraFocusY) * Math.min(dt * 3.0, 1);

    this.panX += (this.panTargetX - this.panX) * Math.min(dt * 3.0, 1);
    this.panY += (this.panTargetY - this.panY) * Math.min(dt * 3.0, 1);
    this.updateCameraTransform(this.panX, this.panY + Math.sin(this.elapsed * 0.45) * 0.1);

    // Recycle clouds vertically around cameraFocusY (period 26 stays outside tilted portrait frustum + sprite radius)
    for (const cloud of this.clouds) {
      const drift = Math.sin(this.elapsed * cloud.speed + cloud.phase) * cloud.driftRange;
      cloud.sprite.position.x = cloud.baseX + drift;
      const parallaxY = ((cloud.relY - this.cameraFocusY * 0.35) % 26 + 26) % 26 - 12.5;
      cloud.sprite.position.y = this.cameraFocusY + parallaxY;
    }

    // Ripple animation
    if (this.rippleLife > 0) {
      this.rippleLife = Math.max(0, this.rippleLife - dt * 1.9);
      const scale = 0.5 + (1 - this.rippleLife) * 2.6;
      this.rippleMesh.scale.setScalar(scale);
      (this.rippleMesh.material as THREE.MeshBasicMaterial).opacity = this.rippleLife * 0.75;
      if (this.rippleLife === 0) this.rippleMesh.visible = false;
    }

    // Update only card transform while anchored floor is live; dismiss cleanly if floor is recycled or timer expires
    if (this.cardHoldTimer > 0) {
      this.cardHoldTimer = Math.max(0, this.cardHoldTimer - dt);
      const floor = this.activeLandmarkFloor !== null ? this.floors.get(this.activeLandmarkFloor) : null;
      if (this.cardHoldTimer === 0 || (this.activeLandmarkFloor !== null && !floor)) {
        this.cardHoldTimer = 0;
        this.activeLandmarkId = null;
        this.activeLandmarkFloor = null;
        this.callbacks.onLandmarkChange?.(null);
      } else if (floor) {
        this.callbacks.onLandmarkPosition?.(this.projectAnchor(floor.landmarkAnchor));
      }
    }

    // Gentle pulse on glowing landmark rings
    const pulse = 1 + Math.sin(this.elapsed * 2.6) * 0.08;
    for (const floor of this.floors.values()) {
      const boost = floor.landmarkId === this.hoveredLandmarkId || floor.landmarkId === this.activeLandmarkId ? 0.22 : 0;
      floor.landmarkRing.scale.setScalar(pulse + boost);
    }

    this.renderFrame();
    if (!this.isPaused()) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.rafId = 0;
    }
  };

  private connectFloorBridge(floorIndex: number): boolean {
    const floor = this.floors.get(floorIndex);
    if (!floor || floor.bridgeConnected || !floor.bridgePivot) return false;
    floor.bridgeConnected = true;
    this.wheelSpinVelocity = Math.max(this.wheelSpinVelocity, 8.5);
    if (floor.bridgeWorldAnchor) {
      this.triggerRipple(floor.bridgeWorldAnchor);
    }
    // Prune upcoming unstarted detour & wait on this floor so the traveler takes the newly connected shortcut!
    this.climbQueue = pruneDetourWhenBridgeConnected(this.climbQueue, floorIndex);
    return true;
  }

  private updateTraveler(dt: number): void {
    // Brief curious look-around at dead-end cliffs or waiting for drawbridge to swing into place
    if (this.pauseTimer > 0) {
      this.pauseTimer = Math.max(0, this.pauseTimer - dt);
      this.leftLeg.rotation.x *= 0.82;
      this.rightLeg.rotation.x *= 0.82;
      if (this.pauseKind === 'cliff') {
        // Curious peek left/right + gentle double-bob at the cliff edge before backtracking
        this.travelerBody.position.y = Math.abs(Math.sin(this.elapsed * 5.2)) * 0.032;
        this.travelerRoot.rotation.y = this.travelerYaw + Math.sin(this.elapsed * 4.4) * 0.55;
      } else {
        this.travelerBody.position.y = Math.sin(this.elapsed * 2.8) * 0.014;
        this.travelerRoot.rotation.y = this.travelerYaw;
      }
      if (this.pauseTimer === 0) {
        this.pauseKind = null;
      }
      return;
    }

    if (this.climbQueue.length === 0) {
      this.planNextFloorRoute();
      this.advanceNextSegment();
    }

    const nextWp = this.climbQueue[0];
    if (!nextWp) return;

    this.segmentProgress = Math.min(1, this.segmentProgress + dt / this.segmentDuration);
    const t = this.segmentProgress;
    this.travelerRoot.position.set(
      this.segmentFrom.x + (this.segmentTo.x - this.segmentFrom.x) * t,
      this.segmentFrom.y + (this.segmentTo.y - this.segmentFrom.y) * t,
      this.segmentFrom.z + (this.segmentTo.z - this.segmentFrom.z) * t
    );
    this.travelerRoot.rotation.y = this.travelerYaw;

    this.walkStepPhase += dt * 11.5;
    const swing = Math.sin(this.walkStepPhase) * 0.48;
    this.leftLeg.rotation.x = swing;
    this.rightLeg.rotation.x = -swing;
    this.travelerBody.position.y = Math.abs(Math.sin(this.walkStepPhase)) * 0.05;

    if (this.segmentProgress >= 1) {
      const arrived = this.climbQueue.shift()!;
      this.ensureFloorsAround(arrived.floorIndex);
      if (arrived.triggersBridge) {
        const floor = this.floors.get(arrived.floorIndex);
        if (floor && !floor.bridgeConnected) {
          this.connectFloorBridge(arrived.floorIndex);
          this.pauseTimer = arrived.pauseSeconds;
          this.pauseKind = 'bridge';
        }
      } else if (arrived.pauseSeconds > 0) {
        this.pauseTimer = arrived.pauseSeconds;
        this.pauseKind = arrived.pauseKind ?? 'cliff';
        if (this.pauseKind === 'cliff') {
          this.triggerRipple(arrived.pos);
        }
      }
      this.advanceNextSegment();
    }
  }

  private applyThemeMix(nightMix: number): void {
    this.lastPaletteSyncAlt = this.cameraFocusY;
    this.lastPaletteSyncNight = nightMix;

    const dayCh = sampleChapterPalette('light', this.cameraFocusY);
    const nightCh = sampleChapterPalette('dark', this.cameraFocusY);

    const blend = (
      target: THREE.Color,
      key:
        | 'skyTop'
        | 'skyBottom'
        | 'stoneTop'
        | 'stoneLight'
        | 'stoneShadow'
        | 'stoneDeep'
        | 'accentTop'
        | 'accentLight'
        | 'accentShadow'
        | 'windowColor'
        | 'cloud'
    ): void => {
      lerpChapterColorUniform(
        target,
        dayCh.from[key],
        dayCh.to[key],
        dayCh.mix,
        nightCh.from[key],
        nightCh.to[key],
        nightCh.mix,
        nightMix,
        this.scratchDay,
        this.scratchNight,
        this.scratchAux
      );
    };

    const stoneU = this.stoneMat.uniforms;
    blend(stoneU.uTopColor.value, 'stoneTop');
    blend(stoneU.uLightColor.value, 'stoneLight');
    blend(stoneU.uShadowColor.value, 'stoneShadow');
    blend(stoneU.uDeepColor.value, 'stoneDeep');
    blend(stoneU.uMistTopColor.value, 'skyTop');
    blend(stoneU.uMistBottomColor.value, 'skyBottom');

    const accentU = this.accentMat.uniforms;
    blend(accentU.uTopColor.value, 'accentTop');
    blend(accentU.uLightColor.value, 'accentLight');
    blend(accentU.uShadowColor.value, 'accentShadow');
    accentU.uDeepColor.value.copy(stoneU.uDeepColor.value);
    accentU.uMistTopColor.value.copy(stoneU.uMistTopColor.value);
    accentU.uMistBottomColor.value.copy(stoneU.uMistBottomColor.value);

    blend(this.windowMat.color, 'windowColor');
    blend(this.cloudMat.color, 'cloud');
    const dayCloudOp = dayCh.from.cloudOpacity + (dayCh.to.cloudOpacity - dayCh.from.cloudOpacity) * dayCh.mix;
    const nightCloudOp =
      nightCh.from.cloudOpacity + (nightCh.to.cloudOpacity - nightCh.from.cloudOpacity) * nightCh.mix;
    this.cloudMat.opacity = dayCloudOp + (nightCloudOp - dayCloudOp) * nightMix;

    // Sync backdrop CSS sky gradient with the active chapter palette
    if (this.heroHost) {
      const topHex = `#${stoneU.uMistTopColor.value.getHexString()}`;
      const bottomHex = `#${stoneU.uMistBottomColor.value.getHexString()}`;
      this.scratchAux.copy(stoneU.uMistTopColor.value).lerp(stoneU.uMistBottomColor.value, 0.52);
      const midHex = `#${this.scratchAux.getHexString()}`;
      this.heroHost.style.setProperty('--w-sky-top', topHex);
      this.heroHost.style.setProperty('--w-sky-mid', midHex);
      this.heroHost.style.setProperty('--w-sky-bottom', bottomHex);
    }
  }

  private renderFrame(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
