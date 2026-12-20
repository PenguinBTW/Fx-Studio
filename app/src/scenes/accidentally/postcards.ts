// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Grid } from '../../engine/voxel/core/grid';
import { smooth as s, hash3 } from '../../engine/voxel/core/math';
import { B, city, tree } from './plaster';
import { beat, card, changes, cos, kick, PI, sin, tau } from './clock';
import { ball, batch, blue, box, bulbs, cord, cream, gold, heart, ink, lemon, mat, mint, model, part, pink, rand,
  red, ring, round, sea, sweets, twins, white, wine, type Parent, type Stage } from './workshop';
import { bandstand } from './carnival';
import { castle } from './palace';
import { wheel } from './harbour';
import { painting, perforations } from './print';

export function garden(snow=false) {
  const g=new Grid(snow?'Ice pond':'Blossom walk');
  for(let x=-54;x<=54;x++)for(let z=-72;z<26;z++){
    const a=Math.abs(x),h=a<9?0:Math.floor((a-9)*.26*(1+.54*sin(z*.344)));
    const seed=hash3(x,5,z);
    g.box(x,h-2,z,x,h-1,z,snow?a<12?B.ice:B.sugar:a<8?B.wood:B.leaf);
    if(!snow&&a>=8&&seed>.52){
      g.set(x,h,z,B.moss);g.set(x,h+1,z,[B.sugar,B.red,B.rose,B.butter][Math.floor(4*hash3(x,z,7))]);
    }
  }
  for(const i of [-1,1])for(let j=0;j<19;j++) {
    tree(g,i*(13+(j%2)*11),0,9-j*4,12+Math.floor(rand(j)*9),snow?B.lime:B.bloom,snow);
  }
  return g;
}
function reef(p:Parent){
  const reef=batch(p,5000,.46);
  for(let i=0;i<224;i++){
    const a=i*2.39391,x=3.5+rand(i,3)*15,z=-12*rand(i,7),h=rand(i)*4.9;
    const c=[0xe9205b,0xff822a,0x036775,0x25c1aa,0x1496bb,0xff345e][i%6];
    for(let j=0;j<18;j++){
      reef.put((i%2?-x:x)+.36*sin(a+j*.7),j*h/18,z,.21,.312,.173,c,0,a,.31*sin(j*.79));
    }
  }
  reef.finish();
  box(p,0,0,-18,70,38,.34,0x07456e,.37);box(p,0,-.14,0,50,.28,50,0x1b8581);
  const shoal=batch(p,2420,.37);
  const caustics=batch(p,140,.38);
  for(let i=0;i<140;i++)caustics.put(rand(i)*34-17,8,-10*rand(i,3),.052+rand(i,2)*.19,19,.09,0x16abbc,0,0,-.46);
  caustics.finish();
  return (t:number)=>{
    for(let j=0;j<138;j++){
      const i=j%2?1:-1,u=t+rand(j)*19,x=((u*3)%24-12)*i,y=-.1+rand(j,4)*6+.37*sin(u*4),z=-3-rand(j,5)*10;
      const r=.38+rand(j,9)*.97,c=j%3?lemon:pink;
      shoal.put(x,y,z,.416*r,.243*r,.115*r,c);
      shoal.put(x-.081*i*r,y,z,.098*r,.256*r,.131*r,white);
      shoal.put(x+.14*i*r,y+.041*r,z+.067*r,.055*r,.062*r,.036*r,ink);
      shoal.put(x-.271*i*r,y,z+.09*sin(u*19),.12*r,.197*r,.076*r,c,0,sin(u*19)*.72);
    }
    shoal.finish();caustics.o.position.x=sin(t*2.21);
  };
}
export function dates(stage:Stage,p:Parent){
  const sets=Array.from({length:8},()=>part(p));
  const rim=perforations(p);
  const dock=sets[0],harbour=model(stage,dock,city(),.29,0,-1.23,-11);
  box(dock,0,-.19,0,26,.38,14,0x91543b);bulbs(dock,-12,12,5,-3.1,2.13,39);
  for(let j=0;j<11;j++){
    const x=1.6*j-8;
    box(dock,x,.6,-1.61,.219,1.22,.213,white);
    ball(dock,x,1.23,-1.61,.16,lemon,.46);
  }
  box(dock,0,.97,-1.61,17,.11,.11,red);
  const lane=sets[1];model(stage,lane,garden(),.335);
  const roses=Array.from({length:66},(_,j)=>heart(lane,0,0,0,.12+.34*rand(j),sweets[j%6]));
  const comic=sets[2];
  const page=painting(comic,24,24,76,c=>{
    c.translate(912,912);
    for(let j=0;j<52;j++){
      c.rotate(tau/52);c.fillStyle=j%2?'#ffd451':'#de2440';
      c.beginPath();c.moveTo(0,0);c.lineTo(1500,0);c.lineTo(1500,195);c.fill();
    }
    for(let j=-68;j<=68;j++)for(let x=-66;x<=66;x++){
      c.fillStyle='#60103f';c.beginPath();c.arc(14*x,14*j,1.54+1.25*sin(j*.25),0,tau);c.fill();
    }
  });page.position.set(0,1.46,-3.7);
  const ice=sets[3];model(stage,ice,garden(true),.387);
  const swimming=reef(sets[4]);
  const moon=sets[5];
  const planet=part(moon,-4.36,1.07,-11);
  ball(planet,0,0,0,3.27,cream,.72);
  const orbit=part(planet);
  orbit.rotation.set(1.21,0,-.34,'ZXY');
  ring(orbit,0,0,0,4.66,.067,pink,.52);ring(orbit,0,0,0,5.03,.029,lemon,.71);
  const crumbs=batch(orbit,512,.32);
  for(let i=0;i<512;i++){
    const a=i*2.39996,r=3.67+rand(i)*.81;
    crumbs.put(r*cos(a),r*sin(a),.12*sin(12*a),.13,.13,.13,sweets[i%6],a,i,a);
  }
  crumbs.finish();
  const satellites=twins(orbit,0,0,0,1.07);
  const light=new T.PointLight(0xff9f7b,8.45,9);light.position.set(1.72,2,2);moon.add(light);
  for(let j=0;j<76;j++){
    const a=j*2.39996,y=(j+.5)/38-1,r=Math.sqrt(1-y*y);
    ball(planet,3.063*r*cos(a),3.063*y,3.063*r*sin(a),.26+.31*rand(j),j%5?0xffdea4:0xffb784,.46);
  }
  const platform=part(moon);
  for(let i=0;i<7;i++)round(platform,0,-.156-.28*i,0,3.26-.318*i,.31,i%2?ink:sea);
  const fair=sets[6],ride=part(fair,2,-3.76,-8,.9),spin=wheel(ride);
  fair.add(harbour.clone());box(fair,0,-.28,0,38,.56,40,sea);
  for(let j=0;j<4;j++)bulbs(fair,-16,16,3+j*1.66,-2-j*1.05,1.66,64);
  const palace=sets[7];model(stage,palace,castle(),.285,0,-4.63,-14);
  box(palace,0,-.19,0,27,.38,18,0x125591);
  for(let j=0;j<8;j++)ring(palace,0,.027,0,1.54+j*1.56,.054,lemon,.67).rotation.x=PI/2;
  const weather=batch(p,920,.76);
  const colours=[0xffcc4c,0xff83a6,0xffdf81,0xf3fcff,0x63dbff,0xffed98,0xffb831,0xffbc53];
  return (t:number,cam:T.PerspectiveCamera)=>{
    const n=card(t),u=s(changes[n],changes[n]+.31,t);
    sets.forEach((o,j)=>o.visible=j===n);
    rim(t,cam);
    if(n===1)roses.forEach((o,j)=>{
      const a=j*tau/33;
      o.position.set(3.36*sin(a)**3,2.39+2.74*(.8*cos(a)-.3*cos(2*a)-.12*cos(3*a)),j<33?-1.45:-5.3);
      o.rotation.y=(j+t)*2.88;
    });
    if(n===2)page.rotation.z=t*1.297;
    if(n===4)swimming(t);
    if(n===5){
      planet.position.y=1.07+.38*sin(2.1*t);
      const a=(t-changes[5])*1.55;
      satellites.position.set(4.89*cos(a),4.89*sin(a),0);
      satellites.rotation.x=-1.21;crumbs.o.rotation.z=.43*t;
    }
    if(n===6)spin(1.9*t);
    for(let j=0;j<920;j++){
      const x=rand(j,1)*22-11,z=.86-rand(j,2)*14,q=(t+rand(j)*11)%11;
      const h=n===3?.056:.034;
      weather.put(x+sin(q*2.13),n===4?q-3:8-q,z,h*1.37,h,h*.59,colours[n],t*2.4+j,t*.47,t*1.86+j);
    }
    weather.finish();
    p.rotation.z=.039*(1-u)*sin(t*6.3);
  };
}
export function gramophone(p:Parent){
  const {disc,stage,sun}=bandstand(p,true);
  const tonearm=part(p,9,0,-6);
  box(tonearm,-1.91,.53,0,4,.26,.324,lemon);
  box(tonearm,-3.94,.52,0,1.01,.55,.61,red);box(tonearm,-4.18,.271,0,.145,.53,.133,ink);
  const brass=part(p);
  for(let j=0;j<48;j++){
    const a=tau*j/48,x=10*sin(a),z=10*cos(a);
    box(brass,x,0,z,.611,1,1.26,j%4?lemon:mint,.34).rotation.y=a;
  }
  const singer=Array.from({length:16},(_,i)=>heart(p,0,0,0,.48,i%2?red:mint));
  return (t:number)=>{
    disc.rotation.y=t*2.077;stage.rotation.y=-t*1.04;sun.rotation.y=t*.43;
    tonearm.rotation.y=.55+.26*sin(t*4);
    brass.children.forEach((m,j)=>m.scale.y=1.56+1.27*sin(tau*(beat(t)*.5+j/12))+.52*kick(t));
    singer.forEach((o,i)=>{
      const a=i*tau/16+t*.85;
      o.position.set(4.5*sin(a),.83+.5*sin(a*6),4.5*cos(a));
      o.rotation.y=t*2+i;
    });
  };
}
