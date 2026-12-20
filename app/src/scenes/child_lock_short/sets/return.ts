// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { ball, basic, Bench, box, canvas, drum, dust, group, knock, mesh, Node, pipe, place, print, ring, s, speckle, tau } from '../../child_lock_pilot/studio/bench';
import { bladder, lungs } from './organs';
import { booth, disc, screw } from './workshop';
import type { Shot } from './shop';

export function wheel(p:Node,b:Bench) {
  const base=group(p);
  disc(base,b.iron,0,0,-.45,2.83,.41);
  disc(base,b.metal,0,0,-.23,2.64,.17);
  disc(base,b.enamel,0,0,-.11,2.49,.18);
  for(const r of [2.63,2.31,1.32,1.2])ring(base,b.edge,0,0,-.012,r,.033);
  const spokes=group(base,0,0,.23);
  for(let i=0;i<48;i++){
    const tooth=group(base);tooth.rotation.z=tau*i/48;
    box(tooth,i%4===0?b.paper:b.metal,0,2.188,0,.036,i%4===0?.227:.094,.046);
    if(i%6===0)screw(tooth,b,0,2.55,.002,.081);
    if(i%8===0){
      const bar=group(spokes);bar.rotation.z=tooth.rotation.z;
      drum(bar,b.metal,0,1.31,0,.089,1.52,.146);
      drum(bar,b.wood,0,1.38,0,.134,.75,.154);
      for(const h of [.95,1.094,1.72,1.811])drum(bar,b.edge,0,h,0,.167,.073);
    }
  }
  ring(spokes,b.wood,0,0,0,1.93,.196);
  ring(spokes,b.metal,0,0,.188,1.93,.031);
  ring(spokes,b.edge,0,0,.151,1.826,.032);
  disc(spokes,b.metal,0,1.94,.43,.16,.732);
  ball(spokes,b.red,0,1.94,.867,.33);
  disc(base,b.metal,0,0,.26,.938,.53);
  ring(base,b.edge,0,0,.544,.83,.045);
  const centre=group(base,0,0,.615);
  for(const sign of [-1,1]){
    const c=canvas(768,768);
    c.fillStyle=sign===1?'#be311b':'#133b35';c.fillRect(0,0,768,768);
    print(c,sign===1?'YOU':'AUTO',384,394,603,317,'#ffe8b5','900 Pilot',4);
    c.fillStyle='#feca70';
    for(const y of [199,568])c.fillRect(184,y,400,7);
    speckle(c);
    const face=mesh(centre,new T.CircleGeometry(.762,96),b.label(c),0,0,sign*.028);
    face.rotation.x=sign>0?0:Math.PI;
  }
  return {base,spokes,centre};
}

function station(p:Node,b:Bench,y:number){
  const platform=group(p,0,y,-1.49);
  disc(platform,b.wood,0,0,0,3.572,.53);
  const lamp=basic('#ffbd63',1.32);
  disc(platform,lamp,0,0,.289,3.33,.153);
  disc(platform,b.enamel,0,0,.38,2.879,.18);
  for(const r of [2.67,2.87,3.34,3.51])ring(platform,b.metal,0,0,.453,r,.051);
  for(let n=0;n<40;n++){
    const leg=group(platform);leg.rotation.z=tau*n/40;
    box(leg,b.metal,0,3.08,.415,n%5?.049:.112,.53,.124);
    if(n%5===0)screw(leg,b,0,3.44,.467,.091);
  }
  for(const sign of [-1,1]){
    pipe(platform,b.metal,[[sign*3.61,-3.11,.17],[sign*3.62,-2.01,.84],
      [sign*2.93,-1.56,1.12],[sign*2.85,-.79,1.17]],.073);
    ball(platform,b.edge,sign*2.85,-.79,1.17,.135);
  }
  return lamp;
}

export function clutch(b:Bench):Shot[]{
  const a=booth(b),p=a.scene,motes=dust(p,1250,19);
  const chest=lungs(p,b),tank=bladder(p,b),drive=wheel(p,b);
  const upper=station(p,b,4.28),lower=station(p,b,-4.28);
  chest.root.position.set(0,4.28,.38);tank.root.position.set(0,-4.28,.38);
  drive.base.position.set(0,0,1.83);
  drive.base.scale.setScalar(.68);
  const rails=group(p);
  for(const sign of [-1,1]){
    drum(rails,b.metal,sign*3.75,0,0,.144,17);
    for(let j=-4;j<=4;j++)drum(rails,b.edge,sign*3.75,j*1.73,0,.221,.125);
    pipe(rails,b.metal,[[sign*3.75,.015,0],[sign*3.64,.016,1.31],[sign*2.05,0,1.55],[sign*1.45,0,1.55]],.136);
  }
  const light=place(p,new T.PointLight('#ffbf80',14,9),-1,4,4);
  function move(t:number){
    motes(t);
    const inhale=s(34.49,35.42,t),catchWheel=s(37.04,37.68,t),turn=s(40.5,41.53,t);
    const snap=knock(t,37.65),snap2=knock(t,41.5);
    const f=.08+.89*inhale-.84*catchWheel+.87*s(37.8,38.57,t)-.81*s(38.68,39.65,t)+.73*s(41.54,43.32,t);
    chest.fill(f);tank.fill(.24+.74*s(39.07,40.41,t)-.73*turn);
    upper.color.set('#ffbd63').multiplyScalar(1.04+1.29*f);
    lower.color.set('#ffae5a').multiplyScalar(.88+1.23*s(38.96,39.6,t)-.71*turn);
    drive.spokes.rotation.z=-.4-1.7*s(33.69,34.63,t)-.84*inhale+4.2*catchWheel+.21*snap
      -2.61*s(39.39,40.61,t)+3.25*turn+.16*snap2+.051*Math.sin(t*3);
    drive.centre.rotation.x=Math.PI*(s(37.26,37.67,t)+s(39.12,39.66,t)+s(41.15,41.52,t))+.14*(snap+snap2);
    const up=s(34.49,35.06,t),down=s(36.23,36.87,t),again=s(37.81,38.42,t),drop=s(38.87,39.57,t);
    const returnDrive=s(40.38,41.31,t),wide=s(41.82,43.72,t);
    const y=4.28*(up-down+again-2*drop+returnDrive)-1.17*wide;
    const z=2.47-1.49*(up-down+again-returnDrive)-.77*wide;
    light.position.set(-1.61+.94*Math.cos(2*t),y+1.32,4.06);
    const h=8.51+6.33*up-5.19*down+5.02*again-2.14*drop-3.72*returnDrive+15.74*wide;
    a.look([0,y,z],h,58+9*down-21*wide,-.44+.52*up+.17*down-.51*again+.41*drop-.4*returnDrive+.25*wide,
      .1-.184*up+.15*down-.11*again+.17*drop-.11*wide,.143-.196*up+.119*down-.117*again+
      .085*drop-.079*returnDrive+.061*wide+.023*(snap+snap2),24-14*wide);
  }
  return [{at:33.76,set:a,move}];
}
