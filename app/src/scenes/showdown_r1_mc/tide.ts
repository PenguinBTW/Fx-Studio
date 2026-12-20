// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { resolveAsset } from '../../engine/assets';
import { GLTFManager, type GLTFInstance } from '../../engine/gltf';
import type { Frame } from '../../engine/scene';
import { LightField } from '../../engine/voxel/core/light';
import { smooth as s } from '../../engine/voxel/core/math';
import { VoxelCharacter } from '../../engine/voxel/render/character';
import { LOOKS, type Look } from '../../engine/voxel/render/looks';
import { PK } from '../../engine/voxel/render/particles';
import { VoxelStage } from '../../engine/voxel/render/stage';
import { act, airGate, camera, carp, keeper, pulse, seaGate } from './choreography';
import { currents, dial, Gate, signs, wardrobe } from './craft';
import { quay, reef } from './sets';
import { gardens } from './gardens';
import { westWind } from './wind';

const {sin,cos,PI}=Math;
const harbour:Look={...LOOKS.goldenHour!,lightDir:[-.52,.75,.29],light:[4.5,3.45,2.7],
  hemi:1.39,hemiSky:[.75,.82,1.24],sunDir:[.39,.35,-.89],fogDensity:.019,
  fog:[1.21,.65,.55],mid:[.54,.61,1],rays:.055,emisGain:1.48};
const deep:Look={...LOOKS.day!,lightDir:[.36,.84,.23],light:[2.9,5.2,5.03],hemi:1.73,
  blockLight:[.14,.84,1.14],zenith:[.02,.81,.9],mid:[.003,.35,.64],horizon:[.004,.23,.45],ground:[.002,.064,.15],
  hemiGround:[.05,.28,.56],hemiSky:[.55,1,1.43],fog:[.002,.137,.246],fogDensity:.049,
  clouds:0,sunDir:[.31,.44,-.81],sunDisc:[.7,2.1,2.4],halo:[.1,.89,.84],rays:.064};
const high:Look={...LOOKS.day!,lightDir:[-.58,.74,.39],light:[4.6,3.71,3.1],hemi:1.63,
  fog:[.63,.74,.98],fogDensity:.0097,zenith:[.035,.21,.83],mid:[.13,.73,1.19],horizon:[1.68,1.12,.91],
  ground:[.27,.55,.91],sunDir:[.47,.29,-.91],halo:[1.29,.66,.34],rays:.035};

export default class Tide extends VoxelStage {
  sets=[new T.Group(),new T.Group(),new T.Group()];
  kid=new VoxelCharacter({skin:0xffbc89,eyes:0x09516b,hair:0x34203c,hair2:0x562d45,cheeks:0xff8167,
    top:0x008587,top2:0x17d0be,tee:0xfff1bb,scarf:0xfa3532,bottom:0x202042,shoes:0x9e3424,
    beret:0xffb112,socks:0xffefde,longHair:true},764);
  sunfin!:GLTFInstance;
  portal!:Gate;
  pearl!:Gate;
  tick:((t:number)=>void)[]=[];
  mode=0;
  async build(){
    this.S.add(...this.sets,this.kid.root);
    const [a,b]=this.sets;
    for (const [i,g] of [quay(),reef(),gardens()].entries()){
      const field=LightField.fromGrids([g],{coveredSky:12});
      this.addGrid(g,{parent:this.sets[i],light:{field}});
    }
    this.portal=new Gate(a!,seaGate,1.51);
    this.pearl=new Gate(b!,airGate,3.15);
    this.tick.push(dial(a!),currents(b!),...signs(this.sets),wardrobe(this.kid),westWind(this.sets[2]!,this.fx));
    const underwater={value:0};
    for(const pass of [0,1] as const) {
      const mat=this.mats.get({pass}).mat, base=mat.onBeforeCompile;
      mat.onBeforeCompile=(shader,renderer)=>{
        base.call(mat,shader,renderer);
        shader.uniforms.submerged=underwater;
        shader.fragmentShader='uniform float submerged;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec2 st=vWorldV.xz+vWorldV.y*vec2(.65,.49);
          st+=.43*sin(2.4*st.yx+.94*uTime)+.25*cos(3.6*st.xy-.77*uTime);
          float v=sin(st.x*3.11+uTime)+cos(st.y*2.84-uTime)+sin(1.87*(st.x+st.y));
          outgoingLight+=submerged*vec3(.21,.78,.94)*pow(max(0.,1.-abs(v)*.36),12.)*(.17+diffuseColor.rgb);
          #include <opaque_fragment>`);
      };
    }
    this.submerged=underwater;
    this.sunfin=await GLTFManager.instantiate(resolveAsset('sunfin',this.ctx.project).url,{castShadow:true,receiveShadow:true});
    this.S.add(this.sunfin.root);
    const pigment=new T.MeshStandardMaterial({vertexColors:true,roughness:.5});
    pigment.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.31,.22,.13)+vec3(1.1,.52,.2)*pow(1.-abs(dot(normal,normalize(vViewPosition))),4.));`);
    };
    this.sunfin.root.traverse(o=>{if((o as T.Mesh).isMesh) (o as T.Mesh).material=pigment;});
    this.fx.field(PK.DUST,720,[29,19,30],[1,.84,.43],1.38,.045);
    this.fx.field(PK.PETAL,730,[26,19,28],[1,.41,.5],1,.066);
    for (const t of [2,4.32,24,25.91]) this.fx.burst([0,3.9,.17],t,115,PK.SPARK,
      {speed:3,life:1.02,size:.059,col:[1,.55,.11],gain:5});
  }
  override async init(){
    await super.init();
    const add=this.fx.meshes[0]!.material as T.ShaderMaterial;
    add.blending=T.CustomBlending;add.blendSrc=T.OneFactor;add.blendDst=T.OneFactor;
    add.blendSrcAlpha=T.ZeroFactor; add.blendDstAlpha=T.OneFactor;
    for(const m of this.fx.meshes){
      const mat=m.material as T.ShaderMaterial;
      mat.vertexShader=mat.vertexShader.replace('vA = a;', 'vA = a * smoothstep(.45, 1.5, length(cameraPosition-p));');
    }
  }
  submerged={value:0};
  lookAt(){return [harbour,deep,high][this.mode]!;}
  shot(t:number){
    const u=camera(this.mode,t);
    const flash=Math.exp(-Math.abs(t-12)*14);
    u.post={exposure:1.04+.054*pulse(t)+flash*1.3,bloom:.22+flash*.65,bloomThreshold:1.14,halation:.12,
      ca:.23,grain:.014,vignette:.36,blackPoint:.047,grade:{saturation:1.35,gain:[1.04,1.01,1.02],gamma:[.9,.91,.94],lift:[0,0,.001]}};
    return u;
  }
  update(t:number){
    const i=this.mode;
    this.submerged.value=+(i===1);
    this.sets.forEach((g,j)=>{g.visible=i===j;});
    const {pl,pose}=keeper(i,t);
    this.kid.set(pl,pose,1,.39);this.kid.u.uRim.value=.21;
    const blink=[.48,2.23,7.32,13.47,18.87,25.13].some(a=>t>a&&t<a+.097);
    this.kid.setFace(blink?'blink':t>26.7||i===2?'smile':t>3.14&&t<9.34?'surprise':'open');
    this.kid.visible=i===0||i===1&&t>=5.26&&t<11.27||i===2&&t>=11.52&&t<23.35;
    const fish=carp(i,t);
    const root=this.sunfin.root;
    root.position.set(...fish.p);root.rotation.set(fish.pitch,fish.yaw,fish.roll,'YXZ');root.scale.setScalar(fish.scale);
    root.visible=fish.scale>.001&&(i!==2||t>=11.52&&t<23.35);
    for (const side of [-1,1]){
      const id=side<0?'port':'starboard';
      this.sunfin.part('tail'+id).rotation.set(.17*sin(7*t+side),.59*sin(7*t),.18*cos(7*t));
      this.sunfin.part('fin'+id).rotation.z=side*.51*sin(t*8);
      const wing=this.sunfin.part('wing'+id);
      wing.visible=i===2;wing.scale.setScalar(.016+.984*s(12,12.55,t));
      wing.rotation.z=side*(.42*sin(PI*2*t-.85)-.08);
    }
    this.fx.u.uScale.value=i===1?.45:1;
  }
  override render(f:Frame,out:T.WebGLRenderTarget){
    const t=f.t,world=act(t);
    for (const fn of this.tick) fn(t);
    // The lens always contains the actual performance. Match screen rays before the bezel goes out of shot.
    if(world===0){
      this.mode=t<6?1:2;
      this.pearl.screen.visible=false;
      super.render(f,this.portal.rt);
      this.portal.set(t,s(4.86,5.77,t)*(1-s(22.27,23.31,t)));
    }
    if(world===1){
      this.pearl.screen.visible=t>9.51;
      if(this.pearl.screen.visible){
        this.mode=2;super.render(f,this.pearl.rt);
        this.pearl.set(t,s(11.37,11.96,t),s(9.51,10.86,t));
      }
    }
    this.mode=world;
    return super.render(f,out);
  }
  override dispose(){
    this.portal.rt.dispose();this.pearl.rt.dispose();
    this.sunfin.dispose();
    for(const map of Object.values(this.kid.faces))map.dispose();
    this.S.traverse(o=>{if(o instanceof T.Mesh && o.material instanceof T.Material)o.material.dispose();});
    super.dispose();
  }
}
