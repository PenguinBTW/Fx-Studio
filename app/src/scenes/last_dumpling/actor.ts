// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { abs, bell, cos, gate, group, L, max, mesh, PI, rnd, S, sin, V, Workshop, type Root } from './craft';
import score from './score.json';

export function pastry(w:Workshop){
  const dough=new T.SphereGeometry(1,80,56);
  const pos=dough.getAttribute('position');
  const tint=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    // A pinched upper seam, a belly flattened against the steamer.
    const r=1-.17*y-.12*max(0,y)**3;
    const h=.51+.62*y-.199*x*x+.01*sin(16*x+5*y);
    const k=.011*sin(28*x+3*y)*S(.28,1,y);
    pos.setXYZ(i,x*r,max(.006,h),z*(.59-.096*y-.161*max(0,y)**2)+k);
    const base=S(.008,.37,h);
    tint.push(1,.56+.44*base,.23+.77*base);
  }
  dough.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  dough.computeVertexNormals();
  const flour=w.cream.clone();
  flour.vertexColors=true;
  const dust=new Uint8Array(128*128);
  for(let i=0;i<dust.length;i++)dust[i]=Math.floor(130+100*rnd(i));
  const grain=new T.DataTexture(dust,128,128,T.RedFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.magFilter=grain.minFilter=T.LinearFilter;grain.repeat.set(5,4);grain.needsUpdate=true;
  flour.bumpMap=grain;flour.bumpScale=.0018;
  // Crimped dough ribbon. Fold the front and back lips separately so the
  // highlights double back on themselves under the warm counter lamp.
  const seam=new T.SphereGeometry(1,168,32);
  const a=seam.getAttribute('position');
  for(let i=0;i<a.count;i++){
    const u=a.getX(i),v=a.getY(i),d=a.getZ(i);
    const angle=u*1.42, pleat=u*22+v*.78;
    const x=1.034*sin(angle),y=.27+.85*cos(angle);
    const lip=.152*v+.041*cos(pleat)+.027;
    a.setXYZ(i,x+lip*sin(angle)*.62,y+lip*cos(angle),d*.124+.068*sin(pleat));
  }
  seam.computeVertexNormals();

  return (parent:Root,hero=false)=>{
    const root=group(parent),actor=group(root),body=group(actor,0,.225);
    mesh(body,dough,flour);mesh(body,seam,w.cream);
    for(let i=-3;i<=3;i++){
      const angle=i*.355+.065;
      const fold=w.oval(body,w.cream,.922*sin(angle),.334+.708*cos(angle),.152+.043*sin(i*3),
        .114,.235,.107);
      fold.rotation.z=-angle+.17;
    }
    const knot=group(body,.301,1.218,-.014);
    for(let i=-1;i<=1;i++){
      const herb=w.oval(knot,i? w.green:w.leaf,i*.09,.095+i*.031,0,.063,.17,.036);
      herb.rotation.z=-.26-i*.75;
    }
    if(!hero)knot.visible=false;
    const mouth=group(body,0,.382,.581);
    w.oval(mouth,w.mouth,0,0,0,.109,.113,.023);
    w.oval(mouth,w.rose,0,-.051,.015,.081,.049,.015);
    const teeth=w.oval(mouth,w.white,0,.059,.018,.087,.037,.015);
    const grin=group(body,0,.384,.604);
    for(const side of [-1,1]){
      const edge=w.oval(grin,w.ink,.055*side,0,0,.076,.018,.017);
      edge.rotation.z=side*.31;
    }
    const sides=[-1,1].map(side=>{
      const eye=group(body,.285*side,.579,.542);
      eye.rotation.y=side*.157;
      const lid=group(eye);
      w.oval(lid,w.white,0,0,0,.145,.171,.057);
      const pupil=group(lid,0,0,.049);
      w.oval(pupil,w.ink,0,0,0,.096,.126,.023);
      w.oval(pupil,w.white,-.026,.059,.023,.027,.029,.009);
      const brow=w.oval(body,w.ink,side*.306,.797,.451,.114,.028,.029);
      const cheek=group(body,.499*side,.398,.52);
      cheek.rotation.y=side*.273;
      w.oval(cheek,w.rose,0,0,0,.116,.052,.018);
      if(hero)for(let j=-1;j<2;j++)
        w.oval(cheek,w.shoe,.041*j,0,.019,.007,.024,.003).rotation.z=-.39;
      const leg=w.bar(actor,w.ink,V(.337*side,.079),V(.337*side,.341),.049);
      const foot=group(actor,side*.34,0,.05);
      w.oval(foot,w.shoe,.029*side,.114,.042,.162,.109,.191);
      w.oval(foot,w.cuff,.029*side,.047,.05,.165,.051,.193);
      const hand=group(root),arm=w.bar(root,w.ink,V(),V(0,1),.056);
      w.oval(hand,w.ink,0,0,0,.129,.133,.113);
      w.oval(hand,w.ink,-side*.099,.059,.014,.061,.069,.061);
      const thumb=w.oval(hand,w.cuff,-side*.091,.051,.085,.044,.034,.037);
      thumb.rotation.z=side*.39;
      const socket=group(body,.789*side,.298,.24);
      const sweat=group(body,.692*side,.682,.445);
      w.oval(sweat,w.white,0,0,0,.039,.071,.029);
      w.oval(sweat,w.white,.043*side,.073,0,.021,.034,.021);
      return {side,lid,pupil,brow,foot,leg,hand,arm,socket,sweat};
    });
    const shadow=w.shadow(root,0,.008,0,2.46,1.23);
    const anchor=V();
    function pose(f:number,air:number,squash:number,tilt:number,eyesX:number,eyesY:number,
      fear:number,focus:number,blink:number,smile:number,step=0,wink=0) {
      actor.position.y=air;
      body.rotation.z=tilt;
      body.scale.set(1-.51*squash,1+squash,1-.14*squash);
      body.position.y=.225+max(0,squash)*.23;
      shadow.scale.setScalar(1/(1+air*.65));
      knot.rotation.z=sin(f*.22)*.15-tilt*.85;
      mouth.visible=smile<.45;grin.visible=!mouth.visible;
      mouth.scale.set(.72+focus*.655, .41+.5*fear+.15*sin(f*.4)*fear+.39*focus,1);
      teeth.visible=focus>.25;
      for(const {side,brow,pupil,lid,foot,sweat,leg} of sides){
        pupil.position.set(.047*eyesX-side*.009,.039*eyesY,.05);
        lid.scale.y=(.872+.21*fear-.245*focus)*(1-.943*max(blink,side===1?wink:0));
        brow.position.y=.781+.077*fear-.064*focus+.023*sin(f*.132+side);
        brow.position.z=.488-.06*fear+.038*focus;
        brow.rotation.z=side*(-.43*fear+.56*focus+.11*sin(f*.091));
        sweat.visible=hero&&side===1&&fear>.47;
        sweat.scale.setScalar(.56+.493*fear+.156*cos(f*.4));
        sweat.rotation.z=-.39;
        foot.position.y=side===-1?step*.165:0;
        foot.position.x=side*(.338+.157*air);
        foot.rotation.z=side*(air*.45+(side===-1?step*.36:0));
        leg.rotation.z=-side*.24*air;
      }
    }
    function grip(i:number,x:number,y:number,z:number){
      const {hand,arm,socket}=sides[i];
      hand.position.set(x,y,z);
      root.worldToLocal(socket.getWorldPosition(anchor));
      w.span(arm,anchor,hand.position,.055);
    }
    return {root,pose,grip};
  };
}

export type Actor=ReturnType<ReturnType<typeof pastry>>;
export function lead(m:Actor,f:number,hit:number){
  const last=f>1030?f-1080:f;
  const alarm=1-S(114,203,last);
  const tension=gate(208,237,278,313,f)+gate(348,363,676,690,f);
  const groove=gate(119,171,683,702,f);
  const slide=-.624*gate(2,14,27,43,last)+.623*gate(29,45,59,73,last)
    -.323*gate(124,135,149,164,last)+.324*gate(151,165,179,196,last);
  const jump=(a:number,b:number)=>max(0,1-((f-(a+b)/2)/((b-a)/2))**2);
  const air=.854*jump(72,108)+.41*jump(194,222)+.286*jump(1022,1049);
  const step=score.toe.reduce((r,t)=>r+gate(t-12,t-5,t-4,t,f),0);
  const squash=-.219*bell(last-11,6)-.223*bell(f-44,7)-.23*bell(f-69,4)
    -.241*bell(f-110,4)-.204*bell(f-225,5)+.147*air+.038*sin(f*PI/15)*groove
    -.092*hit+.079*bell(f-265,13)-.143*bell(f-1017,5);
  const tilt=-.34*slide+.133*groove*sin(f*PI/30)+.176*gate(682,710,925,964,f)
    -.245*bell(f-180,12)-.082*hit-.13*bell(f-983,10);
  const look=gate(683,710,922,962,f),toss=S(1019,1058,f);
  const blink=bell(last-17,2.3)+bell(f-110,3)+bell(f-237,2)+bell(f-468,2)+bell(f-677,2)+bell(f-957,3);
  m.root.position.x=slide+.08*sin(f*.108)*groove;
  m.root.rotation.y=-slide*.45+.138*sin(f*PI/30)*groove-.482*look;
  m.pose(f,air,squash,tilt,-slide-.85*look,alarm-.65*tension+.66*look+toss,
    alarm,tension,blink,gate(165,181,214,228,f)+gate(279,292,350,361,f)
      +gate(675,688,720,746,f)+gate(940,960,1043,1065,f),step,gate(963,972,983,994,f));
  return air;
}
