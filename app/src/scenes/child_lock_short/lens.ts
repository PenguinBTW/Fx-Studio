// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { FSPass } from '../../engine/gl';
import { s, Stage } from '../child_lock_pilot/studio/bench';
import { SHOW_SYNC_CAPTIONS } from './config';
import { Letterpress } from './print';

const shader=`
uniform sampler2D plate, picture, depthMap;
uniform vec4 paper;
uniform float focus, stop, rush, slide, ev, glow;
float depthAt(vec2 uv){return 5.6/(140.-texture(depthMap,uv).r*139.96);}
void main(){
  vec2 uv=vUv,axis=uv-vec2(.45,.57);
  float z=depthAt(uv);
  float radius=min(22.,stop*abs(1.-focus/z))+rush*6.;
  vec3 col=texture(picture,uv).rgb;
  if(radius>.45) {
    vec2 r=vec2(1.,0.);
    float count=1.;
    for(int i=0;i<28;i++){
      float f=(float(i)+.5)/28.;
      r=mat2(-.7373688,.6754903,-.6754903,-.7373688)*r;
      vec2 q=uv+r*sqrt(f)*radius/vec2(1080.,1920.)+(axis*.27+vec2(0.,slide*.085))*(f-.5)*rush;
      float d=depthAt(q);
      float w=max(step(z*.977,d),mix(.035,1.,smoothstep(.05,1.1,abs(1.-focus/d)*stop+rush*5.)));
      col+=texture(picture,q).rgb*w;
      count+=w;
    }
    col/=count;
  }
  col=col*ev+vec3(1.,.39,.08)*glow*exp(-6.*dot(axis,axis));
  col=col/(1.+col*.36);
  col=mix(col,vec3(.005,.012,.013),.24*exp(-9.*max(col.g,col.r)));
  col*=1.-.56*smoothstep(.18,.6,dot(axis,axis));
  if(paper.w>.1) {
    vec2 p=uv*vec2(1080.,1920.)-vec2(paper.x,1920.-paper.y);
    float c=cos(paper.z),d=sin(paper.z);
    vec2 a=mat2(c,d,-d,c)*p/(vec2(800.,202.)*paper.w);
    a.y+=.047*a.x*a.x;
    a.x*=1.+a.y*.021;
    vec2 st=.5+a;
    if(abs(a.y)<.76 && abs(a.x)<.5){
      float shadow=textureLod(plate,st+vec2(-.009,.075),4.5).a;
      col*=1.-shadow*.64;
      vec4 printInk=textureLod(plate,st,1.);
      float fold=1.04-.18*a.x-.08*cos(15.*a.x+.4)+.11*smoothstep(.44,.48,abs(a.x));
      col=mix(col,printInk.rgb*fold,printInk.a);
    }
  }
  fragColor=vec4(col,1.);
}`;

export class PortraitLens {
  private type=new Letterpress();
  private pass:FSPass;
  target:T.WebGLRenderTarget;
  constructor(w:number,h:number){
    this.target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h),samples:4});
    this.pass=new FSPass(shader,{plate:{value:this.type.map},picture:{value:this.target.texture},
      depthMap:{value:this.target.depthTexture},paper:{value:this.type.plate},focus:{value:0},stop:{value:0},
      rush:{value:0},slide:{value:0},ev:{value:1},glow:{value:0}});
  }
  finish(gl:T.WebGLRenderer,out:T.WebGLRenderTarget,a:Stage,t:number,at:number){
    if(SHOW_SYNC_CAPTIONS)this.type.at(t);
    const u=this.pass.u;
    const k=s(.142,0,Math.abs(t-at));
    u.rush.value=k*(at===5.48||at===22.9||at===33.76?1:.67);
    u.glow.value=k*(at===26.38?.57:at===10.65?.27:.09);
    u.slide.value=[1.05,5.48,39.16].includes(at)?1:at===25.36?-1:0;
    u.plate.value=this.type.map;
    u.focus.value=a.focus;u.stop.value=a.iris;u.ev.value=a.exposure*1.12;
    this.pass.render(gl,out,true);
    gl.resetState();
  }
  dispose(){this.type.dispose();this.target.dispose();this.pass.dispose();}
}
