// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { makeRT, W, H, PW, PH } from '../../../engine/gl';
import { resolveAsset } from '../../../engine/assets';
import { GLTFManager } from '../../../engine/gltf';
import { smooth } from '../../../engine/voxel/core/math';

export class CanalMirror {
  rt=makeRT(W*.52,H*.52);
  cam=new T.PerspectiveCamera();
  u={picture:{value:this.rt.texture}, time:{value:0}};
  water=new T.Mesh(new T.PlaneGeometry(52,150),new T.ShaderMaterial({
    uniforms:this.u,
    vertexShader:`varying vec3 w; varying vec4 clip;
      void main(){w=(modelMatrix*vec4(position,1.)).xyz;
        clip=projectionMatrix*viewMatrix*vec4(w,1.);gl_Position=clip;}`,
    fragmentShader:`uniform sampler2D picture;uniform float time;varying vec3 w;varying vec4 clip;
    float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    void main(){
      vec2 uv=clip.xy/clip.w*.5+.5;
      vec2 p=floor(w.xz*vec2(1.6,8.));
      float v=sin(time*2.+p.y*.53+p.x*.4)+sin(time*.8-p.y*.23)+hash(p)*2.-1.;
      float n=hash(floor(p/vec2(3.,1.)));
      vec2 d=vec2(.0018*(n-.5),.0042*v+.004*(n-.5));
      vec3 c=texture2D(picture,vec2(1.-uv.x,uv.y)+d).rgb;
      vec3 deep=mix(vec3(.003,.023,.054),vec3(.01,.168,.234),n*.31+.28);
      float f=1.-max(0.,normalize(cameraPosition-w).y);
      c=deep+c*vec3(.44,.55,.74)*(.38+.62*f);
      c+=vec3(.12,.52,.66)*smoothstep(2.24,3.,v)*.59;
      gl_FragColor=vec4(c,1.);
    }`,
  }));
  constructor(parent:T.Group) {
    this.water.rotation.x=-Math.PI/2;this.water.position.set(0,.12,-16);parent.add(this.water);
  }
  draw(r:T.WebGLRenderer,scene:T.Scene,cam:T.PerspectiveCamera,t:number) {
    this.u.time.value=t;
    const m=this.cam.copy(cam), dir=cam.getWorldDirection(new T.Vector3());
    m.position.y=.24-cam.position.y;dir.y*=-1;
    m.up.set(0,1,0).applyQuaternion(cam.quaternion);m.up.y*=-1;
    m.lookAt(dir.add(m.position));m.updateMatrixWorld();
    this.water.visible=false;
    r.setRenderTarget(this.rt);r.clear(true,true,true);r.render(scene,m);
    this.water.visible=true;
  }
}

export async function glass(parent:T.Group,project:string|undefined,env:T.Texture) {
  const model=await GLTFManager.instantiate(resolveAsset('jar',project).url,{castShadow:true,receiveShadow:true});
  const rt=makeRT(), uniforms={
    town:{value:rt.texture}, res:{value:new T.Vector2(PW,PH)}, center:{value:new T.Vector2()},
    shrink:{value:1}, edge:{value:0},
  };
  const portal=new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec3 normalW; varying vec3 eye;
      void main(){vec4 w=modelMatrix*vec4(position,1.);normalW=mat3(modelMatrix)*normal;
        eye=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform sampler2D town;uniform vec2 res,center;uniform float shrink,edge;
      varying vec3 eye,normalW;
      void main() {
        vec2 st=gl_FragCoord.xy/res;vec3 n=normalize(normalW),v=normalize(eye);
        float rim=pow(1.-clamp(dot(n,v),0.,1.),2.);
        vec2 uv=mix(st,vec2(.5)+(st-center)*shrink*(1.-rim*.35),edge);
        vec3 c=texture2D(town,clamp(uv,.001,.999)).rgb;
        vec3 refl=reflect(-v,n);
        float strip=pow(max(0.,dot(normalize(vec3(-.86,.21,-.41)),refl)),47.);
        float arc=pow(max(0.,dot(normalize(vec3(.91,.23,-.22)),refl)),83.);
        vec3 sheen=vec3(.08,.62,1.25)*rim+vec3(.5,1.9,2.2)*strip+vec3(2.3,1.1,.3)*arc;
        sheen+=vec3(.23,.64,.9)*(.013+smoothstep(.77,.99,abs(n.y))*.45);
        gl_FragColor=vec4(c*(1.-.46*rim*edge)+sheen*edge,1.);
      }`,
  });
  const pbr=(color:number,metalness:number)=>new T.MeshStandardMaterial({
    color,metalness,roughness:.216,envMap:env,envMapIntensity:1.19});
  const brass=pbr(0xffb044,.77), enamel=pbr(0x084466,.56);
  const pearl=new T.MeshBasicMaterial({color:new T.Color(3,1.27,.26)});
  model.root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const id=o.material.name;
    o.material=id==='glass'?portal:id==='brass'?brass:id==='pearl'?pearl:enamel;
    o.castShadow=id!=='glass';
  });
  model.root.position.y=19/16;parent.add(model.root);
  const axis=new T.Vector3();
  return {rt, model, update(cam:T.PerspectiveCamera){
    axis.set(0,1.674,0).project(cam);
    uniforms.center.value.set(.5+.5*axis.x,.5+.5*axis.y);
    uniforms.shrink.value=cam.position.z*Math.tan(cam.fov*Math.PI/360)/.59;
    uniforms.edge.value=smooth(.55,1.53,cam.position.z);
  }};
}
