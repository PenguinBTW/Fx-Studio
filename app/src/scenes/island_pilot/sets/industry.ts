// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,T,type Node,type Stock,bake,ball,basic,box,canvas,card,contact,cut,dice,drum,glint,group,knock,
  mesh,mix,pipe,place,print,ring,s,sign,speckle,tau,turn} from '../../viopls_reel/stage';
import {studio,sea} from './model';
import countries from '../../borders_pilot/assets/map.json';

function warehouse(p:Node,white:Stock,glass:Stock,orange:Stock) {
  const factory=group(p,-.32,.113,-1.14);
  for(let j=0;j<4;j++){
    const x=j*.747;
    box(factory,white,x,.385,0,.744,.77,1.64);
    box(factory,glass,x,.676,.826,.631,.124,.037);
    box(factory,orange,x,.843,0,.814,.076,1.67,.021).rotation.z=-.25;
    box(factory,white,x-.312,.853,0,.043,.224,1.579);
    for(let k=-1;k<=1;k++)box(factory,glass,x+.202*k,.285,.822,.161,.392,.025);
  }
  for(const x of [2.95,3.55]){
    drum(factory,white,x,.734,0,.196,1.48,.145);
    for(const y of [1.11,1.32,1.44])drum(factory,orange,x,y,0,.171,.079);
  }
  bake(factory);return factory;
}

function launch(b:Bench,p:Node,white:Stock,navy:Stock,orange:Stock) {
  const pad=group(p,-2.53,.164,-.72),tower=group(pad,-.742,0,0),arm=group(tower,0,2.44,0);
  const rocket=group(pad),hull=group(rocket),fire=group(rocket);
  drum(pad,navy,0,.177,0,.728,.357);
  ring(pad,orange,0,.361,0,.622,.03).rotation.x=Math.PI/2;
  for(const side of [-1,1]){
    for(const z of [-.22,.22])box(tower,orange,side*.212,1.489,z,.084,2.98,.082);
    for(let j=0;j<6;j++){
      const y=j*.476+.26;
      box(tower,orange,0,y,side*.21,.062,.648,.051).rotation.z=side*.757;
      box(tower,orange,side*.217,y,0,.043,.656,.054).rotation.x=side*.759;
      box(tower,white,0,y-.224,0,.518,.07,.569);
    }
    box(arm,navy,.466,0,side*.321,1.11,.091,.072);
    box(arm,orange,.53,0,side*.321,.1,.187,.104);
  }
  const cone=turn(hull,white,[[0,.11],[.231,.11],[.246,.149],[.246,2.81],
    [.241,2.96],[.201,3.12],[.117,3.297],[.029,3.422],[0,3.431]]);
  for(const [y,h] of [[.21,.14],[1.92,.188],[2.74,.032],[2.79,.012]])drum(hull,navy,0,y,0,.249,h);
  drum(hull,orange,0,2.51,0,.247,.087);
  drum(hull,b.iron,0,.06,0,.209,.163,.147);
  for(let j=0;j<4;j++) {
    const fins=group(hull);fins.rotation.y=tau*j/4;
    cut(fins,navy,'M .224 .948 L .39 .276 L .39 .071 L .236 .163 Z',.035,.009);
  }
  const text=card(hull,sign(b,'ORBIT','#fff4df','#132e4b','900 Wide'),0,1.234,.251,.78,.187);
  text.rotation.z=Math.PI/2;
  bake(hull);
  const flame=basic('#ff8a1a',3.46);
  turn(fire,flame,[[0,-2.08],[.081,-1.09],[.21,-.45],[.16,0],[0,0]]);
  glint(fire,0,-.31,.213,2.24,'#ff8d27',1.8);
  const rand=dice(518),smoke=Array.from({length:88},(_,i)=>{
    const o=mesh(pad,new T.IcosahedronGeometry(1,2),white);
    return {o,size:.172+rand()*.413,x:rand()-.5,z:rand()-.5,t0:15.27+i*.013};
  });
  return (t:number)=>{
    arm.position.x=-.83*s(13.53,15.34,t);
    rocket.position.y=.42+6.42*Math.pow(s(15.48,18.26,t),1.49);
    rocket.visible=t<19;
    const heat=s(15.24,15.95,t);
    fire.visible=heat>.01;fire.scale.y=heat*(.95+.09*Math.sin(t*66));
    for(const {o,size,x,z,t0} of smoke){
      const dt=t-t0;
      o.visible=dt>=0 && dt<2.53;
      o.scale.setScalar(size*s(0,.34,dt)*(1-s(.95,2.53,dt)));
      o.position.set(x*(1+3*dt),.25+dt*.39,z*(1+1.58*dt));
    }
    tower.scale.y=.001+.999*s(8,10.65,t);
  };
}

function cargo(p:Node,m:Stock,trim:Stock) {
  const unit=group(p);
  box(unit,m,0,0,0,.851,.375,.383,.014);
  for(let j=-5;j<=5;j++)box(unit,m,.072*j,0,.194,.024,.311,.02);
  for(const d of [-1,1]){
    box(unit,trim,.43*d,0,0,.012,.023,.339);
    box(unit,trim,.434*d,0,.033,.01,.326,.021);
  }
  bake(unit);
  return unit;
}

export function port(b:Bench) {
  const {a,p,white,orange,navy,cyan,glass}=studio(b);
  sea(b,p,navy,false);
  const dock=group(p),rise=launch(b,dock,white,navy,orange);
  box(dock,white,0,.055,-.37,8.247,.163,4.55,.047);
  box(dock,navy,.279,.16,.923,6.82,.061,1.83,.018);
  for(let j=-20;j<=20;j++)box(dock,j%2?white:navy,j*.196,.083,1.92,.181,.159,.051);
  const plant=warehouse(dock,white,glass,orange),crane=group(dock,2.05,.186,1.35);
  for(const d of [-1,1]){
    box(crane,orange,d*.79,1.276,0,.11,2.56,.15);
    box(crane,white,d*.79,2.15,0,.14,.331,.171);
    box(crane,orange,d*.79,1.23,.244,.069,2.53,.093).rotation.x=-.19;
    box(crane,orange,0,2.56+d*.191,0,3.94,.092,.114);
  }
  for(let j=0;j<14;j++)box(crane,orange,(j-6.5)*.267,2.56,0,.048,.467,.068).rotation.z=j%2?.61:-.61;
  box(crane,glass,.815,2.29,0,.42,.51,.32,.027);
  const hoist=group(crane,0,0,.08);
  box(hoist,navy,0,2.49,0,.944,.221,.345,.028);
  const spreader=group(hoist);
  box(spreader,navy,0,0,0,.97,.091,.39);
  for(const d of [-1,1])drum(hoist,navy,d*.32,0,0,.014,1);
  const ship=group(p,0,.018,2.61);
  box(ship,navy,0,.088,0,2.63,.255,.64,.121);
  box(ship,white,-.94,.37,0,.49,.461,.525,.035);
  box(ship,glass,-.94,.47,0,.509,.095,.556,.013);
  for(let j=0;j<4;j++)box(ship,j%2?orange:cyan,-.45+.417*j,.332,0,.389,.27,.536,.018);
  const stacks:T.Group[]=[];
  const master=[cargo(dock,white,navy),cargo(dock,orange,white)];
  for(const proto of master)proto.visible=false;
  for(let col=0;col<7;col++)for(let row=0;row<3;row++)for(let j=0;j<3;j++){
    if(col===4||col===6)continue;
    const unit=master[col===5?1:0].clone();
    unit.visible=true;dock.add(unit);
    unit.position.set((col-3)*.91+.23,0,.47+row*.48);
    stacks.push(unit);
  }
  a.play=(t,i,u)=>{
    rise(t);
    dock.position.y=.026;
    dock.scale.y=.34+.66*s(6.79,8.25,t);
    plant.scale.y=.001+.999*s(7.78,9.83,t);
    crane.scale.y=.001+.999*s(8.54,10.14,t);
    ship.position.x=-3.72+6.99*s(7.03,14.66,t)-6.84*s(19.48,28,t);
    const lift=.824*s(24.83,26.73,t);
    stacks.forEach((o,k)=>{
      const at=19.57+.27*Math.floor(k/9)+.086*(k%9);
      const up=s(at,at+.54,t);
      o.visible=up>.001;
      o.scale.y=up;
      o.position.y=.191+.375*(k%3)+.1875*up+(k===stacks.length-1?lift:0);
    });
    spreader.position.y=1.1755+lift+.84*(1-s(23.12,24.81,t));
    for(const o of hoist.children.slice(2)){
      o.position.y=(2.42+spreader.position.y)*.5;o.scale.y=2.42-spreader.position.y;
    }
    if(i===2)a.look([.25-1.26*u,1.51+.33*u,-.1],6.62-1.02*u,42,.62-.98*u,.84-.43*u,.04,18);
    if(i===3)a.look([-1.28-1.21*u,1.99+.52*u,-.51],5.28-1.18*u,68,-.35+.64*u,.25-.28*u,.014,28);
    if(i===4)a.look([-2.53,2.27+3.14*u,-.72],5.22+.94*u,34,.36-.22*u,.01-.33*u,-.093,14);
    if(i===6)a.look([-.19+1.07*u,.97,.18+.73*u],5.32-1.29*u,44,.51-.33*u,1.05-.51*u,-.032,18);
    if(i===7)a.look([1.54+.53*u,1.01+.87*u,1.3],3.07-.53*u,78,.38-.611*u,.32-.31*u,0,23);
    a.flare=.38*s(16.71,17.25,t)*(1-s(17.3,17.96,t));
  };
  return a;
}

export function orbit(b:Bench) {
  const {a,p,white,navy,orange,glass}=studio(b);
  const c=canvas(2048,1024);c.fillStyle='#124363';c.fillRect(0,0,2048,1024);
  for(const {ring:points} of countries){
    c.beginPath();points.forEach(([x,y])=>c.lineTo(1024+x*2048/360,512-y*1024/180));
    c.fillStyle='#73cfca';c.fill();c.strokeStyle='#d3f9dd';c.lineWidth=1;c.stroke();
  }
  speckle(c,27);
  const globe=mesh(p,new T.SphereGeometry(5.73,160,96),b.label(c),0,-2.47,-2.74);
  const sat=group(p,0,2.67,2.32);
  box(sat,orange,0,0,0,1.18,1.02,1.36,.062);
  for(let j=-2;j<=2;j++)box(sat,white,0,.183*j,.696,1.113,.042,.06);
  const lens=group(sat,0,0,.763);
  drum(lens,white,0,0,0,.391,.282).rotation.x=Math.PI/2;
  drum(lens,navy,0,0,.178,.313,.167).rotation.x=Math.PI/2;
  ball(lens,glass,0,0,.26,.222,.222,.1);
  const wings=[-1,1].map(d=>{
    const arm=group(sat,d*.67,0,0);
    box(arm,white,d*1.16,0,0,2.48,.097,.162);
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      box(arm,navy,d*(.42+.355*i),(j-1.5)*.263,.07,.327,.246,.075);
      box(arm,b.edge,d*(.42+.355*i),(j-1.5)*.263,.112,.008,.246,.014);
    }
    bake(arm);return {arm,d};
  });
  a.play=(t,i,u)=>{
    globe.rotation.y=-1.05-.47*u;
    sat.rotation.z=-.43+.68*u;
    for(const {arm,d} of wings)arm.rotation.y=1.17*d*(1-s(17.29,18.4,t));
    a.look([0,2.59,2.36],4.81-2.24*u,60,-.47+.82*u,.23+.26*u,0,29);
  };
  return a;
}

export function papers(b:Bench){
  const {a,p,navy,white,orange}=studio(b);
  const c=canvas(960,1296);
  c.fillStyle='#13364f';c.fillRect(0,0,960,1296);c.strokeStyle='#ffcb6f';c.fillStyle='#ffcb6f';
  for(const k of [35,46]){c.lineWidth=2;c.strokeRect(k,k,960-2*k,1296-2*k);}
  print(c,'REPUBLIC OF ONE',480,225,747,76,'#ffdd96','900 Wide',5);
  print(c,'PASSPORT',480,1057,734,115,'#ffdd96','900 Wide',7);
  c.beginPath();c.arc(480,614,237,0,tau);c.lineWidth=7;c.stroke();
  c.beginPath();c.arc(461,545,109,0,tau);c.fill();
  for(const y of [582,638,694]) {
    c.beginPath();c.moveTo(272,y+62);c.lineTo(508,y-30);c.lineTo(601,y+17);c.lineTo(684,y-14);
    c.strokeStyle='#13364f';c.lineWidth=37;c.stroke();c.strokeStyle='#ffcc78';c.lineWidth=11;c.stroke();
  }
  speckle(c,48);
  const env=group(p,0,-.77,0);
  box(env,white,0,0,0,6.79,.099,4.38,.049);
  for(const d of [-1,1]) {
    for(let j=-12;j<=12;j++)box(env,j%2?orange:navy,j*.256,.058,d*2.035,.134,.021,.221).rotation.y=.4;
    pipe(env,navy,[[d*3.34,.054,-1.96],[d*1.65,.054,-.75],[d*.013,.054,.34]],.012);
  }
  const book=group(p);
  box(book,navy,0,0,0,2.8,.24,3.78,.083);
  box(book,white,.029,0,0,2.791,.137,3.69,.056);
  card(book,b.label(c),0,.121,0,2.746,3.731,true);
  const mark=card(book,sign(b,'DENIED','#cf2917','#fff6d9','900 Wide',true),0,.124,.179,2.49,.754,true);
  mark.rotateZ(.27);
  const press=group(p);
  box(press,b.red,0,0,0,2.58,.335,.831,.07);
  box(press,navy,0,.286,0,2.63,.38,.889,.144);
  drum(press,navy,0,.674,0,.44,.54,.31);
  ball(press,orange,0,1.189,0,.71,.69,.698);
  a.play=(t,i,u)=>{
    const slide=s(40.24,41.99,t),hit=43.485;
    env.position.x=-.052-5.44*(1-s(40.13,41.12,t));
    env.rotation.y=-.19;
    book.position.set(5.41*(1-slide),-.571+.64*(1-slide),.11);
    book.rotation.y=-.521+.69*slide;
    mark.visible=t>=hit;
    press.visible=i===12;
    press.position.set(.03+5.2*s(hit+.07,44.28,t),-.28+3.54*(1-s(43.24,hit,t))+2.65*s(hit+.05,44.24,t),.286);
    press.rotation.y=.439;
    if(i===11)a.look([0,-.49,.47],5.84-.54*u,55,-.18+.21*u,.89+.52*u,.041,19);
    else a.look([0,-.551,.074],3.91+.38*u+.121*knock(t,hit),84,.11-.16*u,1.27+.17*u,-.017,24);
  };
  return a;
}
