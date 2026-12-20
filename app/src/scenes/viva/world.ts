// 93.9-98.7 | "And that was when I ruled the world". Pull back: the kingdom is a little globe and he sits on top of it.
import {B,Grid,POSES,PK,Kit,group,track,night,dusk,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';
import {castle} from './sets';

export function globe(R=22,seed=2){
  const g=new Grid('globe'+R+seed);
  const n3=(x:number,y:number,z:number)=>sin(x*.21+seed)*cos(z*.19-seed)+.7*sin(y*.23+x*.11)+.5*cos(z*.37+y*.29+x*.05);
  for(let x=-R-3;x<=R+3;x++)for(let y=-R-3;y<=R+3;y++)for(let z=-R-3;z<=R+3;z++){
    const d=Math.sqrt(x*x+y*y+z*z),n=n3(x,y,z),land=n>-.15,rr=R+(land?(n>.9?2:n>.45?1:0):0);
    if(d>rr+.5||d<R-2.5)continue;
    const top=d>rr-.6,lat=abs(y)/R;
    g.set(x,y,z,!land?(top&&ran(x*3+y*5+z*7)>.93?B.sea_lantern:B.blue_concrete)
      :lat>.86?B.snow_block:!top?B.dirt:n>.9?B.stone:n<-.02?B.sand:ran(x*3+z*7+y)>.82?B.moss_block:B.grass);
  }
  return g;
}
export function world(k:Kit):Take{
  const spin=group(k.root),R=22;
  k.put(globe(R),spin);
  // tiny kingdom scattered over the upper hemisphere: towers, houses, lights; all tangent to the sphere
  const N=70;
  for(let i=0;i<N;i++){
    const u=.12+ran(i*3.7)*1.25,a=ran(i*9.1)*PI*2,h=group(spin);h.rotation.set(0,a,0);const tip=group(h);tip.rotation.z=u;const p=group(tip,0,R+.6,0);
    const kind=i%5,ht=kind===0?4+ran(i)*4:1.2+ran(i)*1.4;
    if(kind===0){k.brick(p,0xcfc8b8,[0,ht/2,0],[1.3,ht,1.3]);k.brick(p,0xb3161f,[0,ht+.5,0],[1.7,1,1.7]);k.brick(p,0xffc93c,[0,ht+1.3,0],[.3,.8,.3],1);k.brick(p,0xffd27a,[0,ht*.6,.66],[.3,.5,.06],2.4);}
    else if(kind<4){k.brick(p,[0xe9dcc0,0xd9c7a0,0xc9b08a][kind-1],[0,ht/2,0],[1.8,ht,1.5]);k.brick(p,[0x7a3a22,0x3a4a6a,0x8a2a22][kind-1],[0,ht+.35,0],[2.1,.7,1.8]);k.brick(p,0xffd27a,[.4,ht*.5,.76],[.3,.4,.06],2.4);}
    else{k.brick(p,0x5b3e22,[0,.6,0],[.3,1.2,.3]);k.brick(p,0x3f8f3a,[0,1.8,0],[1.5,1.6,1.5]);}
  }
  const top=group(k.root,0,R+1,0);
  k.put(castle(5),top,0,0,0,.12);
  k.brick(top,0xffc93c,[0,3.4,0],[2.2,.4,2.2],.5);k.brick(top,0xb3161f,[0,3.9,-.9],[2.2,2.6,.4]);k.brick(top,0xffc93c,[0,5.3,-.9],[2.6,.3,.6],.6);
  // orbiting ring of gold letters
  const ring=group(k.root,0,-2,0);
  const words=['AND','THAT','WAS','WHEN','I','RULED','THE','WORLD'],c=cue(19),RR=R+14;
  const made=words.map((w,i)=>{const m=k.word(w,{font:0,fill:i===5||i===7?0xffd35a:0xfff3cf,edge:0x3a1c04,glow:1.1,depth:.4});const h=group(ring);h.add(m.body);return {h,w:m.width};});
  const SC=4.6,row=(i:number)=>i<4?0:1,ang:number[]=[],span=[0,0];
  for(const r of [0,1]){let acc=0;made.forEach((m,i)=>{if(row(i)!==r)return;ang[i]=(acc+m.w/2)*SC/RR;acc+=m.w+.8;});span[r]=(acc-.8)*SC/RR;}
  // moons and a field of stars made of bricks
  for(let i=0;i<160;i++){const a=ran(i*1.3)*PI*2,e=(ran(i*2.9)-.3)*1.6,r=240+ran(i*4.1)*90;k.brick(k.root,0xffffff,[cos(a)*cos(e)*r,sin(e)*r,sin(a)*cos(e)*r],[.7,.7,.7],3);}
  const moon=group(k.root,-70,48,-120);k.brick(moon,0xf2ead6,[0,0,0],[16,16,16],.8);k.brick(moon,0xcfc6b0,[3,2,8.1],[5,5,.2],.6);k.brick(moon,0xcfc6b0,[-4,-3,8.1],[3,3,.2],.6);
  k.light(k.root,0xffd9a0,[0,R+9,8],60,40);
  const view=track([
    [93.8, .8,R+5.2,5,      0,R+5,0,       40,0],
    [94.6, 1.5,R+7,11,      0,R+4.4,0,     44,0],
    [95.6, 10,28,80,        0,5,0,         46,.02],
    [96.8, 12,18,98,        0,2,0,         44,0],
    [98.8, 8,12,108,        0,1,0,         42,-.02]],.8);
  const sky={...lerpLook(night,dusk,.2),fogDensity:.0009};
  return {door:0,look:()=>sky,lens:view,
    play(t){
      spin.rotation.y=(t-93)*.16;ring.rotation.y=.14+.05*sin(t*.7);
      made.forEach((m,i)=>{const a=ang[i]-span[row(i)]/2,v=s(c[i]-.08,c[i]+.14,t);m.h.position.set(sin(a)*RR,row(i)?-5.5:2.5,cos(a)*RR);m.h.rotation.y=a;m.h.scale.setScalar(SC*v*(1+.12*hit(t)*(i===7?1:0)));});
      const p=POSES.sit(t);p.armR=[-2.5*s(96.6,97.3,t),0,.3];p.head=[-.2,0,0];
      k.hasCrown(true);k.hasBroom(false);
      k.hero('king',t,[0,R+4.6,-.1],p,0,1.6,'smile',false,.4);
    }};
}
