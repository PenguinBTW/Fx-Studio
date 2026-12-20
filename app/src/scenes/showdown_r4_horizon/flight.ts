// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';

export const {sin,cos,max,min,exp,PI}=Math;
export const cuts=[0,4,8,13,17,21,24,28];
export function s(x:number,y:number,t:number){
  const a=min(1,max(0,(t-x)/(y-x)));return a*a*(3-2*a);
}
type V=[number,number,number];
export function flight(t:number){
  const j=cuts.findIndex(v=>v>Math.floor(t*60+.5)/60)-1;
  const dt=t-cuts[j],u=min(1,max(0,dt/(cuts[j+1]-cuts[j]))),k=s(0,1,u);
  let p:V=[0,0,40],l:V=[0,0,0],fov=37,bank=0,ox=0,oy=0,R=.29,E=.11,tilt=0,lux=3.2;
  if(j===0){
    p=[76-44*u,6.4-6.6*k,29+24*k];l=[56-17*u,2.33-2.91*k,10-5*k];
    fov=32+.86*k;bank=-.095+.17*k;
    ox=-1.36+.35*k;oy=.34-.23*u;R=.817;tilt=.19-.11*u;E=.113;lux=2.72;
  }else if(j===1){
    const a=1.03-.71*k,d=158+42*u;
    p=[-d*sin(a),22+12*sin(PI*u),d*cos(a)];l=[-11+27*k,5+8*u,0];
    ox=1.08-.42*k;oy=.38-.18*u;R=.57-.12*u;tilt=.33-.11*u;E=.103;bank=.18-.25*u;fov=41;lux=2.31;
  }else if(j===2){
    const d=356+729*(.28*u+.72*k);
    p=[-.55*d,68-d*.04,.86*d];l=[d*(.04+.151*k),d*(.087+.049*k),0];fov=35;
    ox=.179-.119*u;oy=.044+.011*sin(u*PI);R=.297-.079*u;tilt=.14-.077*k;E=.107+.046*k;bank=.019-.174*u;
  }else if(j===3){
    p=[12-131*u,42-54*u,53+24*k];l=[-13-46*u,8-8*k,0];bank=-.26+.56*k;fov=49;
    ox=.98-.32*u;oy=-.42+.71*k;R=.67-.09*u;E=.082+.061*u;tilt=-.4+.47*k;lux=3.96;
  }else if(j===4){
    const d=188+132*k;
    p=[-d,12-61*k,87-49*k];l=[-12,d*(.064+.051*k),-d*(.061+.031*k)];
    fov=36;bank=.19-.54*k;
    ox=.42-.29*k;oy=.167+.26*k;R=.52+.19*k;E=.131+.076*k;tilt=-.08-.42*k;lux=4.5+.91*k;
  }else if(j===5){
    const d=358*exp(3.83*u);
    p=[-d,.14*d,.24*d];l=[0,.12*d*(1-k),-.126*d*(1-k)];bank=-.31+.29*k;
    ox=.15*(1-k);oy=.19*(1-k);R=.364-.142*k;E=.121-.091*k;tilt=-.29+.27*k;lux=3.81-2.53*k;
  }else{
    p=[-20000,0,0];fov=31;E=.44+.071*u;R=.586+.067*u;
    tilt=-.025+.051*u;oy=.005;lux=.92-.62*k;
  }
  const heat=.28+.14*sin(t*1.46)+.52*s(12.7,20,t);
  const power=(.072+.54*s(3.91,4.35,t)+.31*s(12.9,13.43,t)+.095*sin(4*t))*(1-s(21.56,23.4,t));
  return {j,p,l,bank,fov,ox,oy,R,E,tilt,lux,heat,power};
}

export function debris(){
  const geo=new T.IcosahedronGeometry(1,2);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const d=.81+.23*sin(p.getZ(i)*7+cos(p.getY(i)*5)*2)+.113*sin(p.getX(i)*13+p.getY(i)*27);
    p.setXYZ(i,p.getX(i)*d,p.getY(i)*d,p.getZ(i)*d*.81);
  }
  geo.computeVertexNormals();
  const mat=new T.ShaderMaterial({
    vertexShader:`varying vec3 N;varying float dist;
      void main(){
        vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);
        N=mat3(modelMatrix*instanceMatrix)*normal;dist=length(cameraPosition-wp.xyz);
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader:`varying vec3 N;varying float dist;
      void main(){
        float n=max(0.,dot(normalize(N),normalize(vec3(1.,.4,-.91))));
        vec3 c=vec3(.007,.011,.017)+vec3(1.,.33,.071)*pow(n,3.)*(.84+step(130.,dist));
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const count=840,mesh=new T.InstancedMesh(geo,mat,count),o=new T.Object3D();
  mesh.frustumCulled=false;
  const r=(i:number)=>{const d=sin(i*184.56+1.82)*7891;return d-Math.floor(d);};
  const seeds=Array.from({length:count},(_,i)=>[r(5*i),r(5*i+1),r(5*i+2),r(5*i+3),r(5*i+4)]);
  return {mesh,move(t:number,j:number,cam:T.Camera){
    mesh.visible=j<6;
    if(!mesh.visible)return;
    mesh.position.copy(cam.position);mesh.quaternion.copy(cam.quaternion);
    seeds.forEach(([x,y,d,v,k],i)=>{
      const z=(.06+d**2)*(j===0?26:j===2?403:144);
      const q=x-t*(.093+.061*v+.067/(d+.17))*(j===0?.29:j===3||j===4?1.62:1);
      o.position.set((q-Math.floor(q)-.5)*z*2,(y-.5)*z*1.09+sin(t*.77+i)*z*.018,-z);
      o.rotation.set(k+t*.57,t*v*1.64,i+t*.43);
      const size=(.00056+.00191*k**3+.009*k**46)*(j===0?.69:1)*z;
      if(i<7&&j!==0&&j<5){
        const when=[4.42,7.29,10.54,13.54,16.2,18.13,19.6][i];
        o.position.set((when-t)*z*(1.23+1.24*v),z*(i%2===0?.206:-.22)+z*(when-t)*.13,-z);
      }
      const near=i<7&&j!==0&&j<5?z*(.019+.049*k):size;
      o.scale.set(near,near*(.51+v),near);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
  }};
}
