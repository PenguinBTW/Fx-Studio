// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Grid } from '../../engine/voxel/core/grid';
import { B } from '../../engine/voxel/core/blocks';
import { noise } from '../deathbed/workbench';
import { cottage, fir, oak, scatter, tower } from '../deathbed/valley';
import { cos, sin, PI } from '../deathbed/marks';

export function shore(){
  const g=new Grid('the first house');
  for(let x=-109;x<=109;x++)for(let z=-58;z<-6;z++){
    const edge=-10-4*cos(x*.11)+2*sin(x*.63);
    if(z>edge)continue;
    const h=Math.max(0,Math.floor(1+(-z-16)*.17+1.47*sin(.24*x-.19*z)+1.34*cos(z*.31+.16*x)+.06*Math.abs(x)));
    const y=Math.abs(x)<11&&z>-32?Math.min(2,h):h;
    g.box(x,-1,z,x,y,z,(_,v)=>v===y?B.grass:v>=y-2?B.dirt:B.stone);
    if((x<-9||x>14)&&z>-28&&sin(.21*x+.09*z)>.32)g.set(x,y+1,z,B.wheat_stage7);
    else scatter(g,x,y+1,z,.84);
  }
  // Terraced houses, with a strip left open above the bridge.
  for(const sign of [-1,1]){
    for(let i=0;i<7;i++){
      const x=sign*(24+12*i);
      for(let row=0;row<2;row++){
        const z=-21-row*25+Math.round(4*sin(x+row));
        const y=g.top(x,z);
        g.box(x-4,y-4,z-3,x+4,y-1,z+3,B.mossy_stone_bricks);
        cottage(g,x,y,z,(i+row)%3===0);
      }
      const tx=x+6;
      oak(g,tx,g.top(tx,-15),-15,6+i%4,i%3===0);
      for(let k=0;k<4;k++){
        const z=-35-k*5;
        fir(g,tx,g.top(tx,z)+1,z,7+Math.floor(noise(k,x)*8));
      }
    }
  }
  for(const x of [-17,16,-42,51]){
    const z=x>0?-15:-20;
    oak(g,x,g.top(x,z),z,7,x<0);
  }
  cottage(g,0,2,-24,true);
  tower(g,28,4,-13);
  for(let j=0;j<11;j++)for(let x=-2;x<=2;x++){
    const z=-19+j;
    const y=2-Math.floor(j/4);
    g.box(x,-1,z,x,y,z,Math.abs(x)===2?B.mossy_cobble:B.stone_bricks);
    g.set(x,y,z,Math.abs(x)===2?B.spruce_log:B.oak_planks);
    g.box(x,y+1,z,x,4,z,0);
    if(Math.abs(x)===2&&j%3===0)g.set(x,y+1,z,B.lantern);
  }
  return g;
}

function spire(g:Grid,x:number,z:number,base:number){
  for(let y=0;y<base+13;y++){
    const cap=y-base, r=cap<0?3:Math.max(0,4-Math.floor(cap*.46));
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      if(Math.abs(i)+Math.abs(j)>1.61*r)continue;
      const rim=Math.max(Math.abs(i),Math.abs(j))===r;
      const band=y%6===0||y===base-1;
      const pane=rim&&!i&&y%6>=2&&y%6<=4;
      const stone=band?B.deepslate_bricks:r>0&&Math.abs(i)+Math.abs(j)>r?B.sandstone:B.calcite;
      const tile=cap>9||cap===1||cap===6?B.deco_gold:cap%2?B.oxidized_cut_copper:B.dark_prismarine;
      g.set(x+i,y,z+j,cap>=0?tile:pane?B.window_warm:stone);
    }
  }
  g.set(x,base+13,z,B.lamp_warm);
}

export function gate(){
  const g=new Grid('a roof for the old house');
  for(const s of [-1,1]){
    spire(g,s*14,-21,21);
    spire(g,s*21,-25,13);
    // Open arcades continue around the lake, following the hills.
    for(let j=0;j<=47;j++){
      const x=s*(18+j),z=-23-Math.round(4*sin(j*.102));
      const high=12+Math.round(2.6*cos(j*.14));
      const d=j%8-4;
      for(let y=0;y<high+3;y++){
        if(y<high-3+Math.sqrt(Math.max(0,10-d*d))&&Math.abs(d)<3.5)continue;
        const id=y===high?B.dark_prismarine:y===high+1?B.deco_gold:
          y===high+2?j%2?B.lantern:B.stone_bricks_wall:noise(x,y)>.63?B.stone_bricks:B.sandstone;
        g.box(x,y,z,x,y,z+1,id);
      }
    }
  }
  // Concentric ribs, brass teeth and a suspended stained-glass poppy.
  for(let x=-15;x<=15;x++)for(let y=0;y<=30;y++){
    const h=Math.max(0,y-10);
    const radius=Math.hypot(x,h);
    if(radius<10.3||radius>14.7)continue;
    const rim=radius>13.56||radius<11.15;
    g.box(x,y,-23,x,y,-20,rim?B.dark_prismarine:B.smooth_sandstone);
    g.set(x,y,-19,rim?B.oxidized_cut_copper:radius<12.1?B.deco_gold:B.sandstone);
    if(!rim&&(y<=10?y%3===0:cos(Math.atan2(h,x)*22)>.53))g.set(x,y,-18,B.lamp_warm);
  }
  for(let q=0;q<11;q++){
    const a=q*PI/10,x=Math.round(14.5*cos(a)),y=Math.round(10+14.5*sin(a));
    g.box(x,y,-22,x,y+2,-21,B.deco_gold);
    g.set(x,y+3,-21,B.lantern);
  }
  for(let x=-7;x<=7;x++)for(let j=-7;j<=7;j++){
    const r=Math.hypot(j,x);
    if(r>7.27)continue;
    const y=24+j;
    if(r>6.4)g.box(x,y,-20,x,y,-17,B.dark_prismarine);
    else if(r>5.53)g.set(x,y,-17,B.deco_gold);
    else if(r<1.2)g.set(x,y,-17,B.lamp_warm);
    else if(r<4.13+1.32*cos(Math.atan2(x,j)*5)){
      g.set(x,y,-17,r<2.3?B.orange_concrete:B.red_concrete);
    }else g.set(x,y,-18,B.blue_stained_glass);
  }
  return g;
}

export const placeTime=(x:number,y:number,z:number)=>
  120.27+Math.max(0,y-1)*.164+Math.abs(x)*.029+noise(x,y,z)*.28;

export function lightTime(x:number,y:number,z:number){
  // Give the two panes left of their door a beat alone before the attic.
  if(x===-2&&z===-21&&(y===4||y===5))return 133.33;
  return 133.72+Math.abs(x+2)*.047+.023*y+.016*Math.abs(z+19)+noise(x>>2,z>>2)*.16;
}
