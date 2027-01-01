/** Offline diagnostic: bake the same runtime skeleton poses into static GLB for Blender.
 * Run from repository root: node tools/material-authoring/export-bicycle-poses.mjs /tmp/bike_v13_poses.glb
 */
import fs from 'node:fs';
import * as T from '../../game/node_modules/three/build/three.module.js';
import {GLTFExporter} from '../../game/node_modules/three/examples/jsm/exporters/GLTFExporter.js';
import {SkinnedCast,CAST_MANIFEST} from '../../game/src/animation/skinned-cast.js';
import {bicycle,THROW_TIMING} from '../../game/src/v09/bicycle.js';
import v13 from '../../game/assets/characters/v13/hero/manifest.partial.json' with {type:'json'};
globalThis.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(r=>{this.result=r;this.onloadend?.()})}readAsDataURL(b){b.arrayBuffer().then(r=>{this.result='data:'+b.type+';base64,'+Buffer.from(r).toString('base64');this.onloadend?.()})}};
const buffers={};for(const role of Object.keys(CAST_MANIFEST.assets)){const b=fs.readFileSync(new URL('../../game/assets/characters/'+(role==='courier'?'v13/hero':'v05')+'/'+role+'.glb',import.meta.url));buffers[role]=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
const cast=await SkinnedCast.parse(buffers,m=>m,v13),scene=new T.Scene();
const configs=[{name:'Cruise',x:-2.6,feel:{speed:8,steer:0,lean:0,accel:0,brake:0},yaw:0},{name:'Bank and brake',x:0,feel:{speed:4,steer:.30,lean:-.23,accel:-5,brake:.6},yaw:-.18},{name:'Paper release',x:2.6,feel:{speed:6,steer:.10,lean:-.07,accel:-1},yaw:-.10,throw:{lane:1,age:THROW_TIMING.release}}];
for(const c of configs){const b=bicycle(cast);b.group.rotation.set(0,c.yaw,c.feel.lean);b.pose(2.3,{wheelTravel:2.3,papersRemaining:6},c.throw??null,false,c.feel);b.group.position.x=c.x;b.group.updateMatrixWorld(true);b.group.traverse(m=>{if(!m.isMesh||!m.visible)return;let p=m;while(p){if(!p.visible)return;p=p.parent;}const g=m.geometry.clone();if(m.isSkinnedMesh){m.skeleton.update();const pos=g.attributes.position,v=new T.Vector3();for(let i=0;i<pos.count;i++){m.getVertexPosition(i,v);pos.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();g.deleteAttribute('skinWeight');g.deleteAttribute('skinIndex');}g.applyMatrix4(m.matrixWorld);const mat=(Array.isArray(m.material)?m.material:[m.material]).map(a=>new T.MeshStandardMaterial({name:m.isSkinnedMesh?'COURIER_VERTEX_PAINT':a.name,color:a.color||0xffffff,vertexColors:!!g.attributes.color,roughness:a.roughness??.75,metalness:a.metalness??0,side:a.side}));const out=new T.Mesh(g,Array.isArray(m.material)?mat:mat[0]);out.name=c.name+(m.isSkinnedMesh?' Hero':' Bicycle');scene.add(out);});}
const result=await new GLTFExporter().parseAsync(scene,{binary:true});fs.writeFileSync(process.argv[2]||'/tmp/bike_v13_poses.glb',Buffer.from(result));
