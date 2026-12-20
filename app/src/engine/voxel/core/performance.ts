// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { partBoxes, POSES, type Pose } from './rig';
import { smooth } from './math';

/** Set the lowest rotated shoe corner on the floor. A seated pose rests on
 * the pelvis instead if both feet swing above the seat. */
export function plant(pose:Pose) {
  const boxes=partBoxes({p:[0,0,0],yaw:0},pose,0);
  pose.hip-=Math.min(...boxes.map(b=>b.min[1]));
  return pose;
}

/** Distance, not elapsed time, drives the feet. The stance limb traverses
 * the stride linearly, the returning one swings clear of the ground. */
export function stride(distance:number, amount=1, step=1.02, time=0) {
  if(step<=0 || step>1.48)throw Error('Stride exceeds the reach of a rigid leg');
  const phase=distance/step+.5, side=Math.floor(phase)%2===0?1:-1;
  const u=phase-Math.floor(phase), k=Math.sin(u*Math.PI);
  const p=POSES.stand(time);
  const contact=Math.asin((u-.5)*step/.75)*amount;
  const swing=-Math.asin((smooth(0,1,u)-.5)*step/.75)*amount;
  p.legR[0]=side>0?contact:swing;
  p.legL[0]=side<0?contact:swing;
  p.armR[0]=-.09-p.legR[0]*1.13; p.armL[0]=-.09-p.legL[0]*1.13;
  p.body=[.14*amount,contact*side*.16,side*k*amount*.034];
  p.head=[-.09*amount,-p.body[1]*.7,-p.body[2]*.7];
  return plant(p);
}

export function nodPair(t:number, start:number, interval=.39) {
  const u=(t-start)/interval;
  return u<=0||u>=2?0:Math.sin(Math.PI*u)**2;
}
