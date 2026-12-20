// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,T,bake,ball,basic,box,dice,drum,glint,group,mesh,ring,s,tau,turn} from '../viopls_reel/stage';
import {take} from '../viopls_reel/portrait';
import {eject,laboratory,optic} from '../rupert_pilot/sets/glass';

export function test(b:Bench){
  const {a,p,dark,steel,blue}=laboratory(b),rand=dice(306);
  const glass=optic(p,true),copper=b.mat('#e7863c',.28,.68);
  const ringwork=group(p,0,0,-1.64);
  for(const r of [1.57,1.75,1.89,2.52])ring(ringwork,steel,0,0,0,r,.058);
  ring(ringwork,blue,0,0,0,1.66,.019);
  for(let j=0;j<72;j++){
    const u=group(ringwork);u.rotation.z=tau*j/72;
    box(u,j%6?dark:copper,0,2.19,0,.088,j%6?.19:.55,.33);
    if(j%6===0)drum(u,steel,0,2.08,.2,.061,.11).rotation.x=Math.PI/2;
  }
  bake(ringwork);
  const rig=group(p);
  for(let j=0;j<8;j++){
    const g=group(rig);g.rotation.z=tau*(j+.5)/8;
    for(const [y,r,h,m] of [[1.52,.099,.31,copper],[1.87,.187,.39,steel],[2.26,.219,.47,b.paper],[2.78,.28,.56,dark]] as const){
      drum(g,m,0,y,0,r,h);
    }
    drum(g,blue,0,1.99,0,.199,.04);
  }
  bake(rig);
  const vapor=group(p);
  const mist=basic('#c7f9ff',1.5);mist.transparent=true;mist.depthWrite=false;
  for(let j=0;j<8;j++){
    const g=group(vapor);g.rotation.z=tau*(j+.5)/8;
    for(let k=0;k<23;k++){
      const x=(rand()-.5)*.16,y=.97+rand()*.36;
      ball(g,mist,x,y,(rand()-.5)*.27,.014,.076+rand()*.084,.014);
    }
  }
  bake(vapor);
  const anvil=group(p,0,-1.65,0);
  drum(anvil,steel,0,-.091,0,1.74,.182);
  drum(anvil,dark,0,-.49,0,1.48,.64);
  for(let j=0;j<3;j++)drum(anvil,copper,0,-.26-.089*j,0,1.5,.027);
  const bullet=group(p);
  const spray=group(p,.823,0,0),metal=eject(spray,true);
  turn(bullet,copper,[[0,-1.61],[.39,-1.61],[.421,-1.53],[.421,-.61],[.35,-.37],[.21,-.123],[0,0]]);
  const vise=group(p);
  for(let j=0;j<6;j++)drum(vise,j%2?dark:steel,0,.72+j*.14,0,.264,.139);
  drum(vise,copper,0,.488,0,.252,.326);
  mesh(vise,new T.CylinderGeometry(.2,0,.33,7),new T.MeshStandardMaterial({color:'#bff4ff',metalness:.71,roughness:.11,flatShading:true}),0,.165,0);
  const cutaway=group(p);
  const heat=basic('#ff5714',1.85);
  for(const r of [.94,.85,.76,.63,.52,.45])ring(cutaway,r>.8?blue:r>.55?b.hot:heat,0,0,0,r,.018);
  ball(cutaway,heat,0,0,0,.39,.39,.073);
  const halo=glint(cutaway,0,0,.09,2.35,'#ff4114',.84);
  const shards=new T.InstancedMesh(new T.OctahedronGeometry(.022),b.mat('#d8f8ff',.17,.32),4800);
  p.add(shards);shards.frustumCulled=false;
  const part=new T.Object3D();
  const fissures=group(p);
  const cracks=Array.from({length:19},(_,j)=>{
    const points=[];
    const theta=tau*j/19;
    for(let k=0;k<=36;k++){
      const l=k*.076,phi=theta+.08*(rand()-.5);
      points.push(Math.sin(l)*Math.cos(phi),Math.cos(l),Math.sin(l)*Math.sin(phi));
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const line=new T.Line(g,new T.LineBasicMaterial({color:0xf3ffff}));
    line.scale.setScalar(1.008);fissures.add(line);return g;
  });
  const seeds=Array.from({length:shards.count},()=>{
    const z=2*rand()-1,w=tau*rand(),r=Math.sqrt(1-z*z),k=.57+.41*rand();
    return {x:k*r*Math.cos(w),y:k*r*Math.sin(w),z:k*z,speed:.36+2.4*rand(),size:.36+.92*rand()};
  });
  return take(a,(a,id,u,mm,t)=>{
    const cool=id==='cool',hit=id==='copper',bounce=id==='rebound',open=id==='stress'||id==='core';
    const split=id==='fracture'||id==='dust',strike=id==='diamond'||id==='fracture';
    const burst=id==='fracture'?s(.015,.94,u):id==='dust'?1-s(.43,1,u):0;
    const slide=hit?s(.13,.47,u):0;
    glass.params.clock.value=t;glass.params.burn.value=cool?1-s(.09,.88,u):0;
    glass.params.polar.value=open?.84*s(0,.51,id==='core'?1:u):0;
    glass.o.visible=burst<.025;
    glass.o.position.y=bounce?-.65+2.87*Math.pow(Math.abs(2*u-.9),1.45):0;
    ringwork.rotation.z=t*.127;
    rig.visible=cool||id==='clean';vapor.visible=cool;
    mist.opacity=.48*s(.1,.43,u)*(1-s(.55,.95,u))*(.78+.22*Math.sin(t*38));
    anvil.visible=bounce;
    bullet.visible=hit;
    spray.visible=hit;metal(4.17+(u-.466)*3.12);
    bullet.rotation.z=-Math.PI/2;
    bullet.position.x=-1-.83*(1-slide)-.54*s(.62,1,u);
    bullet.scale.set(1+slide,1-.92*slide,1+slide);
    vise.visible=strike;
    vise.position.y=id==='diamond'?1.77-.783*s(.03,.89,u):.987+2.48*s(.12,.62,u);
    fissures.visible=strike&&burst<.025;
    for(const g of cracks)g.setDrawRange(0,Math.round(37*(id==='diamond'?.31*s(.81,1,u):.31+.69*s(0,.095,u))));
    cutaway.visible=open;cutaway.position.z=1.02;
    cutaway.scale.setScalar(id==='stress'?.001+.999*s(.24,.91,u):1);
    halo.scale.setScalar(2.38+.31*Math.cos(t*6));
    shards.visible=split&&burst>0;
    if(shards.visible){
      seeds.forEach(({x,y,z,speed,size},j)=>{
        const radius=1+burst*speed;
        part.position.set(x*radius,y*radius-.62*burst*burst,z*radius);
        part.rotation.set(j+burst*4,j*.7+burst*8,j*.33);
        part.scale.set(size*.68,size*1.48,size);
        part.updateMatrix();shards.setMatrixAt(j,part.matrix);
      });
      shards.instanceMatrix.needsUpdate=true;
    }
    a.flare=split?.6*s(.01,.06,burst)*(1-s(.06,.31,burst)):0;
    let y=0,h=5.38-1.24*u,roll=.09-.17*u;
    if(cool)h=8.1-2.57*u;
    if(bounce){y=.21+glass.o.position.y*.72;h=7.28-.64*u;}
    if(hit){h=5.67-.44*u;roll=.83;}
    if(open)h=id==='stress'?6.31-1.26*u:4.89-.4*u;
    if(strike&&!split){y=.85;h=4.27-1.78*u;}
    if(split)h=5.21+4.16*burst;
    if(id==='loop'){roll=-.83*u;h=5.32-.93*u;}
    a.look([hit?-1.3+.52*u:id==='loop'?-1.27*u:0,y,open?.97:.22],h,mm,open?.14-.28*u:-.33+.59*u,.08-.13*u,roll,21);
  });
}
