// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { basic, Bench, box, drum, dust, group, kelvin, knock, mesh, Node, place, ring, s, Stage, tau } from '../studio/bench';
import { warning } from './paper';

function roller(p:Node,b:Bench,y:number) {
  const a=group(p,0,y,.64);
  drum(a,b.iron,0,0,0,.34,7.81).rotation.z=Math.PI/2;
  for(const side of [-1,1]){
    for(let j=0;j<7;j++)
      drum(a,j%2?b.metal:b.edge,side*(2.46+j*.108),0,0,.401,.107).rotation.z=Math.PI/2;
    for(let i=0;i<24;i++) {
      const rot=group(a,side*2.2);rot.rotation.x=i*tau/24;
      box(rot,b.metal,0,0,.341,.23,.077,.068,.012);
    }
  }
  return a;
}

export function press(b:Bench) {
  const a=new Stage(b,'#1a2423',.018);
  const motes=dust(a.scene);
  box(a.scene,b.enamel,0,1,-1.37,25,20,1.75,.12);
  box(a.scene,b.wood,0,2,-.48,7.32,17,.49,.08);
  box(a.scene,b.iron,0,2,-.22,5.35,16,.43,.067);
  const feed=group(a.scene),gate=group(a.scene);
  const rollerA=roller(feed,b,-.08),rollerB=roller(gate,b,4.75);
  box(feed,b.enamel,0,-2.35,1.05,19,4.14,1.02,.093);
  box(feed,b.metal,0,-.46,1.58,19,.086,.062,.025);
  for(const side of [-1,1]) {
    for(const x of [2.64,2.91,4.4,6.89])drum(a.scene,b.metal,x*side,1,.18,.094,15);
    box(a.scene,b.enamel,side*3.63,1,.14,1.05,17,1.7,.09);
    box(a.scene,b.metal,side*3.63,1,1.005,.413,17,.071,.038);
    for(let j=-2;j<6;j++){
      const x=3.63*side,y=j*1.47;
      drum(a.scene,b.iron,x,y,1.115,.139,.12).rotation.x=Math.PI/2;
      box(a.scene,b.edge,x,y,1.176,.21,.04,.02).rotation.z=side*.73+j;
    }
    for(let j=0;j<30;j++)box(a.scene,b.iron,side*5.81,-3+j*.292,-.08,2.26,.174,.095,.041);
    ring(a.scene,b.metal,side*6.84,.73,.76,1.16,.202);
  }
  const shutters=[-1,1].map(side=>{
    const arm=group(gate);
    box(arm,b.metal,0,0,.8,4.12,1.27,1.74,.088);
    box(arm,b.red,0,0,1.694,3.87,.97,.056,.044);
    for(let i=0;i<6;i++)box(arm,b.iron,-1.48+i*.59,0,1.757,.23,.88,.034).rotation.z=-.38;
    box(arm,b.edge,-side*1.96,0,1.71,.145,1.17,.13,.03);
    return arm;
  });
  box(gate,b.iron,0,-1.82,-.29,6.1,3.34,.48);
  box(gate,b.enamel,0,6.64,.84,15,3.34,1.14,.065);
  for(let i=0;i<4;i++)box(gate,b.metal,0,-1.17-i*.23,.25,6.1,.13,.64,.033);
  const amber=basic('#ff471b',3);
  box(gate,amber,0,-.86,.28,6.1,.08,.19);
  const light=place(a.scene,new T.PointLight(kelvin(3850),14,10),-1,4,3);
  const warningLamp=place(gate,new T.PointLight('#ff3009',22,6),0,-.58,2.3);
  const sheet=mesh(a.scene,new T.PlaneGeometry(4.8,5.69,40,100),warning(b));
  const v=sheet.geometry.attributes.position,uv=sheet.geometry.attributes.uv;
  sheet.frustumCulled=false;
  a.animate=t=>{
    motes(t);
    const last=t>=30;
    gate.visible=last;feed.visible=!last;
    const marks=[19.83,21.03,22.41,24.56];
    let advance=1.42,bounce=0;
    for(const [index,at] of marks.entries()){
      advance+=[1.04,.926,.941,1.56][index]*s(at-.164,at+.176,t);
      bounce+=knock(t,at+.106);
    }
    const frame=s(19.66,23.96,t),all=s(24.28,26.93,t);
    const brake=s(35.12,35.4,t),slam=knock(t,35.4),hit=s(35.29,36.54,t);
    const feedDown=2.72*s(34.12,36.64,t);
    const bottom=last?3.36-feedDown:advance-5.69;
    rollerA.rotation.x=-advance/.34;rollerB.rotation.x=feedDown/.34;
    shutters.forEach((arm,i)=>arm.position.x=(i?1:-1)*(2.062+2.9*(1-brake)+.084*Math.abs(slam)));
    warningLamp.intensity=7+17*brake+3*Math.sin(6*t);
    light.position.set(-1.22+.71*Math.sin(t),last?3.2:2.3+all,3.8);
    for(let i=0;i<v.count;i++) {
      const u=uv.getX(i)-.5,q=uv.getY(i);
      const y=bottom+5.69*q;
      const wave=Math.sin(q*6.28+u*.4);
      const fold=last?s(36.49,37.21,t)*(1-s(.28,.72,q)):0;
      const z=.175+.029*wave+.084*u*u+.18*bounce*q+fold*(.65-.78*Math.cos(12*q));
      v.setXYZ(i,4.8*u,y+u*.032-fold*q*.56,z);
    }
    sheet.geometry.computeVertexNormals();v.needsUpdate=true;
    if(!last) {
      a.look([.16+.19*frame-.35*all,1.29+.21*frame+1.19*all+.041*bounce,.21],3.74+.91*frame+3.59*all,
        63-18*all,-.26+.43*frame-.29*all,-.18+.31*frame+.09*all,.085-.133*frame+.077*all,32);
    }else{
      const away=s(36.81,38.09,t);
      a.look([0,2.39-1.69*brake+.31*away+.12*slam,.72],5.79-1.21*hit+3.04*away,56-9*away,
        .29-.49*hit+.17*away,.28-.16*brake+.039*slam,-.06+.106*hit,18);
    }
  };
  return a;
}
