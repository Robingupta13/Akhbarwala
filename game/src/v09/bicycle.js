import * as T from 'three';
import {P,piece,rod,bake,mat,rnd,skinSurface} from './materials.js';
import {tiedPapers} from './street-art.js';
import {attachCourier,poseCourier} from '../animation/skinned-cast.js';
import {pedalKnee,smooth,blend3} from '../animation/motion.js';
import {cadence,frame} from './route.js';
import {STOPS,LANES} from '../core.js';
const PI=Math.PI;
const GREEN=0x183f34,STEEL=0xb3bcb5,DARK=0x273437,BRASS=0xd8b25b;
function staticWheel(g,z){const w=new T.Group();w.position.set(0,.55,z);g.add(w);
 const tire=new T.Mesh(new T.TorusGeometry(.498,.052,14,48),mat(DARK,.92,0,'rubber'));tire.rotation.y=PI/2;w.add(tire);
 const rim=new T.Mesh(new T.TorusGeometry(.45,.017,10,48),mat(STEEL,.32,.65,'metal'));rim.rotation.y=PI/2;w.add(rim);
 for(let i=0;i<24;i++){const a=i*PI/12,aa=a+(i%2?-.15:.15);rod(w,STEEL,[(i%2?1:-1)*.072,.026*Math.cos(aa),.026*Math.sin(aa)],[0,.447*Math.cos(a),.447*Math.sin(a)],.0078,'metal');}piece(w,'cyl',0x697c78,0,0,0,.14,.18,.14,0,0,PI/2);
 bake(w);return w;
}
function fender(g,z){
 const geo=new T.TorusGeometry(.561,.028,12,48,PI*1.07),m=new T.Mesh(geo,mat(GREEN,.44,.12,'paint'));m.rotation.y=PI/2;m.rotation.x=-.03;m.position.set(0,.55,z);g.add(m);
 for(const side of [-1,1])rod(g,STEEL,[side*.045,.55,z],[side*.044,.93,z+.35],.012);
}
function makePaper(g){
 for(let i=0;i<4;i++)piece(g,'round',i%2?0xffefd0:0xe9d9b4,0,.006+i*.014,0,.58,.018,.51);
 piece(g,'box',0x4c6261,-.13,.066,-.12,.25,.009,.09);piece(g,'box',0xbb3e38,0,.068,.21,.60,.012,.065);
 for(let i=0;i<4;i++)piece(g,'box',0x81897c,-.11,.067,-.02+i*.054,.29,.007,.012);
 piece(g,'box',0x587d80,.16,.067,-.01,.15,.007,.20,0,0,0,'paper');for(let k=0;k<5;k++)piece(g,'box',0x9c8e71,-.29,.010+k*.010,0,.006,.004,.49,0,0,0,'paper');g.traverse(o=>{if(o.isMesh)skinSurface(o,'paper');});return bake(g);
}
export function bicycle(cast){
 const group=new T.Group(),chassis=new T.Group();group.add(chassis);
 const wheels=[staticWheel(group,-.88),staticWheel(group,.88)];fender(chassis,-.88);fender(chassis,.88);
 const BB=[0,.54,.13],SEAT=[0,1.09,.21],FT=[0,1.15,-.60];
 for(const k of [-1,1]){
  let x=k*.07;rod(chassis,GREEN,[x,.55,.88],[x,1.09,.21],.036);rod(chassis,GREEN,[x,.55,.88],[x,.54,.13],.034);rod(chassis,GREEN,[x,.55,-.88],[x,1.15,-.60],.04);
 }
 rod(chassis,GREEN,BB,SEAT,.057);rod(chassis,GREEN,BB,FT,.057);rod(chassis,GREEN,SEAT,FT,.045);rod(chassis,GREEN,[0,1.01,.20],[0,1.05,-.60],.033);
 rod(chassis,BRASS,[0,1.095,.11],[0,1.135,-.40],.044);piece(chassis,'round',GREEN,.105,.54,.49,.14,.28,.95);piece(chassis,'round',BRASS,.183,.55,.49,.018,.064,.72);
 const handle=new T.Group();handle.position.set(0,1.12,-.60);group.add(handle);const handleGeo=new T.Group();handleGeo.position.set(0,-1.12,.60);handle.add(handleGeo);
 rod(handleGeo,STEEL,[0,1.12,-.60],[0,1.38,-.69],.036);
 for(const k of [-1,1]){rod(handleGeo,STEEL,[0,1.38,-.69],[k*.30,1.385,-.71],.032);rod(handleGeo,STEEL,[k*.30,1.385,-.71],[k*.49,1.43,-.55],.034);rod(handleGeo,DARK,[k*.38,1.40,-.63],[k*.57,1.44,-.50],.044);rod(handleGeo,STEEL,[k*.44,1.42,-.58],[k*.54,1.39,-.74],.015);} bake(handleGeo);
 piece(chassis,'round',0x69482d,0,1.18,.20,.37,.11,.43);for(let k of [-1,1])piece(chassis,'cyl',STEEL,k*.10,1.10,.25,.062,.15,.062);
 piece(chassis,'sphere',0x849a95,0,1.12,-.90,.31,.30,.24);piece(chassis,'sphere',0xffe5a3,0,1.13,-1.013,.24,.22,.069);
 piece(chassis,'round',0xb83f38,0,.96,1.34,.21,.15,.07);
 piece(chassis,'cyl',BRASS,.35,1.50,-.64,.12,.09,.12);
 for(const k of [-1,1]){rod(chassis,GREEN,[k*.32,1.022,.48],[k*.32,1.022,1.28],.043);rod(chassis,GREEN,[k*.12,.55,.88],[k*.31,1.022,1.17],.034);}
 for(let k=0;k<7;k++)rod(chassis,STEEL,[-.32,1.03,.52+k*.112],[.32,1.03,.52+k*.112],.022);
 // Roadster design: curved brake cables, saddle spring, polished frame
 // accents, traditional bell, chain drive and separate rear reflector.
 for(let k of [-1,1]){const path=new T.CatmullRomCurve3([new T.Vector3(k*.43,1.41,-.64),new T.Vector3(k*.21,1.36,-.83),new T.Vector3(k*.11,1.08,-.94),new T.Vector3(k*.16,.72,-.91)]);chassis.add(new T.Mesh(new T.TubeGeometry(path,18,.011,7,false),mat(DARK,.92,0,'rubber')));
 const spring=[];for(let j=0;j<29;j++){let a=j*PI/6;spring.push(new T.Vector3(k*.095+Math.cos(a)*.039,1.09+j*.0034,.25+Math.sin(a)*.039));}chassis.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spring),28,.010,5,false),mat(STEEL,.32,.70,'metal')));}
 rod(chassis,0x7a8b85,[.18,.59,.1],[.18,.59,.86],.018,'metal');rod(chassis,0x7a8b85,[.18,.49,.1],[.18,.49,.86],.018,'metal');
 rod(chassis,0x435c54,[-.11,.68,.64],[-.27,.16,.91],.030,'metal');
 piece(chassis,'round',0xbe4037,0,.94,1.38,.25,.18,.08,0,0,0,'paint');piece(chassis,'round',0xf79051,0,.95,1.427,.18,.12,.02,0,0,0,'glass');
 for(let k of [-1,1])piece(chassis,'round',0xe0bf65,k*.061,1.08,-.20,.027,.042,.52,0,0,0,'metal');
 chassis.traverse(o=>{if(o.isMesh){const hex=o.material.color?.getHex();if(hex===GREEN)skinSurface(o,'paint');if(hex===STEEL)skinSurface(o,'metal');if(hex===DARK)skinSurface(o,'rubber');}});
 bake(chassis);
 const bundles=[];for(let i=0;i<STOPS.length;i++){const q=makePaper(new T.Group());q.position.set(0,1.073+i*.066,.91);q.rotation.y=(i%2-.5)*.08;group.add(q);bundles.push(q);}
 const twine=new T.Group();group.add(twine);for(const xx of [-.15,.15]){piece(twine,'box',0x9a704a,xx,1.09,.91,.031,.036,.55);}
 const gear=new T.Group();gear.position.set(...BB);group.add(gear);const ring=new T.Mesh(new T.TorusGeometry(.135,.021,6,24),mat(STEEL,.45,.35));ring.rotation.y=PI/2;gear.add(ring);piece(gear,'cyl',STEEL,0,0,0,.14,.22,.14,0,0,PI/2);bake(gear);
 const pedals=[];for(const side of [-1,1]){const crank=rod(group,STEEL,[side*.13,.54,.13],[side*.29,.72,.13],.031);const pedal=piece(group,'round',DARK,side*.29,.72,.13,.25,.058,.16);pedals.push({side,crank,pedal});}
 const rider=new T.Group();rider.position.set(0,1.19,.18);group.add(rider);
 const skin=attachCourier(cast,rider);
 const positionRod=(o,A,B)=>{const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a);o.position.copy(a.add(b).multiplyScalar(.5));o.scale.y=v.length();o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());};
 const reset=()=>{for(const b of bundles)b.visible=true;};
 const pose=(d,run,throwing,reduced,feel={})=>{
  const phase=cadence(d);for(const wheel of wheels){wheel.rotation.order="YXZ";wheel.rotation.x=-d/.55;} const steering=reduced?0:(feel.steer||0);handle.rotation.y=steering;wheels[0].rotation.y=steering;gear.rotation.x=phase;
  const legTargets=[],armTargets=[];
  for(const {side,crank,pedal} of pedals){
   let a=phase+(side===1?PI:0),py=.54+.17*Math.sin(a),pz=.13+.17*Math.cos(a);
   const target=[side*.29,py,pz];positionRod(crank,[side*.13,.54,.13],target);pedal.position.set(...target);
   const hip=[side*.17,.02,0],ankle=[side*.29,py-rider.position.y+.18,pz-rider.position.z+.09];
   legTargets.push({side,hip,knee:pedalKnee(hip,ankle,.44,.39),ankle,angle:a});
  }
  for(const side of [-1,1]){
   let b=[side*.44,.48,-.39],c=[side*.50,.24,-.73];const a=new T.Vector3(c[0],c[1],c[2]+.78).applyAxisAngle(new T.Vector3(0,1,0),steering);c=[a.x,a.y,a.z-.78];const nb=b,nc=c;
   if(throwing?.lane===side){const age=throwing.age,pickupY=1.08+(run?.papersRemaining??5)*.066-rider.position.y+.04;
    const pb=[side*.42,.35,.25],pc=[side*.19,pickupY,.53],rb=[side*.50,.82,.12],rc=[side*.60,1.02,.08],lb=[side*.64,.67,-.07],lc=[side*.99,.72,-.17],fb=[side*.62,.43,-.16],fc=[side*.86,.28,-.38];
    if(age<.13){b=blend3(nb,pb,smooth(age/.13));c=blend3(nc,pc,smooth(age/.13));}
    else if(age<.27){b=blend3(pb,rb,smooth((age-.13)/.14));c=blend3(pc,rc,smooth((age-.13)/.14));}
    else if(age<.37){b=blend3(rb,lb,smooth((age-.27)/.10));c=blend3(rc,lc,smooth((age-.27)/.10));}
    else if(age<.53){b=blend3(lb,fb,smooth((age-.37)/.16));c=blend3(lc,fc,smooth((age-.37)/.16));}
    else {b=blend3(fb,nb,smooth((age-.53)/.20));c=blend3(fc,nc,smooth((age-.53)/.20));}
   }armTargets.push({side,b,c,throwingArm:throwing?.lane===side});
  }
  poseCourier(skin,phase,legTargets,armTargets,throwing,reduced,feel);
  const n=Math.min(STOPS.length,(run?.papersRemaining??STOPS.length)+(throwing&&throwing.age<.13?1:0));
  for(let i=0;i<bundles.length;i++)bundles[i].visible=i<n;
  twine.position.y=Math.max(0,n-1)*.066+.048;twine.visible=n>0;
 };
 return {group,wheels,gear,rider,skin,cargo:bundles,pedals,pose,reset};
}
export function newspaper(){const g=makePaper(new T.Group());g.scale.setScalar(.85);return g;}
