// VIVA shared kit: clock, camera tracks, looks, heroes, props, lettering.
import * as T from 'three';
import {B} from '../../engine/voxel/core/blocks';
import {Grid} from '../../engine/voxel/core/grid';
import {clamp,lerp as mix,smooth as s,easeOutBack,type V3} from '../../engine/voxel/core/math';
import {POSES,partPoses,lerpPose,type Pose,type Placement} from '../../engine/voxel/core/rig';
import {plant} from '../../engine/voxel/core/performance';
import {VoxelCharacter,VoxelCrowd,type Expr,type Look as Skin} from '../../engine/voxel/render/character';
import {PK,type BurstOpts} from '../../engine/voxel/render/particles';
import {LOOKS,lerpLook,type Look} from '../../engine/voxel/render/looks';
import type {VoxelStage,Shot} from '../../engine/voxel/render/stage';
import {textPolys,glyphShapes,voxelText,type Font} from '../icefairy/lib/vfont';
import {SCORE,on} from './score';

export {B,Grid,POSES,PK,mix,s,clamp,lerpLook,lerpPose,easeOutBack,SCORE,on,type V3,type Look,type Shot,type Pose,type Font};
export const {sin,cos,PI,floor,round,abs,pow,exp,max,min,sqrt,hypot,atan2,sign}=Math;
export const TAU=2*PI;
export const T0=.8139,SPB=60/138.007;
export const beat=(t:number)=>(t-T0)/SPB;
export const bar=(n:number)=>T0+n*4*SPB;
export const hit=(t:number,k=4.6)=>exp(-((beat(t)%1+1)%1)*k);
export const hit2=(t:number,k=3.2)=>exp(-(((beat(t)/2)%1+1)%1)*2*k);
export const gate=(a:number,b:number,c:number,d:number,t:number)=>s(a,b,t)*(1-s(c,d,t));
export const bell=(at:number,w:number,t:number)=>exp(-(((t-at)/w)**2));
export const ran=(n:number)=>T.MathUtils.euclideanModulo(sin(n*39.156+1.345)*14526.47,1);
export type Root=T.Object3D;
export function group(p:Root,x=0,y=0,z=0,k=1){const a=new T.Group();a.position.set(x,y,z);a.scale.setScalar(k);p.add(a);return a;}

// Monotone cubic: keeps velocity through passing keys, never overshoots a landing.
export function curve(keys:number[][]){
  const rate=(i:number,j:number)=>(keys[i+1][j]-keys[i][j])/(keys[i+1][0]-keys[i][0]);
  const tan=keys.map((row,i)=>row.map((_,j)=>{
    if(i===0||i===keys.length-1)return 0;
    const a=rate(i-1,j),b=rate(i,j);return a*b<=0?0:2*a*b/(a+b);
  }));
  return (t:number)=>{
    let i=0;while(i<keys.length-2&&keys[i+1][0]<t)i++;
    const a=keys[i],b=keys[i+1],span=b[0]-a[0],u=clamp((t-a[0])/span);
    return a.slice(1).map((v,n)=>mix(v,b[n+1],u*u*(3-2*u))+span*u*(1-u)*((1-u)*tan[i][n+1]-u*tan[i+1][n+1]));
  };
}
// Camera track. Key: [t, px,py,pz, lx,ly,lz, fov, roll]. `life` adds breathing and a beat nudge.
export function track(keys:number[][],life=1){
  const f=curve(keys.map(k=>k.length<10?[...k,0].slice(0,10):k));
  return (t:number):Shot=>{
    const [px,py,pz,lx,ly,lz,fov,roll]=f(t),d=hypot(px-lx,py-ly,pz-lz),k=hit(t)*life;
    const w=.004*d*life;
    return {p:[px+w*sin(t*1.31),py+w*sin(t*1.77+1)+.0016*d*k,pz+w*cos(t*1.13)],l:[lx,ly,lz],fov:fov-.35*k,
      roll:(roll??0)+life*.004*sin(t*2.1),focus:d,aperture:d<7?2.4:1.3,shadowExt:min(150,max(18,d*1.4)),near:.05,far:2600};
  };
}

const base=LOOKS.day;
export const noon:Look={...base,zenith:[.03,.25,.82],mid:[.09,.55,1.08],horizon:[.95,.93,.82],lightDir:[-.5,.83,.42],
  light:[3.1,2.78,2.32],hemi:1.7,hemiGround:[.48,.46,.6],fogDensity:.0055,sunDir:[-.54,.42,-.82],rays:.12,
  flatAmb:[.06,.058,.072],emisGain:1.5,cloudCover:.5};
export const golden:Look={...LOOKS.goldenHour,light:[4.3,2.7,1.5],hemi:1.3,fogDensity:.0032,flatAmb:[.07,.05,.045],
  hemiSky:[.72,.62,.86],cloudCover:.5,rays:.4};
export const dawn:Look={...noon,zenith:[.05,.1,.3],mid:[.22,.27,.5],horizon:[1.25,.72,.55],fog:[.42,.42,.6],
  sunDir:[.1,.085,-.99],sunDisc:[14,8,4],halo:[2.4,1.2,.6],lightDir:[.34,.36,-.87],light:[3.0,1.9,1.3],sunSize:.06,
  hemiSky:[.55,.66,1.1],hemiGround:[.5,.42,.5],hemi:1.9,fogDensity:.0052,cloud:[1.6,.9,.75],cloudShade:[.3,.3,.52],
  flatAmb:[.09,.09,.13],emisGain:2.2,rays:.22,cloudCover:.55};
export const dusk:Look={...noon,zenith:[.04,.1,.48],mid:[.55,.24,.4],horizon:[1.6,.66,.22],fog:[.74,.33,.24],
  sunDir:[.38,.13,-.9],halo:[2.3,1.15,.42],light:[3.3,2.0,1.12],lightDir:[.4,.34,-.85],sunSize:.066,cloud:[2.1,.95,.47],
  cloudShade:[.68,.31,.45],hemiSky:[.68,.57,.9],hemi:1.4,rays:.34};
export const night:Look={...noon,zenith:[.004,.006,.045],mid:[.015,.026,.14],horizon:[.19,.13,.33],fog:[.07,.1,.24],
  sunDir:[-.43,-.47,-.9],halo:[.2,.07,.19],sunDisc:[.01,.01,.02],ground:[.017,.01,.05],hemiSky:[.43,.58,1],
  hemiGround:[.5,.23,.4],hemi:1.2,light:[1.4,1.7,2.4],lightDir:[.38,.6,.6],moon:1,moonDir:[.41,.36,-.84],moonSize:.07,stars:1,
  cloud:[.23,.14,.4],cloudShade:[.044,.023,.09],flatAmb:[.058,.037,.11],clouds:.3,emisGain:1.9,rays:0};
export const ember:Look={...night,horizon:[1.1,.3,.08],mid:[.25,.06,.08],fog:[.42,.13,.07],fogDensity:.011,
  hemiGround:[.95,.34,.12],hemiSky:[.5,.3,.5],light:[2.4,1.2,.7],lightDir:[-.3,.5,.8],stars:.4,flatAmb:[.1,.04,.03],emisGain:2.3};
export const storm:Look={...noon,zenith:[.06,.08,.12],mid:[.16,.19,.24],horizon:[.42,.45,.5],fog:[.3,.33,.38],fogDensity:.013,
  light:[1.5,1.55,1.75],hemi:1.25,hemiSky:[.6,.68,.86],hemiGround:[.3,.3,.36],cloud:[.5,.53,.6],cloudShade:[.1,.11,.15],
  cloudCover:.95,clouds:1,rays:0,sunDisc:[.3,.3,.3],halo:[.2,.2,.24],flatAmb:[.06,.065,.08]};
export const deep:Look={...night,zenith:[.02,.2,.34],mid:[.01,.1,.22],horizon:[.0,.05,.14],ground:[0,.02,.06],fog:[.01,.1,.2],
  fogDensity:.03,stars:0,moon:0,clouds:0,light:[.9,1.9,2.2],lightDir:[.1,1,.15],hemiSky:[.2,.75,1],hemiGround:[.05,.2,.34],
  hemi:1.3,flatAmb:[.02,.07,.1],emisGain:2.4};
export const heaven:Look={...noon,zenith:[.45,.62,1.05],mid:[.95,.9,1.0],horizon:[1.6,1.35,1.0],fog:[1.1,1.0,.92],fogDensity:.009,
  light:[3.6,3.2,2.6],hemi:1.9,hemiSky:[1,.96,.9],hemiGround:[.9,.8,.7],sunDir:[0,.35,-.94],halo:[2.4,2,1.4],rays:.5,
  cloud:[2.4,2.2,2],cloudShade:[1,.86,.8],cloudCover:.7,flatAmb:[.1,.09,.08]};
export const candle:Look={...night,stars:0,moon:0,clouds:0,zenith:[.02,.012,.01],mid:[.03,.018,.012],horizon:[.05,.03,.02],
  fog:[.05,.028,.018],fogDensity:.012,light:[2.2,1.5,.9],lightDir:[.3,.8,.5],hemiSky:[.9,.6,.36],hemiGround:[.5,.26,.14],
  hemi:1.1,flatAmb:[.09,.05,.03],emisGain:2.4,ground:[.02,.012,.01]};

const KING:Skin={skin:0xf2b98a,hair:0x3a2416,hair2:0x5a3a22,eyes:0x24486a,top:0xb3161f,top2:0x6e0c16,tee:0xf6e7c0,
  bottom:0xf4ead2,shoes:0x3b2415,socks:0xd9a520,sleeves:'long'};
const OLD:Skin={skin:0xe2ad88,hair:0xdedbd2,hair2:0xb9b5aa,eyes:0x35506a,top:0x6f6a63,top2:0x4a4640,tee:0x8d867a,
  bottom:0x3d3a3c,shoes:0x2a2220,socks:0x56504a,sleeves:'long'};
export type WordStyle={outline?:number,font?:number,fill?:number,edge?:number,glow?:number,depth?:number,spacing?:number};
export type Who='king'|'old';
export type Perform={pl:Placement,pose:Pose};
export type Take={lens:(t:number)=>Shot,look:(t:number)=>Look,play:(t:number)=>void,door?:number,post?:(t:number)=>Record<string,unknown>};

export class Kit {
  root:Root;
  king?:VoxelCharacter;old?:VoxelCharacter;
  fonts:Font[]=[];
  solids:{grid:Grid,node:Root}[]=[];
  bodies:{who:Who,pl:Placement,pose:Pose}[]=[];
  private stock=new Map<Grid,T.Group>();
  private watchers:((t:number)=>void)[]=[];
  private box=new T.BoxGeometry();
  private paint=new Map<string,T.Material>();
  private cape:T.Group[]=[];
  private broom?:T.Group;private broomK?:T.Group;
  baking=false;private sparked=new Set<string>();
  crownOn?:T.Group;
  constructor(public stage?:VoxelStage){
    this.root=stage?.S??new T.Scene();
    if(!stage)return;
    const k=this.king=new VoxelCharacter(KING,41),o=this.old=new VoxelCharacter(OLD,17);
    k.u.uRim.value=.3;o.u.uRim.value=.3;
    this.root.add(k.root,o.root);
    const part=(c:VoxelCharacter,n:string)=>c.meshes.find(m=>m.part===n)!.mesh;
    const head=part(k,'head'),chest=part(k,'body');
    this.crownOn=group(head,0,8,0);this.crown(this.crownOn,1);
    // ermine collar, gold chain, sash
    this.brick(chest,0xfbf3df,[0,11.3,0],[9.6,1.8,5.6]);
    for(let i=-2;i<=2;i++)this.brick(chest,0x1b1512,[i*1.9,11.3,2.85],[.6,.6,.2]);
    this.brick(chest,0xffc93c,[0,8.6,2.2],[5,.7,.3],.9);this.brick(chest,0xff3046,[0,7.6,2.3],[1.3,1.3,.3],1.6);
    this.brick(chest,0xe2b33c,[0,2.2,0],[8.4,1.2,4.5]);
    // cape: four hinged panels off the shoulders
    let parent:Root=group(chest,0,11.4,-2.2);
    for(let i=0;i<4;i++){
      const g=group(parent,0,i?-4.6:0,0);this.cape.push(g);
      this.brick(g,0x9c0f1c,[0,-2.3,-.25],[9.4+i*.9,4.7,.7]);
      this.brick(g,0x5c0812,[0,-2.3,.12],[8.6+i*.9,4.4,.2]);
      if(i===3){this.brick(g,0xfbf3df,[0,-4.4,-.25],[12.4,1.3,1.0]);for(let j=-2;j<=2;j++)this.brick(g,0x1b1512,[j*2.3,-4.4,-.8],[.6,.6,.2]);}
      parent=g;
    }
    // the old man: beard, brows, cap, scarf, broom
    const oh=part(o,'head'),oc=part(o,'body'),arm=part(o,'armR');
    this.brick(oh,0xe9e6dd,[0,1.1,4.3],[6.4,2.6,.9]);this.brick(oh,0xe9e6dd,[0,-.4,4.2],[4.2,1.6,.8]);
    for(const i of [-1,1]){this.brick(oh,0xe9e6dd,[i*2,5.3,4.25],[2.4,.7,.5]);this.brick(oh,0xe9e6dd,[i*3.9,2.2,2.6],[.8,3.6,3.2]);}
    this.brick(oh,0x4d4640,[0,8.3,-.2],[9,1.5,9.2]);this.brick(oh,0x3b3530,[0,7.9,5.2],[7,.7,2.2]);
    this.brick(oc,0x8a2f2a,[0,11.2,.1],[9,1.7,5]);this.brick(oc,0x8a2f2a,[2.6,8,2.3],[2,5.4,.6]);
    for(const [a,who] of [[arm,'old'],[part(k,'armR'),'king']] as const){
      const b=group(a,0,-10.5,-1);b.rotation.x=-.35;if(who==='old')this.broom=b;else{this.broomK=b;b.visible=false;b.rotation.set(.5,0,.7);}
      this.brick(b,0x8a6238,[0,2,0],[.9,30,.9]);this.brick(b,0x5b3e22,[0,-13.5,0],[5.4,1.6,2]);
      for(let i=-2;i<=2;i++)this.brick(b,i%2?0xd9b45a:0xc79c3f,[i*1.05,-16.6,0],[.9,4.8,1.6]);
    }
  }
  // A crown prop in pixel units (16 px = 1 block): band 9 wide. Parent decides the scale.
  crown(parent:Root,glow=1){
    const g=group(parent),G=0xf5b21a,H=0xffe27a,D=0xb87a10;
    for(const [x,z,w,d] of [[0,4.6,10.2,1],[0,-4.6,10.2,1],[4.6,0,1,8.2],[-4.6,0,1,8.2]]){
      this.brick(g,G,[x,1.5,z],[w,2,d],.5*glow);this.brick(g,H,[x*1.03,.25,z*1.03],[w+.4,.5,d+.4],.8*glow);
      this.brick(g,D,[x*1.02,2.6,z*1.02],[w+.2,.3,d+.2],.4*glow);
    }
    this.brick(g,0x8d1620,[0,2.2,0],[8.2,2.6,8.2]);this.brick(g,0xa31c28,[0,3.7,0],[6.2,.8,6.2]);
    for(let i=0;i<8;i++){
      const a=i*PI/4,c=i%2===1,px=c?sign(sin(a))*4.6:round(sin(a))*4.6,pz=c?sign(cos(a))*4.6:round(cos(a))*4.6,h=c?2.2:3.6;
      this.brick(g,G,[px,2.5+h/2,pz],[1.5,h,1.5],.5*glow);
      if(!c){this.brick(g,G,[px,6.6,pz],[.9,1,.9],.5*glow);this.brick(g,H,[px,7.5,pz],[1.5,.8,1.5],.8*glow);}
      this.brick(g,c?0x2bd4ff:0x41e06c,[px*1.08,c?4:2.9,pz*1.08],[.9,.9,.9],1.9*glow);
    }
    this.brick(g,0xff1838,[0,1.6,5.2],[2.2,1.8,.5],2.4*glow);this.brick(g,H,[0,1.6,5.05],[3,2.6,.3],.8*glow);
    return g;
  }
  brick(parent:Root,c:number,p:V3,size:V3,glow=0,opacity=1){
    const key=c+'|'+glow+'|'+opacity;
    if(!this.paint.has(key)){
      const col=new T.Color(c);
      this.paint.set(key,glow>1?new T.MeshBasicMaterial({color:col.multiplyScalar(glow*.62),transparent:opacity<1,opacity}):
        new T.MeshPhongMaterial({color:c,shininess:glow?70:26,specular:glow?0xffe9a8:0x3a2c26,emissive:c,emissiveIntensity:glow*.16,transparent:opacity<1,opacity}));
    }
    const o=new T.Mesh(this.box,this.paint.get(key));o.position.set(...p);o.scale.set(...size);
    o.castShadow=o.receiveShadow=glow<=1&&opacity===1;parent.add(o);return o;
  }
  put(g:Grid,parent:Root=this.root,x=0,y=0,z=0,k=1){
    const o=group(parent,x,y,z,k);
    if(this.stage){
      const master=this.stock.get(g);
      if(master){
        for(const child of master.children){const m=child as T.Mesh,a=m.clone();a.customDepthMaterial=m.customDepthMaterial;o.add(a);}
      }else this.stock.set(g,this.stage.addGrid(g,{parent:o}));
    }
    this.solids.push({grid:g,node:o});return o;
  }
  hero(who:Who,t:number,pos:V3,pose:Pose,yaw=0,scale=1,face:Expr='open',grounded=true,cape=.25){
    const pl={p:pos,yaw,scale};
    if(grounded)plant(pose);
    this.bodies.push({who,pl,pose});
    const c=this[who];if(!c)return;
    c.visible=true;c.set(pl,pose);
    c.setFace((t*1.13+(who==='old'?.4:0))%4.3<.09?'blink':face);
    if(who==='king')this.cape.forEach((g,i)=>g.rotation.x=(i?.12:.1)+cape*(i?.34:.5)+cape*.12*sin(t*5.3-i*.9)+.03*sin(t*2.2-i));
  }
  limb(who:Who,n:string){return this[who]?.meshes.find(m=>m.part===n)!.mesh as Root|undefined;}
  hasCrown(v:boolean){if(this.crownOn)this.crownOn.visible=v;}
  hasBroom(v:boolean,king=false){if(this.broom)this.broom.visible=v;if(this.broomK)this.broomK.visible=king;}
  part(who:Who,n:'head'|'body'|'armR'|'armL'){const b=this.bodies.findLast(a=>a.who===who)!;return partPoses(b.pl,b.pose)[n];}
  // World point on a part of the last-posed hero: `off` is in rig pixels from the part pivot (hand = [0,-10,0], head top = [0,8,0]).
  at(who:Who,n:'head'|'body'|'armR'|'armL',off:V3=[0,-10,0]):V3{
    const a=this.part(who,n) as {p:V3,q:number[],s:number},v=new T.Vector3(...off).applyQuaternion(new T.Quaternion(a.q[0],a.q[1],a.q[2],a.q[3])).multiplyScalar(a.s);
    return [a.p[0]+v.x,a.p[1]+v.y,a.p[2]+v.z];
  }
  // A taut line between two points; call the returned setter every frame.
  rope(parent:Root,c=0xe9dcc0,w=.04,glow=0){
    const m=this.brick(parent,c,[0,0,0],[w,1,w],glow),A=new T.Vector3(),Bv=new T.Vector3(),up=new T.Vector3(0,1,0);
    return (a:V3,b:V3,on=true)=>{m.visible=on;if(!on)return;A.set(...a);Bv.set(...b);m.position.copy(A).add(Bv).multiplyScalar(.5);
      const d=Bv.clone().sub(A),len=d.length();m.scale.set(w,len,w);m.quaternion.setFromUnitVectors(up,d.divideScalar(len||1));};
  }
  clear(){this.bodies.length=0;if(this.king)this.king.visible=false;if(this.old)this.old.visible=false;}
  crowd(parent:Root,at:Placement[],pose:(t:number,i:number)=>Pose,palette:number[]=[0xc0392b,0x2e86ab,0xe0a526,0x5d8a3a,0xe8dcc0,0x6a4ca0,0x9c4a2f,0x3f6f8f],move?:(t:number,i:number,pl:Placement)=>Placement){
    if(!this.stage)return;
    const crowd=new VoxelCrowd(at.map((pl,i)=>({skin:(i*7+floor(ran(i)*77))%palette.length,at:(t:number)=>({pl:move?move(t,i,pl):pl,pose:pose(t,i)})})),
      palette.map((top,i)=>({...OLD,top,top2:new T.Color(top).multiplyScalar(.6).getHex(),tee:0xe9dfc8,bottom:[0x4a3a2c,0x33343c,0x5a4a3a][i%3],
        skin:[0xffc792,0xd78b56,0xa25d39,0xf0b48a][i%4],hair:[0x3a2416,0x191513,0x80502a,0xc9a14a][i%4],hair2:undefined,scarf:i%2?top:undefined})));
    parent.add(crowd.group);
    this.watchers.push(t=>{if(parent.visible)crowd.update(t);});
    return crowd;
  }
  // An extra named actor for one take.
  actor(look:Partial<Skin>,seed=3){
    if(!this.stage)return (_t:number,_p:V3,_pose:Pose,_yaw=0,_scale=1,_face:Expr='open')=>{};
    const c=new VoxelCharacter({...OLD,...look},seed);c.u.uRim.value=.3;this.root.add(c.root);
    return (t:number,p:V3,pose:Pose,yaw=0,scale=1,face:Expr='open')=>{plant(pose);c.set({p,yaw,scale},pose);c.setFace((t*1.07+seed)%4.1<.09?'blink':face);};
  }
  // A die, 1 unit, six up.
  die(parent:Root,c=0xfff6e6,pip=0x7a0c18){
    const g=group(parent);this.brick(g,c,[0,0,0],[1,1,1]);
    const faces:[V3,V3,V3,number][]=[[[0,1,0],[1,0,0],[0,0,1],6],[[0,-1,0],[1,0,0],[0,0,1],1],[[0,0,1],[1,0,0],[0,1,0],5],[[0,0,-1],[1,0,0],[0,1,0],2],[[1,0,0],[0,0,1],[0,1,0],4],[[-1,0,0],[0,0,1],[0,1,0],3]];
    const spots:Record<number,number[][]>={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,1],[-1,1],[1,-1]],5:[[-1,-1],[1,1],[-1,1],[1,-1],[0,0]],6:[[-1,-1],[1,1],[-1,1],[1,-1],[-1,0],[1,0]]};
    for(const [n,u,v,k] of faces)for(const [a,b] of spots[k]){
      const p=[0,1,2].map(i=>n[i]*.5+u[i]*a*.27+v[i]*b*.27) as V3,size=[0,1,2].map(i=>n[i]?.04:.17) as V3;
      this.brick(g,pip,p,size);
    }
    return g;
  }
  watch(fn:(t:number)=>void){this.watchers.push(fn);}
  update(t:number){this.watchers.forEach(fn=>fn(t));}
  // Particle buffers are built once after build(), so timed bursts are collected by a bake pass over the entry window (film.ts).
  burst(p:V3,t:number,n:number,kind:number,o:BurstOpts){if(this.baking)this.stage?.fx.burst(p,t,n,kind,o);}
  spark(p:V3,t:number,r=1,col:V3=[1,.6,.12],n=120){
    const key=p.join()+'|'+round(t*10);if(!this.baking||this.sparked.has(key))return;this.sparked.add(key);
    this.burst(p,t,n,PK.SPARK,{speed:r*8,life:.7,size:r*.06,col,gain:3.6});
    this.burst(p,t,round(n*.45),PK.BIT,{speed:r*3.4,life:.7,size:.11*r,col,gain:1.3});
  }
  light(parent:Root,c:number,p:V3,power=30,range=18){
    const l=new T.PointLight(c,power,range,1.6);l.position.set(...p);parent.add(l);return l;
  }
  // Extruded lettering, cap height ~1 unit, centred on x, baseline at y=0, facing +z.
  word(text:string,o:WordStyle={}){
    const body=new T.Group();
    const font=this.fonts[o.font??0];
    if(!font)return {body,width:text.length*.6};
    const gl=textPolys(font,text,1.42,{steps:5,letterSpacing:o.spacing??.03});
    const shapes:T.Shape[]=[];
    for(const g of gl.glyphs)for(const face of glyphShapes(g.contours)){
      const pts=(a:number[][])=>a.map(([x,y])=>new T.Vector2(x-gl.width/2,y));
      const shape=new T.Shape(pts(face.outer));
      for(const hole of face.holes)shape.holes.push(new T.Path(pts(hole)));
      shapes.push(shape);
    }
    const fill=o.fill??0xfff3cf,edge=o.edge??0x2a1420,depth=o.depth??.16,glow=o.glow??.7;
    for(const [bev,z,c,d,e] of [[o.outline??.075,-depth,edge,depth,.1],[.006,.05,fill,.05,glow]] as number[][]){
      const geo=new T.ExtrudeGeometry(shapes,{depth:d,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:4});
      const mat=new T.MeshPhongMaterial({color:c,specular:0x5a4636,shininess:24,emissive:c,emissiveIntensity:e,fog:false});
      const m=new T.Mesh(geo,mat);m.position.z=z;m.castShadow=true;body.add(m);
    }
    return {body,width:gl.width};
  }
  // A line of words on one baseline; returns per-word holders for onset pops.
  line(parent:Root,words:string[],o:WordStyle&{gap?:number,accent?:Record<number,number>}={}){
    const plate=group(parent),gap=o.gap??.34;
    const made=words.map((w,i)=>this.word(w,o.accent?.[i]!==undefined?{...o,fill:o.accent[i]}:o));
    const width=made.reduce((a,b)=>a+b.width,0)+gap*(made.length-1);
    let x=-width/2;
    const holders=made.map(m=>{const h=group(plate,x+m.width/2,0,0);h.add(m.body);x+=m.width+gap;return h;});
    return {plate,holders,width};
  }
  // Block letters as a real voxel grid (x right from 0, y up from 0), `depth` cells thick.
  vox(text:string,size:number,id:number|((x:number,y:number)=>number),o:{font?:number,bold?:number,depth?:number,back?:number}={}){
    const g=new Grid('word '+text);
    const font=this.fonts[o.font??1];
    if(!font)return {grid:g,width:text.length*size*.6,height:size};
    const v=voxelText(font,text,size,{bold:o.bold??.5,letterSpacing:.04});
    for(const [x,y] of v.cells)for(let z=0;z<(o.depth??1);z++)g.set(x,y,z,typeof id==='number'?id:id(x,y));
    if(o.back)for(const [x,y] of v.cells)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])if(!g.get(x+i,y+j,0))g.set(x+i,y+j,-1,o.back);
    return {grid:g,width:v.width,height:v.height};
  }
  // A sung line as stacked rows of extruded words; each word pops on its onset. Width is fitted to `fit` units.
  lyric(parent:Root,i:number,rows:string[],o:WordStyle&{gap?:number,accent?:Record<number,number>,fit?:number,lead?:number,hold?:number,skip?:number,raw?:boolean}={}){
    const node=group(parent),times=(o.raw?SCORE[i].w.map(w=>w[1] as number):cue(i)).slice(o.skip??0),lead=o.lead??1.5;let n=0,widest=0;
    const all:{h:Root,at:number}[]=[];
    const made=rows.map(r=>{
      const words=r.split(' '),acc:Record<number,number>={};
      words.forEach((_,j)=>{if(o.accent?.[n+j]!==undefined)acc[j]=o.accent[n+j];});
      const l=this.line(node,words,{...o,accent:acc});
      l.holders.forEach((h,j)=>all.push({h,at:times[min(n+j,times.length-1)]}));
      n+=words.length;widest=max(widest,l.width);return l;
    });
    made.forEach((l,r)=>l.plate.position.y=(made.length-1-r)*lead);
    const k=(o.fit??8)/widest;node.scale.setScalar(k);
    const end=SCORE[i].e+(o.hold??1.2);
    return {node,words:all,height:made.length*lead*k,width:widest*k,times,play:(t:number,out=end)=>{
      node.visible=t<out+.3;
      for(const a of all){pop(a.h,t,a.at,.22);if(t>out)a.h.scale.multiplyScalar(1-s(out,out+.3,t));}
    }};
  }
  dispose(){
    this.paint.forEach(m=>m.dispose());
    for(const c of [this.king,this.old])Object.values(c?.faces??{}).forEach(m=>m.dispose());
  }
}
// Pop a holder in on a sung onset.
export function pop(o:Root,t:number,at:number,k=.2,from=0){
  const v=o.visible=t>=at-.045;if(!v)return 0;
  const u=easeOutBack((t-at+.045)/k,1.4);o.scale.setScalar(from+(1-from)*u);return u;
}

// Word onsets for a line: forced alignment blended with an even spread (alignment drifts on held notes).
export function cue(i:number){
  const l=SCORE[i],n=l.w.length,a=l.w[0][1],b=min(l.w[n-1][1],a+n*.62);
  return l.w.map(([,t],j)=>n<2?t:mix(a+(b-a)*j/(n-1),min(t,b),.5));
}
// A field of square columns whose tops follow h(x,z,t): seas, sand, crowds of light.
export class Columns {
  mesh:T.InstancedMesh;private m=new T.Matrix4();private c=new T.Color();
  constructor(parent:Root,public nx:number,public nz:number,public cell:number,mat:T.Material){
    this.mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,nx*nz);this.mesh.frustumCulled=false;this.mesh.receiveShadow=true;parent.add(this.mesh);
  }
  set(h:(x:number,z:number)=>number,base:number,col:(x:number,z:number,h:number)=>T.ColorRepresentation){
    const {nx,nz,cell,m,c}=this;let i=0;
    for(let a=0;a<nx;a++)for(let b=0;b<nz;b++,i++){
      const x=(a-nx/2+.5)*cell,z=(b-nz/2+.5)*cell,y=floor(h(x,z)/cell*2)*cell/2,hh=max(.01,y-base);
      m.makeScale(cell,hh,cell);m.setPosition(x,base+hh/2,z);this.mesh.setMatrixAt(i,m);this.mesh.setColorAt(i,c.set(col(x,z,y)));
    }
    this.mesh.instanceMatrix.needsUpdate=true;if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;
  }
}
export const seaMat=()=>new T.MeshPhongMaterial({color:0xffffff,specular:0xcfe8ff,shininess:90,transparent:true,opacity:.93,fog:false});
export const seaCol=(deep=0x0b3f8f,mid=0x1f8fd6,foam=0xe8fbff)=>{
  const a=new T.Color(deep),b=new T.Color(mid),f=new T.Color(foam),o=new T.Color();
  return (k:number,white:number)=>o.copy(a).lerp(b,clamp(k)).lerp(f,clamp(white));
};
