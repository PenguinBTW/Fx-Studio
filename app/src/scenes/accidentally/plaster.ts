// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Grid } from '../../engine/voxel/core/grid';
import { defineBlock, Pass, Sway } from '../../engine/voxel/core/blocks';
import { TILES, hex, mulc, bricks, planks, leaves, type Painter } from '../../engine/voxel/core/tiles';
import { hash3 as h } from '../../engine/voxel/core/math';

function tile(name:string,draw:Painter,lit=false,cut=false) {
  name='scoop_'+name;
  TILES.add(name,draw);
  return defineBlock(name,name,{emissive:lit,...(cut?{opaque:false,pass:Pass.Cutout,selfCull:true,sway:Sway.Leaves}:{})});
}
function paint(name:string,c:number,e=0) {
  return tile(name,t=>{
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const u=t.r(x>>2,y>>2)*.11+t.r(x>>1,y>>1,4)*.1+t.r(x,y,2)*.051;
      t.set(x,y,mulc(hex(c),.86+u-(x===15||y===15?.046:0)));
    }
    if(e)t.emitFromAlbedo(e);
  },!!e);
}
const bush=(n:string,p:number[])=>tile(n,t=>leaves(t,p,.115),false,true);
export const B={
  dark:paint('blackberry',0x2e1c38),choc:paint('cocoa',0x602436),cream:paint('vanilla',0xffe6b2),
  sugar:paint('sugar',0xfff9e1),pulp:paint('blush',0xff9aab),rose:paint('rose',0xf34a77),
  red:paint('jam',0xe92e39),cherry:paint('preserve',0x9f1738),butter:paint('butter',0xffca51),
  orange:paint('honey',0xf17b2b),haze:paint('shave',0x86dffa),turq:paint('drop',0x148e93),
  leaf:paint('rind',0x6eaf33),mint:paint('mint',0x67d3b4),sea:paint('sea',0x104660),
  light:paint('bulbs',0xffcd65,1.2),peel:paint('peel',0xff6340,.9),ice:paint('frost',0xa8e7ff,.55),
  bark:tile('beam',t=>planks(t,[0x833830,0x953a35,0xb2593d,0xb24b36],0x552534)),
  wood:tile('boards',t=>planks(t,[0xeb9c59,0xe88c4e,0xd47842,0xe58947],0x8b482f)),
  clay:tile('cotto',t=>bricks(t,8,4,[0xd93c2b,0xe74f2e,0xef6232,0xdc3a37],0x963031)),
  brick:tile('sea_brick',t=>bricks(t,8,4,[0x087079,0x249390,0x0d787c],0x144c62)),
  moss:bush('moss',[0x74bc39,0x45954a,0x96ca46,0x42843c]),
  lime:bush('lime',[0x155f49,0x0f8260,0x259969,0x1a6a59]),
  bloom:bush('bloom',[0xff788d,0xffaba9,0xffccd6,0xf94b78]),
  glass:tile('sash',t=>{
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const bar=x===0||y<2||x===15||y===15,ref=(x+y)%14;
      t.set(x,y,hex(bar?0x421f37:ref<3?0x46829a:0x255774));
    }
  }),
  pane:tile('oven',t=>{
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      if(x===0||y<2||x===15||y===15)t.set(x,y,hex(0x63263b));
      else {const c=mulc(hex(0xffad4c),.64+t.r(x>>2,y>>2)*.27+.014*y);t.set(x,y,c);t.emit(x,y,c);}
    }
  },true)
};
export function tree(g:Grid,x:number,y:number,z:number,height:number,id:number,pine=false) {
  g.box(x,y,z,x,y+height,z,B.bark);
  for(let j=0;j<(pine?6:5);j++){
    const r=pine?Math.ceil(4-j*.64):j===4?2:3;
    const cx=x+(pine?0:j%2?2:-2),cz=z+(pine?0:j%4>1?2:-2);
    const cy=y+height+(pine?2*j-5:j===4?2:j%3-2);
    for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
      if(a*a+b*b>r*r+1+h(a,j,b)*4)continue;
      g.box(cx+a,cy-1,cz+b,cx+a,cy+(h(a,j,b)>.42?1:0),cz+b,id);
      if(pine&&id!==B.moss)g.set(cx+a,cy+1,cz+b,B.sugar);
      if(!pine&&h(cx+a,cy,b+4)>.92)g.set(cx+a,cy-2,cz+b,id===B.bloom?B.rose:B.butter);
    }
  }
}
export function house(g:Grid,x:number,y:number,z:number,i:number,floors=2) {
  const wall=[B.butter,B.red,B.turq,B.pulp,B.orange,B.mint,B.rose,B.haze][i%8],
    roof=i%3===1?B.brick:B.clay,trim=roof===B.brick?B.sea:B.cherry;
  const top=y+8*floors+4;
  g.box(x-7,y,z-11,x+7,top,z,wall);
  for(const u of [-7,7])g.box(x+u,y,z,x+u,top,z+1,B.cream);
  for(let j=0;j<floors;j++){
    const l=y+8*j;
    g.box(x-7,l,z,x+7,l,z+1,trim);
    for(const w of [-4,0,4]){
      const glass=h(w,i,j)>.39?B.pane:B.glass;
      g.box(x+w-1,l+2,z,x+w+1,l+5,z,glass);
      g.box(x+w-1,l+6,z+1,x+w+1,l+6,z+1,B.cream);
      g.box(x+w,l+2,z,x+w,l+5,z,B.bark);
      g.box(x+w-1,l+1,z+1,x+w+1,l+1,z+1,B.wood);
      if(j>0)for(let f=-1;f<=1;f++)g.set(x+w+f,l+2,z+1,h(w,i,f)>.58?B.red:B.moss);
    }
  }
  for(let u=-7;u<=7;u++){
    const c=(u+7)%4<2?trim:B.sugar;
    g.box(x+u,y+6,z+1,x+u,y+6,z+2,c);g.box(x+u,y+4,z+3,x+u,y+5,z+3,c);
  }
  for(let j=0;j<=7;j++){
    g.box(x-8+j,top-1+j,z-12,x+8-j,top+j,z+1,roof);
    g.box(x-8+j,top-1+j,z+2,x+8-j,top+j,z+2,(u,v)=>Math.abs(u-x)>=7-j?B.sugar:wall);
  }
  g.box(x-1,top+1,z+2,x+1,top+3,z+2,B.pane);
  g.box(x+3,top+3,z-7,x+4,top+8,z-6,B.bark);g.box(x+2,top+9,z-8,x+5,top+9,z-5,trim);
}
export function city() {
  const g=new Grid('Bonbon Quay');
  for(let j=0;j<3;j++)for(let i=0;i<13;i++){
    const z=-j*27-Math.floor(h(i,j,0)*5),x=(i-6)*16+(j%2)*8;
    house(g,x,-3+j*7,z,i+3*j,1+Math.floor(h(i,j,42)*3));
    if(i%2)tree(g,x+7,-2+j*7,z+6,9+i%3,i%3?B.moss:B.bloom);
  }
  g.box(-109,-6,-78,109,-4,8,B.sea);
  g.box(-109,-3,-4,109,-3,8,B.wood);
  for(let x=-104;x<107;x+=5)g.box(x,-7,8,x,0,8,B.bark);
  return g;
}
export function counter(){
  const g=new Grid('Two Spoons');
  g.box(-42,-3,-34,41,-1,8,(x,_,z)=>((x>>1)+(z>>1))%2?B.cream:B.turq);
  g.box(-36,-1,-25,35,27,-24,B.brick);
  for(let k=-3;k<=3;k++){
    const x=k*9;
    g.box(x-4,3,-23,x+4,25,-23,B.bark);g.box(x-3,4,-22,x+3,24,-22,k%2?B.glass:B.pane);
    for(const y of [6,13,20]){
      g.box(x-4,y,-22,x+4,y,-19,B.wood);
      for(let i=-3;i<=3;i+=2){
        const col=[B.mint,B.red,B.orange,B.ice,B.rose,B.cream][Math.floor(h(k,y,i)*6)];
        const l=2+Math.floor(3*h(i,y,k));
        g.box(x+i,y+1,-20,x+i,y+l,-20,col);g.set(x+i,y+l+1,-20,B.butter);
      }
    }
  }
  for(let x=-33;x<33;x++){
    const c=Math.floor((x+33)/3)%2?B.red:B.sugar;
    g.box(x,25,-22,x,27,-16,c);g.box(x,23,-15,x,25,-11,c);
    g.box(x,21,-10,x,23,-7,c);g.box(x,19+(x%3===0?0:1),-6,x,21,-6,c);
    g.box(x,-6,5,x,5,8,x%6===0?B.cherry:B.red);
  }
  g.box(-34,6,4,33,6,9,B.cream);g.box(-34,5,9,33,5,9,B.butter);
  for(const side of [-1,1]){
    for(let j=0;j<3;j++)g.box(side*26-j,0,-7,side*26-j,24,-5,B.bark);
    g.box(side*24,1,-16,side*24,18,-16,B.light);
    tree(g,side*36,0,-10,16,B.bloom);
    for(let k=0;k<13;k++)g.box(side*(27-k),19+(k%2),-5,side*(27-k),19-Math.floor(h(side,k,7)*6),-4,k%2?B.moss:B.lime);
  }
  return g;
}
