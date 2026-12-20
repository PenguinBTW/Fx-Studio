// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,T,bake,ball,basic,box,canvas,card,cut,dice,drum,glint,group,knock,mix,pipe,place,print,ring,s,sign,speckle,tau,turn} from '../../viopls_reel/stage';
import {eject,laboratory,optic,profile} from './glass';

function clamp(b:Bench,p:T.Object3D){
  const metal=b.mat('#9baeb3',.26,.84);
  for(const d of [-1,1]){
    const g=group(p,-.89,d*.963,-.03);
    box(g,metal,0,d*.706,0,.239,1.43,.38,.037);
    box(g,b.ink,0,-d*.041,0,.33,.12,.44,.034);
    for(let j=0;j<7;j++)box(g,metal,(j-3)*.043,-d*.102,0,.02,.033,.36);
    for(let j=0;j<3;j++)drum(g,b.iron,0,d*(.19+j*.092),0,.247,.047);
  }
}

export function impact(b:Bench,gloves=false){
  const {a,p,steel,dark}=laboratory(b);
  const drop=group(p),glass=optic(drop);
  clamp(b,drop);
  const slug=group(p),jacket=b.mat('#f39746',.31,.67),lip=b.mat('#f4c087',.23,.78);
  const round=turn(slug,jacket,[[0,-1.12],[.281,-1.12],[.322,-1.073],[.322,-.49],[.305,-.34],
    [.273,-.22],[.214,-.118],[.138,-.042],[.061,-.009],[0,0]]);
  round.rotation.z=-Math.PI/2;
  for(const x of [-1.065,-.96,-.924,-.545]){
    drum(slug,lip,x,0,0,.324,.016).rotation.z=Math.PI/2;
  }
  for(let j=0;j<20;j++) {
    const q=group(slug,-.36,0,0);q.rotation.x=j*tau/20;
    box(q,lip,0,.313,0,.27,.013,.01).rotation.z=-.24;
  }
  const chips=eject(p,true),ash=eject(p);
  const spark=glint(p,-1.79,0,.27,1.6,'#ffa55c',2.15);
  const pliers=group(p,3.23,.62,.085);
  const rubber=gloves?b.mat('#377fa3',.57):dark;
  const jaws=[-1,1].map(d=>{
    const g=group(pliers);
    if(gloves){
      const finger=group(g,-.68,0,-.086);
      ball(finger,rubber,.12,.276,0,.52,.254,.259);
      ball(finger,rubber,.82,.336,0,.62,.292,.27);
      ball(finger,rubber,1.58,.42,0,.57,.34,.28);
      for(let j=0;j<3;j++){
        const fold=ring(finger,rubber,.451+j*.047,.299,0,.248,.018);
        fold.rotation.y=Math.PI/2;
      }
      g.scale.y=d;
      return {g,d};
    }
    const blade=cut(g,steel,'M -1.04 0 L -.65 .016 Q -.42 .31 -.22 .1 L .05 -.14 L .24 .05 L .03 .31 Q -.36 .46 -.81 .229 L -1.04 .043 Z',.13,.017);
    blade.position.z=d===1?.014:-.148;
    const h=group(g,0,0,d*.055);
    pipe(h,steel,[[0,.044,0],[.54,.25,0],[1.1,.39,0],[2,.47,0]],.116);
    pipe(h,b.red,[[.68,.295,0],[1.1,.39,0],[2.4,.59,0]],.148);
    for(let j=0;j<7;j++)box(g,dark,-.979+j*.048,.019,.074*d,.023,.041,.13);
    g.scale.y=d;
    return {g,d};
  });
  if(!gloves){
    drum(pliers,dark,0,0,.06,.213,.35).rotation.x=Math.PI/2;
    ring(pliers,steel,0,0,.24,.141,.033);
    box(pliers,steel,0,0,.241,.17,.029,.018).rotation.z=.67;
  }
  const pin=place(p,new T.PointLight('#ffa361',0,3),-1.96,.16,.43);
  a.play=(t,i,u)=>{
    const hit=s(4.15,4.41,t)*.36+s(4.4,5.69,t)*.64;
    slug.position.x=-1.782-(1-s(-.81,4.18,t))*1.73-.071*s(5.29,6.48,t);
    slug.scale.set(1-.9*hit,1+.78*hit,1+.8*hit);
    slug.rotation.x=t*1.6;slug.position.y=-3.2*s(5.7,7.38,t);
    slug.rotation.z=.62*s(5.73,7.38,t);
    spark.visible=t>=4.16 && t<=4.81;
    spark.material.opacity=1-s(4.16,4.81,t);pin.intensity=t<4.16?0:1.36*(1-s(4.16,4.84,t));
    chips(t);ash(t);
    glass.params.fracture.value=2.63-(t-10.86)*4.42/1.7;
    glass.params.clock.value=t;
    glass.o.visible=t<12.67;
    drop.position.x=.047*knock(t,4.16,6);
    pliers.position.x=3.23+3.6*(1-s(7,9.22,t))+.7*s(11.41,13.2,t);
    for(const {g,d} of jaws){
      const close=s(10,10.86,t);
      if(gloves){
        pliers.position.y=.687;
        g.position.y=d*(.031+.38*(1-close)+.94*s(10.88,11.54,t));
        g.rotation.z=d*.025;
      }else g.rotation.z=-d*(.36-.31*close);
    }
    a.flare=.38*s(12.21,12.56,t)*(1-s(12.56,12.88,t));
    if(i===0)a.look([-.71+.55*u,.02,0],4.65-1.16*u,55,-.33+.49*u,.12-.18*u,-.06+.087*u,24);
    if(i===1)a.look([-1.78+.08*u,.018,0],1.71+.51*u,105,-.18+.25*u,.076+.14*u,.039,33);
    if(i===2)a.look([.87+1.48*s(7,9.67,t),.39+.23*u,0],1.86-1.09*u,75,.16-.32*u,-.14+.21*u,-.08,21);
    if(i===3)a.look([.56-.61*s(11.54,12.69,t),.11,0],2.8+1.41*u,52,-.155+.28*u,.1-.17*u,-.045*u,19);
  };
  return a;
}

function negative(b:Bench,index:number){
  const c=canvas(1600,900),rng=dice(29+index);
  c.fillStyle='#131916';c.fillRect(0,0,1600,900);
  for(let j=0;j<16;j++)for(const y of [19,819]){
    c.fillStyle='#ebefdc';c.beginPath();c.roundRect(19+j*100,y,62,62,10);c.fill();
  }
  c.save();c.beginPath();c.rect(28,119,1544,645);c.clip();
  const sky=c.createLinearGradient(0,119,0,768);
  sky.addColorStop(0,'#b9dfeb');sky.addColorStop(.49,'#477496');sky.addColorStop(1,'#c0d9d0');
  c.fillStyle=sky;c.fillRect(0,90,1600,706);
  for(let j=0;j<34;j++){
    c.fillStyle=`rgba(0,25,46,${rng()*.18})`;c.fillRect(rng()*1600,90,47*rng(),720);
  }
  // Print a different exposure on each piece of film, including the debris field.
  const edge=[1,1,1,1,.81,.45,.22][index];
  const path=new Path2D();
  const px=(u:number)=>298+1111*u;
  for(const side of [-1,1])for(let j=0;j<=200;j++){
    const u=edge*(side===1?j:200-j)/200,{y,r}=profile(u);
    path.lineTo(px(u),409-249*(y+side*r));
  }
  path.closePath();
  const lens=c.createLinearGradient(0,193,0,634);
  for(const [step,col] of [[0,'#faffff'],[.18,'#488099'],[.24,'#fffdeb'],[.33,'#8bcada'],
    [.53,'#326379'],[.66,'#215375'],[.79,'#d4faff'],[.91,'#457291'],[1,'#edfeff']] as const)lens.addColorStop(step,col);
  c.fillStyle=lens;c.fill(path);c.strokeStyle='#fffdeb';c.lineWidth=8;c.stroke(path);
  c.save();c.clip(path);
  for(let j=0;j<5;j++){
    c.beginPath();c.ellipse(508,409,172+j*8,179+j*7,-.2,1.33,4.37);
    c.strokeStyle=j===2?'#ffffff':'#153c5d77';c.lineWidth=4;c.stroke();
  }
  c.restore();
  if(index<3){
    const x=[172,293,281][index];
    c.fillStyle='#b5693c';c.strokeStyle='#ffecbb';c.lineWidth=5;
    c.beginPath();c.roundRect(x-(index===2?46:220),index===2?292:336,index===2?46:220,index===2?216:134,40);c.fill();c.stroke();
  }
  if(index>3)for(let j=0;j<2600;j++){
    const u=edge+rng()*(1-edge),{y,r}=profile(u);
    const spread=(u-edge)*732;
    c.fillStyle=j%3?'#f3ffffbf':'#9fcace';
    c.fillRect(px(u)+(rng()-.5)*spread,409-249*y+(rng()-.5)*(r*450+spread),2+9*rng(),3+6*rng());
  }
  if(index===3){
    c.lineWidth=12;c.strokeStyle='#dc401d';c.beginPath();
    c.ellipse(1354,254,122,79,-.32,.02,6.48);c.stroke();
    c.beginPath();c.moveTo(1296,322);c.quadraticCurveTo(1277,348,1304,369);c.stroke();
    print(c,'TAIL',1347,423,182,78,'#7b2214','900 Wide',4);
  }
  c.restore();
  print(c,'PRINCE RUPERT',334,701,540,61,'#122532','900 Wide',2);
  print(c,`FRAME 0${index+1}`,1368,701,287,51,'#17323b','900 Wide',3);
  speckle(c,48);return b.label(c);
}

export function gate(b:Bench) {
  const {a,p,dark,steel}=laboratory(b);
  const stock=group(p);
  for(let j=0;j<7;j++){
    const g=group(stock,(j-3)*6.1,0,0);
    card(g,negative(b,j),0,0,0,6.086,3.42);
    for(const d of [-1,1])box(g,steel,0,d*1.734,-.52,6.1,.067,.09);
  }
  for(const d of [-1,1]) {
    box(p,dark,0,d*2.16,-.218,29,.66,.37,.069);
    for(let j=-4;j<=4;j++)drum(p,steel,j*1.33,d*2.06,.05,.124,.28).rotation.x=Math.PI/2;
  }
  a.play=(t,i,u)=>{
    stock.position.x=12.2-27.84*s(15.04,20.58,t)+15.64*s(20.86,23.85,t);
    stock.rotation.z=-.11+.16*s(15,26.54,t);
    if(i===4)a.look([0,0,0],5.66-1.01*u,42,-.47+.34*u,.11,-.04,17);
    if(i===5)a.look([-.14,.12,.2],4.12-.48*u,66,.09+.17*u,.16,.016,18);
    if(i===6)a.look([.13+1.83*u,.11+.24*u,.02],3.78-2.03*u,90,.17-.31*u,.076,0,24);
  };
  return a;
}

export function optical(b:Bench) {
  const {a,p,steel,dark}=laboratory(b),g=group(p),glass=optic(g);
  clamp(b,g);
  const disc=group(p,-.29,0,-1.1);
  for(const [r,w] of [[2.8,.14],[2.67,.035],[2.94,.032]])ring(disc,steel,0,0,0,r,w);
  for(let j=0;j<64;j++){
    const k=group(disc);k.rotation.z=j*tau/64;
    box(k,j%4?b.ink:b.paper,2.81,0,.139,j%4?.078:.17,.021,.029);
  }
  bake(disc);
  const tether=group(g,2.589,.653,0),button=group(tether,0,-.66,0);
  ring(tether,steel,0,0,0,.077,.019);
  pipe(tether,steel,[[0,-.069,0],[.051,-.154,0],[0,-.26,0]],.014);
  box(button,dark,0,0,0,.94,.924,.34,.107);
  box(button,b.metal,0,0,.138,.876,.862,.112,.075);
  drum(button,steel,0,0,.202,.37,.19).rotation.x=Math.PI/2;
  drum(button,b.red,0,0,.338,.305,.176).rotation.x=Math.PI/2;
  ring(button,b.red,0,0,.415,.287,.023);
  card(button,sign(b,'STOP','#dd2914','#fffbe2','900 Wide'),0,0,.429,.449,.152);
  a.play=(t,i,u)=>{
    disc.rotation.z=t*.49;
    glass.params.clock.value=t;
    glass.params.polar.value=.85*s(26.92,28.46,t)*(1-s(31.8,34.6,t));
    g.rotation.z=.051*Math.sin(t*1.21);
    const size=s(36.02,36.99,t);
    tether.visible=size>0 && t<40.57;
    tether.scale.setScalar(.001+size);
    tether.position.y=.659-5.7*s(39.54,40.61,t);
    tether.rotation.z=.31*Math.sin(5.6*t)*(1-.78*s(37,39.4,t));
    if(i===7)a.look([1.23-1.67*u,.33-.32*u,0],1.56+1.27*u,65,-.19+.39*u,.14,-.074,23);
    if(i===8)a.look([-.48+.84*u,.046,0],3.82-.62*u,48,.49-.57*u,.1-.24*u,-.051,23);
    if(i===9)a.look([1.49+1.04*s(35.3,37.53,t),.032,.16],2.36-.57*u,84,.21-.32*u,.19-.12*u,.057,23);
    if(i===10)a.look([1.25-1.06*s(39.42,41.52,t),.18-.24*u,0],3.08+.43*u,50,-.21+.48*u,.081,.06-.12*u,24);
  };
  return a;
}
