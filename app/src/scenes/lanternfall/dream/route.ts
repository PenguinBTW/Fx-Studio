// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { smooth as s, lerp, vlerp, poseApply, type V3 } from '../../../engine/voxel/core/math';
import { handPoint, partPoses, POSES, type Placement } from '../../../engine/voxel/core/rig';
import type { Shot } from '../../../engine/voxel/render/stage';
import { camera, pip, portrait } from '../timeline';

const { sin,cos,PI,abs }=Math;
const cut=(frame:number)=>(frame-.5)/60;
export const FERRY=cut(975), DIAL=cut(1600), PAGES=cut(2240), STAGE=cut(2880), SKY=cut(4160), END=cut(5370);
export const timeAt=(local:number,short:boolean)=>short && local>=16?local+52:local;
export const realm=(t:number,short:boolean)=>t<(short?SKY:FERRY)?'opening':t<DIAL?'pool':t<PAGES?'dial':
  t<STAGE?'pages':t<SKY?'stage':t<END?'sky':'home';
export const beat=(t:number)=>Math.pow(.5+.5*cos(t*PI*3),8);
export const boat=(t:number):V3=>[.94*sin(t*1.45),.48+.06*sin(4*t),-3.34*(t-FERRY)];
export const whale=(t:number):V3=>[1.8*sin((t-70)*.8),.57*sin((t-70)*1.83),0];
export const flight=(t:number)=>16*(t-SKY)-49*s(75.4,80.87,t)+11*s(82,85,t);
export const ballY=(t:number)=>9.4-3.1*s(61.8,65.21,t)-2.22*s(67.15,69.37,t)+.22*sin(t*4);
export const boatFloor=0;
export const deck=1.96;

export function actor(t:number,sceneTime=t):ReturnType<typeof pip> {
  const wave=sin(3*PI*t), step=sin(1.5*PI*t), bob=beat(t);
  const pl:Placement={p:[0,0,0],yaw:0}, pose=POSES.stand(t);
  let grounded=true,face:ReturnType<typeof pip>['face']='smile';
  pose.head=[-.12+.06*wave,.32*sin(2*t),.11*sin(3*t)];
  if(sceneTime<DIAL) {
    const [x,y,z]=boat(t), turn=s(23.32,24.39,t);
    pl.p=[x,y+boatFloor,z];pl.yaw=-.18+.21*sin(2*t)+3.5*turn;
    pose.body=[.06-.13*s(21.3,22.45,t),.01,.09*step];
    pose.armL=[-1.14-.85*s(18.35,19.05,t)+.24*wave,0,.28+.24*sin(t*3)];
    pose.armR=[-.42-.5*s(21.21,21.95,t),.1,.71+.33*step];
    pose.head=[-.26+.22*cos(t*2.1),.58*sin(2.05*t),.15*step];
    if(t>21.38)face='surprise';
  } else if(sceneTime<PAGES) {
    const lift=s(34.33,37.57,t),spin=s(30.28,32.25,t);
    pl.p=[-1.68*spin+1.49*lift,4.5*lift,.83+.68*lift];pl.yaw=.2+2.45*spin+3.65*lift;
    pose.head=[-.19-.7*spin+.66*lift,-.12+.25*step,.1*step];
    pose.body=[.055-.25*spin,0,.1*sin(3*t)];
    pose.armR=[-.44-.88*spin,0,.17+1.34*lift];pose.armL=[-1.24-1.3*spin,.1,.3+.42*step+.7*lift];
    pose.legR=[.56*lift,0,.4*lift];pose.legL=[-.42*lift,0,.22*lift];grounded=!lift;
    if(t>31)face='surprise';
  } else if(sceneTime<STAGE) {
    const brake=s(39.56,42.49,t),fall=s(46.33,48,t);
    pl.p=[.63*sin(2*t)*(1-brake),1.18+.39*sin(3*t)-1.04*brake+fall*.42,.42+.6*step*(1-brake)];
    pl.p[1]=lerp(pl.p[1],.23+.15*sin(3*t)+fall*.7,brake);
    pl.yaw=.34*sin(2*t)+2*PI*s(40.18,41.73,t);
    pose.tilt=[1.05*(1-brake),.31*step*(1-brake)];
    pose.head=[-.93*(1-brake)-.15,.17*sin(t*2),.14*sin(t*3)];
    pose.armR=[-.53,0,1.62+.28*step-.84*brake];
    pose.armL=[-.62,0,1.44-.29*step-.26*brake];
    pose.legL=[.54*step,0,.17];pose.legR=[-.41*step,0,.2];
    grounded=false;
  } else if(sceneTime<SKY) {
    const bounce=Math.max(0,Math.cos(3*PI*t+.64)),dance=s(52.42,53.73,t)*(1-s(63.3,64.88,t));
    const hug=s(49.79,51.07,t)*(1-s(52.61,53.7,t)),look=s(63.51,65.41,t);
    const land=1-s(48,48.48,t);
    const hop=dance*bounce*bounce*(.29+.37*s(61.15,61.39,t));
    pl.p=[.5*step*dance,hop+land*.91,.49+.15*dance*wave];
    grounded=pl.p[1]<.0001;
    pl.yaw=.26*step+.28*sin(t*2)+2*PI*s(56.08,57.18,t);
    pose.head=[-.09-look*.86-.31*s(58.66,59,t)*(1-s(61,61.33,t)),.19*step,.18*wave];
    pose.body=[.15*wave-.23*look,.15*step,.26*dance*step+.05*wave];
    pose.armR=[-.48-1.12*hug-dance*(1+step),.62*hug,.57+.63*wave*dance+.65*land];
    pose.armL=[-.72-.89*hug-dance*(1-step)-1.65*look,-.62*hug,.5-.48*wave*dance+.66*land];
    pose.legL=[hop*step,0,.5*hop];pose.legR=[-hop*step,0,.44*hop];
    if(hug>.88)face='blink';
    if(look>.4 || land>.7)face='surprise';
  } else {
    const [x,y,z]=whale(t),rise=s(79.8,82,t),send=s(82.1,83.51,t);
    pl.p=[x,y+deck,z+1];pl.yaw=-.23+.18*cos(t*2)+1.18*rise-.81*send;
    pose.head=[-.21-.59*send+.31*rise*(1-send),.27*sin(1.6*t)-.37*rise*(1-send),.11*sin(3*t)];
    pose.body=[-.1-.12*sin(t*1.2),0,.11*step];
    pose.armL=[-1.25+.14*rise-1.31*send,-.32*rise,1.09+.22*wave-.96*rise];
    pose.armR=[-1.11+.06*rise-1.36*send,.32*rise,1.09-.22*wave-.96*rise];
    if(t<70.31 || t>82.74 && t<84.08)face='surprise';
  }
  if(abs(sin(t*1.62+.4))<.064)face='blink';
  return {pl,pose,face,grounded,visible:true};
}

export function offering(t:number):V3 {
  const {pl,pose}=actor(t),a=handPoint(pl,pose),b=handPoint(pl,pose,'armL');
  const [x,y,z]=vlerp(a,b,.5),up=s(82.42,86.53,t);
  const reach=s(79.97,80.49,t)*(1-s(83.12,84.9,t));
  return [x+.36*reach+.72*up*sin(t*2),y+.39+up*5.87,z+.11+.79*up];
}
export function guide(t:number,sceneTime=t):V3 {
  const [x,y,z]=actor(t,sceneTime).pl.p;
  const around=s(48.4,50.6,t)*(1-s(52.51,53.62,t));
  const a=t*4.7;
  const pos:V3=[x+1.04+.36*cos(4*t),y+1.47+.39*sin(4.2*t),z+.44];
  if(sceneTime>=SKY){
    const [lx,ly,lz]=offering(t);
    return vlerp(pos,[lx+.42,ly+.23,lz],s(80.14,81.47,t)*(1-s(82.24,83.53,t)));
  }
  return vlerp(pos,[x+1.08*sin(a),y+1.54+.29*sin(a),z+.99*cos(a)],around);
}

function view(p:V3,l:V3,fov:number,roll=0,aperture=3):Shot {
  return {p,l,fov,roll,focus:Math.hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2]),aperture,near:.028,shadowExt:23};
}
export function dreamCam(t:number,tall:boolean):Shot {
  const lens=.35*beat(t), sway=.024*sin(t*2.14);
  if(t<DIAL) {
    const [x,,z]=boat(t), crane=s(17.7,19.9,t),push=s(21.01,22.54,t),gate=s(23.67,26.77,t);
    const d=5.72+1.42*crane-3.49*push;
    const look=s(23.66,24.87,t),pass=s(24.5,DIAL,t);
    return view([x*(1-look)+1.28*sin((t-17)*1.12)*(1-look),1.36+2.41*crane-1.61*push+1.91*look,
      lerp(z+d,-38.9,pass)], [x*(1-look),1.8+.55*crane-.44*push+2.1*look,lerp(z-1,-40,look)],
      40+4*crane-5*push+11*gate-lens,(sway+.076*sin(1.34*t))*(1-look));
  }
  if(t<PAGES) {
    const pop=s(DIAL,27.69,t),pull=s(30.39,32.35,t),turn=s(31.32,36.98,t),lift=s(34.5,37.65,t);
    const a=-.19+.32*pop+.58*turn, d=6.86+.45*pop+5.48*pull-6.65*lift;
    return view([d*sin(a),1.47+.6*pop+3.26*turn+1.38*lift,d*cos(a)+.4],
      [-.4*turn,2.32+1.72*pull+1.09*lift,.1-1.49*pull+2.5*lift],
      41+6*pull-9*lift,sway+.107*turn,2.2);
  }
  if(t<STAGE) {
    const enter=s(PAGES,39.5,t), brake=s(40.17,42.65,t),dive=s(46.66,48.18,t);
    return view([2.33*sin((t-37)*1.28)*(1-brake)+.38*sin(t),3.48-2.24*enter+1.08*brake+2.33*dive,
      8.2-3.03*enter+3.19*brake-5.8*dive],[0,2.21-.14*enter+.48*brake+.42*dive,-1.2*brake],
      46-6*enter+5*brake+10*dive,sway+.22*sin(t*1.7)*(1-brake)-.61*dive);
  }
  if(t<SKY) {
    const settle=s(48,49.88,t),lift=s(51.65,53.6,t),spin=s(56.27,58.55,t);
    const hop=s(58.45,59.44,t),step=s(60.84,61.91,t),rise=s(63.27,65.45,t),rush=s(67.44,69.44,t);
    const d=8.42-4.88*settle+3.72*lift+1.88*spin-1.94*hop-1.89*step+2.73*rise-6.32*rush;
    const a=(.38*sin(t*1.68)*(1-lift)+.081*sin(2*t)+.48*sin(PI*spin))*(1-rush);
    // Leave headroom for the fox, then Pip's three high jumps with the socks.
    const duet=s(59,59.44,t)*(1-rise);
    return view([d*sin(a),3.31-1.93*settle+.58*lift+.88*sin(PI*spin)-1.29*step+3.51*rush,d*cos(a)+.5],
      [0,1.55-.21*settle+1.03*lift-.74*hop-.89*step+3.15*rise+.2*rush+duet*(.32+.16*step),-.58*rise],
      43+3*spin-6*step+13*rise-11*rush-lens+2.8*duet,(sway-.1*wave(t))*(1-rush));
  }
  const [x,y]=whale(t),out=s(72.52,74.98,t),bank=s(74.66,79.7,t),close=s(78.99,80.85,t);
  const up=s(82.28,86.14,t),pull=s(84.77,89.55,t);
  const a=(.1*sin(t*1.12)+.93*sin(PI*bank))*(1-close)-.34*(1-up)*close;
  const d=(tall?7.75:6.68)+(tall?8.8:8.85)*out-(tall?12.13:11.92)*close+7.81*up+14.2*pull;
  const aimY=3.94-3.32*out+2.7*close+2.46*up-2.55*pull;
  return view([x+d*sin(a),y+3.25-4.12*out+4.22*close+4.98*up+6.39*pull,1.6+d*cos(a)],
    [x+(tall?.12:0)+.36*close*(1-up),y+aimY,1.29+1.68*out-1.62*close],41+6*out-8*close+10*pull+(tall?3:0)-lens,
    sway+.145*sin(2*PI*bank)-.062*up,2.3);
}
function wave(t:number) {return sin(3*PI*t)*.21+sin(t*2.46)*.45;}

export function homeCam(t:number,tall:boolean):Shot {
  const u=s(89.48,92.36,t);
  return view([-.97+.7*u,2.02+.14*u,1.56+1.88*u],[-1.02+.45*u,1.94-.31*u,-.46+.59*u],
    35+5*u+(tall?4:0),-.064+.09*u,5.2);
}
export function shotAt(t:number,short:boolean,tall:boolean):Shot {
  const id=realm(t,short);
  if(id==='home')return homeCam(t,tall);
  if(id!=='opening')return dreamCam(t,tall);
  const local=t>60?t-52:t;
  const c=tall?portrait(local,camera(local)):camera(local);
  const zoom=s(short?16.55:15.65,short?SKY-52:FERRY,local);
  if(!zoom)return c;
  const a=pip(local),star=poseApply(partPoses(a.pl,a.pose).head,[0,7.95,5.15]);
  return {...c,p:vlerp(c.p,star,.928*zoom),l:vlerp(c.l,star,zoom),focus:2.22-2.06*zoom,aperture:3.8*(1-zoom)};
}
