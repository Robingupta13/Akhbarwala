import * as T from 'three';
import {piece,rod,bake,label,arch,mat} from '../v09/materials.js';
import {pinkVendor as oldVendor,pinkFacade as oldFacade} from '../v15/pink-city.js';
const cream=0xffdfb3,rose=0xd87880,indigo=0x285f99;
export function regionalVendor(role){
 const g=new T.Group();
 if(!['chai','verma'].includes(role)){g.add(oldVendor(role));return g;}
 if(role==='chai'){
  piece(g,'round',0x95503e,0,.63,0,1.82,1.15,.87);piece(g,'round',0xf0c68b,0,1.23,0,1.94,.13,.98);
  for(const x of [-.83,.83])rod(g,0x694535,[x,1.22,-.34],[x,2.2,-.34],.05);
  for(let i=0;i<7;i++)piece(g,'round',i%2?cream:0xb84a53,-.82+i*.273,2.19,.01,.28,.12,1.09,.13,0,0,'cloth');
  piece(g,'cyl',0x98643b,-.51,1.48,-.13,.49,.40,.49);piece(g,'sphere',0xcca363,-.51,1.69,-.13,.56,.21,.56);
  rod(g,0x9d744c,[-.28,1.53,-.13],[-.07,1.68,-.13],.06);
  for(let i=0;i<8;i++)piece(g,'cyl',0xb76e48,.03+(i%4)*.19,1.36,-.27+Math.floor(i/4)*.35,.15,.15,.15);
  label(g,'KESAR CHAI','KULHAD',0,.69,.455,1.61,.32,'#793b42','#ffe0a7');
 }else{
  piece(g,'round',rose,0,.26,-.16,1.96,.52,.93);piece(g,'round',cream,0,.53,-.16,2.02,.11,1.03);
  for(const x of [-.71,.71]){piece(g,'cyl',0xb56749,x,.81,-.19,.42,.42,.42);for(let i=0;i<5;i++)piece(g,'sphere',i%2?0x669656:0x3f7849,x+Math.sin(i*2.3)*.17,1.13+(i%2)*.12,-.19+Math.cos(i*2.3)*.14,.27,.37,.27);}
  label(g,'HAVELI','',0,.30,.35,1.47,.23,'#723c50','#ffe3b4');
 }
 return bake(g);
}
export function regionalFacade(v,seed,dist){
 const g=new T.Group();g.add(oldFacade(v,seed,dist));
 // Distinct shopfront ornaments, not a single recolored block. Built into the facade frontage.
 if(dist!=='residential'){
  const colors=[indigo,0xa74a76,0xd49b35,0x2e8a83,0x8d4655,0xb16742];const c=colors[v%6];
  for(const x of [-2.84,2.84]){rod(g,c,[x,.27,.27],[x,1.82,.28],.12);piece(g,'round',cream,x,.3,.30,.35,.23,.30);}
  for(let j=0;j<7;j++){const x=-2.65+j*.88;piece(g,'round',c,x,2.40,.58,.54,.15,.14);piece(g,'sphere',0xeecb80,x,2.43,.66,.095,.095,.095);}
  if(v%3===0)for(let i=0;i<6;i++){const x=-2.65+i*.24;piece(g,'ring',cream,x,1.75,.79,.17,.17,.16);piece(g,'sphere',0xf4af40,x,1.65,.79,.10,.15,.10);}
 }
 return bake(g);
}
