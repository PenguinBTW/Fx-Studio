// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {B} from '../../engine/voxel/core/blocks';
import {tree} from '../../engine/voxel/gen/trees';
import {house} from '../../engine/voxel/gen/buildings';
import {Grid,Set,daisy,node,box,wire,mint,rose,gold,ivory,s,sin,cos,abs,hit,rng,PI,type V3} from './studio';
import {cast,flowerToHair,pixelHeart} from './cast';
import {manuscript} from './manuscript';

function orchard(g:Grid){
  const r=rng(5794);
  const blooms=[B.oxeye_daisy,B.tulip_red,B.cornflower,B.short_grass,B.allium,B.wildflowers,B.tulip_pink,B.dandelion];
  for(let z=-19;z<=19;z++)for(let x=-26;x<=26;x++){
    const dx=x+.5,dz=z+.5;
    const a=dx*cos(.285)-dz*sin(.285),b=dx*sin(.285)+dz*cos(.285);
    const radius=Math.hypot(a/24.829,b/16.97);
    if(radius>1)continue;
    const water=abs(dx-1.642*sin(dz*.293))<3.13+.55*cos(dz*.72);
    const h=Math.max(-1,Math.round(.16*abs(dx)+.104*abs(dz)-1.62+.68*sin(dx*.74)*sin(dz*.38)));
    g.box(x,-5,z,x,water?-3:h-1,z,B.dirt);
    g.set(x,-5,z,B.polished_blackstone_bricks);
    if(water){
      g.set(x,-3,z,B.prismarine);
      g.set(x,-2,z,B.water);
      if(r()<.14&&abs(z)>2)g.set(x,-1,z,B.lily_pad);
    }else{
      const path=abs(dz+1.45*sin(dx*.41))<1.34;
      const grain=dx>8&&dz>2&&dz<12;
      g.set(x,h,z,path?(r()>.46?B.path:B.gravel):grain?B.coarse_dirt:B.grass);
      if(grain)g.set(x,h+1,z,B.wheat_stage7);
      else if(!path&&r()<.68)g.set(x,h+1,z,blooms[Math.floor(r()*blooms.length)]);
      else if(!path&&r()<.53)g.set(x,h+1,z,B.pink_petals);
      else if(!path&&radius>.871&&r()<.67)tree(g,'bush',x,h+1,z,{size:.68,seed:x*z});
    }
  }
  for(const [x,z,y,d] of [[-13,-11,2,.83],[-6,-8,0,.88],[-10,6,1,.98],[-18,3,1,1.16],
    [8,-13,1,.769],[12,-4,1,1.13],[4,13,1,.715],[-5,11,0,.79],[19,-6,2,.81]]){
    tree(g,'cherry',x,y,z,{size:d,seed:3701+x*68+z});
  }
  for(const [x,z,h] of [[-20,-1,2],[-4,-13,1],[-14,11,2],[16,-9,2],[8,0,1],[10,12,2],[21,-4,2]])
    tree(g,'spruce',x,h,z,{size:.82,seed:x*z+198});
  house(g,{x0:-17,x1:-9,z0:-7,z1:-2,y0:1,floors:1,door:2,lit:.81,seed:20});
  house(g,{x0:12,x1:18,z0:-2,z1:3,y0:1,floors:2,style:'cherry',lit:.81,seed:27});
  house(g,{x0:-16,x1:-9,z0:5,z1:10,y0:1,floors:1,style:'cherry',lit:.47,seed:102});
  for(let x=-10;x<10;x++){
    for(let z=-1;z<=0;z++)g.set(x,-1,z,abs(x)>6?B.spruce_planks:B.oak_planks);
    if(abs(x)>2&&abs(x)<7){
      g.set(x,0,-1,B.dark_oak_fence);
      g.set(x,0,0,B.dark_oak_fence);
      if(abs(x)===4)g.set(x,1,-1,B.lantern);
    }
  }
  for(const x of [-3,2]){
    g.box(x,-3,-1,x,-1,0,B.spruce_log);
    g.set(x,0,-1,B.dark_oak_fence);g.set(x,1,-1,B.lantern);
  }
  for(let x=-6;x<5;x++){
    const y=Math.floor(3.06-.094*(x+.5)**2);
    g.box(x,y,-14,x,3,-13,B.stone_bricks);
    g.set(x,4,-13,B.dark_oak_fence);
    if(x%3===1||x===-4)g.set(x,5,-13,B.lantern);
    if(r()<.54)g.set(x,y-1,-13,B.cave_vines_lit);
  }
  g.box(-5,-1,-16,4,2,-16,B.water);
  g.box(-5,-1,-17,4,1,-17,B.dark_prismarine);
}

function mill(set:Set,g:Grid){
  for(let j=0;j<12;j++){
    const rad=j<3?3.1:j<9?2.45:3;
    for(let x=-4;x<4;x++)for(let z=-4;z<4;z++){
      if(Math.hypot(x+.5,z+.5)>rad)continue;
      const band=j===1||j===6||j===9;
      g.set(6+x,j,-10+z,band?B.spruce_planks:j<3?B.stone_bricks:(j===4||j===5)&&x===-1?B.window_warm:B.calcite);
    }
  }
  for(let j=0;j<5;j++){
    const w=4-j;
    g.box(6-w,12+j,-10-w,6+w,12+j,-10+w,j===0?B.dark_oak_planks:B.clay_tile_roof);
  }
  g.box(6,17,-10,6,19,-10,B.spruce_fence);
  g.box(7,18,-10,9,19,-10,B.red_wool);
  const pivot=node(set.root,6.25,8.97,-6.062);
  for(let i=0;i<4;i++){
    const arm=node(pivot);arm.rotation.z=i*PI/2;
    box(arm,0x512829,0,3.28,0,.34,6.56,.41);
    for(let j=0;j<6;j++){
      const y=1.627+j*.844;
      box(arm,j===4?rose:ivory,-.739,y,-.093,1.29,.811,.28,.108);
      box(arm,0x964634,-.735,y+.377,.036,1.61,.093,.181);
    }
    box(arm,0x6d3027,-1.46,3.741,.092,.135,5.31,.193);
  }
  box(pivot,gold,0,0,.243,.946,.946,.643);
  box(pivot,rose,0,0,.681,.661,.661,.42);
  set.moves.push(t=>{pivot.rotation.z=-t*.746;});
}

function bower(set:Set){
  const p=set.root,r=rng(37);
  for(const d of [-1,1]){
    box(p,0x623326,1.839*d,1.35,-.891,.154,2.69,.202);
    box(p,gold,1.839*d,2.687,-.891,.248,.227,.247);
    const side=node(p,d*1.715,0,.681);
    box(side,0x571f27,0,.314,0,.23,.756,.221);
    box(side,gold,0,.748,0,.247,.115,.263,.16);
    for(let i=0;i<21;i++){
      const x=d*(1.532+.878*r()),y=r()*.843;
      box(p,[0x99bd22,0x48872d,0x176c46][i%3],x,y,-.561,.334,.328,.341);
      if(i%2===0)daisy(p,x,y+.044,-.334,.136);
    }
    for(let i=0;i<16;i++){
      const x=d*(1.6+.36*r()),y=.568+r()*2.081;
      box(p,i%3?0x418126:0x90ad35,x,y,-.842,.173,.192,.161);
      if(i%3===1)daisy(p,x,y,-.716,.095);
    }
    for(let i=0;i<9;i++){
      const x=d*(.342+.219*i);
      const y=2.913-.111*x*x;
      box(p,i%2?0xff90af:0xf66591,x,y,-.889,.31,.3,.34);
      if(i%2)daisy(p,x,y+.016,-.678,.147);
      box(p,0x3f751a,x,y+.138,-.911,.29,.25,.238);
    }
  }
  wire(p,0x763528,[[-1.859,2.574,-.892],[0,2.94,-.902],[1.859,2.574,-.892]],.074);
  wire(p,0xffbf70,[[-1.859,2.682,-.928],[0,2.395,-.91],[1.859,2.682,-.928]],.017,.62);
  for(let i=-7;i<=7;i++)box(p,0xffc345,i*.229,2.329+.079*(i*.229)**2,-.859,.066,.101,.064,2.16);
  box(p,0x672c24,0,.258,.683,3.55,.092,.081);
  for(let j=-9;j<=9;j++){
    const a=node(p,.173*j,.19,.691);
    box(a,j%3===0?mint:j%2===0?rose:gold,0,.039,0,.152,.129,.025,.18);
    box(a,j%3===0?mint:j%2===0?rose:gold,0,-.034,0,.108,.108,.026,.18).rotation.z=PI/4;
    set.moves.push(t=>{a.rotation.x=.134*sin(j*.72+6.3*t)+.983*hit(t,7.875+j*.041);});
  }
  for(let i=0;i<22;i++){
    const x=i*.914-9,y=4.47+.018*x*x,z=-5.6;
    box(p,[0x8cc645,0xe62337,0xffb546,0x11b6a0,0xffeabd][i%5],x,y,z,.598,.879,.049).rotation.z=.04*x;
  }
  wire(p,0x402431,[[-11,7.17,-5.6],[0,4.91,-5.6],[12,7.539,-5.6]],.038);
}

function life(set:Set){
  const p=set.root,r=rng(2551);
  const petals=Array.from({length:324},(_,i)=>{
    const a=box(p,i%3?0xff90b3:0xffedbf,0,0,0,.093+r()*.084,.022,.066+r()*.033,.31);
    a.castShadow=false;
    return {x:r()*39-20,y:r()*17,z:r()*23-14,a};
  });
  const glints=Array.from({length:96},(_,i)=>{
    const z=-13+26*r(),x=1.642*sin(z*.293)+r()*3.62-1.81;
    const a=box(p,i%3?0xc5fcff:ivory,x,-1.069,z,.333,.009,.041,2.991);
    a.castShadow=false;return a;
  });
  const h=pixelHeart(p,.062);
  set.moves.push(t=>{
    glints.forEach((v,i)=>{v.scale.x=.261+.239*cos(t*7.135+i);});
    petals.forEach(({a,x,y,z},j)=>{
      a.position.set(x+1.89*sin(t*.831+j*1.57),(y+27-t*1.442)%17-.393,z+sin(j+.39*t));
      a.visible=a.position.z<-1.69||abs(a.position.x)>5.68;
      a.rotation.set(j+t*1.62,sin(x+t),z-t*2.115);
    });
    const k=s(8.23,8.55,t);
    h.position.set(-.037,1.79+.316*k+.674*s(8.55,9.44,t),.331);
    h.rotation.y=.54*s(8.55,9.19,t);
    h.scale.setScalar(.002+k+.296*hit(t,8.559,.085));
  });
}

export function summer(){
  const set=new Set();
  const g=new Grid('summer');
  orchard(g);mill(set,g);bower(set);life(set);
  manuscript(set);
  set.grid(g);cast(set,true);
  const bloom=daisy(set.root,0,0,0,.165);
  set.moves.push(t=>flowerToHair(bloom,t));
  return set;
}
