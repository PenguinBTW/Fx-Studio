// 80.3-84 | "My missionaries in a foreign field". A line of lanterns crossing the wheat at sunset.
import {B,Grid,POSES,PK,Kit,group,track,dusk,golden,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';
import {mound,tree} from './sets';

export const fieldH=(x:number,z:number)=>floor(1.6*sin(x*.07+1)*cos(z*.06)+1.2*sin(x*.021+z*.045)+.5);
export const pathX=(z:number)=>3.2*sin(z*.07)+1.2*sin(z*.19);
export function wheat(name='field',crop=B.wheat_stage7,r=84){
  const g=new Grid(name);
  for(let x=-r;x<=r;x++)for(let z=-r-30;z<=30;z++){
    const h=fieldH(x,z),d=abs(x-pathX(z));
    g.box(x,h-3,z,x,h-1,z,B.dirt);
    if(d<1.6){g.set(x,h-1,z,ran(x*3+z*7)>.3?B.path:B.coarse_dirt);continue;}
    g.set(x,h-1,z,B.grass);
    const n=ran(x*12.9+z*78.2);
    g.set(x,h,z,d<2.6?(n>.7?B.poppy:n>.45?B.short_grass:B.cornflower):n>.985?B.poppy:n>.03?crop:B.hay_block);
  }
  for(const [x,z] of [[-22,-30],[26,-52],[-40,-70],[38,-18],[-14,-90],[50,-84]])tree(g,'oak',x,fieldH(x,z),z,{size:1.3+ran(x)*.6,seed:x+z});
  return g;
}
export function field(k:Kit):Take{
  k.put(wheat());
  for(let i=0;i<9;i++){const a=-1.25+i*.31;k.put(mound(46+floor(ran(i)*30),30+floor(ran(i+9)*30),i%3?B.snow_block:B.stone,i),k.root,sin(a)*270,-6,-240-cos(a)*60);}
  const N=13,at=Array.from({length:N},(_,i)=>({p:[0,0,0] as V3,yaw:PI,scale:.95}));
  const wz=(i:number,t:number)=>-6-i*2.1-(t-80)*1.3;
  k.crowd(k.root,at,(t,i)=>{const p=POSES.walk(beat(t)/2+i*.23,.6);p.armR=[-1.2,0,.1];return p;},[0xf2ead6,0x7a5a3a,0xf2ead6,0xc9b48a],(t,i)=>{const z=wz(i,t),x=pathX(z);return {p:[x,fieldH(Math.round(x),Math.round(z)),z],yaw:PI,scale:.95};});
  const lan=at.map((_,i)=>{const g=group(k.root);k.brick(g,0xffc04a,[0,0,0],[.22,.3,.22],2.6);k.brick(g,0x3a2a1c,[0,.22,0],[.26,.06,.26]);return g;});
  const flag=group(k.root);k.brick(flag,0x5b3e22,[0,1.8,0],[.12,3.6,.12]);const cloth=k.brick(flag,0xb3161f,[.75,3,0],[1.4,1,.06]);k.brick(flag,0xffc93c,[0,3.7,0],[.26,.26,.26],.9);
  const l=k.lyric(k.root,15,['MY MISSIONARIES','IN A FOREIGN FIELD'],{font:0,fill:0xffffff,edge:0x2a0c04,glow:1.1,depth:.3,fit:30,lead:1.5,accent:{4:0xffc24a,5:0xffc24a}});l.node.position.set(-3,9.5,-36);
  k.stage?.fx.field(PK.FIREFLY,500,[60,8,80],[1,.85,.4],1.6,.09);
  const view=track([
    [80.2, 2.6,2.7,-1,      0,2.6,-14,    54,0],
    [81.6, 3.6,2.7,-3,      0,5,-34,      52,0],
    [83.0, 4.2,3.6,-4.5,    0,7.4,-36,    50,.01],
    [84.1, 4.4,4.6,-5.5,    0,8.6,-36,    48,0]],.7);
  return {door:5,look:()=>dusk,lens:view,
    play(t){
      lan.forEach((g,i)=>{const z=wz(i,t),x=pathX(z);g.position.set(x-.42,fieldH(Math.round(x),Math.round(z))+1.02+.04*sin(beat(t)*PI+i),z-.45);});
      const z=wz(0,t)-1.6,x=pathX(z);flag.position.set(x,fieldH(Math.round(x),Math.round(z)),z);cloth.rotation.y=.3*sin(t*5);
      l.play(t,85);
    }};
}
// 83.6-88 | "For some reason I can't explain". He is left in the wheat; the lanterns lift off into the dusk without him.
export function explain(k:Kit):Take{
  k.put(wheat());
  const N=46,lan=Array.from({length:N},(_,i)=>{const g=group(k.root);k.brick(g,0xffc04a,[0,0,0],[.34,.46,.34],2.6);k.brick(g,0x3a2a1c,[0,.3,0],[.4,.08,.4]);
    const a=ran(i*7.1)*PI*2,r=3+ran(i*3.3)*26;return {g,x:sin(a)*r*.9,z:-16-ran(i*1.7)*46,v:1.2+ran(i*9.1)*1.6,ph:ran(i*5)*6,d:ran(i*2.3)*2.2};});
  const l=k.lyric(k.root,16,['FOR SOME REASON','I CAN\'T EXPLAIN'],{font:0,fill:0xffffff,edge:0x2a0c04,glow:1.1,depth:.3,fit:12,lead:1.5,accent:{5:0xffc24a}});l.node.position.set(pathX(-11)-5.5,fieldH(0,-11)+5.2,-20);
  k.stage?.fx.field(PK.FIREFLY,500,[60,8,80],[1,.85,.4],1.6,.09);
  const KZ=-11,KX=pathX(KZ),KY=fieldH(Math.round(KX),KZ);
  const near=group(k.root);k.brick(near,0xffc04a,[0,0,0],[.34,.46,.34],2.6);k.brick(near,0x3a2a1c,[0,.3,0],[.4,.08,.4]);
  const view=track([
    [83.5, 4.4,4.6,-5.5,    0,8.6,-36,    48,0],
    [84.6, KX+1.6,KY+2.3,-6.0,   KX-1.4,KY+2.2,-11,   44,0],
    [86.2, KX-.6,KY+2.0,-6.4,    KX-1.6,KY+2.8,-11,   42,-.01],
    [88.1, KX-1.6,KY+1.8,-6.8,   KX-1.6,KY+2.7,-11,   46,0]],.7);
  return {door:8,look:()=>dusk,lens:view,
    play(t){
      for(const o of lan){const u=max(0,t-83.4-o.d*.4);o.g.position.set(o.x+.6*sin(t*.9+o.ph),fieldH(Math.round(o.x),Math.round(o.z))+1.2+u*o.v+.25*u*u,o.z-u*1.5);o.g.rotation.y=t*.4+o.ph;}
      const p=POSES.stand(t),sh=s(85.9,86.5,t)*(1-s(87.5,88,t)),turn=s(84.3,85.4,t);
      const rc=s(84.7,85.3,t)*(1-s(85.8,86.3,t)),ru=max(0,t-85.25);
      p.armR=[-.5*sh-2.5*rc,0,.9*sh+.15*rc];p.armL=[-.5*sh,0,-.9*sh];p.head=[mix(-.5,.1,turn)-.5*rc,0,.12*sh];
      near.position.set(KX-.42+.25*ru,KY+2.55-1.1*(1-s(84.2,85.25,t))+ru*1.5+.6*ru*ru,KZ+.55-ru*.6);near.rotation.y=t*.6;
      k.hasCrown(true);k.hasBroom(false);
      k.hero('king',t,[KX,KY,KZ],p,mix(PI,.25,turn),1,sh>.5?'surprise':'open',true,.35);
      l.play(t,88.3);
    }};
}
