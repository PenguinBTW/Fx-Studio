// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { smooth as s, lerp, type V3 } from '../../engine/voxel/core/math';
import type { Shot } from '../../engine/voxel/render/stage';

export const {sin,cos,abs,PI,pow,sqrt}=Math;
export const tau=PI*2;
export const beat=(t:number)=>(t-.1667)*138.031/60;
export const kick=(t:number)=>pow(.5+.5*cos(tau*beat(t)),6);
export const windowed=(t:number,a:number,b:number,c:number,d:number)=>s(a,b,t)-s(c,d,t);
export const clock=(t:number,short:boolean)=>short?t+(t<37.65-1/120?42.45:142.5):t;
const periods=[
  [0,'port'],[9.73,'cafe'],[22.5,'rail'],[32.54,'soda'],[42.45,'dance'],[60.15,'hill'],
  [80.10,'cafe'],[86.23,'ink'],[93.13,'loft'],[106.87,'up'],[122.8,'cards'],
  [150.95,'disc'],[158.3,'fair'],[180.15,'cafe'],
] as const;
export type SetName=typeof periods[number][1];
export const edges=periods.slice(1).map(p=>Math.round(p[0]*60)/60-1/120);
export function place(t:number):SetName {
  const i=edges.findIndex(x=>t<x);
  return periods[i<0?periods.length-1:i][1];
}
export const changes=[122.8,126.5,129.96,133.43,136.91,140.39,143.86,147.34].map(t=>Math.round(t*60)/60-1/120);
export const card=(t:number)=>changes.reduce((n,x,i)=>t>=x?i:n,0);
export const closing=(t:number)=>s(180.15,187.9,t);
export const portFlight=(t:number):V3=>[
  1.58*sin(t*1.52)+.82*sin(3.2*t),1.77+.45*cos(t*3.22)+6.8*s(2.4,5.1,t)-3.8*s(7.88,9.78,t),-8.6*t];
export const train=(u:number):V3=>{
  const a=-.72+4.09*u;
  if(u<=1)return [5.1*sin(a)-1.68,7.4-5.1*cos(a),-2.1*sin(2*a)];
  const k=s(1,1.45,u);
  return [lerp(5.1*sin(3.37)-1.68,0,k),lerp(7.4-5.1*cos(3.37),15.9,k),-2.1*sin(6.74)*(1-k)];
};
// The cart traverses the curl from right to left and slides onto the stem, all
// in the upside-down sign's coordinate frame. The actors stay upright.
export function track(t:number):V3 {
  const u=.025+1.41*s(22.38,31.58,t),[x,y,z]=train(u);
  return [x,16-y,z];
}
export const bank=(t:number)=>.28*sin(t*2.35)*(1-s(28.5,31,t));
export const fruit=(t:number)=>s(67,72.22,t);
export const dish=(t:number)=>s(73.54,77.73,t);
export const radius=(t:number)=>1.31+1.18*s(61.2,66.8,t);
export const ground=(t:number)=>t*8.2-8.2*Math.max(0,t-71);
export const skyLift=(t:number)=>4.35*s(107.65,109.72,t)+9.6*s(109.72,116.5,t)+6.8*s(116.5,123,t);
export const wheelAngle=(t:number)=>-2.37+2.37*s(158.45,165.9,t)+tau*s(166.25,175.06,t);
export function centre(t:number):V3 {
  switch(place(t)){
    case 'rail':return track(t);
    case 'hill':return [.68*sin((t-60)*1.67)*(1-fruit(t)),2*radius(t)+.11+.13*abs(sin(3.59*t))+2.68*s(68.9,72.88,t),0];
    case 'up':return [1.33*sin(1.65*t)*s(109.3,111,t),skyLift(t),0];
    case 'fair':return [6.6*sin(wheelAngle(t)),7.25+6.6*cos(wheelAngle(t)),0];
    default:return [0,0,0];
  }
}
export const wheelTurn=(t:number)=>tau*s(44.22,46.19,t)+tau*s(48.25,50.2,t)+tau*s(51.12,53.37,t);
export const isNight=(t:number)=>t>180 || t>84.8&&t<108 || t>116&&t<123 || t>139&&t<151 || t>158&&t<172;
export const booth=(t:number)=>t>=180?s(180.06,183.14,t):0;
export const lastTouch=(t:number)=>s(181.3,183.65,t);
export const liftOff=(t:number)=>s(53.25,58.2,t);
// A sung phrase can straddle a set change. Pull the focus plane (including
// the letterpress) in front of the passing prop, then return it to the pair.
// Both halves of the portrait cherry cut have the same phase.
const sungGates=edges.filter((_,i)=>['rail','soda','dance','hill','cafe','loft','up','fair'].includes(periods[i+1][1])&&i>0);
const shortGates=edges.filter((_,i)=>periods[i+1][1]==='hill'||periods[i+1][1]==='cafe'&&i>0);
export function carry(t:number,tall:boolean) {
  const at=(tall?shortGates:sungGates).find(a=>Math.abs(t-a)<.42);
  return at===undefined?0:1-s(.222,.42,Math.abs(t-at));
}
export function lens(t:number,tall:boolean):Shot {
  const shot=stageLens(t,tall),k=carry(t,tall);
  if(k&&shot.focus){
    shot.focus*=Math.pow(.105/shot.focus,k);
  }
  return shot;
}
function stageLens(t:number,tall:boolean):Shot {
  const [x,y,z]=centre(t),u=sin(1.5*t),r=sin(t*.95),k=kick(t);
  const cam=(d:number,h:number,az:number,el:number,roll=0,X=0,Z=0,f=39,ap=3.3):Shot=>{
    const D=d*(tall?.9:1),l:V3=[x+X+(tall?.12:0),y+h,z+Z];
    return {l,p:[l[0]+D*sin(az)*cos(el),l[1]+D*sin(el),l[2]+D*cos(az)*cos(el)],
      fov:f+(tall?1.5:0)-.36*k,roll,focus:D,near:.032,aperture:ap,shadowExt:Math.max(13,d*1.35)};
  };
  switch(place(t)){
    case 'port': {
      const [X,Y,Z]=portFlight(t),a=s(0,2.39,t),b=s(3.61,6.84,t),m=s(6.91,9.64,t);
      const d=2.23+3.4*a+3.54*b-6.3*m;
      return {p:[X*.58-d*.46*r,Y+.7+3.8*b-4.76*m,Z+d],l:[X,Y-.27,Z],
        fov:47-6*a+11*m,roll:.17*sin(t*1.7)+.49*sin(PI*m),near:.04,aperture:3.2,shadowExt:24};
    }
    case 'cafe': {
      if(t>180) {
        const j=s(180.15,181.66,t),v=s(183.69,188.95,t);
        return cam((tall?4.17:3.85)-.14*j+(tall?2.94:5.55)*v,1.36+.18*j+.4*v,-.18+.32*closing(t),
          .08+.135*v,-.052+.073*j,0,.65-.5*j,36+4*v,4.7);
      }
      if(t>70)return cam(4.46+1.07*sin((t-80)*1.26)+2.37*s(83.56,86.2,t),1.58+.15*u,
        -.44*r,.11+.09*u,-.052*r,.25*sin(t*2.49));
      const arrive=s(9.67,12.12,t),get=s(13.86,16.86,t),ask=windowed(t,17.71,18.9,19.97,20.69),reply=s(19.98,21.25,t);
      return cam(3.96+4.71*arrive-3.86*get-.56*ask-.84*reply,1.78+.54*(arrive-get)+.03*get,
        .42*(1-arrive)+.104*r-.23*ask+.26*reply,.05+.12*(arrive-get)+.027*u,
        .046*u+.16*(1-arrive),.39*ask-.35*reply,0,40+1.8*r);
    }
    case 'rail': {
      const out=s(26.46,29.74,t),dive=s(30.04,32.56,t);
      return cam(5.49+1.03*u+21.75*out-21.82*dive,1.14+out*(5.43-y)*(1-dive),
        .38*sin(t*1.43)*(1-out)+.063*r,.047+.09*u-.086*dive,bank(t)+.078*r,-x*out*(1-dive),0,44,2);
    }
    case 'soda':{
      const turn=s(36.47,38.35,t),pull=s(38.15,40.87,t);
      return cam(7.51-2.56*s(32.6,34.5,t)+.61*u+3.21*pull,1.8+.18*r,
        -.38+turn*1.07-.54*pull,.02+.23*sin(PI*turn),.13*r);
    }
    case 'dance': {
      const a=s(42.45,43.7,t),b=windowed(t,44.47,47.93,48.36,51.43);
      const lift=liftOff(t),drop=s(57.42,60.32,t);
      return cam(4.71+2*a+.54*u+3.9*b+(tall?12.2:17.4)*(lift-drop),
        1.73+.13*r+.68*b-1.06*lift+.9*drop,.17*r+.26*sin((t-42)*2)+.37*b,
        .12+.77*b+.99*lift-.86*drop,.14*sin(2.13*t)+.38*lift-.4*drop,0,0,40+9*lift-5*drop,2.6);
    }
    case 'hill':{
      const a=s(60.23,63.86,t),b=s(65.18,67.52,t),c=s(69.04,71.59,t),q=dish(t);
      return cam(7.17+3.17*a+3.3*b-6.8*c+(tall?10.6:16.26)*q+.68*u,1.65-.71*a-.19*b+1.04*c-(tall?2.25:2.67)*q,
        .28*sin(1.89*t)+.53*sin(PI*b),.08+.28*sin(PI*a)-.23*sin(PI*b)+.144*q,
        .087*r+.14*sin(t*2.35)*(1-c),0,0,41+3.61*a,2.3);
    }
    case 'ink':return cam(5.8,1.55,0,0,0,0,0,42,0);
    case 'loft':{
      const hush=windowed(t,95.74,98.68,99.55,101.59),lift=s(101.5,105.58,t);
      const sign=windowed(t,102.38,103.73,104.08,106.61);
      return cam(6.5-3.21*hush+13*lift+.46*u,1.73+.135*r-.9*lift+.59*sign+.13*windowed(t,101,101.52,101.89,102.57),
        .31*r*(1-hush)+.33*lift,.09+.28*lift,.076*u-.13*lift+.07*sign);
    }
    case 'up':{
      const a=s(107.9,109.84,t),b=s(111.8,115,t),c=s(116.82,121.88,t);
      return cam(5.24+4.1*a-3.25*b+9.43*c+.59*u,1.83+.23*r+.6*c,
        .3*sin(t*1.62)+1.05*sin(PI*c),.12*(1-a)+(.21*r-.1)*a+.39*c,.14*u+.38*sin(PI*c));
    }
    case 'cards':{
      const i=card(t),v=s(changes[i],changes[i]+3.45,t),d=i%2===0?1:-1;
      return cam(6.29+.84*d*cos(v*PI),1.72+.14*u,d*(.19-.37*v),.12+.11*r,d*(.108-.22*v),0,0,40);
    }
    case 'disc':{
      const a=s(151.7,155.88,t),b=s(156.29,158.45,t);
      return cam(6.33+13.5*a-14.91*b+.41*u,1.69-1.53*(a-b),.4*r+1.12*a,
        .15+1.14*(a-b),.12*u+.32*a);
    }
    case 'fair':{
      const ride=windowed(t,158.23,161.76,163.4,166.24),spin=windowed(t,166.86,169.82,171.7,174.91);
      const w=ride+spin,up=s(174,177.29,t);
      // Lead the rising gondola so that its riders pass beneath the tickets.
      const d=5.86+22.6*w-1.33*up+.45*r;
      const lead=.053*windowed(t,164.2,165.03,165.55,166.43)+.05*windowed(t,166.87,167.53,168.28,169.25)
        +.113*windowed(t,171.91,172.97,173.49,174.93);
      return cam(d,1.18+(6.43-y)*w+d*lead,.16*u+.28*r*w,
        .08+.16*r+.12*w,.07*r+.27*sin(PI*w),-x*w,0,41+4*w,2.2);
    }
  }
}
