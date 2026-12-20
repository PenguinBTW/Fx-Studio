// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import Below from '../deathbed_short/river';
import { river } from '../deathbed/bend';
import { illustrated } from '../morning_after/unfinished';
import { unfolding } from '../morning_after/footholds';
import { shortCut } from './score';
import { inGlass } from '../morning_after/miniature';

export default class Catch extends Below {
  protected override beats=shortCut;
  protected override makeHill=unfolding;
  protected override makePaper=illustrated;
  protected override makeDesk=inGlass;
  protected override async build(){
    const original=this.layout;
    this.layout=i=>{
      if(i===2)return {...original(i),x:.286,width:.412,depth:.43};
      if(i===3)return {...original(i),depth:.28};
      if(i===5||i===6)return {...original(i),depth:.11};
      // Follow the steam below her chin instead of tracking across her eyes.
      if(i===9)return {...original(i),x:.421,y:.407,width:.654,depth:.39};
      return original(i);
    };
    await super.build();
  }
  protected override lookAt(){
    const L={...super.lookAt()};
    if(this.frame.set==='water'){
      L.fogDensity=.0082;
      L.light=[5.58,4.37,3.44];
      L.lightDir=[-.29,.67,.62];
      L.horizon=[.83,1.29,1.54];
      L.mid=[.14,.56,1.05];
      L.post={...L.post,vignette:.33};
    }
    if(this.frame.landing){
      L.ground=[.067,.32,.65];
      L.fogDensity=Math.min(.005,.092/Math.max(6,this.frame.lens.focus??6));
      L.sunDir=[-.786,.096,-.833];
    }
    return L;
  }
  protected override makeRiver:typeof river=(stage,g)=>{
    const bend=river(stage,g);
    const uniforms=bend.water.uniforms;
    uniforms.calm.value=.89;
    return {...bend,tick(f){
      bend.tick(f);
      uniforms.amber.value=.36;
    },reflect(r,f,visible){
      const sun=stage.sun.intensity;
      stage.sun.intensity*=1.39;
      stage.U.uWorldSat.value=1.18;
      try{bend.reflect(r,f,visible);}
      finally{stage.sun.intensity=sun;stage.U.uWorldSat.value=1;}
    }};
  };
}
