// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {tree} from '../../engine/voxel/gen/trees';
import {B,Grid,Forge,group,ran,round,abs,min,max,cos,sin,sqrt,PI,PK,s,mix,day,sunset,lerpLook,crane,type Take,type Root,type V3} from './stage';
import {keep} from './masonry';
import {arena} from './rome';

// Facing +Z. Cut the mouth through both halves so the audience can see
// straight down the line of teeth and into the first bay of the arena.
export function beast(){
  const upper=new Grid('back reef'),lower=new Grid('jaw'),tail=new Grid('fluke');
  for(let z=-49;z<=29;z++){
    const r=15.7*sqrt(max(0,1-((z+10)/40)**2))*(.74+.31*sin((z+15)*.068));
    const h=r*.84;
    for(let x=-19;x<=19;x++)for(let y=-16;y<=16;y++){
      const q=(x/r)**2+(y/h)**2;
      if(q>1)continue;
      const noise=ran(x*4+z*15+y);
      const bite=z>4&&abs(x)<min(12.4,5.74+(z-4)*.68)&&abs(y+2)<.56+(z-4)*.301;
      if(bite)continue;
      const pink=z>5&&abs(y+2)<2.32+(z-5)*.305&&abs(x)<min(13,6.2+(z-4)*.74)&&q<.89;
      const stripe=y<-2+noise*1.56;
      const g=y<-2&&z>4?lower:upper;
      const gills=z>=-4&&z<6&&(z+4)%3===0&&y<6&&y>-1;
      g.set(x,y,z,pink?B.red_terracotta:gills?B.black_concrete:stripe?(noise>.8?B.white_wool:B.calcite):
        y<2?B.light_blue_concrete:noise>.9?B.cyan_wool:y>7?B.blue_concrete:B.cyan_concrete);
    }
  }
  for(let i=0;i<=19;i++){
    const w=round(1+(19-i)*.46);
    upper.box(-1,i+10,-7-i-w,1,i+10,-7-i+w,i>17?B.white_wool:B.blue_concrete);
    for(const side of [-1,1]){
      upper.box(side*(i+11),-round(i/3),-7-i-w,side*(i+11),1-round(i/3),-7-i+w,i>17?B.white_wool:B.cyan_concrete);
      const t=round(i**.78);
      tail.box(-1,i*side,-t-w,1,i*side,-t+w,i>17?B.calcite:B.cyan_concrete);
    }
  }
  for(const j of [-1,1]){
    upper.box(11*j,1,14,14*j,5,18,B.black_concrete);
    upper.box(13*j,2,16,15*j,4,18,B.letter_gold);
    upper.box(14*j,2,17,15*j,4,19,B.black_concrete);
    upper.set(15*j,4,19,B.sea_lantern);
    upper.box(j*11,4,15,j*14,5,18,B.blue_concrete);
    keep(upper,j*6,10,-2,8,2,B.prismarine_bricks);
    tree(upper,'cherry',j*5,12,7,{seed:j+31,size:.87});
  }
  for(let i=0;i<92;i++){
    const x=round(ran(i)*18-9),z=round(ran(i+8)*29-20),h=upper.top(x,z);
    if(h<5||h>14||z>2&&abs(x)>2)continue;
    const a=[B.pink_wool,B.orange_concrete,B.red_wool,B.amethyst,B.oxidized_copper][i%5];
    upper.box(x,h+1,z,x,h+2+i%5,z,a);upper.set(x+1,h+2+i%4,z,a);upper.set(x,h+3+i%5,z,B.sea_lantern);
  }
  // A grounded schooner in the wake, sails full.
  for(let i=-6;i<=6;i++){
    const r=round(2*(1-(i/7)**2));
    upper.box(-r,6,-26+i,r,10+round(abs(i)*.26),-26+i,B.spruce_planks);
  }
  upper.box(0,10,-26,0,26,-26,B.dark_oak_log);
  for(let y=0;y<=9;y++)upper.box(-3,14+y,-25+round(1.4*sin(.35*y)),3,14+y,-25+round(1.4*sin(.35*y)),y===4?B.red_wool:B.white_wool);
  upper.box(0,25,-30,0,26,-27,B.red_wool);
  return {upper,lower,tail};
}

function reef(f:Forge,parent:Root){
  const water=new Grid('seafloor');
  for(let x=-36;x<36;x++)for(let z=-32;z<33;z++){
    const y=round(1.89*sin(x*.25)+2.18*cos(z*.36));
    water.set(x,y,z,ran(x*17+z)>.77?B.prismarine:B.dark_prismarine);
    if(ran(3*x+z*13)>.92)water.set(x,y+1,z,B.kelp);
  }
  f.put(water,parent,0,-46,-13,3.5);
  const reef=new Grid('coral spires');
  for(let i=0;i<72;i++){
    const x=round(ran(31*i)*22-11),z=round(ran(3*i)*22-11),h=round((1+ran(i)*1.72)*(17-.73*(abs(x)+abs(z))));
    const b=[B.pink_wool,B.orange_concrete,B.red_wool,B.amethyst,B.prismarine_bricks][i%5];
    reef.box(x,-5,z,x,h,z,h>19?B.prismarine:b);
    reef.box(x,h-3,z,x+1,h,z+1,b);reef.set(x,h+1,z,B.sea_lantern);
  }
  for(let i=0;i<18;i++){
    const a=i*2.4;
    f.put(reef,parent,sin(a)*128,-54,cos(a)*132-19,.86+ran(i)*1.12);
  }
}

export function teeth(f:Forge):Take{
  const sea=group(f.root),fish=group(f.root),{upper,lower,tail}=beast();
  const back=group(fish),jaw=f.put(lower,fish),fin=f.put(tail,fish,0,0,-47);
  // Sections of reef snap into the silhouette from alternating depths. The
  // same sections peel away in reverse when the jaw becomes the arena.
  const ribs=Array.from({length:16},(_,i)=>new Grid(`reef section ${i}`));
  upper.each((x,y,z,b,state)=>ribs[min(15,max(0,Math.floor((29-z)/5)))].set(x,y,z,b,state));
  const hull=ribs.map((g,i)=>{
    const z=27-i*5,rail=group(back,0,0,z);
    f.put(g,rail,0,0,-z);
    if(i%3===1)f.spark([8,1,z],11.06+.055*i,1.8,[.53,1,1],61);
    return rail;
  });
  const falls=Array.from({length:26},(_,i)=>{
    const ribbon=group(back),r=ran(348+i);
    f.brick(ribbon,i%3===0?0x7bf2fd:0x0fb2e7,[0,-.5,0],[.36+r*.32,1,.48],1.37);
    f.brick(ribbon,0xbbffff,[0,-1.046,0],[.42,.042,.56],1.59);
    return ribbon;
  });
  reef(f,sea);
  const minnows=Array.from({length:69},(_,i)=>{
    const a=group(sea,0,0,0,.36+ran(i)*.79);
    f.brick(a,i%2?0xffbe25:0x28e7fa,[0,0,0],[1.34,.79,.46],1.32);
    f.brick(a,0xf75729,[-.84,0,0],[.32,1.1,.39],1.23);
    f.brick(a,0xfdfbc9,[.21,0,0],[.17,.81,.48],1.23);
    return a;
  });
  const tooth=new Grid('incisor');
  tooth.box(-1,0,0,1,1,1,B.calcite);tooth.box(0,2,0,0,3,0,B.white_wool);
  const teeth=Array.from({length:9},(_,i)=>{
    const x=(i-4)*2.83,z=26-.041*x*x;
    const hi=f.put(tooth,fish,x,4.71-.013*x*x,z,.89);hi.rotation.z=PI;
    const lo=f.put(tooth,f.root,x,-8+.012*x*x,z);
    const cap=group(f.root);
    for(const y of [0,1.05,9.8,10.42]){
      f.brick(cap,0xe6a232,[.5,y,.63],[4.68,.63,3.87]);
      f.brick(cap,0xfff2c4,[.5,y+.31,.63],[4.25,.43,3.15]);
    }
    for(const a of [-1,0,1])f.brick(cap,0xe4c394,[.52+a,5.6,2.74],[.21,7.9,.26]);
    return {lo,hi,x,z,cap};
  });
  const playRome=arena(f);
  f.stage?.fx.field(PK.DUST,2000,[160,115,151],[.63,.98,1],1.7,.21);
  f.spark([0,1,22],14.89,4,[.18,.8,1],290);
  const view=crane([
    [10.31,0,2,-15,91,1.81,.22,49,-.5],[11.44,0,5,-11,79,1.48,.065,49,-.081],
    [12.56,0,4,-9,73,1.12,-.029,47,.018],[13.69,0,1,-2,54,.78,.077,52,.122],
    [14.79,0,-1,11,42,.16,.034,52,-.064],[15.67,0,-1.32,19,26,.026,-.03,53,.017],
    [16.21,0,-3.25,15,20,-.035,.099,62,.068],[16.79,0,-2.71,-6,22,-.045,.084,67,-.049],
    [17.31,0,1,-33,34,-.028,.153,60,-.032],[18.47,0,1,-41,32,.13,.26,55,.065],
    [19.73,0,-1,-39,23,.73,.63,54,.11],[20.66,0,-3,-40,13,.42,.017,49,-.05],
    [21.51,0,-2.94,-40,11.7,.2,-.09,48,-.022],[22.43,0,-2.76,-40,15.8,-.49,.18,51,.071],
    [23.66,0,.5,-40,21,-.73,.113,49,.119],[24.5,0,4.5,-40,18,-.19,.11,51,.015],
    [25.28,0,5.2,-40,10,0,.04,55,.29],[25.94,0,5.2,-40,6.5,.013,0,60,1.02]]);
  const aqua={...day,zenith:[.32,1.43,1.53] as V3,mid:[.026,.47,.81] as V3,horizon:[.022,.229,.465] as V3,
    ground:[.004,.053,.21] as V3,fog:[.013,.36,.56] as V3,fogDensity:.0055,clouds:0,hemi:2.13,sunDir:[-.71,.69,-.5] as V3};
  return {lens:view,look:t=>lerpLook(aqua,lerpLook(day,sunset,.42),s(15.69,17.3,t)),
    play(t){
      const open=s(13.43,15.31,t),unzip=s(15.64,16.75,t);
      fish.rotation.set(.12*sin(t*3)*(1-open),.08*cos(t*4)*(1-open),-.14*sin(t*2.6)*(1-open));
      fish.position.y=2*sin(t*4)*(1-open);
      sea.position.y=-116*s(16.46,18.18,t);
      sea.visible=t<18.19;
      fish.visible=unzip<1;
      const headRise=1-s(10.42,11.12,t);
      hull.forEach((rib,i)=>{
        const close=1-s(10.42+i*.054,11.12+i*.054,t);
        const part=close+s(15.57+.022*i,16.68,t);
        rib.position.y=(i%2?1:-1)*part*(19+ran(i)*12);
        rib.rotation.z=(i%2?.62:-.62)*part;
        rib.position.x=part*9*sin(3.7*i);
      });
      falls.forEach((a,i)=>{
        const d=i%13,j=i<13?1:-1,r=ran(371+i);
        a.position.set(j*(15.3+.37*sin(9*t+i)),6.9+.33*sin(6*t+i),d*.59-6.5);
        a.scale.y=(17+8*r+2.5*sin(t*8+i))*(1-unzip)*s(11.36,12.24,t);
        a.rotation.z=j*(.048+.028*sin(t*5+i));
        a.visible=a.scale.y>.01;
      });
      fin.rotation.y=sin(4*t)*.83;fin.position.y=-99*unzip+33*(1-s(11.12,11.94,t));
      back.position.y=1.28*open+unzip*47;
      jaw.position.y=-2.3*open-45*unzip-21*headRise;
      jaw.scale.z=1-.81*open;
      jaw.position.z=19*open;
      for(const [i,{lo,hi,x,z,cap}] of teeth.entries()){
        hi.position.y=4.71-.013*x*x+1.28*open+47*unzip+24*headRise;
        const k=s(15.64+abs(i-4)*.069,17.24,t);
        lo.position.set(mix(x,(i-4)*6.63,k),mix(-8+.012*x*x-2.3*open,-6,k)-21*headRise,mix(z,-62+.017*x*x,k));
        lo.scale.set(1+k*.37,1+4.68*k,1+.6*k);
        cap.position.copy(lo.position);cap.scale.setScalar(s(.61,1,k));cap.visible=k>.61;
      }
      minnows.forEach((a,i)=>{
        a.position.set(54*sin(i*34+t*.71),sin(i*7+1.53*t)*7+(i%2?18:-17),49*cos(i*21+t*.38)-13);
        a.rotation.y=1.1*sin(11*t+i);a.rotation.z=sin(i+6*t)*.19;
      });
      playRome(t);
    }};
}
