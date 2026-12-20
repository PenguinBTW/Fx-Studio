// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { ball, basic, Bench, box, drum, dust, group, knock, mesh, mix, Node, pipe, place, relief, ring, s, tau } from '../../child_lock_pilot/studio/bench';
import { hand } from '../../child_lock_pilot/sets/shadow';
import { lungs, bladder } from './organs';
import { booth, disc, screw } from './workshop';
import type { Shot } from './shop';

function lock(p:Node,b:Bench) {
  const root=group(p);
  const front=new T.Shape();
  front.moveTo(-.76,-1.52);front.lineTo(.76,-1.52);front.lineTo(.83,-.425);
  front.absarc(0,.37,1.145,-.762,Math.PI+.762,false);front.closePath();
  const hole=new T.Path();
  hole.absarc(0,.366,.529,-1.193,Math.PI+1.193,false);
  hole.lineTo(-.423,-1.039);hole.lineTo(.423,-1.039);hole.closePath();
  front.holes.push(hole);
  const metal=relief(root,b.metal,front,.278,.048);
  const uv=metal.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.4,uv.getY(i)*.4);
  for(const sign of [-1,1]){
    screw(root,b,.548*sign,-1.286,.357,.104);
    screw(root,b,.856*sign,.422,.357,.112);
    box(root,b.edge,.538*sign,-.682,.332,.034,.608,.038).rotation.z=.178*sign;
  }
  ring(root,b.edge,0,.366,.313,.688,.033);
  box(root,b.ink,0,0,-.1,1.39,2.39,.11,.041);
  const bolt=group(root);
  box(bolt,b.red,0,0,.038,1.16,2.21,.066,.033);
  disc(bolt,b.iron,0,.33,.082,.339,.074);
  box(bolt,b.edge,0,.33,.127,.436,.096,.035,.017).rotation.z=.589;
  return {root,bolt};
}

function leaf(p:Node,b:Bench,sign:number){
  const pivot=group(p,sign*3.64,0,1.24);
  const board=group(pivot,-sign*1.803);
  box(board,b.enamel,0,0,-.222,3.59,5.86,.373,.084);
  box(board,b.iron,0,0,-.038,3.326,5.61,.048,.017);
  box(board,b.enamel,0,0,.008,3.177,5.438,.068,.032);
  for(const side of [-1,1]){
    box(board,b.metal,side*1.55,0,.06,.035,5.31,.024);
    box(board,b.metal,0,side*2.635,.06,3.13,.037,.024);
    for(const x of [-1.47,1.47])screw(board,b,x,side*2.48,.089,.072);
    drum(pivot,b.metal,0,side*1.795,.04,.147,1.42);
    for(let i=-2;i<=2;i++)drum(pivot,b.edge,0,side*1.795+.27*i,.043,.17,.048);
    for(let j=0;j<3;j++){
      const y=side*(1.83+j*.149);
      box(board,b.metal,0,y,.082,2.28-j*.41,.036,.019);
    }
  }
  const fixture=lock(board,b);fixture.root.position.z=.128;
  return {pivot,fixture};
}

function key(p:Node,b:Bench){
  const stem=group(p);
  drum(stem,b.metal,0,-.68,0,.138,3.02);
  drum(stem,b.edge,0,-.69,0,.093,2.99);
  for(const y of [.754,.582,.397,-1.28,-1.417,-2.135])drum(stem,b.edge,0,y,0,.209,.102);
  for(const [y,w,h] of [[-1.54,.665,.146],[-1.689,.406,.181],[-1.89,.716,.257],[-2.046,.29,.164]]){
    box(stem,b.metal,w/2,y,0,w,h,.245,.033);
  }
  ring(stem,b.metal,0,1.45,0,.722,.146);
  ring(stem,b.edge,0,1.45,.112,.757,.04);
  ring(stem,b.edge,0,1.45,.081,.594,.031);
  for(const sign of [-1,1]){
    ring(stem,b.metal,.847*sign,1.45,0,.239,.077);
    pipe(stem,b.edge,[[0,.39,0],[.31*sign,.7,0],[.516*sign,.766,0],[.65*sign,1.001,0]],.071);
  }
  ball(stem,b.edge,0,2.18,0,.181);
  return stem;
}

export function cases(b:Bench,opening:T.WebGLRenderTarget):Shot[]{
  const a=booth(b),p=a.scene,motes=dust(p);
  const left=leaf(p,b,-1),right=leaf(p,b,1);
  const air=lungs(p,b),water=bladder(p,b);
  air.root.position.set(-1.85,0,-.63);water.root.position.set(1.85,0,-.63);
  air.root.scale.setScalar(.617);water.root.scale.setScalar(.702);
  const lamp=basic('#ffb75e',1.45);
  for(const x of [-1.85,1.85]){
    box(p,b.wood,x,0,-2.19,3.65,5.94,.56);
    box(p,lamp,x,0,-1.87,3.44,5.6,.116,.039);
    for(let i=-4;i<=4;i++)box(p,b.metal,x+i*.36,0,-1.721,.027,5.51,.075);
    for(const side of [-1,1]){
      drum(p,b.metal,x,side*2.18,-.66,.124,1.39);
      box(p,b.iron,x,side*2.934,-.35,3.703,.18,3.26,.031);
      box(p,b.metal,x,side*2.934,1.313,3.708,.101,.078,.015);
      const other=group(p,x,side*5.398,-.56);
      other.scale.setScalar(.741);
      leaf(other,b,1).pivot.position.x=1.8;
    }
  }
  const light=place(p,new T.PointLight('#ffc47c',9,8),-1.5,2.7,3.56);
  const last=booth(b),q=last.scene,float=dust(q);
  box(q,b.enamel,0,0,-.46,8.63,22,.63,.14);
  for(const r of [2.59,2.72,3.57])ring(q,b.metal,0,0,-.091,r,.052);
  for(let i=0;i<40;i++){
    const pin=group(q);pin.rotation.z=tau*i/40;
    box(pin,b.metal,0,3.112,-.108,.038,i%5===0?.81:.21,.064);
    if(i%5===0)screw(pin,b,0,3.113,-.067,.148);
  }
  const denied=lock(q,b);denied.root.scale.setScalar(1.42);
  const reach=group(q);
  const fingers=hand(reach,b);
  fingers.position.set(.215,-.434,.042);fingers.scale.setScalar(.732);fingers.rotation.z=-.41;
  const brass=key(reach,b);brass.position.z=.24;
  ball(reach,b.ink,.18,-.35,.368,.396,.146,.114).rotation.z=-.27;
  // The original sip is seen through the key bow, not dissolved across the brass.
  const window=mesh(brass,new T.CircleGeometry(.658,96),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{sip:{value:opening.texture},reveal:{value:0},size:{value:new T.Vector2(opening.width,opening.height)}},
    vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D sip; uniform vec2 size; uniform float reveal;
      void main(){gl_FragColor=vec4(texture2D(sip,gl_FragCoord.xy/size).rgb,reveal);}`
  }),0,1.45,0);
  const center=new T.Vector3();
  const red=place(q,new T.PointLight('#ff4919',1,6),-.88,-.75,2.3);
  return [
    {at:44.26,set:a,move(t){
      motes(t);
      const u=s(44.15,45.86,t),pull=s(46.18,48.09,t),more=s(48.68,49.69,t);
      const j=knock(t,45.045),relock=s(44.84,45.05,t);
      for(const [i,{pivot,fixture}] of [left,right].entries()){
        const at=i?48.43:47.85;
        const open=s(at-.09,at+.41,t),k=knock(t,at+.34);
        fixture.bolt.scale.x=relock*(1-s(at-.31,at-.055,t));
        fixture.bolt.position.x=-.54*(1-fixture.bolt.scale.x)+.039*j;
        fixture.bolt.visible=fixture.bolt.scale.x>.01;
        pivot.rotation.y=(i?1:-1)*(1.68*open+.048*k);
      }
      light.position.x=-3.78+4.83*u;
      air.fill(.43+.41*Math.sin(4*t));water.fill(.54+.38*Math.cos(3*t));
      a.look([-1.837*(1-pull),.154-.11*u-.81*more,1.69-.71*pull],4.38+4.55*u+9.91*pull+3.37*more,
        65-17*pull,-.49+.57*u-.1*pull+.11*more,.14-.22*u+.137*pull,.117-.16*u+.047*pull+.027*j,27-15*pull);
    }},
    {at:49.75,set:last,move(t){
      float(t);
      const lift=s(49.71,50.38,t),arrest=s(50.39,50.541,t),snap=knock(t,50.54),back=s(50.6,51.46,t);
      const final=s(51.55,52.012,t);
      denied.bolt.scale.x=arrest;denied.bolt.visible=arrest>.01;
      denied.bolt.position.x=.54*(1-arrest)+.05*snap;
      reach.position.set(1.92-1.34*lift-.65*back,-1.6+1.41*lift+.17*back,2.17-.62*lift+1.39*back);
      reach.rotation.set(-.18+.26*back,.26-.46*back,.6+.16*lift-.37*back+.046*snap);
      brass.rotation.y=.27-.37*lift+.43*back;
      red.intensity=1+11*arrest+3*snap;
      window.visible=t>51.63;
      window.material.uniforms.reveal.value=s(51.63,51.79,t);
      window.getWorldPosition(center);
      const pull=s(51.48,51.84,t);
      const height=11.24-.68*lift+.15*back;
      last.look([mix(.11+.28*lift-.25*back,center.x,pull),mix(-.16,center.y,pull),mix(1.18+.47*lift+1.37*back,center.z,pull)],
        height*Math.pow(.61/height,final),55-17*final,.186-.35*lift+.26*back,.036-.061*back,
        -.089+.131*lift-.073*back+.032*final,28+21*back-41*final,-.126*(1-final));
    }}
  ];
}
