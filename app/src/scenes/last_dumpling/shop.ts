// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { artwork, cos, group, lathe, lit, mesh, paint, PI, ring, rnd, S, sin, tau, V, Workshop, type Root } from './craft';

function bamboo(){
  const texture=artwork(2048,256,c=>{
    const base=c.createLinearGradient(0,0,0,256);
    base.addColorStop(0,'#a24818');base.addColorStop(.23,'#f0a14b');
    base.addColorStop(.55,'#f6ba64');base.addColorStop(.83,'#ea983c');base.addColorStop(1,'#803018');
    c.fillStyle=base;c.fillRect(0,0,2048,256);
    for(let j=0;j<2500;j++){
      c.fillStyle=j%2?'#ffeb9423':'#60270626';
      c.fillRect(rnd(j)*2112-130,rnd(234+j)*256,24+470*rnd(j+58),.5+rnd(j+4)*2.2);
    }
  });
  return new T.MeshPhongMaterial({map:texture,shininess:29,specular:0x442410});
}

export function steamer(w:Workshop,parent:Root,radius:number,deep:number,main=false) {
  const g=group(parent),timber=bamboo(),reed=paint(0xffc36d),edge=paint(0x9c471c);
  const r=radius;
  lathe(g,timber,[[r-.09,.102],[r-.09,-deep],[r,-deep],[r,.126],[r-.09,.126]]);
  ring(g,reed,r-.04,.123,.055);
  ring(g,edge,r,.003,.012);
  ring(g,reed,r,-deep+.048,.04);
  ring(g,edge,r,-deep+.122,.013);
  if(main){
    for(let i=0;i<36;i++){
      const stitch=group(g);
      stitch.rotation.y=i*tau/36;
      w.box(stitch,i%2?edge:reed,0,-.165,r+.002,.054,.138,.017).rotation.z=.24;
    }
    const ribs=[0xe99034,0xffc269,0xf8b35c,0xffd592].map(v=>paint(v));
    for(let n=-9;n<=9;n++){
      const x=n*.19;
      w.box(g,ribs[(n+13)%4],x,-.046,0,.18,.092,2*Math.sqrt((r-.079)**2-x*x));
    }
    const mat=paint(0xffe0a0);
    const liner=mesh(g,new T.CircleGeometry(1.53,72),mat,0,.004,0);
    liner.rotation.x=-PI/2;
    for(let j=1;j<6;j++)for(let i=0;i<j*6;i++){
      const a=i*tau/(j*6)+.4*j;
      w.oval(g,edge,.265*j*cos(a),.004,.265*j*sin(a),.039,.002,.039);
    }
  }else mesh(g,new T.CylinderGeometry(r-.068,r-.06,.12,48),timber,0,-.06);
  return g;
}

function sign(w:Workshop,parent:Root){
  const tag=group(parent,0,2.83,-1.3);
  const map=artwork(1024,300,c=>{
    c.fillStyle='#ad130d';c.fillRect(0,0,1024,300);
    c.strokeStyle='#ffda72';c.lineWidth=8;c.strokeRect(16,16,992,268);
    c.textAlign='center';c.textBaseline='middle';
    c.font='900 201px "Impact", sans-serif';
    c.fillStyle='#4f161a';c.fillText('LAST ONE',515,184,811);
    c.fillStyle='#fff5d0';c.fillText('LAST ONE',510,175,811);
    for(const s of [71,953]){
      c.beginPath();c.moveTo(s,113);c.lineTo(s+18,154);c.lineTo(s,195);c.lineTo(s-18,154);
      c.fill();
    }
    for(let j=0;j<4096;j++){
      c.fillStyle=j%2?'#fff7b531':'#45050f24';
      c.fillRect(rnd(j)*1024,rnd(j+6)*300,1+rnd(5*j)*6,1);
    }
  });
  w.box(tag,w.brass,0,0,-.051,1.83,.559,.094);
  mesh(tag,new T.PlaneGeometry(1.797,.527),new T.MeshBasicMaterial({map}),0,0,.002);
  for(const s of [-1,1]){
    w.bar(tag,w.gold,V(.69*s,.245),V(.75*s,3),.018);
    w.oval(tag,w.gold,.69*s,.236,.023,.035,.035,.019);
  }
  return (f:number)=>{
    const up=S(52,80,f)*(1-S(991,1063,f));
    tag.position.y=2.75+4.5*up;
    tag.rotation.z=-.061+.049*sin(f/1080*tau*8);
    tag.rotation.x=-.08;
  };
}

function lantern(w:Workshop,parent:Root,x:number,y:number,z:number,scale:number){
  const shade=group(parent,x,y,z);
  shade.scale.setScalar(scale);
  const paper=paint(0xff6821);
  paper.emissive.setHex(0xfd2c09).multiplyScalar(.94);
  const ribs=paint(0x92180c);
  w.oval(shade,paper,0,0,0,.57,.807,.57);
  for(let i=-6;i<=6;i++){
    const h=i*.115;
    ring(shade,ribs,.568*Math.sqrt(1-(h/.807)**2),h,.011);
  }
  for(const s of [-1,1]){
    mesh(shade,new T.CylinderGeometry(.343,.344,.119,48),w.ink,0,s*.739);
    ring(shade,w.gold,.342,s*.692,.013);
  }
  w.bar(shade,w.ink,V(0,.76),V(0,8),.024);
  w.oval(shade,w.gold,0,-.861,0,.062,.105,.061);
  for(let i=-2;i<=2;i++)w.bar(shade,w.scarlet,V(i*.01,-.9),V(.028*i,-1.24),.023);
  return shade;
}

export function shop(w:Workshop,scene:T.Scene){
  scene.background=new T.Color(0x086b75);
  scene.fog=new T.FogExp2(0x0c3539,.030);
  const wood=paint(0x67251c),black=paint(0x31161a);
  const jade=[0x117073,0x1a8781,0x10666c,0x075358].map(c=>paint(c,49,0x86ad8a));
  const sky=paint(0x144849);
  const table=paint(0xac4824,35);
  w.box(scene,table,0,-.902,0,42,.24,24);
  for(let i=-10;i<11;i++)w.box(scene,wood,0,-.781,i*1.66,41,.01,.018);
  w.shadow(scene,0,-.772,0,5.65,5.9);
  steamer(w,scene,1.974,.78,true);
  const ticket=sign(w,scene);
  const far=group(scene,0,0,-6.41);
  w.box(far,sky,0,3,0,60,22,.14);
  for(let i=-11;i<=11;i++){
    for(let j=0;j<7;j++)
      w.box(far,jade[Math.floor(rnd(i+32*j)*4)],i*1.3+.65*(j%2),j*.68-.46,.14,1.288,.661,.077);
    const runner=w.box(far,i%2?jade[3]:jade[2],i*1.42,6.05,.59,1.406,4.75,.18);
    runner.rotation.z=.025*sin(i);
    for(const y of [3.86,3.94])w.box(far,w.cream,i*1.42,y,.69,1.39,.029,.027);
    w.box(far,wood,i*2.6,3,.24,.12,8,.16);
  }
  for(const y of [.1,1.77,3.51]){
    w.box(far,black,0,y,.42,35,.15,.59);
    w.box(far,w.brass,0,y+.062,.72,35,.024,.012);
  }
  const glass=[paint(0x173633),paint(0x68280c),paint(0x275b39)];
  for(let i=0;i<42;i++){
    const s=group(far,(i-20)*.556,1.848,.59);
    s.scale.setScalar(.62+.53*rnd(i+32));
    lathe(s,glass[i%3],[[.19,0],[.186,.61],[.089,.735],[.078,.971]],18);
    mesh(s,new T.CylinderGeometry(.192,.192,.313,20),w.cream,0,.334);
    mesh(s,new T.CylinderGeometry(.087,.087,.12,20),w.scarlet,0,.982);
  }
  const lanterns=[];
  for(let i=0;i<12;i++){
    const s=i%2?-1:1,n=Math.floor(i/2);
    lanterns.push(lantern(w,scene,s*(2.09+n*1.54),3.25+.69*sin(i*3.72),-2.45-.38*n,1.07+.25*cos(i)));
  }
  const bulbs=lit(0xffbd50,3.1);
  for(let i=-18;i<=18;i++)w.oval(far,bulbs,i*.524,4.24+.61*cos(.38*i),1.05,.072,.081,.069);
  // Wisps are painted on independent strips, not on the camera.
  const steam=artwork(180,448,c=>{
    c.filter='blur(12px)';c.strokeStyle='white';c.lineWidth=23;
    c.beginPath();c.moveTo(95,409);c.bezierCurveTo(169,245,1,242,93,56);c.stroke();
  });
  const curls=Array.from({length:16},(_,i)=>{
    const m=new T.MeshBasicMaterial({map:steam,transparent:true,depthWrite:false});
    return mesh(scene,new T.PlaneGeometry(.62,1.88),m,0,0,-.59-rnd(i)*1.16);
  });
  const sun=new T.DirectionalLight(0xffedd3,2.36);
  sun.position.set(-3,5.7,3.15);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:18});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00021;sun.shadow.normalBias=.012;sun.shadow.radius=3;
  const rim=new T.DirectionalLight(0xffb450,2.93);
  rim.position.set(2.5,2.7,-4);
  const bounce=new T.PointLight(0xff8250,3.2,5.8);
  bounce.position.set(1.96,2.1,1.25);
  scene.add(new T.HemisphereLight(0xfff8e8,0xffb39a,1.28),sun,rim,bounce);
  return {animate(f:number){
    ticket(f);
    lanterns.forEach((o,i)=>o.rotation.z=.076*sin(i+tau*f/216));
    curls.forEach((o,i)=>{
      const u=(rnd(2+i)+f/135)%1;
      o.position.x=(i%2?1:-1)*(.91+rnd(i+4)*.88)+.2*sin(6*u+i);
      o.position.y=.055+u*2.45;
      o.scale.set(.66+u*.7,1+u*.45,1);
      o.rotation.y=.32*sin(5*u+i);
      o.material.opacity=.135*sin(PI*u)**2;
    });
  },dispose(){sun.shadow.dispose();}};
}
