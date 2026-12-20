// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Scene,type Frame,type PostOverrides } from '../../engine/scene';
import { resolveAsset } from '../../engine/assets';
import { GLTFManager, type GLTFInstance } from '../../engine/gltf';
import { makeRT, FSPass } from '../../engine/gl';
import { actor,shoot,shot,exp,abs } from './acting';
import { Brush } from './brush';
import { sky,catenary,atmosphere } from './railway';
import { finish } from './title';

export default class Skybreak extends Scene {
  field=new T.Scene();
  cam=new T.PerspectiveCamera(38,16/9,.025,450);
  bed=makeRT();
  matte!:FSPass;
  line=catenary();
  runner!:GLTFInstance;
  pose!:ReturnType<typeof actor>;
  hit=new T.Vector3();
  eye=new T.Vector3();
  ink=new Brush();
  marks:Record<string,T.Vector3[]>={suneye:[],nearHand:[],profile:[]};
  finish=finish(this.bed.texture);
  override async init(){
    const [asset,plate]=await Promise.all([
      GLTFManager.instantiate(resolveAsset('kite',this.ctx.project).url),
      new T.TextureLoader().loadAsync(new URL('./thunderhead.jpg',import.meta.url).href),
    ]);
    plate.colorSpace=T.SRGBColorSpace;
    this.matte=sky(plate);
    this.runner=asset;this.pose=actor(asset);
    this.field.add(this.line.fixed,this.line.groups,this.line.near,this.runner.root,this.ink.mesh);
    for(let q=0;q<=264;q++){
      this.pose(q/12,shot(q/12));
      for(const id of Object.keys(this.marks))this.marks[id].push(this.runner.part(id).getWorldPosition(new T.Vector3()));
    }
    this.field.fog=new T.FogExp2(0x817dac,.017);
  }
  override render(f:Frame,out:T.WebGLRenderTarget):PostOverrides {
    const t=Math.min(21.99,Math.max(0,f.t)),j=shot(t),r=this.ctx.renderer;
    this.pose(t,j);shoot(this.cam,t,j,this.marks);
    this.hit.set(.11,-.32,0);
    this.runner.part('nearHand').localToWorld(this.hit).project(this.cam);
    this.runner.part('suneye').getWorldPosition(this.eye).project(this.cam);
    this.ink.draw(t,j,this.hit,this.eye);
    this.finish.u.t.value=t;this.finish.u.j.value=j;
    this.finish.u.drag.value=[8,8.91,10.4,12.32,12.71,13.6,14.45].reduce((a,b)=>a+.87*exp(-abs(t-b)*23),0);
    this.line.move(t,j);atmosphere(this.matte,t,j,this.cam,this.hit);
    const auto=r.autoClear;r.autoClear=false;
    this.matte.render(r,this.bed,true);
    r.render(this.field,this.cam);
    this.finish.render(r,out,true);r.autoClear=auto;r.resetState();
    if(j===8)return {toneMap:'legacy',exposure:1,hud:0,frame:0,metricReadout:0,ca:0,bloom:0,halation:0,grain:0,vignette:0};
    return {toneMap:'legacy',exposure:1,hud:0,frame:0,metricReadout:0,ca:.29,bloom:.19,bloomThreshold:1.13,
      halation:.11,grain:.039,vignette:.28};
  }
  override dispose(){
    this.matte.u.skyTex.value.dispose();this.matte.dispose();this.bed.dispose();this.finish.u.logo.value.dispose();this.finish.dispose();
    this.field.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.dispose();}});
    this.runner.dispose();
  }
}
