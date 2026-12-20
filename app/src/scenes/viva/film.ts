// VIVA | a Minecraft film to "Viva La Vida". One VoxelStage, one take per project entry.
import * as T from 'three';
import type {Frame} from '../../engine/scene';
import {FSPass} from '../../engine/gl';
import {VoxelStage} from '../../engine/voxel/render/stage';
import {loadFont} from '../icefairy/lib/vfont';
import {Kit,type Take} from './kit';
import {dawn} from './dawn';
import {rule} from './rule';
import {alone} from './alone';
import {parade} from './parade';

import {dice} from './dice';
import {key} from './key';
import {bells,bells2} from './bells';
import {mirror} from './mirror';
import {field,explain} from './field';

import {honest} from './honest';
import {world} from './world';

import {storm,wind} from './wind';
import {glass} from './glass';
import {plate} from './plate';
import {puppet} from './puppet';

import {peter} from './peter';
import {mirror2} from './mirror2';
import {fall} from './fall';
import {deepTake as deep} from './deep';
import {rise} from './rise';
import {viva1} from './viva1';
import {viva2} from './viva2';
import {home} from './home';
export const takes:Record<string,(k:Kit)=>Take>={home,viva2,viva1,rise,deep,fall,mirror2,peter,bells2,puppet,plate,glass,wind,storm,world,honest,explain,field,mirror,bells,key,dice,dawn,rule,alone,parade};
const FONTS=['/fonts/Cormorant-600.ttf','/fonts/Archivo-w750-900.ttf','/fonts/CormorantItalic-600.ttf','/fonts/Archivo-w1000-900.ttf'];

// The outgoing frame leaves on a shaped, lit edge: iris, block dissolve, wave, closing walls, shards, flash.
class Door {
  pass=new FSPass(`
    uniform sampler2D old;
    uniform float timeIn, shape, aspect;
    float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      float t=smoothstep(0.,1.,timeIn);
      vec2 p=(vUv-.5)*vec2(aspect,1.);
      float r=length(p),m=length(vec2(aspect,1.))*.5,d=r/m,width=.008;
      vec3 edge=vec3(3.2,1.9,.6);
      if(shape<.5){ d=1.-d; edge=vec3(3.4,.25,.2); }                         // 0 iris closing on the centre (ruby)
      else if(shape<1.5){ vec2 q=floor(p*26.); d=.74*(1.-vUv.y)+.24*h21(q); edge=vec3(.7,1.8,2.8); } // 1 blocks fall away top-down (wave)
      else if(shape<2.5){ vec2 q=floor(p*30.); d=.5*d+.5*h21(q); edge=vec3(3.,2.1,.8); }              // 2 dust: random blocks from the centre
      else if(shape<3.5){ d=1.-abs(p.x)*2./aspect; edge=vec3(.0); width=.004; }                       // 3 walls close from both sides
      else if(shape<4.5){ vec2 q=p*5.; vec2 c=floor(q); float b=1e9,id=0.;                           // 4 shards
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=c+vec2(i,j); vec2 o=g+vec2(h21(g),h21(g+7.3)); float dd=length(q-o); if(dd<b){b=dd;id=h21(g+3.1);} }
        d=.55*d+.45*id; edge=vec3(1.6,2.6,3.2); }
      else if(shape<5.5){ d=d; edge=vec3(3.2,2.9,2.2); width=.05; }                                   // 5 soft iris opening (flash)
      else if(shape<6.5){ d=vUv.y+.05*sin(p.x*9.+t*5.); edge=vec3(2.6,2.2,1.5); }                     // 6 rises from the floor (sand, water)
      else if(shape>7.5){ fragColor=vec4(texture(old,vUv).rgb,1.-t); return; }                        // 8 plain dissolve for matched sets
      else { d=.5+.5*(p.x/aspect*2.)+.08*sin(vUv.y*14.); edge=vec3(2.8,2.4,1.8); }                    // 7 wind left to right
      float b=d-mix(-.08,1.1,t),line=1.-smoothstep(0.,width*2.,abs(b));
      vec2 uv=(vUv-.5)*(1.-.1*line-.05*t)+.5;
      vec3 col=texture(old,uv).rgb;
      fragColor=vec4(mix(col,edge,line),smoothstep(-width,width,b));
    }`,{old:{value:null},timeIn:{value:0},shape:{value:0},aspect:{value:1}},{transparent:true,blending:T.NormalBlending});
  draw(f:Frame,r:T.WebGLRenderer,out:T.WebGLRenderTarget,shape:number){
    const u=this.pass.u;
    u.old.value=f.under;u.timeIn.value=f.tin;u.aspect.value=out.width/out.height;u.shape.value=shape;
    this.pass.render(r,out);r.resetState();
  }
}

export default class Viva extends VoxelStage {
  override handlesTransition=true;
  kit!:Kit;
  take!:Take;
  private door=new Door();
  protected override async build(){
    this.sun.shadow.mapSize.set(2048,2048);
    this.kit=new Kit(this);
    this.kit.fonts=await Promise.all(FONTS.map(loadFont));
    this.take=takes[this.ctx.id](this.kit);
    this.kit.baking=true;
    for(let i=Math.floor(this.ctx.start*60);i<=this.ctx.end*60;i++)this.update(i/60);
    this.kit.baking=false;
  }
  protected override update(t:number){this.kit.clear();this.take.play(t);this.kit.update(t);}
  protected override lookAt(t:number){return this.take.look(t);}
  protected override shot(t:number){
    const a=this.take.lens(t);
    a.post={bloom:.42,bloomThreshold:1.12,halation:.12,vignette:.3,
      grade:{lift:[-.006,-.006,.002],gamma:[.97,.972,.985],gain:[1.06,1.03,1.04],saturation:1.22},...this.take.post?.(t),...a.post};
    return a;
  }
  override render(f:Frame,out:T.WebGLRenderTarget){
    const post=super.render(f,out);
    if(f.under&&f.tin<1){this.door.draw(f,this.ctx.renderer,out,this.take.door??5);post.depthDof={enabled:false};}
    return post;
  }
}
