// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {lerpPose} from '../../engine/voxel/core/rig';
import {plant} from '../../engine/voxel/core/performance';
import {Vector3} from 'three';
import {B,Grid,POSES,PK,TAU,s,group,crane,curve,day,dark,lerpLook,beat,abs,PI,max,ran,sin,cos,gate,hit,floor,
  type Forge,type Root,type Take,type V3} from './stage';
import {wheel,steeple} from './masonry';

function block(h:number,w:number){
  const g=new Grid('hinged avenue');
  for(let y=0;y<h;y++){
    const cornice=y===0||y===h-1;
    for(let x=-w;x<=w;x++)for(let z=-w;z<=w;z++){
      const d=max(abs(x),abs(z)),b=Math.min(abs(x),abs(z));
      if(d===w&&b===w)continue;
      const stripe=(b===w-1||b===0)&&d===w;
      const pane=(b+y)%7!==0&&y%3!==0;
      g.set(x,y,z,cornice?B.deco_gold:stripe?(b===0?B.window_cool:B.cut_copper):pane?
        (ran(x*12+z*215+floor(y/3))>.42?B.window_warm:B.deco_window_lit):B.dark_iron);
    }
    if(y%9===1)for(let j=-w+1;j<w;j++)g.set(j,y,w,B.letter_gold);
  }
  return g;
}

function digits(f:Forge,root:Root){
  const segments=[block(13,4),block(10,4),block(8,4)];
  const fingers=[1.12,1.28,1.18,.92,.9].map((size,i)=>{
    const thumb=i===4;
    const base=group(root,thumb?-20:(i-1.5)*11,thumb?-4:-1,thumb?2:-13,size);
    const a=group(base),b=group(a,0,13),c=group(b,0,10);
    [a,b,c].forEach((joint,j)=>{
      f.put(segments[j],joint,-.5,0,-.5);
      for(const side of [-1,1]){
        const disk=group(joint,side*4.64,.5,0);disk.rotation.y=side*PI/2;
        f.put(hub,disk,-.11,-.11,0,.213);
      }
    });
    for(let j=0;j<4;j++)
      f.brick(c,j===1?0xffde6b:0x40304a,[0,8.5+j,0],[8-j,1,8-j],j===1?2.01:0);
    f.brick(c,0x261a3a,[1.23,13,1],[.59,5,.59]);
    f.brick(c,0xff1f2b,[1.23,15.56,1],[.89,1,.89],3.67);
    return (t:number)=>{
      const wake=s(30.83+.244*i,33.07+i*.22,t),scoop=gate(33.1,34.84,35.41,36.71,t);
      const flick=gate(36.21,37.68,37.78,38.42,t);
      base.rotation.z=thumb?1.32-.51*wake+.23*scoop:(1.5-i)*(.52-.32*wake+.05*scoop);
      base.rotation.y=thumb?-.54:0;
      a.rotation.x=-(1-wake)*1.13+.23*scoop-.083+.27*flick;
      b.rotation.x=.12+.46*scoop+.62*flick;c.rotation.x=.066+.56*scoop+.73*flick;
    };
  });
  return fingers;
}
const hub=wheel(11,4,B.gold_block,B.dark_iron,8,4);

function stacks(f:Forge,parent:Root){
  const deck=new Grid('palm square');
  for(let x=-23;x<23;x++)for(let z=-16;z<16;z++){
    if(abs(x)+abs(z)>34)continue;
    const lane=abs(x)%11===5,avenue=abs(z)%9===4;
    const top=lane||avenue?B.cut_copper:B.deepslate_tiles;
    deck.box(x,-11,z,x,-1,z,(_,y)=>y===-1?top:y===-3||y===-10?B.deco_gold:
      y%3!==0&&x%4?B.window_warm2:B.deco_stone_dark);
    if((abs(x)===6||abs(x)===16)&&z%4===0)deck.set(x,-1,z,B.sea_lantern);
  }
  f.put(deck,parent);
  f.put(block(45,11),parent,-.5,-55,-.5);
  const housings=[steeple(20,3,2),steeple(13,3,3),steeple(26,3,1)];
  for(let i=0;i<10;i++){
    const a=i*PI/5;f.put(housings[i%3],parent,13*sin(a),-33.5,8*cos(a));
  }
  const towers=Array.from({length:6},(_,i)=>steeple(43+12*i,4+i%3,i));
  for(let j=0;j<3;j++)for(let i=0;i<23;i++){
    const a=TAU*i/23+j*.42;
    const d=87+j*34+ran(i+j)*25;
    const tower=f.put(towers[(i*17+j)%6],f.root,d*sin(a),-111-23*ran(i),d*cos(a),.84+.32*ran(i+j*71));
    tower.rotation.y=-a;
  }
  for(let i=0;i<4;i++){
    const rail=group(f.root,0,-32-13*i,0);rail.rotation.y=i*.74;
    const deck=group(rail,0,0,-65);
    for(const k of [0,1,2]){
      f.brick(deck,k===0?0x332b56:0xf46742,[0,k,0],[242,.73,6-k],k===2?1.25:0);
    }
    for(let j=-3;j<=3;j++){
      f.brick(deck,0x222445,[31*j,-35,0],[3.9,70,4]);
      f.brick(deck,0xff8c39,[31*j,-4,0],[14,3,4.6]);
    }
  }
}

function concert(f:Forge,stage:Root){
  const deck=new Grid('club');
  deck.box(-10,-2,-4,9,-1,3,B.blackstone);
  deck.box(-10,-1,3,9,-1,3,(x)=>x%2?B.window_pink:B.window_cool);
  for(let j=0;j<3;j++)for(const i of [-1,1]){
    deck.box(i*4,0,-3,i*10,j,-3+j*2,B.dark_iron);
  }
  f.put(deck,stage);
  for(const sign of [-1,1]){
    for(let i=0;i<7;i++){
      f.brick(stage,0x2a2142,[sign*3.99,1.39,1.32-i*.63],[.18,2.72,.49]);
      f.brick(stage,i%2?0x18dbe6:0xff565e,[sign*3.88,1.44,1.32-i*.63],[.094,1.38+.87*sin(i*2.6),.133],1.98);
    }
    for(let i=0;i<22;i++){
      const x=sign*(.6+.45*i),y=7.41-1.88*sin(i*PI/22);
      f.brick(stage,0x2f1741,[x,y,-2.84],[.52,.066,.084]);
      if(i%2===0)f.brick(stage,i%4?0xff8327:0xffec74,[x,y-.195,-2.84],[.183,.29,.17],3.2);
    }
  }
  const cone=group(stage,0,3.23,-3.47);
  const circles=[[23,3,B.letter_gold],[20,3,B.deco_stone_dark],[17,3,B.letter_red],[14,10,B.dark_iron],[6,6,B.gold_block]];
  circles.forEach(([r,w,c],i)=>f.put(wheel(r,w,c,c,i===0?16:0),cone,-.059,-.059,i*.132,.134));
  const bars=Array.from({length:28},(_,i)=>{
    const a=group(stage,(i<14?-1:1)*(3.32+(i%14)*.39),0,-3.54);
    f.brick(a,[0xff2370,0xff9e24,0x29e4ff][i%3],[0,.5,0],[.28,.99,.28],2.53);
    return a;
  });
  f.crowd(stage,Array.from({length:36},(_,i)=>{
    const j=i%6,sign=i%2?1:-1;
    return {p:[(4.5+floor(i/6))*sign,3,1.45-.67*j] as V3,yaw:-sign*.46,scale:.83};
  }));
  return (t:number)=>{
    cone.scale.setScalar(1+.105*hit(t));cone.rotation.z=t*1.32;
    bars.forEach((a,i)=>a.scale.y=1.96+hit(t)*3.04+1.16*sin(12.25*t+i*.82)+.56*cos(23*t+i*5.12));
  };
}

// Tail of the runner's jacket: the two pennants trace his route against
// the window grid, then blow downwards when the palm throws him back.
function pennants(f:Forge){
  const rig=group(f.root);
  const prev=new Vector3(),point=new Vector3(),dir=new Vector3(),axis=new Vector3(0,0,1);
  const tails=[-1,1].map(side=>({
    side,links:Array.from({length:23},(_,i)=>f.brick(rig,i===18||i===20?0xffbf29:0xff2112,[0,0,0],[.38,.082,1],i===18?2.23:1.25))
  }));
  return (t:number,x:number,y:number,z:number,k:number)=>{
    const fall=gate(32.12,33.85,34.59,35.02,t);
    const shoot=gate(37.61,38.17,38.56,39.24,t);
    const extent=fall+shoot;
    rig.visible=extent>.001;
    if(!rig.visible)return;
    rig.position.set(x,y+1.39*k,z-.26*k);rig.scale.setScalar(k);
    for(const {side,links} of tails){
      prev.set(side*.145,0,0);
      links.forEach((link,i)=>{
        const u=(i+1)/links.length;
        point.set(side*(.145+u*(.64+.14*sin(9*t)))+u*.43*sin(12*t-5*u),
          (fall-shoot)*u*3.4+.082*sin(12*t-11*u)*extent,
          -u*extent*(2.95+.45*sin(5*t+i*.2)));
        dir.subVectors(point,prev);
        link.position.lerpVectors(prev,point,.5);
        link.scale.set((.26-.11*u)*extent,.06*extent,dir.length()+.035);
        link.quaternion.setFromUnitVectors(axis,dir.normalize());prev.copy(point);
      });
    }
  };
}

export function hand(f:Forge):Take{
  const palm=group(f.root),stage=group(f.root);
  stacks(f,palm);
  const fingers=digits(f,palm),show=concert(f,stage),trace=pennants(f);
  const ride=curve([[24.57,13],[27.4,13],[30.27,15],[32.38,20],[33.56,22],[34.25,16],[34.94,0],[35.78,0],
    [37.53,0],[37.92,2],[38.61,21],[39.52,74]]);
  const lift=curve([[24.57,0,-.15],[31.41,0,0],[33.03,1.31,.67],[34.6,4.71,3.06],[35.4,5,3.52],[37.5,5,3.52],[38.6,6,2.72]]);
  const lens=crane([
    [24.57,0,16.22,-3,6.84,.02,0,58,.52],[25.61,0,15.27,0,8.75,.02,.038,47,.012],
    [26.52,0,14.56,0,5.69,-.28,.037,51,-.072],[27.34,0,14.5,0,4.11,-.08,-.057,54,.084],
    [28.56,0,14.78,0,6.41,.36,.013,53,.023],[29.66,0,15.73,0,11.4,.37,.13,54,-.15],
    [30.97,0,12.4,-2,43,.23,.27,55,-.104],[32,0,9,-4,69,-.086,.26,53,.077],
    [32.86,0,10,-3,72,-.24,.23,53,.02],[33.37,1.8,18,1,47,-.295,.28,54,-.057],
    [33.88,3.1,24.1,2,21,-.21,.38,53,-.092],[34.25,4,18.83,2.7,16,.06,.59,54,-.127],
    [34.66,4.8,7.62,3.35,12,.29,.36,54,-.058],[35.05,5,1.72,3.5,7.21,.34,.085,52,.035],
    [35.8,5,1.37,3.52,4.56,.14,.026,48,.034],[36.45,5,1.35,3.52,4.1,-.023,-.11,48,-.02],
    [37.56,5,1.5,3.52,7.95,-.26,-.136,56,-.124],[38.12,5,6.94,3.4,8.52,-.29,.23,56,-.06],
    [38.73,5.9,27.51,2.9,9.79,-.07,.88,64,.09],[39.52,6,74.8,2.8,5.97,.032,1.23,60,.51]]);
  f.stage?.fx.field(PK.FIREFLY,2300,[152,123,152],[1,.43,.152],2.66,.15);
  for(let i=0;i<7;i++)f.spark([i%2?4:-4,14,-.75],25.92+.444*i,1.38,i%2?[1,.25,.12]:[.2,.87,1],96);
  f.spark([5,.15,3.54],34.93,2.52);
  for(const side of [-1,1])f.spark([5+1.1*side,.15,3.54],37.71,2.1,[.21,.73,1],61);
  const shock=f.put(wheel(28,2,B.letter_gold,B.letter_gold),palm,5,.12,3.54);
  shock.rotation.x=PI/2;
  const traffic=Array.from({length:19},(_,i)=>{
    const a=group(f.root);
    f.brick(a,0x323d69,[0,0,0],[6.7,1.18,1.32]);
    for(let j=-3;j<=3;j++)f.brick(a,i%2?0x2cd8ff:0xffae58,[j,.22,.67],[.82,.51,.07],2.3);
    f.brick(a,0xff3b12,[3.3,0,0],[.58,.78,1.48],1.6);return a;
  });
  const night={...dark,fogDensity:.0051,stars:1.3,hemi:1.65,light:[2.36,1.84,2.7] as V3};
  return {lens,look:t=>lerpLook(night,day,s(38.23,39.55,t)*.64),play(t){
    const [y]=ride(t),[x,z]=lift(t);
    const slide=s(33.14,34.32,t);
    stage.position.set(0,y*(1-slide)+slide*6-6*s(32.03,33.82,t),-13*slide);
    stage.rotation.x=-slide*1.42;stage.scale.setScalar(1-slide*.98);
    stage.visible=slide<1;show(t);
    traffic.forEach((a,i)=>{
      const u=i*1.967+t*.24;
      a.position.set(84*cos(u),-12+sin(i*34)*35,-84+47*sin(u));a.rotation.y=u-PI/2;
    });
    fingers.forEach(fn=>fn(t));
    const jump=s(32.22,33.93,t),squash=gate(34.9,35.03,35.17,35.66,t)+gate(36.58,37.39,37.57,37.91,t);
    const raised=gate(25.83,26.89,27.37,27.98,t);
    let pose=lerpPose(POSES.dance(beat(t)*.5),POSES.cheer(t),raised);
    pose=lerpPose(pose,POSES.fall(t),jump);
    pose=lerpPose(pose,POSES.lookUp(t),s(34.7,35.57,t));
    pose=lerpPose(pose,POSES.land(.87),squash);
    pose=lerpPose(pose,POSES.fly(t),s(37.72,38.34,t));
    if(t>37.5&&t<37.94)pose=lerpPose(plant({...pose}),pose,s(37.7,37.94,t));
    const k=1+1.67*gate(29.8,32.7,34.37,34.94,t)+.54*gate(37.63,38.33,38.67,39.48,t);
    trace(t,x,y,z,k);
    f.actor(t,[x,y,z],pose,.16*sin(5*t)+TAU*s(33.6,34.61,t),k,t>32.6&&t<35.37?'surprise':'smile',t<32.09||(t>=34.94&&t<37.60));
    f.timer(t,x-1.42*k,y+1.38*k,z-.23,k);
    const r=s(34.93,35.52,t);
    shock.scale.set(r*.65,r*.65,.024);shock.visible=r>0&&r<1;
  }};
}
