// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import castURL from '../assets/cast.bin?url';
import { ball, basic, Bench, box, canvas, contact, dice, drum, dust, group, kelvin, mesh, mix, Node, pipe, place, print, ring, s, speckle, Stage, tau, XYZ } from '../studio/bench';

async function cortex(p:Node,b:Bench) {
  const buf=await (await fetch(castURL)).arrayBuffer();
  const [v,f]=new Uint32Array(buf,0,2);
  const geo=new T.BufferGeometry();
  ['position','normal','color'].forEach((name,i)=>{
    geo.setAttribute(name,new T.BufferAttribute(new Float32Array(buf,8+i*v*12,v*3),3));
  });
  geo.setIndex(new T.BufferAttribute(new Uint32Array(buf,8+v*36,3*f),1));
  const mat=b.mat('#ffd2b7',.78);
  mat.vertexColors=true;
  const root=group(p,0,.25,.15);
  mesh(root,geo,mat);
  const hind=b.mat('#bb6042',.59);
  for(let i=0;i<19;i++) {
    const u=i/18-.5,r=Math.sqrt(1-3.7*u*u);
    ball(root,hind,-1.17,-1.24+.73*u,0,.85*r,.089,.97*r);
  }
  pipe(root,hind,[[.08,-.4,.08],[-.15,-1.45,0],[-.28,-1.72,0],[-.22,-2.39,0]],.234);
  return root;
}

// Loft the two lobes along a table of sections. Veins use the very same surface
// parameterization so they follow the diaphragmatic curve under the moving key.
function liver(p:Node,b:Bench) {
  const organ=group(p,0,.02,.15);
  const sections=[
    [-2.76,-.57,0,0],[-2.69,-.47,.53,.61],[-2.49,-.29,.99,1.04],[-2.1,-.08,1.29,1.27],
    [-1.38,.09,1.39,1.35],[-.68,.21,1.33,1.31],[-.05,.32,1.07,1.17],[.38,.41,.87,.97],
    [.53,.45,.77,.87],[.61,.46,.81,.98],[1.26,.5,.71,.91],[1.93,.61,.54,.61],
    [2.46,.74,.34,.37],[2.86,.84,.14,.19],[3.04,.9,0,0]
  ];
  function surface(x:number,angle:number):XYZ {
    const i=sections.findIndex(a=>a[0]>=x);
    const a=sections[Math.max(0,i-1)],d=sections[i<0?sections.length-1:i];
    const q=(x-a[0])/Math.max(.001,d[0]-a[0]);
    const lerp=(j:number)=>mix(a[j],d[j],q);
    const y=Math.sin(angle),z=Math.cos(angle);
    const bump=.021*Math.sin(4*x+2*y)+.012*Math.sin(9*y-2*x);
    return [x+.145*y,lerp(1)+lerp(2)*(y+.16*z)+bump,lerp(3)*z*(1+.21*y)+bump];
  }
  const geo=new T.PlaneGeometry(1,1,180,84);
  const uv=geo.attributes.uv,v=geo.attributes.position;
  for(let i=0;i<v.count;i++)v.setXYZ(i,...surface(-2.76+5.8*uv.getX(i),tau*(uv.getY(i)-.5)));
  geo.computeVertexNormals();
  const wax=b.mat('#af3724',.43,.09);
  wax.bumpScale=.012;
  wax.emissive.set('#300301');
  mesh(organ,geo,wax);
  const vein=b.mat('#713331',.44);
  const gold=b.mat('#ff9953',.56);
  const r=dice(435);
  function fork(x:number,angle:number,dx:number,dy:number,depth:number,size:number) {
    const path:XYZ[]=[];
    for(let i=0;i<=15;i++) {
      const u=i/15;
      path.push(surface(x+u*dx,angle+u*dy+.024*Math.sin(u*6)));
    }
    pipe(organ,depth>2?vein:gold,path,size,24);
    if(depth<1)return;
    for(const sign of [-1,1]){
      const a=.64*sign+.33*(r()-.5),c=Math.cos(a),d=Math.sin(a);
      const xx=.58*(dx*c-dy*d),yy=.57*(dx*d+dy*c);
      if(x+dx+xx<2.6 && x+dx+xx>-2.64 && Math.abs(angle+dy+yy)<1.48)
        fork(x+dx,angle+dy,xx,yy,depth-1,size*.64);
    }
  }
  fork(.42,-1.37,-1.11,1.03,4,.065);
  fork(.54,-1.28,.71,1.13,4,.048);
  fork(-.63,-.38,-.76,-.14,3,.033);
  const ligament=Array.from({length:35},(_,i)=>surface(.52,.081*i-1.4));
  pipe(organ,b.paper,ligament,.048);
  pipe(organ,vein,[[.17,-2.19,-.4],[.23,-1.38,-.14],[.48,-.6,.48],[.46,-.29,.65]],.213);
  for(const sign of [-1,1]) pipe(organ,vein,[[.25,-.87,-.21],[.28,.45,-.59],[.17,1.25,-.32],[sign*.18,2.75,-.08]],.149);
  return organ;
}

function inscription(p:Node,b:Bench,text:string,x:number,y:number,z:number,w:number,h:number) {
  const c=canvas(1200,240);
  c.fillStyle='#12312f';c.fillRect(0,0,1200,240);
  c.strokeStyle='#fed18e';c.lineWidth=9;c.strokeRect(13,13,1174,214);
  print(c,text,600,129,805,192,'#ffeaba','900 Pilot',18);
  speckle(c);
  box(p,b.metal,x,y,z,w+.05,h+.05,.103,.031);
  mesh(p,new T.PlaneGeometry(w,h),b.label(c),x,y,z+.057);
  for(const side of [-1,1])ball(p,b.edge,x+side*w*.439,y,z+.072,.047);
}

function niche(b:Bench,p:Node,y:number,upper:boolean) {
  const a=group(p,0,y);
  box(a,b.enamel,0,0,-3.76,17,6.7,.52);
  const glow=basic(upper?'#ffb654':'#f88041',upper?1.51:1.06);
  const fan=group(a,0,0,-3.21);
  for(const [radius,z,mat] of [[3.29,0,b.wood],[3.077,.08,glow],[2.11,.18,b.enamel]] as const)
    drum(fan,mat,0,0,z,radius,.15).rotation.x=Math.PI*.5;
  for(let j=0;j<64;j++) {
    const arm=group(fan,0,0,.19);arm.rotation.z=tau*j/64;
    box(arm,j%4?b.metal:b.iron,0,2.58,0,j%4?.048:.118,1,.12);
  }
  for(const r of [3.18,3.02,2.81,2.19,2.07])ring(fan,b.edge,0,0,.255,r,.046);
  for(const sign of [-1,1]){
    for(let j=0;j<4;j++){
      const x=sign*(3.52+.46*j);
      drum(a,j%2?b.metal:b.wood,x,0,-1.7,.15,6);
      for(const h of [-2.4,-1.94,1.94,2.4])drum(a,b.edge,x,h,-1.7,.21,.108);
    }
    box(a,b.iron,sign*5.91,0,-.6,1.41,6.07,5,.124);
    for(const z of [1.65,2.1]) {
      drum(a,b.enamel,sign*5.12,0,z,.32,5.6);
      for(const h of [-2.2,2.2])drum(a,b.metal,sign*5.12,h,z,.398,.21);
    }
    pipe(a,b.metal,[[sign*3.75,-2.49,.27],[sign*3.74,-1.42,.25],[sign*3.52,-1.08,.18],
      [sign*2.4,-.99,-.31],[sign*1.7,-1.61,-.48],[sign*.26,-1.17,-.86]],.091);
  }
  box(a,b.wood,0,-2.88,-.2,19,.67,5.14,.059);
  box(a,b.iron,0,-2.873,2.4,18,.52,.25,.041);
  for(const h of [-3.17,-2.58])box(a,b.metal,0,h,2.46,17,.066,.12,.018);
  inscription(a,b,upper?'BRAIN':'LIVER',0,-2.85,2.62,2.47,.526);
  for(const [radius,h,mat] of [[2.87,-2.49,b.iron],[2.78,-2.36,b.edge],[2.57,-2.24,b.enamel],[2.48,-2.13,b.metal]] as const)
    drum(a,mat,0,h,0,radius,.124);
  contact(a,0,-2.064,0,5.27,3.21);
  place(a,new T.PointLight(upper?'#ff9947':'#ff5621',28,9),-2,1,-1.9);
  return {a,glow};
}

export async function cabinet(b:Bench) {
  const a=new Stage(b,'#0d2626',.014,10);
  a.scene.environmentIntensity=.41;
  const lower=niche(b,a.scene,-3,false),upper=niche(b,a.scene,3,true);
  box(a.scene,b.wood,0,5.91,-.1,18,.77,5.16,.11);
  box(a.scene,b.metal,0,5.62,2.47,18,.11,.09,.03);
  box(a.scene,b.iron,0,0,-7.3,55,24,1);
  for(let i=-11;i<=11;i++)box(a.scene,b.enamel,i*2.19,0,-6.42,2.11,24,.52,.08);
  for(const side of [-1,1]){
    box(a.scene,b.wood,side*7.4,0,-.35,1.78,19,4.82,.081);
    for(let i=0;i<4;i++)drum(a.scene,b.metal,side*(6.89+i*.34),0,2.05,.065,19);
    for(let i=0;i<6;i++)drum(a.scene,i%2?b.enamel:b.wood,side*(9.56+i*1.64),0,-1.9,.65,21);
  }
  box(a.scene,b.wood,0,-6.62,-.7,23,.94,7,.091);
  box(a.scene,b.metal,0,-6.43,2.86,23,.053,.074);
  box(a.scene,b.wood,0,-7.41,0,49,.7,20);
  const mind=await cortex(upper.a,b),organ=liver(lower.a,b);
  const motes=dust(a.scene,1300,22);
  const lamp=place(a.scene,new T.PointLight(kelvin(3800),16,8),1,4,3);
  const pulse=place(a.scene,new T.PointLight('#ff2c0c',7,6),-2,-2,2);
  const rule=group(a.scene,3.88,0,2.89);
  box(rule,b.metal,0,0,0,.47,6.4,.13,.043);
  for(let j=0;j<=48;j++){
    const w=j%6===0?.39:j%2===0?.234:.127;
    box(rule,b.ink,-.217+w*.5,j*.125-3,.07,w,.024,.01);
  }
  for(const y of [-3,3])box(rule,b.edge,-.45,y,.01,1.54,.065,.071);
  inscription(rule,b,'2 FEET',0,0,.24,3.07,.94);
  a.animate=t=>{
    motes(t);
    const later=t>30, rise=s(15.96,17.77,t),wake=s(17.58,18.23,t);
    const flash=s(13.4,14.2,t)*(1-s(14.53,15.84,t));
    rule.visible=later;
    rule.position.x=4.88-s(38.24,38.99,t);
    rule.position.z=2.89+1.5*(1-s(37.9,38.97,t));
    lamp.intensity=later?14:1+20*wake+9*Math.sin(t*5)*wake;
    upper.glow.color.set('#ffb654').multiplyScalar(.24+1.66*wake);
    pulse.position.x=-3.31+6.42*s(13.6,15.64,t);
    pulse.intensity=flash*29+4;
    const beat=Math.sin(t*tau/.83);
    organ.scale.set(1+.009*beat,1+.032*beat,1+.015*beat);
    mind.scale.setScalar(1+.008*Math.sin(t*5));
    mind.rotation.y=.214*Math.sin(t*1.31);
    if(!later) {
      const u=s(13.5,16.6,t);
      const dive=s(17.41,19.94,t);
      a.look([.4-.4*u,-3.2+6.18*rise,.5],4.56+2.64*u-3.05*dive,49+9*dive,
        -.48+.59*u+.31*rise-.68*dive,.072+.16*u-.12*rise,.054-.097*rise,19,-.64);
    }else {
      const reveal=s(37.73,39.17,t),enter=s(39.96,41.51,t),macro=s(41.46,42.44,t);
      a.look([.94*reveal*(1-enter),-3.18+2.09*reveal-2.08*enter,.8+macro],
        5.62+11.23*reveal-12.07*enter-3.45*macro,43+20*enter,
        .43*(1-reveal)-.12*reveal+.4*enter,.19-.13*reveal+.09*enter,.036*(1-reveal)-.056*enter,
        15+14*macro,-.43+.47*macro);
    }
  };
  return Object.assign(a,{rule});
}
