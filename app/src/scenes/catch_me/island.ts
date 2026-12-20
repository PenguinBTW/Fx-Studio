// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { B } from '../../engine/voxel/core/blocks';
import { Grid } from '../../engine/voxel/core/grid';
import { PATH, type Flight } from '../../engine/voxel/core/choreo';
import { cottage, oak, scatter, tower } from '../deathbed/valley';
import { noise } from '../deathbed/workbench';
import { blue, gold } from './score';

export function island(){
  const garden=new Grid('cherry lane'),flights:Flight[]=[];
  for(let x=-13;x<13;x++)for(let z=-14;z<=14;z++){
    const r=Math.hypot((x+.5)*1.12,z+1);
    if(r>14.7+noise(x,z))continue;
    const lane=x===-1||x===0;
    const bank=Math.abs(x+.5)<2;
    const brook=x>3&&x<7&&z>=0&&z<11;
    garden.box(x,-2-Math.floor((16-r)*.17),z,x,-1,z,(_,y)=>y<-2?B.stone:y<-1?B.dirt:
      lane&&z>0&&z<12?noise(x,z)>.24?B.path:B.coarse_dirt:brook?B.water:B.grass);
    if(!lane&&!brook&&!(bank&&(z<=1||z>=10))){
      if(bank&&z%3===0)garden.set(x,0,z,x<0?B.poppy:B.oxeye_daisy);
      else scatter(garden,x,0,z,.86);
    }
  }
  cottage(garden,-3,0,-8);
  tower(garden,7,0,-9);
  for(const [x,z,h] of [[-9,-3,7],[11,-3,6],[8,4,6],[-6,6,5],[-8,10,7],[5,10,6]])
    oak(garden,x,0,z,h,z>=0||x===-9);
  for(const side of [-1,1])for(let z=-1;z<12;z+=3){
    const x=side<0?-4:3;
    garden.set(x,0,z,B.spruce_fence);
    garden.set(x,1,z,B.lantern);
  }
  function span(x:number,y:number,z:number):[number,number]{
    const r=Math.abs(x+.5),j=noise(z,x,y);
    const first=r===.5&&z===0&&y===-1;
    const start=first?(x<0?gold:blue)-.033:
      .608+.119*(r-.5)+Math.abs(z)*.078+Math.abs(y+1)*.055+.096*j;
    // Peel the orchard away from the back, keeping a narrow runway just
    // ahead of their last footfall even after both banks have fallen.
    const end=r===.5&&z>=5?
      10.44+.177*(z-5)+.019*j:
      9.74+.066*(z+10)-.021*Math.abs(y)+.18*j+.041*(11-r);
    return [start,Math.min(11.81,end)];
  }
  garden.each((x,y,z,id,state)=>{
    const [t1,out]=span(x,y,z);
    const side=x<0?-1:1,j=noise(z,y,x),k=noise(x,z,72);
    const p:[number,number,number]=[x+.5,y+.5,z+.5];
    const first=t1<.6;
    const flight:Flight={p1:p,id,state,t0:t1-(first?.977:.66),t1,t2:t1,path:PATH.Ease,
      p0:first?[side*2.21,-1.04,-1.93]:[x+.5+side*(1.81+k*6),y+(y<0?-1:1)*(4+j*6),z+.5-2*k],
      s0:first?.04:.024,spin:first?1.57:.63,glow:first?.064:.023};
    if(first)flight.ax=[-.89,side*.426,side*.161,0];
    flights.push(flight);
    flights.push({p0:p,id,state,p1:[p[0]+side*(2.62+9.4*k),p[1]-28-j*11,p[2]-5*j],
      path:PATH.Ease,t0:out,t1:out+1.16,t2:out+1.16,spin:0,
      ax:[1,0,0,0],q1:[Math.sin(.98*k),0,0,Math.cos(.98*k)]});
  });
  return {garden,flights,span};
}
