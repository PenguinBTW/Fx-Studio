// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { rng } from '../../engine/voxel/core/math';
import { PK, type VoxelParticles } from '../../engine/voxel/render/particles';
import { flight } from './choreography';

export function westWind(world:T.Group,fx:VoxelParticles) {
  const r=rng(6712), clock={value:0};
  const clouds=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({
    color:0xfff7eb,emissive:0xffeee5,emissiveIntensity:.34}),1400);
  const temp=new T.Object3D();
  for(let j=0;j<200;j++){
    const x=r()*162-81,y=-18-11*r(),z=r()*270-135;
    for(let i=0;i<7;i++){
      temp.position.set(Math.round(x+10*r()),Math.round(y+r()*6),Math.round(z+9*r()));
      temp.scale.set(6+r()*15,2+5*r(),5+13*r());
      temp.updateMatrix();clouds.setMatrixAt(j*7+i,temp.matrix);
    }
  }
  world.add(clouds);
  for(const side of [-1,1]) {
    for(let j=0;j<4;j++){
      const tail=new T.Mesh(new T.PlaneGeometry(1,1,112,1),new T.ShaderMaterial({
        uniforms:{clock,side:{value:side},j:{value:j}},
        blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,
        vertexShader:`uniform float clock,side,j; varying vec2 v;
          void main(){
            v=uv;
            float t=clock-uv.x*(1.13+.16*j);
            float k=t-12.;
            vec3 c=vec3(1.8*sin(k*1.33),5.+.88*sin(k*2.1)+1.3*sin(k*.85),k*10.-50.);
            float a=.42*sin(6.283185*t-.85)-.08;
            vec2 d=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(7.1-.42*j,1.3);
            c+=vec3(side*(1.+d.x),.5+d.y,-3.-.55*j);
            c.y+=sin(j*1.7+uv.x*5.)*uv.x*2.+.37*j;
            c.x+=side*uv.x*3.;
            vec3 normal=normalize(cross(cameraPosition-c,vec3(0.,0.,1.)));
            c+=normal*(uv.y-.5)*(1.-uv.x)*(.17+.44*step(2.5,j));
            gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);
          }`,
        fragmentShader:`uniform float clock,j;varying vec2 v;
          void main(){
            float a=(1.-v.x)*smoothstep(12.42,12.75,clock-1.2*v.x);
            gl_FragColor=vec4(mix(vec3(3.7,1.4,.31),vec3(1.7,.34,.09),step(2.5,j)),a*sin(v.y*3.14159));
          }`,
      }));
      tail.frustumCulled=false;world.add(tail);
    }
    for(let j=0;j<5;j++){
      const t=19+.75*j+(side+1)*.15;
      const z=flight(t)[2]-14;
      fx.burst([side*(10+r()*7),10+4*r(),z],t,310,PK.FW,
        {speed:17,life:1.7,gain:5.5,col:j%2?[1,.07,.03]:[1,.55,.07],size:.245});
    }
    for(let t=12.56;t<22;t+=.04){
      const [x,y,z]=flight(t);
      fx.add({p:[x+side*(6+2*r()),y+2+2*Math.sin(6.283*t-.85),z-1],v:[r()*side,r()*3,-2],
        t0:t,life:.96,size:.13,col:[1,.51,.16],gain:6,kind:PK.TRAIL});
    }
  }
  fx.burst([0,7,-49],12,540,PK.SPARK,{speed:19,life:1.5,gain:5,col:[1,.62,.19],size:.113});
  return (t:number)=>{clock.value=t;};
}
