// 208.9-223.7 | final chorus, second half. Out of the gate into the field at sunrise: the lanterns come home, the stair comes down and he turns it down, takes the broom, and the camera lifts off his kingdom of people.
import {B,POSES,PK,Kit,group,track,golden,dusk,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3} from './kit';
import {town} from './sets';
import {belfry} from './bells';
import {wheat,fieldH} from './field';
import {heavenSet} from './peter';
import {Swarm} from './deep';
import {GATE,FZ,FOY,gate,kz,meadow,cheerers} from './viva1';

export function viva2(k:Kit):Take{
  k.put(town(GATE+2,-20,9,1));k.put(gate(),k.root,0,0,GATE);k.put(meadow(),k.root,0,FOY,FZ);
  for(const [x,z,h] of [[-21,-44,22],[21,-40,24]])k.put(belfry(h,3),k.root,x,h,z,.8);
  cheerers(k,90);
  const gy=(x:number,z:number)=>z>GATE-3?0:fieldH(Math.round(x),Math.round(z-FZ))+FOY,G=gy(0,-100);
  const stair=k.put(heavenSet(),k.root,-20,G,-104,.6),shaft=k.brick(k.root,0xfff3c0,[-20,G+40,-112],[9,90,9],1.2,.1);
  const SZ=-100,stopAt=195.5+(8-SZ)/6;
  // the people follow him out
  const N=64,home=Array.from({length:N},(_,i)=>{const a=.55+(i/N)*(2*PI-1.1),r=7+(i%3)*2.2+ran(i);return [sin(a)*r,SZ+cos(a)*r] as [number,number];});
  const pos=(i:number,t:number):V3=>{const f=s(212.6+i*.035,215.6+i*.035,t),x=mix((ran(i)-.5)*5,home[i][0],f),z=mix(GATE+6+ran(i*7)*14,home[i][1],f);return [x,gy(x,z),z];};
  k.crowd(k.root,Array.from({length:N},()=>({p:[0,0,0] as V3,yaw:PI,scale:1})),(t,i)=>{const f=s(212.6+i*.035,215.6+i*.035,t);if(f<1)return POSES.run(beat(t)/2+i*.3);const p=t>219?POSES.dance(beat(t)/2+i*.5):POSES.cheer(t+i*.3);return p;},undefined,
    (t,i)=>({p:pos(i,t),yaw:mix(PI,Math.atan2(-home[i][0],SZ-home[i][1]),s(214.6+i*.035,215.6+i*.035,t)),scale:.85+ran(i*5)*.25}));
  const kid=k.actor({hair:0x5a3a1a,hair2:0x7a5230,top:0x2e86ab,top2:0x1c5e80,tee:0xf6e7c0,bottom:0x3a2a1c},21);
  const lan=new Swarm(k.root,520),fl=new Swarm(k.root,520);
  const st={font:0,fill:0xfff3cf,edge:0x5a1408,glow:1,depth:.3,lead:1.42};
  const l1=k.lyric(k.root,40,['FOR SOME REASON','I CAN\'T EXPLAIN'],{...st,fit:19,depth:.5,accent:{5:0xffd35a}});l1.node.position.set(0,G+8.2,-109);
  const l2=k.lyric(k.root,41,['I KNOW SAINT PETER','WON\'T CALL MY NAME'],{...st,fill:0xffffff,edge:0x18244e,fit:17,accent:{2:0xffd35a,3:0xffd35a}});l2.node.position.set(-6,G+13,-113);l2.node.rotation.y=.35;
  const l3=k.lyric(k.root,42,['NEVER AN','HONEST WORD'],{...st,raw:true,fit:14,depth:.5,accent:{2:0xffd35a}});l3.node.position.set(0,G+7.6,SZ-9);
  const l4=k.lyric(k.root,43,['BUT THAT WAS WHEN','I RULED THE WORLD'],{...st,fit:50,depth:.8,edge:0x3a0c04,accent:{5:0xffd35a,7:0xffd35a}});l4.node.position.set(-7,G+17.5,-128);
  const TURN=215.2,BROOM=216.9;
  const view=track([
    [208.8, 0,3.2,-70.4,          0,7.8,GATE,          54,0],
    [210.6, 1.4,3,-80,           0,G+6,-109,          54,.01],
    [212.2, -2.6,G+3.2,-90.5,    0,G+7.6,-109,        54,-.01],
    [214.0, 4,G+2.4,-92,         -12,G+11,-114,       56,.02],
    [215.8, 1.2,G+.9,SZ+4.6,      0,G+2.3,SZ,          54,-.01],
    [216.5, -.6,G+.8,SZ+4.4,     0,G+2.3,SZ,          56,0],
    [217.3, -1,G+.8,SZ+4.3,      0,G+2.4,SZ,          56,0],
    [218.1, .6,G+4.5,-91,        0,G+6,SZ-7,          52,.01],
    [219.2, .3,G+6,-89.6,        0,G+7.6,SZ-8,        54,0],
    [220.8, 0,G+8,-88.6,        0,G+9.5,-112,          56,0],
    [223.8, 0,G+15,-90.5, 0,G+12.5,-116, 58,0]],.7);
  const sky={...lerpLook(dusk,golden,.85),fogDensity:.0026,sunDir:[.62,.16,-.77] as V3,lightDir:[.62,.42,.2] as V3};
  return {door:8,look:()=>sky,lens:view,
    play(t){
      const run=t<stopAt,z=max(SZ,kz(t)),turn=s(TURN,TURN+.6,t),p=run?POSES.run(beat(t)/2):t>219?POSES.dance(beat(t)/2):POSES.stand(t);
      if(run){p.armR=[-2.7+.3*sin(beat(t)*PI),0,.5];p.armL=[-2.7-.3*sin(beat(t)*PI),0,-.5];}
      else if(t<TURN){p.head=[-.4,.5*s(213,213.6,t),0];p.armR=[-.2,0,.25];}
      else if(t<219){const take=s(BROOM-.5,BROOM,t);p.armR=[-.5*take,0,.2+.7*take];p.head=[.15*(1-take),0,0];}
      k.hasCrown(false);k.hasBroom(false,t>=BROOM);
      k.hero('king',t,[0,gy(0,z),z],p,PI-PI*turn,1.1,'smile',true,.6);
      const kidF=s(215.6,216.7,t),kzz=mix(SZ+9,SZ+1.4,kidF),q=kidF<1?POSES.run(beat(t)/2):POSES.cheer(t);if(kidF<1||t<BROOM){q.armR=[-1.5,0,0];}
      kid(t,[.5,gy(.5,kzz),kzz],q,PI,.62,'smile');
      if(abs(t-BROOM)<.009)k.spark([.3,G+.9,SZ+.8],t,.5,[1,.85,.4],50);
      const down=s(211.4,213.2,t);stair.position.y=mix(G+70,G,1-(1-down)**3);shaft.visible=t>211.4&&t<220;(shaft.material as any).opacity=.1*down*(1-s(218,220,t));
      const cp=view(t).p;
      for(let i=0;i<520;i++){const a=ran(i*2.3)*PI*2,r=3+ran(i*5.1)*30,d=s(209.2+ran(i*7)*2.5,213+ran(i*7)*2.5,t),ring=s(219.4,221.6,t),
        a2=a+t*.5*ring,rr=mix(r,13+ran(i*3)*9,ring),x=cos(a2)*rr,zz=SZ+2+sin(a2)*rr*.9,y=G+mix(60+ran(i)*30,mix(13+ran(i*9)*16,3.2+ran(i*9)*4.5,ring)+.4*sin(t*1.4+i),d),near=Math.hypot(x-cp[0],y-cp[1],zz-cp[2])<6;
        const g=1.5+.5*hit(t);lan.put(i,[x,y,zz],near?0:[.42,.54,.42],[0xffb040,0xff8a3a,0xffd070,0xff6a4a][i%4],g);fl.put(i,[x,y-.32,zz],near?0:.18,0xfff3c0,2.2);}
      lan.done();fl.done();
      l1.play(t,213.4);l2.node.position.y=G+13+5*s(215.45,216.05,t)**2;l2.play(t,215.8);l3.play(t,219.8);l4.play(t,225);
    }};
}
