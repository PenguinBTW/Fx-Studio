// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { assemble } from '../../engine/voxel/core/assembly';
import { B } from '../../engine/voxel/core/blocks';
import { Grid } from '../../engine/voxel/core/grid';
import type { VoxelStage } from '../../engine/voxel/render/stage';
import { lerpLook } from '../../engine/voxel/render/looks';
import { river } from '../deathbed/bend';
import { lighting } from '../deathbed/light';
import { cos, cut, hand, S, sin, windowed, type Slate } from '../deathbed/marks';
import { cottage, fir, oak, sails, scatter, tower } from '../deathbed/valley';
import { box, Chips, group, noise, paint, type Root } from '../deathbed/workbench';
import { taps } from '../morning_after/signal';
import { change, echo, reply, visits } from './score';

export function gardens(){
  const g=new Grid('the far bank');
  for(let x=-45;x<=45;x++)for(let z=-39;z<-6;z++){
    if(z>-9+1.73*sin(x*.63))continue;
    const y=z<-27?Math.floor(1+(-z-27)*.23+.89*sin(x*.42-z*.38)):z<-11?1:0;
    g.box(x,-1,z,x,y,z,(_,h)=>h===y?B.grass:h===y-1?B.dirt:B.stone);
    scatter(g,x,y+1,z,.94);
    if(z===-11&&noise(x,z)>.31)g.set(x,1,z,x%3?B.wheat_stage7:B.poppy);
  }
  for(let x=-33;x<35;x+=3){
    if(Math.abs(x)<10)continue;
    const z=-23-Math.floor(noise(x,2)*13);
    fir(g,x,g.top(x,z)+1,z,7+Math.floor(noise(x,4)*9));
  }
  cottage(g,-2,1,-25,true);
  cottage(g,-21,2,-19);
  cottage(g,26,2,-19);
  tower(g,19,2,-14);
  for(const [x,z,h] of [[-15,-15,8],[-11,-12,6],[3,-18,3],[16,-12,7],[22,-11,6]])
    oak(g,x,g.top(x,z)+1,z,h,x===-10||x===15);
  for(let x=-18;x<=18;x++){
    if(x===-2||x===8)continue;
    g.set(x,1,-10,B.oak_fence);
    if(x%4===0)g.set(x,2,-10,B.lantern);
  }
  return g;
}

export function workshop(){
  const home=new Grid('workshop');
  cottage(home,8,1,-16);
  const {span,flights}=assemble(home,(x,y,z)=>5.63+.18*y+.046*Math.abs(x-8)+.18*noise(x,y,z),
    (x,y,z)=>[x+8*sin(2.34*z),y+6+4*noise(z,x),z+3],.62);
  // The leading logs of each course actually come from his placing hand.
  for(const f of flights){
    if(f.p1[2]!==-12.5||f.p1[0]!==4.5)continue;
    f.p0=hand(cut(visits,f.t0).next.cast[1]!);
    f.s0=.19;f.glow=.18;
  }
  return {home,span,flights};
}

function lantern(parent:Root){
  const hook=new Chips();
  hook.add(-4.24,1.08,-.76,.135,.88,.135,0x743413);
  hook.add(-3.945,1.48,-.76,.72,.115,.13,0x5d301a);
  hook.add(-3.74,1.361,-.76,.048,.175,.06,0xb37435);
  const root=group(parent,-3.74,1.05,-.76);
  hook.cast(parent);
  const trim=new Chips();
  for(const j of [-1,1]){
    trim.add(0,.203*j,0,.421,.08,.431,0x612b12);
    trim.add(0,.157*j,0,.392,.021,.363,0xda8129);
    for(const k of [-1,1])trim.add(.165*j,0,.166*k,.039,.389,.04,0x703b1a);
  }
  trim.cast(root);
  const wick=paint(0xff9d32);
  box(root,0,0,0,.31,.34,.31,wick);
  const glow=new T.PointLight(0xff9531,0,3.9);
  glow.position.set(.18,0,.36);root.add(glow);
  return (k:number)=>{
    wick.color.setRGB(.048+.68*k,.023+.27*k,.013+.08*k);
    wick.emissiveIntensity=10*k;glow.intensity=3*k;
  };
}

function seasons(parent:Root){
  const ivy=new Chips(),flakes=new Chips(),leaves=new Chips(),frost=new Chips();
  for(let i=0;i<307;i++){
    const x=12*noise(i,1)-8,z=i%2?.792:-.76,h=(.24+.17*cos(x*3.22))*(.51+.94*noise(i,5));
    if(Math.abs(x)<.84)continue;
    ivy.add(x,.295-h*.43,z,.076,h,.061,i%3?0x28634d:0x638746,.23*sin(i));
    if(i%8===0)ivy.add(x,.348,z,.092,.136,.075,i%16?0xffb22f:0xffedef);
  }
  for(let i=0;i<1700;i++){
    const x=30*noise(i,132)-8,y=16*noise(i,3),z=18*noise(i,7)-14;
    const w=.015+.041*noise(i,21);
    flakes.add(x,y,z,w,w,.023,0xfffaff,i*5);
    if(i%4===0)leaves.add(x,y,z,w*2.8,w*1.3,.034,i%3?0xfdb21e:0xe24d27,i,0,.32);
  }
  for(let i=-7;i<=20;i++){
    frost.add(.53*i,.27,-.634,.522,.057,.305,0xd2e4fe,.016*cos(i));
    frost.add(.53*i,.275,.77,.511,.053,.087,0xf8f8ff);
  }
  const vines=ivy.cast(parent),snow=flakes.cast(parent,1.8),fall=leaves.cast(parent,.52),rime=frost.cast(parent);
  fall.material.transparent=snow.material.transparent=true;
  fall.material.depthWrite=snow.material.depthWrite=false;
  fall.castShadow=snow.castShadow=false;
  return (t:number)=>{
    vines.visible=t>=change;
    const late=windowed(t,8.78,9.81,10.8,11.72),cold=S(10.75,12.48,t);
    fall.visible=late>0;
    fall.position.set(.98*(t-9),-2.28*(t-8.1),0);
    fall.material.opacity=late;
    rime.visible=snow.visible=t<change&&cold>0;
    rime.position.y=-.1*(1-cold);
    snow.position.set(.76*sin(1.3*t),-1.58*(t-10),0);
    snow.material.opacity=cold;
  };
}

function relay(parent:Root){
  const bed=group(parent,-2.42,.27,-.38);
  box(bed,0,.069,0,.43,.138,.355,0x716675);
  box(bed,0,.146,0,.27,.069,.184,0x4d3632);
  const handle=group(bed,0,.17,0);
  box(handle,0,.239,0,.091,.474,.091,0xd47f23);
  box(handle,0,.485,0,.146,.164,.146,0xd5351c,.3);
  const wire=paint(0xe92313);
  for(let i=0;i<3;i++)box(bed,.12+i*.53,-.103,1.195,.456,.048,.034,wire);
  return (k:number)=>{
    handle.rotation.z=.412-.824*k;
    wire.color.setRGB(.102+.63*k,.009,.004);
    wire.emissiveIntensity=3.1*k;
  };
}

export function crossing(stage:VoxelStage,root:T.Group){
  const base=river(stage,root),signal=lantern(root),weather=seasons(root);
  const flip=relay(root);
  base.bank.visible=base.rotor.visible=false;
  const mill=sails(root,19.5,10.7,-10.35);
  const {home,span,flights}=workshop();
  // One pane answers. All other windows stay dark during the night visit.
  stage.addGrid(gardens(),{parent:root,emisWindow:(x,y,z)=>[z===-22&&y>=7&&Math.abs(x+2)<=1?24.44:40,100]});
  stage.addGrid(home,{parent:root,span,emisWindow:()=>[7.68,13.33]});
  stage.addFlights(flights,{parent:root});
  const water=base.water.uniforms;
  const light=new T.PointLight(0xff9b36,0,6);
  light.position.set(-1.5,8.21,-19.9);root.add(light);
  const warm=lighting({sun:.68} as Slate);
  const dir=new T.Vector3();
  return {...base,tick(f:Slate){
    const t=f.time,old=t>=change;
    base.tick(f);
    flip(f.switch??0);
    weather(t);
    const amber=windowed(t,8.52,10.13,11.41,12.64);
    stage.U.uTintFoliage.value.setRGB(.68+amber,.94-.53*amber,.47-.33*amber);
    stage.U.uTintGrass.value.setRGB(.84+.66*amber,.98-.34*amber,.56-.22*amber);
    stage.U.uWorldSat.value=old?.52:1.06;
    mill.rotation.z=old?.33:.63*t;
    water.calm.value=old?.97:.79;
    water.amber.value=old?.68*S(21.29,23.64,t):.16;
    signal(old?0:taps(t,reply)+S(2.56,2.88,t));
    if(old)stage.U.uWT.value=16;
  },reflect(r:T.WebGLRenderer,f:Slate,visible:Map<T.Object3D,boolean>){
    const t=f.time;
    if(t<20.1){base.reflect(r,f,visible);return;}
    const here=stage.look,k=S(20.36,23.18,t),gold=S(24.45,24.77,t);
    const look=lerpLook(here,warm,.81*k);
    try{
      stage.U.uWT.value=t;
      stage.U.uWorldSat.value=.52+.69*k;
      stage.applyLook({...look,emisGain:6*gold});
      stage.fitShadow(f.lens.l,17,dir.set(...look.lightDir).normalize());
      signal(taps(t,echo)+S(24.19,24.42,t));
      light.intensity=31*gold;
      base.reflect(r,f,visible);
    }finally{
      signal(0);light.intensity=0;
      stage.U.uWT.value=16;
      stage.U.uWorldSat.value=.52;
      stage.applyLook(here);
      stage.fitShadow(f.lens.l,17,dir.set(...here.lightDir).normalize());
    }
  }};
}
