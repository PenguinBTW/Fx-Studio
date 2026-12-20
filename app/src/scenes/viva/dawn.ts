// 0-14.3 | Blue dawn. A crown lies in a puddle; an old man sweeps the street he used to own.
import {B,Grid,POSES,PK,Kit,group,track,dawn as sky,bar,beat,hit,sin,cos,s,mix,pop,floor,ran,PI,type Take,type Pose,type V3} from './kit';
import * as T from 'three';
import {town,castle,mound} from './sets';

export const sweep=(t:number,k=1):Pose=>{
  const ph=beat(t)*PI,a=sin(ph),p=POSES.stand(t);
  p.body=[.3,.12*a*k,0];p.head=[.22,-.1*a,0];
  p.armR=[-.75-.28*a*k,.25,.05];p.armL=[-.95-.2*a*k,-.5,.1];
  p.legR=[-.18,0,.03];p.legL=[.22,0,-.03];
  return p;
};
export function dawn(k:Kit):Take{
  const g=town(-64,22,7,2);
  const puddle=new T.MeshPhongMaterial({color:0x0c1226,specular:0xffb890,shininess:200,transparent:true,opacity:.6});
  // the puddle and wet stones around it
  k.put(g);
  const hill=group(k.root,0,0,-150);
  k.put(mound(60,26,B.grass,2),hill,0,24,0);k.put(castle(5),hill,0,24,0,1.5);
  for(let i=0;i<9;i++){const a=-1.2+i*.3;k.put(mound(40+floor(ran(i)*30),18+floor(ran(i+9)*20),B.grass,i),k.root,sin(a)*250,-4,-190-cos(a)*60);}
  // puddles: thin dark mirrors on the stones
  for(const [x,z,w,d] of [[0,7.4,4.2,3],[.9,6.2,2,1.6],[-1.3,8.6,1.8,1.4],[2.2,11.5,1.6,1.2],[-2,13,2,1],[1.5,2.5,2,1.2],[-2.6,-1,1.4,2]])
    k.brick(k.root,0x1a2440,[x,.012,z],[w,.02,d],0,.82).material=puddle;
  // the crown in the puddle
  const crown=group(k.root,0,.02,7,1.1/16);crown.rotation.set(-.12,0,.22);k.crown(crown,1);
  const glow=k.light(k.root,0xff3040,[0,.5,7.9],1,4);
  // title cloth strung across the street
  const cloth=group(k.root,0,7.4,-7);
  k.brick(cloth,0x8d1620,[0,.55,-.18],[8.6,1.9,.12]);k.brick(cloth,0xd8a93a,[0,1.7,-.16],[8.9,.14,.16]);k.brick(cloth,0xd8a93a,[0,-.6,-.16],[8.9,.14,.16]);
  for(const i of [-1,1]){k.brick(cloth,0x3a2a1c,[i*4.8,1.3,-.2],[1.2,.08,.08]).rotation.z=-i*.2;k.brick(cloth,0xd8a93a,[i*4,-1.1,-.16],[.3,1.2,.14]);}
  const title=k.line(cloth,['VIVA','LA','VIDA'],{font:2,fill:0xfffaf0,edge:0x3a0a10,glow:.95,gap:.5});
  title.plate.scale.setScalar(.74);
  k.stage?.fx.field(PK.DUST,420,[30,10,60],[.8,.85,1],.55,.05);
  for(let i=0;i<30;i++){const t=bar(0)+i*.4348;k.stage?.fx.burst([1.2+.5,.15,-6+i*.3+1.2],t+.1,10,PK.PUFF,{speed:.8,dir:[-.6,.3,.5],spread:.6,life:1.4,size:.22,col:[.75,.72,.7],gain:.5});}
  const view=track([
    [0,   .95,.34,8.75,  0,.36,7,   27,.03],
    [4.3, 1.7,.62,9.4,   0,.4,7,    29,.01],
    [7.2, 1.2,1.4,12.5,  .2,1.5,2,  38,0],
    [9.6, -.4,3.4,17.5,  0,4.2,-6,  44,-.012],
    [12.2,-1.3,4.6,20.5, 0,6.2,-30, 46,0],
    [13.25,.3,1.2,10.2,  0,.5,7,    36,.02],
    [13.9,.1,.5,8.0,     0,.42,7.3, 30,0],
    [14.5,.01,.43,7.55,  0,.42,7.3, 26,0]],.7);
  return {door:5,look:()=>sky,lens:view,
    play(t){
      const z=-6+(t-.8)*.3;
      k.hasBroom(true);
      k.hero('old',t,[1.2,0,z],sweep(t),.25+.1*sin(t*.7),1,'open');
      title.holders.forEach((h,i)=>pop(h,t,bar(4)+i*.4348,.3));
      cloth.rotation.x=.05*sin(t*1.3);cloth.position.y=7.4+.05*sin(t*1.7);
      glow.intensity=.6+1.2*hit(t)+5*s(13,14.4,t);
      crown.position.y=.02+.004*sin(t*2);
    }};
}
