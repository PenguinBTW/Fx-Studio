// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {B,Grid,group,round,ran,sin,cos,abs,PI,s,gate,mix,TAU,beat,hit,POSES,type Forge,type V3} from './stage';
import {wheel} from './masonry';

function arch(){
  const g=new Grid('arena bay');
  for(let n=0;n<3;n++){
    const y=10*n;
    g.box(-4,y,-1,3,y+1,1,B.cut_sandstone);
    for(const x of [-4,3]){
      g.box(x,y+1,-1,x,y+9,1,B.calcite);
      g.box(x,y+2,2,x,y+8,2,B.sandstone);
      for(const h of [1,8])g.box(x-1,y+h,1,x+1,y+h,2,B.gold_block);
    }
    for(let x=-3;x<=2;x++){
      const h=round(5.5+Math.sqrt(9-(x+.5)**2));
      g.box(x,y+h,0,x,y+9,1,B.sandstone);
      g.set(x,y+h,2,B.calcite);
    }
    g.box(-4,y+9,-1,3,y+9,2,B.gold_block);
    if(n===1){
      g.box(-2,y+1,2,1,y+8,2,B.red_concrete);
      g.box(-1,y+3,2,0,y+5,2,B.deco_gold);
      g.set(-1,y,2,B.red_wool);g.set(0,y,2,B.red_wool);
    }
  }
  g.box(-4,30,-1,3,31,2,B.calcite);
  g.box(-4,32,0,3,32,1,B.red_terracotta);
  g.box(-1,32,1,-1,39,1,B.dark_oak_fence);
  g.box(0,36,1,4,39,1,B.red_wool);g.set(2,38,1,B.gold_block);
  for(let i=0;i<7;i++)g.box(-4,0,3+2*i,3,7-i,4+2*i,i%2?B.smooth_stone:B.cut_sandstone);
  return g;
}

export function arena(f:Forge){
  const room=group(f.root,0,-6,-40),bay=arch();
  const arc=Array.from({length:34},(_,i)=>{
    const a=(i+.5)*TAU/34;
    const b=group(room,43*sin(a),0,-43*cos(a));b.rotation.y=-a;
    f.put(bay,b);
    f.crowd(b,Array.from({length:16},(_,j)=>{
      const tier=j%4;
      return {p:[(Math.floor(j/4)-1.5)*1.46,3+tier,14-2*tier] as V3,yaw:0,scale:.84+.17*ran(21*i+j)};
    }),i*.124);
    return b;
  });
  const dust=new Grid('sun court');
  for(let x=-45;x<45;x++)for(let z=-45;z<45;z++){
    const r=Math.hypot(x,z);if(r>44)continue;
    const ray=Math.abs(Math.cos(8*Math.atan2(z,x)));
    const laurel=r>11&&r<19&&ray>(r-11)*.11;
    dust.set(x,-1,z,r>21&&r<23||r>9&&r<10||abs(x)===3?B.gold_block:abs(x)<3?B.red_wool:
      laurel?(r<15?B.orange_terracotta:B.cut_sandstone):ran(x*829+z)>.78?B.sandstone:B.sand);
  }
  f.put(dust,room);
  const lintel=new Grid('pediment');
  for(let x=-28;x<=28;x++){
    const height=round((28-abs(x))*.23);
    lintel.box(x,0,-1,x,2+height,2,B.cut_sandstone);
    lintel.box(x,2+height,-1,x,2+height,3,B.gold_block);
    lintel.set(x,3+height,3,B.red_terracotta);
    lintel.set(x,0,3,B.calcite);
    if(x%3===0)lintel.set(x,1,3,B.gold_block);
  }
  const roof=f.put(lintel,room,0,11,-21);
  const sideFlags=[-1,1].map(side=>{
    const cloth=new Grid('imperial silk');
    for(let x=-2;x<=2;x++){
      cloth.box(x,Math.abs(x),0,x,9,0,abs(x)===2?B.gold_block:B.red_wool);
      cloth.set(x,5-abs(x),0,B.letter_gold);
      cloth.set(x,7-abs(x),0,B.letter_gold);
    }
    return f.put(cloth,room,side*16,2,-18);
  });
  const dais=new Grid('chair');
  for(let y=0;y<3;y++)dais.box(y-5,y,-4,5-y,y,5-y,y===1?B.gold_block:B.red_wool);
  dais.box(-2,3,-3,2,9,-2,B.gold_block);dais.box(-1,3,-1,1,8,-1,B.red_wool);
  for(const side of [-1,1]){
    dais.box(side*2,3,-2,side*2,5,1,B.gold_block);
    dais.set(side*2,10,-2,B.sea_lantern);
  }
  const chair=f.put(dais,room,-.5,0,0);
  const crown=group(room);
  const rim=wheel(25,4,B.gold_block,B.deco_gold,12);
  f.put(rim,crown,-.09,-.09,0,.18);
  for(let j=0;j<12;j++){
    const gem=group(crown);gem.rotation.z=j*PI/6;
    f.brick(gem,0xcc2434,[0,4.1,.37],[.83,.98,.51],1.32).rotation.z=PI/4;
    f.brick(gem,0xffeb9a,[0,5.5,.16],[.41,.58,.34],2.42);
  }
  f.spark([0,0,-40],22.45,4);
  return (t:number)=>{
    const unfold=s(15.91,17.3,t);
    room.visible=unfold>0;
    if(!room.visible)return;
    room.position.y=-6-39*(1-s(15.91,16.83,t));
    arc.forEach((b,i)=>{
      const k=s(16.26+.054*Math.min(i,33-i),17.66+.06*Math.min(i,33-i),t);
      b.position.y=-(1-k)*38;b.rotation.x=(1-k)*.67;
      b.visible=k>.064;
    });
    roof.position.y=11.15+41*(1-s(16.73,17.63,t));
    sideFlags.forEach(a=>{
      const k=s(17.56,18.15,t);
      a.scale.y=k;a.position.y=11.15-9*k;a.visible=k>0;
    });
    chair.position.y=-12*(1-gate(18.42,20.51,22,23.26,t));
    crown.position.set(0,11.2+.25*sin(6*t)*(1-s(23,24,t)),-.5);
    crown.rotation.z=t*.87+4.71*s(23,25.66,t);crown.rotation.x=-.16*(1-s(23,25,t));
    crown.scale.setScalar((.51+.49*s(22.12,23.29,t))*(1+.06*hit(t)));
    const hop=s(17.46,19.94,t),depart=s(22,24.94,t);
    const y=room.position.y+Math.max(0,3+chair.position.y)+4*sin(PI*hop)+6.5*depart+3*s(22,22.52,t);
    if(t>17.27&&t<25.94){
      f.actor(t,[0,y,mix(-47,-37.53,hop)],hop<1?POSES.leap(hop):depart>0?POSES.fly(t):POSES.dance(beat(t)*.5),
        -.1+.36*cos(t*3),1.36,'smile',hop===1&&depart===0);
      f.timer(t,1.68,y+2,-38.29,1.24);
    }
  };
}
