import test from 'node:test';
import assert from 'node:assert/strict';
import {animalLayers} from '../src/v13/animal-motion.js';
const action=n=>({getClip:()=>({duration:n})});
test('v13 grazing cow uses only a planted grazing animation, independent of rider travel',()=>{
 const cow={role:'cow',actions:new Map([['Graze',action(4)],['Idle',action(3)],['Walk',action(1)]])};
 for(const clock of [0,1,15,90])assert.deepEqual(animalLayers(cow,{stationary:true,travel:0},clock),[{name:'Graze',time:clock*.78,weight:1}]);
});
test('v13 dog remains idle at curb and trots distance-synchronously during crossing with no gait switch',()=>{
 const dog={role:'dog',actions:new Map([['Idle',action(3)],['Trot',action(.8)],['Walk',action(1.3)]]),meta:{stride:{Trot:.62,Walk:.46}}};
 assert.equal(animalLayers(dog,{crossing:false,phase:0,travel:0},0)[0].weight,0);
 const mid=animalLayers(dog,{crossing:true,phase:.5,travel:4.65,lateralVelocity:4},3);
 assert.equal(mid[0].name,'Trot');assert.equal(mid[0].weight,1);assert.ok(Math.abs(mid[0].time-4.65/.62*.8)<1e-8);
 const slow=animalLayers(dog,{crossing:true,phase:.15,travel:1,lateralVelocity:.7},3);
 assert.equal(slow[0].name,'Trot');
 assert.equal(animalLayers(dog,{crossing:false,phase:1,travel:9.36},4)[1].weight,1);
});
