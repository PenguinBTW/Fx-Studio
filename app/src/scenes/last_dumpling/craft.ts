// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';

export const { sin, cos, PI, max, min, abs, exp } = Math;
export const tau = 2 * PI;
export const L = T.MathUtils.lerp;
export const S = (a:number, b:number, f:number) => T.MathUtils.smoothstep(f,a,b);
export const gate = (a:number,b:number,c:number,d:number,f:number) => S(a,b,f)*(1-S(c,d,f));
export const bell = (age:number, width:number) => exp(-((age/width)**2));
export const rnd = (i:number) => T.MathUtils.euclideanModulo(sin(i*178.416+127.43)*7678.24,1);
export type Root = T.Object3D;
export const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);

export function group(parent:Root,x=0,y=0,z=0) {
  const g=new T.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}

export function paint(hex:number,shine=12,spec=0x261c18){
  return new T.MeshPhongMaterial({color:hex,shininess:shine,specular:spec});
}

export function lit(hex:number,strength=1) {
  return new T.MeshBasicMaterial({color:new T.Color(hex).multiplyScalar(strength)});
}

export function artwork(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d')!);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

export function mesh(parent:Root,geo:T.BufferGeometry,mat:T.Material,x=0,y=0,z=0){
  const o=new T.Mesh(geo,mat);
  o.position.set(x,y,z);
  parent.add(o);
  o.castShadow=o.receiveShadow=!mat.transparent&&!(mat instanceof T.MeshBasicMaterial);
  return o;
}

// Proportions and paint are shared by the lead and the smaller gallery puppets.
export class Workshop {
  sphere=new T.SphereGeometry(1,36,24);
  block=new T.BoxGeometry();
  rod=new T.CylinderGeometry(1,1,1,16);
  upright=V(0,1);
  ink=paint(0x281526,14,0x120b0b);
  white=lit(0xfff6dc,1.26);
  gold=paint(0xf5a331,54,0xffe17d);
  brass=paint(0xcb632a,42,0xffc075);
  scarlet=paint(0xe32012,42,0xc17250);
  cream=paint(0xffe6ad,11,0x513525);
  cuff=paint(0xffefc2,22);
  green=paint(0x56a61c,45,0x728420);
  leaf=paint(0x98cd23,38);
  rose=paint(0xfa7760);
  mouth=paint(0x52151f);
  shoe=paint(0xbc190b,33,0x963423);
  shade=new T.MeshBasicMaterial({
    map:artwork(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'#351020b5');g.addColorStop(.5,'#42132060');g.addColorStop(1,'#45112200');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    }),transparent:true,depthWrite:false
  });
  oval(g:Root,m:T.Material,x:number,y:number,z:number,rx:number,ry:number,rz:number){
    const o=mesh(g,this.sphere,m,x,y,z);
    o.scale.set(rx,ry,rz);return o;
  }
  box(g:Root,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    const o=mesh(g,this.block,m,x,y,z);
    o.scale.set(w,h,d);return o;
  }
  bar(g:Root,m:T.Material,p:T.Vector3,q:T.Vector3,r:number){
    return this.span(mesh(g,this.rod,m),p,q,r);
  }
  span(o:T.Mesh,p:T.Vector3,q:T.Vector3,r:number){
    o.position.lerpVectors(p,q,.5);
    o.scale.set(r,p.distanceTo(q),r);
    o.quaternion.setFromUnitVectors(this.upright,q.clone().sub(p).normalize());
    return o;
  }
  shadow(g:Root,x:number,y:number,z:number,w:number,h:number) {
    const o=mesh(g,new T.PlaneGeometry(w,h),this.shade,x,y,z);
    o.rotation.x=-PI/2;return o;
  }
}

export function lathe(g:Root,m:T.Material,profile:number[][],segments=72){
  return mesh(g,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),segments),m);
}

export function ring(g:Root,m:T.Material,r:number,y:number,wire:number){
  const o=mesh(g,new T.TorusGeometry(r,wire,9,72),m,0,y);
  o.rotation.x=PI/2;
  return o;
}

export function release(root:Root){
  const garbage=new Set<T.BufferGeometry|T.Material|T.Texture>();
  root.traverse(o=>{
    if(o instanceof T.Mesh || o instanceof T.Sprite){
      if(o instanceof T.Mesh)garbage.add(o.geometry);
      const mat=o.material;
      garbage.add(mat);
      if(mat.map)garbage.add(mat.map);
      if(mat.bumpMap)garbage.add(mat.bumpMap);
    }
  });
  garbage.forEach(o=>o.dispose());
}
