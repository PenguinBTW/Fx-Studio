// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { hash3 as r, smooth as s } from '../../../engine/voxel/core/math';
import { ferry, garden, observatory } from '../sets/garden';
import { Batch, garland, Glints } from '../fx/lights';
import { boat, DIAL, PAGES } from './route';
import { cyan, globe, group, honey, opal, rose, stars, type Shop } from './craft';

const {sin,cos,PI}=Math;
export function spillway(stage:VoxelStage,parent:T.Group,kit:Shop) {
  const root=group(parent);
  stage.addGrid(garden(),{parent:root}).scale.setScalar(1/3);
  const hull=stage.addGrid(ferry(),{parent:root,constLight:[15,3]});
  hull.scale.setScalar(.065);
  const gate=kit.dial(root,4.41);
  gate.base.position.set(0,4,-39.4);
  const field=stars(root,1100,22,41,12),light=new Glints(root,2200),drops=new Batch(root,1500);
  const fish=[-1,1].map((dir,i)=>{
    const g=group(root),orange=kit.paint(i?0xff682c:0xff9064,.34);
    for(let j=-5;j<6;j++){
      const h=.42-.011*j*j;
      kit.box(g,j*.093,0,0,.1,h,h*.71,j%4===0?kit.paper:orange);
    }
    for(const side of [-1,1]){
      kit.box(g,.3,.04,.115*side,.082,.082,.045,kit.dark);
      kit.box(g,-.59,.104*side,0,.25,.15,.09,orange).rotation.z=-side*.61;
    }
    g.rotation.y=i?PI:0;
    return g;
  });
  garland(root,[-12,-21,-32,-39].map(z=>[[-8,8,z],[8,8,z],1.7]));
  const lit=new T.PointLight(0xffac55,3.12,6,1.7);root.add(lit);
  return {root,tick(t:number,k:number){
    const [x,y,z]=boat(t);
    hull.position.set(x,y,z);lit.position.set(x,y+2,z+1.6);
    field(t,k,z);gate.ticks.rotation.z=.38*(t-DIAL);
    for(let i=0;i<625;i++) {
      const X=(r(i,6,7)-.5)*19, Z=(r(i,5,3)-.78)*54+z;
      const u=(r(i,4,3)+t*.69)%1, Y=10*(1-u)+.17;
      const q=.008+.042*r(i,2,4);
      if(Math.abs(X-x)<1.6 && Z>z-1)continue;
      drops.block(X,Y,Z,q,q*(3.23+2*cos(i)),q,cyan,.64+u);
      light.add(X,Y,Z,q*15,cyan,.53,1);
    }
    for(const side of [-1,1])for(let i=0;i<95;i++) {
      const u=(t*1.87+r(i,3,2))%1, d=1.79*u+.13*r(i,5,4);
      const X=x+side*(.21+d*.67),Z=z+.91-d*1.7;
      drops.block(X,.153,Z,.066*(1-u),.019,.11,cyan,1-u);
      light.add(X,.16+.37*r(i,5,55)*sin(PI*u),Z,.35,opal,(1-u)*.94);
    }
    fish.forEach((g,i)=>{
      const dir=i?1:-1,u=(t-18.21-i*1.79)/1.37;
      g.visible=u>=0&&u<=1;
      if(!g.visible)return;
      g.position.set(x+dir*(3.32-4.1*u),.21+1.59*sin(PI*u),z+1.96);
      g.rotation.z=1.14*cos(PI*u);
      for(let j=0;j<55;j++) {
        const p=Math.max(0,u-j*.005);
        light.add(x+dir*(3.32-4.1*p),.19+1.53*sin(PI*p)+.22*sin(j),z+1.9,.36,j%2?rose:opal,1.4-j/43);
      }
    });
    light.upload();drops.upload();
  }};
}

export function orrery(stage:VoxelStage,parent:T.Group,kit:Shop) {
  const root=group(parent);
  stage.addGrid(observatory(),{parent:root}).scale.setScalar(.17);
  const dial=kit.dial(root,5.92);dial.base.position.set(0,3.69,-4.81);
  const arms=[1,2].map(i=>{
    const g=group(dial.base);
    kit.box(g,0,.32,.19,.043,.79/i,.04,kit.brass);
    kit.box(g,0,.28,.22,.014,.45/i,.015,kit.light);
    kit.stud(g,0,.32+.41/i,.22,.09);
    return g;
  });
  const mechanism=[-1,1].flatMap(d=>[0,1,2].map(i=>{
    const q=kit.dial(root,[1.76,1.22,.87][i]);
    q.base.position.set(d*[5.19,6.47,4.62][i],[1.83,5.06,6.49][i],-2.77-i*.37);
    for(let j=0;j<4;j++)kit.box(q.ticks,0,0,.04,.042,1.81,.04,kit.brass).rotation.z=j*PI/4;
    return q;
  }));
  const earth=globe(stage,root,kit),density=stars(root,1800,28,36,19);
  const petals=new Glints(root,1900);
  const pointer=new T.PointLight(0x39eeee,4.65,9,1.5);root.add(pointer);
  const ring=kit.dial(root,4.28);ring.base.rotation.x=-1.57;ring.base.position.y=.16;
  return {root,tick(t:number,k:number){
    const rise=s(30.41,32.66,t), sail=s(34.36,PAGES,t);
    const tick=t-1.84*s(33.25,36.6,t);
    density(t,k);
    ring.ticks.rotation.z=tick*.36;dial.ticks.rotation.z=-.28*tick;
    arms[0].rotation.z=-tick*1.26;arms[1].rotation.z=tick*.27;
    mechanism.forEach((m,i)=>m.ticks.rotation.z=(i%2?-1:1)*tick*.83);
    earth.root.position.set(.73*rise,3.69+.81*rise,-3.26+1.17*rise);
    earth.root.scale.setScalar(.42+1.55*rise);
    earth.update(t,tick*1.13);
    pointer.position.set(1,1+rise,-.82);
    for(let i=0;i<1450;i++){
      const u=r(i,26,4),a=6*PI*u+i%3*2.094+tick*2.8, d=(1.82+2.18*u)*(.43+.57*rise);
      const x=cos(a)*d+.67*rise, y=.17+u*(4+4*rise+3*sail)+.074*sin(i+4*t);
      petals.add(x,y,-2+sin(a)*d,.18+.51*r(i,9,8),i%5?honey:cyan,(.74+.68*cos(i+3*t))*(.17+.42*rise));
    }
    petals.upload();
  }};
}
