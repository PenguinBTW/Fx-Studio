// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { ball, basic, Bench, box, canvas, contact, cut, drum, dust, group, kelvin, knock, mesh, Node, place, ring, s, speckle, Stage, tau, tex, unit } from '../studio/bench';
import { profile } from './shadow';
import { warning } from './paper';
import { door } from './door';

function caller(p:Node,b:Bench) {
  const man=group(p,.095);
  const head=profile(man,b,false);
  const jaw=(head.children[0] as T.Mesh).geometry;
  const face=jaw.attributes.position,rest=face.clone();
  head.scale.setScalar(.233);
  const torso=group(man,0,1.57);
  ball(man,b.ink,.091,1.57,.181,.347,.34,.067);
  cut(torso,b.ink,'M-.26 0 Q-.177 .631 -.274 1.079 Q-.33 1.29 -.14 1.47 L.129 1.593 Q.514 1.489 .525 1.197 Q.44 .56 .609 -.144 L.47 -.18 L-.435 -.181 Z',.19);
  cut(torso,b.enamel,'M-.18 1.436 L.217 1.618 L.396 1.574 L.077 1.261 L.184 1.138 L-.17 .721 L-.012 1.209 Z',.021).position.z=.215;
  cut(man,b.ink,'M-.31 1.55 L.381 1.54 L.088 .949 L-.039 .067 L-.39 .068 L-.375 .79 Z',.17);
  cut(man,b.ink,'M.08 1.591 L.489 1.61 L.531 .903 L.692 .065 L.392 .067 L.13 .781 Z',.21);
  for(const x of [-.205,.537]) {
    const shoe=cut(man,b.iron,'M-.47 0 Q-.525 .098 -.34 .136 L-.125 .232 L.112 .218 L.173 .011 Z',.26);
    shoe.position.set(x,.016,-.04);
  }
  const arm=group(torso,.269,1.289,.266);
  ball(torso,b.ink,.24,1.19,.211,.211,.258,.118);
  cut(arm,b.iron,'M.02 .11 Q.226 .144 .175 -.219 L-.124 -.772 L-.301 -.872 L-.917 -.602 L-.882 -.401 L-.321 -.517 L-.145 .012 Z',.144,.019);
  box(arm,b.paper,-.901,-.493,.093,.097,.203,.16,.015).rotation.z=-.241;
  ball(arm,b.ink,-1.002,-.452,.133,.128,.094,.081);
  const paper=group(arm,-1.097,-.43,.163);
  const letter=mesh(paper,new T.PlaneGeometry(.53,.632,8,16),warning(b),-.174,.218,0);
  const pos=letter.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setZ(i,.024*Math.cos(pos.getX(i)*22)+.032*Math.sin(pos.getY(i)*14));
  letter.geometry.computeVertexNormals();
  ball(arm,b.ink,-1.052,-.405,.211,.09,.039,.032).rotation.z=.715;
  for(let i=0;i<3;i++)
    ball(arm,b.ink,-1.078,-.451-i*.034,.206,.058-i*.006,.019,.021).rotation.z=.19;
  contact(man,.201,0,.06,2,.87);
  const longShadow=contact(man,.321,.008,3.22,1.27,8.75);
  longShadow.material.opacity=.73;
  return (t:number)=>{
    const scream=s(52.24,52.69,t)*(1-.73*s(53.34,54.79,t));
    const lift=s(49.17,50.74,t);
    for(let i=0;i<face.count;i++){
      const open=s(.006,-.068,rest.getY(i))*s(1.31,.205,rest.getX(i));
      face.setY(i,rest.getY(i)-.388*open*scream);
    }
    face.needsUpdate=true;
    head.position.set(-.192-.109*lift,3.21-.069*lift,.065);
    head.rotation.z=.131+.23*lift-.841*scream;
    arm.rotation.z=.18-.832*lift+.681*scream+.041*Math.sin(t*3);
    torso.rotation.z=.03+.05*lift-.106*scream;
    paper.rotation.z=.069+.465*lift+.097*Math.sin(t*2)+.175*scream*Math.sin(t*27);
    paper.rotation.y=.29*Math.sin(t*2.4);
  };
}

function nave(a:Stage,b:Bench) {
  const p=group(a.scene);
  const tile=b.mat('#493726',.29,.41,b.grain);
  const c=canvas(1024,1024),g=c.createRadialGradient(502,414,3,512,500,552);
  g.addColorStop(0,'#fff7c7');g.addColorStop(.49,'#ffb148');g.addColorStop(1,'#c7430b');
  c.fillStyle=g;c.fillRect(0,0,1024,1024);speckle(c);
  const gold=basic('#ffffff',3.5);gold.map=tex(c);
  box(p,b.iron,0,6,-19,32,25,1);
  mesh(p,new T.CircleGeometry(7.88,160),gold,0,4,-17.5);
  for(let j=0;j<80;j++){
    const arm=group(p,0,4,-17.4);arm.rotation.z=tau*j/80;
    box(arm,b.wood,0,6.65,0,j%4?.066:.196,2.41,.14);
  }
  for(const r of [5.34,5.52,6.82,7.69,7.97])ring(p,b.metal,0,4,-17.2,r,.103);
  box(p,b.iron,0,-.28,3,36,.44,48);
  for(let j=-7;j<=10;j++) {
    for(let k=-3;k<=3;k++)box(p,tile,k*2.49,-.107,j*2.52,2.474,.209,2.504,.027);
    box(p,b.metal,0,-.007,j*2.52+1.26,16,.024,.022);
  }
  for(const sign of [-1,1]){
    box(p,b.metal,sign*1.351,.003,3,.053,.024,47);
    box(p,b.iron,sign*9.83,7,4,.71,23,49);
    for(let j=0;j<11;j++){
      const bay=group(p,0,0,-14+j*4);
      const x=sign*6.9;
      box(bay,b.enamel,x,4.18,0,1.1,8.42,1.037,.068);
      for(const radius of [6.34,6.71,7.37]){
        const material=radius>7?b.wood:radius<6.4?b.metal:b.enamel;
        const curve=new T.CubicBezierCurve3(new T.Vector3(sign*radius,5,0),new T.Vector3(sign*radius,11,0),
          new T.Vector3(sign*radius*.7,12.88,0),new T.Vector3(0,14.4,0));
        mesh(bay,new T.TubeGeometry(curve,42,radius<6.4?.089:.47,12),material);
        drum(bay,material,sign*radius,2.5,0,radius<6.4?.089:.47,5.03);
      }
      for(const y of [.15,.47,5.13,5.39])box(bay,b.metal,x,y,0,1.64,.158,1.52,.044);
      box(bay,b.hot,x-.562*sign,3.17,.538,.083,3.36,.086);
      for(const y of [1.43,4.91])box(bay,b.metal,x-.562*sign,y,.536,.21,.152,.21,.024);
      box(bay,b.wood,x+sign*1.25,.396,1.97,2.15,.759,4.04,.07);
      box(bay,b.enamel,x+sign*1.52,4.1,1.97,1.3,7.1,3.71,.39);
    }
  }
  const glow=place(p,new T.PointLight('#ff8329',117,19),0,4,-4.2);
  const light=place(p,new T.PointLight('#ffe4a8',5.7,6),-1.7,4.25,1.1);
  const echoes=Array.from({length:4},(_,i)=>{
    const m=new T.MeshBasicMaterial({color:'#ffea99',blending:T.AdditiveBlending,transparent:true,depthWrite:false});
    return ring(p,m,-.249,3.11,-.141-i*.37,1,.008);
  });
  return (t:number)=>{
    const cry=s(52.31,52.65,t)*(1-s(52.76,54.31,t));
    glow.intensity=123+242*cry;
    light.intensity=2.84+2.37*s(49.29,50.47,t);
    gold.color.setScalar(3.16+cry*3.16);
    echoes.forEach((o,i)=>{
      const q=unit(52.51+i*.139,53.97+i*.139,t);
      o.material.opacity=.44*s(0,.11,q)*(1-s(.19,1,q));
      o.scale.setScalar(.22+10*q);
    });
  };
}

export function hall(b:Bench) {
  const a=new Stage(b,'#441f14',.018,8);
  const pose=caller(a.scene,b),room=nave(a,b),shut=door(a.scene,b);
  const motes=dust(a.scene,2100,29);
  a.scene.environmentIntensity=.29;
  a.rim.intensity=3.4;
  const key=place(a.scene,new T.DirectionalLight(kelvin(4590),0),-4,7,34);
  const target=group(a.scene,0,2,27.5);
  key.target=target;
  key.castShadow=true;key.shadow.mapSize.set(2048,1024);
  Object.assign(key.shadow.camera,{left:-8,right:8,top:5,bottom:-5,near:.3,far:25});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.009;key.shadow.radius=2;
  a.animate=t=>{
    pose(t);room(t);shut(t);motes(t);
    const approach=s(47.54,52.21,t),zoom=s(52.27,54.09,t),title=s(54.5,56.82,t);
    const clack=knock(t,58.78),lock=knock(t,56.79);
    // A single travel curve. At z=27.5 the lens itself fits through the keyway.
    const retreat=s(52.28,56.73,t);
    const z=11.53-6.69*approach+39.18*retreat-1.28*s(56.91,60.58,t)+.16*lock;
    const exit=s(54.62,55.51,t);
    const lens=48+4*approach-23*zoom+21*title;
    const lookY=1.48+1.611*approach-.841*zoom-.84*title;
    const aim: [number,number,number]=[-.33*approach*(1-zoom),lookY,exit*27.5];
    const dist=z-aim[2];
    a.look(aim,dist*24/lens,lens,(-.29+.42*approach)*(1-zoom)-.003*title,
      (-.069+.114*approach)*(1-zoom)+.019*title,.047*(1-zoom)-.026*title+.012*clack,
      18-9*zoom-4.7*title);
    a.key.intensity=.21+1.63*exit;
    a.rim.intensity=2.2+1.6*exit;
    key.intensity=2.77*exit;
    a.scene.environmentIntensity=.21+.41*exit;
    a.scene.fog!.color.set(t<54.9?'#441f14':'#401f15');
    (a.scene.fog as T.FogExp2).density=.022-.013*exit;
    a.exposure=1+.27*zoom-.27*exit;
  };
  return a;
}
