// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Bench, box, canvas, group, knock, mix, print, s, speckle, Stage, tau, unit } from '../../child_lock_pilot/studio/bench';
import { shelf } from '../../child_lock_pilot/sets/shelf';
import { press } from '../../child_lock_pilot/sets/press';
import { cabinet } from '../../child_lock_pilot/sets/cabinet';
import { hall } from '../../child_lock_pilot/sets/hall';
import { blood } from '../../child_lock_pilot/sets/blood';
import { wheel } from './return';

export type Shot={at:number;set:Stage;move:(t:number)=>void};
function remap(t:number,marks:number[][]){
  const i=marks.findIndex(a=>a[0]>=t);
  if(i<0)return marks[marks.length-1][1];
  if(i===0)return marks[0][1];
  const [l,u]=marks[i-1],[r,v]=marks[i];
  return mix(u,v,unit(l,r,t));
}

function newSlip(b:Bench,stage:Stage){
  const c=canvas(1400,1660);
  const cream='#ffefcb',red='#c9210c',ink='#1f1912';
  c.fillStyle=cream;c.fillRect(0,0,1400,1660);
  c.fillStyle=red;c.fillRect(79,66,1242,320);
  print(c,'WARNING',700,237,1100,303,cream);
  for(const [i,[title,value]] of [['WHAT','POISON'],['DOSE','ONE SIP'],['TARGET','LIVER'],['WHEN','HOURS']].entries()){
    const y=534+272*i;
    c.fillStyle=ink;c.fillRect(80,y+124,1240,6);
    print(c,title,288,y+12,355,108,ink,'900 Pilot',6);
    print(c,value,917,y+6,695,221,i===2?red:ink);
  }
  for(let i=0;i<36;i++)for(const x of [37,1363]){
    c.fillStyle='#885a36';c.beginPath();c.arc(x,31+i*46,8,0,tau);c.fill();
  }
  speckle(c,41);
  const stock=b.label(c);
  stage.scene.traverse(o=>{
    if(o instanceof T.Mesh&&o.geometry instanceof T.PlaneGeometry&&[4.8,.53].includes(o.geometry.parameters.width)){
      o.material.map.dispose();o.material.dispose();o.material=stock;
    }
  });
}

export async function shop(b:Bench):Promise<Shot[]>{
  const counter=shelf(b),ticket=press(b),wax=await cabinet(b),vein=blood(b),room=hall(b);
  newSlip(b,ticket);newSlip(b,room);
  const control=wheel(ticket.scene,b);
  control.base.scale.setScalar(.545);
  const pocket=group(ticket.scene,0,-.64,1.88);
  box(pocket,b.enamel,0,-2.99,0,7.07,5.95,.14,.049);
  for(const y of [-.01,-.13,-2.31])box(pocket,b.metal,0,y,.059,7.07,.047,.073,.016);
  for(let i=-8;i<=8;i++)box(pocket,b.iron,i*.36,-1.22,.079,.159,1.6,.044,.022);
  for(const side of [-1,1])box(pocket,b.metal,side*1.81,1.82,-1.42,.095,5.74,.125,.035);
  return [
    {at:0,set:counter,move(t){
      const u=s(-.22,.69,t),v=s(.68,1.15,t);
      counter.animate(2.47+.58*u+.48*v);
      counter.look([.02+.27*u,1.76+.09*u,.24],7.14-.63*u+.81*v,52,-.16+.28*u,.05,-.084+.092*u,26);
    }},
    {at:1.05,set:counter,move(t){
      const q=remap(t,[[1.05,3.574],[1.60,3.77],[2.47,5.43],[2.94,5.74],[3.36,6.29],[4.33,7.35],[5.58,8.68]]);
      counter.animate(q);
      const drop=1-s(1.01,1.60,t),push=s(1.75,3.64,t),dive=s(4.18,4.68,t),fall=s(5.32,5.57,t);
      const thud=knock(t,1.6);
      counter.look([.13-.12*push,1.82+1.7*drop-.33*push+.102*thud+.04*dive-.68*fall,.89+.05*push],
        7.03-1.44*push-1.43*dive-.69*fall,45+21*push,-.38+.39*push+.086*dive,.092+.093*push-.175*dive,
        -.069+.078*push+.019*thud+.14*fall,47);
    }},
    {at:7.57,set:ticket,move(t){
      const q=remap(t,[[7.53,19.63],[7.68,19.83],[8.34,21.03],[8.94,22.41],[9.78,24.56],[10.67,26.88]]);
      ticket.animate(q);pocket.visible=control.base.visible=false;
      const u=s(7.4,9.42,t),v=s(9.41,10.41,t);
      ticket.look([0,1.18+.98*u+.59*v,.34],11.5+.96*v-.85*Math.sin(u*3.14),54+9*v,
        -.25+.48*u-.27*v,-.115+.2*u,.067-.117*u+.054*v,24);
    }},
    {at:10.65,set:vein,move(t){
      const a=Math.min(1,(t-10.65)/2.15),q=9.51+2.51*a+.008*Math.sin(t*5);
      vein.animate(q);
      const z=s(10.58,11.55,t),u=s(11.74,12.8,t),freeze=s(12.8,13.89,t);
      vein.look([0,8.5-5.5*unit(9.29,13.61,q),0],4.6+2.39*z-2.28*u+.38*freeze,54+13*z,
        -.47+.76*u+.035*freeze,.12+.18*u,.165-.285*z,39,-.54);
      vein.exposure=1-.26*freeze;
    }},
    {at:19.06,set:wax,move(t){
      const u=s(19.51,20.48,t),v=s(21.03,21.95,t),d=s(22.21,23.03,t);
      wax.animate(37.94+(t-19.06)*1.13);
      wax.rule.position.x+=6*(1-s(19.59,19.97,t)+s(21.02,21.37,t));
      wax.look([.1+1.16*u-1.26*v,-3.21+2.26*u-2.16*v+.51*d,.78+.57*d],
        14.13+8.14*u-8.84*v-10*d,48+11*v,-.21+.25*u+.17*v,.146-.103*u+.044*v,
        .047-.068*u-.042*v,18+11*v,-.48+.38*d);
    }},
    {at:22.9,set:vein,move(t){
      const q=remap(t,[[22.88,42.47],[24.18,44.49],[25.37,46.82]]);
      vein.animate(q);vein.exposure=1;
      const land=s(42.38,44.63,q),u=s(24.16,25.42,t),hit=knock(t,24.18);
      vein.look([0,5.65-5.18*land+.126*hit,0],7.74-2.1*land-1.46*u,
        53+15*land,-.53+.82*land+.45*u,.17+.16*land+.31*u,.064-.123*land+.046*hit,36,-.49);
    }},
    {at:25.36,set:wax,move(t){
      const u=s(25.32,26.5,t);
      wax.animate(17.83+u*1.68);
      wax.look([0,3.08,.81],12.47-4.24*u,46+21*u,.29-.51*u,.16,-.065+.1*u,28,-.72);
    }},
    {at:26.38,set:room,move(t){
      const u=s(26.34,27.64,t);
      room.animate(52.47+1.44*u);
      room.look([-.25,3.13-1.15*u,.11],2.29+6.64*u,53-11*u,-.27+.34*u,-.038,.029-.061*u,19);
    }},
    {at:29.9,set:ticket,move(t){
      const q=remap(t,[[29.85,34.01],[31.48,35.15],[31.78,35.4],[32.93,36.64],[33.8,37.9]]);
      ticket.animate(q);
      const shut=s(31.37,31.78,t),hit=knock(t,31.78),j=s(32.61,33.82,t);
      const retract=s(31.04,31.54,t);
      pocket.visible=control.base.visible=true;
      control.base.position.set(0,1.54-.13*s(29.88,31.12,t)-4.52*retract,1.02);
      control.spokes.rotation.z=-1.4+2.9*s(29.85,31.37,t);
      ticket.look([0,1.53-.82*shut+.18*hit-.51*j,1.44+.09*shut],9.75+.74*shut-4.18*j,52,
        .29-.44*shut+.16*j,.15-.114*shut,-.06+.106*shut-.08*j,27);
    }}
  ];
}
