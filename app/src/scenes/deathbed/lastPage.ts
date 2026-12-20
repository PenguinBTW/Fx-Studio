// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { nodPair } from '../../engine/voxel/core/performance';
import { actor, bump, cos, crouch, hand, lens, PI, S, sin, V, windowed, type Beat, type Slate } from './marks';
import { reader } from './firstLight';

// Repeat the west-bank mark from the first verse. This time the switch
// doesn't move on her signal. Leave a whole beat for the empty space.
function waiting(t:number):Slate {
  const u=t-106.67,approach=S(-.73,2.24,u),look=windowed(u,1.03,2.07,4.59,6.12);
  const x=-3.24+1.86*approach;
  const girl=actor(t,x,.27,.31,1.22-2.04*look,x,1-S(1.35,2.29,u));
  girl.pose.head[1]-=.34+.62*look;
  girl.pose.head[0]+=.21+.26*S(4.09,6.19,u);
  crouch(girl,nodPair(u,2.86,.451));
  const k=S(-.39,3.3,u),dip=S(3.29,7.12,u);
  const p=V(V([.42,2.95,4.38],[-1.92,1.07,6.27],k),[-.49,2.49,4.5],dip);
  const l=V([-1.48,1.45,0],[-1.26,1.26,0],dip);
  return {time:t,set:'crossing',cast:[girl],lens:lens(p,l,47,.02*cos(1.39*u),.43),
    sun:1.89-.33*approach,bridge:0};
}

function plate(t:number):Slate {
  const u=t-113.3,place=S(1.04,1.85,u),step=S(2.04,2.8,u),go=S(2.84,6.11,u);
  const x=-1.87+.47*step+3.66*go;
  const girl=actor(t,x,.27+.041*step*(1-S(.01,.26,go)),.23,.66+.62*step,x,
    .52*bump(u,1.96,2.91)+windowed(u,2.68,3.41,5.12,6.19));
  girl.pose.head[0]+=.73*(1-step)+.13*step;
  girl.pose.head[1]-=.47*step;
  girl.pose.armL[0]=-.23-.82*windowed(u,.03,.83,1.82,2.36);
  crouch(girl,.96*bump(u,-.17,2.29));
  const pad=place,bridge=S(2.56,3.12,u);
  const k=S(.02,3.46,u),up=S(2.17,6.58,u);
  const p=V(V([-.16,1.62,3.88],[-.86,1.05,5.07],k),[3.99,2.27,6.81],up);
  const l=V([-1.02,1.29,.1],[1.46,1.55,.12],up);
  const light=S(2.19,6.53,u);
  return {time:t,set:'crossing',cast:[girl],pad,bridge,sun:1.6-.75*light,hit:[0,1.17,u-2.91],
    lens:lens(p,l,49-.48*sin(u*1.9),.023*sin(1.62*u),.34)};
}

function reply(t:number):Slate {
  const u=t-119.88,turn=S(.23,1.53,u),toward=S(2.18,5.18,u);
  const girl=actor(t,2.26,.27,.23,1.28-2.04*turn);
  const boy=actor(t,-.26,.27,-.06,.79,0,0,-1);
  boy.ghost=true;boy.smile=true;
  girl.pose.head[1]-=.36-.32*turn;
  girl.pose.head[0]=.13+.46*turn;
  crouch(girl,nodPair(u,1.02,.43));
  crouch(boy,nodPair(u,2.57,.43));
  girl.smile=u>3.14;
  const handover=S(3.51,5.35,u);
  girl.pose.armR[0]=-.12-1.31*windowed(u,4.11,5.28,6.64,7.77);
  boy.pose.armL[0]=-.74-1.4*bump(u,2.97,4.51);
  const a=hand(boy,true),b=hand(girl);
  const bud=V([a[0],-a[1],a[2]],b,handover);
  bud[1]+=1.13*sin(handover*PI);bud[2]+=1.61*sin(handover*PI);
  const under=bud[1]<0;bud[1]=Math.abs(bud[1]);
  const end=S(5.09,7.65,u);
  const p=V(V([3.92,2.34,6.84],[.7,1.06,7.91],S(-.48,2.11,u)),[2.02,2.2,3.48],end);
  p[0]-=.46*sin(u*1.07);
  const l=V([1.28,.28-.13*toward,0],[1.53,1.44,.62],end);
  return {time:t,set:'crossing',cast:[girl,boy],pad:1,bridge:1,sun:.87-.43*toward,
    lens:lens(p,l,46.68+.45*cos(u),.021*sin(u),.32),
    bud:{p:bud,inWater:under,turn:-.14+2*PI*handover,size:1.1+.25*sin(handover*PI)},hit:[.96,1.47,u-4.13]};
}

function finished(t:number):Slate {
  const u=t-126.7,draw=S(1.41,3.07,u),back=S(2.37,7.34,u);
  const a=reader(t);
  a.pose.head[1]=-.18+.4*S(3.68,6.08,u);
  a.pose.head[0]+=.17-.32*back;
  a.smile=u>4.97;
  const p=V(V([-.43,2.29,2.43],[.038,2.05,2.04],draw),[1.33,3.36,6.03],back);
  const l=V(V([-.28,1.14,1.49],[-.04,1.12,1.51],draw),[-.1,1.79,.09],back);
  return {time:t,set:'desk',cast:[a],stroke:draw,slide:1,sun:.38+.44*back,
    lens:lens(p,l,38+6*back,.046*cos(u*.81),.34)};
}

export const lastPage:Beat[]=[
  {at:106.67,take:waiting,cover:'paper',width:.82},
  {at:113.3,take:plate,cover:'ripple',width:.76},
  {at:119.88,take:reply,cover:'sun',width:1.08},
  {at:126.7,take:finished,cover:'petal',width:.98},
];
