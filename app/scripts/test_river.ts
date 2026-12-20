// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { strict as assert } from 'node:assert';
import * as T from 'three';
import { WaterMirror } from '../src/engine/voxel/render/reflection';
import { assemble } from '../src/engine/voxel/core/assembly';
import { stride } from '../src/engine/voxel/core/performance';
import { partBoxes } from '../src/engine/voxel/core/rig';
import { Grid } from '../src/engine/voxel/core/grid';
import { flightPose } from '../src/engine/voxel/core/choreo';

const eye=new T.PerspectiveCamera(58,9/16,.05,300);
const mirror=new WaterMirror(60,106);
for(const roll of [.04,-.3,0]){
  eye.position.set(2,3,6);eye.up.set(0,1,0);eye.lookAt(1,1,0);eye.rotateZ(roll);eye.updateMatrixWorld();
  const cam=mirror.aim(eye,.5);
  for(const y of [-.5,.5,2.5]){
    const seen=new T.Vector3(1,y,0).project(cam);
    const virtual=new T.Vector3(1,1-y,0).project(eye);
    assert(Math.abs(seen.x-virtual.x)+Math.abs(seen.y+virtual.y)<1e-6);
    if(y!==.5)assert.equal(seen.z < -1,y<.5);
  }
}
mirror.dispose();
for(let i=-72;i<147;i++){
  const pose=stride(i/49,1,1.14);
  const parts=partBoxes({p:[.5,4,.3],yaw:1.1},pose,0);
  assert(Math.abs(Math.min(...parts.map(b=>b.min[1]))-4)<1e-7);
}
const g=new Grid();
g.box(-4,0,0,3,3,0,1);
const {flights,span}=assemble(g,(x,y)=>4+x*.2+y*.1,()=>[1,12,3]);
for(const f of flights){
  const [x,y,z]=f.p1.map(Math.floor);
  assert.equal(f.t2,span(x,y,z,1)![0]);
  assert(!flightPose(f,f.t2).visible);
  assert.deepEqual(flightPose(f,f.t2-1e-7).p,f.p1);
}
console.log('Mirror alignment, near clipping, planted steps and solid handoffs OK');
