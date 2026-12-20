// 195.5-209.2 | final chorus, first half. One unbroken run down the festival street: every image from his reign comes back as a celebration.
import * as T from 'three';
import {B,Grid,POSES,PK,Kit,group,track,golden,dusk,noon,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3} from './kit';
import {town} from './sets';
import {belfry,bell,horse} from './bells';
import {glass} from './mirror';
import {wheat,fieldH} from './field';
import {Swarm} from './deep';

export const GATE=-86,FZ=GATE-32,FOY=-fieldH(0,28);
export function gate(){
  const g=new Grid('gate'),st=(x:number,y:number,z:number)=>ran(x*3.1+y*7.7+z)>.8?B.cracked_stone_bricks:ran(x+y*5)>.85?B.mossy_stone_bricks:B.stone_bricks;
  for(let x=-18;x<=18;x++)for(let y=0;y<=13;y++)for(let z=-1;z<=1;z++){const open=abs(x)<=4&&y<=8-max(0,abs(x)-2);if(!open&&(y<12||x%2===0))g.set(x,y,z,st(x,y,z));}
  for(const sx of [-1,1]){g.box(sx*7-2,0,-2,sx*7+2,18,2,(x,y,z)=>st(x,y,z));for(let i=0;i<5;i++)g.box(sx*7-3+i*.6|0,19+i,-3+i*.6|0,sx*7+3-i*.6|0,19+i,3-i*.6|0,B.red_wool);g.set(sx*7,7,3,B.lantern);}
  g.box(-18,-1,-6,18,-1,4,B.stone_bricks);
  return g;
}
// the field beyond the gate, with a mown lane and a threshing circle where he stops
export function meadow(){
  const g=wheat('field3',B.wheat_stage7,50);
  for(let x=-15;x<=15;x++)for(let z=2;z<=30;z++){const h=fieldH(x,z),r=Math.hypot(x,z-18);if(r<13.5||abs(x)<=2){g.set(x,h,z,r>12.5&&r<13.5&&(x+z)%3===0&&abs(x)>3?B.hay_block:B.air);if(ran(x*7+z*3)>.8)g.set(x,h-1,z,B.coarse_dirt);}}
  return g;
}
export function cheerers(k:Kit,from:number){
  const ppl=Array.from({length:124},(_,i)=>({p:[(i%2?1:-1)*(4.3+ran(i)*.7),0,6-floor(i/2)*1.45-ran(i*3)*.5] as V3,yaw:(i%2?-1:1)*PI/2,scale:.85+ran(i*5)*.25})).slice(from);
  k.crowd(k.root,ppl,(t,i)=>{const w=sin(beat(t)*PI+(i+from)*.4),p=POSES.cheer(t+(i+from)*.37);p.body=[0,0,.08*w];return p;});
}
export const kz=(t:number)=>8-(t-195.5)*6;
export function viva1(k:Kit):Take{
  k.put(town(GATE+2,22,9,1));k.put(gate(),k.root,0,0,GATE);
  k.put(meadow(),k.root,0,FOY,FZ);
  const bells=[[-21,-20,26],[21,-24,28],[-21,-44,22],[21,-40,24]].map(([x,z,h],i)=>{k.put(belfry(h,i+1),k.root,x,h,z,.8);const b=bell(k,group(k.root,x,h+5.6,z),.8);return b;});
  // cheering lines on both pavements
  cheerers(k,0);
  // bunting
  const bunt=new Swarm(k.root,13*11);for(let j=0;j<11;j++)for(let i=0;i<13;i++){const x=(i-6)*.95,z=2-j*8.2+3,y=11.2+1.6*abs(x/6)**2;bunt.put(j*13+i,[x,y,z],j===6||j===7?0:[.5,.6,.06],[0xff3a4a,0xffc93c,0x3a8aff,0x3ad07a,0xffffff][(i+j)%5],1);}bunt.done();
  const conf=new Swarm(k.root,420);
  // cavalry overtakes him
  const riders=Array.from({length:8},(_,i)=>{const h=horse(k,k.root,[0x6b4226,0x2a1a10,0xe9e2d2,0x8a5a36][i%4],i%2?0xb3161f:0xf2ead6);h.root.rotation.y=PI;h.root.scale.setScalar(1.15);return {h,x:(i%2?1:-1)*(1.9+.3*ran(i)),lag:i*2.6};});
  const rz=(r:{lag:number},t:number)=>kz(198.4)+16+r.lag-(t-198.4)*12.5;
  k.crowd(k.root,riders.map(()=>({p:[0,0,0] as V3,yaw:PI,scale:1})),(t,i)=>{const p=POSES.ride(t+i);p.armR=[-2.6,0,.3];return p;},[0xb3161f,0xd9a520,0xf2ead6],(t,i)=>({p:[riders[i].x,1.27+.12*abs(sin((beat(t)+i*.21)*PI*2)),rz(riders[i],t)],yaw:PI,scale:1.15}));
  // the three windows hang over the street as an arch
  const arch=group(k.root,0,0,-56);k.brick(arch,0x5b3e22,[0,13.2,0],[13,.5,.5]);for(const sx of [-1,1])k.brick(arch,0x5b3e22,[sx*6.2,6.6,0],[.5,13.2,.5]);
  const names=['mirror','sword','shield'],wins=names.map((n,i)=>{const w=glass(k,arch,n,.44);w.node.position.set((i-1)*3.9,9.6,0);return w;});
  // lantern bearers come home through the gate
  const NB=14,bz=(i:number,t:number)=>GATE-6-i*2.1+(t-203.2)*3.2,bx=(i:number)=>(i%2?1:-1)*(1.3+.5*ran(i));
  k.crowd(k.root,Array.from({length:NB},()=>({p:[0,0,0] as V3,yaw:0,scale:.95})),(t,i)=>{const p=POSES.walk(beat(t)/2+i*.23,.7);p.armR=[-2.4,0,.2];return p;},[0xf2ead6,0x7a5a3a,0xf2ead6,0xc9b48a],(t,i)=>({p:[bx(i),0,min(-70-i*.4,bz(i,t))],yaw:0,scale:.95}));
  const lan=Array.from({length:NB},()=>{const g=group(k.root);k.brick(g,0xffc04a,[0,0,0],[.26,.34,.26],2.8);k.brick(g,0x3a2a1c,[0,.25,0],[.3,.06,.3]);return g;});
  const st={font:0,fill:0xfff3cf,edge:0x5a1408,glow:1,depth:.3,lead:1.42};
  const l1=k.lyric(k.root,36,['HEAR','JERUSALEM BELLS','A-RINGING'],{...st,fit:6.8,lead:1.3,accent:{1:0xffd35a,2:0xffd35a}});l1.node.position.set(0,7.75,-12);
  const l2=k.lyric(k.root,37,['ROMAN CAVALRY','CHOIRS ARE SINGING'],{...st,fit:8.2,accent:{0:0xff6a4a,1:0xff6a4a}});l2.node.position.set(0,8.4,-33);
  const l3=k.lyric(k.root,38,['BE MY MIRROR','MY SWORD AND SHIELD'],{...st,fit:9.2,accent:{2:0x7fe0ff,4:0xffffff,6:0xff5a5a}});l3.node.position.set(0,13.6,-56);
  const l4=k.lyric(k.root,39,['MY MISSIONARIES','IN A','FOREIGN FIELD'],{...st,fit:7.4,lead:1.3,accent:{4:0xffc24a,5:0xffc24a}});l4.node.position.set(0,9.6,GATE+2.2);
  const slabs=[[8.4,-12,3.9],[8.4,-33,3.9],[13.6,-56,3.6],[10.6,GATE+1.8,3.9]].map(([y,z,h])=>{const b=group(k.root,0,y,z-.3);k.brick(b,0x7a1019,[0,0,0],[9.6,h*.8,.12]);for(const e of [-1,1])k.brick(b,0xd8a93a,[0,e*h*.4,.02],[9.9,.16,.16]);return {b,y,h};});slabs[3].b.scale.set(.9,1.3,1);slabs[3].b.position.y+=.6;
  const c=cue(38),at=[c[2],c[4],c[6]];
  const view=track([
    [195.4, 1.3,1.9,12.6, 0,3.6,-12, 46,0],
    [197.2, 0.8,3.4,6, 0,5.4,-12, 52,0],
    [198.8, -0.8,4.8,-3.5, 0,7.8,-12, 52,0],
    [199.6, 0,4.7,-8.5, 0,7,-33, 52,0],
    [200.5, 0.8,4.6,-13.5, 0,7.4,-33, 52,0],
    [202.0, -0.7,4.8,-22.5, 0,7.8,-33, 52,0],
    [202.8, 0,4.8,-27.5, 0,8.6,-56, 52,0],
    [203.6, 0.7,4.6,-36, 0,9.8,-56, 52,0],
    [205.6, -0.6,5,-46.5, 0,11,-56, 54,0],
    [206.4, 0,4.8,-55, 0,9,-86, 52,0],
    [207.2, 0.6,4.6,-64, 0,8.6,-86, 52,0],
    [209.3, 0,3.2,-72, 0,7.8,-86, 54,0]],.5);
  const sky={...lerpLook(golden,noon,.45),fogDensity:.0028,hemi:2.4};
  return {door:6,look:()=>sky,lens:view,
    play(t){
      const z=kz(t),p=POSES.run(beat(t)/2);p.armR=[-2.7+.3*sin(beat(t)*PI),0,.5];p.armL=[-2.7-.3*sin(beat(t)*PI),0,-.5];p.head=[-.25,0,0];
      k.hasCrown(false);k.hasBroom(false);
      k.hero('king',t,[.5*sin(t*.9),0,z],p,PI,1.1,'smile',true,.8);
      bells.forEach((b,i)=>{const a=sin(beat(t)*PI/2+i*1.3);b.pivot.rotation.x=.6*a;b.clap.rotation.x=-.7*a;});
      riders.forEach((r,i)=>{r.h.root.position.set(r.x,0,rz(r,t));r.h.gallop(beat(t)+i*.21);r.h.root.visible=t>198;});
      wins.forEach((w,i)=>{const v=s(at[i]-.05,at[i]+.12,t);w.light((.35+.65*v)*(1+.25*hit(t)));w.node.scale.setScalar(1+.1*v*(1-s(at[i]+.1,at[i]+.5,t)));
        if(abs(t-at[i])<.009)k.spark([(i-1)*3.9,9.6,-55.6],t,1.2,[[.4,.8,1],[1,1,1],[1,.3,.3]][i] as V3,90);});
      lan.forEach((g,i)=>{const zz=min(-70-i*.4,bz(i,t));g.position.set(bx(i)-.42,2.9+.05*sin(beat(t)*PI+i),zz+.1);});
      for(let i=0;i<420;i++){const x=(ran(i*1.3)-.5)*11,zz=z-1-ran(i*2.7)*40,y=((ran(i*4.1)*14-t*(1.6+ran(i)*1.4))%14+14)%14;
        conf.put(i,[x+.5*sin(t*2+i),y,zz],[.1,.1,.02],[0xff3a4a,0xffc93c,0x3a8aff,0x3ad07a,0xffffff,0xff7ab0][i%6],1.1,[t*3+i,t*2+i*2,i]);}
      conf.done();
      [199.5,202.9].forEach((o,i)=>{const r=s(o,o+.35,t),q=slabs[i];q.b.scale.y=1-.94*r;q.b.position.y=q.y+q.h*.4*r;});
      l1.play(t,199.3);l2.play(t,202.7);l3.play(t,206.8);l4.play(t,211);
    }};
}
