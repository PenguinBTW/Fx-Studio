// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type { GLTFInstance } from '../../engine/gltf';

export const {sin,cos,PI,exp,abs}=Math;
export const sat=(x:number)=>Math.min(1,Math.max(x,0));
export function s(a:number,b:number,t:number){const k=sat((t-a)/(b-a));return k*k*(3-2*k);}
export const mix=(a:number,b:number,k:number)=>a+(b-a)*k;
export const cuts=[0,2.4,4.8,6.4,8,10.4,12,13.6,14.4,14.45,16.8,19.2,22];
export const exposure=(t:number)=>Math.floor((t+1/120)*12)/12;
export const frame=(t:number)=>Math.max(0,Math.floor(t*60+.5));
export const shot=(t:number)=>cuts.findIndex(a=>a>frame(t)/60)-1;

// Angles in the exposure chart are absolute angles relative to the original cutouts.
// back, head, rear arm / forearm, front arm / forearm, far thigh / shin, near thigh / shin.
const keys=[
  [0,-3,-7,10,14,-10,-15,9,6,-8,-6],
  [2.33,-3,-6,10,19,-11,-15,9,6,-8,-6],
  [3.83,-3,-9,11,22,-10,-12,9,6,-8,-6],
  [4.17,-3,1,16,24,-9,-11,9,6,-8,-6],
  [6.25,3,1,17,26,-10,4,9,6,-8,-6],
  [6.42,-5,6,18,66,-31,46,12,3,-12,-6],
  [6.95,-12,0,38,92,-39,62,17,0,-19,0],
  [7.2,-18,-3,70,101,-72,-40,23,-4,-26,-5],
  [7.52,-29,-6,42,73,-92,-83,49,-15,-41,-27],
  [7.83,-54,-12,28,18,-117,-112,78,-28,-48,-51],
  [8,-71,-20,91,97,-127,-118,103,16,-69,-61],
  [8.33,-55,-16,-82,24,48,123,-34,-92,87,-23],
  [8.67,-67,-24,-112,-96,72,113,-62,-74,117,-14],
  [9,-51,-13,59,144,-88,9,92,-33,-20,-116],
  [9.33,-64,-11,83,131,-115,-81,106,-9,-48,-93],
  [9.65,-68,-15,-52,42,50,127,-42,-111,109,-15],
  [10,-51,-11,-96,-40,85,131,-78,-108,76,-27],
  [10.4,-50,-6,73,97,-99,-55,94,-17,-61,-77],
  [11,-41,-2,88,100,-108,-78,106,-25,-61,-84],
  [11.7,-36,6,105,120,-49,43,62,-65,-56,-121],
  [12,-35,-15,97,145,-28,103,122,46,29,-106],
  [12.42,-12,-6,44,133,7,95,102,15,55,-66],
  [12.85,14,21,86,94,-61,18,8,-61,-55,-121],
  [13.44,-15,11,89,105,-85,56,54,-45,-52,-84],
  [13.85,-29,3,73,97,-78,66,94,0,-46,-71],
  [14.23,-37,-3,42,74,-71,50,101,13,-41,-71],
  [14.42,-61,-16,-69,-34,97,93,86,-18,-52,-82],
  [14.75,-62,-12,-109,-88,97,95,77,-6,-68,-88],
  [15.4,-48,-6,-84,-91,93,101,35,-43,-52,-84],
  [16.75,-25,4,-72,-44,72,90,22,-38,-28,-53],
  [17.6,-15,11,-49,-31,31,37,18,-24,-12,-41],
  [19.2,-4,16,-29,-15,12,19,9,-12,-7,-14],
  [22,-3,18,-20,-5,11,15,6,-4,-4,-13],
];
function drawing(t:number){
  const i=Math.max(1,keys.findIndex(v=>v[0]>t));
  const a=keys[i-1],b=keys[i];
  return a.map((x,k)=>mix(x,b[k],s(a[0],b[0],t))*PI/180);
}

export function actor(model:GLTFInstance){
  const node=(id:string)=>model.part(id);
  const root=model.root;
  const u={clock:{value:0},glint:{value:0}};
  const cel=new T.ShaderMaterial({
    uniforms:u,vertexColors:true,side:T.DoubleSide,depthWrite:false,depthTest:false,
    vertexShader:`varying vec3 dye; varying vec2 q; varying vec2 pos;
      void main(){
        dye=color.rgb;q=uv;pos=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform float clock,glint;varying vec3 dye;varying vec2 q,pos;
      void main(){
        vec2 st=q*2.-1.;
        vec3 n=normalize(vec3(st.x*.56,st.y*.42,1.1-min(.95,dot(st,st)*.29)));
        float L=dot(n,normalize(vec3(1.,.62,.48)));
        vec3 v=mix(vec3(.69,.62,.78),vec3(.96,.94,.97),smoothstep(-.07,-.05,L));
        v=mix(v,vec3(1.05,1.03,1.),smoothstep(.31,.34,L));
        v=mix(v,vec3(1.18,1.08,.98),smoothstep(.79,.81,L));
        float rim=smoothstep(.946,.975,L);
        vec3 c=dye*v+rim*(dye+.023)*vec3(.84,.51,.29);
        if(dye.r>.76 && dye.g>.18 && dye.g<.77 && dye.b<.11)c+=glint*vec3(2.7,1.27,.26);
        c+=dye*vec3(.13,.067,.055)*sin(pos.y*2.+clock*1.4);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(o instanceof T.Mesh){o.material=cel;o.renderOrder=100+Math.round(o.getWorldPosition(new T.Vector3()).z*1000);o.frustumCulled=false;}
  });
  const scarf=new T.Group();
  node('coat').add(scarf);scarf.position.set(-.36,2.96,-.05);
  const strips=[0,1,2,3,4].map(i=>{
    const m=new T.Mesh(new T.PlaneGeometry(1,1,55,1),new T.ShaderMaterial({
      uniforms:{...u,layer:{value:i},gust:{value:0}},side:T.DoubleSide,depthTest:false,depthWrite:false,
      vertexShader:`uniform float clock,layer,gust; varying vec2 v;
        void main(){
          v=uv;float k=step(2.5,layer);
          float x=uv.x*(6.7+3.4*gust-1.45*k);
          float y=-x*(1.-gust)*.49-.19*k+(.21+.18*k+.19*uv.x)*sin(clock*6.2-x*1.57-k)*min(1.,x);
          y+=(.62+.7*k)*sin(.77*x-clock*2.9+k)*uv.x;
          y+=(.5-uv.y)*(.42+.23*uv.x)*mix(1.,.51,k)*(layer==0.||layer==3.?1.12:layer==2.?.17:1.);
          if(layer==2.)y+=.12;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(-x,y,0.,1.);
        }`,
      fragmentShader:`uniform float layer;varying vec2 v;
        void main(){if(v.x>.955+.044*abs(v.y*2.-1.))discard;
          vec3 c=layer==3.||layer==0.?vec3(.022,.003,.019):layer==2.?vec3(1.45,.16,.051):
           mix(vec3(.41,.005,.046),vec3(1.21,.012,.051),step(.27,v.y+.11*sin(v.x*24.)));
          gl_FragColor=vec4(c,1.);
        }`,
    }));
    m.renderOrder=35+i;m.frustumCulled=false;scarf.add(m);return m;
  });
  const eye=node('suneye'),lid=node('lid');
  return (t:number,j:number)=>{
    const q=Math.max(0,exposure(t)), pose=drawing(j===7?Math.min(q,14.166667):q);
    const [,lean,head,ba,bw,fa,fw,bt,bs,ft,fs]=pose;
    const flip=PI*2*s(12.04,13.18,q);
    const gust=.34+.53*s(2,4,q)-.3*s(5,6,q)+.41*s(6.3,7.6,q)-.43*s(16.5,19.4,q);
    root.rotation.z=-flip;
    node('coat').rotation.z=lean;
    node('profile').rotation.z=head-lean;
    node('earring').rotation.z=-head-.14+.42*sin(q*7)-gust*.66;
    node('bang').rotation.z=.035*sin(q*8);
    node('ponytail').rotation.z=-head-.08+.28*sin(q*6)*gust+(.71-gust)*.67;
    for (const [n,a,w,th,sh] of [['far',ba,bw,bt,bs],['near',fa,fw,ft,fs]] as const){
      node(n+'Arm').rotation.z=a-lean;
      node(n+'Wrist').rotation.z=w-a;
      node(n+'Hand').rotation.z=.15*sin(q*9)+(n==='near'&&q>=14.4?1.12:0);
      node(n+'Thigh').rotation.z=th;
      node(n+'Calf').rotation.z=sh-th;
      node(n+'Shoe').rotation.z=q<8?-sh:.25-sh*.6;
    }
    scarf.rotation.z=-lean+.14;
    for (const strip of strips)strip.material.uniforms.gust.value=gust;
    u.clock.value=q;u.glint.value=s(5.27,6.3,t)+.41*s(13,14,t);
    eye.visible=q>=4;lid.visible=!eye.visible;eye.scale.y=.38+.62*s(3.95,4.16,q);
    const ground=(a:number,b:number)=>2*cos(a)+1.86*cos(b)+.46;
    root.position.set(0,0,0);
    if(j<4) {
      const reach=Math.min(ground(ft,fs),ground(bt,bs));
      root.position.y=reach-4.25;
      for(const [n,a] of [['near',ft],['far',bt]] as const){
        const bend=-Math.acos(Math.min(1,(reach-.46-2*cos(a))/1.86));
        node(n+'Calf').rotation.z=bend-a;
        node(n+'Shoe').rotation.z=-bend;
      }
    }
    if(j===4)root.position.y=.55*sin(q*6.2)-1.3*(1-s(8,8.46,q));
    root.visible=j!==11;
    root.updateMatrixWorld(true);
  };
}

export function shoot(cam:T.PerspectiveCamera,t:number,j:number,marks:Record<string,T.Vector3[]>){
  const h=cuts[j],u=sat((t-h)/(cuts[j+1]-h)),k=s(0,1,u);
  const centre=new T.Vector3(0,.3,0);
  let size=16,roll=0;
  const focus=(id:string)=>{
    const smoothTime=j===7?Math.min(t,14.168):t;
    const q=Math.max(cuts[j]*12,Math.min(smoothTime*12-.5,cuts[j+1]*12-1)), a=Math.floor(q);
    centre.copy(marks[id][a]).lerp(marks[id][a+1],q-a);
  };
  if(j===0){
    size=25-7*k-u*2;centre.set(6.52-u*2.5,.91,0);roll=-.06+.035*u;
  }else if(j===1){
    focus('suneye');size=3.69-1.73*(.68*u+.32*k);centre.x-=.17;centre.y-=.26;roll=.055-.196*k;
  }else if(j===2){
    focus('suneye');size=1.01-.47*k;centre.x+=.028;roll=.11+.14*k;
  }else if(j===3){
    size=13.4+1.9*k;centre.set(1.12,.57-k*1.44,0);roll=-.065-k*.08;
  }else if(j===4){
    size=11.8+2.88*sin(u*PI)-2.55*exp(-u*10);centre.set(2.44-.93*k,-.51,0);roll=.21-.35*k+.041*sin(11*t);
  }else if(j===5){
    focus('profile');size=6.2-2.51*k;centre.x+=.43;centre.y-=.29;roll=.12+.27*k;
  }else if(j===6){
    size=16+9*k;centre.x=4.12;roll=.21-.61*sin(u*PI);
  }else if(j===7){
    focus('suneye');size=3.86-2.13*k;centre.x+=.17;centre.y-=.37;roll=-.15-.16*k;
  }else if(j===8||j===9){
    const dt=t-14.4;focus('nearHand');
    size=9.2+13*(1-exp(-dt*2.45));centre.x-=size*.112;centre.y-=size*.052;
    roll=.22-.35*k+.036*sin(dt*109)*exp(-dt*5);
    centre.y+=.59*sin(96*dt)*exp(-dt*6);
  }else if(j===10){
    size=20+u*8;centre.set(4.5,-.22,0);roll=-.1+.1*k;
  }
  cam.fov=j===2?13:j===1||j===7?24:38;
  cam.position.set(centre.x,centre.y,centre.z+size/(2*Math.tan(cam.fov*PI/360)));
  cam.rotation.set(0,0,roll);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  return size;
}
