// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {Bench,Set,T,bake,ball,box,card,dice,drum,dust,group,mesh,pipe,s,sign,turn} from '../../viopls_reel/stage';

export function relief(b:Bench){
  const a=new Set(b,'#503825',.026,8,4300,3.5,1.62),p=a.scene;
  const rand=dice(432),land=group(p),snow=b.mat('#fffee8',.93),brick=b.mat('#933726');
  const slate=b.mat('#2a5357',.86),pines=b.mat('#244a39',.92);
  a.key.position.set(-8,8,1.5);
  box(land,b.wood,0,-.2,0,23,.38,15,.08);
  const gold=box(p,b.mat('#e2b058',.88),0,0,0,1,.031,14);
  const red=box(p,b.mat('#cc755a',.88),0,0,0,1,.031,14);
  // A relief carving with a narrow scree band and a broken snow line.
  const peaks=[[-6,-3,2.3],[-3.5,-2,1.93],[-1.79,-2.62,2.65],[.17,-2.3,3.18],
    [1.24,-2.6,2.12],[2.62,-1.9,1.73],[4.57,-2.92,2.56],[7,-2.54,2.24]];
  const g=new T.PlaneGeometry(19,6.85,224,90),v=g.attributes.position;
  const colours=[];
  for(let j=0;j<v.count;j++){
    const x=v.getX(j),z=-v.getY(j)-3.55;
    let high=0;
    for(const [cx,cz,h] of peaks){
      const dx=x-cx,dz=(z-cz)*1.45,phi=Math.atan2(dx,dz);
      const flutes=.125*Math.sin(8*phi+cx)+.065*Math.sin(19*phi)+.036*Math.sin(x*14+z*5);
      high=Math.max(high,h-Math.hypot(dx,dz)*(1.05+flutes));
    }
    const y=(high+rand()*.073)*s(-.125,-.8,z)+.026;
    v.setXYZ(j,x,y,z);
    const colour=new T.Color(y>1.89+.25*Math.sin(8*x+3*z)+rand()*.27?'#fffbe2':
      y>1.02?'#8f8274':y>.48?'#9a9a75':'#88a077');
    colour.multiplyScalar(.88+.24*rand());colours.push(...colour.toArray());
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.computeVertexNormals();
  const cliff=b.mat('#ffffff',.88);cliff.vertexColors=true;cliff.flatShading=true;cliff.side=T.DoubleSide;
  mesh(p,g,cliff);
  const river=(x:number)=>.25+.193*Math.sin(x*1.38)+.09*Math.sin(x*2.33);
  const bed=new T.PlaneGeometry(18,1,200,1),points=bed.attributes.position;
  for(let j=0;j<points.count;j++){
    const x=points.getX(j);points.setXYZ(j,x,.022,river(x)-points.getY(j)*.21);
  }
  bed.computeVertexNormals();mesh(land,bed,b.mat('#238296',.25,.18));
  for(let i=0;i<138;i++){
    const x=rand()*14-7,z=-.16-rand()*.25,h=.094+rand()*.33;
    if(Math.abs(x)<.5)continue;
    drum(land,pines,x,h*.54,z,.086,h,.004);
  }
  const village=group(land,.23,.018,1.18);
  for(let j=-2;j<=2;j++)for(let k=0;k<2;k++){
    const home=group(village,j*.439,0,k*.49-.13+rand()*.07);
    const tower=!j&&!k,h=tower?.72:.23+rand()*.106;
    box(home,snow,0,h*.5,0,.344,h,.31);
    box(home,b.wood,0,.1,.16,.086,.19,.013);
    for(const d of [-1,1]){
      box(home,slate,d*.108,.155,.16,.05,.074,.014);
      box(home,tower?slate:brick,d*.098,h+.054,0,.233,.036,.38).rotation.z=-d*.59;
    }
    if(tower){drum(home,b.edge,0,.61,.161,.073,.01).rotation.x=Math.PI/2;drum(home,b.edge,0,.975,0,.019,.37);}
  }
  for(const d of [-1,1])pipe(land,b.wood,[[d*.15,.079,-.12],[d*.15,.151,.24],[d*.15,.079,.67]],.016);
  for(let j=0;j<10;j++)box(land,b.wood,0,.065+.06*Math.sin(j*.349),-.09+j*.08,.34,.048,.075);
  bake(land);
  const rule=group(p),ox=b.mat('#9c1b16',.39);
  box(rule,ox,0,.017,2.87,.128,.002,6.43);
  for(const d of [-1,1])box(rule,b.paper,d*.079,.017,2.87,.022,.002,6.43);
  const tag=group(rule,0,.081,2.29);
  box(tag,b.edge,0,0,0,2.04,.092,.627,.041);
  card(tag,sign(b,'BORDER','#731f14','#fff1cc','900 Wide',true),0,.048,0,1.984,.58,true);
  const sides=[-1,1].map(d=>{
    const army=group(p),pieces=[];
    for(let j=0;j<7;j++){
      const piece=group(army,0,.019,.46+j*.536),paint=d<0?b.metal:brick;
      turn(piece,paint,[[0,0],[.21,0],[.21,.069],[.146,.097],[.088,.333],[.157,.391],[.123,.455],[0,.46]]);
      ball(piece,paint,0,.531,0,.133);
      drum(piece,b.edge,0,.086,0,.178,.022);bake(piece);pieces.push(piece);
    }
    return {army,pieces,d};
  });
  const motes=dust(p,990,13);
  a.play=(t,i,u)=>{
    motes(t);
    const conquer=s(12.84,16.32,t),x=-1.76+3.63*conquer;
    tag.visible=i!==1;
    rule.position.x=x;
    gold.scale.x=10+x;gold.position.x=(x-10)*.5;
    red.scale.x=10-x;red.position.x=(x+10)*.5;
    for(const {army,pieces,d} of sides){
      army.position.x=d<0?-3.38+1.71*s(13.83,15.62,t):3.39;
      for(const [j,o] of pieces.entries()){
        const angle=d>0?s(12.06+j*.21,12.53+j*.21,t)*1.68:0;
        o.rotation.z=-angle;o.position.y=.018+.208*Math.sin(angle);
      }
    }
    if(i===1)a.look([-.91+1.71*u,1.65-.61*u,-2.19+1.58*u],3.85+1.44*u,58,-.49+.59*u,.2+.3*u,.018,16);
    if(i===2)a.look([-.99+.77*u,.16,1.21],5.41+1.81*u,53,.09-.162*u,.91+.34*u,0,13);
    if(i===3){
      const back=s(12.15,14.41,t);
      a.look([2.91-2.97*back,.34,1.38],2.45+4.63*back,64,-.36+.42*back,.49+.73*back,.02,16);
    }
  };
  return a;
}
