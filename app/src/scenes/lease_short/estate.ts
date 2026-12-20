// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,T,bake,ball,box,card,dice,drum,group,mesh,pipe,s,sign,type Node,type Stock,type XYZ} from '../viopls_reel/stage';
import {palm,sea,studio} from '../island_pilot/sets/model';
import {take} from '../viopls_reel/portrait';

export {line,contract} from './payroll';

function coast(p:Node,m:Stock,h:number,expand:number){
  const land=new T.Shape();
  land.moveTo(-4.34,3.02);
  land.lineTo(4.34,3.02);
  land.lineTo(4.34,-.22-expand);
  land.bezierCurveTo(3.7,-.42-expand,3,-.16-expand,2.6,-.91-expand);
  land.lineTo(2.1,-1.83-expand);
  land.lineTo(1.19,-1.95-expand);
  land.lineTo(-1.23,-1.95-expand);
  land.bezierCurveTo(-2.62,-2.02-expand,-2.31,-1.12-expand,-3.31,-1.38-expand);
  land.lineTo(-4.34,-1.14-expand);
  land.closePath();
  mesh(p,new T.ExtrudeGeometry(land,{depth:.061,bevelThickness:.007,bevelSize:.01,bevelSegments:2}),m,0,h,0).rotation.x=-Math.PI/2;
}

function facade(g:Node,m:Stock,w:number,h:number,depth:number,n:number){
  for(let j=0;j<n;j++){
    const x=w*((j+.5)/n-.5);
    box(g,m,x,h*.63,depth*.5,.58*w/n,h*.39,.023);
  }
}

export function site(b:Bench){
  const {a,p,orange,glass,navy,white,cyan}=studio(b);
  if(a.scene.fog && 'density' in a.scene.fog)a.scene.fog.density=.005;
  sea(b,p,navy,false);
  const shore=group(p),mint=b.mat('#86ae82',.74),clay=b.mat('#ecc28e',.71);
  const street=b.mat('#788785',.8),blue=b.mat('#0061a7',.38,.12),rng=dice(512);
  coast(shore,clay,.016,.294);coast(shore,white,.091,.143);coast(shore,mint,.166,0);
  const base=.236,plan=group(shore,0,base,0);
  for(const z of [-1.68,.025]){
    box(plan,street,0,0,z,8.58,.027,.29);
    for(let i=-17;i<=17;i++)box(plan,white,i*.244,.017,z,.13,.008,.021);
  }
  for(const x of [-1.51,1.51]){
    box(plan,street,x,.003,-.62,.248,.03,4.73);
    for(let j=-9;j<=9;j++)box(plan,white,x,.022,j*.242-.62,.012,.007,.117);
  }
  for(const d of [-1,1]){
    const k=group(plan,d*2.57,0,-2.29);
    for(let j=0;j<3;j++){
      const block=group(k,(j-1)*.676,0,0);
      const h=.24+.48*rng();
      box(block,white,0,h/2,0,.53,h,.68,.016);facade(block,glass,.53,h,.68,3);
      box(block,cyan,0,h+.031,0,.58,.062,.71,.011);
    }
    for(let j=0;j<2;j++)palm(b,plan,d*(3.69+.39*j),.02,.26-.024*j,.58+.2*rng());
  }
  for(let j=-2;j<=2;j++){
    box(plan,clay,j*.55,-.077,2.263,.48,.106,.89,.02);
    for(const k of [-1,1])drum(plan,navy,j*.55+.173*k,-.075,2.58,.033,.29);
  }
  const parcel=group(p,0,base,1.034);
  box(parcel,blue,0,.077,0,2.53,.154,1.57,.048);
  for(const d of [-1,1]){
    box(parcel,white,d*1.19,.159,0,.02,.01,1.46);
    box(parcel,white,0,.159,d*.72,2.39,.01,.02);
  }
  const lettering=card(parcel,sign(b,'LEASE','#005598','#fff3da','900 Wide'),0,.16,.444,1.66,.48,true);
  const court=group(parcel,0,.158,-.23);
  box(court,white,0,.05,0,1.76,.1,.72,.019);
  box(court,navy,0,.296,-.113,1.38,.46,.31);
  for(let j=-2;j<=2;j++)drum(court,white,j*.324,.314,.19,.069,.437,.061);
  box(court,white,0,.551,0,1.67,.081,.69,.017);
  const pediment=new T.Shape();
  pediment.moveTo(-.799,0);pediment.lineTo(.799,0);pediment.lineTo(0,.263);pediment.closePath();
  mesh(court,new T.ExtrudeGeometry(pediment,{depth:.653,bevelEnabled:false}),white,0,.592,-.33);
  drum(court,b.metal,0,.691,.337,.061,.023).rotation.x=Math.PI/2;
  bake(court);
  const civic=[-1,1].map(d=>{
    const g=group(p,d*2.71,base,-.775);
    box(g,white,0,.328,0,1.74,.65,.852,.024);
    facade(g,glass,1.74,.65,.85,8);
    box(g,navy,0,.16,.437,.28,.322,.03);
    box(g,cyan,0,.671,0,1.882,.073,.97,.016);
    if(d===1){
      for(const r of [0,Math.PI/2])box(g,b.red,0,.724,0,.64,.035,.193).rotation.y=r;
      for(const r of [0,Math.PI/2])box(g,b.red,0,.493,.45,.263,.075,.016).rotation.z=r;
    }else{
      box(g,white,0,.798,0,.421,.341,.538);
      for(const k of [-1,1])box(g,navy,k*.13,1.022,0,.349,.041,.603).rotation.z=-.47*k;
      drum(g,navy,0,.851,.286,.119,.035).rotation.x=Math.PI/2;
      drum(g,white,0,.851,.305,.093,.008).rotation.x=Math.PI/2;
      box(g,navy,0,.88,.316,.018,.072,.01);
      box(g,navy,.025,.847,.316,.069,.014,.01);
    }
    for(let j=-2;j<=2;j++)box(g,white,j*.117,.043,.703,.065,.012,.26);
    bake(g);return g;
  });
  const poles=Array.from({length:6},(_,j)=>{
    const o=group(p,-1.306,base,-2.63+j*.795);
    drum(o,navy,0,.51,0,.027,1.018,.02);
    box(o,navy,0,.982,0,.29,.046,.057);
    for(const d of [-1,1])drum(o,white,d*.119,1.042,0,.027,.085);
    bake(o);return o;
  });
  const cable=group(p,-1.306,base+1.093,-2.63);
  for(const d of [-1,1]){
    const points:XYZ[]=Array.from({length:11},(_,j)=>[d*.119,j%2?-.079:0,.3975*j]);
    pipe(cable,navy,points,.011,92);
  }
  const sheds=Array.from({length:4},(_,j)=>{
    const x=.59*(j%2?1:-1),z=j<2?-.824:-2.396;
    box(plan,clay,x,.012,z,1.114,.036,1.12,.027);
    const g=group(p,x,base+.033,z),roof=group(g,0,.447,0);
    const walls=group(g);
    for(const d of [-1,1]){
      box(walls,white,d*.47,.22,0,.064,.444,.964);
      box(walls,white,0,.22,d*.47,.946,.444,.064);
    }
    box(walls,navy,0,.166,.51,.585,.333,.029);
    for(let k=0;k<8;k++)box(walls,glass,0,.021+.04*k,.527,.551,.012,.011);
    for(let k=-1;k<=1;k++){
      box(roof,orange,k*.333,.061,0,.375,.071,1.06,.01).rotation.z=.47;
      box(roof,glass,k*.333+.16,.044,0,.031,.204,1.04);
      for(let v=-4;v<=4;v++)box(roof,orange,k*.333,.106,v*.105,.372,.022,.022).rotation.z=.47;
    }
    drum(roof,navy,.368,.318,-.358,.083,.477,.059);
    drum(roof,white,.368,.518,-.358,.064,.064);
    bake(walls);bake(roof);
    return {g,roof};
  });
  const seal=group(p,0,1.32,-1.68);
  box(seal,navy,0,0,0,2.35,.069,.379,.032);
  card(seal,sign(b,'STATE OWNED','#12364a','#fff4d7','900 Wide',true),0,.038,0,2.32,.372,true);
  bake(shore);
  const order=['coast','room','grant','power','zone','law','trap','factories','objection','takeover','sheds','decade','exit'];
  return take(a,(a,id,u,mm)=>{
    const index=order.indexOf(id),clock=index+u;
    civic.forEach((g,j)=>{
      g.visible=clock>=2.04+.43*j;
      g.scale.y=.001+.999*s(2.04+.43*j,2.48+.43*j,clock);
    });
    poles.forEach((g,j)=>{
      g.visible=clock>=3+.092*j;
      g.scale.y=.001+.999*s(3+.092*j,3.31+.092*j,clock);
    });
    cable.visible=clock>=3.77;
    cable.scale.z=.001+.999*s(3.77,3.99,clock);
    parcel.position.y=base+.327*Math.sin(Math.PI*s(4,5,clock));
    lettering.visible=clock>=4;
    lettering.scale.x=.001+.999*s(4,4.36,clock);
    court.visible=clock>=5.05;court.scale.y=.001+.999*s(5.05,5.76,clock);
    sheds.forEach(({g,roof},j)=>{
      const rise=s(7+.17*j,7.412+.17*j,clock);
      g.visible=rise>0;
      g.scale.y=Math.max(.002,rise);
      const remove=s(12+.118*j,12.54+.118*j,clock);
      g.position.y=base+.033+12*remove;
      roof.position.y=.447+12*(id==='sheds'?s(.029*j,.43+.091*j,u):0);
    });
    seal.visible=id==='takeover';
    seal.position.y=.287+6.4*(1-s(0,.6,u));
    let target:XYZ=[0,.31,.84],h=7.55+3.94*u,yaw=.41-.69*u,pitch=.78+.32*u;
    switch(id){
      case 'room':h=10.9+2.46*u;target=[0,.39,-.09];pitch=1.17-.64*u;break;
      case 'grant':target=[-2.68+5.36*s(.29,.73,u),.49,-.56];h=4.71+1.61*Math.sin(Math.PI*u);pitch=.59+.24*u;break;
      case 'power':target=[-1.29,.89,-2.14+2.42*u];h=5.97-.71*u;pitch=.29+.16*u;break;
      case 'zone':case 'law':h=id==='zone'?7.45-1.14*u:6.29-1.36*u;target=[0,.76,1.14];pitch=id==='zone'?1.39-.36*u:.71-.43*u;break;
      case 'trap':target=[0,.58,1.14-2.62*u];h=6.29+3.11*u;break;
      case 'factories':target=[0,.45,-.51*u];h=9.69-.65*u;pitch=1.15-.38*u;break;
      case 'objection':case 'decade':h=9.27+2.91*u;target=[0,.56,-.33];pitch=.68+.49*u;break;
      case 'takeover':case 'sheds':h=8.31-1.11*u;target=[0,.36,-1.52];pitch=id==='sheds'?.61+.37*u:1.26;break;
      case 'exit':target=[0,.44,-.41];h=8.41+2*u;pitch=.91-.49*u;break;
    }
    a.look(target,h,mm,yaw,pitch,.046-.094*u,17);
  });
}
