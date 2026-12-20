// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import Film from '../deathbed/film';
import { filmBeats } from './score';
import { lakeLook, remember } from './lake';
import { S } from '../deathbed/marks';
import { illustrated } from './unfinished';
import { unfolding } from './footholds';
import { inGlass } from './miniature';

export default class Lamplight extends Film {
  protected override beats=filmBeats;
  protected override makeRiver=remember;
  protected override makePaper=illustrated;
  protected override makeHill=unfolding;
  protected override makeDesk=inGlass;
  protected override async build(){
    const layout=this.layout;
    this.layout=i=>{
      const mark=layout(i>=35?i+3:i);
      if(i===20||i===21||i===22)return {...mark,depth:.12};
      return i===17||i===18?{...mark,depth:.28}:mark;
    };
    await super.build();
    this.cast.forEach((a,i)=>a.root.traverse(m=>{
      m.userData.fx_entity=i?'marigold':'blue';
    }));
  }
  protected override lookAt(){
    return this.frame.set==='crossing'?lakeLook(this.frame):super.lookAt();
  }
  protected override update(t:number){
    this.U.uWorldSat.value=1;
    super.update(t);
    this.cast[1].root.position.y=0;
    if(this.frame.set==='crossing'&&this.frame.time>106){
      this.fx.u.uScale.value=.21;
      this.cast[1].root.position.y=-2.5*(1-S(130.92,131.54,this.frame.time));
    }
  }
}
