// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import {Lyrics} from '../../src/engine/lyrics';
import {SolidQuery,checkCamera,checkChars,checkSmooth,checkWords,summarize,type WordProbe} from '../../src/engine/voxel/core/qa';
import {blockTables,BLOCKS} from '../../src/engine/voxel/core/blocks';
import {POSE0} from '../../src/engine/voxel/core/rig';
import {VoxelStage} from '../../src/engine/voxel/render/stage';
import {parseFont} from '../../src/scenes/icefairy/lib/vfont';
import {Forge,type V3} from '../../src/scenes/build_limit/stage';
import {scenes} from '../../src/scenes/build_limit/film';
import {lettering} from '../../src/scenes/build_limit/type';
import movie from '../../src/scenes/build_limit/project.json';
import transcript from '../../public/data/build_limit/lyrics.json';

const bun=(globalThis as any).Bun, args=bun.argv.slice(2) as string[];
const lyrics=new Lyrics(transcript),camera=new T.PerspectiveCamera(),aim=new T.Vector3();
const read=async (url:string)=>parseFont(await bun.file(`public${url}`).arrayBuffer());
const materials=blockTables().solid;

async function layer(entry:typeof movie.entries[number]){
  const f=new Forge(),take=scenes[entry.id](f),words:WordProbe[]=[];
  let time=-1,aspect=16/9;
  const layout=await lettering({...entry,lyrics},f,read,(word,face)=>{
    const pts=face.geometry.getAttribute('position');
    const samples=Array.from({length:12},(_,i)=>new T.Vector3().fromBufferAttribute(pts,Math.floor(i*pts.count/12)));
    words.push({line:word.line,word:word.index,text:word.w,tIn:word.start,tOut:lyrics.lines[word.line].end,
      pts(t){
        seek(t);
        return samples.map(p=>p.clone().applyMatrix4(face.matrixWorld).toArray() as V3);
      }});
  });
  // The lower jaw and the individual columns stretch independently. Use
  // their full inverse transform instead of a uniform pose approximation.
  const sources=f.solids.map(({grid,node})=>({grid,node,inverse:new T.Matrix4(),bounds:new T.Box3(),
    local:new T.Box3(new T.Vector3(...grid.min),new T.Vector3(...grid.max).addScalar(1))}));
  const active:typeof sources=[],p=new T.Vector3(),v=new T.Vector3();
  function seek(t:number){
    if(time===t)return;
    time=t;f.clear();take.play(t);
    const lens=take.lens(t);
    VoxelStage.prototype.placeCamera(lens,camera,aspect);
    layout(t,camera,camera.position.distanceTo(aim.set(...lens.l)));
    f.root.updateMatrixWorld(true);
    active.length=0;
    outer:for(const item of sources){
      for(let n:T.Object3D|null=item.node;n;n=n.parent)if(!n.visible)continue outer;
      const world=item.node.matrixWorld;
      if(Math.abs(world.determinant())<1e-12)continue;
      item.bounds.copy(item.local).applyMatrix4(world);
      item.inverse.copy(world).invert();active.push(item);
    }
  }
  const solid=new SolidQuery();
  solid.at=(point,t,skip)=>{
    seek(t);p.set(...point);
    for(const {grid,inverse,bounds} of active){
      if(grid.name===skip||!bounds.containsPoint(p))continue;
      v.copy(p).applyMatrix4(inverse);
      const y=Math.floor(v.y),raw=grid.raw(Math.floor(v.x),y,Math.floor(v.z)),id=raw&4095;
      if(!id||!materials[id])continue;
      const block=BLOCKS[id];
      if(v.y-y<=block.height/16||(block.shape===1&&(raw>>12)&1))return grid.name;
    }
    return null;
  };
  const absent={visible:false,pl:{p:[0,0,0] as V3,yaw:0},pose:POSE0(),grounded:false};
  const body=(t:number)=>{seek(t);return f.body??absent;};
  return {...entry,body,cam:take.lens,words,solid,setAspect(a:number){aspect=a;time=-1;}};
}

const standalone=(import.meta as any).main;
const entries=movie.entries.filter(e=>!standalone||!args.length||args.includes(e.id));
const layers=await Promise.all(entries.map(layer));
export function qaSpec(){
  const cuts=layers.slice(1).map((e,i)=>(e.start+layers[i].end)/2);
  const at=(t:number)=>layers[cuts.filter(c=>c<=t).length];
  const solid=new SolidQuery();
  solid.at=(p,t,skip)=>at(t).solid.at(p,t,skip);
  return {from:0,to:79-1/60,cuts,cam:(t:number)=>at(t).cam(t),solid,
    chars:[{name:'racer',at:(t:number)=>at(t).body(t)}],words:layers.flatMap(l=>l.words)};
}

// Test both sides of every composited transition, including frames that
// only partially contribute. Recreate the portrait mounting in its own pass.
if(standalone){
  if(!layers.length)throw Error('No matching layer');
  let total=0;
  for(const l of layers){
    const times=Array.from({length:Math.ceil(l.end*60)-Math.ceil(l.start*60)},(_,i)=>(i+Math.ceil(l.start*60))/60);
    const failures=[...checkSmooth(l.start,l.end,l.cam),...checkCamera(times,l.cam,l.solid),
      ...checkChars(times,[{name:'racer',at:l.body}],l.solid)];
    for(const aspect of [16/9,9/16]){
      l.setAspect(aspect);
      failures.push(...checkWords(times,l.words,l.cam,l.solid,aspect).map(f=>({...f,what:f.what+(aspect<1?' vertical':' wide')})));
    }
    console.log(l.id,times.length,'frames',l.words.length,'words',failures.length,'findings');
    if(failures.length)console.log(summarize(failures,1/60).slice(0,16));
    total+=failures.length;
  }
  if(total)throw Error(`${total} findings`);
}
