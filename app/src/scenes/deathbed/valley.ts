// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { B } from '../../engine/voxel/core/blocks';
import { Grid } from '../../engine/voxel/core/grid';
import { type Root, Chips, noise as n, group, box } from './workbench';
import { sin, cos, PI } from './marks';

export function oak(g:Grid,x:number,y:number,z:number,h:number,pink=false) {
  const log=pink?B.cherry_log:B.oak_log, leaf=pink?B.cherry_leaves:B.oak_leaves;
  g.box(x,y,z,x,y+h,z,log);
  for(let k=0;k<5;k++){
    const a=k*1.571+x*.64, X=x+(k?Math.round(cos(a)*2):0),Z=z+(k?Math.round(sin(a)*2):0);
    const Y=y+h-(k?1+k%2:0);
    g.box(x,Y-1,z,X,Y-1,Z,log);
    for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let i=-1;i<=2;i++){
      if(dx*dx+dz*dz+1.65*i*i>6+n(X+dx,Z+dz,i)*2)continue;
      g.put(X+dx,Y+i,Z+dz,leaf);
      if(i===-1&&!pink&&n(X+dx,Z+dz)<.07)for(let j=2;j<=3;j++)g.put(X+dx,Y-j,Z+dz,B.vine);
    }
  }
}
export function fir(g:Grid,x:number,y:number,z:number,h:number,snow=false) {
  for(let v=2;v<=h;v++){
    const r=Math.max(0,Math.floor((h-v)*.27)+(v%2));
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(Math.abs(i*j)<r*r||r===0)
      g.set(x+i,y+v,z+j,snow&&v%2===0?B.snow:B.spruce_leaves);
  }
  g.box(x,y,z,x,y+h-2,z,B.spruce_log);
}
const petals=[B.oxeye_daisy,B.dandelion,B.cornflower,B.azure_bluet,B.tulip_white,B.poppy];
export function scatter(g:Grid,x:number,y:number,z:number,density=.7){
  const q=n(x,z,74),k=n(x,z,14);
  if(q>density)return;
  const bloom=Math.floor((sin(.36*x+.15*z)+cos(z*.57)+2)*1.31);
  g.put(x,y,z,k<.48?B.short_grass:k<.56?B.fern:petals[k<.8?bloom:Math.floor(n(x,z)*6)]);
}
export function cottage(g:Grid,x:number,y:number,z:number,blue=false){
  const roof=blue?B.slate_roof:B.clay_tile_roof;
  g.box(x-4,y,z-3,x+4,y,z+3,B.mossy_cobble);
  for(let a=-4;a<=4;a++){
    const wall=Math.abs(a)===4,post=wall||a===0;
    g.box(x+a,y+1,z-3,x+a,y+4,z+3,post?B.dark_oak_log:B.smooth_sandstone);
    if(!wall)for(let u=1;u<=4;u++)g.set(x+a,y+u,z+3,post?B.dark_oak_planks:u===1||u===4?
      B.stripped_oak_log:Math.abs(a)===2?B.window_warm:B.birch_planks);
    if(Math.abs(a)===2){
      g.set(x+a,y+1,z+4,B.spruce_trapdoor);
      g.set(x+a,y+2,z+4,blue?B.poppy:B.dandelion);
    }
    for(let b=-2;b<=2;b++)if(wall)g.box(x+a,y+2,z+b,x+a,y+3,z+b,Math.abs(b)===1?B.window_warm2:B.oak_log);
  }
  for(let i=-5;i<=5;i++){
    const u=10-Math.abs(i);
    if(Math.abs(i)<5)g.box(x+i,y+5,z-3,x+i,y+u-1,z+3,i===0?B.dark_oak_log:B.oak_planks);
    g.box(x+i,y+u,z-4,x+i,y+u,z+4,roof);
    g.set(x+i,y+u,z+5,B.spruce_log);
    if(i!==0)g.box(x+i,y+u-1,z+4,x+i,y+u-1,z+4,B.dark_oak_log);
  }
  g.box(x-1,y+6,z+3,x+1,y+7,z+3,B.window_warm);
  g.box(x-1,y+4,z+4,x+1,y+4,z+5,B.spruce_slab);
  g.set(x,y+3,z+4,B.lantern);
  g.box(x+3,y+7,z,x+3,y+10,z,B.bricks);
  g.set(x+3,y+11,z,B.stone_bricks_slab);
}
export function tower(g:Grid,x:number,y:number,z:number) {
  for(let v=0;v<16;v++){
    const r=v<3?3:v<10?2:v<14?2-(v-10>>1):0;
    for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
      if(r&&Math.abs(dx*dz)>=r*r)continue;
      g.set(x+dx,y+v,z+dz,v>=10?B.clay_tile_roof:v<2?B.stone_bricks:v===5||v===9?
        B.spruce_log:v%3===1&&!(dx*dz)?B.window_warm:B.calcite);
    }
  }
}
export function sails(parent:Root,x:number,y:number,z:number,size=1) {
  const b=new Chips();
  for(let i=0;i<4;i++){
    const a=i*PI/2;
    for(let k=0;k<19;k++){
      const d=(k+.5)*.36;
      b.add(d*cos(a),d*sin(a),0,.36,.31,.36,0x5e301c,a);
      if(k<4)continue;
      const w=k<7?.7:1.27;
      b.add(d*cos(a)-w*.5*sin(a),d*sin(a)+w*.5*cos(a),-.1,.362,w,.13,k===16||k===7?0xc74c25:0xffedba,a);
    }
  }
  const axis=group(parent,x,y,z);b.cast(axis);
  box(axis,0,0,.21,1.02,1.02,.72,0xa96a35);
  axis.scale.setScalar(size);return axis;
}
export function highlands(){
  const g=new Grid('blue ridges');
  for(let x=-91;x<=91;x++)for(let z=-92;z<-36;z++){
    const h=Math.floor(3+Math.abs(x)*.081+(-z-36)*(.25+.15*sin(x*.084)+.09*cos(x*.22-z*.08))+
      1.8*sin(.21*z+.14*x)+n(x,z)*1.65);
    g.box(x,h-4,z,x,h,z,h>19?B.snow:h>10?B.stone:B.grass);
    if(x%5===0&&z%5===0&&h<17&&n(x,z,25)<.79)fir(g,x,h+1,z,4+Math.floor(n(z,x)*6));
  }
  return g;
}
export function riverbank(){
  const g=new Grid('willow bend');
  for(let x=-52;x<=52;x++)for(let z=-39;z<=16;z++){
    if(z>=-9&&Math.abs(x)<21)continue;
    const h=Math.max(0,Math.floor((-z-6)*.13+1.36*cos(x*.31+z*.23)+1.08*sin(x*.47-z*.19)));
    g.box(x,-1,z,x,h,z,(_,y)=>y===h?B.grass:y>=h-2?B.dirt:B.stone);
    scatter(g,x,h+1,z);
  }
  for(const side of [-1,1])for(let i=0;i<7;i++){
    const x=side*(10+Math.floor(n(i,side)*29)),z=-7-i*4;
    oak(g,x,g.top(x,z)+1,z,5+Math.floor(n(z,x)*4),i%4===0);
  }
  for(const x of [-38,-28,-18,5,24,37])cottage(g,x,2,-26+Math.round(5*cos(x)),x%2!==0);
  tower(g,12,2,-17);
  for(let i=0;i<200;i++) {
    const x=Math.floor(n(i,24)*50)-25,z=-9+Math.floor(n(73,i)*3);
    if(x>-11&&x<5)continue;
    if(n(x,z)<.47)g.box(x,0,z,x,Math.floor(n(z,x)*3),z,B.sugar_cane);
    else g.put(x,0,z,B.lily_pad);
  }
  for(const x of [-17,-12,17,28])oak(g,x,1,-10,7,x===-12||x===28);
  return g;
}
export function bankwood(parent:Root) {
  const b=new Chips();
  for(let i=-40;i<=40;i++) {
    const x=i*.53;
    if(Math.abs(x)<.82) continue;
    const c=[0x9e5a30,0xbe7841,0xbd8546,0xcd8c52][Math.floor(n(i,17)*4)];
    b.add(x,.179,0,.518,.18,1.62,c);
    b.add(x,.047,.49,.534,.108,.29,0x5f3928);
    b.add(x,.269,.63,.052,.004,.055,0x533329);
    for(let j=0;j<5;j++)b.add(x-.205+j*.098,.269,-.62+1.15*n(j,i),.048,.003,.28,n(i,j)>.5?0x925530:0xd69552);
    if(i%8===0){
      b.add(x,-.42,-.42,.28,1.26,.29,0x60311d);
      b.add(x,.06,-.76,.26,1.47,.26,0x865029);
      b.add(x,.68,-.76,.3,.11,.3,0xe9ae5f);
    }
  }
  b.cast(parent);
  const plank=group(parent);
  box(plank,0,.179,0,1.58,.18,1.59,0xbf7640);
  for(const i of [-.527,.527])box(plank,i,.269,0,.017,.002,1.6,0x55301d);
  return plank;
}
