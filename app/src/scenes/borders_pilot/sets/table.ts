// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,Set,T,bake,ball,basic,box,canvas,card,dice,drum,dust,glint,group,mesh,mix,pipe,place,print,ring,s,shafts,sign,speckle,tau,turn} from '../../viopls_reel/stage';
import countries from '../assets/map.json';

// Natural Earth 1:110m, admin-0, exterior rings. The membership view deliberately
// inks the two adjacent polygons with the same plate, without an interior line.
function map(b:Bench,horn=false) {
  const c=canvas(3072,1840),z=horn?87:8.08,ox=horn?45:0,oy=horn?7:10;
  const X=(x:number)=>1536+z*(x-ox),Y=(y:number)=>920-z*(y-oy);
  const r=dice(267),ink='#2c3d3c';
  c.fillStyle='#234855';c.fillRect(0,0,3072,1840);
  for(let j=0;j<30000;j++){
    c.fillStyle=j%2?'#a7c3b223':'#16232829';
    c.fillRect(r()*3072,r()*1840,3+r()*33,1+r()*2);
  }
  for(const {ring:points,name} of countries){
    const local=name==='Somalia'||name==='Somaliland';
    const tint=['#e9ca95','#b99f79','#efd9a9','#be7758','#dcb784','#c98f6c'][Math.floor(6*r())];
    c.fillStyle=horn && local?'#f3d89b':tint;
    c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(X(x),Y(y)):c.moveTo(X(x),Y(y)));
    c.closePath();c.fill();
    c.lineWidth=horn?4:2;
    c.strokeStyle=horn && local?'#f3d89b':'#4c3f2d';
    c.stroke();
    if(horn && local)continue;
    c.save();c.clip();
    c.strokeStyle='#46251140';c.lineWidth=1;
    for(let x=-1900;x<3100;x+=11){
      c.beginPath();c.moveTo(x,0);c.lineTo(x+1840,1840);c.stroke();
    }
    c.restore();
  }
  c.fillStyle='#453f293f';
  for(let j=-14;j<=14;j++){
    const g=horn?2*z:15*z;
    c.fillRect(1536+j*g,0,1.7,1840);c.fillRect(0,920+j*g,3072,1.7);
  }
  if(horn) {
    // The shared coastline plate can overprint neighbouring boundaries. Restore
    // the outer border, never the shared Somalia / Somaliland seam.
    for(const {name,ring:pts} of countries)if(['Djibouti','Ethiopia','Kenya'].includes(name)){
      c.beginPath();pts.forEach(([x,y])=>c.lineTo(X(x),Y(y)));
      c.strokeStyle='#4c3f2d';c.lineWidth=4;c.stroke();
    }
    print(c,'ETHIOPIA',X(37.6),Y(8.4),453,75,ink,'600 Book',6);
    print(c,'KENYA',X(37),Y(.45),321,76,ink,'600 Book',6);
    print(c,'YEMEN',X(46),Y(15.6),320,68,ink,'600 Book',6);
    print(c,'GULF OF ADEN',X(49.3),Y(12.6),483,46,'#d9c49c','600 Book',8);
    print(c,'INDIAN  OCEAN',X(54.32),Y(3),590,66,'#e6dabb','600 Book',10);
    c.save();c.translate(X(46.8),Y(5));c.rotate(-.78);
    print(c,'SOMALIA',0,0,518,101,'#28261f','900 Wide',7);
    c.restore();
    c.beginPath();c.arc(X(44.06),Y(9.56),14,0,tau);c.fillStyle='#762719';c.fill();
    c.beginPath();c.arc(X(44.06),Y(9.56),21,0,tau);c.lineWidth=3;c.strokeStyle='#7f3a29';c.stroke();
  } else {
    print(c,'ATLANTIC',X(-33),Y(20),197,34,'#e5d1a8','600 Book',6);
    print(c,'INDIAN OCEAN',X(78),Y(-23),328,37,'#e5d1a8','600 Book',6);
    print(c,'PACIFIC',X(-143),Y(-15),218,41,'#e5d1a8','600 Book',6);
  }
  for(const d of [33,47,61]){
    c.strokeStyle='#d5b478';c.lineWidth=d===47?7:2;c.strokeRect(d,d,3072-2*d,1840-2*d);
  }
  c.fillStyle='#ebd3a7';c.fillRect(68,69,854,162);
  print(c,horn?'U.N. MEMBERS':'THE WORLD',497,153,717,105,ink,'600 Book',5);
  speckle(c,52);
  return b.label(c);
}

export function council(b:Bench) {
  const a=new Set(b,'#151f20',.039,8,3400,1.19,.82),p=a.scene;
  const leather=b.mat('#372420',.56),frame=b.mat('#241716',.71,.08,b.grain),floor=group(p);
  const lamp=basic('#ffebaf',3.7),cloth=b.mat('#152d28',.77);
  a.scene.environmentIntensity=.184;
  box(floor,frame,0,-.36,0,12,.58,7.85,.13);
  box(floor,b.metal,0,-.092,0,11.84,.089,7.68,.042);
  box(floor,cloth,0,-.026,0,11.72,.088,7.56,.038);
  card(floor,map(b),0,.024,0,9.81,5.876,true);
  for(let j=-5;j<=5;j++)for(const d of [-1,1]) {
    box(floor,frame,j*2.4,3,d*9,2.39,12,.4);
    box(floor,b.ink,j*2.4,3,d*8.74,1.93,8,.09);
    box(floor,b.metal,j*2.4-.96,3,d*8.66,.026,8,.035);
    if(Math.abs(j)>2)continue;
    const seat=group(floor,j*2.21,-.32,d*4.81);
    if(d>0)seat.rotation.y=Math.PI;
    box(seat,frame,0,.53,0,1.61,2.79,.42,.11);
    box(seat,leather,0,.54,.135,1.51,2.63,.42,.135);
    for(let k=-2;k<=2;k++)for(let h=0;h<3;h++) {
      ball(seat,b.metal,k*.247,.64+h*.346,.353,.033,.033,.022);
    }
    for(const l of [-1,1])box(seat,frame,l*.77,.33,.41,.15,.17,1.29,.041);
    const holder=group(seat,0,.36,1.39);
    holder.rotation.x=-.33;
    box(holder,b.metal,0,.14,0,1.52,.294,.115,.023);
    box(holder,leather,0,.139,.059,1.39,.221,.035);
    drum(seat,b.edge,-.91,.37,1.29,.093,.047);
    pipe(seat,b.ink,[[-.91,.35,1.29],[-.91,.66,1.29],[-.92,.88,1.09]],.016);
    ball(seat,b.ink,-.92,.898,1.09,.052,.071,.057);
  }
  bake(floor);
  const shade=group(p,0,4.46,-.64);
  drum(shade,b.iron,0,.42,0,1.59,.82,.42);
  drum(shade,lamp,0,-.02,0,1.44,.04);
  drum(shade,b.iron,0,2.6,0,.064,3.81);
  ring(shade,b.edge,0,0,0,1.565,.048).rotation.x=Math.PI/2;
  for(let j=0;j<6;j++)ring(shade,b.metal,0,-.043,0,.69+.136*j,.027).rotation.x=Math.PI/2;
  shafts(p,0,2.12,-1.17,8.2,4.65,'#ffe2a2',.16);
  const light=place(p,new T.SpotLight('#ffdca7',73,11,.93,.8),0,4.25,-.65);
  place(p,light.target);
  const press=group(p);
  box(press,b.metal,0,.14,0,2.55,.238,1.12,.068);
  box(press,frame,0,.324,-.08,2.32,.28,.82,.044);
  card(press,sign(b,'1945','#603128','#fff4cc','600 Book',true),0,.472,-.08,2.28,.82,true);
  for(const d of [-1,1]) {
    box(press,b.edge,d*1.19,.49,0,.137,.83,.8,.043);
    box(press,b.edge,d*2.7,.068,0,3.06,.056,.09,.022);
    for(let j=0;j<9;j++)box(press,b.edge,d*(1.34+.332*j),.076,.112,.043,.056,.181);
  }
  const flecks=dust(p,1700,12);
  a.play=(t,i,u)=>{
    flecks(t);
    shade.visible=i!==4;
    press.visible=i!==0;
    press.position.y=.005+1.71*(1-s(17.38,18.11,t))+.023*Math.abs(Math.sin(38*(t-18.11)))*(1-s(18.11,18.32,t));
    light.intensity=68+6*Math.sin(t*.83);
    a.flare=.11*s(18.08,18.12,t)*(1-s(18.12,18.32,t))+.24*s(25.07,25.31,t);
    lamp.color.set('#ffebaf').multiplyScalar(3.7-1.79*s(24.45,25.23,t));
    if(i===0)a.look([-.76+.88*u,.01,-.35],5.21-2.74*u,39,.35-.24*u,.39+.32*u,.02,20);
    if(i===4)a.look([0,.61-.24*u,0],2.51-1.08*u,73,-.16+.28*u,.88+.53*u,-.08+.115*u,24);
    if(i===5) {
      const lift=s(22.82,25.22,t);
      const z=3.89+1.93*Math.sin(Math.PI*u)-3.18*lift;
      const dy=2.34-4.16*lift;
      a.look([0,.29+lift*4.16,-.64*lift],Math.hypot(dy,z)*24/31,31,
        .15-.26*u,Math.atan2(dy,z),0,18);
    }
  };
  return a;
}

export function atlas(b:Bench){
  const a=new Set(b,'#28231c',.006,8,4700,2.32,1.13),p=a.scene;
  box(p,b.wood,0,-.28,0,24,.47,19);
  box(p,b.paper,0,-.017,0,13.61,.064,8.24);
  card(p,map(b,true),0,.019,0,13.43,8.047,true);
  const slip=group(p);
  box(slip,b.paper,0,0,0,3.49,.04,.684,.023);
  card(slip,sign(b,'SOMALILAND','#ffeca2','#712715','900 Wide',true),0,.021,0,3.46,.675,true);
  const pin=group(p,-.353,0,-.975);
  drum(pin,b.iron,0,.23,0,.017,.46);
  ball(pin,b.red,0,.474,0,.089);
  const shadow=glint(p,-.36,.513,-.942,.22,'#ff6439',.42);
  a.play=(t,i,u)=>{
    const lift=s(58.11,58.87,t);
    slip.position.set(.26+1.32*lift,.052+2.33*lift,-1.48-2.83*lift);
    slip.rotation.set(.17*lift,-.083+.28*lift,-.59*lift);
    pin.position.y=lift*2.42;pin.position.z=-.975-3.24*lift;shadow.visible=!lift;
    if(i===12)a.look([.17+.1*u,0,-.21+.05*u],7.57-2.72*u,55,-.21+.23*u,1.23+.19*u,-.05+.045*u,24);
    if(i===13)a.look([.53+.12*u,0,-.08+.24*u],4.64+.35*u,85,.03+.071*u,1.42+.081*u,.016,23);
  };
  return a;
}
