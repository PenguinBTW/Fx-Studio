// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { clamp, smooth as s, lerp, poseApply, vlerp, type Pose, type V3 } from '../../engine/voxel/core/math';
import { handPoint, lerpPose, POSES, type Placement } from '../../engine/voxel/core/rig';
import type { Shot } from '../../engine/voxel/render/stage';

const { sin, cos, exp, PI }=Math;
export const OUT=3.375, IN=10.958333333, HOME=14.558333333;
export const interior=(t:number)=>t<OUT || (t>=IN && t<HOME);
export const hits=[5.33,5.83,7,7.33,8,8.5,9,9.6667,10,10.667,11.167,12.333,12.833,13.333,13.833,14,14.5,14.833,15.667];
export function kick(t:number) {
  let a=0;
  for (const hit of hits) if (t>=hit && t<hit+.55) a+=exp(-10*(t-hit))*s(hit,hit+.029,t);
  return a;
}
export function townCam(t:number):Shot {
  // Pulled backwards down the same canal. A continuous climb behind the curved glass.
  const fly=s(-.35,3.95,t), rise=s(1.33,4.32,t), high=s(5.3,10.96,t);
  const end=s(10.45,15.8,t), plunge=s(10.26,11.53,t);
  const x=1.48*sin(2.32*t+.55)*(1-s(2.45,4.92,t))+high*(6-13*end);
  const y=2.25+.28*sin(t*3.7)*(1-rise)+10*rise+high*16+end*10;
  const z=-24+49*fly+high*14+end*9-10*plunge;
  const tilt=lerp(.095+.048*sin(t*2.3),.085,rise)+.045*high-.023*end
    -.201*s(4.01,6.83,t)*(1-s(9.79,11.03,t));
  const yaw=-x*.026 + high*x*.015;
  const p:V3=[x,y,z],l:V3=[x+30*yaw,y+30*tilt,z-30];
  return {p,l,roll:(.092*sin(t*2.45-.1)-.04)*(1-rise)+.024*sin(t*1.6)*high,
    fov:43+9*s(.2,2.95,t)-8*high+3*end-.34*kick(t),
    focus:lerp(3.07+2.25*t,34, s(2.1,3.95,t))+high*21, near:.035,
    shadowAt:[0,10,z-28],shadowExt:54,aperture:lerp(7.1,1.45,fly)};
}
export function roomCam(t:number):Shot {
  if (t>=HOME) {
    const q=s(HOME-.2,16.48,t);
    return {p:[-.55-.48*q,2.04-.044*q,1.81-.31*q],l:[-.9-.065*q,1.87-.114*q,-.44],
      fov:34.5+.5*q,roll:-.055+.085*q,focus:2.26-.31*q,aperture:7.25,near:.006,shadowExt:4};
  }
  const exit=s(OUT,5.36,t), enter=s(10.35,IN,t), read=s(5.33,8.16,t), height=s(7.97,8.44,t);
  const open=exit*(1-enter), dx=.236*sin(t*.85);
  const p:V3=[open*(-.52+dx+.12*read),1.651+open*(.14-.16*read+.32*height),.48+open*(2.87-.22*read+.19*height)];
  const aim:V3=[open*(-.43+.04*read+.024*height),1.651+open*(-.15-.057*read+.68*height),.05];
  return {p,l:aim, fov:39-3.2*read+1.4*height-.32*kick(t)*open, roll:open*(.032*sin(t*1.1)-.014),
    focus:p[2]-.44*open,aperture:open*5.6,near:.009,shadowExt:5};
}
export function camera(t:number) { return interior(t)?townCam(t):roomCam(t); }

// Open the lens and pan slightly right for the phone's button rail. Both cameras
// keep their physical centres so the glass still resolves to the same view.
export function portrait(t:number,shot:Shot,town=interior(t)):Shot {
  const {p,l}=shot;
  const follow=(.024+.044*sin(t*3.25-.12))*(1-s(1.3,3.3,t));
  const book=s(3.8,5.42,t)*(1-s(10.36,IN,t));
  const title=s(7.94,8.55,t)*(1-s(10.41,IN,t));
  const sky=s(9.6,10.9,t)*(1-s(14.14,14.54,t));
  const pan=town?follow+.06*sky:.047*book-.009*title;
  const widen=town?9.55*sky:4.55*book+1.55*title;
  return {...shot,l:[l[0]+(p[2]-l[2])*pan,l[1],l[2]],fov:shot.fov+widen};
}

export function pip(t:number) {
  const sleep=s(14.61,15.51,t), lift=s(7.8,9.04,t)-s(10,10.97,t);
  const peek=s(4.05,5.45,t)-s(7.41,8.44,t);
  const pl:Placement={p:[-1.10,0,-1.15],yaw:.31-.26*s(13.74,15.04,t),scale:1.06};
  const pose=POSES.stand(t);
  pose.body=[.19+.095*peek+.03*sin(t*3.3),-.07,-.095-.085*peek-.02*sin(t*2.5)];
  const offer=s(4.4,5.61,t)-s(7.62,8.59,t);
  pose.head=[.07-.43*lift-.12*peek+.025*cos(t*3),.16+.12*peek-.75*offer,-.12+.21*peek+.026*sin(t*3)];
  pose.armL=[-1.68-.16*peek-.1*lift+.04*sin(3*t),-.28,.03];
  pose.armR=[-1.61-.17*peek-.06*sin(3*t)-.29*offer-.44*lift,.05-.14*offer,.16];

  // Fold both sleeves in until the knuckles meet on the book's top cover.
  const rest=POSES.stand(t), lean=.506+.009*sin(4*t);
  const wrist=-(PI/2+lean-(.795+.6625*cos(lean)-1.32)/.653);
  rest.body=[lean,-.05,0];
  rest.armR=rest.armL=[wrist,0,-.411];
  rest.head=[-.566+.017*cos(5*t),.12,.196+.019*sin(4*t)];
  const closed=t>14.89 || Math.abs(t-5.32)<.06 || Math.abs(t-7.22)<.052;
  return {pl,pose:lerpPose(pose,rest,sleep),face:closed?'blink' as const:lift>.35?'surprise' as const:peek>.35?'smile' as const:'open' as const,
    grounded:true, visible:!interior(t)};
}
export function bugAt(t:number):V3 {
  const c=townCam(t), d=3.07+2.15*t+.5*sin(t*2);
  const bob=sin(4.5*t+.35)*.088+.046*cos(t*2.9)-.042*(1-s(0,1,t));
  const x=c.p[0]+d*(.193*sin(t*3.25-.12)-.02);
  const y=c.p[1]+d*(bob+.065+.15*s(2.5,4,t));
  return [x,y,c.p[2]-d];
}
export function lastBug(t:number):V3 {
  const c=townCam(t), q=clamp((HOME-t)/.79), d=1.03+20*q**1.56;
  return [c.p[0]+d*((c.l[0]-c.p[0])/30+.16*sin(q*PI*2)),c.p[1]+d*((c.l[1]-c.p[1])/30-.263*q+.055*sin(q*PI*3)),c.p[2]-d];
}
export function roost(t:number,head:Pose):V3 {
  // The hood's crown is 9.79 skin pixels high. The feet extend 0.255 bug units.
  const tip=poseApply(head,[.32,9.79+.255*.176/head.s,1.94]);
  const c=roomCam(t), u=s(HOME,15.55,t);
  const p=vlerp(c.p,tip,.049+.951*u);
  p[0]+=sin(u*PI)*(.194-.19*u);
  p[1]+=(.019+.105*u*u)*sin(PI*u)-.019*(1-u);
  return p;
}

export function visit(t:number):V3 {
  const {pl,pose}=pip(t), palm=handPoint(pl,pose);
  palm[1]+=.206+.012*sin(t*6.1);palm[2]+=.02;
  const run=s(4.36,5.61,t), leave=s(7.46,8.41,t);
  const p=vlerp([.023,1.879,.462],palm,run);
  p[1]+=.27*sin(PI*run);p[2]+=.33*sin(PI*run);
  const up=vlerp(p,[.13,2.88,-.08],leave);
  up[0]-=.095*sin(leave*PI*2);up[2]+=.47*sin(leave*PI);
  return up;
}
