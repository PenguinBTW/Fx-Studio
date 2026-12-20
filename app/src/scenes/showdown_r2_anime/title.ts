// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { FSPass } from '../../engine/gl';
import { PI,cos,sin } from './acting';

const glyphs:Record<string,number[][]>={
  S:[[78,3,24,3,5,23,8,35,66,66,60,86,3,98]],
  K:[[13,1,10,103],[78,-7,12,55,79,101]],
  Y:[[1,-3,38,51,79,-6],[38,51,32,107]],
  B:[[8,0,10,103],[6,5,51,2,70,16,66,31,20,50,60,49,74,65,61,87,9,98]],
  R:[[9,0,8,102],[8,6,52,1,71,15,62,37,17,53,73,101]],
  E:[[69,3,11,6,9,98,73,90],[6,53,58,45]],
  A:[[-1,102,42,0,72,101],[8,71,69,63]],
};
function wordmark(){
  const c=document.createElement('canvas');c.width=2432;c.height=832;
  const g=c.getContext('2d')!;
  g.translate(1216,416);g.rotate(-.076);g.scale(2.96,2.96);g.transform(1,0,-.18,1,0,0);
  const r=(j:number)=>Math.abs(sin(j*711.473));
  const ink='#11132b';
  g.fillStyle='#eb3123';
  for(let j=0;j<82;j++){
    g.beginPath();
    g.lineWidth=1+r(j+35)*7;g.strokeStyle=j%9?'#dc202c':'#fe372b';
    g.arc(0,0,75+r(j)*42,PI*(.4+r(j*2)),PI*(2.1+r(j*3)));g.stroke();
  }
  for(let j=0;j<104;j++){
    g.beginPath();g.arc(141*sin(j*4),122*cos(j*82),r(j+55)**12*4.1,0,PI*2);g.fill();
  }
  for(const [w,col,y] of [[26,'#fff9de',1],[17,ink,0]] as const){
    g.save();g.translate(-357,-50+y);
    g.lineCap='butt';g.lineJoin='bevel';
    for(const letter of 'SKYBREAK'){
      for(const coords of glyphs[letter]){
        g.lineWidth=w;g.strokeStyle=col;g.beginPath();
        for(let k=0;k<coords.length;k+=2)g.lineTo(coords[k],coords[k+1]);
        g.stroke();
        if(w<20){
          for(let k=0;k<coords.length-2;k+=2){
            for(let j=0;j<14;j++){
              const dx=coords[k+2]-coords[k],dy=coords[k+3]-coords[k+1];
              const a=Math.atan2(dy,dx)+PI/2,q=22*(r(k*9+j*18)-.5);
              g.lineWidth=.14+r(j)*.86;
              g.beginPath();g.moveTo(coords[k]+q*cos(a),coords[k+1]+q*sin(a));
              g.lineTo(coords[k+2]+q*cos(a)+.24*r(j)*dx,coords[k+3]+q*sin(a)+.24*r(j)*dy);
              g.stroke();
            }
          }
        }
      }
      g.translate(91,0);
    }
    g.restore();
  }
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function finish(src:T.Texture){
  return new FSPass(`
    uniform sampler2D src,logo;uniform float t,j,drag;
    void main(){
      vec2 p=vUv-.5;
      vec3 c=texture(src,vUv).rgb;
      if(j==8.){fragColor=vec4(step(.51,c.r)*vec3(1.),1.);return;}
      float a=smoothstep(7.28,8.13,t)*(1.-smoothstep(15.35,16.8,t));
      if(drag>0.){
        vec3 smeared=vec3(0.);
        for(int i=0;i<9;i++){
          float u=float(i)/8.;
          smeared+=texture(src,vUv+drag*u*(vec2(.093,.012)+p*.037)).rgb/9.;
        }
        c=mix(c,smeared,min(.95,drag)*(.48+.54*smoothstep(.13,.53,length(p))));
      }
      c*=mix(vec3(1.),vec3(.53,.74,1.09),a*smoothstep(.42,.9,c.b)*(1.-smoothstep(1.02,1.53,c.g)));
      float contrast=smoothstep(11.94,13.56,t)*(1.-smoothstep(14.45,14.75,t));
      c*=1.-contrast*.56*(1.-smoothstep(.83,1.45,c.g));
      if(j==11.){
        float k=clamp((t-19.2)*3.2,0.,1.);
        vec2 uv=p*vec2(1.19,1.956)*(.985+.26*pow(1.-k,4.)-.015*(t-19.2))+.5;
        vec4 logoColor=texture(logo,uv);
        c=mix(c,vec3(1.21,1.29,1.36),.18+.36*pow(1.-k,4.));
        float wipe=1.-smoothstep(k*1.7-.47,k*1.7-.43,uv.x+.22*(uv.y-.5)+.024*sin(uv.y*440.));
        c=mix(c,logoColor.rgb,logoColor.a*wipe);
      }
      fragColor=vec4(c,1.);
    }`,{src:{value:src},logo:{value:wordmark()},t:{value:0},j:{value:0},drag:{value:0}});
}
