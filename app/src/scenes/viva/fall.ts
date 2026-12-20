// 160.2-168 | "Never an honest word / But that was when I ruled the world". The cloud floor opens; he falls through his kingdom coming apart, into the sea.
import {B,Grid,POSES,PK,Kit,group,track,heaven,dusk,deep,lerpLook,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';
import {cloud} from './peter';

function chunk(kind:number,seed:number){
  const g=new Grid('chunk'+kind+'_'+seed),st=(x:number,y:number,z:number)=>ran(x*3.1+y*7.7+z*1.3+seed)>.75?B.cracked_stone_bricks:ran(x+y*5+z*9)>.8?B.mossy_stone_bricks:B.stone_bricks;
  if(kind===0){ // tower top
    for(let y=-6;y<=5;y++)for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){const r=x*x+z*z;if(r<=10&&r>=5&&ran(x*5+y*3+z+seed)>(y<-3?.5:.08))g.set(x,y,z,y%4===1&&(x===0||z===0)?B.glass:st(x,y,z));}
    for(let i=0;i<5;i++)for(let x=-4+i;x<=4-i;x++)for(let z=-4+i;z<=4-i;z++)g.set(x,6+i,z,B.red_wool);g.box(0,11,0,0,13,0,B.oak_fence??B.oak_planks);g.set(1,13,0,B.red_wool);g.set(2,13,0,B.red_wool);
  }else if(kind===1){ // wall with battlements
    for(let x=-7;x<=7;x++)for(let y=-4;y<=3;y++)for(let z=-1;z<=1;z++)if(ran(x*7+y*3+seed)>(abs(x)>5||y<-2?.45:.04))g.set(x,y,z,st(x,y,z));
    for(let x=-7;x<=7;x+=2)g.set(x,4,-1,B.stone_bricks),g.set(x,4,1,B.stone_bricks);g.box(-2,-3,0,2,1,0,B.air);g.box(-1,-4,2,1,2,2,B.red_wool);g.set(0,0,2,B.gold_block);
  }else if(kind===2){ // floating turf island with a house
    for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){const d=x*x+z*z;if(d>27)continue;const dep=floor((27-d)/5+ran(x*3+z*7+seed)*2);g.box(x,-dep,z,x,-1,z,B.dirt);g.set(x,0,z,B.grass);if(ran(x*11+z+seed)>.8)g.set(x,1,z,B.poppy);}
    g.box(-2,1,-2,2,3,2,B.oak_planks);g.box(-1,1,-1,1,3,1,B.air);g.set(0,2,2,B.glass);for(let i=0;i<3;i++)g.box(-3+i,4+i,-3,3-i,4+i,3,B.dark_oak_planks);
  }else cloud(g,0,0,0,6+seed%3,seed);
  return g;
}
export function fall(k:Kit):Take{
  // everything streams upward past him; the world is a treadmill of his kingdom in pieces
  const bits:{n:Root,x:number,z:number,y0:number,v:number,r:V3}[]=[];
  for(let i=0;i<46;i++){const kind=i%4,a=ran(i*3.7)*PI*2,r=(kind===3?20:15)+ran(i*5.3)*(kind===3?40:26),n=k.put(chunk(kind,i%3),k.root,0,0,0,kind===3?1.4:.55+ran(i)*.5);
    bits.push({n,x:cos(a)*r,z:sin(a)*r*.8-10,y0:ran(i*9.1)*150,v:kind===3?26:30+ran(i*2.3)*14,r:kind===3?[0,0,0]:[ran(i)*1.2-.6,ran(i+3)*1.2-.6,ran(i+7)*1.2-.6]});}
  const junk:{m:Root,x:number,z:number,y0:number,v:number}[]=[];
  for(let i=0;i<70;i++){const a=ran(i*1.7)*PI*2,r=4.5+ran(i*4.1)*14,c=[0xb3161f,0xffc93c,0xf6f1e4,0x8a8f98,0x5b3e22][i%5],m=i%7===0?k.crown(k.root,1):k.brick(k.root,c,[0,0,0],i%5===0?[1.2,.8,.05]:i%5===1?[.3,.3,.3]:[.5,.5,.5],i%5===1?.8:0);
    if(i%7===0)m.scale.setScalar(.06);junk.push({m,x:cos(a)*r,z:sin(a)*r,y0:ran(i*6.3)*60,v:14+ran(i*8.1)*18});}
  // the sea below
  const sea=group(k.root,0,-400,0);k.brick(sea,0x0e4a7a,[0,0,0],[5000,1,5000],.3);
  for(let i=0;i<60;i++)k.brick(sea,0x6fc4ff,[(ran(i*3)-.5)*300,.6,(ran(i*7)-.5)*300],[10+ran(i)*30,.2,1.2],1.2);
  const isle=group(sea,46,0,-30);k.put(chunk(2,1),isle,0,6,0,3);k.put(chunk(0,1),isle,0,12,0,1.2);
  const l1=k.lyric(k.root,34,['NEVER AN','HONEST WORD'],{font:0,fill:0xffffff,edge:0x2a1404,glow:.8,depth:.5,fit:9,lead:1.45,accent:{2:0xff4a3a}});
  const l2=k.lyric(k.root,35,['BUT THAT WAS WHEN','I RULED','THE WORLD'],{font:0,fill:0xfff3cf,edge:0x10243a,glow:1,depth:.5,fit:10.5,lead:1.45,accent:{5:0xffc93c,7:0xffc93c}});
  const c34=cue(34),HON=c34[2];
  k.stage?.fx.field(PK.CLOUD,260,[50,60,50],[1,1,1],1,.5);
  const view=track([
    [160.1, 0,5,6,           0,.5,0,        54,0],
    [161.4, 4.6,1.4,6,       -1.2,1.4,0,    52,.06],
    [163.0, 3,-1.2,7,        -1,1.8,0,      52,-.05],
    [164.4, -2,4,6.5,        0,-1,0,        56,.06],
    [165.8, -1,7.5,4.5,      0,-3.5,-.5,    58,-.04],
    [167.0, .4,7,3,          0,-4.5,-.6,    60,.08],
    [168.1, .2,4,1.6,        0,-6,-.5,      64,.16]],.9);
  return {door:1,look:t=>{const L=lerpLook(lerpLook(heaven,dusk,s(160.4,165,t)*.75),deep,s(167.2,168,t)*.5);return {...L,fogDensity:(L.fogDensity??.004)*mix(1,.22,s(162.6,164.2,t))};},lens:view,
    play(t){
      const u=t-160.2,p=POSES.fall(t),tum=s(160.2,161.4,t);
      p.armR=[-2.6+.3*sin(t*9),0,.7+.2*sin(t*7)];p.armL=[-2.6+.3*sin(t*8+1),0,-.7-.2*sin(t*6)];p.legR=[.5*sin(t*6),0,.2];p.legL=[-.5*sin(t*6),0,-.2];p.head=[-.3,0,0];
      k.hasCrown(t<161.2);k.hasBroom(false);
      const hero=k.hero('king',t,[.3*sin(t*1.3),.4*sin(t*2.1),0],p,PI+.5*sin(t*.8),1.1,'surprise',false,1);
      const lost=max(0,t-161.2),cp=view(t).p;
      bits.forEach(b=>{const y=((b.y0+u*b.v)%150+150)%150-75;b.n.position.set(b.x,y,b.z);b.n.visible=Math.hypot(b.x-cp[0],y-cp[1],b.z-cp[2])>(t>165.5?20:13);b.n.rotation.set(b.r[0]*t,b.r[1]*t,b.r[2]*t);});
      junk.forEach((j,i)=>{const y=((j.y0+u*j.v)%60+60)%60-30;j.m.position.set(j.x,y,j.z);j.m.rotation.set(t*(1+i%3),t*(.7+i%4*.3),i);j.m.visible=(i>0||t>161.2)&&Math.hypot(j.x-cp[0],y-cp[1],j.z-cp[2])>3;});
      if(t>161.2){junk[0].m.position.set(.6+lost*1.6,1.6+lost*3.2,lost*.4);} // his crown leaves him upward
      sea.position.y=mix(-420,-9,s(160.2,168.2,t)**1.6);isle.rotation.y=t*.1;
      l1.node.position.set(-2.2,4.5+.3*sin(t*1.7),-4.5);l1.node.rotation.set(.1,.15,.06*sin(t*2));
      const hw=l1.words?.[2];if(hw){const f=max(0,t-HON-.5);hw.h.rotation.z=-min(1.2,f*f*5);}
      l2.node.position.set(0,-7.5+1.2*s(163.4,166.5,t),3.5);l2.node.rotation.set(-1.0,0,0);
      l1.play(t,164);l2.play(t,168.5);
    }};
}
