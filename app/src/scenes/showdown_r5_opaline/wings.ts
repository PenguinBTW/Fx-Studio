// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { sin,cos,PI,s } from './lake';

export function swarm(){
  const vs:number[]=[],faces:number[]=[];
  for(const side of [-1,1]){
    for(const ring of [
      [[0,.13],[.19,.45],[.83,.81],[1,.83],[.95,.36],[.76,.043],[.31,-.08],[.09,-.09]],
      [[0,.01],[.42,.08],[.81,-.06],[.74,-.36],[.43,-.49],[.38,-.71],[.27,-.48],[.087,-.239]],
    ]){
      const base=vs.length/3;
      ring.forEach(([x,y])=>vs.push(side*x,y,0));
      for(let j=1;j<ring.length-1;j++)faces.push(base,base+j,base+j+1);
    }
  }
  const g=new T.InstancedBufferGeometry(),n=864;
  g.instanceCount=n;g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(faces);
  const seeds=new Float32Array(n*4);
  for(let i=0;i<n;i++){
    seeds[i*4]=(i+.5)/n;
    seeds[i*4+1]=.5+.5*sin(71.376*i);
    seeds[i*4+2]=.5+.5*sin(849.72*i);
    seeds[i*4+3]=i%2?1:-1;
  }
  g.setAttribute('flight',new T.InstancedBufferAttribute(seeds,4));
  const m=new T.Mesh(g,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{clock:{value:0},heart:{value:new T.Vector3()}},
    vertexShader:`attribute vec4 flight;uniform float clock;uniform vec3 heart;varying vec3 col;varying vec2 st;
      mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
      void main(){
        st=position.xy;
        float seed=flight.x, side=flight.w, h=flight.y, l=flight.z;
        float wave=smoothstep(7.39,9.97,clock-1.18*seed);
        float spiral=smoothstep(9.32,11.19,clock);
        float fly=smoothstep(12.,14.84,clock);
        float a=seed*12.566-1.09*(clock-10.)+side*1.571+.34*(h-.5);
        float R=(4.4+seed*14.+2.*l+fly*8.)*(1.-.39*spiral);
        vec3 p=vec3(R*cos(a)*1.3,heart.y+sin(a)*R*.79+1.42*h,(seed-.5)*7.-3.+3.*l);
        p.z+=cos(2.*a+clock)*1.2;
        p.y=max(.37,p.y);
        float initial=seed*287.62;
        vec3 pond=vec3(cos(initial)*(6.+12.*l),.61+1.19*h,sin(initial)*(7.+11.*l)-4.);
        p=mix(pond,p,wave);
        p.y+=.43*sin(clock*2.4+39.*h);
        p.z-=fly*7.;
        vec3 v=position;
        v.xz=turn(sign(v.x)*1.11*sin(clock*(9.+8.*h)+l*23.))*v.xz;
        v.xy=turn(a+.43*sin(h*9.+clock*3.))*v.xy;
        v.xz=turn(1.27*cos(l*24.+clock))*v.xz;
        float size=smoothstep(7.45,8.4,clock-1.8*seed)*(.113+.213*pow(h,4.)+.079*l);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        vec2 screen=(projectionMatrix*eye).xy/max(.01,-eye.z);
        size*=smoothstep(.38,.81,length(screen*vec2(1.778,1.)))*smoothstep(3.,8.,-eye.z);
        col=mix(vec3(1.43,.081,.062),vec3(2.72,1.17,.229),l)*(.41+1.16*h);
        if(seed<.11)col=vec3(.11,1.77,1.64);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+v*size,1.);
      }`,
    fragmentShader:`varying vec3 col;varying vec2 st;
      void main(){
        float x=abs(st.x);
        vec3 c=col*(.33+.77*x+.41*pow(.5+.5*sin(atan(st.y,x)*28.),6.));
        if(length(vec2(x,st.y)-vec2(.68,.391))<.098)c*=.23;
        gl_FragColor=vec4(c,1.);
      }`,
  }));
  m.frustumCulled=false;return m;
}

export function pose(t:number,atlas:T.Group,cam:T.PerspectiveCamera){
  const glide=s(4.61,10.44,t),spread=s(1.51,4.21,t),wake=s(4.27,5.13,t),rest=s(12.58,14.61,t);
  const phase=(t-5)*PI*3.2;
  const beat=sin(phase)*(.88+.105*sin(t*2.51))*wake*(1-.83*rest);
  const tilt=.93*(1-spread)+.162+.058*sin(3.75*t)+beat*(beat<0?s(5.57,7.69,t)*.76:.87);
  const bob=.16*sin(phase-PI*.44)*wake*(1-.74*rest);
  atlas.rotation.set(-1.457+.035*spread+glide*1.352,-.31*sin(t*1.29)*wake+.16*sin(t*.87),.19*cos(1.83*t)*wake);
  atlas.position.set(.59*sin(t*1.94)*wake,2.57-.867*spread+1.46*s(4.36,5.85,t)+3.57*glide+bob+.052*sin(2.4*t),.25*sin(t)*wake+.62*glide);
  for(let i=0;i<2;i++){
    const wing=atlas.children[i];
    wing.rotation.y=(i===0?-1:1)*tilt;
    wing.rotation.x=.071*sin(t*4.1+1)*wake;
  }
  atlas.updateMatrixWorld(true);
  const focusPoint=new T.Vector3(1.836,1.117,.394);
  atlas.children[0].localToWorld(focusPoint);
  const back=s(0,4.17,t),swing=s(3.84,9.08,t),wide=s(7.39,11.83,t),last=s(11.95,14.97,t);
  const centre=focusPoint.lerp(atlas.position,s(.34,3.57,t));
  centre.y-=.59*s(4.77,6.81,t)*(1-s(7.5,9.5,t));
  const angle=.834+.386*back-1.01*swing-.16*wide+.14*last;
  const yaw=-1.06+1.23*back+.36*sin(.88*t)*swing*(1-last)+.11*last;
  const distance=2.54+9.64*back+1.32*swing+6.4*wide-9.92*last;
  cam.position.set(sin(yaw)*cos(angle),sin(angle),cos(yaw)*cos(angle)).multiplyScalar(distance).add(centre);
  cam.fov=26+11*back+6*wide-8.75*last;
  cam.lookAt(centre);cam.rotateZ(.31*(1-back)+.16*sin(t*.95)*swing*(1-last)-.04*rest);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  return {focus:distance,aperture:14.1-6.4*back+4.5*last};
}
