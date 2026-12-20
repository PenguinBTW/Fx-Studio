// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import child from '../assets/CHILD.svg?raw';
import lock from '../assets/LOCK.svg?raw';
import your from '../assets/YOUR.svg?raw';
import { Bench, box, drum, group, knock, Node, place, relief, ring, s } from '../studio/bench';

function type(p:Node,b:Bench,svg:string,x:number,y:number,w:number,h:number) {
  const shapes=new SVGLoader().parse(svg).paths.flatMap(a=>a.toShapes());
  const a=relief(p,b.paper,shapes,svg===your?68:47,6);
  a.geometry.center();
  a.geometry.computeBoundingBox();
  const size=a.geometry.boundingBox!.getSize(new T.Vector3());
  a.scale.set(w/size.x,h/size.y,h/size.y);
  a.position.set(x,y,.157);
  return a;
}

function plate(p:Node,b:Bench) {
  const keyhole=(u:number)=>{
    const r=.717*u;
    const path=new T.Path();
    path.absarc(0,.34,r,-1.11,Math.PI+1.11,false);
    path.lineTo(-.555*u,-1.31*u);
    path.lineTo(.555*u,-1.31*u);
    path.closePath();
    return path;
  };
  const face=new T.Shape();
  face.moveTo(-18,-12);face.lineTo(18,-12);face.lineTo(18,12);face.lineTo(-18,12);face.closePath();
  face.holes.push(keyhole(1.18));
  const enamel=b.mat('#15423e',.56,.29);
  const front=relief(p,enamel,face,.42,.035);
  front.position.z=-.42;
  const uv=front.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/6,uv.getY(i)/6);
  const rim=new T.Shape();
  rim.moveTo(-.84,-1.6);rim.lineTo(.84,-1.6);rim.lineTo(1.001,.28);
  rim.absarc(0,.28,1.001,0,Math.PI,false);rim.closePath();
  rim.holes.push(keyhole(1));
  relief(p,b.metal,rim,.34,.041).position.z=-.141;
  for(const x of [-.648,.648]){
    drum(p,b.iron,x,-1.397,.223,.074,.061).rotation.x=Math.PI/2;
    box(p,b.edge,x,-1.397,.258,.117,.018,.012).rotation.z=x;
  }
}

export function door(p:Node,b:Bench) {
  const door=group(p,0,2.06,27.5);
  plate(door,b);
  for(const sign of [-1,1]){
    const x=sign*6.09;
    box(door,b.metal,x,-.2,.08,.044,5.12,.059,.018);
    box(door,b.wood,sign*7.05,0,.042,1.47,15,.44,.061);
    box(door,b.iron,sign*6.46,0,.263,.205,15,.13,.039);
    box(door,b.edge,sign*6.73,0,.257,.053,15,.064);
    for(const y of [-2.64,2.23]){
      ring(door,b.edge,x,y,.144,.115,.023);
      drum(door,b.metal,x,y,.112,.091,.072).rotation.x=Math.PI/2;
      box(door,b.iron,x,y,.149,.116,.021,.022).rotation.z=-.67;
    }
    for(let j=0;j<2;j++){
      box(door,b.metal,0,sign*(2.47+j*.096)-.194,.043,12.01,.034,.046);
    }
    box(door,b.metal,sign*4.79,1.786,.05,1.61,.041,.05);
    box(door,b.metal,sign*3.34,-1.77,.05,4.44,.042,.05);
    for(let i=-2;i<=2;i++) {
      const hinge=group(door,sign*7.03,i*1.37,.42);
      drum(hinge,b.metal,0,0,0,.31,1.32);
      for(const y of [-.61,-.52,.52,.61])drum(hinge,b.edge,0,y,0,.353,.064);
    }
  }
  type(door,b,your,0,1.784,7.39,.446);
  const left=type(door,b,child,-3.412,-.219,4.21,2.247);
  const right=type(door,b,lock,3.412,-.219,4.21,2.247);
  const bar=group(door);
  box(bar,b.red,0,0,-.66,2.08,3.3,.279,.064);
  for(let i=0;i<6;i++)
    box(bar,b.metal,0,-1.31+i*.21,-.51,1.9,.076,.03,.014);
  drum(bar,b.metal,0,.366,-.522,.41,.15).rotation.x=Math.PI/2;
  drum(bar,b.iron,0,.366,-.41,.331,.111).rotation.x=Math.PI/2;
  box(bar,b.edge,0,.366,-.337,.106,.505,.06,.026).rotation.z=-.82;
  const sweep=place(door,new T.PointLight('#ffe0ab',27,12),-3,1.9,3.85);
  const red=place(door,new T.PointLight('#ff3711',0,4),0,.12,.26);
  return (t:number)=>{
    door.visible=t>54.49;
    const close=s(58.37,58.78,t),clack=knock(t,58.78);
    bar.position.x=-2.71*(1-close)+.053*clack;
    sweep.position.x=-4.9+8.73*s(55.18,57.85,t);
    sweep.intensity=30-12*s(57.43,59.82,t);
    red.intensity=close*2.2+clack*.96;
    left.position.z=.143+.104*s(56.14,56.37,t)+.015*knock(t,56.37);
    right.position.z=.143+.104*s(56.56,56.79,t)+.015*knock(t,56.79);
  };
}
