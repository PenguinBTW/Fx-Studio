// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { FSPass } from '../../engine/gl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI,cos,sin,s } from './flight';

const strokes:Record<string,number[][]>={
  E:[[.69,1,0,1,0,0,.69,0],[0,.51,.54,.51]],
  V:[[0,1,.381,0,.762,1]],N:[[0,0,0,1,.74,0,.74,1]],T:[[-.06,1,.76,1],[.35,1,.35,0]],
  H:[[0,0,0,1],[.72,0,.72,1],[0,.51,.72,.51]],
  O:[Array.from({length:73},(_,i)=>[.41+.44*cos(i*PI/36),.5+.496*sin(i*PI/36)]).flat()],
  R:[[0,0,0,1,.411,1,.544,.978,.66,.9,.723,.762,.711,.642,.647,.536,.527,.463,.391,.444,0,.444],[.359,.444,.746,0]],
  I:[[.35,0,.35,1]],Z:[[0,1,.73,1,0,0,.73,0]],
};
export function lockup(){
  const group=new T.Group();
  const material=new T.ShaderMaterial({
    uniforms:{t:{value:0}},vertexShader:`varying vec3 N;varying vec3 w;
      void main(){
        N=normalMatrix*normal;w=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader:`varying vec3 N,w;uniform float t;void main(){
      vec3 n=normalize(N);
      float v=abs(n.z);
      float shine=exp(-.86*abs(w.x-(-9.+6.*t)));
      gl_FragColor=vec4(mix(vec3(.52,.33,.176),vec3(1.64,1.51,1.26),v)+shine*1.4,1.);
    }`,
  });
  const name='EVENT HORIZON';
  for(const c of name){
    const bars:T.BufferGeometry[]=[];
    for(const path of strokes[c]??[]){
      for(let n=0;n<path.length-2;n+=2){
        const x=path[n],y=path[n+1],a=path[n+2],b=path[n+3];
        const dx=a-x,dy=b-y;
        bars.push(new T.BoxGeometry(Math.hypot(dx,dy)+.024,.071,.067).rotateZ(Math.atan2(dy,dx))
          .translate((x+a)*.5-.35,(y+b)*.5-.5,0));
      }
    }
    if(bars.length){
      group.add(new T.Mesh(mergeGeometries(bars),material));
      bars.forEach(g=>g.dispose());
    }else group.add(new T.Group());
  }
  const camera=new T.PerspectiveCamera(31,16/9,.01,92),scene=new T.Scene();scene.add(group);
  return {scene,camera,move(t:number){
    const u=t-24;material.uniforms.t.value=u;
    camera.position.z=31.2-.28*u;
    group.children.forEach((m,k)=>{
      const a=s(-.04,.93,u-.032*Math.abs(k-6));
      m.position.set((k-6)*(1.123+.197*a+.012*u),.13,1.01*(1-a));
      m.rotation.y=(1-a)*PI*.5;
      m.scale.set(1.11,1.33,.65);
    });
  }};
}

export function glass(image:T.Texture){
  return new FSPass(`
    uniform sampler2D src;uniform float t,signal,lum;
    uniform vec2 beacon;
    void main(){
      vec2 p=vUv-.5;
      vec2 q=.5+p*(.993+.025*dot(p,p));
      vec3 color=texture(src,q).rgb;
      vec3 halo=vec3(0.);
      float jitter=hash12(floor(gl_FragCoord.xy));
      for(int i=0;i<33;i++){
        float u=(float(i)+jitter)/33.;
        vec2 d=vec2(u*u*.22,0.);
        vec3 hot=texture(src,q+d).rgb+texture(src,q-d).rgb;
        halo+=min(vec3(7.),max(vec3(0.),hot-2.5))*.00167*(1.-u);
      }
      vec2 v=(q-beacon)*vec2(1.7778,1.);
      float r=length(v);
      float a=exp(-61.*r)+exp(-abs(v.y)*1070.-abs(v.x)*5.)*.91;
      vec3 c=color+halo*vec3(.82,.83,.94)+signal*a*vec3(.28,.61,1.);
      c+=signal*vec3(.014,.037,.061)*exp(-length(p+.51*(beacon-.5))*17.);
      fragColor=vec4(c*lum,1.);
    }`,{src:{value:image},t:{value:0},beacon:{value:new T.Vector2()},lum:{value:1},signal:{value:0}});
}
