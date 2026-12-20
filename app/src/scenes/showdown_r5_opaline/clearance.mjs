import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { lilies } from './lake';
import { pose } from './wings';

const path = import.meta.dir+'/assets/atlas/model.glb';
const {scene} = await new GLTFLoader().parseAsync(await Bun.file(path).arrayBuffer(),'');
const group=new T.Group(),cam=new T.PerspectiveCamera(36,16/9,.03,240),atlas=new T.Group();
const part=id=>scene.getObjectByName(id);
const flower=lilies(part('quartz'),part('stamens'),group);
const wing=part('cloisonne'),other=wing.clone();
other.scale.x=-1;
atlas.add(wing,other,part('diadem'));
const peaks=new Float32Array(201*201),p=new T.Vector3(),angles=[];
const pathSamples=[];
const round=x=>Math.round((x+5)*20);
let lowest=Infinity;
for(let i=0;i<900;i++){
  const t=i/60;
  pose(t,atlas,cam);
  pathSamples.push(cam.position.toArray());
  if(i>480)continue;
  flower(t);group.updateMatrixWorld(true);
  peaks.fill(0);
  group.children[0].traverse(m=>{
    if(!m.isMesh)return;
    const a=m.geometry.attributes.position;
    for(let j=0;j<a.count;j++){
      p.fromBufferAttribute(a,j).applyMatrix4(m.matrixWorld);
      const k=201*round(p.x)+round(p.z);
      peaks[k]=Math.max(peaks[k],p.y);
    }
  });
  let clear=Infinity;
  for(const m of atlas.children){
    const a=m.geometry.attributes.position;
    for(let j=0;j<a.count;j++){
      p.fromBufferAttribute(a,j).applyMatrix4(m.matrixWorld);
      const k=201*round(p.x)+round(p.z);
      clear=Math.min(clear,p.y-Math.max(peaks[k],peaks[k+201],peaks[k-201],peaks[k+1],peaks[k-1]));
    }
  }
  if(clear<0)angles.push([t,clear]);
  lowest=Math.min(lowest,clear);
}
console.log({lowest,conflicts:angles.length,first:angles[0],last:angles.at(-1),worst:angles.sort((a,b)=>a[1]-b[1])[0]});
await Bun.write('../.fx/captures/showdown_r5_opaline/track.json',JSON.stringify([pathSamples]));
if(angles.length)throw Error('Petal / butterfly envelope conflict');
