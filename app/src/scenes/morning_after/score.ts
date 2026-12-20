// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { firstLight } from '../deathbed/firstLight';
import { highWater } from '../deathbed/highWater';
import { lastPage } from '../deathbed/lastPage';
import { album } from '../deathbed/album';
import { actor, hand, S, V, L, PI, type Beat, type Slate } from '../deathbed/marks';
import { answer, bridge, building, crown, lower, taps } from './signal';
import { future } from './unfinished';
import { descent } from './footholds';
import { aWorldAway } from './miniature';

function firstFlower(t:number):Slate{
  const f=album[0].take(t),u=t-80;
  const [a,b]=f.cast;
  if(a&&b&&u>4.15){
    for(const [m,start] of [[a,4.23],[b,5.11]] as const){
      m.pose.legL=[0,0,0];m.pose.legR=[0,0,0];m.pose.hip=0;
      m.pose.body[0]=0;m.pose.head[0]=.04;
      m.pose.armL[0]=m===b?-.37:0;
      m.pose.armR[0]=m===a?-1.58:0;
      lower(m,taps(u,start));
    }
    if(f.bud)f.bud.p=V(f.bud.p,hand(a),S(4.15,4.45,u));
  }
  return f;
}

function retrieve(t:number){
  const f=highWater[0].take(t);
  const bud=f.bud!;
  bud.crossing=t>56.37&&t<57.62;
  if(bud.crossing)bud.turn=L(PI*.5,bud.turn!,S(0,1.04,bud.p[1]));
  if(t<54.78){
    const p=actor(t,-1.08,.27,-.04,.78,0,0,-1);
    p.ghost=true;p.smile=true;
    p.pose.armL[0]=-.57;
    lower(p,taps(t,53.65));
    f.cast[1]=p;
    bud.p=hand(p,true);
  }
  return f;
}

function returnHome(t:number){
  if(t>=129.26)return answer(t);
  if(t>=119.88)return building(t);
  const f=lastPage[1].take(t);
  const k=S(118.8,119.88,t);
  f.lens.roll=(f.lens.roll??0)*(1-k);
  f.lens.fov=L(f.lens.fov,49,k);
  return f;
}

export const filmBeats:Beat[]=[
  ...firstLight.map(beat=>beat.at===26.26?{...beat,take:(t:number)=>bridge(t)}:
    beat.at===32.97?{...beat,take:(t:number)=>crown(beat.take(t))}:
    beat.at===39.63?{...beat,take:future,at:39.84,width:.83,cover:'binding' as const}:
    beat.at===46.28?{...beat,cover:'binding' as const}:beat),
  {...highWater[0],take:retrieve},
  {...highWater[1],take:t=>descent(t,false),cover:'surface'},
  {...highWater[2],take:t=>aWorldAway(highWater[2].take(t),false),cover:'model'},
  {...album[0],take:firstFlower},...album.slice(1),
  {...lastPage[0],take:t=>bridge(t,true)},
  {...lastPage[1],take:returnHome,cover:'surface'},
  {at:140.035,take:t=>lastPage[3].take(t-40/3),width:1.32,cover:'binding'},
];
