// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import {lerpPose,handPoint} from '../../engine/voxel/core/rig';
import {tree} from '../../engine/voxel/gen/trees';
import {B,Grid,Forge,group,crane,abs,max,floor,round,ran,PI,TAU,PK,cos,sin,s,mix,gate,
  POSES,day,dark,lerpLook,type Take,type V3} from './stage';
import {keep,palace,steeple,wheel} from './masonry';
import {beast} from './reef';
import {head,vertebra} from './flight';

const nums:Record<string,string>={
  '0':'111101101101111','1':'010110010010111','2':'111001111100111',
  '3':'111001111001111','9':'111101111001111'
};

function odometer(f:Forge){
  const casework=group(f.root,1.21,2.46,-.61,.85);
  f.brick(casework,0x112250,[0,0,0],[1.63,.74,.135]);
  f.brick(casework,0xffac17,[0,.39,0],[1.83,.07,.18],1.39);
  f.brick(casework,0xdd6d18,[0,-.391,0],[1.83,.08,.18],1.13);
  for(const side of [-1,1]){
    f.brick(casework,0xd6923d,[side*.868,.413,0],[.098,1.46,.11]);
    f.brick(casework,0xffcc71,[side*.862,-.27,.1],[.104,.118,.056],1.91);
  }
  const digits=['319','320'].map((str,i)=>{
    const row=group(casework,0,0,.075);
    [...str].forEach((r,j)=>{
      const holder=group(row,.462*(j-1),0,0);
      for(const [k,c] of [...nums[r]].entries())if(c==='1'){
        f.brick(holder,i?0x73ffbe:0xff6636,[(k%3-1)*.105,(2-floor(k/3))*.105,.02],[.098,.098,.041],2.74);
      }
    });
    return row;
  });
  return (t:number)=>{
    const flip=s(69.82,70.02,t),jam=gate(66.27,66.5,66.78,67.04,t);
    digits[0].scale.y=max(.0001,1-flip*2);
    digits[1].scale.y=max(.0001,flip*2-1);
    casework.rotation.z=.033*jam*sin(113*t);
    casework.position.y=2.537+.48*(1-s(64.89,65.79,t))+26*s(71.14,71.87,t);
    casework.visible=t<71.93;
  };
}

function canopy(f:Forge){
  const n=49,c=n>>1,geo=new T.BoxGeometry(.984,.99,.984);
  const mat=new T.MeshPhongMaterial({color:0xf4faff,specular:0x7ad3ff,emissive:0x07305b});
  const tile=new T.InstancedMesh(geo,mat,n*n);
  tile.frustumCulled=false;tile.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const m=new T.Object3D(),color=new T.Color();
  const plates=Array.from({length:n*n},(_,i)=>{
    const x=i%n-c,z=floor(i/n)-c,r=Math.hypot(x,z),rand=ran(i*23+99);
    const a=Math.atan2(z,x),d=Math.abs(cos(a*4+.3*sin(r*2.77)));
    const breakTime=71.048+.031*r+.13*rand;
    const vein=abs(x)+abs(z)<1.1||d<.34||max(abs(x),abs(z))===3;
    return {x,z,r,rand,breakTime,vein,a};
  });
  f.root.add(tile);
  const seam=group(f.root,-1,3.075,0);
  const rays=Array.from({length:12},(_,i)=>{
    const a=group(seam);a.rotation.y=i*TAU/12;
    const b=group(a);
    for(let j=0;j<7;j++){
      const r=ran(i*6+j)*.36;
      const v=f.brick(b,j%2?0xffc152:0xffffdd,[j*.81+.41,0,r-.18],[.92,.009,.041],3.1);
      v.rotation.y=(r-.18)*2;
    }
    return b;
  });
  const light=new T.PointLight(0xffac36,0,9,1.39);
  light.position.set(0,2.41,.5);f.root.add(light);
  return (t:number)=>{
    tile.visible=t<74.21;
    if(!tile.visible)return;
    const y=3.64+4.1*(1-s(64.17,65.59,t));
    seam.visible=t>=69.72&&t<71.24;
    light.intensity=7.12*gate(69.49,69.93,71.21,71.79,t);
    rays.forEach((a,i)=>a.scale.x=s(69.72+i*.042,70.61+i*.027,t));
    plates.forEach(({x,z,r,rand,breakTime,vein,a},i)=>{
      const dt=max(0,t-breakTime);
      const fling=dt*dt*(21+rand*46)+dt*5;
      const shock=s(69.77+r*.067,69.93+r*.067,t);
      const k=(1-s(72.47,74.21,t));
      m.position.set(x-1+cos(a)*fling,y+dt*(3+rand*12)+sin(5.32*r-19*t)*shock*.059,z+sin(a)*fling);
      m.rotation.set(dt*rand*5.36,dt*2.13,dt*(rand-.5)*11);
      m.scale.setScalar(k);m.updateMatrix();tile.setMatrixAt(i,m.matrix);
      color.setHex(rand<.31?0x2183cd:rand<.65?0x209ae6:0x20a6ee);
      if(vein&&shock>0)color.lerp(flare,shock);
      tile.setColorAt(i,color);
    });
    tile.instanceMatrix.needsUpdate=true;tile.instanceColor!.needsUpdate=true;
  };
}
const flare=new T.Color(3.36,1.51,.23);

function spiral(f:Forge){
  const field=group(f.root,0,-78,0);
  const count=21600,points=new Float32Array(count*3),col=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    const u=ran(311+i),r=73+u**1.5*488,spread=ran(i+13)-.5;
    const theta=(i%4)*PI/2+sqrtArc(u)+.29*spread;
    const height=(ran(i+431)-.5)*(.9+u*41);
    points.set([r*cos(theta),height+sin(theta*2)*6.4,r*sin(theta)],3*i);
    const intensity=(.06+ran(i*354+.2)**9*2.35)*(1.32-abs(spread));
    col.set(i%2?[.24*intensity,.65*intensity,2.12*intensity]:
      [2.3*intensity,1.67*intensity,.41*intensity],3*i);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(points,3));
  geo.setAttribute('color',new T.BufferAttribute(col,3));
  const mat=new T.PointsMaterial({size:.54,vertexColors:true,depthWrite:false,transparent:true,
    blending:T.AdditiveBlending,fog:false});
  const dust=new T.Points(geo,mat);
  field.rotation.z=.27;field.add(dust);
  const hoops=[63,65,71,90].map((radius,i)=>{
    const part=new T.TorusGeometry(radius,i===0?.32:.127,6,312,TAU*(.72+.24*ran(i)));
    const band=new T.Mesh(part,new T.MeshBasicMaterial({color:i%2?0x7adfff:0xffbe58,fog:false}));
    band.material.color.multiplyScalar(i===0?2.95:1.5);
    band.rotation.x=PI/2;field.add(band);return band;
  });
  return (t:number)=>{
    const expand=s(72.42,76.75,t);
    field.visible=expand>0;
    field.scale.setScalar(.76+.26*expand);field.rotation.y=.4+sin(t*.9)*.16;
    dust.rotation.y=1.85*expand+t*.163;mat.opacity=expand;
    hoops.forEach((a,j)=>{
      a.visible=t>74.68;
      a.scale.setScalar(s(74.68+j*.14,76.56+j*.24,t));
      a.rotation.z=.91*t+j*1.7;
    });
  };
}
const sqrtArc=(u:number)=>Math.sqrt(u)*6.5;

// On the pull-out the two former landscapes are small enough to circle
// the island. Leave opposite sides of the frame, with the sky pillar clear.
function satellites(f:Forge){
  const ocean=group(f.root),wyrm=group(f.root);
  const shark=beast();
  f.put(shark.upper,ocean);f.put(shark.lower,ocean,0,-1);
  const fluke=f.put(shark.tail,ocean,0,0,-47);
  const tooth=new Grid('pearl');
  for(let i=-4;i<=4;i++)tooth.box(i*3,2,round(26-.4*i*i),i*3+1,4,round(26-.4*i*i),B.calcite);
  f.put(tooth,ocean);
  const face=f.put(head(),wyrm),segment=vertebra();
  const chain=Array.from({length:18},(_,i)=>f.put(segment,wyrm,0,0,-10-i*5.6,1-i*.029));
  return (t:number)=>{
    ocean.visible=wyrm.visible=t>74.75;
    if(!ocean.visible)return;
    const u=t-76,d=s(74.75,76.64,t);
    ocean.position.set(-106+u*26,-72+d*28+7*sin(2.36*u),-47+40*d+28*u);
    ocean.rotation.set(.15*cos(2.36*u),.45+.52*u,.13*sin(3*u));
    ocean.scale.setScalar(.64*d);fluke.rotation.y=.67*sin(5*u);
    wyrm.position.set(82+9*sin(1.23*u),-51+9*sin(1.67*u)+11*d,-21+8*u);
    wyrm.rotation.set(.033,.22-u*.48,-.074);
    wyrm.scale.setScalar(.83*d);
    face.rotation.y=-.25;
    chain.forEach((piece,i)=>{
      const a=(i+1)*.45-3*u;
      piece.position.x=sin(a)*.61*i;
      piece.position.y=cos(a)*.95*i;
      piece.rotation.x=-.074*i*sin(a);
      piece.rotation.y=-.052*i*cos(a);
    });
  };
}

function inhabited(f:Forge){
  const world=group(f.root,0,-47,0);
  const g=new Grid('the first block');
  for(let x=-35;x<35;x++)for(let z=-35;z<35;z++){
    const v=ran(x*731+z);
    const side=max(abs(x+.5),abs(z+.5));
    const yTop=side>30?0:round((1-side/33)*(3.5+2.95*sin(x*.24)*cos(z*.31)));
    if(side>=33.5){
      g.box(x,-69,z,x,yTop,z,(_x,y)=>{
        const w=ran(x+z*317+floor(y/4)*1081);
        if(y===0)return B.grass_green;
        if(y>-7-round(ran(floor(x/4)+17*floor(z/4))*12))return w<.6?B.moss_block:B.lime_wool;
        if(y< -52&&w<.33)return B.stone;
        return w>.81?B.coarse_dirt:w<.33?B.mud_bricks:B.dirt;
      });
    }else{
      const river=abs(x-11*sin(.13*z))<3.9;
      g.box(x,-2,z,x,yTop,z,river?B.prismarine_bricks:B.grass_green);
      if(river)g.set(x,yTop+1,z,B.water);
      else if(v>.76)g.set(x,yTop+1,z,v>.94?B.tulip_red:B.short_grass);
    }
  }
  g.box(-35,-69,-35,34,-69,34,B.deepslate);
  for(let i=0;i<66;i++){
    const x=round(ran(73*i)*62-31),z=round(ran(187*i)*62-31);
    if(Math.hypot(x,z)>16)tree(g,i%3===0?'cherry':i%3===1?'spruce':'fancy_oak',x,0,z,{size:.69+ran(i)*.53,seed:171+i});
  }
  for(const side of [-1,1]){
    keep(g,side*18,1,18,12,4,B.slate_roof);
    keep(g,side*29,0,29,8,3,B.clay_tile_roof);
    for(let i=-3;i<=3;i++)g.box(12*side+i,-47+abs(i)*3,35,12*side+i,0,35,abs(i)<2?B.water:B.oak_leaves);
  }
  f.put(g,world);
  f.put(palace(4),world,-17,1,-11,.81);
  const city=steeple(34,5,1);
  for(let i=0;i<5;i++)f.put(city,world,13+9*sin(1.24*i),1,-16+8*cos(1.24*i),.41+.43*ran(i));
  f.put(wheel(19,4,B.gold_block,B.deco_gold,14),world,0,12,-22,.71);
  const stars=group(f.root);
  const clouds=group(f.root);
  for(let i=0;i<58;i++){
    const a=i*2.4,r=58+ran(i)*126;
    const bank=group(clouds,sin(a)*r,-8-ran(i+3)*31,r*cos(a),.57+ran(i+78));
    for(let j=0;j<7;j++){
      const x=j*2.76-8.3,h=1.43+ran(i*7+j)*2.46;
      f.brick(bank,0x99c7fc,[x,h*.5,-4.5+9*ran(i+43*j)],[6.44,h,9.36],1.12);
      f.brick(bank,0xffefcf,[x,h,-4.5+9*ran(i+43*j)],[6.47,.32,9.39],1.65);
    }
  }
  const planets=[B.grass_green,B.snow,B.red_sand,B.cherry_leaves].map((t,j)=>{
    const a=new Grid('little world');
    a.box(-6,-12,-6,5,-1,5,[B.dirt,B.packed_ice,B.red_sand,B.prismarine_bricks][j]);a.box(-6,-2,-6,5,-1,5,t);
    if(j%2)tree(a,j===1?'spruce':'cherry',0,0,0,{seed:j,size:1.23});
    else keep(a,0,0,0,5,2,j?B.prismarine_bricks:B.clay_tile_roof);
    return a;
  });
  const worlds=Array.from({length:96},(_,i)=>{
    const a=i*2.4,r=136+333*ran(i+12),k=.38+ran(i+222)*1.79;
    return f.put(planets[i%4],stars,sin(a)*r,0,cos(a)*r,k);
  });
  return (t:number)=>{
    const flight=s(71.1,77.93,t);
    clouds.position.y=-306*s(70.87,73.14,t);
    clouds.rotation.y=t*.065;
    clouds.visible=t<73.14;
    world.rotation.y=.38+.62*flight;
    stars.rotation.y=.23*(t-75);
    worlds.forEach((a,i)=>{
      a.position.y=sin(i*178)*124-131-245*(1-flight)+8*sin(i+4*t);
      a.rotation.y=.38*t+i;a.rotation.z=.27*cos(t*1.12+i);
    });
  };
}

export function limit(f:Forge):Take{
  const counter=odometer(f),sky=canopy(f),system=inhabited(f),galaxy=spiral(f),pass=satellites(f);
  const turf=new Grid('last placement');turf.set(0,0,0,B.grass);
  const seed=group(f.root);f.put(turf,seed,-.5,-.5,-.5);
  const post=group(f.root);
  for(let i=0;i<46;i++)f.put(turf,post,-.5,-i-1,-.5);
  const blast=wheel(47,2,B.letter_gold,B.letter_gold,32);
  const shock=group(f.root,0,3.11,0);f.put(blast,shock,-.5,-.5);shock.rotation.x=PI/2;
  const lens=crane([
    [63.99,0,1.63,0,6,.23,-.16,53,-.105],[64.76,0,1.51,0,5.21,.19,-.03,49,.001],
    [65.96,.24,1.52,0,4.26,-.18,-.184,48,-.05],[66.67,.21,1.64,0,3.89,-.19,-.16,49,-.042],
    [67.66,.27,1.53,0,3.16,-.18,-.05,47,.037],[68.43,.22,1.53,.22,3.21,.164,.008,46,.039],
    [69.27,.14,1.84,0,3.98,.28,-.07,48,.071],[69.91,.19,1.95,0,4.34,.194,-.238,49,.015],
    [70.56,.17,1.79,0,4.51,.111,-.18,53,-.026],[71.05,.17,1.85,0,4.25,.068,-.21,52,0],
    [71.58,0,2.97,0,6.06,.083,-.31,73,.267],[72.26,0,2.91,0,9.7,.48,.171,59,.72],
    [73.04,0,1.24,0,13,.52,.79,52,.019],[74.21,0,-1,0,28,-.151,1.09,59,-.096],
    [75.17,0,-13,0,59,-.37,.849,57,-.132],[76.11,0,-49,0,123,.098,.556,58,-.063],
    [77.36,0,-68,0,173,.404,.39,53,.034],[78.46,0,-69,0,196,.51,.367,52,0],
    [79,0,-68,0,201,.555,.372,51,.017]],.54);
  const blue={...day,fogDensity:.005,ground:[.07,.36,.81] as V3,hemi:2.04};
  const stars={...dark,sunDir:[-.6,.04,-.85] as V3,glow:[.06,.037,.129] as V3,zenith:[.006,.012,.089] as V3,horizon:[.062,.036,.24] as V3,
    mid:[.013,.044,.237] as V3,ground:[.007,.014,.108] as V3,moon:0,clouds:.038,
    stars:2.03,lightDir:[.54,.73,.451] as V3,light:[3.93,3.36,2.47] as V3,hemi:2.12,fogDensity:.00156};
  f.stage?.fx.field(PK.FIREFLY,1900,[255,252,257],[.91,.73,.3],3.66,.205);
  f.spark([-1,3.04,.36],69.85,.45);
  f.spark([-1,3.19,.37],71.1,2.63,[.22,.88,1],181);
  for(let i=0;i<14;i++)f.spark([71*sin(i*2.4),-19+12*cos(i),63*cos(i*2.4)],75.46+.19*i,8.4,
    i%2?[1,.39,.073]:[.32,.8,1],282);
  return {lens,look:t=>lerpLook(blue,stars,s(70.82,72.54,t)),play(t){
    counter(t);sky(t);system(t);galaxy(t);pass(t);
    const toss=s(68.53,69.86,t),push=s(71.1,72.23,t),height=3*push;
    const start=s(64.42,65.19,t),reach=gate(65.59,66.3,66.84,67.29,t);
    const lift=gate(68.02,69.82,70.52,71.21,t);
    let pose=lerpPose(POSES.lookUp(t),POSES.stand(t),start);
    pose=lerpPose(pose,POSES.holdUp(t),reach+.71*lift);
    pose.head=[-.73*(reach+lift)-.32*(1-start),.54*gate(66.78,67.27,67.77,68.43,t),.12*sin(t*5.7)];
    pose=lerpPose(pose,POSES.cheer(t),s(70.79,71.23,t));
    const jump=reach*.83+height,turn=-.13+.25*sin(3*t);
    f.actor(t,[0,jump,0],pose,turn,1,t>66.25&&t<67.47?'surprise':t>67.73?'smile':'open',reach===0&&push===0);
    f.timer(t,-.79-.16*sin(4.5*t),1.32+.16*cos(5.97*t)+height,.19,.81);
    const hand=handPoint(f.body!.pl,pose);
    seed.visible=t>67.17;seed.scale.setScalar((.296+.655*toss)*s(67.17,67.71,t));
    seed.position.set(mix(hand[0]-.065,-1.05,toss),mix(hand[1]-.038,2.63,toss)+height,
      mix(hand[2]+.358,.025,toss)+.81*sin(toss*PI));
    seed.rotation.set(toss*PI,.029*(1-toss)+PI*toss,.08*(1-toss)+PI*toss);
    shock.visible=t>71.048&&t<72.65;shock.scale.setScalar(.026+1.43*s(71.05,72.65,t));
    post.position.y=height;
  }};
}
