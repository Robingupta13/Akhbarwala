import * as T from 'three';
import {P,piece,rod,bake,mat,label,iconTexture,shadowTexture,rnd,skinSurface} from './materials.js';
import {styleMaterial,artMaterial} from './stylized.js';
import {loft,clothCanopy,wovenBasket,blossom,fruit,kettle,clayPot,tiedPapers} from './street-art.js';
const wheelCache=new Map();
function wheel(parent,x,y,z,r=.38,width=.14,c=0x273237,spokes=false){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);
 const tire=new T.Mesh(new T.TorusGeometry(r*.82,r*.18,10,36),mat(c,.92,0,'rubber'));tire.rotation.y=Math.PI/2;g.add(tire);
 const rim=new T.Mesh(new T.TorusGeometry(r*.68,r*.045,8,36),mat(0xb3bcb3,.37,.4,'metal'));rim.rotation.y=Math.PI/2;g.add(rim);
 if(spokes){for(let i=0;i<12;i++){let a=i*Math.PI/6;rod(g,0x73827e,[0,0,0],[0,Math.cos(a)*r*.70,Math.sin(a)*r*.70],.011);}}
 else{piece(g,'cyl',0x909d97,0,0,0,r*1.34,width,r*1.34,0,0,Math.PI/2);for(let i=0;i<6;i++){let a=i*Math.PI/3;piece(g,'round',0x3b5155,width*.55,Math.cos(a)*r*.39,Math.sin(a)*r*.39,.034,r*.17,r*.32,a);}}
 piece(g,'cyl',0x405654,0,0,0,r*.46,width*1.2,r*.46,0,0,Math.PI/2);bake(g);return g;
}
function basket(g,x,y,z,color,seed=0,r=.34){
 const q=wovenBasket(g,x,y-.13,z,r,0xb48049);
 for(let j=0;j<7;j++){let a=j*2.39996;blossom(q,Math.cos(a)*r*.66,.30+rnd(j+seed)*.09,Math.sin(a)*r*.66,r*.30,j%5===0?0xffd95c:color,j);}
}
function canopy(g,w,d,y,c){clothCanopy(g,{x:0,y:y+.05,z:-d*.5,width:w,depth:d,color:c,stripCount:9});
 for(let x of [-w*.44,w*.44])for(let z of [-d*.39,d*.39])rod(g,0x594a37,[x,.79,z],[x,y,z],.035,'wood');}
export function vendorCart(role){
 const g=new T.Group();
 if(role==='chai'){
  const c=0x267b83;piece(g,'round',c,0,.82,0,1.78,.48,.80);piece(g,'round',0xdfb47e,0,1.10,0,1.92,.10,.94);piece(g,'round',0x174f52,0,.62,.08,1.62,.12,.70);
  for(let x of [-.72,.72])for(let z of [-.30,.30])rod(g,0x4c5e5b,[x,.2,z],[x,1.07,z],.035);
  wheel(g,-.92,.38,0,.38,.08,0x343d39,true);wheel(g,.92,.38,0,.38,.08,0x343d39,true);
  kettle(g,-.50,1.14,-.08,1.05);
  for(let i=0;i<5;i++)clayPot(g,-.04+i*.17,1.14,.22,.28,0xdba779);
  piece(g,'round',0xe3dbb7,.47,1.17,-.19,.48,.08,.39);piece(g,'cyl',0xce9b67,.54,1.42,-.18,.29,.41,.29);
  for(let i=0;i<6;i++)piece(g,'round',0x225f61,-.72+i*.29,.83,.415,.15,.24,.025,0,0,0,'paint');canopy(g,2.08,1.15,2.26,c);label(g,'CHAI','चाय',0,.80,.434,1.32,.35,'#23626c');
 }else if(role==='phool'||role==='florist'){
  const c=role==='florist'?0x467b45:0x9b734d;
  piece(g,'round',c,0,.72,0,2.16,.57,1.02);piece(g,'round',0xe0ae6c,0,1.02,0,2.24,.12,1.11);
  for(let x of [-1.04,1.04])wheel(g,x,.40,0,.40,.10,0x3d4439,true);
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
  for(let j=0;j<5;j++){piece(g,'cyl',[0x9f6e40,0xb47d40,0xd89c51][j%3],-.81+j*.33,1.57,-.22,.22,.36,.22);piece(g,'cyl',0xded5a7,-.81+j*.33,1.76,-.22,.24,.05,.24);}
  for(let j=0;j<3;j++)piece(g,'round',0xd6b46e,-.76+j*.37,1.50,.24,.30,.26,.38);
  piece(g,'round',0x1f6a61,.72,1.47,.22,.37,.12,.32);piece(g,'cyl',0xb7bbb2,.72,1.57,.22,.34,.07,.34);canopy(g,2.30,1.28,2.30,0x377d68);label(g,'KIRANA','किराना',0,.75,.62,1.52,.36,'#347468');
 }else{
  piece(g,'round',0x9c785a,0,.43,0,1.24,.76,.62);piece(g,'box',0x3a726d,0,.51,.35,.92,.52,.08);label(g,'POST BOX','अख़बार',0,.52,.405,.82,.29,'#3c7064');
 }
 return bake(g);
}
export function traffic(type,variant,driver){
 const root=new T.Group(),body=new T.Group();root.add(body);const wheels=[];
 if(type==='rickshaw'){
  const g=body,c=variant%2?0x1f925d:0x07804d,y=0xf9c42d,ink=0x293c3e,trim=0xe7ce8d;
  // Rounded lower shell, apron, open passenger compartment and sculpted canopy.
  loft(g,[[.30,.72,.98,0,-.13],[.39,.86,1.08,0,-.13],[.64,.93,1.16,0,-.13],[.83,.91,1.15,0,-.16],[1.04,.78,1.04,0,-.16]],c,'paint',48,.45);loft(g,[[.38,.24,.52,0,.69],[.52,.43,.57,0,.70],[.68,.65,.58,0,.69],[.92,.76,.50,0,.60],[1.09,.69,.40,0,.53]],c,'paint',40,.67);
  piece(g,'round',ink,0,1.09,-.37,1.48,.21,1.02,0,0,0,'rubber');piece(g,'round',ink,0,1.40,-.85,1.47,.64,.23,0,0,0,'rubber');
  piece(g,'round',y,0,1.62,-.99,1.87,1.05,.30);piece(g,'round',ink,0,1.63,-1.164,.98,.42,.045);
  loft(g,[[1.89,.90,1.01,0,-.19],[1.99,.99,1.02,0,-.19],[2.10,.96,.98,0,-.22],[2.23,.79,.87,0,-.24],[2.33,.52,.66,0,-.30],[2.39,.035,.075,0,-.30]],y,'cloth',48,.57);piece(g,'round',0xe7ad27,0,1.99,-.18,1.96,.065,1.99,0,0,0,'cloth');
  for(let k of [-1,1]){
   rod(g,y,[k*.80,1.1,.62],[k*.78,2.0,.56],.065);rod(g,ink,[k*.83,1.14,-.89],[k*.85,2.02,-.93],.065);
   rod(g,trim,[k*.80,1.94,.56],[k*.86,1.94,-.89],.029);rod(g,ink,[k*.76,1.58,.55],[k*1.02,1.63,.69],.033);
   piece(g,'round',ink,k*1.04,1.64,.69,.24,.26,.10);piece(g,'round',0x92b8bd,k*1.04,1.64,.755,.18,.20,.02);
   piece(g,'round',c,k*.87,.58,-.68,.31,.68,.91);piece(g,'round',trim,k*.89,.87,-.15,.07,.09,1.12);
   piece(g,'round',ink,k*.57,.94,1.19,.40,.32,.12);piece(g,'sphere',0xffebaf,k*.57,.94,1.27,.31,.24,.07,0,0,0,'glass');
   piece(g,'round',0xe45734,k*.78,.88,1.15,.16,.15,.07);piece(g,'round',0xf04432,k*.65,.72,-1.28,.25,.28,.07);
   for(let m=0;m<4;m++)piece(g,'round',0x365d4d,k*.33,.63+m*.075,-1.34,.45,.036,.03);
  }
  rod(g,y,[-.78,2,.56],[.78,2,.56],.07);rod(g,ink,[-.72,1.13,.72],[.72,1.13,.72],.055);
  // windshield panel is transparent, visible character through it; no borrowed decals.
  const glass=new T.Mesh(new T.PlaneGeometry(1.42,.78),artMaterial('glass',0x9bbdc5,{transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}));glass.position.set(0,1.58,.64);glass.rotation.x=-.12;glass.userData.keep=true;g.add(glass);
  rod(g,ink,[.23,1.19,.71],[.43,1.62,.63],.022);piece(g,'sphere',c,0,.55,1.07,.67,.45,.85);
  piece(g,'round',ink,0,.72,1.26,.48,.29,.09);piece(g,'round',y,0,.76,1.32,.39,.17,.04);
  piece(g,'round',0x343e3b,0,.37,1.20,1.05,.13,.15,0,0,0,'rubber');
  rod(g,0xc8d2c8,[-.75,.54,1.03],[.75,.54,1.03],.028,'metal');
  for(let i=0;i<5;i++)piece(g,'round',0x294e48,0,.75+i*.044,1.25,.34,.022,.03,0,0,0,'rubber');
  for(let k of [-1,1]){piece(g,'round',0xe6bd51,k*.67,.67,.85,.12,.06,.35,0,0,0,'paint');piece(g,'sphere',0xb0c7bf,k*.85,1.49,.67,.08,.08,.08,0,0,0,'metal');}
  const mud=new T.Mesh(new T.TorusGeometry(.40,.052,10,30,Math.PI*.94),mat(c,.42,.08,'paint'));mud.rotation.y=Math.PI/2;mud.position.set(0,.42,1.04);g.add(mud);

  label(g,'KA 01','2707',0,.75,1.354,.37,.18,'#e1b744','#213638');
  wheels.push(wheel(root,-.78,.40,-.71,.40,.19),wheel(root,.78,.40,-.71,.40,.19),wheel(root,0,.40,1.04,.40,.19));
 }else{
  const g=body,c=variant%2?0xd85b42:0x287c85,ink=0x25393d;loft(g,[[.34,.26,.68,0,.10],[.45,.37,.77,0,.12],[.65,.42,.77,0,.12],[.82,.36,.69,0,.09],[.98,.29,.56,0,.03]],c,'paint',36,.62);piece(g,'round',ink,0,.99,-.39,.61,.18,.82,0,0,0,'rubber');loft(g,[[.47,.23,.34,0,.68],[.68,.37,.31,0,.64],[.94,.39,.31,0,.66],[1.16,.35,.24,0,.73],[1.30,.26,.16,0,.76]],c,'paint',36,.64);
  piece(g,'round',0xe8c99c,0,1.23,.90,.56,.29,.13);piece(g,'sphere',0xffeb9d,0,1.25,.99,.35,.20,.085);
  piece(g,'round',c,0,.50,.76,.56,.28,.70);rod(g,ink,[-.56,1.38,.74],[.56,1.38,.74],.043);
  for(let k of [-1,1]){rod(g,ink,[k*.46,1.37,.74],[k*.64,1.60,.78],.03);piece(g,'round',ink,k*.69,1.61,.78,.25,.15,.08);piece(g,'round',0xa6c0c8,k*.69,1.61,.833,.20,.11,.027);piece(g,'round',0xf1b43f,k*.35,1.09,.95,.15,.13,.045);}
  piece(g,'round',0xa64236,0,1.19,-.56,.61,.63,.56);piece(g,'round',0xdec4a0,0,1.13,-.86,.57,.11,.04);piece(g,'round',0xdd4d32,0,.74,-.76,.31,.13,.065);
  wheels.push(wheel(root,0,.37,.72,.37,.15),wheel(root,0,.37,-.67,.37,.15));
 }
 bake(body);
 if(driver){root.add(driver.root);const sc=type==='rickshaw'?.70:.82;driver.root.scale.setScalar(sc);driver.root.position.set(0,(type==='rickshaw'?1.04:1.00)-driver.meta.hipY*sc,type==='rickshaw'?.28:-.30);driver.sample([{name:'Drive',time:0,weight:1}]);}
 return {root,body,wheels,driver};
}
export function obstacle(h){
 const g=new T.Group(),ink=0x32464a;
 if(h.type==='manhole'){
  piece(g,'cyl',0x8d8270,0,.048,0,1.73,.086,1.73);piece(g,'cyl',0x14272e,0,.098,0,1.42,.035,1.42);piece(g,'cyl',0x091a23,0,.121,0,1.16,.013,1.16);const ring=new T.Mesh(new T.TorusGeometry(.81,.07,6,28),mat(0xb69b68));ring.rotation.x=-Math.PI/2;ring.position.y=.1;g.add(ring);
  piece(g,'cyl',0x767c72,.82,.25,-.55,1.05,.10,1.05,.46,0,.25);for(let j=0;j<5;j++)piece(g,'box',0x44534f,.82,.31,-.88+j*.14,.70,.028,.05,.46,0,.25);
 }else if(h.type==='cone'){for(const x of [-.40,.4]){piece(g,'round',ink,x,.05,0,.61,.10,.61);piece(g,'cone',0xe68131,x,.42,0,.52,.74,.52);piece(g,'cyl',0xffefd0,x,.37,0,.36,.11,.36);}}
 else if(h.type==='puddle'){
 const sh=new T.Shape();for(let i=0;i<24;i++){const a=i*Math.PI/12,r=.79+.15*Math.sin(a*3+.3)+.1*Math.cos(a*5);const x=Math.cos(a)*r*1.23,y=Math.sin(a)*r*.95;i?sh.lineTo(x,y):sh.moveTo(x,y);}sh.closePath();
 const water=new T.Mesh(new T.ShapeGeometry(sh),artMaterial('water',0x5e9eae,{side:T.DoubleSide}));water.rotation.x=-Math.PI/2;water.position.y=.025;water.userData.keep=true;g.add(water);
 for(let k=0;k<3;k++){const ripple=new T.Mesh(new T.RingGeometry(.25+k*.18,.265+k*.18,34),new T.MeshBasicMaterial({color:0xbfe4dd,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide}));ripple.rotation.x=-Math.PI/2;ripple.position.set(-.16,.035,.06);ripple.userData.keep=true;ripple.userData.ripple=true;ripple.userData.baseScale=1;g.add(ripple);}
 }
 else if(h.type==='gate'){for(const x of [-.8,.8]){piece(g,'round',ink,x,.10,0,.42,.20,.62);piece(g,'box',0xd69233,x,.66,0,.18,1.1,.19);}piece(g,'round',0xf0b936,0,.88,0,1.9,.29,.15);for(let i=0;i<5;i++)piece(g,'box',ink,-.73+i*.365,.88,.09,.15,.29,.03,0,0,-.3);}
 else if(h.type==='cart'){piece(g,'round',0xa17345,0,.72,0,1.64,.68,1.32,0,0,0,'wood');for(let k of [-1,1])wheel(g,k*.83,.35,0,.35,.12,ink,true);for(let j=0;j<12;j++)fruit(g,(j%3-1)*.43,1.12,(Math.floor(j/3)-1.5)*.28,[0xda9f38,0xb75038,0x7cac4d][j%3],j,j%3===1?'mango':'orange');for(let j=0;j<4;j++)piece(g,'box',0x704c32,0,.48+j*.14,.672,1.56,.025,.025,0,0,0,'wood');}
 else {piece(g,'round',0x92633c,0,.42,0,1.34,.84,1.10);for(let j=0;j<3;j++)piece(g,'box',0xc28a50,0,.19+j*.25,.57,1.28,.18,.045);for(let x of [-.55,.55])piece(g,'box',0xe1b778,x,.43,.62,.13,.79,.06);}
 return bake(g);
}
export function shadow(w,d,texture){const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.95,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.x=-Math.PI/2;m.position.y=.016;return m;}
export function marker(kind,tex){const m=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:kind!=='delivery',depthWrite:false}));m.scale.setScalar(kind==='hazard'?1.15:1.40);return m;}
