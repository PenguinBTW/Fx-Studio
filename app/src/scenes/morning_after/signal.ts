// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { poseApply } from '../../engine/voxel/core/math';
import { partPoses } from '../../engine/voxel/core/rig';
import { actor, hand, jump, lens, S, V, L, sin, cos, bump, windowed, type Mark, type Slate } from '../deathbed/marks';

export const pulse=25/60;

// A key press, ten frames down and a distinct release before the next press.
export function taps(t:number,start:number,step=pulse){
  const u=(t-start)/step;
  return windowed(u,0,.17,.59,.78)+windowed(u,1,1.17,1.59,1.78);
}

export function lower(m:Mark,k:number){
  const p=m.pose;
  p.tuck=.368*k;
  p.body[0]+=.405*k;
  p.head[0]-=.39*k;
  p.armL[0]-=.58*k;
  p.armR[0]-=.58*k;
}

// He keeps laying blocks until he notices the extra one on his cap.
export function crown(f:Slate){
  const t=f.time,u=t-32.97,a=f.cast[0]!,b=f.cast[1]!;
  const reach=windowed(u,.51,1.46,1.72,2.13),pause=windowed(u,1.52,1.88,2.93,3.8);
  const flick=bump(u,2.54,3.31);
  a.pl.yaw-=.71*reach;
  a.pose.head[0]=L(a.pose.head[0],-.29,reach);
  a.pose.head[1]-=.59*windowed(u,.06,.68,2.92,3.89);
  a.pose.armR[0]-=2.18*reach;
  a.pose.armR[2]+=.17*reach;
  jump(a,.38*bump(u,1.08,1.89));
  b.pose.armR[0]=-1.29*windowed(u,-.23,.25,1.39,1.75)*(1+.43*cos(u*15.08))-.11;
  b.pose.armR[2]=.12;
  b.pose.head[0]=L(b.pose.head[0],-.46,pause)+.11*flick;
  b.pose.head[1]+=.75*windowed(u,2.14,2.57,3.03,3.86);
  b.pose.head[2]+=.19*pause;
  b.smile=u>2.31;
  b.pose.armL[0]-=1.62*flick;
  lower(b,.81*bump(u,2.59,3.03));
  const cap=poseApply(partPoses(b.pl,b.pose).head,[0,11.74,1.6]);
  const place=S(1.22,1.66,u),p=V(hand(a),cap,place);
  p[1]+=.23*sin(Math.PI*place);
  f.bud={p,turn:.14-.31*reach+.16*pause,size:.76};
  const close=1-S(2.65,4.42,u);
  const follow=windowed(u,.48,1.43,1.64,2.25);
  f.lens=lens(V(f.lens.p,[.61+.43*sin(u),1.41+.34*S(0,2,u),7.37],close),
    V(f.lens.l,[.02,1.29+.21*pause+.51*follow,2.54],close),44,.023*sin(1.62*u),.24);
  return f;
}

// The camera hits precisely the same mark in both visits. The lever waits
// until the second release, not during the greeting.
export function bridge(t:number,solo=false):Slate{
  const u=t-(solo?106.67:26.26);
  const turn=windowed(u,.55,1.48,solo?4.7:3.53,solo?6.42:4.24);
  const go=solo?0:S(3.92,6.98,u),x=-2.39+1.03*S(-.28,1.15,u)+3.8*go;
  const a=actor(t,x,.27,.2,1.22-2.15*turn,x,1-S(.57,1.17,u)+(solo?0:windowed(u,3.87,4.4,6.3,6.95)));
  a.pose.head[1]-=.33+.095*turn;
  a.pose.head[0]=.49*(1-turn)+.06*turn+.33*(solo?S(3.7,4.99,u):0);
  lower(a,taps(u,1.64));
  const b=actor(t,-3.32,.27,-.05,1.02,0,0,-1);
  b.pose.head[1]=.29;
  const reach=windowed(u,3.29,3.7,3.93,4.54);
  b.pose.armR[0]-=1.06*reach;b.pose.head[0]=.47*reach;
  lower(b,taps(u,2.68));
  b.smile=u>2.46;a.smile=!solo&&u>3.32;
  const land=S(-.34,1.48,u),hold=S(1.46,4.46,u),back=S(3.56,7.24,u);
  const p=V(V([.34,2.63,4.75],[-2.02,1.18,3.71],land),
    solo?[-.52,2.05,4.47]:[3.69,1.78,6.93],back);
  p[0]-=.27*hold;
  const aim=V([-1.63,1.14,.12],[-2.34,1.29,.06],land);
  const l=V(aim,solo?[-1.29,1.24,.04]:[2.16,1.21,0],back);
  return {set:'crossing',time:t,cast:[a,solo?undefined:b],bridge:solo?0:S(3.77,4.35,u),
    switch:solo?0:S(3.5,3.75,u),hit:[0,1.23,solo?-1:u-4.02],
    lens:lens(p,l,46-2*hold,.012*cos(1.2*u),.56),sun:solo?1.9:.39+.4*back};
}

export function building(t:number):Slate{
  const u=t-119.88,turn=S(.08,1.12,u),run=windowed(u,.79,1.43,6.45,7.47);
  const pass=S(1.15,7.27,u),x=2.26-3.63*pass+6.21*sin(pass*Math.PI*3)*run;
  const a=actor(t,x,.27,.23-.09*turn,1.28+turn*1.86+1.04*run*cos(3*Math.PI*pass)-4.02*S(6.33,7.81,u),x,run);
  a.pose.head[0]=.13+.18*turn-.87*run-.12*homeTurn(u);
  a.pose.head[1]=-.47*(1-turn)-.31*homeTurn(u);
  a.pose.armR[0]-=turn*(1.08+.59*sin(7.54*u))*(1-S(7.1,7.88,u));
  const away=S(.05,4.91,u),home=S(5.14,9.26,u);
  const p=V(V([3.99,2.27,6.81],[15,9.3,39],away),[-1.86,1.24,4.86],home);
  const l=V(V([1.46,1.55,.12],[0,12.1,-19],away),[-2.35,1.32,.03],home);
  const days=2*Math.PI*3*S(.23,7.39,u);
  return {set:'crossing',time:t,cast:[a],pad:1,bridge:1,
    sun:L(.85,1.96-.83*(1-cos(days)),S(0,1.3,u)),
    lens:{...lens(p,l,49-.83*away-4.17*home,.018*sin(u)*(1-home),.23),shadowExt:16+42*(away-home)}};
}

const homeTurn=(u:number)=>S(6.33,7.81,u);

export function answer(t:number):Slate{
  const u=t-129.26,settle=S(0,1.21,u),pull=S(3.52,10.07,u);
  const a=actor(t,-1.37,.27,.14,-.88),b=actor(t,-3.32,.27,-.05,1.02,0,0,-1);
  a.pose.head[1]=-.31+.41*S(2.62,3.3,u);
  a.pose.head[0]=.19+.38*settle-.41*S(4,6,u);
  b.pose.head[1]=.24;b.pose.head[0]=.31;
  lower(a,taps(u,.77));lower(b,taps(u,2.44));
  a.smile=u>3.32;b.smile=true;b.ghost=true;
  const rise=S(1.91,2.57,u);
  b.pose.armL[0]-=.56*rise;
  const p=V(V([-1.86,1.24,4.86],[-2.11,1.09,6.56],settle),[-1.3,3.72,80],pull);
  p[0]-=.81*windowed(u,2.78,4.11,4.67,6.9);
  const l=V(V([-2.35,1.32,.03],[-2.32,-.015,0],settle),[0,.4,-12],pull);
  const show=S(1.66,2.28,u);
  return {set:'crossing',time:t,cast:[a,show?b:undefined],bridge:1,pad:1,sun:1.96,
    hit:[-3.32,1.42,u-1.68],bud:show?{p:hand(b,true),size:1.13*show,inWater:true,turn:.21}:undefined,
    lens:{...lens(p,l,44+6*settle-4*pull,.006*sin(u)*(1-pull),.15),shadowExt:17+61*pull}};
}
