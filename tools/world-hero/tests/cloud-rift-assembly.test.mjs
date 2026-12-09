import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {west,east,remoteBenches} from '../src/architecture/cloud-rift/heights.mjs';
import {addRiftArchitecture} from '../src/architecture/cloud-rift/assembly.mjs';
import {addCliffStairs} from '../src/architecture/cloud-rift/stairs.mjs';
import {addVerifiedRearLinks} from '../src/architecture/cloud-rift/rear-links.mjs';
import rearRoutes from '../src/architecture/cloud-rift/rear-routes.json';
import {checkEgress} from './cloud-rift-egress.mjs';
import {bridgeProfile,deckHeightAt} from '../src/architecture/cloud-rift/arch.mjs';

import {test} from 'vitest';

test('holds the original terrain and verifies bridge, terrace entrances and stair clearance',()=>{
  const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const palette=Object.fromEntries(['stone','lightStone','darkStone','copper','road','open','roof','greenRoof','deepRoof','fabric'].map(key=>[key,mat]));
  const scene=new THREE.Scene();
  const bridge=addRiftArchitecture(scene,{...palette,rock:mat});
  const travellers=scene.children.filter(o=>o.name==='traveller cloak');
  assert.equal(travellers.length,5);
  for(const traveller of travellers){
    assert(Math.abs(traveller.position.y-deckHeightAt(traveller.position.x)-.78)<.0001,'traveller stands on the cambered deck');
  }
  const terrain=scene.children.filter(item=>item.name.endsWith(' cliff')||item.name.endsWith(' ledge rock'));
  function geologyDigest(){
    const hash=createHash('sha256');
    for(const rock of terrain){
      hash.update(rock.name);
      hash.update(Buffer.from(rock.geometry.getAttribute('position').array.buffer));
      hash.update(JSON.stringify(rock.matrix.toArray()));
    }
    return hash.digest('hex');
  }
  scene.updateMatrixWorld(true);
  const geologyBefore=geologyDigest();
  const fixedObjects=new Set(scene.children);
  const routes=addCliffStairs(scene,palette);

  scene.updateMatrixWorld(true);
  function hits(geo,from,dir,len=2600){
    return new THREE.Raycaster(new THREE.Vector3(...from),new THREE.Vector3(...dir),0,len).intersectObject(geo,true);
  }
  assert.deepEqual([west.length,east.length],[5,6]);
  const cliffs=[scene.getObjectByName('west continuous cliff'),scene.getObjectByName('east continuous cliff')];
  for(const cliff of cliffs){
    const extents=new THREE.Box3().setFromObject(cliff);
    assert(extents.max.y>365);
    assert(extents.max.z-extents.min.z>1900);
  }
  let shelfSamples=0;
  let cutPlinths=0;
  for(const pad of [...west,...east,...remoteBenches]){
    const body=scene.getObjectByName(pad.id+' masonry platform');
    const paving=scene.getObjectByName(pad.id+' level paving');
    assert(body&&paving,pad.id+' masonry and paved level exist');
    const bodyBounds=new THREE.Box3().setFromObject(body);
    const size=bodyBounds.getSize(new THREE.Vector3());
    assert(size.x<=pad.w*.99+.02&&size.z<=pad.d*.92+.02,pad.id+' masonry footprint stays within original limits');
    const pos=body.geometry.getAttribute('position');
    const triangle=new THREE.Triangle();
    let topArea=0;
    for(let i=0;i<pos.count;i+=3){
      triangle.a.fromBufferAttribute(pos,i);
      triangle.b.fromBufferAttribute(pos,i+1);
      triangle.c.fromBufferAttribute(pos,i+2);
      if([triangle.a,triangle.b,triangle.c].every(v=>Math.abs(v.y-bodyBounds.max.y)<.0001))topArea+=triangle.getArea();
    }
    assert(topArea>0 && topArea<size.x*size.z*.998,pad.id+' has a reduced non-rectangular top footprint');
    const spec=[bodyBounds.min.x+.22,bodyBounds.max.x-.22];
    let clipped=0;
    for(const x of spec){
      for(const z of [bodyBounds.min.z+.22,bodyBounds.max.z-.22]){
        if(!hits(body,[x,pad.y+.3,z],[0,-1,0],.75).length)clipped++;
      }
    }
    assert(clipped>=2,pad.id+' turns at multiple corners');
    cutPlinths++;
  }
  for(const pad of [...west,...east,...remoteBenches]){
    const ledge=scene.getObjectByName(pad.id+' ledge rock');
    const cliff=cliffs[pad.side<0?0:1];
    for(const step of [.02,.19,.32]){
      const x=pad.x-pad.side*pad.w*step;
      const first=hits(ledge,[x,pad.y+3,pad.z],[0,-1,0])[0];
      assert(first && Math.abs(first.point.y-(pad.y-.5))<.01,pad.id+' real construction bench');
      shelfSamples++;
    }
    const start=[pad.x-pad.side*pad.w*.36,pad.y-8,pad.z];
    const along=[pad.side,0,0];
    const firstCliff=hits(cliff,start,along)[0];
    const ledgeBack=hits(ledge,start,along).at(-1);
    assert(firstCliff && ledgeBack && firstCliff.distance<ledgeBack.distance-2,pad.id+' rock bench overlaps parent cliff');
    const foot=[pad.x-pad.side*pad.w*.36,pad.y-51,pad.z];
    const ledgeAtDepth=hits(ledge,foot,along)[0];
    const cliffAtDepth=hits(cliff,foot,along)[0];
    if(ledgeAtDepth) assert(cliffAtDepth && ledgeAtDepth.distance>cliffAtDepth.distance-24,pad.id+' lower bench tapers toward its cliff');
  }
  for(const x of [-124,-96,-64,-32,0,32,64,96,124]){
    for(const z of [-4.25,0,4.25]){
      const first=hits(bridge,[x,103,z],[0,-1,0])[0];
      assert(first && Math.abs(first.point.y-deckHeightAt(x))<.003,`continuous deck at ${x},${z}`);
    }
  }
  for(const side of [-1,1]){
    for(const x of [126,128.8,129.1,131,133.5,137.5]){
      for(const z of [-4.25,0,4.25]){
        const top=hits(scene,[side*x,98.5,z],[0,-1,0],8)[0];
        assert(top && Math.abs(top.point.y-deckHeightAt(x))<.008,`flush bridge approach ${side*x}, ${z}`);
      }
    }
  }
  for(const z of [-4.25,0,4.25]){
    for(const side of [-1,1]){
      assert.equal(hits(scene,[side*137,99,z],[-side,0,0],18).length,0,'clear bridge entrances');
    }
    for(let x=-120;x<=120;x+=4){
      const top=deckHeightAt(x);
      assert.equal(hits(bridge,[x,top+.08,z],[0,1,0],2.7).length,0,'open walking lane above cambered deck');
      for(const side of [-1,1]) assert(hits(bridge,[x,top+.84,0],[0,0,side],9).length,'covered bridge sides');
    }
  }
  assert.equal(shelfSamples,51,'all construction benches were sampled');
  assert.equal(cutPlinths,17,'all paved plinths preserve their clipped corners');
  for(const [i,side] of [-1,1].entries()){
    const gateLedge=scene.getObjectByName((i===0?'w4':'e4')+' ledge rock');
    assert.equal(hits(gateLedge,[side*126,91,14],[0,0,-1],28).length,0,'bridge gate ledge stays clear of arch haunch');
  }
  const barrel=bridge.getObjectByName('single arch structural barrel');
  assert(barrel);
  for(const x of [-109,-90,-50,0,50,90,109]){
    const soffit=bridgeProfile(x);
    assert.equal(hits(bridge,[x,soffit-3,34],[0,0,-1],68).length,0,`one open span at ${x}`);
    assert(hits(barrel,[x,soffit+2,34],[0,0,-1],68).length>0,`continuous barrel at ${x}`);
  }
  for(const [i,side] of [-1,1].entries()){
    const from=[side*100,15,0], dir=[side,0,0];
    const rock=hits(cliffs[i],from,dir)[0];
    const masonry=hits(barrel,from,dir).at(-1);
    assert(rock && masonry && rock.distance+2<masonry.distance,'arch springing overlaps its cliff');
  }
  assert.equal(hits(bridge,[0,-20,0],[0,-1,0],600).length,0,'clear vertical drop under the span');
  assert.equal(geologyDigest(),geologyBefore,'original cliff and terrace meshes stay fixed');
  assert.equal(terrain.length,19);
  const namedWards={e2:908,e3:942,w1:924,w2:955};
  for(const [id,before] of Object.entries(namedWards)){
    const paving=scene.getObjectByName(id+' level paving');
    const houses=scene.children.filter(o=>o.name===id+' townhouse body');
    assert(houses.length>=7,id+' street has multiple rows of houses');
    let area=0;
    for(const house of houses){
      const bounds=new THREE.Box3().setFromObject(house);
      const {min,max}=bounds;
      for(const x of [min.x+.1,max.x-.1])for(const z of [min.z+.1,max.z-.1]){
        assert(hits(paving,[x,min.y+.12,z],[0,-1,0],.21).length,id+' house is supported on the current terrace');
      }
      area+=(max.x-min.x)*(max.z-min.z);
    }
    assert(area>before*1.28,id+' increases residential footprint');
  }
  const clearedHouse=scene.children.find(o=>o.name==='hall body'&&o.position.x===-157&&o.position.z===-390);
  assert(clearedHouse,'west rear house preserves its ward and clears the stair');
  const clearHouseBounds=new THREE.Box3().setFromObject(clearedHouse);
  const courtPaving=scene.getObjectByName('wrear2 level paving');
  for(const x of [clearHouseBounds.min.x+.08,clearHouseBounds.max.x-.08]){
    for(const z of [clearHouseBounds.min.z+.08,clearHouseBounds.max.z-.08]){
      assert(hits(courtPaving,[x,67.1,z],[0,-1,0],.2).length,'repositioned house stands on original-size paved court');
    }
  }
  const eastMovedHouse=scene.children.find(o=>o.name==='hall body'&&o.position.y===70&&o.position.z===-373);
  assert(eastMovedHouse,'east rear court retains its small hall');
  const eastCourtPaving=scene.getObjectByName('erear2 level paving');
  const eastHallBounds=new THREE.Box3().setFromObject(eastMovedHouse);
  for(const x of [eastHallBounds.min.x+.06,eastHallBounds.max.x-.06]){
    for(const z of [eastHallBounds.min.z+.06,eastHallBounds.max.z-.06]){
      assert(hits(eastCourtPaving,[x,66.12,z],[0,-1,0],.23).length,'east rear hall stands on original pavement');
    }
  }
  const nearbyHall=scene.children.filter(o=>o!==eastMovedHouse&&o.name==='hall body');
  for(const o of nearbyHall){
    assert(!new THREE.Box3().setFromObject(o).intersectsBox(eastHallBounds),'east rear hall clear of neighboring halls');
  }
  const additions=scene.children.filter(item=>!fixedObjects.has(item));
  assert.equal(scene.children.filter(item=>fixedObjects.has(item)).length,fixedObjects.size,'new stairs preserve pre-existing objects');
  for(const item of additions) item.traverse(node=>{
    if(!node.isMesh)return;
    const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());
    assert(size.y<11 && size.x<4 && size.z<20,'only local stair or low guardrail geometry');
    assert(!/foundation|ledge rock|earth|terrain/i.test(node.name.replace('e6-abbey-plinth','')),'no new geology');
  });
  assert(Array.isArray(routes.flights),'route metadata is present');
  assert.deepEqual(routes.flights.map(flight=>flight.from).sort(),['e6','w5']);
  let traversableEnds=0;
  for(const flight of routes.flights){
    const {id,start,end,from,to,rise,run,treadWidth}=flight;
    assert(rise/run<.60 && treadWidth>=2.5,id+' modest rise and clear walkway width');
    const bottom=scene.getObjectByName(from+' level paving');
    const top=scene.getObjectByName(to);
    assert(bottom&&top,id+' uses original structures as endpoints');
    const direction=Math.sign(end.z-start.z);
    const toe=hits(bottom,[start.x,start.y+.3,start.z-direction*.55],[0,-1,0],.7)[0];
    assert(toe && Math.abs(toe.point.y-start.y)<.01,id+' begins on original terrace paving');
    const apron=hits(top,[end.x,end.y+.3,end.z],[0,-1,0],.7)[0];
    assert(apron && Math.abs(apron.point.y-end.y)<.01,id+' reaches original plinth top');
    const towardWall=Math.sign(end.x-start.x);
    assert.equal(hits(scene,[start.x,end.y+1.08,end.z-direction*.32],[towardWall,0,0],Math.abs(end.x-start.x)+2.9).length,0,id+' upper exit opens onto the original platform');
    const returnGuard=scene.getObjectByName(id+' head return parapet');
    assert(hits(returnGuard,[start.x,end.y+.6,end.z-direction*.82],[0,0,direction],1.2).length,
      id+' straight ahead at head is guarded');
    const stair=scene.getObjectByName(id+' stepped masonry');
    for(let i=0;i<flight.steps;i++){
      const z=start.z+direction*(i+.5)*run/flight.steps;
      const y=start.y+(i+1)*rise/flight.steps;
      for(const offset of [-.65,0,.65]){
        const tread=hits(stair,[start.x+offset,y+.2,z],[0,-1,0],.4)[0];
        assert(tread&&Math.abs(tread.point.y-y)<.01,id+' complete stepped path');
      }
    }
    traversableEnds+=2;
  }
  assert.equal(traversableEnds,4,'both short plinth stairs have usable ends');
  for(const id of ['w1','w2','e2']){
    const paving=scene.getObjectByName(id+' level paving');
    const landing=scene.getObjectByName(id+' entry stair landing');
    const steps=scene.children.filter(o=>o.name===id+' entry stair step');
    const body=scene.children.filter(o=>/townhouse body|square tower|round tower|curtain wall/.test(o.name))
      .map(o=>[o.name,new THREE.Box3().setFromObject(o)]);
    const trouble=[];
    for(const o of [landing,...steps]){
      const extent=new THREE.Box3().setFromObject(o);
      for(const z of [extent.min.z+.06,(extent.min.z+extent.max.z)/2,extent.max.z-.06]){
        for(const x of [extent.min.x+.018,(extent.min.x+extent.max.x)/2,extent.max.x-.018]){
          if(!hits(paving,[x,extent.min.y+.16,z],[0,-1,0],.24).length)trouble.push('off paved court');
          for(const y of [extent.max.y+.14,extent.max.y+1.25,extent.max.y+2.5]){
            if(body.some(([,bb])=>bb.containsPoint(new THREE.Vector3(x,y,z))))trouble.push('inside existing structure');
          }
        }
      }
    }
    const box=new THREE.Box3().setFromObject(steps.at(-1));
    for(const offset of [-.75,0,.75]){
      if(body.some(([,bb])=>bb.containsPoint(new THREE.Vector3(box.max.x+.55,box.min.y+.8,landing.position.z+offset))))trouble.push('foot corridor obstructed');
    }
    assert.deepEqual([...new Set(trouble)],[],id+' entry stair keeps clear paved approach');
    assert.equal(steps.length,3,id+' three visible treads followed by the porch step');
    const levels=steps.map(o=>new THREE.Box3().setFromObject(o).max.y).reverse();
    levels.unshift(box.min.y);
    levels.push(new THREE.Box3().setFromObject(landing).max.y);
    for(let j=1;j<levels.length;j++)assert(levels[j]-levels[j-1]>.2&&levels[j]-levels[j-1]<.32,id+' short even risers');
    assert(scene.getObjectByName(id+' entry stair door'),id+' visible existing-building entry');
  }
  const linked=addVerifiedRearLinks(scene,palette,rearRoutes);
  scene.updateMatrixWorld(true);
  assert.equal(linked.routes.length,rearRoutes.length,'materialize each verified cliff link');
  assert.equal(geologyDigest(),geologyBefore,'new links also keep all original terrain');
  assert.equal(geologyBefore,'700430b1c98681f141df3ad13c9cf367069517cb616009064aa98df34ccf73c5');
  const bad=[];
  const matrix=new THREE.Matrix4();
  for(const path of linked.routes){
    const wall=scene.getObjectByName(path.support.mesh);
    const side=path.support.side;
    const firstIssue=bad.length;
    const root=scene.getObjectByName(`rear_link_${path.start.id}_${path.end.id}`);
    const [stair,rails]=root.children;
    assert(path.end.y-path.start.y>=40,'significant elevation change');
    assert(path.flights.length>=Math.ceil((path.end.y-path.start.y)/(.48*14)),'enough flights to keep climb reasonable');
    for(const flight of path.flights){
      assert(flight.risers<=14 && flight.riserHeight<=.48,'limits on steep uninterrupted flights');
      const nodes=path.steps.slice(flight.startStep,flight.endStep+1);
      assert(nodes.every(n=>n.depth>=.79&&n.kind==='flight'),'continuous treads near nominal human-scale depth');
    }
    const flat=path.landings.filter(l=>l.kind==='rest');
    assert.equal(flat.length,path.flights.length-1);
    for(const landing of flat){
      const nodes=path.steps.slice(landing.startStep,landing.endStep+1);
      assert(nodes.every(n=>n.y===nodes[0].y),'rest landing is actually level');
      assert(nodes.reduce((depth,n)=>depth+n.depth,0)>=1.98,'usable depth at each rest');
    }
    const openings=path.support.courtOpenings || [];
    const omitted=new Set(path.support.openRailSteps || []);
    assert.deepEqual([...omitted].sort((a,b)=>a-b),openings.flatMap(o=>o.stepIndices).sort((a,b)=>a-b),'curb openings match verified landings');
    assert(stair.count===path.steps.length&&rails.count===path.steps.length-omitted.size,'rendered all verified treads and curb runs');
    let railIndex=0;
    const oldSolids=scene.children.filter(o=>!o.userData.isTerraceLink&&o!==bridge);
    const occupied=scene.children.filter(o=>o.isMesh&&/hall body|townhouse body|square tower|round tower|keep|curtain wall/.test(o.name))
      .map(o=>({name:o.name,box:new THREE.Box3().setFromObject(o)}));
    path.steps.forEach((st,i)=>{
      stair.getMatrixAt(i,matrix);
      stair.geometry.computeBoundingBox();
      const box=stair.geometry.boundingBox.clone().applyMatrix4(matrix);
      const inside=side===1?box.max.x:box.min.x;
      const outside=side===1?box.min.x:box.max.x;
      const proposedX=(inside+outside)/2;
      for(const z of [st.z,st.z-(box.max.z-box.min.z)*.36,st.z+(box.max.z-box.min.z)*.36]){
        const face=hits(wall,[0,st.y-.16,z],[side,0,0],330)[0];
        if(!face||side*(inside-face.point.x)<.15)bad.push(['no physical wall embed',i,z]);
      }
      for(const offset of [-.78,0,.78]){
        for(const z of [st.z,st.z-(box.max.z-box.min.z)*.32,st.z+(box.max.z-box.min.z)*.32]){
          for(const dy of [.15,.9,1.7,2.5]){
            const walker=new THREE.Vector3(proposedX+offset,st.y+dy,z);
            const occlusion=occupied.find(o=>o.box.containsPoint(walker));
            if(occlusion)bad.push(['inside existing building or wall',i,occlusion.name]);
            const native=hits(wall,[0,walker.y,z],[side,0,0],340)[0];
            if(native&&side*(walker.x-native.point.x)>-.015)bad.push(['inside original cliff',i]);
          }
        }
        const ray=new THREE.Raycaster(new THREE.Vector3(proposedX+offset,st.y+.13,st.z),new THREE.Vector3(0,1,0),.01,2.5);
        const hit=ray.intersectObjects(oldSolids,true)[0];
        if(hit)bad.push(['headroom',i,hit.object.name,+hit.distance.toFixed(2)]);
        if(ray.intersectObject(stair).some(h=>h.instanceId!==i))bad.push(['self-intersecting tread',i]);
      }
      if(i>0){
        const prev=path.steps[i-1];
        const prevMatrix=new THREE.Matrix4();
        stair.getMatrixAt(i-1,prevMatrix);
        const previousBox=stair.geometry.boundingBox.clone().applyMatrix4(prevMatrix);
        const [prevLen,len]=[previousBox.max.z-previousBox.min.z,box.max.z-box.min.z];
        if(Math.abs(st.z-prev.z)>(prevLen+len)*.5+.005) bad.push(['gap between treads',i]);
        if(st.y-prev.y>.49 || st.y<prev.y-.005)bad.push(['unexpected rise',i]);
      }
      if(omitted.has(i))return;
      rails.getMatrixAt(railIndex,matrix);
      railIndex++;
      rails.geometry.computeBoundingBox();
      const cap=rails.geometry.boundingBox.clone().applyMatrix4(matrix);
      if(cap.max.y-box.max.y<.68||cap.min.y>box.max.y+.05) bad.push(['parapet',i]);
    });
    for(const end of [path.start,path.end]){
      const landing=scene.getObjectByName(end.mesh);
      const hit=hits(landing,[end.x,end.y+.4,end.z],[0,-1,0],.65)[0];
      if(!hit||Math.abs(hit.point.y-end.y)>.04)bad.push(['endpoint ground',end.id]);
    }
    const misses=bad.slice(firstIssue);
    for(const opening of openings){
      const floor=scene.getObjectByName(opening.terraceId+' level paving');
      assert(floor&&opening.openWidth>=2.7&&opening.openWidth<=4.2,'side passage opens onto existing paving');
      const span=opening.publicEndX-opening.treadCenterX;
      const xFirst=opening.treadCenterX;
      for(let t=0;t<=1;t+=.05){
        const x=xFirst+t*span;
        for(const z of [opening.zCenter-.8,opening.zCenter,opening.zCenter+.8]){
          const footing=hits(floor,[x,opening.y+.5,z],[0,-1,0],.9)[0];
          assert(footing&&Math.abs(footing.point.y-opening.y)<=.49,'full-width existing paving across curb opening');
          assert.equal(hits(rails,[x,footing.point.y+.25,z],[0,1,0],2.2).length,0,'no rail across the court opening');
          for(const h of [.2,.9,1.7,2.5]){
            const p=new THREE.Vector3(x,footing.point.y+h,z);
            assert(!occupied.some(o=>o.box.containsPoint(p)),'no building blocks the court opening');
            const native=hits(wall,[0,p.y,p.z],[side,0,0],340)[0];
            assert(native&&side*(x-native.point.x)<=-.015,'court opening remains outside the rock');
          }
          assert.equal(new THREE.Raycaster(
            new THREE.Vector3(x,footing.point.y+.13,z),new THREE.Vector3(0,1,0),.01,2.37
          ).intersectObjects(oldSolids,true).length,0,'court opening has headroom');
        }
      }
    }
    const egress=Object.fromEntries(['start','end'].map(key=>[key,checkEgress(scene,path,key)]));
    for(const key of ['start','end']){
      const hasSideExit=openings.some(o=>o.terraceId===path[key].id);
      assert(hasSideExit||egress[key].ok,'stair reaches public paving at '+path[key].id);
    }

    const byKind=Object.create(null);
    for(const [type,i,detail] of misses){
      if(!byKind[type])byKind[type]={count:0,first:[i,detail],last:[i,detail]};
      byKind[type].count++;
      byKind[type].last=[i,detail];
    }
    assert.equal(misses.length,0,JSON.stringify({pair:[path.start.id,path.end.id],byKind}));
  }
  assert.equal(bad.length,0,JSON.stringify(bad.slice(0,14)));
}, 15_000);
