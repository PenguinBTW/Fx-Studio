// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,T,bake,basic,box,card,dice,drum,glint,group,mesh,place,ring,s,sign,tau,turn} from '../../viopls_reel/stage';
import {laboratory,optic} from './glass';

function pool(p:T.Object3D){
  const g=group(p);
  const liquid=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time:{value:0}},vertexShader:`varying vec2 v;void main(){
      v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float time;void main(){
      float x=42.*v.x,y=1.-v.y;
      float d=y-.009-.005*sin(2.*x+time*4.)-.003*cos(3.1*x-time*6.);
      if(d<0.)discard;
      vec3 c=vec3(.036,.33,.44)+.016*sin(x*3.+cos(time+24.*y));
      c+=vec3(1.02,1.7,2.)*(1.-smoothstep(.0,.005,d));
      gl_FragColor=vec4(c,.46+.43*exp(-48.*d));
    }`});
  mesh(g,new T.CylinderGeometry(1.69,1.54,1.56,144,1,true),liquid,0,-.78,0);
  const wall=new T.MeshPhysicalMaterial({color:'#d4f8ff',transparent:true,opacity:.18,roughness:.08,
    clearcoat:1,metalness:.47,depthWrite:false,side:T.DoubleSide});
  mesh(g,new T.CylinderGeometry(1.73,1.56,1.64,144,1,true),wall,0,-.74,0);
  drum(g,wall,0,-.036,0,1.691,.024);
  drum(g,basic('#364e5b'),0,-1.61,0,1.57,.12);
  for(const [y,r] of [[.08,1.73],[-.001,1.69],[-1.54,1.56]])
    ring(g,basic('#c0e6f2',1.18),0,y,0,r,.019).rotation.x=Math.PI/2;
  const handle=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:21},(_,k)=>{
    const phi=k*Math.PI/20;
    return new T.Vector3(1.74*Math.cos(phi),-.2-.95*Math.sin(phi),1.97*Math.sin(phi));
  })),72,.026,10);
  mesh(g,handle,new T.MeshStandardMaterial({metalness:.78,roughness:.31,color:'#95b6c3'}));
  return {g,liquid};
}

export function bath(b:Bench){
  const {a,p,steel}=laboratory(b);
  const water=pool(p),drop=group(p);
  const hot=optic(drop);
  hot.o.rotation.z=Math.PI/2;
  const scale=.49;
  hot.o.scale.setScalar(scale);
  const orange=basic('#ff630c',3.5);
  const rod=turn(p,steel,[[0,0],[.23,0],[.29,.18],[.29,2.95],[0,2.95]]);
  rod.position.y=1.88;
  drum(p,orange,0,1.89,0,.199,.13);
  const halo=glint(drop,0,-.39,.52,2.58,'#ff720d',1.7);
  const light=place(p,new T.PointLight('#ff780e',3,3));
  const rand=dice(257),bubbles=group(p);
  const m=new T.MeshPhysicalMaterial({color:'#c8f4fa',metalness:.8,roughness:.14});
  const fizz=Array.from({length:195},()=>{
    const radius=.009+.049*rand();
    const o=mesh(bubbles,new T.SphereGeometry(radius,12,8),m);
    return {o,x:rand()-.5,v:rand(),t0:46.29+rand()*.48,z:rand()-.5};
  });
  const waves=Array.from({length:4},()=>ring(p,basic('#c6f1fa',1.97),0,-.83,0,1,.009));
  water.g.position.y=-.86;
  a.play=(t,i,u)=>{
    const cold=s(46.32,47.32,t);
    water.liquid.uniforms.time.value=t;
    hot.o.scale.x=scale*(.64+.36*s(44.11,45.96,t));
    hot.o.scale.y=hot.o.scale.z=scale*(.7+.3*s(43.41,45.88,t));
    const detach=s(45.39,46.96,t);
    drop.position.y=1.86-2.63*hot.o.scale.x-1.14*detach;
    drop.position.x=.702*hot.o.scale.y;
    drop.rotation.z=-.085*detach;
    hot.params.burn.value=1-cold;
    light.position.copy(drop.position);light.intensity=2.2*(1-cold);
    halo.material.opacity=1-cold;
    waves.forEach((wave,k)=>{
      const v=s(46.26+k*.083,47.36+k*.083,t);
      wave.rotation.x=Math.PI/2;wave.scale.setScalar(1.31*v);
      wave.position.x=.29;wave.visible=v>0&&v<1;
    });
    for(const {o,x,v,t0,z} of fizz){
      const d=t-t0;
      o.visible=d>0;
      o.position.set(.28+x*(.77+d*2.41),-.86+(v-.32)*d*4-3.5*d*d,z);
      o.visible=d>0&&Math.hypot(o.position.x,z)<1.47&&o.position.y>-2.24;
    }
    a.look([0,1.36-2.32*s(44.45,47.54,t),0],2.58+1.53*u,66,-.29+.54*u,.12+.07*u,-.043+.043*u,23);
    a.flare=.51*s(46.29,46.45,t)*(1-s(46.45,46.96,t));
  };
  return a;
}

export function chamber(b:Bench,dry=false){
  const {a,p,steel,dark,blue}=laboratory(b);
  const ringwork=group(p,0,0,-1.21),ceramic=b.mat('#e8f7ff',.41,.14),copper=b.mat('#d47331',.3,.78);
  for(const [r,w] of [[2.62,.24],[2.27,.056],[2.16,.025],[1.81,.135],[1.63,.034]]){
    ring(ringwork,w<.05?blue:steel,0,0,0,r,w);
  }
  for(let j=0;j<48;j++){
    const g=group(ringwork);g.rotation.z=j*tau/48;
    drum(g,dark,2.62,0,.19,.075,.18).rotation.x=Math.PI/2;
    box(g,ceramic,2.095,0,.058,.115,.028,.032);
  }
  bake(ringwork);
  const hardware=Array.from({length:8},(_,j)=>{
    const g=group(p);g.rotation.z=tau*(j+.5)/8;
    const tool=group(g);
    for(const [y,w,r] of [[.13,.26,.074],[.36,.26,.145],[.58,.17,.185],[.9,.5,.222],[1.8,1.55,.29]]){
      drum(tool,y===.36?copper:y===.9?ceramic:steel,0,y,0,r,w);
    }
    for(let k=0;k<7;k++)drum(tool,dark,0,1.24+.095*k,0,.33,.044);
    drum(tool,blue,0,.43,0,.164,.031);
    bake(tool);
    const beam=drum(g,basic('#ff3719',4.8),0,.871,0,.008,.51);
    return {tool,beam};
  });
  const glass=optic(p,true);
  const tail=turn(p,basic('#ff7b19',3.8),[[0,.17],[.26,.17],[.17,.46],[.078,.69],[.032,1.06],[.018,1.51],[0,1.61]]);
  const light=place(p,new T.PointLight('#ff6516',4,5),0,0,.4);
  const halo=glint(p,0,0,.63,2.64,'#ff8e19',1.37);
  const gauge=group(p,0,-1.38,1.02);
  const glassWall=new T.MeshPhysicalMaterial({color:'#b3eaf7',transparent:true,opacity:.18,metalness:.52,roughness:.18,depthWrite:false});
  const water=box(gauge,b.mat('#1383a7',.18,.27),0,0,0,2.95,.69,.22,.027);
  box(gauge,glassWall,0,-.13,0,3.04,.9,.31,.04);
  for(const d of [-1,1]){
    box(gauge,steel,0,-.13+d*.456,0,3.22,.083,.398,.024);
    box(gauge,steel,d*1.54,-.13,0,.107,.917,.365,.028);
  }
  for(let i=-12;i<=12;i++)box(gauge,ceramic,i*.114,.184,.163,.015,i%3?.071:.129,.022);
  card(gauge,sign(b,'WATER','#15353e','#d4f9fc','900 Wide'),0,-.146,.167,1.056,.3);
  a.play=(t,i,u)=>{
    const temp=s(48.13,50.1,t)*(1-s(54.82,57.64,t)),floating=s(48.2,51.38,t);
    glass.o.position.y=-.57+.57*floating+.029*Math.sin(t*4);
    glass.o.scale.set(.55,.57+.17*(1-floating)-.02*s(53.65,54.37,t),.55);
    glass.params.burn.value=temp;
    tail.position.copy(glass.o.position);
    tail.scale.y=1-.86*s(53.22,54.12,t);
    tail.visible=t<54.16;
    const drain=s(52.11,52.85,t);
    water.scale.y=1-drain;water.position.y=-.17-.345*drain;water.visible=drain<1;
    gauge.position.y=-1.53-.24*(1-floating);
    gauge.position.x=7.24*(1-s(50.42,51.48,t)+s(52.81,53.79,t));
    if(dry){
      gauge.visible=false;tail.visible=false;
      glass.o.position.y=.071*Math.sin(3.8*t)-.44*(1-s(47.8,49.87,t));
      glass.o.scale.setScalar(.55);
      glass.params.burn.value=.72+.28*s(53,54.5,t);
    }
    halo.material.opacity=glass.params.burn.value;halo.position.y=glass.o.position.y;
    light.intensity=5.97*glass.params.burn.value;
    for(const [j,{tool,beam}] of hardware.entries()){
      tool.position.y=2.27-1.14*s(47.23+j%3*.29,50.18,t);
      beam.visible=t>(dry?53:50.17) && t<55.23 && j%2===0;
    }
    ringwork.rotation.z=t*.12;
    if(i===12)a.look([0,-.14,0],6.09-2.36*u,42,-.44+.61*u,.16-.07*u,-.22+.25*u,19);
    if(i===13){
      const clear=s(52.78,53.64,t);
      a.look([0,-.76+.87*clear,0],5.07-2.66*clear,70,.17-.33*u,.19-.25*u,.047,18);
    }
    if(i===14)a.look([0,0,0],2.39-.68*u+.44*s(.55,1,u),85,-.39+.57*u,-.25+.33*u,.18-.24*u,29);
  };
  return a;
}
