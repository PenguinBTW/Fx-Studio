// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { B } from '../../engine/voxel/core/blocks';
import { poseMatrix } from '../../engine/voxel/core/math';
import { partPoses } from '../../engine/voxel/core/rig';
import type { VoxelStage } from '../../engine/voxel/render/stage';
import { island } from '../catch_me/island';
import { travel } from '../catch_me/score';
import { meadow } from '../catch_me/sky';
import { Chips, group, noise } from '../deathbed/workbench';
import { cos, S, sin, type Slate } from '../deathbed/marks';
import { amber, frost, offset, period, pov } from './score';

export function seasons(stage:VoxelStage,root:T.Group){
  const track=group(root),grow=meadow(stage,track),trim=group(track);
  const {garden}=island(),white=new Chips(),rust=new Chips();
  garden.each((x,y,z,id)=>{
    if(id===B.cherry_leaves){
      const r=noise(x,y,z);
      rust.add(x+.5,y+.5,z+.5,1.012,1.013,1.012,r<.33?0xce471d:r<.59?0xff8111:0xffbc25);
      for(let i=0;i<7;i++){
        const a=noise(x+i,y),b=noise(z,i),color=i%2?0xffdb5e:0x9d3414;
        rust.add(x+.13+.72*a,y+.12+.76*b,z+1.012,.2,.22,.014,color);
        rust.add(x+(x<0?1.012:-.012),y+.13+.72*a,z+.12+.76*b,.014,.18,.245,color);
      }
    }
    if(garden.get(x,y+1,z)||y< -1)return;
    const j=noise(x,z,y),k=noise(z,y);
    if(y<0&&Math.abs(x+.5)<1.1)return;
    white.add(x+.5,y+1.02,z+.5,1.003,.061+j*.065,1.003,j<.5?0xd8edff:0xf5faff);
    if(y===-1&&z>0)for(let i=0;i<4;i++)
      rust.add(x+noise(i,x,z),.019,z+noise(y,i,x),.13,.02,.22,
        k>.5?0xfcbc25:0xc13d0c,.05,j*6+i);
  });
  const rime=white.cast(trim,1.1),leaf=rust.cast(trim,.19);
  const swirl=(snow:boolean)=>{
    const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),snow?1090:580);
    root.add(m);
    m.frustumCulled=false;
    for(let j=0;j<m.count;j++)m.setColorAt(j,new T.Color(snow?0xeaf9ff:[0xffbd21,0xff6609,0xf74a1a][j%3]).multiplyScalar(snow?2.5:1.1));
    const tr=new T.Object3D();
    return (t:number,level:number)=>{
      m.visible=level>.001;
      if(!m.visible)return;
      for(let i=0;i<m.count;i++){
        const u=(noise(i,2)+t*(.29+.23*noise(7,i)))%1;
        const z=2.59-noise(8,i)*13;
        const x=noise(i,12)*15-7.5+1.22*sin(t*2.7+i);
        const size=(.037+.13*noise(i,27))*level*S(0,.08,u)*(1-S(.9,1,u))
          *(z>.25?S(.93,1.41,Math.abs(x)):1);
        tr.position.set(x,6.8-7.3*u,z);
        tr.rotation.set(i+t*2.71,i+t*4.3,t*5.81+i);
        if(snow)tr.scale.setScalar(size*.54);
        else tr.scale.set(size,size*.54,size*.13);
        tr.updateMatrix();m.setMatrixAt(i,tr.matrix);
      }
      m.instanceMatrix.needsUpdate=true;
    };
  };
  const snow=swirl(true),wind=swirl(false);
  for(const m of [rime,leaf]){
    m.material.transparent=true;
    m.material.depthWrite=false;
    m.castShadow=false;
  }
  return (t:number,v:Slate)=>{
    grow(v);track.position.z=-offset(t);
    trim.position.z=-travel(v.build!);
    const a=amber(t),w=frost(t);
    rime.visible=w>0;leaf.visible=a>0;
    rime.material.opacity=w;leaf.material.opacity=a;
    stage.U.uTintGrass.value.setRGB(.81+.54*a,1-.51*a,.54-.43*a+.5*w);
    stage.U.uTintFoliage.value.setRGB(.73+1.12*a,.97-.61*a,.45-.41*a+w*.63);
    snow(t,w);wind(t,a);
  };
}

// The wrist lives in the camera's near field, independently of the sky
// plane, so the retreating sleeve can pass underneath her foreshortened arm.
export function glove(root:T.Group){
  const hand=group(root),knit=new Chips();
  knit.add(0,0,.068,.204,.205,.136,0xda8755);
  knit.add(0,0,.15,.218,.221,.039,0xd86b10);
  knit.add(0,0,.194,.22,.222,.028,0xffce38);
  knit.add(0,0,.25,.221,.223,.084,0xff9411);
  knit.add(0,0,.321,.223,.224,.065,0xfff6c9);
  knit.add(0,0,.396,.225,.225,.089,0xffc129);
  knit.add(0,0,.59,.224,.224,.326,0xff9311);
  for(let i=0;i<32;i++)knit.add(.048*(i%4-1.5),.113,.212+Math.floor(i/4)*.052,
    .045,.006,.039,i%5?0xffbe26:0xffe465);
  const sleeve=knit.cast(hand,.14);
  sleeve.castShadow=sleeve.receiveShadow=false;
  const tmp=new T.Vector3(),eyes=new Chips();
  for(const s of [-1,1]){
    eyes.add(2*s,3.73,4.023,2.01,1.47,.04,0xfff6ed);
    eyes.add(1.55*s,3.84,4.06,1.13,1.6,.035,0x152739);
    eyes.add(1.57*s,3.32,4.084,.87,.45,.022,0x206194);
    eyes.add(1.55*s-.28,4.27,4.089,.43,.43,.019,0xffffff);
    eyes.add(2*s,5.23,4.05,1.94,.26,.056,0x6c2f23,-s*.22);
  }
  eyes.add(0,1.38,4.04,1.99,1.22,.04,0x641f24);
  eyes.add(0,.96,4.08,1.48,.42,.043,0xfe877b);
  const face=eyes.cast(root);
  face.matrixAutoUpdate=false;
  face.castShadow=false;
  return (t:number,cam:T.PerspectiveCamera,v:Slate)=>{
    hand.visible=pov(t);
    face.visible=hand.visible;
    if(!hand.visible)return;
    const a=v.cast[0]!;
    poseMatrix(partPoses(a.pl,a.pose).head,face.matrix.elements);
    face.matrixWorldNeedsUpdate=true;
    const u=t>10?t-period:t;
    const extend=S(-.31,.076,u),miss=S(.076,.26,u);
    tmp.set(-.227+.136*extend-.34*miss,-.336+.17*extend-.17*miss,-.71-.17*extend);
    hand.position.copy(tmp).applyQuaternion(cam.quaternion).add(cam.position);
    hand.quaternion.copy(cam.quaternion);
    hand.rotateX(.77);hand.rotateY(-.38);hand.rotateZ(.34+.12*sin(u*9));
  };
}
