import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const P={sky:0x35b5ca,haze:0xffe3b6,plaster:0xf1c991,coral:0xd98466,teal:0x087d77,road:0x68717c,lane:0xf7e4ac,pave:0xc9876e,ink:0x184d50,gold:0xf8bc38,leaf:0x3e774a,pink:0xdb5b87,orange:0xf69b25,red:0xec353f,green:0x25b678,cream:0xfff1d0};
export const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453123;return x-Math.floor(x);};
const geom={box:new T.BoxGeometry(1,1,1),round:new RoundedBoxGeometry(1,1,1,1,.12),sphere:new T.SphereGeometry(.5,12,8),ball:new T.IcosahedronGeometry(.5,1),cyl:new T.CylinderGeometry(.5,.5,1,12),cone:new T.ConeGeometry(.5,1,12),ring:new T.TorusGeometry(.5,.07,6,22)};
const cache=new Map(),color=new T.Color();
export function mat(c,rough=.86,metal=0){let k=[c,rough,metal].join(':');if(!cache.has(k))cache.set(k,new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal,envMapIntensity:.2}));return cache.get(k);}
export function piece(g,t,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
 const m=new T.Mesh(geom[t],mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);g.add(m);return m;
}
export function rod(g,c,A,B,r=.04){const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a),m=piece(g,'cyl',c,...a.add(b).multiplyScalar(.5).toArray(),2*r,v.length(),2*r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
export function arch(g,c,x,y,z,width,height,depth){
 const sh=new T.Shape(),r=width/2,b=height-r;
 sh.moveTo(-r,0);sh.lineTo(r,0);sh.lineTo(r,b);sh.absarc(0,b,r,0,Math.PI,false);sh.lineTo(-r,0);
 const geo=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:12});
 const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);g.add(m);return m;
}
// One opaque draw call for each handcrafted environmental module; vertex colors
// preserve color separation, bevels retain smooth normals, mild vertex mottling
// gives painted variation without postprocessing or image downloads.
const batchMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,metalness:0});
export function bake(g,{paint=true}={}){
 g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),parts=[],sources=[];
 g.traverse(o=>{if(!o.isMesh||o.userData.keep||o.material?.map||Array.isArray(o.material))return;sources.push(o);const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));const pos=geo.attributes.position,col=new Float32Array(pos.count*3),orig=geo.attributes.color;const c=o.material.color||color.set(0xffffff);
  for(let i=0;i<pos.count;i++){let f=paint?.955+.065*rnd(Math.round(pos.getX(i)*7)+Math.round(pos.getY(i)*11)*31+Math.round(pos.getZ(i)*7)*13):1;c.toArray(col,i*3);if(paint)f*=.84+.16*Math.min(1,Math.max(0,pos.getY(i))/1.1);if(orig&&o.material.vertexColors){col[i*3]*=orig.getX(i);col[i*3+1]*=orig.getY(i);col[i*3+2]*=orig.getZ(i);}col[i*3]*=f;col[i*3+1]*=f;col[i*3+2]*=f;}
  geo.setAttribute('color',new T.BufferAttribute(col,3));parts.push(geo);
 });
 if(!parts.length)return g;
 const merged=mergeGeometries(parts);if(!merged)throw Error('Merger rejected module');
 for(const o of sources)o.removeFromParent();for(const p of parts)p.dispose();
 const m=new T.Mesh(merged,batchMat);m.castShadow=true;m.receiveShadow=true;g.add(m);return g;
}
export function tex(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
export function roadTexture(){
 const t=tex(256,(ctx,n)=>{ctx.fillStyle='#68717a';ctx.fillRect(0,0,n,n);for(let i=0;i<8500;i++){let v=80+Math.floor(rnd(i*9+1)*72);ctx.fillStyle='rgba('+v+','+(v+5)+','+(v+11)+',.18)';ctx.fillRect(rnd(i*17)*n,rnd(i*19)*n,1+rnd(i*7)*1.7,1+rnd(i*3));}for(let i=0;i<12;i++){let x=rnd(i*51)*n,y=rnd(i*71)*n;ctx.fillStyle='rgba(45,60,64,.055)';ctx.fillRect(x,y,8+rnd(i)*26,4+rnd(i+7)*12);ctx.strokeStyle='rgba(41,55,59,.14)';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+9,y+3);ctx.lineTo(x+16,y-3);ctx.stroke();}});t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
export function pavingTexture(){const t=tex(256,(c,n)=>{c.fillStyle='#b87960';c.fillRect(0,0,n,n);for(let j=0;j<8;j++)for(let i=-1;i<5;i++){const x=i*64+(j%2)*32,y=j*32,v=6+Math.floor(rnd(j*13+i)*24);c.fillStyle='rgb('+(194+v)+','+(131+v)+','+(103+v)+')';c.fillRect(x+1,y+1,62,30);}});t.wrapS=t.wrapT=T.RepeatWrapping;return t;}
const textures=new Map();
export function label(g,main,sub,x,y,z,w,h,bg='#174f52',fg='#fff0cf'){
 let key=main+'/'+sub+'/'+bg+'/'+fg;if(!textures.has(key)){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160;const c=canvas.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,512,160);c.strokeStyle='#edcc89';c.lineWidth=5;c.strokeRect(5,5,502,150);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='bold 53px Georgia, serif';c.fillText(main,256,sub?58:80,480);if(sub){c.font='bold 26px sans-serif';c.fillText(sub,256,116,470);}const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;textures.set(key,t);}
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:textures.get(key),roughness:.9,side:T.DoubleSide}));m.position.set(x,y,z);m.userData.keep=true;g.add(m);return m;
}
export function iconTexture(kind){return tex(128,(c,n)=>{
 c.clearRect(0,0,n,n);c.lineJoin='round';c.lineCap='round';
 if(kind==='delivery'||kind==='done'){
  c.fillStyle=kind==='done'?'#25a86e':'#dc3345';c.strokeStyle='#fff2cd';c.lineWidth=5;c.beginPath();c.moveTo(64,119);c.bezierCurveTo(56,108,13,82,13,52);c.arc(64,50,51,Math.PI,0);c.bezierCurveTo(115,82,74,108,64,119);c.closePath();c.fill();c.stroke();
  c.strokeStyle='#fff8db';c.lineWidth=7;
  if(kind==='done'){c.beginPath();c.moveTo(40,56);c.lineTo(57,72);c.lineTo(88,38);c.stroke();}
  else{c.strokeRect(40,31,48,43);c.lineWidth=4;c.beginPath();for(let i=0;i<3;i++){c.moveTo(48,44+i*11);c.lineTo(80,44+i*11);}c.stroke();}
 }else{c.fillStyle='#efb52b';c.strokeStyle='#233e42';c.lineWidth=5;c.beginPath();c.moveTo(64,11);c.lineTo(118,108);c.lineTo(10,108);c.closePath();c.fill();c.stroke();c.fillStyle='#233e42';c.fillRect(59,43,10,37);c.beginPath();c.arc(64,93,6,0,Math.PI*2);c.fill();}
 });}
export function shadowTexture(){return tex(64,(c,n)=>{const r=c.createRadialGradient(32,32,3,32,32,31);r.addColorStop(0,'rgba(27,39,44,.38)');r.addColorStop(.55,'rgba(27,39,44,.24)');r.addColorStop(1,'rgba(27,39,44,0)');c.fillStyle=r;c.fillRect(0,0,64,64);});}
