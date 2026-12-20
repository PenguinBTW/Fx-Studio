// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { hash3 as r, smooth as s, type V3 } from '../../../engine/voxel/core/math';
import { leviathan } from '../sets/whale';
import { skyIsle } from '../sets/theatre';
import { Glints, Batch } from '../fx/lights';
import { flight, offering, whale } from './route';
import { cyan, globe, group, honey, opal, rose, type Shop } from './craft';

const {cos,sin,PI}=Math;
export function airship(stage:VoxelStage,parent:T.Group,kit:Shop) {
  const root=group(parent), ship=group(root);
  const {g,fin,tail}=leviathan();
  stage.addGrid(g,{parent:ship,constLight:[15,1]}).scale.setScalar(.14);
  const wings=[-1,1].map((d,i)=>{
    const f=stage.addGrid(fin,{parent:ship,constLight:[15,1]});
    f.scale.set(.14*d,.14,.14);f.position.set(d*2.08,-.25,1.09);return f;
  });
  const flukes=stage.addGrid(tail,{parent:ship});flukes.scale.setScalar(.14);flukes.position.set(0,.64,-7.21);
  const world=globe(stage,root,kit),swarm=new Glints(root,8600), lights=new Batch(root,3900);
  const moonlight=new T.PointLight(0xff9f2a,4,9,1.5);root.add(moonlight);
  const gift=kit.lantern(root);
  const fleets=[0,1,2].map(i=>stage.addGrid(skyIsle(i),{parent:root}));
  const islands=Array.from({length:46},(_,i)=>{
    const id=i%3, isle=i<3?fleets[id]:new T.Group().copy(fleets[id]);
    if(i>=3)root.add(isle);
    const d=i%2?-1:1;
    const near=i%5===0;
    const x=d*(near?20:28+r(i,5,98)*42);
    const y=near?-16+9*sin(i*2):-30+41*r(i,32,5);
    const size=near?.33:.31+r(i,12,4)*.39;
    isle.scale.setScalar(size);isle.rotation.y=i*.89;
    isle.traverse(m=>{if(m instanceof T.Mesh)m.castShadow=near;});
    return {isle,x,y,size,near};
  });
  const gates=[10,38,71,132].map((at,i)=>{
    const g=kit.dial(root,10+i*.96);
    g.base.rotation.z=.46*i;
    for(const d of [-1,1]) {
      const lamp=kit.lantern(g.base);
      lamp.position.set(.7*d,.15,0);lamp.scale.setScalar(.134);
      kit.box(g.base,.7*d,.45,0,.006,.54,.006,kit.brass);
    }
    return {...g,at};
  });
  const bursts:[number,number,number,number,number,V3][]=[
    [82.67,13,7,-17,6.45,rose],[83.33,-12,10,-22,8,cyan],[84.67,-17,6,-17,9,honey],
    [85.33,15,11,-14,7,opal],[86.67,-9,12,-14,6.41,rose],[87.34,22,9,-24,12,cyan],[88,-17,3,-16,9,honey],
  ];
  return {root,tick(t:number,k:number){
    const [x,y]=whale(t),zOffset=flight(t), sunset=s(77.8,82.44,t), release=s(82.34,87.33,t);
    ship.position.set(x,y,0);
    wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(.36*sin(2.356*t+i*.16)-.06));
    flukes.rotation.x=.32*sin(2.356*t-1.1);
    const lamp=offering(t);
    gift.position.set(...lamp);gift.rotation.y=.24*sin(t*2.14);
    gift.scale.setScalar(.59*s(80.38,81.56,t)+.32*release);
    moonlight.position.set(lamp[0],lamp[1],lamp[2]+.3);
    moonlight.intensity=2.49+3.88*gift.scale.x+.66*k;
    const planet=s(72.79,76.28,t),behind=s(78.69,82.63,t);
    world.root.position.set(-8+planet*2,5+planet*5.4+behind*20,-46+27*planet);
    world.root.scale.setScalar(3.22+planet*4.3);
    world.update(t,1.32+.58*t-.98*s(76.1,78.89,t));
    gates.forEach((gate,i)=>{
      gate.base.position.set(0,1.45,zOffset-gate.at);
      gate.ticks.rotation.z=.29*t;
    });
    islands.forEach(({isle,x:X,y:Y,near,size},i)=>{
      const z=48-((i*34.77-zOffset+690)%230),mid=Y+1.8*sin(t*1.06+i);
      isle.position.set(X,mid,z);
      if(!near)return;
      for(let j=0;j<65;j++){
        const p=(t*.5+r(i,j,7))%1;
        const w=X+size*(9+2*sin(j));
        lights.block(w,mid-16*p,z+size*7,.39,1.24,.31,cyan,.81-.66*p);
        swarm.add(w,mid-16*p,z+size*7,.84,cyan,.6);
      }
    });
    // Ribbon of the slipstream stays joined to each beating fin.
    for(let i=0;i<1780;i++) {
      const u=i/1780,d=i%2?1:-1;
      const v=t-u*1.72;
      const [px,py]=whale(v),ang=.36*sin(2.356*v+(d===1?.16:0))-.06;
      const X=px+d*(2.08+3.41*cos(ang)+u*6.9)+.41*u*sin(i*7);
      const Y=py+.81+3.41*sin(ang)+u*(1.3*cos(i)+.64*sin(i*4));
      swarm.add(X,Y,-2.35-u*27,.26+.78*r(i,7,1),i%4?cyan:opal,.92*(1-u));
    }
    for(let i=0;i<1300;i++){
      const z=19-(i*7.3-zOffset*1.16+950)%95, X=(r(i,5,3)-.5)*72,Y=39*(r(i,9,8)-.54);
      if(z>0&&Math.abs(X-x)<3.2)continue;
      swarm.add(X,Y,z,.76+1.81*r(i,9,3),i%3?opal:cyan,(.51+.46*sin(i+t*4))*(1+sunset));
    }
    if(sunset)for(let i=0;i<481;i++) {
      const u=s(80.23+4.71*r(i,7,89),88.99+3*r(i,5,17),t);
      const z=-59+59*r(i,7,23),side=i%2?1:-1;
      const X=side*(4.66+41*r(i,2,21))+.81*sin(i+t*1.5);
      const Y=-18-r(i,5,4)*13+(u*53+1.32*sin(i+t))*(.61+.47*r(i,7,6));
      const w=.23+.69*r(i,0,8),c=[honey,honey,rose,opal][i%4],a=i+t*.51;
      lights.block(X,Y,z,w,w*1.3,w,c,2.6,a);
      lights.block(X,Y-.22*w,z,w*1.05,.49*w,w*1.05,opal,3.7,a);
      for(const d of [-1,1])lights.block(X,Y+d*.7*w,z,.87*w,.12*w,.87*w,c,.19,a);
      lights.block(X,Y-w,z,.14*w,.44*w,.14*w,c,1.6,a);
      swarm.add(X,Y,z+w*.75,w*5.25,c,.88,0);
    }
    for(const [start,cx,cy,cz,rad,color] of bursts){
      const dt=t-start;
      if(dt<0||dt>2.2)continue;
      for(let i=0;i<98;i++)for(let j=0;j<6;j++){
        const a=i*2.4,age=Math.max(0,dt-.023*j),d=rad*(1-Math.exp(-2.65*age))*(.38+.71*r(i,8,2));
        swarm.add(cx+d*sin(a),cy+d*cos(a)-age*age*2.32,cz+3*sin(i),1.52-.15*j,color,
          (1-s(.64,2.2,dt))*(1-j/6)*2.64);
      }
    }
    // The final constellation is the stitch from the hat, drawn by the fleet.
    for(let i=0;i<990 && t>84.6;i++) {
      const a=i*2*PI/990, u=s(84.61+1.52*r(i,4,11),87.94,t);
      const d=7.56+sin(i*7.13)*.16, X=sin(a)**3*d,Y=cos(a)**3*d;
      swarm.add(X+(1-u)*sin(i)*28,5.7+Y-(1-u)*(10+20*r(i,3,4)),-7-5*(1-u),1.1+.47*cos(i+t*5),opal,u*1.92);
    }
    swarm.upload();lights.upload();
  }};
}
