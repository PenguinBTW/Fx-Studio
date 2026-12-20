// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Scene,type Frame} from '../../engine/scene';
import {FSPass} from '../../engine/gl';
import {Bench,T,Set as Stage,unit,s} from './stage';
import {Inserts,type Insert} from './inserts';

type Shot={id:string,set:string,at:number,mm:number,power:number};
type Edit={shots:Shot[],duration:number,captions:Insert[],stock:string};
export type Move=(a:Stage,id:string,u:number,mm:number,t:number,v:number)=>void;
export type Unit={stage:Stage,move:Move};
export function take(stage:Stage,move:Move):Unit{return {stage,move};}

const lens=`
uniform sampler2D image,zmap,ink;
uniform vec4 card;
uniform float focus,iris,ev,travel,flare;
float zAt(vec2 q){return 5.6/(140.-139.96*texture(zmap,q).r);}
void main(){
  vec2 q=vUv,d=q-vec2(.44,.59);
  float z=zAt(q),r=min(21.,iris*abs(1.-focus/z))+travel*4.;
  vec3 c=texture(image,q).rgb;
  if(r>.48){
    float sum=1.;vec2 n=vec2(0.,1.);
    for(int k=0;k<24;k++){
      float t=(float(k)+.5)/24.;
      n=mat2(-.73737,.67549,-.67549,-.73737)*n;
      vec2 a=q+n*sqrt(t)*r/vec2(1080.,1920.)+d*travel*(t-.5)*.19;
      float dist=zAt(a);
      float w=max(step(z*.974,dist),smoothstep(.04,1.8,abs(1.-focus/dist)*iris+travel));
      c+=texture(image,a).rgb*w;sum+=w;
    }
    c/=sum;
  }
  c=c*ev+flare*vec3(1.,.65,.32)*exp(-7.*dot(d,d));
  c=c/(1.+.4*c)*(1.-.47*smoothstep(.16,.68,dot(d,d)));
  if(card.w>.05){
    vec2 v=q*vec2(1080.,1920.)-vec2(card.x,1920.-card.y);
    float cs=cos(card.z),sn=sin(card.z);
    vec2 p=mat2(cs,sn,-sn,cs)*v/(card.w*vec2(800.,192.));
    p.y+=.032*p.x*p.x;
    if(abs(p.x)<.5&&abs(p.y)<.64){
      vec4 paper=textureLod(ink,.5+p,0.);
      c*=1.-.68*textureLod(ink,.5+p+vec2(-.006,.06),3.).a;
      c=mix(c,paper.rgb*(1.02-.16*p.x+.055*sin(p.x*14.)),paper.a);
    }
  }
  fragColor=vec4(c,1.);
}`;

export function portrait(edit:Edit,captions:boolean,build:(b:Bench)=>Record<string,Unit>){
  return class Film extends Scene{
    private b!:Bench;
    private sets!:Record<string,Unit>;
    private pass!:FSPass;
    private film!:T.WebGLRenderTarget;
    private type!:Inserts;
    override async init(){
      const {renderer,W,H}=this.ctx;
      await Promise.all([['Pilot','Archivo-w620-900','900'],['Wide','Archivo-w1125-900','900'],
        ['Caption','Archivo-w1000-700','700'],['Book','Cormorant-600','600']].map(async ([family,f,weight])=>{
        document.fonts.add(await new FontFace(family,`url(/fonts/${f}.ttf)`,{weight}).load());
      }));
      await document.fonts.ready;
      this.b=new Bench(renderer);this.sets=build(this.b);
      this.type=new Inserts(edit.captions,edit.stock);
      for(const {stage} of Object.values(this.sets))stage.camera.setViewOffset(1080,1920,65,185,1080,1920);
      this.film=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(W,H)});
      this.pass=new FSPass(lens,{image:{value:this.film.texture},zmap:{value:this.film.depthTexture},
        ink:{value:null},card:{value:this.type.rect},focus:{value:0},iris:{value:0},ev:{value:1},travel:{value:0},flare:{value:0}});
    }
    private pose(t:number){
      const frame=Math.round(t*60)/60;
      let j=0;
      while(edit.shots[j+1]?.at<=frame)j++;
      const shot=edit.shots[j],next=edit.shots[j+1]?.at??edit.duration;
      const v=unit(shot.at,next,t),u=.34*v+.66*v*v*(3-2*v);
      const {stage,move}=this.sets[shot.set];
      stage.flare=0;
      move(stage,shot.id,u,shot.mm,t,v);
      const gap=Math.min(j?t-shot.at:1,next===edit.duration?1:next-t);
      return {stage,travel:s(.114,0,gap)*(.28+.067*shot.power)};
    }
    evaluateCamera(t:number){
      const c=this.pose(t).stage.camera;
      return {p:c.position.toArray(),F:c.getWorldDirection(new T.Vector3()).toArray()};
    }
    override render(f:Frame,out:T.WebGLRenderTarget){
      const {stage,travel}=this.pose(f.lt),gl=this.ctx.renderer,shadow=gl.shadowMap;
      const {enabled,type}=shadow;
      shadow.enabled=true;shadow.type=T.PCFShadowMap;
      gl.setRenderTarget(this.film);gl.clear(true,true,true);gl.render(stage.scene,stage.camera);
      shadow.enabled=enabled;shadow.type=type;
      const q=this.pass.u;
      if(captions)q.ink.value=this.type.at(f.lt);
      q.focus.value=stage.focus;q.iris.value=stage.iris;q.ev.value=stage.exposure*1.09;
      q.travel.value=travel;q.flare.value=stage.flare;
      this.pass.render(gl,out,true);gl.resetState();
      return {frame:0,hud:0,grain:.028,ca:.24,vignette:.07,halation:.053,
        bloom:.106,bloomThreshold:.81,bloomKnee:.22,toneMap:'legacy' as const};
    }
    override dispose(){
      const dead=new Set<{dispose():void}>();
      for(const {stage} of Object.values(this.sets))stage.scene.traverse(o=>{
        if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Sprite||o instanceof T.Line){
          dead.add(o.geometry);
          for(const m of [o.material].flat()){
            dead.add(m);
            for(const x of Object.values(m))if(x instanceof T.Texture)dead.add(x);
          }
        }
        if(o instanceof T.DirectionalLight)dead.add(o.shadow);
      });
      dead.forEach(o=>o.dispose());this.type.dispose();this.b.env.dispose();this.film.dispose();this.pass.dispose();
    }
  };
}
