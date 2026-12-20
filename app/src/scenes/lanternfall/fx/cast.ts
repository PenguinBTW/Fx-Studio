// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { smooth, type Pose, type V3 } from '../../../engine/voxel/core/math';
import { partPoses } from '../../../engine/voxel/core/rig';
import { VoxelCharacter } from '../../../engine/voxel/render/character';
import { pip } from '../timeline';

const box = new T.BoxGeometry();
function piece(parent:T.Object3D,at:V3,size:V3,color:number,glow=0) {
  const mat=new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:glow});
  const m=new T.Mesh(box,mat);
  m.scale.set(...size);m.position.set(...at);
  m.castShadow=!glow; parent.add(m);
  return m;
}

export function reader(parent:T.Group,act=pip) {
  const p=new VoxelCharacter({skin:0xffbd91,hair:0x422337,hair2:0x622e40,eyes:0x11496a,cheeks:0xff7565,
    top:0x129497,top2:0x00657b,bottom:0x26355b,tee:0xffdda2,shoes:0x643348,scarf:0xff9921,longHair:true},94);
  // Paint offset bangs, deep irises, embroidered closed lids and a blush pixel.
  for (const [name,tx] of Object.entries(p.faces)) {
    const data=tx.image.data as Uint8Array;
    function paint(x:number,y:number,col:number,z=0) {
      data.set([col>>16,(col>>8)&255,col&255,255],4*((8+y)*64+8+x+z));
    }
    for (const x of [0,1,2,3,6,7]) paint(x,2,x===2?0x713340:0x472238,32);
    paint(0,3,0x482133,32);paint(7,3,0x672d39,32);
    for(const s of [0,1]) {
      const x=s?5:2, a=s?6:1;
      paint(x,3,name==='blink'?0xffbf95:0x301630);
      paint(a,3,name==='blink'?0xffbf95:0x301630);
      paint(a,4,name==='blink'?0x471d32:0xfff3db);
      paint(x,4,name==='blink'?0x471d32:0x14667a);
      paint(a,5,0xfb7658);
    }
    if(name==='blink' || name==='smile') {paint(3,6,0xffbd91);paint(4,6,0xffbd91);}
    tx.needsUpdate=true;
  }
  parent.add(p.root);
  const hood=new T.Group();
  p.meshes.find(m=>m.part==='head')!.mesh.add(hood);
  const smile=new T.Group(), glimmer=new T.Group();
  hood.add(smile,glimmer);
  piece(smile,[0,1.57,4.035],[1.22,.32,.06],0x8d3d3a);
  for(const side of [-1,1]) {
    piece(smile,[side*.78,1.86,4.035],[.36,.35,.06],0x8d3d3a);
    piece(glimmer,[side*1.5-.19,4.23,4.03],[.35,.35,.05],0xffefd1,1.15);
    const arm=p.meshes.find(m=>m.part===(side<0?'armR':'armL'))!.mesh;
    piece(arm,[0,-7.12,0],[4.18,.44,4.18],0x015569);
    piece(arm,[0,-6.85,0],[4.19,.15,4.19],0xffb349);
    for (const [x,y] of [[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]])
      piece(arm,[x,-5.36+y,2.032],[.46,.46,.08],0xffd584,.23);
  }
  piece(hood,[0,8.52,0],[9.65,1.38,9.6],0xc83b22);
  piece(hood,[0,9.42,-.6],[8.8,.74,7.8],0xe65a26);
  piece(hood,[0,7.89,.3],[9.84,.72,9.48],0xffab32);
  for(const s of [-1,1]){
    piece(hood,[4.47*s,4.45,-.55],[1.03,6.94,8],0xc03b25);
    piece(hood,[s*4.18,3.38,2.84],[1.44,2.91,2.48],0xff9035);
    piece(hood,[3.33*s,9.8,.84],[2.92,2.38,2.94],0xd14322);
    piece(hood,[3.88*s,11.3,.84],[1.8,1.27,2.57],0x782135);
    piece(hood,[3.42*s,10.1,2.34],[1.58,1.79,.3],0xffceb0);
    piece(hood,[3.85*s,6.16,4.04],[.93,1.87,1.06],0x592034);
  }
  for (const [x,y] of [[0,7.95],[.63,7.95],[-.63,7.95],[0,8.58],[0,7.32]])
    piece(hood,[x,y,5.15],[.66,.66,.38],0xffde68,.4);
  const update=(t:number,a=act(t)):Pose=>{
    p.set(a.pl,a.pose,1,.4);p.setFace(a.face);
    smile.visible=a.face==='blink' || a.face==='smile';
    glimmer.visible=a.face!=='blink';
    p.u.uRim.value=.16;
    return partPoses(a.pl,a.pose).head;
  };
  return {update,dispose:()=>Object.values(p.faces).forEach(tex=>tex.dispose())};
}

export class Beetle {
  root=new T.Group();
  private perch=new T.Quaternion();
  private turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.24);
  wings:T.Group[]=[];
  bulb=piece(this.root,[0,-.051,-.21],[.415,.37,.45],0xffbb25,3);
  constructor(parent:T.Group) {
    parent.add(this.root);
    const ink=0x2d1931;
    piece(this.root,[0,.021,.122],[.46,.355,.318],ink,.32);
    piece(this.root,[0,.204,.115],[.324,.059,.238],0x794343,.22);
    piece(this.root,[0,-.022,-.076],[.455,.31,.086],0xed5a24,.4);
    piece(this.root,[0,-.05,-.451],[.265,.248,.07],0xffeb67,3.4);
    for(const s of [-1,1]) {
      piece(this.root,[s*.114,.046,.286],[.084,.142,.028],0xffeba6,2);
      piece(this.root,[s*.178,-.054,.284],[.064,.035,.032],0xff7247,.8);
      piece(this.root,[s*.157,.244,.178],[.036,.137,.033],ink,.4).rotation.z=-.4*s;
      piece(this.root,[s*.191,.322,.18],[.067,.066,.065],0xffb854,1.8);
      for (const z of [.03,-.14]) piece(this.root,[s*.204,-.186,z],[.048,.13,.052],ink,.25).rotation.z=.46*s;
      const w=new T.Group(); w.position.set(s*.125,.144,-.008); this.root.add(w);this.wings.push(w);
      const steps=[.12,.23,.31,.36,.4,.4,.305,.163];
      for (let i=0;i<steps.length;i++) {
        const mesh=piece(w,[s*(i+.5)*.075,.03*i,-.025*i],[.076,.046,steps[i]],i===0||i===7?0x54dedd:0xc5ffed,.97);
        mesh.material.transparent=true;mesh.material.opacity=.81;
        piece(w,[s*(i+.5)*.075,.03*i+.018,-.025*i+steps[i]*.5],[.076,.032,.03],0xffface,1.8);
      }
    }
  }
  set(t:number,p:V3,size:number,yaw:number,bank:number,fold=0) {
    const {sin}=Math;
    this.root.position.set(...p);this.root.scale.setScalar(size);
    this.root.rotation.set(.17+.105*sin(4*t),yaw,bank,'YXZ');
    this.bulb.material.emissiveIntensity=4.8+1.1*sin(t*9.425);
    this.wings.forEach((wing,i)=>{
      const side=i?1:-1;
      wing.rotation.order='YXZ';
      wing.rotation.z=side*((.18+.63*sin(t*67))*(1-fold)-.28*fold);
      wing.rotation.y=side*(.14+1.06*smooth(.1,1,fold));
    });
  }
  land(t:number,p:V3,head:Pose,arrival:number) {
    const fold=smooth(15.33,15.72,t);
    this.set(t,p,.176,Math.PI-2.7*smooth(arrival,15.36,t),.18*Math.sin(t*9),fold);
    this.perch.fromArray(head.q).multiply(this.turn);
    this.root.quaternion.slerp(this.perch,smooth(15.21,15.54,t));
    this.bulb.material.emissiveIntensity*=1-.5*fold;
  }
}
