import {hazardMotion} from '../core.js';
// Pure arc-length route. All terrain, collision actors, camera and paper
// targets share this frame. Integrated unit tangents avoid fake bent meshes.
export const ROAD_HALF=4.32, WALK_EDGE=6.35, CHUNK=14;
const STEP=.5, TAU=Math.PI*2;
export const heading=s=>.47*Math.sin(TAU*(s+12)/142)+.095*Math.sin(TAU*(s-9)/78);
export const curvature=s=>.47*TAU/142*Math.cos(TAU*(s+12)/142)+.095*TAU/78*Math.cos(TAU*(s-9)/78);
const cache=new Map([[0,[0,0]]]);let lo=0,hi=0;
function point(i){
 while(i>hi){const [x,z]=cache.get(hi),a=heading((hi+.5)*STEP);cache.set(++hi,[x+Math.sin(a)*STEP,z-Math.cos(a)*STEP]);}
 while(i<lo){const [x,z]=cache.get(lo),a=heading((lo-.5)*STEP);cache.set(--lo,[x-Math.sin(a)*STEP,z+Math.cos(a)*STEP]);}
 return cache.get(i);
}
export const grade=s=>.52*Math.sin(s*TAU/110)+.24*Math.sin((s+15)*TAU/70);
export const slope=s=>.52*TAU/110*Math.cos(s*TAU/110)+.24*TAU/70*Math.cos((s+15)*TAU/70);
export function frame(s,d=0,y=0){
 const a=heading(s),i=Math.floor(s/STEP),t=s/STEP-i,A=point(i),B=point(i+1);
 return {x:A[0]+(B[0]-A[0])*t+d*Math.cos(a), y:y+grade(s), z:A[1]+(B[1]-A[1])*t+d*Math.sin(a),yaw:-a,tx:Math.sin(a),tz:-Math.cos(a),nx:Math.cos(a),nz:Math.sin(a)};
}
export function localDelta(s,target,lane=0){const a=frame(s),b=frame(target,lane);return Math.hypot(a.x-b.x,a.z-b.z);}
export const DISTRICTS=[
 {id:'bazaar',name:'Marigold Bazaar',start:0,end:56,palette:'terracotta'},
 {id:'residential',name:'Gulmohar Colony',start:56,end:107,palette:'sandstone'},
 {id:'park',name:'Banyan Avenue',start:107,end:151,palette:'leaf'},
 {id:'heritage',name:'Clocktower Chowk',start:151,end:195,palette:'sandstone'},
 {id:'temple',name:'Jasmine Courtyard',start:195,end:246,palette:'marigold'},
 {id:'modern',name:'Indigo Market',start:246,end:292,palette:'indigo'}
];
export function districtAt(s){const t=((s%292)+292)%292;return DISTRICTS.find(d=>t>=d.start&&t<d.end).id;}
export function districtName(s,level='dilli'){const i=DISTRICTS.findIndex(d=>d.id===districtAt(s));return level==='pink'?['Johari Bazaar','Haveli Lane','Chhatri Chowk','Rose Palace Road','Bangle Market','Saffron Gate'][i]:DISTRICTS[i].name;}

export function cadence(distance){return -distance/1.28;} // ~79–91 RPM at arcade cruise
export function animalCycles(h,s){return h.type==='cow'?0:hazardMotion(h,s).travel/.62;}
