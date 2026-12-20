// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { bell, cos, exp, gate, group, L, lathe, lit, max, mesh, paint, PI, ring, rnd, S, sin, tau, V, Workshop, type Root } from './craft';
import { type Actor, type pastry } from './actor';
import { steamer } from './shop';
import score from './score.json';

const targets={
  low:V(-1.063,.67,1.095),high:V(1.063,.63,1.095),skin:V(0,.465,1.404),lid:V(1.457,1.182,.388)
};
type Voice=keyof typeof targets;
const strokes=score.drums.map(([f,side,key])=>({f:Number(f),side:Number(side),key:key as Voice}));
strokes.push({f:score.echo,side:1,key:'high'});
export const thump=(f:number)=>strokes.reduce((a,b)=>max(a,bell(f-b.f-1.7,3.38)),0);

function crockery(w:Workshop,scene:Root){
  const enamel=paint(0xfff6cb,68,0xd6ebec);
  const cobalt=paint(0x134590,46,0xaccadb);
  const dark=paint(0x572319);
  const pots=(Object.keys(targets) as Voice[]).map((key,i)=>{
    const stand=group(scene),g=group(stand);
    const p=targets[key];
    if(key==='lid'){
      w.bar(stand,w.brass,V(0,.035),V(0,p.y-.02),.034);
      w.oval(stand,dark,0,.085,0,.18,.071,.153);
      lathe(g,w.gold,[[0,.064],[.127,.046],[.159,.015],[.437,-.044],[.453,-.052],[.421,-.075],[0,.028]]);
      ring(g,w.brass,.419,-.051,.012);
      for(let j=0;j<8;j++)ring(g,w.gold,.19+.03*j,.01-.006*j,.006);
      w.oval(g,dark,0,.069,0,.063,.045,.059);
    }else{
      const m=i===0?cobalt:i===1?w.scarlet:dark;
      const r=i===2?.525:.478;
      lathe(g,enamel,[[0,-p.y],[.241,-p.y],[.26,-p.y+.114],[.36,-p.y+.18],
        [r-.023,-.184],[r,-.016],[r-.012,.002],[0,.002]]);
      ring(g,m,r,-.039,.032);ring(g,w.gold,r,-.004,.013);
      ring(g,m,r-.019,-.144,.014);ring(g,m,.25,-p.y+.057,.018);
      if(i!==2){
        for(let j=0;j<18;j++){
          const a=tau*j/18,d=group(g);
          d.rotation.y=a;
          w.oval(d,m,0,-.254,.417,.045,.076,.016).rotation.x=-.33;
        }
      }else{
        for(let j=0;j<14;j++){
          const a=group(g);
          a.rotation.y=tau*j/14;
          w.box(a,w.scarlet,0,-.169,.507,.106,.132,.022).rotation.x=-.27;
          w.oval(a,w.gold,0,-.155,.527,.018,.022,.015);
        }
      }
    }
    w.shadow(stand,0,.011,0,1.12,.91);
    return (f:number)=>{
      const start=[314,326,335,339][i];
      const come=gate(start,start+20,993+i*3,1018+i*3,f);
      stand.visible=come>0;
      if(!stand.visible)return;
      stand.position.copy(p);stand.position.y=0;
      stand.position.z+=(1-come)*(i===2?3.5:.6);
      stand.position.x+=i===2?0:(1-come)*(i===0?-3.5:3.5);
      stand.rotation.y=(1-come)*.7;
      const age=strokes.reduce((n,s)=>s.key===key&&s.f<=f?Math.min(n,f-s.f):n,999);
      const ring=sin(age*.9)*exp(-age/9);
      g.rotation.z=key==='lid'?-.149+.32*ring:.046*ring;
      g.position.y=p.y-(key==='lid'?.074:.038)*ring;
    };
  });
  return (f:number)=>pots.forEach(p=>p(f));
}

function lacquer(w:Workshop,parent:Root){
  const g=group(parent);
  mesh(g,new T.CylinderGeometry(.089,.043,2.32,24),w.scarlet,0,1.16);
  w.oval(g,w.scarlet,0,0,0,.043,.038,.043);
  w.oval(g,w.gold,0,2.319,0,.087,.027,.087);
  for(const h of [.31,.392,1.97,2.117,2.19])
    mesh(g,new T.CylinderGeometry(.045+h*.0201,.045+h*.0201,h===1.97?.099:.031,22),w.gold,0,h);
  return g;
}

// Coordinates are given from the diner's side. The same two meshes are
// controlled by the customer, then by the two mitten sockets, then gravity.
function pair(w:Workshop,scene:Root,hero:Actor){
  const sticks=[-1,1].map(side=>({side,model:lacquer(w,scene)}));
  const up=V(0,1);
  return (f:number,air:number)=>{
    const time=f>1049?f-1080:f;
    const poke=score.miss.reduce((k,n)=>max(k,gate(n-14,n,n+1,n+14,time)),0);
    const turn=S(226,240,time),give=S(1017,1035,f);
    const leadX=.468*bell(time-15,11)-.468*bell(time-45,12)
      +.474*bell(time-135,11)-.474*bell(time-165,11);
    for(const [i,{side,model}] of sticks.entries()){
      const paw=V(.976*side,.716,.434);
      const wait=gate(680,703,804,878,f);
      paw.y+=.31*wait+.062*sin(f*.165+side);
      const click=max(bell(f-300,4.1),bell(f-330,4.1));
      const lift=gate(239,269,281,300,f);
      const spread=side*(.27+.13*sin(f*.127+side)+.08*wait);
      const dir=V(spread,1,.289).normalize();
      const twirl=gate(240,246,287,292,f);
      if(twirl){
        const u=S(242,290,f);
        const angle=side*(tau*u+.227);
        dir.set(sin(angle),cos(angle),.375+.75*sin(PI*u)).normalize();
      }
      paw.x-=side*.115*click;
      paw.y+=.25*lift+.18*click;
      dir.lerp(V(-paw.x,1.036,.34+.103*side).normalize(),click).normalize();
      const tip=paw.clone().addScaledVector(dir,1.394);
      for(const s of strokes){
        if(s.side!==side)continue;
        const local=f-s.f;
        if(local< -11||local>11)continue;
        const q=targets[s.key].clone();
        if(s.key==='skin')q.x=side*.106;
        if(s.key==='lid'){q.x-=.214;q.y+=.04;}
        const touch=gate(-10,0,.02,9,local);
        const h=V(side*(s.key==='skin'?.612:.88),s.key==='lid'?.766:.722,.58);
        paw.lerp(h,touch);
        // The pivot advances through the player's fist as he chokes up.
        tip.lerp(q,touch);
        tip.y+=sin(Math.PI*touch)*.126;
      }
      const reach=L(1.213,.168,poke);
      const early=gate(-19,-8,7,15,time)*(1-poke);
      const fall=1-S(-19,9,time);
      const dropY=.056+(1-poke)*(.95-.28*early)+fall*.69;
      const narrow=V(leadX+side*L(reach,.935,turn),L(dropY,.473,turn),L(.82,.454,turn));
      const line=V(side*(.275+poke*.104),1,.67).normalize();
      const loose=V(.948*side,.527+.27*alarmPose(time)+air,.392);
      loose.x+=side*(.084*sin(f*.27)+.062*air);
      const spin=S(1014,1044,f);
      if(f>1014){
        paw.y+=S(1014,1026,f)*.49;
        const r=side*(.291+tau*spin);
        tip.copy(paw).addScaledVector(V(sin(r),cos(r),.461).normalize(),1.38);
        loose.y=1.25-.62*S(1023,1064,f);
      }
      const power=gate(239,258,1025,1048,f);
      const caught=gate(214,240,1021,1048,f);
      const thin=paw.clone().lerp(tip,-.203);
      const high=tip.clone();
      const returnArc=2.68*gate(1020,1042,1048,1073,f);
      const top=narrow.clone().addScaledVector(line,2.32);
      thin.lerp(narrow,1-power);high.lerp(top,1-power);
      if(f>=1033&&f<=1049){thin.y+=returnArc;high.y+=returnArc;}
      else if(f>1020&&f<1033||f>=1050){thin.y+=returnArc;high.y+=returnArc;}
      model.position.copy(thin);
      model.quaternion.setFromUnitVectors(up,high.clone().sub(thin).normalize());
      model.scale.set(1,high.distanceTo(thin)/2.32,1);
      const local=hero.root.worldToLocal(paw);
      loose.lerp(local,caught);
      hero.grip(i,loose.x,loose.y,loose.z);
    }
  };
}

const alarmPose=(f:number)=>1-S(107,177,f);

function strikes(scene:Root){
  const mat=lit(0xffdc49,1.7);
  const bursts=Array.from({length:2},()=>Array.from({length:9},(_,i)=>{
    const flare=mesh(scene,new T.OctahedronGeometry(1),i%3?mat:lit(0xfffcd0,1.7));
    return flare;
  }));
  return (f:number)=>{
    const cues=strokes.filter(v=>v.f<=f&&f<v.f+9);
    for(const [j,sparks] of bursts.entries())for(const [i,spark] of sparks.entries()){
      const cue=cues[j];
      spark.visible=!!cue;
      if(!cue)continue;
      const u=(f-cue.f)/9,angle=PI*(.07+.86*i/8);
      const dist=.077+.421*u*(1+rnd(i+cue.f));
      spark.position.copy(targets[cue.key]);
      spark.position.x+=cos(angle)*dist;
      spark.position.y+=sin(angle)*dist;
      spark.position.z+=rnd(44+i)*.13;
      spark.rotation.z=angle-PI/2;
      spark.scale.setScalar(.035*(1-u));spark.scale.y*=3.34;
    }
  };
}

export function band(w:Workshop,scene:Root,hero:Actor){
  const kit=crockery(w,scene),play=pair(w,scene,hero),pop=strikes(scene);
  return (f:number,air:number)=>{kit(f);play(f,air);pop(f);};
}

export function gallery(w:Workshop,scene:Root,make:ReturnType<typeof pastry>){
  const rack=group(scene,0,0,-3.26);
  const players=[];
  for(let row=0;row<3;row++){
    const n=row===0?4:3;
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*(row?1.55:1.4),y=.274+1.162*row;
      const baby=row===2&&j===1;
      const box=group(rack,x,y,row===0?.42:-.31*row);
      steamer(w,box,.691,1.18);
      const scale=baby?.459:.595;
      const a=make(box);
      a.root.scale.setScalar(scale);
      const rods=[-1,1].map(side=>({side,stick:lacquer(w,box)}));
      players.push((f:number)=>{
        const nudge=gate(711+row*4,741,934,960,f);
        const late=score.late;
        const beat=baby?bell(f-late-1,3):score.answer.reduce((s,c)=>s+bell(f-c-1,3),0);
        const squint=baby?bell(f-907,2.52):bell(f-794-row*2,2.7);
        const glance=gate(810,836,932,956,f);
        const hop=(baby?.025:.148)*beat;
        a.root.rotation.y=-x*(.078+.32*glance);
        a.pose(f,hop,-.082*beat,.058*sin(f*.1+j)+.205*Math.sign(x)*glance,
          -Math.sign(x)*glance,baby?.37:-.21,baby?glance:0,0,squint,baby?0:1);
        for(const [i,{side,stick}] of rods.entries()){
          const up=baby?gate(854,889,893,902,f):nudge;
          const y=.652+.43*up-.467*beat;
          a.grip(i,.973*side,y,.423);
          stick.position.set(.973*side*scale,y*scale,.423*scale);
          stick.rotation.set(.27+beat*1.56,0,-side*(.25+.277*sin(.05*f+row)));
          stick.scale.set(.51,.276*up+.099,.51);
        }
      });
    }
  }
  return (f:number)=>{
    rack.visible=f>=691&&f<1003;
    if(!rack.visible)return;
    rack.position.y=-6*(1-gate(691,743,954,1003,f));
    players.forEach(a=>a(f));
  };
}
