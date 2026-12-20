// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { wordCells } from '../../engine/voxel/core/font';
import type { VoxelStage } from '../../engine/voxel/render/stage';
import { Chips, group, noise, box, poppy } from './workbench';
import { S, cos, sin, type Slate } from './marks';

// Surround the sign with a second course of darker bricks. Each column
// comes from another piece of the building, not from the direction of the eye.
function sign(root:T.Object3D,name:string,unit:number) {
  const {width,cells}=wordCells(name,'block');
  const sign=group(root),halo=new Set<string>();
  const columns=Array.from({length:width+2},()=>new Chips());
  for(const [x,y] of cells){
    const p=x-(width-1)/2;
    columns[x+1].add(p,y+.5,0,1.012,1.01,1.4,noise(x,y)>.34?0xfff7d9:0xffe6ac);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)halo.add(`${x+i}:${y+j}`);
  }
  for(const key of halo){
    const [x,y]=key.split(':').map(Number);
    columns[x+1].add(x-(width-1)/2,y+.5,-.76,1.01,1.01,1.22,y<0?0x582630:0x9c3724);
  }
  const letters=columns.map(v=>v.cast(sign,.74));
  sign.scale.setScalar(unit);
  return {sign,play(t:number,on:number,off:number){
    sign.visible=t>on-.29&&t<off+.52;
    if(!sign.visible)return;
    letters.forEach((o,i)=>{
      const phase=i/letters.length, k=S(on-.29+.24*phase,on+.15+.25*phase,t),leave=S(off+.16*phase,off+.38+.14*phase,t);
      const q=1-k+leave;
      o.position.set(sin(i*13)*q*5,(15+noise(i,0)*13)*q,-11*q);
      o.rotation.z=q*(phase-.5);
      o.scale.setScalar(Math.max(.0001,1-q));
    });
  }};
}

export function keepsakes(stage:VoxelStage){
  const root=group(stage.S);
  const future=sign(root,'family',.218);
  future.sign.position.set(.66,3.39,1.82);
  const vase=group(root,.174,1.116,1.146);
  for(let j=0;j<6;j++){
    const d=.155+.013*j;
    box(vase,0,.017+j*.029,0,d,.03,d,j===4?0xffedb9:j<4?0x175671:0x2a7293,.24);
  }
  const flower=poppy(root);
  const print=group(root,1.65,1.275,1.24);
  box(print,0,0,0,.898,.566,.017,0xfff5d8,.38);
  const scene=new Chips();
  scene.add(0,.026,.012,.831,.438,.01,0x69b5e0);
  for(let i=-18;i<=18;i++){
    const h=.09+.073*noise(i,2);
    scene.add(i*.022,-.195+h/2,.018,.022,h,.012,0x437139);
    scene.add(i*.022,-.158,.024,.022,.072,.012,0x90be4d);
    if(i%5===0)scene.add(i*.022,.182,.027,.108,.03,.012,0xfff9eb);
  }
  for(const j of [-1,1]){
    const x=j*.085;
    scene.add(x,.064,.044,.137,.127,.02,0xf6b180);
    scene.add(x,.119,.058,.154,.047,.018,j>0?0x44222a:0xffad19);
    scene.add(x,-.044,.039,.132,.111,.026,j>0?0x158ae0:0xff9e14);
    for(const k of [-1,1]){
      scene.add(x+.033*k,.057,.06,.018,.027,.011,0x23162c);
      scene.add(x+.026*k,-.126,.047,.041,.072,.017,0x243151);
    }
    scene.add(x+j*.101,-.009,.054,.055,.15,.022,j>0?0x158ae0:0xff9e14,-j*.62);
  }
  scene.cast(print,.71);
  print.rotation.x=-.31;print.rotation.y=.12;
  const ink=group(root,-.04,1.125,1.51);
  ink.rotation.y=-.12;
  const couple=[-1,1].map(j=>{
    const player=group(ink,j*.117,0,0);
    const sk=new Chips(),edge=0x302439;
    for(const k of [-1,1]){
      sk.add(k*.055,0,-.269,.009,.003,.102,edge);
      sk.add(0,0,-.269+k*.054,.115,.003,.009,edge);
      sk.add(k*.022,0,-.265,.008,.004,.021,edge);
      sk.add(k*.025,0,-.099,.012,.004,.061,edge);
      sk.add(k*.069,0,-.161,.016,.004,.087,edge,0,k*.42);
    }
    sk.add(0,0,-.179,.095,.004,.084,j>0?0x2475ab:0xe08120);
    sk.add(0,0,-.313,.122,.004,.028,j>0?0x442228:0xf68218);
    sk.cast(player,.31);
    return player;
  });
  const ivy=new Chips();
  for(let j=0;j<210;j++) {
    const x=(j%2?-1:1)*(.92+noise(j,33)*14);
    const z=j%3?.73:-.72, h=noise(j,25)*.35;
    ivy.add(x,.268-h*.41,z,.084,h,.074,j%4?0x61812c:0x8da52d,.27*sin(x*9));
    if(j%5===1)ivy.add(x,.31,z,.089,.11,.11,j%2?0xf78561:0xffbc3c);
  }
  const vines=ivy.cast(root);
  return (f:Slate)=>{
    const t=f.time;
    print.visible=!!f.slide;
    ink.visible=f.set==='desk'&&t>126;
    couple.forEach((m,i)=>{
      const k=S(129.57+i*.22,130.29+i*.22,t);
      m.scale.setScalar(Math.max(.00001,k));
    });
    future.play(t,37.45,39.25);
    vase.visible=f.set==='desk'&&t>45&&t<54;
    vines.visible=f.set==='crossing'&&t>106;
    flower.visible=f.set==='desk'&&t>126;
    flower.position.set(-.56,1.17,1.65);
    flower.rotation.set(-1.57,0,-.64+.02*cos(t));
    flower.scale.setScalar(.54);
  };
}
