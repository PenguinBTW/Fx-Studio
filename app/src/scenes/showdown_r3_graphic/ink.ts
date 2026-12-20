// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Scene,type Frame, type PostOverrides } from '../../engine/scene';
import { GLTFManager, type GLTFInstance } from '../../engine/gltf';
import { resolveAsset } from '../../engine/assets';
import { makeRT } from '../../engine/gl';
import { backdrop,pavement,pigment,proof } from './gouache';
import { collision } from './shutter';

const {sin,cos,PI,exp,max,min}=Math;
const sat=(x:number)=>min(1,max(0,x));
const s=(a:number,b:number,t:number)=>{const k=sat((t-a)/(b-a));return k*k*(3-2*k);};
type V=[number,number,number];
export function lens(t:number,j:number,part=0){
  const u=sat(t/2.5-j),k=s(0,1,u),dt=u*2.5;
  let p:V=[0,1,7],l:V=[0,1,0],f=38,bank=0;
  if(!j){
    const m=s(.37,1,u);
    p=[-1.49+.12*u-.62*m,1.718-.85*m,2.27+1.23*u+2.82*m];
    l=[0,1.574-.54*m,2.465-m*.72];f=30+13*m;bank=.04-.11*k;
  }else if(j===1){
    const a=.19+1.04*k,d=8.9-3.2*k;
    p=[-d*sin(a),.34+.94*sin(PI*u),d*cos(a)+1.07];l=[0,1.02-.18*k,1.22*k];
    f=39+7*k;bank=-.132+.245*k;
  }else if(j===2){
    if(part===1){p=[-3.31,.46+u*.68,2.33+u*.61];l=[-1.23,.65,1.85];f=43;bank=-.21;}
    else if(part===2){p=[-1.73-u,.41,-4.97];l=[-1,.65,-2.99];f=48;bank=.11+u*.22;}
    else{p=[-.74+.61*k,.66+.91*k,9.3+u];l=[0,1,.4];f=47;bank=.04*sin(u*6.28);}
  }else if(j===3){
    const a=1.19-k*1.03;
    p=[-5.41*sin(a),9.8-8.71*k,6.45*cos(a)];l=[0,.68,.44];
    bank=-.42+.56*k;f=45-6*k;
  }else if(j===4){
    p=[-2.34+2.17*k,2.85-1.18*k,-8.87-.99*k];l=[0,1.44,1.16];bank=.09-.143*k;f=41-7*k;
  }else if(j===5){
    const a=.22+.82*k,d=7.35+1.12*k;
    p=[-d*sin(a),.55+1.84*k,d*cos(a)];
    l=[.23,1.54,.04];f=42;bank=.15-.28*k+.031*exp(-dt*4)*sin(98*dt);
  }else if(j===6){
    p=[-8.9,.76+.26*k,3.52-6.21*k];l=[0,1.13+2.18*sin(u*PI),.21];
    bank=-.18+.31*k;f=36+9*k;
  }else if(j===7){
    p=[-3.09-2.81*k,.328+.86*k+.097*sin(69*dt)*exp(-dt*5),3.17+3.31*k];
    l=[-.79+.72*k,.54+.43*k,1.63-1.61*k];bank=-.18+.296*k;f=48-11*k;
  }else{
    p=[-6.37+.43*u,1.48+.61*u,6.94-.42*u];l=[0,1.539,0];bank=-.094;f=34;
  }
  return {p,l,f,bank};
}

export default class Ink extends Scene {
  world=new T.Scene();
  cam=new T.PerspectiveCamera(36,16/9,.033,160);
  rt=[makeRT(),makeRT(),makeRT()];
  proof=proof(this.rt);
  sky=backdrop();
  car=new T.Group();
  road=pavement();
  street=new T.Group();
  type=[new T.Group(),new T.Group()];
  rig!:GLTFInstance;
  wheels:T.Object3D[]=[];
  mirror=new T.Group();
  dye=pigment();
  smash=collision(this.world);
  override async init(){
    this.rig=await GLTFManager.instantiate(resolveAsset('pursuit',this.ctx.project).url);
    this.rig.root.traverse(m=>{if((m as T.Mesh).isMesh)(m as T.Mesh).material=this.dye;});
    this.wheels=['frontL','rearL','frontR','rearR'].map(id=>this.rig.part(id));
    this.car.add(this.rig.part('Bellamy'),...this.wheels);
    for(let n=-4;n<=6;n++){
      const o=this.rig.part('avenue'+Math.abs(n%2)).clone();
      o.position.z=n*25;this.street.add(o);
    }
    this.mirror.add(this.street.clone(),this.car.clone());this.mirror.scale.y=-1;
    for(const [i,word] of ['KRAK!','JACKRABBIT'].entries()){
      const letters=this.type[i],char=Array.from(word,(_,k)=>this.rig.part((i?'cover':'noise')+k));
      const widths=char.map(m=>new T.Box3().setFromObject(m).getSize(new T.Vector3()).x);
      const gap=i?.018:.002;
      let x=-(widths.reduce((a,b)=>a+b,0)+gap*(char.length-1))*.5;
      char.forEach((m,k)=>{
        m.position.x=x+widths[k]*.5;
        x+=widths[k]+gap;letters.add(m);
      });
    }
    this.world.add(this.mirror,this.car,this.street,this.road,...this.type);
  }
  override render(f:Frame,out:T.WebGLRenderTarget):PostOverrides{
    const t=max(0,min(f.t,22.487)),j=min(8,Math.floor((t+1/120)/2.5)),u=sat(t/2.5-j);
    const travel=32*max(t-2.12,0)-31.48*max(t-12.5,0)+29*max(t-15,0)-29.41*max(t-20,0);
    const r=this.ctx.renderer,auto=r.autoClear;r.autoClear=false;
    const jump=j===6?3.37*sin(u*PI):0;
    const slide=sin(t*2.5)*.056;
    const chassis=this.car.children[0];
    this.car.position.y=.011+jump;
    this.car.rotation.set(j===6?-.395*cos(PI*u)*sin(PI*u*1.02):0,slide,j===6?.16*sin(u*PI):0);
    chassis.position.y=.014*sin(37*t)+(j===7?-.112*sin(38*u)*exp(-u*9):0);
    chassis.rotation.z=.02*sin(6.2*t);
    this.wheels.forEach(o=>o.rotation.x=travel/.565);
    this.street.position.z=-(travel%50);
    this.street.visible=this.mirror.visible=this.road.visible=j!==6;
    const [avenue,body]=this.mirror.children;
    avenue.position.copy(this.street.position);body.position.copy(this.car.position);body.rotation.copy(this.car.rotation);
    body.children.forEach((m,i)=>{m.rotation.copy(this.car.children[i].rotation);m.position.copy(this.car.children[i].position);});
    const dye=this.dye.uniforms;
    this.sky.u.t.value=this.road.material.uniforms.t.value=dye.clock.value=t;
    dye.cover.value=+(j===4);
    this.road.material.uniforms.travel.value=dye.travel.value=travel;
    this.sky.u.j.value=this.proof.u.j.value=j;this.proof.u.t.value=t;
    this.smash(t,j);
    for(let i=0;i<(j===2?3:1);i++){
      const {p,l,bank,f}=lens(t,j,i),cam=this.cam;
      cam.position.set(...p);cam.lookAt(...l);cam.rotateZ(bank);cam.fov=f;
      cam.updateProjectionMatrix();cam.updateMatrixWorld();
      this.type.forEach((group,index)=>{
        group.visible=j===(index?8:5);
        if(!group.visible)return;
        const D=cam.position.distanceTo(new T.Vector3(...l))+2.6;
        const h=2*D*Math.tan(f*PI/360);
        group.position.set(0,h*(index?.271:.252),-D).applyMatrix4(cam.matrixWorld);
        group.quaternion.copy(cam.quaternion);
        group.rotateZ(index?.042:.094);group.rotateY(index?-.071:.21*(.5-u));
        group.scale.setScalar(h*(index?.198:.258));
        group.children.forEach((m,k)=>{
          const age=max(0,t-j*2.5-.019*k);
          m.position.y=(index?.021:.051)*sin(k*3.87)+.081*exp(-age*11)*cos(age*23);
          m.position.z=.057*cos(k*1.4)-.18*exp(-age*14);
          m.scale.y=index?1.23:1.13;
        });
      });
      this.sky.render(r,this.rt[i],true);r.render(this.world,cam);
    }
    this.proof.render(r,out,true);r.autoClear=auto;r.resetState();
    return {hud:0,frame:0,metricReadout:0,ca:.42,exposure:1.06,halation:.04,bloom:.16,bloomThreshold:1.3,
      vignette:.29,grain:.061,toneMap:'legacy'};
  }
  override dispose(){
    this.world.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
    this.rig.dispose();this.rt.forEach(rt=>rt.dispose());this.sky.dispose();this.proof.dispose();
  }
}
