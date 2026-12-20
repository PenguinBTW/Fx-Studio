// 124.9-131.5 | "Revolutionaries wait / For my head on a silver plate". Torchlit square, red flags, the crown served on silver.
import {B,Grid,POSES,PK,Kit,group,track,ember,night,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';
import {town} from './sets';

export function plate(k:Kit):Take{
  k.put(town(-64,22,7,0));
  const g=new Grid('scaffold'),Z=-30;
  g.box(-6,0,Z-3,6,2,Z+3,(x,y,z)=>y===2?B.spruce_planks:(abs(x)===6||x===0)&&abs(z-Z)===3?B.spruce_log:abs(x)%3===0&&(z===Z+3)?B.spruce_fence??B.spruce_log:B.air);
  for(let i=0;i<3;i++)g.box(-2,i,Z+4+(2-i),2,i,Z+4+(2-i),B.spruce_planks);
  for(const x of [-6,6]){g.box(x,3,Z-3,x,9,Z-3,B.spruce_log);g.set(x,3,Z+3,B.campfire);}
  g.box(-6,9,Z-3,6,9,Z-3,B.spruce_log);
  g.box(-1,3,Z,1,3,Z,B.polished_blackstone);
  k.put(g);
  // the plate and the crown
  const dish=group(k.root,0,4.02,Z+.5);for(const [w,y,c] of [[2.6,.06,0xdfe6ee],[2.2,.12,0xf4f8ff],[1.6,.1,0xc9d2dc]] as number[][]){k.brick(dish,c,[0,y,0],[w,.08,w*.8],.25);k.brick(dish,c,[0,y,0],[w*.8,.08,w],.25);}
  const cr=k.crown(dish,1);cr.scale.setScalar(.11);cr.position.y=.2;
  const spot=k.light(k.root,0xfff0d0,[0,7.5,Z+3],60,14);
  const ppl:{p:V3,yaw:number,scale:number}[]=[];
  for(let i=0;i<170;i++){const z=Z+8+ran(i*3.3)*36,x=(ran(i*7.1)-.5)*8.4;if(abs(x)<.9&&z>-8)continue;ppl.push({p:[x,0,z],yaw:PI+(ran(i)-.5)*.3,scale:.9+ran(i*5)*.14});}
  for(const x of [-4.2,-2.6,2.6,4.2])ppl.push({p:[x,3,Z-.4],yaw:PI*0,scale:1.05});
  k.crowd(k.root,ppl,(t,i)=>{const p=i%3===0?POSES.holdUp(t+i):i%3===1?POSES.cheer(beat(t)/2+i,.7):POSES.stand(t+i);p.head=[-.25,0,0];return p;},[0x6a2a1a,0x4a3a2c,0x3a3a4a,0x7a1a1a,0x5a4a2a]);
  // torches held over the crowd, and the red flags
  const fl=ppl.filter((_,i)=>i%3===0).map((q,i)=>{const t=group(k.root,q.p[0]-.36*q.scale,2.55*q.scale,q.p[2]-.1);
    if(i%4===0){k.brick(t,0x5b3e22,[0,.9,0],[.1,2.6,.1]);const c=group(t,0,1.8,0);k.brick(c,0xa01420,[.75,0,0],[1.5,1,.06],0);return {c,flag:true};}
    k.brick(t,0x5b3e22,[0,.1,0],[.1,.6,.1]);const c=k.brick(t,0xffa030,[0,.5,0],[.16,.22,.16],1.7);return {c,flag:false};});
  for(const z of [-16,-4,8])for(const x of [-3,3])k.light(k.root,0xff8030,[x,3.6,z],14,13);
  // big red banner strung across the street
  const ban=group(k.root,0,10.2,-12);k.brick(ban,0xb3161f,[0,0,0],[11.4,3.6,.14],.12);k.brick(ban,0xffc93c,[0,1.9,0],[11.6,.2,.2],.3);k.brick(ban,0xffc93c,[0,-1.9,0],[11.6,.2,.2],.3);
  const l1=k.lyric(ban,24,['REVOLUTIONARIES','WAIT'],{font:3,fill:0xffffff,edge:0x4a0a10,glow:.9,depth:.1,fit:10,lead:1.45,accent:{1:0xffd35a}});l1.node.position.set(0,-.9,.2);
  const l2=k.lyric(k.root,25,['FOR MY HEAD','ON A SILVER PLATE'],{font:0,fill:0xf4f8ff,edge:0x14181e,glow:1.2,depth:.25,fit:8.6,lead:1.5,accent:{5:0xcfe6ff,6:0xcfe6ff}});l2.node.position.set(0,6.2,Z-2.6);
  k.stage?.fx.field(PK.EMBER??PK.FIREFLY,500,[14,12,50],[1,.5,.15],1.4,.4);
  const view=track([
    [124.8, .6,4.8,16,      0,8.6,-12,     56,0],
    [126.4, -.6,5.2,9,      0,9.6,-12,     50,.02],
    [128.2, .5,6.4,-2,      0,8.6,-14,     50,0],
    [129.0, 0,6.4,-10,      0,5.4,-30,     48,0],
    [130.4, -.4,5.4,-20,    0,5.5,-30,       42,-.01],
    [131.6, 0,5.2,-23.6,    0,5.3,-29.5,   40,0]],.8);
  const look={...lerpLook(night,ember,.45),fogDensity:.004};
  return {door:1,look:()=>look,lens:view,
    play(t){
      fl.forEach((f,i)=>{if(f.flag)f.c.rotation.y=.5*sin(t*4+i);else f.c.scale.setScalar(1+.3*sin(t*17+i*3));});
      ban.rotation.x=.05*sin(t*1.7);ban.position.y=10.2+.1*sin(t*2.3);
      spot.intensity=60+30*hit(t);cr.rotation.y=.25*sin(t*.8);
      l1.play(t,129.2);l2.play(t,131.8);
    }};
}
