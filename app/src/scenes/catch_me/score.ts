// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import type { V3 } from '../../engine/voxel/core/math';
import { plant } from '../../engine/voxel/core/performance';
import { handPoint } from '../../engine/voxel/core/rig';
import { actor, bump, cos, jump, lens, L, PI, S, sin, V, windowed, type Slate } from '../deathbed/marks';
import { lower, taps } from '../morning_after/signal';

export const period=800/60, blue=25/60, gold=37/60, shutter=250/60;
export const toss=400/60, catchAt=462/60;
export const paperW=1.52,paperH=1.24,gate=1.18,aspect=9/16;
export const pull=(t:number)=>windowed(t,shutter,5.64,9.16,10.16);
export const free=(u:number)=>S(11.54,12.55,u)+1-S(.06,.93,u);

// Use the same clock on both sides of the loop. During the leap the collapsing
// path clears the bottom of the lens before the next pair of blocks can arrive.
export function clock(t:number){return t>12.59?t-period:t;}
export function travel(t:number){
  return 6.1*S(.68,3.24,t)+7.32*S(9.87,12.37,t);
}
export function skyTime(t:number){
  return t-period*S(10.35,12.55,t);
}
export function memory(t:number):Slate {
  const u=clock(t),print=pull(t);
  const run=windowed(u,.69,1.07,2.78,3.22)+windowed(u,9.88,10.32,11.46,11.83);
  const launch=S(11.47,11.93,u),end=u>11.47;
  const speed=travel(u);
  const fly=end?launch:1-S(.12,.72,u);
  const bend=windowed(u,2.67,3.62,9.37,10.12);
  const pose=windowed(u,3.17,4.11,9.44,10.26);
  const raise=windowed(u,2.51,3.51,6.03,6.31);
  const swing=windowed(u,6.31,toss,6.84,7.51);
  const stopped=Math.min(u,shutter)+Math.max(0,u-9.32)+(9.32-shutter)*S(9.32,11.4,u);
  const players=[1,-1].map(side=>{
    const right=side>0,land=right?blue:gold;
    const p=right?stopped:L(Math.min(shutter,u)+Math.max(0,u-6.04),stopped,S(9.38,11.4,u));
    const x=side*(.595+.047*run+.085*fly);
    const z=.5+(right?0:-.29*run-.26*fly);
    const m=actor(skyTime(p),x,0,z,-side*(.09+.19*bend)+.11*run*cos(2*u),speed+z-.5,run,side);
    const air=end?launch:1-S(land-.29,land+.08,u);
    const inside=right?m.pose.armR:m.pose.armL;
    const outside=right?m.pose.armL:m.pose.armR;
    inside[0]=L(inside[0],-.81-.18*sin(4*skyTime(u)),air);
    inside[2]=L(inside[2],.21,air);
    outside[0]=L(outside[0],-2.28+.28*sin(skyTime(u)*5+side),air);
    outside[2]=L(outside[2],.98,air);
    m.pose.legR[0]+=.45*air*side;m.pose.legL[0]-=.56*air*side;
    m.pose.head[0]+=.18*air-.62*bump(u,-.94,.59)-.24*bump(u,11.75,12.59);
    m.pose.head[1]-=side*(.31*air+.68*bump(u,1.19,2.48)+.77*bump(u,2.58,3.86));
    m.pose.head[2]+=side*(.14*pose+.09*air);
    m.pose.body[2]+=side*.085*air;
    if(!right){
      inside[0]=L(inside[0],-1.29,raise)-2.09*swing;
      inside[2]=L(inside[2],.154,raise)+.196*swing;
      m.pose.head[0]-=.55*windowed(u,6.06,6.67,8.71,9.14);
      m.pose.head[1]+=.4*windowed(u,6.04,6.7,8.68,9.2);
      lower(m,.91*taps(u,7.86));
    }else{
      outside[0]-=2.52*pose;
      outside[2]+=pose*(.54+.21*sin(stopped*11));
    }
    plant(m.pose);
    let h=.68*bump(u,right?1.46:1.66,right?2.14:2.34);
    if(u<land)h=(land-u)*(right?4.72:4.41);
    if(end)h=(right?1.22:1.09)*bump(u,11.47,12.49)+S(11.63,12.59,u)*(land+period-u)*(right?4.72:4.41);
    jump(m,h);
    lower(m,.87*bump(u,land,land+.305));
    m.smile=u>land+.18&&u<11.78;
    return m;
  });
  const rise=S(11.47,12.59,u);
  const height=(players[0].lift+players[1].lift)*.5;
  const open=end?rise:1-S(-.14,1.07,u);
  const view=end?u-period:u;
  const turn=.328*sin((u-1.3)*1.95)*run-.224*bump(u,2.38,4.15);
  const angle=L(turn,.39*sin(view*2.41-.3),open);
  const pitch=.031+.23*bump(u,1.02,2.57)-.14*bump(u,.28,1.54)
    +.11*pose+.16*bump(u,10.12,11.61)+open*(.47+.23*cos(view*3.48));
  const dist=4.56+.76*run-.55*pose+.54*print+.68*open-.28*bump(u,.31,.74);
  const aim:V3=[.063,1.24+.19*pose+height+.37*open+.06*run,.5];
  const r=dist*cos(pitch);
  const eye:V3=[aim[0]+r*sin(angle),aim[1]+dist*sin(pitch),aim[2]+r*cos(angle)];
  const roll=.052*sin(u*2.36)*run-.08*bump(u,2.37,4.13)+open*.178*cos(view*3.8);
  const fov=59+open*4+print*9+run*3+.4*cos(2*PI*u/period);
  const stem=handPoint(players[1].pl,players[1].pose,'armL');
  stem[1]+=.168;stem[2]+=.139;
  const bloom=S(2.49,3.22,u);
  return {set:'hill',time:skyTime(stopped),build:u,cast:[players[0],players[1]],
    sun:.06+.74*pose+.25*bump(u,10.28,11.8),
    bud:bloom&&u<toss?{p:stem,turn:.14+.14*swing,size:.98*bloom}:undefined,
    lens:lens(eye,aim,fov,roll,.12)};
}

export function printPose(t:number){
  const k=pull(t),rock=sin(2.84*t);
  const zoom=windowed(t,6.42,7.78,8.5,9.5);
  const p:V3=[-.149+.056*rock+.056*zoom,1.734+.055*cos(t*2.28)-.062*zoom,.262+.042*zoom];
  const turn=.066+.039*sin(t*2.62);
  const focus:V3=[.069+.038*sin(t*1.93)+zoom*.126,2.21+.228*zoom,.19];
  const aim=V(p,focus,k);
  const d=gate/(2*Math.tan(29*PI/180));
  const eye=V([p[0],p[1],p[2]+d],[.19*cos(1.85*t),2.59+.085*rock,4.63-.54*zoom],k);
  const shot=lens(eye,aim,58,L(turn,-.034*sin(2.16*t),k),.034*k);
  return {p,turn,shot};
}

export function now(t:number):Slate {
  const {shot}=printPose(t);
  const a=actor(t,-.093,.21,-.828,-.084);
  a.pl.scale=1.7;
  const reply=taps(t,8.64,.34),reach=S(6.55,7.64,t);
  const follow=windowed(t,6.54,7.69,8.18,8.97);
  a.pose.head=[.37-.17*follow+.13*reply+.111*bump(t,5.37,6.44),
    -.17+.74*follow-.21*bump(t,5.33,6.46),-.1+.22*follow];
  a.pose.armR=[-.944+.039*sin(t*2.28)+.017*reach,0,.07];
  a.pose.armL=[-.72-.866*reach+.143*bump(t,catchAt,8.08)-.162*S(8.36,9.37,t)-.22*S(9.68,10.09,t),.02,.087];
  a.eyes=t>8.075&&t<8.39;
  a.smile=t>7.71;
  const flower=handPoint(a.pl,a.pose,'armL');
  flower[1]+=.152;flower[2]+=.31;
  return {time:t,set:'desk',cast:[a],sun:1.88-.39*reach,
    lens:shot,bud:{p:flower,turn:-.1+.14*cos(t*5.07),size:.93}};
}
