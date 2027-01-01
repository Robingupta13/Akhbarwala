import {pinkObstacle,nightAmount} from '../v15/pink-city.js';
import {regionalVendor} from '../v16/market.js';
import {regionRole,vendorRole,cityPalette,PINK_VENDOR_ROLES} from '../v16/region.js';
import * as T from 'three';
import {STOPS,HAZARDS,PINK_HAZARDS,LANES,CROSSING,ROUTE_LENGTH,PAD_HALF,routeAt,hazardMotion,CROSSING_WAIT} from '../core.js';
import {frame,districtAt,animalCycles,CHUNK,slope} from './route.js';
import {P,piece,bake,mat,rnd,tex,iconTexture,shadowTexture} from './materials.js';
import {Street,at,ribbon} from './street.js';
import {vendorCart,traffic,obstacle,shadow,marker} from './props.js';
import {bicycle,newspaper,THROW_TIMING} from './bicycle.js';
import {animateStreetAnimal} from '../v13/animal-motion.js';
import {FollowCamera} from './camera.js';
import {StreetEffects} from './effects.js';
import {ART_TIME,ART_MOTION,ART_DETAIL,ART_NIGHT,styleCharacterMesh} from './stylized.js';
import {ArtRenderPipeline,studioEnvironment} from './render-pipeline.js';
import {heightScale,ADULT_HEIGHTS,targetRect} from '../v14-recovery.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),PI=Math.PI;
export const cleanMaterial=m=>m;
const scaledCitizen=rig=>{rig.root.scale.setScalar(heightScale(rig.role.replace(/^pink_/,''),rig.meta.headY));return rig;};
const V=(f)=>new T.Vector3(f.x,f.y,f.z);
function forward(d,s){let v=s-routeAt(d);if(v<-12)v+=ROUTE_LENGTH;return d+v;}
function sky(scene){
 // World-space sky dome. Horizon is warm, zenith saturated turquoise.
 const geo=new T.SphereGeometry(140,28,16);
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(0x159fbe)},mid:{value:new T.Color(0x6fc8d4)},bottom:{value:new T.Color(0xffe3b5)},night:{value:0}},vertexShader:'varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 vDir; uniform vec3 top;uniform vec3 mid;uniform vec3 bottom;uniform float night;void main(){float h=normalize(vDir).y; vec3 c=mix(bottom,mid,smoothstep(-0.03,0.12,h));c=mix(c,top,smoothstep(.06,.45,h));vec3 v=normalize(vDir);float b=sin(v.x*12.+v.z*8.)*.5+sin(v.x*21.-v.z*13.)*.28+sin(v.z*28.+v.x*9.)*.22;float clouds=smoothstep(.46,.78,b)*smoothstep(.12,.20,h)*(1.-smoothstep(.28,.41,h));c=mix(c,mix(vec3(.86,.94,.87),vec3(.18,.23,.38),night),clouds*.50);gl_FragColor=vec4(c,1.); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' .replace('; #include',';\n#include')});
 const dome=new T.Mesh(geo,material);dome.frustumCulled=false;scene.add(dome);
return dome;
}
function readyRing(){const g=new T.Group();const material=new T.MeshBasicMaterial({color:0x60f1dc,transparent:true,opacity:.8,depthWrite:false});for(const k of [-1,1]){const m=new T.Mesh(new T.BoxGeometry(.075,.035,5.25),material);m.position.set(k*.86,.055,0);g.add(m);}for(const k of [-1,1]){const m=new T.Mesh(new T.BoxGeometry(1.78,.035,.095),material);m.position.set(0,.055,k*2.6);g.add(m);}g.visible=false;return g;}
export class StudioScene{
 constructor(container,settings,{cast,renderer=null}={}){
  this.container=container;this.settings=settings;this.cast=cast;this.level=settings.level==='pink'?'pink':'dilli';const regional=role=>regionRole(this.level,role);
  for(const [role,entry] of cast.entries)entry.scene.traverse(o=>{if(o.isSkinnedMesh)styleCharacterMesh(o,role.replace(/^pink_/,''));});
  const r=this.renderer=renderer||new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});
  r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=1.10;r.setPixelRatio(1);container.appendChild(r.domElement);
  this.scene=new T.Scene();this.scene.background=new T.Color(P.sky);this.scene.fog=new T.Fog(P.haze,34,106);this.pipeline=new ArtRenderPipeline(r);this.environment=studioEnvironment(r);if(this.environment){this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.65;};
  this.camera=new T.PerspectiveCamera(58,1,.10,160);this.dome=sky(this.scene);this.follow=new FollowCamera(this.camera);this.fx=new StreetEffects(this.scene);
  this.hemi=new T.HemisphereLight(0xc5edff,0xc8a27c,1.16);this.scene.add(this.hemi);this.lamps=[new T.PointLight(0xffbb69,0,17,2),new T.PointLight(0xffbb69,0,17,2)];this.scene.add(...this.lamps);
  this.sun=new T.DirectionalLight(0xffdfac,2.18);this.sun.position.set(-17,25,13);this.scene.add(this.sun,this.sun.target);
  this.rim=new T.DirectionalLight(0xbce7ff,.68);this.scene.add(this.rim,this.rim.target);
  this.sun.shadow.radius=3;this.sun.shadow.mapSize.set(1024,1024);this.sun.shadow.camera.left=-11;this.sun.shadow.camera.right=11;this.sun.shadow.camera.top=11;this.sun.shadow.camera.bottom=-11;this.sun.shadow.camera.near=.1;this.sun.shadow.camera.far=60;this.sun.shadow.bias=-.0007;this.sun.shadow.normalBias=.035;
  this.street=new Street(this.scene,this.level);
  this.texShadow=shadowTexture();this.texPin=iconTexture('delivery');this.texSuccess=iconTexture('done');
  this.player=bicycle(cast);this.scene.add(this.player.group);this.playerShadow=shadow(1.7,3.4,this.texShadow);this.scene.add(this.playerShadow);
  this.player.group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  this.pads=STOPS.map(s=>{
   const group=new T.Group(),cart=this.level==='pink'?regionalVendor(s.id):vendorCart(s.id),citizen=scaledCitizen(cast.instantiate(regional(s.id)));group.add(cart,citizen.root);
   cart.position.set(0,0,-.75);citizen.root.position.set(0,0,.50);const icon=marker('delivery',this.texPin);icon.position.set(0,ADULT_HEIGHTS[s.id]+.5,.5);group.add(icon);
   const sh=shadow(2.8,2.3,this.texShadow);sh.position.z=.08;group.add(sh);this.scene.add(group);
   const ring=readyRing();this.scene.add(ring);return {s,group,cart,citizen,icon,ring};
  });
  this.obstacles=(this.level==='pink'?PINK_HAZARDS:HAZARDS).map((h,i)=>{
   const g=new T.Group();this.scene.add(g);let rig=null,model;
   if(h.animal){rig=cast.instantiate(h.type);model=rig.root;model.scale.setScalar(rig.meta.worldScale??1);}
   else if(h.approach){rig=traffic(h.type,i,cast.instantiate(regional(h.type==='rickshaw'?'auto_driver':'scooter_rider')));model=rig.root;}
   else model=['pottery','textilecart','camelbarrier'].includes(h.type)?pinkObstacle(h):obstacle(h);
   g.add(model);
   if(h.type==='cow'){
    // A tiny scattered hay/leaf patch at the cow’s lowered muzzle; purely visual.
    const food=new T.Group();food.position.set(0,.023,rig.meta.grazeMuzzleZ??.97);
    for(let j=0;j<9;j++){const a=j*2.39996;const leaf=new T.Mesh(new T.ConeGeometry(.025,.22,4),mat(j%3?0x8a8d48:0xb6a15b,.88,0,'leaf'));leaf.position.set(Math.cos(a)*(.08+j*.013),.015,Math.sin(a)*(.08+j*.012));leaf.rotation.set(.65,0,a);food.add(leaf);}
    bake(food);g.add(food);
   }
   g.add(shadow(h.type==='rickshaw'?2.5:h.type==='cow'||h.type==='camel'?2.1:1.55,h.type==='rickshaw'?3.1:h.type==='cow'||h.type==='camel'?3.1:1.9,this.texShadow));
   return {h,g,model,rig};
  });
  // A pair of animated crossing pedestrians and roadside characters.
  this.cross=new T.Group();this.scene.add(this.cross);
  for(let i=0;i<9;i++)piece(this.cross,'box',P.lane,-3.86+i*.96,.022,0,.59,.025,2.4);
  bake(this.cross);
  this.walkers=['resident','shopper'].map(role=>{const a=scaledCitizen(cast.instantiate(regional(role)));this.cross.add(a.root);return a;});
  this.streetPeople=Array.from({length:6},(_,i)=>{const rig=scaledCitizen(cast.instantiate(regional(['resident','commuter','student','shopper','resident','shopper'][i])));this.scene.add(rig.root);return {rig,side:i%2===0?-1:1,phase:i*1.7};});
  this.marketPeople=[];if(this.level==='pink')for(const role of PINK_VENDOR_ROLES){for(let i=0;i<2;i++){const rig=scaledCitizen(cast.instantiate(regional(role)));this.scene.add(rig.root);rig.root.visible=false;this.marketPeople.push({role,rig});}}
  this.paper=newspaper();this.scene.add(this.paper);this.paper.visible=false;
  this.scattered=Array.from({length:STOPS.length},()=>{const mesh=this.paper.clone(true);this.scene.add(mesh);mesh.visible=false;return {mesh,vel:new T.Vector3(),age:0,ground:0};});
  this.throwState=null;this.waves=new Map();this.animalYield=new Map();this.broken=new Set();this.puddleHits=new Map();this.elapsed=0;this.lastX=0;this.lastSpeed=0;this.lean=0;this.steer=0;this.accel=0;this.recipientBursts=new Map();this.camPos=new T.Vector3();this.camTarget=new T.Vector3();this.cameraReady=false;
  // Pool debris; no rigid body allocation or duplicated hit events.
  this.debris=Array.from({length:12},(_,i)=>{const m=new T.Mesh(new T.BoxGeometry(.15+i%3*.07,.08+(i%2)*.10,.28),mat(i%3?0xb97e48:0xe2b072));m.visible=false;this.scene.add(m);return {m,age:9,vel:new T.Vector3()};});
  this.sparkGeo=new T.BufferGeometry();this.sparkArray=new Float32Array(24*3);this.sparkGeo.setAttribute('position',new T.BufferAttribute(this.sparkArray,3));this.sparkMat=new T.PointsMaterial({color:0xffd467,size:.17,transparent:true,opacity:.9,depthWrite:false});this.sparks=new T.Points(this.sparkGeo,this.sparkMat);this.sparks.frustumCulled=false;this.scene.add(this.sparks);this.sparks.visible=false;this.sparkAge=9;this.sparkOrigin=new T.Vector3();
  const petalTex=tex(32,(c,n)=>{c.fillStyle='#ef83a4';c.beginPath();c.ellipse(16,16,11,5,-.35,0,Math.PI*2);c.fill();});
  this.petalsGeo=new T.BufferGeometry();this.petalsArray=new Float32Array(25*3);this.petalsGeo.setAttribute('position',new T.BufferAttribute(this.petalsArray,3));this.petals=new T.Points(this.petalsGeo,new T.PointsMaterial({map:petalTex,size:.16,transparent:true,alphaTest:.08,depthWrite:false,opacity:.72}));this.petals.frustumCulled=false;this.scene.add(this.petals);
  this.performance={fps:0,drawCalls:0,triangles:0,ratio:1};this.intervals=[];this.adapt=0;this.pixelRatio=1;this.slowWindows=0;this.fastWindows=0;
  this.resize();window.addEventListener('resize',()=>{this.resize();this.needsDraw=true;});
  r.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();container.dispatchEvent(new Event('game-context-lost'));});
  this.update(null,0,false);
 }
 resize(){this.width=this.container.clientWidth||innerWidth;this.height=this.container.clientHeight||innerHeight;this.portrait=this.height>this.width;this.camera.aspect=this.width/this.height;this.camera.fov=this.portrait?59:52;this.camera.updateProjectionMatrix();this.applyQuality(true);this.cameraReady=false;this.follow.reset();}
 applyQuality(force=false){const qa=this.settings.quality,dpr=Math.min(window.devicePixelRatio||1,1.45);let ratio=qa==='low'?.72:qa==='high'?dpr:Math.min(dpr,this.portrait?1:1.12);if(!force)ratio=Math.min(ratio,this.pixelRatio);this.pixelRatio=ratio;this.renderer.setPixelRatio(ratio);this.renderer.setSize(this.width,this.height,false);
  if(this.renderer.shadowMap){this.renderer.shadowMap.enabled=qa!=='low';this.renderer.shadowMap.type=T.PCFShadowMap;this.sun.castShadow=qa!=='low';const size=qa==='high'?1536:1024;if(this.sun.shadow.mapSize.x!==size){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(size,size);}}
  this.pipeline.configure(qa);this.pipeline.resize(this.width,this.height,ratio);ART_DETAIL.value=qa==='low'?.35:1;
 }
 resetEffects(){this.cameraReady=false;this.follow.reset();this.fx.reset();this.lastX=0;this.lastSpeed=0;this.lean=0;this.steer=0;this.recipientBursts.clear();this.throwState=null;this.paper.visible=false;this.waves.clear();this.animalYield.clear();this.broken.clear();this.puddleHits.clear();this.sparkAge=9;this.sparks.visible=false;this.player.reset();for(const q of this.scattered)q.mesh.visible=false;for(const x of this.debris){x.age=9;x.m.visible=false;}}
 scatterPapers(e){this.cancelThrow();const f=frame(e.distance-.75,e.x,.92),ground=frame(e.distance,e.x,0).y;for(let i=0;i<this.scattered.length;i++){const q=this.scattered[i];q.mesh.visible=i<e.count;q.age=0;q.ground=ground;q.mesh.position.set(f.x,f.y+.035*i,f.z);q.mesh.rotation.set(.18,i*.75,.16);const a=i*2.39996;q.vel.set(Math.cos(a)*(1.4+i*.18)+e.side*.8,2.2+i*.36,Math.sin(a)*(1.5+i*.14)+.7);}}
 throwPaper(e){this.throwState={...e,age:0,launch:null};if(!e.staged)this.recipientBursts.set(e.id,this.elapsed+THROW_TIMING.hide);}
 cancelThrow(){this.throwState=null;this.paper.visible=false;}
 celebrateDelivery(e){this.recipientBursts.set(e.id,this.elapsed);}
 yieldAnimal(e){if(e.animal)this.animalYield.set(e.id,this.elapsed);}
 burst(perfect){if(this.settings.motion)return;this.sparkAge=0;this.sparkMat.color.set(perfect?0xffd354:0x79f2c2);this.sparkOrigin.copy(this.player.group.position).add(new T.Vector3(0,1.2,0));}
 nearMiss(e){if(this.settings.motion)return;this.fx.emit(this.player.group.position.clone().add(new T.Vector3(0,.8,0)),{color:0x72f3c0,count:15,side:e.side*.8,spread:.7});}
 impact(e,run){if(e.animal&&e.braked){this.yieldAnimal(e);if(!this.settings.motion)this.fx.emit(V(frame(run.distance-1,run.x,.13)),{color:0xcab49a,count:8,spread:.55,up:.25,lifetime:.4});return;}if(e.name==='puddle'&&e.id)this.puddleHits.set(e.id,this.elapsed);if(!this.settings.motion){this.follow.impulse(e.side||1,e.hard?.35:.15);this.fx.emit(this.player.group.position.clone().add(new T.Vector3(0,.15,0)),{color:e.name==='puddle'?0x8fdce8:0xe6bb78,count:e.name==='puddle'?32:26,spread:2.3,side:(e.side||1)*.5,up:1.9});}if(e.animal){this.yieldAnimal(e);return;}
  if((e.name==='crate'||e.name==='cart')&&e.id){let key=Math.floor(run.distance/ROUTE_LENGTH)+':'+e.id;this.broken.add(key);if(!this.settings.motion){const o=this.obstacles.find(o=>o.h.id===e.id),p=o.g.position;for(let i=0;i<this.debris.length;i++){const q=this.debris[i],a=i*2.39996;q.age=0;q.m.visible=true;q.m.material.color.set(e.name==='cart'?[0xe9a34b,0x8db84a,0xbc7950][i%3]:i%3?0xb97e48:0xe2b072);q.m.position.copy(p).add(new T.Vector3(Math.cos(a)*.28,.45+(i%3)*.16,Math.sin(a)*.30));q.vel.set(Math.cos(a)*(1.3+rnd(i)*1.8),2.0+rnd(i+5)*2.3,Math.sin(a)*(1.3+rnd(i+8)*1.9));}}}
  if(!this.settings.motion){this.sparkAge=0;this.sparkOrigin.copy(this.player.group.position).add(new T.Vector3(0,.35,0));this.sparkMat.color.set(0xffb544);}
 }
 update(run,dt,active){
  this.elapsed+=dt;this.applyLighting(run?.clock??this.elapsed);ART_TIME.value=this.elapsed;ART_MOTION.value=this.settings.motion?0:1;const d=run?.distance||0,x=run?.x||0,clock=run?.clock||0;const moving=active&&run?.state==='playing';this.street.update(d);
  const thisLap=Math.floor(d/ROUTE_LENGTH),next=run?.nextStop;
  for(const o of this.obstacles){const {h,g,rig,model}=o,m=run?.hazardMotion?.(h)??hazardMotion(h,d,clock),delta=m.delta,hs=d+delta;
   g.visible=m.active!==false&&delta>-8&&delta<(h.approach?88:57)&&!this.broken.has(m.key??thisLap+':'+h.id);if(!g.visible)continue;
   const yieldAge=this.animalYield.has(h.id)?this.elapsed-this.animalYield.get(h.id):-1;
   if(yieldAge>=1.65)this.animalYield.delete(h.id);
   // Both collision and renderer read the core's actual pose. No separate
   // visual lane translation on animal contact. Cow stays put; dog crosses.
   at(g,hs,m.x,0,m.heading??0);g.rotation.x=Math.atan(slope(hs));model.rotation.y=h.type==='camel'?PI:0;
   if(rig?.wheels){for(const w of rig.wheels)w.rotation.x=(m.travel??d*h.approach)/(w.userData.radius??(h.type==='rickshaw'?.40:.37));rig.driver?.sample([{name:'Drive',time:clock*.7+h.at*.02,weight:1}]);model.rotation.z=h.type==='scooter'?Math.sin(clock*.9+h.at)*.035:0;rig.body.position.y=.018*Math.sin(d*2.4+h.at);}
   if(h.animal&&rig)animateStreetAnimal(rig,m,clock,{scale:model.scale.x,alertAge:yieldAge});
   if(h.type==='puddle'){const age=this.elapsed-(this.puddleHits.get(h.id)??-10);model.traverse(m=>{if(m.userData.ripple){m.scale.setScalar(age<1.1?1+age*1.8:1+.07*Math.sin(this.elapsed*2));m.material.opacity=age<1.1?.48*(1-age/1.1):.20;}});}
  }
  for(const p of this.pads){const sd=forward(d,p.s.at),delta=sd-d,side=p.s.lane,done=Boolean(run?.completed.has(p.s.id)),isNext=next?.id===p.s.id;
   p.group.visible=delta>-10&&delta<57;p.ring.visible=false;if(!p.group.visible)continue;
   at(p.group,sd,side*5.53,.19,side<0?PI/2:-PI/2);at(p.ring,sd,LANES[side+1],0);p.ring.rotation.x=Math.atan(slope(sd));
   if(this.recipientBursts.has(p.s.id)&&this.elapsed>=this.recipientBursts.get(p.s.id)){this.recipientBursts.delete(p.s.id);this.waves.set(p.s.id,this.elapsed+1.35);if(!this.settings.motion){const origin=V(frame(sd,side*5.04,1.55));for(const color of [0xffd56a,0xff557b,0x47ead5,0xfff2c8])this.fx.emit(origin,{count:13,color,spread:1.65,up:2.35,lifetime:1.35});this.sparkAge=0;this.sparkOrigin.copy(origin);this.sparkMat.color.set(0xffda65);}}
   p.icon.visible=done&&this.waves.get(p.s.id)>this.elapsed;
   p.icon.material.map=done?this.texSuccess:this.texPin;p.icon.position.y=ADULT_HEIGHTS[p.s.id]+.52+(this.settings.motion?0:.09*Math.sin(this.elapsed*3.2));
   const waveTime=this.waves.get(p.s.id)||0,waving=waveTime>this.elapsed;
   if(delta<37)p.citizen.animateCitizen(clock,{phase:p.s.at*.15,wave:waving?Math.min(1,(waveTime-this.elapsed)*3):0,waveSide:-side,waveAge:waving?1.35-(waveTime-this.elapsed):0,reduced:false});
  }
  const cs=forward(d,CROSSING),cd=cs-d;this.cross.visible=cd>-10&&cd<65;if(this.cross.visible){at(this.cross,cs,0);this.cross.rotation.x=Math.atan(slope(cs));}
  for(let i=0;i<this.walkers.length;i++){let w=this.walkers[i],q=1-clamp((run?.crossWait||0)/CROSSING_WAIT,0,1);w.root.visible=Boolean(run?.crossWait>0);w.root.position.set((i===0?-1:1)*(4.85-9.7*q),.04,(i-.5)*1.0);w.root.rotation.y=i===0?PI/2:-PI/2;if(w.root.visible)w.animateCitizen(clock,{walking:true,pace:1.5,phase:i,reduced:false});}
  const tile=Math.floor(d/CHUNK);
  for(let i=0;i<this.streetPeople.length;i++){const p=this.streetPeople[i],s=(tile+Math.floor(i/2))*CHUNK+4.8,local=((s%ROUTE_LENGTH)+ROUTE_LENGTH)%ROUTE_LENGTH;
   const near=STOPS.some(z=>z.lane===p.side&&Math.abs(z.at-local)<5.4)||Math.abs(CROSSING-local)<6;
   p.rig.root.visible=!near&&s-d<34&&s-d>-9;if(!p.rig.root.visible)continue;
   const walk=true,t=clock*.56+p.phase,offset=walk?1.00*Math.sin(t):0;at(p.rig.root,s+offset,p.side*5.36,.19,walk?(Math.cos(t)>0?PI:0):(p.side<0?PI/2:-PI/2));p.rig.animateCitizen(clock,{walking:walk,pace:.60,phase:p.phase,reduced:false});
  }
  // Market workers are bound to matching regional stalls. No Dilli fallback or role swapping.
  if(this.level==='pink'){for(const p of this.marketPeople)p.rig.root.visible=false;const used=new Set();for(let j=-1;j<=2;j++)for(const side of [-1,1]){const ti=tile+j,s=ti*CHUNK+9,local=((s%ROUTE_LENGTH)+ROUTE_LENGTH)%ROUTE_LENGTH;if(s-d < -10||s-d>34||STOPS.some(z=>z.lane===side&&Math.abs(z.at-local)<3.6))continue;const role=vendorRole(ti,side),p=this.marketPeople.find(q=>q.role===role&&!used.has(q));if(!p)continue;used.add(p);p.rig.root.visible=true;at(p.rig.root,s+1.08,side*5.65,.19,side<0?PI/2:-PI/2);p.rig.animateCitizen(clock,{phase:ti*.7+side,reduced:this.settings.motion});}}
  const vel=run?.lateralVelocity??(dt>0?clamp((x-this.lastX)/dt,-12,12):0),speed=run?.speed||0;
  const physicalLean=run?.lean??clamp(-vel*.023,-.25,.25);
  const leanTarget=this.settings.motion?physicalLean*.28:physicalLean;
  this.lean+=(leanTarget-this.lean)*Math.min(1,dt*12||1);
  this.steer+=(clamp(run?.steer??vel*.025,-.55,.55)-this.steer)*Math.min(1,dt*14||1);
  this.accel+=(clamp(run?.acceleration??(speed-this.lastSpeed)/Math.max(dt,.016),-12,9)-this.accel)*Math.min(1,dt*8||1);this.lastSpeed=speed;
  // Local bike forward is -Z. Heading follows actual lateral/forward motion;
  // steering and banking are not fake sprites changing lanes.
  at(this.player.group,d,x,0);this.player.group.rotation.y+=clamp(-Math.atan2(vel,Math.max(3,speed)),-.55,.55);this.player.group.rotation.x=Math.atan(slope(d));this.player.group.rotation.z=this.lean;
  at(this.playerShadow,d,x,.023);this.playerShadow.rotation.x=-PI/2+Math.atan(slope(d));this.lastX=x;
  const t=this.throwState,feel={steer:this.steer,accel:this.accel,lean:this.lean,lateralVelocity:vel,brake:Math.max(run?.brake??0,(run?.animalBrake||run?.crossWait>0)? .6 : 0),recover:run?.recover||0,speed,clock,dt};
  if(t){
   const beforeAge=t.age;t.age=t.staged&&run?Math.max(0,run.clock-t.started):t.age+dt;
   // If a slow frame straddles the release, sample the exact release pose
   // once. No launch pop from a hand already in its follow-through/regrip.
   if(!t.launch&&beforeAge<THROW_TIMING.release&&t.age>=THROW_TIMING.release){
    this.player.pose(d,run,{...t,age:THROW_TIMING.release},this.settings.motion,feel);
    t.launch=this.player.skin.grips.get(t.lane).getWorldPosition(new T.Vector3()).clone();
   }
  }
  if(run?.crash)this.player.poseCrash(d,run,this.settings.motion,feel);else this.player.pose(d,run,t,this.settings.motion,feel);
  if(t){const hand=this.player.skin.grips.get(t.lane),handAt=hand.getWorldPosition(new T.Vector3());
   if(t.age<THROW_TIMING.pickup)this.paper.visible=false;
   else if(t.age<THROW_TIMING.release){this.paper.visible=true;this.paper.position.copy(handAt);this.paper.rotation.set(.25,t.lane*.4,t.lane*.45);}
   else{if(!t.launch)t.launch=handAt.clone();const u=clamp((t.age-THROW_TIMING.release)/((t.arrive??THROW_TIMING.hide)-THROW_TIMING.release),0,1),target=this.recipientWorld(t.id,t.targetDistance,t.lane);this.paper.position.copy(t.launch).lerp(target,u);this.paper.position.y+=Math.sin(u*PI)*.75;this.paper.rotation.set(this.settings.motion?0:u*PI*2,t.lane*u*PI*.8,0);this.paper.visible=u<1;if(u<1&&!this.settings.motion)this.fx.emit(this.paper.position,{count:2,color:0xfff0c9,spread:.17,up:.13,lifetime:.28});}
   if(t.age>=Math.max(THROW_TIMING.cleanup,(t.arrive??THROW_TIMING.hide)+.02)){this.paper.visible=false;this.throwState=null;}
  }else this.paper.visible=false;
  this.follow.update(d,x,run?.speed||0,dt,{reduced:this.settings.motion,aspect:this.width/this.height});
  this.dome.position.copy(this.camera.position);
  if(moving&&!this.settings.motion&&this.accel<-2&&Math.floor(this.elapsed*24)%3===0)this.fx.emit(V(frame(d-1.0,x,.15)),{color:0xc5b29a,count:2,spread:.6,up:.3,lifetime:.35});
  this.fx.update(dt,this.settings.motion);
  for(let i=0;i<this.lamps.length;i++)this.lamps[i].position.copy(V(frame(d+7+i*13,(i%2?1:-1)*5.4,4.1)));
  this.sun.target.position.copy(V(frame(d+8,0,0)));this.sun.position.copy(this.sun.target.position).add(new T.Vector3(-17,25,13));this.rim.target.position.copy(this.player.group.position);this.rim.position.copy(this.player.group.position).add(new T.Vector3(7,10,-11));
  for(const q of this.debris){if(q.age>1.0){q.m.visible=false;continue;}q.age+=dt;q.vel.y-=dt*9.8;q.m.position.addScaledVector(q.vel,dt);if(q.m.position.y<.07){q.m.position.y=.07;q.vel.y=Math.abs(q.vel.y)*.27;q.vel.multiplyScalar(.60);}q.m.rotation.x+=dt*5;q.m.rotation.z+=dt*3;q.m.scale.setScalar(Math.max(.05,1-Math.max(0,q.age-.70)/.30));}
  for(const q of this.scattered){if(!q.mesh.visible)continue;q.age+=dt;if(q.mesh.position.y>q.ground+.032||q.vel.y>0){q.vel.y-=dt*7.5;q.mesh.position.addScaledVector(q.vel,dt);q.mesh.rotation.x+=dt*(3.7+Math.sin(q.age*13));q.mesh.rotation.z+=dt*2.1;if(q.mesh.position.y<=q.ground+.032){q.mesh.position.y=q.ground+.032;q.vel.set(0,0,0);q.mesh.rotation.x=0;q.mesh.rotation.z=0;}}}
  this.sparkAge+=dt;this.sparks.visible=this.sparkAge<.75&&!this.settings.motion;
  if(this.sparks.visible){for(let i=0;i<24;i++){const a=i*2.4,r=this.sparkAge*(.4+(i%6)*.25);this.sparkArray[i*3]=this.sparkOrigin.x+Math.cos(a)*r;this.sparkArray[i*3+1]=this.sparkOrigin.y+this.sparkAge*(.9+i%3*.6)-this.sparkAge*this.sparkAge*.8;this.sparkArray[i*3+2]=this.sparkOrigin.z+Math.sin(a)*r;}this.sparkGeo.attributes.position.needsUpdate=true;this.sparkMat.opacity=Math.max(0,1-this.sparkAge/.75);}
  const petalN=this.settings.quality==='low'?8:23;this.petals.visible=!this.settings.motion;this.petalsGeo.setDrawRange(0,petalN);
  if(this.petals.visible){for(let i=0;i<petalN;i++){const ahead=((rnd(i*37)*36-this.elapsed*.55)%36+36)%36-3,offset=-4.1+rnd(i*91)*8.2+.35*Math.sin(this.elapsed+i),height=.30+((rnd(i*11)*4.5-this.elapsed*.39)%4.5+4.5)%4.5;const f=frame(d+ahead,offset,height);this.petalsArray.set([f.x,f.y,f.z],i*3);}this.petalsGeo.attributes.position.needsUpdate=true;}
  this.pipeline.render(this.scene,this.camera);
 }
 recipientWorld(id,d,lane){
  const p=this.pads.find(p=>p.s.id===id);
  if(p?.group.visible)return p.citizen.root.localToWorld(new T.Vector3(0,(p.citizen.meta.headY||1.8)*.64,.14));
  return V(frame(d,lane*5.04,(ADULT_HEIGHTS[id]||1.7)*.64+.19));
 }
 recipientTarget(run){
  const next=run?.nextStop,win=run?.deliveryWindow;if(!next||!win||run.crash||run.pendingDelivery)return null;
  const p=this.pads.find(q=>q.s.id===next.id);if(!p?.group.visible)return null;
  this.camera.updateMatrixWorld(true);p.citizen.root.updateWorldMatrix(true,true);
  const points=[],height=p.citizen.meta.headY||1.8;
  for(const x of [-.44,.44])for(const z of [-.3,.3])for(const y of [.05,height+.10]){
   const v=p.citizen.root.localToWorld(new T.Vector3(x,y,z));const cameraSpace=v.clone().applyMatrix4(this.camera.matrixWorldInverse);const q=v.project(this.camera);points.push([(q.x+1)*this.width/2,(1-q.y)*this.height/2,-cameraSpace.z]);
  }
  const rect=targetRect(points,this.width,this.height);return rect?{...rect,id:next.id,name:next.name,remaining:win.remaining,fraction:win.fraction,ready:run.opportunity?.id===next.id}:null;
 }
 applyLighting(clock){
  const n=nightAmount(this.settings.lighting,clock),mix=(a,b)=>new T.Color(a).lerp(new T.Color(b),n);
  if(Math.abs(n-(this.night??-1))<.006)return;this.night=n;ART_NIGHT.value=n;
  const p=cityPalette(this.level);this.hemi.color.copy(mix(...p.hemi));this.hemi.groundColor.copy(mix(...p.ground));this.hemi.intensity=1.16-.28*n;
  this.sun.color.copy(mix(0xffdfac,0xb2c9ff));this.sun.intensity=2.18-1.52*n;this.rim.color.copy(mix(...p.rim));this.rim.intensity=.68+.45*n;
  this.scene.environmentIntensity=.65-.34*n;this.scene.fog.color.copy(mix(...p.haze));this.scene.fog.near=34-4*n;this.scene.fog.far=106-15*n;
  const u=this.dome.material.uniforms;u.night.value=n;u.top.value.copy(mix(...p.top));u.mid.value.copy(mix(...p.mid));u.bottom.value.copy(mix(...p.horizon));this.renderer.toneMappingExposure=1.10+.12*n;
  for(const l of this.lamps)l.intensity=n*18;
 }
 measure(dt){if(dt<=0||!Number.isFinite(dt))return;this.intervals.push(dt);if(this.intervals.length>100)this.intervals.shift();this.adapt+=dt;if(this.adapt<1.7)return;this.adapt=0;const a=[...this.intervals].sort((a,b)=>a-b),fps=Math.round(a.length/a.reduce((n,v)=>n+v,0));this.performance={fps,p95:Math.round(a[Math.floor((a.length-1)*.95)]*10000)/10,drawCalls:this.pipeline.stats.drawCalls??this.renderer.info.render.calls,triangles:this.pipeline.stats.triangles??this.renderer.info.render.triangles,ratio:this.pixelRatio,ao:this.pipeline.stats.ao,bloom:this.pipeline.stats.bloom,hdr:this.pipeline.stats.hdr,geometries:this.renderer.info.memory?.geometries??0,textures:this.renderer.info.memory?.textures??0};
  if(this.settings.quality==='auto'&&a.length>8){
   this.slowWindows=fps<48?this.slowWindows+1:0;this.fastWindows=fps>=58?this.fastWindows+1:0;
   if(this.slowWindows>=2){this.slowWindows=0;
    if(this.pipeline.quality!=='low'){this.pipeline.configure('low');ART_DETAIL.value=.25;}
    else if(this.pixelRatio>.70){this.pixelRatio=Math.max(.68,this.pixelRatio-.10);this.renderer.setPixelRatio(this.pixelRatio);this.renderer.setSize(this.width,this.height,false);this.pipeline.resize(this.width,this.height,this.pixelRatio);}
   }
   if(this.fastWindows>=5&&this.pixelRatio<.95){this.fastWindows=0;this.pixelRatio=Math.min(.95,this.pixelRatio+.05);this.renderer.setPixelRatio(this.pixelRatio);this.renderer.setSize(this.width,this.height,false);this.pipeline.resize(this.width,this.height,this.pixelRatio);}
  }
 }
}
