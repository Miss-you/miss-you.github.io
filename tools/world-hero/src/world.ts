import * as THREE from 'three';
import { buildMonumentScene, type MonumentSceneRefs } from './geometry';
import { DAY_PALETTE, NIGHT_PALETTE, getPalette } from './palette';
import { createClosedWalkPath, type ClosedWalkPath } from './path';
import type { LandmarkConfig, ThemeMode } from './types';

export interface WorldHeroCallbacks {
  onLandmarkHover?: (landmark: LandmarkConfig | null, screenPos: { x: number; y: number } | null) => void;
  onLandmarkSelect?: (landmark: LandmarkConfig) => void;
  onBridgeToggle?: (rotated: boolean) => void;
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
  private readonly walkPath: ClosedWalkPath;
  private readonly landmarkMap: Map<string, LandmarkConfig>;
  private readonly callbacks: WorldHeroCallbacks;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2(-99, -99);
  private readonly scratchDay = new THREE.Color();
  private readonly scratchNight = new THREE.Color();
  private readonly scratchProj = new THREE.Vector3();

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

  private bridgeRotated = false;
  private targetBridgeAngle = 0;
  private currentBridgeAngle = 0;
  private wheelAngle = 0;

  private hoveredLandmarkId: string | null = null;
  private pointerHoveringWheel = false;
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

    const frustum = compact ? 13.0 : 12.2;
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
    this.camera.lookAt(compact ? 0.35 : -0.55, 2.75, compact ? 0.15 : 0.45);

    this.refs = buildMonumentScene(getPalette(options.initialTheme), compact);
    this.scene.add(this.refs.root);

    this.walkPath = createClosedWalkPath(this.refs.waypoints, 1.35);

    this.applyThemeMix(this.currentNightMix);
    this.updateTraveler(0);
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

  public isMotionPaused(): boolean {
    return this.userPaused || this.reducedMotion;
  }

  public toggleBridge(): void {
    this.bridgeRotated = !this.bridgeRotated;
    this.targetBridgeAngle = this.bridgeRotated ? Math.PI / 2 : 0;
    this.callbacks.onBridgeToggle?.(this.bridgeRotated);
    if (this.isPaused()) {
      this.currentBridgeAngle = this.targetBridgeAngle;
      this.refs.bridgePivot.rotation.y = this.currentBridgeAngle;
      this.refs.wheelPivot.rotation.z += Math.PI / 2;
      this.renderFrame();
    }
  }

  public focusLandmark(id: string | null): void {
    this.hoveredLandmarkId = id;
    if (!id) {
      this.callbacks.onLandmarkHover?.(null, null);
      return;
    }
    const config = this.landmarkMap.get(id);
    const ref = this.refs.landmarks.find((item) => item.id === id);
    if (config && ref) {
      const pos = this.projectAnchor(ref.worldAnchor);
      this.callbacks.onLandmarkHover?.(config, pos);
    }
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
    const frustum = compact ? 13.0 : 12.2;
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
    this.cameraSwayTargetX = nx * 0.45;
    this.cameraSwayTargetY = ny * 0.28;

    this.updateHoverState();
  };

  private readonly handlePointerLeave = (): void => {
    this.pointer.set(-99, -99);
    this.cameraSwayTargetX = 0;
    this.cameraSwayTargetY = 0;
    this.pointerHoveringWheel = false;
    this.renderer.domElement.style.cursor = 'default';
    if (this.hoveredLandmarkId !== null) {
      this.hoveredLandmarkId = null;
      this.callbacks.onLandmarkHover?.(null, null);
    }
  };

  private readonly handleClick = (): void => {
    this.updateHoverState();
    if (this.pointerHoveringWheel) {
      this.toggleBridge();
      return;
    }
    if (this.hoveredLandmarkId) {
      const config = this.landmarkMap.get(this.hoveredLandmarkId);
      if (config) {
        this.callbacks.onLandmarkSelect?.(config);
      }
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
    this.renderer.domElement.style.cursor = nextWheel || nextLandmark ? 'pointer' : 'default';

    if (nextLandmark !== this.hoveredLandmarkId) {
      this.hoveredLandmarkId = nextLandmark;
      if (nextLandmark) {
        const config = this.landmarkMap.get(nextLandmark) ?? null;
        const ref = this.refs.landmarks.find((lm) => lm.id === nextLandmark);
        this.callbacks.onLandmarkHover?.(config, ref ? this.projectAnchor(ref.worldAnchor) : null);
      } else {
        this.callbacks.onLandmarkHover?.(null, null);
      }
    }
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
    if (Math.abs(bridgeDelta) > 0.0005) {
      const step = bridgeDelta * Math.min(dt * 5.2, 1);
      this.currentBridgeAngle += step;
      this.wheelAngle += step * 2.0;
      this.refs.bridgePivot.rotation.y = this.currentBridgeAngle;
      this.refs.wheelPivot.rotation.z = this.wheelAngle;
    }

    // Subtle isometric camera breathing + pointer parallax
    this.cameraSwayX += (this.cameraSwayTargetX - this.cameraSwayX) * Math.min(dt * 3.5, 1);
    this.cameraSwayY += (this.cameraSwayTargetY - this.cameraSwayY) * Math.min(dt * 3.5, 1);
    const breath = Math.sin(this.elapsed * 0.45) * 0.22;
    const compact = window.innerWidth < 768;
    this.camera.position.set(
      14.5 + this.cameraSwayX + breath,
      11.4 + this.cameraSwayY,
      14.5 - this.cameraSwayX - breath * 0.5
    );
    this.camera.lookAt(compact ? 0.35 : -0.55, 2.75, compact ? 0.15 : 0.45);

    // Update walking traveler
    this.updateTraveler(this.elapsed);

    // Gentle bobbing lilies
    for (const lily of this.refs.lilies) {
      lily.group.position.y = lily.baseY + Math.sin(this.elapsed * 1.15 + lily.phase) * 0.018;
    }

    // Soft drifting clouds
    for (const cloud of this.refs.clouds) {
      const drift = Math.sin(this.elapsed * cloud.speed + cloud.phase) * cloud.driftRange;
      cloud.sprite.position.x = cloud.baseX + drift;
      cloud.sprite.position.y = cloud.baseY + Math.cos(this.elapsed * cloud.speed * 0.8 + cloud.phase) * 0.14;
    }

    // Gentle landmark plate pulse
    for (let i = 0; i < this.refs.landmarks.length; i += 1) {
      const lm = this.refs.landmarks[i];
      const isHovered = lm.id === this.hoveredLandmarkId;
      const pulse = 1 + Math.sin(this.elapsed * 2.4 + i) * 0.08 + (isHovered ? 0.24 : 0);
      lm.ring.scale.setScalar(pulse);
      (lm.ring.material as THREE.MeshBasicMaterial).opacity = isHovered ? 0.98 : 0.42 + this.currentNightMix * 0.25;
    }

    // Subtle sparkle shimmer
    this.refs.sparkleMat.opacity = 0.48 + Math.sin(this.elapsed * 2.1) * 0.22;

    this.renderFrame();
    if (!this.isPaused()) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.rafId = 0;
    }
  };

  private updateTraveler(timeSeconds: number): void {
    const sample = this.walkPath.sample(timeSeconds);
    const { root, body, leftLeg, rightLeg } = this.refs.traveler;
    root.position.set(sample.pos.x, sample.pos.y, sample.pos.z);
    root.rotation.y = sample.yaw;

    if (sample.walking) {
      const swing = Math.sin(sample.stepPhase) * 0.45;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      body.position.y = Math.abs(Math.sin(sample.stepPhase)) * 0.045;
    } else {
      leftLeg.rotation.x *= 0.8;
      rightLeg.rotation.x *= 0.8;
      body.position.y = Math.sin(timeSeconds * 2.2) * 0.012;
    }
  }

  private applyThemeMix(nightMix: number): void {
    const stoneU = this.refs.stoneMat.uniforms;
    lerpColorUniform(stoneU.uTopColor.value, DAY_PALETTE.stoneTop, NIGHT_PALETTE.stoneTop, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(stoneU.uLightColor.value, DAY_PALETTE.stoneLight, NIGHT_PALETTE.stoneLight, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(stoneU.uShadowColor.value, DAY_PALETTE.stoneShadow, NIGHT_PALETTE.stoneShadow, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(stoneU.uDeepColor.value, DAY_PALETTE.stoneDeep, NIGHT_PALETTE.stoneDeep, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(stoneU.uWaterTint.value, DAY_PALETTE.water, NIGHT_PALETTE.water, nightMix, this.scratchDay, this.scratchNight);

    const accentU = this.refs.accentMat.uniforms;
    lerpColorUniform(accentU.uTopColor.value, DAY_PALETTE.accentTop, NIGHT_PALETTE.accentTop, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(accentU.uLightColor.value, DAY_PALETTE.accentLight, NIGHT_PALETTE.accentLight, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(accentU.uShadowColor.value, DAY_PALETTE.accentShadow, NIGHT_PALETTE.accentShadow, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(accentU.uDeepColor.value, DAY_PALETTE.stoneDeep, NIGHT_PALETTE.stoneDeep, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(accentU.uWaterTint.value, DAY_PALETTE.water, NIGHT_PALETTE.water, nightMix, this.scratchDay, this.scratchNight);

    lerpColorUniform(this.refs.windowMat.color, DAY_PALETTE.windowColor, NIGHT_PALETTE.windowColor, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(this.refs.waterMat.color, DAY_PALETTE.water, NIGHT_PALETTE.water, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(this.refs.reflectionMat.color, DAY_PALETTE.waterReflection, NIGHT_PALETTE.waterReflection, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(this.refs.lilyMat.color, DAY_PALETTE.lilyPad, NIGHT_PALETTE.lilyPad, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(this.refs.lotusMat.color, DAY_PALETTE.lotus, NIGHT_PALETTE.lotus, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(this.refs.sparkleMat.color, DAY_PALETTE.sparkle, NIGHT_PALETTE.sparkle, nightMix, this.scratchDay, this.scratchNight);
    lerpColorUniform(this.refs.cloudMat.color, DAY_PALETTE.cloud, NIGHT_PALETTE.cloud, nightMix, this.scratchDay, this.scratchNight);
    this.refs.cloudMat.opacity =
      DAY_PALETTE.cloudOpacity + (NIGHT_PALETTE.cloudOpacity - DAY_PALETTE.cloudOpacity) * nightMix;
  }

  private renderFrame(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
