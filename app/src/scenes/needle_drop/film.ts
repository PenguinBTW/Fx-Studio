// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {makeRT,W,H} from '../../engine/gl';
import {norm,sub} from '../../engine/voxel/core/math';
import {VoxelStage} from '../../engine/voxel/render/stage';
import {LOOKS,lerpLook,type Look} from '../../engine/voxel/render/looks';
import {PK} from '../../engine/voxel/render/particles';
import {T,s,hit,mesh} from './studio';
import {shop} from './shop';
import {summer} from './summer';
import {lens,garden} from './camera';
import {switchAt} from './cast';
import {lyrics,report} from './type';

const room:Look={...LOOKS.goldenHour,light:[3.32,2.47,1.72],lightDir:[.714,.582,.385],
  fogDensity:.102,fog:[.123,.039,.061],hemi:1.61,hemiSky:[.89,.91,1.13],hemiGround:[.56,.32,.36],
  minLight:.23,flatAmb:[.051,.049,.086],emisGain:2.03,rays:0,clouds:0,
  post:{...LOOKS.day.post,bloom:.257,bloomThreshold:1.22,bloomRadius:.96,halation:.117,grain:.015,
    ca:.16,vignette:.351,gradeStage:'display',grade:{lift:[-.041,-.038,-.027],gamma:[.96,.96,.99],
      gain:[1.06,1.069,1.09],saturation:1.142}}};
const sun:Look={...LOOKS.day,light:[4.23,3.485,2.369],lightDir:[-.52,.698,.451],
  zenith:[.051,.337,.863],mid:[.157,.673,1.07],horizon:[1.64,1.263,.798],sunDir:[-.561,.242,-.756],
  glow:[1.79,.939,.317],fog:[.437,.74,.871],fogDensity:.019,
  hemi:1.611,hemiSky:[.713,1.007,1.197],hemiGround:[.66,.39,.317],clouds:1,
  flatAmb:[.064,.074,.061],emisGain:1.66,rays:.079,post:{...room.post,bloom:.171,halation:.07,vignette:.254}};

export default class Film extends VoxelStage {
  protected override externalPack=false;
  private shop=shop();
  private park=summer();
  private inner=new T.PerspectiveCamera();
  private through=makeRT();
  private iris!:T.Mesh;
  private title!:Awaited<ReturnType<typeof lyrics>>;
  evaluateCamera(t:number){
    const {p,l}=lens(t);
    return {p,F:norm(sub(l,p))};
  }
  protected override async build(){
    for(const a of [this.shop.set,this.park]){
      this.S.add(a.root);
      for(const {grid,node} of a.grids)this.addGrid(grid,{parent:node});
    }
    this.title=await lyrics(this.shop.set,this.park,this.ctx.lyrics);
    this.iris=mesh(this.shop.aperture,new T.CircleGeometry(2.354,96),new T.ShaderMaterial({
      uniforms:{garden:{value:this.through.texture}},
      vertexShader:`varying vec4 clip; void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);clip=gl_Position;}`,
      fragmentShader:`uniform sampler2D garden; varying vec4 clip; void main(){gl_FragColor=texture2D(garden,.5+.5*clip.xy/clip.w);}`,
    }));
    this.iris.castShadow=false;
    this.fx.field(PK.DUST,670,[6,4,5],[1,.79,.42],2,.007);
    for(const i of [-1,1]){
      this.fx.burst([.644*i,.378,.344],1.96,54,PK.SPARK,
        {speed:2.43,dir:[i,.676,0],spread:.64,life:.61,size:.022,col:[1,.5,.072],gain:4});
    }
    this.fx.burst([.69,1.95,.16],8.124,47,PK.SPARK,
      {speed:3.41,dir:[0,1,0],spread:.76,life:.63,size:.048,col:[1,.674,.044],gain:5});
  }
  protected override lookAt(t:number){
    const a={...lerpLook(room,sun,s(5.825,switchAt,t))};
    a.fogDensity=t<switchAt?room.fogDensity:sun.fogDensity*(1-.969*s(8.464,10.587,t));
    a.rays*=1-s(8.78,9.21,t);
    return a;
  }
  protected override shot(t:number){return lens(t);}
  protected override update(t:number){
    const {set}=this.shop;
    set.root.visible=t<switchAt;
    this.park.root.visible=!set.root.visible;
    if(set.root.visible)set.pose(t);
    if(t>5.37)this.park.pose(t);
    this.iris.visible=t>5.394;
    this.fx.u.uScale.value=1-s(5.71,5.944,t)+s(6.19,6.68,t)*(1-s(8.61,9.46,t));
    this.iris.scale.setScalar(.003+.997*s(5.394,5.788,t));
    this.sun.shadow.normalBias=t<switchAt?.0021:.029;
    this.sun.intensity*=1+.12*hit(t,1.599)+.088*hit(t,2.919);
  }
  protected override preRender(t:number){
    report(this.title,this.cam,t);
    if(t<=5.394||t>=switchAt)return;
    // The last frame on the earcup and the first frame in the garden are
    // sampled from the same camera track. No dissolve or pre-recorded plate.
    const r=this.ctx.renderer,prior=r.getRenderTarget();
    this.shop.set.root.visible=false;this.park.root.visible=true;
    this.placeCamera(garden(t),this.inner,W/H);
    this.applyLook(sun);this.sky.update(t,this.inner);
    this.fitShadow([0,0,0],30,new T.Vector3(...sun.lightDir).normalize());
    this.sun.shadow.normalBias=.029;
    r.setRenderTarget(this.through);r.setClearColor(0,1);r.clear();r.render(this.S,this.inner);
    r.setRenderTarget(prior);r.resetState();
    this.applyLook(this.look);this.sky.update(t,this.cam);
    this.fitShadow([1,0,-1.6],5.6,new T.Vector3(...this.look.lightDir).normalize());
    this.sun.shadow.normalBias=.0021;
    this.shop.set.root.visible=true;this.park.root.visible=false;
  }
  override dispose(){this.through.dispose();super.dispose();}
}
