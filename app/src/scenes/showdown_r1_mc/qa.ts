// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { checkCamera, checkChars, checkSmooth, checkWords, SolidQuery, summarize } from '../../engine/voxel/core/qa';
import type { V3 } from '../../engine/voxel/core/math';
import { wordCells } from '../../engine/voxel/core/font';
import { camera, keeper, words } from './choreography';
import { quay, reef } from './sets';
import { gardens } from './gardens';

for (const [i,g] of [quay(),reef(),gardens()].entries()) {
  const q=new SolidQuery().add({name:g.name,grid:g});
  const ts=Array.from({length:28*60},(_,j)=>j/60).filter(t=>i===0?t<6||t>=22:i===1?t<12:t>9.51);
  const cam=(t:number)=>camera(i,t);
  const probes=words.filter(w=>w.i===i).map((w,j)=>({
    line:j,word:0,text:w.text,tIn:w.a+.3,tOut:w.b,pts:(t:number)=>{
      const [x,y,z]=w.pos(t), {width,cells}=wordCells(w.text,'block');
      return cells.map(([a,b]):V3=>[x+w.w*((a+.5)/width-.5),y+(b-3)*w.w/width,z]);
    }}));
  const fails=[...checkCamera(ts,cam,q,.21),...checkChars(ts,[{name:'Nori',at:t=>keeper(i,t)}],q),
    ...[16/9,9/16].flatMap(aspect=>checkWords(ts,probes,cam,q,aspect)),
    ...checkSmooth(ts[0]!,ts.at(-1)!,cam)];
  console.log(g.name,g.count,ts.length,'frames',summarize(fails,1/60).slice(0,16));
  if (fails.length) throw Error('Clear the camera and performance corridor before printing');
}
