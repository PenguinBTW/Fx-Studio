// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { assemble } from '../../engine/voxel/core/assembly';
import { lerpLook, type Look } from '../../engine/voxel/render/looks';
import type { VoxelStage } from '../../engine/voxel/render/stage';
import { river } from '../deathbed/bend';
import { lighting } from '../deathbed/light';
import { cos, hand, sin, S, type Slate } from '../deathbed/marks';
import { sails } from '../deathbed/valley';
import { box, Chips, group, noise, paint, type Root } from '../deathbed/workbench';
import { gate, lightTime, placeTime, shore } from './gate';
import { building, taps } from './signal';
import { summer } from './summer';

function beacon(root:Root){
  const post=group(root,-4.24,.76,-.75);
  const bronze=0x6f381e;
  const casing=new Chips();
  for(const s of [-1,1]){
    for(const j of [-1,1])casing.add(.145*s,.21,.145*j,.035,.38,.035,bronze);
    casing.add(0,.21+.2*s,0,.38,.062,.38,bronze);
    casing.add(0,.21+.14*s,0,.343,.017,.343,0xe09230);
  }
  casing.add(0,.48,0,.19,.11,.19,bronze);
  casing.cast(post);
  const wick=paint(0xffaf42);
  box(post,0,.208,0,.284,.351,.284,wick);
  const pool=new T.PointLight(0xff942e,0,4);
  post.add(pool);pool.position.set(.24,.24,.29);
  return (k:number)=>{
    wick.color.setRGB(.042+.87*k,.021+.38*k,.013+.03*k);
    wick.emissiveIntensity=k*12;
    pool.intensity=k*4.5;
  };
}

function garlands(parent:Root){
  const wire=new Chips();
  const bulbs=Array.from({length:21},()=>new Chips());
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const start=j===0?0:14+(j-1)*16;
    const n=j===0?14:16;
    const y0=[16,20,13,16][j],y1=[20,13,16,13][j];
    for(let i=0;i<n*4;i++){
      const k=i/(n*4),x=side*(start+k*n),z=-15-j;
      const y=y0+(y1-y0)*k-(4+j*.25)*sin(k*Math.PI);
      wire.add(x,y,z,.31,.087,.1,0x4b2b23,side*Math.atan((y1-y0-(4+j*.25)*Math.PI*cos(k*Math.PI))/n));
      if(i%5)continue;
      wire.add(x,y-.3,z,.06,.63,.06,0x4b2b23);
      wire.add(x,y-.55,z,.47,.13,.48,0x482831);
      wire.add(x,y-1.22,z,.46,.09,.46,0x482831);
      bulbs[Math.floor(Math.abs(x)/3)].add(x,y-.88,z,.36,.59,.37,i%3?0xffaa38:0xff6723);
    }
  }
  wire.cast(parent);
  const lights=bulbs.map(b=>b.cast(parent));
  return (t:number)=>{
    parent.scale.y=Math.max(.001,S(124.12,125.65,t));
    lights.forEach((l,i)=>{
      const k=S(134.18+i*.114,134.38+i*.114,t);
      l.material.color.setScalar(.076+17*k);
    });
  };
}

export function lakeLook(f:Slate):Look{
  const L=lighting(f);
  if(f.set!=='crossing'||f.time<106)return {...L};
  const night=S(1.05,1.9,f.sun??0),phase=6*Math.PI*S(120.11,127.27,f.time);
  const day=lerpLook(L,{...L,fogDensity:.006,sunDir:[.66*sin(phase),-.44*cos(phase),-.82]},S(119.54,120.44,f.time));
  const view=lerpLook(day,{...L,mid:[.041,.092,.232],zenith:[.005,.012,.053],horizon:[.25,.373,.62],
    fogDensity:.0039,fog:[.069,.14,.35],light:[1.03,1.56,3.42],lightDir:[-.59,.57,.65],
    hemiSky:[.35,.49,.83],hemiGround:[.29,.24,.41],hemi:1.13,moonDir:[.49,.237,-.86],moonSize:.033,
    cloud:[.2,.295,.5],cloudShade:[.09,.14,.31],clouds:.59,moon:1,stars:1.9,sunSize:.032,
    flatAmb:[.022,.043,.078],blockLight:[.27,.19,.15],rays:0},night);
  return {...view,post:{...view.post,bloom:.205,bloomThreshold:1.54,halation:.048,vignette:.34}};
}

export function remember(stage:VoxelStage,root:T.Group){
  const base=river(stage,root),fire=beacon(root);
  const town=group(root),island=shore();
  const past=summer(town,island);
  const sill=new T.PointLight(0xff912d,0,5.4);
  sill.position.set(-1.5,4.89,-19.36);
  town.add(sill);
  const window=(x:number,y:number,z:number):[number,number]=>[lightTime(x,y,z),1000];
  stage.addGrid(island,{parent:town,emisWindow:window});
  const mill=sails(town,28.5,12.7,-9.38);
  const stone=gate(),wall=group(town);
  const held=group(town);
  const timber=new Chips();
  timber.add(0,0,0,.36,.36,.36,0x286262);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const c=[0x489d95,0x337470,0x194b52,0x3a8684][Math.floor(noise(i,j)*4)];
    timber.add(i*.072,j*.072,0,.071,.071,.363,c);
    timber.add(0,j*.072,i*.072,.363,.071,.071,c);
    timber.add(j*.072,0,i*.072,.071,.363,.071,c);
  }
  timber.cast(held);
  const {flights,span}=assemble(stone,placeTime,
    (x,y,z)=>[.76*x+noise(x,y)*4-2,.53*y,-10-4*noise(x,z)],.55);
  // Tie the leading stones of each course to her actual wrist at release.
  for(const [i,f] of flights.entries())if(i%34===0){
    f.p0=hand(building(f.t0).cast[0]!);f.s0=.29;f.spin=.45;
  }
  stage.addGrid(stone,{parent:wall,span,emisWindow:window});
  stage.addFlights(flights,{parent:wall});
  const strands=garlands(group(wall));
  const dir=new T.Vector3();
  const water=base.water.uniforms;
  const sunset:Look={...lighting({sun:1} as Slate),fogDensity:.0036,
    fog:[1.09,.46,.129],sunDir:[-.465,.247,-.86],lightDir:[-.6,.34,.44],
    light:[5.8,2.84,1.13],emisGain:5,hemi:1.46,mid:[1.26,.37,.153],
    horizon:[2.56,1.2,.42],halo:[5,2.16,.7],sunSize:.036};
  function light(L:Look,f:Slate){
    stage.applyLook(L);
    stage.fitShadow(f.lens.l,f.lens.shadowExt??17,dir.set(...L.lightDir).normalize());
  }
  function tick(f:Slate){
    base.tick(f);
    const t=f.time,old=f.set==='crossing'&&t>106;
    town.visible=old||f.set==='crossing';
    base.bank.visible=base.rotor.visible=!town.visible;
    wall.visible=old&&t>119.55;
    held.visible=t>=119.8&&t<127.56;
    if(held.visible){
      held.position.set(...hand(f.cast[0]!));
      held.scale.setScalar(Math.max(.001,S(119.83,120.29,t)*(1-S(127.03,127.52,t))));
      held.rotation.y=t*.83;
    }
    water.calm.value=.86;
    water.amber.value=S(133,136.8,t);
    mill.rotation.z=old?.32:t*.57;
    if(wall.visible)strands(Math.min(130,t));
    fire(old?0:f.set==='crossing'?taps(t,28.94)+S(29.83,30.06,t):.14);
    // Timed panes also change albedo. Stop the present-day build clock
    // after the last stone so even the unlit glass stays dark above water.
    if(town.visible)stage.U.uWT.value=old?Math.min(t,130):500;
    if(!old)wall.visible=false;
    if(old){
      stage.U.uWorldSat.value=.85-.41*S(1.1,1.91,f.sun??0);
      // The ordinary world never gets its light back, including after the last bar.
      stage.U.uEmisGain.value=0;
    }
  }
  function reflect(r:T.WebGLRenderer,f:Slate,visible:Map<T.Object3D,boolean>){
    const t=f.time;
    if(t<131||f.set!=='crossing'){base.reflect(r,f,visible);return;}
    const here=stage.look,sat=stage.U.uWorldSat.value;
    const k=S(133.38,136.93,t),old=mill.rotation.z;
    try{
      const bloom={...lerpLook(here,sunset,k),emisGain:5*S(133.12,133.48,t)};
      stage.U.uWT.value=t;
      sill.intensity=12*S(133.33,133.51,t);
      stage.U.uWorldSat.value=sat+(1.22-sat)*k;
      light(bloom,f);
      if(t>133.75){
        visible.set(past.memory,true);
        past.play(t);
      }
      mill.rotation.z=old+.83*(t-133.61)*S(133.61,134.94,t);
      fire(taps(t,131.7)+S(132.62,132.93,t));
      strands(t);
      base.reflect(r,f,visible);
    }finally{
      stage.U.uWT.value=130;
      sill.intensity=0;
      light(here,f);
      stage.U.uWorldSat.value=sat;
      stage.U.uEmisGain.value=0;
      mill.rotation.z=old;
      fire(0);
      strands(130);
    }
  }
  return {...base,tick,reflect};
}
