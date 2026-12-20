// 41.3-55.3 | "I used to roll the dice / feel the fear in my enemy's eyes / listened as the crowd would sing /
// now the old king is dead, long live the king". War room, then out over the square.
import {B,Grid,POSES,PK,Kit,group,track,candle,dusk,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,PI,cue,type Take,type V3} from './kit';
import {town} from './sets';

export function dice(k:Kit):Take{
  const g=new Grid('war room');
  const wall=(x:number,y:number,z:number)=>ran(x*3.1+y*7.7+z*1.3)>.8?B.cracked_stone_bricks:ran(x+y*5+z*9)>.85?B.polished_andesite:B.stone_bricks;
  g.box(-9,-1,-13,9,-1,9,(x,y,z)=>(x+z)%2?B.polished_deepslate:B.polished_andesite);
  g.box(-2,-1,-18,2,-1,9,B.red_wool);
  for(let z=-13;z<=9;z++)for(let y=0;y<=11;y++)for(const x of [-9,9]){
    g.set(x,y,z,(z+14)%6===1&&y>2&&y<8?B.orange_stained_glass:(z+14)%6===4?B.stone_bricks_wall??B.stone_bricks:wall(x,y,z));
    if((z+14)%6===4&&y<=8)g.set(x-Math.sign(x),y,z,y===8?B.chiseled_stone_bricks:B.polished_deepslate);
  }
  for(let x=-9;x<=9;x++)for(let y=0;y<=11;y++){g.set(x,y,9,wall(x,y,9));if(!(abs(x)<=4&&y<=7-floor(abs(x)*abs(x)/8)))g.set(x,y,-13,wall(x,y,-13));}
  g.box(-9,12,-13,9,12,9,B.dark_oak_planks);for(let z=-12;z<=8;z+=4)g.box(-8,11,z,8,11,z,B.dark_oak_log);
  for(const x of [-7,7])for(let z=-10;z<=6;z+=6){for(let y=9;y>=4;y--)g.set(x,y,z+1,y===9?B.gold_block:y%2?B.red_wool:B.red_concrete);g.set(x,0,z-2,B.polished_blackstone);g.set(x,1,z-2,B.campfire);}
  // chandeliers
  for(const z of [-6,2]){g.box(0,9,z,0,10,z,B.chain);g.box(-2,8,z,2,8,z,B.dark_oak_fence);g.box(0,8,z-2,0,8,z+2,B.dark_oak_fence);for(const [a,b] of [[-2,0],[2,0],[0,-2],[0,2]])g.set(a,9,z+b,B.candle);}
  // the war table: a map of the world
  g.box(-4,0,-4,4,0,3,(x,y,z)=>abs(x)===4||z===-4||z===3?B.dark_oak_planks:
    (sin(x*1.3+z*.7)+cos(z*1.1-x*.4)>.2)?(ran(x*7+z)>.7?B.moss_block:B.grass):ran(x+z*3)>.85?B.sand:B.blue_concrete);
  // balcony beyond the arch
  g.box(-6,-1,-19,6,-1,-14,(x,y,z)=>(x+z)%2?B.stone_bricks:B.polished_andesite);
  for(let x=-6;x<=6;x++)if(abs(x)>2||true)g.set(x,0,-19,x%2?B.stone_bricks_wall:B.stone_bricks);
  for(const x of [-6,6])for(let z=-18;z<=-14;z++)g.set(x,0,z,B.stone_bricks_wall);
  k.put(g);
  // little armies on the map
  const tbl=group(k.root,0,1,0);
  for(let i=0;i<26;i++){const mine=i<13,x=(ran(i*3.1)-.5)*5.6,z=mine?1.6-ran(i)*1.6:-2.6+ran(i)*1.4;
    k.brick(tbl,mine?0xc8202c:0x2a4fb8,[x,.16,z],[.2,.32,.2]);k.brick(tbl,mine?0xffd35a:0xd8e2f0,[x,.4,z],[.14,.16,.14],.6);}
  for(const [x,z,c] of [[-2,1.9,0xc8202c],[2.2,1.6,0xc8202c],[-1.6,-2.9,0x2a4fb8],[2,-3,0x2a4fb8]]){k.brick(tbl,0xb9b2a4,[x,.3,z],[.5,.6,.5]);k.brick(tbl,c,[x,.85,z],[.08,.6,.08]);k.brick(tbl,c,[x+.18,1,z],[.3,.22,.04]);}
  const lamp=k.light(k.root,0xffa050,[0,5,-1],90,22);
  // the square below, at dusk
  const sq=group(k.root,0,-11,-22);k.put(town(-80,-2,11,1),sq);
  const at=[];
  for(let z=-52;z<=-3;z+=1.05)for(let x=-3.2;x<=3.2;x+=1.05)if(ran(x*5.3+z*1.7)>.22)at.push({p:[x+.3*ran(z+x),0,z+.3*ran(x*z)] as V3,yaw:(ran(x+z*9)-.5)*.5,scale:.85+.2*ran(x*3+z)});
  k.crowd(sq,at,(t,i)=>i%3===0?POSES.cheer(t+i*.31,1):i%3===1?POSES.dance(beat(t)/2+i*.17):POSES.wave(t+i));
  for(let i=0;i<14;i++)k.light(sq,0xff8a3a,[(i%2?3.6:-3.6),3,-4-i*3.6],14,10);
  // banner the crowd raises
  const ban=group(sq,0,5.4,-16);ban.rotation.x=-.5;
  k.brick(ban,0xf3ead6,[0,1.3,-.2],[7.6,4.6,.14]);k.brick(ban,0xb3161f,[0,3.7,-.16],[7.9,.3,.2]);k.brick(ban,0xb3161f,[0,-1.1,-.16],[7.9,.3,.2]);
  for(const x of [-3.9,3.9])k.brick(ban,0x5b3e22,[x,-1.5,-.2],[.2,10,.2]);
  const l4=k.lyric(ban,7,['NOW THE OLD KING','IS DEAD','LONG LIVE','THE KING'],{font:3,fill:0x1b1512,edge:0x1b1512,glow:.0,depth:.06,fit:6.2,lead:1.5,accent:{7:0xb3161f,8:0xb3161f,9:0xb3161f,10:0xb3161f}});
  l4.node.position.set(0,-.55,0);
  const enemy=k.actor({top:0x1d3f9c,top2:0x122a6e,tee:0xd8e2f0,bottom:0x20242e,hair:0x14110f,skin:0xd9a074,eyes:0x402010},9);
  const l1=k.lyric(k.root,4,['I USED TO','ROLL THE DICE'],{font:0,fill:0xffe2a0,edge:0x5a2a06,glow:.6,fit:6.6,accent:{3:0xffffff,5:0xffffff}});
  l1.node.position.set(0,2.55,-4.4);
  const l2=k.lyric(k.root,5,['FEEL THE FEAR','IN MY ENEMY\'S EYES'],{font:2,fill:0xffe9c8,edge:0x4a0a10,glow:.6,fit:3.7,accent:{2:0xff5a4a,6:0xff5a4a}});
  l2.node.position.set(0,2.5,-6.4);
  const l3=k.lyric(k.root,6,['LISTENED AS','THE CROWD','WOULD SING'],{font:0,fill:0xffe9b8,edge:0x4a2408,glow:.8,fit:6,lead:1.45});
  l3.node.position.set(0,-4.6,-33);
  const d1=k.die(k.root),d2=k.die(k.root,0xfff6e6,0x14110f);d1.scale.setScalar(.6);d2.scale.setScalar(.6);
  const t0=cue(4)[3]-.15;
  const view=track([
    [41.2, 1.6,2.4,7.2,     0,2.0,0,       46,0],
    [42.6, 2.0,2.6,6.0,     0,2.0,-1,      44,0],
    [44.0, 1.1,2.3,3.4,     0,2.0,-2.2,    44,.02],
    [45.3, .5,2.3,1.2,      0,2.3,-6,      44,0],
    [47.2, .2,2.2,-1.5,     0,2.3,-6,      36,0],
    [49.15, .1,2.3,-2.4,    0,2.3,-7,      40,0],
    [50.2, 0,3.6,-15,       0,-3,-34,      56,0],
    [51.4, 0,-.6,-25.5,     0,-3.6,-34,    50,0],
    [52.9, 0,-2.6,-29.5,    0,-4.6,-37.5,  46,0],
    [55.4, 0,-3.2,-31.5,    0,-4.4,-37.6,  40,0]],.7);
  return {door:0,look:t=>lerpLook(candle,dusk,s(48.6,50.2,t)),lens:view,
    play(t){
      const th=s(t0-.5,t0,t)*(1-s(t0,t0+.4,t)),p=POSES.stand(t);
      p.armR=[-.4-1.6*th-.7*s(t0,t0+.3,t)*(1-s(t0+.6,t0+1.4,t)),0,.1];p.body=[.1+.2*s(t0,t0+.3,t),0,0];p.head=[.05,0,0];
      k.hasCrown(true);k.hasBroom(false);
      k.hero('king',t,[0,0,4.6],p,PI,1,'smile',true,.2);
      const e=POSES.stand(t),fear=s(45,45.8,t);e.body=[-.16*fear,0,0];e.head=[.1-.25*fear,0,0];e.armR=[-.3-.9*fear,0,.3*fear];e.armL=[-.3-.9*fear,0,.3*fear];
      enemy(t,[0,0,-5.6-.5*fear],e,0,1,fear>.3?'surprise':'open');
      [d1,d2].forEach((d,i)=>{
        const u=clamp((t-t0-i*.07)/1.5),e=1-(1-u)**2,q=(1-u)**2;
        d.visible=t>t0-.6;
        if(u<=0){d.position.set(-.55+i*.3,1.55+1.6*th,4.1-.5*th);d.rotation.set(t*3,t*2,0);return;}
        d.position.set(mix(-.5,i?.9:-.7,e),1.3+abs(sin(u*PI*2.5))*q*2.2,mix(3.6,-1.2+i*.5,e));
        d.rotation.set(q*(9+i*4),q*(7-i*3)+i*.3,q*5);
        if(i===0&&abs(u-.4)<.02)k.stage?.fx.burst([d.position.x,1.1,d.position.z],t,14,PK.DUST,{speed:1.2,life:.5,size:.1,col:[1,.9,.7],gain:1});
      });
      l1.play(t,45.3);l2.play(t,49.7);l3.play(t,52.35);l4.play(t,60);
      ban.position.y=mix(-1,5.4,s(51.4,52.5,t))+.12*sin(t*5);
      lamp.intensity=80+25*sin(t*9)*sin(t*5.3)+30*hit(t);
    }};
}
