// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Grid } from '../../engine/voxel/core/grid';
import { hash3, type V3 } from '../../engine/voxel/core/math';
import type { VoxelStage } from '../../engine/voxel/render/stage';
import { sin, cos, PI, tau } from './clock';

export type Parent=T.Object3D;
export type Tick=(t:number)=>void;
export type Stage=VoxelStage;
export const red=0xf52e48, pink=0xff81a1, wine=0x981a43, cream=0xffefc5, white=0xfff9ec,
  mint=0x46dfc5, sea=0x057980, blue=0x1166a5, ink=0x22162f, lemon=0xffc338, gold=0xde7629;
export const sweets=[red,lemon,mint,cream,pink,0x598fff];
export const rand=(n:number,s=0)=>hash3(n,81+s,7919);
export function part(parent:Parent,x=0,y=0,z=0,size=1) {
  const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(size);parent.add(g);return g;
}
export function model(stage:Stage,parent:Parent,g:Grid,scale:number,x=0,y=0,z=0,shadow=true) {
  const obj=part(parent,x,y,z,scale),chunks=stage.addGrid(g,{parent:obj,castShadow:shadow});
  // Reuse the chunk meshes on all four streets. VoxelChunks needs constructor arguments.
  obj.add(...chunks.children);obj.remove(chunks);obj.name=g.name;return obj;
}
const unit=new T.BoxGeometry(),orb=new T.SphereGeometry(1,32,22);
export function mat(color:number,glow=0,gloss=false) {
  const m={color,emissive:color,emissiveIntensity:glow};
  return gloss?new T.MeshPhongMaterial({...m,specular:0xffe9c8,shininess:63}):new T.MeshLambertMaterial(m);
}
export function mesh(p:Parent,g:T.BufferGeometry,c:number|T.Material,x=0,y=0,z=0,e=0) {
  const m=new T.Mesh(g,typeof c==='number'?mat(c,e):c);
  m.position.set(x,y,z);m.castShadow=e<.5;m.receiveShadow=true;p.add(m);return m;
}
export function box(p:Parent,x:number,y:number,z:number,w:number,h:number,d:number,c:number|T.Material,e=0) {
  const m=mesh(p,unit,c,x,y,z,e);m.scale.set(w,h,d);return m;
}
export function ball(p:Parent,x:number,y:number,z:number,r:number,c:number|T.Material,e=0) {
  const m=mesh(p,orb,c,x,y,z,e);m.scale.setScalar(r);return m;
}
export function round(p:Parent,x:number,y:number,z:number,r:number,h:number,c:number|T.Material,b=r,e=0,n=56){
  return mesh(p,new T.CylinderGeometry(r,b,h,n),c,x,y,z,e);
}
export function ring(p:Parent,x:number,y:number,z:number,r:number,w:number,c:number|T.Material,e=0){
  return mesh(p,new T.TorusGeometry(r,w,8,Math.max(48,Math.ceil(r*24))),c,x,y,z,e);
}
export function cord(p:Parent,pts:V3[],r:number,c:number|T.Material,e=0){
  const path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
  return mesh(p,new T.TubeGeometry(path,Math.max(16,pts.length*2),r,7),c,0,0,0,e);
}
export function batch(p:Parent,count:number,light=.05,geo:T.BufferGeometry=unit,shadow=false) {
  const m=new T.MeshLambertMaterial({color:0xffffff});
  // Keep saturated light on the coloured instances, rather than adding white.
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${light.toFixed(4)};`);};
  m.customProgramCacheKey=()=>`sugar${light}`;
  const o=new T.InstancedMesh(geo,m,count),dummy=new T.Object3D(),color=new T.Color();
  o.frustumCulled=false;o.castShadow=shadow;o.receiveShadow=shadow;p.add(o);
  let n=0;
  return {o,put(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rx=0,ry=0,rz=0) {
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);
    dummy.updateMatrix();o.setMatrixAt(n,dummy.matrix);o.setColorAt(n++,color.setHex(c));
  },finish(){
    if(n>count)throw Error(`Instance count ${n} exceeds ${count}`);
    o.count=n;n=0;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;
  }};
}
export function heart(p:Parent,x:number,y:number,z:number,size:number,c:number,e=.18){
  const sh=new T.Shape();sh.moveTo(0,-.49);
  sh.bezierCurveTo(-.2,-.31,-.57,-.1,-.5,.2);sh.bezierCurveTo(-.44,.48,-.13,.53,0,.28);
  sh.bezierCurveTo(.13,.53,.44,.48,.5,.2);sh.bezierCurveTo(.57,-.1,.2,-.31,0,-.49);
  const g=new T.ExtrudeGeometry(sh,{depth:.12,bevelSegments:5,bevelSize:.069,bevelThickness:.1,curveSegments:10});
  g.center();const m=mesh(p,g,mat(c,e,true),x,y,z);m.scale.setScalar(size);return m;
}
export function twins(p:Parent,x:number,y:number,z:number,size:number) {
  const g=part(p,x,y,z,size);
  for(const i of [-1,1]){
    const x=i*.279,y=i*.046;
    const cherry=ball(g,x,y,0,.286,mat(i<0?0xed1234:0xcf002c,.19,true));cherry.scale.y*=.939;
    ball(g,x-.10,y+.108,.227,.044,white,.64).scale.y*=1.52;
    cord(g,[[x,y+.18,0],[.255*i,.43,0],[.092+.045*i,.76,.02],[.04,.92,0]],.024,0x375926);
    const leaf=ball(g,i*.18+.04,.82,.028,.1,i<0?0x7dc637:0x159457);
    leaf.scale.set(.233,.086,.038);leaf.rotation.z=.39*i;
    box(g,leaf.position.x,.82,.066,.39,.011,.016,0xc1ef69).rotation.z=.39*i;
  }
  return g;
}
export function bowl(p:Parent){
  const g=part(p);
  round(g,0,.061,0,.22,.12,sea,.5);
  round(g,0,.26,0,.14,.28,cream,.1);
  round(g,0,.59,0,1,.54,mat(0x15afb3,.1,true),.31);
  for(const [y,r,w,c] of [[.096,.38,.03,lemon],[.42,.48,.036,cream],[.73,.84,.024,lemon],[.86,1,.068,cream]]) {
    ring(g,0,y,0,r,w,c).rotation.x=PI/2;
  }
  const dots=batch(g,96,.23,orb);
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    dots.put(.729*sin(a),.623,.729*cos(a),.056,.065,.056,i%2?white:pink);
  }
  dots.finish();return g;
}
export function sundae(p:Parent,x:number,y:number,z:number,size:number){
  const g=part(p,x,y,z,size);bowl(g);
  for(let i=-1;i<=1;i++)ball(g,i*.439,1.03+(i===0?.32:0),0,.515,[cream,pink,0xffb455][i+1]);
  const sprinkles=batch(g,320,.1);
  for(let i=0;i<240;i++){
    const a=i*2.41,h=rand(i)*.92,r=.52*Math.sqrt(1-h*h),j=i%3-1;
    sprinkles.put(.439*j+r*sin(a),1.03+(j===0?.32:0)+.52*h,r*cos(a),.03,.13,.032,sweets[i%6],i,0,1.3*i);
  }
  sprinkles.finish();
  for(const i of [-1,1]){
    const straw=part(g,.74*i,1.55,-.22);straw.rotation.z=-.39*i;
    round(straw,0,0,0,.069,1.72,cream);
    for(let j=0;j<9;j++)round(straw,0,.8-.18*j,0,.071,.085,red);
  }
  twins(g,0,1.93,.11,.72);
  return g;
}
export function bulbs(p:Parent,x0:number,x1:number,y:number,z:number,sag:number,n:number) {
  const pts:V3[]=[],lights=batch(p,n+1,1.65,new T.SphereGeometry(1,8,6));
  for(let i=0;i<=n;i++){
    const u=i/n,x=x0+(x1-x0)*u,h=y-sag*4*u*(1-u);
    pts.push([x,h,z]);lights.put(x,h-.083,z,.077,.113,.077,i%3?0xffd365:0xff7866);
  }
  lights.finish();cord(p,pts,.018,ink);
}
