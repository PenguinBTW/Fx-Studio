// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Scene, type Frame } from '../../engine/scene';
import { Bench, s, Stage } from './studio/bench';
import { Lens, prepare } from './studio/lens';
import { shelf } from './sets/shelf';
import { blood } from './sets/blood';
import { cabinet } from './sets/cabinet';
import { press } from './sets/press';
import { call } from './sets/call';
import { hall } from './sets/hall';
import { FPS, seams } from './config';

export default class Pilot extends Scene {
  private library!:Bench;
  private lens!:Lens;
  private stages:Stage[]=[];
  private choose!:(t:number)=>Stage;
  override async init() {
    const words=await prepare();
    const {renderer,W,H}=this.ctx;
    const b=this.library=new Bench(renderer);
    this.lens=new Lens(words,W,H);
    const counter=shelf(b),vein=blood(b),casework=await cabinet(b);
    const letter=press(b),phone=call(b);
    const theatre=hall(b);
    this.stages=[counter,vein,casework,letter,phone,theatre];
    this.choose=t=>t<9.29?counter:t<13.61?vein:t<19.7?casework:t<26.88?letter:
      t<34.42?phone:t<37.91?letter:t<42.35?casework:t<47.71?vein:theatre;
  }
  override render(f:Frame,out:T.WebGLRenderTarget) {
    const gl=this.ctx.renderer;
    const t=f.lt;
    const tick=Math.round(t*FPS)/FPS;
    const stage=this.choose(tick);
    stage.animate(t);
    const {shadowMap}=gl, saved=shadowMap.enabled,type=shadowMap.type;
    shadowMap.enabled=true;shadowMap.type=T.PCFShadowMap;
    gl.setRenderTarget(this.lens.target);
    gl.clear(true,true,true);
    gl.render(stage.scene,stage.camera);
    shadowMap.enabled=saved; shadowMap.type=type;
    const cut=seams.reduce((a,b)=>Math.abs(t-b)<Math.abs(t-a)?b:a);
    const blur=s(.161,0,Math.abs(t-cut))*(cut===26.88?.14:cut<4?.81:1);
    const flash=cut===47.71?.56:cut===29.03?.28:0;
    this.lens.finish(gl,out,stage,t,blur,cut===3.56||cut===37.91?1:0,flash*blur);
    return {hud:0,frame:0,bloom:.14,bloomThreshold:.73,bloomKnee:.22,halation:.095,
      grain:.036,vignette:.14,ca:.35,exposure:1,toneMap:'legacy' as const};
  }
  override dispose() {
    const dead=new Set<{dispose():void}>();
    this.stages.forEach(a=>a.scene.traverse(o=>{
      if(o instanceof T.Mesh || o instanceof T.Points) {
        dead.add(o.geometry);
        for(const m of [o.material].flat()) {
          dead.add(m);
          for(const value of Object.values(m)) if(value instanceof T.Texture)dead.add(value);
        }
      }
      if(o instanceof T.DirectionalLight)dead.add(o.shadow);
    }));
    dead.forEach(m=>m.dispose());
    this.library.env.dispose();
    this.lens.dispose();
  }
}
