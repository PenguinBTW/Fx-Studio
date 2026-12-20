// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { WaterMirror } from '../../engine/voxel/render/reflection';
import { PW, PH } from '../../engine/gl';
import { bankwood, riverbank, sails } from './valley';
import { box, Chips, group, noise, paint, type Root } from './workbench';
import { cos, sin, PI, type Slate } from './marks';
import type { VoxelStage } from '../../engine/voxel/render/stage';

function current(root:Root,mirror:WaterMirror) {
  const uniforms={view:{value:mirror.target.texture},ticks:{value:0},impact:{value:new T.Vector3()},night:{value:0},
    calm:{value:0},amber:{value:0}};
  const m=new T.Mesh(new T.PlaneGeometry(168,160),new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec4 clip; varying vec2 pos;
      void main(){vec4 p=modelMatrix*vec4(position,1.);
        pos=p.xz;clip=projectionMatrix*viewMatrix*p;gl_Position=clip;}`,
    fragmentShader:`varying vec4 clip; varying vec2 pos;
      uniform sampler2D view; uniform float ticks,night,calm,amber;uniform vec3 impact;
      float hash(vec2 p){return fract(sin(dot(p,vec2(77.71,124.35)))*13118.319);}
      float noise(vec2 p){
        vec2 i=floor(p),u=smoothstep(vec2(0.),vec2(1.),fract(p));
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
          mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
      }
      void main(){
        vec2 st=clip.xy/clip.w*vec2(.5,-.5)+.5;
        vec2 q=pos*vec2(2.,8.);float t=ticks;
        float far=1.-smoothstep(5.,27.,distance(pos,cameraPosition.xz));
        float a=noise(q+vec2(t,-t*.46)), b=noise(q*2.1-vec2(t*.48,t*.98));
        vec2 radial=pos-impact.xy;float r=length(radial)-impact.z*2.4;
        float ring=exp(-r*r*22.)*smoothstep(0.,.08,impact.z)*(1.-smoothstep(.3,1.05,impact.z));
        vec2 offset=vec2(a-.5,b*.57+a*.43-.5)*vec2(.007,.012)*far;
        offset*=1.-.76*calm;
        offset+=radial/max(.01,length(radial))*ring*.039*cos(r*20.);
        offset.y+=amber*.0015*sin(pos.y*16.+a*2.+t*2.4);
        vec3 reflected=texture2D(view,clamp(st+offset,vec2(.002),vec2(.998))).rgb;
        float k=pow(max(0.,normalize(cameraPosition-vec3(pos.x,0.,pos.y)).y),1.7);
        vec3 teal=mix(vec3(.014,.31,.35),vec3(.005,.065,.118),night);
        vec3 rgb=mix(reflected*vec3(1.,1.06,1.15),teal,.092+.54*k);
        vec2 tile=floor((q+vec2(t*.44,.12*t))*vec2(2.,4.));
        float glimmer=smoothstep(.68,.99,a*.52+b*.48)*far;
        float dash=step(.958,hash(tile))*smoothstep(.41,.76,a);
        rgb=mix(rgb,reflected*vec3(1.08,.96,.85),.81*amber);
        rgb+=vec3(.76,1.,1.)*((glimmer*1.69+dash*far*.68)*(1.-.84*calm)+ring*.78)*(1.-night*.63);
        rgb+=vec3(.37,.72,.85)*far*.23*(1.-.8*calm)*smoothstep(.89,1.,sin(q.y*1.3+a*6.+t)*cos(q.x*.67+b*3.));
        gl_FragColor=vec4(rgb,1.);
      }`}));
  m.rotation.x=-PI*.5;root.add(m);
  return {m,uniforms};
}

export function river(stage:VoxelStage,parent:T.Group) {
  const mirror=new WaterMirror(PW,PH),water=current(parent,mirror);
  const bank=stage.addGrid(riverbank(),{parent});
  const rotor=sails(parent,12.5,10.7,-13.38);
  const plank=bankwood(parent);
  const gear=group(parent,-2.61,.27,-.5);
  box(gear,0,.089,0,.46,.178,.39,0x68616a);
  const lever=group(gear,0,.14,0);
  box(lever,0,.31,0,.087,.63,.088,0xa1662c);
  box(lever,0,.62,0,.15,.18,.15,0xcc4327);
  const pad=box(parent,-1.42,.291,0,.9,.042,1.21,0xe5b572);
  const signal=paint(0xb7210a,.6);
  const lateral=box(parent,-1.42,.115,.79,.89,.15,.055,signal);
  const lilies=new Chips();
  for(let i=0;i<114;i++){
    const x=noise(i,34)*36-18,z=2.91+noise(4,i)*3.4,r=.12+noise(73,i)*.46;
    if(Math.abs(x)<5.7)continue;
    const c=noise(i,13)>.5?0x508021:0x76a633;
    lilies.add(x,.017,z,r,.023,r*.8,c);
    lilies.add(x,.017,z,r*.65,.026,r,c);
    if(i%3===0)for(let k=0;k<5;k++)lilies.add(x+cos(k*1.257)*.045,.075,z+sin(k*1.257)*.045,.073,.115,.072,k%2?0xff7a8c:0xffe8bb);
  }
  lilies.cast(parent, .12);
  const drops=Array.from({length:58},(_,i)=>box(parent,0,0,0,.04,.066,.04,i%3?0x9cefff:0xfff4cc,1.35));
  return {
    bank,rotor,water,
    tick(f:Slate){
      const t=f.time,h=f.hit??[0,0,-5];
      gear.visible=f.set==='crossing';pad.visible=lateral.visible=gear.visible&&(f.pad??0)>0;
      pad.scale.setScalar(Math.max(.001,f.pad??0));pad.position.y=.291+.76*(1-(f.pad??0));
      lateral.scale.x=Math.max(.001,f.pad??0);
      signal.emissiveIntensity=.09+(f.bridge??0)*1.9;
      lever.rotation.z=.86-1.64*(f.switch??0);
      plank.position.y=-1.17*(1-(f.bridge??1));
      rotor.rotation.z=t*.41;
      water.uniforms.ticks.value=t;
      water.uniforms.impact.value.set(...h);
      water.uniforms.night.value=Math.max(0,(f.sun??0)-1);
      drops.forEach((o,i)=>{
        const u=h[2]-.09*noise(8,i),a=i*2.4,d=.04+u*(1+noise(i,43)*2);
        const y=u*(1.56+noise(3,i)*3.7)-7*u*u;
        o.visible=y>0;
        if(!o.visible)return;
        o.position.set(h[0]+d*cos(a),y,h[1]+d*sin(a)*.47);
        o.scale.setScalar((.42+noise(2,i))*Math.min(1,y*16));o.rotation.z=a+t*6;
      });
    },
    reflect(renderer:T.WebGLRenderer,f:Slate,overrides:Map<T.Object3D,boolean>){
      overrides.set(water.m,false);
      mirror.capture(renderer,stage.S,stage.cam,0,overrides,cam=>stage.sky.update(f.time,cam));
    },
    dispose:()=>mirror.dispose(),
  };
}
