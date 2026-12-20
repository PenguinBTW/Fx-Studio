// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,Set,T,ball,ring,pipe,group,dice,tau,dust,mesh,place,s,glint,type XYZ} from '../viopls_reel/stage';
import {take} from '../viopls_reel/portrait';

function disc(){
  const geo=new T.SphereGeometry(1,64,44),p=geo.attributes.position;
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    p.setZ(j,z*(.118+.57*(x*x+y*y)));
  }
  geo.computeVertexNormals();
  return geo;
}

export function blood(b:Bench){
  const a=new Set(b,'#390817',.027,6,4800,4.1,4.4),p=a.scene;
  const rand=dice(592),red=b.mat('#dd2731',.35),plum=b.mat('#5d1221',.45);
  const geo=disc(),flow=group(p);
  const field=Array.from({length:84},(_,j)=>{
    const r=2+rand()*3.1,d=rand()*tau;
    const o=mesh(flow,geo,red,r*Math.sin(d),r*Math.cos(d),-2);
    o.scale.setScalar(.43+.52*rand());o.rotation.z=d;return o;
  });
  const vessel=b.mat('#7a182c',.56);
  vessel.side=T.BackSide;
  mesh(p,new T.CylinderGeometry(6,6,36,96,1,true),vessel).rotation.x=Math.PI/2;
  const motes=dust(p,1900,11),hero=group(p);
  mesh(hero,geo,b.mat('#ff5145',.34));
  const nucleus=ball(hero,plum,0,0,.18,.363,.409,.28);
  const rim=ring(hero,b.metal,0,0,.248,.356,.012);
  const pearls=Array.from({length:14},(_,i)=>{
    const d=tau*i/14;return ball(hero,b.paper,.61*Math.cos(d),.61*Math.sin(d),.29,.054);
  });
  const cell=group(p);
  ball(cell,b.mat('#ffb483',.43),0,0,0,.83,.92,.59);
  ball(cell,plum,0,0,.425,.36,.33,.235);
  ring(cell,b.metal,0,0,.574,.26,.023);
  for(let j=0;j<18;j++){
    const d=tau*j/18;
    ball(cell,red,.61*Math.cos(d),.7*Math.sin(d),.387,.045+rand()*.05);
  }
  const spark=glint(cell,0,.036,.692,.54,'#ff2b08',2.1);
  const leads=[-1,1].map(d=>{
    const port=group(cell,d*.217,.12,.655);
    ball(port,b.edge,0,0,0,.056);
    const path:XYZ[]=[[0,0,0],[d*.26,.23,.01],[d*.42,.76,-.07],[d*.21,1.07,-.13],[-d*.217,1.125,-.134]];
    const wire=group(port);
    pipe(wire,b.iron,path,.043);ball(wire,b.edge,-d*.217,1.125,-.134,.043);
    return {wire,d};
  });
  const light=place(p,new T.PointLight('#ff5014',9,6),1.4,1,1.4);
  return take(a,(a,id,u,mm,t)=>{
    motes(t);
    field.forEach((o,j)=>{
      o.position.z=(t*1.08+j*.923)%16-13;
      o.rotation.x=Math.sin(j*2+t*.64);o.rotation.y=t*.54+j;
    });
    const i=['stream','dna','load'].indexOf(id);
    hero.visible=i>=0;cell.visible=!hero.visible;
    const peel=i===0?0:i===1?s(.08,.87,u):1;
    nucleus.position.set(.82*peel,.06+1.97*peel,.18+1.22*peel);
    rim.position.copy(nucleus.position);rim.scale.y=1.14;
    hero.rotation.set(.27+.3*Math.cos(t*1.82),-.48+.5*Math.sin(t*1.35),t*.49);
    pearls.forEach((o,j)=>{
      const v=i===2?s(.025*j,.46+.025*j,u):0;
      o.visible=v>0;o.scale.setScalar(.067*v);o.position.z=.293+1.2*(1-v);
    });
    const release=id==='free'?1:id==='sever'?s(.44,.63,u):0;
    for(const {wire,d} of leads)wire.rotation.z=-d*release*(.89+.1*Math.sin(7*t));
    const fly=id==='free'?u:0;
    cell.position.y=1.23*fly;cell.rotation.z=.072*Math.sin(t*3)-.72*fly;
    spark.visible=!release;spark.scale.setScalar(.61+.29*Math.sin(t*13));
    light.position.x=1.4*Math.cos(t*2);
    if(i>=0)a.look([0,.16*Math.sin(t*2),.14],i===0?8.4-3.32*u:i===1?4.25+1.28*u:5.14-1.67*u,mm,
      -.39+.52*u,.17-.24*u,.13,25);
    else a.look([0,cell.position.y+(id==='sever'?.84:.31*(1-fly)),.51],
      id==='link'?6.65-2.6*u:id==='cancer'?3.43-.76*u:id==='sever'?2.98+1.12*u:4.6-3.69*u,
      mm,.17-.31*u,-.13+.25*u,-.07,26);
  });
}
