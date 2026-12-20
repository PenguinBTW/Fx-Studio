// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Graphite } from '../../engine/voxel/render/graphite';
import type { V3 } from '../../engine/voxel/core/math';
import { box,group,noise,type SetBuilder } from './workbench';
import { sin,cos,PI } from './marks';

const graphite=0x432d33,moss=0x45634b,teal=0x276484,ochre=0xc66628,poppy=0xc93b28;
export const paper:SetBuilder=(_,root)=>{
  const page=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`varying vec3 p;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;
      void main(){
        vec2 st=floor(gl_FragCoord.xy);
        float grain=fract(sin(dot(st,vec2(12.863,7.49)))*19482.);
        float wash=sin(p.x*2.3+p.y)*.025+cos(2.1*p.z-p.y)*.036;
        vec3 paper=vec3(1.28,1.024,.695)+wash+(grain-.5)*.179;
        float ruled=1.-smoothstep(.001,.009,abs(fract((p.y-p.z)*1.27)-.5));
        gl_FragColor=vec4(mix(paper,vec3(.38,.76,.84),.24*ruled),1.);
      }`});
  box(root,0,-.11,0,120,.16,120,page);
  box(root,0,16,-17,130,70,.1,page);
  const g=new Graphite();
  function line(at:number,pts:V3[],width=.018,col=graphite,dur=.09,hinge=1.42){
    const p:V3[]=[];
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i];
      const count=1+Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])*4);
      for(let j=0;j<count;j++){
        const f=j/count;
        p.push([a[0]+(b[0]-a[0])*f+.019*(noise(j,i,at)-.5),
          a[1]+(b[1]-a[1])*f+.024*(noise(i,j,at)-.5),a[2]+(b[2]-a[2])*f]);
      }
    }
    p.push(pts.at(-1)!);g.stroke(p,at,dur,width,col,hinge);
  }
  function rect(x:number,y:number,z:number,w:number,h:number,at:number,c=graphite,pen=.022){
    line(at,[[x,y,z],[x,y+h,z],[x+w,y+h,z],[x+w,y,z],[x,y,z]],pen,c);
  }
  function oval(x:number,y:number,z:number,w:number,h:number,at:number,c=graphite){
    line(at,Array.from({length:38},(_,i)=>[x+cos(i*.171)*w,y+sin(i*.171)*h,z]),.021,c);
  }
  function sketchTree(x:number,z:number,h:number,start:number){
    const y=h*.66;
    line(start,[[x-.16,0,z],[x,y,z],[x+.15,0,z]],.021);
    for(let i=0;i<9;i++){
      const a=i*PI*2/9;
      oval(x+cos(a)*h*.195,y+sin(a)*h*.17,z,.65,.56,start+.018*i,moss);
    }
    for(let i=0;i<33;i++){
      const xx=x+noise(x,i)*h*.5-h*.25,yy=y+(noise(z,i)*.3-.21)*h;
      line(start+.14+i*.002,[[xx,yy,z],[xx+.21,yy+.23,z]],.012,moss);
    }
  }
  for(let i=0;i<3;i++)line(.01+i*.03,Array.from({length:170},(_,j)=>[(j-85)*.23,
    1.52+i*.72+.7*sin(j*.084+i*2)+cos(j*.31)*.08,-9-i*2]),.019,0x867362,.39);
  for(let i=0;i<7;i++){
    const x=i*4-11,y=6+sin(i*2)*1.36;
    line(.17+i*.024,[[x-1,y,-11],[x-.83,y+.41,-11],[x-.43,y+.41,-11],[x-.31,y+.68,-11],
      [x+.45,y+.61,-11],[x+.68,y+.25,-11],[x+1,y+.21,-11],[x+1.22,y,-11],[x-1,y,-11]],.022,0xac8266);
  }
  for(let i=0;i<8;i++)sketchTree((i%2?1:-1)*(4.75+Math.floor(i/2)*1.75),-3+1.73*sin(i),4+1.3*cos(i),.043+i*.025);
  const home=-2.74;
  rect(-2.8,0,home,5.6,2.8,.08);
  for(let i=0;i<11;i++)line(.11+i*.006,[[-2.8,.13+i*.243,home],[2.8,.14+i*.243,home]],.009,0x896448);
  rect(-.51,.02,home+.08,1.02,1.87,.156);
  for(const x of [-1.79,1.79]){
    for(const y of [1.33,3.63]){
      const at=y<2?.165:.395;
      rect(x-.49,y-.45,home+.13,.98,.9,at,teal,.034);
      line(at,[[x-.5,y,home+.13],[x+.5,y,home+.13]],.023,teal);
      line(at,[[x,y-.45,home+.13],[x,y+.45,home+.13]],.023,teal);
    }
  }
  // The extension is the one thing that the real house never got.
  rect(-2.8,2.81,home,5.6,1.67,.26,teal,.032);
  line(.28,[[-3.31,4.44,home],[0,6.48,home],[3.31,4.44,home],[-3.31,4.44,home]],.045,poppy,.17);
  for(let i=0;i<23;i++){
    const y=4.49+i*.081,r=(6.49-y)*1.52;
    line(.34+i*.008,[[-r,y,home],[r,y,home]],.014,poppy);
  }
  rect(1.27,5.52,home-.2,.55,.98,.5);
  for(let i=0;i<5;i++)oval(1.6+i*.17,6.81+i*.44,home,.13+i*.041,.17+i*.034,.51+i*.042,0x907872);
  // Rope swing and the fence that follows the river.
  for(const x of [3,5.2]){
    line(.42,[[x,0,-1.4],[x,2.93,-1.17],[x,0,-.81]],.033,moss);
    line(.499,[[4.1+(x-4.1)*.4,2.92,-1.17],[4.1+(x-4.1)*.4,.65,-.56]],.019);
  }
  line(.45,[[2.88,2.92,-1.17],[5.38,2.92,-1.17]],.037,moss);
  line(.56,[[3.53,.65,-.56],[4.69,.65,-.56]],.065,ochre);
  for(let i=-26;i<=26;i++){
    if(Math.abs(i)<3)continue;
    const x=i*.5;
    line(.32+.01*Math.abs(i),[[x,0,-.24],[x,1,-.24],[x+.07,0,-.24]],.019,0x7d5033);
    for(const h of [.31,.81])line(.42+.009*Math.abs(i),[[x,h,-.26],[x+.49,h,-.26]],.02,0x805539);
  }
  for(let i=0;i<124;i++){
    const x=noise(i,22)*21-10.5,z=noise(4,i)*8-2.7;
    if(Math.abs(x)<1.65)continue;
    line(.33+.31*noise(5,i),[[x,0,z],[x-.11,.22,z],[x,0,z],[x+.09,.31,z]],.014,moss);
    if(i%3===1)oval(x+.09,.34,z,.081,.073,.6+noise(1,i)*.24,i%2?poppy:ochre);
  }
  for(const sign of [-1,1]) {
    const x=.57*sign,z=1.41,at=.51+(sign+1)*.068,c=sign<0?ochre:teal;
    rect(x-.34,1.38,z,.68,.68,at,graphite,.042);
    rect(x-.32,.64,z,.64,.74,at+.03,c,.051);
    for(const j of [-1,1]){
      rect(x+.125*j-.094,.03,z,.19,.6,at+.053,graphite,.024);
      line(at+.06,[[x+.163*j,1.6,z],[x+.163*j,1.75,z]],.041);
    }
    line(at+.094,[[x-.38,1.21,z],[x-.58,.89,z],[x-.28,.67,z]],.033,c);
    line(at+.09,[[x+.32,1.26,z],[x+.62,.85,z]],.041,c);
    line(at+.07,[[x-.42,1.91,z],[x+.41,1.91,z]],.081,c);
  }
  // A smaller hand joins theirs for just the pencilled future.
  const child=new Graphite();
  const draw=(x:number,y:number,a:number,b:number,at:number,c=graphite)=>{
    child.stroke([[x,y,1.61],[a,b,1.61]],at,.019,.032,c);
  };
  draw(-.17,.68,-.17,1.047,.71);draw(-.17,1.047,.17,1.047,.726);
  draw(.17,1.047,.17,.68,.74);draw(.17,.68,-.17,.68,.758);
  for(const j of [-1,1]){
    draw(.075*j,.8,.075*j,.9,.77);
    draw(.135*j,.65,.106*j,.27,.78,poppy);
    draw(.11*j,.59,.25*j,.74,.794,ochre);
    draw(.061*j,.27,.072*j,.04,.81);
  }
  draw(-.18,.27,.18,.27,.814,poppy);
  const little=child.build();root.add(little);
  for(let i=-12;i<=12;i++) {
    const x=i*.58,at=.59+.012*(i+12);
    line(at,[[x,0,2.32],[x,.07,3.24],[x+.57,.07,3.24],[x+.57,0,2.32],[x,0,2.32]],.024,graphite,.063,0);
    if(i%3===0)line(at,[[x,0,3.24],[x,.85,3.24],[x+.08,0,3.24]],.026,graphite);
  }
  line(.74,[[-7,.58,3.24],[7,.58,3.24]],.023,graphite,.21);
  root.add(g.build());
  const sun=group(root,3.5,5.25,-11);
  for(let i=0;i<16;i++){
    const a=i*PI/8;
    box(sun,1.39*cos(a),1.39*sin(a),0,.49,.046,.04,0xe0832a,.51).rotation.z=a;
  }
  const ring=new T.Mesh(new T.TorusGeometry(1,.038,6,64),new T.MeshBasicMaterial({color:0xcb7431}));
  sun.add(ring);
  return f=>{
    g.clock.value=f.stroke??1;
    little.visible=f.time>38&&f.time<47&&!f.unfinished;
    child.clock.value=g.clock.value;
    sun.rotation.z=f.time*.16;
  };
};
