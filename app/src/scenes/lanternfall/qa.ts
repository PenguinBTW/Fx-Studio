// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { QI, qAxis, type V3 } from '../../engine/voxel/core/math';
import { SolidQuery, type WordProbe } from '../../engine/voxel/core/qa';
import { attic, DESK, ROOM } from './sets/attic';
import { canal } from './sets/canal';
import { OUT, IN, HOME, interior, pip } from './timeline';
import { probes } from './score';
import { boat, actor, whale, shotAt, realm, timeAt, DIAL, END, FERRY, PAGES, SKY, STAGE } from './dream/route';
import { printPos, printWidth, verses } from './dream/verses';
import { ferry, garden, observatory } from './sets/garden';
import { theatre } from './sets/theatre';
import { leviathan } from './sets/whale';

export function qaSpec(short=false) {
  const {g}=canal(), {room,desk}=attic(), solid=new SolidQuery();
  const clock=(t:number)=>timeAt(t,short);
  const id=(t:number)=>realm(clock(t),short);
  const atticTime=(t:number)=>id(t)==='home'?16.35+(clock(t)-END)*.64:t;
  const inside=(t:number)=>id(t)==='opening'||id(t)==='home';
  for(const [grid,scale] of [[g,1],[room,ROOM],[desk,DESK]] as const)
    solid.add({grid,name:grid.name,pose:(t)=>inside(t)&&interior(t)===(grid===g)?{p:[0,0,0],q:QI(),s:scale}:null});
  solid.boxes.push(t=>!inside(t)||interior(t)?[]:[
    {min:[-.35,2.1,-.35],max:[.35,2.22,.35],name:'lid'},
    {min:[-.41,1.19,-.41],max:[.41,1.29,.41],name:'foot'},
    {min:[-.415,1.29,-.415],max:[.415,2.08,.31],name:'glass barrel'},
  ]);
  const hull=ferry(), origin=():V3=>[0,0,0];
  solid.add({grid:hull,name:'souvenir',pose:t=>id(t)==='home'?{p:[-.64,1.232,.453],q:qAxis([0,1,0],1.17),s:.0088}:null});
  for(const [part,grid,size,move] of [
    ['pool',garden(),1/3,origin],['pool',hull,.065,boat],['dial',observatory(),.17,origin],
    ['stage',theatre(),.137,origin],['sky',leviathan().g,.14,whale],
  ] as const)solid.add({name:grid.name,grid,pose:t=>id(t)===part?{p:move(clock(t)),q:QI(),s:size}:null});
  const words:WordProbe[]=[...probes];
  const shift=short?52:0;
  for(const [i,v] of verses.entries()){
    if(short&&i!==4)continue;
    for(const n of [0,1])words.push({line:6+i,word:n,text:`${v.start} row ${n}`,
      tIn:(n?[19.32,28.12,44.13,54.33,70.82][i]:v.start)-shift,
      tOut:[21.18,30.41,46.95,57.74,73.15][i]-shift,
      pts(t){
        const [x,y,z]=printPos(i,n,clock(t),short),pts:V3[]=[];
        for(let k=-8;k<=8;k++)for(let j=-1;j<=1;j++)
          pts.push([x+k*printWidth(i,n,short)/16,y+j*v.height*.56,z]);
        return pts;
      }});
  }
  const cuts=[OUT,IN,HOME,...(short?[]:[FERRY,DIAL,PAGES,STAGE]),SKY-shift,END-shift];
  return {from:0,to:short?40:92,cuts,cam:(t:number)=>shotAt(clock(t),short,short),
    chars:[{name:'Pip',at:(t:number)=>inside(t)?pip(atticTime(t)):actor(clock(t))}],words,solid,
    stats:{blocks:solid.srcs.reduce((n,src)=>n+src.grid.count,0),rows:words.length}};
}
