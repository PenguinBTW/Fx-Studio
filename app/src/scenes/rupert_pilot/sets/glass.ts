// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench, Set,T,type Node,basic,bake,box,card,dice,group,mesh,mix,s,tau} from '../../viopls_reel/stage';

export function laboratory(b:Bench){
  const a=new Set(b,'#102835',.031,6,6600,2.72,3.2);
  const p=a.scene,steel=b.mat('#7e989f',.31,.8),dark=b.mat('#15242e',.35,.5);
  const bg=group(p),blue=basic('#96d7f4',1.25),white=basic('#ffebcf',1.4);
  box(bg,dark,0,-2.51,0,28,.2,19);
  box(bg,dark,0,0,-6,36,20,.2);
  for(let j=-8;j<=8;j++){
    const x=j*1.37;
    box(bg,steel,x,0,-5.87,.11,15,.17);
    if(j!==0)box(bg,j%3?blue:white,x+.09,0,-5.73,j%3?.034:.27,14,.038);
    for(let k=-1;k<4;k++)box(bg,steel,x+.67,k*2.1,-5.77,1.31,.07,.12);
    box(bg,steel,x,-2.38,0,.077,.03,16);
  }
  for(const y of [-1.6,1.96]) {
    box(bg,steel,0,y,-2.85,21,.34,.47,.07);
    box(bg,blue,0,y,-2.59,20,.033,.024);
  }
  bake(bg);
  const diffuser=new T.ShaderMaterial({vertexShader:`varying vec2 coord;
    void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coord;void main(){
      vec2 q=coord-.5;
      vec3 c=mix(vec3(.003,.01,.017),vec3(.08,.19,.249),exp(-10.*dot(q,q)));
      c+=vec3(.036,.085,.119)*exp(-18.*abs(q.y+.15));
      gl_FragColor=vec4(c,1.);
    }`});
  card(p,diffuser,0,0,-4.82,7.45,8.92);
  return {a,p,steel,dark,blue,white};
}

// A curved axis of revolution: broad stress bulb, narrow drawn neck and a curved tip.
export function profile(u:number) {
  const x=-1.79+4.42*u;
  const y=.034*Math.sin(u*7)+.68*s(.49,1,u);
  const r=.88*Math.sqrt(Math.max(0,1-((u-.185)/.185)**2))*(1-s(.14,.326,u))
    +(1.022*Math.exp(-4.57*Math.max(0,u-.174))+.019)*s(.14,.326,u);
  return {x,y,r:r*(1-.99*s(.984,1,u))};
}

function shell(){
  const g=new T.PlaneGeometry(1,1,220,96),v=g.attributes.position,uv=g.attributes.uv;
  for(let j=0;j<v.count;j++){
    const u=uv.getX(j),phi=tau*uv.getY(j);
    const {x,y,r}=profile(u);
    v.setXYZ(j,x,y+r*Math.sin(phi),r*Math.cos(phi));
  }
  g.computeVertexNormals();
  return g;
}

export function optic(p:Node,sphere=false){
  const m=new T.ShaderMaterial({
    uniforms:{polar:{value:0},burn:{value:0},fracture:{value:4},clock:{value:0}},
    vertexShader:`varying vec3 N,V,P;
      void main(){
        P=position;
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal;V=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec3 N,V,P;
      uniform float polar,burn,fracture,clock;
      float strip(float x,float w){return 1.-smoothstep(w,w+.018,abs(x));}
      vec3 lab(vec3 d) {
        float a=atan(d.x,d.z);
        float e=d.y;
        vec3 env=mix(vec3(.004,.018,.03),vec3(.32,.61,.78),smoothstep(-.95,.86,e));
        env*=.22+.78*smoothstep(.018,.16,abs(e+.18));
        env+=vec3(.37,.71,.92)*(strip(a+1.51,.109)+strip(a-1.12,.032)+strip(a-1.36,.038))*3.;
        env+=vec3(.72,.93,1.)*(strip(e-.73,.058)+strip(e+.63,.025))*2.54;
        env+=vec3(.99,.43,.12)*strip(a+2.1,.19)*2.;
        env+=vec3(.74,.98,1.)*strip(e+.11,.009)*.83;
        return env;
      }
      float sampleGlass(vec3 v,vec3 n,float lambda,int k){
        float ior=1.5046+.00420/(lambda*lambda);
        vec3 d=refract(-v,n,1./ior);
        vec3 exitN=normalize(n-2.*dot(n,d)*d);
        vec3 through=refract(d,exitN,ior);
        return lab(through)[k];
      }
      void main() {
        vec3 n=normalize(N),v=normalize(V);
        float c=clamp(dot(v,n),0.,1.);
        float f=.043+.957*pow(1.-c,4.4);
        vec3 env=lab(reflect(-v,n));
        vec3 light=vec3(sampleGlass(v,n,.65,0),sampleGlass(v,n,.55,1),sampleGlass(v,n,.44,2));
        vec3 col=light*vec3(.37,.62,.69)*(.18+.79*abs(cos(3.8*c+.24)))+env*(.132+.86*f);
        col+=vec3(.34,.67,.88)*pow(abs(sin(c*5.9+P.y*.41)),18.)*(.9-.8*c);
        col+=vec3(.87,.99,1.)*(strip(c-.27,.017)*.63+pow(1.-c,8.)*1.8);
        float stress=6.2*c*c*(1.+.12*P.x)+.19*sin(P.y*4.7+clock);
        vec3 fringe=sin(vec3(2.83,3.46,3.97)*stress);
        col=mix(col,col*.19+fringe*fringe*.94+env*f,polar);
        col=mix(col,vec3(3.,.19,.009)+vec3(1.7,.84,.07)*pow(c,3.)+env*.17,burn);
        float front=P.x+.075*sin(P.y*29.)+.036*sin(P.z*52.)-fracture;
        if(front>.105)discard;
        col+=smoothstep(-.37,.04,front)*vec3(1.8,2.1,2.4);
        gl_FragColor=vec4(col,1.);
      }`});
  const o=mesh(p,sphere?new T.SphereGeometry(1,120,80):shell(),m);
  o.castShadow=false;
  return {o,params:m.uniforms};
}

// Shards are seeded inside the actual envelope. Travel time is a function of
// axial position, not particle index; the bulb cannot blow before the tip.
export function eject(p:Node,copper=false) {
  const n=copper?2800:15800,random=dice(copper?24:82);
  const g=new T.BufferGeometry(),positions=[],velocities=[],birth=[];
  for(let k=0;k<n;k++){
    const u=Math.pow(random(),2.3),{x,y,r}=profile(u),theta=tau*random();
    const f=Math.sqrt(random()),v=.25+Math.pow(random(),1.8)*3.3;
    if(copper) {
      positions.push(-1.825,.28*f*Math.sin(theta),.28*f*Math.cos(theta));
      velocities.push(-v*(.15+random()),Math.sin(theta)*v,Math.cos(theta)*v);
      birth.push(4.17+random()*.89,random());
    }else{
      positions.push(x,y+r*f*Math.sin(theta),r*f*Math.cos(theta));
      velocities.push((random()-.42)*v,Math.sin(theta)*v*.71,Math.cos(theta)*v*.84);
      birth.push(mix(12.56,10.86,u)+.08*random(),random());
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('velocity',new T.Float32BufferAttribute(velocities,3));
  g.setAttribute('birth',new T.Float32BufferAttribute(birth,2));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{clock:{value:0},tint:{value:copper?new T.Color(1.85,.65,.21):new T.Color(1.17,1.53,1.74)}},
    vertexShader:`uniform float clock;attribute vec3 velocity;attribute vec2 birth;varying float a;
      void main(){
        float t=max(0.,clock-birth.x);
        vec3 pos=position+velocity*t;pos.y-=.31*t*t;
        vec4 p=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp((18.+64.*pow(birth.y,6.))/max(.2,-p.z),1.5,29.);
        a=step(birth.x,clock)*(1.-smoothstep(.55,3.55,t))*(.55+.42*sin(birth.y*543.+t*9.));
      }`,
    fragmentShader:`uniform vec3 tint;varying float a;void main(){
      vec2 v=gl_PointCoord-.5;
      gl_FragColor=vec4(tint,a*(1.-smoothstep(.19,.54,abs(v.x)+abs(v.y))));}`});
  const pts=new T.Points(g,m);pts.frustumCulled=false;p.add(pts);
  return (t:number)=>{m.uniforms.clock.value=t;};
}
