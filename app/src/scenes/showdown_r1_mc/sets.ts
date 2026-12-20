// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { B, FLOWERS } from '../../engine/voxel/core/blocks';
import { Grid } from '../../engine/voxel/core/grid';
import { rng, fbm2 } from '../../engine/voxel/core/math';
import { tree } from '../../engine/voxel/gen/trees';
import { house } from '../../engine/voxel/gen/buildings';

const { abs, floor, hypot, round, sin } = Math;
export function quay() {
  const g = new Grid('The wishing jetty'), r = rng(636);
  const pick = (...ids:number[]) => ids[floor(r()*ids.length)]!;
  g.box(-63,-4,-69,62,-4,17,B.sand!);
  g.box(-63,-3,-69,62,-2,17,B.water!);
  for (let x=-60;x<60;x++) for (let z=-63;z<=11;z++) {
    const coast = Math.max(abs(x)*.68-5,-z-12)+fbm2(x/12,z/10,774,4)*6;
    if (coast<2) continue;
    const y=round(Math.min(17,Math.max(0,coast*.5-3))*fbm2(x/11,z/14,877,3)*1.7);
    g.box(x,-3,z,x,y-1,z,()=>pick(B.stone!,B.mossy_cobble!,B.andesite!,B.stone_bricks!));
    g.set(x,y,z,B.grass!);
    if (r()<.13) g.set(x,y+1,z,B.short_grass!);
    else if (r()<.21) g.set(x,y+1,z,B[pickIndex(FLOWERS,r)]!);
    if (r()<.016 && (abs(x)>12 || z<-19)) tree(g,r()<.5?'cherry':'spruce',x,y+1,z,{seed:floor(r()*2378)});
  }
  function pickIndex(src:string[],rand:()=>number) { return src[floor(src.length*rand())]!; }
  for (let row=0;row<3;row++) for (let i=-3;i<=3;i++) {
    const x=i*14+row%2*6, z=-21-14*row+floor(r()*4), y=row*5+1+floor(r()*3);
    g.box(x-5,-2,z-4,x+5,y-1,z+5,B.stone_bricks!);
    g.box(x-5,y,z-5,x+5,y+19,z+5,0);
    house(g,{x0:x-4,x1:x+4,y0:y,z0:z-4,z1:z+4,floors:1+floor(r()*2),lit:.91,seed:i*101+row*87+404,chimney:true,dormers:true});
    tree(g,'cherry',x+5,y,z+5,{seed:row+i+72});
  }
  // The working lighthouse with two galleries, alternating vermilion bands and a glowing Fresnel room.
  for(let y=-2;y<26;y++) {
    const radius=y<17?4-y*.075:y===17||y===22?4.2:y<22?2.5:Math.max(.6,26-y);
    for(let x=-5;x<=5;x++) for(let z=-5;z<=5;z++){
      const d=hypot(x,z);
      if(d>radius) continue;
      const col=y===17||y>=22?B.dark_prismarine:y>17?
        (x*z===0&&d>1.7?B.spruce_log:B.lamp_warm):
        x===0&&z>1&&y%5===1?B.lantern:y%8>=4?B.red_concrete:B.quartz_bricks;
      g.set(x+16,y,z-32,col!);
    }
  }
  // Tied timber, irrigation beds, candle chains and little shore stories at camera scale.
  g.box(-6,-1,-3,5,-1,13,()=>pick(B.spruce_planks!,B.oak_planks!,B.spruce_planks!,B.spruce_planks!));
  for(const side of [-1,1]) {
    for(let z=-3;z<=12;z+=3) {
      const x=side===1?5:-6;
      g.box(x,-3,z,x,0,z,B.spruce_log!);
      g.set(x,1,z,B.lantern!);
    }
    const x=side===1?3:-4;
    for(let z=-3;z<=4;z++) {
      g.set(x,-1,z,B.grass!);
      g.set(x,0,z,pick(B.pink_petals!,B.tulip_pink!,B.oxeye_daisy!,B.poppy!,B.lily_of_the_valley!));
      if(z%2===0) g.set(x+side,0,z,B.barrel!);
    }
    tree(g,'cherry',x+side*3,0,-2,{size:1.12,seed:85+side});
    g.box(x+side*3,-3,-3,x+side*3,-1,-1,B.grass!);
    for(let i=0;i<4;i++) {
      const xx=(side===1?8:-9)+side*2*i;
      tree(g,i%2?'oak':'cherry',xx,1,-6-i*2,{seed:12+i,size:1.35});
    }
    for(const z of [-2,3]) {
      const xx=side===1?4:-5;
      g.box(xx,-1,z,xx,5,z,B.dark_oak_log!);
      g.box(xx,4,z,xx-side,4,z,B.dark_oak_slab!);
      g.box(xx-side,2,z,xx-side,3,z,B.chain!); g.set(xx-side,1,z,B.lantern!);
    }
    for (let z=-1;z<6;z++) {
      if(r()<.6) g.set(side===1?2:-3,0,z,B.pink_petals!);
    }
    g.set(side===1?2:-3,0,-1,B.barrel!);
    g.set(side===1?2:-3,1,-1,B.lantern!);
  }
  for(let x=-4;x<4;x++) {
    g.set(x,5,-2,B.chain!);
    if (abs(x+.5)>2) g.set(x,4,-2,B.lantern!);
  }
  return g;
}

export function reef() {
  const g=new Grid('The breathing arcade'), r=rng(800);
  const coral=['brain','bubble','fire','horn','tube'];
  for(let x=-34;x<=34;x++) for(let z=-47;z<24;z++){
    const y=round(-6+fbm2(x/7,z/9,144,4)*5+Math.max(0,abs(x)-5)*(.4+.35*sin(z*.3+x*.17)));
    g.box(x,-8,z,x,y-1,z,()=>r()<.65?B.dark_prismarine!:B.prismarine!);
    g.set(x,y,z,r()<.8?B.sand!:B.cut_sandstone!);
    if (r()<.23) g.set(x,y+1,z,B.seagrass!);
    if (abs(x)<4 && z>-11) continue;
    if(r()<.1) {
      const c=coral[floor(r()*5)]!, h=1+floor(r()*4);
      for(let j=0;j<h;j++) {
        for(let k=-1;k<2;k++){
          const yy=y+j+1;
          if (k && r()<.7) continue;
          g.set(x+k,yy,z,B[c+'_coral_block']!);
          g.set(x+k,yy+1,z,B[c+'_coral_fan']!);
        }
      }
    } else if (r()<.095) g.box(x,y+1,z,x,y+1+floor(r()*8),z,B.kelp!);
    else if (r()<.035) g.set(x,y,z,B.sea_lantern!);
  }
  for(let z=-36;z<19;z+=10) {
    const radius=z===-6?7:10;
    for(let x=-radius-2;x<=radius+2;x++) for(let y=-6;y<=radius+7;y++) {
      const d=round(hypot(x,Math.max(0,y-5)));
      if (d<radius || d>radius+2) continue;
      g.box(x,y,z-1,x,y,z,()=>r()<.35?B.prismarine!:B.prismarine_bricks!);
      if (d===radius) g.set(x,y,z+1,y%6===0?B.sea_lantern!:B.oxidized_copper!);
      if (d===radius+2) g.set(x,y,z+1,B.dark_prismarine!);
      if (y<5 && (y===3||y===-1)) g.set(x,y,z+1,B.gold_block!);
      if(y>7 && r()<.21) g.box(x,y-1-floor(r()*4),z+2,x,y,z+2,B.vine!);
    }
    for (const s of [-1,1]) {
      const x=s*(radius-1);
      g.box(x-1,-4,z-1,x+1,0,z+1,B.prismarine_bricks!);
      g.box(x,1,z,x,3,z,B.prismarine_bricks_wall??B.dark_prismarine!);
      g.set(x,4,z,B.sea_lantern!);
      g.set(x,5,z,B.horn_coral!);
    }
  }
  return g;
}
