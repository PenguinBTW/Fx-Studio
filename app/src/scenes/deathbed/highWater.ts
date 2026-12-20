// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { nodPair } from '../../engine/voxel/core/performance';
import { actor, bump, cos, crouch, hand, jump, lens, PI, S, sin, sit, V, windowed, type Beat, type Slate } from './marks';
import { reader } from './firstLight';

function gift(t:number):Slate {
  const u=t-53.33,k=S(-.65,2.34,u),reach=windowed(u,3.45,4.54,5.25,6.72);
  const a=actor(t,1.15,.27,.22,-.62);
  const b=actor(t,-1.08,.27,-.04,.78,0,0,-1);
  b.ghost=true;b.smile=true;
  a.pose.head[0]=.52-.37*reach;
  a.pose.armR[0]=-.16-1.26*reach;
  b.pose.armL[0]=-.57-1.61*bump(u,1.46,3.99);
  crouch(b,nodPair(u,.32,.41));
  const from=hand(b,true),to=hand(a);
  const move=S(2.87,4.63,u);
  const pos=V([from[0],-from[1],from[2]],to,move);
  pos[1]+=.82*sin(move*PI);pos[2]+=1.54*sin(move*PI);
  const submerged=pos[1]<0;
  pos[1]=Math.abs(pos[1]);
  const dive=S(5.53,7.72,u);
  const p=V(V([4.6,2.71,6.91],[-.56,1.22,7.36],k),[.27,2.41,3.58],dive);
  p[0]+=.62*sin(u*1.32);
  const gaze=V([-.19,.31+.23*reach,0],[-.21,.02,1.62],dive);
  return {set:'water',time:t,cast:[a,b],reflectedLine:t>=55.19&&t<56.728,lens:lens(p,gaze,47.3+2.64*k,.027*sin(u*1.63),.31),
    hit:[0,1.52,u-3.51],bud:{p:pos,turn:move*2*PI-.17,size:1.21+.31*sin(move*PI),inWater:submerged},
    sun:.43+.36*S(3.23,7.33,u)};
}

function orchards(t:number):Slate {
  const u=t-60.43,go=S(-.86,5.67,u),stop=S(4.16,5.66,u);
  const z=-1.49+8.92*go,step=1-stop;
  const a=actor(t,.68,0,z,-.08-.34*stop,z,step),b=actor(t,-.66,0,z-.88*step,.08+.32*stop,z-.44,step,-1);
  const flight=4.29*(1-S(-.61,1.73,u));
  for(const m of [a,b]){
    jump(m,flight);
    m.pose.armL[0]-=.58*flight;m.pose.armR[0]-=.57*flight;
    crouch(m,.87*bump(u,1.63,2.17));
    m.pose.head[1]+=(m===a?-1:1)*.61*bump(u,2.41,5.31);
    sit(m,S(5.26,5.99,u),t);
    m.smile=true;
  }
  const up=S(5.1,9.31,u),fold=S(6.32,9.35,u);
  const theta=.3*sin(1.2*u)*(1-up)+up*(.36+.24*(u-7.81));
  const p=V([5.48*sin(theta),1.44+flight+.41*cos(u*2.1),z+5.7*cos(theta)],
    [74*sin(theta),40+23*sin(up*PI),74*cos(theta)],up);
  const focus=V([0,1.36+flight-.42*stop,z],[0,-11*fold,0],up);
  const flower=hand(a);
  return {set:'hill',time:t,cast:[a,b],fold,build:u*.64,sun:.18+.82*up,
    bud:{p:flower,turn:-.32,size:.85},lens:{...lens(p,focus,46+4*up,.054*cos(1.79*u)*(1-up),.51),shadowExt:17+38*up}};
}

function cabinet(t:number):Slate {
  const u=t-70.44,k=S(-.89,3.66,u),go=S(4.17,7.37,u),photo=S(7.06,10.18,u);
  const a=reader(t);a.pose.head[1]=-.72+.98*go;
  a.pose.head[0]+=.29*go;
  const p=V(V([-.38,2.69,2.82],[1.37,2.79,4.01],k),[1.79,2.31,2.36],go);
  const look=V(V([-.99,1.97,.52],[-.35,2.04,-.28],k),[.77,1.71,.36],go);
  return {set:'desk',time:t,cast:[a],sun:1.18-.46*go,slide:1,
    lens:lens(V(p,[1.66,1.72,2.09],photo),V(look,[1.65,1.26,1.21],photo),39+3*sin(u*.48),.043*sin(u*1.26),.57)};
}
export const highWater:Beat[]=[
  {at:53.33,take:gift,cover:'petal',width:.92},
  {at:60.43,take:orchards,cover:'ripple',width:1.14},
  {at:70.44,take:cabinet,cover:'print',width:.89},
];
