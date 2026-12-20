// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,Set,T,bake,ball,box,canvas,card,dice,drum,dust,group,pipe,place,print,ring,s,sign,speckle,tau,type Node,type XYZ} from '../viopls_reel/stage';
import {take} from '../viopls_reel/portrait';
import {council} from '../borders_pilot/sets/table';
import {relief} from '../borders_pilot/sets/valley';
import countries from '../borders_pilot/assets/map.json';

export function chamber(b:Bench){
  return take(council(b),(a,id,u,mm)=>{
    a.key.intensity=id==='seats'?2.28:1.19;
    if(id==='date'||id==='seal'){
      const t=id==='date'?17.59+1.73*u:17.44+3.56*u;
      a.play(t,4,u);
      a.look([0,.43+1.48*(1-s(17.38,18.11,t)),0],id==='date'?6.79-1.28*u:5.89+1.93*u,
        mm,-.27+.36*u,1.09+.31*u,-.082+.1*u,16);
    }else{
      a.play(.14+2.96*u,0,u);
      // Keep the lens on the table side of the chair backs and below the pendant.
      if(id==='seats'){
        a.look([-.43+.85*u,.47,-4.48],4.54+.47*u,mm,.24-.41*u,.21-.14*u,.019,19);
      }
      else a.look([-.38+.64*u,.06,-1.42+.88*u],3.33-.78*u,mm,.23-.32*u,.55+.42*u,.025,17);
    }
  });
}

export function valley(b:Bench){
  return take(relief(b),(a,id,u,mm)=>{
    if(id==='valley'){
      a.play(3.8+3.6*u,1,u);
      a.look([-.61+.72*u,1.43-.68*u,-1.85+2*u],5.84+2.56*u,mm,-.45+.57*u,.21+.47*u,0,18);
    }else{
      const move=id==='contest',t=move?11.5+5.64*u:8.3+2.4*u;
      a.play(t,move?3:2,u);
      const c=s(12.84,16.32,t);
      a.look([move?-.88+1.85*c:-1.22+.27*u,.19,1.81],move?10.03+1.52*Math.sin(u*3.14):9.52-.66*u,
        mm,.07-.16*u,.77+.45*u,0,12);
    }
  });
}

const ink='#203638',red='#942812',green='#146043',cream='#f6e7c1';
const folios:Record<string,[string,string,string[]]>={
  spain:['SPAIN','CATALONIA',['Spain']],china:['CHINA','TAIWAN',['China','Taiwan']],
  uk:['UNITED KINGDOM','SCOTLAND',['United Kingdom']],
  africa:['AFRICA','BORDERS',['Sudan','S. Sudan','Chad','Ethiopia','Somalia','Somaliland','Kenya','Uganda','Egypt','Libya','Eritrea','Djibouti',
    'Morocco','Algeria','W. Sahara','Tunisia','Mauritania','Mali','Niger','Nigeria','Senegal','Gambia','Guinea','Guinea-Bissau','Sierra Leone',
    'Liberia','C\u00f4te d\'Ivoire','Ghana','Togo','Benin','Burkina Faso','Cameroon','Central African Rep.','Eq. Guinea','Gabon','Congo',
    'Dem. Rep. Congo','Rwanda','Burundi','Tanzania','Zambia','Malawi','Angola','Mozambique','Zimbabwe','Botswana','Namibia','South Africa',
    'Madagascar','Lesotho','eSwatini']],
  south:['SOUTH SUDAN','JULY 2011',['S. Sudan']],north:['SOMALILAND','SINCE 1991',['Somaliland']],
  sudan:['SUDAN','AGREEMENT',['Sudan','S. Sudan']],somalia:['SOMALIA','AGREEMENT',['Somalia','Somaliland']],
  book:['UNITED NATIONS','MEMBER STATES',[]],entry:['APPLICATION','PARENT STATE',[]],
  inside:['SOMALIA','MEMBER STATE',['Somalia','Somaliland']],cover:['','',[]]
};
const pages:Record<string,string>={
  latch:'book',club:'book',bind:'book',final:'cover',rupture:'book',recognise:'entry',cracks:'africa',
  calendar:'south',july:'south',admitted:'south',war:'south',wait:'north',decades:'north',outside:'north',
  sign:'sudan',unsigned:'somalia'
};

function folio(b:Bench,id:string){
  const [head,sub,names]=folios[id],c=canvas(1152,1536),rng=dice(355);
  c.fillStyle=cream;c.fillRect(0,0,1152,1536);
  c.strokeStyle=ink;
  for(const k of [35,46]){c.lineWidth=k===35?6:2;c.strokeRect(k,k,1152-2*k,1536-2*k);}
  if(head)print(c,head,576,187,Math.min(985,head.length*90),163,ink,'900 Pilot',3);
  c.fillStyle=ink;c.fillRect(89,292,974,6);c.fillRect(89,304,974,2);
  c.save();c.beginPath();c.rect(93,357,966,631);c.clip();
  c.fillStyle='#dfd5af';c.fillRect(90,350,980,660);
  for(let k=-20;k<53;k++){
    c.strokeStyle='#77593031';c.lineWidth=2;c.beginPath();c.moveTo(22*k,350);c.lineTo(22*k+520,1000);c.stroke();
  }
  const shapes=countries.filter(m=>!names.length||names.includes(m.name));
  const flat=shapes.flatMap(m=>m.ring);
  const bounds=[0,1].map(j=>[Math.min(...flat.map(v=>v[j])),Math.max(...flat.map(v=>v[j]))]);
  const [[x1,x2],[y1,y2]]=bounds,z=Math.min(892/(x2-x1),569/(y2-y1));
  for(const country of shapes){
    c.beginPath();
    for(const [x,y] of country.ring)c.lineTo(576+(x-(x1+x2)/2)*z,675-(y-(y1+y2)/2)*z);
    c.closePath();
    c.fillStyle=id==='inside'||['spain','uk','china'].includes(id)?ink:names.length===1?red:[ink,'#8e633d','#ac5334','#637768'][Math.floor(rng()*4)];
    c.fill();c.lineWidth=names.length?4:1.8;c.strokeStyle=id==='inside'?ink:cream;c.stroke();
  }
  const places:Record<string,number[]>={spain:[1.6,41.7],uk:[-4.2,56.8],china:[121,23.8]};
  if(places[id]){
    const [x,y]=places[id];
    c.beginPath();c.arc(576+(x-(x1+x2)/2)*z,675-(y-(y1+y2)/2)*z,34,0,tau);
    c.strokeStyle=cream;c.lineWidth=9;c.stroke();c.fillStyle=red;c.fill();
  }
  c.restore();
  if(sub)print(c,sub,576,1084,Math.min(845,sub.length*60),99,ink,'900 Wide',4);
  if(['entry','sudan','somalia'].includes(id)){
    c.fillStyle=ink;c.fillRect(133,1336,884,5);
    print(c,'SIGNATURE',576,1399,358,54,ink,'900 Wide',4);
  }else{
    for(let j=0;j<11;j++){
      c.fillStyle=j%3?'#55412d87':'#754728cf';
      c.fillRect(127,1195+j*22,702+rng()*198,5);
    }
  }
  speckle(c,43);return b.label(c);
}

function padlock(b:Bench,p:Node){
  const lock=group(p),shackle=group(lock);
  const points:XYZ[]=[[-.43,-.04,0],[-.43,.51,0]];
  for(let j=0;j<=20;j++)points.push([-.43*Math.cos(j*Math.PI/20),.67+.43*Math.sin(j*Math.PI/20),0]);
  points.push([.43,.41,0],[.43,-.04,0]);
  pipe(shackle,b.edge,points,.091,90);
  box(lock,b.metal,0,-.22,0,1.49,1.15,.46,.119);
  box(lock,b.iron,0,-.22,.228,1.23,.936,.043,.062);
  for(const d of [-1,1])for(const j of [-1,1])ball(lock,b.edge,.53*d,-.22+j*.371,.259,.038);
  ring(lock,b.edge,0,-.156,.281,.267,.033);
  drum(lock,b.metal,0,-.156,.262,.239,.036).rotation.x=Math.PI/2;
  ball(lock,b.ink,0,-.138,.289,.114,.114,.024);
  box(lock,b.ink,0,-.323,.3,.097,.271,.018);
  return {lock,shackle};
}

function autograph(b:Bench,p:Node){
  const pen=group(p);
  drum(pen,b.edge,0,.144,0,.004,.288,.085);
  drum(pen,b.ink,0,.95,0,.104,1.36,.143);
  for(const y of [.29,.36,1.48])drum(pen,b.metal,0,y,0,.148,.045);
  ball(pen,b.edge,0,1.642,0,.135,.18,.135);
  pen.rotation.set(.31,.32,-.67);
  const path=Array.from({length:136},(_,k):XYZ=>{
    const t=k/135,l=Math.sin(11*Math.PI*t);
    return [-1.23+2.46*t+.081*Math.sin(23*t),-2.01+.14*t+.174*l*(1-.65*t)+.066*Math.sin(64*t),.018];
  });
  const stroke=pipe(p,b.enamel,path,.018,200);
  return (id:string,u:number)=>{
    const write=id==='sign'?s(.13,.91,u):0;
    stroke.geometry.setDrawRange(0,Math.floor(200*write)*72);
    stroke.visible=!!write;
    pen.visible=['nib','sign','unsigned','refused','signing'].includes(id);
    const [x,y,z]=path[Math.round(write*135)];
    const lift=id==='sign'?.41*(1-s(0,.13,u)+s(.91,1,u)):.11+1.21*(1-s(0,.49,u)+s(.65,1,u));
    pen.position.set(x,y,z+lift);
    pen.rotation.y=-.33;
  };
}

export function register(b:Bench,shots:{id:string,set:string}[]){
  const a=new Set(b,'#302620',.011,6,4340,3.32,1.93),p=a.scene;
  const table=group(p),leather=b.mat('#143f42',.57,.14),board=group(p);
  box(table,b.wood,0,0,-.91,35,27,.57);
  for(let j=-4;j<=4;j++){
    box(table,b.ink,4.36*j,0,-.623,.018,29,.012);
    for(const d of [-1,1])box(table,b.metal,3.2*d,j*1.2,-.6,.36,.016,.019);
  }
  box(table,leather,0,0,-.544,4.92,6.25,.155,.067);
  for(let j=0;j<13;j++)box(table,j%3?b.paper:b.metal,.02,0,-.444+.032*j,4.56+.04*Math.sin(j),6,.032,.009);
  box(table,leather,-2.287,0,-.225,.394,6.22,.63,.132);
  for(let j=-3;j<=3;j++)box(table,b.metal,-2.297,j*.832,-.221,.438,.084,.68,.04);
  bake(table);
  const stock=new Map<string,T.MeshStandardMaterial>();
  const page=(id:string)=>pages[id]??(folios[id]?id:'entry');
  for(const q of shots.filter(o=>o.set==='ledger')){
    const id=page(q.id);
    if(!stock.has(id))stock.set(id,folio(b,id));
  }
  const sheet=card(board,stock.values().next().value!,0,0,0,4.23,5.64);
  const turn=group(board,-2.115,0,.012);
  const leaf=card(turn,sheet.material,2.115,0,0,4.23,5.64);
  const previous:Record<string,string>={china:'spain',uk:'china',africa:'uk',north:'south',unsigned:'sudan'};
  const filing=group(board);
  for(let j=0;j<3;j++){
    const tab=group(filing,1.46,-1.42-.46*j,.086);
    tab.scale.setScalar(.75);
    box(tab,j===0?b.enamel:b.metal,0,0,0,1.18,.58,.036,.04);
    card(tab,sign(b,`${2001+10*j}`,j===0?ink:red,cream,'900 Wide'),0,0,.022,1.15,.5);
  }
  const {lock,shackle}=padlock(b,board);
  const band=group(board);
  box(band,leather,0,.07,.061,4.67,.87,.102,.043);
  for(let j=-19;j<=19;j++)for(const d of [-1,1])box(band,b.metal,.118*j,.07+d*.33,.116,.061,.016,.01);
  bake(band);
  const date=group(board,0,-.072,.047),digits:T.Group[]=[];
  box(date,b.iron,0,0,0,2.2,1.56,.117,.078);
  for(let j=0;j<6;j++){
    const leaf=group(date,0,.684,.078+j*.019);
    box(leaf,b.paper,0,-.67,0,2.03,1.34,.017);
    card(leaf,sign(b,`${14-j} JUL`,cream,red,'900 Wide'),0,-.711,.01,1.78,.89);
    digits.push(leaf);
  }
  for(const d of [-1,1])ring(date,b.metal,.78*d,.69,.12,.148,.031).rotation.y=Math.PI/2;
  const signPage=autograph(b,board);
  const seals=['ADMITTED','WAITING','RECOGNISE?'].map((text,j)=>{
    const g=group(board);
    box(g,j?b.red:b.enamel,0,0,0,2.92,.721,.05,.018);
    card(g,sign(b,text,j?red:green,cream,'900 Wide',true),0,0,.027,2.89,.692);
    return g;
  });
  const press=group(board);
  drum(press,b.wood,0,0,.57,.32,.66,.19).rotation.x=Math.PI/2;
  box(press,b.metal,0,0,.113,3.03,.825,.223,.064);
  ball(press,b.wood,0,0,.962,.444,.445,.29);
  const cracks=Array.from({length:9},(_,i)=>{
    const path:XYZ[]=[];
    for(let j=0;j<=19;j++){
      const f=i*tau/9+.087*Math.sin(7*j+i*6);
      path.push([.096*j*Math.cos(f),.34+.078*j*Math.sin(f),.03]);
    }
    return pipe(board,b.ink,path,.014,56);
  });
  const mote=dust(p,1000,8);
  place(p,new T.PointLight('#ffc173',3.7,7),-2,2.9,2.91);
  return take(a,(a,id,u,mm,t)=>{
    mote(t);sheet.material=stock.get(page(id))!;
    turn.visible=!!previous[id]&&u<.24;
    if(turn.visible){
      leaf.material=stock.get(previous[id])!;
      turn.rotation.y=-Math.PI*s(-.052,.24,u);
    }
    filing.visible=id==='decades';
    filing.children.forEach((tab,j)=>tab.position.x=1.39+2.46*(1-s(j*.26,j*.26+.29,u)));
    const latched=['latch','club','bind','final','close'].includes(id);
    band.visible=lock.visible=latched;
    lock.position.set(0,.16,.426+1.35*(1-s(-.22,.41,u)));
    shackle.position.y=.72*(1-s(.36,.66,u));shackle.rotation.z=-.31*(1-s(.06,.43,u));
    const calendar=['south','calendar','july'].includes(id);
    date.visible=calendar;
    const count=id==='calendar'?1+4.4*u:id==='july'?5.4*u:.09+.91*u;
    digits.forEach((o,j)=>{
      const f=s(5-j,6-j,count);
      o.rotation.x=-3.09*f;o.visible=f<.98||j===0;
    });
    signPage(id,u);
    const admit=['admitted','war','inside'].includes(id),pending=['wait','decades','outside'].includes(id);
    const seal=admit?0:pending?1:id==='recognise'?2:-1;
    const strike=['admitted','recognise','wait','apply'].includes(id);
    const fall=s(.09,.47,u)-s(.52,.84,u);
    press.visible=strike;
    press.position.set(5.1*(1-fall),.235,.067+1.45*(1-fall)+(id==='apply'?.55:0));press.rotation.z=.19;
    for(const [j,o] of seals.entries()){
      o.position.set(0,.235,.034);o.rotation.z=.19;
      o.visible=j===seal&&(!strike||u>=.47);
    }
    for(const [j,o] of cracks.entries()){
      o.visible=['rupture','war','cracks'].includes(id);
      o.geometry.setDrawRange(0,72*Math.floor(56*s(.06+j*.028,.74+j*.024,u)));
    }
    const form=['blank','nib','sign','unsigned','refused','signing'].includes(id);
    const globe=['spain','china','uk','africa','cracks'].includes(id);
    let h=11.66-1.59*u,y=.47,z=.03;
    if(latched){h=id==='club'?12.1-1.43*u:id==='bind'?10.63+1.35*u:10.49+.41*u;y=.55;z=.68;}
    if(form){h=id==='nib'?7.22-.48*u:11.67-1.02*u;y=id==='nib'?-1.41-.54*u:-.11-.96*u;}
    if(calendar){h=11.46-1.45*u;y=.63-.22*u;z=.21;}
    if(globe){h=11.35-.88*Math.sin(Math.PI*u);y=.46;}
    if(id==='decades'||id==='war')h=11.12-.91*u;
    if(id==='final'){h=5.31-1.44*u;y=.35;}
    const oblique=id==='final'||id==='nib';
    a.look([0,y,z],h,mm,oblique?.42-.63*u:.142-.28*u,oblique?.61-.51*u:.23-.18*u,.051-.099*u,15);
  });
}
