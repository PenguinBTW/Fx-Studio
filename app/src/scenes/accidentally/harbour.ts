// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { smooth as s } from '../../engine/voxel/core/math';
import { handPoint } from '../../engine/voxel/core/rig';
import { act } from './duet';
import { city, counter } from './plaster';
import { cos, sin, portFlight, PI, tau, lastTouch, kick, lens } from './clock';
import { ball, batch, blue, box, bulbs, cord, cream, gold, heart, ink, lemon, mat, mint, model, part, pink, rand,
  red, ring, round, sea, sundae, twins, white, wine, type Parent, type Stage } from './workshop';

function gull(p:Parent){
  const root=part(p),body=part(root);
  box(body,0,0,0,.42,.415,.85,white);
  box(body,0,.19,-.36,.484,.511,.536,white);
  box(body,0,.124,-.742,.317,.144,.254,lemon);
  box(body,0,.082,.493,.44,.11,.36,0xa9dbe6);
  const wings=[-1,1].map(i=>{
    box(body,i*.243,.247,-.444,.048,.097,.109,ink);
    box(body,i*.224,.114,-.423,.074,.064,.139,pink);
    box(body,i*.144,-.226,.116,.096,.145,.176,gold);
    const wing=part(body,i*.182,.081,0);
    for(let j=0;j<6;j++)box(wing,i*(j+.5)*.142,.117*sin(j*.785),.047*j,.144,.12,.577-.049*j,
      [white,white,white,0xc2d3da,0x42506a,ink][j]);
    return wing;
  });
  return {root,fly(t:number){
    body.rotation.z=.22*sin(t*3.31);body.rotation.y=.33*cos(t*1.63);
    wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.21+.74*sin(t*10.39)));
  }};
}
export function harbour(stage:Stage,p:Parent){
  const town=model(stage,p,city(),.52,0,-.78,-95);
  for(const i of [-1,1]) {
    const b=town.clone();b.rotation.y=-i*1.571;b.position.set(i*12.6,-.18,-49);p.add(b);
    for(let j=0;j<9;j++){
      const g=part(p,i*(5.8+rand(j,i)*2.2),-.06,-10*j-5);
      const sail=batch(g,200,.07);
      for(let k=-6;k<=6;k++){
        sail.put(0,.18,k*.31,1.38-.14*Math.max(0,Math.abs(k)-3),.557,.315,red);
        sail.put(0,.5,k*.31,1.44-.15*Math.max(0,Math.abs(k)-3),.128,.315,cream);
      }
      sail.put(0,2.65,0,.068,4.36,.068,wine);
      for(let k=0;k<17;k++)sail.put(0,1+.2*k,.08+.047*(17-k),.1,.208,.095*(17-k),k%6<2?mint:white);
      sail.finish();g.rotation.y=i*(.32+j*.48);
    }
  }
  const surf=mat(0x067e9c,.15,true);
  box(p,0,-.27,-50,175,.36,169,surf);
  const foam=batch(p,3950,.38);
  for(let i=0;i<3800;i++){
    const z=rand(i,1)*122;
    foam.put((rand(i)-.5)*40,-.067+rand(i,2)*.043,-z,rand(i,4)*1.05+.06,.024,.03+rand(i,5)*.08,
      [0x16a8b9,0x008293,0x4acbd2,0xb1f5e3,0x228db7][i%5]);
  }
  foam.finish();
  for(let j=0;j<5;j++)bulbs(p,-11,11,14.1,-39-j*13,1.54,29);
  const bird=gull(p);bird.root.rotation.y=PI-.36;
  const fruit=twins(bird.root.children[0],0,-.48,-.74,.65);
  const flock=Array.from({length:12},()=>gull(p));
  return (t:number)=>{
    foam.o.position.z=.54*t;foam.o.position.x=.34*sin(2*t);
    bird.root.position.set(...portFlight(t));bird.fly(t);
    bird.root.rotation.y=PI+.58*sin(t*1.83);fruit.rotation.z=.33*sin(t*4.53);
    fruit.position.y=-.48-1.18*s(8.73,9.74,t);
    flock.forEach((b,j)=>{
      b.root.position.set((j%2?1:-1)*(2.76+j*.581)+sin(2*t+j),3.18+(.5+.5*sin(j*12))*5.26+sin(t*2+j),
        -11-5.91*t-1.44*j);b.root.scale.setScalar(.67);b.fly(t+.231*j);
    });
  };
}
export function cafe(stage:Stage,p:Parent,tall=false){
  model(stage,p,counter(),.146);
  model(stage,p,city(),.48,0,-3.92,-18);
  box(p,0,-.857,-12,120,1,69,sea);
  const marquee=part(p,0,3.75,-2.19);
  for(const j of [-1,1]){
    const trim=part(marquee,j*1.07,0,0);trim.rotation.z=j*.111;
    for(let k=0;k<3;k++)box(trim,j*1.22,.19-k*.18,0,3.6-.48*k,.106,.137,k%2?red:cream,.44);
  }
  twins(marquee,0,.112,.073,.742);
  bulbs(p,-4.88,4.88,3.55,-.74,.54,17);
  for(const j of [-1,1]){
    const chain=part(p,j*2.16,3.35,-.4);
    box(chain,0,-.39,0,.034,1.34,.034,ink);
    round(chain,0,-1,0,.102,.36,red,.357);
    ball(chain,0,-1.17,0,.171,cream,1.7);
    const fruits=batch(p,240,.13,new T.DodecahedronGeometry(1));
    for(let k=0;k<106;k++){
      const a=k*2.4;
      fruits.put(j*(2.09+rand(k)*1.82),1.14+rand(k,2)*.29,.85+.23*sin(a),.106,.107,.096,
        [red,lemon,0x69b835,0xff7638][k%4]);
    }
    fruits.finish();
    for(let k=0;k<5;k++){
      const x=j*(1.71+.56*k);
      round(p,x,1.21,1.146,.207,.44,k%2?red:sea,.155);
      ring(p,x,1.434,1.146,.206,.022,cream).rotation.x=PI/2;
      ball(p,x,1.447,1.146,.181,[pink,lemon,cream][k%3]);
      twins(p,x,1.65,1.146,.157);
    }
  }
  const sweet=sundae(p,0,1.027,.792,.198);
  const cherries=twins(p,0,1.19,.94,.321);
  const spoons=[-1,1].map(i=>{
    const g=part(p,.054*i,1.27,.783,.621);
    const metal=mat(0xd2e8fc,.22,true);
    const stem=box(g,0,.225,0,.031,.431,.026,metal);
    const tip=ball(g,0,.009,0,.062,metal);tip.scale.y=.115;
    const scoop=ball(p,0,0,0,.058,i<0?pink:cream,.25);
    const axis=new T.Vector3(0,1,0),pivot=new T.Vector3(),target=new T.Vector3(),dir=new T.Vector3();
    return (t:number)=>{
      const pick=i<0?182.01:182.48;
      const angle=i*(-.69+.49*s(181.71+(i>0?.613:0),183.47+(i>0?.26:0),t)-.17*lastTouch(t)+.071*sin(5*t));
      g.visible=t>=30;scoop.visible=t>pick;
      g.position.set(.054*i,1.27,.783);g.rotation.set(0,0,angle);
      stem.scale.y=.431;stem.position.y=.225;tip.scale.set(.062,.115,.062);
      if(t<=181.08)return;
      // The wrist drives one end of the spoon. The two spoonfuls share
      // a contact height even though the actors have different heights.
      const {pl,pose}=act(t,i,tall);
      const grip=s(pick-.28,pick,t),lift=s(pick,pick+.51,t),meet=s(183.02,183.38,t),lower=s(183.62,184.57,t);
      pivot.set(-sin(angle),cos(angle),0).multiplyScalar(.274).add(g.position);
      pivot.lerp(target.set(...handPoint(pl,pose,i<0?'armL':'armR')),grip);
      g.position.set(i*(.054+.085*lift-.084*meet+.077*lower),
        1.27+.298*lift+.083*meet-.326*lower,.783+.183*lift-.131*lower);
      dir.subVectors(pivot,g.position);
      const length=dir.length()/.621;
      g.quaternion.setFromUnitVectors(axis,dir.normalize());
      stem.scale.y=length;stem.position.y=length*.5;
      tip.scale.set(.062+.035*grip,.115-.038*grip,.062+.049*grip);
      scoop.position.copy(g.position);scoop.position.y+=.031;
      scoop.scale.setScalar(.056*s(pick,pick+.22,t)*(1-lower));
    };
  });
  const visitor=gull(p);visitor.root.scale.setScalar(.548);visitor.root.rotation.y=1.062;
  const spark=heart(p,0,1.78,.93,.18,red,.46);
  const lamp=new T.PointLight(0xff962c,1.91,5);lamp.position.set(.082,2.68,1.74);p.add(lamp);
  return (t:number)=>{
    const final=t>180,first=t<30;
    lamp.intensity=(final?3.25:1.87)+.26*kick(t);
    sweet.visible=!first;cherries.visible=first;
    cherries.position.y=1.2+2.16*(1-s(9.76,13.16,t))+.11*Math.abs(sin(8.56*t))*(1-s(13,15,t));
    cherries.rotation.y=1.47*(1-s(9.69,13.76,t))+.195*sin(t*4);
    spoons.forEach(move=>move(t));
    visitor.root.visible=final||t<17;
    visitor.root.position.set(-1.37-.087*sin(3*t),1.19+.044*Math.abs(sin(t*6))+(first?1.71*(1-s(10,13.4,t)):0),1.02);
    visitor.root.rotation.y=2.11+.32*sin(2*t);
    visitor.fly(t*.49);
    spark.visible=final||t>82;
    if(spark.visible){
      const {p:eye,l}=lens(t,false);
      spark.position.x=final?0:(eye[0]-l[0])/(eye[2]-l[2])*.81;
    }
    spark.position.y=final?1.71+(.59+.048*sin(2.31*t))*s(183.38,184.08,t):1.52+.28*s(82.42,83.24,t)+.43*s(84.35,85.65,t);
    spark.scale.setScalar(final?.228*s(183.38,183.82,t)*(.96+.12*kick(t)):.168*s(82.42,83.41,t));
    spark.rotation.y=.31*sin(t*3.61);
  };
}
export function cab(p:Parent){
  const g=part(p);
  box(g,0,-.33,0,2.87,.52,1.41,wine);
  box(g,0,-.085,0,2.94,.17,1.47,red);
  box(g,0,.29,-.39,2.86,.66,.19,sea);
  box(g,0,-.007,.72,2.87,.322,.111,lemon);
  for(let j=-6;j<=6;j++)ball(g,j*.212,0,.791,.071,cream,1);
  heart(g,0,-.12,.823,.43,red);
  for(const i of [-1,1]){
    box(g,1.42*i,.136,0,.103,.46,1.47,red);
    box(g,1.42*i,.41,0,.133,.138,1.47,cream);
    ring(g,i,-.45,.71,.237,.069,ink);
    ball(g,i,-.45,.71,.17,lemon);
  }
  return g;
}
export function wheel(p:Parent){
  const axis=part(p,0,7.25,-1.46);
  for(const i of [-1,1]){
    box(p,i*2.43,3.32,-1.49,.52,10.1,.7,sea).rotation.z=.56*i;
    box(p,i*2.43,3.32,-1.11,.17,10.1,.115,lemon,.35).rotation.z=.56*i;
  }
  for(let j=0;j<6;j++)ring(axis,0,0,.12,j===0?1.32:j===1?1.79:5.27+j*.34,j%2?.082:.129,
    [red,lemon,cream,wine,red,lemon][j],j%2?.63:0);
  const m=batch(axis,950,.91,new T.IcosahedronGeometry(1));
  for(let k=0;k<256;k++)for(const r of [1.55,6.03,7.21]){
    const a=tau*k/256;m.put(r*sin(a),r*cos(a),.263,.066,.066,.057,k%4?cream:pink);
  }
  m.finish();
  for(let i=0;i<24;i++){
    const g=part(axis);g.rotation.z=i*tau/24;
    box(g,0,3.47,0,.094,6.94,.141,i%2?red:lemon,.17);
    box(g,.423,6.32,.16,.083,1.49,.09,white,.37).rotation.z=-.59;
    box(g,-.423,6.32,.16,.083,1.49,.09,white,.37).rotation.z=.59;
  }
  heart(axis,0,0,.6,2.083,red,.84);
  const cars=Array.from({length:12},(_,i)=>{
    const g=part(p);if(i===0)g.visible=false;
    const c=[red,blue,wine,sea][i%4];
    box(g,0,0,0,1.823,.53,1.14,c);
    box(g,0,.31,0,1.91,.13,1.19,lemon,.5);
    for(const j of [-1,1])box(g,j*.781,.65,-.1,.083,1.67,.15,cream);
    round(g,0,1.42,0,.45,.29,c,1.06);
    heart(g,0,0,.59,.381,white,.71);return g;
  });
  return (angle:number)=>{
    axis.rotation.z=-angle;
    cars.forEach((g,j)=>{const a=angle+tau*j/12;g.position.set(6.6*sin(a),7.25+6.6*cos(a),-.33);g.rotation.z=.09*sin(a*5);});
  };
}
