// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,Set,T,type Node, type Stock,bake,ball,basic,box,canvas,card,contact,cut,dice,drum,flag,group,knock,mesh,mix,pipe,print,ring,s,sign,speckle,tau,turn} from '../../viopls_reel/stage';

export function studio(b:Bench) {
  const a=new Set(b,'#a1cdd5',.024,9,5850,3.23,1.39),p=a.scene;
  a.key.position.set(-5,9,6);
  a.scene.environmentIntensity=.67;
  const white=b.mat('#fff5de',.74),orange=b.mat('#ff5915',.41,.08),navy=b.mat('#163d55',.46,.26);
  const cyan=b.mat('#8ccbcf',.54,.08),glass=b.mat('#255677',.17,.46);
  const ground=group(p),cerulean=b.mat('#31788d',.83);
  box(ground,cerulean,0,-1.19,0,80,.42,80);
  for(let j=-18;j<=18;j++){
    box(ground,cyan,j*.91,-.976,0,.012,.008,36);
    box(ground,cyan,0,-.975,j*.91,36,.008,.012);
  }
  for(const d of [-1,1]){
    box(ground,white,0,-.95,d*5.49,16,.04,.063);
    for(let j=-48;j<=48;j++)box(ground,white,j*.148,-.95,d*5.39,.012,.012,j%5?.086:.167);
  }
  bake(ground);
  return {a,p,white,orange,navy,cyan,glass};
}

function outline(theta:number) {
  return 1+.069*Math.cos(theta*6+.2)+.103*Math.sin(theta*3)+.093*Math.sin(5*theta-1.6)+.027*Math.cos(theta*12);
}

function shape(m:Stock,p:Node,size:number,y:number,h:number) {
  const poly=new T.Shape();
  for(let j=0;j<160;j++) {
    const t=tau*j/160,r=size*outline(t);
    const x=r*Math.cos(t),z=r*Math.sin(t)*.772;
    if(j)poly.lineTo(x,z);else poly.moveTo(x,z);
  }
  poly.closePath();
  const g=new T.ExtrudeGeometry(poly,{depth:h,bevelThickness:.014,bevelSize:.016,bevelSegments:2});
  return mesh(p,g,m,0,y,0).rotateX(-Math.PI/2);
}

export function sea(b:Bench,p:Node,navy:Stock,shore=true) {
  const block=group(p),teal=b.mat('#16aabc',.22,.23);
  box(block,navy,0,-.73,0,9.04,.491,6.43,.111);
  box(block,b.paper,0,-.508,0,8.97,.08,6.39,.039);
  box(block,teal,0,-.245,0,8.914,.483,6.316,.059);
  const ink=canvas(2048,1448),rand=dice(307);
  const g=ink.createRadialGradient(1024,724,280,1024,724,1190);
  g.addColorStop(0,shore?'#a5f3de':'#44c9c9');g.addColorStop(.4,'#29bac2');g.addColorStop(1,'#0d678d');
  ink.fillStyle=g;ink.fillRect(0,0,2048,1448);
  for(let i=0;i<4600;i++){
    ink.fillStyle=i%3?'#f5fbed40':'#01649a20';
    ink.fillRect(2048*rand(),1448*rand(),7+rand()*34,1+3*rand());
  }
  if(shore)for(let k=0;k<20;k++){
    ink.beginPath();ink.strokeStyle=k%4?'#ffffff52':'#fffff9bf';ink.lineWidth=k%4?2:4;
    for(let j=0;j<=300;j++){
      const z=tau*j/300,r=224*(outline(z)*2.09+.11*k+.017*Math.sin(z*11+k));
      ink.lineTo(1024+r*Math.cos(z),724-r*Math.sin(z)*.772);
    }
    ink.stroke();
  }
  ink.lineWidth=3;ink.strokeStyle='#cbece7';ink.strokeRect(38,38,1972,1372);
  speckle(ink,18);
  return card(block,b.label(ink),0,.003,0,8.84,6.24,true);
}

export function palm(b:Bench,p:Node,x:number,y:number,z:number,h:number) {
  const tree=group(p,x,y,z);
  tree.scale.setScalar(h);
  const brown=b.mat('#bc7435'),green=b.mat('#257865',.75),light=b.mat('#7bad59',.73);
  for(let j=0;j<10;j++){
    drum(tree,brown,.19*(j/10)**1.4,j*.077+.038,0,.042-j*.0013,.086,.03-j*.0012).rotation.z=-.24;
  }
  for(let i=0;i<11;i++){
    const leaf=group(tree,.168,.75,0);leaf.rotation.y=tau*i/11;
    const geo=new T.PlaneGeometry(1,1,2,18);
    const v=geo.attributes.position,uv=geo.attributes.uv;
    for(let j=0;j<v.count;j++){
      const u=uv.getY(j),d=uv.getX(j)-.5;
      v.setXYZ(j,u*(i%2?.62:.53),.22*Math.sin(u*3.7)+u*(i%3-.91)*.21-.127*Math.abs(d)*Math.sin(Math.PI*u),
        d*(j%2?.157:.217)*Math.sin(u*Math.PI));
    }
    geo.computeVertexNormals();light.side=green.side=T.DoubleSide;
    mesh(leaf,geo,i%2?light:green);
  }
  bake(tree);
}

function island(b:Bench,p:Node,white:Stock) {
  const rock=group(p);
  const sand=b.mat('#ffdf98',.71),pale=b.mat('#fff2b6'),moss=b.mat('#8bac63'),stone=b.mat('#d09b5f');
  for(let j=0;j<11;j++) {
    const o=shape([white,pale,sand,sand,stone,pale,moss,moss,pale,moss,moss][j],rock,2.25-j*.157,j*.069-.039,.052);
    o.position.x=-.026*j;o.position.z=-.037*j;
  }
  palm(b,rock,-1.23,.27,.29,1.32);palm(b,rock,1.22,.26,-.21,.95);palm(b,rock,-.98,.286,.57,.71);
  const rand=dice(951);
  for(let j=0;j<68;j++){
    const t=rand()*tau,r=.7+1.26*rand();
    mesh(rock,new T.DodecahedronGeometry(.044+.12*rand()),j%3?white:stone,r*Math.cos(t)-.086,
      .076+.32*(2-r),r*Math.sin(t)*.68-.13);
  }
  bake(rock);
  return rock;
}

function emblem(b:Bench) {
  const c=canvas(1024,614);c.fillStyle='#ff5817';c.fillRect(0,0,1024,614);
  c.fillStyle='#ffedc7';c.beginPath();c.arc(431,269,168,0,tau);c.fill();
  c.beginPath();c.moveTo(0,563);c.lineTo(525,243);c.lineTo(737,386);c.lineTo(1024,278);
  c.lineTo(1024,614);c.lineTo(0,614);c.closePath();c.fillStyle='#183850';c.fill();
  c.beginPath();c.moveTo(0,593);c.lineTo(429,412);c.lineTo(665,503);c.lineTo(1024,412);c.lineTo(1024,614);
  c.lineTo(0,614);c.closePath();c.fillStyle='#b8f0e1';c.fill();
  speckle(c,61);return b.label(c);
}

export function pacific(b:Bench) {
  const {a,p,navy,orange,white}=studio(b);
  sea(b,p,navy);
  const rock=island(b,p,white);
  const pole=group(p,-.17,.68,-.31);
  drum(pole,navy,0,1.36,0,.039,2.72,.028);
  ball(pole,b.edge,0,2.73,0,.071);
  drum(pole,white,0,.103,0,.153,.229,.087);
  const fly=flag(pole,emblem(b),0,2.066,0,1.87,1.12);
  const boat=group(p);
  ball(boat,white,0,.035,0,.293,.109,.124);
  drum(boat,navy,0,.29,0,.011,.58);
  cut(boat,orange,'M -.018 .125 L -.018 .56 L -.247 .131 Z',.009,.004);
  cut(boat,white,'M .025 .125 L .025 .48 L .192 .14 Z',.009,.004);
  for(const d of [-1,1])pipe(boat,white,[[-.13,.017,d*.062],[-.44,.015,d*.126],[-.82,.018,d*.27]],.009,13);
  const wave=Array.from({length:3},()=>ring(p,basic('#d4fff8',1.52),0,.017,0,1,.012));
  a.play=(t,i,u)=>{
    const early=i<2;
    const pop=early?1:s(32.66,34.94,t);
    const plant=early?1:s(35.49,36.6,t);
    fly(t,early?1:.012+.988*s(36.31,37.52,t));
    rock.position.y=(1-pop)*3.96+(early?0:.156*knock(t,34.94,4.2));
    rock.rotation.y=.41*(1-pop);
    pole.position.y=.68+rock.position.y;
    pole.visible=plant>0;
    pole.scale.y=.001+plant;
    const theta=-.78+t*.223;
    boat.position.set(2.93*Math.sin(theta),.025+.011*Math.sin(5*t),2.14*Math.cos(theta));
    boat.rotation.y=theta;boat.rotation.z=.06*Math.sin(t*4.31);
    wave.forEach((g,j)=>{
      const r=s(34.41+j*.18,35.84+j*.18,t);
      g.visible=r>0 && r<1;g.rotation.x=Math.PI/2;
      g.scale.set(1.08+r*2.91,1.01+r*1.93,1-r);
    });
    if(i===0)a.look([.67-.6*u,2.45-1.25*u,-.24],2.49+2.67*u,66,.51-.72*u,.19+.2*u,-.037+.04*u,19);
    if(i===1)a.look([0,1.1-.76*u,0],5.58+3.01*u,46,-.21-.34*u,.51+.55*u,.034,21);
    if(i===9)a.look([0,.74+1.32*(1-pop),0],8.49-4.78*u,45,-.23+.69*u,1.32-.91*u,.054,18);
    if(i===10)a.look([.33+.37*u,2.4+.26*u,-.31],3.26-1.38*u,77,.46-.88*u,.26-.22*u,.033,24);
  };
  return a;
}

export function kit(b:Bench) {
  const {a,p,navy,orange,cyan,white}=studio(b);
  const model=group(p),cutout=group(model,-1.49,.09,0);
  box(model,white,0,-.48,0,9.21,.946,5.76,.13);
  box(model,navy,0,.014,0,8.88,.039,5.46,.019);
  shape(cyan,cutout,2.29,0,.042);shape(navy,cutout,2.17,.049,.046);
  const rock=island(b,model,white);
  card(model,sign(b,'ISLAND KIT','#ff641e','#fff7db','900 Wide',true),2.53,.091,-1.92,3.34,.92,true);
  const banner=group(model,2.47,.164,.174);
  card(banner,emblem(b),0,0,0,2.43,1.457,true);
  drum(banner,white,-1.26,0,.569,.038,2.99).rotation.x=Math.PI/2;
  for(const d of [-1,1]){
    box(model,cyan,2.47+d*1.64,.098,.569,.056,.056,3.08);
    box(model,cyan,2.47,.098,.569+d*1.54,3.32,.056,.056);
  }
  for(let j=0;j<4;j++)box(model,orange,1.85+j*.44,.098,1.53,.255,.086,.32,.038);
  a.play=(t,i,u)=>{
    const rise=s(29.84,32.83,t);
    rock.position.set(-1.49-rise*.68,.237+rise*3.96,0);rock.rotation.y=rise*.41;
    banner.rotation.y=.16*Math.sin(t*1.89)*rise;
    a.look([-.14-1.45*u,.19+2.82*rise,0],6.84+.64*rise,60,.13-.4*u,1.42-.37*u,-.081,22);
  };
  return a;
}

export function rig(b:Bench){
  const {a,p,navy,white,orange,cyan}=studio(b);
  const cradle=group(p),upper=group(p);
  box(cradle,navy,0,-.827,0,9,.28,6.55,.097);
  const water=new T.MeshPhysicalMaterial({color:'#24abb9',metalness:.12,roughness:.24,transparent:true,opacity:.43,depthWrite:false});
  box(cradle,water,0,.065,0,8.96,1.53,6.49,.04);
  for(const d of [-1,1]){
    box(cradle,cyan,0,.829,d*3.214,8.95,.031,.032);
    box(cradle,cyan,d*4.446,.829,0,.031,.031,6.46);
    for(const j of [-1,1]) {
      drum(cradle,white,j*1.54,.414,d*.87,.17,2.19);
      drum(cradle,orange,j*1.54,1.38,d*.87,.197,.23);
      box(cradle,navy,0,.39,d*.87,3.46,.087,.094).rotation.z=j*.45;
      box(cradle,navy,d*1.54,.39,0,.079,.087,2.13).rotation.x=j*.62;
    }
  }
  box(upper,navy,0,0,0,4.27,.356,2.75,.066);
  box(upper,white,0,.166,0,4.32,.166,2.754,.047);
  for(let j=0;j<3;j++) {
    box(upper,j%2?navy:orange,-1.39,.54,j*.64-.65,1.04,.56,.553,.019);
    drum(upper,white,1.38,.56,j*.64-.65,.266,.67);
  }
  ring(upper,orange,0,.258,0,.719,.037).rotation.x=Math.PI/2;
  for(const d of [-1,1])box(upper,navy,d*.222,.254,0,.092,.025,.663);
  box(upper,navy,0,.254,0,.46,.025,.084);
  card(upper,sign(b,'LAW OF THE SEA','#183c50','#fffbe5','900 Wide'),0,-.015,1.388,3.1,.295);
  a.play=(t,i,u)=>{
    upper.position.y=1.612+2.06*(1-s(45.31,47.61,t))+.056*knock(t,47.61);
    if(i===13)a.look([0,3.64-2.04*s(45.31,47.61,t),.37],3.64+.41*u,50,-.56+.51*u,.37-.207*u,0,23);
    if(i===14)a.look([0,1.39-.74*u,0],4.16+1.44*u,38,.19+.47*u,.34-.29*u,.026,21);
  };
  return a;
}

export function estate(b:Bench){
  const {a,p,navy,white,orange,glass}=studio(b);
  const field=group(p,0,0,-.77),house=group(field),roof=group(field);
  box(field,white,0,-.16,0,4.85,.39,3.26,.057);
  box(field,b.mat('#90af77'),0,.01,0,4.75,.099,3.15,.026);
  box(field,white,0,.079,.96,.72,.062,1.41);
  for(let j=0;j<5;j++)box(field,navy,0,.111,.68+.201*j,.715,.006,.012);
  for(let j=0;j<11;j++)box(field,white,-.32+j*.064,.284,1.57,.039,.345,.082,.012);
  box(field,white,0,.321,1.56,.734,.045,.133);
  for(const d of [-1,1]){
    box(field,white,d*2.32,.197,0,.074,.28,3.14);
    box(field,white,d*1.36,.197,1.56,1.96,.28,.088);
    palm(b,field,d*1.69,.058,d*.51+.246,1.13);
    for(const z of [-.74,.27,.68])ball(field,b.enamel,d*2,.203,z,.19,.18,.19);
  }
  box(house,white,0,.623,-.239,2.39,1.23,1.62,.04);
  box(house,glass,0,.435,.582,.485,.876,.037);
  ball(house,b.edge,.151,.48,.623,.042);
  box(house,navy,0,.955,.71,.73,.105,.46,.022);
  box(house,b.edge,0,.713,.609,.301,.057,.018);
  for(const d of [-1,1]){
    box(house,glass,d*.804,.583,.582,.475,.493,.035);
    box(house,navy,d*.804,.88,.645,.543,.044,.217);
    box(house,white,d*.804,.577,.61,.027,.476,.021);
    box(house,white,d*.804,.577,.61,.46,.028,.021);
    box(house,orange,d*.804,.325,.669,.55,.131,.18,.018);
    for(let j=-2;j<=2;j++)ball(house,b.enamel,d*.804+j*.093,.397,.665,.074,.069,.067);
    for(let j=0;j<4;j++)box(house,glass,d*1.195,.67,.17-j*.33,.022,.394,.255);
    box(roof,orange,0,1.437,-.24+d*.486,2.71,.13,1.11,.023).rotation.x=.426*d;
    for(let j=-9;j<=9;j++)drum(roof,orange,.14*j,1.49,-.24+d*.486,.039,1.096).rotation.x=Math.PI/2+.426*d;
  }
  box(roof,white,.883,1.59,-.623,.241,.753,.22);
  const invoice=group(p,0,-.43,.37);
  box(invoice,white,0,-.088,0,6.35,.167,7.81,.031);
  card(invoice,sign(b,'PROPERTY TAX','#fff5dc','#172b3a','900 Wide'),0,.002,2.05,5.352,.74,true);
  card(invoice,sign(b,'DUE','#ff671e','#fff5da','900 Wide',true),1.54,.004,2.96,2.27,.723,true);
  card(invoice,sign(b,'PARCEL  01','#fff5dc','#172b3a','900 Wide'),-1.193,.008,2.736,2.963,.314,true);
  for(let j=-16;j<=16;j++)box(invoice,navy,.172*j,.003,1.482,.103,.012,.016);
  for(let j=0;j<66;j++)box(invoice,navy,-2.65+.045*j,.003,3.186,.014+(j*j%7)*.004,.011,.27);
  for(const d of [-1,1]){
    box(invoice,navy,d*2.943,.006,2.39,.016,.018,2.04);
    for(let j=-7;j<=7;j++)drum(invoice,navy,d*3.086,.001,.421*j,.049,.019);
  }
  a.play=(t,i,u)=>{
    house.position.y=1.76*(1-s(52.3,53.18,t));
    roof.position.y=2.66*(1-s(53.05,54.16,t))+.029*knock(t,54.16);
    invoice.position.z=.38-2.75*(1-s(55.42,57.54,t));
    if(i===15)a.look([0,.96,-.55],4.31-.81*u,55,-.56+.66*u,.32+.18*u,-.032,22);
    if(i===16){
      const reveal=s(55.27,58.4,t);
      a.look([0,.61-.94*reveal,-.12+2.6*reveal],4.12+.36*u,72,.1-.13*u,.51+.76*reveal,-.016,26);
    }
  };
  return a;
}
