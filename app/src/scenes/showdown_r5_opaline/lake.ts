// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';

export const {PI,sin,cos,exp,max,min}=Math;
export const s=(x:number,y:number,t:number)=>{const u=min(1,max(0,(t-x)/(y-x)));return u*u*(3-2*u);};
const rand=(k:number)=>{const x=7543.826*sin(k*214.45+11.299);return x-Math.floor(x);};

export function mirror(map:T.Texture){
  const water=new T.Mesh(new T.PlaneGeometry(220,220),new T.ShaderMaterial({
    uniforms:{clock:{value:0},mirror:{value:map}},
    vertexShader:`varying vec3 w;varying vec4 q;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        w=p.xyz;q=projectionMatrix*viewMatrix*p;gl_Position=q;
      }`,
    fragmentShader:`uniform float clock;uniform sampler2D mirror;varying vec3 w;varying vec4 q;
      void main(){
        vec2 p=w.xz;
        float a=length(p),u=clock-7.5;
        float ripple=exp(-.27*pow(a-u*6.,2.));
        vec2 st=p+sin(p.yx*3.+clock)*.21;
        float b=sin(4.*st.x+clock+cos(st.y*6.-clock));
        float f=sin(11.*st.y+clock*2.+b)*.42+sin(a*3.-clock*3.)*.5;
        vec2 uv=q.xy/q.w*.5+.5;
        uv+=vec2(b,f)*(.004+.008*ripple);
        vec3 g=texture2D(mirror,uv).rgb;
        float fres=pow(1.-abs(normalize(cameraPosition-w).y),3.);
        vec3 color=vec3(.002,.026,.04)*(.85+.27*f);
        color+=g*(.18+.63*fres)*(.7+.31*b);
        color+=vec3(.013,.14,.18)*ripple*(.63+.51*sin(a*11.-clock*9.+.4*f));
        color+=vec3(.03,.161,.134)*pow(max(0.,b*f),4.);
        gl_FragColor=vec4(color,1.);
      }`,
  }));
  water.rotation.x=-PI/2;return water;
}

export function lilies(petal:T.Mesh,centre:T.Mesh,group:T.Group){
  const hero=new T.Group(),pivots:T.Group[]=[],leaves:T.Mesh[]=[];
  const pod=new T.Group();pod.position.y=.24;
  pod.add(centre);hero.add(pod);
  for(let k=0;k<3;k++){
    const n=16-k*3;
    for(let i=0;i<n;i++){
      const yaw=new T.Group();
      yaw.rotation.y=PI*2*(i/n+.127*k);yaw.position.y=.19+.096*k;
      const leaf=petal.clone();
      leaf.scale.setScalar(1.23-.235*k);
      leaf.scale.x*=.742;
      leaf.rotation.z=.24;
      yaw.add(leaf);hero.add(yaw);pivots.push(yaw);leaves.push(leaf);
    }
  }
  group.add(hero);
  const blade=new T.PlaneGeometry(1,1,8,9);
  const distant=new T.InstancedMesh(blade,new T.ShaderMaterial({
    side:T.DoubleSide,vertexShader:`varying vec2 q;varying vec3 dye;
      void main(){
        q=uv;dye=instanceColor;
        float w=pow(max(0.,sin(uv.y*3.14159)),.7);
        vec3 p=vec3((uv.x-.5)*.71*w,.27*uv.y+.23*pow(uv.y,4.)+.071*w*pow(2.*uv.x-1.,2.),uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec2 q;varying vec3 dye;
      void main(){
        float rim=pow(abs(q.x*2.-1.),3.);
        gl_FragColor=vec4(dye*(.081+q.y*q.y*.74+rim*.22)+vec3(.53,.17,.1)*pow(q.y,5.),1.);
      }`,
  }),154*23);
  const pads=new T.InstancedMesh(new T.CircleGeometry(1,36,.05,6.01),new T.ShaderMaterial({
    side:T.DoubleSide,vertexShader:`varying vec2 w;void main(){w=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 w;void main(){
      float r=length(w),vein=pow(abs(cos(atan(w.y,w.x)*18.+r*2.)),19.);
      gl_FragColor=vec4(mix(vec3(.001,.034,.033),vec3(.012,.13,.089),vein*.23+r*.41+smoothstep(.94,1.,r)*.77),1.);
    }`,
  }),307);
  const o=new T.Object3D();
  for(let k=0;k<307;k++){
    const a=k*2.399963,d=7.73+Math.sqrt(k)*2.69,x=d*cos(a),z=d*sin(a),w=.64+1.54*rand(k);
    o.position.set(x,.03+.033*rand(k+11),z);o.rotation.set(-PI/2,0,7*rand(k));
    o.scale.set(w,w*.84,1);o.updateMatrix();pads.setMatrixAt(k,o.matrix);
    if(k>=154)continue;
    for(let i=0;i<23;i++){
      const v=i<13?1:.74;
      o.rotation.order='YXZ';
      o.rotation.set(i<13?-.02:-.54,2*PI*i/(i<13?13:10)+k,0);
      o.position.set(x,.09,z);o.scale.setScalar(w*v*.86);o.updateMatrix();
      distant.setMatrixAt(k*23+i,o.matrix);
      distant.setColorAt(k*23+i,new T.Color().setRGB(.109+.31*rand(k),.016+.043*rand(i),.081+.17*rand(k+21)));
    }
  }
  group.add(distant,pads);
  return (t:number)=>{
    hero.rotation.y=.067*t;hero.position.y=.03*sin(t*2.5);
    leaves.forEach((p,i)=>{
      const k=i<16?0:i<29?1:2;
      const age=t-.44-.27*k-rand(i)*.072;
      const open=s(0,2.48,age);
      p.rotation.x=-.47+.589*open-.096*k+.012*sin(t*2.75+i*.92)*open;
      pivots[i].position.y=.189+.13*k+.011*sin(i+t*2);
    });
  };
}

export function glitter(){
  const n=9600;
  const data=new Float32Array(4*n);
  for(let i=0;i<data.length;i++)data[i]=rand(i+3826);
  const g=new T.InstancedBufferGeometry();
  g.instanceCount=n;
  const unit=new T.PlaneGeometry();
  g.index=unit.index;g.setAttribute('position',unit.attributes.position);g.setAttribute('uv',unit.attributes.uv);
  g.setAttribute('seed',new T.InstancedBufferAttribute(data,4));
  const m=new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock:{value:0},heart:{value:new T.Vector3()}},
    vertexShader:`uniform float clock;uniform vec3 heart;attribute vec4 seed;varying vec3 dye;varying vec2 q;
      void main(){
        q=uv-.5;
        float a=seed.x*6.283,b=seed.y*46.;
        vec3 p=vec3(cos(a)*b,.1+seed.z*13.,sin(a)*b);
        float life=1.;
        p+=vec3(.46*sin(clock*.63+a*21.),sin(a*41.+clock)*.47,.81*cos(clock+seed.y*72.));
        if(seed.w<.36){
          float h=fract(seed.x+clock*.54);
          float side=seed.z<.5?-1.:1.;
          p=heart+vec3(side*(.41+2.4*seed.y+2.44*h),.91-h*4.71+sin(seed.y*6.+clock*3.1-h*2.),(seed.z-.5)*5.-h*.44);
          life=smoothstep(4.78,5.46,clock)*(1.-h)*smoothstep(.0,.17,h);
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float size=(.027+.13*pow(seed.z,6.)+.14*pow(seed.w,19.))*smoothstep(.65,3.,-eye.z);
        eye.xy+=position.xy*size;
        float v=.17+pow(.5+.5*sin(37.*a+clock*(1.+4.*seed.y)),3.);
        dye=mix(vec3(.09,.84,1.),vec3(1.,.52,.121),step(.25,seed.y))*v*life*2.8;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying vec3 dye;varying vec2 q;
      void main(){
        float r=dot(q,q);
        float m=.22*exp(-r*17.)+.84*exp(-r*131.);
        gl_FragColor=vec4(dye,m);
      }`,
  }));
  m.frustumCulled=false;return m;
}
