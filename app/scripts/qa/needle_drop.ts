// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Vector3} from 'three';
import {Lyrics} from '../../src/engine/lyrics';
import {SolidQuery,type WordProbe} from '../../src/engine/voxel/core/qa';
import {parseFont} from '../../src/scenes/icefairy/lib/vfont';
import {performance as act,switchAt} from '../../src/scenes/needle_drop/cast';
import {lens} from '../../src/scenes/needle_drop/camera';
import {shop} from '../../src/scenes/needle_drop/shop';
import {summer} from '../../src/scenes/needle_drop/summer';
import {lyrics} from '../../src/scenes/needle_drop/type';
import type {V3} from '../../src/scenes/needle_drop/studio';
import transcript from '../../public/data/needle_drop/lyrics.json';

const a=shop().set,b=summer(),lead=new Lyrics(transcript);
const letters=await lyrics(a,b,lead,async url=>parseFont(await (globalThis as any).Bun.file('public'+url).arrayBuffer()));
export function qaSpec(){
  const solid=new SolidQuery(),worlds=[a,b].map(set=>{
    const q=new SolidQuery();
    for(const {grid} of set.grids)q.add({name:grid.name,grid});
    return q;
  });
  solid.at=(p,t,skip)=>worlds[Number(t>=switchAt)].at(p,t,skip);
  const chars=[false,true].map(girl=>({
    name:girl?'listener':'sender',at:(t:number)=>act(t,girl,t>=switchAt),
  }));
  let prev=-1;
  const words:WordProbe[]=letters.map(({word,face,end})=>{
    const points=face.geometry.getAttribute('position');
    const local=Array.from({length:36},(_,i)=>new Vector3().fromBufferAttribute(points,Math.floor(i*points.count/36)));
    return {line:word.line,word:word.index,tIn:word.start,tOut:end,text:word.w,pts(t){
      if(t!==prev){
        const set=t<switchAt?a:b;
        set.pose(t);set.root.updateMatrixWorld(true);prev=t;
      }
      return local.map(p=>p.clone().applyMatrix4(face.matrixWorld).toArray() as V3);
    }};
  });
  return {from:0,to:12-1/60,cuts:[switchAt],cam:lens,solid,chars,words,
    stats:{cast:chars.length,words:words.length,voxels:[a,b].map(set=>set.grids[0].grid.count)}};
}
