// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { H, W } from '../../engine/gl';
import { VoxelStage, type Shot } from '../../engine/voxel/render/stage';
import { LOOKS, lerpLook, type Look } from '../../engine/voxel/render/looks';
import { smooth as s, type V3 } from '../../engine/voxel/core/math';
import { textEnv } from '../icefairy/lib/text3d';
import { attic, ROOM, DESK } from './sets/attic';
import { canal, wake } from './sets/canal';
import { Beetle, reader } from './fx/cast';
import { garland, festival, bedroomLights } from './fx/lights';
import { lettering } from './fx/letters';
import { CanalMirror, glass } from './fx/optics';
import { bindery } from './fx/bindery';
import { bugAt, HOME, interior, kick, lastBug, portrait, roost, townCam, visit } from './timeline';
import { ferry } from './sets/garden';
import { journey, skyAt } from './dream/journey';
import { DIAL, END, SKY, realm, shotAt, timeAt } from './dream/route';
import { windows } from './dream/windows';

const night:Look={
  ...LOOKS.nightSnow, zenith:[.009,.014,.086],mid:[.022,.084,.295],horizon:[.03,.31,.425],
  moonDir:[.54,.39,-1],moonSize:.056,moonDisc:[2.1,2.8,3.1],stars:1.3,
  light:[1.42,2.3,4.32],lightDir:[.55,.85,-.47],hemi:.99,hemiSky:[.42,.59,1.18],hemiGround:[.48,.24,.37],
  flatAmb:[.049,.061,.12],emisGain:2.54,clouds:.35,fogDensity:.0124,fog:[.019,.121,.244],
  post:{...LOOKS.nightSnow.post,bloom:.39,bloomThreshold:1.3,bloomRadius:.65,vignette:.34,halation:.096,grain:.016,ca:.21,
    grade:{gain:[1.05,1.03,1.02],lift:[.001,-.003,.005],gamma:[.97,.97,.98],saturation:1.22}},
};
const awake:Look={...night, mid:[.035,.03,.185],horizon:[.64,.16,.186],fog:[.108,.035,.137],
  light:[3.39,1.68,2.52],hemi:1.28,emisGain:4.4,flatAmb:[.134,.058,.042], fogDensity:.0088,
  moonDir:[.652,.48,-1],cloud:[.45,.107,.19],cloudShade:[.19,.106,.366],clouds:.46,post:{...night.post,bloom:.385}};
const bedroom:Look={...night,light:[1.51,1.71,3.55],lightDir:[-.63,.54,-.67],hemiSky:[.45,.46,.72],hemi:1.23,
  hemiGround:[.46,.23,.18],fog:[.024,.039,.126],fogDensity:.077,moonDir:[-.16,.21,-1],
  post:{...night.post,bloom:.32,vignette:.38}};

export default class Nightlight extends VoxelStage {
  private dream!:Awaited<ReturnType<typeof journey>>;
  private window!:ReturnType<typeof windows>;
  private short=!!this.ctx.params.short;
  private souvenir=new T.Group();
  private room=new T.Group();
  private city=new T.Group();
  private portal!:Awaited<ReturnType<typeof glass>>;
  private river!:CanalMirror;
  private child!:ReturnType<typeof reader>;
  private lights!:(t:number)=>void;
  private roomLights!:(t:number,p:V3)=>void;
  private type!:(t:number)=>void;
  private binding!:(t:number)=>void;
  private fly=new Beetle(this.city);
  private pet=new Beetle(this.room);
  private glow=new T.PointLight(0xffb535,1,6,1.6);
  private lamp=new T.PointLight(0xff974c,1,5,1.45);
  private nightlight=new T.PointLight(0x54edff,1,3.1,1.65);
  private spark=new T.PointLight(0xffac41,1,1.25,1.45);
  private inner=new T.PerspectiveCamera();

  protected async build() {
    this.S.add(this.city,this.room);
    const {g,cords}=canal(), {room,desk}=attic();
    this.addGrid(g,{parent:this.city,emisWindow:wake});
    this.addGrid(room,{parent:this.room}).scale.setScalar(ROOM);
    this.addGrid(desk,{parent:this.room}).scale.setScalar(DESK);
    this.river=new CanalMirror(this.city);
    const env=await textEnv(this.ctx.renderer);
    this.portal=await glass(this.room,'lanternfall',env);
    this.room.add(this.souvenir);
    const keepsake=this.addGrid(ferry(),{parent:this.souvenir,constLight:[15,4]});
    keepsake.scale.setScalar(.0088);
    keepsake.rotation.y=1.17;
    this.souvenir.position.set(-.64,1.232,.453);
    this.dream=await journey(this,env,this.ctx.lyrics,this.short,W<H);
    this.window=windows(this.dream.root,this.portal.rt.texture);
    this.binding=bindery(this.room,env);
    this.type=await lettering(this,this.room,this.city);
    this.lights=festival(this.city);
    this.child=reader(this.room);this.roomLights=bedroomLights(this.room);
    garland(this.city,cords);
    garland(this.room,[[[-4.6,3.9,-3.82],[.23,3.52,-4.08],.79],[[.23,3.52,-4.08],[5.3,3.85,-3.1],.88],
      [[-4.7,2.55,-3.25],[3.81,2.98,-3.72],1.28]],true);
    this.city.add(this.glow);
    this.room.add(this.lamp,this.nightlight,this.spark);
    this.lamp.position.set(-1.89,2.5,.47);
    this.nightlight.position.set(.05,1.83,.78);
    const amber=new T.PointLight(0xff9834,3.4,5,1.4);
    amber.position.set(1.85,2.1,-.33);this.room.add(amber);
    const edge=new T.PointLight(0xff572c,2.81,4.1,1.6);
    edge.position.set(-1.17,2.96,-1.93);this.room.add(edge);
  }

  private townLook(t:number) {
    return lerpLook(night,awake,s(10.86,12.24,t));
  }
  override worldTime(t:number) {return timeAt(t,this.short);}
  protected override lookAt(_t:number,t:number){
    const id=realm(t,this.short);
    return id==='opening'||id==='home' ? interior(t)?this.townLook(t):bedroom : skyAt(t);
  }

  protected override update(local:number,wt:number) {
    const sound=this.ctx.audio.sample(local);
    this.dream.tick(wt,.82*sound.kick+.34*sound.snare+.36*sound.high);
    this.souvenir.visible=wt>=END;
    if(this.dream.root.visible) {
      this.room.visible=this.city.visible=false;
      this.river.water.visible=realm(wt,this.short)==='pool';
      if(this.river.water.visible)this.S.add(this.river.water);
      return;
    }
    this.river.water.visible=true;
    if(this.river.water.parent!==this.city)this.city.add(this.river.water);
    const t=wt>=END?16.35+(wt-END)*.64:local;
    this.room.visible=!interior(t);this.city.visible=!this.room.visible;
    this.type(t);this.lights(t);
    const start=t<5.3, p=start?bugAt(t):lastBug(t);
    this.fly.root.visible=start && t<4.6 || t>13.64 && t<HOME;
    const size=start?1.43*(1-s(4.27,4.61,t)):1.86*s(13.64,13.97,t);
    this.fly.set(t,p,size,start?.19+.42*Math.sin(3.54*t)+3.2*s(2.3,3.19,t):3.14+.25*Math.sin(5*t)*(1-s(14.2,14.48,t)),.19*Math.sin(5*t));
    this.glow.position.set(...p);this.glow.intensity=this.fly.root.visible?2.48*size:0;
    const returning=t>=HOME;
    this.pet.root.visible=returning || (t>4.35 && t<8.41);
    if(this.room.visible) {
      this.binding(t);
      const head=this.child.update(t), b=returning?roost(t,head):visit(t);
      const hatch=s(4.35,4.6,t)*(1-s(8.13,8.41,t));
      if(returning) this.pet.land(t,b,head,HOME);
      else this.pet.set(t,b,.193*hatch,-1.03+1.65*s(4.9,5.65,t)+.27*Math.sin(t*6),.14*Math.sin(7*t),.71*(s(5.41,5.79,t)-s(7.16,7.65,t)));
      this.spark.position.set(...b);
      this.spark.intensity=returning?.31*s(HOME,15.56,t):.29*hatch;
      this.roomLights(t,b);
      this.lamp.intensity=4.21+.23*Math.sin(t*3.2)+kick(t)*.64-2.96*s(14.61,15.54,t);
      this.nightlight.intensity=.55+.365*kick(t)+.12*Math.cos(t*4.7);
    }
  }

  protected shot(_t:number,t:number):Shot {
    const a=shotAt(t,this.short,W<H), dt=Math.abs(t-HOME);
    const approach=this.short?0:s(24.65,26.15,t)*(t<DIAL?1:0)+s(68.53,69.1,t)*(t<SKY?1:0);
    if(approach)a.aperture=(a.aperture??0)*(1-approach);
    return {...a,post:{flash:.37*(1-s(.009,.056,dt)),fade:s(91.78,92.04,t)}};
  }

  protected override preRender(local:number,wt:number) {
    const r=this.ctx.renderer;
    this.dream.seams(wt,this.cam);
    if(this.dream.root.visible) {
      const next=this.short?undefined:this.window(wt);
      if(next!==undefined){
        const c=shotAt(next,false,false),L=skyAt(next);
        this.window(next);
        this.river.water.visible=false;
        this.dream.tick(wt,.38,next);
        this.placeCamera(c,this.inner,this.cam.aspect);
        this.applyLook(L);this.sky.update(wt,this.inner);
        this.fitShadow(c.l,c.shadowExt!,new T.Vector3(...L.lightDir).normalize());
        r.setRenderTarget(this.portal.rt);r.clear(true,true,true);r.render(this.S,this.inner);
        r.resetState();
        this.update(local,wt);this.window(wt);
        this.applyLook(this.look);this.sky.update(local,this.cam);
        this.fitShadow(this.lastShot!.l,this.lastShot!.shadowExt!,new T.Vector3(...this.look.lightDir).normalize());
      }
      if(this.river.water.visible) {this.river.draw(r,this.S,this.cam,wt);r.resetState();}
      return;
    }
    const t=wt>=END?16.35+(wt-END)*.64:local;
    if(interior(t)){
      this.river.draw(r,this.S,this.cam,t);
    } else {
      const c=W<H?portrait(t,townCam(t),true):townCam(t), L=this.townLook(t);
      this.portal.update(this.cam);
      this.room.visible=false;this.city.visible=true;
      this.placeCamera(c,this.inner,this.cam.aspect);
      this.applyLook(L);this.sky.update(t,this.inner);
      this.fitShadow(c.shadowAt!,54,new T.Vector3(...L.lightDir).normalize());
      this.river.draw(r,this.S,this.inner,t);
      r.setRenderTarget(this.portal.rt);r.clear(true,true,true);r.render(this.S,this.inner);
      this.city.visible=false;this.room.visible=true;
      this.applyLook(bedroom);this.sky.update(t,this.cam);
      const primary=this.lastShot!;
      this.fitShadow(primary.l,primary.shadowExt!,new T.Vector3(...bedroom.lightDir).normalize());
    }
    r.resetState();
  }

  override dispose() {
    this.dream.dispose();
    this.child.dispose();
    this.portal.rt.dispose();this.portal.model.dispose();this.river.rt.dispose();
    this.S.traverse(o=>{
      if(o instanceof T.Mesh) {
        if(o instanceof T.InstancedMesh)o.dispose();
        for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();
      }
    });
    super.dispose();
  }
}
