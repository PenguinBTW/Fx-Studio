// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Lyrics } from '../../src/engine/lyrics';
import { VoxelStage } from '../../src/engine/voxel/render/stage';
import { clock, lens } from '../../src/scenes/accidentally/clock';
import { doorways } from '../../src/scenes/accidentally/doorways';
import { press } from '../../src/scenes/accidentally/letterpress';
import { analyzeTextProbes } from '../motion/text-analyzer';
import type { TextProbeRecord } from '../motion/config';
import wide from '../../public/data/accidentally/lyrics.json';
import short from '../../public/data/accidentally_short/lyrics.json';

// Screen bounds alone cannot tell when the cherry or candy passes between
// the camera and the letter faces. Reject separated depths first, then cast
// through the actual extrusion vertices against the active transition prop.
function wipeTest(type:T.Group,tall:boolean){
  const props=new T.Group(),wipe=doorways(props,tall);
  const eye=new T.Matrix4(),bounds=new T.Box3(),v=new T.Vector3(),ray=new T.Raycaster();
  function depth(o:T.Mesh,cam:T.Camera){
    const src=o instanceof T.InstancedMesh?o:o.geometry;
    if(!src.boundingBox)src.computeBoundingBox();
    eye.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);
    return bounds.copy(src.boundingBox!).applyMatrix4(eye);
  }
  return (t:number,cam:T.PerspectiveCamera)=>{
    wipe(t,cam);
    if(!props.children.some(g=>g.visible))return false;
    for(const line of type.children)if(line.visible)line.updateWorldMatrix(true,true);
    props.updateMatrixWorld(true);
    const active:T.Mesh[]=[];
    let nearest=-Infinity;
    props.traverseVisible(o=>{
      if(o instanceof T.Mesh){
        active.push(o);
        nearest=Math.max(nearest,depth(o,cam).max.z);
      }
    });
    let blocked=false;
    type.traverseVisible(o=>{
      if(blocked||!(o instanceof T.Mesh)||depth(o,cam).min.z>nearest)return;
      const points=o.geometry.getAttribute('position');
      for(let i=0;i<points.count;i+=Math.max(1,Math.floor(points.count/128))){
        v.fromBufferAttribute(points,i).applyMatrix4(o.matrixWorld).sub(cam.position);
        ray.far=v.length();ray.near=cam.near;
        ray.set(cam.position,v.normalize());
        if(ray.intersectObjects(active,false).length){blocked=true;break;}
      }
    });
    return blocked;
  };
}

// Run the actual extrusion transforms and the GPU flight equations without
// a framebuffer. Aggregate a single timeline so seams between 16s audits
// don't truncate sustained words or split a pair of repeated words.
const bridge={currentFrameIdx:0,probe:true,textProbes:[] as TextProbeRecord[]};
Object.assign(globalThis,{window:{__motion:bridge},fetch:async (url:string)=>new Response(Bun.file('public'+url))});
for(const tall of [true,false]){
  const name=tall?'short':'wide',score=tall?short:wide,duration=tall?44:189;
  const cam=new T.PerspectiveCamera(),lyrics=new Lyrics(score);
  const type=new T.Group(),render=await press(type,lyrics,tall);
  const occluded=wipeTest(type,tall),hidden:number[]=[];
  bridge.textProbes=[];
  for(let i=0;i<duration*60;i++){
    bridge.currentFrameIdx=i;
    const t=i/60,song=clock(t,tall),shot=lens(song,tall);
    VoxelStage.prototype.placeCamera(shot,cam,tall?9/16:16/9);
    render(t,song,cam,shot.focus??cam.position.distanceTo(new T.Vector3(...shot.l)));
    if(occluded(song,cam))hidden.push(t);
  }
  const {words,collisions,records}=analyzeTextProbes(bridge.textProbes,score,0,duration,60);
  const unsafe=records.filter(({bbox:[l,u,r,b]})=>tall?
    l/1920<60/1080||u/1080<.15||r/1920>.82||b/1080>.75:
    l<96||u<54||r>1824||b>1026);
  const timing=words.filter(w=>w.match!=='word'||w.first_visible===null||
    Math.abs(w.first_visible-w.start)>(tall&&w.start===.13?.131:.065));
  const clipped=words.filter(w=>w.clip_pct>5);
  const shortReads=words.filter(w=>w.visible_during_sung_pct<90);
  const summary={name,count:words.length,wordFrames:records.length,unsafe:unsafe.length,
    timing:timing.length,clipped:clipped.length,collisions:collisions.length,
    wipeOcclusions:hidden.length,shortReads:shortReads.length};
  console.log(summary);
  if(unsafe.length)console.log('unsafe',unsafe.slice(0,2));
  if(collisions.length)console.log('overlap',collisions.slice(0,12));
  if(timing.length)console.log('onsets',timing.map(w=>[w.word,w.start,w.first_visible]));
  if(clipped.length)console.log('clip',clipped.map(w=>[w.word,w.start,w.clip_pct]));
  if(hidden.length)console.log('wipe occlusions',hidden.slice(0,12));
  if(shortReads.length)console.log('short reads',shortReads.map(w=>w.start));
  if(unsafe.length||collisions.length||timing.length||clipped.length||hidden.length||shortReads.length)process.exitCode=1;
  await Bun.write(`../.fx/captures/accidentally/check/${name}_type.json`,
    JSON.stringify({summary,words,collisions,unsafe},null,2));
}
