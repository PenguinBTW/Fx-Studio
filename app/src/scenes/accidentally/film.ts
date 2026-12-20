// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { H, W } from '../../engine/gl';
import { VoxelStage } from '../../engine/voxel/render/stage';
import { LOOKS, lerpLook, type Look } from '../../engine/voxel/render/looks';
import { PK } from '../../engine/voxel/render/particles';
import { norm, sub, smooth as s } from '../../engine/voxel/core/math';
import { clock, lens, place, card, kick, centre, type SetName, windowed } from './clock';
import { player } from './players';
import { press } from './letterpress';
import { cafe, harbour } from './harbour';
import { hill } from './orchard';
import { comic } from './print';
import { loft, up } from './palace';
import { dates, gramophone } from './postcards';
import { doorways } from './doorways';
import { coaster, dance, midway, soda } from './carnival';
import type { Tick, Stage, Parent } from './workshop';

const noon:Look={...LOOKS.day,zenith:[.027,.28,.77],mid:[.085,.65,1.04],horizon:[1.19,1.12,.76],
  sunDir:[-.52,.35,-.85],lightDir:[-.55,.75,.43],light:[3.92,3.19,2.22],hemi:1.36,
  hemiSky:[.78,.94,1.23],hemiGround:[.61,.33,.281],flatAmb:[.051,.042,.053],
  fog:[.31,.67,1],fogDensity:.0105,clouds:1,cloudCover:.51,rays:.077,emisGain:1.17,
  post:{...LOOKS.day.post,bloom:.13,bloomThreshold:1.62,ca:.11,halation:.043,grain:.012,vignette:.281,
    gradeStage:'display',grade:{lift:[-.033,-.026,-.018],gain:[1.067,1.064,1.085],gamma:[.95,.95,.99],saturation:1.19}}};
const night:Look={...LOOKS.nightSnow,zenith:[.004,.006,.083],mid:[.039,.055,.249],horizon:[.51,.084,.207],
  light:[2.21,2.44,3.94],lightDir:[-.45,.72,.59],hemi:1.28,hemiSky:[.554,.51,.96],hemiGround:[.52,.18,.215],
  fog:[.028,.079,.21],fogDensity:.017,stars:1.81,flatAmb:[.059,.048,.11],emisGain:2.93,
  post:{...noon.post,bloom:.26,bloomThreshold:1.49,halation:.09,vignette:.33}};
const sunset:Look={...LOOKS.goldenHour,lightDir:[.71,.38,.47],hemi:1.48,hemiGround:[.52,.34,.41],
  mid:[.671,.276,.46],horizon:[1.85,.56,.22],fogDensity:.021,fog:[.66,.196,.211],flatAmb:[.103,.05,.074],emisGain:2.36,
  sunDir:[.86,.36,-.53],rays:.084,post:{...noon.post,bloom:.18,halation:.062}};

// Three walks hidden branches twice per frame. Only the active set needs
// world matrices. Its entire subtree is recomputed on the first frame in.
class FilmSet extends T.Group {
  override updateMatrixWorld(force?:boolean){
    if(this.visible)super.updateMatrixWorld(force);
  }
}

export default class Film extends VoxelStage {
  private short=!!this.ctx.params.short;
  private sets=new Map<SetName,{group:T.Group,tick:Tick}>();
  private players:Tick[]=[];
  private titles!:Awaited<ReturnType<typeof press>>;
  private wipe!:ReturnType<typeof doorways>;
  private stamp!:ReturnType<typeof dates>;
  override worldTime(t:number){return clock(t,this.short);}
  evaluateCamera(t:number){
    const {p,l}=lens(this.worldTime(t),W<H);
    return {p,F:norm(sub(l,p))};
  }
  protected override async build(){
    const add=(id:SetName,make:(stage:Stage,p:Parent)=>Tick)=>{
      const group=new FilmSet();this.S.add(group);group.name=id;
      this.sets.set(id,{group,tick:make(this,group)});
    };
    add('cafe',(stage,p)=>cafe(stage,p,W<H));add('dance',dance);add('hill',(stage,p)=>hill(stage,p,W<H));
    if(!this.short){
      add('port',harbour);add('rail',coaster);add('soda',(_,p)=>soda(p));add('fair',midway);
      add('ink',(_,p)=>comic(p));
      add('loft',(stage,p)=>loft(stage,p,this.ctx.lyrics));add('up',up);
      add('cards',(stage,p)=>{
        this.stamp=dates(stage,p);
        return ()=>{};
      });
      add('disc',(_,p)=>gramophone(p));
    }
    this.players=[player(this.S,-1,W<H),player(this.S,1,W<H)];
    this.titles=await press(this.S,this.ctx.lyrics,W<H);
    this.wipe=doorways(this.S,this.short);
    for(const t of [16,22.59,27.25,32.62,35.8,42.52,45.22,47.79,51.61,53.02,58.68,61.8,65.28,69.13,73.96,76.57,
      83.92,93.42,96.72,101.87,109.59,113.3,117.5,124.32,128.21,131.71,135.21,138.51,142.08,145.59,148.93,151.46,155.21,166.16,169.21,172.33,176.64,183.52]){
      const [x,y,z]=centre(t);
      for(const i of [-1,1])this.fx.burst([x+1.21*i,y+.42,z-.61],t,93,PK.BIT,
        {speed:3.84,life:1.16,size:.104,dir:[i*.62,1,0],spread:.85,col:i>0?[1,.6,.041]:[1,.081,.18],gain:1.51});
    }
    // Leave the title lane dark as the camera enters and crests the wheel.
    const flanks:Record<number,[number,number]>={
      0:[5.5,7.8],5:[-14,8],6:[16,19],9:[-16,18],11:[-19,15],14:[10,18],17:[19,14],
    };
    for(let j=0;j<38;j++){
      const [x,y]=flanks[j]??[19*Math.sin(j*7.41),9+(j*47)%18],z=-9-j%6*3;
      this.fx.firework([x,-2,z],[x,y,z],158.32+.486*j,
        j%3===0?[.078,.96,1]:j%3===1?[1,.16,.38]:[1,.67,.09],198,8);
    }
  }
  protected override lookAt(_local:number,t:number):Look{
    const id=place(t);
    if(id==='cafe')return t>180?lerpLook(sunset,night,s(180,188,t)):lerpLook(noon,night,s(80.84,85.9,t));
    if(id==='dance')return lerpLook(noon,sunset,windowed(t,46.18,48.61,55.08,59.41));
    if(id==='soda')return {...sunset,rays:0,halo:[.94,.27,.12],sunDir:[-.65,.74,.25]};
    if(id==='hill')return {...noon,sunDir:[.68,.51,-.85],rays:.039};
    if(id==='up')return lerpLook(noon,night,s(112.45,121,t));
    if(id==='cards')return [noon,sunset,noon,noon,night,night,sunset,night][card(t)];
    if(id==='fair'){
      const look=lerpLook(night,sunset,s(170.93,174.85,t));
      const wheel=windowed(t,159.1,160.21,173.77,175.52);
      return {...look,post:{...look.post,bloom:(look.post.bloom??0)*(1-.48*wheel)}};
    }
    if(id==='loft'||id==='disc')return night;
    return noon;
  }
  protected override update(local:number,t:number){
    const id=place(t);
    for(const [name,set] of this.sets){
      set.group.visible=name===id;if(set.group.visible)set.tick(t);
    }
    this.players.forEach(move=>move(t));
    this.sun.intensity*=1+.042*kick(t)+.043*this.ctx.audio.sample(local).kick;
  }
  protected override shot(_local:number,t:number){return lens(t,W<H);}
  protected override preRender(local:number,t:number){
    const shot=this.lastShot!;
    if(place(t)==='cards')this.stamp(t,this.cam);
    this.titles(local,t,this.cam,shot.focus??Math.hypot(shot.p[0]-shot.l[0],shot.p[1]-shot.l[1],shot.p[2]-shot.l[2]));
    this.wipe(t,this.cam);
  }
  override dispose(){
    const materials=new Set<T.Material>();
    this.S.traverse(o=>{
      if(o instanceof T.Mesh){for(const m of [o.material].flat())materials.add(m);}
      if(o instanceof T.InstancedMesh)o.dispose();
    });
    materials.forEach(m=>{if('map' in m&&m.map instanceof T.Texture)m.map.dispose();m.dispose();});
    super.dispose();
  }
}
