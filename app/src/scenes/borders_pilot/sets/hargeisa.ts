// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,Set,T,type Node,type Stock,bake,ball,basic,box,canvas,card,contact,dice,drum,flag,glint,group,mesh,mix,pipe,place,print,ring,s,sign,speckle,tau,turn} from '../../viopls_reel/stage';

function flagInk(b:Bench) {
  const c=canvas(1024,512);
  for(const [i,color] of ['#14773f','#fffbea','#ce3527'].entries()){
    c.fillStyle=color;c.fillRect(0,i*171,1024,171);
  }
  c.direction='rtl';
  print(c,'\u0644\u0627 \u0625\u0644\u0647 \u0625\u0644\u0627 \u0627\u0644\u0644\u0647 \u0645\u062d\u0645\u062f \u0631\u0633\u0648\u0644 \u0627\u0644\u0644\u0647',512,88,823,89,'#fffef0','700 serif');
  c.beginPath();c.fillStyle='#161e20';
  for(let j=0;j<10;j++){
    const a=tau*j/10,r=j%2?31:77;c.lineTo(512+Math.sin(a)*r,256-Math.cos(a)*r);
  }
  c.closePath();c.fill();speckle(c,29);return b.label(c);
}

function bus(b:Bench,p:Node,police=false) {
  const vehicle=group(p),white=b.mat('#f9ebd4'),paint=b.mat(police?'#244b82':'#168676');
  const windows=b.mat('#112d3b',.23,.33),tyre=b.mat('#313332',.86);
  box(vehicle,paint,0,.541,0,3.36,.635,1.28,.087);
  box(vehicle,white,-.145,1.025,0,3.07,.775,1.258,.134);
  box(vehicle,white,-.145,1.416,0,3.01,.076,1.271,.031);
  box(vehicle,paint,-.135,.751,0,3.13,.08,1.29,.023);
  for(const d of [-1,1]) {
    for(let j=0;j<5;j++)box(vehicle,windows,-1.31+j*.585,1.105,d*.633,.507,.394,.045,.048);
    box(vehicle,windows,d*1.55-.14,1.11,0,.06,.4,1.06,.03);
    box(vehicle,b.iron,d*1.698,.36,0,.084,.146,1.33,.035);
    box(vehicle,b.hot,1.694,.557,d*.48,.034,.13,.197,.026);
    for(const j of [-1,1]){
      drum(vehicle,tyre,d*1.04,.271,j*.61,.279,.188).rotation.x=Math.PI/2;
      drum(vehicle,white,d*1.04,.27,j*.711,.127,.038).rotation.x=Math.PI/2;
    }
    if(police)box(vehicle,d<0?b.red:paint,0,1.54,d*.28,.188,.17,.43,.049);
  }
  if(police)card(vehicle,sign(b,'POLICE','#1c3964','#fcf1d9','900 Wide'),0,.528,.646,1.09,.258);
  else {
    for(let k=0;k<3;k++)box(vehicle,k%2?b.wood:b.iron,-1+k*.61,1.6,0,.59,.291,.93,.054);
    box(vehicle,tyre,0,1.456,0,2.83,.067,1.036);
  }
  bake(vehicle);contact(vehicle,0,.015,0,4.72,2.02);return vehicle;
}

function market(b:Bench,p:Node) {
  const rand=dice(396),ceramic=b.mat('#fff1d2',.83),glass=b.mat('#2c4852',.29,.25);
  const stucco=['#ce6943','#bacaab','#f7db9c','#6ab9bb','#f7ebcf'].map(h=>b.mat(h,.84));
  const awning=['#157967','#bb3922','#224f6f'].map(h=>b.mat(h));
  const names=['SHAH','MARKET','HARGEISA','SOMALILAND','BANK','DAHAB','BUUG'];
  const fixed=group(p),crowd=group(p);
  box(fixed,b.mat('#b48867'),0,-.097,1,82,.174,32);
  box(fixed,b.mat('#746c65'),0,-.045,2.66,76,.096,5.15);
  for(let j=-20;j<=20;j++)box(fixed,ceramic,1.84*j,.012,2.78,1.17,.021,.061);
  for(let j=-48;j<=48;j++)box(fixed,j%2?ceramic:b.ink,j*.713,.078,-.25,.71,.173,.265);
  box(fixed,stucco[2],0,.081,-1.87,74,.145,3.05);
  for(let j=-19;j<=19;j++){
    const x=j*2.54,h=3+rand()*6;
    const z=-12-rand()*2;
    box(fixed,stucco[Math.floor(rand()*5)],x,h*.5,z,2.51,h,4.75);
    box(fixed,ceramic,x,h,z,2.69,.17,5.02);
    for(let y=h-.83;y>2;y-=1.21)for(const d of [-1,0,1]){
      box(fixed,glass,x+.72*d,y,z+2.41,.46,.73,.247);
      box(fixed,ceramic,x+.72*d,y+.4,z+2.51,.56,.075,.41);
    }
    if(j%5===0) {
      drum(fixed,ceramic,x,h+1.18,-12,.36,3.64,.27);
      drum(fixed,stucco[1],x,h+2.28,-12,.53,.249);
      ball(fixed,awning[0],x,h+3,-12,.3,.49,.3);
      drum(fixed,b.edge,x,h+3.62,-12,.033,.72);
    }
  }
  for(let i=-3;i<=3;i++){
    const frontage=group(fixed,5.48*i,0,-3.97),h=4.98+(i===0?1:Math.abs(i)%3)*1.51;
    const m=stucco[(i+5)%5],trim=awning[(i+3)%3];
    box(frontage,m,0,h/2,-.86,5.435,h,3.65,.051);
    for(const y of [3.43,h-.14,h+.08])box(frontage,ceramic,0,y,.94,5.49,.127,.44);
    for(let k=0;k<3;k++){
      const x=(k-1)*1.72;
      box(frontage,glass,x,1.35,1.004,1.45,2.43,.113);
      for(let j=0;j<5;j++)box(frontage,ceramic,x-.67+.332*j,1.39,1.083,.026,2.26,.041);
      for(let y=4.36;y<h-.17;y+=1.41) {
        box(frontage,ceramic,x,y,1.019,1.17,1.18,.24);
        box(frontage,glass,x,y,1.142,1.016,1.01,.115);
        for(let j=-1;j<=1;j++)box(frontage,trim,x+j*.315,y,1.209,.059,1.01,.057);
        box(frontage,ceramic,x,y+.59,1.33,1.415,.131,.88);
      }
    }
    box(frontage,trim,0,2.946,1.088,5.31,.84,.128);
    card(frontage,sign(b,names[i+3],['#196458','#a34327','#23445a'][(i+3)%3],'#fff3c9','900 Wide'),
      0,2.944,1.155,4.84,.762);
    for(let j=-8;j<=8;j++) {
      box(frontage,j%2?ceramic:trim,j*.305,2.323,1.61,.31,.081,1.32).rotation.x=.31;
      box(frontage,j%2?ceramic:trim,j*.305,2.021,2.224,.31,.217,.052);
    }
    for(const d of [-1,1])drum(frontage,trim,d*2.526,1.08,2.21,.041,2.029);
    if(i!==0){
      drum(frontage,b.iron,1.35,h+.67,-.44,.652,1.22);
      for(let j=0;j<6;j++)drum(frontage,glass,1.35,h+.17+j*.19,-.44,.664,.065);
    }
  }
  for(let j=-3;j<=3;j++){
    const x=j*10.96+4.82;
    drum(fixed,b.wood,x,4.48,-.93,.069,8.96);
    box(fixed,b.wood,x,8.297,-.93,1.39,.099,.11);
    for(let h=0;h<3;h++) {
      const y=8.51+h*.25;
      pipe(fixed,b.ink,[[x,y,-.93],[x+5.48,y-.57-.11*h,-.93],[x+10.96,y,-.93]],.014,18);
    }
  }
  for(let j=0;j<36;j++) {
    const x=(j%18-8.5)*1.54+rand()*.18,z=j<18?-.64:-1.48,h=.79+rand()*.22;
    const human=group(crowd,x,.15,z);
    human.scale.setScalar(h);
    const coat=rand()<.56?awning[j%3]:stucco[j%5];
    for(const d of [-1,1])drum(human,b.ink,d*.081,.23,0,.047,.46);
    drum(human,coat,0,.49,0,.203,.61,.128);
    ball(human,coat,0,.816,0,.175,.13,.108);
    ball(human,b.wood,0,1.016,0,.113,.152,.115);
    if(j%3)ball(human,j%2?ceramic:coat,0,1.12,-.026,.133,.083,.137);
    for(const d of [-1,1]){
      drum(human,coat,.19*d,.654,0,.047,.343,.063).rotation.z=d*.22;
      ball(human,b.wood,.231*d,.469,0,.051,.071,.047);
    }
    human.rotation.y=rand()*2.4-1.2;
  }
  for(const x of [-10.86,-5.48,.17,4.68,11.37]){
    const stall=group(fixed,x,.157,-1.13);
    box(stall,b.wood,0,.23,0,.92,.45,.51,.028);
    for(let j=-2;j<=2;j++)box(stall,ceramic,j*.161,.28,.26,.132,.027,.028);
    for(let j=0;j<32;j++)ball(stall,j%3?stucco[0]:stucco[2],(j%8-3.5)*.104,
      .484+.032*rand(),(Math.floor(j/8)-1.5)*.105,.056);
  }
  bake(crowd);bake(fixed);
}

export function street(b:Bench) {
  const a=new Set(b,'#99d3ec',.029,14,5350,3.51,1.57),p=a.scene;
  a.key.position.set(-9,12,5);a.scene.environmentIntensity=.72;
  market(b,p);
  const shuttle=bus(b,p),car=bus(b,p,true),traffic=bus(b,p);
  const mast=group(p,-2.42,0,.12);
  drum(mast,b.iron,0,3.91,0,.043,7.81);
  ball(mast,b.edge,0,7.859,0,.093);
  const flutter=flag(mast,flagInk(b),0,6.73,0,3.83,1.921);
  const sun=glint(p,0,14.7,-17,15,'#ffd88d',1.18);
  ball(p,basic('#fff5cd',4),0,14.7,-17,1.36);
  a.play=(t,i,u)=>{
    flutter(t);
    mast.visible=i!==7;
    shuttle.position.set(-16.21+2.09*(t-25.25),.016,1.48);
    car.position.set(-6.25+5.68*s(41.45,44,t),.016,1.62);
    car.visible=i===10;
    traffic.rotation.y=Math.PI;
    traffic.position.set(12.7-2.61*(t-35),.012,4.17);
    a.flare=.64*(1-s(25.23,25.61,t));
    sun.visible=i===6;
    if(i===6) {
      const tilt=s(25.31,29.33,t);
      const dy=-8.1+8.43*tilt,dz=24.5-14.2*tilt;
      a.look([-3.3*tilt,14.7-11.91*tilt,-17+16*tilt],Math.hypot(dy,dz)*24/(92-59*tilt),92-59*tilt,
        -.27*tilt,Math.atan2(dy,dz),.04*(1-u),14);
    }
    if(i===7)a.look([-5.43+5.47*s(31.57,34.63,t),2.88,-2.8],4.29-.39*u,54,.12-.13*u,-.082,-.035,16);
    if(i===8)a.look([-.7+5.19*u,2.34,-.42],6.17-.55*u,30,-.55+.17*u,.057+.112*u,0,17);
    if(i===10){
      const pan=s(43.78,45.91,t);
      a.look([-.77+.26*pan,1.44+5.11*pan,1.02-.89*pan],4.09-.69*u,55,-.33+.52*u,.09-.23*pan,0,20);
    }
  };
  return a;
}

function guilloche(b:Bench,passport:boolean){
  const c=canvas(1280,passport?1664:624),h=c.canvas.height;
  c.fillStyle=passport?'#183d32':'#d9d5a7';c.fillRect(0,0,1280,h);
  const ink=passport?'#edc986':'#306053';
  c.strokeStyle=ink;c.fillStyle=ink;
  for(const k of [24,37,55]){c.lineWidth=k===37?6:2;c.strokeRect(k,k,1280-2*k,h-2*k);}
  c.save();c.translate(640,h*.51);c.scale(passport?1.48:1,passport?1.48:1);
  c.lineWidth=1.4;
  for(let j=0;j<29;j++){
    c.beginPath();
    for(let i=0;i<=900;i++){
      const phi=tau*i/900,r=121+j*1.72+13*Math.sin(12*phi+j*.24)+6*Math.cos(28*phi+j*.38);
      c.lineTo(r*Math.cos(phi),r*Math.sin(phi));
    }
    c.stroke();
  }
  c.lineWidth=7;c.beginPath();c.moveTo(-84,-39);c.lineTo(84,-39);
  c.moveTo(0,-75);c.lineTo(0,72);c.moveTo(-47,72);c.lineTo(47,72);c.stroke();
  for(const d of [-1,1]){
    c.beginPath();c.moveTo(d*61,-38);c.lineTo(d*61-31,21);c.lineTo(d*61+31,21);c.closePath();c.stroke();
    c.beginPath();c.arc(d*61,22,34,0,Math.PI);c.fill();
  }
  c.restore();
  if(passport){
    print(c,'REPUBLIC OF',640,225,541,79,ink,'600 Book',8);
    print(c,'SOMALILAND',640,351,1001,139,ink,'600 Book',7);
    print(c,'PASSPORT',640,1395,756,115,ink,'900 Wide',7);
  }else{
    print(c,'BANK OF SOMALILAND',640,110,886,71,ink,'600 Book',8);
    for(const x of [253,1027])print(c,'500',x,328,286,175,ink,'600 Book');
    print(c,'FIVE HUNDRED SHILLINGS',640,526,824,63,ink,'900 Wide',5);
  }
  speckle(c,47);return b.label(c);
}

export function civic(b:Bench){
  const a=new Set(b,'#373729',.013,7,4750,2.53,1.2),p=a.scene;
  box(p,b.wood,0,-.27,0,19,.39,14);
  const notes=group(p),guill=guilloche(b,false);
  const leaves=Array.from({length:8},(_,j)=>{
    const note=group(notes,0,.01*j,0);
    box(note,b.paper,0,0,0,4.16,.009,2.03);
    card(note,guill,0,.006,0,4.16,2.03,true);return note;
  });
  const pass=group(notes);
  box(pass,b.enamel,0,0,0,2.15,.132,2.8,.061);
  box(pass,b.paper,.02,.006,0,2.124,.084,2.73,.029);
  card(pass,guilloche(b,true),0,.069,0,2.11,2.751,true);
  const ballot=group(p),slip=group(ballot);
  const enamel=b.mat('#435455',.48),mat=b.mat('#e7ded0');
  box(ballot,enamel,0,-.77,0,3.87,2.16,2.565,.076);
  for(const d of [-1,1]){
    box(ballot,mat,0,.393,d*.76,4,.22,1.34,.042);
    box(ballot,mat,d*1.55,.393,0,.9,.22,.21,.022);
    box(ballot,b.ink,0,.524,d*.122,2.32,.057,.052,.011);
  }
  box(slip,b.paper,0,.834,0,1.73,1.69,.024,.019);
  card(slip,sign(b,'BALLOT','#f4dfb3','#293833','900 Wide'),0,1.42,.014,1.5,.3);
  for(let j=0;j<3;j++){
    ring(slip,enamel,-.556,.446+j*.29,.019,.094,.013);
    box(slip,enamel,.213,.446+j*.29,.016,.96,.047,.013);
  }
  for(const d of [-1,1])box(slip,b.red,-.553,.743,.04,.31,.061,.03).rotation.z=.76*d;
  const stamps=['2003','2010','2017','2024'].map((year,i)=>{
    const g=group(ballot,i*.91-1.37,.52,.865);
    box(g,b.metal,0,0,0,.849,.029,.464,.012);
    card(g,sign(b,year,'#f2d6a1','#1b2a2c','600 Book',true),0,.016,0,.833,.442,true);
    return g;
  });
  card(ballot,sign(b,'PRESIDENTIAL ELECTIONS','#253942','#fff3cd','900 Wide',true),0,.512,-.72,2.83,.429,true);
  a.play=(t,i,u)=>{
    notes.visible=i===9;ballot.visible=i===11;
    leaves.forEach((o,j)=>{
      const v=s(38.85+j*.04,39.98+j*.06,t);
      o.position.z=(j-4)*.291*v;o.rotation.y=(j-4)*.117*v;
    });
    const show=s(41.23,42.12,t);
    pass.position.set(4.91*(1-show),.183+.34*(1-show),.14);pass.rotation.y=-.45+.34*show;
    const dates=[48.43,49.54,50.65,51.76];
    const votes=dates.filter(at=>at<=t).length;
    const vote=votes<4?s(dates[votes]-.68,dates[votes],t):1;
    slip.visible=votes<4;
    if(votes<4){
      slip.position.y=.524-1.841*vote+(!votes?0:4.39*(1-s(dates[votes]-1.09,dates[votes]-.68,t)));
      slip.rotation.y=.034*(1-vote);
    }
    stamps.forEach((stamp,j)=>{
      stamp.visible=t>=dates[j];
      stamp.position.y=.52+.84*(1-s(dates[j],dates[j]+.31,t));
    });
    if(i===9)a.look([-.49+.57*u,.12,-.1],3.42+.35*u,64,.27-.29*u,1.18+.26*u,-.026,23);
    else {
      const wide=s(47.85,49.01,t),top=s(51.43,53.78,t);
      a.look([0,1.38-.36*wide-.52*top,.16],2.26+1.42*wide-.47*top,51,-.26+.46*u,.32+.36*wide+.76*top,.025,16);
    }
  };
  return a;
}
