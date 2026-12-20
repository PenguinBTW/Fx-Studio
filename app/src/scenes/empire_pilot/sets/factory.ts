// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench, Set, T, type Node, type Stock, bake, ball, basic, box, card, contact, dice, drum, dust, glint,
  group, mesh, mix, pipe, place, ring, s, shafts, sign, tau, turn} from '../../viopls_reel/stage';

function suit(b:Bench,p:Node,hero:boolean) {
  const clay=b.mat(hero?'#ff6a18':'#333c40',.62,.12),ash=b.mat('#141719',.51,.22);
  const face=b.mat(hero?'#fff1cf':'#abb6b6',.34,.16);
  const body=group(p),head=group(body,0,1.55,.015);
  const torso=group(body);
  turn(torso,clay,[[0,.68],[.16,.7],[.175,.78],[.142,.93],[.19,1.18],[.235,1.257],[.19,1.31],[.07,1.345],[0,1.345]]).scale.z=.72;
  drum(torso,ash,0,.87,0,.178,.073).scale.z=.79;
  for(const y of [.94,.98,1.02])drum(torso,ash,0,y,0,.163,.017).scale.z=.77;
  drum(torso,ash,0,1.355,0,.114,.145);
  const lamp=basic(hero?'#ff8716':'#fffde2',1.65);
  drum(torso,lamp,0,1.373,0,.126,.028);
  turn(head,face,[[0,-.154],[.067,-.147],[.107,-.097],[.128,.025],[.122,.085],[.096,.13],
    [.043,.155],[0,.16]]).scale.z=1.11;
  const black=b.mat('#13191d',.16,.61);
  ball(head,black,0,.006,.056,.132,.071,.114);
  box(head,lamp,0,.017,.171,.093,.007,.004,.002);
  for(const d of [-1,1]){
    drum(head,ash,d*.127,-.008,.003,.042,.025).rotation.z=Math.PI/2;
    drum(head,face,d*.141,-.008,.003,.026,.01).rotation.z=Math.PI/2;
  }
  const limbs=[-1,1].map(d=>{
    const leg=group(body,d*.098,.776,0),arm=group(body,d*.209,1.263,0);
    const upper=group(arm),lower=group(leg);
    ball(upper,clay,0,-.028,0,.087,.111,.091);
    drum(upper,clay,d*.028,-.165,0,.059,.269,.076).rotation.z=d*.14;
    drum(upper,face,d*.035,-.207,0,.077,.047).rotation.z=d*.14;
    ball(upper,ash,d*.048,-.3,0,.06,.07,.061);
    drum(upper,clay,d*.051,-.437,.03,.046,.24,.065).rotation.x=-.21;
    ball(upper,ash,d*.054,-.605,.075,.051,.09,.063);
    drum(lower,clay,0,-.186,0,.074,.348,.095);
    ball(lower,ash,0,-.36,0,.078,.083,.081);
    drum(lower,ash,0,-.56,0,.056,.33,.079);
    box(lower,ash,0,-.721,.035,.148,.111,.25,.038);
    bake(upper);bake(lower);
    return {leg,arm,d};
  });
  if(hero) {
    card(torso,sign(b,'071','#191b1b','#ffe9c9'),0,1.171,.147,.18,.066);
    for(const d of [-1,1])pipe(torso,ash,[[.087*d,1.338,.057],[d*.121,1.31,.12],[.128*d,1.204,.099]],.014,9);
  }
  bake(torso);bake(head);
  return {body,head,lamp,move(t:number,amount:number) {
    const phase=t*5.06,a=Math.sin(phase)*.29*amount;
    for(const {arm,leg,d} of limbs) {
      arm.rotation.x=d*a-.06;leg.rotation.x=-d*a;
      leg.position.y=.776+.067*amount*Math.max(0,d*Math.cos(phase))**2;
    }
    body.position.y=.026+.002*Math.sin(3*t);
    head.rotation.y=.13*Math.sin(1.85*t);
  }};
}

export function ranks(b:Bench){
  const a=new Set(b,'#839398',.066,11,5100,3.5,2.8),p=a.scene,stone=b.mat('#aaa99e',.86);
  const hall=group(p),graphite=b.mat('#343c3c'),plaster=b.mat('#e9e4d7',.87);
  const lane=b.mat('#f7eacb'),sun=basic('#fffbee',2.85);
  const stray=dust(p,1300,16);
  box(hall,stone,0,-.14,-7,28,.28,38);
  for(let i=-8;i<=8;i++){
    const x=i*1.38;
    box(hall,graphite,x,.005,-7,.91,.014,37);
    for(const d of [-1,1])box(hall,lane,x+d*.39,.015,-7,.022,.014,37);
    for(let j=-2;j<13;j++)box(hall,stone,x,.014,-j*1.56+.4,.65,.012,.041);
  }
  for(const d of [-1,1]){
    for(let k=0;k<10;k++){
      const z=4-k*3.1;
      box(hall,plaster,d*7,4,z,1.3,8,2.4);
      box(hall,graphite,d*6.29,3.6,z,.145,7.2,.62);
      box(hall,sun,d*6.2,3,z,.04,5,.085);
      box(hall,stone,d*5.65,6.6,z,2.8,.51,1);
    }
    box(hall,stone,d*4.9,7,-13,2.5,.7,22);
    box(hall,sun,d*2.1,7.5,-14,.2,.18,20);
  }
  box(hall,plaster,0,5,-21,23,14,1);
  for(let j=0;j<7;j++)box(hall,graphite,0,7.3,-3-j*3,14,.37,.36);
  for(const d of [-1,1])card(hall,sign(b,'07','#f5f2e6','#252929'),d*3,4.2,-20.48,3.4,3.6);
  bake(hall);
  for(const x of [-4,-1,3])shafts(p,x,3.2,-4.2,5,9,'#fff2cc',.36).rotation.z=-.34;
  const caster=suit(b,p,true),standin=group(p);
  const marching=suit(b,standin,false);
  standin.visible=false;
  const people:{o:T.Group,x:number,z:number}[]=[];
  for(let row=-2;row<12;row++)for(let col=-4;col<=4;col++) {
    if(!col && row<=0 || row<0 && Math.abs(col)<3)continue;
    const x=1.38*col,z=-row*1.56;
    const g=group(p,x,0,z);
    people.push({o:g,x,z});
  }
  const crowd:{source:T.Mesh,inst:T.InstancedMesh}[]=[];
  standin.traverse(m=>{
    if(!(m instanceof T.Mesh))return;
    const inst=new T.InstancedMesh(m.geometry,m.material,people.length);
    inst.castShadow=inst.receiveShadow=true;inst.frustumCulled=false;p.add(inst);
    crowd.push({source:m,inst});
  });
  const joint=new T.Matrix4();
  const shaft=place(p,new T.SpotLight('#fff4d7',38,12,.31,.75),-1,5,2);
  place(p,shaft.target);
  const alarm=place(p,new T.PointLight('#ff3113',0,7),.5,1.7,.45);
  const foot=contact(p,0,.026,0,1.1,1.16);
  a.play=(t,i,u)=>{
    stray(t);
    const late=i>=10,turn=s(48,48.53,t);
    const step=.53*s(50.88,51.6,t)+.175*s(55.86,56.27,t);
    foot.position.x=step;
    caster.move(t,1-turn+.95*Math.sin(s(50.87,51.67,t)*Math.PI));
    caster.body.position.x=step;
    caster.body.rotation.y=.67*turn-.26*s(55.89,56.45,t);
    caster.head.rotation.y=.38*Math.sin(1.7*t)+.16;
    caster.lamp.color.set(late?'#ff1c00':'#ff9b18').multiplyScalar(3);
    shaft.position.x=-1+.77*Math.sin(t*1.18);shaft.target.position.x=step;
    alarm.intensity=s(56.4,57.98,t)*(5+2*Math.sin(t*16));
    marching.move(t,1-s(56.53,57.38,t));
    marching.head.rotation.y=0;
    standin.updateMatrixWorld(true);
    people.forEach(({o,x,z},k)=>{
      o.rotation.z=0;
      o.rotation.y=-Math.sign(x-.5)*1.1*s(56.6+.08*Math.abs(z),57.61+.08*Math.abs(z),t);
      o.updateMatrix();
      for(const {source,inst} of crowd)inst.setMatrixAt(k,joint.multiplyMatrices(o.matrix,source.matrixWorld));
    });
    for(const {inst} of crowd)inst.instanceMatrix.needsUpdate=true;
    if(i===0) {
      const w=s(-.5,5.65,t);
      a.look([0,mix(1.4,1.065,w),0],.92+4.02*w,65-26*w,.27-.35*w,.02+.17*w,-.028+.033*w,22);
    }else if(i===1)a.look([0,1,-.48+.48*u],7.4-4.3*u,38,.42-.31*u,.85-.61*u,.02,17);
    else if(i===10)a.look([step,.96,0],3.63-1.3*u,40,-.47+.66*u,.26-.18*u,0,22);
    else a.look([step,1.04,0],2.24+4.41*u,43,.1+.11*u,.44+1.03*u,.01,13);
  };
  return a;
}

function bay(b:Bench){
  const a=new Set(b,'#364445',.036,5,4700,3.1,3.2),p=a.scene;
  const enclosure=group(p),wall=b.mat('#d9d4bd',.72),steel=b.mat('#41454a',.36,.65);
  const strip=basic('#fff3d8',3);
  for(let i=-4;i<=4;i++) {
    const x=i*2.35;
    box(enclosure,wall,x,1,-1.5,2.32,8,.34,.035);
    for(const d of [-1,1]){
      box(enclosure,steel,x+d*.935,1,-1.08,.39,8,.69,.032);
      box(enclosure,strip,x+d*.792,1,-.72,.039,7.99,.035);
      drum(enclosure,steel,x+d*.61,2,-.82,.067,6);
      for(let j=0;j<7;j++)box(enclosure,steel,x+d*.51,.3+j*.37,-1.31,.27,.018,.04);
    }
  }
  box(enclosure,steel,0,-.14,0,19,.27,12);
  drum(enclosure,steel,0,0,0,.73,.086);
  bake(enclosure);
  const worker=suit(b,p,true);
  worker.body.position.y=.04;
  return {a,p,worker,steel,wall};
}

export function intake(b:Bench) {
  const {a,p,worker,steel,wall}=bay(b);
  const yellow=basic('#ff8a0b',3);
  const secondary=place(p,new T.PointLight('#ff9d22',1,3),0,1.58,.43);
  const left=group(p),right=group(p);
  const trail:T.Mesh[][]=[];
  for(const d of [-1,1]){
    const wing=d===1?right:left;
    box(wing,wall,d*.478,1.1,.43,.94,2.36,.195,.026);
    box(wing,steel,d*.073,1.1,.54,.064,2.33,.019);
    card(wing,sign(b,d===1?'1':'07','#dedac5','#313639'),d*.46,1.21,.535,.62,.83);
    for(let i=0;i<8;i++)box(wing,steel,d*.46,.27+i*.043,.533,.6,.016,.017);
    const path:[number,number,number][]=[[d*1.52,3.3,-.45],[d*.76,2.61,-.41],
      [d*.52,2.3,0],[d*.49,1.86,.063],[d*.39,1.54,.075],[d*.145,1.41,.035]];
    pipe(p,steel,path,.053);
    const curve=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)));
    trail.push(Array.from({length:38},(_,j)=>{
      const g=curve.getPointAt(j/38);
      const n=drum(p,yellow,g.x,g.y,g.z,.056,.058);
      n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),curve.getTangentAt(j/38));
      return n;
    }));
    for(let k=0;k<6;k++){
      const g=curve.getPointAt((k+1)/6);
      const n=drum(p,steel,g.x,g.y,g.z,.071,.064);
      n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),curve.getTangentAt((k+1)/6));
    }
  }
  const w=worker.body;
  const wire=ring(w,steel,0,1.347,0,.17,.022);wire.rotation.x=Math.PI/2;
  const coupler=group(w,0,1.359,.174);
  box(coupler,steel,0,0,0,.127,.121,.079,.016);
  drum(coupler,yellow,0,0,.042,.036,.02).rotation.x=Math.PI/2;
  const blink=glint(coupler,0,0,.062,.33,'#ff2310',1.6);
  const aerosols=dust(p,700,4);
  a.play=(t,i,u)=>{
    aerosols(t);
    const birth=i===3,lit=i===11;
    const open=birth?s(13.02,13.98,t):1;
    left.position.x=-1.14*open;right.position.x=1.14*open;
    w.position.y=.045;
    worker.head.rotation.y=i===2?-.4+.72*u:.082*Math.sin(3*t);
    worker.head.rotation.x=.12+.31*s(19.83,20.55,t)-.27*s(52.12,53.24,t);
    const flow=s(16.57,18.38,t);
    trail.forEach(line=>line.forEach((o,k)=>{o.visible=flow>k/38 && (lit || Math.sin(k*.65-t*13)>.01);}));
    yellow.color.set(lit?'#ff2004':'#ff9a12').multiplyScalar(lit?2+1.4*Math.sin(t*14):2.8);
    secondary.color.set(lit?'#ff3513':'#ffa342');
    secondary.intensity=lit?.59+.51*Math.sin(t*14):.09+.36*flow;
    blink.visible=lit;
    blink.scale.setScalar(.28+.13*Math.sin(t*14));
    if(i===2)a.look([0,1.57,.14],.66-.21*u,85,.19-.28*u,.028,0,33);
    if(i===3)a.look([0,1.18+.08*u,.24],1.29+1.29*u,45,-.13+.2*u,.061,0,19);
    if(i===4)a.look([0,1.9-.58*flow,.01],2.01-1.12*u,72,-.43+.77*u,.12,.03,28);
    if(i===11)a.look([0,1.404,.21],.96-.62*u,92,.4-.56*u,.16-.22*u,-.036,30);
    a.flare=i===2?s(12.47,12.85,t)*.69:0;
  };
  return a;
}

export function field(b:Bench) {
  const {a,p,worker,steel,wall}=bay(b);
  const amber=b.mat('#f9ae23',.53,.18),ear=b.mat('#ffe599',.6);
  const rng=dice(87),crop=group(p),tray=group(p,0,.675,.458);
  box(tray,steel,0,0,0,1.31,.125,.44,.027);
  box(tray,wall,0,-.09,0,1.16,.061,.36,.014);
  for(const d of [-1,1]){
    box(tray,steel,d*.611,-.05,-.277,.08,.175,.313,.012);
    box(tray,b.metal,0,.068,d*.21,1.31,.059,.027,.008);
    drum(p,steel,d*.61,.413,-.114,.052,.794);
    box(p,wall,d*.61,.051,-.114,.21,.053,.29,.018);
  }
  const stalk=group(p);
  drum(stalk,amber,0,.172,0,.009,.344);
  for(let j=0;j<10;j++) {
    const d=j%2?1:-1;
    ball(stalk,j%3?amber:ear,d*.018,.346+j*.017,0,.012,.039,.015).rotation.z=-d*.51;
  }
  bake(stalk);stalk.visible=false;
  const mats=Array.from({length:275},(_,j)=>{
    const o=new T.Object3D(),f=j<26;
    o.position.set(f?(j-12.5)*.045:Math.sign(rng()-.5)*(.89+rng()*3.33),f?.063:.225,f?.08*(rng()-.5):rng()*1.31+.41);
    o.scale.setScalar(f?.59+.26*rng():1.2+1.1*rng());
    o.rotation.y=rng()*2;o.rotation.z=.18*(rng()-.5);o.updateMatrix();return o.matrix;
  });
  for(const obj of stalk.children){
    const m=obj as T.Mesh;
    for(const [g,ls] of [[tray,mats.slice(0,26)],[crop,mats.slice(26)]] as const) {
      const inst=new T.InstancedMesh(m.geometry,m.material,ls.length);
      ls.forEach((x,i)=>inst.setMatrixAt(i,x));inst.castShadow=true;g.add(inst);
    }
  }
  const plates:T.Group[]=[];
  for(const d of [-1,1]){
    pipe(p,steel,[[.16*d,1.14,-.08],[.54*d,1.27,-.24],[.59*d,.8,-.62],[.68*d,.34,-1.2]],.034);
    box(p,steel,d*2.56,.11,.69,3.64,.27,2.51,.036);
    box(p,wall,d*2.56,.16,1.95,3.69,.36,.08,.019);
    box(p,steel,d*1.7,1.15,-.38,.48,2.11,.15,.064);
    for(let j=0;j<3;j++){
      drum(p,steel,1.7*d,.43+.699*j,-.178,.111,.25).rotation.x=Math.PI/2;
      ring(p,b.edge,1.7*d,.43+.699*j,-.041,.094,.016);
      box(p,steel,1.39*d,.43+.699*j,-.19,.55,.064,.043,.01);
      const g=group(p,d*(.28+.065*(j===2?1:0)),.97+.165*j,.086);
      box(g,wall,0,0,0,.22,.141,.25,.035);
      for(let k=-1;k<=1;k++)box(g,steel,k*.046,0,.126,.021,.071,.008);
      plates.push(g);
    }
  }
  const grit=dust(p,690,6);
  a.play=(t,i,u)=>{
    grit(t);
    worker.head.rotation.y=.16*Math.sin(t*1.8);
    worker.head.rotation.x=.26*s(23.03,23.91,t);
    tray.position.y=.68-.47*(1-s(22.74,23.72,t));
    plates.forEach((q,j)=>{
      const d=j>=3?1:-1,m=s(27.86+.117*(j%3),28.74+.16*(j%3),t);
      q.position.x=d*(.28+(j%3===2?.065:0)*(1-m)+m*1.42);
      q.position.y=mix(.97+.165*(j%3),.43+.699*(j%3),m);
      q.rotation.z=d*Math.sin(m*Math.PI)*.21;
    });
    if(i===5)a.look([0,.89+.13*u,.15],2.36-.36*u,48,-.52+.43*u,.095-.16*u,0,22);
    if(i===6)a.look([0,1.197,.12],1.21+.53*u,68,.13-.29*u,.12,0,21);
    if(i===7)a.look([0,.97,.11],1.94+2.42*u,44,-.25+.54*u,.13+.32*u,0,16);
  };
  return a;
}
