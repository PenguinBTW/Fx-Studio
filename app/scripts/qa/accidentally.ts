// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { SolidQuery, project } from '../../src/engine/voxel/core/qa';
import { poseApply, qYaw, smooth, type V3, type Pose } from '../../src/engine/voxel/core/math';
import { partPoses } from '../../src/engine/voxel/core/rig';
import { linesFromJSON } from '../../src/engine/voxel/core/lyrics';
import score from '../../public/data/accidentally/lyrics.json';
import { signPose, signLetters } from '../../src/scenes/accidentally/marquee';
import { clock, lens, place, edges, changes, card, dish, wheelTurn, type SetName } from '../../src/scenes/accidentally/clock';
import { act } from '../../src/scenes/accidentally/duet';
import { counter, city } from '../../src/scenes/accidentally/plaster';
import { room, castle } from '../../src/scenes/accidentally/palace';
import { garden } from '../../src/scenes/accidentally/postcards';
import { avenue } from '../../src/scenes/accidentally/orchard';
import type { Grid } from '../../src/engine/voxel/core/grid';

export function qaSpec(){
  const short=process.argv.includes('--vertical'),duration=short?44:189;
  const time=(u:number)=>clock(u,short),cam=(u:number)=>lens(time(u),short);
  const solid=new SolidQuery(),town=city();
  function grid(id:SetName,g:Grid,scale:number,at:(t:number)=>V3|null,angle=(t:number)=>0){
    let prev=-1,cache:Pose|null=null;
    solid.add({name:g.name,grid:g,pose:u=>{
      if(u===prev)return cache;
      const t=time(u),p=place(t)===id?at(t):null;
      prev=u;cache=p?{p,s:scale,q:qYaw(angle(t))}:null;return cache;
    }});
  }
  grid('cafe',counter(),.146,()=>[0,0,0]);
  grid('cafe',town,.48,()=>[0,-3.92,-18]);
  grid('port',town,.52,()=>[0,-.78,-95]);
  for(const i of [-1,1])grid('port',town,.52,()=>[i*12.6,-.18,-49],()=>-i*1.571);
  for(const id of ['rail','loft','fair'] as const){
    grid(id,town,.51,()=>[0,-4.3,-24]);
    for(const i of [-1,1])grid(id,town,.51,()=>[i*27,-4.5,-3],()=>-i*1.06);
  }
  for(let i=0;i<4;i++){
    const angle=(t:number)=>.55*wheelTurn(t-.243)+.12*t+Math.PI*.5*i;
    grid('dance',town,.256,t=>[-16*Math.sin(angle(t)),-.67-8*smooth(53.25,58.2,t),-16*Math.cos(angle(t))],angle);
  }
  for(const season of [true,false]){
    const g=avenue(season);
    for(let k=0;k<2;k++)grid('hill',g,.42,t=>{
      const shift=smooth(64.8,65.61,t);
      if((season?shift===1:shift===0)||dish(t)===1)return null;
      return [0,-36*dish(t)+(season?-shift:shift-1)*1.7,((t-60)*9.54+14)%(162*.42)-14-k*162*.42];
    });
  }
  if(!short){
    const island=castle();
    grid('loft',room(),.232,()=>[0,0,0]);
    grid('up',island,.392,t=>[0,2+11.44*smooth(110.63,118.69,t),-26]);
    grid('cards',town,.29,t=>[0,6].includes(card(t))?[0,-1.23,-11]:null);
    grid('cards',garden(),.335,t=>card(t)===1?[0,0,0]:null);
    grid('cards',garden(true),.387,t=>card(t)===3?[0,0,0]:null);
    grid('cards',island,.285,t=>card(t)===7?[0,-4.63,-14]:null);
  }
  solid.boxes.push(u=>{
    const t=time(u),id=place(t);
    const extent=id==='dance'||id==='disc'?8.7:id==='soda'?22:id==='cards'?[13,0,0,0,25,3,19,9][card(t)]:0;
    return extent?[{name:id+' floor',min:[-extent,-.25,-extent],max:[extent,0,extent]}]:[];
  });
  const chars=[-1,1].map(i=>({name:i===1?'Nell':'Kit',at:(u:number)=>{
    const a=act(time(u),i,short);
    // The red-and-yellow postcard is a screen-print without a physical floor.
    if(place(time(u))==='cards'&&card(time(u))===2)a.grounded=false;
    return a;
  }}));
  const cuts=short?[17.7-1/120,37.65-1/120]:[...edges,...changes.slice(1)];
  // Camera-carried type has exact projected bounds in render.ts motion.
  // The sign is fixed to the house; ray test its front cells as well.
  const line=linesFromJSON(score)[48];
  const words=short?[]:signLetters(line).probes.map(probe=>({
    ...probe,line:48,text:line.words[probe.word].text,
    pts:(t:number)=>probe.pts.map(p=>poseApply(signPose(t),p))
  }));
  return {cam,solid,chars,cuts,words,from:0,to:duration-1/60,stats:{duration,short,grids:solid.srcs.length}};
}

// Separate face-safe test: the centre of each face must stay in the action
// area even while the characters roll and change their distance to the lens.
if(import.meta.main){
  const {cam,chars,stats,to}=qaSpec(),{short}=stats;
  const bad=new Map<string,number[]>(),track=[];
  for(let j=0;j<=Math.round(60*to);j++){
    const u=j/60,t=clock(u,short),c=cam(u);
    const heads=[];
    for(const char of chars){
      const a=char.at(u);if(!a.visible)continue;
      const p=poseApply(partPoses(a.pl,a.pose).head,[0,4,2]);
      const [x,y]=project(c,short?9/16:16/9,p);
      const h=(1+x)/2,v=(1-y)/2;
      heads.push([h,v]);
      if(h<(short?.056:.05)||h>(short?.82:.95)||v<(short?.15:.05)||v>(short?.75:.95)){
        const key=place(t)+char.name;
        const a=bad.get(key)??[u,0,0,1,0,1,0];
        a[1]=u;a[2]++;a[3]=Math.min(h,a[3]);a[4]=Math.max(h,a[4]);a[5]=Math.min(v,a[5]);a[6]=Math.max(v,a[6]);
        bad.set(key,a);
      }
    }
    track.push({u,id:place(t),p:c.p,l:c.l,heads});
  }
  await Bun.write(`../.fx/captures/accidentally/check/${short?'short':'wide'}_path.json`,JSON.stringify(track));
  console.log('Face margin failures:',JSON.stringify(Object.fromEntries(bad)));
}
