// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Grid } from '../../../engine/voxel/core/grid';
import { hash3 as rnd } from '../../../engine/voxel/core/math';
import { B } from './tiles';

export const DESK = 1/16, ROOM = 1/4;
export function attic() {
  const g=new Grid('attic'), d=new Grid('writing desk');
  g.box(-28,-1,-28,28,-1,18,B.oak);
  g.box(-28,0,-25,28,26,-25,B.blue);
  g.box(-28,21,-25,28,21,18,B.pine);
  for(const s of [-1,1]) {
    g.box(s*23,0,-25,s*24,21,16,B.oak);
    g.box(s*6,0,-25,s*6,20,-24,B.oak);
    // Overfilled bookcases either side of the dormer.
    for (let row=0;row<4;row++) {
      const y=1+5*row;
      g.box(s*8,y,-24,s*22,y,-20,B.pine);
      g.box(s*8,y-1,-24,s*8,y+4,-20,B.oak);
      for (let j=0;j<13;j++) {
        const i=s*(9+j), h=2+Math.floor(3*rnd(i,row,7));
        const col=[B.ember,B.aqua,B.wall,B.silk,B.desk,B.red,B.blue,B.jade][Math.floor(8*rnd(i,row,6))];
        g.box(i,y+1,-23,i,y+h,-21,col);
        if (h>2) g.set(i,y+2,-21,B.trim);
      }
    }
    for(let i=0;i<6;i++) {
      g.box(s*(6-i),16+i,-25,s*(6-i),16+i,-23,B.oak);
      g.box(s*(7-i),12+i,-24,s*(7-i),19+i,-22,i%2?B.ember:B.silk);
    }
    g.box(s*7,1,-24,s*7,15,-22,B.silk);
    g.box(s*6,1,-23,s*6,12,-22,B.ember);
    g.box(s*7,7,-22,s*6,7,-22,B.trim);
  }
  g.box(-5,4,-25,5,15,-25,0);
  g.box(-6,3,-24,6,3,-21,B.desk);
  g.box(-5,10,-25,5,10,-25,B.pine);
  g.box(1,4,-25,1,15,-25,B.pine);
  for(let i=-9;i<10;i++) {
    const y=Math.floor(4+7*rnd(i,3,92));
    g.box(i*3,0,-44,i*3+2,y,-43,B.blue);
    if(i%2) g.set(i*3+1,y-1,-43,B.paper);
  }

  d.box(-72,10,-10,72,11,24,B.desk);
  d.box(-72,8,21,72,10,24,B.oak);
  // A huge midnight-blue storybook. The embossed lines sit just proud of the spine.
  d.box(-23,13,-8,11,17,9,B.pages);
  for(const y of [12,18]) d.box(-24,y,-9,12,y,10,B.blue);
  d.box(-24,13,10,12,17,10,B.night);
  for (const x of [-23,-20,8,11]) d.box(x,12,10,x,18,10,B.trim);
  d.box(-23,13,11,-21,15,11,B.red);
  d.set(-22,12,11,B.red);
  // Pen tin, pencils, ink bottle and folded notes.
  d.box(17,12,-3,22,18,2,B.aqua);
  d.box(17,18,-3,22,18,2,B.trim);
  for(let i=0;i<5;i++) {
    const x=18+i%3, z=i>2?1:-1, y=[23,26,22,24,21][i];
    d.box(x,19,z,x,y,z,[B.ember,B.red,B.trim,B.rose,B.blue][i]);
    d.set(x,y+1,z,B.wall); d.set(x,y+2,z,B.night);
  }
  d.box(14,12,5,17,14,8,B.blue); d.box(15,15,6,16,15,7,B.trim);
  d.box(18,12,9,28,12,14,B.pages);
  d.box(-41,12,3,-29,13,13,B.ember);
  d.box(-40,14,3,-29,14,12,B.pages);
  d.box(-41,15,3,-29,15,13,B.pine);
  // Pot and cascading succulent by the lamp.
  d.box(-32,12,-5,-27,16,0,B.red);
  d.box(-33,16,-6,-26,17,1,B.rose);
  for(let i=0;i<23;i++){
    const x=-30+Math.round(Math.cos(i*2.4)*(i%6)),z=-2+Math.round(Math.sin(i*2.4)*(i%6));
    d.box(x,18,z,x+1,18+Math.floor((6-i%6)*rnd(i,43,9)*1.5),z+1,i%3===0?B.mint:B.jade);
  }
  for(const s of [-1,1]) {
    const x=s*40;
    d.box(x-4,12,-7,x+4,13,1,B.blue);
    d.box(x,14,-3,x,34,-3,B.trim);
    for(let y=25;y<36;y++) {
      const r=7-Math.floor((y-25)/3);
      d.box(x-r,y,-3-r,x+r,y,-3+r,y===25 || y===35 ? B.ember : B.paper);
    }
  }
  return {room:g,desk:d};
}
