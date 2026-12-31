// Original procedural joint animation; metres and radians. No imported character clips.
export const TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export const mix=(a,b,t)=>a+(b-a)*t;
export const blend3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
// Two-bone planar IK: choose the knee in front of the rider, preserve segment lengths.
export function pedalKnee(hip,ankle,upper=.43,lower=.43){
  const dy=ankle[1]-hip[1], dz=ankle[2]-hip[2];
  const d=Math.max(.0001,Math.hypot(dy,dz)), reach=clamp(d,Math.abs(upper-lower)+.0001,upper+lower-.0001);
  const a=(upper*upper-lower*lower+reach*reach)/(2*reach), h=Math.sqrt(Math.max(0,upper*upper-a*a));
  return [mix(hip[0],ankle[0],.60),hip[1]+dy/d*a-dz/d*h,hip[2]+dz/d*a+dy/d*h];
}
// Normalized cycle: a long supporting stance, a quicker recovering swing.
export function stride(phase,amplitude=.48){
  const p=((phase/TAU)%1+1)%1;
  if(p<.60)return {hip:mix(-amplitude,amplitude,smooth(p/.60)),knee:.07,ankle:0};
  const u=(p-.60)/.40, lift=Math.sin(Math.PI*u);
  return {hip:mix(amplitude,-amplitude,smooth(u)),knee:.76*lift+.07,ankle:-.20*lift};
}
export function animateCitizen(rig,t,{walking=false,pace=1,phase=0,wave=0,waveSide=1,waveAge=0,reduced=false}={}){
  if(rig.skinned)return rig.animateCitizen(t,{walking,pace,phase,wave,waveSide,waveAge,reduced});
  const p=t*TAU*1.65*pace+phase, calm=t*2.2+phase;
  rig.body.position.y=reduced?0:walking?.022*(1-Math.cos(p*2)):.018*Math.sin(calm);
  rig.body.rotation.z=reduced?0:walking?.035*Math.sin(p):.025*Math.sin(calm*.6);
  rig.head.rotation.y=reduced?0:.12*Math.sin(calm*.67);
  rig.head.rotation.x=reduced?0:.055*Math.sin(calm);
  for(let i=0;i<2;i++){
    const s=i===0?-1:1, leg=rig.legs[i], arm=rig.arms[i], a=p+i*Math.PI;
    const gait=walking&&!reduced?stride(a):{hip:0,knee:0,ankle:0};
    leg.rotation.x=gait.hip;leg.knee.rotation.x=gait.knee;leg.foot.rotation.x=-gait.hip-gait.knee+gait.ankle;
    arm.rotation.set(walking&&!reduced?-.50*Math.sin(a):0,0,s*.12);
    arm.elbow.rotation.x=walking&&!reduced?-.10-.21*Math.max(0,Math.sin(a)):-.14;
    if(!walking){
      // Each vocation has a different hand action, timed independently.
      const work=reduced?0:(.5+.5*Math.sin(calm));
      if(rig.propSide===s){
        if(rig.role==='chai'){arm.rotation.x=-.45-.30*work;arm.rotation.z=s*(.22+.16*work);arm.elbow.rotation.x=-.56-.26*work;arm.elbow.rotation.z=-s*.10*work;}
        else if(['phool','florist'].includes(rig.role)){arm.rotation.x=-.58-.22*work;arm.rotation.z=s*.26;arm.elbow.rotation.x=-.52-.18*Math.sin(calm*1.2);}
        else if(rig.role==='press'){arm.rotation.x=-.39-.18*work;arm.elbow.rotation.x=-.80;}
        else {arm.rotation.x=-.16;arm.elbow.rotation.x=-.16-.12*work;}
      }else if(['chai','phool','florist','press'].includes(rig.role)){
        arm.rotation.x=-.30-.22*work;arm.rotation.z=s*.18;arm.elbow.rotation.x=-.62-.22*Math.sin(calm+.5);
      }
    }else if(rig.propSide===s){arm.rotation.x=-.12;arm.elbow.rotation.x=-.24;}
    if(wave>0&&s===waveSide){arm.rotation.x=mix(arm.rotation.x,-.32,wave);arm.rotation.z=mix(arm.rotation.z,s*(1.85+(reduced?0:.18*Math.sin(t*15))),wave);arm.elbow.rotation.x=mix(arm.elbow.rotation.x,-.62,wave);}
  }
}
// Trot: opposing diagonal pairs. Cow: sequential four-beat walking gait.
export function animateAnimal(rig,travel,{reduced=false,time=travel}={}){
  if(rig.skinned)return rig.animateAnimal(travel,{reduced,time});
  const cow=rig.kind==='cow',p=travel*(cow?TAU/1.15:TAU/.84);
  for(const {l,knee,foot,side,front} of rig.legs){
    const offset=cow?((front?0:1.5)+(side===1?2:0))*Math.PI/2:((side===front)?0:Math.PI);
    const g=reduced?{hip:0,knee:0,ankle:0}:stride(p+offset,cow?.25:.49);
    // Models look toward +Z, backwards hip swing is positive X.
    l.rotation.x=g.hip;knee.rotation.x=(front?1:-1)*g.knee*(cow?.55:.8);
    foot.rotation.x=-l.rotation.x-knee.rotation.x+g.ankle;
  }
  rig.body.position.y=reduced?0:(cow?.022:.055)*(1-Math.cos(p*2));
  rig.head.rotation.x=reduced?0:(cow?.055:.09)*Math.sin(p);
  rig.head.rotation.y=reduced?0:.08*Math.sin(time*2);
  rig.tail.rotation.y=reduced?0:(cow?.24:.48)*Math.sin(time*(cow?2.4:5.2));
  rig.tail.rotation.x=reduced?0:.08*Math.cos(p);
}
