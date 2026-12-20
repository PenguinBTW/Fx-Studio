// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Matrix3, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { OBB } from 'three/examples/jsm/math/OBB.js';
import { poseApply } from '../../src/engine/voxel/core/math';
import { checkCamera, checkChars, checkSmooth, SolidQuery, summarize } from '../../src/engine/voxel/core/qa';
import { partBoxes, partPoses, PART_NAMES, PARTS } from '../../src/engine/voxel/core/rig';
import { cut, type Mark, type Slate } from '../../src/scenes/deathbed/marks';
import { period } from '../../src/scenes/deathbed_short/score';
import { gardens, workshop } from '../../src/scenes/last_played/banks';
import { change, half, rise, visits } from '../../src/scenes/last_played/score';

const {home,span}=workshop();
let f:Slate;
const q=new SolidQuery().add({grid:gardens(),name:'bank'}).add({grid:home,name:'house',span});
q.boxes.push(()=>[
  {min:[-22,.04,-.81],max:[-.79,.269,.81],name:'west'},
  {min:[.79,.04,-.81],max:[22,.269,.81],name:'east'},
  {min:[-.79,-1.18,-.81],max:[.79,.269-1.17*(1-(f.bridge??1)),.81],name:'span'},
  {min:[-2.635,.27,-.558],max:[-2.205,.45,-.202],name:'switch'},
  {min:[-3.95,.81,-.98],max:[-3.53,1.29,-.54],name:'lamp'},
  ...[-4.24,0,4.24,8.48].filter(x=>x!==0).map(x=>({
    min:[x-.14,0,-.89] as [number,number,number],max:[x+.14,.74,-.63] as [number,number,number],name:'post',
  })),
]);
const issues=checkSmooth(0,period,t=>cut(visits,t).next.lens,[change,visits[2].at-visits[2].width!/2]);
const camera=new PerspectiveCamera(55,9/16);

// AABBs are too conservative here: their hands meet as they sit down.
function body(m:Mark){
  const pose=partPoses(m.pl,m.pose);
  return PART_NAMES.map(name=>{
    const [x,y,z,X,Y,Z]=PARTS[name].box,p=pose[name];
    const centre=poseApply(p,[(x+X)/2,(y+Y)/2,(z+Z)/2]);
    const radius=new Vector3(X-x,Y-y,Z-z).multiplyScalar(p.s/2);
    const rot=new Matrix4().makeRotationFromQuaternion(new Quaternion(...p.q));
    return {name,obb:new OBB(new Vector3(...centre),radius,new Matrix3().setFromMatrix4(rot))};
  });
}

function stage(t:number,view:Slate){
  const {p,l,fov,roll}=view.lens;
  camera.position.set(...p);camera.fov=fov;camera.updateProjectionMatrix();
  camera.lookAt(...l);camera.rotateZ(roll??0);camera.updateMatrixWorld();
  const [a,b]=view.cast;
  for(const m of view.cast){
    if(!m)continue;
    const eye=new Vector3(...poseApply(partPoses(m.pl,m.pose).head,[0,3.85,4]));
    if(m.ghost){
      eye.y=2.99*(1-rise(t))-eye.y;
      if(eye.y>=0||t>=25.64)continue; // submerged, or already behind the returning wave
    }
    eye.project(camera);
    if(eye.x<-.888||eye.x>.64||eye.y<-.5||eye.y>.7)
      issues.push({t,kind:'camera',what:'mobile safe area',detail:eye.toArray().join(',')});
  }
  if(!a||!b||b.ghost)return;
  const blue=body(a),gold=body(b);
  for(const left of blue)for(const right of gold)if(left.obb.intersectsOBB(right.obb))
    issues.push({t,kind:'char',what:`${left.name}/${right.name}`,detail:'players intersect'});
}
let samples=0;
for(let i=0;i<period*60;i++){
  const t=i/60,{next,prev}=cut(visits,t);
  if(i>=855&&i<948){
    const m=visits[0].take(t-half);
    if(m.cast[0]!.pose.tuck!==next.cast[0]!.pose.tuck||m.lens.p.some((v,k)=>Math.abs(v-next.lens.p[k])>1e-6))
      throw Error(`Mismatched greeting ${i}`);
  }
  for(const view of [prev,next]){
    if(!view)continue;
    f=view;samples++;
    stage(t,f);
    const actors=f.cast.flatMap((a,j)=>{
      if(!a)return [];
      const y=Math.min(...partBoxes(a.pl,a.pose,0).map(b=>b.min[1]));
      if(Math.abs(y-a.pl.p[1])>.002)issues.push({t,kind:'float',what:String(j),detail:'planted foot'});
      return [{name:j?'gold':'blue',at:()=>({...a,grounded:a.lift<.001})}];
    });
    issues.push(...checkCamera([t],()=>f.lens,q,.09),...checkChars([t],actors,q));
  }
}
console.log(samples,'samples;',issues.length,'issues',summarize(issues,1/60).slice(0,12));
if(issues.length)process.exitCode=1;
