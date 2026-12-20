// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { makeRT } from '../../engine/gl';

export class Solar {
  shadow=makeRT(2048,2048,{pxScale:1,depthTexture:true,type:T.UnsignedByteType});
  sun=new T.OrthographicCamera(-92,92,92,-92,1,420);
  depth=new T.MeshDepthMaterial({side:T.DoubleSide});
  light=new T.Vector3();
  transform=new T.Matrix4();
  mat=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{clock:{value:0},heat:{value:0},burn:{value:0},lamp:{value:this.light},
      mapSun:{value:this.shadow.depthTexture},lightVP:{value:this.transform}},
    vertexShader:`varying vec3 w,n,local,dye;
      void main(){
        local=position;dye=color.rgb;
        w=(modelMatrix*vec4(position,1.)).xyz;
        n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader:`varying vec3 w,n,local,dye;
      uniform mat4 lightVP;uniform sampler2D mapSun;
      uniform vec3 lamp;uniform float clock,heat,burn;
      float alloy(vec2 p){
        vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yxz+33.31);
        return fract((q.x+q.y)*q.z);
      }
      float soft(vec2 p){
        vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
        return mix(mix(alloy(a),alloy(a+vec2(1,0)),b.x),mix(alloy(a+vec2(0,1)),alloy(a+1.),b.x),b.y);
      }
      float shade(vec3 N){
        vec3 p=(lightVP*vec4(w+.11*N+.13*lamp,1.)).xyz*.5+.5;
        float f=0.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          float d=texture2D(mapSun,p.xy+vec2(float(i),float(j))/2048.).r;
          f+=smoothstep(-.00015,.00004,d-p.z);
        }
        return f/9.;
      }
      void main(){
        int id=int(dye.r*16.+.5);
        vec3 V=normalize(cameraPosition-w),N=normalize(n);
        if(dot(N,V)<0.)N=-N;
        vec3 A=abs(N);
        vec2 uv=A.x>max(A.y,A.z)?local.zy:(A.y>A.z?local.xz:local.xy);
        uv+=dye.gb*17.;
        float dirt=soft(uv*.92)+.28*soft(uv*5.8)+.27*soft(uv*31.);
        float score=soft(uv*vec2(2.,84.));
        float rough=.36+.27*(dirt-.61)+.095*dye.g;
        vec2 cell=uv*vec2(.346,.621);
        vec2 dd=abs(fract(cell)-.5);
        vec2 aa=min(vec2(.17),fwidth(cell));
        vec2 seam=smoothstep(.487-aa,.496+aa,dd);
        float groove=max(seam.x,seam.y);
        float bolt=(1.-smoothstep(.011,.025,length((dd-.445)*vec2(1.6,1.))))*(1.-smoothstep(.003,.024,aa.y));
        float idnum=alloy(floor(cell));
        vec3 base=id==0?vec3(.71,.701,.643):id==1?vec3(.103,.132,.157):id==2?vec3(.34,.365,.38):
          id==3?vec3(.42,.212,.082):id==4?vec3(.92,.28,.048):vec3(.026,.028,.038);
        base*=(.46+.51*dye.g)*(.79+.21*idnum)*(.68+.38*dirt+.1*score);
        if(id!=9)base*=1.-groove*.77-bolt*.81;
        if(id==0&&idnum>.77&&dd.y>.342&&dd.y<.383&&dd.x<.29)base*=vec3(.74,.361,.194);
        float visibility=shade(N);
        float f=pow(1.-clamp(dot(N,V),0.,1.),4.);
        vec3 r=reflect(-V,N);
        float lambert=max(0.,dot(N,lamp));
        float glint=pow(max(0.,dot(N,normalize(lamp+V))),mix(145.,13.,rough));
        float horizon=exp(-abs(r.y+.18*r.x+.2)*8.);
        vec3 hot=mix(vec3(1.,.53,.24),vec3(1.,.251,.072),heat*.64);
        vec3 c=base*(vec3(.096,.151,.226)*(.49+.44*N.z+.33*N.y)+vec3(.015,.018,.024));
        c+=hot*(base*lambert*1.44+glint*.76+(.091+.24*f)*horizon)*visibility*(1.+2.1*heat);
        c+=vec3(.071,.16,.29)*f*(.52+.38*N.z);
        c+=hot*heat*.11*horizon*(.38+f)*(.52+.39*sin(w.x*.28+clock*2.));
        vec3 bounce=normalize(vec3(-.37,.81,.46));
        c+=vec3(.99,.51,.26)*(.13+heat*.24)*max(0.,dot(N,bounce))*base;
        c+=vec3(.28,.36,.48)*pow(max(0.,dot(r,bounce)),38.)*max(0.,N.y)*(.41+.5*dirt);
        c+=vec3(.13,.53,.97)*max(0.,-N.x)*(.05+burn)*exp(-max(0.,w.x+71.)*.102);
        if(id==5)c=vec3(1.,.681,.37)*(.26+4.3*pow(dye.g,2.));
        if(id==6)c=vec3(.2,.75,1.)*5.;
        if(id==7)c=vec3(.21,.59,1.)*(1.1+burn*10.);
        if(id==8)c=vec3(1.,.019,.002)*(.36+13.*pow(.5+.5*cos(clock*6.283),22.));
        gl_FragColor=vec4(max(vec3(0.),c),1.);
      }`,
  });
  cast(scene:T.Scene,r:T.WebGLRenderer,t:number,heat:number,power:number){
    const u=this.mat.uniforms;
    this.light.set(.48+.34*Math.sin(t*.57),.78+.19*Math.cos(t),-.79+.62*Math.cos(t*.48)).normalize();
    this.sun.position.copy(this.light).multiplyScalar(176);this.sun.lookAt(0,0,0);this.sun.updateMatrixWorld();
    this.transform.multiplyMatrices(this.sun.projectionMatrix,this.sun.matrixWorldInverse);
    u.clock.value=t;u.heat.value=heat;u.burn.value=power;
    scene.overrideMaterial=this.depth;
    r.setRenderTarget(this.shadow);r.clear();r.render(scene,this.sun);scene.overrideMaterial=null;
  }
  dispose(){this.mat.dispose();this.depth.dispose();this.shadow.dispose();}
}

export function plume(){
  const group=new T.Group(),u={clock:{value:0},power:{value:0}};
  const jet=new T.ShaderMaterial({
    uniforms:u,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`uniform float power;varying vec2 p;
      void main(){
        p=uv;vec4 anchor=modelMatrix*vec4(0.,0.,0.,1.);
        vec3 axis=normalize(mat3(modelMatrix)*vec3(-1.,0.,0.));
        vec3 across=normalize(cross(axis,cameraPosition-anchor.xyz));
        vec3 pt=anchor.xyz+uv.x*axis*(8.+45.*power)+(uv.y-.5)*across*(13.+uv.x*29.);
        gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
      }`,
    fragmentShader:`varying vec2 p;uniform float power,clock;
      void main(){
        float f=abs(p.y-.5);
        float a=exp(-4.8*p.x)*(1.-p.x)*exp(-26.*f*f);
        a*=.85+.15*sin(p.x*42.+clock*7.);
        vec3 c=mix(vec3(.014,.16,.73),vec3(.39,.86,1.),exp(-f*6.));
        gl_FragColor=vec4(c*(.11+power*2.87),a);
      }`,
  });
  const g=new T.PlaneGeometry();
  for(let k=0;k<5;k++){
    const a=(k-.5)*2*Math.PI/5;
    const m=new T.Mesh(g,jet);m.position.set(-71.64,9.66*Math.cos(a),9.66*Math.sin(a));
    m.frustumCulled=false;group.add(m);
  }
  return {group,u};
}
