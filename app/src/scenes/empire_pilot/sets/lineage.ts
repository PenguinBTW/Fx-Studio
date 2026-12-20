// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,Set,T,bake,ball,basic,box,card,dice,drum,dust,glint,group,mesh,pipe,place,ring,s,sign,tau} from '../../viopls_reel/stage';

export function vault(b:Bench) {
  const a=new Set(b,'#39403e',.019,8,4400,3.45,1.45),p=a.scene;
  const wall=group(p),stone=b.mat('#aba390',.77),steel=b.mat('#303632',.37,.64),ivory=b.mat('#ffeccc',.46);
  const iris=basic('#ffab37',1.8);
  const caps:{o:T.Mesh,delay:number}[]=[];
  for(let j=-3;j<=3;j++)for(let i=-5;i<=5;i++){
    const x=i*1.75,y=j*1.64,hero=!i && !j;
    box(wall,stone,x,y,-.32,1.73,1.62,.31,.022);
    ring(wall,steel,x,y,0,.64,.083);
    drum(wall,hero?steel:iris,x,y,-.09,.64,.065).rotation.x=Math.PI/2;
    ring(wall,hero?b.edge:ivory,x,y,.011,.57,.018);
    if(!hero) {
      const o=drum(p,steel,x,y,.02,.568,.074);
      o.rotation.x=Math.PI/2;
      caps.push({o,delay:(5-Math.abs(i))*.65+.4*(3-Math.abs(j))+.15*Math.sin(i+j)});
    }
  }
  bake(wall);
  const guard=group(p);
  for(let i=0;i<40;i++){
    const g=group(guard);g.rotation.z=i*tau/40;
    box(g,i%5?steel:b.metal,.49,0,.075,.147,.027,.065,.008);
  }
  bake(guard);
  ring(p,iris,0,0,.046,.355,.014);
  const seed=ball(p,b.edge,0,0,.13,.174,.25,.18);
  const dogs=Array.from({length:8},(_,j)=>{
    const rail=group(p);rail.rotation.z=tau*j/8;
    const key=group(rail);
    box(key,steel,0,0,0,.236,.087,.08,.017);
    box(key,b.metal,-.088,0,.048,.056,.087,.028,.007);
    drum(key,b.edge,.057,0,.055,.026,.037).rotation.x=Math.PI/2;
    bake(key);return key;
  });
  const spindle=group(p,0,0,.134);
  for(const d of [-1,1]){
    const helix=Array.from({length:43},(_,k):[number,number,number]=>{
      const y=k/42-.5,r=.244*Math.sqrt(1-3.8*y*y);
      return [d*Math.sin(y*12)*r,.58*y,d*Math.cos(y*12)*r];
    });
    pipe(spindle,ivory,helix,.008,68);
  }
  const glow=glint(p,0,0,.32,1.42,'#ffb12e',.62);
  place(p,new T.PointLight('#ff9915',.65,1.8),.18,.17,.59);
  const plaque=group(p);
  box(plaque,steel,0,0,0,3.99,.967,.09,.03);
  card(plaque,sign(b,'99.99%','#20221f','#fff1d3','900 Wide',true),0,0,.047,3.91,.89);
  for(const d of [-1,1]){
    box(plaque,b.metal,1.912*d,3.68,0,.069,6.5,.042);
    drum(plaque,b.edge,1.912*d,.4,.066,.043,.034).rotation.x=Math.PI/2;
  }
  const drift=dust(p,700,9);
  a.play=(t,i,u)=>{
    drift(t);
    for(const {o,delay} of caps) {
      const v=s(34.11+delay,34.82+delay,t);
      o.scale.x=.001+v;o.scale.z=.001+v;
    }
    guard.rotation.z=t*.19+1.14*s(41.72,43.49,t);
    spindle.rotation.y=t*1.65;
    for(const [j,key] of dogs.entries())key.position.set(.489-.094*s(42.13+.133*j,42.76+.133*j,t),0,.171);
    plaque.position.set(0,4.4*(1-s(35.77,36.63,t))+.01+4.36*s(40,41.05,t),.62);
    plaque.visible=t>35.77 && t<41.05;
    seed.rotation.z=.3*Math.sin(t);glow.scale.setScalar(1.22+.28*Math.sin(4*t));
    if(i===8)a.look([0,0,.24],4.51+1.53*Math.sin(u*Math.PI)-.91*u,50,.37-.49*u,.2-.23*u,.02,21);
    else a.look([0,0,.16],3.22-2.26*u,82,-.13+.32*u,.04+.13*u,-.16*u,32);
  };
  return a;
}

export function tissue(b:Bench) {
  const a=new Set(b,'#420e19',.056,6,3700,2.51,3.7),p=a.scene;
  const rng=dice(7112),pearl=b.mat('#ffddab',.47),wine=b.mat('#741424',.32,.08);
  const skin=b.mat('#ee6754',.42,.04);
  const core=group(p),glands=group(p);
  for(let j=-5;j<=5;j++)for(let i=-6;i<=6;i++) {
    const hero=!i && !j;
    const cell=group(hero?core:glands,1.24*i+.57*(j%2),j*1.07,-.045*i*i+.11*rng());
    cell.rotation.z=rng()*tau;
    const o=mesh(cell,new T.SphereGeometry(.663,32,22),hero?pearl:skin);
    const v=o.geometry.attributes.position;
    for(let k=0;k<v.count;k++){
      const x=v.getX(k),y=v.getY(k);
      const r=.96+.058*Math.sin(8*x+2*y)*Math.cos(y*6);
      v.setXYZ(k,x*r,y*r,v.getZ(k)*.61);
    }
    o.geometry.computeVertexNormals();
    ball(cell,wine,.047,-.047,.302,.237,.22,.16);
    for(let k=0;k<9;k++) {
      const q=k*tau/9,r=.36+rng()*.088;
      mesh(cell,new T.IcosahedronGeometry(.035+rng()*.028,1),hero?wine:pearl,r*Math.cos(q),r*Math.sin(q),.25);
    }
  }
  bake(glands);bake(core);
  const mote=dust(p,2000,9);
  const spot=place(p,new T.PointLight('#ff330c',4,5),0,0,1.4);
  a.play=(t,i,u)=>{
    mote(t);core.scale.setScalar(1-.95*s(58.39,59.43,t));
    a.flare=1.24*(1-s(58.05,58.28,t));
    spot.intensity=3*(1-u)+.48;
    a.look([0,0,.1],2.68+3.13*u,67,.35-.25*u,.16+.19*u,.21*u,34);
  };
  return a;
}
