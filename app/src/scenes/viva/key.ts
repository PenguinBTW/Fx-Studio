// 54.9-69.7 | "One minute I held the key / next the walls were closed on me / and I discovered that my castles stand /
// upon pillars of salt and pillars of sand". The vault walls close and become two pillars under his castle.
import {B,Grid,POSES,PK,Kit,group,track,candle,noon,golden,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3} from './kit';
import {castle} from './sets';

export function key(k:Kit):Take{
  const hall=group(k.root),out=group(k.root,0,0,-600);
  const g=new Grid('vault');
  g.box(-7,-1,-9,7,-1,10,(x,y,z)=>abs(x)<=1?B.red_wool:(x+z)%2?B.polished_deepslate:B.deepslate_tiles);
  g.box(-7,0,-9,7,10,-9,(x,y,z)=>abs(x)<=2&&y<=5?(abs(x)===2||y===5?B.gold_block:B.dark_iron??B.iron_block):ran(x*3+y*7)>.8?B.cracked_deepslate_bricks:B.deepslate_bricks);
  g.box(-7,11,-9,7,11,10,B.deepslate_tiles);
  for(const x of [-1,1]){g.set(x*3,0,-8,B.polished_blackstone);g.set(x*3,1,-8,B.soul_lantern);}
  k.put(g,hall);
  const side=(sx:number)=>{
    const w=new Grid('wall'+sx);
    w.box(0,0,-9,3,10,10,(x,y,z)=>x===0&&(z+20)%4===0&&y%4===2?B.gold_block:x===0&&(z+20)%4===2&&y===3?B.lantern:ran(x*5+y*3.3+z*7.1)>.8?B.cracked_stone_bricks:ran(x+y+z*3)>.9?B.chiseled_stone_bricks:B.stone_bricks);
    const n=group(hall);k.put(w,n,sx>0?0:-4,0,0);return n;
  };
  const L=side(-1),R=side(1);
  const lamp=k.light(hall,0xffc070,[0,5,4],18,16);
  // the key in his hand
  const arm=k.limb('king','armR'),kg=group(arm??k.root,0,-10.5,0);kg.rotation.x=PI/2;
  for(const [p,sz] of [[[0,7,0],[1.2,14,1.2]],[[0,15.5,0],[6,1.4,1.2]],[[0,20.5,0],[6,1.4,1.2]],[[-2.5,18,0],[1.4,5,1.2]],[[2.5,18,0],[1.4,5,1.2]],[[1.8,1,0],[2.6,1.3,1.2]],[[1.4,3.6,0],[1.8,1.3,1.2]]] as [V3,V3][])k.brick(kg,0xffc21f,p,sz,.35);
  k.brick(kg,0xff1838,[0,18,0],[1.6,1.6,1.4],2.2);
  // outside: the castle on two pillars
  const o=new Grid('pillars');
  const salt=[B.calcite,B.quartz_block,B.white_concrete_powder,B.diorite,B.smooth_quartz,B.bone_block],sand=[B.sand,B.sandstone,B.cut_sandstone,B.smooth_sandstone,B.sand,B.chiseled_sandstone];
  for(const sx of [-1,1])for(let y=-30;y<=58;y++){const r=6+(y>52?y-52:0)+(y<-22?floor((-22-y)/2):0)+(ran(y*3.3+sx)>.7?1:0);
    for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){if(abs(x)<r-1&&abs(z)<r-1)continue;if(ran(x*7.7+y*3.1+z*1.3+sx)>.93&&y<50)continue;o.set(sx*8+x,y,z,(sx<0?salt:sand)[floor(ran(x*1.7+y*5.3+z*2.9)*6)]);}}
  o.box(-26,59,-26,26,60,26,(x,y,z)=>ran(x+z*3)>.5?B.stone_bricks:B.cobblestone);
  k.put(o,out);k.put(castle(5),out,0,61,0);
  const dunes=new Grid('dunes');
  for(let x=-90;x<=90;x+=1)for(let z=-90;z<=70;z+=1){const h=floor(-28+5*sin(x*.05+1)*cos(z*.06)+2.5*sin(x*.13+z*.09));dunes.box(x,h-2,z,x,h,z,ran(x*3+z*7)>.85?B.sandstone:B.sand);}
  k.put(dunes,out,0,0,0,3);
  const l1=k.lyric(hall,8,['ONE MINUTE','I HELD THE KEY'],{font:0,fill:0xffe2a0,edge:0x4a2a06,glow:.7,fit:8.2,accent:{5:0xffffff}});l1.node.position.set(0,3.6,-7.7);
  const l2=k.lyric(hall,9,['NEXT THE','WALLS WERE','CLOSED ON ME'],{font:3,fill:0xf4f0ea,edge:0x16161c,glow:.6,fit:5,lead:1.35,accent:{2:0xff5a4a,4:0xff5a4a}});l2.node.position.set(0,6.9,-7.6);const l2k=l2.node.scale.x;
  const l3=k.lyric(out,10,['AND I DISCOVERED','THAT MY CASTLES STAND'],{font:0,fill:0xffffff,edge:0x1a2450,glow:.9,depth:.9,fit:120,accent:{5:0xffd35a}});l3.node.position.set(0,119,10);
  const l4=k.lyric(out,11,['UPON','PILLARS','OF SALT'],{font:3,fill:0x1c2a52,edge:0xffffff,glow:.25,depth:.5,fit:11.5,lead:1.5});l4.node.position.set(-8,22,10.6);
  const l5=k.lyric(out,11,['AND','PILLARS','OF SAND'],{font:3,fill:0xffffff,edge:0x6a3a0a,glow:.9,depth:.5,fit:11.5,lead:1.5,skip:4});l5.node.position.set(8,22,10.6);
  // rubble that lets go of the pillars
  const bits=Array.from({length:70},(_,i)=>{const sx=i%2?1:-1;
    return {m:k.brick(out,[0xf4f1ea,0xe2c98a][i%2],[0,0,0],[1,1,1]),x:sx*(8+(ran(i)-.5)*13),y:-10+ran(i*3)*56,z:8.4+ran(i*7)*1.2,at:65.2+ran(i*5)*4,sp:ran(i*11)};});
  const inside=track([
    [54.7, .4,1.7,4.4,     0,2.2,0,     44,0],
    [56.6, -.5,1.9,3.4,    0,2.8,-2,    42,0],
    [58.6, 0,2.0,5.2,      0,2.9,-4,    46,0],
    [60.4, 0,2.0,4.8,      0,4.4,-4,    46,0],
    [61.6, 0,1.9,4.2,      0,4.6,-3,    46,0],
    [61.9, 0,1.75,2.4,     0,1.75,0,    34,0]],.6);
  const Z=-600,outside=track([
    [61.8, 0,10,Z+16,      0,30,Z-.5,     50,0],
    [62.6, 0,24,Z+30,      0,60,Z,        58,0],
    [64.2, 6,76,Z+125,     0,100,Z,       48,.01],
    [65.6, 0,66,Z+104,     0,92,Z,        46,0],
    [66.6, 0,38,Z+46,      0,30,Z,        46,0],
    [68.4, 0,24,Z+40,      0,22,Z,        44,0],
    [69.8, 0,19,Z+36,      0,19,Z,        46,0]],.5);
  const CUT=61.95,sky={...lerpLook(noon,golden,.3),fogDensity:.0011};
  return {door:3,look:t=>t<CUT?candle:sky,lens:t=>t<CUT?inside(t):outside(t),
    play(t){
      hall.visible=t<CUT;out.visible=!hall.visible;
      const c=s(59.9,61.5,t),sl=s(61.55,61.93,t),x=mix(mix(4.2,3.35,c),.62,sl*sl);L.position.x=-x;R.position.x=x;
      lamp.intensity=18*(1-.6*c)+5*hit(t);
      if(t<CUT){
        const up=s(55.2,56,t)*(1-s(59,59.8,t)),p=POSES.stand(t);
        p.armR=[-.3-2.5*up,0,.2*up];p.head=[-.3*up+.1*c,.5*sin(t*4)*c,0];p.armL=[-.1-1.4*c,0,1.3*c];if(c>0)p.armR=[-.3-1.2*c,0,-1.3*c];p.body=[0,.12*sin(t*4)*c,0];
        k.hasCrown(true);k.hasBroom(false);
        k.hero('king',t,[0,0,0],p,0,1,c>.2?'surprise':'smile',true,.2);
      }
      kg.visible=t<59.9;
      l1.play(t,58.9);l2.play(t,62.2);l2.node.scale.setScalar(l2k*min(1,(2*x-.3)/6.4));l3.play(t,66.3);l4.play(t,70.5);l5.play(t,70.5);
      for(const b of bits){const u=t-b.at;b.m.visible=u>0;if(u>0){b.m.position.set(b.x,b.y-7*u*u,b.z);b.m.rotation.set(u*3*b.sp,u*2,0);}}
      if(t>65&&(t*60|0)%2===0)for(const sx of [-1,1])k.stage?.fx.burst([sx*8+(ran(t*7)-.5)*13,ran(t*3+sx)*50-10,Z+7],t,14,PK.DUST,{speed:1,dir:[0,-1,.3],spread:.5,life:2.2,size:.5,col:sx<0?[1,1,1]:[1,.85,.55],gain:.9});
    }};
}
