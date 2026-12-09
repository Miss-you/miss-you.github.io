import * as THREE from 'three';

export const mistColor='#d9c4db';

export function makeMaterials(){
  function pigment(color, options={}, surface='smooth'){
    const stone=new THREE.MeshStandardMaterial({color,roughness:.89,...options});
    stone.onBeforeCompile=shader=>{
      shader.uniforms.lowMist={value:new THREE.Color(mistColor)};
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec3 terrainPoint;')
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec4 terrainPosition = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            terrainPosition = instanceMatrix * terrainPosition;
          #endif
          terrainPoint = (modelMatrix * terrainPosition).xyz;
        `);
      const detail=surface==='rock'?`
        float narrow = .5 + .5*sin(terrainPoint.z*.47 + terrainPoint.x*.62 + sin(terrainPoint.y*.073)*1.44);
        float strata = .5 + .5*sin(terrainPoint.y*.43 + sin(terrainPoint.z*.048)*2. + terrainPoint.x*.049);
        diffuseColor.rgb *= .969 + .043 * narrow + .022 * strata;
      `:surface==='masonry'?`
        vec3 positionNormal = normalize(cross(dFdx(terrainPoint),dFdy(terrainPoint)));
        float along = abs(positionNormal.z) > abs(positionNormal.x) ? terrainPoint.x : terrainPoint.z;
        float coursing = terrainPoint.y*.74;
        float rowOffset=.5*mod(floor(coursing),2.);
        vec2 stoneCell=fract(vec2(along*.37 + rowOffset, coursing));
        float brickJoint=min(min(stoneCell.x,1.-stoneCell.x),min(stoneCell.y,1.-stoneCell.y));
        float fade=1.-smoothstep(.22,1.16,max(fwidth(along),fwidth(terrainPoint.y)));
        float joint=(1.-smoothstep(.008,.045,brickJoint))*fade*step(abs(positionNormal.y),.8);
        diffuseColor.rgb *= 1.-joint*.17;
      `:'';
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nvarying vec3 terrainPoint;\nuniform vec3 lowMist;')
        .replace('#include <color_fragment>','#include <color_fragment>\n'+detail)
        .replace('#include <tonemapping_fragment>',`
          float low = 1. - smoothstep(-389.,-178.,terrainPoint.y + 18.*sin(terrainPoint.z*.019));
          gl_FragColor.rgb = mix(gl_FragColor.rgb,lowMist*.96,low);
          #include <tonemapping_fragment>
        `);
    };
    stone.customProgramCacheKey=()=>`lower-gorge-mist-${surface}`;
    return stone;
  }
  return {
    stone:pigment('#d2a78f',{},'masonry'),lightStone:pigment('#efc8a3'),darkStone:pigment('#a28382'),
    copper:pigment('#b88376'),road:pigment('#dfbaa2'),open:pigment('#645174'),
    roof:pigment('#77648a'),greenRoof:pigment('#77866d'),deepRoof:pigment('#614e75'),fabric:pigment('#9b4e3b'),
    rock:pigment('#ffffff',{vertexColors:true,flatShading:true,side:THREE.DoubleSide},'rock'),
  };
}

function cloudMap(){
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=168;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<37;i++){
    const t=(i+.5)/37;
    const x=56+t*400+Math.sin(i*5.0)*13;
    const y=84+24*Math.sin(i*.83)+10*Math.sin(i*3.31);
    const radius=23+35*Math.sin(Math.PI*t)*(.48+.52*Math.cos(i*1.77)**2);
    const fill=ctx.createRadialGradient(x,y,0,x,y,radius);
    fill.addColorStop(0,'rgba(249,251,253,.45)');
    fill.addColorStop(.45,'rgba(232,240,246,.26)');
    fill.addColorStop(.75,'rgba(213,230,240,.075)');
    fill.addColorStop(1,'rgba(214,230,241,0)');
    ctx.fillStyle=fill;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

export function addCloudBanks(scene){
  const map=cloudMap();
  const nearFog=[
    [-71,-214,89,290,45,.48],[44,-229,54,328,49,.50],[-22,-249,13,380,58,.48],
    [73,-265,-72,300,58,.49],[-54,-289,-55,353,70,.54],
    [-52,-312,49,411,85,.62],[37,-334,7,365,90,.60],
    [63,-281,185,363,55,.49],[-27,-304,137,388,82,.64],
    [-62,-352,215,397,91,.71],[87,-371,185,424,90,.68],
    [-135,-400,80,436,105,.72],[119,-418,-40,426,120,.75],
  ];
  const topFog=[
    [-226,324,-15,230,41,.67],[-220,349,-84,240,54,.58],[-268,340,63,184,41,.56],
    [240,326,-20,222,48,.68],[218,356,-82,212,46,.71],[259,335,58,178,38,.54],
    [11,343,-166,401,75,.24],
    [-200,268,-231,220,45,.42],[179,311,-361,260,52,.36],
    [-156,257,-480,267,51,.54],[197,314,-514,298,63,.61],
    [-127,295,-673,291,50,.62],[162,256,-743,305,77,.64],
    [-161,336,-948,361,75,.69],[174,317,-1040,369,69,.66],
    [-55,-142,-166,242,48,.69],[68,-91,-399,284,57,.61],
    [-32,-62,-601,310,84,.68],[38,4,-897,323,83,.74],
    [-90,59,-1260,400,91,.65],
  ];
  for(const [i,[x,y,z,w,h,opacity]] of [...nearFog,...topFog].entries()){
    const cloud=new THREE.Sprite(new THREE.SpriteMaterial({
      map,opacity,transparent:true,depthWrite:false,toneMapped:false,fog:true,
      rotation:.085*Math.sin(i*4.6),color:y<0?'#e0cade':'#f0d8e6',
    }));
    cloud.scale.set(w,h,1);
    cloud.position.set(x,y,z);
    scene.add(cloud);
  }
}
