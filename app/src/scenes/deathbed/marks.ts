// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import type { Shot } from '../../engine/voxel/render/stage';
import type { Placement, Pose } from '../../engine/voxel/core/rig';
import { handPoint, POSES, lerpPose } from '../../engine/voxel/core/rig';
import { plant, stride } from '../../engine/voxel/core/performance';
import { type V3, smooth, lerp, vlerp, clamp, dist } from '../../engine/voxel/core/math';

export type Place = 'water'|'hill'|'desk'|'paper'|'lane'|'crossing'|'prints';
export type Cover = 'ripple'|'paper'|'petal'|'cream'|'leaf'|'print'|'sun'|'ink'|'surface'|'binding'|'model';
export type Mark = {pl:Placement;pose:Pose;smile?:boolean;eyes?:boolean;ghost?:boolean;lift:number};
export interface Slate {
  set:Place;
  lens:Shot;
  time:number;
  cast:[Mark?,Mark?];
  bud?:{p:V3;inWater?:boolean;size?:number;turn?:number;crossing?:boolean};
  hit?:V3;
  build?:number;
  landing?:boolean;
  fold?:number;
  mini?:number;
  season?:number;
  sun?:number;
  pad?:number;
  switch?:number;
  bridge?:number;
  slide?:number;
  reflectedLine?:boolean;
  stroke?:number;
  table?:number;
  unfinished?:boolean;
}
export type Beat={at:number;take:(time:number)=>Slate;cover?:Cover;width?:number};
export const {sin,cos,PI}=Math;
export const S=smooth, L=lerp, V=vlerp;
export const windowed=(t:number,a:number,b:number,c:number,d:number)=>S(a,b,t)*(1-S(c,d,t));
export const bump=(t:number,a:number,b:number)=>Math.sin(PI*clamp((t-a)/(b-a)))**2;
export function lens(p:V3,l:V3,fov=43,roll=0,aperture=.67):Shot{
  return {p,l,fov,roll,aperture,focus:dist(p,l),shadowExt:17,near:.045,far:1800};
}
export function actor(t:number,x:number,y:number,z:number,yaw:number,distance=0,walk=0,side=1){
  const pose=stride(distance,walk,side>0?1.04:1.13,t);
  pose.head[1]+=.045*sin(t*3+side);
  pose.head[2]=side*.023*cos(t*2);
  return {pl:{p:[x,y,z],yaw},pose,lift:0} as Mark;
}
export function crouch(m:Mark,k:number) {
  m.pose.legL[0]-=.83*k; m.pose.legR[0]-=.83*k;
  m.pose.body[0]+=.49*k; m.pose.head[0]-=.35*k;
  m.pose.armR[0]+=.14*k;m.pose.armL[0]+=.14*k;
  plant(m.pose);
}
export function sit(m:Mark,k:number,t:number) {
  m.pose=plant(lerpPose(m.pose,POSES.sit(t),k));
}
export function jump(m:Mark,height:number) {
  m.pl.p[1]+=height;
  m.lift=height;
}
export function hand(m:Mark,left=false):V3 {
  const p=handPoint(m.pl,m.pose,left?'armL':'armR');
  return [p[0],p[1]+.14,p[2]+.09];
}
export function cut(list:Beat[],t:number) {
  let i=0;
  while(i+1<list.length && t>=list[i+1].at-(list[i+1].width??.7)*.5)i++;
  const current=list[i],width=current.width??.7;
  const k=i?clamp((t-current.at)/width+.5):1;
  return {next:current.take(t),prev:k<1?list[i-1].take(t):null,k,mode:current.cover??'paper'};
}
