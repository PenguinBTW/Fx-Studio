// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { VoxelCharacter } from '../../engine/voxel/render/character';
import { group, Chips } from './workbench';
import { type Mark, sin, cos } from './marks';

// A different sleeve and a different outline even seen from behind or in water.
export function cast(parent:T.Object3D,blue:boolean) {
  const hair=blue?0x542c22:0x2b1c29, dark=blue?0x311927:0x18172a;
  const coat=blue?0x308eed:0xffb018, rib=blue?0x204381:0xc85b11, light=blue?0x75daff:0xffdc55;
  const cream=0xffefd0;
  const a=new VoxelCharacter({skin:blue?0xffc397:0xcc8250,hair,hair2:dark,top:coat,
    top2:rib,eyes:blue?0x15344a:0x311823,cheeks:blue?0xf6836f:0xb85d4b,shoes:cream,
    bottom:blue?0x25305a:0x29374a,socks:blue?0xd9f5ff:0xff8300,longHair:blue},blue?253:71);
  parent.add(a.root);
  a.u.uRim.value=.31;
  for(const [expr,tex] of Object.entries(a.faces)){
    const img=tex.image.data as Uint8Array;
    const ink=(x:number,y:number,c:number)=>img.set([c>>16,(c>>8)&255,c&255,255],((8+y)*64+8+x)*4);
    for(const i of [1,2,5,6]){
      ink(i,3,blue?0xffc397:0xcc8250);
      if(expr==='smile')ink(i,4,dark);
    }
    for(const i of [2,5])ink(i,5,blue?0xffb688:0xd78851);
    if(expr==='smile')for(const i of [1,6])ink(i,4,blue?0xff9272:0xf88b64);
    for(const i of [3,4])ink(i,6,blue?0xc16b54:0x834132);
  }
  const mount=(name:string)=>group(a.meshes.find(v=>v.part===name)!.mesh);
  const head=mount('head'), locks=new Chips();
  const cloth=new Chips();
  for(let i=0;i<8;i++) {
    const l=(blue?[4,3,1,2,2,3,3,5]:[4,3,3,2,3,2,3,4])[i];
    locks.add(i-3.5,8.4-l*.5,4.41,1,l,.6,i%3?hair:dark);
  }
  locks.add(0,8.49,0,8.77,.58,8.73,hair);
  if(blue){
    locks.add(3,6.1,4.86,2.2,.54,.34,0xffbf35);
    locks.add(3.15,5.3,4.85,1.65,.41,.31,cream);
    locks.add(-3.9,3.5,.32,1,8.6,8.3,hair);
  }else{
    locks.add(0,8.92,0,8.84,1,8.91,0xffad16);
    locks.add(0,7.86,0,9.42,1.55,9.47,0xffbf23);
    locks.add(0,7.31,0,9.49,.48,9.5,0xb95b13);
    locks.add(-2.3,7.92,4.86,1.33,1.35,.31,cream);
    locks.add(-2.3,7.92,5.04,.46,.46,.2,0xf76824);
  }
  for(const j of [-1,1]){
    cloth.add(j*1.62,8.68,2.36,.46,4.3,.44,cream);
    cloth.add(j*1.62,6.62,2.42,.59,.87,.48,rib);
    const sleeve=new Chips();
    sleeve.add(0,-2.2,0,4.26,8.72,4.23,coat);
    sleeve.add(0,-6.71,0,4.28,1.51,4.34,rib);
    sleeve.add(0,-4.5,0,4.28,.91,4.29,light);
    sleeve.add(0,-3.62,0,4.26,.81,4.28,cream);
    sleeve.cast(mount(j>0?'armL':'armR'));
    const shoe=new Chips();
    shoe.add(0,-10.56,.13,4.04,1.5,4.36,rib);
    shoe.add(0,-11.6,.12,4.05,.78,4.48,cream);
    shoe.add(0,-10.83,1.88,4.06,1.1,1.19,cream);
    shoe.cast(mount(j>0?'legL':'legR'));
  }
  cloth.add(0,3,2.17,6,2.5,.37,rib);
  cloth.add(0,3.47,2.31,4.8,2,.34,coat);
  cloth.add(0,10.12,-2.42,8.64,3.71,2.33,rib);
  cloth.add(0,11,-.3,8.95,1.64,5.42,light);
  cloth.add(0,9.8,2.18,6,.84,.6,rib);
  cloth.cast(mount('body'));locks.cast(head);
  const braid=group(head,0,1,-4);
  if(blue) {
    const b=new Chips();
    for(let i=-4;i<=4;i++){
      const l=4+(i+11)%4;
      b.add(i,-l*.5,0,1,l,1.57,i%2?dark:hair);
    }
    b.cast(braid);
  }
  function perform(m:Mark|undefined,t:number) {
    a.root.visible=!!m&&!m.ghost;
    if(!m)return;
    a.set(m.pl,m.pose,1,.052);
    a.setFace(m.eyes||cos(t*2.2+(blue?1.72:3))>.994?'blink':m.smile?'smile':'open');
    braid.rotation.x=.26+.11*sin(7.4*t)+m.pose.body[0]+Math.abs(m.pose.armR[0])*.14;
    braid.rotation.z=.06*cos(t*4.2);
  }
  return {root:a.root,perform,dispose(){Object.values(a.faces).forEach(tex=>tex.dispose());}};
}
