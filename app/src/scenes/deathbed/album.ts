// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { nodPair } from '../../engine/voxel/core/performance';
import { actor, bump, cos, crouch, hand, jump, lens, L, PI, S, sin, sit, V, windowed, type Beat, type Slate } from './marks';

function young(t:number):Slate {
  const u=t-80,lean=windowed(u,1.02,1.43,2.55,3.41),hold=S(3.47,4.14,u);
  const a=actor(t,.86,0,.45,-.38-.51*lean),b=actor(t,-.81,0,.19,.48+.24*lean,0,0,-1);
  a.pl.scale=b.pl.scale=.86;
  const wave=1-S(-.14,1.24,u);
  a.pose.armL=[-2.7*wave,0,.56*wave+.16];
  b.pose.armR=[-2.79*wave,0,.46*wave+.17];
  b.pose.armL[0]=-.37-1.17*lean;
  a.pose.armR[0]=-.17-1.41*hold;
  a.pose.head[0]=.54*windowed(u,1.5,2.42,3.73,4.12);
  b.pose.head[0]=.33*lean;
  crouch(a,nodPair(u,4.36,.37));crouch(b,nodPair(u,5.23,.39));
  a.smile=u>3.41||u<1;b.smile=true;
  const tossed=S(1.8,2.63,u);
  const pos=V(hand(b,true),[0,.41+.067*sin(t*6.3),.77],tossed);
  pos[1]+=.56*sin(tossed*PI);
  const flower=V(pos,hand(a),hold);
  const k=S(-.43,3.64,u),zoom=S(3.62,6.72,u);
  const p=V(V([-.14,1.41,3.6],[-1.43,.86,5.37],k),[1.18,1.32,3.92],zoom);
  return {set:'lane',cast:[a,b],time:t,sun:.17,
    bud:{p:flower,turn:-.18+.49*lean+2*PI*S(1.8,4.01,u),size:.86},
    lens:lens(p,[.12*sin(u*1.28),.97+.24*zoom,.33],44,.044*sin(u*2.2),.44)};
}

function goofy(t:number):Slate {
  const u=t-86.36,run=S(1.19,1.87,u);
  const x=.93*run*(u-1.31);
  const a=actor(t,x+.66,0,.61,.16+run,x+.63,run),b=actor(t,x-.69,0,.33,.32+run,x,run,-1);
  for(const [i,m] of [a,b].entries()) {
    const sign=i?-1:1;
    m.pl.scale=.91;
    jump(m,.49*bump(u,.33+.2*i,1.13+.19*i));
    m.pose.head[1]-=.18+.32*run;
    m.pose.head[2]+=sign*.27*(1-run);
    m.pose.armL[0]=L(-2.6+.33*sin(t*11+2*i),m.pose.armL[0],run);
    m.pose.armR[0]=L(-2.41+.51*cos(t*11+3*i),m.pose.armR[0],run);
    m.pose.armL[2]=m.pose.armR[2]=.43*(1-run);
    m.smile=true;
  }
  const k=S(.49,2.75,u);
  return {set:'lane',time:t,cast:[a,b],sun:.19,
    lens:lens([x+.64*sin(2.81*u)+1.8*k,1.75+.71*cos(u*1.51),3.96+1.46*k],
      [x,1.33+.26*(1-k),.3],47+.9*sin(2*u),.103*sin(3.5*u))};
}

function bark(t:number):Slate {
  const u=t-89.55,catchMe=S(.34,1.03,u);
  const a=actor(t,1.09-.95*catchMe,0,.69,.53-1.71*catchMe);
  const b=actor(t,-.86,0,.13,.81,0,0,-1);
  a.pl.scale=b.pl.scale=.92;
  const spring=bump(u,.23,1.29);
  jump(a,.72*spring);a.pose.head[0]=.43-.32*catchMe;
  a.pose.armL[0]=-1.47*spring-.67*catchMe;
  a.pose.armR[0]=-1.44*catchMe;
  a.pose.head[1]=.44+.71*catchMe;
  b.pose.armL[0]=-1.25*catchMe;b.pose.armR[0]=-.92*catchMe;
  crouch(b,bump(u,.94,1.72)*.72);
  a.smile=b.smile=u>1.57;
  const dog=S(1.43,3.48,u);
  return {time:t,set:'lane',cast:[a,b],sun:.6,
    lens:lens([1.1+1.13*dog,1.76-.99*dog,5.71-.88*dog],[.32+.52*dog,1.23-.42*dog,.34],43,.036*cos(3.4*u))};
}

function quilt(t:number,solo=false):Slate {
  const u=t-(solo?103.28:93.18);
  const k=S(-.61,3.67,u),clock=solo?0:S(3,6.55,u);
  const a=actor(t,.55,.8,-.38,-.28),b=actor(t,-.58,.8,-.36,.24,0,0,-1);
  for(const [m,i] of [[a,-1],[b,1]] as const){
    sit(m,1,t);
    m.pose.head[2]=i*.19*k;
    m.pose.head[0]=.13+.11*k+.027*sin(t*3.12);
    m.eyes=!solo&&u>1.96+(i+1)*.32;
  }
  a.pose.head[1]=solo?-.72*S(.48,1.68,u):-.17;
  const p=solo?V([-1.34,1.87,3.03],[.6,2.44,5.86],k):
    V(V([1.73,2.76,4.76],[-.51,1.82,3.12],k),[2.88,1.93,2.25],clock);
  const look=V([0,1.73,-.18],[2.66,1.69,.22],clock);
  return {set:'prints',time:t,cast:[a,solo?undefined:b],sun:solo?1.95:1.69+.29*k,
    lens:lens(p,look,43+.62*cos(u*1.64),.041*cos(1.05*u),.58)};
}

function sunday(t:number):Slate {
  const u=t-99.64,k=S(-.42,2.41,u);
  const a=actor(t,17.11,0,.42,-.5),b=actor(t,15.86,0,.34,.48,0,0,-1);
  a.smile=b.smile=true;
  a.pose.head[1]=-.21;b.pose.head[1]=.23;
  return {set:'lane',time:t,sun:.63,cast:[a,b],
    lens:lens([14.18+3.36*k,1.17+.34*k,6.91-2.5*k],[16.4,2.32-.53*k,-1.31],54,.031*sin(2.76*u),.34)};
}

function movie(t:number):Slate {
  const f=quilt(t),k=S(101.1,103.71,t);
  f.table=1;
  f.cast.forEach(m=>{if(m){m.pl.yaw+=PI;m.eyes=false;m.pose.head[0]=-.14;}});
  f.lens=lens([1.21-1.86*k,2.92+.41*k,3.63-1.68*k],[0,2.31,-2.13],48,.045*sin(t*2.1),.34);
  return f;
}

export const album:Beat[]=[
  {at:80,take:young,cover:'print',width:.88},
  {at:86.36,take:goofy,cover:'print',width:.55},
  {at:89.55,take:bark,cover:'leaf',width:.64},
  {at:93.18,take:t=>quilt(t),cover:'print',width:.75},
  {at:99.64,take:sunday,cover:'sun',width:.71},
  {at:101.51,take:movie,cover:'print',width:.56},
  {at:103.28,take:t=>quilt(t,true),cover:'print',width:.69},
];
