// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { smooth as s, type V3 } from '../../engine/voxel/core/math';
import { POSES } from '../../engine/voxel/core/rig';
import { VoxelCrowd } from '../../engine/voxel/render/character';
import { beat, centre, cos, kick, liftOff, PI, sin, tau, train, wheelAngle, wheelTurn } from './clock';
import { ball, batch, blue, box, bulbs, cord, cream, gold, heart, ink, lemon, mat, mint, model, part, pink, rand,
  red, ring, round, sea, sweets, twins, white, wine, type Parent, type Stage } from './workshop';
import { cab, wheel } from './harbour';
import { city } from './plaster';
import { frost } from './marquee';

export function sights(stage:Stage,p:Parent) {
  const town=model(stage,p,city(),.51,0,-4.3,-24);
  for(const i of [-1,1]){
    const flank=town.clone();p.add(flank);
    flank.rotation.y=-i*1.06;flank.position.set(27*i,-4.5,-3);
  }
  return town;
}
export function coaster(stage:Stage,p:Parent){
  sights(stage,p);
  const path:V3[]=[];
  const bolts=batch(p,1009,.52);
  for(let i=0;i<=188;i++){
    const [x,h,z]=train(i*1.45/188),y=15.29-h;
    path.push([x,y,z-1.28]);
    bolts.put(x,y,z-1.28,.124,.136,1.52,red);
    for(const j of [-1,1])bolts.put(x,y,z-1.28+j*.761,.14,.14,.153,i%2?lemon:white);
  }
  bolts.finish();
  for(const i of [-1,1])cord(p,path.map(([x,y,z])=>[x,y,z+i*.53]),.097,lemon,.16);
  cord(p,path,.276,wine);
  for(const i of [12,31,51,73,100,133,183]){
    const [x,y,z]=path[i];
    for(const j of [-1,1]){
      cord(p,[[x,y-.21,z],[x+j*1.18,y-3.56,z-1.34],[x+j*2.11,-5,z-3.2]],.133,sea);
    }
  }
  ball(p,0,-2.1,0,.912,red,.32);
  const cart=cab(p);
  const wheels=[-1,1].map(i=>{
    const g=part(p,i*17,-3.5,-13,.706);
    return wheel(g);
  });
  const clouds=batch(p,1238,.31);
  for(let i=0;i<65;i++)for(let j=0;j<14;j++){
    clouds.put(rand(i)*85-41+2*sin(j),rand(i,5)*28+rand(j,i)*1.73,-27-rand(i,6)*44+3*cos(j),1+5*rand(i,j),1.23,3,white);
  }
  clouds.finish();
  return (t:number)=>{
    cart.position.set(...centre(t));cart.rotation.z=.079*sin(6.38*t);
    wheels.forEach((w,i)=>w(t*.46+i));
    clouds.o.position.x=1.3*(t-26);
  };
}
export function soda(p:Parent) {
  round(p,0,-.26,0,22,.52,sea);
  for(let i=0;i<14;i++)ring(p,0,.032,0,.753*i+.581,.037,i%2?mint:lemon,.37).rotation.x=PI/2;
  const bottles=part(p);
  for(let i=0;i<22;i++){
    const a=i*tau/22,g=part(bottles,12*sin(a),0,12*cos(a),1+rand(i)*.71);
    const c=sweets[i%6];g.rotation.y=a+PI;
    round(g,0,2.26,0,.82,4.52,mat(c,.14,true));
    round(g,0,5.01,0,.33,1,c,.82);round(g,0,5.93,0,.33,1.43,c);
    round(g,0,6.65,0,.42,.37,lemon);
    round(g,0,2.56,0,.845,1.84,cream);
    heart(g,0,2.48,.843,1.08,red);
    for(const y of [1.68,3.42,6.46])ring(g,0,y,0,y<4?.852:.34,.074,wine).rotation.x=PI/2;
  }
  const fizz=batch(p,750,.55,new T.TorusGeometry(1,.061,5,20));
  return (t:number)=>{
    bottles.rotation.y=t*.22;
    for(let i=0;i<750;i++){
      const a=rand(i)*tau,d=9.5+rand(i,1)*11,r=.035+.29*rand(i,3);
      fizz.put(d*cos(a),((rand(i,3)*24+t*(.9+rand(i,2)*3))%24)-4,d*sin(a),r,r,r,sweets[i%6],.19,-a-PI/2);
    }
    fizz.finish();
  };
}
export function bandstand(p:Parent,record=false) {
  const g=part(p);
  const disc=part(g),stage=part(g),sun=part(g);
  round(disc,0,-.25,0,8.8,.48,record?ink:cream,8.69);
  const tiles=batch(disc,8600,.11);
  for(let j=-39;j<=39;j++)for(let k=-39;k<=39;k++){
    const r=Math.hypot(j,k),a=Math.atan2(j,k);
    if(r>=38)continue;
    const wedge=Math.cos(14*a+.115*r)>.02;
    const c=record?r<13?(r>9?red:wine):Math.floor(r*2)%3?0x151333:0x311f50:
      r<13?((k+j)%2?0xffd486:cream):r<16?sea:r<33?(wedge?red:cream):wedge?lemon:wine;
    tiles.put(j*.227,-.086,k*.227,.225,.172,.225,c);
  }
  tiles.finish();
  // The bandstand freezes from the back row toward the camera. Keep
  // the two dancers on a warm island inside the sugar outline.
  const frostTime={value:0};
  if(!record){
    const material=tiles.o.material,compile=material.onBeforeCompile;
    material.customProgramCacheKey=()=>'scoop-frost';
    material.onBeforeCompile=(shader,renderer)=>{
      compile.call(material,shader,renderer);
      shader.uniforms.uFrostTime=frostTime;
      shader.vertexShader='uniform float uFrostTime;\n'+shader.vertexShader.replace('#include <color_vertex>',`
        #include <color_vertex>
        vec2 tile = instanceMatrix[3].xz;
        float sweep = smoothstep(0., .85, uFrostTime - .79 * (1. + tile.y / 8.6));
        vec3 glaze = mix(vec3(.012,.025,.14),vec3(.024,.19,.38),vColor.g);
        vColor.rgb = mix(vColor.rgb,glaze,sweep*smoothstep(1.6,2.8,length(tile)));
      `);
    };
  }
  for(const r of record?[.7,2.89,3.16,4.24,4.32,5.7,6.89,7.61,8.7]:[1.81,2.97,3.15,3.55,7.51,8.66])
    ring(disc,0,.022,0,r,record?.021:.062,record?mint:lemon,.27).rotation.x=PI/2;
  const arches=batch(stage,1300,.29);
  for(let j=0;j<36;j++){
    const a=tau*j/36;
    for(let k=0;k<26;k++) {
      const r=9.1+k*.46;
      arches.put(r*sin(a),-1.34-.11*k,r*cos(a),r*.17,.35,.48,(j%2?[blue,sea,mint]:[red,pink,wine])[k%3],0,a);
    }
  }
  arches.finish();
  const rays=batch(sun,1800,.49);
  for(let i=0;i<60;i++){
    const a=tau*i/60,h=4+rand(i,2)*12;
    for(let j=0;j<15;j++)rays.put(31*sin(a)+.87*sin(j*.7),j*h/12-3,31*cos(a),3.3,h*.082,4.76,
      j%3===0?lemon:sweets[i%6],0,a);
  }
  rays.finish();
  return {g,disc,stage,sun,frostTime};
}
export function dance(stage:Stage,p:Parent) {
  const {disc,stage:base,sun,frostTime}=bandstand(p);
  stage.addFlights(frost(),{parent:p,castShadow:false});
  const buildings=part(p),street=model(stage,buildings,city(),.256,0,.56,-16);
  for(let i=1;i<4;i++){
    const side=part(buildings);side.rotation.y=i*PI/2;side.add(street.clone());
  }
  const looks=sweets.map((top,j)=>({skin:j%2?0xffce90:0xb36f4b,hair:j%2?0x482135:0x251a3b,top,
    bottom:0x193567,shoes:white,scarf:sweets[(j+4)%6]}));
  const choir=new VoxelCrowd(Array.from({length:56},(_,i)=>({
    skin:i%6,at:(t:number)=>{
      const a=tau*i/56+.12*sin(t*1.61)+.41*wheelTurn(t),r=6.82+.66*sin(i*1.41);
      const q=s(47.4+i*.05,48.34+i*.05,t),hop=.47*Math.max(0,sin(beat(t)*PI+i*.85));
      return {pl:{p:[r*sin(a),-2.68*(1-q)+hop,r*cos(a)] as V3,yaw:a+PI,scale:.668},pose:POSES.dance(.5*beat(t)+i/7),visible:q>.1};
    }})),looks);p.add(choir.group);
  const hearts=Array.from({length:21},(_,i)=>heart(p,0,0,0,.6,[red,cream,pink][i%3]));
  const ribbons=part(p);for(const i of [-1,1]){
    const pts:V3[]=[];
    for(let j=0;j<160;j++){
      const a=PI*tau*j/160;pts.push([i*8.36*cos(a),-2.88+.053*j,8.36*sin(a)]);
    }
    cord(ribbons,pts,.086,i<0?lemon:pink,.39);
  }
  return (t:number)=>{
    const frozen=s(54,55.21,t);
    disc.rotation.y=wheelTurn(t)+.12*t*(1-frozen)+tau*frozen;
    frostTime.value=t-55.04;
    buildings.rotation.y=.55*wheelTurn(t-.243)+.12*t;buildings.position.y=-1.23-8*liftOff(t);
    base.rotation.y=-wheelTurn(t-.17)*.31;sun.rotation.y=.222*t;choir.update(t);
    ribbons.rotation.y=t*3;ribbons.position.y=-9+6.26*s(48.77,51.04,t);
    hearts.forEach((o,i)=>{
      const a=i/21*tau+PI,r=2.01+2.14*s(54,57.17,t);
      const h=s(52.62+.027*i,53.81+.022*i,t)*(1-s(55.51,56.91,t));
      o.position.set(r*1.53*sin(a)**3,.83+.21*sin(t*2.1+i)+.33*liftOff(t),
        -.097*r*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))-1.31*(1-liftOff(t)));
      o.rotation.set(-1*liftOff(t),.36*sin(t*3+i),.24*sin(t*3.5+i));
      o.scale.setScalar(h*(.32+liftOff(t)*.61)*(1+.19*kick(t))*(1-s(58.25,59.79,t)));o.visible=h>.004&&t<59.79;
    });
  };
}
export function midway(stage:Stage,p:Parent){
  sights(stage,p);const w=wheel(p),cart=cab(p);
  for(let i=0;i<6;i++)bulbs(p,-24,24,5.43+2.6*i,-6-i*3,3.8,64);
  const boats=batch(p,3800,.37);
  for(let i=0;i<3200;i++){
    const h=rand(i,2)*.22,x=rand(i)*70-35,z=-rand(i,1)*33;
    boats.put(x,-2.21+h,z,.58,.038,.079,sweets[i%6]);
  }
  boats.finish();
  box(p,0,-2.44,-4,210,.4,180,0x08294e);
  const rim=part(p);
  for(let j=0;j<36;j++){
    const a=j*tau/36;
    const h=heart(rim,4.1*sin(a),4.1*cos(a),-.1,.424,j%2?red:cream,.54);h.rotation.z=-a;
  }
  return (t:number)=>{
    w(wheelAngle(t));cart.position.set(...centre(t));rim.position.set(...centre(t));
    rim.rotation.z=t*1.77;rim.scale.setScalar(s(171.76,174.63,t)*(1+.05*kick(t)));
    boats.o.position.x=Math.sin(t*1.64)*.54;
  };
}
