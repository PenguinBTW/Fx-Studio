// 181.5-195.9 | "Oh-oh-oh" chant. He swims up with the lanterns; they break the surface, fill the dawn and write VIVA LA VIDA over the harbour.
import {B,Grid,POSES,PK,Kit,Columns,seaMat,seaCol,group,track,deep as sea,night,dusk,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,type Take,type V3} from './kit';
import {Swarm} from './deep';
import {mound} from './sets';

export function harbour(){
  const g=new Grid('harbour');
  // pier
  g.box(5,1,-44,10,1,-4,(x,y,z)=>(z+90)%5===0?B.dark_oak_planks:B.spruce_planks);
  for(let z=-44;z<=-4;z+=5)for(const x of [5,10]){g.box(x,-6,z,x,2,z,B.spruce_log??B.oak_log);g.set(x,3,z,B.lantern);}
  // shore and a small town in steps
  for(let x=-70;x<=70;x++)for(let z=-100;z<=-44;z++){const h=floor(1+(-44-z)*.16+1.5*sin(x*.11)+ran(x*3+z*7)*.6);g.box(x,-3,z,x,h,z,(a,y)=>y===h?(h<2?B.sand:B.grass):B.dirt);}
  for(let i=0;i<22;i++){const x=Math.round(-62+i*6+ran(i)*3),z=Math.round(-56-ran(i*3)*34),h=floor(1+(-44-z)*.16+1.5*sin(x*.11))+1,w=2+floor(ran(i*5)*2),hh=3+floor(ran(i*7)*3);
    g.box(x-w,h,z-w,x+w,h+hh,z+w,(a,y,c)=>(abs(a-x)===w&&abs(c-z)===w)?B.dark_oak_log??B.oak_log:ran(a+y*3+c*5+i)>.8?B.window_warm??B.glowstone:B.white_terracotta);
    for(let j=0;j<=w+1;j++)g.box(x-w-1+j,h+hh+1+j,z-w-1,x+w+1-j,h+hh+1+j,z+w+1,i%2?B.red_wool:B.dark_oak_planks);}
  // lighthouse
  for(let y=0;y<26;y++){const r=y<20?3:y<22?4:2;for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)if(x*x+z*z<=r*r+1)g.set(-34+x,y+2,-50+z,y>=22?B.sea_lantern:floor(y/4)%2?B.red_concrete:B.white_concrete);}
  return g;
}
export function rise(k:Kit):Take{
  k.put(harbour());
  for(let i=0;i<5;i++){const a=-1+i*.5;k.put(mound(40+floor(ran(i)*26),26+floor(ran(i+9)*20),i%2?B.snow_block:B.stone,i),k.root,sin(a)*250,-4,-230-cos(a)*40);}
  const top=new Columns(k.root,70,60,3,seaMat());top.mesh.position.set(0,0,-10);const col=seaCol(0x0a2a5a,0x2a6ab0,0xffd9a0);
  const txt=k.vox('VIVA LA VIDA',13,1,{font:0,bold:.6}),cells:V3[]=[];
  for(let x=-2;x<=txt.width+2;x++)for(let y=-3;y<=txt.height+3;y++)if(txt.grid.get(x,y,0))cells.push([x,y,0]);
  const W=txt.width||60,SC=74/W,N=max(900,cells.length),lan=new Swarm(k.root,N),flame=new Swarm(k.root,N);
  const L=Array.from({length:N},(_,i)=>{const a=ran(i*2.3)*PI*2,r=1.5+ran(i*5.1)*15,c=cells[i%max(1,cells.length)]??[0,0,0];
    return {x:cos(a)*r,z:sin(a)*r,d:-4-ran(i*7.7)*44,v:5.5+ran(i*3.9)*3,ph:ran(i)*6,tx:(c[0]-W/2)*SC+7,ty:19+c[1]*SC,tz:-60,c:[0xffb040,0xff8a3a,0xffd070,0xff6a4a][i%4],go:191.2+ran(i*8.3)*1.6};});
  const N2=44,at=Array.from({length:N2},(_,i)=>({p:[5.6+(i%4)*1.25+ran(i)*.3,2,-6-floor(i/4)*3.2-ran(i*3)*1.2] as V3,yaw:ran(i*7)*.8-.4,scale:.9+ran(i*5)*.2}));
  k.crowd(k.root,at,(t,i)=>{const p=POSES.cheer(t+i*.3),b=sin(beat(t)*PI+i%2*PI);p.body=[0,0,.1*b];p.head=[-.45,0,0];return p;});
  const held=at.map(a=>{const g=group(k.root,a.p[0]-.4,a.p[1]+2.2,a.p[2]);k.brick(g,0xffc04a,[0,0,0],[.3,.4,.3],2.6);return g;});
  const beam=group(k.root,-34,26,-50);k.brick(beam,0xfff3c0,[0,0,30],[1.2,1.2,60],1.3,.12);
  k.stage?.fx.field(PK.DUST,600,[60,50,60],[.6,.9,1],.8,.05);
  const skin=k.brick(k.root,0x7fd8ff,[0,-4.4,-10],[140,.1,120],1.4,.42),shafts=[-9,-3,4,10].map((x,i)=>k.brick(k.root,0xcfeeff,[x,-20,-2+i*2],[.9+i*.2,40,.9],1,.06));
  const SURF=186.5,ky=(t:number)=>mix(-33,-.6,clamp((t-181.5)/(SURF-181.5))**.9);
  const view=track([
    [181.4, 3,-35,8,         0,-31,0,       56,.03],
    [184.0, -5,-21,7,        0,-17,0,       54,-.03],
    [186.2, 3,-5.5,8,        0,-1.5,0,      56,.02],
    [186.62, 4,.9,9,        0,1.6,-2,      57,.01],
    [187.1, 5,1.8,10,        0,3.5,-4,      58,0],
    [189.0, -2,3,16,         2,16,-22,      60,0],
    [191.5, -6,6,22,         2,28,-55,      58,.01],
    [193.6, 3,4.8,10,        0,20,-60,      58,0],
    [195.9, 6.4,4.2,3,       1.5,22,-60,    56,0]],.9);
  const air=lerpLook(night,dusk,.22),sky={...air,fogDensity:.0016};
  let OUT=186;while(OUT<187.2&&view(OUT).p[1]<.3)OUT+=1/120;
  return {door:6,look:t=>t<OUT?sea:lerpLook({...sky,light:[7,6.4,5.6] as V3,hemi:3},sky,s(OUT,OUT+.7,t)),lens:t=>{const a=view(t);a.aperture=(a.aperture??1.3)*Math.min(1,Math.abs(t-OUT)/.6);return a;},
    play(t){
      const under=t<SURF,p=under?POSES.fly(t):POSES.cheer(t);
      if(under){p.armR=[-2.9+.5*sin(beat(t)*PI),0,.3];p.armL=[-2.9-.5*sin(beat(t)*PI),0,-.3];p.legR=[.5*sin(beat(t)*PI*2),0,0];p.legL=[-.5*sin(beat(t)*PI*2),0,0];}else p.head=[-.5,0,0];
      skin.visible=t<OUT;top.mesh.visible=t>=OUT;shafts.forEach(m=>m.visible=t<OUT);
      k.hasCrown(false);k.hasBroom(false);
      const onPier=t>189.6;
      k.hero('king',t,onPier?[7.6,2,-5.2]:[.4*sin(t),under?ky(t):-.9+.12*sin(t*3),.3*cos(t*.8)],p,onPier?PI*.92:PI*.9,onPier?1.05:1.15,'smile',onPier,.6);
      L.forEach((l,i)=>{const y0=l.d+(t-181.5)*l.v,out=y0>0,g=1.5+.5*hit(t)+.3*sin(t*5+l.ph),w=.35*sin(t*.8+l.ph);
        let x=l.x+w+(out?(y0)*.12*sin(l.ph*3):0),y=out?y0*.75:y0,z=l.z+.35*cos(t*.7+l.ph)-(out?y0*.55:0);
        const f=s(l.go,l.go+2.2,t),e=f*f*(3-2*f);x=mix(x,l.tx,e);y=mix(y,l.ty+.3*sin(t*1.3+l.ph),e);z=mix(z,l.tz,e);
        const sz=under&&!out?.34:mix(.5,SC*.92,e);
        lan.put(i,[x,y,z],[sz,sz*1.25,sz],l.c,g*(out?1:1.1));flame.put(i,[x,y-sz*.7,z],sz*.4,0xfff3c0,2.2);});
      lan.done();flame.done();
      top.set((x,z)=>.5*sin(x*.13+t*1.2)+.4*sin(z*.17-t*.9)+(t>SURF?1.4*Math.exp(-(t-SURF)*1.6)*sin(Math.hypot(x,z+10)*.7-(t-SURF)*7)*Math.exp(-Math.hypot(x,z+10)*.06):0),-3,(x,z,h)=>col(.5+h*.5,max(0,h-.55)*1.4));
      if(abs(t-SURF)<.009)k.spark([0,-.5,0],t,1.5,[.8,.95,1],130);
      held.forEach((g,i)=>{const up=max(0,t-(188+i*.07));g.position.y=at[i].p[1]+2.2+up*up*.8;g.position.x=at[i].p[0]-.4+sin(up+i)*.4;g.visible=up<9;});
      beam.rotation.y=t*.5;
    }};
}
