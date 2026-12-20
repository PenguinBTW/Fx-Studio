// 20.5-28 | "Now in the morning I sleep alone / Sweep the streets I used to own". Attic room, then out the window.
import {B,Grid,POSES,PK,Kit,group,track,dawn as sky,noon,lerpLook,beat,hit,sin,cos,s,mix,abs,floor,ran,PI,cue,type Take} from './kit';
import {town} from './sets';
import {sweep} from './dawn';

export function alone(k:Kit):Take{
  k.put(town(-70,30,7,2));
  const Y=11,Z=38,g=new Grid('attic');
  const wood=(x:number,y:number,z:number)=>ran(x*3+y*7+z)>.75?B.dark_oak_planks:B.spruce_planks;
  g.box(-8,Y-1,Z-5,8,Y-1,Z+6,wood);
  for(let x=-8;x<=8;x++)for(let y=Y;y<=Y+10;y++){
    const roof=y-Y>9.6-abs(x)*.8;if(roof&&abs(x)<8)continue;
    for(const z of [Z-5,Z+6])if(!(z===Z-5&&abs(x)<=2&&y>=Y+1&&y<=Y+4))g.set(x,y,z,(y+x)%5===0?B.stripped_spruce_log:B.white_terracotta);
  }
  for(let z=Z-5;z<=Z+6;z++)for(let i=0;i<=8;i++){const x=8-i,y=Y+4+floor(i*.8);for(const sx of [-1,1]){g.set(sx*x,y,z,B.spruce_planks);if(i<1)g.box(sx*8,Y,z,sx*8,Y+3,z,z%4===0?B.stripped_spruce_log:B.white_terracotta);}}
  for(const z of [Z-5,Z,Z+6])g.box(-7,Y+5,z,7,Y+5,z,B.dark_oak_log);
  // window frame, bed, table, rug, shelf
  for(const x of [-3,3])g.box(x,Y+1,Z-5,x,Y+4,Z-5,B.stripped_dark_oak_log);g.box(-3,Y+5,Z-5,3,Y+5,Z-5,B.stripped_dark_oak_log);g.box(-3,Y,Z-5,3,Y,Z-5,B.stripped_dark_oak_log);
  g.box(-2,Y,Z+3,2,Y,Z+5,B.spruce_planks);g.box(-2,Y+1,Z+3,2,Y+1,Z+4,B.red_carpet);g.box(-2,Y+1,Z+5,2,Y+1,Z+5,B.white_carpet);
  g.set(4,Y,Z+4,B.barrel);g.set(4,Y+1,Z+4,B.candle);g.set(-4,Y,Z+4,B.bookshelf);g.set(-4,Y+1,Z+4,B.flower_pot);g.set(-6,Y,Z+3,B.crate);g.set(6,Y,Z+2,B.barrel);g.box(6,Y,Z+4,7,Y+2,Z+5,B.bookshelf);g.set(-7,Y,Z+5,B.crate);g.set(-7,Y+1,Z+5,B.lantern);
  g.box(-2,Y,Z-2,2,Y,Z+1,(x,y,z)=>(x+z)%2?B.red_carpet:B.brown_carpet);
  // the house front below the window, closing the end of the street
  g.box(-8,0,Z-5,8,Y-1,Z-5,(x,y,z)=>abs(x)===8||abs(x)===3||y%5===4?B.dark_oak_log:abs(x)<=1&&y<3?B.dark_oak_planks:(abs(x)===5&&y%5===2)?B.window_warm:B.white_terracotta);
  for(let i=0;i<=8;i++){g.box(-8+i,Y+i,Z-5,8-i,Y+i,Z-5,(x,y,z)=>abs(x)===8-i?B.dark_oak_stairs??B.dark_oak_planks:g.get(x,y,z)||B.white_terracotta);}
  g.box(-2,Y+1,Z-5,2,Y+4,Z-5,B.air);
  for(const x of [-3,3]){g.set(x,Y,Z-6,B.spruce_trapdoor);g.set(x,Y+1,Z-6,B.flower_pot);}
  k.put(g);
  // dust in the window light
  k.stage?.fx.field(PK.DUST,300,[10,6,10],[1,.85,.6],.8,.035);
  const sun=k.light(k.root,0xffb070,[0,Y+3,Z-7],60,16);
  const l1=k.lyric(k.root,2,['NOW IN THE MORNING','I SLEEP ALONE'],{font:2,fill:0xfff1d6,edge:0x3a2416,glow:.55,fit:8.4,lead:1.5,accent:{5:0xffb070,6:0xffb070}});
  l1.node.position.set(0,Y+2.7,Z+5.5);l1.node.rotation.y=PI;
  const l2=k.lyric(k.root,3,['SWEEP THE STREETS','I USED TO OWN'],{font:3,fill:0xfff6dc,edge:0x4a2a12,glow:.6,fit:7.6,lead:1.55,depth:.3,accent:{0:0xffc24a,6:0xffc24a}});
  l2.node.position.set(0,.06,25.2);l2.node.rotation.x=-PI/2;l2.node.rotation.z=PI;
  const view=track([
    [20.4, .5,Y+2.3,Z+.2,    0,Y+2.5,Z+5,      46,0],
    [22.6, -.3,Y+2.5,Z-2.4,  0,Y+2.7,Z+5,      46,0],
    [23.6, 0,Y+2.6,Z-4.2,    0,Y+2.6,Z+5,      48,0],
    [24.3, 0,Y+3,Z-9,        0,Y+2.4,Z,        52,0],
    [25.3, 0,14,22,          0,5,28,           52,0],
    [26.2, 0,13.5,23,         0,0,26.6,         52,0],
    [28.1, 0,12.4,23,       0,0,26.2,         50,0]],.5);
  return {door:1,look:t=>lerpLook(sky,noon,.25+.3*s(24,27,t)),lens:view,
    play(t){
      k.hasBroom(t>24.9);
      if(t<24.9){
        const p=POSES.sit(t);p.head=[.3-.25*s(22.6,23.6,t),.0,0];p.body=[.2,0,0];p.armR=[-.55,0,.1];p.armL=[-.55,0,-.1];
        k.hero('old',t,[0,Y+.42,Z+2.3],p,PI,1,'open',false);
      }else k.hero('old',t,[1.6-.3*(t-25),0,25.5-.45*(t-25)],sweep(t),PI-.5,1,'open');
      l1.play(t,24.4);l2.play(t,29);
      sun.intensity=50+20*sin(t*.8);
      if(t>25&&(beat(t)%1)<.06)k.stage?.fx.burst([1.2,.2,24.4-.45*(t-25)],t,8,PK.PUFF,{speed:.8,dir:[-.6,.3,-.5],spread:.6,life:1.3,size:.25,col:[.8,.76,.7],gain:.5});
    }};
}
