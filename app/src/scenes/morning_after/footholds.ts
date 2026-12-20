// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { assemble } from '../../engine/voxel/core/assembly';
import { B } from '../../engine/voxel/core/blocks';
import { makeFold, type GroundBuilder } from '../deathbed/fold';
import { group, noise, type SetBuilder } from '../deathbed/workbench';
import { actor, hand, jump, lens, sit, S, L, V, bump, cos, sin, type Slate } from '../deathbed/marks';
import { lower } from './signal';

// A clock relative to the first landing, shared by the static surface, airborne
// blocks, contact check and the actors. The two stones lead the wave by a beat.
export function foothold(x:number,y:number,z:number){
  if(z===2&&y===-1&&(x===0||x===-1))return x===0?-.067:.092;
  const r=Math.hypot(Math.abs(x+.5)-.5,(z-2)*.84);
  return .178+r*.099+Math.abs(y+1)*.055+.074*noise(x,z,y);
}

// The last droplets follow them into the sky. Static orbit parameters keep
// the wake identical on the way into a transition and on a seek back to it.
function wake(parent:T.Group){
  const t={value:0};
  const ice=new T.InstancedMesh(new T.BoxGeometry(),new T.ShaderMaterial({
    uniforms:{ticks:t},
    vertexShader:`uniform float ticks; varying vec3 light;
      void main(){
        vec4 seed=instanceMatrix[3];
        float a=seed.x+ticks*(.48+seed.z*.27), h=fract(seed.z+ticks*.24);
        float d=seed.y*(.85+.13*sin(3.*ticks+seed.x));
        float s=(.042+.136*pow(h,3.))*(1.-smoothstep(-.66,.1,ticks))*smoothstep(0.,.12,h);
        mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
        vec3 p=position; p.xy=rot*p.xy;p.yz=rot*p.yz;
        vec3 n=normal;n.xy=rot*n.xy;n.yz=rot*n.yz;
        vec3 centre=vec3(d*cos(a),3.+h*10.+ticks*3.,2.5+d*sin(a));
        float depth=-(modelViewMatrix*vec4(centre,1.)).z;
        s*=smoothstep(3.3,5.8,depth);
        float weight=max(0.,dot(n,normalize(vec3(-.56,.83,.61))));
        light=mix(vec3(.028,.46,.83),vec3(.61,1.52,2.51),.5+.5*n.y)+vec3(2.8,2.1,1.4)*weight*weight;
        if(seed.z>.82)light=mix(vec3(1.32,.082,.085),vec3(2.7,.92,.27),weight);
        gl_Position=s<.001?vec4(3.,3.,3.,1.):projectionMatrix*modelViewMatrix*vec4(centre+p*s,1.);
      }`,
    fragmentShader:`varying vec3 light;void main(){gl_FragColor=vec4(light,1.);}`,
  }),132);
  for(let i=0;i<ice.count;i++){
    ice.setMatrixAt(i,new T.Matrix4().makeTranslation(2.4*i,2.43+noise(23,i)*3.4,noise(72,i)));
  }
  ice.frustumCulled=false;
  ice.name='Wake';ice.userData.fx_entity='river';
  parent.add(ice);
  return (clock:number)=>{ice.visible=clock<.1;t.value=clock;};
}

const ground:GroundBuilder=(stage,world,top)=>{
  const base=stage.addGrid(top,{parent:world});
  const land=group(world);
  const mist=wake(land);
  top.set(-1,-1,2,B.grass);top.set(0,-1,2,B.grass);
  const {flights,span}=assemble(top,foothold,(x,y,z)=>{
    const s=x<0?-1:1;
    return [x+.5+s*(1.53+noise(x,z)*6),y-4.5-noise(z,x,y)*9,z+noise(x,y)*3.7-1.8];
  },.62);
  for(const f of flights){
    if(f.t1<.1){
      f.p0=[Math.sign(f.p1[0])*2.54,-3.84,2.41];
      f.s0=.54;f.spin=.34;f.glow=.49;
    }else{
      f.spin=.43;f.glow=.018;
    }
  }
  stage.addFlights(flights,{parent:land});
  stage.addGrid(top,{parent:land,span});
  return f=>{
    land.visible=!!f.landing;
    base.visible=!land.visible;
    mist(f.build??5);
    return land.visible?S(.46,2.35,f.build??0):1;
  };
};
export const unfolding:SetBuilder=(stage,root)=>makeFold(stage,root,ground);

export function descent(t:number,portrait:boolean):Slate{
  const u=t-(portrait?6.375:62.19),length=portrait?1:1.33;
  const move=S(.08,2.88,u/length),stop=S(1.66,2.85,u/length),seat=S(2.28,2.94,u/length);
  const z=2.5+4.29*move,pace=Math.sin(Math.PI*move);
  const a=actor(t,.603-.061*stop,0,z,-.17-.36*stop,z,pace);
  const b=actor(t,-.603+.061*stop,0,z-.38*pace,.17+.37*stop,z-.38*pace,pace,-1);
  for(const m of [a,b]){
    const v=u-(m===a?0:.1667),k=S(-.31,.24,v);
    jump(m,7.4*(1-S(-1.93,0,v)));
    const inner=m===a?m.pose.armR:m.pose.armL;
    const outer=m===a?m.pose.armL:m.pose.armR;
    inner[0]=L(-.63,inner[0],k);inner[2]=L(.59,inner[2],k);
    outer[0]=L(-2.54,outer[0],k);outer[2]=L(.86,outer[2],k);
    m.pose.head[0]+=.43*bump(v,-1.56,.24);
    m.pose.head[1]+=(m===a?-1:1)*.62*(bump(v,-2.2,-.54)+bump(v,.34,2.7));
    lower(m,.66*bump(v,0,.36));
    sit(m,seat,t);m.smile=v>-.56;
  }
  const back=S(2.71,6.55,u/length),fold=S(3.53,6.57,u/length);
  const turn=(.14+.14*S(-.39,.92,u))*sin(u*1.36)*(1-back)+back*(.51+.23*(u/length-4.72));
  const r=portrait?5.14:5.83;
  const above=1-S(-.93,1.1,u),h=(a.lift+b.lift)/2;
  const p=V([r*sin(turn),h+1.56+.24*cos(u*2)+above*4.15,z+r*cos(turn)-above*.94],
    [(portrait?111:80)*sin(turn),47+12*sin(back*Math.PI),(portrait?111:80)*cos(turn)],back);
  const aim=V([0,h+1.09+.27*above-.42*seat,z],[0,1-11*fold,0],back);
  const bud=hand(a);
  return {set:'hill',time:t,build:u,landing:true,cast:[a,b],fold,sun:.07+.69*back,
    bud:{p:bud,turn:.23+.08*sin(5*t),size:.72},
    lens:{...lens(p,aim,portrait?62+5*above:46+3*back,.064*cos(u*1.62)*(1-back),
      .29-.242*S(1.8,2.46,u/length)),shadowExt:17+40*back}};
}
