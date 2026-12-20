// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Scene, type Frame} from '../../engine/scene';
import {FSPass} from '../../engine/gl';
import {Bench, Set as FilmSet, T, canvas, s, tex, unit} from './stage';

type Word={word:string,start:number,end:number,phrase:number};
type Shot={at:number,set:string,power:number};
type StageMap=Record<string,FilmSet>;
type Negative={shots:Shot[],words:Word[],captions:boolean,build:(b:Bench)=>StageMap};

// A depth-aware iris with a short radial shutter at changes in magnification.
const lens=`
uniform sampler2D film,depth,subtitle;
uniform float focus,aperture,gain,travel,flash,show;
float zAt(vec2 q){return 5.6/(140.-texture(depth,q).r*139.96);}
void main(){
  vec2 q=vUv, d=q-.5;
  float z=zAt(q), r=min(17.,aperture*abs(1.-focus/z));
  vec3 c=texture(film,q).rgb;
  if(r>.55 || travel>.01){
    vec2 n=vec2(.77,.638);
    float sum=1.;
    for(int k=0;k<24;k++){
      float u=(float(k)+.5)/24.;
      n=mat2(-.73737,.67549,-.67549,-.73737)*n;
      vec2 a=q+n*(r+travel*3.)*sqrt(u)/vec2(1920.,1080.)+d*travel*(u-.5)*.148;
      float dist=zAt(a);
      float v=max(step(z*.975,dist),smoothstep(.06,1.8,abs(1.-focus/dist)*aperture+travel));
      c+=texture(film,a).rgb*v;sum+=v;
    }
    c/=sum;
  }
  c*=gain;
  c+=flash*vec3(1.,.72,.39)*exp(-6.*dot(d,d));
  c=c/(1.+.42*c);
  c*=1.-.5*smoothstep(.12,.58,dot(d,d));
  vec2 sub=(q*vec2(1920.,1080.)-vec2(192.,66.))/vec2(1536.,128.);
  if(show>.5 && all(lessThan(abs(sub-.5),vec2(.5)))){
    vec4 ink=texture(subtitle,sub);
    c=mix(c,ink.rgb,ink.a);
  }
  fragColor=vec4(c,1.);
}`;

export function opening(def:Negative) {
  return class Opening extends Scene {
    private b!:Bench;
    private sets!:StageMap;
    private pass!:FSPass;
    private rt!:T.WebGLRenderTarget;
    private page=canvas(1536,128);
    private sub=tex(this.page);
    private current='';
    private width=0;
    override async init(){
      const {renderer,W,H}=this.ctx;
      const fonts=await Promise.all([['Pilot','Archivo-w620-900',900],['Caption','Archivo-w1000-700',700],
        ['Book','Cormorant-600',600],['Wide','Archivo-w1125-900',900]].map(
        ([name,file,w])=>new FontFace(String(name),`url(/fonts/${file}.ttf)`,{weight:String(w)}).load()));
      fonts.forEach(f=>document.fonts.add(f));
      await document.fonts.ready;
      this.b=new Bench(renderer);
      this.sets=def.build(this.b);
      this.rt=new T.WebGLRenderTarget(W,H,{samples:4,type:T.HalfFloatType,depthTexture:new T.DepthTexture(W,H)});
      this.sub.generateMipmaps=false;this.sub.minFilter=T.LinearFilter;
      this.pass=new FSPass(lens,{film:{value:this.rt.texture},depth:{value:this.rt.depthTexture},
        subtitle:{value:this.sub},focus:{value:0},aperture:{value:0},gain:{value:1},
        travel:{value:0},flash:{value:0},show:{value:0}});
    }
    private review(t:number) {
      if(!def.captions)return 0;
      const active=def.words.find(w=>t>=w.start && t<w.end);
      const key=active??def.words.find(w=>t>=w.start-.065 && t<w.end+.13);
      if(!key)return 0;
      const id=`${key.phrase}/${active?.start}`;
      const line=def.words.filter(w=>w.phrase===key.phrase);
      if(this.current!==id) {
        this.current=id;
        const c=this.page;
        c.clearRect(0,0,1536,128);
        c.font='700 48px Caption';c.textBaseline='middle';c.lineJoin='round';
        const widths=line.map(w=>c.measureText(w.word).width);
        this.width=widths.reduce((a,b)=>a+b,0)+13*(line.length-1);
        let x=(1536-this.width)/2;
        if(x<26)throw Error('Caption overflow: '+id);
        c.fillStyle='rgba(7,12,15,.91)';
        c.beginPath();c.roundRect(x-21,24,this.width+42,78,10);c.fill();
        for(const [j,w] of line.entries()) {
          c.lineWidth=6;c.strokeStyle='#0a1014';c.strokeText(w.word,x,65);
          c.fillStyle=w===active?'#ffcc52':'#fffdfb';
          c.fillText(w.word,x,65);x+=widths[j]+13;
        }
        this.sub.needsUpdate=true;
      }
      const motion=(window as any).__motion;
      if(motion?.probe && motion.textProbes && motion.recordText!==false) {
        const w=this.width;
        motion.textProbes.push({frameIdx:motion.currentFrameIdx??0,t,text:line.map(q=>q.word).join(' '),
          bbox:[960-w/2,925,960+w/2,973],fontFamily:'Caption',fontPx:48,hPct:4.44,globalAlpha:1,
          cx:960,cy:949,w,h:48,layerId:'review',isStroke:false,fillStyle:'#fffdfb'});
      }
      return 1;
    }
    private pose(t:number){
      const frame=Math.round(t*60)/60;
      const {shots}=def;
      let i=0;
      while(i+1<shots.length && frame>=shots[i+1].at)i++;
      const a=shots[i].at,b=shots[i+1]?.at??60;
      const stage=this.sets[shots[i].set];
      const u=unit(a,b,t);
      stage.play(t,i,.26*u+.74*u*u*(3-2*u));
      return {stage,frame,seam:Math.min(i?t-a:1,b===60?1:b-t)};
    }
    evaluateCamera(t:number){
      const {camera}=this.pose(t).stage;
      return {p:camera.position.toArray(),F:camera.getWorldDirection(new T.Vector3()).toArray()};
    }
    override render(f:Frame,out:T.WebGLRenderTarget){
      const {stage,frame,seam}=this.pose(f.lt);
      const gl=this.ctx.renderer;
      const {enabled,type}=gl.shadowMap;
      gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;
      gl.setRenderTarget(this.rt);gl.clear(true,true,true);
      gl.render(stage.scene,stage.camera);
      gl.shadowMap.enabled=enabled;gl.shadowMap.type=type;
      const q=this.pass.u;
      q.focus.value=stage.focus;q.aperture.value=stage.iris;q.gain.value=stage.exposure;
      q.travel.value=s(.14,0,seam)*.76;
      q.flash.value=stage.flare;
      q.show.value=this.review(frame);
      this.pass.render(gl,out,true);
      gl.resetState();
      return {frame:0,hud:0,grain:.031,ca:.29,vignette:.08,halation:.061,
        bloom:.115,bloomThreshold:.79,bloomKnee:.22,toneMap:'legacy' as const};
    }
    override dispose(){
      const dead=new Set<{dispose():void}>();
      for(const stage of Object.values(this.sets))stage.scene.traverse(o=>{
        if(o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite || o instanceof T.Line) {
          dead.add(o.geometry);
          for(const m of [o.material].flat()){
            dead.add(m);
            for(const value of Object.values(m))if(value instanceof T.Texture)dead.add(value);
          }
        }
        if(o instanceof T.DirectionalLight)dead.add(o.shadow);
      });
      dead.forEach(o=>o.dispose());
      this.b.env.dispose();this.rt.dispose();this.pass.dispose();this.sub.dispose();
    }
  };
}
