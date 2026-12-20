// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { FSPass } from '../../../engine/gl';
import { canvas, Stage, tex } from './bench';
import { FPS, SHOW_SYNC_CAPTIONS } from '../config';

type Word = {word:string; start:number; end:number; phrase:number};
export async function prepare() {
  const fonts=await Promise.all([
    new FontFace('Pilot','url(/fonts/Archivo-w620-900.ttf)',{weight:'900'}).load(),
    new FontFace('Caption','url(/fonts/Archivo-w1000-700.ttf)',{weight:'700'}).load()
  ]);
  fonts.forEach(f=>document.fonts.add(f));
  await document.fonts.ready;
  const response=await fetch('/data/child_lock_pilot/words.json');
  const {words}:{words:Word[]}=await response.json();
  if(words.length!==164) throw new Error('Missing pilot word alignment');
  return words;
}

// Depth-resolved defocus and a shutter sweep, then the unblurred review burn-in.
const optics=`
uniform sampler2D picture, zMap, sub;
uniform float focus, aperture, gain, run, pull, iris, flare;
uniform vec2 px;
float distanceAt(vec2 p) {
  return 5.6/(140.-texture(zMap,p).r*139.96);
}
void main(){
  vec2 uv=vUv, axis=uv-.5;
  float z=distanceAt(uv);
  float rad=min(15.,aperture*abs(1.-focus/z))+run*7.;
  vec3 col=texture(picture,uv).rgb;
  if(rad>.42){
    vec2 r=vec2(1.,0.);
    float weight=1.;
    for(int i=0;i<28;i++){
      float f=(float(i)+.5)/28.;
      r=mat2(-.7373688,.6754903,-.6754903,-.7373688)*r;
      vec2 q=uv+r*sqrt(f)*px*rad + (axis*.15+vec2(0.,pull*.045))*(f-.5)*run;
      float d=distanceAt(q);
      float w=mix(.03,1.,smoothstep(.1,1.,abs(1.-focus/d)*aperture+run*5.)+0.);
      w=max(w,step(z*.976,d));
      col+=texture(picture,q).rgb*w;
      weight+=w;
    }
    col/=weight;
  }
  col*=gain;
  col+=vec3(.72,.206,.046)*flare*exp(-4.*dot(axis,axis));
  col=col/(1.+col*.34);
  col=mix(col,vec3(.006,.012,.014),.31*exp(-9.*max(col.g,col.r)));
  col*=1.-.64*smoothstep(.17,.6,dot(axis,axis));
  col*=1.-iris*(1.-smoothstep(.0,.24,uv.y))*.63;
  vec2 subUV=(uv*vec2(1920.,1080.)-vec2(192.,66.))/vec2(1536.,128.);
  if(iris>.5 && subUV.y>0. && subUV.y<1. && subUV.x>0. && subUV.x<1.){
    vec4 word=texture(sub,subUV);
    col=mix(col,word.rgb,word.a);
  }
  fragColor=vec4(col,1.);
}`;

export class Lens {
  private c=canvas(1536,128);
  private sub=tex(this.c);
  private last='';
  private pass:FSPass;
  private width=0;
  target:T.WebGLRenderTarget;
  constructor(private words:Word[],w:number,h:number) {
    this.target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h),samples:4});
    this.sub.generateMipmaps=false;
    this.sub.minFilter=T.LinearFilter;
    this.pass=new FSPass(optics,{
      picture:{value:this.target.texture},zMap:{value:this.target.depthTexture},sub:{value:this.sub},
      focus:{value:0},aperture:{value:0},gain:{value:1},run:{value:0},pull:{value:0},
      iris:{value:0},flare:{value:0},px:{value:new T.Vector2(1/1920,1/1080)}
    });
  }
  private caption(t:number) {
    if(!SHOW_SYNC_CAPTIONS) return false;
    const frame=Math.round(t*FPS),at=frame/FPS;
    const active=this.words.find(w=>at>=w.start && at<w.end);
    const anchor=active??this.words.find(w=>at>=w.start-.055 && at<w.end+.16);
    if(!anchor) return false;
    const phrase=this.words.filter(w=>anchor.phrase===w.phrase);
    const id=`${anchor.phrase}:${active?.start}`;
    if(id!==this.last) {
      this.last=id;
      const c=this.c;
      c.clearRect(0,0,1536,128);
      c.font='700 48px Caption';
      c.textBaseline='middle'; c.lineJoin='round';
      const span=phrase.map(w=>c.measureText(w.word).width);
      this.width=span.reduce((a,b)=>a+b,0)+13*(span.length-1);
      let x=(1536-this.width)/2;
      if(x<10) throw new Error('Caption too wide: '+id);
      c.save();
      c.shadowColor='#080707'; c.shadowBlur=8; c.shadowOffsetY=3;
      c.fillStyle='rgba(10,12,13,.74)';
      c.beginPath(); c.roundRect(x-21,24,this.width+42,78,9); c.fill();
      c.restore();
      for(const [i,w] of phrase.entries()) {
        c.lineWidth=6; c.strokeStyle='rgba(9,9,8,.5)';
        c.strokeText(w.word,x,65);
        c.fillStyle=w===active?'#ffcb55':'#fffdf6';
        c.fillText(w.word,x,65);
        x+=span[i]+13;
      }
      this.sub.needsUpdate=true;
    }
    const probe=(window as any).__motion;
    if(probe?.probe && probe.textProbes && probe.recordText!==false) {
      const w=this.width;
      probe.textProbes.push({frameIdx:probe.currentFrameIdx??0,t,text:phrase.map(a=>a.word).join(' '),
        bbox:[960-w/2,925,960+w/2,973],fontFamily:'Caption',fontPx:48,hPct:4.44,globalAlpha:1,
        cx:960,cy:949,w,h:48,layerId:'pilot_review',isStroke:false,fillStyle:'#fffdf6'});
    }
    return true;
  }
  finish(gl:T.WebGLRenderer,out:T.WebGLRenderTarget,a:Stage,t:number,blur:number,pull:number,flare:number) {
    const u=this.pass.u;
    u.focus.value=a.focus;u.aperture.value=a.iris;u.gain.value=a.exposure;
    u.run.value=blur;u.pull.value=pull;u.flare.value=flare;
    u.iris.value=Number(this.caption(t));
    this.pass.render(gl,out,true);
    gl.resetState();
  }
  dispose() {this.sub.dispose();this.target.dispose();this.pass.dispose();}
}
