// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { VoxelCharacter } from '../../engine/voxel/render/character';
import { partPoses } from '../../engine/voxel/core/rig';
import { act } from './duet';
import { isNight, sin } from './clock';
import { box, part, white, wine, cream, red, pink, lemon, sea, blue, ink, mint, type Parent } from './workshop';

export function player(p:Parent,i:number,tall:boolean) {
  const n=i===1,hair=n?0x8d3024:0x28213c,dark=n?0x581925:0x191429,edge=n?0xd45125:0x50324e,
    skin=n?0xffbe8e:0xce8252,coat=n?red:blue,shade=n?wine:0x202451;
  const a=new VoxelCharacter({skin,hair,hair2:dark,eyes:ink,top:coat,top2:shade,tee:cream,
    sleeves:'long',bottom:n?0x512043:0x112e47,shoes:n?red:0x873524,socks:white,scarf:n?cream:lemon},n?423:256);
  a.root.name=n?'Nell':'Kit';p.add(a.root);
  for(const tx of Object.values(a.faces)){
    const D=tx.image.data as Uint8Array;
    function set(x:number,y:number,c:number){D.set([c>>16,(c>>8)&255,c&255,255],4*(y*64+x));}
    for(let x=0;x<8;x++)for(let y=0;y<8;y++){
      set(x+8,y+8,y===0?hair:skin);
      if(y>0)D[4*((y+8)*64+x+40)+3]=0;
      if(y>1&&y<7)for(const start of [0,16])set(start+x,8+y,hair);
    }
    for(let y=22;y<=29;y++){
      set(20,y,y%3?shade:lemon);set(27,y,shade);
      if(n){set(22,y,red);set(25,y,red);}
      else if(y%3===0)for(let x=22;x<=25;x++)set(x,y,sea);
    }
  }
  const head=part(a.root),body=part(a.root);
  const feature=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,e=.06)=>box(head,x,y,z,w,h,d,c,e);
  feature(0,4.08,-.73,9,8.56,7.37,hair);
  feature(0,7.83,.4,9.22,1.98,8.51,edge);
  for(let k=-4;k<=4;k++){
    const l=(n?[4,3,2,1,1,1,1.6,2,4.4]:[3,2.6,1.32,1.87,1.57,1.23,1.6,1.35,3.6])[k+4];
    feature(k,8.13-l*.5,4.34,1.03,l,1.06,(k%3)?hair:edge);
    if(k%2===0)feature(k,7.88,4.95,1,.48,.19,edge);
  }
  const eyes:{eye:T.Group,iris:T.Group,brow:T.Mesh,shut:T.Mesh,j:number}[]=[];
  for(const j of [-1,1]){
    feature(j*4.28,4.83,2.31,1.15,5.78,3.38,hair);
    if(n){
      feature(4.42*j,1.8,-2.3,1.58,6.21,3.74,dark);
      feature(4.29*j,.36,1.98,1.11,4.76,1.66,hair);
      feature(4.3*j,1.35,3.16,1.17,.59,.68,edge);
    } else {
      feature(4.31*j,3.66,2.37,1.34,2.01,2.11,skin);
      feature(4.46*j,6.95,-.1,.61,1.16,8.23,lemon);
    }
    const eye=part(head,1.862*j,3.69,4.057);
    box(eye,0,0,0,1.74,1.57,.08,white,.33);
    const iris=part(eye);
    box(iris,0,0,.07,1.08,1.62,.08,ink);
    box(iris,0,-.48,.129,.97,.56,.08,n?0x158675:0x3875bf,.33);
    box(iris,-.236,.396,.19,.427,.377,.069,white,.61);
    box(eye,0,.93,.056,1.98,.31,.11,dark);
    feature(2.72*j,2.38,4.073,1.39,.54,.074,n?0xfc7062:0xa74a32);
    const brow=feature(j*1.92,5.49,4.14,1.78,.31,.115,dark);
    const shut=feature(1.86*j,3.58,4.18,1.8,.33,.117,dark);
    eyes.push({eye,iris,brow,shut,j});
    if(!n){
      feature(j*2.12,8.28,4.93,3.56,2.86,1.19,0xa05721);
      feature(j*2.12,8.32,5.38,3.32,2.54,.64,lemon,.17);
      feature(j*2.12,8.33,5.74,2.63,1.92,.31,sea);
      feature(j*2.12-.54,8.64,5.95,.8,.68,.12,mint,.37);
    }
  }
  if(n){
    feature(0,8.84,-.36,9.65,1.49,9.3,wine);
    feature(-.34,9.77,-.86,9.51,1.33,8.97,red);
    feature(-.46,10.66,-.81,7.75,.65,7.35,0xf63843);
    feature(-.56,11.18,-1,1.29,.58,1.33,wine);
    for(const [x,y] of [[0,1.17],[1.15,0],[-1.15,0],[0,-1.17]])feature(3.2+x,7.78+y,5.16,1.34,1.31,.74,white,.15);
    feature(3.19,7.78,5.71,1.31,1.27,.52,lemon);
  } else {
    feature(0,8.19,4.8,1.7,.52,.52,lemon);
    feature(1.32,9.01,-.79,3.7,1.24,6.24,hair);
    feature(-1.8,9.06,1.75,3.42,1.32,3.69,dark);
  }
  const mouth=feature(0,1.58,4.09,1.48,.32,.078,0x582031);
  const grin=feature(0,1.23,4.173,1.14,.37,.08,pink);
  const dimples=[-1,1].map(j=>feature(j*.83,1.73,4.184,.37,.39,.09,0x582031));
  const scarf=box(body,0,11.54,.14,8.6,1.77,5.03,n?cream:lemon);
  for(let k=0;k<3;k++)box(body,2.98,8.77-k*2.54,2.29,.49,.5,.29,lemon,.18);
  box(body,-2,6.87,2.33,2.8,2.52,.51,shade);
  box(body,-2,8.03,2.54,2.8,.46,.47,n?cream:mint);
  const tail=part(body,2.92,11.18,-2.63);
  box(tail,0,-3,0,2.1,6,.6,n?cream:lemon);box(tail,0,-5,.01,2.17,.61,.68,n?red:shade);
  return (t:number)=>{
    const state=act(t,i,tall);
    a.visible=state.visible;if(!state.visible)return;
    const {pose,pl,shock,laugh,shy,blink,gaze}=state;
    const P=partPoses(pl,pose);
    for(const [obj,m] of [[head,P.head],[body,P.body]] as const){
      obj.position.set(...m.p);obj.quaternion.set(...m.q);obj.scale.setScalar(m.s);
    }
    const night=isNight(t);a.set(pl,pose,1,night?.52:.084);
    a.u.uRim.value=night?.46:.11;scarf.rotation.z=.038*sin(t*5);
    tail.rotation.x=.58+.37*sin(t*7)+.15*sin(t*12.5);
    for(const {eye,iris,brow,shut,j} of eyes){
      const closed=blink||laugh&&sin(t*3)>.42;
      eye.visible=!closed;shut.visible=closed;shut.rotation.z=(laugh?-.14:.04)*j;
      eye.scale.y=shock?1.15:shy?.72:1;
      brow.position.y=shock?5.86:5.32+.126*sin(4*t+j);
      brow.rotation.z=j*(shy?-.23:shock?-.17:.074);
      iris.position.x=Math.max(-.29,Math.min(.29,gaze*.78));iris.scale.x=shock?.7:1;
    }
    const content=t>183.44||t>174&&t<180;
    mouth.scale.set(shock?.92:laugh||content?1.6:1.28,shock?1.02:content?.34:laugh?.65:.322,.12);
    mouth.rotation.z=shy?-.164:0;grin.visible=laugh&&!content;
    for(const corner of dimples)corner.visible=laugh||content;
  };
}
