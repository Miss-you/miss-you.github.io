import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {addCliffs,west,east} from './heights.mjs';
import {addFortresses,DISTRICT_CAMERAS} from './forts.mjs';
import {addVerifiedRearLinks} from './rear-links.mjs';
import rearRoutes from './rear-routes.json';
import {addCliffStairs, STAIR_VIEWS} from './stairs.mjs';
import {addSingleArch,deckHeightAt} from './arch.mjs';
import {addCloudBanks,makeMaterials,mistColor} from './atmosphere.mjs';

const host=document.querySelector('#stage');
let renderer;
let controls;

function startScene(){
  const scene=new THREE.Scene();
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  host.append(renderer.domElement);
  scene.fog=new THREE.Fog(mistColor,245,1570);
  scene.add(new THREE.HemisphereLight('#faf0f5','#8c7899',2.15));
  const sun=new THREE.DirectionalLight('#ffdfbf',2.30);
  sun.position.set(38,388,334);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.00025;
  sun.shadow.normalBias=.38;
  Object.assign(sun.shadow.camera,{near:12,far:780,left:-284,right:285,top:260,bottom:-217});
  scene.add(sun);

  const mats=makeMaterials();
  addCliffs(scene,mats.rock);
  addFortresses(scene,mats);
  addCliffStairs(scene,mats);
  addSingleArch(scene,mats);
  for(const object of scene.children){
    if(object.name.startsWith('traveller')&&object.position.y>96){
      object.position.y+=deckHeightAt(object.position.x)-96;
    }
  }
  addVerifiedRearLinks(scene,mats,rearRoutes);
  addCloudBanks(scene);
  const cliffView=rearRoutes[0].view;

  const camera=new THREE.PerspectiveCamera(49,1,.15,2500);
  controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=false;
  controls.enablePan=false;
  controls.minDistance=12;
  controls.maxDistance=960;
  controls.minPolarAngle=.07;
  controls.maxPolarAngle=Math.PI*.9;
  const views={
    group:{eye:[-30,147,274],target:[3,101,-85],fov:66},
    ledges:{eye:[-8,153,488],target:[0,54,-70],fov:60},
    stairs:STAIR_VIEWS['w5-keep-plinth'],
    'east-stairs':STAIR_VIEWS['e6-abbey-plinth'],
    bridge:{eye:[-93,99.3+deckHeightAt(-93)-96,2],target:[135,122,-20],fov:65},
    'west-cliff-entry':{eye:[-170,102,-404],target:[-172,70,-393],fov:56},
    'cliff-rest':{eye:[-154,123,-319],target:[-179,94,-329],fov:55},
    'entry-stairs':{eye:[189,-10,83],target:[173,-18,72],fov:54},
    'cliff-path':{eye:Object.values(cliffView.eye),target:Object.values(cliffView.target),fov:cliffView.fov},
    wards:{eye:DISTRICT_CAMERAS.e2.position,target:DISTRICT_CAMERAS.e2.target,fov:51},
    drop:{eye:[-13,99.5+deckHeightAt(-13)-96,7.2],target:[-21,-173,65],fov:66},
    underside:{eye:[27,-101,218],target:[1,69,-63],fov:72},
  };
  const eastCliffView=rearRoutes[1].view;
  views['east-cliff-route']={eye:Object.values(eastCliffView.eye),target:Object.values(eastCliffView.target),fov:eastCliffView.fov};
  let current='group';
  const collisionLabel=new THREE.Vector3();
  const labels=[...west,...east].map(spec=>{
    const tag=document.createElement('span');
    tag.className='ledge-label';
    tag.textContent=(spec.side<0?'西':'东')+spec.id.at(-1)+' · '+spec.name;
    host.append(tag);
    return {spec,tag};
  });
  function render(){
    renderer.render(scene,camera);
    for(const {spec,tag} of labels){
      if(current!=='ledges'){tag.hidden=true; continue;}
      collisionLabel.set(spec.x+spec.side*spec.w*.28,spec.y+4.8,spec.z+spec.d*.44).project(camera);
      tag.hidden=Math.abs(collisionLabel.x)>.97||Math.abs(collisionLabel.y)>.92||collisionLabel.z>1;
      if(!tag.hidden){
        tag.style.left=`${(collisionLabel.x*.5+.5)*100}%`;
        tag.style.top=((.5-collisionLabel.y*.5)*100)+'%';
      }
    }
  }
  function updateFraming(){
    const scale=(['group','ledges','east-cliff-route'].includes(current))?Math.max(1,1.29/camera.aspect):1;
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(views[current].fov*.5))*scale));
    camera.updateProjectionMatrix();
  }
  function select(id){
    current=id;
    camera.position.set(...views[id].eye);
    controls.target.set(...views[id].target);
    updateFraming();
    controls.update();
    for(const button of document.querySelectorAll('[data-view]')){
      button.setAttribute('aria-pressed',String(button.dataset.view===id));
    }
    render();
  }
  function resize(){
    const {width,height}=host.getBoundingClientRect();
    if(!width||!height)return;
    camera.aspect=width/height;
    updateFraming();
    renderer.setSize(width,height);
    render();
  }
  const mayView=new URLSearchParams(location.search).get('view');
  select(mayView&&Object.hasOwn(views,mayView)?mayView:'group');
  resize();
  new ResizeObserver(resize).observe(host);
  for(const button of document.querySelectorAll('[data-view]'))button.addEventListener('click',()=>select(button.dataset.view));
  controls.addEventListener('change',render);
  host.dataset.ready='true';
}

try {
  startScene();
} catch (error) {
  controls?.dispose();
  renderer?.dispose();
  renderer?.domElement.remove();
  host.querySelectorAll('.ledge-label').forEach(label=>label.remove());
  console.warn('Cloud Rift 3D scene could not start.', error);
}
