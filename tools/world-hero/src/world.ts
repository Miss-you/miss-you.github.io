import * as THREE from 'three';
import { buildMonumentScene, type MonumentSceneRefs } from './geometry';
import { createWorldGraph, findNodePath, type WorldGraph } from './graph';
import { DAY_PALETTE, NIGHT_PALETTE, getPalette } from './palette';
import type { LandmarkConfig, ThemeMode, Vec3 } from './types';

export interface WorldHeroCallbacks {
  onLandmarkActive?: (
    landmark: LandmarkConfig | null,
    screenPos: { x: number; y: number } | null,
    arrived: boolean
  ) => void;
  onBridgeToggle?: (connected: boolean) => void;
}

export interface WorldHeroOptions {
  container: HTMLElement;
  landmarks: LandmarkConfig[];
  initialTheme: ThemeMode;
  reducedMotion: boolean;
  callbacks?: WorldHeroCallbacks;
}

function lerpColorUniform(
  target: THREE.Color,
  dayHex: string,
  nightHex: string,
  nightMix: number,
  scratchDay: THREE.Color,
  scratchNight: THREE.Color
): void {
  scratchDay.set(dayHex);
  scratchNight.set(nightHex);
  target.copy(scratchDay).lerp(scratchNight, nightMix);
}

export class WorldHeroController {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly refs: MonumentSceneRefs;
  private readonly graph: WorldGraph;
  private readonly landmarkMap: Map<string, LandmarkConfig>;
  private readonly landmarkOrder: string[];
  private readonly callbacks: WorldHeroCallbacks;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2(-99, -99);
  private readonly scratchDay = new THREE.Color();
  private readonly scratchNight = new THREE.Color();
  private readonly scratchProj = new THREE.Vector3();

  private readonly rippleMesh: THREE.Mesh;
  private rippleLife = 0;

  private rafId = 0;
  private lastTimestamp = 0;
  private elapsed = 0;
  private disposed = false;

  private visibleInViewport = true;
  private documentVisible = true;
  private userPaused = false;
  private reducedMotion: boolean;

  private targetNightMix: number;
  private currentNightMix: number;

  // Bridge starts connected (0 rad) or rotated away (PI/2 rad); start connected so user can walk everywhere or toggle it
  private bridgeConnected = true;
  private targetBridgeAngle = 0;
  private currentBridgeAngle = 0;
  private wheelAngle = 0;

  // Traveler graph navigation state
  private currentNodeId = 'archives';
  private walkQueue: string[] = [];
  private segmentFrom: Vec3 = { x: 0.25, y: 3.14, z: 0.25 };
  private segmentTo: Vec3 = { x: 0.25, y: 3.14, z: 0.25 };
  private segmentProgress = 1;
  private segmentDuration = 0.001;
  private travelerYaw = 0;
  private walkStepPhase = 0;
  private pendingLandmarkAfterBridge: string | null = null;
  private activeLandmarkId: string | null = 'archives';
  private hoveredLandmarkId: string | null = null;
  private pointerHoveringWheel = false;
  private idleTimer = 0;
  private userInteracted = false;

  private cameraSwayTargetX = 0;
  private cameraSwayTargetY = 0;
  private cameraSwayX = 0;
  private cameraSwayY = 0;

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;

  constructor(options: WorldHeroOptions) {
    this.container = options.container;
    this.callbacks = options.callbacks ?? {};
    this.reducedMotion = options.reducedMotion;
    this.targetNightMix = options.initialTheme === 'dark' ? 1 : 0;
    this.currentNightMix = this.targetNightMix;

    this.landmarkMap = new Map(options.landmarks.map((item) => [item.id, item]));
    this.landmarkOrder = options.landmarks.map((item) => item.id);
    this.graph = createWorldGraph();

    const compact = window.innerWidth < 768;
    const width = Math.max(this.container.clientWidth, 300);
    const height = Math.max(this.container.clientHeight, 300);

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

    const portrait = height > width;
    const frustum = portrait ? 16.4 : compact ? 13.0 : 11.4;
    const aspect = width / height;
    this.camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      80
    );
    this.camera.position.set(14.5, 11.4, 14.5);
    this.camera.lookAt(0.35, portrait ? 3.2 : 2.7, 0.15);

    this.refs = buildMonumentScene(getPalette(options.initialTheme), compact);
    this.scene.add(this.refs.root);

    // Tap ripple ring (Monument Valley click feedback)
    const rippleGeo = new THREE.RingGeometry(0.18, 0.28, 24);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.refs.disposables.push(rippleGeo, rippleMat);
    this.rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
    this.rippleMesh.rotation.x = -Math.PI / 2;
    this.rippleMesh.visible = false;
    this.refs.root.add(this.rippleMesh);

    const startPos = this.graph.nodes[this.currentNodeId].pos;
    this.segmentFrom = { ...startPos };
    this.segmentTo = { ...startPos };
    this.refs.traveler.root.position.set(startPos.x, startPos.y, startPos.z);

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

  public toggleBridge(): void {
    this.userInteracted = true;
    this.bridgeConnected = !this.bridgeConnected;
    this.targetBridgeAngle = this.bridgeConnected ? 0 : Math.PI / 2;
    this.callbacks.onBridgeToggle?.(this.bridgeConnected);

    // If traveler was standing on the bridge and user turns it, keep it safe on courtyard
    if (!this.bridgeConnected && this.currentNodeId === 'lab') {
      this.currentNodeId = 'archives';
      const safe = this.graph.nodes.archives.pos;
      this.refs.traveler.root.position.set(safe.x, safe.y, safe.z);
    }

    if (this.isPaused()) {
      this.currentBridgeAngle = this.targetBridgeAngle;
      this.refs.bridgePivot.rotation.y = this.currentBridgeAngle;
      this.refs.wheelPivot.rotation.z += Math.PI / 2;
      this.renderFrame();
    }
  }

  public isBridgeConnected(): boolean {
    return this.bridgeConnected;
  }

  public walkToLandmark(landmarkId: string, fromUser = true): void {
    if (!this.graph.nodes[landmarkId]) return;
    if (fromUser) {
      this.userInteracted = true;
      this.idleTimer = 0;
      const targetPos = this.graph.nodes[landmarkId].pos;
      this.triggerRipple(targetPos);
    }

    // Try finding a path with current bridge state
    let path = findNodePath(this.graph, this.currentNodeId, landmarkId, this.bridgeConnected);

    // If blocked only because the rotatable bridge is turned away, auto-rotate bridge first!
    if (!path && !this.bridgeConnected) {
      this.bridgeConnected = true;
      this.targetBridgeAngle = 0;
      this.callbacks.onBridgeToggle?.(true);
      this.pendingLandmarkAfterBridge = landmarkId;
      return;
    }

    if (!path || path.length === 0) return;

    this.activeLandmarkId = landmarkId;
    if (path.length === 1) {
      this.emitLandmarkCard(landmarkId, true);
      return;
    }

    // Queue nodes after current node
    this.walkQueue = path.slice(1);
    this.advanceNextSegment();
    this.emitLandmarkCard(landmarkId, false);

    if (this.isPaused()) {
      // Reduced motion: snap directly to destination
      const dest = this.graph.nodes[landmarkId].pos;
      this.currentNodeId = landmarkId;
      this.walkQueue = [];
      this.segmentProgress = 1;
      this.refs.traveler.root.position.set(dest.x, dest.y, dest.z);
      this.emitLandmarkCard(landmarkId, true);
      this.renderFrame();
    }
  }

  public stepLandmark(delta: number): void {
    if (this.landmarkOrder.length === 0) return;
    const currentIdx = this.activeLandmarkId ? this.landmarkOrder.indexOf(this.activeLandmarkId) : 0;
    const nextIdx = (currentIdx + delta + this.landmarkOrder.length) % this.landmarkOrder.length;
    this.walkToLandmark(this.landmarkOrder[nextIdx], true);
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
    for (const item of this.refs.disposables) {
      item.dispose();
    }
    for (const lm of this.refs.landmarks) {
      (lm.mesh.material as THREE.Material).dispose();
      (lm.ring.material as THREE.Material).dispose();
    }
    this.renderer.dispose();
    canvas.remove();
  }

  private triggerRipple(pos: Vec3): void {
    this.rippleMesh.position.set(pos.x, pos.y + 0.1, pos.z);
    this.rippleMesh.scale.setScalar(0.5);
    this.rippleMesh.visible = true;
    this.rippleLife = 1.0;
  }

  private advanceNextSegment(): void {
    const nextId = this.walkQueue[0];
    if (!nextId) return;
    const curPos = this.refs.traveler.root.position;
    const targetPos = this.graph.nodes[nextId].pos;
    this.segmentFrom = { x: curPos.x, y: curPos.y, z: curPos.z };
    this.segmentTo = { ...targetPos };
    const dist = Math.hypot(
      targetPos.x - curPos.x,
      targetPos.y - curPos.y,
      targetPos.z - curPos.z
    );
    this.segmentDuration = Math.max(dist / 2.35, 0.18);
    this.segmentProgress = 0;
    this.travelerYaw = Math.atan2(targetPos.x - curPos.x, targetPos.z - curPos.z);
  }

  private emitLandmarkCard(id: string | null, arrived: boolean): void {
    if (!id) {
      this.callbacks.onLandmarkActive?.(null, null, false);
      return;
    }
    const config = this.landmarkMap.get(id) ?? null;
    const ref = this.refs.landmarks.find((lm) => lm.id === id);
    this.callbacks.onLandmarkActive?.(config, ref ? this.projectAnchor(ref.worldAnchor) : null, arrived);
  }

  private isPaused(): boolean {
    return this.disposed || !this.visibleInViewport || !this.documentVisible || this.userPaused || this.reducedMotion;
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

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 300);
    const height = Math.max(this.container.clientHeight, 300);
    const compact = window.innerWidth < 768;
    const portrait = height > width;
    const frustum = portrait ? 16.4 : compact ? 13.0 : 11.4;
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
    this.cameraSwayTargetX = nx * 0.42;
    this.cameraSwayTargetY = ny * 0.25;
    this.updateHoverState();
  };

  private readonly handlePointerLeave = (): void => {
    this.pointer.set(-99, -99);
    this.cameraSwayTargetX = 0;
    this.cameraSwayTargetY = 0;
    this.pointerHoveringWheel = false;
    this.hoveredLandmarkId = null;
    this.renderer.domElement.style.cursor = 'default';
  };

  private readonly handleClick = (): void => {
    this.updateHoverState();
    if (this.pointerHoveringWheel) {
      this.toggleBridge();
      return;
    }
    if (this.hoveredLandmarkId) {
      this.walkToLandmark(this.hoveredLandmarkId, true);
    }
  };

  private updateHoverState(): void {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets: THREE.Object3D[] = [
      this.refs.wheelHitbox,
      ...this.refs.landmarks.flatMap((lm) => [lm.mesh, lm.ring]),
    ];
    const hits = this.raycaster.intersectObjects(targets, false);

    let nextWheel = false;
    let nextLandmark: string | null = null;
    for (const hit of hits) {
      if (hit.object.userData?.isWheel) {
        nextWheel = true;
        break;
      }
      if (typeof hit.object.userData?.landmarkId === 'string') {
        nextLandmark = hit.object.userData.landmarkId;
        break;
      }
    }

    this.pointerHoveringWheel = nextWheel;
    this.hoveredLandmarkId = nextLandmark;
    this.renderer.domElement.style.cursor = nextWheel || nextLandmark ? 'pointer' : 'default';
  }

  private projectAnchor(anchor: THREE.Vector3): { x: number; y: number } {
    this.scratchProj.copy(anchor).project(this.camera);
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    return {
      x: (this.scratchProj.x * 0.5 + 0.5) * width,
      y: (-this.scratchProj.y * 0.5 + 0.5) * height,
    };
  }

  private readonly tick = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = now;
    this.elapsed += dt;

    // Smooth day/night transition
    if (Math.abs(this.targetNightMix - this.currentNightMix) > 0.001) {
      this.currentNightMix += (this.targetNightMix - this.currentNightMix) * Math.min(dt * 4.5, 1);
      this.applyThemeMix(this.currentNightMix);
    }

    // Smooth rotatable bridge + pink wheel spin
    const bridgeDelta = this.targetBridgeAngle - this.currentBridgeAngle;
    if (Math.abs(bridgeDelta) > 0.002) {
      const step = bridgeDelta * Math.min(dt * 5.8, 1);
      this.currentBridgeAngle += step;
      this.wheelAngle += step * 2.0;
      this.refs.bridgePivot.rotation.y = this.currentBridgeAngle;
      this.refs.wheelPivot.rotation.z = this.wheelAngle;
    } else if (this.pendingLandmarkAfterBridge) {
      const next = this.pendingLandmarkAfterBridge;
      this.pendingLandmarkAfterBridge = null;
      this.walkToLandmark(next, false);
    }

    // Subtle isometric camera breathing + pointer parallax
    this.cameraSwayX += (this.cameraSwayTargetX - this.cameraSwayX) * Math.min(dt * 3.5, 1);
    this.cameraSwayY += (this.cameraSwayTargetY - this.cameraSwayY) * Math.min(dt * 3.5, 1);
    const breath = Math.sin(this.elapsed * 0.45) * 0.2;
    const portrait = this.container.clientHeight > this.container.clientWidth;
    this.camera.position.set(
      14.5 + this.cameraSwayX + breath,
      11.4 + this.cameraSwayY,
      14.5 - this.cameraSwayX - breath * 0.5
    );
    this.camera.lookAt(0.35, portrait ? 3.2 : 2.7, 0.15);

    // Update playable traveler movement along graph
    this.updateTraveler(dt);

    // Ripple animation
    if (this.rippleLife > 0) {
      this.rippleLife = Math.max(0, this.rippleLife - dt * 1.9);
      const scale = 0.5 + (1 - this.rippleLife) * 2.6;
      this.rippleMesh.scale.setScalar(scale);
      (this.rippleMesh.material as THREE.MeshBasicMaterial).opacity = this.rippleLife * 0.75;
      if (this.rippleLife === 0) this.rippleMesh.visible = false;
    }

    // Soft drifting clouds
    for (const cloud of this.refs.clouds) {
      const drift = Math.sin(this.elapsed * cloud.speed + cloud.phase) * cloud.driftRange;
      cloud.sprite.position.x = cloud.baseX + drift;
      cloud.sprite.position.y = cloud.baseY + Math.cos(this.elapsed * cloud.speed * 0.8 + cloud.phase) * 0.14;
    }

    // Landmark plate pulse
    for (let i = 0; i < this.refs.landmarks.length; i += 1) {
      const lm = this.refs.landmarks[i];
      const highlighted = lm.id === this.hoveredLandmarkId || lm.id === this.activeLandmarkId;
      const pulse = 1 + Math.sin(this.elapsed * 2.6 + i) * 0.08 + (highlighted ? 0.24 : 0);
      lm.ring.scale.setScalar(pulse);
      (lm.ring.material as THREE.MeshBasicMaterial).opacity = highlighted ? 0.96 : 0.42 + this.currentNightMix * 0.25;
    }

    this.renderFrame();
    if (!this.isPaused()) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.rafId = 0;
    }
  };

  private updateTraveler(dt: number): void {
    const { root, body, leftLeg, rightLeg } = this.refs.traveler;

    if (this.walkQueue.length > 0) {
      this.segmentProgress = Math.min(1, this.segmentProgress + dt / this.segmentDuration);
      const t = this.segmentProgress;
      root.position.set(
        this.segmentFrom.x + (this.segmentTo.x - this.segmentFrom.x) * t,
        this.segmentFrom.y + (this.segmentTo.y - this.segmentFrom.y) * t,
        this.segmentFrom.z + (this.segmentTo.z - this.segmentFrom.z) * t
      );
      root.rotation.y = this.travelerYaw;

      this.walkStepPhase += dt * 11.5;
      const swing = Math.sin(this.walkStepPhase) * 0.48;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      body.position.y = Math.abs(Math.sin(this.walkStepPhase)) * 0.05;

      if (this.segmentProgress >= 1) {
        const arrivedNode = this.walkQueue.shift()!;
        this.currentNodeId = arrivedNode;
        if (this.walkQueue.length > 0) {
          this.advanceNextSegment();
        } else if (this.graph.nodes[arrivedNode]?.landmarkId) {
          this.emitLandmarkCard(arrivedNode, true);
        }
      }
      return;
    }

    // Idle gentle breathing
    leftLeg.rotation.x *= 0.82;
    rightLeg.rotation.x *= 0.82;
    body.position.y = Math.sin(this.elapsed * 2.3) * 0.014;

    // Autonomous ambient wandering when user hasn't clicked recently
    this.idleTimer += dt;
    const waitLimit = this.userInteracted ? 7.5 : 3.2;
    if (this.idleTimer >= waitLimit) {
      this.idleTimer = 0;
      const candidates = this.landmarkOrder.filter((id) => {
        if (id === this.currentNodeId) return false;
        if (!this.bridgeConnected && (id === 'lab' || id === 'tools')) return false;
        return true;
      });
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        this.walkToLandmark(pick, false);
      }
    }
  }

  private applyThemeMix(nightMix: number): void {
    const stoneU = this.refs.stoneMat.uniforms;
    lerpColorUniform(stoneU.uTopColor.value, DAY_PALETTE.stoneTop, NIGHT_PALETTE.stoneTop, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(stoneU.uLightColor.value, DAY_PALETTE.stoneLight, NIGHT_PALETTE.stoneLight, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(stoneU.uShadowColor.value, DAY_PALETTE.stoneShadow, NIGHT_PALETTE.stoneShadow, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(stoneU.uDeepColor.value, DAY_PALETTE.stoneDeep, NIGHT_PALETTE.stoneDeep, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(stoneU.uMistColor.value, DAY_PALETTE.skyMist, NIGHT_PALETTE.skyMist, nightMix, this.scratchDay, this.scratchNight);

    const accentU = this.refs.accentMat.uniforms;
    lerpColorUniform(accentU.uTopColor.value, DAY_PALETTE.accentTop, NIGHT_PALETTE.accentTop, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(accentU.uLightColor.value, DAY_PALETTE.accentLight, NIGHT_PALETTE.accentLight, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(accentU.uShadowColor.value, DAY_PALETTE.accentShadow, NIGHT_PALETTE.accentShadow, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(accentU.uDeepColor.value, DAY_PALETTE.stoneDeep, NIGHT_PALETTE.stoneDeep, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(accentU.uMistColor.value, DAY_PALETTE.skyMist, NIGHT_PALETTE.skyMist, nightMix, this.scratchDay, this.scratchNight);

    lerpColorUniform(this.refs.windowMat.color, DAY_PALETTE.windowColor, NIGHT_PALETTE.windowColor, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(this.refs.cloudMat.color, DAY_PALETTE.cloud, NIGHT_PALETTE.cloud, nightMix, this.scratchDay, this.scratchNight);
    this.refs.cloudMat.opacity =
      DAY_PALETTE.cloudOpacity + (NIGHT_PALETTE.cloudOpacity - DAY_PALETTE.cloudOpacity) * nightMix;
  }

  private renderFrame(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
