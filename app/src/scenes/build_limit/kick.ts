// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {lerpPose} from '../../engine/voxel/core/rig';
import {stride} from '../../engine/voxel/core/performance';
import {PointLight,Vector3} from 'three';
import {tree} from '../../engine/voxel/gen/trees';
import {B,Grid,POSES,day,crane,curve,s,sin,cos,mix,PI,group,ran,abs,PK,hit,gate,beat,TAU,dark,type Root,type Forge,type Take} from './stage';
import {village,wheel,steeple} from './masonry';

export function kick(f:Forge):Take{
  const g=new Grid('race platform');
  g.box(-6,-3,-15,5,-1,2,B.dirt);g.box(-6,-1,-15,5,-1,2,B.grass);
  for(let i=-5;i<=5;i++)for(let j=-15;j<3;j++)if(abs(i)>=2&&ran(i+j*12)>.46)
    g.set(i,0,j,ran(i+j*5)>.75?B.poppy:B.short_grass);
  tree(g,'cherry',-5,0,-4,{size:1.36,seed:22});
  tree(g,'fancy_oak',4,0,-6,{size:1.55,seed:747});
  for(const i of [-1,1]){
    g.box(i*3,0,-2,i*3,6,-2,B.dark_oak_fence);
    g.box(i*3,4,-2,i*3+i,6,-2,B.red_wool);g.set(i*3,5,-2,B.gold_block);
    g.set(i*3,7,-2,B.lantern);
  }
  f.put(g);
  const cities=[village(3),village(4),village(2)];
  const distant=Array.from({length:21},(_,i)=>{
    const a=i*2.4,r=35+ran(i*15)*79;
    return f.put(cities[i%3],f.root,sin(a)*r,-18+ran(13+i)*18,cos(a)*r-20,.46+.49*ran(i*176));
  });
  const seed=new Grid('first block');seed.set(0,0,0,B.grass);
  const ball=group(f.root);f.put(seed,ball,-.5,-.5,-.5);
  const strip=new Grid('flying lane');
  for(let i=-3;i<3;i++){
    strip.set(i,-1,0,i===-3||i===2?B.gold_block:B.grass_green);
    strip.set(i,-2,0,B.dirt);
    if(i===-3||i===2)strip.set(i,-3,0,B.spruce_log);
  }
  const lane=Array.from({length:42},(_,i)=>f.put(strip,f.root,0,0,3+i));
  const gates=Array.from({length:5},(_,i)=>{
    const hoop=group(f.root,0,2.95,6*i+.12);
    const w=wheel(22,4,B.gold_block,B.deco_gold,12);
    f.put(w,hoop,-.09,-.09,0,.194);
    for(let j=0;j<12;j++){
      const a=group(hoop);a.rotation.z=j*PI/6;
      f.brick(a,j%2?0xff3626:0xffde74,[0,3.94,.32],[.67,.5,.1],1.46);
      f.brick(a,0xfff4a1,[0,4.32,.36],[.23,.72,.087],2.2);
    }
    return hoop;
  });
  f.stage?.fx.field(PK.PETAL,1020,[48,26,54],[1,.26,.19],1.78,.097);
  f.spark([0,.51,1.15],.454,1.5);
  for(let i=0;i<4;i++)f.spark([0,.2,6*i+2],1.04+i*1.16,.77,[1,.87,.22]);
  const move=curve([[0,0],[.53,0],[.96,.46],[1.6,3.12],[3.63,13.37],[5.84,24.67],[6.72,27.61]]);
  const view=crane([
    [0,.08,1.09,.53,2.92,-1.1,.034,55,.11],[.35,.07,1.24,.48,3.15,-1.05,.06,55,.035],
    [.49,.08,1.29,.62,3.33,-1.04,.11,60,-.058],[.88,.16,1.51,1.18,4.42,-.61,.02,51,-.117],
    [1.54,0,1.59,.58,5.05,.12,.085,48,.035],[2.73,0,1.76,.4,7.14,.44,.17,52,.1],
    [3.57,0,1.82,.75,12.63,.22,.59,64,-.082],[4.57,0,1.4,.26,7.72,-.28,.254,57,-.178],
    [5.34,0,1.42,.09,4.2,-.51,.032,55,-.063],[5.94,0,1.53,.15,2.51,-.13,-.083,45,.029],
    [6.31,0,1.21,.22,1.17,.04,.018,41,.026],[6.72,0,1.219,.24,.47,.02,.019,34,0]
  ]);
  return {look:()=>({...day,ground:[.24,.48,.9]}),lens(t){const a=view(t),[z]=move(t);a.p[2]+=z;a.l[2]+=z;return a;},
    play(t){
      const [z]=move(t),swing=s(.22,.47,t),recover=s(.51,.86,t);
      const boot=POSES.stand(t);boot.legR[0]=mix(1.21,-1.46,swing);
      boot.body=[.31-.53*swing,-.29+.49*swing,.126];
      boot.head=[.36,-.29+.34*swing,.09];boot.armR=[-.41-swing,0,.61];boot.armL=[.55,0,.68];
      const run=stride(z+.13,1,1.28,t);
      const pose=lerpPose(lerpPose(boot,run,recover),POSES.stand(t),s(5.75,6.38,t));
      const jump=gate(3.36,3.98,4.12,4.8,t);
      f.actor(t,[0,jump*1.49,z],lerpPose(pose,POSES.leap(.92),jump),-.18*(1-swing),1,t<.43?'open':'smile',jump===0);
      const pop=s(.456,1.12,t);
      ball.position.set(-.125+pop*(1.57+.24*sin(5*t)),.5+pop*(.59+.26*sin(t*6))+1.1*sin(PI*pop),1.26+z+.47*sin(PI*pop)+pop*(.16+.19*sin(3*t)));
      ball.rotation.set(pop*4.71+(t-1)*pop*1.62,pop*(t+.6),pop*.47);
      ball.scale.setScalar((1-.64*pop)*(1-s(5.3,5.81,t)));
      f.timer(t,-1.12-.14*sin(t*4),1.25+.28*cos(4*t)+jump,z-.03,1.04);
      for(const [i,a] of lane.entries()){
        const v=s(.35+i*.187,1+i*.187,t);
        a.position.y=-14*(1-v)**2+sin(v*PI)*.8;
        a.position.x=(i%2?1:-1)*(1-v)*8;
        a.rotation.z=(1-v)*2.4*(i%2?1:-1);
      }
      for(const [i,a] of gates.entries()){
        const k=s(2.91+i*.088,3.41+i*.088,t)*(1-s(5.16+i*.18,5.58+i*.18,t));
        a.visible=k>.002;a.scale.setScalar(1.01+.039*hit(t)+(1-k)*5+(i===4?.97*(1-s(3.94,4.87,t)):0));
        a.position.y=2.97;
        a.rotation.z=(i%2?1:-1)*(.89*t+i*.45);
      }
      distant.forEach((a,i)=>a.position.y=-18+ran(13+i)*18+sin(i+t*.9)*1.38);
    }};
}

export function pulse(f:Forge):Take{
  const root=group(f.root),wheels:Root[]=[];
  for(const [r,z,w,count] of [[32,-3,7,28],[44,-7,6,36],[57,-10,15,40],[76,-16,6,52]]){
    const a=group(root,0,0,z);
    f.put(wheel(r,w,w===6?B.cut_copper:B.dark_iron,B.deco_gold,count),a,-.5,-.5);
    wheels.push(a);
  }
  const wall=steeple(56,5,1,true);
  const city=Array.from({length:28},(_,i)=>{
    const a=group(root);a.rotation.z=i*TAU/28;
    const b=f.put(wall,a,0,-95,6+i%3*9,.68+ran(i)*.41);
    for(const j of [-1,1])f.brick(b,0xff6835,[j*2.8,26,5.78],[.61,41,.32],2.85);
    return b;
  });
  const heart=new Grid('ruby core');
  for(let x=-22;x<=22;x++)for(let y=-22;y<=22;y++)for(let z=-10;z<=10;z++){
    const a=x/16,b=y/16,c=z/10;
    const q=(a*a+1.42*c*c+b*b-1)**3-(a*a+.092*c*c)*b**3;
    if(q>0)continue;
    const id=q>-.05?B.letter_red:q>-.14?B.red_concrete:B.red_wool;
    heart.set(x,y,z,id);
  }
  const ruby=f.put(heart,root);
  // Draw current along the heart's surface, then out along the radial rails.
  const trace=group(root);
  const loop=Array.from({length:84},(_,i)=>{
    const a=i*TAU/84;
    return new Vector3(20*sin(a)**3,4+1.18*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)),3.2);
  });
  const path=loop.map((p,i)=>{
    const q=loop[(i+1)%loop.length],mid=p.clone().lerp(q,.5);
    const band=f.brick(trace,i%4?0xff4021:0xffb32b,mid.toArray(),[.62,.61,p.distanceTo(q)+.38],3.28);
    band.lookAt(q);
    return band;
  });
  const lantern=new PointLight(0xffab54,800,43,1.47);
  lantern.position.set(-9,7,19);root.add(lantern);
  const wires=Array.from({length:20},(_,i)=>{
    const a=group(root);a.rotation.z=i*PI/10;
    const core=f.brick(a,0xff4a1b,[0,28,1],[1.17,3.4,.77],3.46);
    const cap=f.brick(a,0xffe2a3,[0,28,1.66],[.51,2.4,.57],3.05);
    return {core,cap};
  });
  const rails=Array.from({length:20},(_,i)=>{
    const arm=group(root);arm.rotation.z=i*PI/10;
    f.brick(arm,0xffcd63,[0,36,1],[.52,25,.62],3.2);
    f.brick(arm,0xea170b,[1.1,42,2],[.33,26,.32],3.42);
    return arm;
  });
  f.stage?.fx.field(PK.FIREFLY,1300,[150,120,110],[1,.33,.06],3.6,.39);
  for(let i=0;i<7;i++)f.spark([0,0,7],7.02+i*60/146,7,[1,.17,.02],171);
  const lens=crane([[6.09,0,0,0,126,-.24,.13,59,.66],[6.79,0,4,0,82,.152,-.144,47,.125],
    [7.98,0,1,0,93,.61,.22,61,-.27],[8.61,0,3,1,67,.14,.15,56,-.034],
    [9.37,0,4,0,73,-.254,.044,52,.11],[10.09,0,1,1,61,-.15,-.16,54,.01],
    [10.77,0,1,3,31,0,.055,61,-.42],[11.18,0,1,3,17,0,.023,64,-.92]]);
  return {lens,look:()=>({...dark,horizon:[.097,.006,.047],mid:[.082,.008,.034],fog:[.123,.007,.014],
    ground:[.04,.003,.022],light:[4.2,2.42,1.27],fogDensity:.0037,clouds:0,emisGain:2.4}),
    play(t){
      const wave=hit(t);
      ruby.scale.setScalar(.85+.169*wave+.034*sin(beat(t)*PI));ruby.rotation.y=.25*sin(5*t);
      trace.scale.copy(ruby.scale);trace.rotation.y=ruby.rotation.y;
      path.forEach((a,i)=>{a.scale.x=a.scale.y=.46+.68*wave+.37*(.5+.5*cos(i*.22-8*t));});
      lantern.intensity=424+817*wave;
      wires.forEach(({core,cap},i)=>{
        const k=(beat(t)+.04*(i%4))%1;
        core.position.y=cap.position.y=22+27*k;
        core.scale.x=cap.scale.x=sin(k*PI)*1.23;
      });
      wheels.forEach((a,i)=>a.rotation.z=(i%2?1:-1)*(.37*t-.046*wave)*(1+i*.47));
      city.forEach((a,i)=>a.position.y=-94+sin(i*3+t*4)*4+wave*9);
      rails.forEach((a,i)=>a.scale.y=1-.184*wave+.14*sin(t*8+i));
    }};
}
