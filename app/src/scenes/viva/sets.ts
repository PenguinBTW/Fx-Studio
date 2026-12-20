// Shared places: the town street, the castle, small props. Pure grids.
import {house,roundTower,stall,fountain,well} from '../../engine/voxel/gen/buildings';
import {tree} from '../../engine/voxel/gen/trees';
import {rng} from '../../engine/voxel/core/math';
import {B,Grid,ran,abs,floor,max,min,sin,cos,hypot,PI} from './kit';

const cobbles=[B.cobblestone,B.cobblestone,B.andesite,B.mossy_cobblestone,B.stone_bricks,B.gravel,B.cobblestone,B.cracked_stone_bricks];
export const paving=(x:number,z:number)=>cobbles[floor(ran(x*13.7+z*71.3)*cobbles.length)];
export function lamp(g:Grid,x:number,z:number,side:number,h=4){
  g.set(x,0,z,B.cobblestone_wall);for(let y=1;y<=h;y++)g.set(x,y,z,B.dark_oak_fence);
  g.set(x+side,h,z,B.dark_oak_fence);g.set(x+side,h-1,z,B.lantern);
}
// A street along z in [z0,z1], 7 wide, houses both sides. `flags`: 0 none, 1 royal banners, 2 torn.
export function town(z0:number,z1:number,seed=1,flags=0){
  const g=new Grid('town'),r=rng(seed);
  for(let z=z0;z<=z1;z++)for(let x=-16;x<=16;x++){
    const street=abs(x)<=3,walk=abs(x)<=5;
    g.box(x,-3,z,x,-2,z,B.dirt);
    g.set(x,-1,z,street?paving(x,z):walk?(ran(x+z*3.1)>.3?B.stone_bricks:B.mossy_stone_bricks):B.coarse_dirt);
    if(abs(x)===4&&z%2===0)g.set(x,-1,z,B.polished_andesite);
  }
  for(const side of [-1,1]){
    let z=z0+1,n=0;
    while(z<z1-7){
      const w=7+floor(r()*4),d=7+floor(r()*3),floors=2+floor(r()*2.4);
      const xa=side*6,xb=side*(6+d);
      house(g,{x0:min(xa,xb),x1:max(xa,xb),z0:z,z1:z+w-1,y0:0,floors,style:r()>.25?'medieval':'nordic',seed:seed*31+n*7+(side>0?3:0),
        lit:.55,jetty:r()>.4,dormers:r()>.5,chimney:true,door:side<0?0:1});
      // street dressing in front of each house
      const fx=side*5,fz=z+1+floor(r()*(w-3));
      const pick=r();
      if(pick<.3){g.set(fx,0,fz,B.barrel);if(r()>.5)g.set(fx,1,fz,B.barrel);g.set(fx,0,fz+1,B.crate);}
      else if(pick<.55){g.set(fx,0,fz,B.hay_block);g.set(fx,0,fz+1,B.composter);}
      else if(pick<.8){g.set(fx,0,fz,B.flower_pot);g.set(fx,0,fz+2,B.flower_pot);g.set(fx,1,fz,B.poppy);g.set(fx,1,fz+2,B.azure_bluet);}
      if(n%2===0)lamp(g,side*4,z+w-1,-side,4);
      if(flags){
        const bx=side*5,bz=z+floor(w/2),top=floors*4+1;
        for(let y=top;y>top-(flags===2?3+floor(r()*2):5);y--)g.set(bx,y,bz,flags===2&&r()>.7?B.air:y===top?B.gold_block:(y%2?B.red_wool:B.red_concrete));
        g.set(bx,top+1,bz,B.dark_oak_fence);
      }
      z+=w+(r()>.6?2:1);n++;
    }
  }
  return g;
}
// Castle on its own origin: curtain wall, four corner towers, gatehouse facing +z, keep with tall spires.
export function castle(seed=5,lit=B.window_warm){
  const g=new Grid('castle'),W=22;
  const wall=(x:number,y:number,z:number)=>ran(x*3.1+y*7.7+z*1.3)>.82?B.cracked_stone_bricks:ran(x+y*5+z*9)>.86?B.mossy_stone_bricks:B.stone_bricks;
  g.box(-W-3,-4,-W-3,W+3,-1,W+3,(x,y,z)=>y===-1?B.cobblestone:B.stone);
  for(let i=-W;i<=W;i++)for(const [x,z] of [[i,W],[i,-W],[W,i],[-W,i]]){
    if(z===W&&abs(x)<=2){g.box(x,5,z,x,10,z,wall);continue;}
    g.box(x,0,z,x,9,z,wall);
    if((i+W)%2===0)g.set(x,10,z,B.stone_bricks);
    if(i%6===3)g.set(x,6,z,B.iron_bars);
  }
  for(const sx of [-1,1])for(const sz of [-1,1])roundTower(g,sx*W,sz*W,0,4,16,{style:'castle',seed:seed+sx*3+sz,roofH:9});
  for(const sx of [-1,1])roundTower(g,sx*5,W,0,3,13,{style:'castle',seed:seed+9+sx,roofH:7});
  // keep
  g.box(-9,0,-12,9,21,4,(x,y,z)=>{
    const edge=abs(x)===9||z===-12||z===4;if(!edge&&y<21)return B.air;
    if(edge&&y>3&&y%5===2&&((x+z)%4===0))return lit;
    return y===21?B.stone_bricks:wall(x,y,z);
  });
  for(let x=-9;x<=9;x+=2)for(const z of [-12,4]){g.set(x,22,z,B.stone_bricks);}
  for(let z=-12;z<=4;z+=2)for(const x of [-9,9]){g.set(x,22,z,B.stone_bricks);}
  for(const [x,z,h,r0] of [[-9,-12,30,4],[9,-12,34,4],[-9,4,27,3],[9,4,27,3],[0,-5,44,5]])roundTower(g,x,z,0,r0,h,{style:'castle',seed:seed+x+z,roofH:r0*3});
  for(const [x,z,h] of [[-9,-12,43],[9,-12,47],[0,-5,60]]){g.box(x,h,z,x,h+3,z,B.dark_oak_fence);g.box(x+1,h+2,z,x+3,h+3,z,B.red_wool);}
  // gate arch + banners
  g.box(-2,0,W,2,4,W,B.air);g.box(-2,5,W,2,5,W,B.dark_oak_planks);
  for(const x of [-7,7])for(let y=4;y<=8;y++)g.set(x,y,W+1,y===8?B.gold_block:B.red_wool);
  return g;
}
// A mound of terrain the castle sits on (top at y=-1), radius r, height h.
export function mound(r:number,h:number,top=B.grass,seed=3){
  const g=new Grid('mound');
  for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){
    const d=hypot(x,z)/r;if(d>1)continue;
    const y=floor(h*(1-d*d*d)*(.86+.14*sin(x*.31+seed)*cos(z*.27))-h);
    g.box(x,min(y-3,-h),z,x,y-1,z,B.stone);g.set(x,y-1,z,ran(x*5+z*3)>.2?top:B.moss_block);g.set(x,y-2,z,B.dirt);
    if(d>.5&&ran(x*17+z*29+seed)>.965)tree(g,ran(x+z)>.5?'spruce':'oak',x,y,z,{size:.9+ran(x)*.5,seed:x*7+z});
  }
  return g;
}
export {stall,fountain,well,tree,house,roundTower};
