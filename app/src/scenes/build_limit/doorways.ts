// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import {FSPass} from '../../engine/gl';
import type {Frame} from '../../engine/scene';

// Keep the outgoing pixels on a moving surface, not a crossfade. Crest,
// spray, speaker cone, folding fans, coil and shattered blue tesserae.
export class Door {
  pass=new FSPass(`
    uniform sampler2D old;
    uniform float timeIn, shape, aspect;
    void main(){
      float t=smoothstep(0.,1.,timeIn);
      vec2 p=(vUv-.5)*vec2(aspect,1.);
      float a=atan(p.y,p.x),r=length(p),m=length(vec2(aspect,1.))*.5;
      float d=r/m, gold=1., width=.006;
      vec3 edge=vec3(3.4,1.57,.25);
      if(shape<.5){
        d=(abs(p.x)+abs(p.y))/(.5*(1.+aspect));
        edge=vec3(3.5,.22,.045);
      }else if(shape<1.5){
        vec2 ij=floor(p*31.);
        float h=fract(sin(dot(ij,vec2(127.1,311.7)))*438.53);
        d=.68*(1.-vUv.y)+.15*h+.165*(.5+.5*sin(ij.x*.18));
        edge=vec3(.32,2.,2.65);
      }else if(shape<2.5){
        d*=.925+.07*cos(a*10.+t*4.);
      }else if(shape<3.5){
        d=.71*vUv.y+.29*abs(p.x)*2./aspect;
        d+=.034*sin(28.*p.x-7.*t);
      }else if(shape<4.5){
        d=d*.7+.3*fract(a*1.27324-r*.5+.5*t);
      }else{
        vec2 q=floor(p*21.);
        d=.8*(1.-vUv.y)+.19*fract(dot(q,vec2(.371,.742)));
        edge=vec3(.52,1.51,2.92);
      }
      float b=d-mix(-.06,1.08,t),line=1.-smoothstep(0.,width*2.,abs(b));
      vec2 sampleAt=(vUv-.5)*(1.-.15*line-.065*t)+.5;
      vec3 col=texture(old,sampleAt).rgb;
      fragColor=vec4(mix(col,edge,line),smoothstep(-width,width,b));
    }`,{old:{value:null},timeIn:{value:0},shape:{value:0},aspect:{value:1}},
    {transparent:true,blending:T.NormalBlending});
  draw(f:Frame,r:T.WebGLRenderer,out:T.WebGLRenderTarget,id:string){
    const u=this.pass.u;
    u.old.value=f.under;u.timeIn.value=f.tin;u.aspect.value=out.width/out.height;
    u.shape.value=['pulse','teeth','hand','flight','orbit','limit'].indexOf(id);
    this.pass.render(r,out);r.resetState();
  }
}
