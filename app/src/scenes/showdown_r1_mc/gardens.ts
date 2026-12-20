// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Grid } from '../../engine/voxel/core/grid';
import { B } from '../../engine/voxel/core/blocks';
import { rng } from '../../engine/voxel/core/math';
import { island } from '../../engine/voxel/gen/island';
import { tree } from '../../engine/voxel/gen/trees';

const {abs, floor, sin}=Math;
export function gardens(){
  const g=new Grid('Gardens of the west wind'), r=rng(6124);
  const red=B.red_concrete!, tile=B.dark_prismarine!, gold=B.gold_block!, white=B.quartz_bricks!, black=B.deepslate_bricks!;
  function palace(x:number,y:number,z:number,n:number){
    // Tiered curved eaves, lanterns between painted brackets, setback clerestories.
    for(let i=0;i<n;i++){
      const h=y+6*i, w=n-i+2;
      g.box(x-w,h,z-w,x+w,h+4,z+w,white);
      for(const side of [-1,1])for(let a=-w;a<=w;a++){
        for(let v=0;v<5;v++){
          const id=abs(a)===w||v===4?red:v===0?black:(a%2===0||v===1)?B.mangrove_planks!:B.lamp_warm!;
          g.set(x+a,h+v,z+side*w,id);g.set(x+side*w,h+v,z+a,id);
        }
        if(i&&a%2===0){
          g.set(x+a,h+1,z+side*(w+1),B.mangrove_fence!);
          g.set(x+side*(w+1),h+1,z+a,B.mangrove_fence!);
        }
      }
      for(let dx=-w-2;dx<=w+2;dx++)for(let dz=-w-2;dz<=w+2;dz++) {
        const m=Math.max(abs(dx),abs(dz)),corner=Math.min(abs(dx),abs(dz));
        const top=h+5+Math.min(w+1-m,i===n-1?4:1)+Math.max(0,corner-w);
        g.set(x+dx,top,z+dz,m===w+2&&corner===w+2?gold:tile);
        if(m>=w)g.set(x+dx,top-1,z+dz,m===w+2?black:red);
        if(m===w+2&&corner===w){
          g.set(x+dx,top-2,z+dz,B.chain!);g.set(x+dx,top-3,z+dz,B.lantern!);
        }
      }
    }
    g.box(x,y+6*n+2,z,x,y+6*n+7,z,gold);
    for(let i=0;i<3;i++)g.box(x-1,y+6*n+2+i*2,z,x+1,y+6*n+2+i*2,z,black);
  }
  const strata=[B.dirt!,B.moss_block!,B.stone!,B.tuff!,B.deepslate!,black];
  for(const side of [-1,1])for(let row=0;row<2;row++)for(let j=0;j<7;j++){
    const x=side*(32+31*row+floor(8*r())),y=floor(17*r())-12+row*6,z=-98+j*28+floor(11*r());
    const grand=(j+row+(side===1?1:0))%2===0;
    island(g,{c:[x,y,z],r:grand?12:8,seed:j*791+row+300+side,shape:'blob',strata,waterfall:true,tree:null});
    if(grand) palace(x,y+1,z,2+floor(r()*3));
    for(let i=0;i<(grand?4:6);i++){
      const a=6.28*i/(grand?4:6)+.5;
      const dx=Math.round((grand?9:5)*sin(a)),dz=Math.round((grand?9:5)*Math.cos(a));
      tree(g,i%3===0?'fancy_oak':'cherry',x+dx,y+1,z+dz,{size:.84+r()*.62,seed:13+j*7+i});
    }
  }
  island(g,{c:[0,-6,-106],r:15,tree:null,strata});
  palace(0,-5,-106,5);
  // The nearer chain frames the track but leaves an open lateral dolly corridor.
  for(let j=0;j<22;j++){
    const side=j%2===0?-1:1, x=side*(14+floor(r()*7)),z=-86+j*7+floor(4*r());
    const h=-14+floor(r()*5);
    island(g,{c:[x,h,z],r:4+floor(r()*3),tree:'cherry',shape:'blob',strata,seed:777+j,waterfall:j%3===0});
  }
  for(const z of [-83,-53,-22,10,42]){
    for(const sign of [-1,1]){
      const x=sign*19;
      island(g,{c:[x,-9,z],r:5,tree:null,seed:z+220+sign,strata});
      g.box(x-2,-9,z-2,x+2,-6,z+2,black);
      g.box(x-1,-5,z-1,x+1,23,z+1,red);
      for(const y of [-4,-2,15,21]) g.box(x-1,y,z-1,x+1,y,z+1,gold);
      for(const y of [-3,16,22]) g.box(x-2,y,z-2,x+2,y,z+2,black);
      for(let j=0;j<2;j++){
        if((z===42&&sign===-1)||(z===-22&&sign===1))continue;
        const X=sign*(13+3*j),Y=11-j*2;
        g.box(X,Y,z,X,17,z,B.chain!);
        g.box(X-1,Y-2,z-1,X+1,Y,z+1,B.shroomlight!);
        g.box(X-1,Y-3,z-1,X+1,Y-3,z+1,red);
        g.box(X,Y-5,z,X,Y-4,z,gold);
      }
    }
    g.box(-22,17,z,22,18,z,red);
    g.box(-2,19,z,2,21,z,red);
    g.box(-1,18,z+1,1,21,z+1,gold);
    for(let x=-25;x<=25;x++){
      const h=22+floor((abs(x)/25)**5*4);
      g.box(x,h,z-1,x,h+1,z+1,tile);
      g.box(x,h-1,z,x,h-1,z,red);
    }
  }
  return g;
}
