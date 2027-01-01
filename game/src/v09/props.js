import * as T from 'three';
import {cavity,P,piece,rod,bake,mat,label,iconTexture,shadowTexture,rnd,skinSurface} from './materials.js';
import {styleMaterial,artMaterial} from './stylized.js';
import {loft,clothCanopy,wovenBasket,blossom,fruit,kettle,clayPot,tiedPapers} from './street-art.js';
/** Wheel profile is a real turned, shoulder-rounded tyre with recessed hub.
 * Radius/contact point and axle origins remain unchanged for the traffic rig. */
function wheel(parent,x,y,z,r=.38,width=.14,c=0x273237,spokes=false){
 const g=new T.Group(),q=new T.Group();g.position.set(x,y,z);g.userData.radius=r;parent.add(g);g.add(q);q.rotation.z=-Math.PI/2;
 const w=width*.5,shoulder=.91*r,face=0x424b49,inside=0x202b30;
 const tyre=loft(q,[[-w,.70*r,.70*r,0,0,inside],[-w,.82*r,.82*r,0,0,face],[-w*.72,shoulder,shoulder,0,0,c],[-w*.30,r,r,0,0,c],[w*.30,r,r,0,0,c],[w*.72,shoulder,shoulder,0,0,c],[w,.82*r,.82*r,0,0,face],[w,.70*r,.70*r,0,0,inside],[w*.84,.66*r,.66*r,0,0,inside],[-w*.84,.66*r,.66*r,0,0,inside],[-w,.70*r,.70*r,0,0,inside]],c,'rubber',36,1,(i,k,a)=>.90+.09*Math.cos(a*12)*((i===3||i===4)?1:.12));
 tyre.name='turned-tyre';
 // Narrow rolled inner lip, twin sidewall rings, actual hubs.
 for(const side of [-1,1]){
  const rim=new T.Mesh(new T.TorusGeometry(r*.68,r*.042,7,32),mat(0xb1bab1,.37,.4,'metal'));rim.rotation.y=Math.PI/2;rim.position.x=side*(w+.003);g.add(rim);
  const bead=new T.Mesh(new T.TorusGeometry(r*.79,r*.016,5,32),mat(0x3c4648,.90,0,'rubber'));bead.rotation.y=Math.PI/2;bead.position.x=side*(w+.001);g.add(bead);
 }
 if(spokes){
  for(let i=0;i<12;i++){let a=i*Math.PI/6;rod(g,0x89928a,[i%2?w*.55:-w*.55,0,0],[0,Math.cos(a)*r*.675,Math.sin(a)*r*.675],.010,'metal');}
 }else{
  piece(g,'cyl',0x6d817f,0,0,0,r*1.25,width*.88,r*1.25,0,0,Math.PI/2,'metal');
  for(let i=0;i<6;i++){let a=i*Math.PI/3;for(let side of [-1,1])cavity(piece(g,'cyl',0x395358,side*(w*.89+.006),Math.cos(a)*r*.39,Math.sin(a)*r*.39,r*.145,.015,r*.26,a,0,Math.PI/2,'metal'),.64);}
 }
 piece(g,'cyl',0x546864,0,0,0,r*.43,width*1.12,r*.43,0,0,Math.PI/2,'metal');
 for(const side of [-1,1])piece(g,'cyl',0xceb884,side*w*1.14,0,0,r*.21,.022,r*.21,0,0,Math.PI/2,'metal');
 bake(g);return g;
}
/** Open wheel arch, not a toroid/block intersecting tyre geometry.
 * Four longitudinal cross-section corners describe an actual thin panel. */
function wheelGuard(g,x,y,z,r,width,color){
 const p=[],uv=[],ix=[],n=24,edge=width*.5,inner=r+.022,outer=inner+.034;
 const profile=[[-edge,inner],[-edge,outer],[edge,outer],[edge,inner]];
 for(let j=0;j<=n;j++){
  const a=j/n*Math.PI;
  for(let i=0;i<4;i++){let [w,rr]=profile[i];p.push(x+w,y+Math.sin(a)*rr,z+Math.cos(a)*rr);uv.push(i/3,j/n);if(j<n){let a=j*4+i,b=j*4+(i+1)%4,c=a+4,d=b+4;ix.push(a,b,c,b,d,c);}}
 }
 for(const a of [0,n*4])ix.push(a,a+2,a+1,a,a+3,a+2);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
 const m=new T.Mesh(geo,mat(color,.45,.06,'paint'));g.add(m);return m;
}
function basket(g,x,y,z,color,seed=0,r=.34){
 const q=wovenBasket(g,x,y-.13,z,r,0xb48049);
 for(let j=0;j<7;j++){let a=j*2.39996;blossom(q,Math.cos(a)*r*.66,.30+rnd(j+seed)*.09,Math.sin(a)*r*.66,r*.30,j%5===0?0xffd95c:color,j);}
}
function canopy(g,w,d,y,c){clothCanopy(g,{x:0,y:y+.05,z:-d*.5,width:w,depth:d,color:c,stripCount:9});
 for(let x of [-w*.44,w*.44])for(let z of [-d*.39,d*.39])rod(g,0x594a37,[x,.79,z],[x,y,z],.035,'wood');}
// Traditional painted cart panels have raised bevel rails, deliberately
// contrasted pigment insets and simple symmetrical enamel badges.
function cartPanels(g,w,h,z,y,color,trim=0xf2ca80){
 const insetW=w*.29,panelH=h*.63;
 for(let j=0;j<3;j++){
  const x=(j-1)*w*.31;
  cavity(piece(g,'round',color,x,y,z,insetW,panelH,.034,0,0,0,'paint'),.92);
  for(let side of [-1,1]){
   piece(g,'box',trim,x+side*insetW*.46,y,z+.026,.024,panelH*.94,.025,0,0,0,'paint');
   piece(g,'box',trim,x,y+side*panelH*.43,z+.026,insetW*.93,.021,.023,0,0,0,'paint');
  }
  if(j!==1){piece(g,'round',trim,x,y,z+.038,.09,.09,.025,0,0,Math.PI/4,'paint');piece(g,'round',0xab5e50,x,y,z+.054,.043,.043,.015,0,0,Math.PI/4,'paint');}
 }
}
function sack(g,x,y,z,scale=.30,c=0xe1bb83){
 const q=new T.Group();
 loft(q,[[0,.12,.10],[.025,.30,.26],[.11,.44,.36],[.34,.42,.38],[.65,.36,.30],[.78,.15,.12],[.83,.18,.14],[.85,.08,.065]],c,'cloth',16,.85,(i,k,a)=>.85+.10*Math.cos(a*5+i*.65));
 const knot=new T.Mesh(new T.TorusGeometry(.13,.024,5,14),mat(0x9f7954,.82,0,'cloth'));knot.rotation.x=Math.PI/2;knot.position.y=.78;q.add(knot);
 q.position.set(x,y,z);q.scale.setScalar(scale);g.add(q);return q;
}
function spiceTin(g,x,y,z,scale,color,lidColor){
 const q=new T.Group(),dark=new T.Color(color).multiplyScalar(.73).getHex();
 loft(q,[[.0,.02,.02],[.016,.42,.42,0,0,dark],[.045,.47,.47],[.84,.47,.47],[.88,.44,.44],[.93,.48,.48],[.97,.43,.43],[.97,.04,.04]],color,'paint',18,1,(i,k)=>.95+.045*Math.cos(k*.8));
 loft(q,[[.965,.05,.05],[.965,.48,.48],[.985,.49,.49],[1.015,.46,.46],[1.015,.025,.025]],lidColor,'metal',18);
 piece(q,'round',0xf9dfac,0,.51,.478,.52,.30,.026,0,0,0,'paper');
 piece(q,'box',0x835843,0,.55,.494,.32,.032,.009,0,0,0,'paper');
 piece(q,'box',0x835843,0,.46,.494,.22,.025,.009,0,0,0,'paper');
 q.position.set(x,y,z);q.scale.setScalar(scale);g.add(q);
}
export function vendorCart(role){
 const g=new T.Group();
 if(role==='chai'){
  const c=0x267b83;piece(g,'round',c,0,.82,0,1.78,.48,.80);piece(g,'round',0xdfb47e,0,1.10,0,1.92,.10,.94);piece(g,'round',0x174f52,0,.62,.08,1.62,.12,.70);
  for(let x of [-.72,.72])for(let z of [-.30,.30])rod(g,0x4c5e5b,[x,.2,z],[x,1.07,z],.035);
  wheel(g,-.92,.38,0,.38,.08,0x343d39,true);wheel(g,.92,.38,0,.38,.08,0x343d39,true);
  kettle(g,-.50,1.14,-.08,1.05);
  for(let i=0;i<5;i++)clayPot(g,-.04+i*.17,1.14,.22,.28,0xdba779,'tea');
  piece(g,'round',0xe3dbb7,.47,1.17,-.19,.48,.08,.39);piece(g,'cyl',0xce9b67,.54,1.42,-.18,.29,.41,.29);
  cartPanels(g,1.72,.44,.425,.83,0x225f61);canopy(g,2.08,1.15,2.26,c);label(g,'CHAI','चाय',0,.80,.434,1.32,.35,'#23626c');
 }else if(role==='phool'||role==='florist'){
  const c=role==='florist'?0x467b45:0x9b734d;
  piece(g,'round',c,0,.72,0,2.16,.57,1.02);piece(g,'round',0xe0ae6c,0,1.02,0,2.24,.12,1.11);
  for(let x of [-1.04,1.04])wheel(g,x,.40,0,.40,.10,0x3d4439,true);cartPanels(g,2.10,.48,.526,.74,c,role==='florist'?0xe7c273:0xd8ac73);
  for(let i=0;i<3;i++)basket(g,-.72+i*.72,1.17,.14,[0xf6a526,0xdb5b87,0xf5d650][i],i,.34);
  if(role==='florist'){
   canopy(g,2.31,1.23,2.37,c);for(let k=0;k<5;k++)for(let j=0;j<7;j++)blossom(g,-.86+k*.42,2.18-j*.128,.59,.095,j%2?0xffc339:0xf09322,k+j);
   label(g,'MALA','माला',0,.74,.546,1.40,.32,'#376f46');
  }else{rod(g,0x896541,[-.83,.73,-.50],[-.83,.52,-1.14],.044);rod(g,0x896541,[.83,.73,-.50],[.83,.52,-1.14],.044);label(g,'PHOOL','फूल',0,.74,.545,1.40,.32,'#9c593d');}
 }else if(role==='press'){
  piece(g,'round',0xa9453e,0,.73,0,2.10,1.11,1.02);piece(g,'round',0xe3c08a,0,1.31,0,2.16,.11,1.08);
  for(let i=0;i<3;i++){piece(g,'box',0xdc9b64,0,.39+i*.29,.55,1.95,.14,.38,-.14);for(let j=0;j<4;j++){tiedPapers(g,-.72+j*.48,.42+i*.29,.62,.39,.35,.10);}}
  canopy(g,2.22,1.14,2.27,0xb34f43);label(g,'MORNING NEWS','अख़बार',0,1.15,.54,1.78,.30,'#a13d37');
 }else if(role==='kirana'){
  piece(g,'round',0xa9904b,0,.77,0,2.1,1.12,1.03);piece(g,'round',0xf1cf88,0,1.37,0,2.23,.12,1.16);piece(g,'box',0x427c6d,0,.55,.54,1.90,.66,.09);
  for(let j=0;j<5;j++)spiceTin(g,-.81+j*.33,1.43,-.22,.255,[0x9f6e40,0x527b70,0xd89c51][j%3],0xf0d6a0);
  for(let j=0;j<3;j++)sack(g,-.76+j*.37,1.43,.20,.32,[0xddc58c,0xe8cf9c,0xca9f68][j]);
  piece(g,'round',0x1f6a61,.72,1.47,.22,.37,.12,.32);piece(g,'cyl',0xb7bbb2,.72,1.57,.22,.34,.07,.34);canopy(g,2.30,1.28,2.30,0x377d68);label(g,'KIRANA','किराना',0,.75,.62,1.52,.36,'#347468');
 }else{
  loft(g,[[.05,.48,.27],[.09,.59,.31],[.18,.57,.29],[.23,.45,.26],[.68,.45,.26],[.74,.54,.29],[.79,.58,.31],[.81,.45,.26],[.81,.025,.025]],0xa14d3f,'paint',24,.50);piece(g,'round',0xe3bc8a,0,.51,.292,.88,.43,.067,0,0,0,'paint');cavity(piece(g,'round',0x314345,0,.69,.337,.64,.07,.025,0,0,0,'metal'),.7);label(g,'POST BOX','अख़बार',0,.49,.352,.79,.26,'#8e4537');
 }
 return bake(g);
}
export function traffic(type,variant,driver){
 const root=new T.Group(),body=new T.Group();root.add(body);const wheels=[];
 if(type==='rickshaw'){
  const g=body,c=variant%2?0x198a5c:0x117b4d,y=0xffc832,ink=0x293c3e;
  // Compact three-wheeler: separate rounded rear passenger tub, narrow nose,
  // open side apertures, visible driver, yellow fabric shell and central lamp.
  loft(g,[[.35,.48,.80,0,-.16],[.43,.59,.91,0,-.16],[.61,.60,.99,0,-.17],[.76,.612,.99,0,-.17],[.81,.64,.99,0,-.17],[.84,.84,.99,0,-.17],[.99,.78,.94,0,-.17]],c,'paint',40,.53);
  loft(g,[[.825,.27,.39,0,.74],[.855,.37,.40,0,.74],[.89,.57,.38,0,.72],[.99,.62,.36,0,.70],[1.10,.61,.25,0,.62]],c,'paint',40,.72);
  // Enamel stripe follows the actual rounded tub; a thin warm pinstripe is
  // evaluated as part of the same batched mesh, not a decal plane in the cabin.
  loft(g,[[.852,.843,.994,0,-.17],[.865,.840,.993,0,-.17],[.885,.830,.982,0,-.17]],0xe8be59,'paint',36,.53);
  loft(g,[[.902,.822,.976,0,-.17],[.918,.815,.969,0,-.17]],0xf5da8f,'paint',36,.53);
  piece(g,'round',ink,0,1.04,-.56,1.40,.15,.71,0,0,0,'rubber');
  piece(g,'round',ink,0,1.34,-.91,1.40,.52,.18,0,0,0,'rubber');
  piece(g,'round',0x60584c,0,1.01,.25,.69,.14,.42,0,0,0,'rubber');
  // Painted piping on the passenger cushion, steering column and grips.
  rod(g,0xa6a39b,[-.64,1.092,-.20],[.64,1.092,-.20],.018,'cloth');
  rod(g,0x435552,[0,.83,.47],[0,1.32,.57],.047,'metal');
  rod(g,0x34494a,[-.40,1.32,.57],[.40,1.32,.57],.037,'metal');
  for(let side of [-1,1])rod(g,ink,[side*.29,1.32,.57],[side*.43,1.32,.57],.043,'rubber');
  // A real curved continuous canopy from front visor to rear apron; no solid block across open sides.
  const geo=new T.BufferGeometry(),pos=[],uv=[],ix=[],nx=24,nz=22;
  for(let j=0;j<=nz;j++){const t=j/nz,z=-1.10+t*1.78,w=.79+.06*Math.sin(Math.PI*t);for(let i=0;i<=nx;i++){const u=i/nx*2-1,xx=u*w,roof=1.91+.23*Math.sqrt(Math.max(0,1-u*u))+.045*Math.sin(Math.PI*t);pos.push(xx,roof,z);uv.push(i/nx,t);if(i<nx&&j<nz){const a=j*(nx+1)+i,b=a+nx+1;ix.push(a,b,a+1,a+1,b,b+1);}}}
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
  const roof=new T.Mesh(geo,artMaterial('cloth',y,{side:T.DoubleSide}));roof.userData.keep=true;g.add(roof);
  piece(g,'round',y,0,1.54,-1.07,1.62,.84,.15,0,0,0,'cloth');
  piece(g,'round',ink,0,1.65,-1.157,.80,.31,.035,0,0,0,'rubber');
  for(const k of [-1,1]){
    // Curved rear wheel guard and low textured step, no stray cubes protrude.
    wheelGuard(g,k*.72,.40,-.71,.40,.27,c);
    piece(g,'round',0x344a45,k*.74,.37,.12,.20,.10,.54,0,0,0,'rubber');
    rod(g,0xdcbf7c,[k*.74,.38,-.12],[k*.74,.38,.36],.017,'metal');
    rod(g,y,[k*.61,1.10,.63],[k*.74,1.91,.66],.065);
    rod(g,ink,[k*.77,1.04,-.94],[k*.79,1.94,-1.07],.045);
    rod(g,y,[k*.78,1.93,-1.08],[k*.78,1.93,.68],.047);
    rod(g,ink,[k*.63,1.47,.63],[k*.93,1.56,.80],.026);
    piece(g,'round',ink,k*.95,1.56,.81,.20,.21,.085);
    piece(g,'round',0xb9d1d0,k*.95,1.56,.862,.15,.16,.016,0,0,0,'glass');
    piece(g,'round',c,k*.77,.844,-.65,.26,.07,.70,0,0,0,'paint');
    piece(g,'round',0xe9c65e,k*.83,.82,-.16,.055,.075,1.22);
    piece(g,'round',0xd95b35,k*.56,.88,.97,.16,.12,.065);
    piece(g,'round',0xe24435,k*.61,.72,-1.19,.20,.24,.055);
    piece(g,'round',0xffde8a,k*.60,.61,-1.20,.18,.08,.045);
  }
  rod(g,y,[-.74,1.91,.66],[.74,1.91,.66],.065);
  rod(g,0xf9db80,[-.69,1.967,.665],[.69,1.967,.665],.019,'cloth');
  rod(g,0x304744,[-.61,.46,-1.191],[.61,.46,-1.191],.032,'metal');
  for(const side of [-1,1])piece(g,'round',0xc4b991,side*.44,.51,-1.191,.15,.045,.035,0,0,0,'metal');
  rod(g,ink,[-.62,1.10,.65],[.62,1.10,.65],.045);
  const glass=new T.Mesh(new T.PlaneGeometry(1.27,.72),artMaterial('glass',0xb1d8da,{transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide}));glass.position.set(0,1.51,.655);glass.rotation.x=-.08;glass.userData.keep=true;g.add(glass);
  rod(g,ink,[.20,1.14,.70],[.42,1.54,.69],.017);
  wheelGuard(g,0,.40,1.04,.40,.29,c);
  for(let side of [-1,1])rod(g,0x4c5b53,[side*.148,.40,1.04],[side*.148,.85,.91],.025,'metal');
  piece(g,'round',ink,0,1.00,1.10,.46,.29,.13);
  piece(g,'sphere',0xffefa9,0,1.02,1.19,.34,.25,.09,0,0,0,'glass');
  piece(g,'round',0x263f3e,0,.84,1.16,.40,.14,.06,0,0,0,'paint');
  label(g,'KA 01','2707',0,.84,1.202,.35,.12,'#e1b744','#213638');
  wheels.push(wheel(root,-.72,.40,-.71,.40,.19),wheel(root,.72,.40,-.71,.40,.19),wheel(root,0,.40,1.04,.40,.19));
 }else{
  const g=body,c=variant%2?0xd85b42:0x287c85,ink=0x25393d;
  // Separate pressed rear cowling, recessed footwell and front apron.
  // The swept low centre remains between the tyres, rather than a full
  // capsule that cuts through both wheels.
  loft(g,[[.34,.20,.24,0,.055],[.41,.29,.27,0,.05],[.49,.36,.28,0,.05],[.54,.37,.28,0,.05],[.59,.24,.24,0,.045]],c,'paint',32,.62);
  loft(g,[[.755,.22,.25,0,-.46],[.79,.34,.42,0,-.43],[.85,.39,.46,0,-.41],[.95,.34,.43,0,-.40],[1.0,.24,.39,0,-.40]],c,'paint',32,.64);
  piece(g,'round',ink,0,1.00,-.39,.61,.16,.82,0,0,0,'rubber');
  loft(g,[[.755,.23,.21,0,.62],[.80,.37,.27,0,.59],[.94,.39,.31,0,.66],[1.16,.35,.24,0,.73],[1.30,.26,.16,0,.76]],c,'paint',32,.64);
  loft(g,[[.50,.365,.285,0,.05],[.53,.376,.286,0,.05],[.545,.373,.284,0,.05]],0xd8c18b,'paint',28,.62);
  for(let side of [-1,1]){piece(g,'round',0x374346,side*.33,.46,.10,.12,.07,.62,0,0,0,'rubber');rod(g,0xb6a58d,[side*.32,.50,-.20],[side*.32,.50,.39],.013,'metal');}
  piece(g,'round',0xe8c99c,0,1.23,.90,.56,.29,.13);piece(g,'sphere',0xffeb9d,0,1.25,.99,.35,.20,.085,0,0,0,'glass');
  rod(g,ink,[-.56,1.38,.74],[.56,1.38,.74],.043);
  for(const side of [-1,1])rod(g,0x7d8882,[side*.125,.37,.72],[side*.125,.81,.64],.021,'metal');
  for(let k of [-1,1]){rod(g,ink,[k*.46,1.37,.74],[k*.64,1.60,.78],.03);piece(g,'round',ink,k*.69,1.61,.78,.25,.15,.08);piece(g,'round',0xa6c0c8,k*.69,1.61,.833,.20,.11,.027,0,0,0,'glass');piece(g,'round',0xf1b43f,k*.35,1.09,.95,.15,.13,.045);}
  wheelGuard(g,0,.37,.72,.37,.23,c);wheelGuard(g,0,.37,-.67,.37,.23,c);
  rod(g,0x76847f,[.28,.34,-.81],[.28,.34,-.20],.055,'metal');
  piece(g,'round',0xa64236,0,1.19,-.56,.61,.63,.56);piece(g,'round',0xdec4a0,0,1.13,-.86,.57,.11,.04);piece(g,'round',0xdd4d32,0,.74,-.76,.31,.13,.065);
  wheels.push(wheel(root,0,.37,.72,.37,.15),wheel(root,0,.37,-.67,.37,.15));
 }
 bake(body);
 if(driver){body.add(driver.root);const sc=type==='rickshaw'?.70:.82;driver.root.scale.setScalar(sc);driver.root.position.set(0,(type==='rickshaw'?1.04:1.00)-driver.meta.hipY*sc,type==='rickshaw'?.28:-.30);driver.sample([{name:'Drive',time:0,weight:1}]);}
 return {root,body,wheels,driver};
}
export function obstacle(h){
 const g=new T.Group(),ink=0x32464a;
 if(h.type==='manhole'){
  // Cast iron inspection opening: surface rim, recessed dark throat and radial retaining bolts.
  piece(g,'cyl',0x81766a,0,.024,0,1.73,.047,1.73,0,0,0,'stone');
  cavity(piece(g,'cyl',0x13262e,0,.050,0,1.43,.012,1.43,0,0,0,'metal'),.38);
  const ring=new T.Mesh(new T.TorusGeometry(.78,.073,9,36),mat(0xad8b63,.39,.65,'metal'));ring.rotation.x=-Math.PI/2;ring.position.y=.087;g.add(ring);
  for(let j=0;j<8;j++){const a=j*Math.PI/4;piece(g,'cyl',0x6f6759,.76*Math.sin(a),.147,.76*Math.cos(a),.075,.029,.075,0,0,0,'metal');}
  piece(g,'cyl',0x78796d,.82,.30,-.55,1.03,.095,1.03,.46,0,.25, 'metal');
  for(let j=0;j<5;j++)piece(g,'round',0x4d5753,.82,.36,-.88+j*.14,.70,.025,.048,.46,0,.25,'metal');
 }else if(h.type==='cone'){
  for(const x of [-.40,.4]){
   piece(g,'round',ink,x,.05,0,.61,.10,.61,0,0,0,'rubber');
   // A subtly bulged lathed safety cone, full reflective band rather than a separate cylinder.
   const q=new T.Group();q.position.x=x;g.add(q);
   loft(q,[[.10,.242,.242],[.14,.246,.246],[.20,.224,.224],[.36,.168,.168],[.51,.119,.119],[.67,.052,.052],[.79,.027,.027],[.81,.012,.012]],0xe78035,'paint',32,1);
   loft(q,[[.34,.179,.179],[.40,.155,.155],[.455,.138,.138]],0xffefcb,'paint',32,1);
  }
 }
 else if(h.type==='puddle'){
 const sh=new T.Shape();for(let i=0;i<24;i++){const a=i*Math.PI/12,r=.79+.15*Math.sin(a*3+.3)+.1*Math.cos(a*5);const x=Math.cos(a)*r*1.23,y=Math.sin(a)*r*.95;i?sh.lineTo(x,y):sh.moveTo(x,y);}sh.closePath();
 const lip=new T.Mesh(new T.ShapeGeometry(sh),artMaterial('stone',0x526c79,{side:T.DoubleSide}));lip.rotation.x=-Math.PI/2;lip.scale.set(1.055,1.065,1);lip.position.y=.019;g.add(lip);
 const water=new T.Mesh(new T.ShapeGeometry(sh),artMaterial('water',0x4d8a9c,{side:T.DoubleSide}));water.rotation.x=-Math.PI/2;water.position.y=.025;water.userData.keep=true;g.add(water);
 for(let k=0;k<3;k++){const ripple=new T.Mesh(new T.RingGeometry(.25+k*.18,.265+k*.18,34),new T.MeshBasicMaterial({color:0xbfe4dd,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide}));ripple.rotation.x=-Math.PI/2;ripple.position.set(-.16,.035,.06);ripple.userData.keep=true;ripple.userData.ripple=true;ripple.userData.baseScale=1;g.add(ripple);}
 }
 else if(h.type==='gate'){for(const x of [-.8,.8]){piece(g,'round',ink,x,.10,0,.42,.20,.62);piece(g,'round',0xd69233,x,.66,0,.18,1.1,.19,0,0,0,'paint');}piece(g,'round',0xf0b936,0,.88,0,1.9,.29,.15);for(let i=0;i<5;i++)piece(g,'box',ink,-.73+i*.365,.88,.09,.15,.29,.03,0,0,-.3);}
 else if(h.type==='cart'){piece(g,'round',0xa17345,0,.72,0,1.64,.68,1.32,0,0,0,'wood');for(let k of [-1,1])wheel(g,k*.83,.35,0,.35,.12,ink,true);for(let j=0;j<12;j++)fruit(g,(j%3-1)*.43,1.12,(Math.floor(j/3)-1.5)*.28,[0xda9f38,0xb75038,0x7cac4d][j%3],j,j%3===1?'mango':'orange');for(let j=0;j<4;j++)piece(g,'box',0x704c32,0,.48+j*.14,.672,1.56,.025,.025,0,0,0,'wood');}
 else {
  // Slatted delivery crate: real wood boards, shadowed interior and metal nail heads.
  cavity(piece(g,'round',0x6d4831,0,.14,0,1.24,.23,1.02,0,0,0,'wood'),.72);
  for(let j=0;j<3;j++){const yy=.21+j*.235;for(const z of [-.52,.52])piece(g,'round',j%2?0xc69559:0xbb854c,0,yy,z,1.28,.195,.085,0,0,0,'wood');for(const x of [-.595,.595])piece(g,'round',0xb17c46,x,yy,0,.085,.195,.99,0,0,0,'wood');}
  for(const x of [-.56,.56])for(const z of [-.55,.55]){piece(g,'round',0xe1b778,x,.43,z,.12,.79,.095,0,0,0,'wood');for(const yy of [.18,.65])piece(g,'sphere',0x766e5c,x,yy,z+Math.sign(z)*.054,.035,.035,.02,0,0,0,'metal');}
  for(let j=0;j<4;j++)piece(g,'round',0xc39458,-.45+j*.30,.82,0,.235,.08,1.05,0,0,0,'wood');
 }
 return bake(g);
}
export function shadow(w,d,texture){const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.95,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.x=-Math.PI/2;m.position.y=.016;return m;}
export function marker(kind,tex){const m=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:kind!=='delivery',depthWrite:false}));m.scale.setScalar(kind==='hazard'?1.15:1.40);return m;}
