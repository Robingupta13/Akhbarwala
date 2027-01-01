import * as T from 'three';
import {frame,heading} from './route.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const vec=f=>new T.Vector3(f.x,f.y,f.z);
// The bound surrounds both wheels, the entire head and a fully extended throw.
// Relative to the route frame, independent of the screen aspect or lane.
export function riderBounds(distance,laneOffset){
 const pts=[];
 for(const x of [-1.20,1.20])for(const y of [0,2.65])for(const z of [-1.53,1.48]){
  const p=frame(distance+z,laneOffset+x,y);pts.push(vec(p));
 }
 return pts;
}
export function projectBounds(camera,pts){
 camera.updateMatrixWorld(true);
 const out={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const point of pts){const p=point.clone().project(camera);out.minX=Math.min(out.minX,p.x);out.maxX=Math.max(out.maxX,p.x);out.minY=Math.min(out.minY,p.y);out.maxY=Math.max(out.maxY,p.y);}
 return out;
}
export class FollowCamera{
 constructor(camera){this.camera=camera;this.side=0;this.pos=new T.Vector3();this.ready=false;this.kick=0;this.kickSide=1;this.lastFov=0;this.target=new T.Vector3();}
 reset(){this.ready=false;this.kick=0;this.lastFov=0;}
 impulse(side=1,amount=.16){this.kick=Math.max(this.kick,amount);this.kickSide=side;}
 update(d,x,speed,dt,{reduced=false,aspect=1}={}){
  const c=this.camera,portrait=aspect<1,base=portrait?62:48;
  const speedT=clamp(speed/12.2,0,1),fov=base+speedT*5;
  if(!this.ready){this.side=x;this.lastFov=fov;}
  this.side+= (x-this.side)*(reduced?1:1-Math.exp(-Math.max(.016,dt)*9));
  // Never allow lag to accumulate to a whole lane. This directly addresses
  // the recorded edge clipping on the 0.32 second lane-change animation.
  this.side=clamp(this.side,x-.48,x+.48);
  const narrow=clamp(.55/aspect,1,1.65);
  const distance=(portrait?6.4:7.2)*narrow+speedT*.55;
  const a=frame(d-distance,this.side,portrait?3.15:3.55);
  const desired=vec(a); if(!this.ready)this.pos.copy(desired);else this.pos.lerp(desired,reduced?1:1-Math.exp(-Math.max(.016,dt)*15));
  // Limit camera lag in world space during bends and huge time jumps.
  const lag=this.pos.distanceTo(desired);if(lag>.65)this.pos.lerp(desired,1-.65/lag);
  this.ready=true;this.lastFov+=(fov-this.lastFov)*Math.min(1,dt*7||1);
  c.fov=this.lastFov;c.aspect=aspect;
  const ahead=frame(d+4.0+speedT*2.2,x*.80,1.62);
  this.target.copy(vec(ahead));c.position.copy(this.pos);
  if(!reduced&&this.kick>0){const v=frame(d);c.position.x+=v.nx*this.kick*this.kickSide;c.position.z+=v.nz*this.kick*this.kickSide;}
  this.kick*=Math.exp(-Math.max(.016,dt)*9);
  const points=riderBounds(d,x),right=new T.Vector3(),up=new T.Vector3(),target=new T.Vector3();
  // Solve framing in screen space. Center the real model bound around lower-third
  // before expanding FOV; aim is independent of camera's curved-road lag.
  for(let i=0;i<6;i++){
    c.updateProjectionMatrix();c.lookAt(this.target);c.updateMatrixWorld(true);
    const b=projectBounds(c,points),cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2;
    const w=b.maxX-b.minX,h=b.maxY-b.minY;
    if(w>1.52||h>1.08){c.fov=Math.min(88,c.fov+4);continue;}
    const wantX=clamp(cx,-.045,.045),wantY=-.28,dy=cy-wantY,dx=cx-wantX;
    if(Math.abs(dx)<.012&&Math.abs(dy)<.012)break;
    const reach=c.position.distanceTo(this.target),sy=Math.tan(T.MathUtils.degToRad(c.fov/2))*reach;
    right.setFromMatrixColumn(c.matrixWorld,0);up.setFromMatrixColumn(c.matrixWorld,1);
    this.target.addScaledVector(right,dx*sy*aspect*.82).addScaledVector(up,dy*sy*.82);
  }
  c.updateProjectionMatrix();c.lookAt(this.target);c.updateMatrixWorld(true);
  this.bounds=projectBounds(c,points);return this.bounds;
 }
}
