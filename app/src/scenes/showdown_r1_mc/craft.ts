// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { makeRT } from '../../engine/gl';
import { wordCells } from '../../engine/voxel/core/font';
import type { VoxelCharacter } from '../../engine/voxel/render/character';
import { easeOutBack, rng, smooth as s, type V3 } from '../../engine/voxel/core/math';
import { words } from './choreography';

const {sin,cos,PI} = Math;
const unit = new T.BoxGeometry();
const paint=(color:number, emit=0)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:emit,roughness:.48});
const gold=new T.MeshStandardMaterial({color:0xffb434,roughness:.24,metalness:.32,emissive:0xff8928,emissiveIntensity:.2});
const blue=paint(0x103651,.13), red=paint(0xc6202e,.14), light=paint(0xffdf80,2.8);
function place(group:T.Object3D,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number) {
  const mesh=new T.Mesh(geo,mat);
  mesh.position.set(x,y,z);
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  group.add(mesh);
  return mesh;
}
function box(g:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
  const m=place(g,unit,mat,x,y,z);
  m.scale.set(w,h,d);
  return m;
}
export function dial(g:T.Group){
  const plate=new T.Group(), rotor=new T.Group();
  g.add(plate); plate.position.set(0,2.05,0); plate.add(rotor);
  for (const [r,d,z,mat] of [[1.69,.221,-.08,blue],[1.53,.076,.1,gold],[1.823,.093,.078,gold],
    [1.45,.019,.123,light],[1.765,.019,.13,light],[1.6,.025,.138,red]] as const) {
    place(plate,new T.TorusGeometry(r,d,12,144),mat,0,0,z);
  }
  for(let j=0;j<72;j++){
    const a=PI*j/36;
    const x=sin(a),y=cos(a);
    box(rotor,j%6?gold:light,1.67*x,1.67*y,.16,j%6?.03:.086,j%6?.073:.141,.054).rotation.z=-a;
    if(j%3===0) box(plate,j%9?gold:red,x*1.91,y*1.91,0,.2,.17,.26).rotation.z=-a;
  }
  for (const side of [-1,1]) {
    box(g,blue,side*1.27,.33,-.04,.44,.66,.54);
    box(g,gold,side*1.27,.1,-.04,.58,.2,.63);
    box(g,red,side*1.27,.66,-.04,.53,.19,.56);
    box(g,blue,side*1.2,3.92,-.08,.08,.75,.12);
    box(g,gold,side*1.2,4.1,-.08,.156,.17,.2);
    for(let k=0;k<7;k++) {
      const q=k/6;
      const x=side*(1.83+2.59*q);
      box(g,blue,x,2.69+q*1.96-.56*sin(PI*q),-.2-1.68*q,.52,.034,.035).rotation.z=side*(.22+q*.71);
      box(g,k%2?red:gold,x,2.46+q*1.96-.56*sin(PI*q),-.2-1.68*q,.27,.42,.034).rotation.z=.16*side;
      box(g,light,x,2.27+q*1.96-.56*sin(PI*q),-.2-1.68*q,.24,.045,.048);
    }
  }
  return (t:number)=>{rotor.rotation.z=t*.18+1.57*(s(3.53,5.02,t)+s(22.23,24,t));};
}

export class Gate {
  rt=makeRT();
  u={pic:{value:this.rt.texture},progress:{value:0},t:{value:0},aspect:{value:this.rt.width/this.rt.height}};
  screen:T.Mesh;
  constructor(g:T.Group,p:V3,r:number){
    this.screen=new T.Mesh(new T.CircleGeometry(r,160),new T.ShaderMaterial({
      uniforms:this.u,
      vertexShader:`varying vec2 vUv; varying vec4 vPos;
        void main(){vUv=uv;vPos=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=vPos;}`,
      fragmentShader:`uniform sampler2D pic; uniform float progress,aspect,t; varying vec2 vUv; varying vec4 vPos;
        void main(){
          vec2 q=vUv*2.-1.;float r=length(q);float a=atan(q.y,q.x);
          vec2 uv=mix((vUv-.5)*min(vec2(1.),vec2(1./aspect,aspect))+.5,vPos.xy/vPos.w*.5+.5,progress);
          float f=(1.-progress);float edge=pow(r,8.);
          vec2 d=q*(.06*edge+.004*sin(r*36.-t*3.+sin(a*4.)))*f;
          vec3 c=texture2D(pic,uv-d).rgb;
          c.r=texture2D(pic,uv-d*1.18).r;c.b=texture2D(pic,uv-d*.85).b;
          float shine=pow(max(0.,cos(a-2.25)),12.)+pow(max(0.,cos(a+1.)),8.);
          c+=f*(vec3(.063,.63,.88)*edge+vec3(.4,1.2,2.)*pow(r,32.)
             +vec3(2.4,3.,3.5)*shine*exp(-abs(r-.877)*58.));
          gl_FragColor=vec4(c,1.);
        }`,
    }));
    this.screen.position.set(...p);
    g.add(this.screen);
  }
  set(t:number,opening:number,k=1){
    this.u.t.value=t; this.u.progress.value=opening; this.screen.scale.setScalar(Math.max(.0001,k));
  }
}

export function signs(sets:T.Group[]){
  return words.map((w,wi)=>{
    const frame=new T.Group();
    sets[w.i]!.add(frame);
    const {cells,width,spans}=wordCells(w.text,'block');
    const letters=spans.map(([x,d])=>{
      const group=new T.Group(); group.position.x=x+d/2-width/2;
      frame.add(group);return group;
    });
    const bg=wi===2?paint(0x821839,.32):blue;
    const front=paint([0xffe591,0x83ffff,0xfff2be,0xffefd3][wi]!,1.13);
    const side=wi===1?paint(0x1aa8b9,.48):wi===2?red:gold;
    for (const [x,y] of cells){
      const l=letters[spans.findIndex(([u,d])=>x>=u&&x<u+d)]!, X=x+.5-width/2-l.position.x;
      box(l,bg,X,y-3.21,-.7,1.59,1.62,.56);
      box(l,side,X,y-3.1,-.31,1.21,1.24,.7);
      box(l,front,X,y-3,.128,1.06,1.06,.22);
    }
    if(w.i===0){
      box(frame,bg,0,0,-1.49,width+3.6,8.9,.53);
      for(const y of [-4.32,4.32]) box(frame,gold,0,y,-1.02,width+3.81,.39,.77);
      for(const x of [-1,1]) box(frame,light,x*(width*.5+1),0,-.96,.92,.92,1).rotation.z=PI/4;
    }
    return (t:number)=>{
      frame.visible=t>w.a-.14&&t<w.b+.24;
      if(!frame.visible) return;
      const k=easeOutBack((t-w.a+.14)/.38,1.33)*(1-s(w.b,w.b+.24,t));
      frame.scale.setScalar(Math.max(.0001,k*w.w/width));
      frame.position.set(...w.pos(t));
      letters.forEach((l,i)=>{
        const a=easeOutBack((t-w.a+.073-i*.032)/.31,1.24);
        l.scale.y=Math.max(.001,a); l.position.y=(a-1)*3;
      });
    };
  });
}

export function currents(g:T.Group) {
  const r=rng(71245), u={t:{value:0}};
  const mask=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform float t;
      void main(){ float x=vUv.x;float y=vUv.y;
        float l=sin(69.*x+t*1.2+sin(9.*x+t))*sin(189.*x-t*.6)+.55*sin(34.*x+t*.9);
        float w=smoothstep(-1.,1.,l)*pow(max(0.,sin(3.14159*x)),2.)*y*y;
        gl_FragColor=vec4(.19,.81,1.,.31*w);
      }`});
  for (const z of [-18,-5,2,7,13]) {
    const m=new T.Mesh(new T.PlaneGeometry(42,34),mask);
    m.position.set(0,7,z); m.rotation.z=-.38; g.add(m);
  }
  const bubble=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec2 q; void main(){q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q; void main(){
      float r=length(q);float b=pow(max(0.,1.-abs(.83-r)),15.)*.6+smoothstep(.19,.2,.38-length(q-vec2(-.32,.57)));
      gl_FragColor=vec4(.45,1.,1.4,b*(1.-smoothstep(.92,1.,r)));
    }`});
  const bubbles=new T.InstancedMesh(new T.PlaneGeometry(),bubble,430);
  bubbles.frustumCulled=false;
  g.add(bubbles);
  const dummy=new T.Object3D();
  const shoal=new T.InstancedMesh(unit,paint(0xffb736,.65),108);
  const fins=new T.InstancedMesh(unit,paint(0xff7247,.66),108);
  g.add(shoal,fins);
  shoal.frustumCulled=fins.frustumCulled=false;
  const shoalSeed=Array.from({length:shoal.count},()=>[r()*12-6,r()*2.6-1.3,-r()*5,r()*.28+.14] as const);
  const seed=Array.from({length:bubbles.count},()=>[r()*25-12.5,r()*22,r()*28-14,r()**3*.27+.026] as const);
  return (t:number)=>{
    u.t.value=t;
    seed.forEach(([x,y,z,d],i)=>{
      dummy.position.set(x+.35*sin(y+t*1.8),(y+t*(1+d*6))%22-5,z);
      dummy.scale.setScalar(d);dummy.updateMatrix();bubbles.setMatrixAt(i,dummy.matrix);
    });
    bubbles.instanceMatrix.needsUpdate=true;
    shoalSeed.forEach(([x,y,z,d],i)=>{
      const f=i<54?1:-1;
      dummy.position.set(x+(t-6.63)*f*3.2,5.55+f*2.61+y+.48*cos(t*1.88+x),z-1.5+f*1.75);
      dummy.rotation.set(0,.22*cos(t*9+z),f*.19*sin(x+t*2));
      dummy.scale.set(d,d*.43,d*.29); dummy.updateMatrix(); shoal.setMatrixAt(i,dummy.matrix);
      dummy.position.x-=d*.58*f;dummy.rotation.z+=PI/4; dummy.scale.set(d*.33,d*.38,d*.11);
      dummy.updateMatrix();fins.setMatrixAt(i,dummy.matrix);
    });
    shoal.instanceMatrix.needsUpdate=fins.instanceMatrix.needsUpdate=true;
  };
}

export function wardrobe(k:VoxelCharacter){
  const hat=new T.Group(),tail=new T.Group();
  k.meshes.find(m=>m.part==='head')!.mesh.add(hat);
  k.meshes.find(m=>m.part==='body')!.mesh.add(tail);
  const yellow=paint(0xffb913,.21), thread=paint(0xffedf2,.21);
  box(hat,yellow,0,8.43,0,8.74,1.16,8.68);
  box(hat,yellow,0,9.27,0,6.86,.63,6.41);
  box(hat,red,0,9.94,-.2,1.38,.8,1.32);
  box(hat,blue,0,7.77,.06,8.85,.75,8.82);
  for(const side of [-1,1]){
    const x=side*2.04;
    box(hat,gold,x,7.96,4.53,3.24,2.65,.72);
    box(hat,blue,x,7.96,4.89,2.54,2.07,.11);
    box(hat,thread,x-.63,8.36,4.98,.61,.64,.12);
  }
  box(tail,red,0,10.64,0,8.65,1.94,5.16);
  const strips=Array.from({length:14},(_,i)=>box(tail,i===11?thread:red,0,0,0,3.3,.93,1.52));
  return (t:number)=>{
    strips.forEach((m,j)=>{
      const a=sin(j*.48-t*7.2);
      m.position.set(1+sin(j*.33+t*4)*j*.15,10.84+j*.116*a-j*(1-.9*s(5.5,6,t)+.9*s(22,23,t))*.61,-2.78-j*1.12);
      m.rotation.x=.1-.4*cos(j*.48-t*7.2);
    });
  };
}
