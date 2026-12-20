// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,Set,T,bake,ball,basic,box,card,contact,drum,dust,glint,group,mesh,pipe,place,ring,s,shafts,sign,tau,type Node} from '../viopls_reel/stage';
import {take} from '../viopls_reel/portrait';

function booth(b:Bench){
  const a=new Set(b,'#361314',.022,5,4150,3.35,2.98),p=a.scene;
  const velvet=b.mat('#9c1f26',.86),dark=b.mat('#391c16',.41,.04,b.grain);
  const trim=group(p);
  for(let j=-7;j<=7;j++)box(trim,j%3?b.wood:dark,j*.58,-.16,-1,.57,.29,8,.018);
  for(let j=-16;j<=16;j++){
    const x=.29*j;
    ball(trim,velvet,x,3,-2.8+.14*Math.cos(j*1.8),.267,6,.32);
  }
  for(const d of [-1,1]){
    box(trim,dark,d*2.29,2.32,-.12,.51,4.7,.61,.08);
    for(let j=-2;j<=2;j++)drum(trim,b.metal,d*2.3+j*.085,2.22,.241,.031,4.46);
    for(let j=0;j<17;j++)ball(trim,b.hot,d*2.06,.11+j*.268,.27,.045);
    for(let j=0;j<4;j++)box(trim,b.metal,d*2.28,.12+j*.1,.02,.63-j*.014,.054,.78,.02);
  }
  for(let j=0;j<4;j++){
    ring(trim,j%2?b.metal:dark,0,2.06,-1.8,1.51+j*.128,.071);
  }
  bake(trim);
  shafts(p,-.27,2.92,-1.36,5.7,6,'#ffd991',.36);
  const spot=place(p,new T.SpotLight('#ffebc7',24,12,.51,.78),-.75,5.69,2.7);
  place(p,spot.target,0,1.69,0);
  return {a,p,dark,velvet,spot,mote:dust(p,1300,8)};
}

function thread(p:Node,b:Bench){
  const o=drum(p,b.edge,0,0,0,.012,1);
  const up=new T.Vector3(0,1,0),diff=new T.Vector3();
  return (base:T.Vector3,end:T.Vector3)=>{
    diff.subVectors(end,base);o.position.lerpVectors(base,end,.5);
    o.scale.y=diff.length();o.quaternion.setFromUnitVectors(up,diff.normalize());
  };
}

export function stage(b:Bench){
  const {a,p,dark,velvet,spot,mote}=booth(b),marble=b.mat('#ffebc9',.22,.08);
  const doll=group(p),face=group(doll,0,2.24,0);
  ball(face,marble,0,0,0,.525,.622,.452);
  ball(face,dark,0,.274,-.108,.546,.412,.437);
  ball(face,marble,0,-.095,.435,.088,.149,.117);
  pipe(face,dark,[[-.122,-.286,.389],[0,-.266,.417],[.122,-.286,.389]],.012);
  const bar=group(p,0,3.86,0);
  box(bar,dark,0,0,0,2.72,.159,.21,.041);
  box(bar,b.metal,0,0,0,.24,.189,1.15,.031);
  drum(bar,b.edge,0,.21,0,.043,.42);
  box(doll,b.enamel,0,1.34,0,.766,.894,.492,.16);
  ball(doll,dark,0,.882,0,.377,.194,.241);
  drum(doll,b.metal,0,1.819,0,.197,.244);
  const tag=group(doll,0,1.59,.305);
  box(tag,b.metal,0,-.158,0,.659,.276,.034,.032);
  card(tag,sign(b,'MINE','#57231b','#ffe6aa','900 Wide',true),0,-.158,.019,.625,.241);
  const arms=[-1,1].map(d=>{
    const eye=group(face,d*.209,.037,.411);
    eye.rotation.y=.38*d;
    ball(eye,dark,0,0,0,.086,.135,.041);
    ball(eye,b.hot,-.021,.039,.035,.018);
    pipe(face,dark,[[d*.124,.212,.424],[d*.208,.225,.399],[d*.31,.185,.343]],.025);
    ball(face,b.red,d*.31,-.145,.347,.087,.073,.019).rotation.y=d*.71;
    drum(face,b.metal,d*.529,-.021,.01,.146,.087).rotation.z=Math.PI/2;
    ring(face,b.edge,d*.267,.379,.22,.049,.012);
    const arm=group(doll,d*.43,1.608,0);
    ball(arm,b.metal,0,0,0,.14);
    drum(arm,b.wood,0,-.228,0,.092,.397,.121);
    const elbow=group(arm,0,-.469,0);
    ball(elbow,b.edge,0,0,0,.108);
    drum(elbow,dark,0,-.218,0,.073,.398,.101);
    const wrist=ball(elbow,marble,0,-.48,0,.117,.165,.124);
    const leg=group(doll,d*.206,.845,0);
    drum(leg,b.wood,0,-.174,0,.126,.34,.142);
    ball(leg,b.metal,0,-.368,0,.121);
    drum(leg,velvet,0,-.539,0,.097,.293);
    ball(leg,dark,0,-.725,.068,.146,.105,.237);
    const hook=ball(bar,b.edge,d*1.23,-.082,0,.047);
    const curtain=group(p,0,2.2,1.05);
    for(let j=0;j<11;j++)ball(curtain,velvet,d*j*.217,0,.106*Math.sin(j*2),.174,3.29,.174);
    bake(curtain);
    return {d,eye,arm,elbow,wrist,hook,leg,curtain,wire:thread(p,b)};
  });
  const lamps=Array.from({length:5},(_,j)=>{
    const x=(j-2)*.337,y=3.16-.038*(j-2)**2;
    ring(p,b.metal,x,y,-.28,.129,.026);
    const bulb=ball(p,b.hot,x,y,-.28,.114),glow=glint(p,x,y,-.13,.88,'#ffa43e',.94);
    return {bulb,glow};
  });
  const sugar=group(p);
  box(sugar,marble,0,.167,0,.327,.326,.325,.025);
  drum(sugar,b.edge,0,0,0,.331,.047);
  pipe(sugar,b.metal,[[0,0,0],[.51,0,0],[1.21,-.28,0],[2.3,-.22,0]],.035);
  const cold=place(p,new T.PointLight('#5dbeff',0,5),.23,1.21,.92);
  contact(p,0,.005,0,2,1.7);
  const v1=new T.Vector3(),v2=new T.Vector3();
  return take(a,(a,id,u,mm,t)=>{
    mote(t);
    const awake=id==='face'?s(.03,.58,u):id==='return'?1-s(.41,.96,u):1;
    const sweet=id==='sweet'||id==='sugar',late=id==='late',alone=id==='alone';
    const lift=id==='lifted'||id==='owned'||id==='theft';
    const roll=id==='flip'?Math.PI*s(.06,.87,u):0;
    const tilt=lift?.29*Math.sin(u*6.28):.059*Math.sin(3.3*t);
    bar.rotation.z=tilt;
    doll.position.y=.057+.046*Math.cos(4*t)+.18*Number(lift)*s(.1,.63,u);
    doll.rotation.y=.14*Math.sin(2*t);
    face.rotation.set(late?.39:alone?-.28:.082*Math.sin(t*3),sweet?.34:.2*Math.cos(t*2.6),.12*Math.sin(t*2.1));
    tag.rotation.z=.18*Math.sin(6*t);
    spot.intensity=late?6:alone?39:27;spot.angle=alone?.29:.55;
    cold.intensity=late?4.8:0;
    a.key.intensity=late||alone?.66:3.46;
    sugar.visible=sweet;
    sugar.position.set(1.56-.99*s(.07,.52,u),.59+1.19*s(.09,.82,u),.65);
    for(const {d,eye,arm,elbow,wrist,hook,leg,curtain,wire} of arms){
      curtain.position.x=d*(id==='face'?.71+1.21*s(-.11,.61,u):id==='return'?1.92-1.13*s(.74,1,u):1.92);
      eye.scale.y=.066+.934*awake*(late?.29:1)*(1-.88*Math.pow(Math.max(0,Math.cos(t*3.02)),70));
      const reach=lift?s(d>0?.06:.34,d>0?.67:.91,u):alone?.72:.12;
      arm.rotation.z=d*(.26+reach+.086*Math.sin(t*3+d)+tilt*d);
      elbow.rotation.z=d*(.17+reach*.44);leg.rotation.x=d*.19*Math.sin(3*t);
      wire(wrist.getWorldPosition(v1),hook.getWorldPosition(v2));
    }
    lamps.forEach(({bulb,glow},j)=>{
      const on=id==='draw'?j===2:id==='sugar'?u>.14*j:!late&&!alone;
      bulb.material=on?b.hot:dark;glow.visible=on;
      glow.scale.setScalar(.72+.22*Math.sin(7*t+j));
    });
    const close=['face','accusation','blink','return'].includes(id);
    let y=close?2.31:1.73,h=close?2.96-.39*u:6.49-1.46*u;
    if(id==='claim'){y=1.49;h=2.94-.86*u;}
    if(id==='draw'){y=2.39;h=5.02-.58*u;}
    if(sweet||late){y=2.11;h=4.37-.88*u;}
    if(id==='flip')h=6.58+.76*Math.sin(Math.PI*u);
    if(close)y=2.43;
    if(id==='draw'){y=2.16;h=6.36-.45*u;}
    if(id==='owned'){y=1.55+1.44*u;h=7.4-.74*u;}
    if(id==='alone')h=4.29+3.14*u;
    const angle=id==='alone'?Math.PI*(1-s(0,.48,u)):roll;
    a.look([sweet?.16:0,y,close?.39:.11],h,mm,-.28+.48*u,.1-.17*u,angle,22);
  });
}

export function works(b:Bench){
  const {a,p,dark,mote}=booth(b);
  box(p,dark,0,1.94,-.86,3.58,3.75,.25,.091);
  const wheel=group(p,0,1.88,-.45);
  for(const r of [.38,1.15,1.37])ring(wheel,b.metal,0,0,0,r,.066);
  for(let j=0;j<60;j++){
    const spoke=group(wheel);spoke.rotation.z=tau*j/60;
    box(spoke,j%5?b.metal:b.edge,1.435,0,0,.153,.062,.11,.009);
    if(j%5===0)box(spoke,b.edge,.76,0,0,.76,.083,.067,.02);
  }
  bake(wheel);
  const meter=group(p,0,1.81,.042);
  drum(meter,b.paper,0,0,0,.896,.088).rotation.x=Math.PI/2;
  card(meter,sign(b,'20%','#ffefcc','#7a261c','900 Wide'),0,.32,.052,1.1,.37);
  const needle=group(meter,0,-.27,.14);
  box(needle,b.red,0,.228,0,.062,.516,.055,.018);
  ball(needle,b.metal,0,0,.047,.091);
  const levers=['WARMTH','STATUS','APPROVAL'].map((text,j)=>{
    const rail=group(p,0,2.73-.837*j,.16);
    box(rail,b.iron,0,0,0,2.94,.773,.22,.067);
    card(rail,sign(b,text,'#31221a','#ffdc91','900 Wide',true),-.47,0,.12,1.79,.514);
    const lever=group(rail,.98,0,.16);
    drum(lever,b.metal,0,0,0,.21,.237).rotation.x=Math.PI/2;
    box(lever,b.edge,0,.21,.162,.066,.465,.073);
    ball(lever,b.red,0,.44,.16,.128);
    return lever;
  });
  const rod=group(p,0,1.87,.27);
  box(rod,b.metal,0,1.77,0,.17,3.62,.083,.032);
  ball(rod,b.red,0,0,.047,.178);
  return take(a,(a,id,u,mm,t)=>{
    mote(t);wheel.rotation.z=t*.71;
    meter.visible=id==='meter';needle.rotation.z=1.2-.69*s(.06,.62,u);
    rod.visible=['drive','above','dial'].includes(id);
    rod.position.set(.76*Math.cos(t*3.5),1.87+.76*Math.sin(t*3.5),.26);
    levers.forEach((o,j)=>{
      o.parent!.visible=id==='lever'||id==='fulcrum';
      o.rotation.z=-.54+2.45*s(.25*j,.25*j+.31,u);
    });
    const lever=id==='lever'||id==='fulcrum';
    const wide=['above','drive'].includes(id);
    a.look([0,id==='above'?1.76+1.1*u:lever?1.68:1.88,id==='meter'?0:.17],
      lever?(id==='lever'?8.82-1.02*u:7.33+.82*u):wide?7.84-1.44*u:4.89-.83*u,mm,
      .31-.63*u,id==='above'?-.102:.114-.21*u,.035,24);
  });
}
