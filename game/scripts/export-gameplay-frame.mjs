// Export a diagnostic still from the actual Three.js scene state, preserving
// camera, posed runtime meshes, instance colors and the shader's world-space curve.
// No browser screenshot is implied. The diagnostic is rendered offline by Blender.
import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SceneView} from '../src/scene.js';
import {SkinnedCast,CAST_MANIFEST} from '../src/animation/skinned-cast.js';
import {GameRun,STOPS,HAZARDS,LANES} from '../src/core.js';
const [output,mode='delivery']=process.argv.slice(2);
if(!output||!['delivery','animals'].includes(mode))throw Error('Usage: export-gameplay-frame.mjs <file.glb> delivery|animals');
globalThis.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(v=>{this.result=v;this.onloadend?.();});}readAsDataURL(b){b.arrayBuffer().then(v=>{this.result='data:'+b.type+';base64,'+Buffer.from(v).toString('base64');this.onloadend?.();});}};
const ctx={createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},arc(){},fill(){}};
globalThis.window={devicePixelRatio:1,addEventListener(){}};
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const renderer={domElement:{addEventListener(){}},setClearColor(){},setPixelRatio(){},setSize(){},render(s,c){s.updateMatrixWorld(true);c.updateMatrixWorld(true);},info:{render:{calls:0,triangles:0}}};
const buffers={};for(const role of Object.keys(CAST_MANIFEST.assets)){const b=fs.readFileSync(new URL('../assets/characters/v05/'+role+'.glb',import.meta.url));buffers[role]=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
const cast=await SkinnedCast.parse(buffers);
const view=new SceneView({clientWidth:390,clientHeight:844,appendChild(){}},{quality:'auto',motion:false},{renderer,cast});
const run=new GameRun();
if(mode==='delivery'){
 run.distance=STOPS[0].at-.1;run.speed=4;run.lane=run.targetLane=-1;run.x=LANES[0];
 run.deliver();view.throwPaper(run.drain().find(e=>e.type==='delivery'));
 view.update(run,.18,true);view.update(run,.13,true);
}else{
 const dog=HAZARDS.find(h=>h.type==='dog');run.distance=dog.at-3.9;run.speed=10.6;run.completed.add('chai');view.update(run,.25,true);
}
const scene=new THREE.Scene();
const groups=[[],[]], color=new THREE.Color(), matrix=new THREE.Matrix4(), world=new THREE.Matrix4(), p=new THREE.Vector3();
const bounds=new THREE.Box3();
function add(o,m,c){
 // apply the same world-space curvature as the actual runtime shader.
 let source=o.geometry.clone();
 if(o.isSkinnedMesh){
  o.skeleton.update();const pos=source.attributes.position;
  for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i);o.applyBoneTransform(i,p);pos.setXYZ(i,p.x,p.y,p.z);}
  source.computeVertexNormals();
 }
 const g=source.index?source.toNonIndexed():source; if(source!==g)source.dispose();
 for(const key of Object.keys(g.attributes))if(!['position','normal','color'].includes(key))g.deleteAttribute(key);
 g.applyMatrix4(m);
 const pos=g.attributes.position,prior=g.attributes.color, colors=new Float32Array(pos.count*3);
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i);const depth=Math.max(0,-p.z-7);p.y-=depth*depth*.0053;pos.setXYZ(i,p.x,p.y,p.z);
  if(prior&&o.material.vertexColors){colors[i*3]=prior.getX(i)*c.r;colors[i*3+1]=prior.getY(i)*c.g;colors[i*3+2]=prior.getZ(i)*c.b;}else c.toArray(colors,i*3);
 }
 g.setAttribute('color',new THREE.BufferAttribute(colors,3));groups[o.material.isMeshBasicMaterial?1:0].push(g);
}
view.scene.traverseVisible(o=>{
 if(!o.isMesh)return;
 if(o.isInstancedMesh){
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,matrix);world.multiplyMatrices(o.matrixWorld,matrix);
   p.setFromMatrixPosition(world);
   if(p.z>15||p.z<-80)continue;
   o.getColorAt(i,color);add(o,world,color);
  }
 }else{
  bounds.setFromObject(o);if(bounds.min.z>15||bounds.max.z<-82)return;
  add(o,o.matrixWorld,o.material.color);
 }
});
for(let i=0;i<groups.length;i++){
 if(!groups[i].length)continue;
 const batch=mergeGeometries(groups[i]);
 scene.add(new THREE.Mesh(batch,i?new THREE.MeshBasicMaterial({vertexColors:true}):new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82})));
 for(const g of groups[i])g.dispose();
}
const cam=view.camera.clone();cam.name='RuntimeCamera';scene.add(cam);
fs.writeFileSync(output,Buffer.from(await new GLTFExporter().parseAsync(scene,{binary:true})));
