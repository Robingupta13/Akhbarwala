// Export actual runtime meshes into a standalone GLB for private studio QA.
// Usage: node scripts/export-character-lineup.mjs /tmp/khabarwala-lineup.glb
import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {createCharacterArt} from '../src/characters.js';
import {SceneView} from '../src/scene.js';
import {animateCitizen,animateAnimal} from '../src/animation/motion.js';
import {GameRun} from '../src/core.js';
if(!process.argv[2]) throw new Error('An output GLB path is required');
globalThis.FileReader=class {
  readAsArrayBuffer(blob){blob.arrayBuffer().then(x=>{this.result=x;this.onloadend?.();});}
  readAsDataURL(blob){blob.arrayBuffer().then(x=>{this.result='data:'+blob.type+';base64,'+Buffer.from(x).toString('base64');this.onloadend?.();});}
};
const ctx={createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},arc(){},fill(){}};
globalThis.window={devicePixelRatio:1,addEventListener(){}};
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const renderer={domElement:{addEventListener(){}},setClearColor(){},setPixelRatio(){},setSize(){},render(){},info:{render:{calls:0,triangles:0}}};
const view=new SceneView({clientWidth:390,clientHeight:844,appendChild(){}},{quality:'auto',motion:false},{renderer});
const run=new GameRun();run.distance=2.5;view.update(run,.1,true);
const scene=new THREE.Scene(),art=createCharacterArt();
const player=view.player.group;player.removeFromParent();player.position.set(-7.45,0,-3.2);player.rotation.set(0,Math.PI-.55,0);scene.add(player);
const roles=['chai','kirana','verma','press','phool','florist'];
roles.forEach((role,i)=>{
  const rig=art.citizen(role,{animated:true});animateCitizen(rig,1.25,{phase:i*.7});const {root}=rig;root.position.set(-4.8+i*2.45,0,-3.2);root.rotation.y=-.16;scene.add(root);
});
const kinds=['rickshaw','scooter','dog','cow'];
kinds.forEach((kind,i)=>{
  const rig=i<2?art.traffic(kind,i):art.animal(kind);if(i>=2)animateAnimal(rig,.27,{time:1.6});const {root}=rig;
  root.position.set((i-1.5)*4,0,2.4);root.rotation.y=-.46;scene.add(root);
});
const glb=await new GLTFExporter().parseAsync(scene,{binary:true});
fs.writeFileSync(process.argv[2],Buffer.from(glb));
