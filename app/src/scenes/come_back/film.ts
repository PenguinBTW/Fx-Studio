// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { W,H } from '../../engine/gl';
import { Lyrics } from '../../engine/lyrics';
import { CameraRig } from '../../engine/rig';
import type { Frame } from '../../engine/scene';
import { norm, sub } from '../../engine/voxel/core/math';
import { VoxelStage, type Shot } from '../../engine/voxel/render/stage';
import { cast } from '../deathbed/cast';
import { types, type Typeset } from '../deathbed/lettering';
import { lighting } from '../deathbed/light';
import { bump, type Slate } from '../deathbed/marks';
import { group, poppy } from '../deathbed/workbench';
import { petals } from '../catch_me/ink';
import { photograph } from '../catch_me/print';
import { aspect, paperH, paperW } from '../catch_me/score';
import { memory, negative, now, period, plate, pull, relief, shutter } from './score';
import { popUp } from './garden';
import { glove, seasons } from './seasons';

const layout:Typeset=i=>({
  x:.437,y:i===0||i===2||i===3?.676:.21,width:.681,height:.068,
  face:i===1||i===2?'oak':'flour',
  depth:.37,angle:i===1?.025:-.022,
  handoff:i===1?2:i===2||i===4?3:undefined,
});

export default class DontLetGo extends VoxelStage {
  protected override externalPack=false;
  private rig=new CameraRig();
  private inside=group(this.S);
  private heart=petals(this.inside);
  private wrist=glove(this.inside);
  private room=group(this.S);
  private garden=popUp(this.room);
  private duo=[cast(this.inside,true),cast(this.inside,false)];
  private flower=poppy(this.inside);
  private lettering=group(this.S);
  private write!:Awaited<ReturnType<typeof types>>;
  private shout!:Awaited<ReturnType<typeof types>>;
  private paper!:ReturnType<typeof photograph>;
  private grow!:ReturnType<typeof seasons>;
  private view!:Slate;
  private printing=false;

  protected override async build(){
    this.sun.shadow.mapSize.set(2048,2048);
    this.sun.shadow.radius=2.18;
    this.U.uTintFoliage.value.setRGB(.73,.97,.45);
    this.U.uTintGrass.value.setRGB(.81,1,.54);
    this.U.uWind.value.set(1.12,1.97,0,0);
    this.grow=seasons(this,this.inside);
    this.paper=photograph(this,this.room,await new T.TextureLoader().loadAsync('/data/come_back/album.jpg'));
    this.write=await types(this.lettering,this.ctx.lyrics,layout);
    this.shout=await types(this.lettering,new Lyrics({lines:[
      {start:-.695,end:.79,text:"Don't let go!",words:[
        {w:"Don't",start:-.695,end:-.55},{w:'let',start:-.55,end:-.416},{w:'go!',start:-.416,end:.79},
      ]},
    ]}),()=>({x:.44,y:.204,width:.688,height:.078,face:'oak',depth:.36,angle:.029}));
  }
  override placeCamera(s:Shot,cam=this.cam,aspect=W/H){
    this.rig.position=s.p;this.rig.target=s.l;this.rig.roll=s.roll??0;
    this.rig.setLensMm(12/Math.tan(s.fov*Math.PI/360));
    const {p,U}=this.rig.evalCam(this.view.time);
    cam.position.set(...p);cam.up.set(...U);cam.lookAt(...s.l);
    cam.aspect=aspect;cam.fov=s.fov;cam.near=.045;cam.far=1800;
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
  }
  evaluateCamera(t:number){
    const {p,l}=memory(t).lens;
    return {p,F:norm(sub(l,p))};
  }
  protected override shot(){return this.view.lens;}
  override worldTime(){return this.view.build??this.view.time;}
  protected override lookAt(){
    const look=lighting(this.view);
    if(this.view.set==='hill'){
      look.fogDensity=.014;
      look.sunDir=[-.67,.21,-.9];
      look.ground=[.067,.347,.722];
      look.rays=.031;
    }else{
      look.lightDir=[.58,.61,.51];
      look.light=[1.54,2.73,4.33];
      look.hemiSky=[.32,.49,.96];
    }
    return look;
  }
  protected override update(t:number){
    const v=this.view,desk=v.set==='desk';
    this.U.uTime.value=this.fx.u.uTime.value=v.time;
    this.sun.intensity*=1+.037*this.ctx.audio.sample(t).kick;
    this.room.visible=desk;this.inside.visible=!desk;
    this.lettering.visible=!this.printing;
    this.fx.u.uScale.value=desk?.14:1;
    if(desk)return;
    this.grow(t,v);
    this.duo.forEach((c,i)=>c.perform(relief(t)?undefined:v.cast[i],v.time));
    this.flower.visible=!!v.bud;
    if(v.bud){
      this.flower.position.set(...v.bud.p);
      this.flower.rotation.set(0,.13,v.bud.turn??0);
      this.flower.scale.setScalar(v.bud.size!);
    }
  }
  protected override preRender(t:number){
    this.sky.update(this.view.time,this.cam);
    // Keep wrapping petals behind the pair as the lens dives to shoe height.
    this.fx.u.uWrapC.value.set(0,this.view.lens.l[1],-4.71);
    if(this.view.set==='hill'){
      this.heart(this.view,this.cam);
      this.wrist(t,this.cam,this.view);
    }
    if(!this.printing){
      this.write(t,this.view,this.cam,true);
      this.shout(t>12?t-period:t,this.view,this.cam,true);
    }
  }
  override render(f:Frame,out:T.WebGLRenderTarget){
    this.printing=pull(f.t)>0;
    this.view=memory(f.t);
    if(this.printing){
      super.render(f,this.paper.target);
      this.printing=false;
      this.garden.update(f.t,this.view);
      this.view=now(f.t);
      this.paper.expose(plate(f.t),this.view,this.cam);
      if(f.t>12){
        const map=this.paper.target.texture,w=negative(f.t);
        map.repeat.set(paperW/w,paperH*aspect/w);
        map.offset.set((1-map.repeat.x)/2,(1-map.repeat.y)/2);
      }
    }
    const post=super.render(f,out);
    post.flash=.38*bump(f.t,shutter-.055,shutter+.096);
    return post;
  }
  override dispose(){
    this.garden.dispose();
    for(const c of [...this.duo,this.paper.reader])c.dispose();
    this.paper.target.dispose();
    this.paper.album.dispose();
    super.dispose();
  }
}
