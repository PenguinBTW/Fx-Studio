// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Matrix3, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { OBB } from 'three/examples/jsm/math/OBB.js';
import { flightPose,randAxis } from '../../src/engine/voxel/core/choreo';
import { poseApply, QI, type V3 } from '../../src/engine/voxel/core/math';
import { checkCamera, checkChars, checkSmooth, SolidQuery, summarize, type Fail } from '../../src/engine/voxel/core/qa';
import { partBoxes, partPoses, PART_NAMES, PARTS } from '../../src/engine/voxel/core/rig';
import { island } from '../../src/scenes/catch_me/island';
import { aspect } from '../../src/scenes/catch_me/score';
import { dive, floor, memory, negative, now, offset, plate, printPose, pull, relief, reliefDepth, reliefScale, scale,
  travel, period, reverse, shutter, toss, catchAt } from '../../src/scenes/come_back/score';
import { type Mark, type Slate } from '../../src/scenes/deathbed/marks';
import { roomGrid } from '../../src/scenes/deathbed/room';

function box(p:V3,s:V3,q=QI()){
  return new OBB(new Vector3(...p),new Vector3(...s),new Matrix3().setFromMatrix4(
    new Matrix4().makeRotationFromQuaternion(new Quaternion(...q))));
}
function body(m:Mark){
  const parts=partPoses(m.pl,m.pose);
  return PART_NAMES.map(key=>{
    const [x,y,z,X,Y,Z]=PARTS[key].box,p=parts[key];
    const pos=poseApply(p,[(x+X)/2,(y+Y)/2,(z+Z)/2]);
    return {key,obb:box(pos,[(X-x)*p.s/2,(Y-y)*p.s/2,(Z-z)*p.s/2],p.q)};
  });
}
function camera({lens:s}:Slate){
  const c=new PerspectiveCamera(s.fov,aspect,.045,1800);
  c.position.set(...s.p);c.lookAt(...s.l);c.rotateZ(s.roll??0);c.updateMatrixWorld();
  return c;
}
const {garden,span,flights}=island();
flights.sort((a,b)=>a.t0-b.t0);
flights.forEach((f,i)=>f.ax??=randAxis(i));
let extra=0;
const ground=new SolidQuery().add({grid:garden,span,name:'meadow',pose:t=>({p:[0,0,-travel(t)-extra],q:QI(),s:1})});
const loft=new SolidQuery().add({grid:roomGrid(),name:'loft'});
loft.boxes.push(()=>[
  {min:[-1.46,0,-1.685],max:[1.46,.21,-.415],name:'step'},
  {min:[-4.5,0,-.37],max:[4.5,.83,2.99],name:'table'},
  {min:[.42,.83,.75],max:[1.33,1.57,1.64],name:'mug'},
]);
const issues:Fail[]=[...checkSmooth(0,period,t=>memory(t).lens,[14.5/60,reverse]),...checkSmooth(shutter,10.16+20/3,t=>now(t).lens)];
let samples=0;
const eyes:number[][]=[];
const typeBounds=new Map<number,number[][]>();
const args=(globalThis as any).Bun.argv;
if(args[2]){
  const csv=await (globalThis as any).Bun.file(args[2]).text();
  const [header,...rows]=csv.trim().split(/\r?\n/).map((s:string)=>s.split(','));
  for(const row of rows){
    const field=(key:string)=>Number(row[header.indexOf(key)]);
    const i=field('frameIdx');
    if(!typeBounds.has(i))typeBounds.set(i,[]);
    typeBounds.get(i)!.push([field('minX')/1920,field('minY')/1080,field('maxX')/1920,field('maxY')/1080]);
  }
  if(!typeBounds.size)throw Error('No 3D text probes');
}
for(let i=0;i<1200;i++){
  const t=i/60,inside=memory(t),u=inside.build!,k=pull(t),outside=now(t);
  extra=offset(t);
  const inner=camera(inside),outer=camera(outside),{turn,p}=printPose(plate(t));
  const paper=new Matrix4().makeRotationY(-.129*k).multiply(new Matrix4().makeRotationZ(turn)).setPosition(...p);
  if(k){
    const panel=new OBB(new Vector3(0,-.074,-.017).applyMatrix4(paper),new Vector3(.824,.755,.0165),new Matrix3().setFromMatrix4(paper));
    for(const part of body(outside.cast[0]!))if(panel.intersectsOBB(part.obb))
      issues.push({t,kind:'char',what:'print / '+part.key,detail:'paper plane'});
    if(panel.intersectsOBB(box(outside.lens.p,[.09,.09,.09])))throw Error('Lens hits paper');
  }
  const width=negative(t);
  const model=new Matrix4().makeScale(scale,scale,reliefScale(t)).setPosition(0,floor,reliefDepth(t)-.5*reliefScale(t));
  const show=(v:Vector3)=>{
    if(relief(t))return v.applyMatrix4(model).applyMatrix4(paper).project(outer);
    v.project(inner);
    if(k)v.set(v.x*width/2,v.y*width/(2*aspect),.001).applyMatrix4(paper).project(outer);
    return v;
  };
  const screen=(v:Vector3,label:string)=>{
    eyes.push([v.x,v.y]);
    if(v.x<-.888||v.x>.64||v.y<-.50||v.y>.70)
      issues.push({t,kind:'camera',what:label,detail:v.toArray().map(x=>x.toFixed(3)).join(' ')});
  };
  for(const s of k?[inside,outside]:[inside]){
    const clock=s===inside?u:t,q=s===inside?ground:loft;
    samples++;
    const cast=s.cast.flatMap((a,j)=>{
      if(!a||a.ghost)return [];
      const pos=poseApply(partPoses(a.pl,a.pose).head,[0,3.86,4]);
      const eye=new Vector3(...pos);
      if(s===inside)screen(show(eye),j?'gold':'blue');
      else if(k>.69&&!dive(t))screen(eye.project(outer),'desk');
      else eye.project(outer);
      const x=.5+.5*eye.x,y=.5-.5*eye.y;
      const w=s===inside?(a===inside.cast[0]&&inside.cast[1]!.ghost?.153:.063-.032*k):.103,h=s===inside?.024:.037;
      for(const [x0,y0,x1,y1] of typeBounds.get(i)??[]){
        if(x+w>x0&&x-w<x1&&y+h>y0&&y-h<y1)
          issues.push({t,kind:'word-hidden',what:s.set+j,detail:'type covers eyes'});
      }
      const low=Math.min(...partBoxes(a.pl,a.pose,0).map(b=>b.min[1]));
      if(Math.abs(low-a.pl.p[1])>.003)issues.push({t,kind:'float',what:'foot',detail:String(low)});
      return [{name:j?'yellow':'blue',at:()=>({...a,grounded:a.lift<.001})}];
    });
    for(const issue of [...checkCamera([clock],()=>s.lens,q,.09),...checkChars([clock],cast,q)])issues.push({...issue,t});
  }
  const a=body(inside.cast[0]!),b=body(inside.cast[1]!);
  if(relief(t)){
    const cameraLocal=new Vector3(...outside.lens.p).applyMatrix4(paper.clone().invert());
    if(cameraLocal.z<1.68)throw Error('Lens entered model at '+t);
    const mark=new Vector3();
    for(const m of inside.cast){
      if(!m)continue;
      const at=partPoses(m.pl,m.pose);
      for(const part of PART_NAMES){
        const [x,y,z,X,Y,Z]=PARTS[part].box;
        for(const dx of [x,X])for(const dy of [y,Y])for(const dz of [z,Z]){
          mark.set(...poseApply(at[part],[dx,dy,dz])).applyMatrix4(model);
          if(mark.y<floor-.0001||mark.z<.001||mark.z>1.518)
            issues.push({t,kind:'char',what:'miniature '+part,detail:mark.toArray().map(v=>v.toFixed(3)).join(',')});
          if(mark.z>.005&&mark.z<.4&&(mark.x<-.65||mark.x>.71)&&mark.y<floor+.65)
            issues.push({t,kind:'char',what:'model trunk / '+part,detail:mark.x.toFixed(2)});
        }
      }
    }
  }
  for(const left of a)for(const right of b)if(left.obb.intersectsOBB(right.obb))
    issues.push({t,kind:'char',what:`${left.key}/${right.key}`,detail:'players'});
  const cam=box(inside.lens.p,[.09,.09,.09]);
  const players=[...a,...b];
  for(const f of flights){
    if(u<f.t0||u>=f.t2)continue;
    const pose=flightPose(f,u);
    pose.p[2]-=travel(u)+extra;
    const r=.499*pose.s;
    const cell=box(pose.p,[r,r,r],pose.q);
    if(cell.intersectsOBB(cam))issues.push({t,kind:'camera',what:'flying block',detail:f.p0.join(',')});
    if(Math.abs(pose.p[0])>2||Math.abs(pose.p[2]-.5)>2)continue;
    for(const part of players)if(cell.intersectsOBB(part.obb))
      issues.push({t,kind:'char',what:'flying block '+part.key,detail:f.p0.join(',')});
  }
  if(inside.bud&&inside.bud.size!>.4)screen(show(new Vector3(...inside.bud.p)),'stem');
  if(t>=catchAt&&k>.69&&!dive(t))screen(new Vector3(...outside.bud!.p).project(outer),'gift');
  if(t>=toss&&t<catchAt&&!k)throw Error('missing print during toss');
}
console.log(samples,'samples;',issues.length,'issues',summarize(issues,1/60).slice(0,18));
console.log('eye and stem ranges',[0,1].map(j=>[Math.min(...eyes.map(e=>e[j])),Math.max(...eyes.map(e=>e[j]))]));
if(issues.length)throw Error('Check failed');
