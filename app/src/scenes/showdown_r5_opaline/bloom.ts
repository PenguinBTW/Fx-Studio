// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { GLTFManager,type GLTFInstance } from '../../engine/gltf';
import { resolveAsset } from '../../engine/assets';
import { Scene,type Frame,type PostOverrides } from '../../engine/scene';
import { makeRT,SS_TAP } from '../../engine/gl';
import { bokeh,crystal,garden } from './crystal';
import { glitter,lilies,mirror,s } from './lake';
import { pose,swarm } from './wings';

const taps=[[.125,-.375],[.375,.125],[-.125,.375],[-.375,-.125]];

export default class Opaline extends Scene {
  cam=new T.PerspectiveCamera(36,16/9,.03,240);
  world=new T.Scene();
  island=new T.Group();
  atlas=new T.Group();
  jewels=crystal();
  model!:GLTFInstance;
  open!:ReturnType<typeof lilies>;
  swarm=swarm();
  dust=glitter();
  night=garden();
  reflection=makeRT(960,540);
  pond=mirror(this.reflection.texture);
  plate=makeRT(1920,1080,{depthTexture:true});
  lens=bokeh(this.plate);
  override async init(){
    this.model=await GLTFManager.instantiate(resolveAsset('atlas',this.ctx.project).url);
    this.model.root.traverse(o=>{if((o as T.Mesh).isMesh)(o as T.Mesh).material=this.jewels;});
    const wing=this.model.part('cloisonne'),other=wing.clone();
    other.scale.x=-1;
    this.atlas.add(wing,other,this.model.part('diadem'));
    this.open=lilies(this.model.part('quartz') as T.Mesh,this.model.part('stamens') as T.Mesh,this.island);
    this.island.add(this.atlas,this.swarm,this.dust);
    this.world.add(this.island,this.pond);
  }
  override render(f:Frame,out:T.WebGLRenderTarget):PostOverrides{
    const t=Math.min(14.99,Math.max(0,f.t)),r=this.ctx.renderer,auto=r.autoClear;r.autoClear=false;
    this.open(t);
    const {focus,aperture}=pose(t,this.atlas,this.cam);
    // Rotate the sample grid across the four shutter taps to resolve fine gold wire and distant wings.
    const tap=taps[SS_TAP.value];
    if(tap){
      const projection=this.cam.projectionMatrix;
      projection.elements[8]+=2*tap[0]/this.plate.width;
      projection.elements[9]+=2*tap[1]/this.plate.height;
      this.cam.projectionMatrixInverse.copy(projection).invert();
    }
    this.lens.u.focus.value=focus;this.lens.u.aperture.value=aperture;
    this.jewels.uniforms.clock.value=t;
    this.jewels.uniforms.pulse.value=t<4.7?4.23*s(0,3.81,t):((t-4.7)*1.92)%4.8-.47;
    for(const p of [this.swarm,this.dust]){
      p.material.uniforms.clock.value=t;p.material.uniforms.heart.value.copy(this.atlas.position);
    }
    this.pond.material.uniforms.clock.value=t;
    const sky=this.night.u;
    sky.inv.value.multiplyMatrices(this.cam.matrixWorld,this.cam.projectionMatrixInverse);
    sky.cam.value.copy(this.cam.position);sky.clock.value=t;
    this.island.scale.y=-1;this.pond.visible=false;
    this.night.render(r,this.reflection,true);r.render(this.world,this.cam);
    this.island.scale.y=1;this.pond.visible=true;
    this.night.render(r,this.plate,true);r.render(this.world,this.cam);
    this.lens.render(r,out,true);r.autoClear=auto;r.resetState();
    return {hud:0,frame:0,metricReadout:0,exposure:.83,toneMap:'aces',toneMapHue:.56,blackPoint:.016,bloom:.19,
      bloomRadius:.73,bloomThreshold:1.13,ca:.42,grain:.024,vignette:.39,halation:.061};
  }
  override dispose(){
    this.model.dispose();this.jewels.dispose();this.night.dispose();this.plate.dispose();this.lens.dispose();this.reflection.dispose();
    this.world.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
  }
}
