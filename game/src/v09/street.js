import {pinkSkyline} from '../v15/pink-city.js';
import {regionalFacade,regionalVendor} from '../v16/market.js';
import {STOPS,ROUTE_LENGTH} from '../core.js';
import {vendorRole} from '../v16/region.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {frame,ROAD_HALF,WALK_EDGE,CHUNK,districtAt} from './route.js';
import {cavity,P,piece,rod,arch,bake,mat,label,rnd,roadTexture,pavingTexture,shadowTexture,skinSurface} from './materials.js';
import {artMaterial,styleMaterial} from './stylized.js';
import {buildingBlocker,FoliageGarden} from './foliage.js';
import {clothCanopy,facadeStory,skylineModule,streetSet,jali,clayPot} from './street-art.js';

const palette=[0xe6ae7b,0xdf8d76,0xf2cf91,0x8cbeb4,0xebac92,0xf2cf9f,0x9da8bc];
const fronts=[0x087d77,0xa14d3b,0x275e73,0x8e673b,0x578254];
const shopSigns=[['CHAI','चाय'],['KIRANA','किराना'],['MEHFIL','महफ़िल'],['PHOOL','फूल'],['NEWS','अख़बार'],['SWEETS','मिठाई'],['STATIONERY','किताबें'],['BAZAAR','बाज़ार']];
const bgRoad=()=>styleMaterial(new T.MeshStandardMaterial({map:roadTexture(),roughness:.97}),{kind:'stone',rim:.04});
const bgPave=()=>styleMaterial(new T.MeshStandardMaterial({map:pavingTexture(),roughness:.95}),{kind:'stone',rim:.08});
const paint=artMaterial('paint',P.lane);
const curbs=[0xf6ba39,0x264b4d].map(c=>new T.MeshStandardMaterial({color:c,roughness:.87,side:T.DoubleSide}));
export function at(o,s,d,y=0,yaw=0){const f=frame(s,d,y);o.position.set(f.x,f.y,f.z);o.rotation.y=f.yaw+yaw;return o;}
// Path-aligned ribbon, including dashes and curbs. Normals are generated from
// the exact curved geometry; no deforming shader or straight collision proxy.
export function ribbon(s0,s1,d0,d1,y,material,uv=1){
 const n=Math.ceil((s1-s0)/.65),p=[],u=[],ix=[];
 for(let k=0;k<=n;k++){let s=s0+(s1-s0)*k/n;for(const d of [d0,d1]){const f=frame(s,d,y);p.push(f.x,f.y,f.z);u.push(d/uv,s/uv);}if(k<n){let a=k*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setIndex(ix);geo.computeVertexNormals();
 const m=new T.Mesh(geo,material);m.receiveShadow=true;return m;
}
function shutter(g,x,w,h,c,z=.068){
 piece(g,'box',0x343f3e,x,h/2,z,w+.19,h+.14,.17);
 piece(g,'box',c,x,h/2,z+.103,w,h,.08);
 for(let i=1;i<h/.14;i++)piece(g,'box',0x174c4c,x,i*.14,z+.155,w,.028,.025);
 piece(g,'box',0xcfa46c,x,h/2,z+.18,.045,h,.04);
}
function door(g,x,w,h,c,z=.08,kind='arch'){
 if(kind==='arch'){
  arch(g,0xe9c99b,x,.14,z,w+.26,h+.23,.13);cavity(arch(g,0x254b50,x,.24,z+.15,w,h-.02,.09),.50);
  cavity(piece(g,'round',c,x,.98,z+.265,w*.85,1.55,.035,0,0,0,'wood'),.80);
  for(let k of [-1,1])piece(g,'box',0x92714c,x+k*w*.21,.96,z+.29,.038,1.43,.04);
 }else shutter(g,x,w,h,c,z);
 piece(g,'round',0xcea17a,x,.10,z+.26,w+.40,.2,.55);
}
function window(g,x,y,w,h,c,arched){
 if(arched){arch(g,0xf6d4a5,x,y-h/2,.07,w+.20,h+.2,.12);cavity(arch(g,0x304b4c,x,y-h/2+.09,.20,w,h-.03,.06),.57);}
 else{piece(g,'round',0xe9ba89,x,y,.09,w+.23,h+.22,.16,0,0,0,'stone');cavity(piece(g,'round',0x234647,x,y,.19,w,h,.05,0,0,0,'glass'),.62);}
 piece(g,'round',c,x-w*.50,y,.27,w*.24,h*.94,.13,0,-.12,0,'wood');piece(g,'round',c,x+w*.5,y,.27,w*.24,h*.94,.13,0,.12,0,'wood');
 for(const k of [-1,0,1])piece(g,'box',0x9caa9a,x+k*w*.19,y-.08,.255,.045,h*.74,.04);
 piece(g,'box',0xb59a71,x,y-.06,.255,w,.043,.04);
 piece(g,'round',0xd5b084,x,y-h/2-.045,.22,w+.37,.12,.45);
}
function awning(g,x,y,w,c,d=1.18){
 clothCanopy(g,{x,y,z:.025,width:w,depth:d,color:c,stripCount:Math.max(7,Math.floor(w/.56))});
 for(const k of [-1,1])rod(g,0x73614a,[x+k*w*.47,y-.32,.09],[x+k*w*.47,y-.12,d],.026,'wood');
}
function balcony(g,x,y,w,c){
 piece(g,'round',0xe6c091,x,y,.38,w,.16,.83);piece(g,'box',0x94664c,x,y+.62,.76,w,.09,.08);
 for(let i=0;i<Math.floor(w/.27);i++)piece(g,'box',c,x-w/2+.16+i*.27,y+.32,.75,.055,.55,.055);
 for(const k of [-1,1]){piece(g,'box',c,x+k*(w/2-.06),y+.32,.42,.075,.59,.08);piece(g,'box',c,x+k*(w/2-.06),y+.62,.42,.08,.07,.65);}
}
export function facade(variant,seed,district='bazaar'){
 const g=new T.Group(),w=6.5;
 const height=district==='residential'?4.5+rnd(seed+4)*2.8:district==='modern'?7.2+rnd(seed+4)*2.1:district==='temple'?3.65+rnd(seed+4)*1.0:variant===4?3.75:variant===5?7.6:5.5+rnd(seed+3)*1.9;
 const c=district==='heritage'?0xe8c797:district==='modern'?[0xa7c5c8,0xf4d5a7,0xa5b1c8][seed%3]:district==='temple'?[0xf1c58a,0xda9371,0xf6deb1][seed%3]:palette[(variant+Math.floor(rnd(seed+19)*palette.length))%palette.length],trim=fronts[(variant+3)%fronts.length];
 piece(g,'box',0x9c7459,0,.16,-2.0,w,.32,4.2);
 piece(g,'round',c,0,height/2,-2.0,w,height,4.0,0,0,0,'plaster');
 piece(g,'round',0xe9c99b,0,height-.15,-1.92,w+.22,.32,4.25,0,0,0,'stone');
 piece(g,'box',0xb77c58,0,height+.09,-1.91,w-.15,.15,4.0);
 for(const x of [-3.1,3.1]){piece(g,'box',0xe2b587,x,height/2,.04,.22,height,.17);piece(g,'round',0xcda073,x,2.7,.14,.39,.25,.34);}
 piece(g,'round',0xf0c89b,0,2.9,.10,w+.14,.22,.38,0,0,0,'stone');
 cavity(piece(g,'round',0xbf9270,0,2.765,.105,w-.04,.065,.29,0,0,0,'stone'),.61);
 if(district==='modern'){
  for(let y of [1.4,4.0,6.3]){if(y+.8>height)continue;for(let x of [-2.0,0,2.0]){piece(g,'round',0x184d62,x,y,.14,1.68,1.6,.19,0,0,0,'glass');piece(g,'round',0x8ec3cd,x-.35,y+.33,.25,.18,.89,.04,0,0,0,'glass');piece(g,'box',0xe2d5ad,x,y-.04,.28,1.68,.06,.07);}}
  piece(g,'round',0x305d78,0,2.6,.58,5.9,.16,1.2);label(g,seed%2?'FILTER COFFEE':'CITY BOOKS','INDIGO MARKET',0,2.72,1.21,3.8,.46,'#294d64');
 }else if(district==='temple'){
  const w2=2.7;arch(g,0xf8d6a0,0,.38,.13,w2,2.8,.21);cavity(arch(g,0x774a50,0,.51,.36,w2-.47,2.45,.08),.60);
  for(const x of [-2.12,2.12]){piece(g,'cyl',0xdfa35d,x,1.4,.32,.35,2.56,.35);piece(g,'round',0xf2cd91,x,2.65,.32,.60,.20,.60);}
  for(let i=0;i<3;i++){piece(g,'round',0xd8a875,0,.07+i*.13,.86-i*.20,4.4-i*.45,.14,.45);}
  for(let i=0;i<4;i++){let ww=3.7-i*.72;piece(g,'round',i%2?0xe99661:0xf3ce88,0,height+.22+i*.36,-.23,ww,.40,1.80-i*.31);}
  for(let x of [-1.8,1.8])for(let k=0;k<8;k++)piece(g,'sphere',k%2?0xf8b33b:0xf38925,x,2.55-k*.17,.53,.17,.19,.17);
 }else if(variant===0||variant===1||variant===3){
  // Distinct open shop or shutters / recessed service counter.
  if(variant===1){
   shutter(g,-1.37,2.45,2.25,trim);shutter(g,1.35,2.45,2.25,trim);
  }else{
   cavity(piece(g,'round',0x31443f,0,1.20,.06,5.35,2.35,.16,0,0,0,'wood'),.49);
   for(let i=0;i<5;i++){piece(g,'box',0x926944,-2.1+i*1.05,1.60,.17,.07,1.3,.10);piece(g,'box',0xc1945e,-2.1+i*1.05,.96,.21,1.0,.085,.16);}
   for(let i=0;i<13;i++)piece(g,'round',[0xb36c43,0xc8a24a,0x8aa56d,0xf3dfa8][i%4],-2.20+i*.35,1.12+(i%2)*.35,.24,.25,.29,.18);
   piece(g,'round',0x9c633d,0,.58,.22,5.15,.65,.42);
  }
  let sign=shopSigns[(variant+Math.floor(seed*1.9))%shopSigns.length];piece(g,'box',trim,0,2.73,.12,5.3,.45,.16);
  label(g,sign[0],sign[1],0,2.73,.223,4.8,.42,variant===3?'#a34437':'#1b5554');
  awning(g,0,2.35,5.25,variant===1?0xd45a48:trim);
 }else if(variant===2){
  // Residence with large timber doorway, stoop, side lattice.
  door(g,0,2.1,2.5,0x3f716e);for(const x of [-2.1,2.1])window(g,x,1.54,1.05,1.4,trim,true);
  label(g,'12','VERMA NIWAS',0,2.88,.23,2.0,.44,'#815243');
 }else if(variant===4){
  door(g,-1.67,1.7,2.34,trim);door(g,1.68,1.7,2.34,trim);piece(g,'box',0xd9a77b,0,1.49,.15,.22,2.8,.22);
  awning(g,0,2.65,5.7,0x8c5361);
 }else{
  // Civic sandstone arcade: sculpted arch recesses and column capitals.
  for(const x of [-2.1,0,2.1]){arch(g,0xc9a478,x,.19,.05,1.94,2.72,.18);cavity(arch(g,0x385356,x,.28,.24,1.62,2.44,.05),.52);}
  for(const x of [-3.1,-1.05,1.05,3.1]){piece(g,'cyl',0xe5c49c,x,1.51,.42,.31,2.47,.31);piece(g,'round',0xf0d2a9,x,.33,.42,.51,.20,.51);piece(g,'round',0xf0d2a9,x,2.75,.42,.54,.18,.52);}
 }
 if(height>4.4&&district!=='modern'&&district!=='temple'){
  const y=4.25;for(const x of [-2.1,0,2.1])window(g,x,y,1.08,1.65,trim,variant%2===0);
  if(variant===0||variant===2||variant===5){balcony(g,0,3.36,5.55,trim);for(const x of [-1.85,1.85]){piece(g,'cyl',0x9b603b,x,3.60,.56,.28,.35,.28);for(let j=0;j<4;j++)piece(g,'sphere',j%2?0xc85374:0x4f8a57,x+(j-1.5)*.10,3.86,.61,.31,.34,.29);}}
  if(height>6.7){for(const x of [-2.0,0,2.0])window(g,x,6.23,.92,1.04,trim,false);}
 }
 if(variant===4){piece(g,'box',0xf7cf94,0,height+.22,-1.91,6.75,.32,4.3);for(let i=0;i<5;i++)piece(g,'round',0xcf9870,-2.8+i*1.4,height+.52,.05,.62,.41,.32);}
 if(district==='residential'){
  balcony(g,0,3.30,4.7,trim);for(let i=0;i<4;i++)piece(g,'box',[0xffefce,0xa6c8c2,0xdd7a7f,0xf2c054][i],-1.5+i*.94,3.78,.80,.57,.63,.025,0,0,(i%2?1:-1)*.08);
  for(let k=0;k<2;k++){piece(g,'cyl',0xb1764b,-2.8+k*5.6,.3,.68,.44,.50,.44);piece(g,'ball',0x5d965e,-2.8+k*5.6,.68,.68,.63,.63,.60);}
 }
 if(district==='heritage'){for(let i=0;i<8;i++)piece(g,'round',0xc69e68,-2.8+i*.8,height-.1,.20,.35,.31,.34);}
 if(rnd(seed+40)>.32){piece(g,'cyl',0x647778,-1.65,height+.49,-1.5,.91,.89,.91);piece(g,'cyl',0x455859,-1.65,height+.96,-1.5,1,.12,1);}
 // Distinct roof profile and hand-painted niche/cornice.
 if(district==='residential'&&seed%2===0){
  piece(g,'round',0xb77750,-1.2,height+.36,-1.55,3.58,.62,3.38,0,0,0,'ceramic');
  for(let k=0;k<9;k++)piece(g,'round',0xa96549,-2.80+k*.40,height+.42,.02,.31,.19,.34,0,0,0,'ceramic');
 }else if(district==='modern')piece(g,'round',0x567b8d,0,height+.73,-1.9,3.7,1.1,2.45,0,0,0,'glass');
 else if(district==='bazaar'&&seed%2===1)piece(g,'round',0xf0d0a1,-1.42,height+.70,-1.52,2.68,1.15,2.70,0,0,0,'plaster');
 facadeStory(g,district,seed,w,height);
 // Painted side walls, drainpipe and trim silhouette.
 rod(g,0x776a55,[2.96,.3,.16],[2.96,height-.2,.16],.045);
 return bake(g);
}
export function planter(seed){const g=new T.Group();piece(g,'round',0xb87b55,0,.17,0,1.16,.34,1.08);piece(g,'box',0x594a31,0,.345,0,.98,.045,.89);for(let k=0;k<6;k++){let a=k*2.3999;piece(g,'ball',0x397550,Math.cos(a)*.30,.46,Math.sin(a)*.29,.48,.35,.48);piece(g,'sphere',k%3?0xf9ab2f:0xdb5b87,Math.cos(a)*.32,.65,Math.sin(a)*.31,.21,.20,.21);}return bake(g);}
export function lamp(){const g=new T.Group();rod(g,0x245658,[0,.0,0],[0,3.7,0],.068);rod(g,0x245658,[0,3.7,0],[0,4.1,.62],.047);piece(g,'round',0x29494a,0,4.1,.70,.32,.16,.55);piece(g,'round',0xffe4ac,0,4.03,.70,.23,.062,.40);piece(g,'cyl',0x2a4b4c,0,.15,0,.32,.30,.32);return bake(g);}
function flags(s){const g=new T.Group();let f=frame(s,0,0);let local=(x,y,z)=>[x,y,z];rod(g,0x786145,[-6.4,5.5,0],[6.4,5.5,0],.02);for(let i=0;i<15;i++){const x=-5.6+i*.8,y=5.43-.17*Math.cos(x/6),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([x-.29,y,0,x+.29,y,0,x+.03,y-.65,.03],3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));geo.computeVertexNormals();let m=new T.Mesh(geo,new T.MeshStandardMaterial({color:[P.gold,P.coral,P.teal,P.cream,P.pink][i%5],side:T.DoubleSide,roughness:1}));g.add(m);}at(g,s,0);return bake(g);}
function clockTower(seed){const g=new T.Group();piece(g,'box',0xe1bf90,0,3.6,-1.9,5.7,7.2,3.8);for(let y of [1.5,3.7,5.8]){piece(g,'box',0xf3d3a5,0,y+.7,.1,5.9,.20,.3);for(let x of [-1.65,0,1.65])window(g,x,y,1.04,1.45,0x8d8c77,true);}piece(g,'round',0xeacba0,0,7.22,-1.9,6.03,.35,4.05);piece(g,'cyl',0xb66e54,0,8.0,-1.9,3.75,1.7,3.75);piece(g,'sphere',0xe8b47c,0,8.82,-1.9,3.2,2.35,3.2);piece(g,'cyl',0xf2ca75,0,10.0,-1.9,.18,.66,.18);piece(g,'cyl',0x263d40,0,7.95,.02,1.45,.12,1.45,Math.PI/2);piece(g,'cyl',0xffe2aa,0,7.95,.10,1.26,.055,1.26,Math.PI/2);for(let j=0;j<12;j++){let a=j*Math.PI/6;piece(g,'box',0x384a48,.50*Math.sin(a),7.95+.50*Math.cos(a),.143,.05,.10,.025,0,0,-a);}rod(g,0x293e43,[0,7.95,.17],[.14,8.34,.17],.026);rod(g,0x293e43,[0,7.95,.17],[-.29,7.92,.17],.034);return bake(g);}
function parkWall(){const g=new T.Group();piece(g,'box',0xc3906c,0,.32,-.3,6.6,.65,.7);piece(g,'box',0xf3cda0,0,.72,-.3,6.65,.15,.78);for(let i=0;i<11;i++){const x=-3.1+i*.62;piece(g,'box',0x225b57,x,1.06,-.28,.09,.67,.10);}piece(g,'box',0x225b57,0,1.36,-.28,6.55,.12,.12);return bake(g);}
function makeArchway(s){const g=new T.Group();for(let k of [-1,1]){piece(g,'round',0xce987c,k*5.6,2.65,0,1.2,5.3,1.14);piece(g,'round',0xf2cca0,k*5.6,5.12,0,1.44,.29,1.4);piece(g,'box',0x186663,k*5.05,1.4,0,.10,.62,1.14);}
 // Repeated shaded arch rhythm with open road.
 for(let i=0;i<17;i++){let a=Math.PI*i/16;let x=5.55*Math.cos(a),y=4.8+2.05*Math.sin(a);piece(g,'round',i%2?0xe8c09b:0xd19a79,x,y,0,.91,.75,1.4,0,0,Math.atan2(2.05*Math.cos(a),-5.55*Math.sin(a)));}at(g,s,0);return bake(g);}
function sidewalkLife(type,seed){
 const g=new T.Group();
 if(type==='bench'){piece(g,'round',0xb5834e,0,.58,0,1.9,.12,.54);piece(g,'box',0xb5834e,0,.96,-.21,1.9,.28,.09);for(let x of [-.76,.76]){rod(g,0x325e58,[x,0,-.19],[x,.99,-.19],.045);rod(g,0x325e58,[x,0,.20],[x,.57,.20],.045);}}
 else if(type==='bus'){for(let x of [-1.2,1.2])rod(g,0x2d686f,[x,0,0],[x,2.45,0],.06);piece(g,'round',0x3d918f,0,2.45,.05,2.9,.19,1.2);piece(g,'box',0xc0ddda,0,1.32,-.30,2.35,1.55,.06);label(g,'BUS STOP','CITY ROUTE',0,2.18,.15,1.48,.32,'#224e65');piece(g,'box',0x776b57,0,.58,0,2.0,.12,.45);}
 else if(type==='cycle'){for(let z of [-.63,.63]){const w=new T.Mesh(new T.TorusGeometry(.32,.045,6,18),mat(0x303d48));w.rotation.y=Math.PI/2;w.position.set(0,.36,z);g.add(w);}rod(g,0x286c60,[0,.36,-.63],[0,.87,-.24],.026);rod(g,0x286c60,[0,.36,.63],[0,.87,.23],.026);rod(g,0x286c60,[0,.36,.05],[0,.87,-.24],.026);rod(g,0x286c60,[0,.36,.05],[0,.87,.23],.026);rod(g,0x286c60,[0,.87,-.24],[0,.87,.23],.026);piece(g,'round',0x6e4c3a,0,.92,.23,.28,.10,.31);}
 else {piece(g,'round',0xc67d4b,0,.56,0,1.22,1.12,.72);piece(g,'box',0xf7cd82,0,1.14,0,1.42,.12,.88);label(g,'NEWS','सुबह',0,.81,.39,1.03,.35,'#9d4741');for(let i=0;i<4;i++)piece(g,'box',0xf9e6bd,-.4+i*.26,1.26,.03,.21,.18,.45);}
 return bake(g);
}
function drain(s0,d,material){const g=new T.Group();piece(g,'box',0x46565a,0,.01,0,.24,.023,.67);for(let i=0;i<6;i++)piece(g,'box',0x89918a,0,.033,-.27+i*.108,.24,.035,.042);at(g,s0,d);return bake(g);}
function curbFace(s0,s1,d,material){const p=[],ix=[];let n=Math.ceil((s1-s0)/.65);for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n;for(const y of [.015,.22]){let f=frame(s,d,y);p.push(f.x,f.y,f.z);}if(i<n){let a=2*i;ix.push(a,a+1,a+2,a+2,a+1,a+3);}}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array((n+1)*4),2));geo.setIndex(ix);geo.computeVertexNormals();return new T.Mesh(geo,material);}
export class Street{
 constructor(scene,level="dilli"){this.level=level;this.scene=scene;this.tiles=new Map();this.road=bgRoad();this.pave=bgPave();this.templates=new Map();this.garden=new FoliageGarden(scene);}
 template(key,make){if(!this.templates.has(key))this.templates.set(key,make());return this.templates.get(key).clone(true);}
 update(s){const i=Math.floor(s/CHUNK);this.currentTile=i;for(let k=i-1;k<=i+6;k++)if(!this.tiles.has(k))this.make(k);
  for(const [k,g] of this.tiles){if(g.userData.detail){const near=k*CHUNK-s<52;g.userData.detail.visible=near;g.userData.far.visible=!near;const shadowed=k*CHUNK-s<28&&k*CHUNK-s>-24;if(g.userData.shadowed!==shadowed){g.userData.shadowed=shadowed;g.userData.detail.traverse(o=>{if(o.isMesh&&o.material?.vertexColors)o.castShadow=shadowed;});}}}
  for(const [k,g] of this.tiles)if(k<i-2||k>i+7){g.removeFromParent();this.garden.deleteTile(k);g.traverse(o=>{if(o.isMesh&&o.userData.owned)o.geometry.dispose();});this.tiles.delete(k);}
  this.garden.sync(s);
  if(typeof window!=='undefined'&&typeof window.requestIdleCallback==='function'&&!this.preparing&&!this.tiles.has(i+7)){
    this.preparing=true;window.requestIdleCallback(()=>{this.preparing=false;const latest=this.currentTile;if(latest===i&&!this.tiles.has(i+7))this.make(i+7);},{timeout:700});
  }
 }
 make(i){const g=new T.Group(),far=new T.Group(),s0=i*CHUNK,s1=s0+CHUNK,dist=districtAt(s0+7),seed=i*37,plants=[],blockers=[],pink=this.level==='pink';
  const add=(o,owned=false)=>{if(owned)o.userData.owned=true;g.add(o);return o;};
  add(ribbon(s0,s1,-ROAD_HALF,ROAD_HALF,.0,this.road,3.2),true);
  for(const side of [-1,1]){
   const [d0,d1]=side<0?[-WALK_EDGE,-ROAD_HALF]:[ROAD_HALF,WALK_EDGE];
   add(ribbon(s0,s1,d0,d1,.19,this.pave,1.4),true);
   add(ribbon(s0,s1,side<0?-14:6.35,side<0?-6.35:14,.15,mat(dist==='park'?0x7b9a5d:0xdcb894),4),true);
   for(let row=0;row<2;row++){const ss=s0+3.0+row*7.4,sk=this.template('skyline-'+(Math.abs(i+side+row)%7),()=>pink?pinkSkyline(Math.abs(i+side+row)%6):skylineModule(Math.abs(i+side+row)%5,Math.abs(seed+row+side)%11));at(sk,ss,side*(row?22.9:15.2+rnd(seed+side)*2.5),.10,side<0?Math.PI/2:-Math.PI/2);sk.userData.backdrop=true;far.add(sk);const nsk=sk.clone(true);nsk.userData.backdrop=true;add(nsk);}
   for(let n=0;n<7;n++){const a=s0+n*2,b=a+2;const m=ribbon(a,b,side<0?-4.50:4.32,side<0?-4.32:4.50,.22,curbs[(i*7+n+70)%2],1);add(m,true);add(curbFace(a,b,side*ROAD_HALF,curbs[(i*7+n+70)%2]),true);}
   for(let n=0;n<2;n++){
    const s=s0+3.5+7*n,variant=((i*2+n+(side===1?3:0))%6+6)%6;
    let obj;
    // Distant silhouette keeps the same massing / color family, not a blank horizon.
    const proxy=new T.Group(),ph=dist==='residential'?5.4:dist==='temple'?4.1:dist==='modern'?8:dist==='heritage'?7.6:6.2;
    if(pink){piece(proxy,'box',0xe49a91,0,ph/2,-2,6.5,ph,4);piece(proxy,'box',0xffdeb3,0,ph,-2,6.6,.25,4.1);for(let x=-2;x<=2;x+=2)piece(proxy,'round',0xa85f67,x,ph-1,.06,1.3,1.55,.11);}
    else if(dist==='park'){piece(proxy,'box',0xc4aa8a,0,.47,0,6.4,.90,.34);piece(proxy,'box',0x6b8361,0,1.11,0,6.4,.34,.23);rod(proxy,0x70503f,[0,0,-.7],[0,4.2,-.7],.18);piece(proxy,'ball',variant%2?0x5c9959:0xc97990,0,4.4,-.7,4.4,2.9,3.9);}
    else{const col=dist==='heritage'?0xe8c797:dist==='modern'?0xa7c5c8:dist==='temple'?0xf1c58a:palette[variant];piece(proxy,'box',col,0,ph/2,-2,6.5,ph,4);piece(proxy,'box',0xe8c59a,0,ph,-2,6.6,.28,4.1);for(let y of [1.3,3.8,6.1])if(y+1<ph)for(let x of [-2,0,2])piece(proxy,'box',0x547070,x,y,.04,1.1,1.3,.08);}
    at(proxy,s,side*6.45,.12,side<0?Math.PI/2:-Math.PI/2);far.add(proxy);
    if(pink){obj=this.template('pink-'+variant+'-'+dist,()=>regionalFacade(variant,Math.abs(seed+n+side),dist));at(obj,s,side*6.65,.12,side<0?Math.PI/2:-Math.PI/2);add(obj);blockers.push(buildingBlocker(obj));}
    else if(dist==='park' && (n===0||side===-1)){
      obj=this.template('wall',parkWall);at(obj,s,side*6.22,.12,side<0?Math.PI/2:-Math.PI/2);add(obj);
      const family=Math.abs(i+n+side)%5;plants.push({kind:family,s:s+1.1,side:side*8.25,y:.16,scale:1.10+rnd(seed+n)*.19,yaw:rnd(seed+n+side)*Math.PI});
      for(let j=0;j<3;j++)plants.push({kind:5+(j%2),s:s-2+j*1.7,side:side*6.62,y:.17,scale:.70+rnd(seed+j)*.36,yaw:j*2.4});
      for(let j=0;j<2;j++){const q=this.template('planter',()=>planter(seed));at(q,s+j*2-1.0,side*5.55,.19);add(q);}
    }else if(dist==='heritage'&&side===-1&&n===0&&i%3===0){
      obj=this.template('tower',()=>clockTower(seed));at(obj,s,side*7.0,.12,Math.PI/2);add(obj);blockers.push(buildingBlocker(obj));
    }else{
      const v=dist==='heritage'?5:dist==='residential'?2:variant;const key='facade-'+v+'-'+((i+n+10)%3)+'-'+dist;
      obj=this.template(key,()=>facade(v,Math.abs(seed+n+side)%10,dist));at(obj,s,side*6.45,.12,side<0?Math.PI/2:-Math.PI/2);add(obj);blockers.push(buildingBlocker(obj));
    }
    if((i+n+(side===1?1:0))%3===0){const q=this.template('lamp',lamp);at(q,s-2.6,side*5.53,.19,side<0?Math.PI/2:-Math.PI/2);add(q);}
    if(dist!=='park'&&((i+n+(side===1?1:0))%3===0)){const family=5+Math.abs(i+n+side)%2;plants.push({kind:family,s:s-2.3,side:side*4.88,y:.19,scale:.29+rnd(seed+n+9)*.04,yaw:rnd(seed+n)*Math.PI*2});}
    if((i+n+side)%2===0){plants.push({kind:5+Math.abs(i+n)%2,s:s+.92,side:side*4.92,y:.19,scale:.35+rnd(seed+side)*.08,yaw:rnd(seed+n)*Math.PI});}

   }
   const kind=dist==='park'?'park':dist==='modern'?'bus':dist==='residential'?'cycle':dist==='temple'?'flower':dist==='heritage'?'press':'tea';
   if(pink&&!STOPS.some(stop=>stop.lane===side&&Math.abs(stop.at-(((s0+9)%ROUTE_LENGTH+ROUTE_LENGTH)%ROUTE_LENGTH))<3.6)){const role=vendorRole(i,side);const life=this.template('pink-stall-'+role,()=>regionalVendor(role));at(life,s0+9,side*5.93,.19,side<0?Math.PI/2:-Math.PI/2);add(life);}
   else if(!pink&&i%2===0){const life=this.template('story-'+kind,()=>['bus','cycle'].includes(kind)?sidewalkLife(kind,seed):streetSet(kind,seed));at(life,s0+9.0,side*6.0,.19,side<0?Math.PI/2:-Math.PI/2);add(life);}
   if(i%3===0)add(drain(s0+3,side*4.11));
   add(ribbon(s0,s1,side<0?-4.29:4.24,side<0?-4.24:4.29,.013,paint,3),true);
  }
  for(const d of [-1.325,1.325])for(let k=0;k<4;k++){let a=s0+k*3.5+.5;add(ribbon(a,a+1.65,d-.045,d+.045,.018,paint,1),true);}
  if((dist==='bazaar'||dist==='temple')&&i%2===0)add(flags(s0+7));
  if(i%3===1){const patch=mat(0x626b73,.99,0,'stone');add(ribbon(s0+4,s0+6.7,-.65+.35*Math.sin(i),.38+.35*Math.sin(i),.009,patch,1),true);}
  // Repaired seams, worn lane paint and small drainage details at grade.
  for(let j=0;j<2;j++){const ss=s0+2.6+j*7.1,off=(rnd(seed+j*7)-.5)*6.8;const crack=mat(0x485761,.99,0,'stone');add(ribbon(ss,ss+.6,off-.018,off+.018,.012,crack,1),true);}

  if(dist==='residential'||dist==='bazaar'){const utility=new T.Group();for(let side of [-1,1]){rod(utility,0x6e6552,[side*6.0,0,0],[side*6.0,5.4,0],.072);rod(utility,0x584b40,[side*6.45,5.0,0],[side*5.55,5.0,0],.035);}for(let j=0;j<2;j++){rod(utility,0x4f4b44,[-6,5.1+j*.15,0],[0,4.86+j*.15,0],.012);rod(utility,0x4f4b44,[0,4.86+j*.15,0],[6,5.1+j*.15,0],.012);}at(utility,s0+1,0);add(bake(utility));}
  if(!pink&&dist==='heritage'&&i%3===0)add(makeArchway(s0+7));
  const byMat=new Map();for(const child of [...g.children])if(child.userData.owned){const a=byMat.get(child.material)||[];a.push(child);byMat.set(child.material,a);}
  for(const [m,ms] of byMat){const geo=mergeGeometries(ms.map(x=>x.geometry));if(!geo)continue;for(const o of ms){o.geometry.dispose();o.removeFromParent();}const mesh=new T.Mesh(geo,m);mesh.receiveShadow=true;mesh.userData.owned=true;g.add(mesh);}
  // Batch the static painted geometry per tile. Keep sign textures separate.
  const painted=[];g.updateMatrixWorld(true);g.traverse(x=>{if(x.isMesh&&x.material.vertexColors&&!x.userData.owned&&!x.material.map&&!x.userData.wind)painted.push(x);});
  if(painted.length){const parts=painted.map(x=>x.geometry.clone().applyMatrix4(x.matrixWorld));const merged=mergeGeometries(parts);parts.forEach(x=>x.dispose());if(merged){painted.forEach(x=>x.removeFromParent());const o=new T.Mesh(merged,painted[0].material);o.userData.owned=true;o.castShadow=true;o.receiveShadow=true;g.add(o);}}
  const detail=new T.Group();
  // Ground is kept for every tile; all non-ground meshes are culled beyond 52m.
  for(const child of [...g.children])if(!child.userData.owned||child.material?.vertexColors)detail.add(child);
  g.add(detail);bake(far,{paint:false});far.traverse(o=>{if(o.isMesh)o.userData.owned=true;});g.add(far);g.userData.detail=detail;g.userData.far=far;far.visible=false;
  this.scene.add(g);this.tiles.set(i,g);this.garden.setTile(i,plants,blockers);
 }
}
