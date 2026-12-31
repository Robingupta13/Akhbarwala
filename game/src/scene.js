import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {LANES, STOPS, HAZARDS, CROSSING, ROUTE_LENGTH, PAD_HALF, routeAt, hazardX, hazardDelta} from './core.js';
import {createCharacterArt} from './characters.js';
import {animateCitizen,animateAnimal,pedalKnee,smooth,blend3} from './animation/motion.js';
import {attachCourier,poseCourier} from './animation/skinned-cast.js';

const PI=Math.PI, CHUNK=12, VISIBLE=7;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const palette={road:0x6e8193,roadEdge:0x41586a,curb:0xffd37c,teal:0x078f89,marigold:0xffc94b,ink:0x193c43,cream:0xffe6be,red:0xec684d,cyan:0x56f8ec};
const colors=[0xf58a6b,0xffb4a0,0xffd26f,0xffb94b,0x6bd8b2,0x5cbdcf,0xa9a2e8,0xf38bb7];
const awnings=[0xe74841,0x0b9891,0xf2a629,0xe15b97,0x397bde];
const seed=(n)=>{let x=Math.sin(n*127.1+311.7)*43758.5453123;return x-Math.floor(x);};
const vec=new THREE.Vector3(), quat=new THREE.Quaternion(), scl=new THREE.Vector3(), mat4=new THREE.Matrix4(), euler=new THREE.Euler(), tmpColor=new THREE.Color();

// Original visual curvature: render-space downward arc measured from the rider.
// Gameplay remains on a flat metric surface; road and every prop share this transform.
export function curved(material){
  material.onBeforeCompile=(shader)=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_BATCHING
        mvPosition = batchingMatrix * mvPosition;
      #endif
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelMatrix * mvPosition;
      float depthAhead = max(0.0, -mvPosition.z - 7.0);
      mvPosition.y -= depthAhead * depthAhead * 0.0053;
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;
    `);
  };
  material.customProgramCacheKey=()=> 'khabarwala-horizon-arc-v1';
  return material;
}
const art=createCharacterArt(curved);
const geom={
  box:new THREE.BoxGeometry(1,1,1),
  road:new THREE.BoxGeometry(1,1,1,1,1,10),
  sphere:new THREE.SphereGeometry(.5,8,6),
  cyl:new THREE.CylinderGeometry(.5,.5,1,12),
  cone:new THREE.ConeGeometry(.5,1,10),
  torus:new THREE.TorusGeometry(.5,.07,6,28),
  pennant:new THREE.ConeGeometry(.5,1,3),
};
const materials=new Map();
function material(color,emissive=false,bend=true){
  const key=`${color}:${emissive}:${bend}`;
  if(!materials.has(key)){
    let m=emissive?new THREE.MeshBasicMaterial({color}):new THREE.MeshLambertMaterial({color,flatShading:true});
    if(bend)m=curved(m);materials.set(key,m);
  }
  return materials.get(key);
}
function makeMesh(parent,type,color,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,emissive=false,bend=true){
  const m=new THREE.Mesh(geom[type],material(color,emissive,bend));
  m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);parent.add(m);return m;
}
function bar(parent,color,a,b,r=.065,bend=true){
  const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b),mid=A.clone().add(B).multiplyScalar(.5);
  let m=makeMesh(parent,'cyl',color,mid.x,mid.y,mid.z,r*2,A.distanceTo(B),r*2,0,0,0,false,bend);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());return m;
}
// Bake static meshes into one vertex-colored Lambert batch (plus one emissive batch).
// Keeps props and the original courier editable in source while reducing per-frame draw calls.
function bakeStatic(group,exclude=new Set()){
  const meshes=group.children.filter(m=>m.isMesh&&!exclude.has(m));
  for(const emissive of [false,true]){
    const subset=meshes.filter(m=>m.material.isMeshBasicMaterial===emissive || (!emissive&&!m.material.isMeshBasicMaterial));
    if(!subset.length)continue;
    const parts=subset.map(m=>{
      m.updateMatrix();
      const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      g.applyMatrix4(m.matrix);
      const n=g.attributes.position.count,a=new Float32Array(n*3),c=m.material.color;
      for(let i=0;i<n;i++)c.toArray(a,i*3);
      g.setAttribute('color',new THREE.BufferAttribute(a,3));
      return g;
    });
    const merged=mergeGeometries(parts);
    if(merged){
      const mat=curved(emissive?new THREE.MeshBasicMaterial({vertexColors:true}):new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));
      group.add(new THREE.Mesh(merged,mat));for(const m of subset)group.remove(m);
    }
    for(const g of parts)g.dispose();
  }
}
class Batch {
  constructor(type,cap,parent){
    this.mesh=new THREE.InstancedMesh(geom[type],curved(new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true})),cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.mesh.frustumCulled=false;this.mesh.count=0;parent.add(this.mesh);this.i=0;this.cap=cap;
  }
  reset(){this.i=0;}
  add(color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    if(this.i>=this.cap)throw Error('Scene instance budget exceeded');
    vec.set(x,y,z);quat.setFromEuler(euler.set(rx,ry,rz));scl.set(sx,sy,sz);mat4.compose(vec,quat,scl);this.mesh.setMatrixAt(this.i,mat4);this.mesh.setColorAt(this.i,tmpColor.set(color));this.i++;
  }
  flush(){this.mesh.count=this.i;this.mesh.instanceMatrix.needsUpdate=true;if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;}
}
function bike(parent){
  const group=new THREE.Group();parent.add(group);
  const shadow=art.piece(group,'smooth',0x405668,0,.012,0,1.35,.017,2.65);
  const wheels=[],green=0x153e36, gold=0xe7b45a, steel=0xbac7c9, rubber=0x202b31;
  // Classic Indian utility roadster: full-size tires, spokes, mudguards,
  // double top tube, enclosed chain guard, sprung saddle and load carrier.
  for(const z of [-.87,.87]){
    const pivot=new THREE.Group();pivot.position.set(0,.54,z);group.add(pivot);wheels.push(pivot);
    art.piece(pivot,'ring',rubber,0,0,0,.96,.96,1.38,0,PI/2);
    art.piece(pivot,'ring',steel,0,0,0,.83,.83,.60,0,PI/2);
    for(let i=0;i<18;i++){const a=i*PI/9;art.rod(pivot,steel,[(i%2?1:-1)*.065,0,0],[0,.410*Math.cos(a),.410*Math.sin(a)],.008);}
    art.piece(pivot,'tube',0x6e8890,0,0,0,.15,.24,.15,0,0,PI/2);
    // Separate fixed fender: semicircle from rear to front overhead.
    const fender=new THREE.Mesh(new THREE.TorusGeometry(.54,.035,8,32,Math.PI*1.06),curved(new THREE.MeshLambertMaterial({color:green})));
    fender.rotation.y=PI/2;fender.position.set(0,.54,z);group.add(fender);
    for(const side of [-1,1])art.rod(group,steel,[side*.055,.54,z],[side*.055,.91,z+.31],.012);
    art.bake(pivot);
  }
  const BB=[0,.52,.12],SEAT=[0,1.10,.20],FRONT=[0,1.13,-.59];
  for(const side of [-1,1]){
    const x=side*.075;
    art.rod(group,green,[x,.54,.87],[x,1.1,.20],.035);
    art.rod(group,green,[x,.54,.87],[x,.52,.12],.033);
    art.rod(group,green,[x,.54,-.87],[x,1.12,-.59],.038);
  }
  art.rod(group,green,BB,SEAT,.055);art.rod(group,green,BB,FRONT,.053);
  art.rod(group,green,SEAT,FRONT,.043);art.rod(group,green,[0,1.02,.19],[0,1.04,-.56],.029);
  art.rod(group,gold,[0,1.10,.04],[0,1.12,-.42],.047);
  art.piece(group,'round',green,.105,.53,.49,.11,.30,.95,0,0,0);
  art.piece(group,'round',gold,.166,.55,.49,.015,.06,.70);
  art.rod(group,steel,[0,1.10,-.59],[0,1.37,-.67],.032);
  for(const side of [-1,1]){
    art.rod(group,steel,[0,1.37,-.67],[side*.29,1.37,-.69],.033);
    art.rod(group,steel,[side*.29,1.37,-.69],[side*.49,1.42,-.56],.032);
    art.rod(group,rubber,[side*.39,1.395,-.61],[side*.56,1.435,-.51],.044);
    art.rod(group,steel,[side*.43,1.40,-.56],[side*.54,1.39,-.72],.013);
  }
  art.piece(group,'round',0x654a35,0,1.18,.20,.35,.105,.42);
  for(const side of [-1,1])art.piece(group,'tube',steel,side*.10,1.10,.25,.06,.13,.06);
  art.piece(group,'detail',0xa7babe,0,1.12,-.89,.27,.27,.21);
  art.piece(group,'smooth',0xffe8a0,0,1.12,-1.002,.21,.21,.065);
  art.piece(group,'smooth',0xe44237,0,.93,1.33,.18,.13,.065);
  // Realistic rear steel carrier and six individually removable papers.
  for(const side of [-1,1]){
    art.rod(group,green,[side*.32,1.02,.50],[side*.32,1.02,1.27],.042);
    art.rod(group,green,[side*.12,.54,.87],[side*.31,1.02,1.15],.027);
  }
  for(let k=0;k<6;k++)art.rod(group,steel,[-.32,1.025,.54+k*.13],[.32,1.025,.54+k*.13],.022);
  const cargo=[];
  for(let i=0;i<STOPS.length;i++){
    const paper=new THREE.Group();group.add(paper);paper.position.set(0,1.08+i*.068,.90);
    art.piece(paper,'round',0xfff3d6,0,0,0,.62,.065,.54,0,0,(i%2-.5)*.035);
    for(let k=0;k<3;k++)art.piece(paper,'box',0xb0a48c,0,-.020+k*.019,.271,.56,.005,.009);
    art.piece(paper,'box',0xd04d39,0,.036,0,.064,.014,.56);
    art.piece(paper,'box',0x334e55,-.16,.037,-.14,.23,.009,.07);
    art.bake(paper);cargo.push(paper);
  }
  const crankGear=new THREE.Group();group.add(crankGear);crankGear.position.set(...BB);
  art.piece(crankGear,'ring',steel,0,0,0,.25,.25,.42,0,PI/2);
  art.piece(crankGear,'tube',steel,0,0,0,.12,.26,.12,0,0,PI/2);art.bake(crankGear);
  const rider=new THREE.Group();group.add(rider);rider.position.set(0,1.19,.18);
  const torso=new THREE.Group();rider.add(torso);
  const skin=0xc68b53,khaki=0xc9a16a, trouser=0xa9824c;
  art.piece(torso,'smooth',trouser,0,.045,-.02,.57,.34,.43);
  art.piece(torso,'round',khaki,0,.47,-.12,.72,.75,.48,.18);
  art.piece(torso,'round',0xe5c78f,0,.80,-.16,.48,.16,.43,.12);
  art.piece(torso,'round',0x9d7343,0,.16,-.06,.66,.10,.48);
  for(const side of [-1,1]){
    art.piece(torso,'round',0xb38550,side*.19,.53,-.33,.23,.21,.044,0,0,side*.04);
    art.piece(torso,'round',0xe0b97a,side*.22,.81,-.12,.22,.07,.26);
    art.piece(torso,'box',0xffe2a3,side*.22,.63,-.355,.20,.029,.025);
  }
  art.piece(torso,'tube',skin,0,.88,-.19,.23,.17,.22);
  const head=art.face(torso,{skin,hair:0x2f2322,hat:'helmet',accent:0xd9ba85},0,1.17,-.21);
  head.rotation.y=PI;
  // Small shoulder satchel stays off the rear cargo rack and leaves khaki visible.
  art.piece(torso,'round',0x8c552e,-.36,.35,.15,.25,.42,.35);
  art.rod(torso,0x754c2b,[.25,.77,.09],[-.33,.25,.17],.032);
  art.rod(torso,0x754c2b,[.25,.77,-.32],[-.33,.25,-.32],.032);
  art.bake(torso);
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const sleeve=art.rod(rider,khaki,[side*.33,.68,-.16],[side*.44,.48,-.39],.12);
    const fore=art.rod(rider,skin,[side*.44,.48,-.39],[side*.50,.24,-.73],.08);
    const hand=art.piece(rider,'smooth',skin,side*.50,.24,-.73,.20,.19,.20);
    arms.push({side,sleeve,fore,hand});
    const thigh=art.rod(rider,trouser,[side*.17,.02,0],[side*.29,-.34,-.24],.124);
    const shin=art.rod(rider,trouser,[side*.29,-.34,-.24],[side*.29,-.68,.08],.098);
    const foot=art.piece(rider,'round',0x61462e,side*.29,-.68,.00,.22,.15,.34);
    const crank=art.rod(group,steel,[side*.13,.52,.12],[side*.29,.69,.12],.031);
    const pedal=art.piece(group,'round',rubber,side*.29,.69,.12,.25,.061,.15);
    legs.push({side,thigh,shin,foot,crank,pedal});
  }
  // Direct static meshes only: keep wheels, cargo, crank, pedals and hand joints live.
  const animated=new Set(legs.flatMap(l=>[l.crank,l.pedal]));
  for(const m of animated)m.removeFromParent();
  art.bake(group);
  for(const m of animated)group.add(m);
  return {group,rider,torso,head,wheels,legs,arms,shadow,cargo,crankGear};
}
function placeRod(mesh,a,b){
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);
  mesh.position.copy(A.add(B).multiplyScalar(.5));mesh.scale.y=d.length();mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
}
function deliveryPad(parent,stop,cast){
  const root=new THREE.Group();parent.add(root);
  const g=new THREE.Group();root.add(g);
  makeMesh(g,'box',0x164b50,0,.048,0,1.77,.055,PAD_HALF*2);
  const rails=[];
  for(const x of [-.86,.86])rails.push(makeMesh(g,'box',palette.cyan,x,.087,0,.075,.045,PAD_HALF*2,0,0,0,true));
  for(const z of [-PAD_HALF+.12,PAD_HALF-.12])rails.push(makeMesh(g,'box',palette.cyan,0,.088,z,1.78,.045,.13,0,0,0,true));
  makeMesh(g,'torus',palette.cyan,0,.085,0,1.44,1.44,.62,PI/2,0,0,true);
  makeMesh(g,'box',0xfff1cf,0,.09,0,.61,.025,.82);
  for(let i=0;i<3;i++)makeMesh(g,'box',0x527674,0,.11,-.25+i*.22,.40,.01,.06);
  for(const z of [-1.8,1.8]){
    makeMesh(g,'box',palette.cyan,-.18,.105,z,.54,.035,.10,0,-PI/5,0,true);
    makeMesh(g,'box',palette.cyan,.18,.105,z,.54,.035,.10,0,PI/5,0,true);
  }
  // A shop-side delivery beacon: matches the cyan pad, distinct from hazards.
  const side=stop.lane;
  const citizen=cast?cast.instantiate(stop.id):art.citizen(stop.id,{animated:true}),customer=citizen.root;
  root.add(customer);customer.position.set(side*2.17,.20,-.15);customer.rotation.y=-side*.36;
  // Contact disc and a cyan doorway mat mark the customer without hiding the face.
  const stand=makeMesh(root,'cyl',0x5b6e62,side*2.17,.214,-.15,1.12,.018,.81);
  const marker=makeMesh(root,'box',0x2b8f88,side*2.17,.221,-.15,.84,.018,.63);
  if(['chai','phool','florist','kirana','press'].includes(stop.id)){
    const stall=new THREE.Group();root.add(stall);stall.position.set(side*2.89,.20,-.92);
    const flowers=['phool','florist'].includes(stop.id),tea=stop.id==='chai',paint=flowers?0xe9933b:tea?0x0e8c82:0x4674aa;
    art.piece(stall,'round',paint,0,.55,0,.72,.87,1.30);
    art.piece(stall,'round',0xf6cf8c,0,1.01,0,.84,.13,1.42);
    if(flowers){
      for(let b=0;b<3;b++){
        const z=(b-1)*.43;art.piece(stall,'tube',0x956339,0,1.15,z,.36,.22,.36);
        for(let i=0;i<5;i++){const a=i*PI*.4;art.piece(stall,'smooth',[0xffbd22,0xf55f72,0xffe7b1][b],Math.cos(a)*.12,1.28+.06*Math.sin(a),z+Math.sin(a)*.12,.18,.18,.18);}
      }
    }else if(tea){
      art.piece(stall,'tube',0xbdcbd0,0,1.26,-.37,.38,.48,.38);art.piece(stall,'smooth',0x52636c,0,1.52,-.37,.33,.13,.33);
      for(let i=0;i<4;i++)art.piece(stall,'tube',0xc87947,(i%2-.5)*.28,1.13,.04+Math.floor(i/2)*.27,.17,.17,.17);
    }else{
      for(let i=0;i<5;i++)art.piece(stall,'round',i%2?0xffedc8:0xe4a15e,0,1.1+i*.032,-.28,.56,.035,.68);
    }
    art.bake(stall);
  }
  const beacon=new THREE.Group();g.add(beacon);beacon.position.set(0,2.1,0);
  makeMesh(beacon,'box',0x0e6a73,0,0,0,.88,.68,.11,0,0,0,true);
  makeMesh(beacon,'box',palette.cyan,0,0,.07,.63,.46,.04,0,0,0,true);
  makeMesh(beacon,'box',0x17404b,0,0,.11,.43,.30,.04,0,0,0,true);
  for(let j=0;j<3;j++)makeMesh(beacon,'box',0xfdeed2,0,-.10+j*.10,.14,.30,.045,.04,0,0,0,true);
  bakeStatic(g);bakeStatic(beacon);
  return {group:root,pad:g,beacon,customer,citizen,marker};
}
function hazardModel(parent,h){
  const g=new THREE.Group();parent.add(g);
  const bm=(...args)=>makeMesh(g,...args);
  const orange=0xe87537,black=0x2c4145,steel=0x676d6b;
  switch(h.type){
    case 'manhole':
      bm('cyl',0xd99e48,0,.045,0,1.82,.08,1.82);
      bm('cyl',steel,0,.09,0,1.54,.06,1.54);
      bm('cyl',0x152832,0,.13,0,1.27,.025,1.27,0,0,0,true);
      bm('torus',0x192c32,0,.15,0,1.39,1.39,.55,PI/2,0,0);
      bm('cyl',steel,.67,.37,-.50,1.02,.11,1.02,.8,0,.15);
      for(let j=0;j<5;j++){bm('box',0x363f41,.67,.429,-.74+j*.12,.70,.032,.055,.8,0,.15);}
      for(let i=0;i<8;i++){let a=i*PI/4;bm('box',black,Math.cos(a)*.81,.095,Math.sin(a)*.81,.27,.022,.16,0,-a,0);}
      break;
    case 'cone':
      for(const x of [-.37,.37]){
        bm('box',black,x,.08,0,.66,.13,.64);bm('cone',orange,x,.46,0,.52,.76,.52);bm('cyl',0xfff0d3,x,.36,0,.41,.09,.41);
      }break;
    case 'puddle':
      bm('sphere',0x487e8e,0,.032,0,2.05,.055,1.85);bm('sphere',0x6fa7ad,.18,.066,.29,.72,.02,.12);bm('sphere',0x83beb9,-.28,.068,-.34,.87,.018,.10);break;
    case 'cart':
      bm('box',0xa57849,0,.54,0,1.9,.30,1.45);bm('box',0xd7ad69,0,1.04,0,1.85,.85,1.38);
      for(const side of [-1,1])bm('torus',black,side*.87,.38,0,.72,.72,.72,0,PI/2,0);
      for(let j=0;j<8;j++)bm('sphere',[0xdf7737,0x97b75b,0xe1b933][j%3],(j%4-1.5)*.39,1.55,(Math.floor(j/4)-.5)*.66,.35,.35,.36);
      bm('box',0x3c7771,0,1.5,.69,1.9,.14,.10);break;
    case 'rickshaw':
      bm('box',0x197d73,0,.60,0,1.68,.82,2.05);bm('box',0xf3c146,0,1.33,.13,1.72,.68,1.68);
      bm('box',0x426069,0,1.36,-.76,1.35,.54,.06);bm('box',0x123f45,0,1.26,.99,1.14,.35,.06);
      bm('box',0x152f36,0,1.79,.14,1.8,.19,1.84);
      for(const x of [-.77,.77])bm('torus',black,x,.39,.65,.77,.77,.77,0,PI/2,0);bm('torus',black,0,.32,-1,.63,.63,.63,0,PI/2,0);
      bm('sphere',0xffe5ac,0,.78,-1.08,.29,.26,.11);break;
    case 'scooter':
      bm('box',0xe47b52,0,.69,0,.77,.64,1.44);bm('box',black,0,1.02,.36,.68,.22,.82);
      for(const z of [-.69,.66])bm('torus',black,0,.34,z,.66,.66,.66,0,PI/2,0);
      bm('box',0xaac0bd,0,1.03,-.64,.61,.87,.25);bm('box',black,0,1.51,-.64,1.0,.12,.12);break;
    case 'gate':
      for(const x of [-.8,.8]){bm('box',black,x,.12,0,.42,.23,.60);bm('box',orange,x,.63,0,.22,1.10,.22);}
      bm('box',0xffd48a,0,.88,0,1.95,.31,.17);
      for(let j=0;j<5;j++)bm('box',0x7c4627,(j-2)*.37,.88,.096,.12,.30,.025,0,0,.3);
      break;
    default:
      bm('box',0x8e6746,0,.55,0,1.45,1.1,1.25);
      for(let j=0;j<3;j++)bm('box',0xcfa46d,0,.25+j*.33,.64,1.4,.10,.035);
  }
  // Amber warning strip complements shape; used for hard hazard visibility, not copied art.
  if(h.hard){bm('box',0xf5ad3e,0,.027,1.23,1.85,.035,.15,0,0,0,true);}
  bakeStatic(g);return g;
}

export class SceneView {
  constructor(container,settings,{renderer=null,cast=null}={}){
    this.settings=settings;this.container=container;this.cast=cast;
    this.renderer=renderer||new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.NeutralToneMapping;this.renderer.toneMappingExposure=1.0;
    this.renderer.setClearColor(0x99ddf8);this.renderer.setPixelRatio(1);container.appendChild(this.renderer.domElement);
    this.scene=new THREE.Scene();
    // Original sunrise sky, drawn once into a tiny texture; no external art downloads.
    const sky=document.createElement('canvas');sky.width=256;sky.height=512;const ctx=sky.getContext('2d');
    const grad=ctx.createLinearGradient(0,0,0,512);grad.addColorStop(0,'#49b3f7');grad.addColorStop(.48,'#a9e9ff');grad.addColorStop(1,'#ffe6b6');ctx.fillStyle=grad;ctx.fillRect(0,0,256,512);
    const halo=ctx.createRadialGradient(186,220,2,186,220,53);halo.addColorStop(0,'#fff0b8');halo.addColorStop(.30,'#ffe8a8');halo.addColorStop(1,'#ffe8a800');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(186,220,53,0,2*PI);ctx.fill();
    ctx.fillStyle='#fff1c8';ctx.beginPath();ctx.arc(186,220,17,0,2*PI);ctx.fill();
    // Airy cartoon cumulus silhouettes; cached sky texture, no per-frame work.
    ctx.fillStyle='#edfaff';
    for(const [x,y,r] of [[26,130,13],[38,120,20],[56,131,14],[66,137,9],[120,65,10],[134,54,16],[149,65,13],[161,69,8],[220,151,12],[234,141,16],[248,152,11]]){
      ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();
    }
    const texture=new THREE.CanvasTexture(sky);texture.colorSpace=THREE.SRGBColorSpace;this.scene.background=texture;this.scene.fog=new THREE.FogExp2(0xc3eaff,.0095);
    this.camera=new THREE.PerspectiveCamera(60,1,.12,155);
    this.scene.add(new THREE.HemisphereLight(0xe8f7ff,0x8d9baf,1.60));
    const sun=new THREE.DirectionalLight(0xffe3ba,1.50);sun.position.set(-10,18,12);this.scene.add(sun);
    const fill=new THREE.DirectionalLight(0xb6dcff,.40);fill.position.set(10,7,-18);this.scene.add(fill);
    this.world=new THREE.Group();this.scene.add(this.world);
    this.batch={box:new Batch('box',3500,this.world),road:new Batch('road',240,this.world),sphere:new Batch('sphere',500,this.world),cyl:new Batch('cyl',640,this.world),pennant:new Batch('pennant',200,this.world)};
    this.index=-999;this.lastX=0;this.time=0;this.cameraPeek=0;this.pixelRatio=1;this.frameIntervals=[];this.performance={fps:0,drawCalls:0,triangles:0,ratio:1};this.adaptTime=0;
    this.player=bike(this.scene);
    if(cast){
      // Retain legacy anchor objects as invisible constraint targets only.
      this.player.torso.visible=false;
      for(const arm of this.player.arms)for(const mesh of [arm.sleeve,arm.fore,arm.hand])mesh.visible=false;
      for(const leg of this.player.legs)for(const mesh of [leg.thigh,leg.shin,leg.foot])mesh.visible=false;
      this.player.skin=attachCourier(cast,this.player.rider);
    }
    this.obstacles=HAZARDS.map((h,i)=>{
      if(h.approach){
        const rig=h.animal?(cast?cast.instantiate(h.type):art.animal(h.type)):art.traffic(h.type,i,cast?cast.instantiate(h.type==='rickshaw'?'auto_driver':'scooter_rider'):null);
        const g=new THREE.Group();this.scene.add(g);g.add(rig.root);
        // Ground contact shadow plus three tapered amber arrow bars point
        // toward the rider. Shapes are readable even without color perception.
        const sx=h.type==='rickshaw'?1.9:h.type==='cow'?1.13:.85;
        art.piece(g,'smooth',0x58534c,0,.017,0,sx,.015,h.type==='rickshaw'?2.5:1.6);
        const cue=new THREE.Group();g.add(cue);
        for(let k=0;k<2;k++)for(const side of [-1,1])art.piece(cue,'box',0xffbf45,side*.25,.04,1.8+k*.43,.61,.045,.11,0,side*.4,0);
        art.bake(cue);art.bake(g);return {h,g,rig,cue};
      }
      return {h,g:hazardModel(this.scene,h)};
    });
    this.pads=STOPS.map(s=>({s,...deliveryPad(this.scene,s,cast)}));
    this.cross=new THREE.Group();this.scene.add(this.cross);
    for(let i=0;i<9;i++)makeMesh(this.cross,'box',0xf5e9cb,-3.85+i*.96,.062,0,.56,.028,2.05);
    for(const side of [-1,1]){
      makeMesh(this.cross,'cyl',0x394d4d,side*4.25,1.06,0,.10,2.1,.10);
      makeMesh(this.cross,'box',0x223b40,side*4.25,2.25,0,.34,.60,.28);
    }
    bakeStatic(this.cross);
    this.signals=[-1,1].map(side=>makeMesh(this.cross,'sphere',0x4bde9b,side*4.25,2.34,.16,.24,.24,.12,0,0,0,true));
    this.walkers=['shopper','resident'].map(role=>{
      const rig=cast?cast.instantiate(role):art.citizen(role,{animated:true});this.cross.add(rig.root);return rig;
    });
    // Two actors per world tile. Ring slots recycle only well behind/ahead of camera.
    this.streetPeople=Array.from({length:14},(_,i)=>{
      const role=['commuter','resident','student','shopper','chai','kirana','phool'][i%7];const rig=cast?cast.instantiate(role):art.citizen(role,{animated:true});
      this.world.add(rig.root);return {rig,tile:null,side:i%2===0?-1:1,phase:seed(i*47)*PI*2};
    });
    this.paper=new THREE.Group();this.scene.add(this.paper);this.paper.visible=false;
    // Chunky readable folded newspaper with layered pages, headline and red band.
    for(let i=0;i<4;i++)art.piece(this.paper,'round',i%2?0xfff0d1:0xe8d9b8,0,i*.031,0,.46,.043,.63);
    art.piece(this.paper,'round',0xfdf5de,0,.133,0,.46,.05,.63);
    art.piece(this.paper,'box',0x253c45,0,.165,-.20,.36,.017,.10);
    for(let i=0;i<3;i++)art.piece(this.paper,'box',0x777f76,-.07,.165,-.045+i*.10,.21,.014,.035);
    art.piece(this.paper,'box',0x3c7982,.13,.165,.08,.12,.014,.23);
    art.piece(this.paper,'box',0xc95937,0,.170,.19,.49,.023,.068);
    art.bake(this.paper,true);
    this.throwState=null;this.animalYield=new Map();this.waves=new Map();
    this.sparkGeom=new THREE.BufferGeometry();
    this.sparkPos=new Float32Array(36*3);this.sparkColors=new Float32Array(36*3);
    this.sparkGeom.setAttribute('position',new THREE.BufferAttribute(this.sparkPos,3));
    this.sparkGeom.setAttribute('color',new THREE.BufferAttribute(this.sparkColors,3));
    this.sparkPoints=new THREE.Points(this.sparkGeom,new THREE.PointsMaterial({size:.14,vertexColors:true,transparent:true,opacity:1,depthWrite:false}));
    this.sparkPoints.frustumCulled=false;this.sparkPoints.visible=false;this.scene.add(this.sparkPoints);this.sparkAge=99;
    this.resize();this.onResize=()=>{this.resize();this.needsDraw=true;};window.addEventListener('resize',this.onResize);
    this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();container.dispatchEvent(new Event('game-context-lost'));});
    this.update(null,0,false);
  }
  resetEffects(){this.cameraPeek=0;this.throwState=null;this.paper.visible=false;this.waves.clear();this.animalYield.clear();this.sparkAge=99;for(const paper of this.player.cargo)paper.visible=true;if(this.sparkPoints)this.sparkPoints.visible=false;}
  throwPaper(e){
    this.throwState={...e,age:0};this.paper.visible=true;
    this.waves.set(e.id,this.time+.9);
  }
  yieldAnimal(e){if(e.animal)this.animalYield.set(e.id,this.time);}
  burst(perfect){
    if(this.settings.motion)return;
    this.sparkAge=0;this.sparkPoints.visible=true;this.sparkX=this.player.group.position.x;
    this.sparkPoints.material.opacity=1;
    for(let i=0;i<36;i++){tmpColor.set([0xffce5b,0x5af4f2,0xffe5bb,0xfa745f][(perfect?i:i+1)%4]);tmpColor.toArray(this.sparkColors,i*3);}
    this.sparkGeom.attributes.color.needsUpdate=true;
  }
  resize(){
    const w=this.container.clientWidth||innerWidth,h=this.container.clientHeight||innerHeight;
    this.width=w;this.height=h;this.portrait=h>w;this.camera.aspect=w/h;this.camera.fov=this.portrait?65:55;this.camera.updateProjectionMatrix();
    this.applyQuality(true);
  }
  applyQuality(force=false){
    const dpr=Math.min(window.devicePixelRatio||1,1.5);
    let next=this.settings.quality==='low'?.72:this.settings.quality==='high'?dpr:Math.min(dpr,this.portrait?1:1.18);
    if(!force&&this.settings.quality==='auto')next=Math.min(next,this.pixelRatio);
    this.pixelRatio=next;this.renderer.setPixelRatio(next);this.renderer.setSize(this.width,this.height,false);
  }
  rebuild(index){
    this.index=index;for(const b of Object.values(this.batch))b.reset();
    const box=(...a)=>this.batch.box.add(...a),road=(...a)=>this.batch.road.add(...a),sphere=(...a)=>this.batch.sphere.add(...a),cyl=(...a)=>this.batch.cyl.add(...a),pen=(...a)=>this.batch.pennant.add(...a);
    for(let j=-2;j<VISIBLE;j++){
      const tile=index+j, rnd=(n)=>seed(tile*113+n), mid=-(j*CHUNK+CHUNK/2);
      road(palette.road,0,-.14,mid,8.65,.25,CHUNK+.04);
      for(const side of [-1,1]){
        road(0xe8c7a6,side*5.18,.095,mid,1.72,.2,CHUNK+.04);
        road(0xf3d5b5,side*7.8,-.09,mid,4.25,.15,CHUNK+.04);
        road(palette.roadEdge,side*4.28,.015,mid,.12,.075,CHUNK);
        for(let k=0;k<6;k++){
          box(k%2?0xf4a34f:0xffedc8,side*4.39,.14,mid-5+k*2,.21,.25,1.96);
          box(0xbd9a77,side*5.27,.205,mid-5+k*2,1.36,.025,.04);
        }
        for(let k=0;k<2;k++){
          let z=mid-3+k*6,n=k+(side===1?3:0),r=rnd(11+n),base=colors[Math.floor(r*colors.length)],aw=awnings[Math.floor(rnd(31+n)*awnings.length)];
          let ht=4.8+rnd(49+n)*2.8,x=side*(7.21+rnd(19+n)*.35),front=side*5.82;
          box(0x836454,x,-.14,z,3.15,.40,5.86);
          box(base,x,ht/2,z,3.1,ht,5.84);
          box(0xf1c993,x,ht-.05,z,3.28,.26,5.98);
          box(0xbd8b66,x,2.65,z,3.15,.17,5.91);
          box(0xf2ca9e,front,2.73,z,.18,.24,5.72);
          // Shop facade: inset shadow, door, trim, striped canvas canopy, raised plinth.
          box(0x674e3e,front-side*.12,1.09,z,.18,2.04,2.22);
          box(0x24676a,front-side*.22,1.05,z,.15,1.70,1.72);
          box(0xe9c69b,front-side*.24,.24,z,.38,.18,2.54);
          box(0x9a6445,front-side*.4,2.67,z,.9,.12,2.58,0,0,side*.15);
          for(let stripe=0;stripe<7;stripe++)box(stripe%2?0xfff0d6:aw,front-side*.45,2.62,z+(stripe-3)*.34,.91,.07,.34,0,0,side*.16);
          box(aw,front-side*.91,2.52,z,.10,.24,2.43);
          // Painted shop sign and original arch window accents.
          box(0x183d45,front-side*.15,3.04,z,.10,.37,2.55);
          for(let stripe=0;stripe<(j<4?4:2);stripe++)box(0xf1daac,front-side*.21,3.04,z-.73+stripe*.47,.035,.09,.29);
          for(const dz of [-1.45,1.45]){
            let wy=ht*.66;
            box(0xf7d4a3,front-side*.09,wy,z+dz,.18,1.47,1.14);
            box(0x3e6566,front-side*.20,wy-.12,z+dz,.10,1.02,.84);
            cyl(0x3e6566,front-side*.21,wy+.40,z+dz,.85,.12,.85,0,0,PI/2);
            box(0xe8c18e,front-side*.27,wy-.20,z+dz,.12,.82,.05);
            box(0xd6a77b,front-side*.34,wy-.57,z+dz,.55,.14,1.18);
          }
          // Balcony railing, capping band and rooftop water pot.
          if(j<4&&rnd(59+n)>.48){
            box(0xb28360,front-side*.35,3.54,z,.87,.15,3.84);
            for(let l=0;l<9;l++)box(0x945a43,front-side*.77,3.83,z-1.72+l*.43,.11,.56,.075);
            box(0xdab17c,front-side*.77,4.08,z,.13,.12,3.82);
          }
          if(rnd(77+n)>.55){cyl(0x647d77,x,ht+.39,z+.60,.70,.82,.70);cyl(0x526960,x,ht+.84,z+.60,.79,.10,.79);}
          // Street-side bowls and stall produce are noncolliding.
          if(rnd(91+n)>.45){
            box(0xa67549,side*5.26,.54,z+1.80,.70,.72,1.13);
            box(0xdec090,side*5.26,.96,z+1.80,.80,.18,1.22);
            for(let l=0;l<4;l++)sphere([0xe78c44,0xa8b84e,0xe3b846][l%3],side*5.26,.997,z+1.42+l*.25,.29,.29,.30);
          }else{
            cyl(0xb56d47,side*5.45,.49,z+2.05,.51,.60,.51);
            sphere(0x56815c,side*5.45,1.02,z+2.05,.68,.91,.74);
          }
        }
        if(j<5&&rnd(4+side)>.35){
          let z=mid-5.5;
          cyl(0x8d6246,side*5.45,1.03,z,.25,1.67,.25);
          for(let l=0;l<4;l++)sphere([0x35a36c,0x4cbd68,0x80cf75][l%3],side*5.45+(l%2-.5)*.48,2.15+(l*.15),z+(l-2)*.3,1.35,1.45,1.55);
        }
      }
      // Two dashed lane divisions; continuous curves on the subdivided street.
      for(let k=0;k<3;k++)for(const x of [-1.325,1.325])box(0xf6efd7,x,.018,mid-4+k*4,.07,.025,1.75);
      if((tile%3+3)%3===0){
        box(0x9c7a4f,0,6.17,mid,.14,.06,10.9,0,PI/2,0);
        for(let k=0;k<13;k++)pen(awnings[k%awnings.length],-4.8+k*.8,5.92,mid,.52,.58,.12,0,0,PI);
      }
      // A freestanding fictional bazaar arch at an alternating landmark, never a blocked lane.
      if((tile%9+9)%9===6){
        for(const side of [-1,1]){box(0xc18b5d,side*5.12,2.95,mid,.83,5.8,1.1);box(0xf2c88e,side*5.12,5.73,mid,1.22,.42,1.4);}
        box(0xc18b5d,0,5.95,mid,10.5,.63,1.02);box(0xf6cc95,0,6.32,mid,10.8,.24,1.25);
        for(let k=0;k<8;k++)box(0x975f43,-4.2+k*1.2,5.96,mid+.53,.34,.27,.04);
      }
    }
    for(let j=-1;j<=5;j++){
      const tile=index+j,slot=((tile%7)+7)%7;
      for(let k=0;k<2;k++){
        const person=this.streetPeople[slot*2+k],side=person.side;
        if(person.tile!==tile){
          person.tile=tile;person.offset=3.3+seed(tile*41+k)*4.8;
          person.occupied=STOPS.some(stop=>stop.lane===side&&Math.abs(stop.at-routeAt(tile*CHUNK+person.offset))<5.5)||Math.abs(CROSSING-routeAt(tile*CHUNK+person.offset))<7;
        }
        person.rig.root.visible=!person.occupied;
      }
    }
    for(const b of Object.values(this.batch))b.flush();
  }
  update(run,dt,active){
    this.time+=dt;const d=run?.distance||0, x=run?.x||0, clock=run?.clock||0;
    const index=Math.floor(d/CHUNK);if(index!==this.index)this.rebuild(index);
    this.world.position.z=d-index*CHUNK;
    const wpos=(at)=>{let delta=at-routeAt(d);if(delta<-9)delta+=ROUTE_LENGTH;return delta;};
    for(const {h,g,rig,cue} of this.obstacles){
      const dz=hazardDelta(h,d);g.visible=dz>-8&&dz<79;
      if(g.visible){
        let laneX=hazardX(h,clock);
        if(h.animal&&this.animalYield.has(h.id)){
          const elapsed=this.time-this.animalYield.get(h.id);
          if(elapsed<1.5)laneX+=(h.lane===-1?-1:1)*Math.min(2.4,elapsed*5.4);
          else this.animalYield.delete(h.id);
        }
        g.position.set(laneX,0,-dz);
        if(rig?.wheels)for(const wheel of rig.wheels)wheel.rotation.x=d*h.approach/.38;
        if(rig?.driver)rig.driver.sample([{name:'Drive',time:this.settings.motion?0:clock+h.at*.03,weight:1}]);
        if(h.animal&&(rig?.legs||rig?.skinned))animateAnimal(rig,d*h.approach,{reduced:this.settings.motion,time:clock});
        if(cue)cue.visible=dz>2.1;
      }
    }
    for(const p of this.pads){
      const dz=wpos(p.s.at),completed=Boolean(run?.completed.has(p.s.id));
      p.group.visible=dz>-9&&dz<79;
      if(p.group.visible){
        p.group.position.set(LANES[p.s.lane+1],0,-dz);
        p.pad.visible=!completed;
        p.marker.visible=!completed;
        p.beacon.position.y=2.25+(this.settings.motion?0:Math.sin(this.time*3)*.12);
        p.beacon.rotation.y=this.settings.motion?0:Math.sin(this.time*1.5)*.15;
        const waveUntil=this.waves.get(p.s.id)||0,waving=waveUntil>this.time;
        animateCitizen(p.citizen,this.time,{phase:p.s.at*.13,wave:waving?smooth(Math.min((waveUntil-this.time)*4,1)):0,waveSide:-p.s.lane,waveAge:waving?.9-(waveUntil-this.time):0,reduced:this.settings.motion});
      }
    }
    const crossDz=wpos(CROSSING);this.cross.visible=crossDz>-10&&crossDz<79;this.cross.position.z=-crossDz;
    for(const s of this.signals)s.material=material(run?.crossWait>0?0xfc604a:0x4bde9b,true);
    for(let i=0;i<this.walkers.length;i++){
      const rig=this.walkers[i],v=rig.root,q=1-clamp((run?.crossWait||0)/1.65,0,1);
      v.visible=Boolean(run?.crossWait>0);v.position.set((i===0?-1:1)*(4.9-9.8*q),.0,(i-.5)*.9);v.rotation.y=i===0?PI/2:-PI/2;
      animateCitizen(rig,clock,{walking:true,pace:1.65,phase:i*1.2,reduced:this.settings.motion});
    }
    for(const person of this.streetPeople){
      const {rig,tile,side,offset,phase,occupied}=person;if(occupied||tile===null)continue;
      const ahead=(tile-index)*CHUNK+offset-this.world.position.z;rig.root.visible=ahead>-13&&ahead<46;if(!rig.root.visible)continue;
      const vendor=['chai','kirana','phool'].includes(rig.role),q=this.time*.55+phase;
      const patrol=vendor?0:1.15*Math.sin(q),speed=vendor?0:Math.abs(.63*Math.cos(q));
      rig.root.position.set(side*5.13,.22,-((tile-index)*CHUNK+offset+patrol));
      rig.root.rotation.y=vendor?-side*.65:(-Math.cos(q)>0?0:PI)-side*.13;
      animateCitizen(rig,this.time,{walking:!vendor&&speed>.12,pace:.55+speed*.55,phase,reduced:this.settings.motion});
    }

    this.player.group.position.x=x;
    const lean=this.settings.motion?0:clamp((x-this.lastX)*2.3,-.17,.17);
    this.player.group.rotation.z+=(-lean-this.player.group.rotation.z)*Math.min(1,dt*12||1);
    const moving=active&&run?.state==='playing',spin=-d/.54;
    for(const wheel of this.player.wheels)wheel.rotation.x=spin;
    // Gear ratio: the crank rotates once per ~4.7m, not once per wheel revolution.
    const phase=-d/0.75;
    this.player.crankGear.rotation.x=phase;
    const movingSpeed=moving?run.speed:0;
    const rider=this.player.rider;
    const legTargets=[],armTargets=[];
    rider.position.y=1.19;
    for(const {side,thigh,shin,foot,crank,pedal} of this.player.legs){
      const angle=phase+(side===1?PI:0),py=.52+.17*Math.sin(angle),pz=.12+.17*Math.cos(angle);
      const pedalPos=[side*.29,py,pz],ankle=[side*.29,py-rider.position.y+.09,pz-rider.position.z];
      const hip=[side*.17,.02,0],knee=pedalKnee(hip,ankle,.44,.44);
      placeRod(crank,[side*.13,.52,.12],pedalPos);pedal.position.set(...pedalPos);
      placeRod(thigh,hip,knee);placeRod(shin,knee,ankle);foot.position.set(ankle[0],ankle[1],ankle[2]-.060);
      foot.rotation.x=.10*Math.cos(angle);
      const skinAnkle=[side*.29,py-rider.position.y+.18,pz-rider.position.z+.09];
      legTargets.push({side,hip,knee:pedalKnee(hip,skinAnkle,.44,.39),ankle:skinAnkle,angle});
    }
    const throwing=this.throwState;
    if(throwing)throwing.age+=dt;
    this.player.torso.rotation.y=throwing?throwing.lane*.12*Math.sin(PI*clamp(throwing.age/.70,0,1)):0;
    this.player.head.rotation.y=PI+(throwing?throwing.lane*.24*Math.sin(PI*clamp(throwing.age/.68,0,1)):0);
    for(const {side,sleeve,fore,hand} of this.player.arms){
      const a=[side*.33,.68,-.16],neutralB=[side*.44,.48,-.39],neutralC=[side*.50,.24,-.73];
      let b=neutralB,c=neutralC;
      if(throwing&&side===throwing.lane){
        const t=throwing.age;
        const pickupY=1.08+(run?.papersRemaining??5)*.068-rider.position.y+.04;
        const pickupB=[side*.42,.35,.25],pickupC=[side*.19,pickupY,.53];
        const raisedB=[side*.50,.82,.12],raisedC=[side*.60,1.02,.08];
        const releaseB=[side*.63,.67,-.07],releaseC=[side*.99,.72,-.17];
        const followB=[side*.62,.43,-.16],followC=[side*.86,.28,-.38];
        if(t<.13){b=blend3(neutralB,pickupB,smooth(t/.13));c=blend3(neutralC,pickupC,smooth(t/.13));}
        else if(t<.27){b=blend3(pickupB,raisedB,smooth((t-.13)/.14));c=blend3(pickupC,raisedC,smooth((t-.13)/.14));}
        else if(t<.37){b=blend3(raisedB,releaseB,smooth((t-.27)/.10));c=blend3(raisedC,releaseC,smooth((t-.27)/.10));}
        else if(t<.53){b=blend3(releaseB,followB,smooth((t-.37)/.16));c=blend3(releaseC,followC,smooth((t-.37)/.16));}
        else {b=blend3(followB,neutralB,smooth((t-.53)/.20));c=blend3(followC,neutralC,smooth((t-.53)/.20));}
      }
      placeRod(sleeve,a,b);placeRod(fore,b,c);hand.position.set(...c);
      armTargets.push({side,b,c,throwingArm:Boolean(throwing&&side===throwing.lane)});
    }
    if(this.player.skin)poseCourier(this.player.skin,phase,legTargets,armTargets,throwing,this.settings.motion);
    const remaining=Math.min(STOPS.length,(run?.papersRemaining??STOPS.length)+(throwing&&throwing.age<.13?1:0));
    for(let i=0;i<this.player.cargo.length;i++)this.player.cargo[i].visible=i<remaining;
    if(throwing){
      const side=throwing.lane,hand=this.player.skin?.grips.get(side)||this.player.arms.find(a=>a.side===side).hand;
      const handAt=hand.getWorldPosition(new THREE.Vector3());
      if(throwing.age<.13){this.paper.visible=false;}
      else if(throwing.age<.37){
        this.paper.visible=true;this.paper.position.copy(handAt);this.paper.rotation.set(.25,side*.4,side*.45);
      }else{
        // The launch position is the exact release pose transformed into world space.
        if(!throwing.launch){
          const launch=rider.localToWorld(new THREE.Vector3(side*.99,.72,-.17));
          throwing.launch={x:launch.x,y:launch.y,at:d-launch.z};
        }
        const t=clamp((throwing.age-.37)/.42,0,1),L=throwing.launch,targetX=LANES[side+1]+side*2.17;
        this.paper.position.set(L.x+(targetX-L.x)*t,L.y+(1.32-L.y)*t+Math.sin(t*PI)*.80,d-(L.at+(throwing.targetDistance+.15-L.at)*t));
        this.paper.rotation.set(this.settings.motion?0:t*PI*2,side*t*PI*.8,this.settings.motion?0:-side*t*PI*2);
        this.paper.visible=t<1;
      }
      if(throwing.age>=.79){this.paper.visible=false;this.throwState=null;}
    }else this.paper.visible=false;
    this.player.torso.rotation.x=this.settings.motion?0:.017*Math.sin(phase*2);
    this.player.group.visible=true;
    if(run?.immune>0&&run.recover>0&&!this.settings.motion)this.player.rider.visible=Math.floor(clock*12)%2===0;else this.player.rider.visible=true;
    this.lastX=x;
    const next=run?.nextStop,nearPad=next&&Math.abs(next.delta)<12&&Math.abs(x-LANES[next.lane+1])<.75;
    const peekTarget=this.portrait?(throwing?throwing.lane*.90:nearPad?next.lane*.90*clamp((12-Math.abs(next.delta))/8,0,1):0):0;
    this.cameraPeek+=(peekTarget-this.cameraPeek)*(this.settings.motion?1:Math.min(1,dt*10));
    const follow=x*(this.portrait?.72:.19)+this.cameraPeek;
    const shake=!this.settings.motion&&run?.recover>0&&run?.immune>0?Math.sin(clock*48)*.045:0;
    const camZ=this.portrait?12.0:8.95,camY=this.portrait?6.1:4.9;
    this.camera.position.set(follow+(this.portrait?.12:1.2)+shake,camY+(this.settings.motion?0:Math.sin(phase)*.022*movingSpeed),camZ);
    this.camera.lookAt(follow*(this.portrait?.87:1)-.04,.60,-12);
    if(this.sparkAge<.95){
      this.sparkAge+=dt;
      for(let i=0;i<36;i++){const a=i*2.39996,r=this.sparkAge*(.5+(i%6)*.37);this.sparkPos[i*3]=this.sparkX+Math.cos(a)*r;this.sparkPos[i*3+1]=1.2+this.sparkAge*(1.2+i%3*.45)-this.sparkAge*this.sparkAge*.65;this.sparkPos[i*3+2]=Math.sin(a)*r+.2;}
      this.sparkGeom.attributes.position.needsUpdate=true;this.sparkPoints.material.opacity=1-this.sparkAge/.95;
    }else this.sparkPoints.visible=false;
    this.renderer.render(this.scene,this.camera);
  }
  measure(dt){
    if(dt<=0||dt>.5)return;
    this.frameIntervals.push(dt);if(this.frameIntervals.length>120)this.frameIntervals.shift();
    this.adaptTime+=dt;
    if(this.adaptTime<1.4)return;
    this.adaptTime=0;let a=this.frameIntervals.slice().sort((x,y)=>x-y),sum=a.reduce((x,y)=>x+y,0);
    const fps=Math.round(a.length/sum);
    this.performance={fps,p95:Math.round(a[Math.floor((a.length-1)*.95)]*10000)/10,drawCalls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,ratio:this.pixelRatio};
    // Lower resolution only on sustained runtime frame-budget pressure; gameplay stays identical.
    if(this.settings.quality==='auto'&&a.length>=6&&fps<49&&this.pixelRatio>.71){
      this.pixelRatio=Math.max(.68,this.pixelRatio-.12);this.renderer.setPixelRatio(this.pixelRatio);this.renderer.setSize(this.width,this.height,false);
    }
  }
}
