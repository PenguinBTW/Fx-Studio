// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Bench, canvas, mesh, mix, Node, print, s, speckle, tau } from '../studio/bench';

const cream='#fff0c9',green='#073b36',red='#d52212',black='#19120f';
export function skull(c:CanvasRenderingContext2D,x:number,y:number,r:number) {
  c.save();c.translate(x,y);c.scale(r/100,r/100);
  c.fillStyle=black;
  for(const angle of [-.51,.51]) {
    c.save();c.translate(0,64);c.rotate(angle);
    c.fillRect(-92,-8,184,16);
    for(const a of [-1,1])for(const b of [-1,1]){
      c.beginPath();c.arc(a*92,b*8,10,0,tau);c.fill();
    }
    c.restore();
  }
  c.fill(new Path2D('M-33 26 L-36 8 Q-59 9 -57 -10 C-83 -55 -58 -99 0 -99 C58 -99 83 -55 57 -10 Q59 9 36 8 L33 26 Z'));
  c.fillStyle=cream;
  for(const d of [-1,1]) {
    c.beginPath();c.ellipse(29*d,-34,21,17,-d*.33,0,tau);c.fill();
  }
  c.fill(new Path2D('M0 -26 L10 -3 L-10 -3 Z'));
  for(let i=-2;i<=2;i++) c.fillRect(i*11-1.5,12,3,16);
  c.restore();
}
export function wrapper(b:Bench,hazard=false) {
  const c=canvas(2048,1280);
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h);
  };
  rect(0,0,2048,1280,cream);
  if(hazard){
    rect(0,0,2048,214,red);
    print(c,'DANGER',1024,119,672,217,cream,'900 Pilot',9);
    for(const x of [380,1532]) {
      c.strokeStyle=black;c.lineWidth=5;
      for(let i=0;i<3;i++)c.strokeRect(x+i*17,315+i*16,135-34*i,780-32*i);
    }
    skull(c,1024,467,206);
    print(c,'POISON',1024,891,888,399,black);
    rect(550,1043,948,7,red);
    print(c,'HARMFUL IF SWALLOWED',1024,1124,785,81,black,'900 Pilot',7);
    rect(0,1200,2048,80,red);
  }else {
    for(const y of [0,1200]) rect(0,y,2048,80,green);
    for(const y of [107,1166]) rect(0,y,2048,8,green);
    for(const sign of [-1,1]) {
      c.save(); c.translate(1024,580); c.scale(sign,1);
      c.strokeStyle=green;c.lineWidth=8;
      c.stroke(new Path2D('M205 -32 Q420 -190 577 -351 M460 497 Q560 438 674 210'));
      for(let i=0;i<5;i++) {
        c.save(); c.translate(288+i*57,-99-i*52);c.rotate(-.8+(i%2?-.64:.73));
        c.fillStyle=green;c.fill(new Path2D('M0 0 Q64 -74 150 0 Q73 56 0 0'));
        c.strokeStyle=cream;c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(104,0);c.stroke();c.restore();
      }
      c.restore();
    }
    print(c,'S P A R K L I N G',1024,202,456,66,green);
    c.save(); c.translate(1024,466);
    for(const [r,col] of [[207,'#d7480f'],[190,'#ffbe37'],[170,cream]] as const) {
      c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,tau);c.fill();
    }
    for(let i=0;i<10;i++) {
      c.rotate(tau/10);c.beginPath();c.moveTo(19,7);c.arc(0,0,156,.036,.6);c.closePath();
      c.fillStyle=i%2?'#ff9e13':'#f8750d';c.fill();
    }
    c.restore();
    print(c,'SOLIS',1024,845,924,374,green,'bold Georgia');
    print(c,'BLOOD ORANGE',1024,1054,636,95,'#b3370b','900 Pilot',9);
  }
  speckle(c,32);
  return b.label(c);
}

export function wrapGlass(p:Node,b:Bench) {
  const layers=[true,false].map(hazard=>{
    const g=new T.PlaneGeometry(1,1,128,48);
    const sheet=mesh(p,g,wrapper(b,hazard));
    sheet.frustumCulled=false;
    const a=g.attributes.position,uv=g.attributes.uv;
    function fold(bend:number,drop:number) {
      for(let i=0;i<a.count;i++) {
        const u=uv.getX(i)-.5,v=uv.getY(i),q=u*3.56;
        const curl=bend*(.5+u)*v*v;
        const radius=(hazard?1.007:1.025)+curl*.54;
        const theta=q*(1-.22*curl);
        // The bottom edge meets the wood first. Unroll the rest toward the
        // viewer instead of letting the loose sleeve intersect the shelf.
        const flatten=s(.07,.93,drop);
        const x=mix(radius*Math.sin(theta),q,flatten)+drop*(.38+.21*v);
        const edge=.032+.11*(.5+.5*Math.cos(q*1.81+v))+.031*v;
        const y=Math.max(edge*flatten,.38+v*2.22-curl*.39-drop*(2.97+u*.39));
        const z=mix(radius*Math.cos(theta)+curl*.4,1.17+v*2.14-.12*u,flatten);
        a.setXYZ(i,x,y,z);
      }
      a.needsUpdate=true;
      g.computeVertexNormals();
    }
    fold(0,0);
    return {sheet,fold};
  });
  return (lift:number,drop:number)=>{
    layers[1].fold(lift,drop);
  };
}

export function warning(b:Bench) {
  const c=canvas(1400,1660);
  c.fillStyle=cream;c.fillRect(0,0,1400,1660);
  c.fillStyle=red;c.fillRect(82,72,1236,310);
  print(c,'WARNING',705,237,1090,290,cream,'900 Pilot',4);
  const rows=[['01   CHEMICAL','CCl4'],['02   DOSE','ONE SIP'],['03   TARGET','LIVER'],['04   ARRIVAL','HOURS']];
  for(const [i,[key,value]] of rows.entries()){
    const y=536+272*i;
    c.fillStyle=black;c.fillRect(80,y+116,1240,6);
    print(c,key,306,y,403,89,black,'900 Pilot',4);
    if(i===0) {
      print(c,'CCl',887,y+4,328,216,black);
      print(c,'4',1115,y+56,76,132,black);
    } else print(c,value,938,y+4,648,218,i===2?red:black);
  }
  for(let i=0;i<36;i++)for(const x of [36,1364]){
    c.fillStyle='#957352';c.beginPath();c.arc(x,31+i*46,8,0,tau);c.fill();
  }
  speckle(c);
  return b.label(c);
}
