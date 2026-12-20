// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import {tree} from '../../engine/voxel/gen/trees';
import {lerpPose} from '../../engine/voxel/core/rig';
import {plant} from '../../engine/voxel/core/performance';
import {Grid,B,group,crane,PK,sin,cos,ran,s,mix,abs,round,floor,gate,dark,sunset,lerpLook,POSES,curve,
  type Forge,type V3,type Take} from './stage';
import {islet,palace} from './masonry';

export function head(){
  const g=new Grid('lantern wyrm');
  for(let z=-8;z<=13;z++){
    const w=z>=7?5:z>=4?7:8,b=z>=7?-1:6;
    for(let x=-w;x<=w;x++)for(let y=-6;y<=b;y++){
      if(y<-4&&abs(x)>=w-1||abs(x)===w&&y===b)continue;
      if(z>3&&y>=-4&&y<-2)continue;
      const c=y<=-5?B.cut_sandstone:y===-2?B.gold_block:y===b?B.prismarine_bricks:
        abs(x)+y>8?B.dark_prismarine:B.oxidized_copper;
      g.set(x,y,z,c);
    }
    if(z>4)g.box(-4,-5,z,4,-5,z,B.red_wool);
  }
  for(const sign of [-1,1]){
    for(let i=0;i<7;i++){
      const x=sign*(2+i);
      g.box(x,1,5,x,3,7,B.blackstone);
      g.box(x,round(1+i*.51)+1,7,x,round(1+i*.51)+2,8,B.gold_block);
      if(i>0&&i<5)g.box(x,1,8,x,1+floor(i*.47),8,i===2?B.black_concrete:B.letter_gold);
      if(i===3)g.set(x,2,8,B.sea_lantern);
      if(i%2===0)g.box(sign*5,-3,6+i,sign*5,-2,6+i,B.calcite);
      g.box(sign*(8+floor(i*.5)),i-4,2-i,sign*(9+i),i-3,3-i,i%2?B.orange_wool:B.red_wool);
    }
    for(let j=0;j<=13;j++){
      const x=sign*(5+round(j*.57)),z=-3-round(1.18*j);
      g.box(x-1,5+j,z-1,x+1,6+j,z+1,j%4?B.gold_block:B.cut_copper);
      if(j===5||j===8)g.box(x,6+j,z,x,11+j,z+1,B.gold_block);
      if(j>7)g.set(x,6+j,z+1,B.letter_gold);
    }
    g.box(sign*4,-5,11,sign*4,-2,11,B.calcite);
    g.box(sign*3,-1,12,sign*4,0,13,B.dark_prismarine);
    g.set(sign*3,0,13,B.black_concrete);
    for(let i=0;i<8;i++){
      const x=sign*(8+i),y=6+floor(i*.71);
      g.box(x,y,-3-i,x,y+1,-1-i,i%3===0?B.gold_block:B.red_wool);
      g.box(sign*8,-5+i,-10,x,2+i,-8,i%3===0?B.gold_block:B.red_wool);
    }
  }
  g.box(-3,5,-4,3,6,3,B.red_concrete);g.box(-2,6,-2,2,6,2,B.gold_block);
  g.box(-1,1,6,1,4,7,B.gold_block);g.set(0,3,8,B.letter_red);
  return g;
}

export function vertebra(){
  const g=new Grid('ceramic roof scale');
  for(let i=-7;i<=7;i++){
    const top=round(5-.58*abs(i)+.83*Math.max(0,abs(i)-5)**2);
    g.box(i,top-1,-3,i,top,3,B.dark_prismarine);
    g.box(i,top,-3,i,top,2,B.prismarine_bricks);
    g.set(i,top,3,B.gold_block);
    if(abs(i)<6){
      const b=-4+floor(abs(i)**2*.17);
      g.box(i,b,-3,i,top-2,3,abs(i)===5?B.red_wool:B.oxidized_copper);
      g.box(i,b,-3,i,b,3,B.cut_sandstone);
      if(abs(i)===5)g.box(i,0,-2,i,0,1,B.window_warm2);
    }
  }
  for(let j=0;j<5;j++)g.box(-1,6+j,-1-j,1,6+j,1-j,j===4?B.letter_gold:B.red_wool);
  for(const side of [-1,1])g.set(7*side,3,0,B.shroomlight);
  return g;
}
function torii(){
  const g=new Grid('temple gate');
  for(const side of [-1,1]){
    g.box(side*10-1,0,-1,side*10+1,20,1,B.red_concrete);
    for(const y of [0,2,14,18])g.box(side*10-2,y,-2,side*10+2,y+1,2,y<3?B.dark_iron:B.gold_block);
    g.box(side*14,12,0,side*14,19,0,B.chain);
    g.box(side*14-1,11,-1,side*14+1,14,1,B.shroomlight);
    g.set(side*14,10,0,B.red_wool);
  }
  g.box(-14,15,0,14,16,1,B.red_concrete);
  for(let x=-17;x<=17;x++){
    const h=20+round(Math.max(0,abs(x)-10)**2*.046);
    g.box(x,h-1,-2,x,h+1,2,B.red_concrete);g.box(x,h+2,-2,x,h+2,2,B.dark_prismarine);
  }
  g.box(-2,15,1,2,20,2,B.deco_gold);g.box(-1,16,3,1,19,3,B.dark_iron);
  return g;
}

export function flight(f:Forge):Take{
  const stage=group(f.root);
  const isles=[islet(15),islet(14,83)];
  for(const [i,g] of isles.entries())for(let j=0;j<5;j++)
    tree(g,'cherry',round(11*sin(j*1.256)),0,round(11*cos(j*1.256)),{size:.88+i*.27,seed:i+j*15});
  const spires=[palace(4),palace(2),palace(5)],greatGate=torii();
  const clouds=Array.from({length:26},(_,i)=>{
    const a=i*2.4,r=130+ran(i*57)*92;
    const isle=group(stage,sin(a)*r,0,cos(a)*r-50,.73+ran(i)*1.58);
    f.put(isles[i%2],isle);f.put(spires[i%3],isle);return isle;
  });
  const path=Array.from({length:6},(_,i)=>f.put(greatGate,stage,0,-9,-13-i*16,.79+i*.083));
  const sky=group(f.root);
  const petals=Array.from({length:108},(_,i)=>{
    const a=group(sky,ran(i*6)*241-117,0,ran(i+156)*132-156,.91+ran(i)*.66);
    f.brick(a,0xef2512,[0,0,0],[1.5,2.1,1.5],1.46);
    f.brick(a,0xffbb4a,[0,0,0],[1.58,1.12,1.58],3.15);
    f.brick(a,0x38131d,[0,1.12,0],[1.13,.31,1.13]);return a;
  });
  const dragon=group(f.root);
  f.put(head(),dragon,-.5,0,-.5);
  const whiskers=Array.from({length:2},()=>Array.from({length:42},(_,j)=>
    f.brick(dragon,j===41?0xff5916:0xffcf3a,[0,0,0],[.42,.4,1],j%4?1.65:2.04)));
  const last=new T.Vector3(),at=new T.Vector3(),dir=new T.Vector3(),axis=new T.Vector3(0,0,1);
  const scales=vertebra(),chain=Array.from({length:24},(_,i)=>{
    const a=group(f.root),b=group(a),base=group(a);
    f.put(scales,b,-.5,-.5,-.5);
    f.put(i%3?spires[1]:spires[0],base,0,-13,-1,.53);
    f.put(isles[i%2],base,0,-13,-1,.53);
    return {a,b,base};
  });
  const yTrack=curve([[38.53,-19],[39.75,0],[41.04,2.52],[42.76,7],[43.72,9],[44.87,7],[46,7],[51.84,7]]);
  const camera=crane([
    [38.53,0,-15,0,12,.15,.87,54,.66],[39.7,0,2.42,0,9,.16,.056,51,.073],
    [40.91,0,4.4,0,16,-.23,-.032,54,-.061],[42.37,0,7.5,0,36,-.34,.14,54,-.138],
    [43.47,0,8,0,54,.2,.49,55,.026],[44.64,0,6.1,0,45,.44,.12,56,.14],
    [45.51,0,7,4,33,.11,.064,48,.021],[46.35,0,4,1,42,.265,-.016,53,-.043],
    [47.76,0,5,-16,72,.89,.209,57,-.095],[48.76,1,3,-28,94,1.17,.12,51,.017],
    [49.73,0,4,-11,66,.79,.26,54,.193],[50.66,0,6,4,37,.144,.159,49,.064],
    [51.84,0,9,1,15,.018,.37,49,-1.45]]);
  const ember={...sunset,fogDensity:.0038,cloudCover:.46,moon:0,ground:[.37,.143,.24] as V3};
  f.stage?.fx.field(PK.PETAL,2380,[158,98,154],[1,.303,.118],1.98,.39);
  for(let i=0;i<8;i++)f.spark([i%2?-10:10,4,-i*8-6],43.12+i*.31,4);
  return {look:t=>lerpLook(ember,{...dark,fogDensity:.0031,horizon:[.84,.19,.108],stars:1.36,moonDir:[.21,.235,-.93],
    light:[3.45,1.98,1.29],moonSize:.095},gate(40.42,42.11,46.6,50,t)),lens:camera,
    play(t){
      const join=s(42.32,44.87,t),y=yTrack(t)[0],w=sin(t*3.32)*1.39*join,ride=gate(43.27,44.87,50.87,51.62,t);
      clouds.forEach((a,i)=>{a.position.y=-58+ran(i+14)*64-21*sin(.64*t+i);a.rotation.y=.014*t+i*.59;});
      petals.forEach((a,i)=>{a.position.y=-34+77*ran(i)+8.4*(t-44);a.rotation.y=t+i;});
      path.forEach((a,i)=>{a.position.y=-9-70*s(40.97+i*.241,43.36+i*.21,t);});
      dragon.position.y=w-55*(1-join);dragon.rotation.z=.052*sin(4*t)*(1-ride);
      dragon.rotation.y=.13*sin(t*2.42);
      whiskers.forEach((strand,n)=>{
        const side=n?1:-1;
        last.set(side*3.45,-1.3,13.42);
        strand.forEach((a,j)=>{
          const u=(j+1)/42;
          at.set(side*(3.45+20*u),-1.3+u*(2+4.5*sin(t*4+10*u)),13.42+10*sin(u*4));
          a.position.lerpVectors(last,at,.5);a.scale.z=last.distanceTo(at)+.19;
          a.quaternion.setFromUnitVectors(axis,dir.subVectors(at,last).normalize());
          last.copy(at);
        });
      });
      chain.forEach(({a,b,base},i)=>{
        const k=s(42.31+.126*i,44.57+.134*i,t),v=i/24,theta=i*.44-t*2.54;
        const r=1.08-.53*v*v;
        a.position.set(mix((i%2?1:-1)*(19+i*2.32),18*(.17+v)*sin(theta),k),
          mix(7+19*sin(i*21+t),w+16*v*sin(theta+.67)+7*v,k),mix(-i*10-17,-11-i*5.91,k));
        a.rotation.set(.24*k*cos(theta),-.38*k*cos(theta),sin(theta)*.19*k+(1-k)*.039);
        a.scale.setScalar(r);base.visible=k<1;base.scale.setScalar(1-k);
        b.visible=k>0;b.scale.setScalar(k);b.rotation.x=-(1-k)*.87;
      });
      const takeoff=s(50.84,51.84,t);
      const pose=lerpPose(POSES.fly(t),plant(POSES.land(.62+.22*sin(t*7))),ride);
      f.actor(t,[0,y+w+takeoff*3,0],pose,.19*sin(t*5),1.91+.93*ride,'smile',ride===1);
      f.timer(t,-2.89,y+w+3.3,.9,2.18);
    }};
}
