// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { S, type Beat } from '../deathbed/marks';
import { filmBeats } from '../morning_after/score';
import { answer } from '../morning_after/signal';

const penultimate=filmBeats.at(-2)!;
export const lakeCut:Beat[]=[...filmBeats.slice(0,-2),{...penultimate,take(t){
  if(t<=133.63)return penultimate.take(t);
  // Integrate a linear change of rate rather than easing the timestamp.
  // Leave the taps and the first window untouched, even on the way into slow motion.
  const u=t-133.63, ramp=2.5;
  const elapsed=u-.48*(u<ramp?u*u/(2*ramp):u-ramp/2);
  const f=answer(133.63+elapsed);
  const drift=S(137.5,147.5,t);
  f.lens.fov+=2.3*drift;
  f.lens.p[0]+=1.05*drift;
  f.lens.p[1]+=.47*drift;
  return f;
}}];
