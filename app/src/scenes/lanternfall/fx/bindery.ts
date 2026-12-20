// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { hash3, smooth } from '../../../engine/voxel/core/math';

// Inlaid brass and a hand-cut mobile share a stepped four-point star.
export function bindery(parent:T.Group,envMap:T.Texture) {
  const gold=new T.MeshStandardMaterial({color:0xffb840,emissive:0xaf510d,emissiveIntensity:.41,metalness:.8,
    roughness:.3, envMap,envMapIntensity:1.1});
  const teal=new T.MeshStandardMaterial({color:0x229799,emissive:0x0b5158,roughness:.45,metalness:.51,envMap});
  const geometry=new T.BoxGeometry();
  const cell=(root:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material=gold)=>{
    const q=new T.Mesh(geometry,m);q.position.set(x,y,z);q.scale.set(w,h,d);root.add(q);return q;
  };
  const star=(p:T.Object3D,x:number,y:number,z:number,size:number)=>{
    const group=new T.Group();
    for(let i=-3;i<=3;i++){
      const n=[9,5,3,1][Math.abs(i)];
      cell(group,i*.125,0,0,.126,n*.125,.1);
    }
    cell(group,0,0,.063,.23,.23,.051,teal).rotation.z=Math.PI/4;
    p.add(group);group.position.set(x,y,z);group.scale.setScalar(size);
    return group;
  };
  const cx=-.375;
  const cover=new T.Group();cover.position.set(cx,1.189,.063);cover.rotation.x=-Math.PI/2;
  parent.add(cover);
  for(const sign of [-1,1]) {
    cell(cover,sign*1.05,0,0,.009,1.05,.002);
    cell(cover,0,sign*.526,0,2.1,.009,.002);
    for(const k of [-1,1]){
      const x=sign*.946,y=k*.421;
      cell(cover,x,y,0,.149,.011,.002).rotation.z=-.785*k*sign;
      star(cover,x,y,.01,.088);
    }
  }
  // Contact shadow on the vellum, not a floating luminous base.
  const pool=new T.Mesh(new T.PlaneGeometry(1.23,1.23),new T.ShaderMaterial({
    vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){float d=length(v);gl_FragColor=vec4(.005,.002,.015,.86*(1.-smoothstep(.29,.48,d)));}`,
    transparent:true,depthWrite:false,
  }));
  pool.rotation.x=-Math.PI/2;pool.position.y=1.191;parent.add(pool);
  for(const side of [-1,1]){
    for (const h of [.011,.032]) {
      cell(parent,cx,.97+side*(.208-h),.69,1.57,h>.012?.004:.008,.005);
      cell(parent,cx+side*(.794-h),.97,.69,h>.012?.004:.008,.398,.005);
    }
    for(const k of [-1,1]){
      const x=cx+side*.732,y=.97+k*.14;
      cell(parent,x,y,.692,.066,.066,.009).rotation.z=.785;
      cell(parent,x,y,.699,.041,.041,.006,teal).rotation.z=.785;
    }
    const a=cx+side*.681;
    star(parent,a,1.047,.699,.079);
    for(let j=1;j<4;j++)cell(parent,a-side*(.046+j*.021),1.047,.697,.011,.011,.008);
    for(let row=0;row<6;row++){
      const y=.817+.058*row;
      cell(parent,cx+side*.958,y,.692,.038,.023,.009,teal);
    }
  }
  const mobiles:T.Group[]=[];
  for(let i=0;i<11;i++) {
    const x=(i%2?1:-1)*(1.6+hash3(i,33,4)*2.7), y=1.59+hash3(i,3,5)*2.04, z=-1.44-hash3(i,81,7)*2;
    cell(parent,x,y+1.5,z,.008,3,.008);
    mobiles.push(star(parent,x,y,z,.166+.162*hash3(i,5,3)));
  }
  const gleam=new T.MeshBasicMaterial({color:new T.Color(3.8,1.79,.51)});
  const twinkles=[[-.59,2.56],[.045,2.35],[.39,2.62],[-1.16,2.43]].map(([x,y])=>{
    const q=new T.Group();parent.add(q);q.position.set(x,y,.52);
    cell(q,0,0,0,.14,.011,.009,gleam);
    cell(q,0,0,0,.011,.23,.009,gleam);
    return q;
  });
  return (t:number)=>{
    mobiles.forEach((m,i)=>{m.rotation.y=.84*Math.sin(i*14+t*1.82);m.rotation.z=.148*Math.sin(i+t*2);});
    twinkles.forEach((q,i)=>{
      const u=smooth(9.26+i*.159,9.61+i*.159,t);
      q.visible=u>0 && u<1;
      q.scale.setScalar(.01+Math.sin(Math.PI*u)*.58);
      q.rotation.z=u*.84;
    });
  };
}
