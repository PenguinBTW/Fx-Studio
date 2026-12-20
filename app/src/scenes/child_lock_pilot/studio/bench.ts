// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { CameraRig } from '../../../engine/rig';
import { markTextureCanvas } from '../../../engine/bridge';
import { blackbodyToLinearSRGB } from '../../../engine/spectrum';

export type XYZ = [number, number, number];
export type Node = T.Object3D;
export type Stock = T.Material;
export const tau = Math.PI * 2;
export const mix = T.MathUtils.lerp;
export const unit = (a:number,b:number,t:number) => T.MathUtils.clamp((t-a)/(b-a),0,1);
export function s(a:number,b:number,t:number) {
  const p = unit(a,b,t);
  return p*p*(3-2*p);
}
export const knock = (t:number,at:number,k=9) => t < at ? 0 : Math.sin((t-at)*41)*Math.exp(-k*(t-at));
export function dice(n:number) {
  return () => ((n = (Math.imul(n,1664525)+1013904223)>>>0) / 4294967296);
}
export function place<A extends Node>(p:Node,a:A,x=0,y=0,z=0) {
  p.add(a);
  a.position.set(x,y,z);
  return a;
}
export const group = (p:Node,x=0,y=0,z=0) => place(p,new T.Group(),x,y,z);
export function mesh<G extends T.BufferGeometry,M extends Stock>(p:Node,g:G,m:M,x=0,y=0,z=0) {
  const a=place(p,new T.Mesh(g,m),x,y,z);
  a.castShadow=a.receiveShadow=!m.transparent && !(m instanceof T.MeshBasicMaterial);
  return a;
}
export function box(p:Node,m:Stock,x:number,y:number,z:number,w:number,h:number,d:number,r=0) {
  return mesh(p,r ? new RoundedBoxGeometry(w,h,d,3,r) : new T.BoxGeometry(w,h,d),m,x,y,z);
}
export function ball(p:Node,m:Stock,x:number,y:number,z:number,w:number,h=w,d=w) {
  const a = mesh(p,new T.SphereGeometry(1,36,24),m,x,y,z);
  a.scale.set(w,h,d);
  return a;
}
export function drum(p:Node,m:Stock,x:number,y:number,z:number,r:number,h:number,rt=r) {
  return mesh(p,new T.CylinderGeometry(rt,r,h,64),m,x,y,z);
}
export function ring(p:Node,m:Stock,x:number,y:number,z:number,r:number,t:number) {
  return mesh(p,new T.TorusGeometry(r,t,12,96),m,x,y,z);
}
export function pipe(p:Node,m:Stock,path:XYZ[],r:number,steps=48) {
  const c=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)));
  return mesh(p,new T.TubeGeometry(c,steps,r,12),m);
}
export function turn(p:Node,m:Stock,profile:[number,number][]) {
  return mesh(p,new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),128),m);
}
export function cut(p:Node,m:Stock,path:string,depth=.035,edge=.009) {
  const doc=new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`);
  return relief(p,m,doc.paths[0].toShapes(),depth,edge);
}
export function relief(p:Node,m:Stock,shape:T.Shape|T.Shape[],depth:number,edge:number) {
  return mesh(p,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:edge>0,bevelSegments:3,
    bevelSize:edge,bevelThickness:edge,curveSegments:16}),m);
}
export function canvas(w:number,h:number) {
  const c=markTextureCanvas(document.createElement('canvas'));
  c.width=w; c.height=h;
  return c.getContext('2d')!;
}
export function tex(c:CanvasRenderingContext2D) {
  const a=new T.CanvasTexture(c.canvas);
  a.colorSpace=T.SRGBColorSpace;
  a.anisotropy=8;
  return a;
}
export function print(c:CanvasRenderingContext2D,str:string,x:number,y:number,width:number,em:number,
                      color:string,face='900 Pilot',tracking=0) {
  c.save();
  c.fillStyle=color;
  c.font=face.replace(' ',` ${em}px `);
  c.textAlign='center'; c.textBaseline='middle';
  c.letterSpacing=`${tracking}px`;
  c.translate(x,y);
  c.scale(width/c.measureText(str).width,1);
  c.fillText(str,0,0);
  c.restore();
}
export function speckle(c:CanvasRenderingContext2D,strength=26) {
  const {width:w,height:h}=c.canvas;
  const im=c.getImageData(0,0,w,h),a=im.data,r=dice(2026);
  for(let j=0;j<a.length;j+=4) {
    const v=(r()+r()-1)*strength-3;
    a[j]+=v; a[j+1]+=v; a[j+2]+=v;
  }
  c.putImageData(im,0,0);
}
export function contact(p:Node,x:number,y:number,z:number,w:number,d:number) {
  const c=canvas(256,256),g=c.createRadialGradient(128,128,0,128,128,128);
  g.addColorStop(0,'#0a0402');g.addColorStop(.5,'#0a0402ea');
  g.addColorStop(.69,'#0a040268');g.addColorStop(1,'#0a040200');
  c.fillStyle=g;c.fillRect(0,0,256,256);
  const a=mesh(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false}),x,y+.006,z);
  a.rotation.x=-Math.PI/2;
  return a;
}
function patina(wood=false) {
  const c=canvas(1024,1024),rand=dice(384);
  c.fillStyle='#d2d2d2'; c.fillRect(0,0,1024,1024);
  for(const n of [4,16,64,256,1024]){
    const a=canvas(wood?Math.max(3,n/16):n,n);
    const im=a.createImageData(a.canvas.width,n);
    for(let j=0;j<im.data.length;j+=4) {
      im.data[j]=im.data[j+1]=im.data[j+2]=255*rand();
      im.data[j+3]=255;
    }
    a.putImageData(im,0,0);
    c.globalAlpha=wood?.32:.135;
    c.drawImage(a.canvas,0,0,1024,1024);
  }
  c.globalAlpha=1;
  speckle(c,wood?34:58);
  const t=new T.CanvasTexture(c.canvas);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=4;
  return t;
}
export const basic=(color:string,energy=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(energy)});
export const kelvin=(k:number)=>new T.Color(...blackbodyToLinearSRGB(k));
export class Bench {
  grit=patina();
  grain=patina(true);
  metal=this.mat('#db9751',.31,.78);
  edge=this.mat('#ffe199',.23,.81);
  enamel=this.mat('#1d514b',.35,.28);
  iron=this.mat('#182423',.36,.52);
  red=this.mat('#e2391f',.34,.19);
  paper=this.mat('#ffedca',.8);
  ink=this.mat('#141619',.75);
  wood=this.mat('#8a492c',.45,.07,this.grain);
  hot=basic('#ffcb80',3.6);
  env:T.WebGLRenderTarget;
  mat(color:string,roughness=.5,metalness=0,map=this.grit) {
    return new T.MeshStandardMaterial({color,roughness,metalness,map,bumpMap:map,
      bumpScale:map===this.grain?.012:.0035,roughnessMap:this.grit});
  }
  label(c:CanvasRenderingContext2D) {
    return new T.MeshStandardMaterial({map:tex(c),roughness:.79,side:T.DoubleSide,
      bumpMap:this.grit,bumpScale:.003});
  }
  constructor(gl:T.WebGLRenderer) {
    // Replicate the two tall windows and overhead brass reflector in specular reflection.
    const room=new T.Scene();
    room.background=new T.Color('#2c3431');
    for(const [x,y,z,w,h,ev] of [[-6,3,5,3,11,6],[6,1,3,.65,12,3],[-6,1,-4,2,10,8],
      [3,7,-2,12,2,4],[3,1,-6,3,10,2],[-2,3,7,.22,8,5]]) {
      const panel=mesh(room,new T.PlaneGeometry(w,h),basic(x<0?'#ffe5b8':'#c2e8ea',ev),x,y,z);
      panel.lookAt(0,0,0);
    }
    const generator=new T.PMREMGenerator(gl);
    this.env=generator.fromScene(room,.012,.1,40,{size:256});
    generator.dispose();
    room.children.forEach(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
    gl.resetState();
  }
}

export class Stage {
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(35,16/9,.04,140);
  rig=new CameraRig();
  focus=12;
  iris=14;
  exposure=1;
  key=new T.DirectionalLight(kelvin(4500),2.25);
  rim=new T.DirectionalLight(kelvin(3300),2.8);
  animate:(t:number)=>void=()=>{};
  constructor(public b:Bench,air='#193032',density=.029,span=8) {
    const a=this.scene;
    a.background=new T.Color(air);
    a.fog=new T.FogExp2(air,density);
    a.environment=b.env.texture;
    a.environmentIntensity=.53;
    place(a,this.key,-7,10,6);
    this.key.castShadow=true;
    const sh=this.key.shadow;
    Object.assign(sh.camera,{left:-span,right:span,top:span,bottom:-span,near:.3,far:42});
    sh.camera.updateProjectionMatrix();
    sh.mapSize.set(2048,2048); sh.normalBias=.012; sh.bias=-.00012; sh.radius=3;
    place(a,this.rim,4,5,-6);
    a.add(new T.HemisphereLight('#c9e5e3','#b87250',.37));
  }
  // Filmback height at the point of interest, independent of lens compression.
  look(target:XYZ,h:number,lens:number,yaw=0,pitch=0,roll=0,iris=20,offset=0) {
    const dist=h*lens/24;
    this.rig.setLensMm(lens);
    this.rig.orbit(target,dist,pitch,yaw);
    this.camera.position.fromArray(this.rig.position);
    this.camera.lookAt(...target);
    this.camera.rotateZ(roll);
    this.camera.fov=2*Math.atan(12/lens)*180/Math.PI;
    this.camera.updateProjectionMatrix();
    this.focus=dist+offset;
    this.iris=iris;
  }
}

export function dust(p:Node,count=680,range=17) {
  const rand=dice(195), g=new T.BufferGeometry(),v=new Float32Array(count*3);
  for(let i=0;i<v.length;i++) v[i]=(rand()-.5)*range;
  g.setAttribute('position',new T.BufferAttribute(v,3));
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0},span:{value:range}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float clock,span; varying float power;
      void main(){
        vec3 p=position;
        p.x+=.22*sin(p.z+clock*.48); p.y=mod(p.y+clock*.13,span)-span*.5;
        vec4 a=modelViewMatrix*vec4(p,1.);
        power=(.048+.037*cos(clock+p.x*12.))*smoothstep(1.,6.,-a.z);
        gl_PointSize=clamp(43./max(1.,-a.z),1.3,11.);
        gl_Position=projectionMatrix*a;
      }`,
    fragmentShader:`varying float power;void main(){gl_FragColor=vec4(1.,.71,.37,power*(1.-smoothstep(.04,.5,length(gl_PointCoord-.5))));}`
  });
  p.add(new T.Points(g,mat));
  return (t:number)=>{mat.uniforms.clock.value=t;};
}
