/** Original sculpted botanical mesh library, with smooth irregular silhouettes,
 * tapered branches, curved palm leaflets, painted normals and GPU wind.
 * Each species/LOD is rendered as one instanced mesh, not one draw per leaf.
 */
import * as T from 'three';
import {bake,mat,rnd,shadowTexture,piece} from './materials.js';
import {profile,surfaceAttribute} from './stylized.js';
import {frame} from './route.js';
const TAU=Math.PI*2;
function mesh(g,geo,kind,c){const m=new T.Mesh(geo,mat(c,.8,0,kind));g.add(m);return m;}
function branch(g,points,radii,seed,color=0x78533e,res=10){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));const n=points.length*3,frames=curve.computeFrenetFrames(n,false),p=[],u=[],ix=[];
 for(let i=0;i<=n;i++){const t=i/n,a=curve.getPointAt(t),f=t*(radii.length-1),k=Math.min(radii.length-2,Math.floor(f)),r=T.MathUtils.lerp(radii[k],radii[k+1],f-k);
  for(let j=0;j<=res;j++){const ang=j/res*TAU,warp=r*(1+.085*Math.sin(ang*3+t*4+seed));const v=a.clone().addScaledVector(frames.normals[i],Math.cos(ang)*warp).addScaledVector(frames.binormals[i],Math.sin(ang)*warp);p.push(v.x,v.y,v.z);u.push(j/res,t);if(i<n&&j<res){const a=i*(res+1)+j,b=a+res+1;ix.push(a,b,a+1,b,b+1,a+1);}}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setIndex(ix);geo.computeVertexNormals();return mesh(g,geo,'wood',color);
}
const colorA=new T.Color(),colorB=new T.Color(),temp=new T.Color();
function canopy(g,center,scale,cols,seed,lod=false){
 // Parametric multi-lobed sculpt: continuity of the surface/normal avoids
 // the angular ico-sphere look while preserving a hand-shaped broad canopy.
 const geo=new T.SphereGeometry(1,lod?12:24,lod?8:16),p=geo.attributes.position,col=new Float32Array(p.count*3);
 colorA.set(cols[0]);colorB.set(cols[1]);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),r=1+.10*Math.sin(a*5+seed*.8)*Math.pow(Math.max(0,1-y*y),.5)+.055*Math.sin(x*11+y*7+seed)*Math.cos(z*7-y*5)+.045*Math.cos(a*8+y*9+seed);
  p.setXYZ(i,center[0]+x*r*scale[0],center[1]+y*r*scale[1],center[2]+z*r*scale[2]);
  const t=T.MathUtils.clamp(.46+y*.38+.11*Math.sin(a*3+seed)+.05*Math.sin(x*19+z*4),0,1);temp.copy(colorA).lerp(colorB,t).multiplyScalar(.96+.06*rnd(i*.73+seed));temp.toArray(col,i*3);
 }
 geo.setAttribute('color',new T.BufferAttribute(col,3));geo.computeVertexNormals();
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.73}));m.material.userData.surfaceKind='leaf';g.add(m);return m;
}
function leafRibbon(g,curve,width,color,lod){
 const n=lod?5:10,p=[],uv=[],ix=[];
 for(let i=0;i<=n;i++){const t=i/n,c=curve.getPoint(t),tan=curve.getTangent(t),side=new T.Vector3(-tan.z,0,tan.x).normalize(),w=Math.sin(Math.PI*t)**.75*width;
  for(let j=0;j<3;j++){const k=j-1,v=c.clone().addScaledVector(side,k*w);v.y-=Math.abs(k)*w*.22;p.push(v.x,v.y,v.z);uv.push(j/2,t);}
  if(i<n)for(let j=0;j<2;j++){const a=i*3+j,b=a+3;ix.push(a,a+1,b,a+1,b+1,b);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();return mesh(g,geo,'leaf',color);
}
const C=[
 [[0x236850,0x8caf59],[0x327849,0xa4bc69]], // banyan
 [[0x297848,0x80b858],[0xb7366c,0xff9eb6]], // gulmohar/pink tree
 [[0x387648,0xb4cc76],[0x579258,0xd2d899]], // neem
 [[0x317e50,0x96bb52],[0x478347,0xc0d17b]], // palm
 [[0x296c4a,0x87a44b],[0x3e854c,0xb1c46a]], // mango
];
export function organicTree(family=0,lod=false){
 const g=new T.Group(),seed=family*17+3,h=[4.55,4.85,5.65,6.2,4.35][family],colors=C[family];
 const trunk=[[0,0,0],[-.11,.55,.06],[.03,h*.37,.13],[.14,h*.65,-.05],[.02,h*.85,0]];
 branch(g,trunk,[.31,.235,.18,.13,.07],seed,0x78533f,lod?7:12);
 if(family!==3)for(let i=0;i<5;i++){
  const a=i*TAU/5+seed*.07;branch(g,[[Math.cos(a)*.65,.02,Math.sin(a)*.65],[Math.cos(a)*.31,.13,Math.sin(a)*.31],[0,.49,0]],[.10,.14,.16],seed+i,0x7d5a43,lod?5:8);
 }
 if(family===3){
  for(let i=0;i<(lod?7:11);i++){let a=i*2.39996,len=1.9+rnd(seed+i)*.38;const dx=Math.cos(a),dz=Math.sin(a);
   const cur=new T.CubicBezierCurve3(new T.Vector3(.02,h*.86,0),new T.Vector3(dx*.75,h+.45,dz*.75),new T.Vector3(dx*len*.78,h+.25,dz*len*.78),new T.Vector3(dx*len,h-.73,dz*len));
   leafRibbon(g,cur,.28,0x5d9c42,lod);
   if(!lod)for(let j=2;j<=8;j++){const t=j/10,p=cur.getPoint(t),w=(1-t)*.68+.18;for(let s of [-1,1]){const tx=-dz*s,tz=dx*s;const q=new T.CubicBezierCurve3(p,p.clone().add(new T.Vector3(tx*w*.36,.08,tz*w*.36)),p.clone().add(new T.Vector3(dx*.20+tx*w*.70,-.13,dz*.20+tz*w*.70)),p.clone().add(new T.Vector3(dx*.28+tx*w,-.33,dz*.28+tz*w)));leafRibbon(g,q,.095, j%2?0x76ae49:0x4f904a,true);}}
  }
  for(let i=0;i<4;i++)canopy(g,[Math.cos(i*TAU/4)*.24,h*.81,Math.sin(i*TAU/4)*.24],[.18,.25,.19],[0x8a6134,0xbd954b],i,true);
 }else{
  const n=lod?5:9,spread=[1.65,1.45,.88,1,1.4][family],rh=[.74,.70,.55,1,.70][family];
  for(let i=0;i<n;i++){const a=i*2.39996+seed*.01,l=spread*(.52+rnd(seed+i*37)*.45),y=h*(rh+(family===2?i/(n-1)*.26:rnd(seed+11*i)*.16)),x=Math.cos(a)*l,z=Math.sin(a)*l;
   branch(g,[[.03,h*.39,0],[x*.51,y*.82,z*.42],[x*.85,y*.92,z*.83],[x,y,z]],[.13,.09,.065,.025],i+seed,0x79543a,lod?6:10);
   const cx=1.07+rnd(seed+i)*.28,cy=family===2?.94:.82,cz=.90+rnd(seed+2*i)*.34;
   canopy(g,[x,y+.44,z],[cx,cy,cz],family===1&&i%3!==0?colors[1]:colors[0],seed+i,lod);
   if(!lod)for(let j=0;j<2;j++){let aa=a+j*1.7;canopy(g,[x+Math.cos(aa)*.53,y+.73+j*.23,z+Math.sin(aa)*.51],[.66,.55,.67],family===1&&i%3!==0?colors[1]:colors[j%2],seed+i+j*19,true);}
   if(family===0&&i%3===0)branch(g,[[x*.82,y*.84,z*.82],[x*.93,y*.44,z*.94],[x*.95,.09,z*.97]],[.028,.032,.04],seed+i,0x75563d,6);
  }
  canopy(g,[.12,h+.11,.06],[family===2?1.0:1.40,family===2?1.06:.87,1.22],family===1?colors[1]:colors[1],seed+77,lod);
 }
 return bake(g,{wind:true,paint:true});
}
export function organicBush(variant=0,lod=false){
 const g=new T.Group(),base=variant===1?[0x386c45,0x96ad50]:[0x236c4e,0x9bb95e];
 for(let i=0;i<(lod?4:8);i++){let a=i*2.4,r=.23+.20*rnd(i+variant),x=Math.cos(a)*r,z=Math.sin(a)*r;
  canopy(g,[x,.26+rnd(i*3)*.15,z],[.43,.32,.39],base,i+variant,lod);
  if(variant===1&&!lod){for(let j=0;j<2;j++){let ang=a+j*2.3;canopy(g,[x+.17*Math.cos(ang),.52+.075*Math.sin(j),z+.17*Math.sin(ang)],[.12,.11,.12],j%2?[0xcb7133,0xffc837]:[0xd98921,0xffe06c],i+j,true);}}
 }
 if(!lod)for(let i=0;i<7;i++){let a=i*2.4,dx=Math.cos(a),dz=Math.sin(a),q=new T.CubicBezierCurve3(new T.Vector3(0,.04,0),new T.Vector3(dx*.08,.34,dz*.08),new T.Vector3(dx*.35,.50,dz*.35),new T.Vector3(dx*.47,.32,dz*.47));leafRibbon(g,q,.11,0x70a14a,true);}
 return bake(g,{wind:true,paint:true});
}
const align=new T.Object3D(),tempMatrix=new T.Matrix4(),plantBounds=new T.Box3();
export function buildingBlocker(root){
 root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert(),full=new T.Box3(),base=new T.Box3(),p=new T.Vector3(),local=new T.Matrix4();
 root.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;if(!a)return;local.multiplyMatrices(inverse,o.matrixWorld);
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(local);full.expandByPoint(p);if(p.y<1.15)base.expandByPoint(p);}
 });
 if(base.isEmpty())base.copy(full);base.min.y=full.min.y;base.max.y=1.15;
 return {inverse,full,base};
}
export function plantClear(bounds,matrix,blockers){
 return !blockers.some(b=>{
  if(b.isBox3){plantBounds.copy(bounds).applyMatrix4(matrix);return b.intersectsBox(plantBounds);}
  tempMatrix.multiplyMatrices(b.inverse,matrix);plantBounds.copy(bounds).applyMatrix4(tempMatrix);
  return (plantBounds.max.y<1.15?b.base:b.full).intersectsBox(plantBounds);
 });
}
export class FoliageGarden{
 constructor(scene){
  this.scene=scene;this.tiles=new Map();this.blockers=new Map();this.pool=new Map();this.lastKey='';this.instances=0;
  // 5 species and 2 bushes, each with near/far level of detail. Near and far
  // share authored silhouette; capacity is bounded, no per-frame allocations.
  for(let kind=0;kind<7;kind++)for(const far of [false,true]){
   const group=kind<5?organicTree(kind,far):organicBush(kind-5,far),src=group.children.find(o=>o.isMesh);
   src.geometry.computeBoundingBox();const inst=new T.InstancedMesh(src.geometry,src.material,kind<5?32:96);inst.count=0;inst.instanceMatrix.setUsage(T.DynamicDrawUsage);inst.castShadow=!far;inst.receiveShadow=true;inst.frustumCulled=false;inst.name='Foliage:'+kind+':'+far;scene.add(inst);this.pool.set(kind+':'+far,inst);
  }
  const sm=new T.MeshBasicMaterial({map:shadowTexture(),transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});
  this.shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),sm,180);this.shadows.count=0;this.shadows.frustumCulled=false;scene.add(this.shadows);
 }
 setTile(i,items,blockers=[]){this.tiles.set(i,items);this.blockers.set(i,blockers);this.lastKey='';}
 deleteTile(i){this.tiles.delete(i);this.blockers.delete(i);this.lastKey='';}
 sync(distance){
  const key=Math.floor(distance/7)+':'+this.tiles.size;if(key===this.lastKey)return;this.lastKey=key;
  for(const m of this.pool.values())m.count=0;this.shadows.count=0;this.instances=0;this.rejected=0;const blockers=[...this.blockers.values()].flat();
  for(const arr of this.tiles.values())for(const p of arr){
   const delta=p.s-distance;if(delta<-16||delta>92)continue;
   const far=delta>44,m=this.pool.get(p.kind+':'+far);if(m.count>=m.instanceMatrix.count)continue;
   const f=frame(p.s,p.side,p.y??.18);align.position.set(f.x,f.y,f.z);align.rotation.set(0,f.yaw+p.yaw,0);align.scale.setScalar(p.scale);align.updateMatrix();if(!plantClear(m.geometry.boundingBox,align.matrix,blockers)){this.rejected++;continue;}m.setMatrixAt(m.count++,align.matrix);this.instances++;
   if(!far&&this.shadows.count<this.shadows.instanceMatrix.count){
    align.position.set(f.x,f.y+.013,f.z);align.rotation.set(-Math.PI/2,0,f.yaw);align.scale.set(p.scale*(p.kind<5?2.65:1.1),p.scale*(p.kind<5?2.25:.85),1);align.updateMatrix();this.shadows.setMatrixAt(this.shadows.count++,align.matrix);
   }
  }
  for(const m of this.pool.values()){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;}this.shadows.instanceMatrix.needsUpdate=true;
 }
}
