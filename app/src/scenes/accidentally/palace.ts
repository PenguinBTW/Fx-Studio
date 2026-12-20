// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Grid } from '../../engine/voxel/core/grid';
import { linesFromJSON } from '../../engine/voxel/core/lyrics';
import type { Lyrics } from '../../engine/lyrics';
import { smooth as s, hash3 as rand3 } from '../../engine/voxel/core/math';
import { B, tree } from './plaster';
import { beat, centre, cos, kick, PI, sin, tau } from './clock';
import { batch, box, bulbs, cord, cream, heart, ink, lemon, mint, model, part, pink, rand,
  red, ring, sea, sweets, white, wine, type Parent, type Stage } from './workshop';
import { sights } from './carnival';
import { signLetters, signPose } from './marquee';

export function room() {
  const g=new Grid('Radio Bonbon');
  g.box(-27,-22,-31,26,-1,11,B.brick);
  g.box(-27,-1,-31,26,-1,11,(x,_,z)=>Math.abs(x)%9===0?B.bark:B.wood);
  g.box(-27,0,-31,26,22,-30,B.cherry);
  for(let i=-3;i<=3;i++){
    const x=7*i;
    g.box(x-3,-18,12,x+3,-5,12,B.bark);
    g.box(x-2,-17,13,x+2,-7,13,i%3?B.pane:B.glass);
    g.box(x,-17,13,x,-7,13,B.sea);g.box(x-3,-19,12,x+3,-19,14,B.butter);
  }
  const colors=[B.sea,B.butter,B.cherry,B.turq,B.pulp,B.ice,B.light,B.peel];
  for(const j of [-1,1]){
    const x=19*j;
    g.box(x-6,0,-29,x+6,19,-28,B.dark);
    for(let k=0;k<4;k++){
      const y=k*5;
      g.box(x-7,y,-28,x+7,y,-24,B.bark);
      for(let i=-6;i<=6;i++){
        const l=rand3(x,i,k);
        g.box(x+i,y+1,-27,x+i,y+3+(l>.4?1:0),-25,colors[Math.floor(l*8)]);
        if(l>.62)g.set(x+i,y+2,-25,B.cream);
      }
    }
    g.box(26*j,0,-30,27*j,22,11,B.bark);
    g.box(25*j,2,-23,25*j,17,4,B.pane);
    for(let k=-24;k<11;k+=6)g.box(24*j,0,k,25*j,21,k+1,B.choc);
    for(let k=-22;k<6;k+=2){
      g.box(j*24,18,k,j*24,18-Math.floor(rand3(k,j,1)*9),k,B.lime);
      if(k%4)g.set(j*23,17,k,B.light);
    }
    tree(g,18*j,0,-9,10,B.moss);
  }
  g.box(-11,1,-29,11,19,-29,B.sea);
  g.box(-10,4,-28,10,18,-28,B.glass);
  for(let i=-2;i<=2;i++)g.box(5*i,3,-27,5*i,18,-27,B.bark);
  g.box(-10,12,-27,10,12,-27,B.bark);
  for(let j=-28;j<12;j+=8)g.box(-27,21,j,26,22,j+1,B.wood);
  g.box(-28,22,-33,27,23,11,B.bark);
  for(let i=0;i<9;i++)g.box(-28,i+24,-31+i,27,i+24,12-i,(x)=>x%8===0?B.butter:B.clay);
  return g;
}
export function loft(stage:Stage,p:Parent,lyrics:Lyrics){
  model(stage,p,room(),.232);
  sights(stage,p);
  for(let j=0;j<3;j++)bulbs(p,-5.77,5.77,4.41,-1.77-2.04*j,.74-.13*j,21);
  const vinyl=part(p,0,2.31,-5.71);
  for(let j=0;j<2;j++){
    const disk=new T.Mesh(new T.CircleGeometry(j?.57:1.84,84),new T.MeshPhongMaterial({color:j?red:ink,shininess:125}));
    disk.position.z=j*.023;vinyl.add(disk);
  }
  for(let j=0;j<15;j++)ring(vinyl,0,0,.032,.69+j*.077,.012,j%4===0?lemon:sea,.25);
  heart(vinyl,0,0,.062,.644,cream,1.22);
  const lights=[-1,1].map(i=>{
    const c=new T.PointLight(i<0?0xff9f45:0xff5165,4.7,7);
    c.position.set(i*2,2.34,1.37);p.add(c);return c;
  });
  for(const i of [-1,1]){
    const cabinet=part(p,i*2.99,0,-1.73);
    box(cabinet,0,1.02,0,1.14,2.04,1,wine);
    box(cabinet,0,1.02,.504,.956,1.86,.057,ink);
    for(const j of [0,1])for(let k=0;k<5;k++)ring(cabinet,0,.587+j*.916,.583,.389-.069*k,.031,[lemon,sea,ink,sea,red][k],.52);
  }
  const notes=batch(p,360,.67);
  const line=linesFromJSON(lyrics)[48],sign=part(p);
  const {layout,flights}=signLetters(line);
  stage.addFlights(flights,{parent:sign});
  const casing=part(sign),w=layout.width+6;
  for(const [z,h,extra,col] of [[-3,13,3,red],[-2.8,12,2,lemon],[-2.6,11,1,ink]]){
    box(casing,0,0,z,w+extra,h,.23,col,.23);
  }
  const lightsOnSign=batch(casing,128,1.65,new T.IcosahedronGeometry(1,1));
  for(const j of [-1,1])for(let i=-15;i<=15;i++){
    lightsOnSign.put(i*w/31,j*5.87,-2.5,.309,.309,.31,i%2?white:lemon);
  }
  lightsOnSign.finish();
  return (t:number)=>{
    const {p:pos,s:scale}=signPose(t);
    sign.position.set(...pos);sign.scale.setScalar(scale);
    sign.visible=t>101.28&&t<106.8;
    casing.scale.y=s(101.29,101.62,t)-s(106.14,106.67,t);
    vinyl.rotation.z=(t-93)*2.12;
    lights.forEach(c=>c.intensity=3.28+2.61*kick(t));
    for(let i=0;i<36;i++){
      const u=(rand(i)+t*.456)%1,h=sin(PI*u),x=(i%2?1:-1)*(3.12-u*2.04),y=.45+u*4.21,z=-1.03+sin(i+t*2.4);
      const c=sweets[i%6];
      notes.put(x,y,z,.181*h,.108*h,.046,c);notes.put(x+.068*h,y+.121*h,z,.046*h,.268*h,.046,c);
      notes.put(x+.105*h,y+.238*h,z,.121*h,.069*h,.068,c);
    }
    notes.finish();
  };
}
function spire(g:Grid,x:number,y:number,z:number,r:number,h:number,j:number){
  const top=[B.clay,B.brick,B.rose][j%3],sash=j%2?B.cherry:B.sea;
  for(let u=-r-2;u<=r+2;u++)for(let v=-r-2;v<=r+2;v++){
    const d=Math.round(Math.hypot(u,v)),X=x+u,Z=z+v;
    if(d<=r){
      g.box(X,y,Z,X,y+h,Z,d>=r&&u%3===0?B.butter:B.cream);
      for(let k=3;k<h-4;k+=8){
        if(u%4===0||v%4===0)g.box(X,y+k,Z,X,y+k+3,Z,B.pane);
        g.set(X,y+k+5,Z,sash);
      }
    }
    if(d<=r+1){
      g.box(X,y+h,Z,X,y+h+2,Z,B.sugar);
      g.set(X,y+h-1,Z,B.butter);
      for(let n=0;n<(r+2)*2;n++)if(d<=r+1-Math.floor(n/2))g.set(X,y+h+3+n,Z,n%4===0?sash:top);
    }
  }
  const tip=y+h+2*r+7;
  g.box(x,tip-1,z,x,tip+5,z,B.light);
  for(let n=0;n<6;n++)g.box(x+n+1,tip+5-(n>>1),z,x+n+1,tip+3-(n>>1),z,B.red);
}
export function castle() {
  const g=new Grid('Kingdom of Sundays');
  for(let x=-54;x<55;x++)for(let z=-32;z<=32;z++){
    const d=Math.hypot(x/54,z/32);
    if(d<=1){
      const depth=Math.ceil((1-d)*26+2*sin(x*.47)+3*rand3(x,z,4));
      g.box(x,-depth,z,x,0,z,d>.9?B.moss:B.choc);
      g.set(x,1,z,rand3(x,z,8)<.08?B.bloom:B.leaf);
    }
  }
  for(let j=-4;j<=4;j++)spire(g,10*j,2,-13,5,45-6*Math.abs(j),Math.abs(j));
  g.box(-28,2,2,28,20,8,B.cream);
  for(let x=-28;x<29;x++)for(let y=2;y<21;y++){
    if(Math.hypot(x,Math.max(0,y-8))<5)g.box(x,y,1,x,y,9,0);
    else if(x%3===0)g.set(x,y,9,y%7<4?B.pane:B.red);
  }
  for(const j of [-1,1]){
    spire(g,22*j,2,9,6,30,1);spire(g,9*j,2,12,4,22,0);
    for(let k=0;k<5;k++)tree(g,j*(17+k*5),2,16+Math.floor(4*sin(k)),8+k,k%2?B.bloom:B.moss);
  }
  return g;
}
export function up(stage:Stage,p:Parent){
  const palace=model(stage,p,castle(),.392,0,2,-26);
  const clouds=batch(p,3400,.28);
  for(let i=0;i<212;i++){
    const a=tau*rand(i),d=29+58*rand(i,1),y=rand(i,2)*38-10;
    for(let j=0;j<16;j++){
      clouds.put(d*cos(a)+j*.628,y+.91*sin(j*.83),d*sin(a)+2.36*sin(6.81*j),1.44+rand(j)*6,
        .79+2*rand(j,i),3+rand(i,j)*3.2,j%2?white:0xd9f1ff);
    }
  }
  clouds.finish();
  const flight=part(p);
  for(let i=0;i<38;i++){
    const a=7.323*i,d=5.1+rand(i)*6.8;
    const x=d*sin(a),z=d*cos(a)-11.7,y=1.87+rand(i,5)*18;
    const bunch=part(flight,x,y,z);
    const m=heart(bunch,0,0,0,.76+rand(i),sweets[i%6],.17);
    m.rotation.y=.57*sin(a);m.rotation.z=.19*cos(a);
    cord(bunch,[[0,-.38,0],[.1,-1.31,-.11],[-.11,-2.57,0]],.016,cream);
  }
  const launch=part(p);
  box(launch,0,-.41,0,9,.8,5,red);box(launch,0,-.057,0,9.1,.114,5.1,cream);
  const lift=part(p);
  const hands=[-1,1].map(i=>{
    const cloud=part(lift,i*1.57,2.39,-.41);
    cord(cloud,[[i*-.48,-.8,.26],[i*.15,.17,.08],[i*.32,.74,0]],.018,cream);
    for(let j=-1;j<=1;j++){
      heart(cloud,i*.33+j*.57,.96+.91*(j===0?1:0),Math.abs(j)*.21,.95,[red,pink,lemon][j+1]);
    }
    return cloud;
  });
  return (t:number)=>{
    clouds.o.position.x=-.57*(t-115);flight.position.y=2.33*(t-113);
    palace.position.y=2+11.44*s(110.63,118.69,t);
    launch.position.y=-6*s(109,110,t);
    lift.position.set(...centre(t));
    hands.forEach((g,i)=>{g.rotation.z=.24*sin(3*t+i);g.position.y=2.45+.19*cos(3.4*t+i);});
  };
}
