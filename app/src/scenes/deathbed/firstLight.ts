// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { nodPair } from '../../engine/voxel/core/performance';
import { actor, bump, cos, crouch, jump, lens, L, S, sin, V, windowed, type Beat, type Slate } from './marks';

export function reader(t:number) {
  const m=actor(t,.17,0,-1.37,.15*cos(t*1.13));
  m.pl.scale=1.44;
  m.pose.head[0]=.36+.071*sin(t*1.83);
  m.pose.armL[0]=-.91-.14*sin(t*1.88);
  m.pose.armR[0]=-.91+.13*cos(t*2.46);
  return m;
}

function waking(t:number):Slate {
  const k=S(-.46,3.22,t),dive=S(2.77,5.97,t);
  const girl=reader(t);
  girl.pose.head[1]=-.26+.45*k;
  const p=V(V([1.19,2.27,1.17],[.48,2.5,2.49],k),[.78,1.955,.863],dive);
  const gaze=V(V([.625,1.69,.57],[.5,1.97,-.19],k),[.76,1.646,.53],dive);
  return {time:t,set:'desk',cast:[girl],mini:.86+.14*k,sun:.56+.26*k,
    lens:lens(p,gaze,39+3.8*k,.064*sin(t*1.4+.41),.25)};
}

function inside(t:number):Slate {
  const u=t-5.44,open=S(-.6,2.48,u),dive=S(2.8,7.23,u);
  const angle=.95-.81*open-.083*dive;
  const distance=83-19*open-56*dive;
  const p=V([sin(angle)*distance,51-24*open,cos(angle)*distance],[.31,1.16,10.12],dive);
  const aim=V([0,-8+7*open,0],[0,1.37,4.6],dive);
  const z=1+4.12*dive;
  const girl=actor(t,.69,0,z,-.12,z,1),boy=actor(t,-.72,0,z-1.03,.12,z-1,1,-1);
  girl.pose.head[1]-=.52*S(5,6.3,u);
  return {time:t,set:'hill',cast:[girl,boy],fold:1-S(1.34,4.29,u),build:5,
    lens:{...lens(p,aim,43+.9*sin(u),.07*sin(u*1.27),.39),shadowExt:54-37*dive},sun:.64-.61*dive};
}

function seasons(t:number,season:number):Slate {
  const u=t-12.12,turn=S(.83,2.38,u),close=S(1.25,4.21,u);
  const d=-15.1+1.42*u;
  const girl=actor(t,d+1.18,0,.65,1.29,d,1);
  const boy=actor(t,d-.54-1.18*(1-close),0,.14,1.37,d+1.18*close,.96,-1);
  girl.pose.head[1]-=.63+.98*windowed(u,1.15,2.03,3.14,4.15);
  boy.pose.head[1]-=.39+.25*bump(u,3.04,6.49);
  const wave=windowed(u,2.17,2.84,3.76,4.22);
  boy.pose.armL[0]=L(boy.pose.armL[0],-2.69,wave);
  boy.pose.armL[2]=wave*(.39+.19*sin(u*16));
  girl.smile=u>3;boy.smile=u<7||u>11;
  jump(girl,.39*bump(u,10.63,11.36));jump(boy,.42*bump(u,11,11.72));
  const yaw=.86-.79*turn+.29*sin(u*.71);
  const r=6.66-1.76*close+2.13*S(5.7,9.21,u)-1.19*S(10.45,13.92,u);
  return {time:t,set:'lane',season,cast:[girl,boy],sun:season===2?1.64:season===1?.93:.11,
    lens:lens([d+sin(yaw)*r,1.39+.5*sin(u*.91)+.64*S(7.24,10.3,u),.52+r*cos(yaw)],
      [d-.21+.34*close,1.21+.16*close,.48],42+.74*cos(u*2),.033*cos(u*1.62))};
}

function trick(t:number):Slate {
  const u=t-26.26, wait=S(.01,1.56,u),go=S(3.42,6.88,u);
  const x=-2.02+.69*wait+4.19*go;
  const arm=windowed(u,1.52,2.61,3.39,4.04);
  const a=actor(t,x,.27,.36,1.34-1.98*windowed(u,1.05,1.91,3.07,3.91),
    x,Math.min(1,1.14*(bump(u,-.33,1.81)+bump(u,3.16,7.13))));
  const b=actor(t,-3.13,.27,-.14,1.08,0,0,-1);
  b.pose.armR[0]=-.16-.88*arm;
  b.pose.head[0]=.64*arm;
  a.pose.head[0]=.49*windowed(u,.36,1,1.64,2.12);
  a.pose.head[1]-=.63;
  crouch(a,nodPair(u,1.68));crouch(b,nodPair(u,2.54));
  a.smile=b.smile=u>2.31;
  const press=S(2.81,3.15,u),bridge=S(3.11,3.75,u);
  const dolly=S(-.35,2.83,u);
  const p=V([.46,2.95,4.38],[-1.92,1.07,6.27],dolly);
  p[0]+=3.6*go;p[1]+=.87*go;
  return {set:'crossing',time:t,cast:[a,b],bridge,switch:press,hit:[.2,1.26,u-3.48],
    lens:lens(p,[-1.42-.32*dolly+2.36*go,.79+.32*dolly,0],47,.025*sin(u*1.5)),sun:.29+.65*go};
}

function extension(t:number):Slate {
  const u=t-32.97,k=S(-.61,4.41,u),rise=S(3.15,6.88,u);
  const girl=actor(t,.73,0,2.72,-.45),boy=actor(t,-.69,0,2.57,.46,0,0,-1);
  girl.pose.head[0]=-.2-.43*k;boy.pose.head[0]=-.31*k;
  boy.pose.armR[0]=-.23-2.12*windowed(u,.81,1.83,3.56,4.27);
  boy.pose.armR[2]=-.55*bump(u,.73,4.62);
  girl.smile=boy.smile=true;
  const p=V([1.46,1.42,7.93],[2.69,3.96,11.97],k);
  return {time:t,set:'hill',cast:[girl,boy],build:.03+u*.68,
    lens:lens(p,[.22*k,1.4+1.37*k+.58*rise,.51-3.34*k],44+.52*k,.04*sin(u*1.13)),sun:.67};
}

function plans(t:number):Slate {
  const u=t-39.63,k=S(-.88,4.27,u),go=S(3.41,7.19,u);
  const p=V(V([-3.66,5.16,6.64],[3.46,2.3,10.72],k),[.6,3.28,5.68],go);
  return {set:'paper',cast:[],time:t,stroke:.32+.69*S(-.47,5.18,u),
    lens:lens(p,[.86*k,3.64-1.34*k-1.37*go,go*2.09],47+.64*sin(u),.039*sin(u))};
}

function alone(t:number):Slate {
  const u=t-46.28,k=S(-1.1,4.93,u),lift=S(3.14,6.16,u);
  const a=reader(t);a.pose.head[1]=-.46+.4*lift;
  a.pose.head[0]+=.24*bump(u,3.76,6.96);
  const p=V([-.16,2.32,1.99],[1.37,2.72,4.22],k);
  const aim=V([-.17,1.15,1.48],[.02,2.14,-.37],k);
  const zoom=S(5.29,7.62,u);
  return {set:'desk',time:t,cast:[a],sun:1.34,
    bud:{p:[.173,1.372,1.14],turn:-.21,size:.71},
    lens:lens(V(p,[.56,1.71,1.84],zoom),V(aim,[.19,1.54,1.15],zoom),43,.035*cos(u*1.1),.49)};
}
export const firstLight:Beat[]=[
  {at:0,take:waking},{at:5.44,take:inside,cover:'cream',width:1.21},
  {at:12.12,take:t=>seasons(t,0),cover:'leaf',width:.73},
  {at:19.55,take:t=>seasons(t,1),cover:'leaf',width:.73},
  {at:22.92,take:t=>seasons(t,2),cover:'paper',width:.74},
  {at:26.26,take:trick,cover:'sun',width:.69},
  {at:32.97,take:extension,cover:'leaf',width:.78},
  {at:39.63,take:plans,cover:'paper',width:1.24},
  {at:46.28,take:alone,cover:'ink',width:.82},
];
