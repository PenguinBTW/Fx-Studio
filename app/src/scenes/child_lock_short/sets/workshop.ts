// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { ball, Bench, box, canvas, drum, dust, group, kelvin, knock, mesh, Node, pipe, place, print, ring, s, speckle, Stage, tau, turn } from '../../child_lock_pilot/studio/bench';
import type { Shot } from './shop';

export function booth(b:Bench){
  const a=new Stage(b,'#153131',.018,8),p=a.scene;
  box(p,b.wood,0,0,-3.4,32,37,1);
  for(let i=-6;i<=6;i++) {
    box(p,b.enamel,i*1.55,0,-2.82,1.51,31,.26,.065);
    box(p,b.metal,i*1.55+.77,0,-2.78,.023,31,.19);
  }
  for(const x of [-1,1]){
    const col=group(p,4.76*x,0,-.8);
    for(const dx of [-.69,.69])drum(col,b.metal,dx,0,0,.166,32);
    box(col,b.iron,0,0,0,1.11,32,1,.15);
    box(col,b.hot,0,0,.51,.22,32,.05);
    for(let j=-6;j<=6;j++){
      box(col,b.wood,0,j*2.26,.13,1.54,.22,1.18,.047);
      box(col,b.edge,0,j*2.26,.724,1.54,.05,.029);
    }
    place(p,new T.PointLight(kelvin(3200),28,12),x*3.73,1,1);
  }
  for(const y of [-7.4,7.4])box(p,b.wood,0,y,-1.3,18,.71,3.19,.09);
  a.key.position.set(-6,7,8);
  return a;
}

export function disc(p:Node,m:T.Material,x:number,y:number,z:number,r:number,d:number){
  const a=drum(p,m,x,y,z,r,d);
  a.rotation.x=Math.PI/2;return a;
}

export function screw(p:Node,b:Bench,x:number,y:number,z:number,r=.12){
  const cap=group(p,x,y,z);
  disc(cap,b.edge,0,0,0,r,.05);
  box(cap,b.iron,0,0,.027,1.55*r,.25*r,.018,.005).rotation.z=.64+x+y;
}

export function watch(b:Bench):Shot[]{
  const a=booth(b),p=group(a.scene),motes=dust(a.scene);
  const c=canvas(2048,2048),cream='#f8e6bf',green='#123c32',red='#ba1d10';
  const g=c.createRadialGradient(890,794,50,1024,1024,1030);
  g.addColorStop(0,'#fff6da');g.addColorStop(.81,cream);g.addColorStop(1,'#ac7649');
  c.fillStyle=g;c.fillRect(0,0,2048,2048);
  for(let i=0;i<300;i++) {
    c.save();c.translate(1024,1024);c.rotate(tau*i/300);
    c.fillStyle=i%25===0?red:green;
    const w=i%25===0?25:i%5===0?8:3;
    c.fillRect(-w/2,-973,w,i%25===0?122:i%5===0?79:43);
    c.restore();
  }
  for(let i=0;i<12;i++){
    const phase=tau*i/12;
    print(c,String(i*5||60),1024+718*Math.sin(phase),1032-718*Math.cos(phase),i===1?91:168,176,i===2?red:green);
  }
  print(c,'SOLIS',1024,666,502,155,green,'600 Roman',8);
  for(const r of [518,542,834,984]){
    c.strokeStyle='#8e6633';c.lineWidth=4;c.beginPath();c.arc(1024,1024,r,0,tau);c.stroke();
  }
  const sec=canvas(2048,2048);
  sec.drawImage(c.canvas,0,0);
  print(sec,'SECONDS',1024,1445,504,103,red,'900 Pilot',14);
  print(c,'MINUTES',1024,1445,504,103,red,'900 Pilot',14);
  speckle(c,34);speckle(sec,34);
  disc(p,b.iron,0,0,-.84,3.93,2.45);
  for(const [r,d,z] of [[3.75,.15,.34],[3.48,.23,.56],[3.27,.039,.65],[3.08,.069,.76]])ring(p,b.metal,0,0,z,r,d);
  const minutes=mesh(p,new T.CircleGeometry(3.18,128),b.label(c),0,0,.69);
  const seconds=mesh(p,minutes.geometry,b.label(sec),0,0,.69);
  for(let i=0;i<12;i++)screw(p,b,3.49*Math.cos(i*tau/12),3.49*Math.sin(i*tau/12),.81);
  for(const side of [-1,1]) {
    drum(p,b.metal,side*1.3,-4.66,-.33,.32,3.04);
    for(const y of [-3.81,-4.08,-5.89])drum(p,b.edge,1.3*side,y,-.33,.43,.11);
  }
  drum(p,b.metal,0,4,-.1,.64,.81);
  for(let i=0;i<36;i++){
    const edge=group(p,0,4,-.1);edge.rotation.y=tau*i/36;
    box(edge,b.edge,.64,0,0,.042,.66,.047);
  }
  ring(p,b.metal,0,5.48,-.28,1.22,.171);
  const needle=group(p,0,0,.896);
  box(needle,b.red,0,.93,0,.098,3.64,.059,.023);
  const head=mesh(needle,new T.ConeGeometry(.13,.49,4),b.red,0,2.62,0);
  head.rotation.y=.785;
  ring(needle,b.red,0,-.876,.015,.221,.063);
  disc(p,b.metal,0,0,.96,.278,.21);
  screw(p,b,0,0,1.077,.158);
  return [
    {at:5.48,set:a,move(t){
      motes(t);const u=s(5.4,6.22,t),v=s(6.74,7.64,t);
      minutes.visible=false;seconds.visible=true;
      const ticks=[5.66,6.22,6.73];
      needle.rotation.z=-tau*ticks.reduce((n,at)=>n+s(at-.052,at+.039,t)+.13*knock(t,at),0)/60;
      a.look([0,.18-.18*u,1],10.12+4.98*u-2.43*v,55,-.44+.52*u+.16*v,-.16+.24*u,.163-.21*u,28);
    }},
    {at:13.86,set:a,move(t){
      motes(t);const u=s(13.74,15.35,t),v=s(15.45,16.63,t),still=s(16.64,19.11,t);
      minutes.visible=true;seconds.visible=false;
      let turns=0;
      for(let i=0;i<10;i++){
        const at=14.06+i*.256-.0032*i*i;
        turns+=s(at-.1,at+.082,t)+.16*knock(t,at);
      }
      needle.rotation.z=-turns*tau/60;
      a.look([.74*v-.74*still,.46*v-.53*still,.82],12.9+2.91*u-6.72*v+5.32*still,50+18*v,
        .4-.47*u-.12*v+.15*still,-.21+.28*u,.113-.11*u-.027*still,26);
    }}
  ];
}

export function horn(b:Bench):Shot{
  const a=booth(b),p=group(a.scene),motes=dust(a.scene);
  box(p,b.wood,0,-3.78,-.67,13,.52,7.74,.1);
  box(p,b.wood,0,-2.84,0,5.76,1.33,4.45,.25);
  for(const y of [-3.42,-3.25,-2.24])box(p,b.metal,0,y,0,5.88,.078,4.53,.033);
  const platter=group(p,0,-1.97,.21);
  drum(platter,b.metal,0,-.114,0,2.14,.154);
  drum(platter,b.ink,0,0,0,2.07,.121);
  for(let i=0;i<21;i++)ring(platter,b.iron,0,.06,0,.79+i*.06,.008).rotation.x=Math.PI/2;
  drum(platter,b.red,0,.08,0,.73,.038);
  drum(platter,b.edge,0,.123,0,.14,.19);
  ball(platter,b.paper,.4,.102,.1,.096,.012,.069);
  pipe(p,b.metal,[[2.32,-2,-1],[2.32,-1.5,-1],[2,-1.49,.2],[1.57,-1.65,.86]],.107);
  disc(p,b.metal,1.56,-1.69,.868,.207,.18);
  pipe(p,b.metal,[[1.41,-2.12,-1.28],[1.71,-.78,-1.62],[.29,-.34,-2.04],[0,.85,-2.04],[0,.92,-1.52]],.274);
  const bell=group(p,0,.92,-1.63);
  bell.rotation.x=1.414;bell.rotation.z=.064;
  const flare=b.mat('#c47a2d',.39,.75);flare.side=T.DoubleSide;
  const surface=turn(bell,flare,[[.238,0],[.308,.83],[.471,1.38],[.758,1.89],[1.127,2.32],[1.58,2.71],[2.12,2.99],[2.58,3.12],[2.78,3.17]]);
  const v=surface.geometry.attributes.position;
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i),r=Math.hypot(x,z),k=.047*Math.cos(12*Math.atan2(x,z))*r/2.78;
    v.setXYZ(i,x*(1+k),v.getY(i)+1.86*k,z*(1+k));
  }
  surface.geometry.computeVertexNormals();
  const rim:T.Vector3[]=[];
  for(let i=0;i<256;i++){
    const q=tau*i/256,k=.047*Math.cos(12*q),r=2.78*(1+k);
    rim.push(new T.Vector3(r*Math.sin(q),3.17+1.86*k,r*Math.cos(q)));
  }
  mesh(bell,new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),296,.051,12,true),b.edge);
  for(let i=0;i<12;i++){
    const rib=group(bell);rib.rotation.y=(i+.5)*tau/12;
    pipe(rib,b.metal,[[0,1.41,.45],[0,1.86,.746],[0,2.29,1.107],[0,2.64,1.54],[0,2.92,2.04],[0,3.085,2.64]],.021);
  }
  const light=place(p,new T.PointLight(kelvin(3190),8,5),-.58,1.15,.53);
  return {at:27.57,set:a,move(t){
    motes(t);platter.rotation.y=-t*3.46;
    const u=s(27.49,28.41,t),v=s(28.49,29.97,t),ring=knock(t,28.82);
    bell.scale.setScalar(1+.018*ring);
    light.intensity=6+3*Math.cos(t*17)+7*ring;
    a.look([.34-.34*u,-1.64+2.04*u+.86*v,1.15],8.16+7.76*u-9.41*v,46+17*v,
      -.62+.56*u+.17*v,.49-.38*u+.022*v,-.1+.17*u-.14*v,27);
  }};
}
