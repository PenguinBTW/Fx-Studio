// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {T,node,disc,box,hoop,wire,sin,cos,PI,rose,mint,ivory,gold,ink,hit,s,spring,mix,clamp,type Set,type V3} from './studio';
import {pixelHeart} from './cast';

function cabinet(set:Set,p:T.Group,d:number){
  const a=node(p,d*.536,0,.065);
  box(a,ink,0,0,0,.539,.535,.238,.06,true);
  box(a,0xec3831,0,0,.112,.53,.519,.062,.094,true);
  for(const side of [-1,1]){
    box(a,ivory,0,.235*side,.15,.446,.009,.009,.363);
    for(const corner of [-1,1])disc(a,gold,.226*corner,.202*side,.146,.011,.01,.33);
  }
  const con=node(a);
  disc(con,0x101022,0,0,.15,.228,.056);
  hoop(con,gold,0,0,.178,.216,.011,.16);
  hoop(con,ivory,0,0,.178,.201,.004,.52);
  for(let i=0;i<9;i++)hoop(con,0x302e42,0,0,.165+i*.002,.083+i*.013,.0072);
  hoop(con,0x090d22,0,0,.184,.18,.012);
  disc(con,gold,0,0,.182,.091,.01);
  disc(con,0x68172c,0,0,.191,.084,.018);
  pixelHeart(con,.017).position.z=.206;
  set.moves.push(t=>{
    const k=spring((t-1.674)/.51,1.12);
    const punch=hit(t,2.063)+.8*hit(t,2.485)+hit(t,2.94)+1.15*hit(t,3.647)+.84*hit(t,4.233);
    a.position.x=d*(.153+.387*k);a.rotation.y=-d*(1-k)*PI*.92;
    con.scale.setScalar(.928+.173*punch);
    con.position.z=.035*punch+.18*(1-con.scale.z);
    a.scale.setScalar(.005+.995*clamp(k*1.2));
  });
}

export function boombox(set:Set){
  const mount=node(set.root,0,0,.172),casework=node(mount,0,.317,0);
  const voxels:{a:T.Mesh,x:number,y:number,side:number,i:number,j:number}[]=[];
  const mask=['001111000111100','011111101111110','111111111111111','111111111111111','111111111111111','111111111111111','011111111111110','001111111111100','000111111111000','000011111110000','000001111100000','000000111000000','000000010000000'];
  for(let j=0;j<13;j++)for(let i=0;i<15;i++)if(mask[j][i]==='1'){
    const rim=[mask[j-1]?.[i],mask[j+1]?.[i],mask[j][i-1],mask[j][i+1]].some(k=>k!=='1');
    const hot=(j===2&&(i===3||i===4))||(i===2&&(j===3||j===4));
    const c=rim?0x710929:hot?0xfff9ce:j<3?0xff6b6b:i+j>14||j>7?0xc50034:0xff1939;
    const a=box(mount,c,0,0,0,1,1,1,hot?2.2:rim?.095:.41,true);
    const side=i<7?-1:i>7?1:j%2?1:-1;
    voxels.push({a,x:(i-7)*.046,y:(6-j)*.046,side,i,j});
  }
  cabinet(set,casework,-1);cabinet(set,casework,1);
  box(casework,0x7a142b,0,0,0,.659,.57,.346,.086,true);
  box(casework,rose,0,0,.166,.58,.552,.073,.105,true);
  box(casework,ink,0,0,.193,.578,.502,.042,.18,true);
  box(casework,gold,0,.014,.216,.526,.346,.014,.18,true);
  box(casework,0x183441,0,.023,.223,.51,.313,.013,.153,true);
  for(const d of [-1,1]){
    const foot=box(casework,ink,d*.537,-.279,.07,.263,.08,.209,.04,true);
    set.moves.push(t=>{
      const k=s(1.801,1.919,t);
      foot.scale.y=.079*k;
      foot.visible=k>0;
    });
    box(casework,ink,d*.344,.34,0,.044,.18,.071);
    box(casework,gold,d*.344,.377,.04,.026,.117,.04,.15);
    disc(casework,gold,d*.344,.322,.066,.026,.011);
    disc(casework,ivory,d*.162,.068,.235,.058,.01);
    disc(casework,ink,d*.162,.068,.243,.043,.009);
    disc(casework,gold,d*.162,.068,.253,.025,.012);
    disc(casework,ink,d*.162,.068,.264,.009,.009);
    for(let j=0;j<3;j++)box(casework,0xffced2,d*.445,.286-.015*j,.079,.151,.009,.069);
  }
  box(casework,ink,0,.439,0,.735,.059,.081,.04,true);
  box(casework,gold,0,.452,.043,.708,.009,.012);
  box(casework,0x711025,0,.076,.244,.159,.056,.022,.084,true);
  for(let j=0;j<9;j++)box(casework,j>6?rose:mint,(j-4)*.015,.076,.26,.01,.027,.009,1.35);
  for(let i=0;i<12;i++)box(casework,i===0?rose:i===11?mint:ivory,(i-5.5)*.041,-.189,.235,.032,.045,.027,.16);
  for(let i=0;i<24;i++)box(casework,i%3?gold:ivory,(i-11.5)*.02,.214,.221,.006,i%3?.013:.026,.01,.51);
  const aerial=node(casework,.523,.246,0);
  box(aerial,0xb0bbb2,0,.312,0,.012,.628,.012);box(aerial,rose,0,.63,0,.035,.053,.039);
  const lamp=new T.PointLight(0xff3b1d,1,.994,2);mount.add(lamp);
  lamp.position.set(0,.34,.112);
  set.moves.push(t=>{
    const bounce=hit(t,.344,.18)+.64*hit(t,.856)+1.08*hit(t,1.226,.128);
    const k=s(1.464,2.06,t),beat=hit(t,2.95,.118)+hit(t,3.627,.102);
    lamp.intensity=.184+.36*bounce+.162*beat;
    casework.visible=t>1.547;
    casework.scale.setScalar(.01+.99*spring((t-1.546)/.551,.93));
    casework.position.y=.317+.034*beat+.092*sin(k*PI);
    casework.rotation.z=.041*sin(k*PI)+.018*beat;
    aerial.rotation.z=-.64*spring((t-1.97)/.45,1.78)+.056*sin(t*17)*beat;
    aerial.scale.y=.024+.906*s(1.911,2.391,t);
    for(const {a,x,y,i,j,side} of voxels){
      const u=s(1.525+.019*j,1.938+.017*j,t);
      const theta=(1-u)*(.202*sin(4.57*t)-.045);
      const h=.995+.176*bounce+.033*sin(t*6.2);
      a.position.set(mix(h*x*cos(theta),side*(.8-.012*(i%2)),u),
        mix(.35+.054*bounce+h*y+.02*sin(4*t),.317+y*.858,u)+(.051+.048*cos(i))*sin(PI*u),
        mix(.048-h*x*sin(theta)+.032*cos(y*8),-.01+.026*(i%7),u)+sin(PI*u)*cos(j*.78)*.094);
      a.scale.set(.046*h,.046*h,.173*(1-u)+.04);
      a.rotation.set(sin(u*PI)*.88,theta+side*u*PI*.5,.29*sin(PI*u));
      a.visible=u<1;
    }
  });
}

// Sheet music starts at a cone and bends through five different depths
// before curling in toward the listener.
function stave(j:number):V3[]{
  return [[.595,.317+j*.02,.436],[.947,.723+j*.035,.449],[1.373,.547+j*.047,.173],
    [1.873,.189+j*.038,.099],[2.51,.273+j*.031,.085],[2.914,.615+j*.022,-.08],[2.68,.754+j*.014,-.425]];
}

// The four words are the flags of notes. Their feet run on the actual
// score, even as the perspective changes from one side of the counter to the other.
export function sungNote(set:Set,slot:T.Group,word:number,start:number,end:number,em:number){
  const path=new T.CatmullRomCurve3(stave([-2,-1,1,0][word]).map(v=>new T.Vector3(...v)));
  const foot=node(set.root);
  const head=disc(foot,word===3?rose:ivory,0,0,0,.028,.019,.91);
  head.scale.x=.043;
  const rim=disc(foot,word===3?0x78213f:0x98471a,0,0,-.008,.033,.012,.25);
  rim.scale.x=.049;
  const stem=box(set.root,0xffce68,0,0,0,.009,1,.009,1.22);
  const joint=new T.Vector3(),delta=new T.Vector3(),up=new T.Vector3(0,1,0);
  const k0=[.076,.166,.273,.383][word];
  const cruise=[.403,.496,.56,.661][word];
  set.moves.push(t=>{
    const lift=s(start-.074,start+.047,t),release=s(end-.158,end+.039,t);
    const u=mix(k0,cruise,s(3.67,4.478,t));
    const tail=s(4.006,5.62,t);
    const size=lift*(1-release);
    foot.visible=stem.visible=size>.001;
    if(!foot.visible)return;
    path.getPointAt(Math.max(u,tail),foot.position);
    foot.rotation.z=.32;
    foot.scale.setScalar(.84+.23*hit(t,start,.082));
    joint.set(0,-em*.26,-em*.125);
    slot.localToWorld(joint);
    delta.subVectors(joint,foot.position).multiplyScalar(size);
    stem.scale.y=delta.length();
    stem.position.copy(foot.position).addScaledVector(delta,.5);
    stem.quaternion.setFromUnitVectors(up,delta.normalize());
    foot.scale.multiplyScalar(size);
  });
}
export function melody(set:Set){
  const staff=node(set.root);
  const lanes=[-2,-1,0,1,2].map(j=>{
    const controls=stave(j);
    const path=new T.CatmullRomCurve3(controls.map(v=>new T.Vector3(...v)));
    const a=wire(staff,j%2?0xff8e38:gold,controls,j?.003:.0048,j%2?.93:1.72,148);
    a.castShadow=false;
    return {a,path};
  });
  const sparks=Array.from({length:64},(_,i)=>{
    const b=node(staff);
    if(i%8===0){
      disc(b,ivory,0,0,0,.037,.017,1.41).scale.x=.052;
      box(b,gold,.047,.071,0,.012,.146,.017,1.84);
      box(b,gold,.071,.134,0,.054,.027,.017,1.84).rotation.z=-.334;
    }else box(b,i%3?gold:ivory,0,0,0,.012,.012,.012,3.95);
    return b;
  });
  set.moves.push(t=>{
    staff.visible=t>2.878&&t<5.64;
    if(!staff.visible)return;
    const k=s(2.878,4.736,t),tail=s(4.006,5.62,t);
    lanes.forEach(({a},i)=>{
      const begin=Math.floor(tail*148),end=Math.floor(clamp(k+(i-2)*.014*sin(PI*k))*148);
      a.geometry.setDrawRange(begin*48,Math.max(0,end-begin)*48);
    });
    sparks.forEach((b,i)=>{
      const u=clamp((t-2.878-.018*i)/1.763);
      b.position.copy(lanes[(i*3)%5].path.getPointAt(u));
      b.position.y+=i%8 ? .112*sin(i*3.733+u*8.1) : .024;
      b.rotation.z=.379+.16*sin(u*PI*4+i);
      const handoff=i%8?1:1-.85*s(3.33,3.7,t)*(1-s(4.37,4.73,t));
      b.scale.setScalar(Math.min(1,sin(PI*u)*4)*(1-.63*s(3.8,4.43,t))*handoff);
      b.visible=u>0&&u<1;
    });
  });
}
