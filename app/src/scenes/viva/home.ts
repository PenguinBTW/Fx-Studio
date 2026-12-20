// 223.3-242.1 | outro hum. The same street, morning. The old man finds the crown, plants a flower in it and goes on sweeping.
import * as T from 'three';
import {B,POSES,PK,Kit,group,track,golden,noon,dawn as blue,lerpLook,bar,beat,hit,sin,cos,s,mix,pop,clamp,abs,floor,ran,max,min,PI,type Take,type V3} from './kit';
import {town,castle,mound} from './sets';
import {sweep} from './dawn';
import {Swarm} from './deep';

export function home(k:Kit):Take{
  k.put(town(-64,22,7,2));
  const hill=group(k.root,0,0,-150);k.put(mound(60,26,B.grass,2),hill,0,24,0);k.put(castle(5),hill,0,24,0,1.5);
  for(let i=0;i<9;i++){const a=-1.2+i*.3;k.put(mound(40+floor(ran(i)*30),18+floor(ran(i+9)*20),B.grass,i),k.root,sin(a)*250,-4,-190-cos(a)*60);}
  const puddle=new T.MeshPhongMaterial({color:0x2a3a5a,specular:0xffe0b0,shininess:200,transparent:true,opacity:.5});
  for(const [x,z,w,d] of [[0,7.4,4.2,3],[.9,6.2,2,1.6],[-1.3,8.6,1.8,1.4],[2.2,11.5,1.6,1.2],[-2,13,2,1],[1.5,2.5,2,1.2]])k.brick(k.root,0x1a2440,[x,.012,z],[w,.02,d],0,.82).material=puddle;
  // the crown, and the flower that will grow through it
  const crown=group(k.root,0,.02,7,1.1/16);crown.rotation.set(-.12,0,.22);k.crown(crown,1);
  const pot=group(k.root,-2.6,0,8.2);k.brick(pot,0x9a5a3a,[0,.22,0],[.62,.44,.62]);k.brick(pot,0xb06a44,[0,.46,0],[.74,.1,.74]);k.brick(pot,0x3a2a1c,[0,.5,0],[.54,.06,.54]);
  const flower=group(pot,0,.5,0);k.brick(flower,0x3a9a3a,[0,.4,0],[.07,.8,.07]);k.brick(flower,0x3a9a3a,[.14,.34,0],[.22,.06,.12]);k.brick(flower,0x3a9a3a,[-.14,.5,0],[.22,.06,.12]);
  for(const [x,y] of [[0,0],[.16,0],[-.16,0],[0,.16],[0,-.16]])k.brick(flower,x||y?0xff3a3a:0xffd23a,[x,.9+y,0],[.17,.17,.14],x||y?.5:.9);
  // the title cloth, mended
  const cloth=group(k.root,0,7.4,-7);
  k.brick(cloth,0x8d1620,[0,.55,-.18],[8.6,1.9,.12]);k.brick(cloth,0xd8a93a,[0,1.7,-.16],[8.9,.14,.16]);k.brick(cloth,0xd8a93a,[0,-.6,-.16],[8.9,.14,.16]);
  for(const i of [-1,1])k.brick(cloth,0xd8a93a,[i*4,-1.1,-.16],[.3,1.2,.14]);
  const title=k.line(cloth,['VIVA','LA','VIDA'],{font:2,fill:0xfffaf0,edge:0x3a0a10,glow:.95,gap:.5});title.plate.scale.setScalar(.74);
  // morning life: neighbours, a child with a paper crown
  const N=16,at=Array.from({length:N},(_,i)=>({p:[(i%2?1:-1)*(4.4+ran(i)*.5),0,14-i*3.6] as V3,yaw:(i%2?-1:1)*PI/2,scale:.9+ran(i*5)*.2}));
  k.crowd(k.root,at,(t,i)=>i%3===0?POSES.wave(t+i):POSES.idle?.(t+i)??POSES.stand(t+i),undefined,(t,i,pl)=>i%4===1?{...pl,p:[pl.p[0],0,pl.p[2]+((t-223)*1.1)%1*0+(t-223)*.9],yaw:0}:pl);
  const kid=k.actor({hair:0x5a3a1a,hair2:0x7a5230,top:0x2e86ab,top2:0x1c5e80,tee:0xf6e7c0,bottom:0x3a2a1c},21),paper=group(k.root);
  k.brick(paper,0xffd23a,[0,0,0],[.36,.1,.36],.5);for(const [x,z] of [[-.14,-.14],[.14,-.14],[-.14,.14],[.14,.14]])k.brick(paper,0xffd23a,[x,.1,z],[.08,.12,.08],.5);
  const lan=new Swarm(k.root,260);
  k.stage?.fx.field(PK.DUST,420,[30,10,60],[1,.9,.7],.7,.05);
  const SEE=227.2,KNEEL=228.4,LIFT=230,SET=232.2,BLOOM=233.6,GO=235.4;
  const view=track([
    [223.2, 0,9,26,          0,5,-10,       50,0],
    [225.4, -1.2,3,17,       .6,1.6,4,      44,.01],
    [227.6, 2.6,1.5,11.5,    .6,1.1,6.6,    40,-.01],
    [229.6, 2.6,2.3,10.2,    .1,.5,7,       36,0],
    [230.5, 2.4,2.0,10,      0,.9,7.1,      38,0],
    [232.6, .6,1.0,10.6,     -2,.9,8,       34,.01],
    [234.6, -1.6,.9,10.4,    -2.5,.9,8,     30,0],
    [237.2, -2.2,.62,10.2,   -2.2,1.5,2,    30,0],
    [242.2, -2.3,.6,10.6,    -1.4,3.4,-7,   32,0]],.9);
  const sky={...lerpLook(golden,noon,.35),fogDensity:.0035};
  return {door:0,look:()=>sky,lens:view,
    post:t=>{const g=1-s(239.6,241.9,t);return {grade:{lift:[-.006*g,-.006*g,.002*g],gamma:[.97,.972,.985],gain:[1.06*g,1.03*g,1.04*g],saturation:1.22}};},
    play(t){
      const walk=clamp((t-223.3)/(SEE-223.3)),oz=mix(-4,6.4,walk),kn=s(KNEEL,KNEEL+.7,t)*(1-s(LIFT+.4,LIFT+1.2,t)),carry=s(LIFT,LIFT+.5,t),put=s(SET,SET+.7,t),go=max(0,t-GO);
      let p=t<SEE?sweep(t):POSES.stand(t),pos:V3=[.9,0,oz],yaw=.1;
      if(t>=SEE&&t<GO){if(kn>.5){p=POSES.kneel(t);p.head=[.5,0,0];p.armR=[-1.1,0,.1];p.legR=[0,0,0];p.legL=[-1.57,0,0];}else if(t>LIFT){p.armR=[-1.4,0,.2];p.armL=[-1.4,0,-.2];p.head=[.35,0,0];}
        const mv=s(LIFT+1,SET,t);pos=[mix(.9,-1.7,mv),0,mix(6.4,7.9,mv)];yaw=mix(.1,-PI/2,mv);if(put>.2&&t<BLOOM+1){p=POSES.kneel(t);p.armR=[-1.2,0,.1];p.armL=[-1.2,0,-.1];p.head=[.4,0,0];}
        if(t>BLOOM+1){p=POSES.wave(t);yaw=mix(-PI/2,.3,s(BLOOM+1,BLOOM+1.6,t));}}
      if(t>=GO){p=sweep(t);pos=[mix(-1.7,.6,min(1,go*.5)),0,7.9-go*1.5];yaw=PI;}
      k.hasCrown(false);k.hasBroom(t<KNEEL||t>=GO);
      k.hero('old',t,pos,p,yaw,1,t>LIFT?'smile':'open');
      if(t>=KNEEL&&t<LIFT+.5){const h0=k.at('old','armR'),w=s(KNEEL,KNEEL+.7,t)*(1-s(LIFT+.1,LIFT+.5,t));p.body=[.8*w,0,0];p.armR=[-1.1+.5*w,0,.1];p.legR=[0,0,0];p.legL=[-1.57,0,0];pos=[pos[0]+(0-h0[0])*w,0,pos[2]+(7-h0[2])*w];k.hero('old',t,pos,p,yaw,1,'open');}
      // the crown: puddle -> hands -> rim of the pot
      const hand=k.at('old','armR'),cp:V3=t<LIFT?[0,.02,7]:put<1?[mix(mix(0,hand[0],carry),-2.6,put),mix(mix(.02,hand[1]+.1,carry),.45,put),mix(mix(7,hand[2],carry),8.2,put)]:[-2.6,.45,8.2];
      crown.position.set(...cp);crown.rotation.set(-.12*(1-carry),t>LIFT?.6*put:0,.22*(1-carry));
      const b=s(BLOOM,BLOOM+.5,t),e=b<1?b*(1+1.6*(1-b)):1;flower.scale.set(e,e,e);flower.visible=t>=BLOOM;flower.rotation.z=.06*sin(t*1.3);
      if(abs(t-BLOOM)<.009)k.spark([-2.6,1.4,8.2],t,.8,[1,.8,.3],90);
      // the child runs by wearing a paper crown and waves
      const kzz=mix(20,-30,clamp((t-231)/8)),q=POSES.run(beat(t)/2);if(abs(kzz-8)<4)q.armR=[-2.8,0,.4+.3*sin(t*12)];
      kid(t,[2.2,0,kzz],q,PI,.62,'smile');paper.position.set(2.2,.62*2+.02,kzz);paper.visible=t>231&&t<239;
      for(let i=0;i<260;i++){const a=ran(i*2.3)*PI*2,r=40+ran(i*5.1)*120;lan.put(i,[cos(a)*r,30+ran(i*3)*50+(t-223)*1.2,-60+sin(a)*r*.5-60],[1,1.3,1],[0xffb040,0xff8a3a,0xffd070][i%3],1.4+.3*sin(t*2+i));}
      lan.done();
      cloth.rotation.x=.05*sin(t*1.3);cloth.position.y=7.4+.05*sin(t*1.7);title.holders.forEach((h,i)=>{h.scale.setScalar(1+.06*hit(t)*(i===1?0:1)*(t<236?1:0));});
    }};
}
