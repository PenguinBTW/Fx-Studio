// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { FSPass, makeRT, W, H } from '../../engine/gl';
import type { Cover } from './marks';

const styles:Cover[]=['ripple','paper','petal','cream','leaf','print','sun','ink','surface','binding','model'];
// Both sides are live, including shadows, underneath the moving boundary.
// Work in lens-height units; the last pixel must turn even on a 16:9 corner.
export class Door {
  a=makeRT(W,H,{depthTexture:true});
  b=makeRT(W,H,{depthTexture:true});
  pass=new FSPass(`
    uniform sampler2D lastView,nextView,lastDepth,nextDepth;
    uniform float k,aspect;
    uniform int style;
    float salt(vec2 p) {return fract(sin(dot(p,vec2(28.25,57.84)))*883.17);}
    void main(){
      vec2 ratio=vec2(aspect,1.), p=(vUv-.5)*ratio;
      float farCorner=length(ratio)*.5;
      float r=length(p)/farCorner,a=atan(p.y,p.x+.00001);
      float field=r, band=.036, sweep=k*1.27-.12;
      vec2 delta=vec2(0.);
      vec3 edge=vec3(1.3,.91,.56);
      float hard=1.;
      if(style==0) {
        vec2 id=floor((p+vec2(.02,.12))*18.);
        float q=length(id+.5)/(farCorner*18.+2.);
        field=q*.89+.083*salt(id);
        float h=1.-smoothstep(.0,.16,abs(field-sweep));
        delta=vec2(.026*sin(.7*id.y),.14*cos(.35*id.x))*h;
        band=.053;edge=vec3(.55,1.44,1.79);
      }else if(style==1){
        field=.84*vUv.x+.16*vUv.y+.028*salt(floor(vUv*vec2(5.,78.)));
        band=.022;
      }else if(style==2){
        field=r*.88*(1.-.126*cos(5.*a+k*2.));
        edge=vec3(1.67,.052,.056);band=.11;
      }else if(style==3){
        field=r*.88+.067*sin(a*3.-19.*r-k*3.);
        float b=sin(k*3.14159)*.43*(1.-smoothstep(.1,1.,r));
        delta=mat2(cos(b),sin(b),-sin(b),cos(b))*p-p;
        band=.07;edge=vec3(1.29,.73,.32);
      }else if(style==4){
        field=.88*vUv.x+.07*vUv.y+.07*salt(floor(p*vec2(6.,22.)));
        edge=vec3(.42,.64,.12);band=.062;
        delta=vec2(.046,0.)*(1.-smoothstep(.02,.23,abs(sweep-field)));
      }else if(style==5){
        vec2 u=abs(2.*vUv-1.);
        field=max(u.x,u.y);
        edge=vec3(1.74,1.5,1.06);band=.048;
        delta=p*.084*sin(k*3.14159);
      }else if(style==6){
        field=.5+.34*(vUv.y-.5)-.4*p.x;
        band=.26;edge=vec3(1.89,.92,.37);hard=.36;
      }else if(style==8){
        // Look through the moving meniscus instead of shattering the frame.
        field=.82*vUv.y+.042*sin(p.x*8.+2.*k)+.017*sin(23.*p.x-8.*k);
        float depth=field-sweep;
        float refraction=exp(-abs(depth)*15.);
        delta=vec2(.009*sin(45.*p.x+32.*depth),.07*cos(19.*depth))*refraction;
        band=.013;edge=vec3(.68,1.43,1.64);hard=.36;
      }else if(style==9){
        // Fine pencil hatch catches at the waterline, then travels up and down.
        float hatch=fract(335.*p.x+172.*p.y);
        field=abs(p.y)*1.54+.086*abs(p.x)+.035*hatch+.022*salt(floor(p*360.));
        band=.087;edge=vec3(1.26,1.04,.77);hard=.62;
      }else if(style==10){
        // The desk contains the very same folded terrain. Replace the distant
        // sky first, then let the light on the miniature change last.
        float z=texture(lastDepth,vUv).r;
        float ground=1.-smoothstep(.99962,.99998,z);
        field=.27+.42*ground+.12*(1.-r);
        band=.52;edge=vec3(0.);hard=0.;
        sweep=k*1.63-.3;
      }else{
        field=r*.89+.033*sin(a*7.+k)+.023*sin(32.*a-3.*k)+.042*salt(floor(p*470.));
        band=.045;edge=vec3(.239,.089,.034);
      }
      float d=sweep-field, width=band*.56;
      float u=smoothstep(-width,width,d);
      vec2 before=clamp(vUv+delta/ratio,0.,1.);
      vec2 after=clamp(vUv-delta/ratio,0.,1.);
      vec3 col=mix(texture(lastView,before).rgb,texture(nextView,after).rgb,u);
      float rim=(1.-smoothstep(.0,band,abs(d)))*smoothstep(0.,.08,k)*(1.-smoothstep(.92,1.,k));
      fragColor=vec4(mix(col,edge,hard*rim*.81)+edge*rim*.24,1.);
      gl_FragDepth=mix(texture(lastDepth,before).r,texture(nextDepth,after).r,step(.5,u));
    }`,{lastView:{value:this.a.texture},nextView:{value:this.b.texture},
      lastDepth:{value:this.a.depthTexture},nextDepth:{value:this.b.depthTexture},
      k:{value:0},style:{value:0},aspect:{value:W/H}});
  constructor(){
    this.pass.mat.depthTest=true;this.pass.mat.depthWrite=true;this.pass.mat.depthFunc=T.AlwaysDepth;
  }
  draw(renderer:T.WebGLRenderer,out:T.WebGLRenderTarget,k:number,mode:Cover){
    this.pass.u.style.value=styles.indexOf(mode);
    this.pass.u.k.value=k;
    this.pass.render(renderer,out,true);renderer.resetState();
  }
  dispose(){this.a.dispose();this.b.dispose();this.pass.dispose();}
}
