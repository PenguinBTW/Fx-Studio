// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { plant, stride } from '../../engine/voxel/core/performance';
import { lerpPose } from '../../engine/voxel/core/rig';
import type { V3 } from '../../engine/voxel/core/math';
import { aspect, gate, memory as lane, now as reader, paperW, printPose, pull as aperture, travel } from '../catch_me/score';
import { bump, cos, jump, L, lens, PI, S, sin, V, windowed, type Slate } from '../deathbed/marks';

export const period=20,shutter=400/60,toss=550/60,catchAt=612/60;
export const reverse=1174.5/60;
export const pov=(t:number)=>t>=reverse||t<14.5/60;
export const frost=(t:number)=>windowed(t,3.43,4.02,4.85,5.56);
export const amber=(t:number)=>windowed(t,2.28,2.97,3.42,4.19);
export const walkout=(t:number)=>windowed(t,11.74,13.31,14.73,15.73);
export const offset=(t:number)=>4.48*windowed(t,1.62,5.92,11.79,15.39);

// Two added intervals, each with a separate actor and camera clock. Ease
// velocity into a stationary plate without reversing the original move.
function hold(t:number,a:number,b:number,r:number){
  const x=t-a,y=t-b;
  if(x<=-r)return t;
  if(x<r)return t-(x+r)**2/(4*r);
  if(y<=-r)return a;
  if(y<r)return a+(y+r)**2/(4*r);
  return t-(b-a);
}
export const plate=(t:number)=>hold(hold(t,2.52,5.02,.25),9.045,9.045+25/6,.19);
export const pull=(t:number)=>aperture(plate(t));
export {printPose,travel};

function reach(f:Slate,u:number) {
  const a=f.cast[0]!,b=f.cast[1]!;
  const near=1-S(.16,.41,u);
  a.pose.armR=[L(a.pose.armR[0],-1.62-.31*cos(6*u),near),.12*near,.15+.06*near];
  a.pose.head[0]=L(a.pose.head[0],-.81+.07*sin(u*8),near);
  a.pose.head[1]=L(a.pose.head[1],.015+.15*sin(u*6),near);
  a.pose.head[2]=L(a.pose.head[2],-.11*cos(u*9),near);
  a.pose.tilt=[-.12*near,.18*near];
  plant(a.pose);
  if(u>=14.5/60){
    // Track the shoe, not the actors' midpoint: leave a strip of grass
    // above the mobile caption well when each foot makes contact.
    const dy=.31*windowed(u,.17,.395,.488,.81);
    f.lens.l[1]-=dy;f.lens.p[1]-=dy;
    return;
  }
  b.ghost=true;
  const pitch=.89-.28*u,d=2.2+.34*sin(u*5.5)+1.46*S(.051,.272,u);
  const aim:V3=[.414+.04*sin(u*4)-.25*S(.055,.266,u),a.pl.p[1]+1.768+.29*S(.072,.265,u),.635];
  f.lens=lens([aim[0]-.18,aim[1]+sin(pitch)*d,aim[2]+cos(pitch)*d],
    aim,57,.175-.27*sin(4.4*u),.043);
}

function race(f:Slate,t:number){
  const k=windowed(t,1.85,2.5,5.01,5.75);
  if(!k)return;
  const u=f.build!,distance=travel(u)+offset(t);
  const hop=bump(t,2.78,3.61)+bump(t,4.28,5.14);
  f.cast.forEach((m,i)=>{
    if(!m)return;
    const side=i?-1:1;
    const z=m.pl.p[2]-.5;
    const pose=stride(distance+z,1,i?1.13:1.04,t);
    pose.head[1]-=side*(.79*bump(t,3.05,4.22)+.36*bump(t,4.52,5.16));
    pose.head[0]+=.27*hop-.19*bump(t,3.35,4.22);
    const arm=i?pose.armR:pose.armL;
    arm[2]+=.68*hop;
    arm[0]=L(arm[0],-1.89,hop);
    m.pose=plant(lerpPose(m.pose,pose,k));
    const h=(i?.79:.93)*hop*k;
    m.pl.p[1]+=h;m.lift+=h;
  });
  const turn=.48*sin(2.14*(t-2.47)),pitch=.06+.19*cos(2.76*t);
  const aim:V3=[.09,1.32+.69*hop,.47];
  const d=4.71+.47*cos(3.1*t),r=d*cos(pitch);
  const eye:V3=[aim[0]+r*sin(turn),aim[1]+d*sin(pitch),aim[2]+r*cos(turn)];
  const c=f.lens;
  f.lens=lens(V(c.p,eye,k),V(c.l,aim,k),L(c.fov,62,k),L(c.roll!,turn*.155,k),.098);
  f.time=L(f.time,t,k);
  f.sun=.06+.87*amber(t)+1.77*frost(t);
}

// The photograph flattens at a front-on angle before its figures leave
// the emulsion. Keep the empty scenery moving underneath the new relief.
export const scale=1.52/(9/16)/(2*5.25*Math.tan(PI/6));
export const floor=-1.145*scale;
export const relief=(t:number)=>t>=11.84&&t<15.67;
export const reliefDepth=(t:number)=>.021+1.012*walkout(t);
export const reliefScale=(t:number)=>Math.max(.0001,scale*S(0,.38,walkout(t)));
export const dive=(t:number)=>S(12.66,13.93,t);
export const negative=(t:number)=>t<12?Math.min(paperW,gate*aspect*(1+5.4*pull(t))):
  L(paperW,gate*aspect,S(15.73,16.827,t));
export function memory(t:number){
  const u=plate(t),f=lane(u);
  if(pov(t)||t<.81)reach(f,t>=reverse?t-period:t);
  race(f,t);
  if(f.bud&&t>=5.47&&t<6.37)
    f.bud.size=(f.bud.size??1)*(1-.22*windowed(t,5.47,5.72,6.03,6.37));
  const front=windowed(t,11.08,11.84,15.67,16.73);
  if(front){
    const c=f.lens;
    f.lens=lens(V(c.p,[0,1.145,5.75],front),V(c.l,[0,1.145,.5],front),
      L(c.fov,60,front),L(c.roll!,0,front),.097);
    const closer=windowed(t,13.12,13.81,14.95,15.53);
    const hand=windowed(t,12.29,12.88,15.61,16.16);
    const step=walkout(t),leap=bump(t,14.72,15.65);
    f.cast.forEach((m,i)=>{
      if(!m)return;
      const side=i?-1:1;
      const s=stride(2.3*step,1,i?1.12:1.04,t);
      const k=windowed(t,11.78,12.16,15.49,15.89);
      m.pose=lerpPose(m.pose,s,k);
      m.pl.p[0]-=side*.075*closer;
      m.pl.yaw=L(m.pl.yaw,-side*.054*k,front)*(1-hand);
      m.pose.body=V(m.pose.body,[0,0,0],hand);
      m.pose.head[1]-=side*(i?.98:.71)*windowed(t,12.76,13.54,14.52,15.17);
      m.pose.head[0]+=.33*bump(t,i?13.17:13.32,i?14.04:14.25)-.22*leap;
      m.pose.head[2]+=side*.1*bump(t,13.87,14.94);
      const inner=i?m.pose.armL:m.pose.armR,outer=i?m.pose.armR:m.pose.armL;
      const offer=windowed(t,i?12.38:13.1,i?13.24:13.83,15.29,16.25);
      inner[0]=L(inner[0],-.91-.56*leap-.42*bump(t,13.78,14.79),offer);
      inner[2]=L(inner[2],.029,hand);
      outer[0]=L(outer[0],-2.21,leap);
      outer[2]+=.68*leap;
      plant(m.pose);
      jump(m,leap*.69);
    });
  }
  return f;
}

export function now(t:number){
  const u=plate(t),f=reader(u);
  const at=windowed(t,11.56,13.41,14.56,15.96);
  const a=f.cast[0]!,c=f.lens;
  a.pose.head[0]+=at*(.075+.079*cos(4.36*t));
  a.pose.head[1]-=.14*at*cos(t*2.37);
  a.eyes ||= t>13.95&&t<14.12;
  const focus:V3=[.092,2.065,.84];
  const eye:V3=[.42*sin((t-13.35)*1.64),2.87+.16*sin(3*t),4.12+.23*cos(2*t)];
  const {p,turn}=printPose(u),toPaper=S(14.56,16.827,t);
  const move=dive(t);
  const landing:V3=[p[0],p[1],p[2]+gate/(2*Math.tan(29*PI/180))];
  const pivot:V3=[-.078+.29*sin((t-14)*1.6),2.23+.12*sin(2.71*t),3.32-.16*sin(3.9*(t-13.5))];
  const center:V3=[-.105,1.713+.25*bump(t,14.72,15.65),.28+reliefDepth(t)];
  const dolly=V(pivot,landing,toPaper);
  const aim=V(center,p,toPaper);
  f.lens=lens(V(V(c.p,eye,at),dolly,move),V(V(c.l,focus,at),aim,move),
    L(L(c.fov,57,at),58,move),L(L(c.roll!,.034,at),turn*toPaper,move),.041+.095*move*(1-toPaper));
  return f;
}
