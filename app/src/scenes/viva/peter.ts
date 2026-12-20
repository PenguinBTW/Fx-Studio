// 152.9-160.6 | "For some reason I can't explain / I know Saint Peter won't call my name". The cloud stair; the gates close.
import {B,Grid,POSES,PK,Kit,group,track,heaven,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';

export function cloud(g:Grid,cx:number,cy:number,cz:number,r:number,seed=1){
  for(let i=0;i<5;i++){const ox=(ran(seed+i*3.1)-.5)*r*1.6,oz=(ran(seed+i*5.7)-.5)*r*1.2,rr=r*(.45+ran(seed+i*7.3)*.5),ry=rr*.5;
    for(let x=-rr;x<=rr;x++)for(let y=-ry;y<=ry;y++)for(let z=-rr;z<=rr;z++)if(x*x/(rr*rr)+y*y/(ry*ry)+z*z/(rr*rr)<=1)
      g.set(Math.round(cx+ox+x),Math.round(cy+y),Math.round(cz+oz+z),y<-ry*.4?B.white_wool:ran(x*3+z*7+y)>.5?B.snow_block:B.white_concrete);}
}
export const stairY=(z:number)=>floor(max(0,-z)*.5);
export function heavenSet(){
  const g=new Grid('heaven');
  for(let z=10;z>=-44;z--){const y=stairY(z);g.box(-3,y-1,z,3,y-1,z,(x)=>abs(x)===3?B.gold_block:B.quartz_block);if(z%4===0)for(const x of [-3,3]){g.set(x,y,z,B.quartz_pillar);g.set(x,y+1,z,B.sea_lantern);}}
  for(let i=0;i<26;i++){const z=12-i*2.4;cloud(g,(i%2?1:-1)*(7+ran(i)*10),stairY(z)-4-ran(i*3)*4,z,5+ran(i*7)*4,i*11);}
  for(let i=0;i<9;i++)cloud(g,(ran(i*2.1)-.5)*20,-6,10-i*6,6,i*17+3);
  // the gate plateau and its arch
  const Y=stairY(-44),Z=-52;
  g.box(-16,Y-1,Z-12,16,Y-1,-44,(x,y,z)=>(x+z)%2?B.quartz_block:B.smooth_quartz);
  for(let i=0;i<14;i++)cloud(g,(ran(i*4.1)-.5)*40,Y-5,Z-4+(ran(i*9)-.5)*20,7,i*23+5);
  for(const sx of [-1,1]){g.box(sx*8,Y,Z-1,sx*10,Y+17,Z+1,(x,y,z)=>y%6===5?B.gold_block:B.quartz_pillar);g.box(sx*8-1,Y+18,Z-2,sx*10+1,Y+19,Z+2,B.chiseled_quartz_block??B.quartz_block);
    g.box(sx*11,Y,Z,sx*16,Y+11,Z,(x,y)=>y===11||x%2===0?B.gold_block:B.air);}
  for(let x=-10;x<=10;x++){const h=Y+20+floor(4*cos(x/10*PI/2));g.box(x,Y+20,Z-1,x,h,Z+1,(a,y)=>y===h?B.gold_block:B.quartz_block);}
  g.box(0,Y+25,Z,0,Y+29,Z,B.gold_block);g.box(-1,Y+27,Z,1,Y+27,Z,B.gold_block);
  return g;
}
export function peter(k:Kit):Take{
  k.put(heavenSet());
  const Y=stairY(-44),Z=-52;
  const gates=[-1,1].map(sx=>{const h=group(k.root,sx*7.5,Y,Z),b=group(h);
    for(let i=0;i<8;i++)k.brick(b,0xd9a520,[-sx*(.4+i*.95),8,0],[.3,16,.3],.2);
    for(const y of [1,8,15])k.brick(b,0xd9a520,[-sx*3.7,y,0],[7.4,.5,.4],.3);
    k.brick(b,0xfff3cf,[-sx*3.7,11.5,0],[2.2,2.2,.3],.6);return h;});
  const keeper=k.actor({skin:0xf2c8a0,hair:0xf4f4f0,hair2:0xdcdcd4,top:0xf6f1e4,top2:0xd9c98a,tee:0xffffff,bottom:0xf6f1e4,shoes:0xd9a520,socks:0xf6f1e4,eyes:0x5a7a9a},9);
  const book=group(k.root);k.brick(book,0x7a2a1a,[0,0,0],[.9,.14,.66]);k.brick(book,0xfff8e6,[0,.08,0],[.8,.06,.58],.5);k.brick(book,0xffc93c,[0,0,.34],[.9,.16,.04],.6);
  const halo=k.brick(k.root,0xffe27a,[0,0,0],[.8,.08,.8],2);
  const l1=k.lyric(k.root,32,['FOR SOME REASON','I CAN\'T EXPLAIN'],{font:0,fill:0xffffff,edge:0x18244e,glow:.5,depth:.3,fit:10,lead:1.5,accent:{5:0xb3161f}});l1.node.position.set(-3.2,18.2,-29);l1.node.rotation.y=.5;
  const l2=k.lyric(k.root,33,['I KNOW SAINT PETER','WON\'T CALL MY NAME'],{font:0,fill:0xfff3cf,edge:0x0a1030,glow:.6,depth:.3,fit:13,lead:1.5,accent:{2:0xffd35a,3:0xffd35a}});l2.node.position.set(0,Y+10.4,Z+2.7);
  k.stage?.fx.field(PK.PETAL,500,[40,30,70],[1,1,.9],1,.1);
  const c33=cue(33),SHUT=c33[4]-.1;
  const kz=(t:number)=>mix(4,-44,s(152.6,158.6,t)*.5+.5*clamp((t-152.6)/6,0,1));
  const sky={...heaven,fogDensity:.004,rays:.15,light:[2.7,2.4,2] as V3,hemi:1.5};
  const sign=group(k.root,0,Y+10.4,Z+2.3);k.brick(sign,0x18244e,[0,0,0],[14.6,4.6,.3]);k.brick(sign,0xd9a520,[0,0,-.1],[15.2,5.2,.2],.3);for(const x of [-6,6])k.brick(sign,0xd9a520,[x,4,0],[.2,4,.2],.3);
  const lect=group(k.root,-3,Y,Z+5.3);k.brick(lect,0xf6f1e4,[0,.6,0],[.5,1.2,.5]);k.brick(lect,0xd9a520,[0,1.25,0],[1.1,.12,.8],.3);
  const view=track([
    [152.8, 2.4,2.6,9,        0,3,0,            52,0],
    [154.6, -3.4,7.4,-3,      -1,9.5,-14,       50,.02],
    [156.4, 3.6,13.4,-17,     0,18,-40,         50,-.02],
    [157.6, 2,19.6,-30,       0,Y+8,Z,          50,0],
    [159.2, 1.6,Y+3,-36,      -.6,Y+6.5,Z,      52,0],
    [160.7, 2.2,Y+2.3,-38.6,  -.8,Y+5.8,Z,      52,0]],.85);
  return {door:8,look:()=>sky,lens:view,
    play(t){
      const z=kz(t),y=stairY(Math.round(z)),stop=s(158.2,158.8,t),p=stop>.5?POSES.stand(t):POSES.walk(beat(t)/2,.8);
      if(stop>.5){p.armR=[-2.2*s(158.6,159.4,t),0,.2];p.head=[-.4,0,0];}
      k.hasCrown(true);k.hasBroom(false);
      k.hero('king',t,[0,y,z],p,PI,1.15,stop>.5?'surprise':'open',true,.4);
      const no=s(SHUT-.9,SHUT,t),q=POSES.stand(t);q.armL=[-1.1,.3,0];q.armR=[-1.1*(1-no),-.3,0];q.head=[.25*(1-no),.5*no*sin(t*7),0];
      keeper(t,[-3,Y,Z+4.5],q,.3,1.5,'open');
      book.position.set(-3,Y+1.42,Z+5.3);book.rotation.x=0;book.scale.set(1-.45*no,1+no,1);
      halo.position.set(-3,Y+3.35+.05*sin(t*2),Z+4.5);halo.rotation.y=t;
      const c=s(SHUT,SHUT+.9,t),a=(1-c*c*(3-2*c))*1.9;gates.forEach((g,i)=>g.rotation.y=(i?1:-1)*a);
      if(abs(t-SHUT-.9)<.009)k.spark([0,Y+8,Z+.5],t,2,[1,.9,.5],160);
      l1.play(t,157.4);l2.play(t,161);
    }};
}
