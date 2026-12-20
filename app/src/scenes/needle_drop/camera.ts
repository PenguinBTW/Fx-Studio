// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {vlerp,sub,dist,madd} from '../../engine/voxel/core/math';
import type {Shot} from '../../engine/voxel/render/stage';
import {axis,portal,switchAt} from './cast';
import {hit,mix,s,sin,cos,PI,type V3} from './studio';

export function radio(t:number):Shot{
  const lift=s(-.28,1.02,t),yaw=s(-.62,2.81,t),open=s(1.37,2.31,t);
  const first=hit(t,.33,.196),blast=hit(t,2.04,.145),jump=hit(t,2.99,.166);
  const lead=s(2.85,3.93,t),catchUp=s(3.65,4.729,t),track=s(3.35,4.59,t);
  const tip=s(4.714,5.85,t),enter=s(5.65,6.127,t);
  const h=.478+.129*lift-.162*open+.105*blast+.073*jump;
  let p:V3=[-.61+.891*yaw+.129*first,h+.121*sin(t*1.97),1.38+.289*lift+.336*open+.13*blast];
  let l:V3=[-.239+.187*lift,.499+.021*lift-.091*open,.256];
  const peek=s(2.164,3.058,t)*(1-s(3.06,3.747,t));
  p[0]-=.563*peek;p[1]+=.429*peek;p[2]+=.38*peek;
  l[0]-=.169*peek;l[1]+=.117*peek;
  p=vlerp(p,[1.218,1.089,2.256],lead);
  l=vlerp(l,[1.182,.653,.041],lead);
  p=vlerp(p,[2.302,.672,1.219],catchUp);
  l=vlerp(l,[2.351,.681,-.497],catchUp);
  const c=portal(t),normal=sub(axis(t),c);
  p=vlerp(p,madd(c,normal,1.278),tip);
  l=vlerp(l,c,tip);
  l[1]-=.052*tip*(1-enter);
  p=vlerp(p,madd(c,normal,.032),enter);
  const fov=39+4*lift-4*open+5*lead-7*catchUp+6*enter;
  const focus=dist(p,l)+.075*(1-tip);
  return {p,l,fov,focus,near:.008,far:76,shadowExt:5.6,shadowAt:[1,0,-1.6],
    aperture:mix(10,5,track)*(1-s(5.64,6.065,t)),roll:-.117+.158*yaw+.083*jump-.141*track+.163*tip-.222*enter};
}
export function garden(t:number):Shot{
  const arrive=1-s(5.654,6.654,t),arc=s(6.06,8.69,t),settle=s(6.37,7.79,t);
  const pull=s(8.365,11.12,t),drift=s(10.31,12.83,t);
  const raise=s(8.51,10.636,t),rotate=s(8.33,10.79,t);
  const plane=1-s(8.42,9.87,t);
  const l:V3=[.12-.238*arc+6.53*pull**2,1.31-.18*settle-.869*pull,-.07-21.69*pull**2.7-2.1*drift];
  const angle=mix(.029+.072*arc+.157*arrive,1.204+.056*drift,raise);
  const bearing=.229-.406*arc-.221*arrive+.895*sin(PI*rotate)+.196*rotate;
  const d=(4.76-.244*arc+9.8*arrive**2)*Math.exp(pull*3.439+.029*drift);
  const p:V3=[l[0]+sin(bearing)*cos(angle)*d,l[1]+sin(angle)*d,l[2]+cos(bearing)*cos(angle)*d];
  const fov=39.5+9*arrive-.44*settle+5.8*sin(PI*pull)+1.39*pull;
  return {p,l,fov,near:.07+pull*.81,far:620,focus:d-.15*plane,
    roll:-.12*arrive+.066-.109*arc+.24*sin(rotate*PI)+.105*rotate-.064*drift,
    shadowAt:[0,0,-14*s(9.54,10.81,t)],shadowExt:30+84*s(9.54,10.81,t),
    aperture:(5.74*plane+3.2*pull)*s(6.08,6.35,t)};
}
export const lens=(t:number)=>t<switchAt?radio(t):garden(t);
