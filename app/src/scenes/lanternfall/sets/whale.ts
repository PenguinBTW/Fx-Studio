// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Grid } from '../../../engine/voxel/core/grid';
import { hash3 as r } from '../../../engine/voxel/core/math';
import { B } from './tiles';

// 0.14 m cells. The crown flattens to a small riding platform at y = 14.
export function leviathan() {
  const g=new Grid('the sky ferry'),fin=new Grid('wing'),tail=new Grid('flukes');
  const {sin,abs,round,sqrt}=Math;
  for(let z=-55;z<=34;z++){
    const w=z<0?Math.max(2,18+z*.327):18*sqrt(1-(z/34.8)**3);
    const h=z<0?Math.max(2,14+z*.241):14*sqrt(1-(z/35)**4);
    const mid=round(5*(Math.min(0,z)/55)**2);
    for(let x=-18;x<=18;x++) {
      if(abs(x)>w)continue;
      const d=sqrt(1-(x/w)**2),bot=mid-round(h*d), top=mid+round(h*d)-1;
      const smile=mid-4+round(3*(x/16)**2);
      for(let y=bot;y<=top;y++){
        let c=y<smile?B.opal:y<smile+3?B.lagoon:y<mid+6?B.tide:B.deep;
        if(y===smile && z>=22)c=B.ink;
        if(y<smile-2 && abs(x)%4===1 && z>20)c=B.pearl;
        if(y>=mid && r(x>>1,y>>1,z>>1)<.054)c=B.sky;
        if(z<1 && z>-5 && y>=mid-4)c=z===-3?B.paper:B.trim;
        if(y===top && abs(x)<5 && z>=-1 && z<=14)c=abs(x)===4||z===14?B.trim:B.velvet;
        g.set(x,y,z,c);
      }
    }
  }
  for(const side of [-1,1]) {
    for(let x=8;x<=13;x++)for(let y=0;y<=6;y++){
      const edge=(x===8||x===13)&&(y===0||y===6);
      if(edge)continue;
      const z=round(34.8*Math.cbrt(1-(x/18)**2));
      g.box(x*side,y,z-3,x*side,y,z+1,y===0?B.aqua:B.ink);
      if((x===9||x===10) && (y===4||y===5) || x===12&&y===2)g.set(x*side,y,z+2,B.paper);
      if(x>=11&&x<=13&&y<2)g.set(x*side,-1-y,z+1,B.rose);
    }
    g.box(side*5,12,2,side*5,17,2,B.pine);
    g.box(side*5,17,2,side*5,18,2,B.paper);
    g.box(side*5,19,2,side*5,19,2,B.trim);
  }
  for(let x=0;x<=24;x++){
    const z=-round(x*.4+.027*x*x),w=round(8*(1-x/26)),y=round(x*x*.014);
    for(let i=-w;i<=w;i++)fin.box(x,y-1,z+i,x,y+1,z+i,
      i===w?B.pearl:i===w-1?B.sky:i===-w?B.trim:(i+x)%7?B.tide:B.lagoon);
    for(const side of [-1,1])
      tail.box(side*x,y,-round(x*.69)-w,side*x,y+2,-round(x*.69)+w,x>19?B.pearl:x%5===0?B.lagoon:B.tide);
  }
  return {g,fin,tail};
}
