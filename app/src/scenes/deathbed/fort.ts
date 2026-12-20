// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Grid } from '../../engine/voxel/core/grid';
import { B } from '../../engine/voxel/core/blocks';
import { box, Chips, group, mesh, noise, paint, type Root, type SetBuilder } from './workbench';
import { cos, PI, sin, S } from './marks';

export function loft(){
  const g=new Grid('attic');
  g.box(-8,-1,-7,8,-1,12,B.spruce_planks);
  for(const i of [-1,1]){
    for(let z=-6;z<6;z++)g.box(i*7,0,z,i*7,6,z,z%3?B.bookshelf:B.dark_oak_log);
    for(let y=4;y<=9;y++){
      const x=i*(10-y);
      g.box(x,y,-6,x,y,8,B.dark_oak_planks);
      for(const z of [-4,3,7])g.box(x,y-1,z,x,y,z,B.spruce_log);
    }
    g.box(i*3,0,-6,i*6,6,-6,B.oak_planks);
    g.box(i*4,0,-5,i*6,3,-5,B.bookshelf);
    g.box(i*3,0,-5,i*3,5,-5,B.spruce_log);
    g.set(i*4,4,-5,B.lantern);
  }
  g.box(-3,6,-6,3,7,-6,B.dark_oak_planks);
  return g;
}

function midnight(parent:Root){
  const clock=group(parent,2.65,1.63,.03);
  const shell=paint(0x9a2426,.35),gold=paint(0xd9a453,.51);
  for(const [r,z,m] of [[.6,0,shell],[.55,.15,gold],[.514,.185,paint(0xffecbb,.77)]] as const)
    mesh(clock,new T.CylinderGeometry(r,r,z?.06:.3,64),m,0,0,z).rotation.x=PI*.5;
  for(const j of [-1,1]){
    box(clock,.34*j,.44,0,.071,.37,.07,gold).rotation.z=-j*.61;
    box(clock,.32*j,-.5,0,.08,.21,.14,gold).rotation.z=j*.41;
    mesh(clock,new T.SphereGeometry(.25,18,10,0,PI*2,0,PI/2),shell,.424*j,.515,0).rotation.z=-j*.64;
  }
  const b=new Chips();
  for(let i=0;i<60;i++){
    const a=i*PI/30;
    b.add(.44*sin(a),.44*cos(a),.22,i%5?.009:.028,i%5?.046:.09,.023,0x3a2337,-a);
  }
  b.cast(clock);
  for(const [a,r,w] of [[PI*1.05/6,.28,.039],[PI*.1,.396,.023]]){
    box(clock,.5*r*sin(a),.5*r*cos(a),.25,w,r,.016,0x221227).rotation.z=-a;
  }
  box(clock,0,0,.27,.061,.061,.024,shell);
  const pivot=group(clock);box(pivot,0,.135,.273,.017,.51,.028,0xed271d,.36);
  return (t:number)=>{pivot.rotation.z=-(Math.floor((t-98.3)*3)/3+1.14);};
}

function cinema(parent:Root){
  const screen=group(parent,0,2.74,-3.71);
  const b=new Chips();
  b.add(0,0,0,5.25,3.04,.061,0x431836);
  b.add(0,0,.042,5,2.81,.024,0x1c4771);
  b.add(1.26,.58,.069,1.17,1.17,.016,0xffd587);
  for(let i=0;i<170;i++) {
    const s=.011+noise(i,54)*.033;
    b.add(noise(i,7)*4.94-2.47,.04+noise(i,19)*1.32,.091,s,s,.013,0xffddae);
  }
  for(let i=-24;i<=24;i++){
    const h=.57+.34*sin(i*.38)+.27*noise(i,5);
    b.add(i*.101,-1.36+h*.5,.091,.105,h,.041,0x174345);
    if(i%5===0)b.add(i*.101,-.92,.109,.138,.93,.021,0x141c30);
  }
  b.add(0,-.486,.11,4.95,.078,.018,0x161525);b.cast(screen,.64);
  const express=group(screen),cars=new Chips();
  for(let i=0;i<4;i++){
    const x=.83-i*.55;
    cars.add(x,-.212,.142,.508,.31,.031,i?0x91313e:0xc64031);
    cars.add(x,-.034,.142,.552,.074,.034,0x24182b);
    for(let j=-1;j<=1;j++)cars.add(x+j*.14,-.172,.169,.08,.131,.026,0xffc25c);
    for(const j of [-1,1])cars.add(x+j*.14,-.416,.153,.126,.129,.034,0x101222);
  }
  cars.add(1.11,-.124,.148,.114,.456,.052,0x222033);
  cars.cast(express,1.59);
  const puffs=Array.from({length:9},()=>box(express,0,0,.153,.151,.11,.033,0xffefdb,.71));
  return (t:number,playing:boolean)=>{
    screen.visible=playing;
    express.position.x=-1.27+2.54*S(101.01,103.82,t);
    puffs.forEach((m,i)=>{
      const k=(t+i/9)%1;
      m.position.set(1.08-k*.86,.17+k*.82+.044*sin(k*13),.17);
      m.scale.setScalar(sin(PI*k));
    });
  };
}

export const fort:SetBuilder=(stage,parent)=>{
  stage.addGrid(loft(),{parent});
  const b=new Chips();
  for(let i=-5;i<=5;i++)for(let j=0;j<7;j++) {
    const x=i*.487,z=(j-3)*.453,red=(i+j)%2===0;
    b.add(x,.008,z,.488,.016,.455,red?0x89303d:0x4e2752);
    b.add(x,.018,z,.38,.004,.334,red?0xea765b:0x876090);
  }
  b.add(0,.353,0,3.78,.62,2.3,0x562c27);
  b.add(0,.72,0,3.69,.16,2.31,0xf5c994);
  b.add(0,1.08,-1.15,3.87,1.63,.12,0x9b5130);
  for(const side of [-1,1]){
    b.add(side*.83,1.22,-.841,1.58,.79,.39,0xfff5d2,-.098*side,0,-.21);
    b.add(side*2.7,.52,-.07,1.34,.98,1.23,0x803e21);
    b.add(side*2.7,1.024,-.07,1.43,.083,1.34,0xaf642e);
    for(let k=0;k<3;k++){
      b.add(side*2.7,.25+.284*k,.55,1.23,.246,.066,0xbf754a);
      b.add(side*2.7,.25+.284*k,.63,.162,.08,.08,0xd69f4e);
    }
  }
  for(let i=0;i<238;i++) {
    const a=noise(i,4)*10-5,h=noise(i,16)*7;
    const s=.012+.032*noise(i,2);
    b.add(a,h,-9,s,s,.025,0xfff4be);
  }
  for(let i=-6;i<=6;i++){
    const h=Math.floor(6+1.6*sin(i));
    for(let j=0;j<h;j++){
      const size=.83*(1-j/h);
      b.add(i*.84,.56+j*.28,-7.9,size*1.98,.38,.62,j%3?0x143749:0x123241);
    }
  }
  for(let j=-31;j<=31;j++){
    const x=j*.19,y=3.12+.065*x*x;
    b.add(x,y,-1.98,.196,.023,.031,0x482432,x*.13);
    if(j%3===0){
      b.add(x,y-.127,-1.98,.027,.26,.03,0x342631);
      b.add(x,y-.27,-1.98,.138,.184,.138,0xffbf4a);
    }
  }
  b.cast(parent,.36);
  const blanket=new Chips();
  for(let i=-18;i<=18;i++)for(let j=0;j<=24;j++) {
    const x=i*.099,z=.342+.034*j,y=1.252+.026*cos(i*.91)-.022*j+.052*sin(i*.36+j*.19);
    const pattern=(Math.floor(i/5)+Math.floor(j/5))%2;
    blanket.add(x,y,z,.103,.087,.073,j<3||j===19?0xffe6a6:pattern?0x0b7880:0x215079,.04*sin(i));
    if(j%5===0&&i%3===0)blanket.add(x,y+.047,z,.064,.017,.022,0xffc17c);
  }
  blanket.cast(parent);
  const lamp=paint(0xffb342,2.89);
  mesh(parent,new T.CylinderGeometry(.289,.446,.54,12),lamp,-2.62,1.97,0);
  box(parent,-2.62,1.47,0,.074,.83,.08,0xb9551d);
  box(parent,-2.62,1.1,0,.54,.12,.49,0x9f451d);
  const light=new T.PointLight(0xffae57,10,7);light.position.set(-2.39,2.36,1.12);parent.add(light);
  const blue=new T.PointLight(0x6295ff,11,8);blue.position.set(1,3.6,-2.5);parent.add(blue);
  const clock=midnight(parent),film=cinema(parent);
  return f=>{
    clock(f.time);film(f.time,!!f.table);
    light.intensity=10+.38*sin(f.time*3.2);
    blue.intensity=f.time<101?9:13+3*sin(f.time*32);
  };
};
