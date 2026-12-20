// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Grid } from '../../../engine/voxel/core/grid';
import { hash3 as rnd, type V3 } from '../../../engine/voxel/core/math';
import { B } from './tiles';

const { abs, floor, sin, max, round } = Math;

export function blossom(g: Grid, x: number, y: number, z: number, h: number, green: boolean) {
  const col = green ? [B.jade,B.jade,B.mint] : [B.cherry,B.pink,B.blush];
  g.box(x,y,z,x,y+h,z,B.trunk);
  for (let b=0;b<7;b++) {
    const a=b*2.4+z, r=b===0?0:2+floor(rnd(x,z,b)*h*.42);
    const X=x+round(Math.cos(a)*r), Z=z+round(sin(a)*r), Y=y+h-floor(r*.7)+round(rnd(x,b,z)*2);
    for(let i=0;i<=r;i++) {
      const u=round(x+Math.cos(a)*i), v=round(z+sin(a)*i);
      g.box(u,Y-r+i-1,v,u,Y-r+i,v,B.trunk);
    }
    const s=2+floor(h*.19);
    for (let dx=-s;dx<=s;dx++) for(let dz=-s;dz<=s;dz++) for(let dy=-2;dy<=2;dy++) {
      const k=rnd(X+dx,Y+dy,Z+dz);
      if(dx*dx+dz*dz+dy*dy*2.6> s*s*(.68+.46*k)) continue;
      const c=col[dy>0 && k>.3?2:dy<0 && k<.68?0:1];
      g.put(X+dx,Y+dy,Z+dz,c);
      if(dy===-1 && k>.927) g.box(X+dx,Y-2,Z+dz,X+dx,Y-2-floor(rnd(dx,dz,b)*3),Z+dz,c);
    }
  }
}

// Square hip roofs: upturned corners, diagonal ridges, double eaves and finials.
function roof(g:Grid,x:number,y:number,z:number,r:number,accent:number,grand:boolean) {
  for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++) {
    const d=max(abs(i),abs(j)), edge=d===r, spine=abs(i)===abs(j);
    const h=y+floor((r-d)*.52)+floor(2.7*(abs(i*j)/(r*r))**3);
    const e=spine?accent:edge?B.aqua:B.tile;
    g.set(x+i,h,z+j,e);
    g.set(x+i,h-1,z+j,edge?B.ember:B.oak);
    if (edge && (spine || (i+j)%3===0)) g.set(x+i,h-1,z+j,accent);
    if (edge && spine) {
      g.set(x+i,h+1,z+j,accent);
      g.set(x+i,h-2,z+j,B.hot);
    }
    if (grand && spine && d>r*.45) g.set(x+i,h+1,z+j,B.trim);
  }
}

export function inn(g:Grid,x:number,y:number,z:number,r:number,n:number,grand=false) {
  const base=grand?B.ember:rnd(x,z,87)>.5?B.pine:B.oak;
  const step=grand?8:6;
  for(let k=0;k<n;k++) {
    const R=max(2,r-(grand?k:0)), Y=y+k*step;
    const lamp=[B.shoji,B.honey,B.peach][floor(rnd(x,k,z)*3)];
    for(let i=-R;i<=R;i++) for(let j=-R;j<=R;j++) {
      if(max(abs(i),abs(j))!==R) continue;
      const post=abs(i)===abs(j) || (i+j+2*R)%4===0;
      g.box(x+i,Y,z+j,x+i,Y+step-1,z+j,post?base:B.wall);
      if(!post) g.box(x+i,Y+1,z+j,x+i,Y+step-4,z+j,(i+j+R)%7===0?B.ember:lamp);
      g.set(x+i,Y,z+j,grand?B.red:base);
      g.set(x+i,Y+step-3,z+j,base);
    }
    for (const dir of [-1,1]) {
      const q=dir*(R+1);
      g.box(x+q,Y-1,z-R-1,x+q,Y-1,z+R+1,B.pine);
      g.box(x-R-1,Y-1,z+q,x+R+1,Y-1,z+q,B.pine);
      g.box(x+q,Y,z-R,x+q,Y,z+R,B.rail);
      g.box(x-R,Y,z+q,x+R,Y,z+q,B.rail);
      for (const b of [-1,1]) {
        g.box(x+q,Y,z+q*b,x+q,Y+step-3,z+q*b,B.red);
        g.set(x+q,Y+step-4,z+q*b,B.trim);
        g.set(x+q,Y,z+q*b,B.hot);
      }
    }
    roof(g,x,Y+step-2,z,R+2,grand?B.trim:B.aqua,grand);
  }
  if (grand) {
    const h=y+step*n;
    g.box(x,h,z,x,h+7,z,B.trim);
    for(let i=0;i<3;i++) g.box(x-1,h+2*i,z-1,x+1,h+2*i,z+1,i===2?B.hot:B.red);
    g.set(x,h+8,z,B.paper);
  }
}

export function canal() {
  const g=new Grid('lantern canal'), cords: [V3,V3,number][]=[];
  for (let side of [-1,1]) {
    for (let z=-92;z<52;z++) {
      const w=9+round(1.4*sin(z*.19));
      g.box(side*w,-1,z,side*66,1,z,B.stone);
      g.box(side*w,2,z,side*(w+3),2,z,B.pine);
      if(z%5===0) {
        g.box(side*w,0,z,side*w,4,z,B.oak);
        g.set(side*w,5,z,B.hot);
        g.box(side*(w-1),0,z,side*(w-1),2,z,B.oak);
      } else g.set(side*w,3,z,B.rail);
      if(z%13===1 || z%13===-7) g.box(side*(w-3),1,z,side*w,1,z+3,B.desk);
    }
    for (let row=0;row<3;row++) for(let j=0;j<10;j++) {
      const z=36-j*14+round(3*sin(row+j*7+side)), x=side*(19+row*16+floor(rnd(j,side,row)*3));
      const y=3+row*5+floor(rnd(j,x,side)*3);
      g.box(x-8,1,z-7,x+7,y-1,z+6,B.stone);
      inn(g,x,y,z,4+floor(rnd(z,side,row)*2),1+floor(rnd(x,z,92)*3)+(row===2?1:0));
      if(j%2===0 || row<2) blossom(g,x-7*side,y,z+5,5+floor(rnd(x,z,3)*6),rnd(z,x,j)<.44);
    }
    for (let j=0;j<8;j++) {
      const z=32-j*12, x=side*(9+round(1.4*sin(z*.19)));
      if(j%3===0) blossom(g,x,3,z,6,j===0);
      else g.box(x,3,z,x,4,z+2,j%2?B.pink:B.mint);
    }
    // Sawtooth silhouettes disappear into the blue aerial perspective.
    for (let j=0;j<29;j++) {
      const x=side*(15+floor(rnd(j,3,side)*101)), z=-112-floor(rnd(j,4,side)*32);
      const h=19+floor(rnd(j,5,side)*43);
      for (let i=0;i<10;i++) g.box(x-11+i,0,z-11+i,x+11-i,round(h*(.52+i*.053)),z+11-i,B.rock);
    }
  }
  g.box(-14,0,-89,14,3,-58,B.stone);
  inn(g,0,4,-73,9,5,true);
  for(const side of [-1,1]) {
    inn(g,side*24,6,-97,7,4,true);
    blossom(g,side*9,4,-60,10,false);
    for(let i=0;i<7;i++) g.box(-6+i,1+i,-58-i,6-i,1+i,-58-i,B.ember);
  }
  for(const z of [-45,40]) for(let i=-12;i<=12;i++) {
    const h=3+round(3*(1-i*i/144));
    for (const side of [-1,1]) {
      g.box(i,h-1,z-2,i,h,z+2,B.red);
      g.set(i,h+1,z+side*2,B.rail);
      if(i%4===0) g.set(i,h+2,z+side*2,B.paper);
      if(abs(i)>7) g.box(i,0,z+side*2,i,h,z+side*2,B.ember);
    }
  }
  for(const z of [-52,-33,-15,-3,12,19]) {
    const h=z===12?18:z===19?17:12;
    for (const side of [-1,1]) g.box(10*side,2,z,10*side,h,z,B.red);
    cords.push([[-9.5,h+.25,z+.5],[10.5,h+.25,z+.5],2.3]);
  }
  return {g,cords};
}

export function wake(x:number,y:number,z:number,id:number): [number,number] | null {
  if (id===B.hot || id===B.paper || id===B.trim || id===B.sky) return [-20,50];
  if (id!==B.shoji && id!==B.peach && id!==B.honey) return null;
  const r=rnd(floor(x/4),floor(y/5),floor(z/5));
  const arrival=10.95+Math.hypot(x*.9, y*.45, (z-23)*.65)*.011 + .16*r;
  return [r<.17?-20:arrival,50];
}
