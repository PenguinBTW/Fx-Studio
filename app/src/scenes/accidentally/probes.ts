// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { flightPose, type Flight } from '../../engine/voxel/core/choreo';
import { linesFromJSON } from '../../engine/voxel/core/lyrics';
import type { Lyrics } from '../../engine/lyrics';
import { signLetters, signPose } from './marquee';

// The text analyzer consumes logical 1920x1080 coordinates for both aspects.
// Probe each word, not the growing phrase: the first syllable shouldn't count
// as the entrance of every later word in the same line.
export function typeProbes(lyrics:Lyrics){
  const sign=linesFromJSON(lyrics).find((_,i)=>(lyrics.lines[i] as {kind?:string}).kind==='nest');
  const blocks:{text:string,flights:Flight[]}[]=[];
  if(sign){
    const {layout,flights}=signLetters(sign);
    for(const w of layout.words){
      blocks.push({text:w.text,flights:flights.filter(f=>f.p1[0]>=w.x0&&f.p1[0]<w.x0+w.w)});
    }
  }
  const point=new T.Vector3(),vp=new T.Matrix4(),mvp=new T.Matrix4();
  const bounds=new T.Box3();
  // The bevel and sidewall triangles share most of their vertices. Cache
  // each distinct location once, without replacing the outline by a box.
  const outlines=new WeakMap<T.BufferGeometry,T.BufferAttribute>();
  function outline(geo:T.BufferGeometry){
    const cached=outlines.get(geo);
    if(cached)return cached;
    const src=geo.getAttribute('position'),seen=new Set<string>(),xyz:number[]=[];
    for(let i=0;i<src.count;i++){
      const x=src.getX(i),y=src.getY(i),z=src.getZ(i),key=`${x},${y},${z}`;
      if(!seen.has(key)){xyz.push(x,y,z);seen.add(key);}
    }
    const result=new T.Float32BufferAttribute(xyz,3);
    outlines.set(geo,result);
    return result;
  }
  let t=0;
  function emit(text:string,kind:string,alpha:number,start:number){
    if(bounds.isEmpty())return;
    const {min,max}=bounds;
    const x=960*(1+min.x),y=540*(1-max.y),w=(max.x-min.x)*960,h=(max.y-min.y)*540;
    const bridge=(window as any).__motion;
    bridge.textProbes.push({frameIdx:bridge.currentFrameIdx,t,text,fontFamily:'Scoop '+kind,fontPx:h,
      fillStyle:'#fff',globalAlpha:alpha,layerId:`sculpture:${start}`,bbox:[x,y,x+w,y+h],w,h,cx:x+w/2,cy:y+h/2,hPct:h/10.8,isStroke:false});
  }
  return {
    begin(time:number,cam:T.PerspectiveCamera){
      const bridge=(window as any).__motion;
      if(!bridge?.probe||bridge.recordText===false)return false;
      t=time;
      vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
      if(sign&&t>=sign.start-.05&&t<sign.end+.21){
        const {p,s}=signPose(t);
        for(const word of blocks){
          bounds.makeEmpty();
          for(const f of word.flights){
            const pose=flightPose(f,t);
            if(!pose.visible)continue;
            const half=pose.s*.5;
            for(const x of [-half,half])for(const y of [-half,half])for(const z of [-half,half]){
              point.set(p[0]+s*(pose.p[0]+x),p[1]+s*(pose.p[1]+y),p[2]+s*(pose.p[2]+z));
              bounds.expandByPoint(point.applyMatrix4(vp));
            }
          }
          emit(word.text,'nest',1,sign.start);
        }
      }
      return true;
    },
    word(text:string,kind:string,alpha:number,group:T.Group,start:number){
      group.updateWorldMatrix(true,true);
      bounds.makeEmpty();
      for(const child of group.children){
        if(!(child instanceof T.Mesh))continue;
        const vertices=outline(child.geometry);
        mvp.multiplyMatrices(vp,child.matrixWorld);
        for(let i=0;i<vertices.count;i++){
          bounds.expandByPoint(point.fromBufferAttribute(vertices,i).applyMatrix4(mvp));
        }
      }
      emit(text,kind,alpha,start);
    }
  };
}
