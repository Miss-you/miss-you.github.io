import * as THREE from 'three';

export function checkEgress(scene, route, endKey) {
  const end = route[endKey];
  const sign = route.support.side;
  const first = endKey === 'start';
  const anchor = first ? route.steps[0] : route.steps.at(-1);
  const next = first ? route.steps[1] : route.steps.at(-2);
  const outsideRun = Math.sign(anchor.z - next.z);
  const origin = { x: anchor.wallX - 0.975 * sign, z: anchor.z };
  const wall = scene.getObjectByName(route.support.mesh);
  const floorNames = [' level paving', ' masonry platform', ' floor trim', ' ledge rock'];
  const floors = floorNames.map(suffix => scene.getObjectByName(end.id + suffix)).filter(Boolean);
  const paving = scene.getObjectByName(end.id + ' level paving');
  const structures = scene.children.filter(o => o.isMesh && !o.userData.isTerraceLink && !floors.includes(o) && o !== wall)
    .map(mesh => ({mesh,box:new THREE.Box3().setFromObject(mesh)}));
  const endZone = new THREE.Box3(
    new THREE.Vector3(origin.x - 15,end.y - 4,origin.z - 15),
    new THREE.Vector3(origin.x + 15,end.y + 5,origin.z + 15)
  );
  const obstacles = structures.filter(o => o.box.intersectsBox(endZone));
  const volumeSolids = obstacles.filter(o => /hall body|townhouse body|square tower|round tower|keep|curtain wall|coping|parapet|floor trim/.test(o.mesh.name));
  const down = new THREE.Vector3(0,-1,0);
  const up = new THREE.Vector3(0,1,0);
  const skyward = new THREE.Vector3(sign,0,0);
  const ray=new THREE.Raycaster();
  const cast = (vector,direction,far,list) => {
    ray.set(vector,direction);
    ray.far=far;
    return ray.intersectObjects(list,false)[0];
  };
  const resolution=0.45;
  const cache=new Map();
  function evaluate(i,k) {
    const key=i+','+k;
    if(cache.has(key))return cache.get(key);
    const x=origin.x-sign*i*resolution;
    const z=origin.z+outsideRun*k*resolution;
    const state={i,k,x,z,ok:false};
    cache.set(key,state);
    const nearSlab = k*resolution < (Math.max(anchor.depth,Math.abs(anchor.z-next.z))+.1)/2+.65;
    if(nearSlab&&i*resolution>.8 && i*resolution<2.25)return state;
    if(k<0 && i*resolution<2.25)return state;
    for(const [dx,dz] of [[0,0],[-.62,0],[.62,0],[0,-.62],[0,.62]]){
      const p = new THREE.Vector3(x+dx,end.y+.58,z+dz);
      const support = cast(p,down,1.16,floors);
      if(!support || Math.abs(support.point.y-end.y)>.5)return state;
      p.y=support.point.y;
      if(!dx&&!dz) {
        state.y=p.y;
        state.paved=support.object===paving || Boolean(paving && cast(new THREE.Vector3(p.x,p.y+.52,p.z),down,.58,[paving]));
      }
      for(const h of [.13,.9,1.7,2.5]){
        const body=new THREE.Vector3(p.x,p.y+h,p.z);
        if(volumeSolids.some(o => o.box.containsPoint(body)))return state;
        const natural = cast(new THREE.Vector3(0,body.y,body.z),skyward,340,[wall]);
        if(!natural || sign*(body.x-natural.point.x)>-.015)return state;
      }
      p.y+=.13;
      if(cast(p,up,2.37,obstacles.filter(o => rayCanReach(p,o.box)).map(o=>o.mesh)))return state;
    }
    state.ok=true;
    return state;
  }
  function rayCanReach(p,box){
    return p.x>=box.min.x&&p.x<=box.max.x&&p.z>=box.min.z&&p.z<=box.max.z&&box.max.y>=p.y&&box.min.y<=p.y+2.37;
  }
  const queue=[];
  const seen=new Set();
  const enter=(i,k) => {
    const key=i+','+k;
    if(seen.has(key))return;
    seen.add(key);
    const n=evaluate(i,k);
    if(n.ok)queue.push(n);
  };
  for(let k=0;k<=2;k++)for(let i=0;i<=1;i++)enter(i,k);
  for(let step=0;step<queue.length;step++){
    const {i,k,x,y,z,paved}=queue[step];
    if(i>=12&&paved)return {ok:true,reached:[x,y,z],tested:cache.size};
    for(const [di,dk] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const a=i+di,b=k+dk;
      if(a<0||a>22||b<-14||b>24)continue;
      const nextCell=evaluate(a,b);
      if(nextCell.ok && Math.abs(nextCell.y-y)<=.49)enter(a,b);
    }
  }
  return {ok:false,tested:cache.size,bestInward:Math.max(-1,...queue.map(n=>n.i)),reachableCells:queue.length};
}
