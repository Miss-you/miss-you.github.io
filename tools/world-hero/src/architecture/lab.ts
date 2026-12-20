import * as THREE from 'three';
import { createCloudTexture, createTriToneMaterial, type TriToneUniforms } from '../materials';
import { DAY_CHAPTERS, NIGHT_CHAPTERS } from '../palette';
import { buildCloudCitadel } from './citadel';
import { primitiveCatalog } from './primitives';
import { createTour } from './tour';

const FULL_VIEW = 'citadel';
const TOUR_STAGES = ['城门基座与连拱飞桥', '外墙阶梯', '冠顶眺望台'];

function stoneMaterial() {
  return createTriToneMaterial('#fff', '#fff', '#fff', '#fff', '#fff', '#fff');
}

function makeTraveler() {
  const group = new THREE.Group();
  const cloak = new THREE.MeshBasicMaterial({ color: '#fff' });
  const hood = new THREE.MeshBasicMaterial({ color: '#352838' });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.156, 0.47, 8), cloak);
  body.position.y = 0.395;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.103, 0.31, 8), hood);
  head.position.set(0, 0.745, -0.013);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), cloak);
  face.position.set(0, 0.644, 0.053);
  const leg = new THREE.CylinderGeometry(0.027, 0.022, 0.21, 6);
  leg.translate(0, -0.105, 0);
  const legs = [-0.045, 0.045].map(x => {
    const mesh = new THREE.Mesh(leg, hood);
    mesh.position.set(x, 0.21, 0);
    return mesh;
  });
  group.add(body, head, face, ...legs);
  return { group, cloak, hood, legs };
}

function makeClouds(scene: THREE.Scene) {
  const texture = createCloudTexture();
  const near = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const far = near.clone();
  if (texture) {
    for (const [x, y, z, width, height] of [
      [-9, -3.2, -6, 16, 3.6], [8, -3.5, -9, 22, 3.4], [0, -4.1, -7, 22, 3.0],
    ]) {
      const cloud = new THREE.Sprite(far);
      cloud.position.set(x, y, z);
      cloud.scale.set(width, height, 1);
      scene.add(cloud);
    }
    for (const [x, y, z, width, height] of [
      [-4, -4.8, 5, 17, 2.9], [6, -5.75, 3, 23, 4.0], [11, -4.5, 1, 15, 2.8],
    ]) {
      const cloud = new THREE.Sprite(near);
      cloud.position.set(x, y, z);
      cloud.scale.set(width, height, 1);
      scene.add(cloud);
    }
  }
  return { near, far };
}

function startLab(mount: HTMLElement, renderer: THREE.WebGLRenderer) {
  const panel = document.querySelector<HTMLFormElement>('.panel')!;
  const view = document.querySelector<HTMLSelectElement>('#view')!;
  const palette = document.querySelector<HTMLSelectElement>('#palette')!;
  const orbit = document.querySelector<HTMLInputElement>('#orbit')!;
  const tilt = document.querySelector<HTMLInputElement>('#tilt')!;
  const zoom = document.querySelector<HTMLInputElement>('#zoom')!;
  const play = document.querySelector<HTMLButtonElement>('#play')!;
  const stage = document.querySelector<HTMLElement>('#stage')!;
  const title = document.querySelector<HTMLElement>('#view-name')!;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 130);
  const clouds = makeClouds(scene);
  const materials = { stoneMat: stoneMaterial(), accentMat: stoneMaterial(), windowMat: new THREE.MeshBasicMaterial() };
  const stone = materials.stoneMat.uniforms as TriToneUniforms;
  const accent = materials.accentMat.uniforms as TriToneUniforms;
  const citadel = new THREE.Group();
  const { stages } = buildCloudCitadel(materials);
  for (const part of stages) citadel.add(part.group);
  scene.add(citadel);

  const studies = new Map(Object.entries(primitiveCatalog).map(([name, build]) => {
    const { group } = build(materials);
    group.visible = false;
    scene.add(group);
    return [name, group];
  }));
  const bounds = new THREE.Box3();
  const target = new THREE.Vector3();
  const size = new THREE.Vector3();
  const traveler = makeTraveler();
  scene.add(traveler.group);

  const tour = createTour(stages.flatMap(part => part.route));
  const stageEnds = stages.map(part => createTour(part.route).duration)
    .map((_, i, durations) => durations.slice(0, i + 1).reduce((sum, duration) => sum + duration, 0));
  let elapsed = 0;
  let playing = !reducedMotion.matches;
  let frame = 0;
  let lastTime: number | undefined;
  let activeView = FULL_VIEW;
  let ratio = 1;
  let stageIndex = -1;
  let lost = false;

  function applyPalette() {
    const [time, index] = palette.value.split('-');
    const colors = (time === 'night' ? NIGHT_CHAPTERS : DAY_CHAPTERS)[Number(index)];
    const night = time === 'night';
    document.documentElement.dataset.theme = time;
    const skyTop = new THREE.Color(colors.skyTop);
    const skyBottom = new THREE.Color(colors.skyBottom);
    if (!night) {
      skyTop.lerp(new THREE.Color('#cec5d9'), 0.31);
      skyBottom.lerp(new THREE.Color('#f4e4dc'), 0.58);
    }
    const mistTop = '#' + skyTop.getHexString();
    const mistBottom = '#' + skyBottom.getHexString();
    document.documentElement.style.setProperty('--sky-top', mistTop);
    document.documentElement.style.setProperty('--sky-bottom', mistBottom);
    document.documentElement.style.setProperty('--mist', colors.skyMist);
    stone.uTopColor.value.set(colors.stoneTop);
    stone.uLightColor.value.set(colors.stoneLight);
    stone.uShadowColor.value.set(colors.stoneShadow);
    stone.uDeepColor.value.set(colors.stoneDeep);
    accent.uTopColor.value.set(colors.accentTop);
    accent.uLightColor.value.set(colors.accentLight);
    accent.uShadowColor.value.set(colors.accentShadow);
    accent.uDeepColor.value.set(colors.stoneDeep);
    for (const uniforms of [stone, accent]) {
      uniforms.uMistTopColor.value.set(mistTop);
      uniforms.uMistBottomColor.value.set(mistBottom);
    }
    materials.windowMat.color.set(colors.windowColor);
    traveler.cloak.color.set(colors.travelerBody);
    traveler.hood.color.set(colors.travelerHead);
    clouds.far.color.set(colors.cloud);
    clouds.near.color.set(colors.cloud);
    clouds.far.opacity = colors.cloudOpacity * 0.58;
    clouds.near.opacity = colors.cloudOpacity * 0.82;
  }

  function paint() {
    if (lost || document.hidden) return;
    const full = activeView === FULL_VIEW;
    const sample = tour.sample(elapsed);
    const progress = sample.progress;
    traveler.group.visible = full;
    if (full) {
      const { x, y, z } = sample.position;
      traveler.group.position.set(x, y, z);
      traveler.group.rotation.y = sample.heading;
      const swing = playing ? Math.sin(elapsed * 13) * 0.35 : 0;
      traveler.legs[0].rotation.x = swing;
      traveler.legs[1].rotation.x = -swing;
      const nextStage = stageEnds.findIndex(end => elapsed < end);
      const index = nextStage < 0 ? stages.length - 1 : nextStage;
      if (index !== stageIndex) {
        stageIndex = index;
        stage.textContent = TOUR_STAGES[index];
      }
    }

    bounds.getCenter(target);
    bounds.getSize(size);
    const shoulder = full ? Math.sin(progress * Math.PI) : 0;
    if (full) {
      const follow = 0.24 * shoulder;
      target.x = THREE.MathUtils.lerp(target.x, sample.position.x, follow);
      target.z = THREE.MathUtils.lerp(target.z, sample.position.z, follow);
      target.y += 0.65 * progress - (ratio < 0.85 ? 1.75 : 0.1);
    }

    const azimuth = 0.59 + 1.32 * shoulder + Math.PI * Number(orbit.value) / 180;
    const elevation = THREE.MathUtils.clamp(0.46 + (full ? 0.19 * progress : 0) +
      Math.PI * Number(tilt.value) / 180, 0.04, 1.33);
    const span = Math.hypot(size.x, size.z);
    const height = Math.max((size.y + span * 0.32) * (full ? 1.06 : 1.28),
      span * (full ? 1.03 : 1.18) / ratio);
    camera.left = -height * ratio / 2;
    camera.right = -camera.left;
    camera.top = height / 2;
    camera.bottom = -camera.top;
    camera.zoom = Number(zoom.value) / 100;
    camera.position.copy(target).add(new THREE.Vector3(
      Math.sin(azimuth) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(azimuth) * Math.cos(elevation),
    ).multiplyScalar(48));
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    stone.uCameraFocusY.value = accent.uCameraFocusY.value = full ? 1.5 : target.y;
    renderer.render(scene, camera);
  }

  function updatePlay() {
    play.disabled = activeView !== FULL_VIEW;
    play.textContent = elapsed >= tour.duration ? '重播巡游' : playing ? '暂停巡游' : '继续巡游';
  }

  function tick(now: number) {
    frame = 0;
    if (lost || document.hidden) return;
    if (lastTime !== undefined) {
      const delta = THREE.MathUtils.clamp((now - lastTime) / 1000, 0, 0.1);
      elapsed = Math.min(tour.duration, elapsed + delta);
    }
    lastTime = now;
    if (elapsed >= tour.duration) {
      playing = false;
      updatePlay();
    }
    paint();
    if (playing && activeView === FULL_VIEW) frame = requestAnimationFrame(tick);
  }

  function animate() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = undefined;
    if (lost || document.hidden) return;
    paint();
    if (playing && activeView === FULL_VIEW) frame = requestAnimationFrame(tick);
  }

  function selectView() {
    activeView = view.value;
    mount.dataset.view = activeView;
    citadel.visible = activeView === FULL_VIEW;
    for (const [id, item] of studies) item.visible = id === activeView;
    const group = studies.get(activeView) ?? citadel;
    bounds.setFromObject(group, true);
    title.textContent = citadel.visible ? 'Cloud Citadel Keep' : activeView;
    stageIndex = -1;
    if (!citadel.visible) stage.textContent = view.selectedOptions[0].text;
    updatePlay();
    animate();
  }

  function resize() {
    if (lost) return;
    const { clientWidth: width, clientHeight: height } = mount;
    if (!width || !height) return;
    ratio = width / height;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(width, height, false);
    paint();
  }

  play.addEventListener('click', () => {
    if (elapsed >= tour.duration) elapsed = 0;
    playing = !playing;
    updatePlay();
    animate();
  });
  view.addEventListener('change', selectView);
  palette.addEventListener('change', () => {
    applyPalette();
    paint();
  });
  for (const control of [orbit, tilt, zoom]) control.addEventListener('input', paint);
  reducedMotion.addEventListener('change', event => {
    if (event.matches && playing) {
      playing = false;
      updatePlay();
      animate();
    }
  });
  document.addEventListener('visibilitychange', animate);
  renderer.domElement.addEventListener('webglcontextlost', () => {
    lost = true;
    playing = false;
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = undefined;
    delete mount.dataset.ready;
    panel.hidden = true;
    document.querySelector<HTMLElement>('#fallback')!.hidden = false;
  });

  if (matchMedia('(prefers-color-scheme: dark)').matches) palette.value = 'night-1';
  applyPalette();
  selectView();
  resize();
  new ResizeObserver(resize).observe(mount);
  panel.hidden = false;
  mount.dataset.ready = 'true';
}

const mount = document.querySelector<HTMLElement>('#scene')!;
const canvas = document.createElement('canvas');
const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
if (context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  mount.append(canvas);
  startLab(mount, renderer);
} else {
  document.querySelector<HTMLElement>('#fallback')!.hidden = false;
}
