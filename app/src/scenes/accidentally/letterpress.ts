// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { smooth as s, easeOutBack } from '../../engine/voxel/core/math';
import type { Lyrics } from '../../engine/lyrics';
import { loadFont, textPolys, glyphShapes, type Font } from '../icefairy/lib/vfont';
import { sin, cos, PI, carry, clock, dish, kick, place } from './clock';
import { typeProbes } from './probes';
import { red, cream, wine, white, lemon, mint, ink, pink, sea, blue, part, mesh, box, mat, ball, type Parent } from './workshop';

const faces=['COOPBL','SHOWG','SCRIPTBL','GILLUBCD','FORTE','ARLRDBD','MAGNETOB','BAUHS93'];
const palettes:Record<string,number[]> = {
  say:[5,ink,white,red],ask:[0,wine,cream,ink],ink:[1,lemon,ink,white],call:[1,white,wine,lemon],
  swing:[4,cream,wine,red],stop:[3,lemon,wine,white],idea:[7,mint,ink,white],turn:[6,lemon,ink,red],
  earth:[0,mint,ink,cream],crowd:[3,white,ink,red],pop:[0,pink,wine,cream],dial:[3,cream,ink,lemon],
  rx:[5,white,sea,lemon],snow:[0,white,blue,mint],speed:[6,lemon,ink,red],spring:[4,pink,wine,cream],
  sky:[5,white,blue,mint],sun:[1,lemon,wine,cream],flag:[1,red,white,wine],cream:[0,cream,wine,pink],
  loop:[7,mint,sea,cream],wire:[1,lemon,ink,red],night:[3,ink,cream,red],near:[0,white,wine,red],
  hush:[4,white,ink,lemon],nest:[5,lemon,wine,white],jump:[1,white,blue,lemon],light:[2,white,sea,cream],
  fair:[4,lemon,wine,cream],stamp:[0,cream,wine,red],rose:[2,white,wine,pink],
  print:[3,lemon,ink,red],reef:[7,white,sea,mint],title:[4,cream,wine,red]
};
type Word={w:string,start:number};
type Cue={kind:string,words:Word[],start:number,end:number};
function script(w:string,id:number) {
  if(id===1||id===3)return w.toUpperCase();
  return w;
}
function ticket(sign:Parent,width:number,height:number) {
  const w=width*.5+.65,h=height*.5+.24;
  for(const [edge,z,c] of [[.067,-.39,wine],[.032,-.34,lemon],[0,-.29,ink]]){
    const x=w+edge,y=h+edge;
    const path=new T.Shape();
    path.moveTo(-x,-y);path.lineTo(x,-y);path.lineTo(x,-.19);
    path.absarc(x,0,.19,-PI/2,-3*PI/2,true);
    path.lineTo(x,y);path.lineTo(-x,y);path.lineTo(-x,.19);
    path.absarc(-x,0,.19,PI/2,-PI/2,true);
    path.closePath();
    const plate=mesh(sign,new T.ExtrudeGeometry(path,{depth:.044,bevelEnabled:false}),c,0,0,z,.26);
    plate.castShadow=plate.receiveShadow=false;
  }
  for(const side of [-1,1]){
    for(let k=-3;k<=3;k++)box(sign,side*(w-.497),k*h*.26,-.222,.021,.082,.021,cream,.63);
    for(const k of [-1,1])ball(sign,side*(w-.258),k*h*.6,-.207,.066,lemon,1.25);
  }
}
function typeface(font:Font,text:string,spacing:number,edge:number) {
  const poly=textPolys(font,text,1,{letterSpacing:spacing,steps:5});
  const shapes:T.Shape[]=[];
  for(const g of poly.glyphs)for(const contour of glyphShapes(g.contours)){
    const make=([x,y]:number[])=>new T.Vector2(x-poly.width*.5,y-(poly.minY+poly.maxY)*.5);
    const path=new T.Shape(contour.outer.map(make));
    for(const h of contour.holes)path.holes.push(new T.Path(h.map(make)));
    shapes.push(path);
  }
  const geo=new T.ExtrudeGeometry(shapes,{depth:edge>.03?.105:.078,bevelSize:edge,bevelThickness:.017,
    bevelSegments:edge>.03?1:2,curveSegments:2});
  geo.computeBoundingBox();return {geo,width:poly.width,height:poly.maxY-poly.minY};
}
function cues(lyrics:Lyrics,tall:boolean) {
  const list:Cue[]=[];
  if(!tall)list.push({words:[{w:'Accidentally',start:10.19}],kind:'title',start:10.19,end:15.42});
  for(const l of lyrics.lines){
    const kind=(l as typeof l & {kind:string}).kind;
    if(kind==='nest')continue;
    const arr=l.words.map(w=>({w:w.w.replace(/\u2019/g,"'"),start:w.start}));
    if(kind==='call'||kind==='speed'&&arr.length===2) {
      const n=arr.length/2;
      for(let j=0;j<2;j++)list.push({words:arr.slice(j*n,(j+1)*n),start:arr[j*n].start,
        end:j?l.end:arr[n].start,kind});
    } else if(l.i>=56&&l.i<=63&&arr.length>1&&!tall) {
      list.push({words:arr.slice(0,1),start:l.start,end:arr[1].start-.046,kind},
        {words:arr.slice(1),start:arr[1].start,end:l.end,kind});
    } else {
      list.push({words:arr,kind,start:l.start,end:l.end});
    }
  }
  // The sung end is not always a good time to clear the sign. Let a quick
  // answer hang in the rest. In a back-to-back exchange, share a single
  // handoff time so the last syllable doesn't shrink under the next one.
  const tail=(line:Cue)=>line.end-line.words[line.words.length-1].start;
  const leads=list.map((line,i)=>{
    const prev=list[i-1];
    if(!prev||tail(prev)>=.8||line.start-prev.end>=.1)return .046;
    // For a quarter-second pickup, trade the anticipation for a full read.
    if(tail(prev)<.32)return 0;
    return tail(prev)<.5?1/60:.024;
  });
  return list.map((line,i)=>{
    const next=list[i+1],room=next?next.start-leads[i+1]:Infinity;
    const quick=tail(line)<.8;
    const rest=quick?Math.min(.31,Math.max(0,.63-tail(line))):0;
    const end=quick?Math.min(room,line.end+rest):Math.min(room,line.end)-.014;
    const release=quick&&end-line.end<.08?3/60:.093;
    return {...line,end,release,lead:leads[i]};
  });
}
export async function press(p:Parent,lyrics:Lyrics,tall:boolean) {
  const fonts=await Promise.all(faces.map(f=>loadFont(`/mcpack/fonts/${f}.TTF`)));
  const printed=new Map<string,ReturnType<typeof typeface>>();
  const forms=(id:number,text:string,edge:number)=>{
    const key=`${id}/${text}/${edge}`;
    if(!printed.has(key))printed.set(key,typeface(fonts[id],text,[2,4,6].includes(id)?0:.033,edge));
    return printed.get(key)!;
  };
  const lines=cues(lyrics,tall).map((line,index)=>{
    const {kind,words,start,end,lead,release}=line;
    const [id,face,edge,shade]=palettes[kind]??palettes.say;
    const songStart=clock(start,tall);
    const outline=kind==='pop'&&place(songStart)==='hill'&&dish(songStart)===1?ink:edge;
    const bubble=['say','ask','flag','rx'].includes(kind),big=kind==='title'||kind==='pop'&&words.length===1;
    const group=part(p);group.visible=false;
    // Leave room for the long second word to overshoot without covering a
    // short leading article. Stacked lines have their own vertical clearance.
    const longAnswer=kind==='wire'||kind==='near'||kind==='flag'||
      ((kind==='turn'||kind==='sun')&&words[1]?.w.length>=6&&words[0].w.length!==4);
    const gap=kind==='dial'||kind==='idea'?.41:!tall&&longAnswer?.354:.223;
    let width=-gap,height=0;
    const glyphs=words.map((word,j)=>{
      let text=script(word.w,id);
      if((j===0&&id!==6)||(tall&&kind==='cream'))text=text[0].toUpperCase()+text.slice(1);
      if(kind==='ask'&&j===words.length-1)text+='?';
      if(kind==='call'&&j===1)text+='!';
      const a=forms(id,text,.01),b=forms(id,text,.054);
      const x=width+gap+a.width/2;
      width+=a.width+gap;height=Math.max(height,a.height);
      const o=part(group);
      // Matte printing on a speech card: the kiosk lamps otherwise reflect
      // across whole words as the camera turns, washing the ink into the paper.
      const printedFace=kind==='say'||kind==='ask'||kind==='flag';
      const gloss=!bubble&&!['night','snow','sky','dial','idea'].includes(kind);
      const m=mesh(o,a.geo,mat(face,printedFace?.04:.73,gloss),0,0,.082);
      m.receiveShadow=false;m.castShadow=false;
      const border=mesh(o,b.geo,mat(outline,outline===white?.7:.32),0,0,-.04);
      border.receiveShadow=false;
      const offset=mesh(o,b.geo,mat(shade,.25),.018,-.063,-.114);
      offset.receiveShadow=false;
      return {word,o,x,a};
    });
    const sign=part(group);
    if(!tall&&start>166&&start<173&&(kind==='turn'||kind==='sun'))ticket(sign,width,height);
    if(bubble) {
      const w=width+.6,h=height+.47;
      for(const n of [0,1]){
        const backing=n?outline:ink;
        box(sign,0,0,-.36+.11*n,w+.15*(1-n),h-.23+.13*(1-n),.087,backing,.47);
        box(sign,0,0,-.35+.11*n,w-.22+.16*(1-n),h+.12*(1-n),.085,backing,.47);
        box(sign,w*(index%2?.28:-.28),-h*.49,-.354+.11*n,.38-.07*n,.38-.07*n,.079,backing,.47).rotation.z=.785;
      }
    }
    const split=tall&&(width>4.45&&words.length>1);
    const breakAt=split&&kind==='cream'?1:glyphs.length-1;
    const leftWidth=glyphs[breakAt].x-.5*glyphs[breakAt].a.width-gap;
    const prev=split?leftWidth:width,next=split?width-gap-prev:0;
    const rise=height+(kind==='cream'?.54:.42);
    const pixels=tall?Math.min(.343/Math.max(prev,next),(split?.062:.078)/height):
      Math.min((big?1.17:bubble?.853:1.12)/width,(big?.173:kind==='call'?.14:.12)/height);
    return {line,index,group,glyphs,sign,split,width,height,prev,next,breakAt,rise,pixels,big,bubble,start,end,lead,release,kind};
  });
  const point=new T.Vector3(),probes=typeProbes(lyrics);
  return (t:number,song:number,cam:T.PerspectiveCamera,focus:number)=>{
    const auditing=probes.begin(t,cam);
    for(const q of lines){
      const {group,index,kind,glyphs,start,end,lead,release,pixels,width,prev,split,rise,big,bubble}=q;
      const pickup=tall&&index===0;
      const vis=(pickup||t>=start-lead)&&t<end;
      group.visible=vis;if(!vis)continue;
      const call=kind==='call',sign=index%2?1:-1;
      const out=1-s(end-release,end,t),enter=easeOutBack((t-start+lead)/(.141+lead),1.23);
      const span=2*focus*Math.tan(cam.fov*PI/360);
      let X=(tall?-.062:(call?.173*sign:bubble?.109*sign:.036*sin(index*3)))+.009*sin(2*t);
      let Y=tall?(split?.224:.258):kind==='title'?.258:big?.294:.312;
      if(place(song)==='hill')Y=tall?(split?.228:.271):.309;
      if(place(song)==='cards')Y=.272;
      if(kind==='title')X=0;
      const depth=place(song)==='loft'?.65:place(song)==='rail'?.48:place(song)==='up'?.59:.816;
      const pull=carry(song,tall),front=depth+(.81-depth)*pull;
      point.set(X*span*cam.aspect,Y*span,-focus).multiplyScalar(front).applyMatrix4(cam.matrixWorld);
      group.position.copy(point);
      group.quaternion.copy(cam.quaternion);
      group.rotateY(.105*sin(t*1.68+index));group.rotateX(-.067+.053*cos(2.38*t));
      group.rotateZ((tall?.027:.046)*sin(1.8*t+index)+(call?.047*sign:kind==='title'?.077:0));
      group.scale.setScalar(Math.max(.00001,span*front*pixels*(1+.018*kick(song)+.044*pull)*out));
      q.sign.scale.setScalar(Math.max(0,enter));
      if(bubble&&split)q.sign.visible=false;
      if(bubble&&!split){
        let rightEdge=0;
        for(const g of glyphs){
          const w=g.x+g.a.width*.5;
          rightEdge+=(w-rightEdge)*s(g.word.start-.08,g.word.start+.024,t);
        }
        q.sign.scale.x*=Math.min(1,(rightEdge+.64)/(width+.58));
        q.sign.position.x=(rightEdge-width)*.5;
      }
      for(const [j,g] of glyphs.entries()){
        const last=split&&j>=q.breakAt,anticipate=j===0?lead:.046,delay=t-g.word.start+anticipate;
        // Enter the short mid-swing, then land the first letter on the pickup.
        const opening=pickup&&j===0;
        const swing=opening?1-s(-.11,start,t):0;
        g.o.visible=opening||delay>0;
        if(!g.o.visible)continue;
        const pop=opening?.94+.06*s(-.11,start,t)+.046*sin(PI*s(start,start+.18,t)):easeOutBack(delay/((big?.244:.128)+anticipate),1.14);
        const rowScale=last&&kind==='cream'?Math.min(1.22,prev/q.next):1;
        g.o.scale.setScalar(pop*rowScale);
        g.o.position.set(rowScale*(g.x-(last?width-.5*q.next:.5*prev)),split?(last?-.5:.5)*rise:0,.037*sin(3*t+j));
        g.o.rotation.set((1-pop)*-.47+.66*swing,0,.1*(pop-1)*sign-.18*swing);
        if(auditing)probes.word(g.word.w,kind,out,g.o,g.word.start);
      }
    }
  };
}
