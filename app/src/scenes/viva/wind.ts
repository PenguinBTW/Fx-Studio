// 98.3-110.5 storm (riff): the globe is in the old man's hands; the wind rises and carries the lens to the palace.
// 110.1-117.6 wind: "It was a wicked and wild wind / Blew down the doors to let me in".
import * as T from 'three';
import {B,Grid,POSES,PK,Kit,group,track,storm as grey,night,dawn,noon,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';
import {town,castle} from './sets';
import {globe} from './world';
import {nave} from './mirror';
import {Swarm} from './deep';

// Leaves and scraps streaming down -z; `gain` scales speed and count.
export function gust(k:Kit,parent:Root,n:number,box:V3,cols=[0x7a8a2a,0xb3661f,0xd9a520,0x8a2a1a,0xe9dcc0]){
  const bits=Array.from({length:n},(_,i)=>{const m=k.brick(parent,cols[i%cols.length],[0,0,0],[.22+ran(i)*.2,.04,.16+ran(i*3)*.2]);return {m,x:(ran(i*1.7)-.5)*box[0],y:ran(i*2.3)*box[1],z:ran(i*3.1)*box[2],v:.6+ran(i*5.3)*.8,ph:ran(i*7)*6};});
  return (t:number,gain:number,z0:number)=>{bits.forEach((b,i)=>{const on=i<n*clamp(gain,0,1);b.m.visible=on;if(!on)return;
    const z=((b.z-t*b.v*26*gain)%box[2]+box[2])%box[2];b.m.position.set(b.x+1.8*sin(t*1.3+b.ph)+.8*sin(z*.3+b.ph),b.y+.9*sin(t*2.1+b.ph*2)+.6*sin(z*.21),z0+z-box[2]/2);b.m.rotation.set(t*7*b.v+b.ph,t*5+b.ph,t*3*b.v);});};
}
export function storm(k:Kit):Take{
  k.put(town(-104,22,7,2));
  k.put(castle(5),k.root,0,0,-150,1.7);
  const hand=group(k.root),gl=group(hand,0,0,0);k.put(globe(22),gl,0,0,0,.0125);
  k.brick(hand,0xcfeaff,[0,0,0],[.74,.74,.74],0,.16);k.brick(hand,0x5b3e22,[0,-.42,0],[.6,.12,.6]);k.brick(hand,0xffc93c,[0,-.34,0],[.66,.05,.66],.4);
  const blow=gust(k,k.root,260,[26,16,120]);
  const flags=[-70,-52,-34,-16,2].flatMap(z=>[-1,1].map(sx=>{const f=group(k.root,sx*5.4,9.5,z);k.brick(f,0x5b3e22,[0,0,0],[.14,.14,2.4]);const c=group(f,0,-.1,0);k.brick(c,sx>0?0xb3161f:0xd9a520,[0,-1,0],[.06,2,1.2]);return c;}));
  // The people rise with the wind: a torch-lit mob pours down the street toward the palace.
  const MOB=90,mz=(i:number,t:number)=>6-ran(i*3.7)*112-max(0,t-101.6)*(2.6+ran(i*1.9)*.9),mx=(i:number)=>(ran(i*5.3)-.5)*7.4;
  k.crowd(k.root,Array.from({length:MOB},()=>({p:[0,0,0] as V3,yaw:PI,scale:1})),(t,i)=>{const p=POSES.walk(beat(t)/2+i*.23,.9);if(i%3!==2)p.armR=[-2.7+.2*sin(t*6+i),0,-.2];if(i%5===0)p.armL=[-2.6,0,.3+.3*sin(beat(t)*PI+i)];return p;},[0x6a2a1a,0x4a3a2c,0x3a3a4a,0x7a1a1a,0x5a4a2a,0x2a3a2a],(t,i)=>({p:[mx(i),0,mz(i,t)],yaw:PI,scale:.95+ran(i)*.15}));
  const fire=new Swarm(k.root,MOB*2,1);
  const glow=[0,1,2,3,4].map(()=>k.light(k.root,0xff8a30,[0,3,0],0,22));
  const bolt=k.light(k.root,0xcfe0ff,[0,40,-60],0,400);
  const view=track([
    [98.2, .25,1.75,9.3,     0,1.52,8.3,    30,0],
    [99.6, .6,1.9,10.4,      0,1.6,8,       40,0],
    [101.2, -2.2,2.4,13,     0,2.6,6,       50,-.02],
    [102.9, -1,6,14,         0,8,-20,       56,0],
    [104.6, 1.6,8.5,-4,      0,3,-40,       62,.04],
    [106.4, -1.4,6.2,-34,    0,5,-90,       64,-.04],
    [108.2, .8,7.5,-66,      0,10,-150,     58,.03],
    [109.6, 0,10,-92,        0,12,-150,     50,0],
    [110.6, 0,7,-97,         0,11,-150,     46,0]],.9);
  const FL=[100.86,102.6,104.33,106.07,107.8,109.5];
  return {door:6,look:t=>{const f=FL.reduce((a,x)=>max(a,t>x?Math.exp(-(t-x)*9):0),0);return lerpLook(lerpLook(dawn,grey,s(98.6,102.5,t)),noon,f*.55);},lens:view,
    play(t){
      const up=s(100.2,101.4,t),w=s(99.4,104,t);
      const p=POSES.stand(t);p.armR=[-1.35,-.45,0];p.armL=[-1.35,.45,0];p.head=[mix(.45,-.7,up),0,0];p.body=[.05*w*sin(t*5),0,.03*w*sin(t*3.3)];
      k.hasCrown(false);k.hasBroom(false);
      k.hero('old',t,[0,0,8],p,0,1,up>.5?'surprise':'open',true,.2+.5*w);
      hand.position.set(0,1.38,8.62);gl.rotation.y=t*.5;
      blow(t,.15+w*1.1,-40);
      flags.forEach((c,i)=>{c.rotation.x=(-.5-1.0*w)+.35*w*sin(t*9+i*1.7);});
      const f=FL.reduce((a,x)=>max(a,t>x?Math.exp(-(t-x)*9):0),0);bolt.intensity=f*9000;
      for(let i=0;i<MOB;i++){const on=i%3!==2,z=mz(i,t),fl=.8+.35*sin(t*23+i*2.1),y=2.55+.08*sin(t*6+i);
        fire.put(i*2,[mx(i)-.38,y,z-.25],on?[.2,.32*fl,.2]:0,0xffb347,5);fire.put(i*2+1,[mx(i)-.38,y-.3,z-.25],on?[.09,.5,.09]:0,0x3a2618,1);}
      fire.done();
      glow.forEach((l,j)=>{l.position.set(0,3.2,-8-j*22-max(0,t-101.6)*3);l.intensity=(60+25*sin(t*17+j*3))*s(100.5,102.5,t);});
    }};
}
export function wind(k:Kit):Take{
  k.put(nave(72,11,16));
  const g=new Grid('facade');
  const st=(x:number,y:number,z:number)=>ran(x*3.1+y*7.7+z*1.3)>.8?B.cracked_stone_bricks:ran(x+y*5+z*9)>.85?B.mossy_stone_bricks:B.stone_bricks;
  g.box(-34,-1,13,34,-1,70,(x,y,z)=>abs(x)<4?((x+z)%2?B.polished_andesite:B.stone_bricks):ran(x*3+z*7)>.6?B.cobblestone:B.gravel??B.cobblestone);
  for(let x=-34;x<=34;x++)for(let y=0;y<=26;y++){const door=abs(x)<=5&&y<=12-floor(x*x/9);if(door)continue;
    const rim=abs(x)<=6&&y<=13-floor(x*x/12);g.set(x,y,13,rim?B.chiseled_stone_bricks:y===26&&x%2?B.air:(abs(x)%9===0&&y>14&&y<20)?B.window_warm:st(x,y,0));}
  for(const sx of [-1,1]){const cx=sx*20;for(let y=0;y<=34;y++)for(let a=0;a<28;a++){const x=Math.round(cx+5*cos(a/28*PI*2)),z=Math.round(15+5*sin(a/28*PI*2));g.set(x,y,z,y>30&&a%2?B.air:y%8===5&&a%7===0?B.window_warm:st(x,y,z));}
    for(let i=0;i<7;i++)g.box(cx-6+i,35+i,15-6+i,cx+6-i,35+i,15+6-i,B.deepslate_tiles);
    for(const x of [sx*9,sx*13]){g.box(x,0,14,x,7,14,B.stone_bricks_wall);g.set(x,8,14,B.lantern);}}
  for(let z=20;z<=60;z+=10)for(const x of [-6,6]){g.box(x,0,z,x,2,z,B.stone_bricks_wall);g.set(x,3,z,B.lantern);}
  k.put(g);
  const leaves=[-1,1].map(sx=>{const hinge=group(k.root,sx*5.5,0,13.5),body=group(hinge);
    k.brick(body,0x4a3220,[-sx*2.75,6.2,0],[5.4,12.6,.5]);for(const y of [1.2,4.6,11.4])k.brick(body,0xd9a520,[-sx*2.75,y,.28],[5.4,.5,.1],.3);
    k.brick(body,0xffc93c,[-sx*4.6,3.6,.4],[.4,1.2,.3],.6);for(let i=0;i<5;i++)k.brick(body,0x3a2618,[-sx*(.6+i*1.08),6.2,.27],[.08,12.6,.06]);
    return {hinge,body,sx};});
  const st2={font:0,fill:0xfff3cf,edge:0x1a0c04,glow:1,depth:.2,fit:4.4,lead:1.5};
  const dl=k.lyric(leaves[0].body,21,['BLEW DOWN','THE DOORS'],{...st2,accent:{3:0xffc24a}});dl.node.position.set(2.75,7.2,.5);
  const dr=k.lyric(leaves[1].body,21,['TO LET','ME IN'],{...st2,fit:3.5,skip:4});dr.node.position.set(-2.75,7.2,.5);
  const l1=k.lyric(k.root,20,['IT WAS A WICKED','AND WILD WIND'],{font:0,fill:0xffffff,edge:0x10141c,glow:1.1,depth:.4,fit:27,lead:1.5,accent:{3:0x9fd0ff,5:0x9fd0ff,6:0x9fd0ff}});l1.node.position.set(0,16.6,14.4);
  const blow=gust(k,k.root,300,[30,18,110]);
  const flags=[-21,-17,17,21].map((x,i)=>{const f=group(k.root,x,21,13.8);const c=group(f);k.brick(c,i%2?0xb3161f:0xd9a520,[0,-2.6,.2],[2.2,5.2,.08]);return c;});
  const bolt=k.light(k.root,0xcfe0ff,[0,30,40],0,300);
  for(const z of [0,-20,-40])k.light(k.root,0xffb060,[0,8,z],40,26);
  const DARK={...lerpLook(grey,night,.62),fogDensity:.008};for(const x of [-13,-9,9,13])k.light(k.root,0xffa040,[x,8,16],60,22);
  const BURST=cue(21)[7]+.02,FL=[110.55,112.3,114.03,BURST];
  const view=track([
    [110.0, 0,4.4,62,       0,9,13,        52,0],
    [111.8, -2.5,3.4,50,    0,11,13,       52,.02],
    [113.6, 2,3.0,40,       0,12,13,       50,-.02],
    [114.9, 1,3.4,31,       0,7.4,13,      44,0],
    [116.4, 0,4.6,25,       0,7,13,        40,0],
    [BURST+.1, 0,5.4,19,    0,6.6,0,       50,0],
    [BURST+.55, 0,5.6,2,    0,7,-40,       62,.03],
    [117.7, 0,5.6,-12,      0,8,-60,       58,0]],.8);
  return {door:6,look:t=>{const f=FL.reduce((a,x)=>max(a,t>x?Math.exp(-(t-x)*8):0),0);return lerpLook(t>BURST+.5?{...grey,fogDensity:.004}:DARK,noon,f*.35);},lens:view,
    play(t){
      const f=max(0,t-BURST),ramp=s(110,BURST,t);
      for(const d of leaves){const j=ramp*ramp*.07*hit(t,3)+.012*ramp*sin(t*47+d.sx);d.hinge.rotation.y=d.sx*(j+min(2.2,f*9));
        d.hinge.position.set(d.sx*(5.5+f*f*5),f*5-6*f*f*.2,13.5-f*34);d.body.rotation.x=-f*2.2;d.body.rotation.z=d.sx*f*1.2;}
      blow(t,.6+.8*ramp,10);flags.forEach((c,i)=>{c.rotation.x=-1.1+.4*sin(t*11+i*1.9);});
      l1.play(t,115.4);dl.play(t,200);dr.play(t,200);
      l1.node.position.x=.12*sin(t*31)*ramp;l1.node.rotation.z=.012*sin(t*23)*ramp;
      const fl=FL.reduce((a,x)=>max(a,t>x?Math.exp(-(t-x)*8):0),0);bolt.intensity=fl*2600;
      if(abs(t-BURST)<.009)k.burst([0,6,13.5],t,110,PK.SPARK,{speed:10,life:.6,size:.07,col:[1,.85,.6],gain:3.4});
      const p=POSES.sit(t);p.head=[-.2,0,0];k.hasCrown(true);k.hasBroom(false);k.hero('king',t,[0,1.2,-58],p,0,1.2,'surprise',false,.3);
    }};
}
