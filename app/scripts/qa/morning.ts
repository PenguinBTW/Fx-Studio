// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { partBoxes } from '../../src/engine/voxel/core/rig';
import { SolidQuery,checkCamera,checkChars,checkSmooth,summarize } from '../../src/engine/voxel/core/qa';
import { type Beat, type Slate, cut } from '../../src/scenes/deathbed/marks';
import { riverbank } from '../../src/scenes/deathbed/valley';
import { roomGrid } from '../../src/scenes/deathbed/room';
import { orchard } from '../../src/scenes/deathbed/fold';
import { shortBeats, period } from '../../src/scenes/deathbed_short/score';
import { firstLight } from '../../src/scenes/deathbed/firstLight';
import { highWater } from '../../src/scenes/deathbed/highWater';
import { avenue } from '../../src/scenes/deathbed/sundays';
import { loft } from '../../src/scenes/deathbed/fort';
import { album } from '../../src/scenes/deathbed/album';
import { lastPage } from '../../src/scenes/deathbed/lastPage';
import { filmBeats } from '../../src/scenes/morning_after/score';
import { shortCut } from '../../src/scenes/morning_after_short/score';
import { gate, placeTime, shore } from '../../src/scenes/morning_after/gate';
import { foothold } from '../../src/scenes/morning_after/footholds';
import { lakeCut } from '../../src/scenes/still_water/score';

export function audit(beats:Beat[],end:number,from=0) {
  let f:Slate;
  const bank=new SolidQuery().add({grid:riverbank(),name:'bank'});
  const desk=new SolidQuery().add({grid:roomGrid(),name:'shelves'});
  const {top,grow}=orchard();
  const hill=new SolidQuery().add({grid:top,name:'green',span:(x,y,z)=>
    f.landing?[foothold(x,y,z)+f.time-f.build!,1e7]:null}).add({grid:grow,name:'orchard'});
  bank.boxes.push(()=>[
    {min:[-22,.04,-.81],max:[-.79,.269,.81],name:'west'},
    {min:[.79,.04,-.81],max:[22,.269,.81],name:'east'},
    {min:[-.79,-1.18,-.81],max:[.79,.269-1.17*(1-(f.bridge??1)),.81],name:'span'},
  ]);
  desk.boxes.push(()=>[
    {min:[-3.5,.83,-.4],max:[3.5,1,2.37],name:'desk'},
    {min:[-.1-1.6,1,-.1],max:[-.265,2.6,1.12],name:'model'},
    {min:[.36,1,.12],max:[1.16,1.615,.92],name:'mug'}
  ]);
  const paper=new SolidQuery();
  paper.boxes.push(()=>[{min:[-60,-2,-60],max:[60,-.03,60],name:'paper'}]);
  const lane=new SolidQuery().add({grid:avenue(false),name:'park'});
  const winter=new SolidQuery().add({grid:avenue(true),name:'winter'});
  const prints=new SolidQuery().add({grid:loft(),name:'loft'});
  prints.boxes.push(()=>[
    {min:[-1.89,.043,-1.15],max:[1.89,.8,1.15],name:'mattress'},
    {min:[2.01,0,-.68],max:[3.4,1.07,.54],name:'nightstand'},
    {min:[2.04,1.07,-.19],max:[3.29,2.39,.27],name:'clock'},
  ]);
  const map:Partial<Record<Slate['set'],SolidQuery>>={water:bank,crossing:bank,hill,desk,paper,lane,prints};
  if(beats===filmBeats||beats===lakeCut){
    const valley=new SolidQuery().add({grid:shore(),name:'shore'})
      .add({grid:gate(),name:'arch',span:(x,y,z)=>[placeTime(x,y,z),1e7]});
    valley.boxes.push(...bank.boxes);
    map.crossing=valley;
  }
  const problems=new Map<string,number[]>();let samples=0;
  function note(key:string,t:number){
    if(!problems.has(key))problems.set(key,[]);
    problems.get(key)!.push(t);
  }
  for(let i=Math.round(from*60);i<Math.round(end*60);i++){
    const t=i/60,{next,prev}=cut(beats,t);
    for(const frame of [prev,next]){
      if(!frame)continue;
      f=frame;
      const q=f.season===2?winter:map[f.set];if(!q)throw Error('Missing world '+f.set);
      samples++;
      const chars=f.cast.flatMap((m,j)=>{
        if(!m)return [];
        const floor=Math.min(...partBoxes(m.pl,m.pose,0).map(b=>b.min[1]));
        if(Math.abs(floor-m.pl.p[1])>.002)note(f.set+': contact',t);
        return [{name:`${f.set}:${j}`,at:()=>({...m,grounded:m.lift<.001})}];
      });
      for(const issue of [...checkCamera([t],()=>f.lens,q,.08),...checkChars([t],chars,q)])
        note(`${issue.kind}:${issue.what} ${issue.detail.split(' at ')[0]}`,t);
    }
  }
  for(const [k,v] of [...problems].slice(0,20))console.log(k,v.length,v[0],v.at(-1));
  console.log('poses + camera',samples,'issues',problems.size);
  const smooth=beats.flatMap(({at,width,take},i)=>{
    const b=beats[i+1];
    const start=Math.max(from,i?at-(width??.7)*.5:0);
    const stop=Math.min(end,b?b.at+(b.width??.7)*.5:end);
    return checkSmooth(start,stop,t=>take(t).lens);
  });
  console.log(summarize(smooth,1/60).slice(0,20).join('\n')||'camera smooth');
  if(problems.size||smooth.length)process.exitCode=1;
}
if(import.meta.main){
  if(process.argv[2]==='director'){audit(shortCut,period);audit(filmBeats,440/3);}
  else if(process.argv[2]==='lake')audit(lakeCut,440/3);
  else if(process.argv[2]==='wide')audit([...firstLight,...highWater,...album,...lastPage],Number(process.argv[3]??400/3));
  else audit(shortBeats,Number(process.argv[2]??period));
}
