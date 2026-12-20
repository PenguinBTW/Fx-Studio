// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { poseApply, type V3 } from '../../engine/voxel/core/math';
import { plant } from '../../engine/voxel/core/performance';
import { partPoses } from '../../engine/voxel/core/rig';
import { actor, bump, cos, hand, jump, lens, L, S, sin, sit, V, windowed, type Beat, type Mark, type Slate } from '../deathbed/marks';
import { period } from '../deathbed_short/score';
import { lower, taps } from '../morning_after/signal';

export const bar=100/60, half=period/2;
export const call=.9273, reply=call+bar/2, echo=23.4273;
export const change=(800-.5)/60;
const blue=-1.61, gold=-3.09;

function cap(m:Mark){
  return poseApply(partPoses(m.pl,m.pose).head,[.48,12.6,1.16]);
}

function approach(u:number,alone:boolean){
  const land=S(-.55,.49,u),turn=S(.05,.65,u),ready=S(-.66,.65,u);
  const a=actor(u,blue-(alone?0:.46)*(1-land),.27,.16,alone?-.86:1.11-1.97*turn,land,alone?0:.8*(1-turn));
  const b=actor(u,gold-.07*(1-land),.27,-.102,.66,0,0,-1);
  jump(a,(alone?0:.42)*bump(u,-.44,.509));
  jump(b,.24*bump(u,-.28,.5));
  a.pose.head[1]=alone?-.12-.17*turn:-.58+.29*turn;
  b.pose.head[1]=.32;
  a.pose.armR[0]=alone?-.41:-.72+.32*(1-turn);
  b.pose.armL[0]=-1.92*(1-turn);
  a.pose.head[0]=(alone?-.08:.22)*(1-turn);
  lower(a,taps(u,call));
  lower(b,taps(u,reply));
  a.smile=!alone&&u>1.86;
  b.smile=u<.63||u>2.4;
  const p=V([-1.34,1.57,5.94],[-2.14,.88,6.32],ready);
  const l=V([-2.31,1.55,.13],[-2.24,1.36,.12],ready);
  if(alone)l[1]-=.17*(1-turn);
  p[0]+=.21*sin(1.82*u);
  p[2]-=.26*S(.64,2.67,u);
  return {a,b,p,l};
}

function daylight(t:number):Slate{
  const {a,b,p,l}=approach(t,false);
  const press=S(2.63,2.93,t),reach=windowed(t,2.48,2.62,2.95,3.19);
  lower(b,reach*(.21+.51*press*press));
  b.pose.armL[0]=L(b.pose.armL[0],-.12-.74*press,reach);
  b.pose.armL[2]=(.29+.53*press)*reach;
  b.pose.head[0]+=.58*reach;
  const race=S(3.04,5.94,t),run=windowed(t,2.89,3.66,5.18,6.07);
  const face=S(5.3,6.19,t);
  const centre=-2.35+9.35*race;
  const girl=actor(t,centre+.74,.27,.17,1.32-1.91*face,9.35*race,run);
  const boy=actor(t,centre-.74,.27,.03,1.29-.89*face,9.35*race,run,-1);
  girl.pose.head[1]-=.52+.61*bump(t,3.77,5.18);
  boy.pose.head[1]-=.35;
  girl.pose.armR[0]=L(-.54-.22*sin(race*27),-.99,face);
  jump(girl,.53*bump(t,3.41,4.23));
  jump(boy,.5*bump(t,3.76,4.55));
  const launch=S(2.96,3.34,t);
  if(launch){
    for(const [m,next] of [[a,girl],[b,boy]] as const){
      m.pl.p=V(m.pl.p,next.pl.p,launch);
      m.pl.yaw=L(m.pl.yaw,next.pl.yaw,launch);
      for(const key of ['head','armL','armR','legL','legR','body'] as const)
        m.pose[key]=V(m.pose[key],next.pose[key],launch);
      plant(m.pose);
      m.lift=next.lift;
    }
  }
  const place=S(6.43,6.91,t),look=windowed(t,6.8,7.3,7.82,8.51);
  const joke=windowed(t,5.55,6.68,6.91,7.52);
  const swing=windowed(t,5.23,5.63,6.55,7.05);
  a.pose.armR[0]-=1.24*joke-.49*windowed(t,7.34,7.71,8.28,8.6);
  a.pose.head[0]-=.32*joke;
  if(t>=6.26&&t<=7.14)jump(a,.43*bump(t,6.26,7.14));
  b.pose.armR[0]-=swing*(1.63+.57*cos((t-5.52)*15.08));
  b.pose.head[0]-=.48*look;
  b.pose.head[1]+=.94*windowed(t,7.34,7.83,8.64,9.32);
  b.pose.head[2]+=.21*look;
  b.pose.armL[0]-=1.71*bump(t,7.54,8.38);
  if(t>5.5)b.smile=t>7.62;
  const seat=S(8.56,9.63,t),move=S(8.21,9.58,t);
  const late=S(12.04,13.01,t);
  for(const [m,side] of [[a,1],[b,-1]] as const){
    m.pl.yaw=L(m.pl.yaw,-side*.06,move);
    m.pl.p[0]-=side*.165*move;
    m.pl.p[2]=L(m.pl.p[2],.63,move);
    sit(m,seat,t+.32*side);
    m.pose.head[0]-=.23*seat;
    m.pose.head[1]+=side>0?-.94*late:1.01*windowed(t,10.31,10.99,11.71,12.13);
    m.pose.head[2]+=side>0?-.068*late:.11*windowed(t,10.61,11.11,11.67,12.13);
  }
  const flower=V(hand(a),cap(b),place);
  flower[1]+=.22*sin(Math.PI*place);
  const track=S(2.69,3.7,t),arc=windowed(t,3.4,5.68,6.3,8.76);
  const crane=bump(t,2.73,5.57),apart=S(8.01,9.91,t),near=S(9.95,11.89,t);
  const reveal=apart-near;
  const eye:V3=[centre+1.53*arc+2.1*crane-2.64*reveal+near*(1.13-1.56*late),
    .87+2.39*crane+.18*arc+.63*reveal+.47*near,6.17+.96*crane+.28*arc+4.54*reveal-1.13*near+.23*late];
  const aim:V3=[centre+.14+.15*run,1.36+.18*crane+.31*joke+.1*look+.74*reveal-.045*near-.25*late,.14+.52*seat];
  return {time:t,set:'water',cast:[a,b],switch:press,bridge:S(2.87,3.43,t),
    bud:{p:flower,size:.84-.09*place,turn:.13+.1*cos(t*2)-.28*joke},
    sun:.28+.32*arc+.72*S(8.09,10.24,t)+.76*S(10.73,12.77,t),
    hit:[-.11,1.03,t-3.1],lens:lens(V(p,eye,track),V(l,aim,track),55+3.11*crane-.84*near,.012*sin(t*2),.29)};
}

export const rise=(t:number)=>S(20.36,21.86,t);

function night(t:number):Slate{
  const u=t-half;
  const {a,b,p,l}=approach(u,true);
  const wait=S(2.69,4.41,u),down=S(4.59,8.01,u),back=S(12.39,13.26,u);
  const almost=windowed(u,3.44,4.41,4.74,5.86);
  a.pose.head[0]+=.34*wait+.32*down-.36*back;
  a.pose.head[1]+=.15*down;
  a.pose.armR[0]+=.28*wait-.44*almost;
  a.pose.armR[2]+=.23*almost;
  a.pose.head[1]+=.41*almost;
  a.pose.head[2]+=.075*wait-.09*S(8.33,9.61,u);
  // She recognises the poppy before he answers. Her empty hand repeats
  // the beginning of the same gesture, but doesn't complete it.
  const remember=windowed(t,21.43,22.38,23.22,24.45);
  a.pose.armR[0]-=1.19*remember;
  a.pose.armR[2]+=.2*remember;
  a.pose.head[0]+=.13*remember-.17*S(23.61,24.46,t);
  a.pose.head[1]+=.22*S(20.37,21.65,t);
  a.pose.head[2]+=.115*S(21.43,22.55,t);
  a.smile=t>24.26;
  b.ghost=true;b.smile=true;
  b.pose.head[0]=.29;
  b.pose.armL[0]-=.63*rise(t);
  lower(b,taps(t,echo));
  const eye=V(V(p,[-2.64,1.54,5.43],wait),[-2.39,1.1,8.83],down);
  const aim=V(V(l,[-2.16,1.16,.12],wait),[-2.25,-.32,.04],down);
  eye[0]+=.27*sin(u*1.61)*down;
  const drift=S(8.16,10.74,u);
  eye[2]-=1.02*drift;
  aim[1]-=.075*drift;
  const next=approach(t-period,false);
  return {time:t,set:'water',cast:[a,t>=20.36?b:undefined],bridge:0,sun:1.98,
    bud:{p:cap(b),inWater:true,size:.75,turn:.18},hit:[gold,1.32,t-20.17],
    lens:lens(V(eye,next.p,back),V(aim,next.l,back),55+3.7*down*(1-back),.012*sin(2*u),.23)};
}

// The sole hard match falls between shutter windows. The final wave reveals
// the negative-time run-up to the opening jump, not a copied first frame.
export const visits:Beat[]=[
  {at:0,take:daylight},
  {at:change,take:night,width:1/120},
  {at:25.98,width:1.13,cover:'surface',take:t=>daylight(t-period)},
];
