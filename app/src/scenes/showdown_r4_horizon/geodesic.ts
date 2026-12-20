// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { FSPass, SS_TAP, SS_TAP_GLSL } from '../../engine/gl';

// Schwarzschild null orbits in the plane spanned by the optical axis and each image-plane ray.
export function singularity(){
  return new FSPass(`${SS_TAP_GLSL}
    uniform vec2 origin;
    uniform float clock,radius,elevation,roll,emission,angleScale;
    const float critical=2.598076211;
    float nebula(vec3 dir){
      float amount=.51;
      float f=0.;
      for(int i=0;i<5;i++){
        f+=amount*snoise(dir);
        dir=dir*2.11+vec3(23.3,41.,11.8);amount*=.57;
      }
      return f;
    }
    vec3 background(vec3 dir,float footprint){
      float v=nebula(dir*3.04+vec3(18.2,2.,1.));
      float y=abs(dir.y-.31*dir.x+.14+.17*v);
      float band=exp(-4.1*y);
      vec3 col=vec3(.0028,.0041,.0072)+vec3(.034,.032,.035)*band*pow(max(.02,.62+v),2.);
      col+=vec3(.019,.032,.05)*max(0.,v+.31)*band;
      for(int k=0;k<3;k++){
        float scale=k==0?39.:k==1?96.:213.;
        vec3 p=dir*scale;
        vec3 index=floor(p);
        float q=hash13(index+38.4);
        vec3 delta=fract(p)-.5;
        float rad=length(delta);
        float size=(.045+.091*pow(q,8.))*(k==0?.54:1.);
        float aa=clamp(footprint*scale,.009,.45);
        float width=sqrt(size*size+.25*aa*aa);
        float flux=exp(-2.1*rad*rad/(width*width))*(size*size)/(width*width);
        float density=(.34+.66*band)*(.22+pow(q,8.)*4.4);
        col+=flux*density*mix(vec3(.54,.72,1.),vec3(1.,.82,.64),hash13(index))*(k==2?.29:1.);
      }
      return col;
    }
    vec4 plasma(float invR,vec2 ray,float phi,float incidence,float blur){
      if(invR<.044||invR>.43)return vec4(0.);
      float r=1./invR;
      float edge=smoothstep(2.61,3.23,r)*(1.-smoothstep(10.,22.,r));
      vec3 P=vec3(ray*sin(phi),cos(phi));
      float a=atan(P.z,P.x);
      float kepler=pow(r/3.,-1.5);
      float phase=a-clock*.45*kepler;
      float l=log(r);
      // Continuous coordinates around the seam, stretched along streamlines. Filaments shear differentially.
      vec3 flow=vec3(cos(phase),sin(phase),l*13.);
      float mottled=snoise(flow*1.6+71.);
      float swell=snoise(vec3(cos(phase+.12*l)*3.,sin(phase+.12*l)*3.,l*8.));
      flow.z+=mottled*.087+.132*swell;
      float density=.4*swell+.24*mottled;
      float amp=.56;
      for(int i=0;i<5;i++){
        float nyquist=1.-smoothstep(.41,1.2,blur*exp2(float(i)));
        density+=amp*nyquist*snoise(flow*vec3(4.,4.,3.));
        flow=flow*2.05+vec3(3.,17.,11.);
        amp*=.65;
      }
      float doppler=sqrt(max(.02,1.-1.5*invR))/(1.+P.x*cos(elevation)*sqrt(.5*invR));
      float temp=pow(3.4/r,.76)*doppler;
      float intensity=pow(3.51/r,2.52)*pow(doppler,3.)*exp(density*1.84);
      float thread=sin(l*251.+mottled*3.1+12.*cos(phase));
      intensity*=1.+.117*thread*(1.-smoothstep(.035,.19,blur));
      vec3 lamp=mix(vec3(1.,.116,.019),vec3(1.,.53,.19),smoothstep(.16,.74,temp));
      lamp=mix(lamp,vec3(1.,.86,.67),smoothstep(.67,1.25,temp));
      float grazing=.55+.19/max(.074,incidence);
      float opacity=1.-exp(-edge*grazing*(.83+.31*swell));
      return vec4(lamp*edge*intensity*grazing*emission*.79,opacity);
    }
    vec3 integrate(vec2 pixel){
      vec2 q=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*(pixel-origin);
      float b=max(.001,length(q)*critical/radius);
      vec2 ray=q/max(1.e-7,length(q));
      // u = Schwarzschild radius / r. Binet's equation u'' = 3 u^2 / 2 - u.
      // Velocity Verlet marching, with the equatorial-plane crossings localized inside each step.
      float phi=0.,u=0.,du=1./b;
      float A=sin(elevation),B=cos(elevation)*ray.y;
      float crossing=atan(A,-B);
      float trans=1.;
      vec3 radiance=vec3(0.);
      float blur=min(1.,.0014/(radius*max(.029,abs(b-critical))));
      float inc=sqrt(A*A+B*B);
      const float stepSize=.071;
      for(int i=0;i<132;i++){
        float old=u;
        du+=.5*stepSize*(1.5*u-1.)*u;
        u+=stepSize*du;
        du+=.5*stepSize*(1.5*u-1.)*u;
        if(crossing<=phi+stepSize){
          float t=(crossing-phi)/stepSize;
          float invR=mix(old,u,t);
          vec4 disk=plasma(invR,ray,crossing,inc,blur);
          radiance+=trans*disk.rgb;
          trans*=1.-disk.a;
          crossing+=3.14159265;
        }
        if(u>1.||trans<.014)break;
        if(u<=0.){
          float deflection=phi+stepSize*old/(old-u)-3.14159265;
          float theta=atan(length(q)*angleScale)-deflection;
          vec3 sky=vec3(ray*sin(theta),-cos(theta));
          sky.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*sky.xy;
          float spin=clock*.008;
          sky.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*sky.xz;
          radiance+=trans*background(sky,.00087+blur*.003);
          break;
        }
        phi+=stepSize;
      }
      float gap=abs(length(q)-radius);
      radiance+=vec3(1.,.51,.22)*emission*(.37*exp(-gap*910.)+.016*exp(-gap*82.))*(1.-ray.x*.51);
      return radiance;
    }
    void main(){
      vec2 p=(vUv-.5)*vec2(1.7777778,1.);
      vec3 c=vec3(0.);
      for(int k=ssK0();k<ssK1();k++)c+=integrate(p+rgss(k)/(1080.*PX_SCALE));
      fragColor=vec4(min(vec3(80.),c*ssWeight()),1.);
    }`,{ssTap:SS_TAP,origin:{value:new T.Vector2()},clock:{value:0},radius:{value:.294},elevation:{value:.13},
      roll:{value:0},emission:{value:2.7},angleScale:{value:.69}});
}
