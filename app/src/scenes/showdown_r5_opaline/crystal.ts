// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { FSPass } from '../../engine/gl';

export function crystal(){
  return new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{clock:{value:0},pulse:{value:0}},
    vertexShader:`varying vec3 N,local,gem,w;
      void main(){
        N=mat3(modelMatrix)*normal;local=position;gem=color.rgb;
        w=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader:`varying vec3 N,local,gem,w;
      uniform float clock,pulse;
      float spark(vec2 p){
        vec3 q=fract(vec3(p.xyx)*.1073);q+=dot(q,q.yzx+37.27);
        return fract((q.x+q.y)*q.z);
      }
      float textureOf(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(spark(i),spark(i+vec2(1,0)),u.x),mix(spark(i+vec2(0,1)),spark(i+1.),u.x),u.y);
      }
      void main(){
        vec3 V=normalize(cameraPosition-w),n=normalize(N);
        if(dot(n,V)<0.)n=-n;
        vec3 r=reflect(-V,n);
        vec3 key=normalize(vec3(-.41,.82,.65)),rim=normalize(vec3(.39,.61,-.79));
        float fac=abs(dot(n,V));
        float f=pow(1.-fac,2.33);
        int id=int(gem.r*16.+.5);
        float keyL=.23+.73*abs(dot(n,key));
        float a=max(0.,dot(r,key)),b=max(0.,dot(r,rim));
        float gloss=pow(a,45.)*3.4+pow(b,24.)*4.2;
        float box=exp(-abs(.49*r.x+r.y-.15*sin(clock*.97))*36.);
        float seed=gem.g;
        vec2 st=local.xy+seed*5.;
        float m=textureOf(14.*st)+.39*textureOf(71.*st)+.18*textureOf(290.*st);
        float halo=exp(-5.1*abs(length(local.xy)-pulse));
        vec3 sun=vec3(1.,.62,.24),gold=vec3(.96,.53,.149);
        vec3 c;
        if(id==0){
          float I=.045+.69*keyL*keyL+.43*r.y+gloss*1.3+box*2.42;
          c=gold*I*(.59+.5*m)+sun*(f+.31*halo);
          c+=vec3(.07,.12,.17)*max(0.,-r.y);
        }else if(id==8){
          float u=clamp(local.z/3.91,0.,1.);
          float edge=abs(local.x)/max(.02,pow(max(.0,sin(3.141593*u)),.68)*(.74+.21*u));
          float thread=.5+.5*cos(117.*edge+18.*u+2.*m);
          vec3 dye=mix(vec3(.31,.003,.037),vec3(.99,.052,.196),smoothstep(.05,.65,u));
          dye=mix(dye,vec3(1.36,.61,.512),smoothstep(.46,1.09,u+.21*edge));
          float blade=.05+.67*keyL+.34*edge+.071*thread+.1*m;
          c=dye*blade*(.31+.68*u)+vec3(1.,.19,.23)*pow(max(.0,dot(n,key)),8.)*.084;
          float shadow=1.-.79*exp(-.24*pow(length(w.xz),2.))*(1.-smoothstep(4.5,6.3,clock));
          c*=shadow*(.68+.32*smoothstep(.16,.57,edge+u*.44));
          c+=vec3(1.,.55,.51)*(.28*gloss+smoothstep(.94,1.,edge)*.58+.24*f);
        }else if(id==6){
          c=vec3(.003,.009,.041)*(.65+m)+vec3(.13,.61,.62)*(.18*gloss+f+.13*box);
        }else if(id==7){
          c=sun*(1.6+3.*pow(.5+.5*sin(8.*clock+seed*41.),5.))+vec3(1.,.36,.08)*gloss;
        }else{
          vec3 dye=id==1?vec3(.013,.069,.423):id==2?vec3(.009,.53,.77):
             id==3?vec3(.039,.87,.63):id==4?vec3(.73,.012,.117):vec3(.73,1.04,.93);
          vec3 interference=.5+.5*cos(vec3(3.7,2.1,.53)+fac*9.+seed*5.+m*1.7+local.y*4.);
          float cell=.5+.5*sin(m*7.+.44*cos(local.x*49.)+local.y*14.);
          float strands=.5+.5*cos(130.*length(local.xy)+m*3.8);
          float glow=.5+.5*cos(length(local.xy)*4.8-clock*3.);
          float transmission=.11+.6*keyL+.17*glow+.13*strands+.24*cell+.14*m;
          c=dye*(transmission*transmission+halo*2.4)*(.16+1.18*seed);
          c+=dye*interference*.286+vec3(.62,.87,1.)*(.21*gloss+.18*box+f*.46);
          c+=vec3(.15,.69,.8)*pow(max(0.,m-.73),6.);
          c+=vec3(.037,.071,.117)*pow(abs(sin(13.*gem.b+6.*m)),17.);
        }
        float mist=1.-exp(-.0033*max(0.,length(w-cameraPosition)-10.));
        gl_FragColor=vec4(mix(max(c,vec3(0.)),vec3(.025,.046,.109),mist),1.);
      }`,
  });
}

export function bokeh(plate:T.WebGLRenderTarget){
  return new FSPass(`
    uniform sampler2D image,depthMap;
    uniform float focus,aperture,t;
    float circleOfConfusion(vec2 p){
      float z=texture(depthMap,p).r;
      float invZ=(1.-z)/.03+z/240.;
      return clamp(aperture*(1.-focus*invZ),-23.,17.);
    }
    void main(){
      float c=circleOfConfusion(vUv);
      vec3 pix=texture(image,vUv).rgb;
      vec3 total=pix;float weight=1.;
      float radius=abs(c);
      if(radius>.43){
        float seed=hash12(floor(vUv*vec2(1920.,1080.)))*6.283;
        vec2 dir=vec2(cos(seed),sin(seed));
        for(int k=0;k<32;k++){
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
          float r=sqrt((float(k)+.5)/32.);
          vec2 uv=vUv+dir*r*radius/vec2(1920.,1080.);
          float coc=circleOfConfusion(uv);
          vec3 v=texture(image,uv).rgb;
          float f=(.97+.31*min(6.,dot(v,vec3(.32,.61,.07))))*(1.-smoothstep(.5,2.,c-coc));
          total+=f*v;weight+=f;
        }
      }
      vec3 col=total/weight;
      fragColor=vec4(col,1.);
    }`,{image:{value:plate.texture},depthMap:{value:plate.depthTexture},focus:{value:5},aperture:{value:9},t:{value:0}});
}

export function garden(){
  return new FSPass(`
    uniform mat4 inv;
    uniform vec3 cam;
    uniform float clock;
    void main(){
      vec4 w=inv*vec4(vUv*2.-1.,.5,1.);
      vec3 d=normalize(w.xyz/w.w-cam);
      vec2 p=vec2(atan(d.x,-d.z),asin(d.y));
      float fog=fbm(p*3.41+clock*.052,5);
      float near=exp(-abs(p.y)*4.);
      vec3 c=mix(vec3(.003,.006,.032),vec3(.012,.108,.161),(.76+.36*fog)*near);
      c+=vec3(.109,.011,.122)*(.6+.52*fog)*exp(-abs(p.y-.24)*4.);
      for(int i=0;i<3;i++){
        float k=float(i),x=p.x*float(29+i*13)+2.3*k;
        float h=.18-k*.061+.21*hash12(vec2(floor(x),k));
        if(p.y<h){
          float w=abs(fract(x)-.5);
          float leaf=step(w,.42*(1.-smoothstep(h-.27,h,p.y))+.071*fog);
          c=mix(c,vec3(.001,.019,.039),leaf*.54);
        }
      }
      float shafts=exp(-2.8*abs(p.x-.32))*(.53+.27*sin(27.*p.x+2.*fog+clock*.4)+.13*sin(75.*p.x+fog));
      c+=vec3(.048,.29,.27)*shafts*exp(-abs(p.y-.32)*2.);
      fragColor=vec4(max(c,vec3(.001)),1.);
    }`,{cam:{value:new T.Vector3()},inv:{value:new T.Matrix4()},clock:{value:0}});
}
