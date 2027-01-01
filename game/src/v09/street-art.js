/** Hand-built Indian street kit, original silhouettes/typography. Material
 * profiles are preserved through v09's static geometry batching.
 */
import * as T from 'three';
import {piece,rod,mat,bake,label,arch,rnd,P,skinSurface,cavity} from './materials.js';
import {artMaterial} from './stylized.js';
const TAU=Math.PI*2;
// The local vertex tint and compact indexed surfaces are baked into the same
// material batched geometry as the rest of the district. No extra texture/draw
// call per flower, utensil or handmade fruit.
const tintMaterials=new Map();
function coloredMaterial(kind){
 if(!tintMaterials.has(kind))tintMaterials.set(kind,artMaterial(kind,0xffffff,{vertexColors:true}));
 return tintMaterials.get(kind);
}
function meshStream(g,p,uv,ix,kind,col=null,color=0xffffff,seams=[]){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(col)geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
 geo.setIndex(ix);geo.computeVertexNormals();
 // The ring UV seam is split, but its tangent shading is continuous.
 const norm=geo.getAttribute('normal');
 for(const [a,b] of seams){
  let n=new T.Vector3(norm.getX(a)+norm.getX(b),norm.getY(a)+norm.getY(b),norm.getZ(a)+norm.getZ(b)).normalize();
  norm.setXYZ(a,n.x,n.y,n.z);norm.setXYZ(b,n.x,n.y,n.z);
 }
 const m=new T.Mesh(geo,col?coloredMaterial(kind):mat(color,.86,0,kind));g.add(m);return m;
}
export function loft(g,sections,color,kind='paint',n=32,shape=1,tint=null){
 // Rounded cross sections with continuous normals. Optional authored ring tint
 // lets a glazed lip, terra-cotta body or fruit blush carry its own colour.
 const v=[],uv=[],ix=[],col=[],seams=[],base=new T.Color(color);
 for(let i=0;i<sections.length;i++){
  const [y,x,z,cx=0,cz=0,ringColor=color]=sections[i],rc=new T.Color(ringColor);
  const start=v.length/3;seams.push([start,start+n]);
  for(let k=0;k<=n;k++){
   let a=k/n*TAU,ca=Math.cos(a),sa=Math.sin(a),xx=Math.sign(ca)*Math.abs(ca)**shape,zz=Math.sign(sa)*Math.abs(sa)**shape;
   v.push(cx+xx*x,y,cz+zz*z);uv.push(k/n,i/(sections.length-1));
   if(tint){const c=rc.clone().multiplyScalar(tint(i,k===n?0:k,a));col.push(c.r,c.g,c.b);}
   if(i<sections.length-1&&k<n){const a=i*(n+1)+k,b=a+n+1;ix.push(a,b,a+1,a+1,b,b+1);}
  }
 }
 return meshStream(g,v,uv,ix,kind,tint?col:null,base.getHex(),seams);
}
/** Open, thick-rimmed ceramic vessel. The inner wall follows the same lathed
 * section stream downward and has real thickness/depth, no floating disk lid. */
export function clayPot(g,x,y,z,scale=1,c=0xb9704d,fill='none'){
 const q=new T.Group(),base=new T.Color(c),lip=base.clone().lerp(new T.Color(0xf5c484),.24).getHex();
 const shadow=base.clone().multiplyScalar(.54).getHex();
 const profile=[[0,.015,.015],[.018,.20,.20],[.05,.26,.26],[.14,.32,.32],[.23,.34,.34],[.32,.29,.29],[.40,.207,.207],[.437,.195,.195],[.452,.23,.23,0,0,lip],[.477,.247,.247,0,0,lip],[.498,.23,.23,0,0,lip],
 [.50,.194,.194,0,0,lip],[.48,.181,.181,0,0,shadow],[.415,.174,.174,0,0,shadow],[.35,.24,.24,0,0,shadow],[.25,.285,.285,0,0,shadow],[.13,.26,.26,0,0,shadow],[.07,.13,.13,0,0,shadow],[.064,.005,.005,0,0,shadow]];
 loft(q,profile,c,'ceramic',24,1,(i,k,a)=>.92+.06*Math.sin(a*3+i*.5)+.035*Math.cos(a*7));
 if(fill!=='none'){
  const liquid=fill==='tea'?0x9f6035:0x685234,kind=fill==='tea'?'water':'soil';
  const m=piece(q,'cyl',liquid,0,.433,0,.35,.010,.35,0,0,0,kind);
  if(fill==='soil')cavity(m,.82);
 }
 q.position.set(x,y,z);q.scale.setScalar(scale);g.add(q);return q;
}
export function clothCanopy(g,{x=0,y=2.35,z=0,width=2.4,depth=1.30,color=0x267b83,side=0,stripCount=9}={}){
 // Draped continuous strips: cloth tension/support, arch bulge and scalloped hem.
 for(let j=0;j<stripCount;j++){
  const l=x-width/2+j*width/stripCount,w=width/stripCount+.006,segments=12,p=[],uv=[],ix=[];
  for(let k=0;k<=segments;k++){let t=k/segments,yy=y-.15*t+.085*Math.sin(Math.PI*t),zz=z+t*depth;
   for(let m=0;m<=3;m++){let s=m/3;p.push(l+w*s,yy+.018*Math.sin(s*Math.PI)*Math.sin(t*Math.PI),zz);uv.push(s,t);}
   if(k<segments)for(let m=0;m<3;m++){let a=k*4+m,b=a+4;ix.push(a,b,a+1,a+1,b,b+1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
  const m=new T.Mesh(geo,mat(j%2?P.cream:color,.87,0,'cloth'));g.add(m);const liner=geo.clone();const index=liner.index.array;for(let i=0;i<index.length;i+=3){const q=index[i];index[i]=index[i+2];index[i+2]=q;}liner.computeVertexNormals();const inner=new T.Mesh(liner,m.material);inner.position.y=-.012;g.add(inner);
  const hem=new T.BufferGeometry(),hp=[],hu=[],hi=[];for(let k=0;k<=8;k++){let t=k/8;hp.push(l+w*t,y-.15,z+depth,l+w*t,y-.32-.055*Math.sin(t*Math.PI),z+depth+.03);hu.push(t,0,t,1);if(k<8){let a=k*2;hi.push(a,a+1,a+2,a+1,a+3,a+2);}}hem.setAttribute('position',new T.Float32BufferAttribute(hp,3));hem.setAttribute('uv',new T.Float32BufferAttribute(hu,2));hem.setIndex(hi);hem.computeVertexNormals();g.add(new T.Mesh(hem,m.material));
 }
 rod(g,0xa8875b,[x-width*.5,y,z],[x+width*.5,y,z],.029,'wood');
 rod(g,0x735a43,[x-width*.5,y-.14,z+depth],[x+width*.5,y-.14,z+depth],.023,'wood');
}
// Curved leaf with a real central fold and tapered silhouette. Double skin
// shares the same 10-vertex shape, so the reverse face reads at street angles.
function foldedLeaf(g,origin,len,width,angle,color){
 const p=[],uv=[],ix=[];const [x,y,z]=origin,cs=Math.cos(angle),sn=Math.sin(angle);
 for(let k=0;k<=4;k++){const t=k/4,v=Math.sin(Math.PI*t)*width,dy=.03*Math.sin(Math.PI*t);
  for(let j=-1;j<=1;j++)p.push(x+cs*t*len-sn*v*j,y+dy+(j===0?.025:0)*Math.sin(Math.PI*t),z+sn*t*len+cs*v*j),uv.push(t,(j+1)/2);
  if(k<4)for(let j=0;j<2;j++){const a=k*3+j,b=a+3;ix.push(a,a+1,b,a+1,b+1,b);}
 }
 const n=p.length/3,back=ix.slice();p.push(...p.slice());uv.push(...uv.slice());for(let i=0;i<back.length;i+=3)ix.push(back[i]+n,back[i+2]+n,back[i+1]+n);
 return meshStream(g,p,uv,ix,'leaf',null,color);
}
export function fruit(g,x,y,z,c,seed=1,type='orange'){
 const q=new T.Group(),r=.09+rnd(seed)*.027;
 if(type==='banana'){
  const p=[],uv=[],ix=[],seams=[],n=8,kmax=10;
  const col=[],yellow=new T.Color(0xf5cc54),tip=new T.Color(0x9e7942);
  for(let i=0;i<=kmax;i++){
   const t=i/kmax,a=-1.05+t*2.10,center=new T.Vector3(Math.sin(a)*r*2.0,(Math.cos(a)-.44)*r*1.65,0),side=new T.Vector3(Math.sin(a),Math.cos(a),0),radius=r*(.06+.40*Math.pow(Math.sin(t*Math.PI),.45));
   const start=p.length/3;seams.push([start,start+n]);
   for(let k=0;k<=n;k++){let th=k/n*TAU,point=center.clone().addScaledVector(side,Math.cos(th)*radius).add(new T.Vector3(0,0,Math.sin(th)*radius*.88));p.push(point.x,point.y,point.z);uv.push(k/n,t);let f=Math.max(0,1-Math.sin(t*Math.PI)*4),cc=yellow.clone().lerp(tip,f*.48).multiplyScalar(.91+.08*Math.sin(th));col.push(cc.r,cc.g,cc.b);if(i<kmax&&k<n){const a=i*(n+1)+k,b=a+n+1;ix.push(a,a+1,b,a+1,b+1,b);}}
  }
  meshStream(q,p,uv,ix,'ceramic',col,0xffffff,seams);
 }else{
  const mango=type==='mango',a=mango?1.23:1,body=mango?.88:1,base=new T.Color(c),gold=base.clone().lerp(new T.Color(0xffa647),mango?.36:.18).getHex(),shade=base.clone().multiplyScalar(.67).getHex(),leaf=0x697b36;
  const rings=[[-.88*r*a,.02*r,.02*r,0,0,shade],[-.76*r*a,.48*r*body,.51*r,0,0,shade],[-.47*r*a,.80*r*body,.82*r,-.01*r,0],[-.05*r*a,1*r*body,.96*r,mango?-.12*r:0,0],[.40*r*a,.92*r*body,.92*r,0,0,gold],[.74*r*a,.60*r*body,.64*r,mango?.12*r:0,0,gold],[.85*r*a,.30*r*body,.32*r,mango?.13*r:0,0],[.78*r*a,.07*r,.07*r,mango?.13*r:0,0,shade]];
  loft(q,rings,c,'ceramic',16,1,(i,k,th)=>.92+.09*Math.sin(th+.57*seed)+.025*Math.cos(3*th+i*.76));
  rod(q,0x735537,[.10*r,.78*r*a,0],[.10*r,.96*r*a,.018],.010,'wood');
  if(seed%3===0)foldedLeaf(q,[.01,.07*r+.78*r*a,.01],r*.85,r*.23,seed,leaf);
  if(mango)q.rotation.z=.30+(rnd(seed)-.5)*.2;
 }
 q.position.set(x,y,z);q.rotation.y=rnd(seed)*Math.PI;g.add(q);return q;
}
/** Woven cane bowl: continuous trapezoid body with a convincing sunken interior,
 * two-tone alternating weave on the vertex paint and a thick rolled rim. */
export function wovenBasket(g,x,y,z,r=.36,c=0xac7541){
 const q=new T.Group(),rim=new T.Color(c).lerp(new T.Color(0xe3b36f),.58).getHex(),inside=new T.Color(c).multiplyScalar(.57).getHex();
 const sections=[[0,.015,.015],[.012,r*.61,r*.61]];
 for(let i=0;i<=8;i++){let t=i/8,rr=r*(.68+.31*Math.sin(t*Math.PI/2));sections.push([.028+t*.23,rr,rr]);}
 sections.push([.276,r*1.025,r*1.025,0,0,rim],[.291,r*1.04,r*1.04,0,0,rim],[.305,r*.99,r*.99,0,0,rim],[.300,r*.92,r*.92,0,0,inside],[.258,r*.90,r*.90,0,0,inside],[.17,r*.83,r*.83,0,0,inside],[.06,r*.61,r*.61,0,0,inside],[.035,.015,.015,0,0,inside]);
 loft(q,sections,c,'wood',36,1,(i,k)=>i>=2&&i<=10?((Math.floor(k/2)+i)%2?.75:1.12):1);
 // Strong outer bamboo rings shape the cool/warm material changes into the silhouette.
 for(let k=0;k<3;k++){const t=(k+1)/4,rr=r*(.68+.31*Math.sin(t*Math.PI/2));const ring=new T.Mesh(new T.TorusGeometry(rr,.010,5,30),mat(k===1?0xc68d50:0x865d35,.82,0,'wood'));ring.rotation.x=Math.PI/2;ring.position.y=.028+t*.23;q.add(ring);}
 q.position.set(x,y,z);g.add(q);return q;
}
/** A sculpted compact flower rather than eight full spheres. Each petal has
 * a curved tapered volume and individually painted pigment, and the raised
 * pollen centre is a lathed dome. */
export function blossom(g,x,y,z,r,c,seed=1){
 const q=new T.Group(),p=[],uv=[],ix=[],colors=[],seams=[],base=new T.Color(c),cream=new T.Color(0xffe0a0),copper=new T.Color(0xc16a30),n=8,rows=5;
 const radii=[.10,.34,.60,.82,.98],widths=[.045,.16,.23,.16,.018],thick=[.028,.10,.125,.08,.018];
 for(let j=0;j<8;j++){
  const a=j*TAU/8+seed,ca=Math.cos(a),sa=Math.sin(a),offset=p.length/3,tilt=.9+.18*rnd(seed+j*17);
  for(let i=0;i<rows;i++){
   const t=i/(rows-1),start=p.length/3;seams.push([start,start+n]);
   for(let k=0;k<=n;k++){
    let th=k/n*TAU,rad=r*radii[i],s=r*widths[i]*Math.sin(th),h=r*(.025+.12*Math.sin(t*Math.PI)-.035*t*t+thick[i]*Math.cos(th)*tilt);
    p.push(ca*rad-sa*s,h,sa*rad+ca*s);uv.push(t,k/n);
    let cc=base.clone().lerp(copper,.055*(1-t)).lerp(cream,.16*t*t).multiplyScalar(.87+.13*Math.cos(th)+.07*rnd(j+seed));colors.push(cc.r,cc.g,cc.b);
    if(i<rows-1&&k<n){let a=offset+i*(n+1)+k,b=a+n+1;ix.push(a,a+1,b,a+1,b+1,b);}
   }
  }
 }
 meshStream(q,p,uv,ix,'leaf',colors,0xffffff,seams);
 loft(q,[[r*.06,r*.24,r*.24],[r*.11,r*.30,r*.30],[r*.20,r*.205,r*.205],[r*.245,r*.04,r*.04]],0xf8b943,'leaf',12,1,(i,k)=>.86+.16*((i+k)%2));
 q.position.set(x,y,z);g.add(q);return q;
}
export function kettle(g,x,y,z,s=1){
 const q=new T.Group();loft(q,[[.0,.015,.015],[.014,.17,.17],[.026,.205,.205],[.055,.235,.235],[.13,.252,.252],[.23,.25,.25],[.31,.222,.222],[.37,.188,.188],[.40,.147,.147,0,0,0xc9bda3],[.42,.143,.143,0,0,0xe2cbaa]],0xb3a28a,'metal',28,1,(i,k)=>.9+.07*Math.sin(k*.25+i*.45));
 const cover=new T.Mesh(new T.SphereGeometry(.16,20,12,0,TAU,0,Math.PI/2),mat(0xd6c9aa,.35,.6,'metal'));cover.position.y=.42;q.add(cover);piece(q,'sphere',0x3e3e33,0,.55,0,.1,.10,.1,0,0,0,'rubber');
 const spout=new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.18,.16,0),new T.Vector3(.29,.23,0),new T.Vector3(.34,.35,0),new T.Vector3(.39,.42,0)]),14,.048,8,false);q.add(new T.Mesh(spout,mat(0xbfb79f,.32,.72,'metal')));const lip=new T.Mesh(new T.TorusGeometry(.041,.009,6,15),mat(0xdac7a2,.33,.7,'metal'));lip.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(.05,.07,0).normalize());lip.position.set(.39,.42,0);q.add(lip);
 const handle=new T.Mesh(new T.TorusGeometry(.18,.022,9,24,Math.PI*1.36),mat(0x4a3e35,.86,0,'rubber'));handle.rotation.z=Math.PI*.27;handle.position.set(-.17,.28,0);q.add(handle);q.position.set(x,y,z);q.scale.setScalar(s);g.add(q);return q;
}
export function tiedPapers(g,x,y,z,w=.48,d=.36,h=.11){
 const q=new T.Group();for(let k=0;k<5;k++){let dy=h/5;piece(q,'round',k%2?0xf2dfad:0xffefd1,0,dy*(k+.5),0,w+rnd(k)*.015,dy*.84,d,0,(k%2-.5)*.025,0,'paper');}
 for(let k=0;k<4;k++)piece(q,'box',0x566b66,-w*.19,h+.002,-d*.28+k*d*.15,w*.35,.004,.010,0,0,0,'paper');piece(q,'box',0xb3443e,0,h+.003,d*.37,w*.95,.005,d*.11,0,0,0,'paper');
 for(const xx of [-w*.24,w*.24])piece(q,'box',0x9e754e,xx,h+.010,0,.025,.014,d*1.02,0,0,0,'cloth');q.position.set(x,y,z);g.add(q);return q;
}
export function jali(g,x,y,z,w,h,trim=0xdbb78b){
 piece(g,'round',trim,x,y,z,w+.14,h+.16,.13,0,0,0,'stone');piece(g,'box',0x52645a,x,y,z+.075,w,h,.05,0,0,0,'stone');
 const nx=6,ny=4;
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const xx=x-w/2+(i+.5)*w/nx,yy=y-h/2+(j+.5)*h/ny;piece(g,'box',trim,xx,yy,z+.116,w/nx*.58,w/nx*.58,.045,0,0,Math.PI/4,'stone');}
}
// Signature district detail kits, independent of road collision geometry.
export function facadeStory(g,district,seed,width,height){
 const trim=0xe5c39b;
 if(district==='residential'){
  for(let i=0;i<3;i++)clayPot(g,-2.7+i*.55,.17,.60,.68+i*.13,0xb9704d,'soil');
  piece(g,'round',0x477d69,0,.78,.78,2.1,.16,.15,0,0,0,'metal');for(let i=0;i<10;i++)rod(g,0x477d69,[-.96+i*.21,.08,.79],[-.96+i*.21,.85,.79],.018,'metal');
  // Painted house number and an individual veranda, windows, patterned jaali.
  label(g,String(11+seed%18),'निवास',2.18,2.25,.42,.81,.32,'#386462');
  jali(g,-2.08,2.05,.28,.80,.62);
 }else if(district==='bazaar'){
  // Actual produce and basket detail across multiple counters.
  for(let i=0;i<3;i++){const x=-2.02+i*1.20,q=wovenBasket(g,x,.20,.98,.44,0xb17c45);for(let j=0;j<8;j++){let a=j*2.4;fruit(q,Math.cos(a)*.25,.31+rnd(j)*.07,Math.sin(a)*.25,[0xe58c34,0xafba42,0xe05b48][i],j+seed,i===1?'mango':'orange');}}
  label(g,seed%2?'FRESH FRUIT':'MORNING TEA',seed%2?'ತಾಜಾ ಹಣ್ಣು':'ताज़ा चाय',2.30,1.85,.55,1.25,.53,'#7a4e39');
  piece(g,'round',0x925a3f,2.35,.65,.74,.73,.45,.66,0,0,0,'wood');kettle(g,2.35,.92,.74,.65);
 }else if(district==='heritage'){
  for(let x of [-2.55,2.55]){jali(g,x,3.31,.42,.95,.61);piece(g,'round',trim,x,3.72,.44,1.05,.13,.34,0,0,0,'stone');}
  for(let i=0;i<7;i++)piece(g,'round',0xd6ae7a,-2.8+i*.93,height+.16,.06,.40,.42,.35,0,0,0,'stone');
  label(g,'CLOCKTOWER CHOWK','पुराना बाज़ार',0,2.98,.46,3.12,.36,'#8e5a42');
 }else if(district==='temple'){
  for(const x of [-2.47,2.47]){clayPot(g,x,.27,.74,.76,0xa66543);for(let j=0;j<5;j++){const xx=x+.18*Math.cos(j*2.4);blossom(g,xx,.69+.08*Math.sin(j),.74+.20*Math.sin(j*2.4),.12,0xf7a925,j);}}
  for(let i=0;i<10;i++){const xx=-2.65+i*.59,yy=2.74-.25*Math.sin(i*Math.PI/9);blossom(g,xx,yy,.56,.12,i%3?0xf5a425:0xffdf65,i);}
  label(g,'JASMINE COURTYARD','फूल गली',0,3.06,.44,2.8,.42,'#b17b45');
 }else if(district==='modern'){
  for(let i=0;i<2;i++){const x=-1.9+i*3.8;piece(g,'cyl',0x567b7a,x,.65,.92,.68,.10,.68,0,0,0,'wood');rod(g,0x5c5a4c,[x,0,.92],[x,.58,.92],.055,'metal');clayPot(g,x,.16,1.13,.48,0xb3764c);}
  label(g,'FILTER COFFEE','ಕಾಫಿ ಮನೆ',-1.47,2.10,.54,1.62,.35,'#245b5c');
 }else{for(let i=0;i<3;i++)clayPot(g,-2+i*2,.10,.65,.78);}
 // Layer a hand-painted old advertisement and real weathering/pipe details.
 if(seed%3===0){label(g,'DAILY NEWS','ಅಖ್ಬಾರ್',2.60,.98,.38,.82,.56,'#b85b43');}
 if(seed%2===0){piece(g,'box',0x52534b,-2.7,2.95,.28,.27,.39,.17,0,0,0,'metal');rod(g,0x4b514e,[-2.7,2.73,.39],[-2.7,.63,.39],.018,'metal');}
}

export function streetSet(type,seed=1){
 const g=new T.Group();
 if(type==='tea'){
  piece(g,'round',0x23817d,0,.65,0,1.45,.66,.75,0,0,0,'paint');piece(g,'round',0xe5ba7d,0,1.03,0,1.54,.12,.83,0,0,0,'wood');kettle(g,-.42,1.1,-.10,.75);
  for(let i=0;i<4;i++)clayPot(g,-.08+i*.22,1.10,.11,.29,0xc1885a,'tea');label(g,'CHAI','चाय',0,.63,.396,1.08,.35,'#246c68');clothCanopy(g,{y:2.09,z:-.50,width:1.70,depth:1.1,color:0x2e8f82,stripCount:7});for(let x of [-.73,.73])rod(g,0x835a42,[x,.4,-.46],[x,2.12,-.46],.036,'wood');
 }else if(type==='flower'){
  piece(g,'round',0x9b6744,0,.56,0,1.6,.70,.86,0,0,0,'wood');piece(g,'round',0xe6b678,0,.94,0,1.68,.12,.90,0,0,0,'wood');for(let i=0;i<3;i++){const q=wovenBasket(g,-.52+i*.52,1.02,.04,.24);for(let j=0;j<4;j++)blossom(q,Math.cos(j*2.4)*.12,.31,Math.sin(j*2.4)*.12,.10,[0xffb225,0xe46989,0xffdb62][i],j);}label(g,'PHOOL','फूल',0,.58,.45,1.02,.31,'#a36b36');
 }else if(type==='press'){
  piece(g,'round',0x9a493e,0,.60,0,1.28,.93,.62,0,0,0,'paint');for(let i=0;i<3;i++)tiedPapers(g,-.37+i*.36,1.08,0,.31,.31,.13);label(g,'NEWS','समाचार',0,.61,.34,.98,.30,'#943f3c');
 }else if(type==='park'){
  piece(g,'round',0xb48253,0,.55,0,1.84,.13,.44,0,0,0,'wood');for(let i=0;i<3;i++)piece(g,'round',0xc39463,0,.84+i*.18,-.20,1.84,.13,.075,0,0,0,'wood');for(let x of [-.72,.72]){rod(g,0x315b51,[x,0,.18],[x,.57,.18],.059,'metal');rod(g,0x315b51,[x,0,-.18],[x,1.26,-.20],.059,'metal');}clayPot(g,1.14,.04,.02,.72);
 }else if(type==='step'){
  piece(g,'round',0xe0b68d,0,.10,0,1.62,.20,.77,0,0,0,'stone');piece(g,'round',0xe6c59b,0,.27,-.16,1.38,.16,.58,0,0,0,'stone');for(let x of [-.62,.62])clayPot(g,x,.34,-.08,.61);
 }else{
  piece(g,'round',0xdb9471,0,.36,0,1.1,.65,.70,0,0,0,'stone');piece(g,'box',0x315b60,0,.55,0,1.0,.22,.55,0,0,0,'paint');label(g,'POST','पत्र',0,.41,.37,.82,.35,'#954e45');
 }
 return bake(g);
}
// Layered distant silhouette library. Extra buildings are actual spatial meshes,
// so parallax and fog change naturally through the route curves.
export function skylineModule(family,seed){
 const g=new T.Group(),h=4.5+rnd(seed)*8.2,w=4+rnd(seed+4)*3.8,d=4.0;
 const c=[0xd1bdb0,0xe5caa7,0xb0c4bc,0xd6baa9,0xb6b5c3][family%5];
 piece(g,'round',c,0,h/2,0,w,h,d,0,0,0,'plaster');
 piece(g,'round',0xe5d1ad,0,h+.13,0,w+.25,.30,d+.16,0,0,0,'stone');
 if(family%3===0){piece(g,'round',c,w*.20,h+.86,-.17,w*.43,1.48,d*.62,0,0,0,'plaster');piece(g,'cyl',0x9aa8a5,-w*.23,h+.55,.21,.87,1.0,.87,0,0,0,'paint');}
 else if(family%3===1){loft(g,[[h,.48,.48],[h+.25,.56,.56],[h+.56,.79,.79],[h+1.04,.66,.66],[h+1.37,.25,.25],[h+1.65,.024,.024]],0xe4c58e,'stone',20);}
 else{for(let i=0;i<4;i++)piece(g,'round',c,-w/2+.40+i*w/4,h+.42,d*.39,.43,.60,.36,0,0,0,'stone');}
 for(let i=0;i<2;i++)for(let j=0;j<Math.floor(h/2.55);j++)piece(g,'box',0x8caaa9,(i-.5)*w*.46,1.4+j*2.55,d*.505,.66,.89,.036,0,0,0,'glass');
 return bake(g,{paint:false});
}
