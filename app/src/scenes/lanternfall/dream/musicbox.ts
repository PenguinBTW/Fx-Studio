// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { smooth as s, hash3 as r, type V3 } from '../../../engine/voxel/core/math';
import { Batch, Glints, garland } from '../fx/lights';
import { theatre, fox, sock } from '../sets/theatre';
import { ballY, beat } from './route';
import { group, rose, cyan, honey, opal, stars, type Shop } from './craft';

const {sin,cos,abs,PI}=Math;
function book(parent:T.Group,kit:Shop,id:number,hero=false) {
  const root=group(parent),cloth=kit.paint([0x102650,0x9f2030,0x068b8b,0x51265e][id%4]);
  const sides=[-1,1].map(d=>{
    const hinge=group(root);
    kit.box(hinge,d*.83,0,0,1.66,2.29,.13,cloth);
    kit.box(hinge,d*.82,0,.112,1.55,2.15,.18,kit.paper);
    kit.box(hinge,d*.055,0,.046,.116,2.23,.172,kit.brass);
    const sheet=group(hinge);
    kit.box(sheet,d*.8,0,.221,1.56,2.14,.045,hero?kit.paint(0x0d1a36):kit.paper);
    if(hero) {
      // Bind the luminous page edges under a dark sewn gutter so the spine
      // doesn't cut a bright line through the lettering when the book opens.
      kit.box(sheet,d*.014,0,.23,.034,2.14,.036,kit.paint(0x090e22));
      for(const y of [-.9,-.78,-.66,-.54,-.42,.76,.88])
        kit.box(sheet,d*.021,y,.254,.044,.008,.01,kit.brass).rotation.z=.32;
      for(const q of [-1,1]) {
        kit.box(sheet,d*.79,q*.957,.26,1.41,.017,.014,kit.brass);
        kit.stud(sheet,d*1.46,q*.92,.27,.11);
        for(let i=0;i<6;i++)
          kit.box(sheet,d*(1.51-i*.05),q*(.66+.04*i),.257,.041,.041,.01,kit.light);
      }
      kit.box(sheet,d*1.49,0,.26,.017,1.94,.014,kit.brass);
      for(let i=0;i<8;i++)kit.box(sheet,d*.8,-.54-.041*i,.27,1-.3*r(i,11,d),.012,.013,kit.brass);
    }
    return {hinge,sheet,d};
  });
  return {root,fold(a:number,b:number){
    sides.forEach(({hinge,sheet,d})=>{
      hinge.rotation.y=-d*a;sheet.rotation.y=-d*b;
    });
  }};
}

export function library(parent:T.Group,kit:Shop) {
  const root=group(parent),main=book(root,kit,1,true);
  const books=Array.from({length:82},(_,i)=>book(root,kit,i));
  const glow=new Glints(root,2100),dust=stars(root,1350,26,26,18);
  const sun=new T.PointLight(0xff9647,4,12,1.26);root.add(sun);
  return {root,tick(t:number,k:number){
    const still=s(39.76,42.53,t),end=s(46.89,48,t);
    const distance=(t-37)*6.38-8.6*s(40,45,t);
    dust(t,k);sun.position.set(1,4,2);
    main.root.position.set(0,2.69+.24*still,-15+12.95*still);
    main.root.rotation.set(.27*(1-still)+end*1.48,.3*(1-still),.036*sin(t*1.61));
    main.root.scale.setScalar(2.65);
    main.fold(1.21*(1-still)+.037,.18*(1-still)*sin(t*4)+.25*sin(PI*end));
    books.forEach((b,i)=>{
      const q=i*2.41,rad=4.6+r(i,4,5)*9+2*still;
      const a=q+t*.22;
      const x=cos(a)*rad, y=sin(a)*rad+2, z=11-(i*7.87-distance+110)%55;
      b.root.position.set(x,y,z);
      b.root.rotation.set(-1.19+.35*sin(t*2+i),a+.41*cos(t+i),.46*sin(i+2*t));
      b.root.scale.setScalar(.24+.86*r(i,7,3));
      b.fold(.55+.52*sin(t*5+i),0);
      for(let j=0;j<19;j++)glow.add(x-.11*j*sin(a),y+.19*j*cos(a),z-j*.31,.5+sin(j)*.27,i%3?opal:cyan,1-j/20);
    });
    glow.upload();
  }};
}

export function mirrorBall(parent:T.Group,kit:Shop) {
  const root=group(parent),shell=group(root);
  const facet=new T.InstancedMesh(new T.BoxGeometry(),kit.paint(0xbbdfff,.22,.82),1600);
  const o=new T.Object3D(),tint=new T.Color();
  let n=0;
  for(let j=0;j<26;j++){
    const b=PI*((j+.5)/26-.5),count=Math.round(52*cos(b));
    for(let i=0;i<count;i++){
      const a=2*PI*i/count;
      o.position.set(cos(b)*sin(a),sin(b),cos(b)*cos(a));
      o.rotation.set(-b,a,0,'YXZ');o.scale.set(.114,.116,.055);o.updateMatrix();
      facet.setMatrixAt(n,o.matrix);
      facet.setColorAt(n++,tint.set([0xffeaa8,0xf79eed,0x76eaff,0xd2f7ff,0xfff4df][(i+j*3)%5]).multiplyScalar(.82+.64*r(i,j,4)));
    }
  }
  facet.count=n;
  const core=new T.Mesh(new T.SphereGeometry(.99,40,24),kit.dark);shell.add(core,facet);
  kit.hoop(shell,1.033,.024,kit.light).rotation.x=PI/2;
  kit.box(root,0,1.06,0,.39,.15,.39,kit.brass);
  return {root,shell};
}

export function musicBox(stage:VoxelStage,parent:T.Group,kit:Shop) {
  const root=group(parent),disco=mirrorBall(root,kit),thread=kit.box(root,0,0,0,.024,1,.024,kit.light);
  stage.addGrid(theatre(),{parent:root}).scale.setScalar(.137);
  const spotlight=new T.PointLight(0xff934d,7,14,1.6),spot2=new T.PointLight(0x48ffff,5,9,1.5);
  root.add(spotlight,spot2);spot2.position.set(-2,3,-.3);
  const cords:[V3,V3,number][]=[];
  for(const d of [-1,1]){
    cords.push([[0,7.66,-6],[d*8,8,-2.71],1.38],[[d*7,6,-4],[d*6,7,2],1]);
    const wheel=kit.dial(root,1.84);
    wheel.base.position.set(d*4.71,2.98,-3.43);
  }
  garland(root,cords,true);
  const pads=new Batch(root,1200),dust=stars(root,1000,13,17,9),orbs=new Glints(root,3600);
  const keys=Array.from({length:45},(_,i)=>{
    const rootKey=group(root),x=(i-22)*.31;
    rootKey.position.set(x,0,-2.3+.096*x*x);
    kit.box(rootKey,0,0,0,.3,.3,1.21,kit.paper);
    kit.box(rootKey,0,-.16,.61,.3,.034,.048,kit.light);
    if(![2,6].includes(i%7))kit.box(rootKey,.151,.18,-.16,.16,.17,.86,kit.dark);
    rootKey.rotation.y=-.15*x;
    return rootKey;
  });
  const puppet=stage.addGrid(fox(),{parent:root,constLight:[15,3]});
  const pair=[false,true].map(a=>stage.addGrid(sock(a),{parent:root,constLight:[15,3]}));
  return {root,tick(t:number,k:number) {
    const discoY=ballY(t), dance=s(52.27,54,t), shine=s(63.18,65.27,t), a=t*PI*3;
    const impact=beat(t), early=s(48,50.5,t)*(1-s(52,54,t));
    dust(t,k);
    spotlight.position.set(1.64*sin(t*2),2.59,2);spotlight.intensity=5.49+k*2;
    spot2.intensity=4.21+impact*3.44;
    keys.forEach((key,i)=>key.position.y=.17+(.25+.25*cos(a+i*.89))*(.29+dance)+.13*k);
    for(let x=-8;x<=8;x++)for(let z=-6;z<9;z++) {
      const d=Math.hypot(x,z),phase=sin(9.425*t-d*1.75);
      if(d>8)continue;
      const c=[honey,rose,cyan,opal][(20+Math.abs(x)+Math.abs(z)+Math.floor(t*1.5))%4];
      const e=.013+(phase*.49+.51)**3*(.08+.19*dance+.2*k)+.39*Math.exp(-1.91*d)*impact;
      pads.block(x*.64,.003,z*.64,.59,.006,.59,c,e);
      if(d>4 && d<4.91)pads.block(x*.64,.012,z*.64,.6,.017,.072,c,.45+impact);
    }
    if(t>=58.25&&t<61.65) {
      const h=s(58.25,61.65,t);
      puppet.visible=true;puppet.scale.setScalar(.052*(s(0,.13,h)-s(.87,1,h)));
      puppet.position.set(-3.32+6.64*h,2.69+.57*abs(sin(PI*4*h)),-.28);
      puppet.rotation.set(-.27*cos(PI*8*h),1.27,.02,'YXZ');
    }else puppet.visible=false;
    pair.forEach((m,i)=>{
      const j=t*4.712+i*PI;
      m.scale.setScalar(.057*(s(61.18,61.61,t)-s(63.78,64.23,t)));
      m.visible=m.scale.x>0;
      m.position.set((i?1:-1)*(1.24+.21*cos(j)),.02+.79*Math.max(0,sin(j)),.94+.43*cos(j));
      m.rotation.set(-.18*sin(j),1.04*cos(j),.21*cos(j));
    });
    const swing=.28*sin(t*2.89)*(1-s(67.12,68.51,t));
    thread.position.set(swing,(discoY+12.9)/2,-.71);thread.scale.y=10.94-discoY;
    thread.visible=t<67.74;
    disco.root.position.set(swing,discoY,-.71);disco.shell.rotation.y=t*1.65;
    disco.root.scale.setScalar(1.05+.16*shine+.93*s(68.34,69.33,t));
    for(let i=0;i<950;i++){
      const q=r(i,9,2),d=(.84+q*.72)+(1-early)*(3.43+.65*sin(i+t));
      const b=i*2.4+t*(1.61+q);
      const y=1.42+sin(t*1.43+i*1.792)*(.9+(1-early)*1.24);
      if(y>1.3 && cos(b)>.43 && abs(sin(b)*d)<.73)continue;
      const x=sin(b)*d,z=cos(b)*d+.12;
      orbs.add(x,y,z,.16+.47*q,i%6?opal:cyan,.26+early*.19+.19*sin(a+i));
      if(i%7===0 && early>.001) {
        pads.block(x,y,z,.06*early,.06*early,.103*early,honey,3.1,b);
        for(const dir of [-1,1])pads.block(x+dir*.054*early,y+.064*early*sin(a*7+i),z,.055*early,.016,.054*early,cyan,2.2);
      }
    }
    if(shine)for(let i=0;i<835;i++){
      const q=r(i,4,8),d=1.26+q*8.5,ang=i%37*2.4+t*1.5;
      const c=[honey,cyan,rose,opal][i%4];
      orbs.add(swing+sin(ang)*d,discoY+.73*sin(i%37)*d,-.71+d*cos(ang),.36+.42*q,c,shine*(1-q)*1.79);
    }
    pads.upload();orbs.upload();
  }};
}
