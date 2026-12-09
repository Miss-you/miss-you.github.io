import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { coastalAir } from './coastal-air';
import { createGallery, packMeshes, travelerFigure } from './gallery';
import { buildCapeCastle, type CapePieceId } from './site';
import { chapters, pieces, views, type Shot } from './viewpoints';
import { shoreBreakers } from './surf';
import { createSurvey } from './survey';
import { stageCamera } from './stage-camera';
import { mainWalkCamera, walkCamera } from './walk-camera';
import { makeWalks, sectionAt, standingHeight, type SideWalkId, type WalkId } from './walks';

type View = keyof typeof views;
type Mode = { id: 'site'; view: View; focus?: CapePieceId } | { id: 'piece'; piece: CapePieceId } | { id: 'tour' };

const mount = document.querySelector<HTMLElement>('#model')!;
const fallback = document.querySelector<HTMLElement>('#fallback')!;

function showExhibit(renderer: THREE.WebGLRenderer) {
  const mist = document.documentElement.dataset.look === 'mist';
  const { scene, mats, water, illuminate } = createGallery(mist);
  const air = coastalAir(water.position.y);
  scene.add(air.shore, air.clouds);
  const castle = buildCapeCastle(mats);
  const assembled = new THREE.Group();
  assembled.add(packMeshes(castle.landform), ...castle.stages.map(stage => packMeshes(stage.group)));
  const { lace, color: surf } = shoreBreakers(castle.landform,
    new Set([mats.rockMat, mats.shaleMat, mats.lichenMat]), water.position.y);
  assembled.add(lace);
  const traveler = travelerFigure();
  assembled.add(traveler.figure);
  scene.add(assembled);

  const roomLight = new THREE.PointLight('#ffc894', 22, 13, 2);
  roomLight.position.set(0.5, 8.3, -12);
  roomLight.visible = false;
  scene.add(roomLight);

  const plinth = new THREE.Mesh(new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ color: '#9d9483', roughness: 1 }));
  plinth.rotation.x = -Math.PI / 2;
  plinth.receiveShadow = true;
  scene.add(plinth);

  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.15, 300);
  const interiorEye = new THREE.PerspectiveCamera(73, 1, 0.055, 120);
  const walkerEye = new THREE.PerspectiveCamera(67, 1, 0.055, 260);
  const orbit = new OrbitControls(eye, renderer.domElement);
  orbit.enableDamping = false;
  orbit.enablePan = false;
  orbit.minZoom = 0.58;
  orbit.maxZoom = 4;
  orbit.maxPolarAngle = Math.PI * 0.49;
  orbit.rotateSpeed = 0.77;
  orbit.zoomSpeed = 0.76;

  const workbench = document.querySelector<HTMLElement>('#workbench')!;
  const play = document.querySelector<HTMLButtonElement>('#play')!;
  const light = document.querySelector<HTMLButtonElement>('#light')!;
  const scrub = document.querySelector<HTMLInputElement>('#scrub')!;
  const speed = document.querySelector<HTMLSelectElement>('#speed')!;
  const walkView = document.querySelector<HTMLSelectElement>('#walk-view')!;
  const routePicker = document.querySelector<HTMLSelectElement>('#walk-route')!;
  const mainStages = document.querySelector<HTMLElement>('#main-stages')!;
  const place = document.querySelector<HTMLElement>('#place')!;
  const purpose = document.querySelector<HTMLElement>('#purpose')!;
  const details = document.querySelector<HTMLElement>('#details')!;
  const meter = document.querySelector<HTMLElement>('#meter')!;
  const surveyCanvas = document.querySelector<HTMLCanvasElement>('#route-map')!;
  const surveyButton = document.querySelector<HTMLButtonElement>('#survey-control')!;
  const locate = document.querySelector<HTMLButtonElement>('#locate')!;
  const survey = createSurvey(surveyCanvas, castle);
  const viewButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-view]')];
  const pieceButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-piece]')];
  const chapterButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-chapter]')];

  const modeCopy = {
    approach: ['城堡总览', '从海桥一侧俯看，由低处的关楼读到主殿、侧翼和最高的钟塔。'],
    plan: ['垂直俯视', '金线标出巡游路线，数字对应右栏。金色虚线穿过主殿，浅色虚线是厨房、档案塔和文书廊的支路。'],
    bridge: ['桥头仰望', '关楼遮住第一重院落。钟楼、主殿山墙和方塔从三处高地依次升起。'],
    coast: ['北岸外墙', '从海面背看城堡，望台和两端的塔楼收住主殿后方。'],
  } satisfies Record<View, [string, string]>;

  const walks = makeWalks(castle);
  const itinerary = walks.main;
  const treads = castle.stages.map(stage => stage.boxes.filter(box => box.tag === 'cape stair tread'));
  const selectedRoute = (): WalkId => Object.prototype.hasOwnProperty.call(walks, routePicker.value)
    ? routePicker.value as WalkId : 'main';
  let walkId = selectedRoute();
  let primaryCamera = walkId === 'main' ? walkView.value : 'stage';
  let reportedSide: SideWalkId | undefined;

  function syncWalkControls() {
    const main = walkId === 'main';
    routePicker.value = walkId;
    mainStages.hidden = !main;
    walkView.disabled = !main;
    walkView.value = main ? primaryCamera : 'walk';
    scrub.max = String(walks[walkId].duration);
  }
  syncWalkControls();
  const inspections = new Map<CapePieceId, { group: THREE.Group; shot: Shot; floor: number }>();
  let inspected: THREE.Group | undefined;
  let mode: Mode = { id: 'site', view: 'approach' };
  let aspect = 1;
  let height = views.approach.height;
  let elapsed = 0;
  let activeChapter = -1;
  let playing = false;
  let lost = false;
  let ready = false;
  let mapEnabled = true;
  let night = matchMedia('(prefers-color-scheme: dark)').matches;
  let frame = 0;
  let previousTime = 0;
  let slowFrames = 0;
  let resolutionScale = 1;
  let activeCamera: THREE.Camera = eye;

  renderer.setClearAlpha(0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.setAttribute('aria-label', '岬上堡垒三维模型。总览和拆解模式可用方向键旋转，按加号或减号缩放。');
  renderer.domElement.setAttribute('aria-describedby', 'keys');
  renderer.domElement.tabIndex = 0;
  mount.prepend(renderer.domElement);

  function draw() {
    if (!ready || lost || document.hidden || !mount.clientWidth || !mount.clientHeight) return;
    renderer.render(scene, activeCamera);
    if (mode.id === 'site' && mode.view === 'plan' && mapEnabled) {
      survey(activeCamera, mount.clientWidth, mount.clientHeight, mode.focus);
    }
  }

  function fit() {
    const ratio = mode.id === 'piece' ? 1.06 : mode.id === 'tour' ? 1.1 : mode.view === 'plan' ? 0.72 : 1.33;
    const span = height * Math.max(1, ratio / aspect);
    eye.top = span / 2;
    eye.bottom = -eye.top;
    eye.right = span * aspect / 2;
    eye.left = -eye.right;
    eye.updateProjectionMatrix();
    interiorEye.aspect = aspect;
    interiorEye.updateProjectionMatrix();
    walkerEye.aspect = aspect;
    walkerEye.updateProjectionMatrix();
  }

  function setShot(shot: Shot) {
    height = shot.height;
    fit();
    if (shot.interior) {
      activeCamera = interiorEye;
      interiorEye.position.set(...shot.eye);
      interiorEye.lookAt(...shot.target);
      return;
    }
    activeCamera = eye;
    eye.zoom = 1;
    eye.position.set(...shot.eye);
    if (mode.id === 'tour') {
      eye.lookAt(...shot.target);
    } else {
      orbit.target.set(...shot.target);
      orbit.maxPolarAngle = mode.id === 'site' && mode.view === 'plan' ? 0.63 : Math.PI * 0.49;
      orbit.update();
    }
    eye.updateProjectionMatrix();
  }

  function report(zone: string, title: string, content: string) {
    place.textContent = title;
    purpose.textContent = zone;
    details.textContent = content;
  }

  function placeTraveler(index: number, time = elapsed - itinerary.sections[index].start) {
    const sample = itinerary.sections[index].tour.sample(time);
    const { x, z } = sample.position;
    traveler.figure.position.set(x, standingHeight(sample.position, treads[index]), z);
    traveler.figure.rotation.y = sample.heading;
    traveler.feet.forEach((foot, step) => {
      foot.position.z = 0.022 + (playing ? Math.sin(elapsed * 8 + step * Math.PI) * 0.073 : 0);
    });
    return sample;
  }

  function paintTime() {
    scrub.value = String(elapsed);
    const time = Math.round(elapsed);
    const total = Math.round(walks[walkId].duration);
    const format = (sec: number) => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    if (meter.dataset.time !== String(time)) {
      meter.dataset.time = String(time);
      meter.textContent = format(time) + ' / ' + format(total);
    }
  }

  function firstPerson(pose: ReturnType<typeof walkCamera>) {
    activeCamera = walkerEye;
    walkerEye.position.set(...pose.eye);
    walkerEye.lookAt(...pose.target);
    traveler.figure.visible = false;
  }

  function updateTour() {
    paintTime();
    const route = walks[walkId];
    if (route.id !== 'main') {
      const pose = walkCamera(route.tour, elapsed, route.look, { finishAt: route.finishAt });
      firstPerson(pose);
      roomLight.visible = route.id === 'archive' && pose.eye[0] > -5.15 && pose.eye[2] < -13;
      if (reportedSide !== route.id) {
        reportedSide = route.id;
        report('支路巡游', route.label, route.description);
        mount.dataset.chapter = route.id;
      }
      return;
    }
    const index = sectionAt(itinerary, elapsed);
    const { progress } = placeTraveler(index);
    const id = itinerary.sections[index].id;
    const walking = walkView.value === 'walk';
    traveler.figure.visible = !walking;
    if (walking) firstPerson(mainWalkCamera(itinerary, elapsed));
    const newStage = index !== activeChapter;
    if (!walking && (newStage || !reduceMotion.matches)) setShot(stageCamera(id, reduceMotion.matches ? 0 : progress));
    if (!newStage) return;
    const chapter = chapters[id];
    activeChapter = index;
    roomLight.visible = Boolean(chapter.shot.interior);
    report('沿路巡游', chapter.label, chapter.description);
    mount.dataset.chapter = id;
    chapterButtons.forEach((button, i) => button.setAttribute('aria-current', i === index ? 'step' : 'false'));
  }

  function inspectPiece(id: CapePieceId) {
    let selected = inspections.get(id);
    if (!selected) {
      const root = castle.pieces.find(piece => piece.id === id)!.group;
      const specimen = packMeshes(root, false);
      const bounds = new THREE.Box3().setFromObject(specimen);
      const center = bounds.getCenter(new THREE.Vector3());
      specimen.position.copy(center).negate();
      const size = bounds.getSize(new THREE.Vector3());
      const angle = pieces[id].angle;
      const distance = Math.max(size.length(), 4.5) * 1.6;
      const shot = {
        eye: new THREE.Vector3(...angle).normalize().multiplyScalar(distance).toArray(),
        target: [0, 0, 0],
        height: Math.max(size.y * 1.26, Math.hypot(size.x, size.z) * 0.93, 3),
      } satisfies Shot;
      selected = { group: specimen, shot, floor: -size.y / 2 - 0.025 };
      selected.group.visible = false;
      inspections.set(id, selected);
      scene.add(selected.group);
    }
    inspected = selected.group;
    inspected.visible = true;
    plinth.position.y = selected.floor;
    setShot(selected.shot);
    const info = pieces[id];
    report(info.use, info.label, info.description);
  }

  function controls() {
    play.textContent = playing ? '暂停' : elapsed >= walks[walkId].duration ? '重新巡游' : mode.id !== 'tour' || elapsed === 0 ? '开始巡游' : '继续巡游';
    mount.dataset.playing = String(playing);
  }

  function canvasSize() {
    if (lost || !mount.clientWidth || !mount.clientHeight) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.45) * resolutionScale);
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
  }

  function quality(scale: number) {
    if (scale === resolutionScale) return;
    resolutionScale = scale;
    canvasSize();
  }

  function startFrame(now: number) {
    const duration = walks[walkId].duration;
    if (previousTime) {
      const interval = (now - previousTime) / 1000;
      elapsed = Math.min(duration, elapsed + Math.min(interval, 0.35) * Number(speed.value));
      // A slow renderer trades resolution during motion. Still views use the original drawing size.
      if (resolutionScale === 1) {
        slowFrames = interval > 0.055 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
        if (slowFrames >= 7) quality(interval > 0.087 ? 0.65 : 0.76);
      }
    }
    previousTime = now;
    if (elapsed >= duration) {
      playing = false;
      quality(1);
      controls();
    }
    updateTour();
    draw();
    if (playing) frame = requestAnimationFrame(startFrame);
  }

  function animate() {
    cancelAnimationFrame(frame);
    previousTime = 0;
    slowFrames = 0;
    if (!playing) quality(1);
    controls();
    draw();
    if (playing && !lost && !document.hidden) frame = requestAnimationFrame(startFrame);
  }

  function select(next: Mode) {
    mode = next;
    activeChapter = -1;
    reportedSide = undefined;
    roomLight.visible = false;
    if (inspected) inspected.visible = false;
    assembled.visible = next.id !== 'piece';
    plinth.visible = next.id === 'piece';
    water.visible = assembled.visible;
    air.shore.visible = next.id === 'tour' || next.id === 'site' && next.view === 'bridge';
    air.clouds.visible = air.shore.visible;
    orbit.enabled = next.id !== 'tour';
    mount.dataset.mode = next.id;
    mount.dataset.route = walkId;
    surveyButton.hidden = next.id !== 'site' || next.view !== 'plan';
    surveyCanvas.hidden = surveyButton.hidden || !mapEnabled;
    locate.hidden = next.id !== 'piece';
    delete mount.dataset.chapter;
    viewButtons.forEach(button => button.setAttribute('aria-pressed', String(next.id === 'site' && next.view === button.dataset.view)));
    pieceButtons.forEach(button => button.setAttribute('aria-pressed', String(next.id === 'piece' && next.piece === button.dataset.piece)));
    chapterButtons.forEach(button => button.setAttribute('aria-current', 'false'));
    renderer.shadowMap.needsUpdate = true;
    if (next.id === 'site') {
      traveler.figure.visible = true;
      placeTraveler(0, 0);
      setShot(views[next.view]);
      if (next.focus) {
        const info = pieces[next.focus];
        report('所在位置', info.label, info.description);
      } else report('建筑群', ...modeCopy[next.view]);
    } else if (next.id === 'piece') {
      inspectPiece(next.piece);
    } else {
      updateTour();
    }
    animate();
  }

  function theme() {
    illuminate(night);
    air.palette(night);
    if (mist) plinth.material.color.set(night ? '#4e6074' : '#a0abad');
    surf.set(night ? '#64819a' : '#d4ddd0');
    document.documentElement.dataset.light = night ? 'night' : 'day';
    light.textContent = night ? '日光' : '暮色';
    renderer.shadowMap.needsUpdate = true;
    draw();
  }

  surveyButton.addEventListener('click', () => {
    mapEnabled = !mapEnabled;
    surveyCanvas.hidden = !mapEnabled;
    surveyButton.setAttribute('aria-pressed', String(mapEnabled));
    draw();
  });
  locate.addEventListener('click', () => {
    if (mode.id !== 'piece') return;
    const focus = mode.piece;
    resetTour();
    mapEnabled = true;
    surveyButton.setAttribute('aria-pressed', 'true');
    select({ id: 'site', view: 'plan', focus });
    renderer.domElement.focus({ preventScroll: true });
    revealViewport();
  });
  orbit.addEventListener('change', draw);
  renderer.domElement.addEventListener('keydown', event => {
    if (!orbit.enabled) return;
    const angle = new THREE.Spherical().setFromVector3(eye.position.clone().sub(orbit.target));
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') angle.theta += event.key === 'ArrowLeft' ? 0.13 : -0.13;
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') angle.phi += event.key === 'ArrowDown' ? 0.1 : -0.1;
    else if (event.key === '+' || event.key === '=' || event.key === '-') {
      eye.zoom = THREE.MathUtils.clamp(eye.zoom * (event.key === '-' ? 0.88 : 1.14), orbit.minZoom, orbit.maxZoom);
      eye.updateProjectionMatrix();
    } else return;
    event.preventDefault();
    eye.position.copy(orbit.target).add(new THREE.Vector3().setFromSpherical(angle.makeSafe()));
    orbit.update();
    draw();
  });

  function resetTour() {
    playing = false;
    elapsed = 0;
    scrub.value = '0';
    meter.textContent = '0:00';
    delete meter.dataset.time;
    paintTime();
  }

  viewButtons.forEach(button => button.addEventListener('click', () => {
    resetTour();
    select({ id: 'site', view: button.dataset.view as View });
  }));
  function revealViewport() {
    if (matchMedia('(max-width: 690px)').matches && mount.getBoundingClientRect().bottom < 110) {
      mount.scrollIntoView({ block: 'start', behavior: reduceMotion.matches ? 'instant' : 'smooth' });
    }
  }

  pieceButtons.forEach(button => button.addEventListener('click', () => {
    playing = false;
    select({ id: 'piece', piece: button.dataset.piece as CapePieceId });
    revealViewport();
  }));
  chapterButtons.forEach((button, index) => button.addEventListener('click', () => {
    if (walkId !== 'main') {
      walkId = 'main';
      syncWalkControls();
    }
    elapsed = itinerary.sections[index].start;
    playing = false;
    select({ id: 'tour' });
    revealViewport();
  }));
  function chooseWalk() {
    if (walkId === 'main') primaryCamera = walkView.value;
    walkId = selectedRoute();
    syncWalkControls();
    resetTour();
    select({ id: 'tour' });
    revealViewport();
  }

  routePicker.addEventListener('change', chooseWalk);
  window.addEventListener('pageshow', () => {
    if (selectedRoute() !== walkId) chooseWalk();
  });
  walkView.addEventListener('change', () => {
    playing = false;
    select({ id: 'tour' });
  });
  scrub.addEventListener('input', () => {
    elapsed = Number(scrub.value);
    playing = false;
    if (mode.id !== 'tour') select({ id: 'tour' });
    else {
      updateTour();
      animate();
    }
  });
  play.addEventListener('click', () => {
    if (lost) return;
    if (elapsed >= walks[walkId].duration) elapsed = 0;
    playing = !playing;
    if (mode.id !== 'tour') select({ id: 'tour' });
    else {
      updateTour();
      animate();
    }
    if (playing) revealViewport();
  });
  light.addEventListener('click', () => {
    night = !night;
    theme();
  });

  function resize() {
    if (lost || !mount.clientWidth || !mount.clientHeight) return;
    aspect = mount.clientWidth / mount.clientHeight;
    canvasSize();
    fit();
    draw();
  }

  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    playing = false;
    animate();
    workbench.inert = true;
    fallback.hidden = false;
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false;
    fallback.hidden = true;
    workbench.inert = false;
    renderer.shadowMap.needsUpdate = true;
    resize();
    animate();
  });
  document.addEventListener('visibilitychange', animate);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  reduceMotion.addEventListener('change', event => {
    if (event.matches && playing) {
      playing = false;
      animate();
    }
  });
  new ResizeObserver(resize).observe(mount);
  workbench.hidden = false;
  theme();
  resize();
  paintTime();
  select(walkId === 'main' ? mode : { id: 'tour' });
  ready = true;
  draw();
  workbench.inert = false;
  mount.dataset.ready = 'true';
}

try {
  showExhibit(new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }));
} catch (error) {
  console.error(error);
  fallback.hidden = false;
}
