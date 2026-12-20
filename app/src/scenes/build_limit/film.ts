// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type {Frame} from '../../engine/scene';
import {VoxelStage} from '../../engine/voxel/render/stage';
import {Forge,type Take} from './stage';
import {kick,pulse} from './kick';
import {Door} from './doorways';
import {teeth} from './reef';
import {lettering} from './type';
import {hand} from './hand';
import {flight} from './flight';
import {orbit} from './orbit';
import {limit} from './limit';

export const scenes:Record<string,(f:Forge)=>Take>={kick,pulse,teeth,hand,flight,orbit,limit};
export default class BuildLimit extends VoxelStage {
  protected override externalPack=false;
  override handlesTransition=true;
  private forge!:Forge;
  private take!:Take;
  private door=new Door();
  private focus=new T.Vector3();
  private copper!:Awaited<ReturnType<typeof lettering>>;
  protected override async build(){
    this.sun.shadow.mapSize.set(2048,2048);
    this.forge=new Forge(this);
    this.take=scenes[this.ctx.id](this.forge);
    this.copper=await lettering(this.ctx,this.forge);
  }
  protected override update(t:number){
    this.forge.clear();this.take.play(t);this.forge.update(t);
  }
  protected override lookAt(t:number){return this.take.look(t);}
  protected override preRender(t:number){
    this.copper(t,this.cam,this.cam.position.distanceTo(this.focus.set(...this.lastShot!.l)));
  }
  protected override shot(t:number){
    const a=this.take.lens(t);
    a.post={bloom:.38,bloomThreshold:1.18,halation:.115,vignette:.27,
      grade:{lift:[-.007,-.006,.003],gamma:[.97,.971,.986],gain:[1.065,1.025,1.045],saturation:1.28},...a.post};
    return a;
  }
  override render(f:Frame,out:T.WebGLRenderTarget){
    const post=super.render(f,out);
    if(f.under&&f.tin<1){
      this.door.draw(f,this.ctx.renderer,out,this.ctx.id);
      post.depthDof={enabled:false};
    }
    return post;
  }
  override dispose(){
    this.door.pass.dispose();
    this.forge.dispose();
    this.S.traverse(o=>{
      if(o instanceof T.Points){
        o.geometry.dispose();
        for(const material of Array.isArray(o.material)?o.material:[o.material])material.dispose();
      }
      if(o instanceof T.Mesh&&!(o.material instanceof Array)){
        o.material.dispose();
        if(o instanceof T.InstancedMesh)o.dispose();
      }
    });
    this.sun.shadow.dispose();super.dispose();
  }
}
