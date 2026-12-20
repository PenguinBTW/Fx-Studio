// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Bench, box, canvas, contact, drum, dust, group, mesh, Node, pipe, place, print, ring, s, speckle, Stage, tau, turn } from '../studio/bench';
import { blinds, hand, profile } from './shadow';
import { FPS } from '../config';

function receiver(p:Node,b:Bench) {
  const a=group(p);
  pipe(a,b.iron,[[-1.98,-.31,0],[-1.33,.09,0],[0,.19,0],[1.33,.09,0],[1.98,-.31,0]],.226);
  for(const side of [-1,1]) {
    const cup=group(a,side*1.942,-.27);
    cup.rotation.z=-side*.29;
    turn(cup,b.iron,[[0,-.541],[.471,-.521],[.548,-.44],[.55,-.36],[.487,-.29],[.34,-.07],
      [.304,.178],[.23,.257],[.13,.296],[.001,.31]]);
    ring(cup,b.edge,0,-.328,0,.517,.026).rotation.x=Math.PI/2;
    ring(cup,b.iron,0,-.476,0,.461,.055).rotation.x=Math.PI/2;
    for(let i=0;i<14;i++)drum(cup,b.ink,.33*Math.sin(i*tau/14),-.543,.33*Math.cos(i*tau/14),.034,.018);
  }
  return a;
}

function desk(p:Node,b:Bench) {
  box(p,b.wood,0,-.37,0,28,.74,13,.09);
  contact(p,0,0,0,8.1,6.6);
  box(p,b.iron,0,.125,0,4.65,.18,3.81,.087);
  box(p,b.red,0,.512,0,4.72,.75,3.8,.281);
  box(p,b.red,0,1.08,-.28,3.54,1.78,2.23,.32);
  const front=group(p,0,1.089,1.096);
  front.rotation.x=-.76;
  box(front,b.red,0,0,0,3.92,2.384,.797,.21);
  for(const side of [-1,1]){
    for(const z of [-.82,.09])box(p,b.red,side*1.165,2.061,z,.341,.651,.273,.114);
  }
  for(const [z,r,m] of [[.419,1.157,b.iron],[.471,1.05,b.metal],[.523,.69,b.iron],[.586,.571,b.edge]] as const)
    drum(front,m,0,0,z,r,.104).rotation.x=Math.PI/2;
  const label=canvas(640,640);
  label.fillStyle='#ffedc9';label.fillRect(0,0,640,640);
  print(label,'EMERGENCY',320,198,476,86,'#181615','900 Pilot',5);
  print(label,'911',320,381,393,313,'#b21d12');
  speckle(label);
  mesh(front,new T.CircleGeometry(.512,64),b.label(label),0,0,.652);
  for(let i=0;i<10;i++){
    const theta=tau*i/11+.37;
    const x=.852*Math.cos(theta),y=.852*Math.sin(theta);
    drum(front,b.iron,x,y,.543,.17,.047).rotation.x=Math.PI/2;
    ring(front,b.edge,x,y,.562,.17,.021);
  }
  box(front,b.iron,.755,-.697,.595,.42,.141,.21,.035).rotation.z=-.646;
  const handset=receiver(p,b);
  const grab=hand(handset,b);
  grab.scale.setScalar(.68);grab.rotation.z=.49;
  const points=[];
  for(let i=0;i<=540;i++) {
    const t=i/540;
    points.push(new T.Vector3(-2.17-1.18*Math.sin(t*Math.PI)+.118*Math.sin(37*t*tau),
      1.961-1.86*t+.083*Math.cos(37*t*tau),-.61+3.36*t));
  }
  const cord=mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),960,.062,8),b.iron);
  const attr=cord.geometry.attributes.position,rest=attr.clone();
  pipe(p,b.iron,[[-2.17,.16,2.74],[-1.61,.103,2.68],[-1.36,.093,2.41],[-1.49,.152,1.87]],.083);
  return (t:number)=>{
    const up=s(27.854,29.031,t),inHand=s(27.19,27.86,t);
    grab.position.set(.43+(1-inHand)*6,.29+(1-inHand)*4,.28);
    handset.position.set(.92*up,2.21+2.22*up,-.39+.52*up);
    handset.rotation.z=.39*up;
    for(let i=0;i<attr.count;i++){
      const u=1-cord.geometry.attributes.uv.getX(i);
      attr.setXYZ(i,rest.getX(i)+up*1.19*u,rest.getY(i)+up*1.47*u,rest.getZ(i)+u*(.21+.52*up));
    }
    attr.needsUpdate=true;
  };
}

export function call(b:Bench) {
  const a=new Stage(b,'#271e1c',.023);
  const scene=group(a.scene),puppet=group(a.scene);
  const moving=desk(scene,b),motes=dust(a.scene);
  const window=blinds(a.scene,b,-6);
  const face=profile(puppet,b);
  const handset=receiver(face,b);
  handset.rotation.z=.997; handset.scale.setScalar(.673);
  handset.position.set(.55,.05,.89);
  const grasp=hand(face,b);
  grasp.position.set(.84,.03,1.21);grasp.rotation.z=-.83;grasp.scale.setScalar(.63);
  const loose=hand(puppet,b);
  loose.scale.set(.84,.84,1);
  pipe(face,b.ink,[[0,-1.14,.91],[-.41,-1.28,.86],[-.78,-1.73,.58],[-.83,-2.9,.35],[-.15,-5,.54]],.048);
  const lamp=place(a.scene,new T.PointLight('#ff2611',28,12),-3,2.3,2.6);
  a.animate=t=>{
    motes(t);
    const caller=Math.round(t*FPS)/FPS>=29.03;
    puppet.visible=caller;scene.visible=!caller;
    const red=s(27.96,28.4,t)*(.5+.5*Math.sin(t*8.5));
    lamp.position.x=4*Math.sin(t*4.25);
    lamp.intensity=6+red*83;
    window.color.setRGB(1.4+red,1.19-red,1.1-red*.98);
    if(!caller) {
      moving(t);
      const back=s(26.61,28.25,t),follow=s(27.92,29.35,t);
      a.look([0,1.18+1.86*follow,1.27-1.26*back],3.21+1.27*back+.58*follow,49+8*follow,
        -.37+.61*back,.79-.46*back-.22*follow,-.11+.151*back,27,-.52);
    }else{
      const bow=s(29.09,29.83,t)*(1-s(29.89,31.46,t));
      const show=s(30.72,31.8,t)*(1-s(32.03,33.83,t));
      const push=s(31.89,34.46,t);
      face.position.set(.18-.61*bow+.22*show,1.81-.59*bow,.06);
      face.rotation.z=.11+.48*bow+.09*show;
      loose.position.set(-1.74+show*.36,-2.84+3.96*show,1.41);
      loose.rotation.z=-1.16+.28*show;
      a.look([.12-.58*show,1.74-.59*bow-.36*show+.34*push,.44+.68*show],6.58+.53*show-3.21*push,
        41+21*push,.27-.6*push-.26*show,.089*bow,.057-.135*push,22);
    }
  };
  return a;
}
