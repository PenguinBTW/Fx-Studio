// 13.8-20.7 | "I used to rule the world / Seas would rise when I gave the word". Palace balcony over the sea.
import {B,Grid,POSES,PK,Kit,Columns,seaMat,seaCol,group,track,noon,golden,lerpLook,bar,beat,hit,sin,cos,s,mix,clamp,max,min,abs,hypot,exp,floor,ran,PI,cue,type Take,type Pose} from './kit';
import {castle,mound,roundTower} from './sets';

export function rule(k:Kit):Take{
  const g=new Grid('balcony');
  const stone=(x:number,y:number,z:number)=>ran(x*3.3+y*5.1+z*7.7)>.8?B.smooth_quartz:ran(x+z*3)>.9?B.calcite:B.quartz_block;
  // semicircular balcony floor with a red carpet, balustrade, pillars and lion braziers
  for(let x=-13;x<=13;x++)for(let z=-10;z<=14;z++){
    const r=hypot(x,z+0)/13;if(z<0&&r>1)continue;
    g.box(x,-3,z,x,-1,z,stone);
    g.set(x,-1,z,abs(x)<=1?B.red_wool:abs(x)===2?B.gold_block:(x+z)%2?B.polished_diorite:B.quartz_block);
    if(z<0&&r>.9&&abs(x)>2){g.set(x,0,z,B.quartz_pillar);if((x+z)%4===0){g.set(x,1,z,B.quartz_pillar);g.set(x,2,z,B.gold_block);}}
    else if(z<0&&r>.9)g.set(x,0,z,B.quartz_slab??B.quartz_block);
  }
  for(const x of [-12,12])for(let z=2;z<=14;z+=4){g.box(x,0,z,x,13,z,B.quartz_pillar);g.box(x-1,14,z-1,x+1,14,z+1,B.chiseled_quartz_block??B.quartz_block);
    for(let y=9;y>=4;y--)g.set(x-Math.sign(x),y,z,y===9?B.gold_block:B.red_wool);}
  g.box(-13,15,1,13,16,14,stone);
  for(const x of [-7,7]){g.set(x,0,-4,B.polished_blackstone);g.set(x,1,-4,B.campfire??B.magma_block);}
  k.put(g);
  // far world: islands with towers, the palace wings
  for(let i=0;i<7;i++){const a=-1.1+i*.37,d=150+ran(i)*90,isle=group(k.root,sin(a)*d,-20,-cos(a)*d-20);
    k.put(mound(18+floor(ran(i+3)*14),14+floor(ran(i+5)*10),B.grass,i+1),isle,0,12,0);
    const tw=new Grid('tw'+i);roundTower(tw,0,0,0,3,12+floor(ran(i)*10),{style:'castle',seed:i,roofH:8});k.put(tw,isle,0,10,0);}
  for(const sx of [-1,1])k.put(castle(5+sx),k.root,sx*62,-18,34,1.2);
  // the sea
  const sea=new Columns(k.root,64,56,3,seaMat());sea.mesh.position.set(0,0,-96);
  const col=seaCol();
  const l1=k.lyric(k.root,0,['I USED TO','RULE THE WORLD'],{font:0,fill:0xffe9a8,edge:0x7a4a08,glow:.5,fit:15,accent:{3:0xffffff}});
  l1.node.position.set(0,3.4,-13);
  const l2=k.lyric(k.root,1,['SEAS WOULD RISE','WHEN I GAVE THE WORD'],{font:3,fill:0xffffff,edge:0x05235c,glow:.9,depth:.5,fit:34,accent:{2:0x8ff0ff}});
  l2.node.position.set(0,8.5,-22);
  const c1=cue(1),rise=c1[2];let foam=0;
  const view=track([
    [13.6, .5,1.5,1.6,    0,2.5,-8,   44,0],
    [15.6, 1.4,2.0,2.6,   0,3.4,-13,  48,0],
    [17.3, 2.4,2.3,4.2,   0,4.4,-14,  52,.01],
    [18.5, 1.6,2.6,7.5,   0,8.5,-26,  58,0],
    [19.8, 0,2.8,10.5,    0,12,-30,   62,0],
    [20.9, 0,3.4,9,       0,15,-20,   64,0]],.8);
  return {door:5,look:t=>lerpLook(noon,golden,.35),lens:view,
    play(t){
      const up=s(rise-.9,rise+.5,t),crash=s(20.1,20.8,t);
      const p=POSES.stand(t);p.armR=[-.2-2.6*up,0,.25*up];p.armL=[-.1-.5*up,0,.12+.3*up];p.head=[-.12-.3*up,0,0];p.body=[-.08*up,0,0];
      k.hasCrown(true);k.hasBroom(false);
      k.hero('king',t,[0,0,-3.2],p,PI,1,'open',true,.35+.5*up);
      sea.set((x,z)=>{
        const wz=z-96,swell=1.1*sin(x*.09+t*1.3)+.8*sin(wz*.11-t*1.7+x*.03);
        const wall=up*exp(-(((wz+52-up*18-crash*34)/(11+8*up))**2))*(30+4*sin(x*.2+t*3));
        foam=wall>3?s(.72,.98,wall/(30*up+.01))+.25*s(.3,.7,ran(x*7.1+floor(wz/3)*3.3+floor(t*5))):.5*s(1.2,1.9,swell);
        return -15+swell+wall+hit(t)*.5*up;
      },-40,(x,z,h)=>col((h+17)/24+.25*ran(x*1.7+z*.9),foam));
      l1.play(t,17.95);l2.play(t,22);
      l2.node.position.y=7.4+1.6*up;l2.node.position.z=-20+crash*12;
      if(t>rise&&t<20.6&&(t*60|0)%3===0)k.stage?.fx.burst([(ran(t)-.5)*50,2+up*14,-34],t,26,PK.BIT,{speed:5,dir:[0,1,.5],spread:.9,life:1,size:.3,col:[.8,.95,1],gain:1.2});
    }};
}
