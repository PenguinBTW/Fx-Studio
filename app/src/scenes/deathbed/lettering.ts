// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { glyphShapes,loadFont,textPolys,type Font } from '../icefairy/lib/vfont';
import type { Lyrics,Line } from '../../engine/lyrics';
import { easeOutBack } from '../../engine/voxel/core/math';
import { S,sin,cos,type Slate } from './marks';
import { group,paint } from './workbench';

type Face='flour'|'oak'|'note';
export interface LetterMark {
  x:number;y:number;width:number;height:number;face:Face;angle?:number;depth?:number;split?:number;
  handoff?:number;
}
export type Typeset=(i:number)=>LetterMark;
function cutWord(font:Font,text:string,kind:Face) {
  const poly=textPolys(font,text,1,{steps:6,letterSpacing:kind==='flour'?.017:.034});
  const shapes:T.Shape[]=[];
  for(const glyph of poly.glyphs)for(const contour of glyphShapes(glyph.contours)){
    const point=([x,y]:number[])=>new T.Vector2(x-poly.width/2,y-.31);
    const shape=new T.Shape(contour.outer.map(point));
    contour.holes.forEach(ring=>shape.holes.push(new T.Path(ring.map(point))));
    shapes.push(shape);
  }
  const make=(depth:number,r:number)=>{
    const geo=new T.ExtrudeGeometry(shapes,{depth,bevelSize:r,bevelThickness:.013,bevelSegments:2,curveSegments:3});
    geo.computeBoundingBox();return geo;
  };
  const front=make(kind==='note'?.017:.092,kind==='note'?.014:.009),edge=make(.096,kind==='oak'?.064:.058);
  return {front,edge,width:poly.width};
}

export async function types(parent:T.Object3D,lyrics:Lyrics,layout:Typeset) {
  const source=async(file:string,fallback:string)=>loadFont(`/mcpack/fonts/${file}`).catch(()=>loadFont(`/fonts/${fallback}.ttf`));
  const [flour,oak,note]=await Promise.all([source('FORTE.TTF','CormorantItalic-600'),
    source('COOPBL.TTF','Archivo-w1000-900'),source('segoescb.ttf','Cormorant-600')]);
  const fonts={flour,oak,note},library=new Map<string,ReturnType<typeof cutWord>>();
  const wafer=paint(0xfff0c3,.57),eggshell=paint(0xfff7db,.76),
    russet=paint(0x611919,.14),ink=paint(0x342036,.29),leaf=paint(0x102332,.14);
  // On a phone, let a new cluster take the previous one's place rather
  // than making a six-word line compete with the faces beneath it.
  const phrases=lyrics.lines.flatMap((line:Line,i)=>{
    const mark=layout(i),n=mark.handoff;
    if(!n)return [{...line,mark}];
    const at=line.words[n].start;
    return [{...line,mark,words:line.words.slice(0,n),end:at},
      {...line,mark,words:line.words.slice(n),start:at}];
  });
  const lines=phrases.map((line,i)=>{
    const mark=line.mark,kind=mark.face,holder=group(parent);
    const words=line.words.map(w=>{
      const word=w.w.replace(/\u2019/g,"'"),key=kind+word;
      if(!library.has(key))library.set(key,cutWord(fonts[kind],word,kind));
      const {front,edge,width}=library.get(key)!;
      const body=group(holder);
      const main=new T.Mesh(front,kind==='note'?ink:kind==='oak'?wafer:eggshell);
      const rim=new T.Mesh(edge,kind==='note'?eggshell:kind==='oak'?russet:leaf);
      rim.position.set(.014,-.009,-.118);rim.castShadow=true;
      main.castShadow=true;body.add(rim,main);
      return {body,main,width,word,start:w.start};
    });
    const gap=.32;
    const rows=mark.split?[words.slice(0,mark.split),words.slice(mark.split)]:[words];
    const lengths=rows.map(row=>row.reduce((s,w)=>s+w.width+gap,0)-gap);
    const width=Math.max(...lengths);
    rows.forEach((row,j)=>{
      let cursor=-lengths[j]*.5;
      for(const w of row){
        w.body.position.x=cursor+w.width*.5;
        w.body.userData.baseline=-j*1.145;
        cursor+=w.width+gap;
      }
    });
    const next=phrases[i+1],quick=!!mark.handoff;
    const lead=quick?.024:.044;
    const end=Math.min(line.end,next?next.start-(next.mark.handoff?.028:.051):Infinity);
    return {holder,words,mark,width,start:line.start,end,lead,quick};
  });
  const vp=new T.Matrix4(),box=new T.Box3();
  return (t:number,frame:Slate,cam:T.PerspectiveCamera,probe:boolean)=>{
    const bridge=(window as any).__motion;
    const log=probe&&bridge?.probe&&bridge.recordText!==false;
    if(log)vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    for(const line of lines){
      const {holder,mark,words,width,start,end,lead,quick}=line;
      holder.visible=t>=start-lead&&t<end;
      if(!holder.visible)continue;
      const age=t-start;
      const distance=Math.max(.12,(frame.lens.focus??5)*(mark.depth??.56));
      const h=2*distance*Math.tan(cam.fov*Math.PI/360),w=h*cam.aspect;
      const size=Math.min(w*mark.width/width,h*mark.height/.76);
      holder.position.set(w*(mark.x-.5+.007*sin(2.7*age)),h*(.5-mark.y+.006*sin(3*age)),-distance)
        .applyQuaternion(cam.quaternion).add(cam.position);
      holder.quaternion.copy(cam.quaternion);
      holder.rotateY(.041*sin(age*2.9+mark.x));holder.rotateZ((mark.angle??0)+.012*sin(age*2.8));
      holder.scale.setScalar(size);
      const depart=S(end-(quick?.04:.069),end,t);
      for(const [i,word] of words.entries()){
        const dt=t-word.start+lead;
        word.body.visible=dt>0;
        if(dt<=0)continue;
        const growth=easeOutBack(dt/(quick?.123:.198),quick?.85:1.02);
        const k=Math.max(.0001,growth*(1-depart));
        word.body.position.y=word.body.userData.baseline+.021*cos(age*5+i)-.15*(1-growth)+depart*.078;
        word.body.position.z=-.28*(1-growth);
        word.body.rotation.x=(1-growth)*.53;
        word.body.scale.setScalar(k);
        if(log&&k>.035){
          word.main.updateWorldMatrix(true,false);
          box.copy(word.main.geometry.boundingBox!).applyMatrix4(new T.Matrix4().multiplyMatrices(vp,word.main.matrixWorld));
          const x=960*(1+box.min.x),y=540*(1-box.max.y),bw=960*(box.max.x-box.min.x),bh=540*(box.max.y-box.min.y);
          bridge.textProbes.push({frameIdx:bridge.currentFrameIdx,t,text:word.word,fontFamily:'River '+mark.face,fontPx:bh,
            fillStyle:mark.face==='note'?'#342036':'#fff7db',globalAlpha:Math.min(1,k),layerId:'river:'+start,
            bbox:[x,y,x+bw,y+bh],w:bw,h:bh,cx:x+bw*.5,cy:y+bh*.5,hPct:bh/10.8,isStroke:false});
        }
      }
    }
  };
}
