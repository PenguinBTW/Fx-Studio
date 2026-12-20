// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type { V3 } from '../../engine/voxel/core/math';
import { Graphite } from '../../engine/voxel/render/graphite';
import { paper } from '../deathbed/future';
import { S, V, sin, cos, PI, lens, type Slate } from '../deathbed/marks';
import { box, mesh, group, paint, noise, type Root, type SetBuilder } from '../deathbed/workbench';

const ink=0x482331, red=0xc73229, blue=0x13557e, honey=0xe58222;

function pencil(root:Root){
  const pen=group(root);
  // Pivot at the point so the barrel can rock without leaving the paper.
  const point=mesh(pen,new T.ConeGeometry(.107,.276,6),paint(0xe6a564),.221);
  point.rotation.z=PI/2;
  mesh(pen,new T.ConeGeometry(.041,.117,6),paint(ink),.058).rotation.z=PI/2;
  const shaft=(x:number,r:number,len:number,col:number)=>{
    mesh(pen,new T.CylinderGeometry(r,r,len,6),paint(col,.19),x).rotation.z=PI/2;
  };
  shaft(2.06,.11,3.48,0xeb8919);
  box(pen,2,.057,.079,3.36,.032,.019,0xffd535);
  shaft(3.89,.121,.23,0xd7c4a8);
  for(let i=0;i<4;i++)shaft(3.79+.06*i,.123,.019,0x805d3b);
  shaft(4.14,.109,.31,0xce4235);
  return pen;
}

function pencilGarden(g:Graphite){
  function slash(p:V3,q:V3,t:number,c:number,r=.01){
    g.stroke([p,q],t,.062,r,c,1.42);
  }
  // Distant fir country and the two sides of the house, seen in parallax.
  for(let i=-36;i<=36;i++){
    const x=i*.45+.34*noise(i,2),h=1.8+1.44*noise(i,16)+.81*sin(i*.42);
    if(Math.abs(x)<3)continue;
    for(let j=0;j<14;j++){
      const k=j/14,w=(1-k)*.72,y=h*k;
      slash([x-w,y,-8],[x+w*.89,y+.33,-8],.06+.06*k,0x8a9277,.022);
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<54;i++){
      const x=s*2.8,y=i*.082;
      slash([x,y,-2.75],[x,y+.36,-5.6],.14+.18*i/54,0x937754,.017);
    }
    for(let i=0;i<21;i++){
      const z=-2.74-i*.144;
      slash([3.3*s,4.44,z],[0,6.48,z],.31+.006*i,0xb05336);
    }
    for(let i=0;i<34;i++){
      const x=s*(1.33+(i%17)*.057),y=i<17?.92:3.23;
      slash([x,y,-2.65],[x+.013,y+.82,-2.65],i<17?.22:.42,0xffb746,.036);
    }
    // Little blue curtains and window boxes.
    for(let i=0;i<8;i++){
      const x=s*(1.27+.15*i);
      slash([x,.83,-2.41],[x+.074,.41,-2.41],.37+.007*i,0x93482b,.044);
      slash([x,.84,-2.4],[x+.04,1.06+.15*noise(i,s),-2.4],.41+.006*i,0x3f7339,.021);
      slash([x-.06,1.06,-2.39],[x+.1,1.18,-2.39],.49+.006*i,i%2?red:honey,.055);
    }
    for(let i=0;i<38;i++){
      const x=s*(1.12+.14*i),z=.44+noise(i,s)*.79;
      slash([x,0,z],[x+.71,.004,z+.29],.36+.012*i,0x967261,.009);
    }
    // Tightly overlapping pencil fill keeps the scenery out of their faces.
    const c=s<0?honey:blue,x=.57*s;
    const at=.53+(s+1)*.068;
    for(let i=-16;i<=16;i++){
      const xx=x+i*.018;
      slash([xx,1.405,1.39],[xx+.009,2.033,1.39],at+.001*i,0xf6c98d,.018);
      slash([xx,.685,1.39],[xx+.018,1.335,1.39],at+.037+.001*i,s<0?0xf8ad48:0x73b5cc,.017);
      if(Math.abs(i)>10)slash([xx,1.794,1.401],[xx,2.017,1.401],at+.073,c,.02);
    }
    slash([x-.11,1.55,1.42],[x+.05,1.496,1.42],at+.08,ink,.018);
    slash([x+.05,1.496,1.42],[x+.11,1.553,1.42],at+.086,ink,.018);
    for(let j=0;j<5;j++)slash([x-.24,.79+.033*j,1.425],[x+.24,.79+.033*j,1.425],at+.083,c,.012);
  }
  // Old wooden slats receding to the water's edge, not a flat horizon line.
  for(let j=0;j<220;j++){
    const x=14*(noise(j,49)-.5),z=3.41+5.3*noise(j,3);
    slash([x,.01,z],[x+.16+noise(8,j),.02,z+.069],.51+.39*noise(j,5),j%7?0x5e9694:0xe0974e,.013);
  }
}

// The drawn child reaches right. The pencil never makes the last connection.
const lines:[number,number,number,number,number][]=[
  [-.18,.74,-.18,1.09,ink],[-.18,1.09,.18,1.09,ink],[.18,1.09,.18,.74,ink],
  [.18,.74,-.18,.74,ink],[-.08,.985,-.08,.9,ink],[.08,.985,.08,.9,ink],
  [-.12,.72,-.12,.32,red],[-.12,.32,.12,.32,red],[.12,.32,.12,.72,red],
  [-.065,.32,-.065,.05,ink],[.065,.32,.065,.05,ink],
  [-.12,.62,-.27,.82,honey],[.12,.62,.201,.7,blue],
];
const mark=(n:number):V3=>[lines[n][0],lines[n][1],1.67];
const end=(n:number):V3=>[lines[n][2],lines[n][3],1.67];
const drawAt=(n:number)=>43.05+.148*n;

export const illustrated:SetBuilder=(stage,root)=>{
  const set=group(root),original=paper(stage,set);
  const garden=new Graphite(),detail=new Graphite();
  pencilGarden(garden);
  root.add(garden.build());
  for(let i=-12;i<=12;i++){
    const x=i*.014;
    detail.stroke([[x,.75,1.647],[x,1.08,1.647]],43.44,.098,.015,0xffdcac);
  }
  for(let i=0;i<lines.length;i++)detail.stroke([mark(i),end(i)],drawAt(i),.125,.029,lines[i][4]);
  const child=detail.build();
  root.add(child);
  const pen=pencil(root);
  return f=>{
    const t=f.time,long=t>38;
    original({...f,unfinished:true});
    garden.clock.value=f.stroke??1;
    detail.clock.value=t;
    child.visible=long;
    pen.visible=long&&t>41.82;
    if(!long)return;
    const i=Math.min(lines.length-1,Math.max(0,Math.floor((t-43.05)/.148)));
    const next=Math.min(i+1,lines.length-1);
    let tip=V(mark(i),end(i),S(drawAt(i),drawAt(i)+.125,t));
    if(i!==next)tip=V(tip,mark(next),S(drawAt(i)+.125,drawAt(next),t));
    const lift=S(45.29,46.04,t);
    tip=V([6.8,4.2,1.84],tip,S(41.82,43.05,t));
    pen.position.set(tip[0]+.43*lift,tip[1]+.12*lift,tip[2]+.41*lift);
    pen.rotation.set(.14*sin(4*t),-.12-.33*lift,.48+.039*sin(10*t)+.16*lift);
  };
};

export function future(t:number):Slate{
  const u=t-39.63,k=S(-.77,3.6,u),go=S(2.84,6.54,u);
  const p=V(V([-3.44,4.63,7.27],[2.97,2.4,9.88],k),[.1,1.24,4.25],go);
  const target=V([.52*k,3.18-.98*k,0],[.06,1.024,1.62],go);
  return {set:'paper',cast:[],time:t,stroke:.27+.73*S(-.5,4.21,u),
    lens:lens(p,target,48-.9*cos(u),.027*sin(u),.21)};
}
