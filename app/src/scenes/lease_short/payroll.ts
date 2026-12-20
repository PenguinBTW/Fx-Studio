// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,T,bake,ball,box,canvas,card,drum,group,pipe,print,ring,s,sign,speckle,tau} from '../viopls_reel/stage';
import {take} from '../viopls_reel/portrait';
import {studio} from '../island_pilot/sets/model';

function pay(b:Bench){
  const c=canvas(1024,567);
  c.fillStyle='#fff1cc';c.fillRect(0,0,1024,567);
  for(let j=0;j<40;j++){
    c.fillStyle=j%2?'#c94621':'#1d475c';c.fillRect(26*j,0,16,22);c.fillRect(26*j,545,16,22);
  }
  c.strokeStyle='#a17c56';c.lineWidth=4;
  c.beginPath();c.moveTo(0,32);c.lineTo(512,240);c.lineTo(1024,32);c.stroke();
  c.fillStyle='#b63619';c.beginPath();c.arc(512,231,63,0,tau);c.fill();
  print(c,'$',512,236,53,85,'#ffefd3');
  print(c,'PAYROLL',512,410,786,174,'#153550','900 Wide',6);
  speckle(c,37);return b.label(c);
}

export function line(b:Bench){
  const {a,p,orange,navy,white,cyan}=studio(b);
  if(a.scene.fog && 'density' in a.scene.fog)a.scene.fog.density=.008;
  const frame=group(p),steel=b.mat('#889ea6',.28,.72),rubber=b.mat('#1b3643',.62,.3);
  const lamp=new T.MeshStandardMaterial({color:'#f98018',emissive:'#ffb524'});
  for(const d of [-1,1]){
    box(frame,navy,1.31*d,-.21,1.08,.257,.56,7.84,.033);
    box(frame,orange,1.31*d,.073,1.08,.249,.037,7.81,.012);
    for(let j=0;j<10;j++){
      drum(frame,steel,1.31*d,.09,-2.43+j*.765,.055,.029);
      if(j%3===0)box(frame,navy,1.3*d,-.657,-2.43+j*.765,.169,.643,.224);
    }
  }
  const rollers=Array.from({length:28},(_,j)=>{
    const g=group(p,0,-.134,-2.597+.273*j);
    drum(g,steel,0,0,0,.132,2.42).rotation.z=Math.PI/2;
    for(let k=-3;k<=3;k++)drum(g,rubber,k*.304,0,0,.134,.079).rotation.z=Math.PI/2;
    box(g,rubber,0,.128,0,2.1,.012,.028);
    bake(g);return g;
  });
  const gateway=group(frame,0,0,-2.48);
  for(const d of [-1,1]){
    box(gateway,white,d*1.52,.725,0,.632,1.84,1.31,.069);
    for(let k=0;k<8;k++)box(gateway,navy,d*1.55,.296+.106*k,.66,.357,.047,.02);
  }
  box(gateway,navy,0,1.36,0,3.72,1.489,1.41,.082);
  box(gateway,orange,0,2.144,0,3.84,.186,1.53,.04);
  box(gateway,navy,0,.359,-.73,2.57,.533,.09);
  box(gateway,navy,0,.335,-1.165,2.57,.675,.073);
  for(let k=0;k<7;k++)box(gateway,lamp,(k-3)*.317,.804,.719,.248,.103,.04,.016);
  box(gateway,white,0,1.39,.72,2.89,.81,.147,.04);
  box(gateway,rubber,0,1.375,.806,1.45,.204,.028,.024);
  card(gateway,sign(b,'CONTROL','#fff6df','#213e47','900 Wide'),0,1.61,.802,1.25,.237);
  bake(frame);
  const key=group(p,0,1.38,-1.64);
  box(key,b.metal,0,0,.46,1.27,.077,.92,.022);
  for(let j=-6;j<=6;j++)box(key,b.edge,j*.087,.044,.195,.055,.018,.318);
  box(key,orange,0,.014,.84,1.46,.243,.371,.047);
  box(key,navy,0,.05,1.19,.63,.121,.51,.041);
  for(let j=0;j<4;j++)box(key,cyan,0,.116,1.056+j*.091,.5,.034,.049,.009);
  bake(key);
  const label=pay(b);
  const mail=Array.from({length:6},()=>{
    const g=group(p);
    box(g,b.paper,0,0,0,1.95,.037,1.079,.017);
    card(g,label,0,.019,0,1.93,1.067,true);return g;
  });
  return take(a,(a,id,u,mm)=>{
    const withdraw=id==='payroll'?0:id==='key'?s(.13,.76,u):1;
    const halt=id==='stop'?s(.06,.56,u):id==='lost'?1:0;
    key.position.set(6.42*s(.64,1,withdraw),1.38+1.21*s(.53,.97,withdraw),-1.64+1.43*s(.01,.58,withdraw));
    key.rotation.y=-.24*withdraw;
    lamp.emissiveIntensity=2.33*(1-halt);lamp.color.setScalar(.13+.74*(1-halt));
    const clear=id==='lost'?8.6*s(0,.82,u):0;
    const travel=id==='payroll'?7.86*u:id==='key'?7.86+3.05*u:id==='stop'?10.91+1.1*(1-(1-Math.min(1,u*1.88))**2):12.01;
    rollers.forEach(o=>o.rotation.x=(travel+clear)/.134);
    mail.forEach((g,j)=>{
      // Recycle beyond the end of the rollers, behind the outlet. No new pay after the stop.
      const start=(travel+1.56*j)%9.36-3.04,z=start+clear;
      const fall=Math.max(0,z-5.06);
      g.visible=z<6.28;
      g.position.set(0,.031-.84*fall*fall,z);
      g.rotation.x=1.06*fall;
    });
    if(id==='key')a.look([0,1.36,-1.36+.77*withdraw],4.78-.86*u,mm,-.28+.44*u,.44+.31*u,-.031,24);
    else if(id==='stop')a.look([0,1.16-.9*u,-1.51+1.97*u],5.51+1.67*u,mm,.34-.54*u,.37+.48*u,.018,22);
    else if(id==='lost')a.look([0,.16,1.76-2.03*u],6.74+2.09*u,mm,.07-.19*u,1.19-.75*u,.051,17);
    else a.look([0,.42,-.71+3.13*u],7.72-2.89*u,mm,-.23+.34*u,.74+.58*u,.047,23);
  });
}

export function contract(b:Bench){
  const {a,p,navy,orange,white}=studio(b);
  if(a.scene.fog && 'density' in a.scene.fog)a.scene.fog.density=.004;
  const c=canvas(1224,1584);
  c.fillStyle='#fff2cf';c.fillRect(0,0,1224,1584);
  const ink='#183244',rust='#be3b16';
  c.strokeStyle=ink;c.lineWidth=4;
  for(const k of [38,49])c.strokeRect(k,k,1224-2*k,1584-2*k);
  print(c,'COASTAL LEASE',612,359,997,147,ink,'900 Pilot',4);
  print(c,'AMENDMENT',612,505,569,63,ink,'900 Wide',7);
  for(let j=0;j<9;j++){
    c.fillStyle='#564233aa';c.fillRect(119,616+j*34,976-((j*11)%7)*23,9);
  }
  c.strokeStyle=rust;c.lineWidth=7;c.strokeRect(115,965,994,176);
  print(c,'INDEPENDENCE',612,1062,917,118,rust,'900 Pilot',4);
  c.fillStyle=ink;c.fillRect(162,1358,900,6);print(c,'SIGNATURE',612,1430,339,57,ink,'900 Wide',4);
  speckle(c,39);
  box(p,navy,0,-.782,0,4.96,.36,6.14,.078);
  for(let j=0;j<6;j++)box(p,j===2?orange:white,0,-.584+j*.039,0,4.64,.036,5.927,.016);
  card(p,b.label(c),0,-.365,0,4.53,5.86,true);
  const crest=group(p,0,-.34,-2.24);
  drum(crest,orange,0,.023,0,.354,.068);
  ring(crest,b.edge,0,.065,0,.307,.021).rotation.x=Math.PI/2;
  for(let j=-1;j<=1;j++)pipe(crest,white,[[-.196,.062,j*.098],[-.09,.062,j*.098-.032],[.036,.062,j*.098+.031],[.196,.062,j*.098]],.017);
  const pen=group(p);
  drum(pen,b.edge,0,.163,0,.005,.326,.104);
  drum(pen,navy,0,1.1,0,.116,1.56,.146);
  for(const y of [.34,.46,1.73,1.79])drum(pen,b.metal,0,y,0,.151,.039);
  ball(pen,b.edge,0,1.89,0,.13,.114,.13);
  return take(a,(a,id,u,mm)=>{
    const signing=id==='deal';
    pen.visible=signing;
    pen.position.set(-.52+.33*u,-.31+2.84*(1-s(.02,.61,u))+.17*s(.8,1,u),1.98);
    pen.rotation.set(.19,.13,-1.04+.16*u);
    a.look([0,-.32,signing?1.44+.63*u:.46+.72*u],signing?11.09-.66*u:12.69-1.68*u,mm,.17-.31*u,1.36-.224*u,.024,24);
  });
}
