import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {traffic,vendorCart,obstacle} from '../src/v09/props.js';
import {loft,blossom,fruit,clayPot,wovenBasket,streetSet} from '../src/v09/street-art.js';
import {SURFACE} from '../src/v09/stylized.js';

const doc=globalThis.document;
const ctx=new Proxy({measureText:()=>({width:10})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
test.after(()=>{globalThis.document=doc;});

function stats(o){
 o.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(o,true);let triangles=0,meshes=0,surfaces=new Set();
 o.traverse(m=>{
  if(!m.isMesh)return;meshes++;
  const g=m.geometry,p=g.attributes.position,n=g.attributes.normal;
  assert.ok(p?.count>0&&n?.count===p.count,'positions and normals');
  assert.ok(g.index?.count%3===0,'indexed triangle geometry');
  for(let i=0;i<n.count;i++)assert.ok(Number.isFinite(n.getX(i)+n.getY(i)+n.getZ(i)));
  for(let i=0;i<(g.attributes.surfaceProfile?.count??0);i++)surfaces.add(Math.round(g.attributes.surfaceProfile.getZ(i)));
  triangles+=g.index.count/3;
 });
 return {b,triangles,meshes,surfaces};
}
test('rounded traffic silhouettes retain contact, approximate visual bounds and draw budget',()=>{
 for(const [type,wheels,limit,extents] of [['rickshaw',3,23500,[2.2,2.3,2.8]],['scooter',2,13500,[1.7,1.7,2.3]]]){
  const o=traffic(type,0),s=stats(o.root),size=s.b.getSize(new T.Vector3());
  assert.equal(o.wheels.length,wheels);assert.ok(Math.abs(s.b.min.y)<.005);
  for(let i=0;i<wheels;i++){
   const w=o.wheels[i],b=new T.Box3().setFromObject(w,true);
   assert.ok(Math.abs(b.min.y)<.005,'tyre contacts ground');assert.ok(Math.abs(w.position.y-w.userData.radius)<.001);
   assert.ok(Math.abs(b.max.y-w.userData.radius*2)<.005,'unchanged radius');
  }
  assert.ok(size.x<=extents[0]&&size.y<=extents[1]&&size.z<=extents[2]);assert.ok(s.triangles<=limit,JSON.stringify({type,triangles:s.triangles}));
  for(const kind of ['paint','rubber','metal','glass'])assert.ok(s.surfaces.has(SURFACE[kind]),type+' '+kind);
 }
});
test('compact sculpted flower geometry keeps tinted layered petals and improves cart budget',()=>{
 const q=new T.Group(),flower=blossom(q,0,0,0,.2,0xe99b32,4),st=stats(flower);
 assert.ok(st.triangles<700,'volumetric petal geometry, not sphere clusters');
 assert.equal(st.meshes,2);
 assert.ok(flower.children.every(o=>o.geometry.attributes.color));
 const p=flower.children[0].geometry.attributes.color;
 const colors=new Set();for(let i=0;i<p.count;i++)colors.add(Math.round(p.getX(i)*1000));
 assert.ok(colors.size>20,'independent authored petal pigmentation');
 const f=stats(vendorCart('florist')),m=stats(vendorCart('phool')),stf=stats(streetSet('flower',1));
 assert.ok(f.triangles<60000&&f.meshes<=2);assert.ok(m.triangles<35000&&m.meshes<=2);assert.ok(stf.triangles<18000&&stf.meshes<=2);
});
test('hollow ceramic and woven bowls have interior-facing surfaces and layered profile',()=>{
 const q=new T.Group();
 for(const [obj,kind] of [[clayPot(q,0,0,0,1),'ceramic'],[wovenBasket(q,0,0,0,.36),'wood']]){
  const mesh=obj.children[0],p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal,c=mesh.geometry.attributes.color;
  const b=new T.Box3().setFromObject(obj,true);assert.ok(b.max.y>=.30);
  let inwards=0,outwards=0;for(let i=0;i<p.count;i++){
   if(p.getY(i)>.10){let radialDot=p.getX(i)*n.getX(i)+p.getZ(i)*n.getZ(i);if(radialDot<-.025)inwards++;if(radialDot>.025)outwards++;}
  }
  assert.ok(inwards>10&&outwards>10,kind+' has real inside and outside wall');assert.ok(c?.count===p.count);
 }
});
test('prop revisions preserve economic mobile geometry and lane obstacle bounds',()=>{
 for(const type of ['cart','gate','crate','cone','manhole','puddle']){
  const s=stats(obstacle({type}));const size=s.b.getSize(new T.Vector3());
  assert.ok(s.b.min.y>=-.015,type+' under ground '+s.b.min.y);
  assert.ok(size.x<2.5&&size.z<1.95&&size.y<1.4);assert.ok(s.triangles<13000);assert.ok(s.meshes<=5);
 }
});
