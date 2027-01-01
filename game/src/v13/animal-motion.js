/** Visual animation is sampled from the same actual lateral motion used by core.
 * The animals never slide longitudinally, and grazing cows have planted feet. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function animalLayers(rig,motion,clock,{scale=1,alertAge=-1}={}){
 const actions=rig.actions,has=n=>actions.has(n),duration=n=>actions.get(n)?.getClip().duration??1;
 if(rig.role==='cow'||motion.stationary&&rig.role!=='dog'){
  const clip=has('Graze')?'Graze':has('Chew')?'Chew':'Idle';
  // Retain a genuinely stationary cow while its neck/jaw, tail and ears graze.
  // Do not play Walk or translate the animal on a rider collision.
  return [{name:clip,time:clock*.78,weight:1}];
 }
 const travel=Math.max(0,motion.travel??0)/Math.max(.01,scale),speed=Math.abs(motion.lateralVelocity??motion.speed??0);
 const locomotion=motion.crossing?smooth(Math.min((motion.phase??.5)*12,(1-(motion.phase??.5))*12,1)):0;
 // Keep one distance-sampled clip throughout each crossing to avoid a
 // mid-stride pose pop. It naturally slows at the curb.
 const clip=has('Trot')?'Trot':has('Walk')?'Walk':'Idle';
 const stride=rig.meta.stride?.[clip]??(clip==='Trot'?.68:.48);
 const layers=[{name:clip,time:travel/stride*duration(clip),weight:locomotion},{name:'Idle',time:clock*.55,weight:1-locomotion}];
 // Brief neutral alert only if the animal has already come to a stop.
 if(locomotion<.01&&alertAge>=0&&alertAge<1.2&&has('Alert'))return [{name:'Idle',time:clock*.55,weight:.72},{name:'Alert',time:alertAge,weight:.28}];
 return layers;
}
export function animateStreetAnimal(rig,motion,clock,options){rig.sample(animalLayers(rig,motion,clock,options));}
