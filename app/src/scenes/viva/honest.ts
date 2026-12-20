// 87.5-94.4 | "Once you'd gone there was never, never an honest word". A feast of masks; HONEST cracks and falls.
import {B,Grid,POSES,PK,Kit,group,track,candle,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';

export function feastHall(){
  const g=new Grid('feast'),W=9,L=26,H=11;
  const st=(x:number,y:number,z:number)=>ran(x*3.1+y*7.7+z*1.3)>.8?B.cracked_deepslate_bricks:ran(x+y*5+z*9)>.8?B.deepslate_tiles:B.deepslate_bricks;
  g.box(-W,-1,-L,W,-1,8,(x,y,z)=>(x+z)%2?B.polished_blackstone:B.polished_deepslate);
  g.box(-4,-1,-L+3,4,-1,6,(x,y,z)=>abs(x)===4||z===-L+3||z===6?B.gold_block:B.red_wool);
  for(let z=-L;z<=8;z++)for(let y=0;y<=H;y++)for(const x of [-W,W])g.set(x,y,z,(z+60)%5===2&&y>2&&y<9?(y===3||y===8?B.gold_block:B.red_wool):st(x,y,z));
  for(let x=-W;x<=W;x++)for(let y=0;y<=H;y++)g.set(x,y,-L,abs(x)<3&&y>1&&y<9?[B.red_stained_glass,B.orange_stained_glass,B.yellow_stained_glass][(abs(x)+y)%3]:st(x,y,0));
  g.box(-W,H+1,-L,W,H+1,8,B.dark_oak_planks);
  for(let z=-L+2;z<=6;z+=5){g.box(-W,H,z,W,H,z,B.dark_oak_log);for(const x of [-W+1,W-1]){g.box(x,0,z,x,H-1,z,B.polished_blackstone_bricks??B.polished_blackstone);g.set(x-Math.sign(x),5,z,B.lantern);}}
  // the long table, legs, and the feast
  g.box(-1,1,-L+7,1,1,3,B.dark_oak_planks);for(let z=-L+7;z<=3;z+=4)for(const x of [-1,1])g.set(x,0,z,B.dark_oak_fence??B.dark_oak_log);
  for(let x=-W;x<=W;x++)for(let y=0;y<=H;y++)g.set(x,y,8,abs(x)<=2&&y<8?(abs(x)===2||y===7?B.gold_block:B.red_wool):st(x,y,3));
  for(let z=-L+8;z<=2;z+=2)for(const x of [-3,3])g.set(x,0,z,B.spruce_stairs??B.spruce_planks);
  g.box(-1,0,5,1,0,5,B.gold_block);g.box(-1,1,6,1,4,6,(x,y)=>y===4||abs(x)===1?B.gold_block:B.red_wool);
  for(const x of [-6,6])for(let z=-L+4;z<=4;z+=5){g.box(x,H-3,z,x,H-1,z,B.chain??B.iron_bars);g.box(x-1,H-4,z-1,x+1,H-4,z+1,(a,b,c)=>a===x&&c===z?B.gold_block:B.lantern);}
  return g;
}
export function honest(k:Kit):Take{
  k.put(feastHall());
  const seats:{p:V3,yaw:number,scale:number}[]=[];
  for(let z=-18;z<=2;z+=2)for(const sx of [-1,1])seats.push({p:[sx*3,.5,z],yaw:-sx*PI/2,scale:.95});
  k.crowd(k.root,seats,(t,i)=>{const p=POSES.sit(t+i),side=i%2?1:-1,w=sin(beat(t)*PI/2+i*.9);p.body=[.1,side*.5*max(0,w)*(i%4<2?1:-1),.22*w];p.head=[.1,-side*.7*s(88.2,89.2,t)*(1-s(92.3,93,t))+.3*w,0];p.armR=[-1.3*max(0,w),.4,0];return p;},[0x2a1a3a,0x5a1a2a,0x1a2a4a,0x3a3a3a,0x4a2a12]);
  // masks: a white face plate floating in front of every courtier
  const masks=seats.map((q,i)=>{const m=group(k.root,q.p[0]-Math.sign(q.p[0])*.3,2.02,q.p[2]);k.brick(m,0xf2ead6,[0,0,0],[.08,.52,.52],.25);k.brick(m,0x1a1a1a,[-Math.sign(q.p[0])*.03,.08,.12],[.06,.1,.12]);k.brick(m,0x1a1a1a,[-Math.sign(q.p[0])*.03,.08,-.12],[.06,.1,.12]);k.brick(m,0xb3161f,[-Math.sign(q.p[0])*.03,-.14,0],[.06,.06,.22]);return m;});
  for(let z=-18;z<=0;z+=1){const n=ran(z*7.3),x=(ran(z*3.1)-.5)*1.6;
    for(const sx of [-1,1])if(z%2===0){k.brick(k.root,0xf2ead6,[sx*1.05,2.04,z],[.5,.06,.5]);k.brick(k.root,0xffc93c,[sx*.55,2.17,z+.3],[.14,.32,.14],.5);k.brick(k.root,[0x8a3a1a,0x3f8f3a,0xb3161f][(z/2+sx+30)%3|0],[sx*1.05,2.14,z],[.26,.14,.26]);}
    if(n>.6){k.brick(k.root,0xf6efd8,[x*.3,2.28,z+.5],[.1,.56,.1]);k.brick(k.root,0xffb040,[x*.3,2.64,z+.5],[.08,.14,.08],3);}
    else if(n>.3)k.brick(k.root,0xffc93c,[x*.3,2.12,z+.5],[.5,.24,.5],.4);}
  const l1=k.lyric(k.root,17,['ONCE YOU\'D GONE','THERE WAS NEVER'],{font:0,fill:0xfff3cf,edge:0x2a0c04,glow:1,depth:.25,fit:12,lead:1.45});l1.node.position.set(0,8.7,7.6);l1.node.rotation.y=PI;
  const l2=k.lyric(k.root,18,['NEVER AN','HONEST','WORD'],{font:0,fill:0xfff3cf,edge:0x2a0c04,glow:1,depth:.25,fit:8.5,lead:1.5,accent:{2:0xff3a3a}});l2.node.position.set(0,6.3,-14);
  const H=l2.words[2].h,h0=H.position.clone(),CR=cue(18)[2]+.75;
  for(const z of [-16,-10,-4,2])k.light(k.root,0xffb060,[0,4.5,z],26,13);
  k.stage?.fx.field(PK.DUST,300,[16,10,30],[1,.8,.5],.8,.05);
  const view=track([
    [87.4, 0,3.6,-22,      0,4.6,7,      56,0],
    [88.6, .6,3.6,-15,     0,5.4,7,      48,0],
    [89.8, -.5,3.4,-7,     0,5,7,        46,.01],
    [90.6, 0,3.3,.6,       0,3.2,5,      40,0],
    [90.9, 0,3.25,2.2,     9,4.4,-1,     46,0],
    [91.25, 0,3.2,3.6,     0,6.6,-14,    50,0],
    [92.6, 0,3.6,2.6,      0,6.8,-14,    46,0],
    [94.5, 0,3.2,1.6,      0,5.6,-14,    42,-.015]],.75);
  return {door:2,look:()=>candle,lens:view,
    play(t){
      const p=POSES.sit(t);p.head=[.35-.3*s(90.6,91.2,t),.25*sin(t*.8),0];p.armR=[-.9,.3,0];p.armL=[-.9,-.3,0];
      k.hasCrown(true);k.hasBroom(false);
      k.hero('king',t,[0,1,4.3],p,PI,1.3,'open',false,.3);
      masks.forEach((m,i)=>{const side=i%2?1:-1,w=sin(beat(t)*PI/2+i*.9);m.position.y=2.02+.05*w;m.rotation.y=.7*s(88.2,89.2,t)*(1-s(92.3,93,t))*side*(-1);m.position.z=seats[i].p[2]+.25*side*max(0,w)*(i%4<2?1:-1);});
      l1.play(t,90.9);l2.play(t,94.6);l1.node.visible=l1.node.visible&&t<91.2;
      const f=max(0,t-CR);H.position.set(h0.x+.3*f,h0.y-9*f*f,h0.z+.6*f);H.rotation.z=-1.1*f-.06*s(CR-.5,CR,t)*sin(t*60);H.rotation.x=.8*f;
      if(abs(t-CR)<.009)k.spark([0,7.6,-13.5],t,1.2,[1,.25,.2],90);
    }};
}
