// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { W,H } from '../../engine/gl';
import type { Frame } from '../../engine/scene';
import { CameraRig } from '../../engine/rig';
import { PK } from '../../engine/voxel/render/particles';
import { VoxelStage, type Shot } from '../../engine/voxel/render/stage';
import { norm, sub } from '../../engine/voxel/core/math';
import { cut, type Beat, type Slate, type Place } from './marks';
import { poppy, group, type SetBuilder } from './workbench';
import { lighting } from './light';
import { cast } from './cast';
import { highlands } from './valley';
import { river } from './bend';
import { fold } from './fold';
import { desk } from './room';
import { paper } from './future';
import { Door } from './door';
import { types, type Typeset } from './lettering';

class SetRoot extends T.Group {
  override updateMatrixWorld(force?:boolean){if(this.visible)super.updateMatrixWorld(force);}
}
export abstract class Morning extends VoxelStage {
  protected override externalPack=false;
  protected abstract beats:Beat[];
  protected abstract layout:Typeset;
  private words=group(this.S);
  private write!:Awaited<ReturnType<typeof types>>;
  private overlapping=false;
  private foreground=new T.Scene();
  private key=new T.DirectionalLight();
  private fill=new T.HemisphereLight();
  protected frame!:Slate;
  protected castRoot=group(this.S);
  protected cast=[cast(this.castRoot,true),cast(this.castRoot,false)];
  private flower=poppy(this.castRoot);
  private river!:ReturnType<typeof river>;
  protected makeRiver=river;
  protected makeHill=fold;
  protected makeDesk=desk;
  protected makePaper=paper;
  private ridge!:T.Group;
  private cameraRig=new CameraRig();
  private door=new Door();
  private sets=new Map<Place,{root:T.Group,tick:(f:Slate)=>void}>();
  protected register(name:Place,make:SetBuilder) {
    const root=new SetRoot();root.name=name;this.S.add(root);
    this.sets.set(name,{root,tick:make(this,root)});
  }
  protected override async build(){
    this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.radius=2.4;
    this.U.uTintFoliage.value.setRGB(.68,.94,.47);this.U.uTintGrass.value.setRGB(.84,.98,.56);
    this.U.uWind.value.set(1.1,1.82,0,0);
    this.fx.field(PK.DUST,465,[15,9,18],[1,.82,.39],1.82,.043,172);
    this.fx.field(PK.PETAL,118,[21,15,23],[1,.62,.52],1.35,.078,72);
    this.ridge=this.addGrid(highlands(),{castShadow:false});
    this.register('water',(_,g)=>{this.river=this.makeRiver(this,g);return this.river.tick;});
    this.register('hill',this.makeHill);
    this.register('desk',this.makeDesk);
    this.register('paper',this.makePaper);
    this.write=await types(this.words,this.ctx.lyrics,this.layout);
    this.foreground.add(this.key,this.fill);
  }
  evaluateCamera(t:number) {
    const {p,l}=cut(this.beats,t).next.lens;
    return {p,F:norm(sub(l,p))};
  }
  override placeCamera(s:Shot,cam=this.cam,aspect=W/H) {
    const rig=this.cameraRig;
    rig.position=s.p;rig.target=s.l;rig.roll=s.roll??0;
    rig.setLensMm(12/Math.tan(s.fov*Math.PI/360));
    const {p,U}=rig.evalCam(this.frame.time);
    cam.position.set(...p);cam.up.set(...U);cam.lookAt(...s.l);
    cam.near=s.near??.045;cam.far=s.far??1800;cam.fov=s.fov;
    cam.aspect=aspect;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  }
  override worldTime() {
    return this.frame.build??this.frame.time;
  }
  override render(f:Frame,out:T.WebGLRenderTarget){
    const {next,prev,k,mode}=cut(this.beats,f.t);
    this.overlapping=!!prev;
    this.words.visible=!prev;
    if(prev){
      this.frame=prev;
      super.render(f,this.door.a);
    }
    this.frame=next;
    const post=super.render(f,prev?this.door.b:out);
    if(prev){
      const r=this.ctx.renderer;
      this.door.draw(r,out,k,mode);
      // A sung word straddling two worlds is a single solid object. Composite
      // the other sets first so the turning tiles never slice a letter in half.
      this.foreground.add(this.words);
      this.key.position.subVectors(this.sun.position,this.sun.target.position);
      this.key.intensity=this.sun.intensity;this.key.color.copy(this.sun.color);
      this.fill.color.copy(this.hemi.color);this.fill.groundColor.copy(this.hemi.groundColor);
      this.fill.intensity=this.hemi.intensity;
      this.words.visible=true;
      this.write(f.t,next,this.cam,true);
      const clear=r.autoClear;
      try {
        // The sets have different near planes. Their raw depth values cannot
        // occlude the travelling type in its own, closer coordinate system.
        r.autoClear=false;r.setRenderTarget(out);r.clearDepth();r.render(this.foreground,this.cam);
      } finally {
        this.S.add(this.words);r.autoClear=clear;r.resetState();
      }
      post.depthDof=undefined;post.volumetric=0;
    }
    return post;
  }
  protected override shot(){return this.frame.lens;}
  protected override lookAt(){return lighting(this.frame);}
  protected override update(t:number){
    const f=this.frame;
    this.U.uTintFoliage.value.setRGB(.68,.94,.47);this.U.uTintGrass.value.setRGB(.84,.98,.56);
    this.U.uTime.value=f.time;
    this.fx.u.uTime.value=f.time;
    this.fx.u.uScale.value=f.set==='paper'?0:f.set==='desk'?.29:1;
    this.sun.intensity*=1+.041*this.ctx.audio.sample(t).kick;
    this.ridge.visible=['water','crossing','lane'].includes(f.set);
    for(const [id,set] of this.sets) {
      set.root.visible=f.set===id||id==='water'&&f.set==='crossing';
      if(set.root.visible)set.tick(f);
    }
    this.cast.forEach((a,i)=>a.perform(f.cast[i],f.time));
    this.flower.visible=!!f.bud&&!f.bud.inWater;
    if(f.bud) {
      this.flower.position.set(...f.bud.p);
      this.flower.rotation.set(0,.26,f.bud.turn??0);
      this.flower.scale.setScalar(f.bud.size??1);
    }
  }
  protected override preRender(t:number){
    const f=this.frame;
    this.sky.update(f.time,this.cam);
    this.fx.u.uWrapC.value.copy(this.cam.position);
    if(f.set==='water'||f.set==='crossing'){
      const through=!!f.reflectedLine&&!this.overlapping;
      if(through){
        this.write(t,f,this.cam,true);
        this.words.scale.y=-1;
      }
      const visible=new Map<T.Object3D,boolean>([[this.flower,!!f.bud],[this.words,through]]);
      this.cast.forEach((a,i)=>visible.set(a.root,!!f.cast[i]));
      this.river.reflect(this.ctx.renderer,f,visible);
      if(f.bud?.crossing&&f.bud.inWater){
        // The mirror clips the submerged stem at the waterline. Render the
        // opposite half in the main pass as soon as a petal clears the plane.
        this.flower.visible=true;
        this.flower.position.y=-f.bud.p[1];
        this.flower.rotation.z=Math.PI-(f.bud.turn??0);
        this.flower.scale.x=-(f.bud.size??1);
      }
      this.words.scale.y=1;
      if(through){this.words.visible=false;return;}
    }
    if(!this.overlapping)this.write(t,f,this.cam,true);
  }
  override dispose(){
    this.door.dispose();
    this.river.dispose();this.cast.forEach(a=>a.dispose());
    const materials=new Set<T.Material>();
    this.S.traverse(o=>{
      if(o instanceof T.Mesh)for(const m of [o.material].flat())materials.add(m);
      if(o instanceof T.InstancedMesh)o.dispose();
    });
    materials.forEach(m=>{if('map' in m&&m.map instanceof T.Texture)m.map.dispose();m.dispose();});
    this.sun.shadow.dispose();super.dispose();
  }
}
