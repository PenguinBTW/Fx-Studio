// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {VoxelCharacter,type Expr} from '../../engine/voxel/render/character';
import {partPoses,POSES,type Placement,type Pose} from '../../engine/voxel/core/rig';
import {poseApply,poseMatrix} from '../../engine/voxel/core/math';
import {T,node,box,hoop,disc,daisy,wire,s,sin,cos,PI,ink,gold,mint,rose,ivory,hit,type Set,type V3} from './studio';

const he={skin:0xf0ae77,hair:0x392032,hair2:0x26162c,eyes:0x271630,cheeks:0xd26350,
  top:0xe72b3e,top2:0x912343,tee:0xffe29a,bottom:0x293056,shoes:0xfff4cf,scarf:0xffb231};
const she={skin:0xffc391,hair:0x7d321e,hair2:0x4b1b22,eyes:0x174248,cheeks:0xf77066,
  top:0x08b6a1,top2:0x005574,tee:0xfef2d9,bottom:0x1c4960,shoes:0x713742,skirt:true,longHair:true};
export const switchAt=6.083;
export function performance(t:number,girl:boolean,summer:boolean){
  const pose=POSES.stand(t);
  let face:Expr='open';
  let pl:Placement;
  if(summer){
    const lean=s(6.46,7.21,t),gift=s(7.17,8.035,t),answer=s(7.874,8.34,t);
    const a=girl?-1:1;
    pl={p:[-.685*a,0,0],yaw:a*(.64+.36*lean-.462*answer)};
    pose.tuck=.062*lean*(1-gift)+.034*hit(t,8.29);
    pose.body=[.027+.096*lean-.09*gift,0,-a*(.053*lean+.071*answer)];
    pose.head=[.075+.205*lean-.531*gift+.242*answer,a*(.118-.091*lean-.609*answer),a*(.04+.16*answer)];
    if(!girl){
      const toss=s(7.212,7.56,t);
      pose.armL=[.229*lean+.08,.12,.102+.13*gift];
      pose.armR=[-.537-.692*lean-.579*toss+1.426*s(7.578,8.104,t),.338*lean,.047+.164*answer];
    }else{
      pose.armR=[-.09-.043*lean+.346*answer,0,.09];
      pose.armL=[-.28-.293*gift-1.55*answer,.267*answer,.07+.27*answer];
    }
    if(t>(girl?7.88:8.21))face='smile';
    if(girl&&t>7.58&&t<7.86)face='surprise';
    if(hit(t,girl?8.11:7.09,.056)>.33)face='blink';
  }else if(girl){
    const turn=s(3.58,4.29,t),listen=s(4.794,5.683,t);
    pl={p:[2.46,-1,-.76],yaw:-.41-.21*listen};
    pose.head=[.27-.155*turn-.117*listen,.33-.285*turn-.988*listen,.11*turn-.132*listen];
    pose.body=[.02,.02,.027-.055*turn];
    pose.armR=[-.43-.82*turn,0,.071];
    pose.armL=[-.24-2.178*listen,1.079*listen,.084+.075*listen];
    if(turn>.61)face='surprise';
    if(t>4.588)face='smile';
    if(hit(t,4.54,.049)>.32||t>5.31)face='blink';
  }else{
    const press=s(0,.29,t),release=s(.41,.97,t),snap=s(1.54,2.03,t),wow=hit(t,2.264,.28);
    pl={p:[-.874,-1,-.805],yaw:.46};
    pose.tuck=.144*(1-release)+.1*hit(t,1.58)+.028*sin(t*5.2);
    pose.body=[.077-.083*release-.139*wow,-.033,.071*release+.168*s(2.101,2.782,t)];
    pose.head=[.24+.11*press-.19*release-.17*wow,.007+.49*s(2.41,3.38,t),-.157*release+.218*wow];
    pose.armL=[-1.4-.37*press+.92*release-.54*wow,-.06,.061+.57*snap];
    pose.armR=[-.94-.55*press+.83*release-.62*wow,.23,.07+.47*snap];
    if(t>1.837)face='surprise';
    if(t>2.76)face='smile';
    if(hit(t,1.61,.06)+hit(t,2.72,.05)>.36)face='blink';
  }
  return {pl,pose,face,grounded:true};
}
const anchor=(pose:Pose,pl:Placement)=>partPoses(pl,pose).head;
export function portal(t:number){
  const {pose,pl}=performance(t,true,false);
  return poseApply(anchor(pose,pl),[6.86,3.9,0]);
}
export function axis(t:number){
  const {pose,pl}=performance(t,true,false);
  return poseApply(anchor(pose,pl),[22.86,3.9,0]);
}
export function cast(set:Set,summer:boolean){
  const pair=[false,true].map(girl=>{
    const a=new VoxelCharacter(girl?she:he,girl?31:83);
    const smile=a.faces.smile;
    const pixels=smile.image.data as Uint8Array;
    for(let u=0;u<8;u++)for(let v=3;v<=6;v++){
      const offset=((8+v)*64+8+u)*4;
      if((v===4&&[1,2,5,6].includes(u))||(v===5&&(u===2||u===5))||(v===6&&(u===3||u===4)))
        pixels.set(v===4?[65,25,35]:v===5?[191,95,68]:[129,55,47],offset);
      if(v===3&&(u===2||u===5))pixels.set([255,187,142],offset);
    }
    smile.needsUpdate=true;
    set.root.add(a.root);
    const head=node(set.root);head.matrixAutoUpdate=false;
    const body=node(set.root);body.matrixAutoUpdate=false;
    const fringe=girl?0x893021:0x411f2e;
    for(const [x,y,h] of [[-3.62,5.83,3.3],[-2.66,6.7,1.91],[-1.23,6.88,1.34],[.86,7.08,1.32],[2.27,6.7,1.16],[3.56,5.93,2.84]])
      box(head,fringe,x,y,4.475,1,h,.55);
    for(const d of [-1,1]){
      box(body,girl?ivory:gold,d*3.42,6.54,2.31,.44,9.36,.27);
      if(girl){
        box(head,0x642025,d*3.47,2.65,4.27,1.27,4.83,1);
        box(head,0x9e4124,d*3.75,.12,4.06,.83,1.74,1);
      }else{
        box(head,0x462433,d*3.97,5.32,-1,1.12,3.51,5.84);
      }
    }
    if(!girl){
      box(head,0xd52638,0,8.32,-.07,9.36,1.82,9.16);
      box(head,0xec3d46,-.41,9.49,-.27,7.48,.65,7.25);
      box(head,0x8c1939,0,7.58,-5.35,8.25,.7,2.8);
      box(head,0xf87345,0,7.77,4.61,9.49,.54,.44);
      box(head,gold,2.6,8.33,4.71,1.72,1.49,.23,.37);
      box(head,ivory,2.6,8.33,4.88,.7,.74,.17,.44);
    }
    if(girl&&summer){
      box(head,0x115559,0,7.38,-.24,9.27,1.06,9.56);
      box(head,mint,0,7.36,4.61,9.24,.56,.27,.28);
    }
    set.moves.push(t=>{
      const {pl,pose,face}=performance(t,girl,summer);
      a.set(pl,pose,1,summer?.084:.225);
      a.u.uRim.value=summer?.11:.073;
      a.setFace(face);
      const parts=partPoses(pl,pose);
      for(const [piece,matrix] of [[head,parts.head],[body,parts.body]] as const){
        poseMatrix(matrix,piece.matrix.elements);piece.matrixWorldNeedsUpdate=true;
      }
    });
    return {head,body};
  });
  return pair[1].head;
}
export function phones(head:T.Group){
  for(const d of [-1,1]){
    const ear=node(head,4.5*d,3.9,0);
    ear.rotation.y=d*PI/2;
    disc(ear,ink,0,0,.33,3.15,1.38);
    disc(ear,0x086064,0,0,1.06,3.24,.36);
    disc(ear,mint,0,0,1.36,3.14,.4,.186);
    hoop(ear,gold,0,0,1.61,2.68,.2,.32);
    hoop(ear,ivory,0,0,1.69,2.4,.052,.54);
    disc(ear,ink,0,0,1.6,2.46,.135);
    for(let k=0;k<24;k++){
      const a=k*PI/12;
      box(ear,k%3?0x3a1a2b:gold,2.92*cos(a),2.92*sin(a),1.575,.28,.09,.053).rotation.z=a;
    }
    for(let k=0;k<6;k++)hoop(ear,k===1?gold:0x442035,0,0,1.72,.57+k*.276,.043,.26);
    daisy(ear,0,0,1.82,.98);
  }
  for(const dz of [-.57,.57])wire(head,gold,[[-4.92,5.4,dz],[-4.94,8,dz],[-3.76,9.18,dz],[0,9.49,dz],[3.76,9.18,dz],[4.94,8,dz],[4.92,5.4,dz]],.2);
  box(head,mint,0,9.54,0,7.24,.72,1.69);
  daisy(head,3.35,6.88,4.89,1.43).rotation.z=.15;
}
export function flowerToHair(a:T.Group,t:number){
  const boy=performance(Math.min(7.422,t),false,true),girl=performance(t,true,true);
  const from=poseApply(partPoses(boy.pl,boy.pose).armR,[0,-11.18,1.78]);
  const to=poseApply(anchor(girl.pose,girl.pl),[3.35,6.88,4.91]);
  const k=s(7.388,8.091,t);
  const pt:V3=[from[0]+(to[0]-from[0])*k,from[1]+(to[1]-from[1])*k+.371*sin(PI*k),from[2]+(to[2]-from[2])*k+.059*sin(k*PI)];
  a.position.set(...pt);a.rotation.set(-.24+.24*k,-.44*k,PI*2*k+.15);
  a.scale.setScalar(1.033+.29*(1-k)+.34*sin(PI*k)+.24*hit(t,8.19));
}
export function pixelHeart(p:T.Object3D,r:number){
  const a=node(p);
  for(const [j,row] of ['0110110','1111111','1111111','0111110','0011100','0001000'].entries())
    for(let i=0;i<7;i++)if(row[i]==='1')box(a,i===1&&j===1?ivory:rose,r*(i-3),r*(2.5-j),0,r,r,r,.95);
  return a;
}
