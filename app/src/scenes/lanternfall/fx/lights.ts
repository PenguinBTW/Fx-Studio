// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { hash3 as r, smooth as s, vlerp, type V3 } from '../../../engine/voxel/core/math';
import { bugAt, HOME, kick, lastBug, visit } from '../timeline';

const {sin,cos,PI,pow}=Math;
const amber:V3=[1,.46,.045], butter:V3=[1,.84,.32], aqua:V3=[.14,.97,1], rose:V3=[1,.13,.24];

// HDR billboards: one diamond core and two soft falloffs. No screen-space sprites.
export class Glints {
  geometry=new T.InstancedBufferGeometry();
  data:T.InstancedBufferAttribute;
  tint:T.InstancedBufferAttribute;
  n=0;
  constructor(parent:T.Group,count:number) {
    const quad=new T.PlaneGeometry(1,1);
    this.geometry.setIndex(quad.index);this.geometry.setAttribute('position',quad.attributes.position);
    this.data=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
    this.tint=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
    this.geometry.setAttribute('at',this.data);this.geometry.setAttribute('tint',this.tint);
    const m=new T.ShaderMaterial({
      blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,transparent:true, depthWrite:false,
      vertexShader:`attribute vec4 at,tint; varying vec2 p; varying vec4 col;
        void main(){
          p=position.xy*2.; col=tint; vec4 v=modelViewMatrix*vec4(at.xyz,1.);
          v.xy+=position.xy*at.w; gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`varying vec2 p; varying vec4 col;
        void main(){
          vec2 a=abs(p);float r=length(p);
          float k=exp(-10.*r)*.68+max(0.,1.-r)*.07;
          float core=1.-smoothstep(.038,.049+fwidth(r)*.52,max(a.x,a.y));
          float ray=exp(-min(a.x,a.y)*86.-max(a.x,a.y)*8.);
          gl_FragColor=vec4(col.rgb*(k+core*col.w+ray*min(1.,col.w)),1.);
        }`,
    });
    const mesh=new T.Mesh(this.geometry,m);mesh.renderOrder=8;mesh.frustumCulled=false;parent.add(mesh);
  }
  add(x:number,y:number,z:number,w:number,c:V3,e=1,k=3) {
    this.data.setXYZW(this.n,x,y,z,w);
    this.tint.setXYZW(this.n++,c[0]*e,c[1]*e,c[2]*e,k);
  }
  upload() {
    this.geometry.instanceCount=this.n;
    this.data.needsUpdate=this.tint.needsUpdate=true;this.n=0;
  }
}

export class Batch {
  inst:T.InstancedMesh;
  n=0;
  obj=new T.Object3D();
  color=new T.Color();
  constructor(parent:T.Group,count:number) {
    this.inst=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),count);
    this.inst.frustumCulled=false; parent.add(this.inst);
  }
  block(x:number,y:number,z:number,w:number,h:number,d:number,color:V3,k=1,angle=0) {
    this.obj.position.set(x,y,z);this.obj.scale.set(w,h,d);this.obj.rotation.y=angle;this.obj.updateMatrix();
    this.inst.setColorAt(this.n,this.color.setRGB(...color).multiplyScalar(k));
    this.inst.setMatrixAt(this.n++,this.obj.matrix);
  }
  upload(){
    this.inst.count=this.n;this.inst.instanceMatrix.needsUpdate=true;
    if(this.inst.instanceColor)this.inst.instanceColor.needsUpdate=true;
    this.n=0;
  }
}

export function garland(parent:T.Group,cords:[V3,V3,number][],small=false) {
  const glow=new Glints(parent,450), parts=new Batch(parent,1500);
  const string=new T.MeshLambertMaterial({color:0x311e32});
  for(const [a,b,dip] of cords) {
    const path=(u:number)=>{const p=vlerp(a,b,u);p[1]-=4*dip*u*(1-u);return p;};
    const curve=new T.CatmullRomCurve3(Array.from({length:15},(_,j)=>new T.Vector3(...path(j/14))));
    parent.add(new T.Mesh(new T.TubeGeometry(curve,48,small?.008:.039,5),string));
    const n=small?22:14;
    for(let i=1;i<n;i++) {
      const [x,y,z]=path(i/n), h=small?.085:.85, w=.82*h;
      const col=small?(i%4===2?aqua:butter):i%3?amber:rose;
      parts.block(x,y-h*.36,z,w*.19,h*.72,w*.19,[.08,.026,.01]);
      parts.block(x,y-h*1.1,z,w,h,w,col,small?4:2.7);
      parts.block(x,y-h*1.1,z,w*.91,h*1.05,w*1.04,col,2.1);
      parts.block(x,y-h*1.1,z,w*.66,h*1.24,w*.66,amber,.29);
      if(!small)parts.block(x,y-h*1.92,z,w*.15,h*.53,w*.15,rose,.6);
      glow.add(x,y-1.08*h,z+w*.65,w*5.3,col,.67,0);
    }
  }
  glow.upload();parts.upload();
}

export function festival(parent:T.Group) {
  const lights=new Glints(parent,6500), lantern=new Batch(parent,2300);
  return (t:number)=>{
    const beat=kick(t), dusk=s(10.6,12.09,t);
    for(let i=0;i<1050;i++) {
      const a=r(i,2,5), b=r(i,3,5), z=39-r(i,4,5)*118;
      const x=(a-.5)*62+1.74*sin(t*.95+i);
      const y=.35+pow(b,1.85)*(21+dusk*50)+.5*sin(t*1.78+i);
      const k=.5+.49*sin(i*7.772+3.2*t);
      lights.add(x,y,z,(.54+1.85*k)*(1+beat*.25),i%4?butter:aqua,k*(.85+dusk*.68));
    }
    for (let i=0;i<318;i++) {
      const a=r(i,62,8), b=r(i,63,8), z=22-r(i,64,8)*100;
      const u=s(10.71+1.34*a,13.94+2*a,t);
      // The front rank peels apart as it rises, leaving the marquee visible.
      const fan=s(.12,.53,u)*s(-21,-10,z);
      const x=(b-.5)*(17+u*121)+2.4*sin(i+t*.94)+(b<.5?-1:1)*fan*21;
      const y=1.1+r(i,78,18)*2+u*(18+53*r(i,32,3))+.29*sin(i*3+t*2);
      const d=(.22+r(i,191,4)*1.16)*(.22+.78*u), yaw=i*4+.43*t;
      const lit=i<=68 && Math.abs((b-.5)*17)>4.2 ? 1 : s(.004,.09,u);
      if (lit===0)continue;
      const c=i%6===1?rose:amber, k=.54+1.76*u+beat*.5;
      const w=d*lit;
      lantern.block(x,y,z,w,w*1.29,w,c,k,yaw);
      lantern.block(x,y-w*.21,z,w*1.016,w*.4,w*1.016,butter,k,yaw);
      lantern.block(x,y+w*.09,z,w*1.035,w*.066,w*1.035,c,k*.59,yaw);
      lantern.block(x,y+w*.66,z,w*.82,w*.14,w*.82,c,k*.5,yaw);
      lantern.block(x,y-w*.725,z,w*.8,w*.16,w*.8,c,.19,yaw);
      lantern.block(x,y-w*1.04,z,w*.12,w*.57,w*.12,c,k*.75,yaw);
      lights.add(x,y-w*.31,z+w*.77,w*5,c,k*.27,0);
    }
    if (t<5.35) {
      const a=1-s(4.29,5.34,t);
      for(let i=1;i<158;i++) {
        const u=i/158, [x,y,z]=bugAt(t-u*1.02);
        lights.add(x+.33*u*sin(i*2),y+.18*u*cos(i*3),z,.135+.57*(1-u),i%5?amber:butter,(1-u)*.86*a,3);
      }
      const [x,y,z]=bugAt(t);lights.add(x,y-.12,z+.14,3.25,amber,.75*a,0);
    }
    if(t>13.64 && t<HOME) {
      const [x,y,z]=lastBug(t);
      lights.add(x,y,z+.13,5,amber,1.15*s(13.64,13.94,t),0);
    }
    // Opposing fountains start on the kick and curl past the eaves.
    for(const dir of [-1,1])for(let i=0;i<360;i++){
      const delay=r(i,dir,9)*2.6, u=(t-10.88-delay)/1.33;
      if(u<0||u>1) continue;
      const a=u*PI*1.5, d=1.6*r(i,dir,32);
      lights.add(dir*(6+26*u+7*sin(a)+d),3+u*44+6*sin(2*a)+d,8-49*u+3*cos(a)+d,
        r(i,dir,20)*2.8+1,i%4?amber:rose,1.6*sin(u*PI));
    }
    // Each flower is one set of ballistic seeds. A dimmer history makes the outer ring droop in the wind.
    for (const [start,x,y,z,rad,col] of flowers) {
      const elapsed=t-start;
      if(elapsed<0 || elapsed>2.25)continue;
      for(let i=0;i<83;i++) {
        const b=(i+.5)/83*2-1, a=2.399963*i+start, d=Math.sqrt(1-b*b), power=rad*(.77+.28*r(i,17,8));
        for(let j=0;j<9;j++){
          const u=elapsed-j*.028-.047*r(i,23,5);
          if(u<=0 || u>=1.97)continue;
          const k=power*(1-Math.exp(-3.6*u)), h=1-s(.54,1.87,u);
          const c=j<2 && i%3===1?butter:col;
          lights.add(x+k*d*cos(a)+1.25*u*u,y+k*b-5.54*u*u,z+k*d*sin(a),
            (j===0?5.3:2.5)*(.51+.49*h),c,h*(1-j/9)*(.83+.17*sin(19*u+i))*2.35,3);
        }
      }
      lights.add(x,y,z,rad*4,col,2.6*(1-s(0,.38,elapsed)),0);
    }
    lights.upload();lantern.upload();
  };
}

const flowers:[number,number,number,number,number,V3][]=[
  [11.66,-49,55,-58,17,amber],[12.31,51,59,-62,18,aqua],
  [12.83,-51,61,-51,14,rose],[13.33,39,53,-38,12,amber],
  [13.83,-32,76,-54,12,aqua],
];

export function bedroomLights(parent:T.Group) {
  const dots=new Glints(parent,1100);
  return (t:number,bug:V3)=>{
    for(let i=0;i<290;i++) {
      const x=(r(i,5,4)-.5)*7+.26*sin(t*.8+i), z=-.1-4.4*r(i,14,7);
      dots.add(x,.83+r(i,71,2)*3+.24*cos(i+t*.7),z,.105,i%4?amber:aqua,.19+.17*sin(t*2+i));
    }
    const release=s(7.75,8.42,t)*(1-s(10.39,10.81,t));
    for(let i=0;i<256 && release>0;i++) {
      const u=((t-7.7)*.58+r(i,3,1))%1, a=8*u-2.56*t+(i%2)*PI;
      const w=release*(.26+u*1.46), j=.23*r(i,22,43);
      dots.add(w*(cos(a)+j)-u*.33,1.96+release*(u*1.5+j),w*sin(a)*.31-.18,
        (.063+.255*r(i,4,2))*release,i%5?amber:butter,sin(PI*u)*1.2*release);
    }
    // Two flocks draw a pair of wings either side of the title on the held note.
    for(const side of [-1,1]) for(let i=0;i<218;i++) {
      const u=i/218, build=s(9.07+u*.41,9.29+u*.41,t), dissolve=s(10.03+.19*u,10.58,t);
      const a=2*PI*u, upper=i<109, off=(upper?.36:.218)*Math.abs(sin(a));
      const jitter=(r(i,side,4)-.5)*(.028+dissolve*.47);
      const x=-.357+side*(.825+off+(.072+off*.43)*dissolve+jitter);
      const y=2.493+off*(upper?.87:-.65)+.064*sin(2*a)+.013*cos(7*t+a)+.31*dissolve;
      if(build>0 && dissolve<1)dots.add(x,y+jitter,.385,.088+sin(7*a+t)*.021,butter,
        build*(1-dissolve)*(.27+.17*sin(6*a+8*t)),3.4);
    }
    if(t>HOME) dots.add(bug[0],bug[1],bug[2]+.02,.57,amber,.65,0);
    if(t>=4.31 && t<8.78) {
      const e=s(4.31,4.45,t)*(1-s(8.11,8.67,t));
      dots.add(bug[0],bug[1],bug[2]+.063,.74,amber,e*(.71+.25*sin(t*5)),0);
      for (let i=1;i<=97;i++) {
        const v=i/97, [x,y,z]=visit(t-v*.48);
        const trail=1-s(5.4,6,t)+s(7.35,7.65,t);
        dots.add(x+.03*v*sin(i*2),y+.048*v*cos(i),z,.075*(1-v*.6),butter,e*trail*.93*(1-v));
      }
    }
    dots.add(0,1.42,.457,1.62,aqua,.16,0);
    dots.upload();
  };
}
