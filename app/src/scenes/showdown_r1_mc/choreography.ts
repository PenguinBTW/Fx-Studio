// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { smooth as s, vlerp, type V3 } from '../../engine/voxel/core/math';
import { lerpPose, POSES, type Placement } from '../../engine/voxel/core/rig';
import { spline } from '../../engine/voxel/core/cine';
import type { Shot } from '../../engine/voxel/render/stage';

const {sin,cos,PI,exp} = Math;
export const pulse=(t:number)=>exp(-10*(t%.5));
export const seaGate:V3=[0,2.05,0], airGate:V3=[0,5,-6];
export const act=(t:number)=>t<6||t>=22?0:t<12?1:2;
export const flight=(t:number):V3=>[1.8*sin((t-12)*1.33), 5+.88*sin((t-12)*2.1)+1.3*sin((t-12)*.85), (t-12)*10-50];
export function camera(i:number,t:number):Shot {
  if(i===0){
    const close=1-s(.18,2.28,t)+s(25.7,27.91,t);
    const through=s(4.27,6.15,t)*(1-s(21.88,24.03,t));
    const rock=(1-through)*sin((t-3.7)*1.1);
    const p=vlerp(vlerp([1.52*rock,2.38+.41*rock,9.36+.25*rock],
      [-.32+.44*rock,1.8+.19*rock,4.55+.21*rock],close),[0,2.05,.87],through);
    const l=vlerp(vlerp([-.23,2.27,0],[-.86,1.45,1.9],close),seaGate,through);
    return {p,l,fov:39-6*close+4*through,roll:.036*rock-.12*sin(through*PI),aperture:close*1.2+.36*(1-through),
      shadowAt:[0,2,1],shadowExt:13,near:.04};
  }
  if(i===1){
    const u=s(5.45,8.28,t), lift=s(9.51,11.42,t), dive=s(11.55,12.15,t);
    const p=vlerp(vlerp([2.85*cos(t*1.17),4.16+u*1.39,8+u*9],[0,5,1],lift),[0,5,-4.98],dive);
    const l=vlerp([-.22*cos(t*2),3.32+u*2.04,1+u*4],airGate,lift);
    return {p,l,fov:40+u*4-7*lift+3*dive,roll:.08*sin(t*2)*(1-lift)-.14*sin(lift*PI),aperture:.42*(1-lift),
      shadowAt:[0,3,0],shadowExt:25};
  }
  const c=flight(t), wide=s(11.91,13.34,t), follow=s(13.02,14.78,t)-s(14.78,16.16,t);
  const side=s(17.75,19.82,t)-s(19.82,22.24,t);
  const angle=.22+follow*1.26-side*1.53+.11*sin(t*1.61);
  const d=8+wide*9-6*side+1.12*sin(t*2.52)-.24*exp(-((sin(2*PI*t)*1.62)**2));
  const y=3.66+wide*1.33+follow*2.72-3.44*s(15.22,16.2,t)+3.8*side;
  const anticipation=1-s(11.57,12.04,t)+s(22.05,23.27,t)*2.7;
  return {p:[c[0]+d*sin(angle),c[1]+y+7*anticipation,c[2]+d*cos(angle)],l:[c[0],c[1]+1.7+1.26*(1-wide)+.76*s(15.3,16,t)+7*anticipation,c[2]],
    fov:34+wide*9-6*side,roll:.13*sin(2*t)-.065*follow,shadowAt:c,shadowExt:32,aperture:.68};
}

export function keeper(i:number,t:number){
  const pl:Placement={p:[-1.54,0,1.73],yaw:.61};
  let pose=POSES.stand(t);
  if(i===0){
    const look=s(.43,1.16,t)-s(2,3.31,t)+s(25.32,26.55,t);
    const reach=s(.62,1.46,t)-s(2.3,3.27,t)+s(24.73,26.61,t);
    const turn=s(2.9,4.83,t)-s(23.46,25.47,t);
    pl.yaw=.55+.29*look+1.57*turn;
    pose.body=[.04+.11*reach,0,-.08*reach];
    pose.head=[.065*look+.047*sin(5*t)-.31*turn,.24*look-.27*(1-look)+.45*turn-.79*s(26.79,27.66,t),.15*reach];
    pose.armL=[-.13-1.45*reach-1.05*turn,0,.16+.14*reach];
    pose.armR=[-.09-1.26*reach,.16,.12];
  } else if(i===1){
    const u=s(5.51,9.83,t), exit=s(9.43,11.03,t);
    pl.p=[-1.68+.21*sin(t*3)-6*exit-9*(1-s(5.26,6.27,t)),2.79+.42*sin(t*2.4)+1.35*exit,1+6*u];
    pl.yaw=.49+.39*cos(t*2)-1.76*exit;
    pose=lerpPose(POSES.fall(t),POSES.fly(t),.74+.22*sin(t*3));
    pose.legL[0]=.31*sin(t*7); pose.legR[0]=-.31*sin(t*7);
    pose.armL=[-1.8+.96*sin(5*t),.23,1.15]; pose.head=[-1.01,.17,-.14];
  } else {
    const c=flight(t);
    pl.p=[c[0],c[1]+1.75,c[2]+.3]; pl.yaw=.28*sin(t*2);
    pose=lerpPose(POSES.stand(t),POSES.wave(t),s(19.45,20.24,t)*(1-s(21.65,22.56,t)));
    const cheer=s(11.93,12.58,t)-s(13.38,14.44,t)+s(15.62,16.17,t)-s(17.51,18.33,t);
    pose.body=[.16+.11*cos(t*3)-.23*cheer,0,.18*sin(t*2)];
    pose.armR[2]+=1.06*cheer+.19; pose.armL[2]+=1.2*cheer+.36;
    pose.armL[0]=-1.15*cheer; pose.armR[0]-=1.4*cheer;
    pose.head=[-.12+sin(t*4)*.1,.42*sin(t*1.6),.11*sin(t*3)];
  }
  return {pl,pose,grounded:i===0};
}

export function carp(i:number,t:number){
  if(i===0){
    const u=s(2.2,4.95,t)-s(23.79,26.67,t);
    const p=spline([[-.52,1.53,2.18],[.27,1.99,2.33],[1.07,2.68,1.72],[.11,2.22,.61],[0,2.05,-1]],u);
    p[1]+=.089*sin(5*t)-.19*s(26.38,27.57,t);
    p[0]+=.18*s(26.57,27.55,t);
    return {p,yaw:-1.2+5.05*u,roll:.11*sin(t*4),pitch:.18*sin(t*3),scale:.253*(1-.64*u)};
  }
  if(i===1){
    const u=s(5.48,9.88,t), exit=s(9.45,10.78,t);
    const arrive=s(4.24,5.51,t);
    return {p:vlerp([0,3.37,-6],[1.26+.39*sin(t*2.47)+7*exit,3.2+.46*cos(t*2.21)+1.65*exit,1.65+u*4.9],arrive),
      yaw:.57*cos(t*1.73)+1.55*exit,roll:.1*sin(t*3),pitch:.15*cos(t*2),scale:.82*arrive};
  }
  return {p:flight(t),yaw:0,roll:0,pitch:0,scale:2};
}

export const words=[
  {text:'DIVE',i:0,a:2,b:4.24,w:2.66,pos:(_:number):V3=>[0,4.34,.32]},
  {text:'RISE',i:1,a:8,b:9.76,w:5.62,pos:(_:number):V3=>[0,7.82,3]},
  {text:'SOAR',i:2,a:16,b:17.82,w:7,pos:(t:number):V3=>{const [x,y,z]=flight(t);return [x,y+6.07,z-.7];}},
  {text:'HOME',i:0,a:24,b:25.87,w:2.92,pos:(_:number):V3=>[0,4.34,.32]},
];
