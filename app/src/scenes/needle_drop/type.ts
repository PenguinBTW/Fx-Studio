// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {glyphShapes,textPolys,loadFont,type Font} from '../icefairy/lib/vfont';
import type {Lyrics,Word} from '../../engine/lyrics';
import {T,node,mesh,paint,s,spring,hit,sin,gold,ivory,wire,type Set,type V3} from './studio';
import {sungNote} from './receiver';

function mintType(font:Font,text:string,fill:number,border:number){
  const path=textPolys(font,text,1,{letterSpacing:.014,steps:7});
  const shapes:T.Shape[]=[];
  for(const letter of path.glyphs)for(const poly of glyphShapes(letter.contours)){
    const points=(pts:number[][])=>pts.map(([x,y])=>new T.Vector2(x-path.width*.5,y-.319));
    const a=new T.Shape(points(poly.outer));
    for(const hole of poly.holes)a.holes.push(new T.Path(points(hole)));
    shapes.push(a);
  }
  const token=new T.Group();
  function piece(c:number,bevel:number,z:number,d:number,intensity:number){
    const g=new T.ExtrudeGeometry(shapes,{depth:d,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel});
    return mesh(token,g,paint(c,intensity),0,0,z);
  }
  piece(border,.039,-.116,.087,.11);
  const face=piece(fill,.005,.013,.031,.761);
  return {token,face,w:path.width};
}
const styles=['/mcpack/fonts/COOPBL.TTF','/mcpack/fonts/FORTE.TTF','/fonts/ArchivoItalic-w750-800.ttf',
  '/mcpack/fonts/BRUSHSCI.TTF','/mcpack/fonts/SHOWG.TTF'];
export async function lyrics(a:Set,b:Set,lead:Lyrics,read=loadFont){
  const fonts=await Promise.all(styles.map(read));
  const probes:{word:Word,face:T.Mesh,token:T.Group,end:number}[]=[];
  function line(set:Set,start:number,n:number,pos:V3,width:number,style:number,colors:number[],outline:number,tilt:number,
    bend:number,tick?:(base:T.Group,t:number)=>void){
    const base=node(set.root,...pos);
    const words=lead.words.slice(start,start+n).map((word,i)=>{
      let text=word.w.replaceAll('\u2019',"'");
      if(style===1||style===3||style===0)text=text[0]+text.slice(1).toLowerCase();
      const glyph=mintType(fonts[style],text,colors[i%colors.length],outline);
      const end=lead.lines[word.line].end;
      probes.push({...glyph,word,end});
      return {...glyph,word,end};
    });
    const gap=style===4?.389:.28,em=width/(words.reduce((v,a)=>v+a.w,0)+(n-1)*gap);
    let x=-width/2;
    base.rotation.z=tilt;
    if(tick)set.moves.push(t=>tick(base,t));
    for(const [i,{token,w,word,end}] of words.entries()){
      const mid=x+em*w/2;
      x+=em*(w+gap);
      const slot=node(base,mid,-bend*(mid/width)**2);
      slot.rotation.z=-2*bend*mid/(width*width);
      slot.add(token);
      if(style===2)sungNote(set,slot,i,word.start,end,em);
      set.moves.push(t=>{
        const u=spring((t-word.start+.044)/.177,1);
        const exit=s(end-.138,end+.021,t);
        token.visible=t>=word.start-.044&&exit<1;
        token.scale.setScalar(em*(.005+.995*u)*(1-.989*exit));
        token.rotation.x=(u-1)*1.29+exit*1.38;
        token.position.y=(u-1)*.36*em;
      });
    }
    return base;
  }
  line(a,0,3,[0,.804,.284],.944,0,[ivory,0xffbf59,ivory],0x481326,-.015,.149,(g,t)=>{
    g.position.x=.084*(1-s(1.55,2.086,t));
    g.position.y=.803+.076*hit(t,1.776,.183)+.03*hit(t,2.946);
  });
  line(a,3,1,[0,.266,.439],.474,1,[ivory],0x031930,.068,0,(g,t)=>{
    g.position.y=.266+.034*hit(t,2.95,.118)+.092*sin(s(1.464,2.06,t)*Math.PI);
  });
  line(a,4,4,[1.13,.804,.393],1.101,2,[ivory,gold,ivory,0xffb091],0x47122a,-.09,.095,(g,t)=>{
    const u=s(3.65,4.729,t);
    g.position.x=1.166+1.175*u+.015*hit(t,4.195,.162);
    g.position.y=.914-.496*s(3.89,4.399,t)+.046*hit(t,4.272,.116)-.026*hit(t,4.154,.071);
    g.position.z=.508-.379*s(4.122,4.423,t);
    g.rotation.z=-.089+.146*s(4,4.47,t)-.191*hit(t,4.162,.134);
    g.scale.setScalar(1-.331*s(3.819,4.406,t));
  });
  const cord=line(a,8,3,[2.451,.436,-.245],.713,1,[ivory,0x7dfff9,ivory],0x07333e,.035,.068,(g,t)=>{
    g.position.y=.412+.087*s(4.6,5.65,t)+.174*(1-s(4.459,4.706,t));
    g.position.z=-.197-.066*s(5.48,5.91,t)+.09*hit(t,5.433,.099);
    g.rotation.y=.094*sin(t*5);
    g.position.x=2.46-.087*s(4.43,4.732,t)+.103*s(4.719,5.52,t)+.071*hit(t,5.197,.169);
    g.scale.setScalar(1-.155*s(5.231,5.724,t)-.093*hit(t,5.433,.099));
  });
  const flourish=wire(cord,gold,[[-.388,-.035,-.022],[-.349,-.065,-.019],[-.232,-.058,-.017],
    [.035,-.043,-.017],[.299,-.061,-.019],[.387,-.009,-.021],[.337,.077,-.023],[.167,.093,-.03],[.102,.129,-.058]],.0037,1.12);
  a.moves.push(t=>{
    const start=Math.floor(72*s(5.639,5.907,t)),end=Math.floor(72*s(4.607,5.677,t));
    flourish.geometry.setDrawRange(start*48,48*(end-start));
    flourish.visible=t>4.607&&t<5.907;
  });
  line(b,11,3,[0,2.528,-.597],3.199,0,[ivory,ivory,0xffcf39],0x791d38,-.05,.651);
  line(b,14,3,[0,.458,.751],1.972,4,[ivory,ivory,gold],0x382131,.022,-.111,(g,t)=>{
    g.position.x=-.138*s(7.466,8.218,t);
  });
  return probes;
}
export function report(probes:Awaited<ReturnType<typeof lyrics>>,cam:T.PerspectiveCamera,t:number){
  const bridge=(globalThis as any).__motion;
  if(!bridge?.probe||bridge.recordText===false)return;
  const box=new T.Box3(),point=new T.Vector3(),vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  for(const {face,word,token,end} of probes){
    if(!token.visible||t<word.start-.035||t>=end)continue;
    const pr=new T.Matrix4().multiplyMatrices(vp,face.matrixWorld);
    const attr=face.geometry.getAttribute('position');
    box.makeEmpty();
    for(let j=0;j<attr.count;j++)box.expandByPoint(point.fromBufferAttribute(attr,j).applyMatrix4(pr));
    const x=960*(1+box.min.x),y=540*(1-box.max.y),w=(box.max.x-box.min.x)*960,h=(box.max.y-box.min.y)*540;
    bridge.textProbes.push({frameIdx:bridge.currentFrameIdx,t,text:word.w,fontFamily:'Enamel '+word.line,fontPx:h,fillStyle:'#fff',
      globalAlpha:1,layerId:'enamel:'+word.line,bbox:[x,y,x+w,y+h],w,h,cx:x+w*.5,cy:y+h*.5,hPct:h/10.8,isStroke:false});
  }
}
