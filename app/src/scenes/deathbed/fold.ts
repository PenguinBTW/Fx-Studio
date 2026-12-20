// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { B } from '../../engine/voxel/core/blocks';
import { Grid } from '../../engine/voxel/core/grid';
import { assemble } from '../../engine/voxel/core/assembly';
import { cottage, fir, oak, scatter, tower, sails } from './valley';
import { box, group, Chips, noise, type SetBuilder, type Root } from './workbench';
import { S, L, PI, cos, sin, type Slate } from './marks';

export function orchard() {
  const top=new Grid('map centre'),grow=new Grid('in progress');
  for(let i=-16;i<16;i++)for(let j=-16;j<16;j++){
    const edge=Math.max(Math.abs(i),Math.abs(j));
    const lane=Math.abs(i)<2&&j>=-5;
    const h=lane?0:Math.floor(Math.max(0,edge-10)*noise(i,j)*.56);
    const brook=i>3+sin(j*.27)*2&&i<8+sin(j*.27)*2;
    top.box(i,-4,j,i,h-1,j,(_,y)=>y<h-1?y<-2?B.stone:B.dirt:lane?
      (noise(i,j,74)>.23?B.path:B.coarse_dirt):brook?B.water:B.grass);
    if(!lane&&!brook)scatter(top,i,h,j,.94);
    if(brook&&noise(i,j,51)>.91)top.set(i,h,j,B.lily_pad);
  }
  for(let x=-15;x<=-6;x++)for(let z=3;z<=12;z++){
    const y=top.top(x,z)+1;
    top.set(x,y,z,z%4?B.hay:B.sugar_cane);
  }
  cottage(grow,-5,0,-9);
  tower(grow,7,0,-10);
  for(const [x,z] of [[-9,1],[11,-2],[-12,-6],[-6,9],[11,7],[-13,10],[13,-12],[9,11]])oak(grow,x,0,z,6,z>0||z===-6);
  return {top,grow};
}
export function leafFace(k:number) {
  const g=new Grid('panel '+k);
  for(let i=-16;i<16;i++)for(let j=0;j<32;j++){
    const h=Math.floor((2.3+1.5*sin(i*.3+j*.24)+1.3*cos(j*.62))*(k===3?1.51:1));
    const river=k===1||k===3?Math.abs(i-4*sin(j*.25))<3:false;
    g.box(i,-2,j,i,h,j,(_,y)=>y<h?B.dirt:river?B.water:k===3?B.snow:k===2?B.sand:B.grass);
    if(!river&&k!==2)scatter(g,i,h+1,j);
    if(i%5===0&&j%5===0&&!river&&j>3&&noise(i,j,k)>.55)fir(g,i,h+1,j,5,k===3);
  }
  return g;
}
export function countryside(parent:Root) {
  const b=new Chips();
  for(let i=0;i<134;i++) {
    const x=noise(i,11)*246-123,y=noise(i,17)*15-9,z=-49-noise(4,i)*83;
    for(let j=0;j<7;j++)b.add(x+j*2,y+sin(j*.6)*1.4,z,4,1.5+noise(i,j)*4,6+noise(j,i)*6,j%4?0xfff9e3:0xf4e9e3);
  }
  for(let i=0;i<129;i++){
    const a=noise(i,23)*2*PI,d=71+noise(7,i)*117,x=d*cos(a),z=d*sin(a),y=-55-noise(88,i)*48;
    for(let j=-4;j<=4;j++)b.add(x+j*4,y+cos(j*.63)*3,z,5,3+noise(i,j)*4,13,0xffd8bc);
  }
  return b.cast(parent,.14);
}
export type GroundBuilder=(stage:Parameters<SetBuilder>[0],world:T.Group,top:Grid)=>(f:Slate)=>number;
export function makeFold(stage:Parameters<SetBuilder>[0],parent:T.Group,ground?:GroundBuilder){
  const {top,grow}=orchard();
  const sunlit=countryside(parent);
  const world=group(parent);
  const expand=ground?.(stage,world,top);
  if(!expand)stage.addGrid(top,{parent:world});
  const {flights,span}=assemble(grow,(x,y,z)=>.48+y*.122+Math.abs(x)*.086+noise(x,z,y)*.34,
    (x,y,z)=>[x*1.9+sin(y)*2,y+8+noise(x,y)*9,z*1.9],.77);
  stage.addFlights(flights,{parent:world});
  stage.addGrid(grow,{parent:world,span});
  const mill=sails(world,7.5,8.7,-6.6);
  const panels=Array.from({length:4},(_,i)=>{
    const hub=group(world);hub.rotation.y=i*PI/2;
    const face=group(hub,0,-3.83,16);
    stage.addGrid(leafFace(i),{parent:face});
    if(i===1){
      const finish=group(face,0,0,32);stage.addGrid(leafFace(4),{parent:finish});
      return {face,finish};
    }
    return {face};
  });
  const pathLights=new Chips();
  for(const side of [-1,1])for(let j=-3;j<13;j+=3){
    const x=side*2.46;
    pathLights.add(x,.59,j,.19,1.18,.19,0x6b391c);
    pathLights.add(x,1.26,j,.29,.16,.29,0x875735);
    pathLights.add(x,1.55,j,.25,.45,.25,0xffc142);
    pathLights.add(x,1.83,j,.34,.11,.34,0x6c3920);
    if(j<10)pathLights.add(x,.78,j+1.5,.13,.16,3,0x905329);
  }
  const fence=pathLights.cast(world,.47);
  return (f:Slate)=>{
    const k=f.fold??0;
    const growth=expand?.(f)??1;
    fence.scale.y=Math.max(.001,S(.08,.46,growth));
    fence.visible=growth>.08;
    for(const [i,{face,finish}] of panels.entries()){
      face.position.y=-3.83-26*(1-growth);
      face.visible=growth>.005;
      face.rotation.x=PI*.5*S(i*.069,.79+i*.069,k);
      if(finish)finish.rotation.x=PI*.5*S(0,.6,k);
    }
    mill.rotation.z=f.time*.88;
    mill.scale.setScalar(Math.max(.001,S(1.94,2.75,f.build??4)));
    sunlit.position.x=sin(f.time*.18)*3;
    sunlit.position.y=-7-7*k;
  };
}
export const fold:SetBuilder=(stage,parent)=>makeFold(stage,parent);

// Low poly desk model with a lit window for every window in the full-size set.
export function model(parent:Root) {
  const root=group(parent);
  const b=new Chips();
  b.add(0,-.5,0,1,1,1,0x825032);
  for(const side of [-1,1])for(let j=0;j<2;j++)for(let i=0;i<16;i++)for(let k=0;k<16;k++){
    const p=side*.501,q=(i-7.5)/16,r=(-k-.5)/16;
    const col=(k===0||k<3+noise(i,j)*2?[0x99b945,0x508241,0x6d9629]:[0x914b27,0x69412a,0xbf8557,0x945b32])[Math.floor(noise(i,k,j)*3)];
    b.add(j?p:q,r,j?q:p,j?.009:.063,.063,j?.063:.009,col);
  }
  b.add(0,0,0,1,.028,1,0x8eae3c);
  b.add(.19,.015,0,.16,.01,.99,0x28abc3);
  b.add(0,.018,.2,.1,.01,.6,0xd39541);
  b.add(-.16,.102,-.28,.29,.21,.23,0xf6d69f);
  b.add(-.16,.12,-.16,.16,.08,.02,0xffb13b);
  for(let i=-4;i<=4;i++)b.add(-.16+i*.038,.26-.028*Math.abs(i),-.28,.044,.081,.32,0x982d20);
  b.add(.22,.19,-.31,.17,.37,.17,0xffefd2);b.add(.22,.38,-.31,.19,.102,.19,0xad3827);
  for(const sign of [-1,1])for(const z of [-.32,-.02,.32]){
    b.add(sign*.379,.067,z,.04,.15,.04,0x703920);
    b.add(sign*.379,.177,z,.2,.13,.18,z>0?0xff9c98:0x699a21);
    b.add(sign*.379,.236,z,.115,.125,.128,z>0?0xffd9b2:0x83b52b);
  }
  b.cast(root);
  const rotor=sails(root,.22,.26,-.205,.029);
  for(const sign of [-1,1]){
    box(root,.038*sign,.053,.105,.032,.075,.028,sign<0?0xffb412:0x1285ee);
    box(root,.038*sign,.107,.105,.04,.04,.04,0x582a22);
  }
  return {root,rotor};
}
