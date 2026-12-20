// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {tree} from '../../engine/voxel/gen/trees';
import {Grid,B,abs,min,max,ran,cos,sin,round,hypot,floor} from './stage';

export function wheel(radius:number,thickness:number,rim:number,edge:number,teeth=0,spokes=0){
  const g=new Grid('wheel'),d=radius+4;
  for(let x=-d;x<=d;x++)for(let y=-d;y<=d;y++){
    const r=hypot(x,y),a=Math.atan2(y,x);
    const tooth=teeth&&cos(a*teeth)>.04?3:0;
    const spoke=spokes&&abs(sin(a*spokes/2))*r<spokes*.68;
    if(r>radius+tooth+.4||(r<radius-thickness&&!spoke))continue;
    g.box(x,y,-1,x,y,0,r>=radius-1||r<radius-thickness+1?edge:rim);
    if(teeth&&r<=radius-1&&r>=radius-2&&cos(a*teeth)>.82)g.set(x,y,1,B.sea_lantern);
    if(r>=radius-1&&r<radius)g.set(x,y,1,edge);
  }
  return g;
}

export function islet(r:number,salt=0,green=B.grass){
  const g=new Grid('broken bluff');
  for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){
    const v=ran(x*781+z+salt),d=hypot(x,z)/r;
    if(d>1-.12*v)continue;
    const h=round((1-d)*r*(.92+.46*v)+2+1.4*sin(.55*x+z*.23));
    g.box(x,-h-1,z,x,-1,z,(_x,y)=>y===-1?green:y>-4?B.dirt:
      ran(x+z*351+y*79)>.78?B.cobble:y<-.66*r?B.deepslate:B.stone);
    if(d>.72&&v>.47)g.set(x,0,z,v>.92?B.poppy:v>.83?B.dandelion:B.short_grass);
    if(d>.75&&v<.112)g.box(x,-h-round(ran(z+x)*r*.61),z,x,-1,z,B.azalea_leaves);
  }
  return g;
}

export function keep(g:Grid,x:number,y:number,z:number,h:number,r:number,roof=B.slate_roof){
  for(let i=0;i<h;i++){
    const cornice=i%7===0||i===h-1,sz=r+(cornice?1:0);
    for(let a=-sz;a<=sz;a++)for(let b=-sz;b<=sz;b++){
      const d=abs(a)+abs(b);
      if(d>sz*1.6)continue;
      const pil=d>=r*1.4||d===r+2;
      const win=i%7>=2&&i%7<=4&&d===r;
      g.set(x+a,y+i,z+b,win?(i%7===4?B.window_warm:B.window_warm2):
        cornice?B.stone_bricks:pil?B.smooth_stone:(i<3?B.cobble:B.calcite));
    }
  }
  for(let i=0;i<=r*2+4;i++){
    const d=r+1-floor(i/2);
    for(let a=-d;a<=d;a++)for(let b=-d;b<=d;b++)if(abs(a)+abs(b)<=d*1.61+.4)
      g.set(x+a,y+h+i,z+b,i===1||i===r*2?B.gold_block:roof);
  }
  const top=y+h+2*r+3;
  g.box(x,top,z,x,top+5,z,B.dark_oak_fence);
  g.box(x+1,top+3,z,x+4,top+5,z,B.red_wool);g.set(x+5,top+3,z,B.red_wool);
  g.set(x+2,top+4,z,B.gold_block);
}

export function village(seed:number){
  const g=islet(21,seed);
  keep(g,0,0,-4,23,5,B.prismarine_bricks);
  for(let j=0;j<5;j++){
    const a=j*1.257+.15,roof=[B.clay_tile_roof,B.slate_roof,B.dark_prismarine][(j+seed)%3];
    const x=round(11*sin(a)),z=round(11*cos(a));
    keep(g,x,0,z,7+round(ran(j+seed)*9),3,roof);
    tree(g,j%2?'cherry':'fancy_oak',round(15*sin(a+.67)),0,round(15*cos(a+.67)),{seed:seed+124*j,size:1.17});
  }
  for(let j=0;j<2;j++)for(let x=0;x<2;x++)
    g.box(x+j*11-8,-26-x*3,15,x+j*11-8,0,15,B.water);
  return g;
}
export function steeple(h:number,r:number,seed:number,hot=false){
  const g=new Grid('needle district');
  const trim=hot?B.cut_copper:B.deco_gold,window=hot?B.window_warm2:[B.window_pink,B.window_cool,B.deco_window_lit][seed%3];
  for(let y=0;y<h;y++){
    const neck=y>h-5?2:y>h-12?1:0;
    const w=max(1,r-neck);
    for(let x=-w;x<=w;x++)for(let z=-w;z<=w;z++){
      const a=max(abs(x),abs(z)),b=min(abs(x),abs(z));
      if(a===w&&b===w)continue;
      const light=y%4!==0&&b%3!==2&&b!==w-1;
      const id=a<w?B.blackstone:y===h-2||y===h-11?trim:
        b===w-1?B.deco_pier:light&&(ran(floor(y/3)*365+b*143+seed)>.35)?window:
        y%4===0?B.deco_stone_dark:B.window_dark;
      g.set(x,y,z,id);
    }
    if(y===h-10||y===h-5||y%17===5)for(const i of [-1,1]){
      g.box(-w,y,i*(w+1),w,y,i*(w+1),y===h-5?B.letter_gold:trim);
      g.box(i*(w+1),y,-w,i*(w+1),y,w,trim);
    }
  }
  g.box(-1,h, -1,1,h+1,1,B.deco_crown);g.box(0,h+2,0,0,h+6,0,B.deco_spire);
  g.set(0,h+7,0,B.letter_red);
  return g;
}

export function palace(tiers=4){
  const g=new Grid('suspended pagoda');
  for(let n=0;n<tiers;n++){
    const y=9*n,w=4+tiers-n;
    g.box(-w,y,-w,w,y,w,B.dark_oak_planks);
    g.box(2-w,y+1,2-w,w-2,y+5,w-2,B.red_concrete);
    for(const a of [-1,1])for(let j=1-w;j<w;j++){
      const braced=j%3===0||abs(j)===w-1;
      for(const side of [true,false]){
        const x=side?j:(w-1)*a,z=side?(w-1)*a:j;
        g.box(x,y+1,z,x,y+5,z,braced?B.dark_oak_log:B.window_warm);
        if(!braced)g.set(x,y+2,z,B.red_terracotta);
        g.set(x,y+5,z,B.gold_block);
      }
    }
    for(let x=-w-3;x<=w+3;x++)for(let z=-w-3;z<=w+3;z++){
      const d=max(abs(x),abs(z)),edge=min(abs(x),abs(z));
      const h=y+6+max(0,floor((w-d+1)*.55))+max(0,edge-w);
      if(d<w-3&&n<tiers-1)continue;
      g.box(x,h-1,z,x,h,z,d>=w+2?B.dark_prismarine:B.prismarine_bricks);
      if(d===w+3)g.set(x,h-2,z,B.gold_block);
      if(d===w+2&&edge===w+2){
        g.box(x,h-5,z,x,h-3,z,B.chain);
        g.set(x,h-6,z,B.shroomlight);g.set(x,h-7,z,B.red_wool);
      }
      if(edge===d)g.set(x,h+1,z,B.deco_gold);
    }
  }
  for(let j=0;j<8;j++)g.set(0,tiers*9+j,0,j%2?B.gold_block:B.dark_oak_fence);
  return g;
}
