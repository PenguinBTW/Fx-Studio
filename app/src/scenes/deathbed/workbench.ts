// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type { VoxelStage } from '../../engine/voxel/render/stage';
import type { Slate } from './marks';

export type Root=T.Object3D;
export type SetBuilder=(stage:VoxelStage,root:T.Group)=>(frame:Slate)=>void;
export function group(parent:Root,x=0,y=0,z=0) {
  const g=new T.Group(); parent.add(g); g.position.set(x,y,z);return g;
}
export function paint(color:number,lit=0) {
  return new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:lit});
}
export function mesh<G extends T.BufferGeometry,M extends T.Material>(parent:Root,geo:G,mat:M,x=0,y=0,z=0){
  const o=new T.Mesh(geo,mat);
  o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;
}
export function box(parent:Root,x:number,y:number,z:number,w:number,h:number,d:number,c:number|T.Material,e=0) {
  return mesh(parent,new T.BoxGeometry(w,h,d),typeof c==='number'?paint(c,e):c,x,y,z);
}
export function tube(parent:Root,a:T.Vector3,b:T.Vector3,width:number,c:number,e=0) {
  const v=b.clone().sub(a),m=box(parent,0,0,0,width,v.length(),width,c,e);
  m.position.lerpVectors(a,b,.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  return m;
}
export function noise(x:number,z:number,y=0){
  const q=Math.sin(382.35*x+z*73.52+y*135.242+1.743)*89432.31;
  return q-Math.floor(q);
}
/** One draw call for a detailed miniature, with grain picked per sliver. */
export class Chips {
  private items:{matrix:T.Matrix4;c:number}[]=[];
  add(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rz=0,ry=0,rx=0) {
    const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).scale(new T.Vector3(w,h,d));
    matrix.setPosition(x,y,z);this.items.push({matrix,c});
  }
  cast(parent:Root,e=0) {
    const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),this.items.length);
    this.items.forEach(({matrix,c},i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(c).multiplyScalar(1+e));});
    m.castShadow=m.receiveShadow=true; parent.add(m);return m;
  }
}
export function poppy(parent:Root){
  const b=new Chips();
  for(let i=0;i<10;i++)b.add(.018*Math.sin(i*.7),-.332+i*.048,0,.048,.051,.06,i<7?0x32612b:0x59881e);
  for(const j of [-1,1])for(let i=0;i<4;i++)b.add(j*(.034+.047*i),-.262+i*.046-.034*j,0,.063,.084,.055,i%2?0x9fce39:0x417522);
  [' rrr  rr ','rspsrrssr','rsrrrrrsr','rrgyyyrrr',' drrgrrd ','  ddddd  '].forEach((row,i)=>{
    for(let x=0;x<row.length;x++){
      const c=({r:0xfa0e20,d:0x980824,s:0xff5043,p:0xffbb87,g:0x631224,y:0xffbb0d} as Record<string,number>)[row[x]];
      if(c)b.add((x-4)*.051,.341-i*.051,0,.052,.052,.086+.045*Math.sin(x*.41+i*.17),c);
    }
  });
  return b.cast(parent,.68);
}
