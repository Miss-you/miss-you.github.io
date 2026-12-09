import * as THREE from 'three';
import {west,east,remoteBenches} from './heights.mjs';
import {deckHeightAt} from './arch.mjs';

export const DISTRICT_CAMERAS={
  e2:{position:[102,-2,102],target:[146,-14,62]},
  e3:{position:[102,49,78],target:[146,38,40]},
  w1:{position:[-102,-24,136],target:[-156,-38,97]},
  w2:{position:[-102,26,98],target:[-156,14,60]},
};

function builder(scene,m){
  function mesh(name,geometry,material,x,y,z,turn=0){
    const item=new THREE.Mesh(geometry,material);
    item.name=name;
    item.position.set(x,y,z);
    item.rotation.y=turn;
    item.castShadow=true;
    item.receiveShadow=true;
    scene.add(item);
    return item;
  }
  const block=(name,x,y,z,w,h,d,mat=m.stone,turn=0)=>
    mesh(name,new THREE.BoxGeometry(w,h,d),mat,x,y,z,turn);
  function ringWall(x,y,z,length,h,turn=0,prefix=''){
    const p=prefix?prefix+' ':'';
    block(p+'curtain wall',x,y+h/2,z,length,h,1.45,m.stone,turn);
    block(p+'wall coping',x,y+h+.20,z,length+.2,.42,1.72,m.lightStone,turn);
    const count=Math.round(length/2.8);
    for(let i=0;i<count;i++){
      const at=((i+.5)/count-.5)*length;
      block(p+'merlon',x+at*Math.cos(turn),y+h+1,z-at*Math.sin(turn),length/count*.52,1.2,1.42,m.stone,turn);
    }
  }
  function arch(x,y,z,w,height,gap,holeH,d,turn=0,material=m.stone){
    const s=new THREE.Shape();
    const spring=holeH-gap*.43;
    s.moveTo(-w/2,0);
    s.lineTo(-gap/2,0);
    s.lineTo(-gap/2,spring);
    for(let i=1;i<=18;i++){
      const q=Math.PI*(1-i/18);
      s.lineTo(Math.cos(q)*gap*.5,spring+Math.sin(q)*gap*.43);
    }
    s.lineTo(gap/2,0);
    s.lineTo(w/2,0);
    s.lineTo(w/2,height);
    s.lineTo(-w/2,height);
    s.closePath();
    const shape=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:12});
    shape.translate(0,0,-d/2);
    mesh('through gateway',shape,material,x,y,z,turn);
    block('gate stringcourse',x,y+height-.3,z,w+.44,.72,d+.53,m.lightStone,turn);
  }
  function windowRows(x,y,z,span,cols,floors,turn=0){
    for(let f=0;f<floors;f++)for(let i=0;i<cols;i++){
      const t=((i+.5)/cols-.5)*span;
      const px=x+t*Math.cos(turn),pz=z-t*Math.sin(turn);
      block('slit',px,y+3.26+f*4.7,pz,.99,2.42,.3,m.open,turn);
      block('slit lintel',px,y+4.48+f*4.7,pz,1.4,.24,.43,m.lightStone,turn);
    }
  }
  function tower(x,y,z,r,h,top='flat',square=false){
    const nw=r*2;
    if(square){
      block('square tower',x,y+h*.5,z,nw,h,nw);
      block('tower plinth',x,y+1.06,z,nw+.78,2.15,nw+.78,m.darkStone);
      for(const f of [.41,.78,1])block('tower course',x,y+h*f,z,nw+.55,.47,nw+.55,m.lightStone);
      windowRows(x,y,z+r+.02,nw*.67,Math.max(1,Math.round(nw/4.5)),Math.floor(h/5.7));
      windowRows(x+r+.02,y,z,nw*.67,Math.max(1,Math.round(nw/4.5)),Math.floor(h/5.7),Math.PI/2);
    }else{
      mesh('round tower',new THREE.CylinderGeometry(r*.9,r,h,12),m.stone,x,y+h/2,z);
      mesh('tower plinth',new THREE.CylinderGeometry(r,r*1.105,2.5,12),m.darkStone,x,y+1.2,z);
      for(const f of [.4,.8,1])mesh('stone collar',new THREE.CylinderGeometry(r*.96,r*.99,.53,12),m.lightStone,x,y+h*f,z);
      for(const f of [.43,.66,.83]) block('tower slit',x,y+h*f,z+r*.92,.7,2.1,.36,m.open);
    }
    if(top==='cone'){
      mesh('roof spire',new THREE.ConeGeometry(r*(square?1.45:1.04),r*2.35,square?4:10,1,false,square?Math.PI/4:0),
        m.roof,x,y+h+r*1.17,z);
    }else if(square){
      for(const side of [-1,1]){
        ringWall(x,y+h,z+side*r,nw+.3,.84);
        ringWall(x+side*r,y+h,z,nw,.84,Math.PI/2);
      }
    }else{
      for(let i=0;i<10;i++){
        const rad=i*Math.PI/5;
        block('tower merlon',x+Math.cos(rad)*r*.82,y+h+.72,z+Math.sin(rad)*r*.82,r*.36,1.51,1.13,m.stone,Math.PI/2-rad);
      }
    }
  }
  function hall(x,y,z,w,d,h,roof=m.roof){
    block('hall body',x,y+h/2,z,w,h,d);
    block('eaves',x,y+h-.03,z,w+.75,.54,d+.85,m.lightStone);
    const s=new THREE.Shape();
    s.moveTo(-w*.53,0);s.lineTo(w*.53,0);s.lineTo(0,w*.32);s.closePath();
    const roofGeo=new THREE.ExtrudeGeometry(s,{depth:d+.9,bevelEnabled:false});
    roofGeo.translate(0,0,-d/2-.45);
    mesh('pitched roof',roofGeo,roof,x,y+h,z);
    windowRows(x,y+.2,z+d*.5+.03,w*.73,Math.round(w/4.1),Math.max(1,Math.floor(h/5.6)));
    windowRows(x-w*.5-.03,y+.2,z,d*.74,Math.round(d/4.8),Math.max(1,Math.floor(h/5.6)),Math.PI/2);
  }
  function districtHouse(district,x,y,z,w,d,h,facing=1,roof=m.roof){
    const v=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1;
    const eaveH=.46+v*.16;
    const roofPitch=.30+((v*7)%1)*.09;
    block(district+' townhouse body',x,y+h/2,z,w,h,d,m.stone);
    block(district+' townhouse plinth',x,y+.75,z,w+.35,1.5,d+.35,m.darkStone);
    block(district+' townhouse eaves',x,y+h-.03,z,w+.62+v*.13,eaveH,d+.72+v*.13,m.lightStone);
    const s=new THREE.Shape();
    s.moveTo(-w*.53,0);s.lineTo(w*.53,0);s.lineTo(0,w*roofPitch);s.closePath();
    const roofGeo=new THREE.ExtrudeGeometry(s,{depth:d+.9,bevelEnabled:false});
    roofGeo.translate(0,0,-d/2-.45);
    mesh(district+' townhouse roof',roofGeo,roof,x,y+h,z);
    const frontZ=z+facing*(d*.5+.04);
    const bays=Math.max(2,Math.round(w/5.2));
    for(let i=0;i<bays;i++){
      const bx=x+((i+.5)/bays-.5)*w*.72;
      block(district+' ground opening',bx,y+1.85,frontZ,2.1,3.7,.34,m.open);
      block(district+' opening lintel',bx,y+3.85,frontZ,2.55,.32,.46,m.lightStone);
    }
    const upperMaxY=h-.03-eaveH*.5-.25;
    const upperFloors=upperMaxY>=9.0?Math.floor((upperMaxY-9.0)/4.7)+1:0;
    if(upperFloors>0){
      windowRows(x,y+4.4,frontZ,w*.73,Math.max(2,Math.round(w/4.0)),upperFloors);
      windowRows(x-w*.5-.03,y+4.4,z,d*.72,Math.max(1,Math.round(d/4.8)),upperFloors,Math.PI/2);
    }
    const rearZ=z-facing*(d*.5+.04);
    const rearBays=Math.max(2,Math.round(w/4.2));
    const rearStep=3.8;
    const rearFloors=Math.max(1,Math.floor((h-2.6)/rearStep));
    for(let f=0;f<rearFloors;f++){
      const wy=y+2.6+f*rearStep;
      if(wy+1.2>y+h-eaveH*.5-.25)break;
      for(let i=0;i<rearBays;i++){
        const bx=x+((i+.5)/rearBays-.5)*w*.74;
        block(district+' rear window',bx,wy,rearZ,1.35,1.75,.28,m.open);
        block(district+' rear sill',bx,wy-.98,rearZ,1.65,.22,.38,m.lightStone);
        block(district+' rear lintel',bx,wy+.98,rearZ,1.65,.24,.38,m.lightStone);
      }
    }
  }
  function balcony(spec){
    const {id,x,y,z,w,d,side}=spec;
    const deck=y;
    const g=-side;
    const profiles={
      w1:{gn:[.09,.12],gs:[.06,.09],bn:[.11,.10],bs:[.07,.08]},
      w2:{gn:[.07,.10],gs:[.08,.11],bn:[.08,.09],bs:[.12,.11]},
      w3:{gn:[.14,.20],gs:[.10,.14],bn:[.12,.12],bs:[.08,.10],step:[.05,-.32]},
      w4:{gn:[.13,.19],gs:[.11,.17],bn:[.10,.11],bs:[.12,.13]},
      w5:{gn:[.15,.22],gs:[.11,.18],bn:[.14,.14],bs:[.09,.11]},
      e1:{gn:[.16,.24],gs:[.11,.16],bn:[.10,.12],bs:[.14,.15],step:[.06,.30]},
      e2:{gn:[.08,.11],gs:[.07,.09],bn:[.10,.09],bs:[.08,.10]},
      e3:{gn:[.07,.09],gs:[.09,.11],bn:[.09,.11],bs:[.07,.08]},
      e4:{gn:[.12,.18],gs:[.14,.20],bn:[.11,.12],bs:[.09,.10]},
      e5:{gn:[.14,.21],gs:[.10,.15],bn:[.13,.12],bs:[.08,.11],step:[.05,-.28]},
      e6:{gn:[.15,.22],gs:[.12,.18],bn:[.11,.13],bs:[.14,.12]},
      wrear1:{gn:[.16,.22],gs:[.12,.18],bn:[.12,.14],bs:[.10,.12]},
      wrear2:{gn:[.14,.20],gs:[.16,.24],bn:[.10,.13],bs:[.13,.15]},
      wrear3:{gn:[.18,.26],gs:[.13,.19],bn:[.14,.16],bs:[.11,.14],step:[.06,.26]},
      erear1:{gn:[.15,.23],gs:[.11,.17],bn:[.12,.14],bs:[.15,.16],step:[.05,-.30]},
      erear2:{gn:[.13,.19],gs:[.17,.25],bn:[.11,.13],bs:[.14,.15]},
      erear3:{gn:[.17,.24],gs:[.14,.20],bn:[.15,.15],bs:[.10,.13],step:[.06,.28]},
    };
    const p=profiles[id]||{gn:[.12,.16],gs:[.10,.14],bn:[.10,.12],bs:[.10,.12]};
    const uv=[
      [-1+p.bn[0],-1],
      [1-p.gn[0],-1],
      [1,-1+p.gn[1]],
      ...(p.step&&p.step[1]<0?[[1-p.step[0],p.step[1]],[1,p.step[1]+.18]]:[]),
      ...(p.step&&p.step[1]>0?[[1,p.step[1]-.18],[1-p.step[0],p.step[1]]]:[]),
      [1,1-p.gs[1]],
      [1-p.gs[0],1],
      [-1+p.bs[0],1],
      [-1,1-p.bs[1]],
      [-1,-1+p.bn[1]],
    ];
    const slab=(name,hw,hd,y0,h,mat,ext=0)=>{
      const shape=new THREE.Shape();
      uv.forEach(([u,v],i)=>{
        const lx=u*hw+(ext>0&&u>.999?ext:0);
        const px=x+g*lx,pz=z+v*hd;
        i?shape.lineTo(px,-pz):shape.moveTo(px,-pz);
      });
      shape.closePath();
      const geo=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});
      geo.rotateX(-Math.PI/2);
      geo.translate(0,y0,0);
      const o=new THREE.Mesh(geo,mat);
      o.name=name;
      o.castShadow=o.receiveShadow=true;
      scene.add(o);
      return o;
    };
    const pavedWidth=w*.98;
    const gate=id==='w4'||id==='e4';
    const extension=gate?Math.abs(x)-pavedWidth*.5-129:0;
    slab(id+' masonry platform',w*.99*.5,d*.92*.5,deck-4.525,4.45,m.darkStone);
    slab(id+' level paving',pavedWidth*.5,d*.90*.5,deck-.56,.56,m.road,extension);
    slab(id+' floor trim',w*1.006*.5,d*.945*.5,deck-1.345,.45,m.lightStone);
  }
  return {mesh,block,ringWall,arch,tower,hall,districtHouse,windowRows,balcony};
}

export function addFortresses(scene,m){
  const {mesh,block,ringWall,arch,tower,hall,districtHouse,windowRows,balcony}=builder(scene,m);
  for(const spec of [...west,...east,...remoteBenches]) balcony(spec);

  function row(y,z,buildings,roof=m.roof){
    for(const [x,w,d,h,dz=0] of buildings) hall(x,y,z+dz,w,d,h,roof);
  }
  function districtRow(district,y,z,facing,buildings,roof=m.roof){
    for(const [x,w,d,h,dz=0] of buildings) districtHouse(district,x,y,z+dz,w,d,h,facing,roof);
  }
  function wardEntryStair(district, wallX, y, z, rise = 1.2, steps = 4) {
    const tread = 0.57;
    const stairW = 2.1;
    const landingD = 2.2;
    const porchW = 3.2;
    const riser = rise / steps; // <= 0.30
    const lowerSteps = steps - 1;

    // Supported stone porch landing flush against east wall (x = wallX .. wallX + landingD)
    block(
      district + ' entry stair landing',
      wallX + landingD * 0.5,
      y + rise * 0.5,
      z,
      landingD,
      rise,
      porchW,
      m.darkStone
    );
    // Raised doorway + sill + lintel on existing east house wall
    block(
      district + ' entry stair threshold',
      wallX + 0.16,
      y + rise + 0.06,
      z,
      0.42,
      0.12,
      2.3,
      m.lightStone
    );
    block(
      district + ' entry stair door',
      wallX + 0.06,
      y + rise + 1.55,
      z,
      0.42,
      3.1,
      1.95,
      m.open
    );
    block(
      district + ' entry stair lintel',
      wallX + 0.1,
      y + rise + 3.22,
      z,
      0.48,
      0.28,
      2.4,
      m.lightStone
    );

    // Porch side guard parapets (hazard protection on north/south edges)
    const guardH = 0.9;
    const guardT = 0.28;
    for (const side of [-1, 1]) {
      block(
        district + ' entry stair porch guard',
        wallX + landingD * 0.5,
        y + rise + guardH * 0.5,
        z + side * (porchW * 0.5 - guardT * 0.5),
        landingD,
        guardH,
        guardT,
        m.lightStone
      );
    }

    // Supported solid stone steps descending +X to terrace paving at y
    for (let i = 0; i < lowerSteps; i++) {
      const stepH = riser * (lowerSteps - i);
      const sx = wallX + landingD + (i + 0.5) * tread;
      block(
        district + ' entry stair step',
        sx,
        y + stepH * 0.5,
        z,
        tread,
        stepH,
        stairW,
        m.stone
      );
      // Low stepped cheek curbs flanking the flight
      const cheekH = stepH + 0.34;
      for (const side of [-1, 1]) {
        block(
          district + ' entry stair cheek',
          sx,
          y + cheekH * 0.5,
          z + side * (stairW * 0.5 + 0.12),
          tread,
          cheekH,
          0.24,
          m.darkStone
        );
      }
    }
  }
  function arcade(side,edge,y,z,count){
    for(let i=0;i<count;i++){
      arch(edge+side*i*7.4,y-6.6,z,7.4,7.0,4.8,5.7,1.75);
    }
  }
  function terraceWall(spec,length,shift=0,prefix=''){
    ringWall(spec.x+shift,spec.y,spec.z+spec.d*.41,length,2.4,0,prefix);
  }

  // The west keep occupies a single large court. Its later wings share the lower plinth.
  const citadelY=143;
  block('west keep masonry plinth',-181,citadelY+4,-48,73,8,49,m.darkStone);
  block('west main keep',-184,citadelY+25,-49,53,46,36);
  block('west main keep crown',-184,citadelY+48.3,-49,54.3,6.1,37.2,m.lightStone);
  hall(-185,citadelY+50,-50,50,35,4.3);
  windowRows(-184,citadelY+6,-31,47,9,8);
  windowRows(-157.5,citadelY+6,-49,33,6,8,Math.PI/2);
  for(const x of [-205,-194,-182,-171,-160]){
    block('west keep engaged buttress',x,citadelY+17,-30.3,2.7,32,3.2,m.stone);
    block('west keep corbel ledge',x,citadelY+44,-30,4.6,2.4,3.8,m.darkStone);
  }
  tower(-211,citadelY,-27,8.4,47,'flat',true);
  tower(-154,citadelY,-26,7.0,28,'flat',true);
  row(citadelY,-15,[[-217,18,16,14],[-190,24,14,11],[-169,14,12,10,-4]]);
  terraceWall(west[4],79,-1);

  arch(-129,96,0,20,18.5,12.4,15.2,7,Math.PI/2);
  tower(-131,96,-13,6.5,31,'flat',true);
  tower(-131,96,13,5.5,24,'flat',true);
  row(96,-12,[[-181,23,20,17],[-160,16,16,11,4],[-198,12,14,13,-2]]);
  row(96,14,[[-175,17,13,9],[-194,15,11,10,-2]]);
  terraceWall(west[3],61,-8);
  for(const [y,z,edge,assets,count] of [
    [51,34,-110,[[-175,21,17,12,-8],[-151,19,18,16,-6],[-129,13,12,9,7],[-190,12,14,9,-8]],9],
  ]){
    row(y,z,assets);
    arcade(-1,edge,y,z+24,count);
  }
  districtRow('w2',5,49,1,[[-183,16,15,16],[-163,18,16,19],[-143,16,15,15],[-127,13,14,14]]);
  districtRow('w2',5,70,-1,[[-177,16,15,14],[-155,17,15,18],[-134,15,14,14]]);
  wardEntryStair('w2', -126.5, 5, 70, 1.12, 4);
  arcade(-1,-111,5,86,9);
  districtRow('w1',-46,86,1,[[-183,16,15,16],[-163,18,16,19],[-143,16,15,15],[-126,14,14,14]]);
  districtRow('w1',-46,107,-1,[[-177,16,15,14],[-155,17,15,17],[-134,15,14,13]]);
  wardEntryStair('w1', -126.5, -46, 107, 1.2, 4);
  arcade(-1,-114,-46,122,9);
  tower(-185,51,48,6.3,24);
  tower(-113,5,52,4.1,17);
  tower(-117,-46,114,3.8,12);
  terraceWall(west[0],79,0,'w1');
  terraceWall(west[1],79,0,'w2');
  terraceWall(west[2],79);

  // East concentrates its skyline in an abbey made of a nave, a crossing and one tall open belfry.
  const abbeyY=183;
  block('abbey stone foundation',201,abbeyY+3,-111,72,6,48,m.darkStone);
  hall(195,abbeyY+4,-119,35,56,35);
  hall(216,abbeyY+4,-112,20,34,23);
  hall(172,abbeyY+4,-133,14,25,20,m.deepRoof);
  for(const z of [-141,-130,-119,-108,-97]){
    block('nave buttress',177,abbeyY+13,z,4.7,23,3.5,m.lightStone);
    block('nave arched window',176.91,abbeyY+27,z,.24,9.6,3.0,m.open);
  }
  tower(211,abbeyY+4,-91,7.8,42,'flat',true);
  for(const x of [205.4,216.6]) for(const z of [-96.6,-85.4]){
    block('open belfry corner pier',x,abbeyY+54,z,3.2,16,3.2,m.lightStone);
  }
  block('belfry roof spring',211,abbeyY+62,-91,15.7,1.6,15.7,m.lightStone);
  mesh('abbey tall slate spire',new THREE.ConeGeometry(11,24,8,1,false,Math.PI/8),m.deepRoof,211,abbeyY+74,-91);
  row(abbeyY,-83,[[166,11,10,7],[182,15,12,9],[226,15,14,10,-8]]);
  terraceWall(east[5],92,-5);

  for(const [y,z,edge,assets,count] of [
    [137,-52,149,[[159,14,19,14,-10],[178,15,19,15],[197,17,18,17,-7],[216,14,12,12,5]],12],
    [-65,96,115,[[127,13,13,8,6],[145,16,13,11,-5],[167,16,16,10,-2],[184,11,12,9,-8]],8],
  ]){
    row(y,z,assets);
    arcade(1,edge,y,z+27,count);
  }
  districtRow('e3',29,29,1,[[119,14,15,15],[137,16,16,19],[156,15,15,16],[172,12,14,18]]);
  districtRow('e3',29,50,-1,[[133,15,14,14],[152,16,15,18],[169,13,14,15]]);
  arcade(1,113,29,67,9);
  districtRow('e2',-22,51,1,[[119,14,15,14],[137,16,16,18],[156,15,15,15],[172,12,14,17]]);
  districtRow('e2',-22,72,-1,[[122,15,14,13],[144,16,15,17],[166,15,14,14]]);
  wardEntryStair('e2', 173.5, -22, 72, 1.2, 4);
  arcade(1,112,-22,93,9);
  terraceWall(east[0],72);
  terraceWall(east[1],72,0,'e2');
  terraceWall(east[2],72,0,'e3');
  terraceWall(east[4],72);
  tower(222,137,-46,5.4,23,'cone',true);
  tower(120,29,60,3.4,15,'cone');
  tower(127,-65,110,3.6,15);
  arch(130,96,0,20,18.2,12.2,14.8,6,Math.PI/2);
  tower(131,96,-13,5.4,21,'cone');
  tower(131,96,13,5.7,26,'cone');
  row(96,-14,[[150,14,14,11],[166,13,17,14,-3],[183,14,19,16,-1]]);
  row(96,16,[[155,12,11,10],[171,12,13,13,-2],[187,12,17,11,2]]);
  terraceWall(east[3],66,5);

  // Small distant precincts continue the settlements without competing with the two principal silhouettes.
  for(const [i,spec] of remoteBenches.entries()){
    const {side,x,y,z}=spec;
    const mid=spec.id==='wrear2'?[x-side*27,18,22,13+2*(i%2),-29]:[x-side*8,19,31,13+2*(i%2),-9];
    row(y,z,[[x-side*27,13,25,10],mid,[x+side*13,20,19,9,14]]);
    const sideHallX=x-side*11+(spec.id==='erear2'?-4.5:0);
    row(y,z+26,[[sideHallX,13,12,8],[x+side*8,10,13,10,-4]]);
    tower(x+side*22,y,z-16,4.5,19+i%3*3,'cone',true);
    terraceWall(spec,65);
  }

  for(const [x,y,z,h] of [
    [-203,143,-12,11],[-190,96,20,8],[-194,51,54,10],[-145,51,60,6],
    [-187,5,83,12],[-151,-46,116,7],[-184,-46,120,9],
    [166,183,-79,11],[187,183,-78,9],[221,183,-81,14],[228,137,-27,13],
    [177,137,-26,10],[189,96,22,9],[158,29,66,8],[180,-22,86,10],
    [171,-65,116,9],[-203,127,-196,9],[169,111,-213,10],[180,150,-588,11],
  ]){
    mesh('cliff cypress',new THREE.ConeGeometry(h*.17,h,7),m.greenRoof,x,y+h*.52,z);
    mesh('cypress upper crown',new THREE.ConeGeometry(h*.125,h*.61,7),m.deepRoof,x-.4,y+h*.76,z);
  }

  for(const [x,z] of [[-100,2],[-44,-1],[22,1.5],[46,-1],[89,2]]){
    const deckY=deckHeightAt(x);
    mesh('traveller cloak',new THREE.CylinderGeometry(.23,.38,1.39,8),m.fabric,x,deckY+.78,z);
    mesh('traveller cap',new THREE.ConeGeometry(.25,.46,8),m.deepRoof,x,deckY+1.63,z);
  }
}
