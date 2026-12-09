import * as THREE from 'three';

const terrace=(id,name,side,x,y,z,w,d)=>({id,name,side,x,y,z,w,d});
export const west=[
  terrace('w1','下市场',-1,-157,-46,101,102,60),
  terrace('w2','仓廊街',-1,-156,5,64,103,61),
  terrace('w3','堡前院',-1,-154,51,40,104,60),
  terrace('w4','西桥门',-1,-168,96,0,78,54),
  terrace('w5','西岸主堡',-1,-185,143,-45,104,76),
];
export const east=[
  terrace('e1','临谷哨所',1,152,-65,99,92,55),
  terrace('e2','下层居民街',1,151,-22,65,93,56),
  terrace('e3','斜坡住院',1,149,29,44,87,59),
  terrace('e4','东桥门',1,167,96,0,76,57),
  terrace('e5','上层回廊',1,185,137,-57,97,70),
  terrace('e6','东岸修道院',1,208,183,-111,115,79),
];
export const BRIDGE_HEIGHT=96;
export const remoteBenches=[
  terrace('wrear1','西侧山道',-1,-185,127,-219,95,89),
  terrace('wrear2','西侧外院',-1,-184,67,-361,84,102),
  terrace('wrear3','西侧远关',-1,-186,166,-558,90,104),
  terrace('erear1','东侧客舍',1,187,111,-242,97,91),
  terrace('erear2','东侧外院',1,181,66,-399,88,96),
  terrace('erear3','东侧远关',1,187,150,-622,104,104),
];

const heights=[-640,-536,-430,-330,-239,-152,-75,-29,15,61,104,145,185,223,261,298,331,358,390];
const stations=[-1640,-1510,-1400,-1280,-1120,-1010,-935,-852,-784,-721,-658,-595,
  -542,-483,-427,-373,-317,-269,-229,-193,-157,-127,-103,-81,-61,-41,-24,0,23,
  45,69,98,124,151,189,226,272,310];
const RIFT_COLORS=['#827d97','#8b809c','#9b8ea6','#786e8a','#a397ad','#877e9c','#9a899f'];
const facets = RIFT_COLORS.map(hex=>new THREE.Color(hex));

function rockColor(i,j,h,side){
  const seed=(i*13+j*37+(side<0?5:2))%31;
  const mixed=facets[seed%facets.length].clone().lerp(facets[(i+7)%facets.length],.71);
  if(h>225)mixed.lerp(new THREE.Color('#ac9fb5'),Math.min(1,(h-225)/145)*.58);
  return mixed;
}

function rockSurface(rings,topFaces,mat,side){
  const position=[],color=[];
  function face(a,b,c,i,j){
    position.push(...a.toArray(),...b.toArray(),...c.toArray());
    const tone=rockColor(i,j,(a.y+b.y+c.y)/3,side);
    for(let k=0;k<3;k++)color.push(tone.r,tone.g,tone.b);
  }
  for(let j=0;j<rings.length-1;j++){
    const lower=rings[j],upper=rings[j+1];
    for(let i=0;i<lower.length;i++){
      const k=(i+1)%lower.length;
      if((j+i)%2===0){
        face(lower[i],lower[k],upper[i],i,j);
        face(upper[i],lower[k],upper[k],i,j+3);
      }else{
        face(lower[i],lower[k],upper[k],i,j);
        face(lower[i],upper[k],upper[i],i,j+3);
      }
    }
  }
  const top=rings.at(-1);
  for(const [i,j,k] of topFaces) face(top[i],top[k],top[j],i,j);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,mat);
  mesh.receiveShadow=true;
  mesh.castShadow=true;
  return mesh;
}

function footprint(near,far,minZ,maxZ){
  const w=far-near,d=maxZ-minZ;
  return [
    [near+w*.27,maxZ],[near+w*.58,maxZ-d*.024],[far-w*.09,maxZ-d*.121],
    [far,maxZ-d*.34],[far-w*.014,maxZ-d*.58],[far-w*.12,minZ+d*.13],
    [near+w*.66,minZ],[near+w*.30,minZ+d*.035],[near+w*.10,minZ+d*.125],
    [near+w*.015,minZ+d*.22],[near+w*.053,minZ+d*.34],[near,minZ+d*.46],
    [near+w*.026,minZ+d*.57],[near+w*.055,minZ+d*.67],[near+w*.016,minZ+d*.81],
    [near+w*.063,minZ+d*.91],
  ];
}
function cap(ring){
  return THREE.ShapeUtils.triangulateShape(ring.map(p=>new THREE.Vector2(p.x,p.z)),[]);
}

function makeMass(side,rockMaterial){
  const rings=heights.map((y,i)=>{
    const innerFace=stations.map((z,j)=>{
      const pos=Math.max(0,z);
      const forward=THREE.MathUtils.smoothstep(z,0,310);
      const inDistance=Math.max(0,-z);
      const intoMountain=THREE.MathUtils.smoothstep(y,103,302);
      const remote=THREE.MathUtils.smoothstep(inDistance,160,1500);
      const bends=remote*(22*Math.sin(z*.013+side*1.4)+23*Math.sin(z*.005+side));
      const ribs=5.5*Math.sin(j*1.78+side*.8)+3.1*Math.sin(j*4.1+i*.64);
      const bridgeFoot=(1-THREE.MathUtils.smoothstep(y,30,83))*(1-THREE.MathUtils.smoothstep(Math.abs(z),18,54))*61;
      const reveal=19*THREE.MathUtils.smoothstep(pos,12,96)+139*forward;
      const eastBend=side>0?32*Math.exp(-(((z+109)/61)**2)):0;
      const shelfReveal=(side<0?33:14)*THREE.MathUtils.smoothstep(y,115,144)*(1-THREE.MathUtils.smoothstep(y,218,276))*(1-THREE.MathUtils.smoothstep(inDistance,114,192));
      const x=176+shelfReveal+46*intoMountain+16*remote+bends+ribs+reveal+eastBend-bridgeFoot;
      const upper=THREE.MathUtils.smoothstep(y,213,370);
      const crest=upper*(32*Math.sin(j*.56+side)+17*Math.sin(j*1.74)+23*remote);
      return new THREE.Vector3(x,y+crest+4*Math.cos(j*.96+i*.84),z+4*Math.sin(i*.8+j*1.8));
    });
    const rearFace=innerFace.slice().reverse().map(({x,y,z},j)=>
      new THREE.Vector3(x+120+26*Math.sin(j*.29+side),y-4+12*Math.cos(j*.61),z));
    return [...innerFace,...rearFace].map(({x,y,z})=>new THREE.Vector3(side*x,y,z));
  });
  const mesh=rockSurface(rings,cap(rings.at(-1)),rockMaterial,side);
  mesh.name=side<0?'west continuous cliff':'east continuous cliff';
  return mesh;
}

function makeLedge(spec,rockMaterial){
  const {side,x,y,z,w,d}=spec;
  const depth=70+12*Math.sin(y*.06);
  const layers=[
    {dy:-depth,shift:117,wide:.49,len:.64},
    {dy:-depth*.69,shift:90,wide:.66,len:.77},
    {dy:-depth*.36,shift:37,wide:.81,len:.87},
    {dy:-9.2,shift:3.8,wide:1.02,len:1.06},
    {dy:-.50,shift:0,wide:1,len:1},
  ];
  const rings=layers.map(({dy,shift,wide,len},i)=>{
    const out=Math.abs(x)+shift;
    return footprint(out-w*wide*.5,out+w*wide*.5+63,z-d*len*.5,z+d*len*.5)
      .map(([inner,along],j)=>{
        const noise=i===layers.length-1?0:(Math.sin(i*2.0+j*2.7)+.5*Math.sin(j*7.1))*1.9;
        return new THREE.Vector3(side*(inner+noise),y+dy+noise*.76,along+noise);
      });
  });
  const rock=rockSurface(rings,cap(rings.at(-1)),rockMaterial,side);
  rock.name=spec.id+' ledge rock';
  return rock;
}

export function addCliffs(scene,rockMaterial){
  scene.add(makeMass(-1,rockMaterial),makeMass(1,rockMaterial));
  for(const spec of [...west,...east,...remoteBenches])scene.add(makeLedge(spec,rockMaterial));
}
