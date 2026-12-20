// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Scene, type Frame } from '../../engine/scene';
import { Bench } from '../child_lock_pilot/studio/bench';
import { PortraitLens } from './lens';
import { loadType } from './print';
import { shop, type Shot } from './sets/shop';
import { horn, watch } from './sets/workshop';
import { clutch } from './sets/return';
import { cases } from './sets/keys';

export default class TheKey extends Scene {
  private stock!:Bench;
  private glass!:PortraitLens;
  private opening!:T.WebGLRenderTarget;
  private shots:Shot[]=[];
  override async init(){
    await loadType();
    const {renderer,W,H}=this.ctx;
    const b=this.stock=new Bench(renderer);
    this.glass=new PortraitLens(W,H);
    this.opening=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4});
    this.shots=[...await shop(b),...watch(b),horn(b),...clutch(b),...cases(b,this.opening)].sort((a,b)=>a.at-b.at);
    for(const {set} of this.shots)set.camera.setViewOffset(1080,1920,60,144,1080,1920);
  }
  evaluateCamera(t:number){
    const shot=this.shots.reduce((current,q)=>Math.round(t*60)>=Math.round(q.at*60)?q:current,this.shots[0]);
    shot.move(t);
    const c=shot.set.camera;
    return {p:c.position.toArray(),F:c.getWorldDirection(new T.Vector3()).toArray()};
  }
  override render(f:Frame,out:T.WebGLRenderTarget){
    const t=f.lt,frame=Math.round(t*60);
    let shot=this.shots[0],seam=this.shots[1].at;
    for(const q of this.shots){
      if(frame>=Math.round(q.at*60))shot=q;
      if(q.at&&Math.abs(t-q.at)<Math.abs(t-seam))seam=q.at;
    }
    const a=shot.set,gl=this.ctx.renderer,shadows=gl.shadowMap;
    shot.move(t);
    const enabled=shadows.enabled,type=shadows.type;
    shadows.enabled=true;shadows.type=T.PCFShadowMap;
    if(t>51.63){
      const first=this.shots[0];
      first.move(t-52);
      gl.setRenderTarget(this.opening);gl.clear(true,true,true);
      gl.render(first.set.scene,first.set.camera);
    }
    gl.setRenderTarget(this.glass.target);
    gl.clear(true,true,true);
    gl.render(a.scene,a.camera);
    shadows.enabled=enabled;shadows.type=type;
    this.glass.finish(gl,out,a,t,seam);
    return {hud:0,frame:0,bloom:.134,bloomThreshold:.79,bloomKnee:.27,halation:.092,
      grain:.031,vignette:.105,ca:.24,exposure:1,toneMap:'legacy' as const};
  }
  override dispose(){
    const resources=new Set<{dispose():void}>();
    for(const set of new Set(this.shots.map(q=>q.set)))set.scene.traverse(o=>{
      if(o instanceof T.Mesh||o instanceof T.Points){
        resources.add(o.geometry);
        if(o instanceof T.InstancedMesh)resources.add(o);
        for(const m of [o.material].flat()){
          resources.add(m);
          for(const v of Object.values(m))if(v instanceof T.Texture)resources.add(v);
        }
      }
      if(o instanceof T.DirectionalLight)resources.add(o.shadow);
    });
    resources.forEach(o=>o.dispose());this.stock.env.dispose();this.opening.dispose();this.glass.dispose();
  }
}
