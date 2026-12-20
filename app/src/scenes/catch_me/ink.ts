// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { cos, PI, S, sin, type Slate } from '../deathbed/marks';
import { noise } from '../deathbed/workbench';
import { aspect, catchAt, toss } from './score';

export const inkX=(a:number)=>sin(a)**3;
export const inkY=(a:number)=>(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16;

// Re-use the shape drawn on the paper. Assemble from the point upward in
// two strokes. The last pieces are already tumbling as the next fall starts.
export function petals(root:T.Group){
  const pieces=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({
    emissive:0xc9061c,emissiveIntensity:.46,
  }),170);
  pieces.frustumCulled=false;
  const palette=[0xea092c,0xff2640,0xfa4561,0xfa073b,0xff9c85];
  for(let i=0;i<pieces.count;i++)pieces.setColorAt(i,new T.Color(palette[i%5]));
  const tr=new T.Object3D(),lane=new T.Group();
  lane.add(pieces);root.add(lane);
  return (s:Slate,cam:T.PerspectiveCamera)=>{
    const t=s.build!;
    lane.visible=t>=11.35&&t<12.94;
    if(!lane.visible)return;
    const d=s.lens.focus!*1.53,h=2*d*Math.tan(cam.fov*PI/360);
    lane.position.set(.471-.5,-.012,-d/h);
    lane.position.multiplyScalar(h).applyQuaternion(cam.quaternion).add(cam.position);
    lane.quaternion.copy(cam.quaternion);
    lane.rotateY(.18*sin(5*t));lane.rotateZ(.042*sin(4*t));
    lane.scale.setScalar(h);
    for(let j=0;j<pieces.count;j++){
      const i=j%85,side=j<85?-1:1,k=i/84;
      const a=side*PI*(1-k);
      const x=inkX(a)*aspect*.409,y=inkY(a)*.274;
      const rnd=noise(i,j),v=noise(88,j);
      const inky=S(11.35+k*.356,11.75+k*.355,t);
      const out=S(12.286+.29*rnd,12.65+.29*rnd,t);
      const size=(.012+.017*v)*inky*(1-out);
      tr.position.set(x+side*((1-inky)*(.53+.3*v)+out*(.22+v*.34))+.024*(rnd-.5),
        y+(1-inky)*(.19-rnd*.83)+out*(.57*v+.08)+.019*(v-.5),.075*(v-.5)+.14*out);
      tr.rotation.set(PI*rnd+(1-inky)*3,2*v+out*5,side*(.15-.73*k)+2*rnd);
      tr.scale.set(size*.92,size,size*.69);
      tr.updateMatrix();pieces.setMatrixAt(j,tr.matrix);
    }
    pieces.instanceMatrix.needsUpdate=true;
  };
}

export function pollen(root:T.Group){
  const sparks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),35);
  sparks.frustumCulled=false;root.add(sparks);
  const obj=new T.Object3D();
  for(let j=0;j<sparks.count;j++)sparks.setColorAt(j,new T.Color(j%3?0xffbc63:0xff4639).multiplyScalar(j%3?3.1:1.29));
  return (t:number,stem:T.Vector3)=>{
    sparks.visible=t>=toss&&t<catchAt+.44;
    if(!sparks.visible)return;
    for(let j=0;j<sparks.count;j++){
      const seed=noise(j,12),age=S(toss+.98*seed,toss+.98*seed+.47,t);
      const r=.06+.42*age,a=j*3.83;
      const k=(.012+.036*noise(4,j))*sin(PI*age);
      obj.position.set(stem.x+r*cos(a)-.37*age,stem.y+r*sin(a)-.29*age,stem.z-.4*age+.03);
      obj.rotation.set(a,j,a+3*age);obj.scale.set(k,k*.47,k*.69);
      obj.updateMatrix();sparks.setMatrixAt(j,obj.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
  };
}
