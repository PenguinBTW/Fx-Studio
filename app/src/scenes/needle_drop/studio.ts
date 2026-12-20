// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Grid} from '../../engine/voxel/core/grid';
import {smooth as s,type V3} from '../../engine/voxel/core/math';

export {T,s,Grid,type V3};
export {rng,lerp as mix,clamp,easeOutBack as spring} from '../../engine/voxel/core/math';
export const {sin,cos,PI,abs,exp,pow}=Math;
export const gold=0xffb446,ivory=0xffefd1,rose=0xf22b48,ink=0x1c172c,mint=0x1ecfc0;
export const hit=(t:number,b:number,d=.09)=>exp(-(((t-b)/d)**2));
export type Parent=T.Object3D;
export function node(p:Parent,x=0,y=0,z=0){
  const a=new T.Group();p.add(a);a.position.set(x,y,z);return a;
}
const unit=new T.BoxGeometry();
const round=new RoundedBoxGeometry(1,1,1,2,.069);
const disk=new T.CylinderGeometry(1,1,1,64).rotateX(PI/2);
const enamel=new Map<string,T.MeshPhongMaterial>();
export function paint(color:number,light=.04){
  const id=color+':'+light;
  let m=enamel.get(id);
  if(!m){
    m=new T.MeshPhongMaterial({color,emissive:color,emissiveIntensity:light,
      specular:color===gold?0xffebb5:0x524038,shininess:color===gold?49:29});
    enamel.set(id,m);
  }
  return m;
}
export function mesh(p:Parent,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
  const a=new T.Mesh(g,m);a.position.set(x,y,z);p.add(a);
  a.castShadow=a.receiveShadow=true;
  return a;
}
export function box(p:Parent,c:number,x:number,y:number,z:number,w:number,h:number,d:number,light=.04,soft=false){
  const a=mesh(p,soft?round:unit,paint(c,light),x,y,z);
  a.scale.set(w,h,d);return a;
}
export function disc(p:Parent,c:number,x:number,y:number,z:number,r:number,depth:number,light=.04){
  const a=mesh(p,disk,paint(c,light),x,y,z);
  a.scale.set(r,r,depth);return a;
}
export function hoop(p:Parent,c:number,x:number,y:number,z:number,r:number,tube:number,light=.04){
  return mesh(p,new T.TorusGeometry(r,tube,10,80),paint(c,light),x,y,z);
}
export function wire(p:Parent,c:number,points:V3[],radius:number,light=.04,n=72){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  return mesh(p,new T.TubeGeometry(path,n,radius,8),paint(c,light));
}
export function daisy(p:Parent,x:number,y:number,z:number,r:number){
  const a=node(p,x,y,z);
  for(let i=0;i<8;i++){
    const b=node(a);b.rotation.z=i*PI/4;
    box(b,i%2?0xfff7d8:0xfffee6,0,r*.65,0,r*.39,r*.69,r*.19,.35);
  }
  box(a,gold,0,0,r*.13,r*.76,r*.76,r*.24,.68);
  box(a,0xffef78,-r*.12,r*.13,r*.27,r*.26,r*.26,r*.08,.64);
  return a;
}

export class Set {
  root=new T.Group();
  grids:{grid:Grid,node:Parent}[]=[];
  moves:((t:number)=>void)[]=[];
  grid(g:Grid,p:Parent=this.root){this.grids.push({grid:g,node:p});}
  pose(t:number){for(const fn of this.moves)fn(t);}
}
