// 167.6-181.9 | strings break. Under the sea: he sinks through the ruins of his own statue, lets the crown go; where it lands, lanterns wake.
import * as T from 'three';
import {B,Grid,POSES,PK,Kit,group,track,deep as sea,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,type Take,type V3,type Root} from './kit';

// Instanced glowing boxes, set every frame.
export class Swarm{
  mesh:T.InstancedMesh;private m=new T.Matrix4();private q=new T.Quaternion();private e=new T.Euler();private v=new T.Vector3();private sc=new T.Vector3();private c=new T.Color();
  constructor(parent:Root,public n:number,opacity=1,geo:T.BufferGeometry=new T.BoxGeometry()){
    this.mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:0xffffff,transparent:opacity<1,opacity,depthWrite:opacity===1,fog:true}),n);this.mesh.frustumCulled=false;parent.add(this.mesh);
    for(let i=0;i<n;i++)this.put(i,[0,-999,0],[0,0,0],0xffffff);
  }
  put(i:number,p:V3,size:V3|number,col:T.ColorRepresentation,gain=1,rot:V3=[0,0,0]){
    const {m,q,e,v,sc,c}=this;e.set(...rot);q.setFromEuler(e);v.set(...p);typeof size==='number'?sc.setScalar(size):sc.set(...size);m.compose(v,q,sc);this.mesh.setMatrixAt(i,m);this.mesh.setColorAt(i,c.set(col).multiplyScalar(gain));
  }
  done(){this.mesh.instanceMatrix.needsUpdate=true;if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;}
}
export const bedH=(x:number,z:number)=>floor(2.2*sin(x*.09+1)*cos(z*.08)+1.5*sin(x*.03+z*.05)+.5);
export function seabed(R=56){
  const g=new Grid('seabed');
  for(let x=-R;x<=R;x++)for(let z=-R;z<=R;z++){const h=bedH(x,z),n=ran(x*12.9+z*78.2);
    g.box(x,h-3,z,x,h-1,z,B.sandstone);g.set(x,h,z,n>.86?B.gravel:n>.8?B.coarse_dirt:B.sand);
    const d=Math.hypot(x,z);
    if(d>24&&n<.05){const k=3+floor(ran(x+z*3)*9);for(let y=1;y<=k;y++)g.set(x,h+y,z,B.kelp);}
    else if(d>6&&n>.05&&n<.075)g.set(x,h+1,z,[B.tube_coral,B.brain_coral,B.bubble_coral,B.fire_coral,B.horn_coral][floor(ran(x*z)*5)]);
    else if(d>7&&n>.075&&n<.088){const c=[B.tube_coral_block,B.brain_coral_block,B.bubble_coral_block,B.fire_coral_block,B.horn_coral_block][floor(ran(x+z)*5)];g.set(x,h+1,z,c);if(n>.08)g.set(x,h+2,z,c);if(n>.084){g.set(x+1,h+2,z,c);g.set(x,h+3,z,B.sea_lantern);}}
  }
  // broken colonnade ring
  for(let i=0;i<14;i++){const a=i/14*PI*2,x=Math.round(cos(a)*19),z=Math.round(sin(a)*19),h=bedH(x,z),k=4+floor(ran(i*3.3)*9);
    g.box(x-1,h+1,z-1,x+1,h+1,z+1,B.chiseled_stone_bricks);g.box(x,h+2,z,x,h+1+k,z,(a,y)=>ran(y+i)>.7?B.mossy_stone_bricks:B.quartz_pillar);if(k>10)g.box(x-1,h+2+k,z-1,x+1,h+2+k,z+1,B.mossy_stone_bricks);
    if(i%3===0)for(let j=0;j<4;j++)g.set(x+2+j,h+1,z+(j%2),B.quartz_pillar);}
  // the fallen statue of the king: a giant head and shoulder half-buried
  const sx=-9,sz=-10,sh=bedH(sx,sz);
  g.box(sx-5,sh-1,sz-5,sx+5,sh+7,sz+4,(x,y,z)=>ran(x*3+y*7+z)>.82?B.mossy_cobblestone:ran(x+y+z*5)>.7?B.cobblestone:B.stone);
  g.box(sx-3,sh+4,sz+5,sx-2,sh+5,sz+5,B.polished_blackstone);g.box(sx+2,sh+4,sz+5,sx+3,sh+5,sz+5,B.polished_blackstone);g.box(sx-2,sh+1,sz+5,sx+2,sh+1,sz+5,B.polished_blackstone);
  g.box(sx-6,sh+8,sz-6,sx+6,sh+8,sz+5,(x,y,z)=>(abs(x-sx)===6||z===sz+5||z===sz-6)?B.gold_block:B.air);
  for(const [x,z] of [[sx-6,sz+5],[sx,sz+5],[sx+6,sz+5],[sx-6,sz-6],[sx+6,sz-6]])g.box(x,sh+9,z,x,sh+10,z,B.gold_block);
  g.box(sx+8,sh,sz-2,sx+15,sh+2,sz+2,(x,y,z)=>ran(x+y*3+z*7)>.3?B.stone:B.mossy_cobblestone);
  return g;
}
export function deepTake(k:Kit):Take{
  k.put(seabed());
  const top=group(k.root,0,46,0);k.brick(top,0x9fe6ff,[0,0,0],[400,.4,400],1.5,.5);
  const shafts=Array.from({length:14},(_,i)=>{const m=k.brick(k.root,0xbfefff,[(ran(i*3)-.5)*70,24,(ran(i*7)-.5)*60-6],[1.5+ran(i)*3,50,1.5+ran(i+2)*3],1.2,.07);m.rotation.z=.22;return m;});
  const fish=new Swarm(k.root,240),bub=new Swarm(k.root,160,.6),jel=new Swarm(k.root,120*4);
  const J=Array.from({length:120},(_,i)=>{const a=ran(i*2.1)*PI*2,r=2.5+Math.sqrt(i)*2.6;return {x:cos(a)*r,z:sin(a)*r,r,ph:ran(i*9)*6,c:[0xffc04a,0xff8a4a,0xffe07a,0x7fe0ff,0xff7ab0][i%5]};});
  const fallen=group(k.root);const cr=k.crown(fallen,1);cr.scale.setScalar(.085*1.3);const glow=k.light(fallen,0xffc04a,[0,.6,0],0,16);
  k.stage?.fx.field(PK.DUST,700,[60,40,60],[.6,.9,1],.8,.05);
  // Everything he ruled sinks with him: dice, bell, key, sword, shield, mirror, banners, throne.
  const mk:((g:Root)=>void)[]=[
    g=>{k.brick(g,0xf4efe2,[0,0,0],[1.3,1.3,1.3]);for(const [x,y] of [[-.35,.35],[.35,-.35],[0,0]])k.brick(g,0x15151a,[x,y,.66],[.22,.22,.04]);for(const [x,z] of [[-.3,-.3],[.3,.3]])k.brick(g,0x15151a,[x,.66,z],[.22,.04,.22]);k.brick(g,0xb3161f,[.66,0,0],[.04,.26,.26]);},
    g=>{for(const [y,w] of [[.9,.5],[.5,.9],[.05,1.2],[-.4,1.45],[-.8,1.8]])k.brick(g,0xe0a526,[0,y,0],[w,.46,w],.15);k.brick(g,0x6b4a12,[0,-1.2,0],[.3,.5,.3]);k.brick(g,0x5b3e22,[0,1.3,0],[1.6,.2,.3]);},
    g=>{for(const [x,y,w,h] of [[0,1.1,1,.25],[0,.4,1,.25],[-.4,.75,.25,.6],[.4,.75,.25,.6],[0,-.5,.25,1.7],[.3,-.9,.45,.2],[.3,-1.25,.6,.2]])k.brick(g,0xffc93c,[x,y,0],[w,h,.22],.35);},
    g=>{k.brick(g,0xcdd6e0,[0,.9,0],[.3,2.6,.08],.1);k.brick(g,0xd9a520,[0,-.45,0],[1.1,.2,.2],.2);k.brick(g,0x5b3e22,[0,-.9,0],[.2,.7,.2]);k.brick(g,0xb3161f,[0,-1.3,0],[.3,.2,.3],.3);},
    g=>{k.brick(g,0xb3161f,[0,0,0],[1.6,1.9,.16]);k.brick(g,0xd9a520,[0,0,.1],[.3,1.9,.06],.2);k.brick(g,0xd9a520,[0,.25,.1],[1.6,.3,.06],.2);},
    g=>{k.brick(g,0xd9a520,[0,0,0],[1.5,2.2,.14],.2);k.brick(g,0xbfe8ff,[0,0,.08],[1.15,1.85,.04],.5);},
    g=>{k.brick(g,0x8a1620,[0,0,0],[1.2,3.2,.06]);k.brick(g,0xd9a520,[0,1.6,0],[1.5,.14,.14],.2);k.brick(g,0xd9a520,[0,-1.1,.04],[.5,.5,.04],.2);},
    g=>{k.brick(g,0xd9a520,[0,0,0],[1.6,.3,1.5],.15);k.brick(g,0xd9a520,[0,1.2,-.65],[1.6,2.6,.25],.15);k.brick(g,0xb3161f,[0,.2,.05],[1.2,.14,1.2]);k.brick(g,0xb3161f,[0,1.1,-.5],[1.1,1.8,.06]);for(const x of [-.7,.7])k.brick(g,0xd9a520,[x,.5,0],[.22,.5,1.5],.15);},
  ];
  const sink=Array.from({length:17},(_,i)=>{const g=group(k.root);mk[i%mk.length](g);const a=i*2.4+.6,r=3.6+ran(i*3.3)*7.5,x=cos(a)*r+(i%2?1.5:-1),z=sin(a)*r*.7-1.5;g.scale.setScalar(.75+ran(i*7.1)*.5);
    return {g,x,z,y0:13+i*2.2+ran(i)*4,v:1.5+ran(i*5.7)*1.4,rest:bedH(Math.round(x),Math.round(z))+1.1,w:[.5+ran(i),.4+ran(i*2),.3+ran(i*3)]};});
  const LAND=176.4,SEED=176.6;
  const hy=(t:number)=>mix(40,mix(15,2.2,s(169.5,178.5,t)),1-Math.exp(-(t-167.6)*2.2));
  const cy=(t:number)=>max(.45,mix(34,.45,s(168.2,LAND,t)));
  const view=track([
    [167.5, 2,26,9,          0,34,0,        62,.1],
    [169.4, 6,20,10,         0,22,0,        54,.03],
    [172.0, -7,13,11,        -1,13,0,       50,-.02],
    [174.6, -6,8.5,12,       1,6,-1,        48,0],
    [176.6, 5,6.5,12,        2,2.5,-2,      46,.01],
    [179.0, 2,3.6,10,        1,4,-2,        50,0],
    [181.9, 0,7,15,          0,9,-2,        56,-.02]],.9);
  return {door:6,look:()=>sea,lens:view,
    play(t){
      const u=t-167.6,y=hy(t),wake=s(172.4,173.4,t),let_=s(174.2,175.4,t),stand=s(179,180.2,t);
      const p=POSES.fall(t*.3);p.armR=[-1.2-.9*wake*(1-let_)+.2*sin(t*1.1),0,.6-.3*wake];p.armL=[-1.0+.2*sin(t*.9),0,-.7];p.legR=[.3*sin(t*1.2),0,.1];p.legL=[-.3*sin(t*1.2),0,-.1];p.head=[-.2-.3*wake,.2*wake,0];
      k.hasCrown(false);k.hasBroom(false);
      k.hero('king',t,[.5*sin(t*.5),y,.3*cos(t*.4)],stand>.5?POSES.lookUp(t):p,2.6+.25*sin(t*.3),1.35,wake>.5?'open':'blink',false,.9);
      const c=cy(t),sp=t<LAND?1:0;fallen.position.set(3+.6*sin(t*1.1)*sp,c,-2+.4*cos(t*.9)*sp);fallen.rotation.set(sp*.4*sin(t*1.3),t*.9*sp,sp*.3*cos(t*1.7));glow.intensity=20+140*s(SEED,SEED+1.5,t);
      if(abs(t-LAND)<.009)k.spark([3,.4,-2],t,1.6,[.9,.8,.6],140);
      // bubbles: the plunge, then his breath
      for(let i=0;i<160;i++){const plunge=i<110,t0=plunge?167.6+ran(i)*.5:169+((i*.37)%1)*12,a=t-t0,life=plunge?3.2:5;
        if(a<0||a>life){bub.put(i,[0,-999,0],0,0xffffff);continue;}
        const bx=plunge?(ran(i*3)-.5)*4:.5*sin(t0*.5),by=plunge?40-ran(i*5)*14*min(1,u)+a*4:hy(t0)+2+a*3.2;
        bub.put(i,[bx+.4*sin(a*3+i),by,(plunge?(ran(i*7)-.5)*4:0)+.4*cos(a*2.3+i)],(plunge?.12+ran(i*11)*.3:.08+ran(i)*.12)*(1-a/life*.5),0xdff6ff,1.2);}
      bub.done();
      // fish schools circle the colonnade
      const cp=view(t).p;
      for(let i=0;i<240;i++){const sc=i%4,a=t*(.22+sc*.05)*(sc%2?1:-1)+i*.07+ran(i)*.5,r=17+sc*4+ran(i*3)*3,yy=7+sc*5+ran(i*7)*3+sin(t+i)*.3;
        fish.put(i,[cos(a)*r,yy,sin(a)*r-3],Math.hypot(cos(a)*r-cp[0],yy-cp[1],sin(a)*r-3-cp[2])<7?0:[.42,.18,.08],[0xff8a3a,0x7fd0ff,0xffe07a,0xc0c8d8][sc],.9,[0,-a+(sc%2?PI:0)+PI/2,0]);}
      fish.done();
      // lantern jellies wake outward from the crown, on the beat, and begin to rise
      J.forEach((j,i)=>{const on=s(SEED+j.r*.13,SEED+j.r*.13+.4,t),up=max(0,t-(179.2+j.r*.05)),x=3+j.x,z=-2+j.z,by=bedH(Math.round(x),Math.round(z))+1.2+.25*sin(t*1.6+j.ph)+up*up*.9,g=on*(1.3+.5*hit(t)),pu=1+.12*sin(t*3+j.ph);
        jel.put(i*4,[x,by,z],[.8*pu*on,.56*on,.8*pu*on],j.c,g*1.3);jel.put(i*4+1,[x,by+.32,z],[.46*on,.2*on,.46*on],0xffffff,g*1.3);
        jel.put(i*4+2,[x-.2,by-.6,z],[.08*on,.8*on,.08*on],j.c,g*.8);jel.put(i*4+3,[x+.2,by-.55,z+.15],[.08*on,.65*on,.08*on],j.c,g*.8);});
      jel.done();
      sink.forEach((o,i)=>{const y=o.y0-u*o.v,dn=y<=o.rest,q=dn?(o.y0-o.rest)/o.v:u;o.g.position.set(o.x+(dn?0:.5*sin(t*.7+i)),max(o.rest,y),o.z+(dn?0:.4*cos(t*.6+i*2)));
        o.g.rotation.set(dn?PI/2-.15:q*o.w[0]*.55,q*o.w[1]*.5+i,dn?.2*i:q*o.w[2]*.45);});
      shafts.forEach((m,i)=>{(m.material as T.Material).opacity=.07;m.position.x+=0;m.rotation.z=.22+.03*sin(t*.4+i);});
    }};
}
