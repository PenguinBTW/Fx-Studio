// 69.3-77.3 | "I hear Jerusalem bells a-ringing / Roman cavalry choirs are singing". Belfry over the golden city, dive to the bridge.
import {B,Grid,POSES,PK,Kit,group,track,golden,noon,night,ember,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';
import {town} from './sets';

export function belfry(h:number,seed=1){
  const g=new Grid('belfry'+h+seed),st=(x:number,y:number,z:number)=>ran(x*3.1+y*7.7+z*1.3+seed)>.8?B.smooth_sandstone:ran(x+y*5+z*9)>.86?B.cut_sandstone:B.sandstone;
  g.box(-4,-h,-4,4,-1,4,(x,y,z)=>abs(x)<4&&abs(z)<4?B.air:(y%9===4&&(x===0||z===0))?B.window_warm:(abs(x)===4&&abs(z)===4)?B.chiseled_sandstone:st(x,y,z));
  g.box(-5,-1,-5,5,-1,5,B.smooth_sandstone);
  for(const x of [-4,4])for(const z of [-4,4]){g.box(x,0,z,x,7,z,B.quartz_pillar);}
  for(let i=-4;i<=4;i++)for(const [x,z] of [[i,-4],[i,4],[-4,i],[4,i]]){if(abs(i)<4)g.set(x,0,z,B.sandstone_wall);g.set(x,8,z,B.chiseled_sandstone);if(abs(i)===3)g.set(x,7,z,B.cut_sandstone);}
  g.box(-1,7,0,1,7,0,B.dark_oak_log);g.box(-4,8,0,4,8,0,B.dark_oak_log);
  for(let i=0;i<=5;i++)g.box(-5+i,9+i,-5+i,5-i,9+i,5-i,(x,y,z)=>i===5?B.gold_block:(x+z+i)%2?B.red_terracotta:B.orange_terracotta);
  g.box(0,15,0,0,18,0,B.gold_block);g.set(1,17,0,B.gold_block);g.set(-1,17,0,B.gold_block);
  return g;
}
export function bell(k:Kit,parent:Root,size=1){
  const pivot=group(parent),b=group(pivot,0,0,0,size);
  const rows:[number,number,number][]=[[-.4,1.2,.5],[-.95,2.2,.7],[-1.7,2.8,.9],[-2.6,3.2,.9],[-3.4,3.6,.8],[-4.0,4.4,.5]];
  for(const [y,w,h] of rows)k.brick(b,0xf2b21c,[0,y,0],[w,h,w],.9);
  k.brick(b,0xffe27a,[0,-4.25,0],[4.7,.25,4.7],1);k.brick(b,0x8a5a12,[0,-2.4,0],[.35,3.4,.35]);
  const clap=group(b,0,-1.6,0);k.brick(clap,0x4a3a2a,[0,-2.6,0],[.8,.8,.8]);
  k.brick(pivot,0x5b3e22,[0,.15,0],[.5,.5,7*size]);
  return {pivot,clap};
}
export function horse(k:Kit,parent:Root,c=0x6b4226,cloth=0xb3161f){
  const r=group(parent),g=group(r,0,0,0,1/16),dark=0x2a1a10;
  k.brick(g,c,[0,17,0],[9,9,22]);k.brick(g,cloth,[0,19.5,0],[9.6,5,10]);k.brick(g,0xffc93c,[0,17.2,0],[9.8,.9,10.4],.8);
  const neck=group(g,0,20,10);neck.rotation.x=.5;k.brick(neck,c,[0,5,0],[5,13,6]);k.brick(neck,dark,[0,6,-3.3],[1.6,12,1.4]);
  const head=group(neck,0,11,1);head.rotation.x=.9;k.brick(head,c,[0,0,4],[5.4,5.4,11]);k.brick(head,dark,[0,3.4,-.5],[1,2,1.4]);k.brick(head,0xffc93c,[0,0,5],[5.8,1,1],.8);
  k.brick(g,dark,[0,17,-13],[2,9,3]).rotation.x=.5;
  const legs=[[-3,8],[3,8],[-3,-8],[3,-8]].map(([x,z])=>{const l=group(g,x,13,z);k.brick(l,c,[0,-6,0],[3,12,3]);k.brick(l,dark,[0,-11.5,0],[3.2,1.6,3.2]);return l;});
  return {root:r,body:g,gallop:(ph:number)=>{legs.forEach((l,i)=>l.rotation.x=.75*sin(ph*PI*2+(i<2?0:PI*.8)+(i%2?.5:0)));g.position.y=1.6*abs(sin(ph*PI*2));g.rotation.x=.06*sin(ph*PI*2);neck.rotation.x=.5+.12*sin(ph*PI*2+1);}};
}
function city(k:Kit,dt:number,dark:boolean):Take{
  k.put(belfry(46,1));
  const big=bell(k,k.root,1.25);big.pivot.position.set(0,7,0);
  const others:{pivot:Root,ph:number}[]=[];
  const spots:V3[]=[[-34,-9,-36],[30,-4,-52],[-70,-14,-80],[66,-12,-30],[10,-16,-110],[-22,-20,22],[44,-22,34],[-96,-8,-20],[104,-10,-96]];
  spots.forEach((p,i)=>{const n=group(k.root,...p);k.put(belfry(46,1),n);const b=bell(k,n,1.1);b.pivot.position.set(0,7,0);others.push({pivot:b.pivot,ph:i*.37});});
  // the city: parallel streets, a river, the bridge
  const city=group(k.root,0,-44,0),tg=town(-70,56,3,1);
  for(let i=-3;i<=3;i++)k.put(tg,city,i*33+(i%2?0:4),0,i%2?-10:4);
  const land=new Grid('land');
  land.box(-150,-3,-130,150,-2,64,(x,y,z)=>ran(x*3+z*7)>.7?B.cobblestone:B.stone_bricks);
  land.box(-150,-3,90,150,-1,112,(x,y,z)=>y===-1?(ran(x*3+z)>.4?B.grass:B.moss_block):B.dirt);
  for(let z=92;z<=97;z++)land.box(-18,z-92,z,18,z-92,z,B.smooth_sandstone);
  // bridge deck, parapets, piers and arches
  land.box(-60,3,74,60,4,80,(x,y,z)=>y===4?((x+z)%2?B.stone_bricks:B.polished_andesite):B.stone_bricks);
  for(let x=-60;x<=60;x++){for(const z of [74,80]){if(z===74||x%6===0)land.set(x,5,z,x%4===0?B.stone_bricks:B.stone_bricks_wall);if(x%12===0){land.set(x,6,z,B.stone_bricks_wall);land.set(x,7,z,B.lantern);}}
    const a=abs(((x+66)%12)-6),top=3-floor((6-a)*(6-a)/9);for(let y=-3;y<=2;y++)if(y>top||a>=5)land.box(x,y,74,x,y,80,B.stone_bricks);}
  k.put(land,city);
  const water=k.brick(city,0x2f8fd0,[0,-1.2,77],[320,.2,34],0,.82);
  const riders:{h:ReturnType<typeof horse>,x0:number,z:number}[]=[];
  for(let i=0;i<9;i++){const h=horse(k,city,[0x6b4226,0x2a1a10,0xe9e2d2,0x8a5a36][i%4],i%3?0xb3161f:0xf2ead6);h.root.rotation.y=PI/2;h.root.scale.setScalar(1.5);riders.push({h,x0:-78+i*8.5-(i%2)*1.5,z:dark?75:76.0+(i%2)*2.4});}
  const RX=(r:{x0:number},t:number)=>r.x0+(t-dt-70)*7.2;
  k.crowd(city,riders.map(r=>({p:[0,0,0] as V3,yaw:PI/2,scale:1})),(t,i)=>POSES.ride(t+i),[0xb3161f,0xd9a520,0xb3161f],(t,i)=>({p:[RX(riders[i],t),6.15+.15*abs(sin((beat(t)+i*.21)*PI*2)),riders[i].z],yaw:PI/2,scale:1.5}));
  const choir:{p:V3,yaw:number,scale:number}[]=[];
  for(let row=0;row<5;row++)for(let x=-15;x<=15;x+=1.25)if(abs(x)>1.5)choir.push({p:[x,row+1,92.5+row],yaw:0,scale:.95});
  k.crowd(city,choir,(t,i)=>{const p=POSES.stand(t+i);p.head=[-.25-.1*sin(beat(t)*PI+i),0,0];p.armR=[-1.1,0,.5+.2*sin(beat(t)*PI)];p.armL=[-1.1,0,.5+.2*sin(beat(t)*PI)];p.body=[0,0,.08*sin(beat(t)*PI/2+i%2*PI)];return p;},[0xf6f1e4,0xf6f1e4,0xe9d9b0,0xffffff]);
  const l1=k.lyric(k.root,dark?28:12,['I HEAR','JERUSALEM BELLS','A-RINGING'],{font:0,fill:0xfff3cf,edge:0x5a1408,glow:.9,depth:.5,fit:20,lead:1.45,accent:{2:0xffd35a,3:0xffd35a}});l1.node.position.set(0,13.3,2.5);
  const l2=k.lyric(city,dark?29:13,['ROMAN CAVALRY','CHOIRS ARE SINGING'],{font:0,fill:0xfff3cf,edge:0x6a1a10,glow:.8,depth:.4,fit:26,lead:1.5,accent:{0:0xff6a4a,1:0xff6a4a}});l2.node.position.set(0,10.5,74);if(dark){l2.node.position.set(4,16.3,77.2);l2.node.rotation.y=PI/2;l2.node.scale.multiplyScalar(.9);}
  k.stage?.fx.field(PK.PETAL,700,[60,40,60],[1,.9,.6],1,.12);
  const K=(a:number[][])=>a.map(q=>[q[0]+dt,...q.slice(1)]);
  const view=track(K(dark?[
    [69.2, 3,3.2,9,         0,5.2,0,       48,0],
    [70.4, 6,6.6,19,        0,11,-6,       54,.02],
    [72.9, 2,10,26,         0,13,-22,      54,0],
    [73.6, 60,-29,78.4,     0,-35,77.2,    58,0],
    [74.4, 41,-36.4,77.9,   0,-36.6,77.2,  52,-.02],
    [75.6, 38.5,-37.3,77.4, 0,-37,77.2,    46,0],
    [77.4, 37,-37.5,77.2,   0,-37,77.2,    42,0]]:[
    [69.2, 3,3.2,9,         0,5.2,0,       48,0],
    [70.4, 6,6.6,19,        0,11,-6,       54,.02],
    [72.9, 2,10,26,         0,13,-22,      54,0],
    [73.6, 0,8,44,          0,-10,30,      60,0],
    [74.3, 5,-31,106,       0,-36,77,      52,-.02],
    [75.8, -3,-33.5,103,    0,-35.5,77,    46,0],
    [77.4, 0,-35,100.5,     0,-35.5,77,    42,0]]),.8);
  const sky=dark?{...lerpLook(night,ember,.8),fogDensity:.0034}:{...lerpLook(noon,golden,.4),fogDensity:.0022};
  const fires=dark?Array.from({length:70},(_,i)=>{const f=group(k.root,(ran(i*3.3)-.5)*220,-33+ran(i*5.1)*7,-110+ran(i*7.7)*170);for(let j=0;j<3;j++)k.brick(f,[0xff5a1a,0xff8a1a,0xffc23a][j],[(ran(i+j)-.5),j*1.5,(ran(i*2+j)-.5)],[2.6-j*.7,2-j*.3,2.6-j*.7],2.2);return f;}):[];
  if(dark)for(let i=0;i<6;i++)k.light(k.root,0xff6a20,[(i-2.5)*18,-30,76],300,60);
  return {door:6,look:()=>sky,lens:view,
    play(t){
      const a=.55*sin(beat(t)*PI/1);big.pivot.rotation.x=a;big.clap.rotation.x=-a*1.4;
      for(const o of others)o.pivot.rotation.x=.5*sin(beat(t)*PI+o.ph*7);
      riders.forEach((r,i)=>{r.h.root.position.set(RX(r,t),4.5,r.z);r.h.gallop(beat(t)/1+i*.21);});
      l1.play(t,73.6+dt);l2.play(t,78+dt);fires.forEach((f,i)=>{f.scale.set(1,1+.35*sin(t*9+i*2.1),1);});
      if(dark){const p=POSES.stand(t);p.armR=[-1.2*s(75,76,t-dt),0,.2];p.body=[-.12*s(75,76.4,t-dt),0,0];p.head=[0,-.9*s(74.6,75.4,t-dt),0];k.hasCrown(true);k.hasBroom(false);k.hero('king',t,[33+1.6*s(75.2,77,t-dt),-39,77.3],p,PI/2,1.2,'surprise',true,.5);}
      if(beat(t)%2<.08&&t-dt<73.5)k.spark([0,2,0],t,.8,[1,.8,.3],40);
    }};
}

export const bells=(k:Kit)=>city(k,0,false),bells2=(k:Kit)=>city(k,70.2,true);
