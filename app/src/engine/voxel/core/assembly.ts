// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { PATH, type Flight } from './choreo';
import type { Grid } from './grid';
import type { V3 } from './math';

/** One arrival schedule drives both the flying cells and time-aware face
 * culling. When the clock runs backwards a completed set takes itself apart. */
export function assemble(grid:Grid, arrival:(x:number,y:number,z:number,id:number)=>number,
  source:(x:number,y:number,z:number,id:number)=>V3, duration=.65) {
  if(duration<=0)throw Error('A build must take positive time');
  const flights:Flight[]=[];
  grid.each((x,y,z,id,state)=>{
    const t1=arrival(x,y,z,id);
    if(!Number.isFinite(t1))return;
    flights.push({id,state,p0:source(x,y,z,id),p1:[x+.5,y+.5,z+.5],
      path:PATH.Ease,t0:t1-duration,t1,t2:t1,s0:.035,spin:1.2,glow:.07});
  });
  function span(x:number,y:number,z:number,id:number):[number,number]|null {
    const t=arrival(x,y,z,id);
    return Number.isFinite(t)?[t,1e7]:null;
  }
  return {flights,span};
}
