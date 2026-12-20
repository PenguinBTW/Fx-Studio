// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Grid } from '../../engine/voxel/core/grid';
import { B } from '../../engine/voxel/core/blocks';
import { model } from './fold';
import { cast } from './cast';
import { box, group, mesh, Chips, noise, paint, type Root, type SetBuilder } from './workbench';
import { actor, PI, sin, cos, S } from './marks';

function coffee(root:Root) {
  const cup=group(root,.76,1.041,.52);
  const body=new T.LatheGeometry([[0,0],[.27,0],[.29,.018],[.3,.042],[.32,.046],[.36,.15],
    [.39,.48],[.393,.55],[.387,.57],[.359,.57],[.352,.547],[.342,.45],[.33,.15],[0,.06]]
    .map(p=>new T.Vector2(...p)),80);
  mesh(cup,body,new T.MeshStandardMaterial({color:0xffedc7,roughness:.21}));
  const blue=new T.MeshStandardMaterial({color:0x17616b,roughness:.31});
  mesh(cup,new T.TorusGeometry(.378,.021,12,96),blue,0,.565).rotation.x=PI/2;
  mesh(cup,new T.TorusGeometry(.19,.046,14,42),blue,.434,.323);
  mesh(cup,new T.TorusGeometry(.385,.012,10,88),blue,0,.45).rotation.x=PI/2;
  mesh(cup,new T.CylinderGeometry(.582,.48,.041,50),blue,0,-.019);
  const grain=new Chips();
  for(let i=0;i<36;i++) {
    const a=2*PI*i/36;
    grain.add(.38*sin(a),.32,.38*cos(a),.034,.033,.008,0x2d687c,0,a);
    if(i%4===0)for(let j=0;j<5;j++){
      const b=a+(j-2)*.09;
      grain.add(.375*sin(b),.246+cos(j*1.54)*.039,.375*cos(b),.028,.043,.008,0xe86132,.27,b);
    }
  }
  grain.cast(cup);
  const milk=new T.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:`varying vec2 v;
    void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float t;
      float hash(vec2 p){return fract(sin(dot(p,vec2(34.22,98.1)))*53129.);}
      float n(vec2 p){vec2 f=smoothstep(vec2(0),vec2(1),fract(p)),i=floor(p);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        float r=length(v),a=13.*r+t*1.63+sin(6.*r+t)*.5;
        vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*v;
        float z=n(q*3.6)*.55+n(q*7.1)*.23+n(q*18.7)*.16+n(q*44.)*.06;
        float foam=smoothstep(.52,.655,z+.26*smoothstep(.78,1.,r));
        vec3 col=mix(vec3(.039,.009,.005),vec3(.74,.26,.07),z*z);
        col=mix(col,vec3(1.32,.91,.57),foam);
        col+=vec3(1.1,.83,.46)*smoothstep(.93,.98,r);
        col+=vec3(.8,.84,.94)*smoothstep(.48,.5,v.y)*(1.-smoothstep(.78,.81,v.y))*step(.18,abs(v.x+.13))*.51;
        gl_FragColor=vec4(col,1.);
      }`});
  mesh(cup,new T.CircleGeometry(.359,96),milk,0,.527).rotation.x=-PI/2;
  const steam=Array.from({length:3},(_,i)=>{
    const path=new T.CatmullRomCurve3(Array.from({length:38},(_,j)=>new T.Vector3(.076*sin(j*.25+i),j*.015,.045*cos(j*.34))));
    const m=mesh(cup,new T.TubeGeometry(path,38,.012,6,false),new T.MeshBasicMaterial({
      color:0xffedc9,transparent:true,opacity:.32,depthWrite:false}),.121*(i-1),.532);
    m.castShadow=false;return m;
  });
  const dream=group(cup,0,.529,0);
  const couple=[cast(dream,true),cast(dream,false)];
  const shore=new Chips();
  for(let i=0;i<61;i++){
    const a=i*2*PI/61,r=.222+.013*sin(3*a);
    shore.add(r*cos(a),0,r*sin(a),.062,.008,.025,0xf7d495,0,-a);
  }
  shore.cast(dream);
  const island=model(dream);
  return (t:number,k:number)=>{
    dream.visible=k>0;
    if(k>0){
      const a=1.22-1.76*t;
      couple.forEach((c,i)=>{
        const q=a+.75*i,r=.222+.013*sin(q*3);
        const m=actor(t,r*cos(q),.004,r*sin(q),Math.PI-q,t*6.4+i*.5,1);
        m.pl.scale=.056*k;c.perform(m,t);
      });
      island.root.scale.setScalar(.22*S(.05,1,k));
      island.root.position.y=.197*S(.05,1,k);
      island.root.rotation.y=.7*sin(t*1.35);
      island.rotor.rotation.z=t*2;
    }
    milk.uniforms.t.value=t;
    steam.forEach((s,i)=>{s.rotation.y=.76*t+i*1.46;s.scale.y=.83+.27*sin(t*2+i);s.material.opacity=(.14+.085*cos(t*3+i))*(1-k);});
  };
}
export function roomGrid(){
  const g=new Grid('loft');
  g.box(-10,-1,-8,10,-1,10,B.spruce_planks);
  for(let i=-10;i<=10;i++)for(let y=0;y<9;y++){
    g.set(i,y,-7,i%5===0||y===7?B.dark_oak_log:y<1?B.spruce_planks:B.oak_planks);
    if(y<5&&Math.abs(i)>2)g.set(i,y,-6,B.bookshelf);
    if(i>=-3&&i<2&&y>=1&&y<6)g.set(i,y,-7,B.window_warm2);
  }
  for(const x of [-9,9])for(let z=-6;z<8;z++)g.box(x,0,z,x,7,z,z%3?B.bookshelf:B.dark_oak_log);
  g.box(-9,8,-7,9,8,6,B.spruce_planks);
  for(let i=-8;i<9;i+=4){
    g.box(i,7,-6,i,7,6,B.dark_oak_log);
    g.box(i,5,-3,i,6,-3,B.chain);
    g.set(i,4,-3,B.lantern);
  }
  return g;
}
function notebook(parent:Root){
  const book=group(parent,-.04,1.02,1.51);
  book.rotation.y=-.12;
  box(book,0,0,0,1.87,.04,1.1,0x1f635e);
  box(book,0,.047,0,1.82,.063,1.056,0xeab97d);
  box(book,0,.086,0,1.827,.013,1.052,0xffefc6,.32);
  const b=new Chips();
  for(let i=0;i<18;i++)b.add(-.876,.098,-.48+i*.055,.038,.012,.009,0x684433);
  for(let i=0;i<10;i++)b.add(.024,.094,-.46+i*.1,1.643,.001,.0026,0xc5c5ac);
  for(const i of [-1,1])b.add(.62*i,.096,.038,.44,.002,.091,0x60604d,i*.05);
  for(let i=-6;i<=6;i++){
    const x=i*.097,z=-.18+x*x*.32;
    b.add(x,.097,z,.102,.002,.016,0x413b36,0,-x*.55);
    if(i%2===0)b.add(x,.097,z+.133,.017,.002,.27,0x51413a);
    if(i)b.add(x,.098,z+.184,.098,.002,.018,0x46322a,0,-x*.55);
  }
  b.cast(book);
  const last=box(book,0,.1,.004,.117,.002,.022,0x352333);
  const pencil=group(book,.62,.134,.19);pencil.rotation.y=-.7;
  box(pencil,0,0,0,.79,.068,.07,0xf39716);
  box(pencil,.32,0,0,.075,.078,.076,0xbbbfb6);
  box(pencil,.391,0,0,.066,.069,.07,0xef694a);
  mesh(pencil,new T.ConeGeometry(.047,.127,6),paint(0xc59a61),-.45).rotation.z=PI*.5;
  box(pencil,-.511,0,0,.032,.017,.016,0x1b1822);
  const tip=new T.Vector3();
  return (t:number,stroke:number)=>{
    const finish=t>126;
    last.scale.x=Math.max(.00001,stroke);
    last.position.x=finish?-.0585*(1-stroke):0;
    const moving=finish?S(126.52,128.12,t)*(1-S(129.96,131.3,t)):0;
    pencil.rotation.set(0,-.7+.31*moving,.81*moving);
    tip.set(.521,0,0).applyQuaternion(pencil.quaternion);
    tip.add(new T.Vector3(-.0585+.117*stroke,.102,.004));
    pencil.position.set(.62,.134,.19).lerp(tip,moving);
  };
}
export function makeDesk(stage:Parameters<SetBuilder>[0],parent:T.Group,display?:typeof model){
  stage.addGrid(roomGrid(),{parent});
  const b=new Chips();
  for(let j=0;j<11;j++){
    const z=j*.25-.27;
    b.add(0,.917,z,7,.164,.249,j%3?0xb46d3e:0xa35e34);
    for(let k=0;k<50;k++)b.add(-3.5+7*noise(j,k),.9994,z+noise(k,j)*.228-.115,.06+noise(k,j)*.31,.0012,.006,k%3?0x985531:0xd89558);
  }
  for(const j of [-1,1]){
    b.add(j*2.67,.44,.97,.38,.88,.5,0x774123);
    for(let i=0;i<7;i++){
      b.add(j*2.78,1.12+i*.223,.56,.96,.2,.78,0xf7dba8);
      b.add(j*2.78,1.21+i*.223,.56,1.02,.052,.86,[0x236d68,0x8c2525,0xcd7929][i%3]);
      b.add(j*3.24,1.11+i*.223,.56,.089,.2,.86,0x632637);
    }
  }
  b.cast(parent);
  const rotor=(display??model)(group(parent,-.989,2.07,.417));
  rotor.root.rotation.y=-.41;
  box(parent,-.989,1.064,.417,1.58,.112,1.47,0x622d26);
  for(const sign of [-1,1])for(const side of [-1,1])
    box(parent,-.989+.75*sign,1.86,.417+.674*side,.022,1.58,.022,0xf6c981,.35);
  for(const side of [-1,1])box(parent,-.989,2.65,.417+.674*side,1.53,.031,.032,0xffe2b1,.45);
  const mug=coffee(parent),line=notebook(parent);
  const light=new T.PointLight(0xffcc7c,8,9);
  parent.add(light);light.position.set(1.87,3.81,1.34);
  const string=new Chips();
  for(let i=-19;i<=19;i++){
    const x=i*.29;
    string.add(x,3.8+x*x*.061,-3,.31,.024,.026,0x402322,x*.12);
    if(i%2)string.add(x,3.67+x*x*.061,-3,.13,.23,.12,0xffbe55);
  }
  string.cast(parent,3);
  const rain=new Chips();
  for(let i=0;i<280;i++)rain.add(noise(i,77)*4.94-2.96,1+noise(i,122)*7,-5.91,.014,.05+noise(4,i)*.21,.025,0x9cd1e6,-.14);
  const drops=rain.cast(parent,.23);
  return (f:Parameters<ReturnType<SetBuilder>>[0])=>{
    rotor.rotor.rotation.z=f.time*.82;
    mug(f.time,f.mini??0);line(f.time,f.stroke??0);
    drops.position.y=-.88+.83*sin(f.time*1.47);
    light.intensity=7+.32*sin(f.time*4);
  };
}
export const desk:SetBuilder=(stage,parent)=>makeDesk(stage,parent);
