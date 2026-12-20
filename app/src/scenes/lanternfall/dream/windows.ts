// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { PW, PH } from '../../../engine/gl';
import { smooth as s } from '../../../engine/voxel/core/math';
import { ballY, DIAL, FERRY, SKY } from './route';

// Reuse the sleeping jar's target for the next two live miniatures. Lining up
// the screen-space UVs at the crossing lets the viewer go right through them.
export function windows(root:T.Group,texture:T.Texture) {
  const u={picture:{value:texture},size:{value:new T.Vector2(PW,PH)},amount:{value:0},
    time:{value:0},mirror:{value:0}};
  const glass=new T.ShaderMaterial({uniforms:u,
    vertexShader:`varying vec2 st;
      void main(){st=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform sampler2D picture;uniform vec2 size;
      uniform float amount,time,mirror;
      void main(){
        float r=length(st);
        vec2 p=gl_FragCoord.xy/size;
        vec2 uv=mix(p,vec2(.5)+st*.445,amount);
        float angle=atan(st.y,st.x);
        float ripple=sin(29.*r-3.*time+3.*angle);
        uv+=amount*(st*.012*ripple+mirror*.039*(fract(st*10.)-.5));
        vec3 color=texture2D(picture,clamp(uv,.001,.999)).rgb;
        float edge=smoothstep(.78,1.,r);
        vec3 blue=vec3(.015,.09,.21);
        color=mix(color,blue,amount*(.28+.65*edge));
        color+=amount*vec3(.08,1.2,1.55)*(edge*edge+.05*(1.+ripple));
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const pane=new T.Mesh(new T.CircleGeometry(1,112),glass);
  pane.visible=false;root.add(pane);
  return (t:number)=>{
    const river=t>=FERRY && t<DIAL, ball=t>68.68 && t<SKY;
    pane.visible=river||ball;
    if(!pane.visible)return;
    const open=river?s(24.1,26.56,t):s(68.68,69.24,t);
    u.amount.value=1-open;
    u.time.value=t;
    u.mirror.value=ball?1:0;
    if(river){
      pane.position.set(0,4,-39.39);
      pane.scale.setScalar(4.22);
    }else{
      const radius=1.21+.93*s(68.34,69.33,t);
      pane.position.set(0,ballY(t),radius-.59);
      pane.scale.setScalar(.001+1.75*open);
    }
    return river?DIAL:SKY;
  };
}
