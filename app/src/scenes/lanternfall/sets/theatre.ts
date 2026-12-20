// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Grid } from '../../../engine/voxel/core/grid';
import { hash3 as r } from '../../../engine/voxel/core/math';
import { B } from './tiles';
import { blossom, inn } from './canal';

const {sin,cos,PI,round,abs}=Math;
export function theatre() {
  const g=new Grid('wind-up theatre');
  for(let x=-74;x<=74;x++) {
    const z=-53+round(x*x/146),fold=round(2*sin(x*.66));
    const velvet=fold>0?B.red:fold===0?B.ember:B.velvet;
    g.box(x,-6,z+fold,x,90,z+fold,abs(x)>34?velvet:B.night);
    const y=55+round(13*abs(sin(x*.057)));
    g.box(x,y,z+fold+5,x,96,z+fold+6,velvet);
    g.box(x,y-2,z+fold+6,x,y-1,z+fold+6,B.trim);
    if(x%6===0)g.box(x,y-6,z+fold+6,x,y-3,z+fold+6,B.paper);
    if(abs(x)<32 && x%5===0) {
      const h=round(21*r(x,7,3)+14);
      g.box(x,h,z+1,x,y,z+1,B.trim);
      for(let i=-3;i<=3;i++) {
        g.set(x+i,h,z+2,B.trim);g.set(x,h+i,z+2,B.trim);
        if(abs(i)<2)g.box(x+i,h-1,z+2,x+i,h+1,z+2,B.paper);
      }
    }
    for(const y of [1,5,39,44])g.box(x,y,z+3,x,y+1,z+5,B.trim);
    if(x%4===0)g.set(x,3,z+6,B.hot);
  }
  for(let i=-51;i<=51;i++)for(let j=-46;j<=51;j++) {
    const d=Math.hypot(i,j);
    if(d>51)continue;
    const q=round(d);
    const col=q===50||q===36?B.trim:q===38?B.paper:d>37?B.night:(Math.floor((i+2)/5)+Math.floor(j/5))%2?B.silk:B.blue;
    g.box(i,-3,j,i,-1,j,col);
    if(d>49)g.box(i,-10,j,i,-4,j,B.ember);
  }
  for(const d of [-1,1]){
    for(let i=0;i<5;i++) {
      const x=d*(36+6*i),z=-29+6*i,h=52-i*6;
      g.box(x-2,-3,z-2,x+2,h,z+2,B.pine);
      for(const y of [0,7,12,h-7,h])g.box(x-3,y,z-3,x+3,y+1,z+3,B.trim);
      g.box(x-1,14,z+3,x+1,h-9,z+3,B.honey);
    }
    for(const z of [-35,-9,8])blossom(g,d*(z===-35?28:43),0,z,14+round(7*r(d,z,3)),false);
    for(let i=0;i<6;i++){
      const x=d*(16+i*4),h=4+round(14*r(i,d,5));
      g.box(x-1,0,-32,x+1,h,-30,B.desk);g.box(x-1,h,-32,x+1,h,-30,B.trim);
    }
  }
  return g;
}

export function fox() {
  const g=new Grid('fox');
  g.box(-4,4,-7,4,10,6,B.apricot);g.box(-3,4,-6,3,5,7,B.opal);
  g.box(-5,7,4,5,15,12,B.apricot);g.box(-5,7,12,5,9,12,B.opal);
  g.box(-2,7,13,2,9,15,B.opal);g.box(-1,9,15,1,10,15,B.ink);
  for(const d of [-1,1]){
    g.box(d*3,10,13,d*4,11,13,B.ink);g.set(d*4,11,13,B.opal);
    g.box(d*3,16,5,d*5,19,7,B.ink);g.box(d*3,16,8,d*4,17,8,B.blush);
    for (const z of [-5,5]){
      g.box(d*2,0,z-1,d*4,4,z+1,B.ember);
      g.box(d*2,0,z-1,d*4,1,z+1,B.ink);
    }
  }
  for(let i=0;i<13;i++){
    const y=7+round(i*.69);
    g.box(-2,y-1,-6-i,2,y+3,-6-i,i>8?B.opal:B.apricot);
  }
  return g;
}

export function sock(left:boolean) {
  const g=new Grid('dancing stocking');
  for(let y=0;y<17;y++) {
    const c=y>13 || y<2?B.opal:(y%5<2?B.trim:left?B.lagoon:B.red);
    const w=y>13?4:3;
    g.box(-w,y,-3,w,y,y<6?6:3,c);
    if(y<5)g.box(-3,y,6,3,y,8,B.opal);
  }
  for(const d of [-1,1])g.box(2*d,10,4,2*d,11,4,B.ink);
  g.box(-1,8,4,1,8,4,B.ink);
  return g;
}

export function skyIsle(seed:number) {
  const g=new Grid('hanging garden'),radius=13+seed*2;
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++) {
    const p=Math.hypot(i,j)/radius, h=round((1-p)*19+6*r(i,j,seed)+3*sin(i*.38)*cos(j*.47));
    if(p>1-r(i,j,seed)*.075 || h<1)continue;
    g.box(i,-h,j,i,-1,j,B.rock);g.set(i,-1,j,B.stone);g.set(i,0,j,r(i,j,4)>.38?B.moss:B.jade);
    if(p>.75 && r(i,j,65)<.19) {
      const n=round(10*r(i,j,3));
      g.box(i,-h-n,j,i,0,j,B.jade);g.set(i,-h-n-1,j,B.hot);
    }
  }
  inn(g,0,2,0,5+seed,2+seed,true);
  for(let i=0;i<7;i++){
    const a=i*2*PI/7;
    blossom(g,round(sin(a)*(radius-3)),1,round(cos(a)*(radius-3)),7+round(7*r(i,seed,4)),i%3===0);
  }
  return g;
}
