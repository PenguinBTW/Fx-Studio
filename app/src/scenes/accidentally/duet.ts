// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { lerpPose, POSES, type Placement, type Pose } from '../../engine/voxel/core/rig';
import { smooth as s } from '../../engine/voxel/core/math';
import { abs, beat, card, centre, cos, fruit, kick, lastTouch, PI, place, radius, sin, tau, windowed } from './clock';

export function act(t:number,i:number,tall=false) {
  const id=place(t),nell=i===1,u=t+(nell?0:-.145),b=beat(u),bounce=kick(u),wave=sin(b*PI),v=cos(b*PI);
  const [cx,cy,cz]=centre(t);
  let d=tall?.665:.804,x=0,y=0,z=0,yaw=-.31*i,pose=POSES.stand(t),
    gaze=-.24*i,lean=0,dip=.08,shy=false,laugh=false,shock=false;
  const inside=(p:Pose,rx:number,ry:number,rz:number)=>{p[nell?'armR':'armL']=[rx,-i*ry,rz];};
  const outside=(p:Pose,rx:number,ry:number,rz:number)=>{p[nell?'armL':'armR']=[rx,i*ry,rz];};
  const anchor=windowed(t,14.14,15.46,16.33,16.98),close=lastTouch(t);
  if(id==='cafe'){
    const first=t<30,final=t>180,a=final?s(181.34+(nell?.67:0),183.48+(nell?.39:0),t):anchor,
      ask=windowed(u,17.55,18.52,19.61,20.39),answer=windowed(u,20.3,21.1,21.93,22.48);
    d=(tall?.65:.755)-a*(final?(tall?.047:.146):.031);
    const reacts=windowed(t,80.63,81.71,83.16,84.12);
    const shrug=nell?ask:answer+reacts;
    z=-.145*shrug;
    inside(pose,-.21-(final?1.46:1.28)*a-.68*shrug,.04-(final?.23:.09)*a,.068+.29*shrug);
    outside(pose,-.19-1.04*shrug,.05,.12+.88*shrug+.055*wave);
    pose.body[0]=.04+.154*a+.066*bounce;
    pose.body[2]=i*(.03+.082*shrug+.018*close);
    gaze=i*(-.25+.38*anchor-.4*answer-.27*close);
    dip=first?-.41+.63*s(11.77,15.42,t)-.24*s(16.32,17.12,t)-.13*answer:
      final?.28-.34*a+.09*s(184.64,186.2,t):.24-.53*s(83,85.6,t);
    lean=i*(.17*ask-.16*answer+.097*close);
    if(final){
      const pick=nell?182.48:182.01;
      const reach=s(pick-.75,pick,t),lift=windowed(t,pick,183.38,183.62,184.55);
      inside(pose,-.21-1.49*reach-.11*lift,.04-.525*reach,.068);
      const glance=s(181.65,183.02,t),rest=s(183.38,184.22,t);
      gaze=i*(-.05-.57*glance+.31*rest);
      dip=.17-.27*glance+.13*rest;
      lean=i*(.12*glance+.084*rest);
    }
    shock=(first&&t>15.63&&t<17.1)||(!first&&!final&&t>84.22)||(!nell&&answer>.58);
    laugh=final&&t>183.67||nell&&reacts>.35;
    shy=!nell&&((t>17&&t<19.75)||(final&&t<182.11));
  } else if(id==='rail'||id==='fair'){
    d=.606;
    const fall=id==='rail',up=fall?windowed(u,22.34,23.29,27.12,27.66):windowed(u,166.45,168,171.8,173.8);
    pose=lerpPose(POSES.ride(u),POSES.cheer(u),up*(nell?1:.78));
    pose.legL[0]=pose.legR[0]=-1.42;
    pose.hip=-.63;pose.armR[0]-=.16;pose.armL[0]-=.16;
    yaw=-.18*i;dip=-.25*up+.13*wave;gaze=-.19*i+.21*sin(t*3.42);
    lean=.17*sin(4.5*t);shock=fall&&(!nell||t>30);laugh=nell||!fall&&t>166;
    if(!fall){
      const q=s(173.66,176.65,t);d-=q*.137;inside(pose,-.33-.67*q,.1,.17+.048*q);
      gaze-=i*q*.37;lean+=.18*i*q;
    }
  } else if(id==='hill'){
    const a=fruit(t),f=beat(t)*.91+(nell?.26:0),j=sin(f*tau);
    d=.61+.081*a;x=.19*sin(t*2.3+i);yaw=-.18*i-.3*sin(t*1.69);
    pose=lerpPose(POSES.run(f,.89),POSES.dance(b/2),a);
    pose.body[0]-=.14;lean=-.28*sin(3.68*t+i*.52);dip=.16*sin(u*4.46)-.1;
    if(t>73.1)pose=lerpPose(pose,POSES.cheer(t),windowed(t,73.29,74.45,76.49,77.51));
    // Carry the stance foot over the curved surface as the scoop grows.
    const r=radius(t),dx=abs(d*i+x)-.125;
    const step=Math.max(...[pose.legL,pose.legR].map(([pitch])=>.75*cos(pitch)+.125*abs(sin(pitch))));
    y=Math.sqrt(r*r-dx*dx)-r+step-.75-pose.hip+.036+.076*j*j;
    shock=t<63.24&&!nell||t>72&&t<74.28;laugh=t>64.25&&!shock;
  } else if(id==='up'){
    const a=s(107.5,109.09,t);
    pose=lerpPose(POSES.land(windowed(u,106.95,107.57,107.57,107.99)),POSES.leap(.91),a);
    y=a*(.24+.235*sin(u*4.91));
    outside(pose,-.73-2.23*a+.15*v,.1,.27);
    inside(pose,-.53,.1,.31);d=.637+.076*sin(t*2.4);lean=i*.14*ripple(u);
    yaw+=.41*sin(u*2.4);dip=-.19+.16*wave;laugh=t>111;shock=t<109.9;
  } else if(id==='ink'){
    pose=POSES.point(t);d=1.16-.59*s(87,91.1,t);yaw=-.63*i;
    inside(pose,-1.41,.22,.16);outside(pose,.28,.01,.22);
    dip=-.11;lean=.19*i;shock=true;
  } else {
    const soda=id==='soda',loft=id==='loft',cards=id==='cards',j=card(t);
    const whisper=windowed(t,94.62,98.25,99.79,101.41),lift=windowed(t,51.76,53.24,56.95,58.4);
    const twirl=soda?s(36.52,38.08,t):id==='dance'?s(44.36,45.85,t)+s(49.54,50.76,t):0;
    const swing=.81*wave,heave=.55-.55*v;
    d-=.107*cos(PI*beat(t))+.12*lift;
    yaw=-.23*i+.36*wave+tau*twirl*i;
    pose=POSES.dance(b*.5);
    pose.body[2]=-.11*wave;pose.hip=.035*bounce;
    pose.legR[0]=.53*wave;pose.legL[0]=-.53*wave;
    y=.092*abs(wave)+.43*lift*abs(v);
    outside(pose,-1.3-swing,.15,.39+heave);inside(pose,-.6+swing,.025,.22);
    if(loft||soda){
      const point=windowed(t,33.66,34.62,35.91,36.72),settle=s(101.47,103.35,t);
      const still=loft?Math.max(whisper,settle):point;
      pose=lerpPose(pose,POSES.stand(t),still);
      d=d*(1-still)+(.5+.126*point)*still;y*=1-still;
      inside(pose,-1.15-.58*point,.03,.09);
      yaw=yaw*(1-whisper)-i*whisper*.65;
      dip=-.31*point+.06-.08*whisper;lean=i*(.28*whisper+.16*settle);
      shy=!nell&&whisper>.58;shock=soda&&t<34;
    }
    if(cards){
      const which=nell?j:(j+1)%8;
      const acts=[POSES.wave(u),POSES.dance(.5*b),POSES.holdUp(t),POSES.cheer(u),
        POSES.fall(u),POSES.leap(.8),POSES.dance(b/2+.4),POSES.holdHand(u,-i)];
      pose=acts[which];d=.743;y=.105*abs(wave)+(j===4?.3+.155*sin(u*4):0);
      yaw=-.26*i+.28*v;lean=.155*wave;shock=j===3||j===4;
    }
    gaze=-.21*i+.24*sin(u*3.7);laugh=!shock&&!shy&&(nell||t>46.91)&&cos(u*1.9)>-.5;
  }
  const blinks=abs(sin(u*1.52+.41))<.072||t>184.31&&t<185.18;
  pose.head[0]+=dip+.041*wave;pose.head[1]+=gaze;pose.head[2]+=lean+.05*v;
  const pl:Placement={p:[cx+i*d+x,cy+y,cz+z],yaw,scale:nell?.974:1};
  return {pl,pose,gaze,shock,laugh,shy,blink:blinks,visible:id!=='port'&&id!=='ink',
    grounded:['cafe','dance','cards','disc','loft','soda'].includes(id)&&y<.07};
}
const ripple=(u:number)=>sin(u*3.17);
