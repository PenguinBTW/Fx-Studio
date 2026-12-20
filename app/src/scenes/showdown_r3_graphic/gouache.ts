// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { FSPass } from '../../engine/gl';

const paper=`
float fibre(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float pulp(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(fibre(i),fibre(i+vec2(1,0)),f.x),mix(fibre(i+vec2(0,1)),fibre(i+1.),f.x),f.y);
}
const vec3 india=vec3(.003,.0023,.007), stock=vec3(1.17,1.03,.8),night=vec3(.062,.061,.092);
`;

export function pigment(){
  return new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{clock:{value:0},travel:{value:0},cover:{value:0}},
    vertexShader:`varying vec3 N,P,A,C;
      void main(){
        C=color.rgb;P=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;A=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`varying vec3 N,P,A,C;
      uniform float clock,travel,cover;${paper}
      void main(){
        int id=int(C.r*16.+.5);
        vec3 v=normalize(cameraPosition-P),n=normalize(N);
        if(dot(n,v)<0.)n=-n;
        vec3 h=reflect(-v,n);
        float d=length(P-cameraPosition);
        float fres=1.-abs(dot(v,n));
        vec2 st=vec2(A.x*.55+A.z-.63*A.y,A.y+.27*A.x+.16*A.z);
        float m=pulp(st*vec2(11.,59.)), bristle=pulp(st*vec2(17.,390.));
        float b=m*.58+.27*bristle+.15*pulp(st*4.)-.5;
        float key=dot(n,normalize(vec3(-.63,.88,.42)))+.58*b;
        float pass=sin((travel+P.z)*.5+P.x*.42);
        float band=smoothstep(.58,.9,pass);
        float f=h.y+.069*b+.063*pass;
        float spec=smoothstep(.36,.39,f)*(1.-smoothstep(.51,.57,f))+.51*smoothstep(.88,.99,f);
        vec3 c=india;
        if(id==1){
          c=mix(vec3(.135,.002,.012),vec3(.67,.003,.014),smoothstep(-.48,-.17,key));
          c=mix(c,vec3(1.21,.014,.009),smoothstep(.06,.19,key));
          c=mix(c,vec3(1.47,.053,.024),smoothstep(.53,.62,key));
          c*=.77+.19*band+.51*b;
          c+=vec3(.84,.078,.012)*smoothstep(.18,.3,f);
          c=mix(c,stock,spec*(.19+.67*band)+.8*smoothstep(.75,.84,fres));
          c+=vec3(.33,.026,.016)*smoothstep(.23,.26,bristle)*smoothstep(.38,.5,m);
          c*=vec3(.91,.61,.71)*(.64+.36*smoothstep(.29,.85,P.y));
        }
        if(id==2){
          c=mix(india,vec3(.25,.25,.31),smoothstep(-.47,-.42,f));
          c=mix(c,india,smoothstep(-.25,-.21,f));
          c=mix(c,stock*(1.2+.47*b),smoothstep(.04,.09,f));
          c=mix(c,night,smoothstep(.46,.48,f)*(1.-smoothstep(.67,.71,f)));
          c+=stock*smoothstep(.57,.75,fres);
        }
        if(id==3)c=india+night*smoothstep(.38,.69,key);
        if(id==4)c=stock*(.61+.31*key+.35*b);
        if(id==5){
          c=mix(india,night,smoothstep(.49,.64,f));
          float stripe=fract(dot(A,vec3(1.,.47,-.27))*.91+.054*pass+.054*b);
          c+=stock*(.18+.62*band)*smoothstep(.54,.56,stripe)*(1.-smoothstep(.69,.72,stripe));
          c+=stock*.33*smoothstep(.91,.94,stripe);
        }
        if(id==6)c=stock*(.074+3.88*smoothstep(A.x<0.?1.874:2.181,A.x<0.?1.889:2.203,clock));
        if(id==7)c=vec3(1.83,.009,.007)*(1.+2.*cover);
        if(id==8)c=night*(.95+key*.76+b);
        if(id==9)c=stock*(.22+.55*C.g+b*.42);
        if(id==10)c=mix(india,night*.65,smoothstep(.16,.36,key+b));
        if(id==11)c=abs(dot(v,n))>.81?stock*(1.06+b*.57):mix(india,vec3(.73,.004,.014),smoothstep(.06,.33,key));
        if(id!=11)c=mix(c,vec3(.57,.48,.42),smoothstep(12.,93.,d)*.87);
        if(P.y<-.01)c*=.45+.29*m;
        gl_FragColor=vec4(c,1.);
      }`,
  });
}

export function pavement(){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{travel:{value:0},t:{value:0}},
    vertexShader:`varying vec3 P;void main(){
      P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:`varying vec3 P;uniform float travel,t;${paper}
      void main(){
        vec2 q=P.xz;vec2 st=(q+vec2(0.,travel))*vec2(1.62,7.5);
        float m=pulp(st*.56)+.23*pulp(st*5.);
        float shadow=1.-smoothstep(.65,1.26,length(q/vec2(1.76,3.38)));
        float head=exp(-2.6*abs(abs(q.x)-1.09))*smoothstep(2.6,4.,q.y)*(1.-smoothstep(4.,17.,q.y))*step(2.18,t);
        vec3 c=mix(india,night*.74,m)+stock*head*(.45+.67*m);
        c+=vec3(.52,.001,.013)*exp(-2.1*abs(abs(q.x)-1.09))*(1.-smoothstep(3.,10.,-q.y))*step(q.y,-3.)*m;
        c=mix(c,india,.98*shadow);
        gl_FragColor=vec4(c,max(.48+.37*smoothstep(.18,.83,m),shadow));
      }`,
  });
  const road=new T.Mesh(new T.PlaneGeometry(28,215),mat);road.rotation.x=-Math.PI/2;
  return road;
}

export function backdrop(){
  return new FSPass(`${paper}uniform float j,t;
    void main(){
      vec2 p=vUv*vec2(1.778,1.);
      float m=.54*pulp(p*vec2(6.,31.))+.26*pulp(p*vec2(26.,110.))+.2*pulp(p*vec2(218.,780.));
      vec3 c=mix(vec3(.25,.205,.206),stock,m);
      if(j==6.||j==8.||j==5.){
        vec2 centre=j==6.?vec2(1.234-.29*(t-15.),.66):vec2(.95,.53);
        float d=length(p-centre)+.013*m;
        c=mix(india,vec3(.36,.013,.018),.21+m*.44);
        c=mix(c,stock*(.76+.48*m),1.-smoothstep(.535,.538,d));
        float x=p.x+.13*t;
        for(int i=0;i<3;i++){
          float k=float(i),u=x*float(11+4*i)+k*8.+.17*t*k;
          float h=.34-.094*k+.168*fibre(vec2(floor(u),k));
          if(p.y<h){
            c=india+night*(2.-k)*.45;
            vec2 tile=vec2(u*5.,p.y*51.);
            vec2 pane=1.-smoothstep(vec2(.11),vec2(.33),abs(fract(tile)-.5));
            if(fibre(floor(tile))>.78)c+=stock*.39*pane.x*pane.y;
          }
        }
      }
      fragColor=vec4(c,1.);
    }`,{j:{value:0},t:{value:0}});
}

export function proof(plates:T.WebGLRenderTarget[]){
  return new FSPass(`${paper}
    uniform sampler2D a,b,c;uniform float t,j;
    vec3 samplePrint(vec2 p,int k){
      if(k==1)return texture(b,p).rgb;
      if(k==2)return texture(c,p).rgb;
      return texture(a,p).rgb;
    }
    float rain(vec2 p,float r){
      p.x-=p.y*(.33+.27*r);p*=vec2(142.,6.)*r;
      p.y+=t*(j==5.?1.1:7.6)*r+fibre(vec2(floor(p.x),r))*18.;
      vec2 f=fract(p)-.5;
      return (1.-smoothstep(.01,.11,abs(f.x)))*(1.-smoothstep(.04,.21,abs(f.y)))*step(.79,fibre(floor(p)));
    }
    void main(){
      vec2 p=vUv-.5,px=vUv*vec2(1920.,1080.);
      vec2 uv=.5+p*(.934+.199*dot(p,p));
      float scratch=pulp(px*vec2(.067,.42))-.5;
      uv+=vec2(scratch,.31*scratch)*.00072;
      int k=0;float edge=1.;
      if(j==2.){
        float l=.288+.073*sin(5.*t)-.39*(1.-smoothstep(5.,5.24,t));
        float r=.689-.07*cos(5.*t)+.49*(1.-smoothstep(5.60,5.83,t))-.21*smoothstep(6.81,7.06,t);
        float z=uv.x-(uv.y-.5)*.179;
        if(z<l){k=1;uv.x+=.5-l*.51;}
        else if(z>r){k=2;uv.x-=r*.5;}
        else uv.x+=.5-(l+r)*.5;
        edge=min(abs(z-l),abs(z-r));
      }
      vec2 w=vec2(.00103,.00174);
      vec3 centre=samplePrint(uv,k);
      vec3 dx=samplePrint(uv+vec2(w.x,0),k)-samplePrint(uv-vec2(w.x,0),k);
      vec3 dy=samplePrint(uv+vec2(0,w.y),k)-samplePrint(uv-vec2(0,w.y),k);
      float g=length(dx)+length(dy);
      vec3 col=centre;
      float lum=dot(col,vec3(.27,.59,.14));
      vec2 screen=mat2(.82,.57,-.57,.82)*px;
      float dotInk=smoothstep(.19,.32,length(fract(screen/6.25)-.5));
      float hatch=1.-smoothstep(.06,.25,abs(fract((screen.x+scratch)/6.7)-.5));
      col*=1.-(.31*(1.-dotInk)+.38*hatch)*(1.-smoothstep(.22,.61,lum));
      col=mix(col,india,.67*smoothstep(.32,1.66,g)*(1.-smoothstep(.56,1.23,lum)));
      col+=vec3(.057,.002,.002)*max(0.,dx.r);
      col+=stock*(.059+.081*scratch)*(rain(p,1.)+rain(p,1.56));
      col*=.95+.2*scratch+.14*(fibre(floor(px))-.5);
      if(edge<.01)col=edge<.004?india:stock;
      if(j==5.)col+=stock*exp(-max(0.,t-12.5)*15.)*.81;
      vec2 border=min(vUv,1.-vUv)*vec2(1.778,1.);
      float line=min(border.x,border.y)+scratch*.005;
      if(line<.016)col=line<.011?stock*(.82+.19*fibre(px)):india;
      fragColor=vec4(max(col,vec3(0)),1.);
    }`,{a:{value:plates[0].texture},b:{value:plates[1].texture},c:{value:plates[2].texture},j:{value:0},t:{value:0}});
}
