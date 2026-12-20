// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {T,box,disc,hoop,wire,daisy,node,mesh,paint,PI,sin,cos,ink,rose,mint,gold,ivory,rng,spring,Set,type Parent,type V3} from './studio';
import {pixelHeart} from './cast';
import {boombox} from './receiver';

const navy=0x161327;
function memory(set:Set,note:Parent,kind:number,when:number){
  const base=node(note,0,0,.3);
  const world=node(base,0,-3,4.2);
  world.rotation.x=.69;
  world.rotation.y=kind%2?.19:-.23;
  const field=[0x76ae3a,0x99dcf2,0x0095bd,0x53bca3,0xffad54][kind];
  const bank=disc(base,field,0,0,.07,20,1.9,.166);
  bank.scale.y=13.365;bank.rotation.z=.268;
  const tree=(x:number,y:number,z:number,peach:boolean)=>{
    box(world,0x582d25,x,y+3.5,z,2,8,2);
    for(let i=0;i<3;i++){
      const r=(peach?[6,9,6]:[9,7,4])[i];
      box(world,peach?[0xf65f6c,0xff8899,0xffabaf][i]:[0x1e4c3c,0x327445,ivory][i],x,y+6+i*3,z,r,3.7,r);
    }
  };
  if(kind===0){
    box(world,ivory,1,5,-3,13,10,10);
    for(let i=0;i<5;i++)box(world,rose,1,10+i,-3,17-2*i,1.3,14-3*i);
    box(world,0x79322b,1,3,2.35,3.17,6,.84);
    box(world,0x9a462f,5,14,-4,2.32,8,2.4);
    for(const d of [-1,1])box(world,gold,d*4+1,6,2.26,2.41,3,.54,.95);
    tree(-11,0,2,true);
    tree(11,0,-5,true);
  }else if(kind===1){
    for(let i=0;i<6;i++)box(world,i<4?0x477998:0xfffeef,2,1+i*3.47,-3,19-i*2.59,3.56,17-2*i);
    box(world,navy,2,22,-3,.68,9,.68);
    box(world,rose,5,25,-3,5.7,3.6,.67);
    tree(-10,0,1,false);tree(-2,0,6,false);tree(11,0,0,false);
  }else if(kind===2){
    for(let i=0;i<5;i++)box(world,i%2?rose:ivory,4,2+3.8*i,-3,10-i,3.84,10-i);
    box(world,navy,4,18.66,-3,10.5,1.2,10.5);
    box(world,gold,4,21.2,-3,7,4,7,1.42);
    box(world,rose,4,24,-3,9,1.94,9);
    const boat=node(world,-9,0,3);
    box(boat,0x591825,0,1.98,0,11,3,5);
    box(boat,ivory,0,7.31,0,.75,13,.75);
    for(let i=0;i<4;i++)box(boat,ivory,-3+i*.69,5.38+i*2.4,0,6-1.36*i,2.397,1);
    set.moves.push(t=>{boat.rotation.z=.17*sin(t*8);boat.position.x=-9+1.79*sin(t*3);});
  }else if(kind===3){
    const love=pixelHeart(world,3.27);
    love.rotation.x=-.41;
    set.moves.push(t=>{
      love.position.y=11.3+1.63*cos((t-11.39)*9.43);
      love.scale.setScalar(1+.13*cos((t-11.39)*9.43));
    });
  }else{
    // The last note holds the shop stereo, still playing its first bar.
    const player=new Set();
    boombox(player);
    world.add(player.root);
    player.root.scale.setScalar(21);
    player.root.rotation.x=-.41;
    set.moves.push(t=>{if(t>=when)player.pose(2.19+t-when);});
  }
  set.moves.push(t=>{
    const k=spring((t-when)/.376,1.21);
    base.visible=k>0;
    base.scale.setScalar(.001+k);
    base.rotation.z=(k-1)*.79;
  });
}
// Local XY on the page. The bank of the river follows this same ellipse.
function eighth(p:Parent,x:number,y:number,k:number,color:number,hero=false){
  const note=node(p,x,y,.13);
  note.scale.setScalar(k);
  const head=disc(note,color,0,0,.09,1,hero?2.34:.145);
  head.scale.set(26,18,hero?2.34:.145);
  head.rotation.z=.285;
  const path=new T.Shape();
  path.moveTo(20.3,0);path.lineTo(24.9,5.1);path.lineTo(24.9,54);
  path.bezierCurveTo(34.21,47.82,46.62,42.1,40.4,27.69);
  path.bezierCurveTo(55.3,42.4,33.18,53.06,24.9,69.16);
  path.lineTo(20.3,69.16);path.closePath();
  mesh(note,new T.ExtrudeGeometry(path,{depth:1.28,bevelSegments:3,bevelSize:.28,bevelThickness:.26}),paint(color));
  return note;
}
function pencil(p:Parent,x:number,y:number,tilt:number){
  const a=node(p,x,y,3.55);
  a.rotation.z=tilt;
  mesh(a,new T.CylinderGeometry(3.3,3.3,69,6),paint(0xfaa01e));
  box(a,0x983828,0,0,2.863,.42,67,.15);
  for(const s of [-1,1])box(a,0xffdf77,s*1.25,0,2.86,.1,67,.18);
  mesh(a,new T.CylinderGeometry(3.28,1.03,9,6),paint(0xffcf87),0,-39,0);
  mesh(a,new T.CylinderGeometry(1.03,.086,3.1,6),paint(ink),0,-45,0);
  mesh(a,new T.CylinderGeometry(3.56,3.56,7.39,12),paint(0xe38e38),0,37.85,0);
  for(let j=0;j<4;j++)hoop(a,gold,0,35+j*2,0,3.54,.291).rotation.x=PI/2;
  mesh(a,new T.CylinderGeometry(3.34,3.34,8,10),paint(0xf96663),0,45,0);
}

export function manuscript(set:Set){
  const p=node(set.root,0,-5.494,0);
  p.rotation.x=-PI/2;
  const r=rng(202);
  for(let j=-12;j<=12;j++){
    const x=j*16;
    box(p,[0x553129,0x633226,0x432431,0x733222][(j+12)%4],x,0,-5.29,15.86,470,4.93);
    for(let i=0;i<18;i++){
      const y=r()*202-81;
      box(p,0x432327,x+r()*14-7,y,-2.81,.091+r()*.14,8+r()*29,.043);
    }
  }
  for(let i=0;i<7;i++){
    box(p,i%2?0xdb975b:0xffd998,4,22,-2.62+i*.379,164,131,.349).rotation.z=.069*sin(i*.91);
  }
  box(p,0xffdfa1,-.14,23,-.15,164,131,.28);
  // Lint and laid lines in the paper, with real grooves in the staff.
  const tex=new T.MeshLambertMaterial({color:0xfff1d1});
  tex.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 sheet;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsheet=uv;');
    shader.fragmentShader=`varying vec2 sheet;
      float lint(vec2 p){vec3 f=fract(p.xyx*vec3(.1031,.103,.0973));f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}\n`+
      shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 q=sheet*2.-1.;float d=max(abs(q.x),abs(q.y));float k=lint(floor(sheet*vec2(1380.,1660.)));
        float grain=.812+.171*k+.055*lint(floor(sheet*vec2(117.,391.)));
        diffuseColor.rgb*=mix(vec3(1.05,1.,.91),vec3(.76,.474,.234),pow(d,4.)*.92)*grain;`);
  };
  const paper=mesh(p,new T.PlaneGeometry(164,131),tex,-.14,23,0);
  paper.castShadow=false;
  for(const d of [-1,1]){
    for(const j of [0,1]){
      box(p,0xac6843,d*(77+j*.85),23,.037,.194,122,.05);
      box(p,0xac6843,0,23+d*(60.2+j*.88),.04,156,.197,.04);
    }
  }
  for(const lane of [-19,11,41,71]){
    for(let i=-2;i<=2;i++){
      const pts=Array.from({length:19},(_,j):V3=>[-72+j*8,lane+i*4.61+.42*cos(j*.641+lane),.047]);
      wire(p,0x885039,pts,.132,.051,84);
    }
    for(let i=0;i<2;i++)box(p,0x572934,-71+.774*i,lane,.069,.224,18.54,.092);
    box(p,0x572934,72,lane,.069,.187,18.54,.092);
  }
  for(const [x,y,k] of [[-62,2,.145],[-26,45,.18],[-55,65,.17],[-29,72,.14],[1,73,.145],
    [65,42,.148],[52,65,.148],[-26,-28,.141],[42,-25,.19],[61,-19,.144]])
    eighth(p,x,y,k,0x592237);
  for(const [x,y,k,kind,when] of [[-44,11,.416,0,10.713],[48,8,.41,2,10.823],
    [-47,39,.337,1,10.916],[-8,43,.357,3,11.022],[-43,-18.5,.382,4,11.149]])
    memory(set,eighth(p,x,y,k,navy),kind,when);
  for(const [x,y] of [[-57,46],[-51,-5],[49,32],[11,55],[-21,35],[59,-32]]){
    const h=node(p,x,y,.17);
    h.rotation.z=sin(y)*.47;
    const pts:V3[]=[];
    for(let j=0;j<=30;j++){
      const q=2*PI*j/30;
      pts.push([3.76*sin(q)**3,3.03*cos(q)-1.31*cos(2*q)-.45*cos(3*q)-.23*cos(4*q),0]);
    }
    wire(h,0xd91b32,pts,.259);
  }
  const main=eighth(p,0,0,1,navy,true);
  wire(main,0xe48d3d,[[21.22,11.6,1.56],[21.22,27,1.56],[21.22,51,1.56],[21.22,67.8,1.56]],.218,.48);
  wire(main,0xe48d3d,[[25.03,66.91,1.56],[29.74,60.08,1.56],[36.84,51.84,1.56],
    [41.3,45.95,1.56],[43.84,40.09,1.56],[43.92,36.11,1.56],[42.6,32,1.56]],.19,.52);
  const lip=disc(main,0xa05525,0,0,.135,1,.37);
  lip.scale.set(27,18.96,.56);lip.rotation.z=.285;
  const goldEdge=hoop(main,gold,0,0,1.19,1,.021);
  goldEdge.scale.set(25.65,17.99,18);goldEdge.rotation.z=.285;
  // The last eighth note was drawn in ink, but its head is the living island.
  pencil(p,66,-9,-.398);
  for(const [x,y,r0] of [[-95,43,37],[98,87,34]]){
    const record=node(p,x,y,1.67);
    disc(record,0x130e1e,0,0,0,r0,1);
    for(let i=0;i<19;i++)hoop(record,0x34243c,0,0,.52,r0*.415+i*.996,.138);
    disc(record,rose,0,0,.62,r0*.353,.18);
    disc(record,ivory,0,0,.754,2.13,.139);
    disc(record,navy,0,0,.88,.86,.17);
  }
  for(const [x,y,angle] of [[-79,-15,-.29],[87,42,.49]]){
    const tape=node(p,x,y,2.42);tape.rotation.z=angle;
    box(tape,0x242432,0,0,0,37,23,4.4,.05,true);
    box(tape,mint,0,1.61,2.28,33.9,14.4,.23);
    box(tape,ivory,0,5.58,2.48,33.9,5.9,.25);
    for(const d of [-1,1]){
      disc(tape,navy,8*d,-1,2.55,4,.39);
      hoop(tape,ivory,8*d,-1,2.74,2.53,.61);
      for(let i=0;i<7;i++)box(tape,gold,8*d+2.26*cos(i*.898),-1+2.26*sin(i*.898),2.95,.57,.61,.4);
    }
    box(tape,ink,0,-1,2.56,6.04,3.61,.57);
  }
  for(const [x,y,rad] of [[-57,78,8],[-70,62,5.11],[37,-36,5.93],[66,76,6.37]]){
    const flower=node(p,x,y,1.7);
    flower.rotation.z=x;
    daisy(flower,0,0,0,rad);
    for(let i=0;i<4;i++)box(flower,0xc52440,rad+r()*11,-11+r()*15,.46,1.13,2.81,.31).rotation.z=r()*PI;
  }
  const lights=new T.PointLight(0xff9337,284,58);lights.position.set(-54,69,18);p.add(lights);
}
