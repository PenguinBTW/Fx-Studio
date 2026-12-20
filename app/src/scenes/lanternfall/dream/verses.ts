// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type { Lyrics } from '../../../engine/lyrics';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { easeOutBack, smooth as s, type V3 } from '../../../engine/voxel/core/math';
import { loadFont } from '../../icefairy/lib/vfont';
import { Text3D } from '../../icefairy/lib/text3d';
import { marquee } from '../fx/letters';
import { boat, whale } from './route';
import { group, type Shop } from './craft';

export const verses=[
  {start:18.86, split:2,width:[4.12,5.96],y:[3.98,3.26],height:.51,z:-.3},
  {start:26.98, split:4,width:[4.86,5.78],y:[4.37,3.48],height:.62,z:-1.04},
  {start:42.50, split:3,width:[6.76,5.95],y:[4.11,3.26],height:.58,z:-1.12},
  {start:53.37, split:4,width:[5.92,6.35],y:[4.45,3.66],height:.53,z:-.86},
  {start:69.66, split:4,width:[4.77,5.21],y:[5.75,5.01],height:.55,z:.48},
];
export function printWidth(i:number,n:number,tall:boolean) {
  return tall&&i===4?[3.52,3.88][n]:verses[i].width[n];
}
export function printPos(i:number,line:number,t:number,tall:boolean):V3 {
  const row=verses[i], [x,y,z]=i===0?boat(t):i===4?whale(t):[0,0,0];
  return [x,row.y[line]+(i===4?y:0),z+row.z];
}
function cartouche(parent:T.Group,kit:Shop,stage:boolean) {
  const root=group(parent),mat=kit.paint(stage?0x51162a:0x0d1a36);
  const half=stage?3.53:3.27;
  kit.box(root,0,0,0,half*2,1.79,.09,mat);
  for(const d of [-1,1]){
    kit.box(root,0,d*.897,.01,half*2,.048,.11,kit.brass);
    kit.box(root,0,d*.84,.052,half*1.93,.014,.024,kit.brass);
    kit.box(root,d*(half-.05),0,.06,.045,1.73,.044,kit.brass);
    kit.box(root,d*(half+.105),0,0,.23,1.44,.089,mat);
    kit.box(root,d*(half+.24),0,0,.11,.87,.092,mat);
    kit.stud(root,d*half,0,.085,.265);
    for(const side of [-1,1]) {
      kit.box(root,side*(half-.16),d*.789,.07,.096,.096,.026,kit.brass).rotation.z=.785;
      for(let j=0;j<3;j++)kit.box(root,side*(half-.31-.097*j),d*.786,.06,.048,.048,.021,kit.brass);
    }
    if(stage)kit.box(root,d*(half-.24),2.52,-.07,.037,3.23,.037,kit.brass);
  }
  return root;
}
export async function versesInSpace(stage:VoxelStage,parent:T.Group,lyrics:Lyrics,short:boolean,tall:boolean,kit:Shop) {
  const [round,serif,brush]=await Promise.all(['ARLRDBD.TTF','COOPBL.TTF','SCRIPTBL.TTF'].map(n=>loadFont(`mcpack/fonts/${n}`)));
  const updates:((t:number)=>void)[]=[];
  for(const [i,row] of verses.entries()){
    if(short && i!==4)continue;
    const offset=short?52:0;
    const lyricsRow=lyrics.lines.find(l=>Math.abs(l.start+offset-row.start)<.015);
    if(!lyricsRow)throw new Error(`Missing vocal cue at ${row.start}`);
    if(i===1||i===3) {
      const board=cartouche(parent,kit,i===3);
      board.position.set(0,(row.y[0]+row.y[1])*.5,row.z-.27);
      updates.push(t=>{
        const appear=s(row.start-.48,row.start+.12,t)-s(lyricsRow.end+.03,lyricsRow.end+.53,t);
        board.visible=appear>0;
        board.scale.set(Math.max(.001,appear),Math.max(.001,appear),1);
        board.rotation.z=.014*Math.sin(t*1.87+i);
      });
    }
    for(const n of [0,1]) {
      const root=group(parent),words=lyricsRow.words.slice(n?row.split:0,n?undefined:row.split);
      const script=n===1&&(i===0||i===1||i===4), voxel=!n&&(i===0||i===3);
      const color=script?i===0?'cream':'gold':i===2?n?'gold':'cream':n?'pink':'cream';
      const parts=words.map(w=>{
        const text=w.w.replace(/\u2019/g,"'");
        const glyph=voxel?marquee(stage,text,round,i!==0):new Text3D(text,{font:script?brush:n?serif:round,
          size:1,mat:color,depth:.085,bevel:.008,emissive:script?.99:.73,ls:.022,steps:7});
        const holder=group(root);holder.add(glyph.group);
        if(glyph instanceof Text3D){
          const shade=new T.MeshBasicMaterial({color:i===2?0x531f24:0x150923,fog:false});
          const glaze=new T.MeshStandardMaterial({color:script?0xffdc79:0xfff7e9,roughness:.51,
            emissive:script?0xffb63c:0xfff0d3,emissiveIntensity:script?1.12:.86});
          for(const g of glyph.glyphs){
            g.mesh.castShadow=false;
            if(script || i===4)g.mesh.material=glaze;
            for(let j=0;j<8;j++){
              const a=Math.PI*j/4;
              const back=new T.Mesh(g.mesh.geometry,shade);
              const rim=i===4?.045:.026;
              back.position.copy(g.c);back.position.x+=rim*Math.cos(a);
              back.position.y+=rim*Math.sin(a)-.024;back.position.z-=.044;
              glyph.group.add(back);
            }
          }
        }
        return {holder,w:glyph.width,h:glyph instanceof Text3D?glyph.height:.78,on:w.start+offset};
      });
      const gap=script?.39:.28,width=parts.reduce((a,p)=>a+p.w+gap,0)-gap;
      const height=Math.max(...parts.map(p=>p.h));
      const scaleX=printWidth(i,n,tall)/width,scaleY=row.height*(script?1.16:1)/height;
      root.scale.set(scaleX,scaleY,scaleY);
      let cur=-width/2;
      for(const p of parts){p.holder.position.x=cur+p.w/2;cur+=p.w+gap;}
      updates.push(t=>{
        const leave=s(lyricsRow.end+offset-.05,lyricsRow.end+offset+.13,t);
        root.visible=t>parts[0].on-.046 && leave<1;
        if(!root.visible)return;
        root.position.set(...printPos(i,n,t,tall));
        if(i===2)root.position.y+=.01*Math.sin(t*1.61);
        root.rotation.z=i===2?.036*Math.sin(t*1.61):.025*Math.sin(t*1.87+i);
        for(const {holder,on} of parts) {
          const q=s(on-.046,on+.165,t);
          holder.visible=q>0;
          holder.scale.setScalar(Math.max(.001,easeOutBack(q,1.12)*(1-leave)));
          holder.position.y=-.38*(1-q)+.57*leave;
          holder.rotation.x=.57*(1-q)+leave*1.49;
        }
      });
    }
  }
  return (t:number)=>{for(const u of updates)u(t);};
}
