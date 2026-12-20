// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Scene,type Frame,type PostOverrides } from '../../engine/scene';
import { GLTFManager,type GLTFInstance } from '../../engine/gltf';
import { resolveAsset } from '../../engine/assets';
import { makeRT } from '../../engine/gl';
import { singularity } from './geodesic';
import { Solar,plume } from './metal';
import { debris,flight,s,sin,exp,max } from './flight';
import { glass,lockup } from './glass';

export default class Horizon extends Scene {
  space=new T.Scene();
  lens=new T.PerspectiveCamera(37,16/9,.18,34000);
  target=makeRT();
  optics=glass(this.target.texture);
  title=lockup();
  disk=singularity();
  light=new Solar();
  dust=debris();
  jets=plume();
  pin=new T.Vector3();
  ship!:GLTFInstance;
  override async init(){
    this.ship=await GLTFManager.instantiate(resolveAsset('vesper',this.ctx.project).url);
    this.ship.root.traverse(o=>{if((o as T.Mesh).isMesh)(o as T.Mesh).material=this.light.mat;});
    this.ship.root.add(this.jets.group);
    this.space.add(this.ship.root,this.dust.mesh);
  }
  override render(f:Frame,out:T.WebGLRenderTarget):PostOverrides{
    const t=T.MathUtils.clamp(f.t,0,27.985),r=this.ctx.renderer,auto=r.autoClear;
    r.autoClear=false;
    const cam=this.lens,{p,l,bank,fov,ox,oy,tilt,R,E,lux,j,heat,power}=flight(t);
    const rumble=.00029+.0019*s(13,20,t)*(1-s(21,21.42,t));
    cam.position.set(...p);cam.lookAt(...l);cam.rotateZ(bank+rumble*sin(t*57));cam.rotateX(rumble*sin(t*36.2));
    cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const b=this.disk.u;
    b.origin.value.set(ox,oy);b.roll.value=tilt;b.radius.value=R;b.elevation.value=E;b.clock.value=t;
    b.emission.value=lux;b.angleScale.value=Math.tan(fov*Math.PI/360)*2;
    const craft=this.ship.root;
    craft.visible=t<23.77;
    craft.scale.setScalar(max(.003,1-s(23.03,23.77,t)));
    craft.rotation.x=.09*sin(t*.68)+1.11*s(16.9,21.77,t);
    this.ship.part('centrifuge').rotation.x=.31*t-.31*max(0,t-21.21);
    const u=this.optics.u;
    u.signal.value=0;
    if(craft.visible){
      this.jets.group.visible=this.dust.mesh.visible=false;
      this.light.cast(this.space,r,t,heat,power);
      this.jets.group.visible=true;this.jets.u.power.value=power;this.jets.u.clock.value=t;
      this.dust.move(t,j,cam);
      this.pin.set(-71.6,0,0).project(cam);
      u.beacon.value.set(.5+.5*this.pin.x,.5+.5*this.pin.y);
      u.signal.value=power*(j===1?.63:j===4?1.42:j===5?1.-s(21.41,23.3,t):0);
    }else this.dust.mesh.visible=false;
    this.disk.render(r,this.target,true);
    if(craft.visible)r.render(this.space,cam);
    if(j===6){this.title.move(t);r.render(this.title.scene,this.title.camera);}
    u.t.value=t;u.lum.value=1+.53*exp(-Math.abs(t-21)*12);
    this.optics.render(r,out,true);r.autoClear=auto;r.resetState();
    return {toneMap:'aces',toneMapHue:.41,hud:0,frame:0,metricReadout:0,exposure:.97,bloom:.164,bloomThreshold:1.12,
      bloomRadius:.71,bloomKnee:.43,halation:.055,vignette:.39,ca:.49,grain:.024,blackPoint:.009};
  }
  override dispose(){
    this.ship.dispose();this.disk.dispose();this.light.dispose();this.target.dispose();this.optics.dispose();
    for(const scene of [this.space,this.title.scene])scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
  }
}
