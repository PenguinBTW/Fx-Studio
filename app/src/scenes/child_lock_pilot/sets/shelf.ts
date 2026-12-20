// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Bench, box, canvas, contact, dice, drum, dust, group, kelvin, knock, mesh, mix, Node, place, ring, s, Stage, tex, turn, unit } from '../studio/bench';
import { wrapGlass } from './paper';
import { blinds, hand, profile } from './shadow';
import { FPS } from '../config';

function bottle(p:Node,b:Bench) {
  const root=group(p);
  const glass=new T.MeshPhysicalMaterial({color:'#ffc76a',transmission:.91,ior:1.49,
    thickness:.8,roughness:.087,clearcoat:1,clearcoatRoughness:.095,envMapIntensity:2.6,
    attenuationColor:new T.Color('#b34b0b'),attenuationDistance:.61});
  const shell=turn(root,glass,[[.02,.11],[.73,.1],[.83,.02],[.94,.02],[.99,.082],[1,.18],[1,2.7],
    [.989,2.81],[.95,2.907],[.856,3],[.607,3.123],[.52,3.21],[.452,3.352],[.391,3.69],
    [.375,4.013],[.411,4.037],[.423,4.072],[.42,4.11],[.378,4.172],[.376,4.221],[.449,4.244],
    [.462,4.36],[.43,4.405],[.31,4.405],[.301,4.37],[.301,4.12],[.325,3.693],[.36,3.4]]);
  shell.castShadow=false;
  const syrup=b.mat('#913106',.17,.24);
  syrup.emissive.set('#872500').multiplyScalar(.3);
  drum(root,syrup,0,1.41,0,.95,2.45);
  for(const y of [.102,.172,2.704,2.79,4.26,4.385]){
    const r=y>4?.442:y<.12?.97:.99;
    ring(root,glass,0,y,0,r,.023).rotation.x=Math.PI/2;
  }
  const bend=wrapGlass(root,b);
  const grip=hand(root,b);
  return {root,bend,grip};
}

function cabinet(p:Node,b:Bench) {
  const rng=dice(791);
  box(p,b.wood,0,-.23,-.57,28,.46,8,.065);
  box(p,b.metal,0,-.16,3.44,28,.035,.04);
  box(p,b.enamel,0,-1.7,2.8,28,2.6,.8);
  box(p,b.enamel,0,4,-7,32,18,.6);
  const pane=group(p,-7,0,0);
  pane.scale.x=.61;
  blinds(pane,b,-6.5);
  for(const x of [-7.6,-6.1,2.26,5.4,7.15]){
    box(p,b.wood,x,3.7,-4.5,.25,11,2.9,.025);
    box(p,b.metal,x,3.7,-3,.04,11,.028);
  }
  const tints=['#104134','#5d2408','#224339'].map(a=>b.mat(a,.18,.21));
  for(const x of [-6,-4.05,-2.75,1.9,3.42,4.91,6.03,7.49]) {
    const jar=group(p,x,0,-2.81+rng()*1.3);
    const r=.52+rng()*.11,h=1.7+rng()*2.4;
    contact(jar,0,0,0,2.38,2.24);
    turn(jar,tints[Math.floor(rng()*3)],[[0,0],[r-.08,0],[r,.09],[r,h],[r-.05,h+.18],
      [.26,h+.35],[.24,h+.81]]);
    drum(jar,b.metal,0,h+.825,0,.288,.26);
    drum(jar,rng()>.44?b.wood:b.enamel,0,h*.52,0,r+.008,h*.5);
    for(const y of [.32,.73])drum(jar,b.metal,0,h*y,0,r+.015,.038);
  }
  for(const x of [-5.07,5.44])drum(p,b.iron,x,2,2,.88,5);
}

export function shelf(b:Bench) {
  const a=new Stage(b,'#1f312b',.017);
  const room=group(a.scene),shade=group(a.scene);
  cabinet(room,b);
  blinds(shade,b,-4.7);
  const motes=dust(a.scene);
  const face=profile(shade,b);
  const mouth=group(a.scene),gooseneck=group(mouth);
  const {root,bend,grip}=bottle(gooseneck,b);
  root.position.y=-4.405;
  const light=place(room,new T.PointLight(kelvin(3300),25,10),-2.5,3,-1.3);
  const shadow=contact(room,0,0,0,3.87,3.7);
  const caustic=canvas(512,512);
  const rng=dice(29);
  for(let i=0;i<170;i++){
    caustic.beginPath();caustic.arc(232,233,135+rng()*rng()*63,.25+rng()*.48,1.5+rng()*.75);
    caustic.strokeStyle='rgba(255,148,25,.029)';caustic.lineWidth=rng()*9;caustic.stroke();
  }
  const curve=mesh(room,new T.PlaneGeometry(4.59,4.14),
    new T.MeshBasicMaterial({map:tex(caustic),blending:T.AdditiveBlending,transparent:true,depthWrite:false}),0,.017,.12);
  curve.rotation.x=-Math.PI/2;
  a.animate=t=>{
    motes(t);
    const tick=Math.round(t*FPS)/FPS;
    const sip=tick>=2.32 && tick<3.56;
    room.visible=!sip;shade.visible=sip;
    const lift=s(1.06,2.56,t)*(1-s(3.36,3.77,t));
    const reach=1-s(.18,1.13,t)+s(3.84,4.59,t);
    grip.position.set(.55+reach*7,1.76+.17*reach,1.13);
    grip.rotation.z=.14-.22*reach;
    grip.visible=reach<1;
    const move=s(3.77,6.25,t),reveal=s(5.47,6.29,t),push=s(6.14,8.8,t),rush=unit(8.64,9.31,t)**3;
    bend(.068+.94*s(4.46,5.56,t),reveal);
    light.intensity=21+6*Math.sin(t*1.6);
    curve.material.opacity=.64*(1-s(0,.17,lift));
    shadow.material.opacity=1-s(0,.25,lift);
    if(sip) {
      const q=s(2.28,2.76,t)*(1-s(3.14,3.73,t));
      face.position.set(.43,1.94,.1); face.rotation.z=-.07-.23*q;
      mouth.position.set(.47-(1-q)*.91,1.94-(1-q)*.51,.06);
      gooseneck.rotation.z=-.57-1.38*q;
      a.look([.17,1.89,.15],4.94-.73*q,57,.18-.26*q,.06,-.061,27);
    }else{
      const stamp=knock(t,3.77);
      mouth.position.set(.32*lift,4.405+2.94*lift+.036*Math.abs(stamp),lift*.79);
      gooseneck.rotation.z=-.145*lift-.012*stamp;
      if(tick<2.32) {
        const dolly=s(-.6,2.6,t);
        a.look([mix(-.53,.31,dolly),1.93+2.37*lift,.5+lift*.76],6.48-1.26*dolly,39,
          mix(-.305,.21,dolly),.112-.17*lift,.025-.065*dolly,34);
      }else{
        const h=(4.8-1.58*move-.88*push)*(1-.91*rush);
        a.look([.14-.17*move+.03*push,1.65+lift+.08*stamp-.31*move+.11*push+.36*rush,1.002],
          h,58+12*move-26*rush,-.28+.199*move+.102*push,.118-.085*move,
          -.042+.063*move-.018*push+.175*rush,37-.5*move);
      }
    }
  };
  return a;
}
