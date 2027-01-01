// v0.14 gameplay/animation contract, shared by both presentation paths.
export const DELIVERY_TIMING=Object.freeze({pickup:.19,release:.43,arrive:.82});
export const CRASH_TIMING=Object.freeze({hard:2.65,soft:1.65});
export const RIDER_SCALE=.83;
export const ADULT_HEIGHTS=Object.freeze({courier:1.76,chai:1.66,kirana:1.72,verma:1.76,press:1.68,phool:1.71,florist:1.57,shopper:1.62,commuter:1.77,resident:1.69,student:1.56,auto_driver:1.69,scooter_rider:1.74});
export const heightScale=(role,headY)=>ADULT_HEIGHTS[role]&&headY?ADULT_HEIGHTS[role]/headY:1;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export function crashPose(age,duration,side=1){
 const t=clamp(age/Math.max(.001,duration));
 // Separate bicycle and body arcs: impact, ground contact, kneel, stand,
 // lift the bicycle, remount. Values are authored local metres/radians.
 const keys=[
 [0,0,0,1.19,0,0,'impact'],
 [.10,.42,.46,1.62,.73,.82,'fall'],
 [.20,1.03,1.20,.90,1.15,1,'fall'],
 [.30,1.43,1.30,.31,1.52,1,'down'],
 [.46,1.36,1.15,.34,1.35,1,'down'],
 [.60,1.20,.94,.58,.75,1,'get-up'],
 [.69,.94,.80,.85,.34,1,'get-up'],
 [.79,.36,.65,1.00,.02,.96,'lift'],
 [.91,.10,.24,1.12,.03,.35,'remount'],
 [1,0,0,1.19,0,0,'ride']];
 let a=keys[0],b=keys[1];for(let i=0;i<keys.length-1;i++)if(t>=keys[i][0]){a=keys[i];b=keys[i+1];}
 const w=ease((t-a[0])/(b[0]-a[0]));const v=i=>a[i]+(b[i]-a[i])*w;
 const launch=Math.sin(Math.PI*clamp(t/.32))*Math.max(0,1-t*.8),separate=Math.sin(Math.PI*t)**.8;
 return {bodyZ:-1.14*separate,bodyPitch:.62*launch-.29*separate,bikePitch:.36*launch,phase:t>=1?'ride':a[6],bikeRoll:-side*v(1),bodyX:side*v(2),bodyY:v(3),bodyRoll:-side*v(4),blend:v(5),fraction:t};
}
export function targetRect(points,width,height){
 // points are viewport pixel projection, z is positive for visible front-side.
 const visible=points.filter(p=>p[2]>0&&Number.isFinite(p[0])&&Number.isFinite(p[1]));
 if(visible.length!==points.length||!points.length)return null;
 const xs=visible.map(p=>p[0]),ys=visible.map(p=>p[1]);const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
 const w=Math.max(48,Math.max(...xs)-Math.min(...xs)+14),h=Math.max(62,Math.max(...ys)-Math.min(...ys)+14);
 if(cx+w/2<0||cx-w/2>width||cy+h/2<0||cy-h/2>height)return null;
 const left=Math.max(3,cx-w/2),top=Math.max(3,cy-h/2),rw=Math.min(cx+w/2,width-3)-left,rh=Math.min(cy+h/2,height-3)-top;return rw>=16&&rh>=16?{left,top,width:rw,height:rh}:null;
}
