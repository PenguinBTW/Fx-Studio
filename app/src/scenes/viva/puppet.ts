// 131.1-139.8 | "Just a puppet on a lonely string / Oh, who would ever want to be king?"
import {B,Grid,POSES,PK,Kit,group,track,candle,beat,hit,sin,cos,s,mix,clamp,abs,floor,ran,max,min,PI,cue,type Take,type V3,type Root} from './kit';

export function theatre(){
  const g=new Grid('theatre'),W=13,D=9,H=15;
  g.box(-W-6,-1,-D,W+6,-1,4,(x,y,z)=>(x+60)%4===0?B.dark_oak_planks:B.spruce_planks);
  g.box(-W-6,-4,5,W+6,-2,16,B.polished_blackstone);g.box(-W-6,-2,4,W+6,-2,4,B.gold_block);
  for(let x=-W-6;x<=W+6;x++)for(let y=-1;y<=H+4;y++){const arch=abs(x)<=W&&y<=H-max(0,abs(x)-W+3);if(!arch)g.set(x,y,4,(abs(x)===W+1||y===H+1)?B.gold_block:(x+y)%7===0?B.gold_block:B.red_nether_bricks??B.nether_bricks);}
  // painted backdrop: sky, sun, hills, a flat castle
  for(let x=-W-2;x<=W+2;x++)for(let y=0;y<=H+2;y++){const hill=4+floor(2.2*sin(x*.3)+1.2*sin(x*.11+2)),sun=(x-6)*(x-6)+(y-11)*(y-11),cas=abs(x+5)<=3&&y<hill+6-(abs(x+5)===2?2:0)+(abs(x+5)===3?1:0);
    g.set(x,y,-D,cas?B.stone_bricks:y<hill?(y<hill-1?B.green_terracotta:B.lime_terracotta):sun<9?B.yellow_concrete:sun<16?B.orange_concrete:y>10?B.light_blue_concrete:B.light_blue_terracotta??B.light_blue_concrete);}
  for(let x=-W;x<=W;x+=2)g.set(x,-1,3,B.sea_lantern);
  return g;
}
export function puppet(k:Kit):Take{
  k.put(theatre());
  // curtains: folded red drapes that sway
  const drapes=[-1,1].map(sx=>{const c=group(k.root,sx*13.5,16,2.6);for(let i=0;i<7;i++)k.brick(c,i%2?0x8a0c16:0xb3161f,[-sx*i*.9,-8.5,i%2?.25:0],[.95,17,.5]);k.brick(c,0xffc93c,[-sx*3,-16.6,.3],[7,.5,.6],.3);return c;});
  const top=group(k.root,0,15.6,2.8);for(let i=-15;i<=15;i++)k.brick(top,i%2?0x8a0c16:0xb3161f,[i*.9,-.4-.5*abs(sin(i*.6)),i%2?.2:0],[.95,2.4+abs(sin(i*.6)),.5]);
  // the giant hand and its control bar
  const hand=group(k.root,0,11.6,-2),skin=0xf2b98a;
  k.brick(hand,skin,[0,2.4,0],[4.2,1.6,4.6]);k.brick(hand,0xb3161f,[0,4.6,0],[4.6,3,5]);k.brick(hand,0xffc93c,[0,3.3,0],[4.8,.4,5.2],.4);
  for(let i=0;i<4;i++){const f=group(hand,-1.6+i*1.06,1.9,2.2);f.rotation.x=.5;k.brick(f,skin,[0,-.9,0],[.9,2,1]);}
  const th=group(hand,-2.5,2,.6);th.rotation.z=-.5;k.brick(th,skin,[0,-.8,0],[.9,1.8,1]);
  k.brick(hand,0x5b3e22,[0,.4,0],[7,.3,.4]);k.brick(hand,0x5b3e22,[0,.4,0],[.4,.3,5]);
  // the audience that used to cheer him, now laughing in the stalls
  const seats:{p:V3,yaw:number,scale:number}[]=[];for(let r=0;r<3;r++)for(let i=-7;i<=7;i++)if(abs(i)>1-r&&ran(i*3.3+r*7)>.2)seats.push({p:[i*1.5+(r%2)*.7,-1-r*.2,7.4+r*1.6],yaw:PI,scale:.95+.15*ran(i+r*5)});
  k.crowd(k.root,seats,(t,i)=>{const m=i%3,p=m===0?POSES.cheer(t*1.1+i,.7):m===1?POSES.wave(t+i):POSES.stand(t+i);p.body=[0,0,.07*sin(beat(t)*PI+i)];p.head=[-.3,.2*sin(t*.7+i),0];return p;});
  const ropes=[0,1,2].map(()=>k.rope(k.root,0xcfc6b0,.03,0));
  const fallen=group(k.root);const cr=k.crown(fallen,1);cr.scale.setScalar(.085*1.8);
  const l1=k.lyric(k.root,26,['JUST A PUPPET','ON A LONELY STRING'],{font:0,fill:0xfff3cf,edge:0x2a0c04,glow:1.1,depth:.25,fit:11,lead:1.5,accent:{2:0xffd35a,5:0xff5a4a}});l1.node.position.set(-5.6,8.4,-5);l1.node.rotation.y=.25;
  const l2=k.lyric(k.root,27,['OH WHO WOULD EVER','WANT TO BE KING?'],{font:0,fill:0xfff3cf,edge:0x2a0c04,glow:1.1,depth:.25,fit:11,lead:1.5,accent:{7:0xffd35a}});l2.node.position.set(2.0,8.2,-5);l2.node.rotation.y=-.25;
  const cards=[l1,l2].map(l=>[-1,1].map(sx=>{const r=k.brick(l.node,0xf6efd8,[sx*l.width*.42/l.node.scale.x,6,0],[.06,10,.06],.4);return r;}));
  const spot=k.light(k.root,0xfff0d0,[0,9,3],120,22);k.light(k.root,0xff6a4a,[-9,4,0],30,16);k.light(k.root,0x6a8aff,[9,4,0],30,16);
  k.stage?.fx.field(PK.DUST,300,[24,14,10],[1,.9,.7],.9,.05);
  const c26=cue(26),c27=cue(27),CUT1=c26[5]-.05,SLIP=c27[7]-.1,DROP=138.75;
  const view=track([
    [131.0, 0,1.7,16.5,     0,5.6,-2,      56,0],
    [132.6, -3.4,1.5,14,    0,5.8,-2,      52,.02],
    [134.0, 1.2,2.4,9.4,    0,5.4,-2,      48,-.015],
    [135.8, 3.4,3.4,7.4,    .6,5.4,-2,     46,0],
    [137.6, 0,3.6,7.4,      0,5,-2,        46,.01],
    [138.75, 0,3.6,8.2,     0,5.2,-2,      50,0],
    [139.3, 0,2.6,6.4,      0,2.2,-1.6,    42,0],
    [139.9, .3,1.3,2.2,     .2,.5,-.4,     36,0]],.8);
  return {door:2,look:()=>candle,lens:view,
    play(t){
      const one=s(CUT1,CUT1+.25,t),drop=s(DROP,DROP+.3,t),b=beat(t),snap=(x:number)=>{const f=x-floor(x);return floor(x)+f*f*(3-2*f);},ph=snap(b)*PI;
      const p=POSES.stand(t);
      p.armR=[0,0,mix(2.75+.2*sin(ph),2.9,one)*(1-drop)+.2*drop];p.armL=[0,0,mix(-(2.75-.2*sin(ph)),-.15,one)];
      p.legR=[mix(.7*max(0,sin(ph)),.25*sin(t*2.2),one),0,.1];p.legL=[mix(.7*max(0,-sin(ph)),-.2*sin(t*2.2+1),one),0,-.1];
      p.head=[mix(-.15,.5,one),0,mix(.22*sin(ph),-.3,one)];p.body=[0,mix(.25*sin(ph*.5),0,one),mix(.1*sin(ph),-.38+.12*sin(t*2.2),one)*(1-drop)];
      if(drop>.5){const q=POSES.kneel(t);Object.assign(p,q);p.head=[.55,0,0];p.armR=[-.3,0,.2];p.armL=[-.3,0,-.2];}
      const lift=mix(2.3+.22*abs(sin(ph)),2.0+.1*sin(t*2.2),one),y=mix(lift,0,drop*drop),x=mix(0,.5*sin(t*2.2)*.6,one)*(1-drop);
      k.hasCrown(t<SLIP);k.hasBroom(false);
      k.hero('king',t,[x,y,-2],p,0,1.8,one>.5?'surprise':'smile',drop>.5,.3);
      hand.position.set(.25*sin(t*.9),11.6+.2*sin(ph),-2);hand.rotation.z=mix(.1*sin(ph),-.12,one);
      const hp=hand.position,bar=(dx:number):V3=>[hp.x+dx,hp.y+.3,hp.z];
      ropes[0](bar(-3),k.at('king','armR'),drop<.2);ropes[1](bar(3),k.at('king','armL'),one<.3);ropes[2](bar(0),k.at('king','head',[0,8,0]),one<.3);
      const hd=k.at('king','head',[0,8,0]),f=max(0,t-SLIP);fallen.visible=t>=SLIP;
      const fy=max(0,hd[1]-7.5*f*f),land=fy<=0?1:0;fallen.position.set(mix(hd[0],.2,min(1,f*1.6))+ (land?.0:0),t<SLIP?hd[1]:fy,mix(-2,-.4,min(1,f*1.4)));fallen.rotation.set(land?0:f*5,f*2,land?0:f*3);
      drapes.forEach((c,i)=>c.rotation.z=(i?-1:1)*.02*sin(t*1.1+i));
      spot.intensity=120+50*hit(t);
      l1.play(t,136.2);l2.play(t,140);l1.node.position.y=8.4+.12*sin(t*1.3);l2.node.position.y=8.2+.12*sin(t*1.3+2);
    }};
}
