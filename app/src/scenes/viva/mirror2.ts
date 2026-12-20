// 146.2-153 | "Be my mirror, my sword and shield / My missionaries in a foreign field". The mirror shows the old man; the arms fall; the glass breaks onto a night field where the lanterns leave.
import * as T from 'three';
import {B,POSES,PK,Kit,group,track,candle,night,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3} from './kit';
import {nave} from './mirror';
import {wheat,fieldH,pathX} from './field';

export function mirror2(k:Kit):Take{
  const hall=nave();hall.box(-4,0,-18,4,11,-18,B.air);hall.box(-5,-1,-21,5,-1,-19,B.polished_andesite);k.put(hall);
  const FZ=-49,OY=-fieldH(0,30),gy=(x:number,z:number)=>fieldH(Math.round(x),Math.round(z-FZ))+OY;
  k.put(wheat('field2',B.wheat_stage7,40),k.root,0,OY,FZ);
  // gilt frame
  const fr=group(k.root,0,0,-17.4);
  for(const sx of [-1,1])k.brick(fr,0xffc93c,[sx*4.4,6,0],[.8,12.6,.8],.5);k.brick(fr,0xffc93c,[0,12.2,0],[9.6,.9,.8],.5);k.brick(fr,0xffe27a,[0,13.1,0],[3,1,.6],.8);k.brick(fr,0xff2a3a,[0,13.1,.35],[.8,.8,.2],1.6);
  const pane=k.brick(fr,0x9fe6ff,[0,6,-.1],[8,11.6,.08],1.05,.22);
  // shards of the mirror
  const sh:{m:T.Mesh,p:V3,v:V3,r:V3}[]=[],mat=new T.MeshBasicMaterial({color:0xbfefff,transparent:true,opacity:.75});
  for(let i=0;i<8;i++)for(let j=0;j<12;j++){const m=new T.Mesh(new T.BoxGeometry(.95,.95,.06),mat),p:V3=[i-3.5,j+.5,-17.5];m.visible=false;k.root.add(m);
    sh.push({m,p,v:[(i-3.5)*(.6+ran(i*7+j)),1+ran(i+j*5)*4,3+ran(i*3+j*11)*7],r:[ran(i+j)*9-4,ran(i*2+j)*9-4,ran(i+j*2)*6-3]});}
  // sword and shield
  const sword=group(k.root,-6.1,0,-14.6,1.25);k.brick(sword,0xe6eef6,[0,3.4,0],[.7,6,.16],.5);k.brick(sword,0xffffff,[0,3.4,.1],[.16,6,.06],.9);k.brick(sword,0xffc93c,[0,6.6,0],[2.4,.45,.4],.5);k.brick(sword,0x7a3a1a,[0,7.5,0],[.4,1.5,.4]);k.brick(sword,0xff2a3a,[0,8.4,0],[.6,.6,.6],1.4);
  const shield=group(k.root,6.1,0,-14.6,1.25),halves=[-1,1].map(sx=>{const h=group(shield,0,0,0);
    k.brick(h,0xb3161f,[sx*.95,3,0],[1.9,4.4,.3]);k.brick(h,0xffc93c,[sx*1.95,3,0],[.3,4.6,.36],.5);k.brick(h,0xffc93c,[sx*.95,5.25,0],[2.1,.3,.36],.5);k.brick(h,0xb3161f,[sx*.6,.5,0],[1.2,.9,.3]);k.brick(h,0xffc93c,[sx*.5,3,.2],[1,1,.2],.7);return h;});
  const N=11,at=Array.from({length:N},()=>({p:[0,0,0] as V3,yaw:PI,scale:.95}));
  const wz=(i:number,t:number)=>-30-i*2.4-(t-149)*1.5,wx=(z:number)=>pathX(z-FZ);
  k.crowd(k.root,at,(t,i)=>{const p=POSES.walk(beat(t)/2+i*.23,.6);p.armR=[-1.2,0,.1];p.head=[.25,0,0];return p;},[0xf2ead6,0x7a5a3a,0xf2ead6,0xc9b48a],(t,i)=>{const z=wz(i,t),x=wx(z);return {p:[x,gy(x,z),z],yaw:PI,scale:.95};});
  const lan=at.map(()=>{const g=group(k.root);k.brick(g,0xffc04a,[0,0,0],[.24,.32,.24],2.8);k.brick(g,0x3a2a1c,[0,.24,0],[.28,.06,.28]);return g;});
  const l1=k.lyric(k.root,30,['BE MY MIRROR','MY SWORD AND SHIELD'],{font:0,fill:0xfff3cf,edge:0x2a1404,glow:1,fit:12.5,lead:1.4,accent:{2:0x7fe0ff,4:0xffffff,6:0xff5a5a}});l1.node.position.set(0,12.6,-16.6);
  const l2=k.lyric(k.root,31,['MY MISSIONARIES','IN A FOREIGN FIELD'],{font:0,fill:0xdfe9ff,edge:0x0a1030,glow:1.2,depth:.3,fit:32,lead:1.5,accent:{4:0xffc24a,5:0xffc24a}});l2.node.position.set(0,gy(0,-60)+10,-60);
  const c=cue(30),SW=c[4],SD=c[6],BRK=149.25;
  const moon=k.light(k.root,0x8aa8ff,[0,9,-30],0,60),warm=k.light(k.root,0xffb060,[0,5,-12],60,20),cold=k.light(k.root,0x9fe6ff,[0,6,-19],40,16);
  k.stage?.fx.field(PK.FIREFLY,400,[50,8,70],[1,.85,.4],1.4,.09);
  const dim={...candle,halo:[0,0,0] as V3,rays:0,fogDensity:.006};
  const old=k.light(k.root,0xcfe8ff,[0,4,-19.5],90,9);
  const view=track([
    [146.1, 1,2.2,0,         0,7.8,-17,     58,0],
    [147.6, -1.2,2.3,-3,     0,8,-17,       58,.01],
    [149.0, .8,2.4,-7,       0,6.4,-17,     56,0],
    [149.8, 1.9,2.8,-10.5,   0,4.6,-30,     50,-.01],
    [150.7, .6,3.6,-19,      0,gy(0,-60)+6,-60, 54,0],
    [152.0, 1.6,4.4,-23,     0,gy(0,-60)+7.6,-60, 52,.01],
    [153.1, 2,5,-26,         0,gy(0,-60)+8.6,-60, 50,0]],.8);
  return {door:4,look:t=>lerpLook(dim,night,s(149.3,150.5,t)),lens:view,
    play(t){
      const kz=mix(-5,-13.6,s(146,148.7,t)),walk=t<148.6,p=walk?POSES.walk(beat(t)/2,.6):POSES.stand(t),reach=s(148.4,149.1,t),drop=s(151,152.2,t);
      if(!walk){p.armR=[-1.5*reach*(1-drop),0,.15];p.head=[.45*drop-.15,0,0];p.body=[.12*drop,0,0];}
      k.hasCrown(true);k.hasBroom(false);
      k.hero('king',t,[0,0,kz],p,PI,1,drop>.3?'open':'surprise',true,.3);
      // the reflection is the old man: he mirrors the king until the glass breaks, then turns and follows the lanterns
      const away=s(BRK+.3,BRK+1.1,t),oz=t<BRK+.6?-17.4*2-kz+.4:mix(-21.4,-21.4-(t-BRK-.6)*1.5,1),q=t<BRK+.6?(walk?POSES.walk(beat(t)/2,.6):POSES.stand(t)):POSES.walk(beat(t)/2,.5);
      if(!walk&&t<BRK+.6){q.armL=[-1.5*reach,0,-.15];}if(away>.5)q.head=[.4,0,0];
      k.hero('old',t,[wx(min(oz,-22))*away,oz<-21?gy(wx(oz)*away,oz):0,oz],q,PI*away,1,'open',true,.2);
      const a=max(0,t-SW),land=min(1,a*a*30);sword.position.y=mix(18,-1.2,land);sword.rotation.set(0,0,(a>.18?.1*Math.exp(-(a-.18)*5)*sin((a-.18)*40):0)+.06);
      if(abs(a-.19)<.009)k.spark([-6.2,.2,-13],t,1,[1,1,1],80);
      const b=max(0,t-SD),l2d=min(1,b*b*30),split=s(.2,.6,b);shield.position.y=mix(15,0,l2d);halves.forEach((h,i)=>{h.rotation.z=(i?-1:1)*split*1.35;h.position.x=(i?1:-1)*split*.5;h.position.y=-split*.2;});
      if(abs(b-.19)<.009)k.spark([6.2,.2,-13],t,1,[1,.3,.2],80);
      const f=max(0,t-BRK);pane.visible=t<BRK;sh.forEach(o=>{o.m.visible=t>=BRK&&o.p[1]+o.v[1]*f-9*f*f>-.5;o.m.position.set(o.p[0]+o.v[0]*f,o.p[1]+o.v[1]*f-9*f*f,o.p[2]+o.v[2]*f);o.m.rotation.set(o.r[0]*f,o.r[1]*f,o.r[2]*f);});
      if(abs(t-BRK)<.009)k.spark([0,6,-17],t,3,[.7,.95,1],220);
      lan.forEach((g,i)=>{const z=wz(i,t),x=wx(z),out=1-s(150.6+i*.16,150.9+i*.16,t);g.position.set(x-.42,gy(x,z)+1.02+.04*sin(beat(t)*PI+i),z-.45);g.scale.setScalar(max(.001,out));});
      moon.intensity=250*s(149.3,150.4,t);warm.intensity=60*(1-.6*s(149.3,150.4,t));cold.intensity=40+60*hit(t)*(t<BRK?1:0);
      l1.play(t,150.4);l2.play(t,154);
    }};
}
