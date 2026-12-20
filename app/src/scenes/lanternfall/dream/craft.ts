// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { hash3 as r, type V3 } from '../../../engine/voxel/core/math';
import { blueMarble } from '../sets/garden';
import { Glints } from '../fx/lights';

export type Part={root:T.Group; tick:(t:number,k:number)=>void};
export const honey:V3=[1,.49,.067], opal:V3=[1,.87,.48], cyan:V3=[.15,.97,1], rose:V3=[1,.09,.24];
export const group=(p:T.Object3D)=>{
  const g=new T.Group();p.add(g);return g;
};
const unit=new T.BoxGeometry();
const {sin,cos,PI}=Math;
export function shop(env:T.Texture) {
  const palette=new Map<number,T.MeshStandardMaterial>();
  function paint(color:number,lit=0,metal=0) {
    const key=color+1e8*lit+1e12*metal;
    if(!palette.has(key))palette.set(key,new T.MeshStandardMaterial({color,emissive:color,
      emissiveIntensity:lit,metalness:metal,roughness:metal?.25:.58,envMap:env,envMapIntensity:metal?1.14:.34}));
    return palette.get(key)!;
  }
  const brass=paint(0xffaa39,.12,.79),light=paint(0xffdb73,2.23),ice=paint(0x75fff9,1.74);
  const dark=paint(0x153059,0,.31),satin=paint(0xb52635,0,.13),paper=paint(0xffebb4,.18);
  function box(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material) {
    const m=new T.Mesh(unit,mat);p.add(m);m.scale.set(w,h,d);m.position.set(x,y,z);return m;
  }
  function hoop(p:T.Object3D,radius:number,width:number,mat:T.Material) {
    const m=new T.Mesh(new T.TorusGeometry(radius,width,8,128),mat);p.add(m);return m;
  }
  function stud(p:T.Object3D,x:number,y:number,z:number,w:number) {
    const m=group(p);m.position.set(x,y,z);m.scale.setScalar(w);
    box(m,0,0,0,1,1,.32,brass).rotation.z=PI*.25;
    box(m,0,0,.18,.65,.65,.12,ice).rotation.z=PI*.25;
    box(m,0,0,.27,.4,1.86,.1,light);box(m,0,0,.28,1.86,.4,.1,light);
    return m;
  }
  function dial(p:T.Object3D,radius:number) {
    const base=group(p);base.scale.setScalar(radius);
    hoop(base,1,.085,brass);hoop(base,.99,.067,dark).position.z=.04;
    for(const a of [.86,.94,1.04,1.12])hoop(base,a,.012,a===.94?light:brass).position.z=.104;
    const ticks=group(base);
    for(let i=0;i<60;i++) {
      const a=PI*i/30, x=sin(a),y=cos(a);
      box(ticks,.986*x,.986*y,.122,i%5?.009:.03,i%5?.052:.186,.04,i%5?paper:brass).rotation.z=-a;
      if(i%5===0)stud(ticks,x*.865,y*.865,.15,.079);
      if(i%2===0)box(ticks,x*1.103,y*1.103,0,.084,.122,.1,brass).rotation.z=-a;
    }
    return {base,ticks};
  }
  function lantern(p:T.Object3D) {
    const root=group(p);
    box(root,0,0,0,.69,.88,.69,paint(0xff741a,2.42));
    box(root,0,-.03,0,.704,.58,.704,light);
    for(const d of [-1,1]) {
      box(root,0,d*.46,0,.68,.073,.68,brass);
      for(const j of [-1,1])box(root,d*.34,0,j*.34,.041,.9,.041,satin);
    }
    box(root,0,-.67,0,.061,.37,.061,satin);stud(root,0,-.84,0,.19);
    stud(root,0,0,.36,.24);
    return root;
  }
  return {paint,brass,light,ice,dark,satin,paper,box,hoop,stud,dial,lantern};
}
export type Shop=ReturnType<typeof shop>;

export function globe(stage:VoxelStage,p:T.Group,kit:Shop) {
  const {land,clouds}=blueMarble(),root=group(p),tilt=group(root);
  tilt.rotation.z=-.32;
  const sea=stage.addGrid(land,{parent:tilt,constLight:[15,4]});
  const air=stage.addGrid(clouds,{parent:tilt,constLight:[15,1],castShadow:false});
  for(const layer of [sea,air])layer.scale.setScalar(1/24);
  const orbit=group(root);orbit.rotation.set(1.26,.12,-.37,'ZXY');
  kit.hoop(orbit,1.51,.014,kit.brass);kit.hoop(orbit,1.58,.005,kit.light);
  const luna=kit.box(orbit,0,0,0,.24,.24,.24,kit.paper);
  const sparks=new Glints(root,800);
  return {root,update(t:number,angle:number) {
    sea.rotation.y=angle;air.rotation.y=angle+.19*t;
    luna.position.set(1.51*cos(angle*1.6),1.51*sin(angle*1.6),0);
    luna.rotation.set(t*.38,angle,.16);
    for(let i=0;i<320;i++) {
      const a=i*2.4+t*.2, d=1.018+.13*r(i,4,1);
      const y=2*r(i,3,2)-1, rad=Math.sqrt(1-y*y);
      sparks.add(d*rad*sin(a),y*d,d*rad*cos(a),.16,i%3?cyan:opal,.6+.51*sin(i+t*5));
    }
    sparks.upload();
  }};
}

export function stars(parent:T.Group,n:number,width:number,depth:number,height:number) {
  const f=new Glints(parent,n);
  return (t:number,k:number,mid=0)=>{
    for(let i=0;i<n;i++){
      const dist=r(i,3,12);
      const x=(r(i,1,53)-.5)*width+.47*sin(i+1.48*t);
      const y=(r(i,4,63)-.3)*height+.34*sin(i+2.1*t);
      const u=.5+.5*cos(i*7.74+3.1*t);
      f.add(x,y,mid+(dist-.82)*depth,(.21+.61*u)*(1+.23*k),i%4?opal:cyan,.84*u+.2*k);
    }
    f.upload();
  };
}
