// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { actor, hand, jump, lens, bump, L, S, V, sin, PI, windowed, type Beat, type Slate } from '../deathbed/marks';
import { period, shortBeats } from '../deathbed_short/score';
import { lower, taps } from '../morning_after/signal';
import { descent } from '../morning_after/footholds';
import { aWorldAway } from '../morning_after/miniature';

export function riverRun(t:number):Slate{
  const u=t>12?t-period:t;
  const run=windowed(u,-1.48,-.41,.42,1.33);
  const v=Math.max(-1.83,Math.min(1.82,u));
  const x=2.53*(v-v*Math.abs(v)/3.66);
  const a=actor(u,x+.54,.27,.17,L(-.78,1.33,run),x+.46,run);
  const b=actor(u,x-.99,.27,-.011,.95+.19*run,x-.39,run,-1);
  b.ghost=true;b.smile=true;
  a.pose.head[1]-=.67*run;
  b.pose.head[1]-=.26*run;
  a.pose.head[0]+=(1-run)*(.43-.45*bump(u,2.36,3.47));
  b.pose.head[0]+=.28*(1-run);
  jump(a,.31*bump(u,-.36,.45));jump(b,.274*bump(u,-.24,.62));
  const call=taps(u,-3.14,.39),reply=taps(u,-2.26,.398);
  lower(b,call);lower(a,reply);
  a.smile=reply>.12||u>2.77;
  const fling=windowed(u,.94,1.59,1.97,2.46);
  const catchIt=windowed(u,2.16,2.77,3.54,4.58)+windowed(u,-6,-5,-3.87,-3.24);
  b.pose.armL[0]=L(b.pose.armL[0],-1.7,fling);
  a.pose.armR[0]=L(a.pose.armR[0],-1.34,catchIt);
  const from=hand(b,true),to=hand(a);
  const arc=S(1.55,2.98,u)+1-S(-4.21,-3.28,u),k=sin(arc*PI);
  const bud=V([from[0],-from[1],from[2]],to,arc);
  bud[1]+=k*(u>0?1.04:.23);bud[2]+=1.49*k;
  const inWater=bud[1]<0;
  bud[1]=Math.abs(bud[1]);
  const turn=L(PI*.5,arc*PI*2-.14,S(0,1.04,bud[1]));
  const dive=S(3.52,5.48,u),punch=bump(u,1.16,3.26);
  const p=V([x+1.43+.51*sin(1.78*u),1.33+.14*sin(u*1.48),6.72-.49*punch],[x+.43,2.56,4.93],dive);
  const l=V([x-.025,-.274+.17*punch,0],[x+.24,-.04,1.18],dive);
  return {time:u,set:'water',cast:[a,b],sun:.087+.19*bump(u,1.04,3.64),
    lens:lens(p,l,71.75-2.12*punch,.021*sin(u*2),.19),
    bud:{p:bud,inWater,size:1.14+.36*k,turn,crossing:k>.26},
    hit:[u>0?2.21:-2.81,1.31,u>0?u-2.041:u+3.691]};
}

export const shortCut:Beat[]=[
  {at:0,take:riverRun},
  {at:4.91,take:t=>descent(t,true),width:1.02,cover:'surface'},
  {...shortBeats[2],take:t=>aWorldAway(shortBeats[2].take(t),true),cover:'model'},
  {...shortBeats[3],cover:'cream'},
  {at:21.92,take:riverRun,cover:'binding',width:.91},
];
