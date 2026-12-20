// 76.9-80.7 | "Be my mirror, my sword and shield". Cathedral nave; three windows light on their words.
import * as T from 'three';
import {B,Grid,POSES,PK,Kit,group,track,candle,golden,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';

const ART:Record<string,string[]>={
  mirror:['..ggg..','.gbbbg.','gbbwbbg','gbwbbbg','gbbbbbg','gbbbwbg','.gbbbg.','..ggg..','...g...','...g...','..ggg..'],
  sword: ['...w...','...w...','...w...','...w...','...w...','...w...','...w...','.ggggg.','...n...','...n...','...r...'],
  shield:['ggggggg','grrgrrg','grrgrrg','ggggggg','grrgrrg','grrgrrg','.grgrg.','.grgrg.','..ggg..','..ggg..','...g...']};
const INK:Record<string,number>={g:0xffc21f,b:0x4fd0ff,w:0xffffff,n:0x9a5a2a,r:0xff2a3a};
// A stained-glass picture of glowing bricks; returns a setter for its light (0..1).
export function glass(k:Kit,parent:Root,name:string,px=.8){
  const g=group(parent),rows=ART[name],mats=new Map<string,T.MeshBasicMaterial>();
  rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
    const c=ch==='.'?0x2a3a66:INK[ch];
    if(!mats.has(ch))mats.set(ch,new T.MeshBasicMaterial({color:c}));
    const m=new T.Mesh(new T.BoxGeometry(px*.9,px*.9,.2),mats.get(ch));m.position.set((i-3)*px,(5-j)*px,0);g.add(m);
  }));
  k.brick(g,0x2a2a30,[0,0,-.2],[7*px+.5,11*px+.5,.2]);
  return {node:g,light:(v:number)=>mats.forEach((m,ch)=>m.color.set(ch==='.'?0x2a3a66:INK[ch]).multiplyScalar(ch==='.'?.25+.5*v:.12+1.7*v))};
}
export function nave(len=28,w=11,h=16){
  const g=new Grid('nave');
  const st=(x:number,y:number,z:number)=>ran(x*3.1+y*7.7+z*1.3)>.8?B.cracked_stone_bricks:ran(x+y*5+z*9)>.85?B.polished_andesite:B.stone_bricks;
  g.box(-w,-1,-len+10,w,-1,12,(x,y,z)=>abs(x)<=1?B.red_wool:abs(x)===2?B.gold_block:(x+z)%2?B.polished_diorite:B.polished_andesite);
  for(let z=-len+10;z<=12;z++)for(let y=0;y<=h;y++)for(const x of [-w,w])g.set(x,y,z,(z+60)%6===3&&y>3&&y<11?[B.red_stained_glass,B.blue_stained_glass,B.yellow_stained_glass][(z+60+y)%3]:st(x,y,z));
  for(let x=-w;x<=w;x++)for(let y=0;y<=h;y++){g.set(x,y,-len+10,st(x,y,0));}
  for(let z=-len+13;z<=10;z+=6)for(const x of [-8,8]){g.box(x,0,z,x,h-3,z,B.quartz_pillar);g.box(x-1,0,z-1,x+1,0,z+1,B.chiseled_stone_bricks);g.box(x-1,h-3,z-1,x+1,h-3,z+1,B.chiseled_stone_bricks);
    for(let i=1;i<=5;i++){g.set(x-Math.sign(x)*i,h-3+min(i,3),z,B.stone_bricks);}g.set(x,4,z+1,B.lantern);}
  g.box(-w,h+1,-len+10,w,h+1,12,B.dark_oak_planks);
  for(let z=-len+12;z<=10;z+=3)for(const x of [-6,-4,4,6])if((z+90)%6!==1){g.set(x,0,z,B.dark_oak_stairs??B.dark_oak_planks);}
  for(const x of [-4,4]){g.box(x,0,-len+12,x,2,-len+12,B.polished_blackstone);g.set(x,3,-len+12,B.campfire);}
  g.box(-3,0,-len+12,3,0,-len+13,B.quartz_block);
  return g;
}
export function mirror(k:Kit):Take{
  k.put(nave());
  const names=['mirror','sword','shield'],wins=names.map((n,i)=>{const w=glass(k,k.root,n,.62);w.node.position.set((i-1)*4.9,7,-16.6);return w;});
  const l=k.lyric(k.root,14,['BE MY MIRROR','MY SWORD AND SHIELD'],{font:0,fill:0xfff3cf,edge:0x2a1404,glow:1,fit:12.5,lead:1.4,accent:{2:0x7fe0ff,4:0xffffff,6:0xff5a5a}});l.node.position.set(0,13.2,-16.5);
  const c=cue(14),at=[c[2],c[4],c[6]];
  const lamps=wins.map((w,i)=>k.light(k.root,[0x7fd8ff,0xffffff,0xff6a5a][i],[(i-1)*4.9,6,-14],0,22));
  k.stage?.fx.field(PK.DUST,400,[20,14,30],[1,.9,.7],.8,.05);
  const view=track([
    [76.8, .8,1.9,9.5,     0,6,-17,     50,0],
    [78.4, -.5,2.3,6.5,    0,7.4,-17,   50,0],
    [79.7, 0,3.4,4.5,      0,8.6,-17,   46,0],
    [80.3, 0,4.6,3.2,      0,9,-17,     40,0],
    [80.8, 0,5.4,2.4,      0,9,-17,     36,0]],.6);
  return {door:3,look:()=>candle,lens:view,
    play(t){
      const z=max(-5,4-(t-76.9)*2.6),p=POSES.walk(beat(t)/2,.6),up=s(79.4,80,t);p.armR=[mix(p.armR[0],-2.6,up),0,.3*up];p.armL=[mix(p.armL[0],-2.6,up),0,-.3*up];p.head=[-.3,0,0];
      k.hasCrown(true);k.hasBroom(false);
      k.hero('king',t,[0,0,z],p,PI,1,'open',true,.3);
      wins.forEach((w,i)=>{const v=s(at[i]-.05,at[i]+.12,t);w.light(v*(1+.25*hit(t)));lamps[i].intensity=70*v;w.node.scale.setScalar(1+.08*v*(1-s(at[i]+.1,at[i]+.5,t)));
        if(abs(t-at[i])<.009)k.spark([(i-1)*4.9,7,-16],t,1.2,[[.4,.8,1],[1,1,1],[1,.3,.3]][i] as V3,90);});
      l.play(t,81);
    }};
}
