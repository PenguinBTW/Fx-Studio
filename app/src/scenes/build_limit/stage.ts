// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import {B} from '../../engine/voxel/core/blocks';
import {Grid} from '../../engine/voxel/core/grid';
import {clamp,lerp as mix,smooth as s,type V3} from '../../engine/voxel/core/math';
import {POSES,partPoses,type Pose,type Placement} from '../../engine/voxel/core/rig';
import {plant} from '../../engine/voxel/core/performance';
import {VoxelCharacter,VoxelCrowd,type Expr} from '../../engine/voxel/render/character';
import {PK} from '../../engine/voxel/render/particles';
import {LOOKS,lerpLook,type Look} from '../../engine/voxel/render/looks';
import type {VoxelStage,Shot} from '../../engine/voxel/render/stage';
import {orbitPosition} from '../../engine/rig';

export {B,Grid,POSES,mix,s,clamp,lerpLook,PK,type V3,type Look,type Shot};
export const {sin,cos,PI,floor,round,abs,pow,exp,max,min,sqrt,hypot}=Math;
export const TAU=2*PI;
export const beat=(t:number)=>(t-.045)*146/60;
export const hit=(t:number)=>exp(-((beat(t)%1+1)%1)*4.9);
export const gate=(a:number,b:number,c:number,d:number,t:number)=>s(a,b,t)*(1-s(c,d,t));
export const bell=(at:number,width:number,t:number)=>exp(-(((t-at)/width)**2));
export const ran=(n:number)=>T.MathUtils.euclideanModulo(sin(n*39.156+1.345)*14526.47,1);
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export type Root=T.Object3D;
export function group(p:Root,x=0,y=0,z=0,k=1){
  const a=new T.Group();a.position.set(x,y,z);a.scale.setScalar(k);p.add(a);return a;
}

// Monotone cubic tracks retain velocity at passing keys but cannot overshoot a landing.
export function curve(keys:number[][]){
  const rate=(i:number,j:number)=>(keys[i+1][j]-keys[i][j])/(keys[i+1][0]-keys[i][0]);
  const tangents=keys.map((row,i)=>row.map((_,j)=>{
    const a=rate(max(0,i-1),j),b=rate(min(keys.length-2,i),j);
    return a*b<=0?0:2*a*b/(a+b);
  }));
  return (t:number)=>{
    let i=0;while(i<keys.length-2&&keys[i+1][0]<t)i++;
    const a=keys[i],b=keys[i+1],span=b[0]-a[0],u=clamp((t-a[0])/span);
    return a.slice(1).map((v,n)=>mix(v,b[n+1],u*u*(3-2*u))+
      span*u*(1-u)*((1-u)*tangents[i][n+1]-u*tangents[i+1][n+1]));
  };
}

// t, aim xyz, radius, yaw, elevation, vertical field, bank. +Z is downstage.
export function crane(keys:number[][],weight=1){
  const sample=curve(keys);
  return (t:number):Shot=>{
    const [x,y,z,d,yaw,pitch,fov,roll]=sample(t),k=hit(t)*weight;
    const aim:V3=[x,y+.0019*d*k,z];
    const p=orbitPosition(aim,d*(1-.009*k),pitch+.004*sin(t*4.38),yaw+.008*sin(t*3.23));
    return {p,l:aim,fov:fov+.25*sin(t*5.23),roll:roll+weight*(.005*sin(11*t)+.003*k*sin(43*t)),
      aperture:d<6?2.75:1.25,shadowExt:min(124,max(16,d*1.32)),near:.035,far:2100};
  };
}

const noon:Look={...LOOKS.day,zenith:[.025,.26,.83],mid:[.082,.57,1.1],horizon:[.95,.93,.8],
  lightDir:[-.52,.83,.42],light:[3.1,2.76,2.3],hemi:1.74,hemiGround:[.48,.47,.64],fogDensity:.0065,
  sunDir:[-.54,.37,-.86],rays:.116,flatAmb:[.064,.059,.075],emisGain:1.53,cloudCover:.52};
export const sunset:Look={...noon,zenith:[.039,.116,.51],mid:[.56,.23,.37],horizon:[1.61,.65,.205],
  fog:[.745,.315,.215],sunDir:[.38,.14,-.89],halo:[2.3,1.14,.41],light:[3.33,1.98,1.11],sunSize:.068,
  cloud:[2.1,.93,.45],cloudShade:[.69,.31,.45],hemiSky:[.68,.57,.89],hemi:1.42};
export const dark:Look={...noon,zenith:[.004,.005,.044],mid:[.015,.026,.143],horizon:[.205,.133,.341],
  fog:[.074,.11,.257],sunDir:[-.43,-.47,-.9],halo:[.2,.07,.19],sunDisc:[.01,.01,.02],
  ground:[.017,.009,.049],hemiSky:[.43,.59,1],hemiGround:[.51,.225,.398],hemi:1.24,light:[1.45,1.76,2.46],
  moon:1,moonDir:[.41,.36,-.84],moonSize:.066,stars:1,cloud:[.23,.135,.41],cloudShade:[.044,.023,.093],
  flatAmb:[.059,.036,.11],clouds:.32,emisGain:1.78,rays:0};
export const day=noon;
const jacket={skin:0xffb37e,hair:0x271933,hair2:0x513057,eyes:0x134158,top:0xf93522,
  top2:0x9a102a,tee:0xfff7dc,bottom:0x183252,shoes:0xfff3c6,socks:0xf3a21f,scarf:0xffaa12};
export type Perform={pl:Placement,pose:Pose,grounded:boolean};
export type Take={lens:(t:number)=>Shot,look:(t:number)=>Look,play:(t:number)=>void};

export class Forge {
  root:Root;
  player?:VoxelCharacter;
  body?:Perform;
  solids:{grid:Grid,node:Root}[]=[];
  private stock=new Map<Grid,T.Group>();
  private watchers:((t:number)=>void)[]=[];
  private crowdTextures=new Set<T.Texture>();
  private box=new T.BoxGeometry();
  private paint=new Map<number,T.Material>();
  private pet:T.Group;
  private wings:T.Group[]=[];
  constructor(public stage?:VoxelStage){
    this.root=stage?.S??new T.Scene();
    this.pet=group(this.root);this.pet.visible=false;
    if(!stage)return;
    const p=this.player=new VoxelCharacter(jacket,83);
    p.u.uRim.value=.34;
    this.root.add(p.root);
    const head=p.meshes.find(m=>m.part==='head')!.mesh;
    const chest=p.meshes.find(m=>m.part==='body')!.mesh;
    this.brick(head,0xf33417,[0,7.58,-.16],[8.97,1.76,9.42]);
    this.brick(head,0xffb21e,[0,7.83,4.59],[9.8,.67,1.11]);
    this.brick(head,0xffc322,[0,6.23,4.67],[7.47,.75,.48]);
    for(const i of [-1,1]){
      this.brick(head,0x261932,[i*2,6.34,4.9],[3.3,2.38,.47]);
      this.brick(head,0x12afcf,[i*2,6.34,5.17],[2.55,1.62,.34]);
      this.brick(head,0xfff8da,[i*2-.52,6.56,5.39],[.65,.74,.12],1.25);
      this.brick(head,0xfb5620,[4.68*i,5,-.1],[1.2,3.7,3.61]);
      this.brick(head,0xffc536,[5.32*i,5,-.1],[.32,2.3,2.4]);
      this.brick(chest,0xe53b17,[i*3,5.42,2.15],[2.1,9.74,.59]);
      this.brick(chest,0xffc636,[i*2.12,6.64,2.52],[.52,6.18,.21],.78);
    }
    this.brick(chest,0x342542,[0,7.2,2.36],[4,4,.31]).rotation.z=PI/4;
    this.brick(chest,0xff291b,[0,7.2,2.64],[3,3,.28],1.72).rotation.z=PI/4;
    this.brick(chest,0xffed92,[0,7.2,2.88],[1.6,1.6,.2],1.8).rotation.z=PI/4;
    this.brick(this.pet,0x102352,[0,0,0],[.35,.32,.32]);
    this.brick(this.pet,0x2f82ec,[0,.048,.01],[.391,.265,.33]);
    this.brick(this.pet,0xffb922,[0,.191,0],[.14,.072,.14]);
    this.brick(this.pet,0x142541,[0,0,.191],[.319,.212,.04]);
    for(const i of [-1,1]){
      this.brick(this.pet,0x72ffff,[i*.067,0,.22],[.043,.094,.026],2.55);
      const wing=group(this.pet,i*.174,.036,0);this.wings.push(wing);
      for(let j=0;j<3;j++)this.brick(wing,j===0?0xffbb30:0xfff1bc,[i*(.162-j*.038),.05-j*.052,0],[.34-.076*j,.059,.074],1.32);
    }
  }
  brick(parent:Root,c:number,p:V3,size:V3,glow=0){
    const k=c+glow*0x1000000;
    if(!this.paint.has(k))this.paint.set(k,glow?new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(glow)}):
      new T.MeshPhongMaterial({color:c,shininess:31,specular:0x392b27}));
    const o=new T.Mesh(this.box,this.paint.get(k));o.position.set(...p);o.scale.set(...size);
    o.castShadow=o.receiveShadow=!glow;parent.add(o);return o;
  }
  put(g:Grid,parent=this.root,x=0,y=0,z=0,k=1){
    const o=group(parent,x,y,z,k);
    if(this.stage){
      const master=this.stock.get(g);
      if(master){
        // Three's Mesh.clone does not preserve the voxel depth shader.
        for(const child of master.children){
          const m=child as T.Mesh,a=m.clone();a.customDepthMaterial=m.customDepthMaterial;o.add(a);
        }
      }else{
        const skin=this.stage.addGrid(g,{parent:o});
        this.stock.set(g,skin);
      }
    }
    this.solids.push({grid:g,node:o});return o;
  }
  actor(t:number,pos:V3,pose:Pose,yaw=0,scale=1,face:Expr='open',grounded=true){
    const pl={p:pos,yaw,scale};
    if(grounded)plant(pose);
    this.body={pl,pose,grounded};
    if(this.player){
      this.player.visible=true;this.player.set(pl,pose);
      this.player.setFace((t*1.23)%4.67<.08&&t>1?'blink':face);
    }
  }
  badge(){
    const h=this.body!;
    return partPoses(h.pl,h.pose).body;
  }
  timer(t:number,x:number,y:number,z:number,k=1,turn=0){
    const p=this.pet;p.visible=true;p.scale.setScalar(k);
    p.position.set(x,y+.061*k*sin(12*t),z);
    p.rotation.set(-.12+.144*cos(7*t),turn+.25*sin(2.73*t),.13*sin(9*t));
    this.wings.forEach((a,i)=>a.rotation.z=(i?1:-1)*(.24+.69*sin(39*t)));
  }
  clear(){
    this.body=undefined;this.pet.visible=false;if(this.player)this.player.visible=false;
  }
  crowd(parent:Root,at:Placement[],phase=0){
    if(!this.stage)return;
    const clothes=[0xff3452,0x02b7cf,0xffb921,0x76cc1a,0xffeecc,0x5541cd,0xd33188];
    const crowd=new VoxelCrowd(at.map((pl,i)=>({skin:(i*7+floor(ran(i)*77))%clothes.length,
      at:(t:number)=>({pl,pose:POSES.cheer(t+phase+i*.512,.95)})})),
      clothes.map((top,i)=>({...jacket,top,skin:[0xffc792,0xd78b56,0xa25d39][i%3],scarf:top,hair:i%2?0x803628:0x191536})));
    parent.add(crowd.group);
    if(crowd.u.uSkins.value)this.crowdTextures.add(crowd.u.uSkins.value);
    const skin=(crowd.group.children[0] as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>).material.map;
    if(skin)this.crowdTextures.add(skin);
    this.watchers.push(t=>{if(parent.visible)crowd.update(t);});
  }
  update(t:number){this.watchers.forEach(fn=>fn(t));}
  spark(p:V3,t:number,r=1,col:V3=[1,.57,.1],n=134){
    this.stage?.fx.burst(p,t,n,PK.SPARK,{speed:r*8,life:.68,size:r*.056,col,gain:3.7});
    this.stage?.fx.burst(p,t,round(n*.45),PK.BIT,{speed:r*3.4,life:.65,size:.108*r,col,gain:1.33});
  }
  dispose(){
    this.paint.forEach(m=>m.dispose());
    this.crowdTextures.forEach(t=>t.dispose());
    Object.values(this.player?.faces??{}).forEach(m=>m.dispose());
  }
}
