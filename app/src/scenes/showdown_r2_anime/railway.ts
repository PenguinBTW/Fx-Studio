// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FSPass } from '../../engine/gl';
import { s,sin,cos,exp } from './acting';

export function sky(plate:T.Texture) {
  return new FSPass(`
    uniform sampler2D skyTex; uniform float t,bank,seal,R,zoom,speed,light;
    uniform vec2 sun,shift,view;
    float grain2(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    void main(){
      vec2 uv=vUv;
      vec2 p=vec2((uv.x-.5)*1.77778,uv.y-.5);
      p=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p;
      vec2 q=vec2(p.x/1.77778,p.y)*zoom+.5+shift;
      float h=.278;
      float depth=max(0.,h-q.y);
      vec2 water=vec2(floor(q.x*209.),floor(q.y*430.));
      float rip=grain2(water)*(.87+.13*sin(t*3.+water.x+water.y*.06));
      if(q.y<h) {
        q.y=h+depth*1.37+(.013+.18*depth)*(rip-.5);
        q.x+=(grain2(water.yx)-.5)*.019;
      }
      vec3 c=texture(skyTex,q).rgb;
      if(depth>0.)c=mix(vec3(.028,.09,.24),c,.52)+smoothstep(.82,1.,rip)*vec3(.14,.18,.25);
      vec2 v=(uv-sun)*vec2(1.77778,1.);
      float d=length(v);float a=atan(v.y,v.x);
      float f=sin(91.*a+t*3.)+sin(64.*a-t*7.)+sin(49.*a);
      float spike=pow(max(.0,cos(11.*a-t*.19)),24.);
      float disc=d-R*(1.+f*.003);
      vec3 gold=vec3(1.,.48,.13);
      float streak=pow(max(0.,1.-abs(v.y)*3.1),17.);
      c+=gold*(.71*exp(-3.78*d)+spike*.19+.24*streak)*light;
      c+=gold*(.65+f*.04)*exp(-28.*abs(disc))*light;
      c+=vec3(1.1,.75,.34)*exp(-178.*abs(disc))*4.1*light;
      c+=vec3(1.7,1.3,.91)*exp(-d*12.)*light;
      vec3 soot=mix(vec3(.002,.001,.017),vec3(.076,.019,.069),pow(clamp(d/R,0.,1.),4.));
      c=mix(c,soot,seal*(1.-smoothstep(-.002,.001,disc)));
      c+=gold*exp(-abs(disc)*520.)*2.4*light;
      if(depth>0.)c+=vec3(.92,.53,.26)*pow(max(0.,1.-abs(v.x)+depth*rip*.7),19.)*rip*1.7;
      float ray=pow(max(0.,sin(a*33.+t*.6)*.41+.59),11.);
      c+=vec3(1.,.58,.21)*ray*.19*smoothstep(R,R+.03,d)*light;
      c+=vec3(.04,.14,.35)*speed*sin(uv.y*780.+t*41.)*sin(uv.y*68.+2.);
      fragColor=vec4(max(c,vec3(0.)),1.);
    }
  `,{skyTex:{value:plate},t:{value:0},bank:{value:0},seal:{value:1},R:{value:.133},zoom:{value:.81},
      shift:{value:new T.Vector2()},sun:{value:new T.Vector2()},speed:{value:0},light:{value:1}});
}

export function catenary(){
  const groups=new T.Group(), fixed=new T.Group();
  const iron=new T.MeshBasicMaterial({color:0x161b35,fog:true,vertexColors:true});
  iron.color.set(0xffffff);
  const dark=0x14142f, steel=0x424369, rust=0xd66c50, glint=0xffdbad;
  const geo:T.BufferGeometry[]=[];
  const add=(g:T.BufferGeometry,c:number)=>{
    const attr=new Float32Array(g.attributes.position.count*3),col=new T.Color(c);
    for(let i=0;i<attr.length;i+=3)col.toArray(attr,i);
    g.setAttribute('color',new T.BufferAttribute(attr,3));geo.push(g);
  };
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,a=0)=>{
    add(new T.BoxGeometry(w,h,d).rotateZ(a).translate(x,y,z),c);
  };
  const wire=(p:number[][],r:number,c:number)=>{
    const path=new T.CatmullRomCurve3(p.map(a=>new T.Vector3(...a)));
    add(new T.TubeGeometry(path,30,r,5,false),c);
  };
  box(0,-4.72,-.23,10,.96,2.78,dark);
  box(0,-4.34,-.23,10.16,.19,2.96,steel);
  box(0,-4.276,1.27,10.2,.054,.11,glint);
  box(0,-5.11,1.2,10.14,.09,.17,rust);
  for(let j=-4;j<=4;j++){
    box(j,-4.75,1.2,.12,.91,.18,steel);
    box(j+.3,-4.73,1.19,.42,.55,.12,dark);
  }
  for(const side of [-1,1]) {
    box(2.6*side,-12,-.1,.41,14,.42,dark);
    box(2.79*side,-12,.06,.043,14,.08,rust);
    for(let j=0;j<4;j++)box(0,-7-j*3,0,6,.19,.32,dark,side*.59);
  }
  fixed.add(new T.Mesh(mergeGeometries(geo),iron));geo.length=0;
  // A repeated truss module with bowed conductors and stacked ceramic insulators.
  box(0,-3,0,.35,35,.4,dark);box(.17,-3,.19,.058,35,.1,rust);
  box(0,6,0,1.13,3.21,1.1,steel);
  for(let j=0;j<3;j++){
    const h=13-j*2.41;
    box(0,h,0,6,.19,.41,dark);
    for(const side of [-1,1]) {
      box(side*1.03,h-.65,0,2.52,.13,.14,dark,side*.59);
      const x=side*2.64;
      box(x,h+.43,0,.09,1,.16,dark);
      for(let i=0;i<4;i++)box(x,h+.17+i*.151,0,.37,.092,.34,steel);
      const y=h+.87;
      wire([[x,y,0],[x+8,y-2.2-j*.37,0],[x+20,y-2.4-j*.37,0],[x+30,y,0]],.033,dark);
    }
  }
  wire([[0,7,.52],[1,6,.52],[1,4,.57],[.12,3,.33]],.052,dark);
  for(let k=0;k<14;k++)box(0,-k*.59+4,.27,.86,.073,.15,dark);
  const unit=mergeGeometries(geo);
  for(let i=-3;i<10;i++)for(let j=0;j<2;j++){
    const p=new T.Mesh(unit,iron);
    p.position.set(30*i-13+j*11,j?-9:-3,-13-j*29);
    groups.add(p);
  }
  const near=new T.Mesh(unit,iron);
  return {groups,fixed,near,move(t:number,j:number){
    fixed.visible=j===0||j===3;
    groups.visible=j!==2&&j!==6&&j<7||j===10;
    groups.position.x=j===4?-84*(t-8):j===5?-80*(t-10.4):j===0?12-t*1.6:j===3?10-t*.39:-t*.61;
    near.visible=j===4;
    near.position.set(83-83*(t-8),-5,4.6);
  }};
}

export function atmosphere(pass:FSPass,t:number,j:number,cam:T.PerspectiveCamera,hit:T.Vector3){
  const u=pass.u;
  const fast=+(j===4||j===5),close=j===1||j===2||j===7;
  const locs=[[.733,.653],[.919,.82],[1.3,.75],[.85,.81],[.97,.81],[.91,.79],[.781,.606],[.94,.65],[.59,.5],[.59,.5],[.676,.68],[.5,.56]];
  const [x,y]=locs[j];
  u.t.value=t;
  u.bank.value=cam.rotation.z*.49;
  u.seal.value=1-s(14.45,14.75,t);
  u.R.value=close?.24:j===6?.18:j===3?.125:j===11?.05:.104;
  u.light.value=j===11?.25:1+2*exp(-Math.max(0,t-14.45)*2.8)*+(j===9);
  u.speed.value=fast*.63;
  u.zoom.value=close?.59:.856;
  u.shift.value.set(-.047+.017*sin(t)+fast*.07*sin(t*2),j===6?.065:close?.013:-.04+.016*cos(t));
  u.sun.value.set(x-.012*cos(.72*t),y+.027*sin(.89*t));
  if(j===9){
    u.sun.value.set(hit.x*.5+.5,hit.y*.5+.5);
    u.R.value=.17+1.61*s(14.47,15.66,t);
    u.light.value*=1-.71*s(14.79,15.3,t);
  }
}
