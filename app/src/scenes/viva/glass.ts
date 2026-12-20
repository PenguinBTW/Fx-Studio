// 117.2-125.3 | "Shattered windows and the sound of drums / People couldn't believe what I'd become".
import * as T from 'three';
import {B,Grid,POSES,PK,Kit,group,track,storm as grey,candle,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';
import {nave} from './mirror';
import {gust} from './wind';

export function glass(k:Kit):Take{
  k.put(nave(72,11,16));
  const TH=-59.4;k.brick(k.root,0xffc93c,[0,1.3,TH],[2.6,.5,2.2],.3);k.brick(k.root,0xb3161f,[0,3.6,TH-1],[2.6,5,.5]);k.brick(k.root,0xffc93c,[0,6.3,TH-1],[3.2,.5,.7],.5);
  for(const x of [-1.5,1.5])k.brick(k.root,0xffc93c,[x,2.2,TH],[.4,1.6,2.2],.3);
  // rose window: rings of coloured panes, each a shard with its own flight
  const C=[0xff3a4a,0x3a8aff,0xffc93c,0x3ad07a,0xb04aff,0xff8a2a],rose=group(k.root,0,10.6,-61.2),sh:{m:T.Mesh,p:V3,v:V3,r:V3}[]=[];
  for(let ring=0;ring<6;ring++){const n=ring?ring*7:1,r=ring*.95;for(let i=0;i<n;i++){const a=i/n*PI*2+ring*.3,m=new T.Mesh(new T.BoxGeometry(.8,.8,.12),new T.MeshBasicMaterial({color:new T.Color(C[(ring+i)%6]).multiplyScalar(1.5)}));
    const p:V3=[cos(a)*r,sin(a)*r,0];rose.add(m);sh.push({m,p,v:[cos(a)*(1+ran(i+ring)*3)+(ran(i*3+ring)-.5)*3,sin(a)*(1+ran(i*5)*3)-1,7+ran(i*7+ring*3)*16],r:[ran(i)*8-4,ran(i+9)*8-4,ran(i+5)*6-3]});}}
  k.brick(rose,0x2a2a30,[0,0,-.3],[11.4,11.4,.2]);
  const day=k.brick(rose,0xdfeaff,[0,0,-.2],[10.6,10.6,.1],3);
  const SH=cue(22)[0]+.05;
  const l1=k.lyric(k.root,22,['SHATTERED','WINDOWS'],{font:0,fill:0xffffff,edge:0x14203a,glow:1.1,depth:.3,fit:10,lead:1.45,accent:{0:0x7fd8ff}});l1.node.position.set(0,7.6,-46);
  const l2=k.lyric(k.root,22,['AND THE SOUND','OF DRUMS'],{font:0,fill:0xfff3cf,edge:0x3a0c04,glow:1.1,depth:.3,fit:15,lead:1.45,skip:2,accent:{3:0xff5a3a,4:0xff5a3a}});l2.node.position.set(0,6.6,-25);l2.node.rotation.y=PI;
  const l3=k.lyric(k.root,23,['PEOPLE COULDN\'T BELIEVE','WHAT I\'D BECOME'],{font:0,fill:0xfff3cf,edge:0x2a0c04,glow:1.1,depth:.3,fit:8.4,lead:1.5,accent:{5:0xff3a3a}});l3.node.position.set(0,4.5,-58.6);
  // the drum line marching up the aisle
  const rows=7,dz=(i:number,t:number)=>max(-50+floor(i/2)*2.4,-10-(6-floor(i/2))*2.4-(t-117.6)*6);
  const drum=Array.from({length:rows*2},(_,i)=>({p:[(i%2?1:-1)*1.3,0,0] as V3,yaw:PI,scale:1}));
  k.crowd(k.root,drum,(t,i)=>{const p=POSES.walk(beat(t)/2+(i%2)*.5,.7),h=hit(t,7),alt=floor(beat(t))%2===(i>>1)%2;p.armR=[-1.0-(alt?.9*h:0),.3,0];p.armL=[-1.0-(alt?0:.9*h),-.3,0];return p;},[0x8a1620,0x8a1620,0x2a2a3a],(t,i)=>({p:[(i%2?1:-1)*1.3,0,dz(i,t)],yaw:PI,scale:1}));
  const drums=drum.map((_,i)=>{const g=group(k.root);k.brick(g,0xb3161f,[0,0,0],[.62,.42,.62]);k.brick(g,0xf2ead6,[0,.22,0],[.56,.04,.56],.2);k.brick(g,0xffc93c,[0,-.2,0],[.66,.06,.66],.4);k.brick(g,0xffc93c,[0,.16,0],[.66,.06,.66],.4);return g;});
  const crowd:{p:V3,yaw:number,scale:number}[]=[];for(let i=0;i<60;i++)crowd.push({p:[(ran(i*3.1)-.5)*16,0,6-ran(i*7.7)*10],yaw:PI,scale:.95});
  k.crowd(k.root,crowd,(t,i)=>{const p=POSES.stand(t+i);p.head=[-.2,.2*sin(i),0];if(i%3===0)p.armR=[-1.5,.1,0];return p;});
  const blow=gust(k,k.root,160,[18,12,70]);
  const cold=k.light(k.root,0xbfd8ff,[0,10,-56],0,60);for(const z of [-10,-30,-48])k.light(k.root,0xffb060,[0,8,z],40,26);
  const view=track([
    [117.1, 0,5.6,-12,      0,9,-60,       58,0],
    [118.2, 0,6.4,-30,      0,9.6,-61,     52,.03],
    [119.0, 0,7,-40,        0,9.4,-61,     50,0],
    [119.9, 1.6,1.5,-44,    0,3.4,-30,     52,-.03],
    [121.5, -1.6,1.7,-52.5, 0,3.6,-38,     50,.02],
    [121.95, -1.5,2.3,-50,  7,3.4,-50,     50,0],
    [122.4, -1,3.0,-46,     0,3.2,-58,     46,0],
    [124.0, .8,2.6,-51.6,   0,3.5,-58,     42,0],
    [125.4, 0,2.6,-53.2,    0,3.5,-58,     40,0]],.8);
  const look={...lerpLook(candle,grey,.35),fogDensity:.006};
  return {door:4,look:()=>look,lens:view,
    play(t){
      const f=t-SH;
      day.visible=f>0;cold.intensity=f>0?300*(1-.5*s(0,3,f)):0;
      for(const o of sh){if(f<=0){o.m.position.set(...o.p);o.m.rotation.set(0,0,0);continue;}
        const u=1-Math.exp(-f*2.2),slow=u*.9+f*.05;o.m.position.set(o.p[0]+o.v[0]*slow,o.p[1]+o.v[1]*slow-.25*f*f,o.p[2]+o.v[2]*slow);o.m.rotation.set(o.r[0]*slow,o.r[1]*slow,o.r[2]*slow);o.m.visible=!(t>119.55&&abs(o.m.position.x)<3.4);}
      if(abs(f)<.009)k.spark([0,10.6,-60],t,2.2,[.8,.9,1],220);
      drums.forEach((g,i)=>{const x=(i%2?1:-1)*1.3;g.position.set(x,1.02+.04*hit(t,7),dz(i,t)-.5);g.visible=t>118.4;});
      blow(t,.5,-30);
      const rise=s(118.0,118.8,t),bk=s(122.4,124,t),p=rise<.5?POSES.sit(t):POSES.stand(t);
      if(rise>=.5){p.armR=[-1.2*bk,.25,0];p.armL=[-1.2*bk,-.25,0];p.head=[.5*bk,0,0];p.body=[.12*bk,0,0];}
      k.hasCrown(true);k.hasBroom(false);
      k.hero('king',t,[0,rise<.5?1.2:.0+1.0*(1-s(118.8,119.6,t))*0,TH+1.6+rise*.9],p,0,1.2,bk>.3?'open':'surprise',rise>=.5,.3);
      l1.play(t,119.6);l2.play(t,122.2);l3.play(t,125.6);
    }};
}
