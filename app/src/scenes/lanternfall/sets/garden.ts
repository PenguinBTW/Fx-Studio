// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Grid } from '../../../engine/voxel/core/grid';
import { hash3 as r } from '../../../engine/voxel/core/math';
import { B } from './tiles';
import { blossom, inn } from './canal';

const {abs,sin,cos,floor,round,PI}=Math;

export function ferry() {
  const g=new Grid('folded paper ferry');
  for(let i=-27;i<=27;i++) {
    const end=abs(i)/27, rise=floor(13*end**3), half=round(13*(1-end**2));
    g.box(-half,-5+rise,i,half,-4+rise,i,B.sand);
    g.box(-half,-3+rise,i,half,-1+rise,i,B.opal);
    for(const side of [-1,1]) {
      const h=round(1+end**3*4);
      for(let y=0;y<h+3;y++) {
        const x=side*(half+floor(y*.63));
        g.box(x,-2+rise+y,i,x+side,-2+rise+y,i,y===h+2?B.trim:y===h+1?B.red:B.opal);
      }
      if(abs(i)===17)g.box(half*side,2+rise,i,half*side,13+rise,i,B.ember);
    }
  }
  for (const x of [-9,9]) {
    g.box(x-1,11,16,x+1,15,18,B.hot);
    g.box(x-1,12,16,x+1,14,18,B.paper);
    g.box(x-1,16,16,x+1,16,18,B.ember);
  }
  for(const [x,y] of [[0,0],[1,0],[-1,0],[0,-1],[0,1]])g.set(x,9+y,28,B.paper);
  return g;
}

export function garden() {
  const g=new Grid('jade spillway');
  for(const d of [-1,1]) {
    for(let z=-131;z<29;z++) {
      const edge=15+round(2*sin(z*.23)+1.7*cos(z*.38))+(z>=-61&&z<=-8?5:0);
      for(let i=edge;i<36;i++) {
        const x=i*d,y=floor(.25*(i-edge)+r(x,z,2)*2);
        g.box(x,-1,z,x,y,z,B.rock);g.set(x,y+1,z,r(x,z,7)<.3?B.lagoon:B.moss);
        if(r(x,z,1)<.12)g.set(x,y+2,z,r(x,z,4)<.24?B.paper:B.blush);
      }
      if(z%8===0){
        const x=Math.max(16,edge)*d;
        g.box(x,0,z,x,4,z,B.trunk);
        g.box(x-1,5,z-1,x+1,5,z+1,B.ember);
        g.box(x-1,6,z-1,x+1,7,z+1,B.honey);
        g.box(x-2,8,z-2,x+2,8,z+2,B.tile);g.set(x,9,z,B.trim);
      }
    }
    for(let i=0;i<12;i++) {
      const x=d*(21+i%3*4), z=19-13*i, tall=12+round(r(i,d,2)*13);
      blossom(g,x,4,z,tall,!(i%3));
      for(let j=0;j<10;j++) {
        const X=x-d*(6+round(6*r(i,d,j))),Z=z+round(9*r(j,2,i)-4);
        const top=tall+2,bot=top-5-round(9*r(j,5,i));
        g.box(X,top,Z,x,top,Z,B.jade);
        g.box(X,bot,Z,X,top,Z,(_,y)=>r(X,y,Z)<.46?B.jade:B.mint);
        if(j%2===0)g.set(X,bot-1,Z,B.hot);
      }
      if(i%2)inn(g,d*43,4,z,6,3,true);
    }
    for(let i=0;i<58;i++) {
      const x=d*(10+round(5*r(i,9,d))),z=20-floor(140*r(i,0,d));
      const size=1+round(r(i,3,d)*2);
      for(let a=-size;a<=size;a++)for(let b=-size;b<=size;b++)
        if(a*a+b*b<=size*size+1 && (a!==0 || b<=0))g.set(x+a,0,z+b,B.jade);
      if(i%2)continue;
      for(let j=0;j<8;j++){
        const a=j*PI/4;
        g.set(x+round(cos(a)),1,z+round(sin(a)),B.rose);
        if(j%2===0)g.set(x+round(2*cos(a)),2,z+round(2*sin(a)),B.blush);
      }
      g.set(x,2,z,B.paper);
    }
  }
  inn(g,0,1,-144,13,6,true);
  return g;
}

// A globe made of individually tiered coastlines, snow caps and warm evening lights.
export function blueMarble() {
  const land=new Grid('living Earth'), clouds=new Grid('moving cloud belt');
  const R=24;
  for(let x=-R-3;x<=R+3;x++)for(let y=-R-3;y<=R+3;y++)for(let z=-R-3;z<=R+3;z++) {
    const d=Math.hypot(x,y,z);
    if(d<R-2 || d>R+3)continue;
    const a=Math.atan2(x,z), b=Math.asin(y/d);
    const h=.45*sin(4*a+3*b)+.4*cos(8*b-2*a)+.23*cos(6*a+sin(b*9))+.14*sin(b*19+a*7)+r(x,y,z)*.13;
    const polar=abs(y)>21+r(x,y,z)*2;
    if(d<=R+(h>.22||polar?1:0)) {
      const c=polar?B.opal:h>.84?B.sand:h>.22?(r(x,y,z)<.034?B.hot:h>.5?B.moss:B.lagoon):h>.05?B.aqua:B.tide;
      land.set(x,y,z,c);
    }
    if(d>R+2 && abs(y)<20 && sin(14*b+sin(a*5))+cos(7*a-3*b)+.64*sin(21*b-3*a)>1.48)
      clouds.set(x,y,z,B.opal);
  }
  return {land,clouds};
}

export function observatory() {
  const g=new Grid('midnight orrery');
  for(let i=-28;i<=28;i++)for(let j=-28;j<=28;j++) {
    const d=Math.hypot(i,j),q=floor(d);
    if(d>=28)continue;
    const rim=[6,11,19,21,26].includes(q);
    const ray=abs(sin(Math.atan2(i,j)*8))<.09;
    g.box(i,-4,j,i,-1,j,rim?B.trim:ray?B.paper:(i+j)%4?B.blue:B.tile);
    if(q===27 && (i+j)%3===0)g.box(i,-9,j,i,-2,j,B.ember);
  }
  for(let i=0;i<32;i++) {
    const a=i*PI/16,x=round(78*sin(a)),z=round((cos(a)>0?107:78)*cos(a));
    const h=i%2?31:54;
    g.box(x-3,-54,z-3,x+3,h,z+3,B.night);
    for(let y=-48;y<h-2;y+=9) {
      g.box(x-4,y,z-4,x+4,y,z+4,B.trim);
      g.box(x-3,y+1,z-3,x+3,y+2,z+3,B.honey);
    }
    g.box(x-5,h,z-5,x+5,h+1,z+5,B.pine);
    g.box(x-2,h+2,z-2,x+2,h+6,z+2,B.hot);
    g.box(x,h+7,z,x,h+11,z,B.paper);
  }
  return g;
}
