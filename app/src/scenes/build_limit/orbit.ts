// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {lerpPose} from '../../engine/voxel/core/rig';
import {plant} from '../../engine/voxel/core/performance';
import {B,Grid,Forge,group,ran,round,cos,sin,PI,TAU,PK,s,gate,day,dark,lerpLook,
  crane,hit,beat,POSES,type Take,type V3} from './stage';
import {keep,steeple,wheel,village} from './masonry';

function spindles(f:Forge){
  const axle=group(f.root);
  const skyline=[steeple(47,5,0),steeple(62,6,1),steeple(32,4,2),steeple(52,4,3)];
  const rims=[wheel(57,3,B.dark_prismarine,B.window_cool,32),wheel(46,2,B.letter_red,B.deco_gold,20)];
  const rolls=Array.from({length:6},(_,i)=>{
    const a=group(axle,0,0,16-i*33);
    const ring=group(a);
    f.put(rims[i%2],ring,-.5,-.5,0,i%2?1.27:1);
    for(let j=0;j<16;j++){
      const tooth=group(a);
      tooth.rotation.z=TAU*j/16+i*.892;
      const tower=f.put(skyline[(j+i)%4],tooth,0,-65,0,.46+ran(i*17+j)*.172);
      tower.rotation.y=PI*.25;
      f.brick(tooth,0x11dfed,[0,-56,5.52],[.76,.7,31],1.9);
      f.brick(tooth,0xfa353f,[1.67,-56,5.52],[.49,.47,31],2.55);
    }
    return {a,ring};
  });
  return (t:number)=>{
    axle.position.z=5+18*(t-51)+157*s(55.41,56.61,t);
    axle.visible=t<56.62;
    rolls.forEach(({a,ring},i)=>{
      a.rotation.z=.26*i+(i%2?1:-1)*(.49*(t-51)+.31*sin(t*1.39));
      ring.rotation.z=t*.48;
    });
  };
}

function bridges(f:Forge){
  const build=group(f.root);
  const rampart=new Grid('flying buttress');
  for(let x=-24;x<=24;x++){
    const h=round(15*Math.sqrt(1-(x/24)**2));
    rampart.box(x,h,-2,x,18,2,B.stone_bricks);
    rampart.box(x,18,-3,x,19,3,B.calcite);
    rampart.set(x,h,3,B.deco_gold);
    if(x%4===0)rampart.box(x,20,-2,x,21,2,B.smooth_stone);
    if(x%8===0)rampart.set(x,22,2,B.lantern);
  }
  const castle=new Grid('inverted keep');
  keep(castle,0,0,0,37,7,B.blue_wool);
  for(const j of [-1,1])for(const k of [-1,1])keep(castle,j*9,0,k*9,24,4,B.dark_prismarine);
  const fleet=[village(3),village(4)];
  const cogs=Array.from({length:5},(_,i)=>{
    const gear=group(build,0,0,0,1+i*.14);
    for(let j=0;j<8;j++){
      const h=group(gear),d=63;
      h.rotation.y=j*PI/4;
      const turret=group(h,0,0,-d);
      if(i%2===0)turret.rotation.z=PI;
      f.put(castle,turret);
      const bridge=group(h,22,0,-54.5);bridge.rotation.y=-.393;
      f.put(rampart,bridge);
      f.put(fleet[j%2],h,16,18,-108,1.47);
      for(const n of [-1,1]){
        const p=group(h,n*13,0,-d);
        for(let k=0;k<5;k++){
          const a=f.brick(p,k%2?0x41edff:0x1198e9,[k*.8-2,0,0],[.84,92+ran(j*31+k)*44,1.2],1.36);
          a.rotation.z=.002*sin(k);
        }
      }
    }
    return gear;
  });
  return (t:number)=>{
    const k=s(54.83,56.69,t);
    build.visible=k>0;
    cogs.forEach((a,i)=>{
      a.position.y=34+i*112-91*(t-56.4)+220*(1-k);
      a.rotation.y=(i%2?1:-1)*(t*.41+i*.63);
      a.scale.setScalar(1+i*.15+(1-k)*5);
    });
  };
}

// Echo the broken rampart in a spiral of treads behind the rider's jump.
function stairwell(f:Forge){
  const stone=new Grid('spiral tread');
  stone.box(-1,-1,-1,0,-1,0,B.dark_prismarine);
  stone.box(-1,0,-1,0,0,0,B.calcite);
  stone.box(-1,0,1,0,0,1,B.gold_block);
  stone.set(0,-1,1,B.sea_lantern);
  const pieces=Array.from({length:46},()=>{
    const step=group(f.root);
    f.put(stone,step,0,-.5,0,.5);
    return step;
  });
  return (t:number)=>{
    for(const [i,step] of pieces.entries()){
      const d=t-60.15-i*.071;
      step.visible=d>-.7&&d<2.16;
      if(!step.visible)continue;
      const u=s(-.7,.05,d),angle=i*.44+(1-u)*2.4;
      const r=4.43+7*(1-u);
      step.position.set(r*cos(angle),-2.1-14*d-6*(1-u),r*sin(angle)-6.7);
      step.rotation.set((1-u)*PI,-angle+.31,(1-u)*PI*.5);
      step.scale.setScalar((.93+.51*hit(t))*(1-s(1.68,2.16,d))*s(-.7,-.29,d));
    }
  };
}

export function orbit(f:Forge):Take{
  const fly=spindles(f),through=bridges(f),climb=stairwell(f);
  const cube=new Grid('flying starter');cube.set(0,0,0,B.grass);
  const board=group(f.root);f.put(cube,board,-1.41,-2.82,-1.41,2.82);
  const core=group(f.root);
  const dragon=wheel(24,3,B.gold_block,B.letter_gold,16);
  f.put(dragon,core,-.5,-.5);
  const wakes=Array.from({length:54},(_,i)=>{
    const a=group(f.root),g=group(a),n=ran(i*37+11);
    a.rotation.z=TAU*n;
    f.brick(g,i%3?0x53e5fa:0xffb83c,[0,7+n*13,0],[.034,.074,1+5*ran(i)],2.4);
    return g;
  });
  const lift=Array.from({length:43},()=>{
    const a=group(f.root);
    f.put(cube,a,-.5,-1,-.5);return a;
  });
  const moon=group(f.root);
  const skin=new Grid('sky barrier');
  for(let x=-25;x<=25;x++)for(let z=-25;z<=25;z++)
    skin.set(x,0,z,(x+z)%4===0?B.light_blue_wool:B.light_blue_concrete);
  f.put(skin,moon,-4,0,-4,8);
  const lens=crane([
    [50.76,0,1,0,12,.13,.21,69,-1.69],[51.71,0,2,0,7.1,.03,.139,59,-.18],
    [52.71,0,1.35,0,5.36,-.081,-.112,51,.062],[53.41,0,1.1,0,10,.31,.12,62,.35],
    [54.42,0,1.33,0,7.58,.02,.09,52,.042],[55.61,0,1.3,0,7.08,-.14,-.02,54,-.04],
    [56.52,0,.86,0,18,-.38,.51,73,-1.42],[57.22,0,.74,0,23,.11,1.12,69,-3.67],
    [58.23,0,1.22,0,7.49,.32,.36,54,-6.4],[59.23,0,1.54,0,5.39,-.036,-.103,51,-6.29],
    [60.86,0,1.28,0,11,-.43,-.432,58,-6.15],[61.79,0,2.16,0,15,-.61,-.373,58,-6.25],
    [62.71,0,1.64,0,9.63,.32,-.31,54,-6.71],[63.85,0,1.73,0,6.44,.10,-.16,51,-6.4],
    [64.68,0,1.42,0,4.99,.13,.067,49,-6.295],[65.4,.17,1.52,0,4.81,-.082,-.11,49,-6.319]]);
  const night={...dark,zenith:[.001,.067,.174] as V3,mid:[.004,.193,.371] as V3,
    horizon:[.045,.419,.68] as V3,fog:[.035,.257,.43] as V3,fogDensity:.0065};
  const bright={...day,ground:[.109,.518,1] as V3,lightDir:[.68,.57,-.37] as V3,fogDensity:.0037,hemi:2.12};
  f.stage?.fx.field(PK.FIREFLY,1700,[125,112,134],[.32,1,.967],2.01,.15);
  f.spark([0,-.4,.6],52.18,1.07);f.spark([0,-2,0],56.62,3.9,[.18,.98,1]);
  f.spark([0,0,0],58.26,1,[1,.54,.06]);f.spark([0,0,0],63.26,1);
  return {lens,look:t=>lerpLook(night,bright,s(55.28,56.88,t)),play(t){
    fly(t);through(t);climb(t);
    const flip=gate(55.47,56.57,57.49,58.29,t),touch=s(51.43,52.23,t);
    const skip=gate(60.63,61.71,61.74,62.81,t);
    const y=(1-touch)*2.61+flip*1.4+skip*1.61;
    const recharge=s(62.61,63.74,t);
    core.position.z=48*(t-51.22);core.visible=t<52.36;core.rotation.z=t*1.4;
    board.position.set(0,-12*(1-touch)-8*flip,0);
    board.rotation.y=.31*sin(2.1*t)+TAU*(flip+s(60.66,62.73,t));
    board.scale.setScalar((1-.647*recharge)*(1-.55*skip));
    moon.position.y=186-177*s(62.84,64.63,t);
    moon.visible=t>62.84;
    wakes.forEach((a,i)=>{
      a.position.z=-63+((t*68+ran(i+33)*85)%85);
      a.scale.y=1+7*s(55.88,56.57,t);
    });
    lift.forEach((a,i)=>{
      const h=i*1.828+t*1.4;
      a.position.set(23*cos(h),13+i*2.58-(t-58.34)*31,23*sin(h));
      a.rotation.set(t+i,2*t+i,0);a.scale.setScalar(1.4+ran(i));
      a.visible=t>=56.37&&t<=63.37;
    });
    let pose=lerpPose(POSES.fly(t),plant(POSES.land(.62+.2*sin(beat(t)*PI))),touch);
    pose=lerpPose(pose,plant(POSES.cheer(t)),gate(52,52.55,53.06,53.84,t));
    pose=lerpPose(pose,POSES.fall(t),flip);
    pose=lerpPose(pose,plant(POSES.holdUp(t)),gate(58.21,58.78,59.46,60.26,t));
    pose=lerpPose(pose,POSES.leap(.76),skip);
    pose=lerpPose(pose,plant(POSES.lookUp(t)),recharge);
    f.actor(t,[0,y,0],pose,.23*sin(t*4.23)+TAU*s(56,57.93,t),1.27-.27*recharge,'smile',touch===1&&flip===0&&skip===0);
    f.timer(t,-1.16-.13*sin(6*t),1.43+y+.42*cos(t*3.62),.32,1.18);
  }};
}
