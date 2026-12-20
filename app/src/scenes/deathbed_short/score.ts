// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { nodPair } from '../../engine/voxel/core/performance';
import { actor, bump, cos, crouch, hand, jump, lens, L, S, sin, sit, V, windowed, type Beat, type Slate } from '../deathbed/marks';

export const period=80/3;
export function reflection(t:number):Slate {
  const u=t>12?t-period:t;
  // The end and beginning are samples of one unbroken take.
  const go=S(-1.54,-.43,u)*(1-S(.39,1.33,u));
  const v=Math.max(-2,Math.min(1.8,u));
  const d=2.58*(v<0?v+.25*v*v:v-v*v/3.6);
  const launch=bump(u,-.36,.45);
  const girl=actor(u,d+.48,.27,.13,L(-.48,1.29,go),d+.49,go);
  const boy=actor(u,d-1.04,.27,-.04,1.07,d-.43,go,-1);
  boy.ghost=true;
  girl.pose.head[1]-=go*.69;
  boy.pose.head[1]-=.39;
  girl.pose.head[0]+=.39*(1-go)-.42*bump(u,2.42,3.21);
  jump(girl,.32*launch);
  jump(boy,.29*bump(u,-.24,.62));
  const answer=nodPair(u,-2.28,.36);
  crouch(boy,nodPair(u,-3.07,.355)); crouch(girl,answer);
  boy.smile=true;girl.smile=answer>.11||u>2.68;
  const cast=windowed(u,1.08,1.68,1.92,2.44),reach=windowed(u,2.2,2.71,3.26,4.2)+windowed(u,-6,-5,-3.85,-3.33);
  boy.pose.armL[0]=L(boy.pose.armL[0],-1.65,cast);
  girl.pose.armR[0]=L(girl.pose.armR[0],-1.27,reach);
  const a=hand(boy,true),b=hand(girl),fromRiver=S(1.62,2.93,u)+1-S(-4.18,-3.24,u);
  const flower=V([a[0],-a[1],a[2]],b,fromRiver);
  flower[1]+=(u>0?.92:.24)*sin(fromRiver*Math.PI);
  flower[2]+=1.19*sin(fromRiver*Math.PI);
  const mirrored=flower[1]<0;
  flower[1]=Math.abs(flower[1]);
  const dive=S(3.64,5.48,u);
  const p=V([d+1.98+.57*sin(1.8*u),1.08+.18*sin(1.55*u+.4),6.59-.36*bump(u,1.54,3.89)],[d-.5,1.87,2.95],dive);
  const gaze=V([d+.04,-.13+.093*bump(u,1.75,3.5),0],[d-.58,0,1.48],dive);
  return {set:'water',cast:[girl,boy],time:u,lens:lens(p,gaze,70.5-.7*bump(u,1.94,3.48),.028*sin(u*2),.48),
    hit:[d+.09,1.34,u>0?u-2.04:u+3.65],
    bud:{p:flower,inWater:mirrored,size:1.03+.28*sin(fromRiver*Math.PI),turn:-.18+fromRiver*Math.PI*2}};
}
function tiny(t:number):Slate {
  const u=t-13.19,k=S(-.28,2.29,u),coffee=S(2.06,5.47,u);
  const girl=actor(u,.04,0,-1.42,-.42+.72*coffee);
  girl.pl.scale=1.43;girl.pose.head[0]=.36+.11*sin(2.77*u);
  girl.pose.head[1]=-.21+.54*S(1.64,2.81,u);
  girl.pose.armL[0]=-.34-1.06*S(1.76,3.61,u);
  const p=V(V([-.26,2.95,3.59],[.87,2.73,4.15],k),[1.03,2.29,1.09],coffee);
  const gaze=V(V([-.99,1.76,.46],[-.23,2.09,-.36],k),[.76,1.57,.52],coffee);
  return {set:'desk',cast:[girl],time:t,lens:lens(p,gaze,57+.82*sin(u*3),.037*sin(u*1.72),.79),sun:.82};
}
function fall(t:number):Slate {
  const u=t-4.91,k=S(-.38,1.68,u),h=5.7*(1-k),stop=S(3.08,4.3,u),seat=S(3.61,4.21,u);
  const v=Math.min(4.18,u),d=1.35+v*2.57-v*v*.304;
  const a=actor(u,.65-.12*stop,0,d,-.09-.43*stop,d,1-stop),b=actor(u,-.65+.12*stop,0,d-.08,.11+.35*stop,d+.41,1-stop,-1);
  for(const m of [a,b]){
    jump(m,h);
    m.pose.armL[0]=L(-2.42,m.pose.armL[0],k);
    m.pose.armR[0]=L(-2.35,m.pose.armR[0],k);
    m.pose.armL[2]=m.pose.armR[2]=.64*(1-k)+.09;
    crouch(m,bump(u,1.6,2.01)*.88);
    sit(m,seat,u);m.smile=true;
    m.pose.head[1]+=(m===a?-1:1)*.46*bump(u,1.8,3.62);
  }
  const back=S(4.1,7.94,u),fold=S(5.09,7.92,u);
  const theta=.43*sin(u*1.41)*(1-back)+back*(.76+.16*(u-7));
  const r=5.74+112*back;
  const p=V([r*sin(theta),1.66+h+.27*cos(u*3),d+r*cos(theta)],
    [r*sin(theta),52-4*fold,r*cos(theta)],back);
  const look=V([.09,h+1.25-.4*seat,d],[0,1-11*fold,0],back);
  return {set:'hill',cast:[a,b],time:t,build:u-.12,fold,
    lens:{...lens(p,look,61+.96*sin(u*2),.082*cos(u*1.89)*(1-back),.43),shadowExt:17+40*back},
    sun:.12+.69*back};
}
function ink(t:number):Slate {
  const u=t-18.42,k=S(-.44,2.67,u),fly=S(2.29,3.93,u);
  const p=V(V([-.38,6.2,6.93],[2.44,2.47,9.52],k),[.15,.78,4.95],fly);
  return {set:'paper',cast:[],time:u,stroke:S(-1.02,2.91,u),
    lens:lens(p,[0,1.78-fly,1.98*fly],65,.068*sin(u*1.8),.28)};
}
export const shortBeats:Beat[]=[
  {at:0,take:reflection},{at:4.91,take:fall,cover:'ripple',width:1.04},
  {at:13.19,take:tiny,cover:'print',width:.76},
  {at:18.42,take:ink,cover:'cream',width:.76},
  {at:21.92,take:reflection,cover:'ink',width:.92},
];
