import * as THREE from 'three';
import { createCloudTexture, createTriToneMaterial, type TriToneUniforms } from '../materials';
import { buildWindwardFortress } from './fortress';
import { shotAt } from './fortress-camera';
import { createTour } from './tour';

const visits = [
  ['跨谷初望', '飞桥把来路压成一条线，关楼和主堡在远处叠出两道轮廓。'],
  ['穿过关楼', '贴近门洞时，左右两座塔楼抬高视线。转过门后，路收向东侧。'],
  ['贴崖登阶', '顺着外墙上行，回头还能看见低处走过的飞桥。'],
  ['进入内院', '从两道拱门穿过连廊，再沿院心绕到主堡脚下。'],
  ['沿外梯登堡', '从内院走到主堡背后，再沿高台越过中轴线。'],
  ['在高台回望', '穿过上层门廊再走出拱门，从高台回望整条来路。'],
] as const;

const looks = {
  day: {
    sky: ['#627789', '#d6c3a2'],
    stone: ['#e6e0c9', '#bfb6a0', '#737f8f', '#3d495e'],
    accent: ['#e9c495', '#b78057', '#755450', '#515060'],
    rock: ['#b6afb0', '#7a8186', '#505b70', '#364358'],
    window: '#302f3d', water: '#788c8e', cloud: '#d3d7d4',
  },
  night: {
    sky: ['#18283f', '#546080'],
    stone: ['#acbbd0', '#788da7', '#414f72', '#25314a'],
    accent: ['#e2ad83', '#aa715f', '#735976', '#3a405d'],
    rock: ['#677593', '#485571', '#303952', '#202b40'],
    window: '#f8c586', water: '#34465b', cloud: '#a0acc1',
  },
} as const;

function putMaterial(colors: readonly [string, string, string, string], sky: readonly [string, string]) {
  return createTriToneMaterial(...colors, ...sky);
}

function applyMaterial(material: THREE.ShaderMaterial, colors: readonly [string, string, string, string],
  sky: readonly [string, string]): void {
  const u = material.uniforms as TriToneUniforms;
  u.uTopColor.value.set(colors[0]);
  u.uLightColor.value.set(colors[1]);
  u.uShadowColor.value.set(colors[2]);
  u.uDeepColor.value.set(colors[3]);
  u.uMistTopColor.value.set(sky[0]);
  u.uMistBottomColor.value.set(sky[1]);
  u.uCameraFocusY.value = 0.8;
}

function figure() {
  const group = new THREE.Group();
  const coat = new THREE.MeshBasicMaterial({ color: '#fff5de' });
  const hood = new THREE.MeshBasicMaterial({ color: '#423948' });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.15, 0.54, 7), coat);
  body.position.y = 0.37;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.30, 7), hood);
  head.position.y = 0.75;
  const boots = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.17, 0.1), hood);
  boots.position.y = 0.085;
  group.add(body, head, boots);
  return group;
}

function renderFortress(renderer: THREE.WebGLRenderer, mount: HTMLElement) {
  const play = document.querySelector<HTMLButtonElement>('#play')!;
  const overviewButton = document.querySelector<HTMLButtonElement>('#overview')!;
  const light = document.querySelector<HTMLButtonElement>('#light')!;
  const scrub = document.querySelector<HTMLInputElement>('#scrub')!;
  const caption = document.querySelector<HTMLElement>('#chapter')!;
  const detail = document.querySelector<HTMLElement>('#chapter-detail')!;
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-chapter]')];
  const consolePanel = document.querySelector<HTMLElement>('#controls')!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.12, 160);
  const theme = looks.day;
  const stoneMat = putMaterial(theme.stone, theme.sky);
  const accentMat = putMaterial(theme.accent, theme.sky);
  const rockMat = putMaterial(theme.rock, theme.sky);
  const windowMat = new THREE.MeshBasicMaterial({ color: theme.window });
  const { stages } = buildWindwardFortress({ stoneMat, accentMat, rockMat, windowMat });
  for (const stage of stages) scene.add(stage.group);
  const traveler = figure();
  scene.add(traveler);

  const water = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new THREE.Color(looks.day.water) } },
    vertexShader: `
      varying vec2 vBasin;
      void main() {
        vBasin = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      varying vec2 vBasin;
      void main() {
        float opacity = 1.0 - smoothstep(0.2, 1.0, length(vBasin));
        float bands = 0.98 + 0.02 * sin(vBasin.y * 110.0 + sin(vBasin.x * 16.0));
        gl_FragColor = vec4(tint * bands, opacity * 0.95);
        #include <colorspace_fragment>
      }
    `,
  });
  const basin = new THREE.Mesh(new THREE.PlaneGeometry(190, 170), water);
  basin.rotation.x = -Math.PI / 2;
  basin.position.y = -8.45;
  basin.renderOrder = 1;
  scene.add(basin);

  const texture = createCloudTexture();
  const mist = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0.26, depthWrite: false });
  if (texture) {
    for (const [x, y, z, w, h] of [[-18, -6.4, 7, 26, 5], [8, -7, -14, 30, 6], [19, -5.1, 18, 31, 4.2],
      [2, -6.8, 15, 21, 5], [-16, -2.8, -22, 17, 2.9]]) {
      const cloud = new THREE.Sprite(mist);
      cloud.position.set(x, y, z);
      cloud.scale.set(w, h, 1);
      cloud.renderOrder = 2;
      scene.add(cloud);
    }
  }

  const tours = stages.map(stage => createTour(stage.route));
  let duration = 0;
  const starts = tours.map(tour => {
    const start = duration;
    duration += tour.duration;
    return start;
  });
  scrub.max = String(duration);
  let elapsed = 0;
  let aspect = 1;
  let playing = false;
  let overview = true;
  let lost = false;
  let secondsBefore = 0;
  let frame = 0;
  let activeChapter = -1;
  let night = matchMedia('(prefers-color-scheme: dark)').matches;

  function setTheme() {
    const palette = night ? looks.night : looks.day;
    const root = document.documentElement;
    root.dataset.light = night ? 'night' : 'day';
    root.style.setProperty('--sky', palette.sky[0]);
    root.style.setProperty('--haze', palette.sky[1]);
    applyMaterial(stoneMat, palette.stone, palette.sky);
    applyMaterial(rockMat, palette.rock, palette.sky);
    applyMaterial(accentMat, palette.accent, palette.sky);
    windowMat.color.set(palette.window);
    mist.color.set(palette.cloud);
    water.uniforms.tint.value.set(palette.water);
    light.textContent = night ? '切到日光' : '切到暮色';
    light.setAttribute('aria-pressed', String(night));
    draw();
  }

  function draw() {
    if (lost || document.hidden) return;
    const found = starts.findIndex(start => start > elapsed);
    const chapter = found === -1 ? tours.length - 1 : found - 1;
    const tour = tours[chapter];
    const sample = tour.sample(elapsed - starts[chapter]);
    const { x, y, z } = sample.position;
    traveler.position.set(x, y, z);
    traveler.rotation.y = sample.heading;
    const shot = overview
      ? { eye: { x: 23, y: 19, z: 32 }, target: { x: 0, y: 1.0, z: 5.0 }, span: 37 }
      : shotAt(chapter, sample.progress, sample.position);

    const span = shot.span * Math.max(1, (overview ? 0.91 : 0.8) / aspect);
    camera.position.set(shot.eye.x, shot.eye.y, shot.eye.z);
    camera.lookAt(shot.target.x, shot.target.y, shot.target.z);
    camera.top = span / 2;
    camera.bottom = -camera.top;
    camera.right = span * aspect / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    scrub.value = String(elapsed);

    const next = overview ? -1 : chapter;
    if (next !== activeChapter) {
      activeChapter = next;
      tabs.forEach((button, index) => button.setAttribute('aria-current', index === next ? 'step' : 'false'));
    }
    const heading = overview ? '城堡总览' : visits[chapter][0];
    if (caption.textContent !== heading) {
      caption.textContent = heading;
      detail.textContent = overview ? '从峡谷上的石桥穿过关楼，再沿城墙和庭院登高。' : visits[chapter][1];
    }
    mount.dataset.chapter = overview ? 'overview' : stages[chapter].id;
  }

  function updateControls() {
    play.textContent = playing ? '暂停' : elapsed >= duration ? '重播巡游' : overview ? '开始巡游' : '继续巡游';
    overviewButton.setAttribute('aria-pressed', String(overview));
  }

  function updateAnimation() {
    cancelAnimationFrame(frame);
    secondsBefore = 0;
    updateControls();
    draw();
    if (playing && !lost && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function tick(now: number) {
    if (lost || document.hidden) return;
    if (secondsBefore) elapsed = Math.min(duration, elapsed + Math.min((now - secondsBefore) / 1000, 0.12));
    secondsBefore = now;
    if (elapsed >= duration) {
      playing = false;
      updateControls();
    }
    draw();
    if (playing) frame = requestAnimationFrame(tick);
  }

  play.addEventListener('click', () => {
    if (elapsed >= duration) elapsed = 0;
    overview = false;
    playing = !playing;
    updateAnimation();
  });
  overviewButton.addEventListener('click', () => {
    overview = true;
    playing = false;
    updateAnimation();
  });
  tabs.forEach((tab, index) => tab.addEventListener('click', () => {
    elapsed = starts[index];
    overview = false;
    playing = false;
    updateAnimation();
  }));
  scrub.addEventListener('input', () => {
    elapsed = Number(scrub.value);
    overview = false;
    playing = false;
    updateAnimation();
  });
  light.addEventListener('click', () => {
    night = !night;
    setTheme();
  });
  document.addEventListener('visibilitychange', updateAnimation);
  reduce.addEventListener('change', event => {
    if (event.matches) {
      playing = false;
      updateAnimation();
    }
  });

  function resize() {
    if (lost || !mount.clientWidth || !mount.clientHeight) return;
    aspect = mount.clientWidth / mount.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    draw();
  }

  const observer = new ResizeObserver(resize);
  renderer.domElement.addEventListener('webglcontextlost', () => {
    lost = true;
    playing = false;
    observer.disconnect();
    cancelAnimationFrame(frame);
    delete mount.dataset.ready;
    consolePanel.hidden = true;
    document.querySelector<HTMLElement>('#fallback')!.hidden = false;
  });
  setTheme();
  resize();
  observer.observe(mount);
  consolePanel.hidden = false;
  mount.dataset.ready = 'true';
}

const mount = document.querySelector<HTMLElement>('#scene')!;
const canvas = document.createElement('canvas');
const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
if (context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  mount.append(canvas);
  renderFortress(renderer, mount);
} else {
  document.querySelector<HTMLElement>('#fallback')!.hidden = false;
}
