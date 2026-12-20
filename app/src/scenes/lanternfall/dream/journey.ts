// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { LOOKS, lerpLook, type Look } from '../../../engine/voxel/render/looks';
import { smooth as s, type V3 } from '../../../engine/voxel/core/math';
import type { Lyrics } from '../../../engine/lyrics';
import { Beetle, reader } from '../fx/cast';
import { Batch, Glints } from '../fx/lights';
import { actor, DIAL, END, FERRY, guide, PAGES, realm, SKY, STAGE } from './route';
import { airship } from './airship';
import { group, honey, opal, shop, type Part, type Shop } from './craft';
import { library, musicBox } from './musicbox';
import { orrery, spillway } from './spillway';
import { versesInSpace } from './verses';

const blue:Look={...LOOKS.nightSnow,mid:[.02,.17,.33],horizon:[.12,.42,.57],zenith:[.012,.036,.135],
  moonDir:[-.51,.42,-1],moonSize:.086,moonDisc:[3,3.5,3.6],lightDir:[.57,.84,.52],light:[1.74,2.31,3.66],
  hemiSky:[.51,.7,.92],hemiGround:[.49,.28,.53],hemi:1.06,flatAmb:[.07,.083,.164],
  fog:[.008,.105,.195],fogDensity:.029,clouds:.35,emisGain:2.32,stars:1.58,
  post:{...LOOKS.nightSnow.post,bloom:.285,bloomThreshold:1.42,grain:.013,halation:.07,ca:.21,vignette:.34,
    grade:{gain:[1.07,1.04,1],gamma:[.98,.985,1],saturation:1.21}}};
const copper:Look={...blue,zenith:[.018,.008,.042],mid:[.11,.044,.18],horizon:[.54,.11,.11],
  fog:[.042,.016,.083],fogDensity:.039,light:[2.45,1.42,2.06],lightDir:[-.52,.65,.39],
  hemiGround:[.84,.25,.26],stars:2.9,clouds:.15};
const morning:Look={...LOOKS.dawn,lightDir:[-.48,.67,.45],sunDir:[-.64,.12,-1],sunSize:.058,halo:[1.72,.81,.34],
  light:[3.55,2.39,1.86],hemi:1.22,zenith:[.017,.18,.55],mid:[.19,.43,.76],horizon:[1.87,.71,.42],
  cloud:[1.82,.98,.79],cloudShade:[.86,.31,.41],ground:[.43,.24,.41],fogDensity:.018,
  flatAmb:[.064,.081,.14],fog:[.37,.21,.32],rays:.11,clouds:.8,post:{...blue.post,vignette:.26,bloom:.245}};
const evening:Look={...blue,mid:[.093,.041,.27],horizon:[.85,.135,.19],moonDir:[.51,.24,-1],
  fog:[.165,.051,.235],cloud:[.68,.14,.15],fogDensity:.017,clouds:.52,light:[2.18,1.55,3.45]};
export function skyAt(t:number) {
  if(t<DIAL)return blue;
  if(t<PAGES)return copper;
  if(t<STAGE)return lerpLook(morning,evening,s(38,44,t));
  if(t<SKY)return lerpLook(copper,blue,s(62.33,66.8,t));
  return lerpLook(morning,evening,s(76.95,82.25,t));
}

// Close the gap between two scales with a travelling object. All dimensions
// are based on its distance to the lens, including the tall gate's inscribed circle.
function doorways(parent:T.Group,kit:Shop,short:boolean) {
  const root=group(parent),seal=kit.stud(root,0,0,0,1);
  const leaves=group(root),last=kit.lantern(root);
  const band=new T.MeshBasicMaterial({color:0x8e282d});
  const face=new T.MeshBasicMaterial({color:new T.Color(1.94,1.12,.36)});
  for(const side of [-1,1]){
    kit.box(leaves,.82*side,0,0,1.65,2.89,.08,band);
    kit.box(leaves,.78*side,0,.068,1.54,2.79,.07,face);
    for(let i=0;i<25;i++)kit.box(leaves,.79*side,-1.16+i*.095,.116,1.31-(i%6)*.076,.013,.005,kit.brass);
    kit.box(leaves,.11*side,0,.12,.09,2.85,.02,kit.satin);
  }
  const doors=short?[[SKY,seal],[END,last]] as const:
    [[FERRY,seal],[PAGES,leaves],[STAGE,leaves],[END,last]] as const;
  return (t:number,cam:T.PerspectiveCamera)=>{
    const pair=doors.find(([d])=>Math.abs(t-d)<.49);
    root.visible=!!pair;
    if(!pair)return;
    const [at,prop]=pair,dt=t-at, page=prop===leaves;
    for(const m of root.children)m.visible=m===prop;
    const half=Math.tan(cam.fov*Math.PI/360),w=half*Math.max(1,cam.aspect);
    const q=s(-.35,0,dt)-s(0,.32,dt);
    const d=.085;
    const scale=page?1.16:prop===seal?1.85:3.08;
    const u=page?1:Math.max(.00001,q**4);
    const cross=at===STAGE;
    const slide=(-3.14+6.28*s(-.31,.31,dt))*w*d;
    root.position.set(page&&!cross?slide:0,cross?slide:0,-d);
    root.position.applyQuaternion(cam.quaternion).add(cam.position);
    root.quaternion.copy(cam.quaternion);
    root.rotateZ(page?dt*.72+(cross?1.38:-.31):dt*1.88);
    root.scale.set(w*d*scale*u,w*d*scale*u,.016*u);
    prop.rotation.y=page?-.33:0;
  };
}

export async function journey(stage:VoxelStage,env:T.Texture,lyrics:Lyrics,short:boolean,tall:boolean) {
  const kit=shop(env),root=group(stage.S),air=airship(stage,root,kit);
  const sets:Partial<Record<ReturnType<typeof realm>,Part>>={sky:air};
  if(!short) {
    sets.pool=spillway(stage,root,kit);sets.dial=orrery(stage,root,kit);
    sets.pages=library(root,kit);sets.stage=musicBox(stage,root,kit);
  }
  const hero=reader(root,actor),bug=new Beetle(root);
  const spark=new T.PointLight(0xffbd47,1.55,3.84,1.25);
  const key=new T.PointLight(0xffcf8a,3.4,7,1.6);root.add(spark,key);
  const dust=new Glints(root,320), trails=new Batch(root,160);
  const text=await versesInSpace(stage,root,lyrics,short,tall,kit);
  const seams=doorways(group(stage.S),kit,short);
  return {root,seams,dispose:hero.dispose,tick(t:number,k:number,sceneTime=t){
    const part=sets[realm(sceneTime,short)];
    root.visible=!!part;
    if(!part)return;
    for(const g of Object.values(sets))g.root.visible=g===part;
    const state=actor(t,sceneTime);
    hero.update(t,state);
    const p=guide(t,sceneTime),[x,y,z]=state.pl.p;
    key.position.set(x+1.3,y+2.84,z+2.64);key.intensity=3.44+1.11*k;
    spark.position.set(...p);spark.intensity=1.14+.46*k;
    bug.set(t,p,.63+.063*k,-.85+.36*Math.sin(4*t),.22*Math.sin(5.41*t));
    for(let j=0;j<129;j++){
      const u=j/129, [X,Y,Z]=guide(t-u*.64,sceneTime);
      const v:V3=[X+.09*u*Math.sin(j),Y-.17*u+.081*u*Math.cos(j),Z];
      dust.add(...v,.21-.091*u,j%3?honey:opal,(1-u)*.94);
      if(j%7===0)trails.block(...v,.022,.018,.017,honey,1.6*(1-u));
    }
    dust.upload();trails.upload();part.tick(t,k);text(sceneTime);
  }};
}
