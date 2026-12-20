// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import type { Typeset } from '../deathbed/lettering';
import { lighting } from '../deathbed/light';
import { S } from '../deathbed/marks';
import { Morning } from '../deathbed/stage';
import { change, rise, visits } from './score';
import { crossing } from './banks';

export default class TheLastTime extends Morning {
  protected override beats=visits;
  protected override makeRiver=crossing;
  protected override makeHill=()=>()=>{};
  protected override makeDesk=()=>()=>{};
  protected override makePaper=()=>()=>{};
  protected override layout:Typeset=i=>{
    const line=i%7;
    const handoff=line===3?3:line===2||line===5||line===6?2:undefined;
    if(i>=10)return {x:.277,y:.213,width:.39,height:.061,face:'flour',angle:-.009,
      depth:.32,handoff,split:i===12?undefined:2};
    return {x:.432,y:i===4?.199:.207,width:.674,height:.058,angle:i%2?.016:-.015,depth:.29,
      face:i>=7||i===0||i===1?'flour':'oak',handoff};
  };
  protected override lookAt(){
    const t=this.frame.time,look=lighting(this.frame);
    if(t>=change){
      return {...look,light:[1.12,1.57,3.21] as [number,number,number],emisGain:0,
        fogDensity:.018,blockLight:[.08,.12,.23] as [number,number,number],
        post:{...look.post,bloom:.26,halation:.048,vignette:.37}};
    }
    const fall=S(8.5,12.88,t);
    look.sunDir=[-.28+.135*fall,.21-.18*fall,-.9];
    look.fogDensity=.016;
    look.rays=.108;
    look.post={...look.post,bloom:.25,halation:.054};
    return look;
  }
  protected override update(t:number){
    const clock=this.frame.time;
    const drop=clock>=change?2.99*(1-rise(clock)):0;
    if(drop&&this.frame.bud)this.frame.bud.p[1]-=drop;
    super.update(t);
    this.cast[1].root.position.y=-drop;
    this.fx.u.uScale.value=clock>=change?.16:.71;
  }
}
