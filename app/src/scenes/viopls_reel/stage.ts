// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Bench, Stage, mesh, basic, place, kelvin, canvas, print, speckle, group, type Node, type Stock} from '../child_lock_pilot/studio/bench';

// Reuse the pilot's filmback, softboxes and workshop primitives, not its sets.
export * from '../child_lock_pilot/studio/bench';
export {T};
export type Take=(t:number,shot:number,u:number)=>void;
export class Set extends Stage {
  play:Take=()=>{};
  flare=0;
  constructor(b:Bench,air:string,fog:number,span:number,k:number,power:number,rim:number) {
    super(b,air,fog,span);
    this.key.color.copy(kelvin(k));
    this.key.intensity=power;
    this.rim.color.copy(kelvin(7700));
    this.rim.intensity=rim;
    this.key.shadow.normalBias=.006;
  }
}

export function card(p:Node,m:Stock,x:number,y:number,z:number,w:number,h:number,flat=false) {
  const a=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);
  if(flat)a.rotation.x=-Math.PI/2;
  return a;
}

export function sign(b:Bench,text:string,bg:string,ink:string,face='900 Pilot',frame=false) {
  const c=canvas(1024,256);
  c.fillStyle=bg;c.fillRect(0,0,1024,256);
  if(frame){c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(18,18,988,220);}
  print(c,text,512,134,frame?880:940,frame?174:212,ink,face,5);
  speckle(c,31);
  return b.label(c);
}

// Bake stationary sets by material; moving children stay outside the batch.
export function bake(p:Node) {
  const batches=new Map<Stock,T.BufferGeometry[]>();
  p.updateWorldMatrix(true,true);
  const back=p.matrixWorld.clone().invert();
  p.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(back,o.matrixWorld));
    if(!batches.has(o.material))batches.set(o.material,[]);
    batches.get(o.material)!.push(g);
    o.geometry.dispose();
  });
  p.clear();
  for(const [m,geo] of batches) {
    mesh(p,mergeGeometries(geo),m);
    geo.forEach(g=>g.dispose());
  }
}

export function shafts(p:Node,x:number,y:number,z:number,width:number,height:number,color:string,opacity:number) {
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{tint:{value:new T.Color(color).multiplyScalar(opacity)}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform vec3 tint;void main(){
      float a=abs((v.x-.5)/(1.2-v.y*.68));
      gl_FragColor=vec4(tint,(1.-smoothstep(.025,.42,a))*v.y*v.y);}`});
  return card(p,material,x,y,z,width,height);
}

export function glint(p:Node,x:number,y:number,z:number,r:number,color:string,energy:number) {
  const m=basic(color,energy);
  const c=canvas(128,128),g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [i,a] of [1,.48,.25,.13,.07,.03,.01,0].entries())g.addColorStop(i/7,`rgba(255,255,255,${a})`);
  c.fillStyle=g;c.fillRect(0,0,128,128);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c.canvas),color:m.color,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
  sprite.scale.set(r,r,1);m.dispose();
  return place(p,sprite,x,y,z);
}

export function flag(p:Node,m:Stock,x:number,y:number,z:number,w:number,h:number) {
  const pole=group(p,x,y,z);
  const geo=new T.PlaneGeometry(w,h,48,12);
  const cloth=mesh(pole,geo,m,w/2,0,0);
  const a=geo.attributes.position,uv=geo.attributes.uv;
  return (t:number,length=1)=>{
    for(let i=0;i<a.count;i++) {
      const u=uv.getX(i),v=uv.getY(i),phi=u*9+v*1.7-t*5;
      a.setXYZ(i,w*(u*length-.5),h*(v-.5-u*.16+u*.085*Math.sin(phi)),
        w*(.11*Math.sin(phi)+.04*Math.sin(2.2*phi+.7))*Math.sqrt(u)*length);
    }
    a.needsUpdate=true;geo.computeVertexNormals();
  };
}
