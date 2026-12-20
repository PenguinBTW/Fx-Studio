// 27.6-41.9 | Strings. The same street, years ago: his parade.
import {B,POSES,PK,Kit,group,track,noon,golden,lerpLook,beat,bar,hit,sin,cos,s,mix,abs,floor,ran,PI,type Take} from './kit';
import {town,castle,mound} from './sets';

export function parade(k:Kit):Take{
  const g=town(-90,40,7,1);
  // bunting across the street and flower boxes
  for(let z=-84;z<=34;z+=6)for(let x=-5;x<=5;x++){const y=12-floor(2.2*(1-(x/5)**2));g.set(x,y,z,[B.red_wool,B.yellow_wool,B.white_wool,B.light_blue_wool,B.lime_wool][(x+z+60)%5]);}
  for(let z=-88;z<=38;z++)if(abs(z%2)===1)for(const x of [-3,3])g.set(x,-1,z,B.red_carpet??B.red_wool);
  for(let z=-88;z<=38;z++)for(let x=-2;x<=2;x++)g.set(x,-1,z,abs(x)===2?B.gold_block:B.red_wool);
  k.put(g);
  const hill=group(k.root,0,0,-150);
  k.put(mound(64,26,B.grass,2),hill,0,24,0);k.put(castle(5),hill,0,24,0,1.7);
  for(let i=0;i<9;i++){const a=-1.2+i*.3;k.put(mound(40+floor(ran(i)*30),18+floor(ran(i+9)*20),B.grass,i),k.root,sin(a)*260,-4,-200-cos(a)*60);}
  const sky={...lerpLook(noon,golden,.22),fogDensity:.0032};
  const at=[];
  for(let z=-70;z<=30;z+=1.15)for(const sx of [-1,1])for(let r=0;r<2;r++)if(ran(z*3.1+sx+r*7)>.18)
    at.push({p:[sx*(4.1+r*.95+.3*ran(z+r)),0,z+.4*ran(z*7+sx)] as [number,number,number],yaw:-sx*PI/2+(ran(z+sx*3)-.5)*.7,scale:.86+.2*ran(z*5+r)});
  k.crowd(k.root,at,(t,i)=>{const m=i%4;return m===0?POSES.cheer(t+i*.37,1):m===1?POSES.wave(t*1.2+i):m===2?POSES.dance(beat(t)/2+i*.13):POSES.cheer(t*.8+i,.6);});
  k.stage?.fx.field(PK.PETAL,900,[16,14,70],[1,.55,.6],1,.09);
  const view=track([
    [27.5, .0,1.72,2.2,    0,1.72,0,    30,0],
    [29.4, .8,1.6,4.6,     0,1.8,0,     40,0],
    [31.4, -1.6,1.2,7.5,   0,2.6,-4,    50,-.02],
    [33.2, 1.2,4.6,11,     0,3.6,-10,   54,0],
    [34.6, 2.6,1.5,5.6,    .7,1.3,.4,   42,0],
    [36.6, -1.8,1.3,4.4,   .7,1.3,.3,   38,.01],
    [38.4, 0,3.2,9.5,      0,2.6,-6,    46,0],
    [40.4, .0,2.2,4.6,     0,1.9,0,     38,0],
    [42.0, 0,2.0,1.4,      0,2.3,0,     30,0]],.9);
  const kz=(t:number)=>-34+(t-27.6)*1.5;
  // a child slips out of the crowd and gives him a flower
  const CH=(t:number)=>{const j=s(33.2,34.4,t),o=s(37.4,38.6,t);return [mix(4.2,1.25,j)+3.4*o,0,kz(t)+mix(3.5,.7,j)-1.5*o] as [number,number,number];};
  k.crowd(k.root,[{p:[4.2,0,0],yaw:-PI/2,scale:.62}],t=>{const j=s(33.2,34.4,t),g=s(35.2,35.9,t),p=j<1?POSES.run(beat(t)):POSES.walk(beat(t)/2,.9);p.armL=[-2.9+1.6*s(36.6,37.3,t),0,-.2];p.head=[-.45*g,.5,0];return p;},[0x3a8aff,0xffd35a,0xf2ead6],t=>({p:CH(t),yaw:s(33.2,34.4,t)<1?-PI/2:.25,scale:.62}));
  const fl=group(k.root);k.brick(fl,0x3f8f3a,[0,-.16,0],[.05,.34,.05]);k.brick(fl,0xff4a5a,[0,.06,0],[.2,.2,.2],.6);k.brick(fl,0xffd35a,[0,.06,0],[.09,.24,.09],.9);
  return {door:2,look:t=>sky,
    lens(t){const a=view(t),z=kz(t);a.p[2]+=z;a.l[2]+=z;return a;},
    play(t){
      const z=kz(t),p=POSES.walk(beat(t)/2,.75),w=s(31,31.8,t)*(1-s(37,38,t));
      const see=s(34.2,35,t)*(1-s(38,38.8,t)),take=s(35.6,36.5,t);p.armR=[mix(p.armR[0],-2.7+.25*sin(t*7),w*(1-see)),0,.3*w];p.head=[-.1+.45*see,mix(.35*sin(t*.9),-.6,see),0];p.body=[.22*see*(1-s(37,38,t)),0,0];if(see>0)p.armL=[mix(p.armL[0],-1.25,see),0,-.35*see];
      k.hasCrown(true);k.hasBroom(false);
      k.hero('king',t,[0,0,z],p,0,1,'smile',true,.55);
      {const c=CH(t),h=k.at('king','armL'),tk=s(36.2,36.7,t);fl.position.set(mix(c[0]+.22,h[0],tk),mix(1.42,h[1]+.12,tk),mix(c[2]+.12,h[2],tk));fl.visible=t>33.2;}
      const b=floor(beat(t));
      if(beat(t)-b<.05)for(const sx of [-1,1])k.stage?.fx.burst([sx*5,11,z+2+ran(b)*8],t,70,PK.BIT,{speed:5,dir:[-sx*.6,.6,0],spread:1,life:2.4,size:.16,
        col:[[1,.25,.3],[1,.85,.2],[.3,.7,1],[1,1,1]][b%4] as [number,number,number],gain:1.5});
    }};
}
