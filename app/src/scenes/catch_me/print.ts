// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { makeRT } from '../../engine/gl';
import type { VoxelStage } from '../../engine/voxel/render/stage';
import { group, box, Chips, mesh, noise, poppy, tube } from '../deathbed/workbench';
import { cast } from '../deathbed/cast';
import { roomGrid } from '../deathbed/room';
import { L, PI, S, cos, sin, type Slate } from '../deathbed/marks';
import { inkX, inkY, pollen } from './ink';
import { aspect, gate, memory, paperH, paperW, printPose, pull, toss, catchAt } from './score';

const release=memory(toss-.00001).bud!.p,origin=new T.Vector3(...release);

function loft(stage:VoxelStage,room:T.Group,album:T.Texture){
  stage.addGrid(roomGrid(),{parent:room,emisWindow:()=>[40,60]});
  box(room,0,.105,-1.05,2.92,.21,1.27,0x714638);
  const props=new Chips();
  for(let i=0;i<13;i++){
    const z=-.24+i*.26;
    props.add(0,.74,z,9,.18,.255,i%2?0x7c3927:0x914523);
    for(let j=0;j<64;j++)props.add(7*noise(i,j)-3.5,.83,z+.23*noise(j,i)-.116,
      .34*noise(j,77)+.04,.002,.005,j%3?0x69321e:0xcb7841);
  }
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const x=side*(1.87+.07*sin(i*3.1)),y=.935+i*.22;
    props.add(x,y,.74,1.15,.195,1.31,0xffde98);
    for(const j of [-1,1])props.add(x,y+j*.096,.74,1.19,.027,1.36,[0x23455a,0x98362a,0x26746c,0xa0642d][i]);
  }
  album.colorSpace=T.SRGBColorSpace;
  album.anisotropy=8;
  const exposure=new T.MeshBasicMaterial({map:album});
  for(let j=0;j<4;j++){
    const frame=group(room,j*.486-1.21,.842+.008*j,1.29+.09*cos(4*j));
    frame.rotation.y=[.39,.037,-.16,.22][j];
    box(frame,0,0,0,.52,.007,.63,0xffebca,.22);
    const geo=new T.PlaneGeometry(.465,.486),uv=geo.attributes.uv;
    for(let k=0;k<uv.count;k++)uv.setX(k,(j+.024+uv.getX(k)*.952)/4);
    const print=mesh(frame,geo,exposure,0,.004,-.032);
    print.rotation.x=-PI/2;print.castShadow=false;
  }
  props.cast(room);
  const bulbs=new Chips();
  for(let i=-27;i<=27;i++){
    const x=i*.203,y=3.61+.052*x*x+.21*cos(x*1.27);
    bulbs.add(x,y,-3.3,.222,.025,.02,0x2a1816,.07*x-.23*sin(x*1.27));
    if(i%2)bulbs.add(x,y-.09,-3.3,.093,.159,.107,0xffa837);
  }
  bulbs.cast(room,5);
  const mug=group(room,.87,.873,1.19);
  mug.scale.setScalar(.85);
  const glaze=new T.MeshStandardMaterial({color:0xffedca,roughness:.27});
  const blue=new T.MeshStandardMaterial({color:0x125c6d,roughness:.23});
  mesh(mug,new T.CylinderGeometry(.444,.34,.68,64),glaze,0,.34);
  mesh(mug,new T.CylinderGeometry(.638,.51,.052,64),blue,0,-.014);
  mesh(mug,new T.TorusGeometry(.436,.023,12,64),blue,0,.684).rotation.x=PI/2;
  mesh(mug,new T.TorusGeometry(.214,.044,14,56),blue,.463,.358);
  const head=new Chips();
  for(let i=0;i<64;i++){
    const a=i*PI/32;
    head.add(.433*sin(a),.594,.433*cos(a),.046,.028,.012,0x19606f,0,a);
    head.add(.411*sin(a),.428,.411*cos(a),.04,.034,.012,i%4?0x276c87:0xe47023,0,a);
    const r=.17+.21*i/64;
    head.add(r*sin(3*a),.697,r*cos(3*a),.12,.004,.04,0xffe7a8,0,a*3);
  }
  head.cast(mug,.12);
  mesh(mug,new T.CylinderGeometry(.422,.422,.012,64),new T.MeshLambertMaterial({color:0x66321d}),0,.688);
  const steam=Array.from({length:3},(_,i)=>{
    const path=new T.CatmullRomCurve3(Array.from({length:42},(_,j)=>new T.Vector3(.064*sin(j*.19+i),j*.014,.049*cos(j*.27))));
    const m=mesh(mug,new T.TubeGeometry(path,42,.009,6,false),new T.MeshBasicMaterial({
      color:0xffebcb,transparent:true,depthWrite:false,opacity:.24}),.12*(i-1),.703);
    m.castShadow=false;return m;
  });
  const lamp=new T.PointLight(0xffc179,7,5),fill=new T.PointLight(0xff9945,3,2.8);
  lamp.position.set(-1.36,3.54,1.51);fill.position.set(.53,2,-.05);
  room.add(lamp,fill);
  return (t:number)=>{
    steam.forEach((o,i)=>{o.rotation.y=t*1.6+i;o.scale.y=.85+.16*sin(i+t*2);});
    fill.intensity=.58+3.5*S(toss,catchAt,t);
  };
}

export function photograph(stage:VoxelStage,root:T.Group,album:T.Texture){
  const target=makeRT(undefined,undefined,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const paper=group(root),reader=cast(root,true),red=poppy(root);
  const tick=loft(stage,root,album);
  const trail=pollen(root);
  box(paper,0,-.074,-.017,paperW+.128,paperH+.27,.033,0xfff1cd,.48);
  box(paper,-.848,.153,-.073,.076,.17,.206,0xd7875e);
  box(paper,-.801,.153,.025,.152,.158,.065,0xffbf88);
  const image=mesh(paper,new T.PlaneGeometry(paperW,paperH),new T.MeshBasicMaterial({
    map:target.texture,fog:false,toneMapped:false,
  }),0,0,.001);
  image.castShadow=image.receiveShadow=false;
  const pts=Array.from({length:37},(_,i)=>{
    const a=PI*i/18,x=.078*inkX(a),y=.0736*inkY(a);
    return new T.Vector3(x-.09*y,-.714+y+.16*x,.004);
  });
  for(let j=1;j<pts.length;j++)tube(paper,pts[j-1],pts[j],.011,0xc42d1c,.28);
  const pt=new T.Vector3(),destination=new T.Vector3();
  return {target,reader,album,
    expose(t:number,view:Slate,inside:T.PerspectiveCamera){
      const {p,turn}=printPose(t);
      const k=pull(t);
      tick(t);reader.perform(view.cast[0],t);
      paper.position.set(...p);paper.rotation.set(0,-.129*k,turn);
      paper.updateMatrixWorld(true);
      // As the lens crosses the emulsion, first open the sides of the
      // negative, then reveal the stock. Neither edge ever holds a still.
      const width=Math.min(paperW,gate*aspect*(1+5.4*k));
      const height=width/aspect;
      const map=target.texture;
      map.repeat.set(paperW/width,paperH/height);
      map.offset.set((1-map.repeat.x)/2,(1-map.repeat.y)/2);
      red.visible=t>=toss;
      if(!red.visible)return trail(t,pt);
      const bud=view.bud!,u=Math.min(1,(t-toss)/(catchAt-toss)),arc=4*u*(1-u);
      pt.set(...release).project(inside);
      const scale=height/(2*inside.position.distanceTo(origin)*Math.tan(inside.fov*PI/360));
      pt.set(pt.x*width/2,pt.y*height/2,.044).applyMatrix4(paper.matrixWorld);
      pt.lerp(destination.set(...bud.p),S(0,1,u));
      pt.y+=.38*arc;pt.z+=.76*arc;pt.x+=.125*arc*S(.11,.41,u);
      red.position.copy(pt);
      trail(t,pt);
      red.scale.setScalar(L(scale*.98,bud.size!,S(0,.823,u)));
      red.rotation.set(.16*arc,.13*cos(t*4)+2*PI*S(0,.91,u),L(.28,bud.turn!,u)-.205*arc);
    },
  };
}
