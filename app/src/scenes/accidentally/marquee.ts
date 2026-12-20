// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { frameYaw, layoutLine, letterFlights, type LLine } from '../../engine/voxel/core/lyrics';
import { PATH, randAxis, type Flight } from '../../engine/voxel/core/choreo';
import { smooth, hash3, type V3, type Pose } from '../../engine/voxel/core/math';
import { B } from './plaster';
import { cos, sin, tau } from './clock';

// The bandstand's sugar mosaic flies into the air. Seen from the crane,
// its two halves trace the cherries' heart; seen head-on it is a snowbank.
export function frost():Flight[]{
  const fl:Flight[]=[];
  for(let i=0;i<1160;i++){
    const a=i*tau/1160,b=(i%8)*tau/8;
    const r=4.31+3.93*hash3(i,2,0),u=hash3(i,0,1),j=hash3(i,0,2);
    const fill=.91+.158*u;
    // Start each tile on its own side of the stage, not across the duet.
    const source:V3=[r*sin(a),-.18,-r*cos(a)];
    const border:V3=[5.85*fill*sin(a)**3,.27+.38*j,-.356*fill*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))];
    const t0=55.23+.64*(1-cos(a))+.14*j,t1=t0+.54+.18*u,t2=58.49+.51*j;
    const id=i%5===0?B.haze:i%7===0?B.ice:B.sugar;
    const size=.177+.137*u;
    fl.push({id,size,p0:source,p1:border,t0,t1,t2,path:PATH.Arc,spin:4.9,lift:.31,s0:.19,ax:randAxis(i),blk:5,sky:15});
    const angle=3*a+b;
    const end:V3=[6.25*sin(angle),3.4+3.46*u,1.86*cos(angle)-2.95];
    const fan:V3=[(a<Math.PI?1:-1)*(4.7+1.14*u),2.65+2.6*j,border[2]*.64];
    const turn=59.29+.22*j;
    fl.push({id,size,p0:border,p1:fan,t0:t2,t1:turn,t2:turn,path:PATH.Arc,spin:6.7,lift:.12,
      ax:randAxis(i+1100,.061),sky:15,blk:5,glow:.18});
    fl.push({id,size,p0:fan,p1:end,t0:turn,t1:60.02+.19*u,t2:60.22,path:PATH.Ease,spin:4.1,
      ax:randAxis(i+2200),sky:15,blk:5,glow:.11});
  }
  return fl;
}
export function signPose(t:number):Pose {
  const q=smooth(102.43,105.38,t);
  return {p:[0,3.17+2.55*q,1.26+2.31*smooth(102.26,104.14,t)],q:[0,0,0,1],s:.082+.079*q};
}
export function signLetters(line:LLine) {
  const layout=layoutLine(line.words.map(w=>w.text),{px:1,rows:[[0,1]],font:'block'});
  const print=letterFlights(line,layout,frameYaw([0,-3.5,0],0),
    {face:B.light,edge:B.cherry,depth:2,path:'pop',glow:.24},{exit:line.end,blk:7});
  return {...print,layout};
}
