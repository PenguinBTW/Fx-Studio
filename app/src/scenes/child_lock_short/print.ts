// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { canvas, dice, knock, s, speckle, tex } from '../child_lock_pilot/studio/bench';
import lines from './type.json';

export async function loadType() {
  for (const [name,file,weight] of [['Pilot','Archivo-w620-900','900'],['Wood','Archivo-w750-900','900'],
    ['Ital','CormorantItalic-600','600'],['Roman','Cormorant-600','600']]) {
    document.fonts.add(await new FontFace(name,`url(/fonts/${file}.ttf)`,{weight}).load());
  }
  await document.fonts.ready;
}

// The slips use the same two inks and ragged fibres as the bottle wrapper.
function slip(text:string,red:boolean,active:boolean,seed:number) {
  const c=canvas(1600,404),rng=dice(131+seed);
  c.scale(2,2);
  const ink=red?'#fff0cd':'#12362e',paper=red?'#bf2514':'#ffefce';
  const last=text.split(' ').pop()!,lead=text.slice(0,-last.length);
  const font=last.length<7?138:122;
  const measure=(a:string,em:number,face:string)=>{c.font=`${face} ${em}px Wood`;return c.measureText(a).width;};
  const leadW=measure(lead,font*.77,'900'),lastW=measure(last,font,'900');
  const width=Math.min(710,leadW+lastW+98),l=400-width/2,r=l+width;
  c.beginPath();
  for (let i=0;i<=100;i++) c.lineTo(l+i*width/100,13+rng()*2+Math.sin(i*.105)*2);
  for (let i=0;i<=34;i++) c.lineTo(r+rng()*8-i*.21,15+i*5);
  for (let i=100;i>=0;i--) c.lineTo(l+i*width/100,186+rng()*3+Math.sin(i*.132)*1.3);
  for (let i=34;i>=0;i--) c.lineTo(l-rng()*7+Math.cos(i*.4)*3,15+i*5);
  c.closePath();c.fillStyle=paper;c.fill();
  c.fillStyle=ink;
  for(const y of [24,174])c.fillRect(l+16,y,width-32,2.2);
  for(const x of [l+21,r-21]){
    c.beginPath(); c.moveTo(x,87);c.lineTo(x+6,100);c.lineTo(x,113);c.lineTo(x-6,100);c.fill();
  }
  c.translate(l+40,0);
  c.scale((width-80)/(leadW+lastW),1);
  c.font=`900 ${font*.77}px Wood`;c.fillText(lead,0,101+font*.35);
  c.font=`900 ${font}px Wood`;
  c.fillStyle=active?(red?'#ffe594':'#b62313'):ink;
  c.fillText(last,leadW,101+font*.35);
  if(active){
    c.fillStyle=red?'#ffcd63':'#c5351c';c.fillRect(leadW,159,lastW-6,4);
  }
  speckle(c,30);
  const map=tex(c);
  map.minFilter=T.LinearMipmapLinearFilter;
  return {map,width};
}

export class Letterpress {
  private rows=lines.map((row,i)=>{
    const [start,end,text,hit,y,tilt]=row as [number,number,string,number,number,number];
    const a=slip(text,Math.abs(tilt)>1,false,i),b=slip(text,Math.abs(tilt)>1,true,i);
    return {start,end,text,hit,y,tilt,width:a.width,maps:[a.map,b.map]};
  });
  plate=new T.Vector4();
  map=this.rows[0].maps[0];
  at(t:number) {
    const n=Math.round(t*60)/60;
    const q=this.rows.find(a=>a.start<=n&&n<a.end);
    if(!q){this.plate.w=0;return;}
    const {text,start,end,hit,y,tilt,width,maps}=q;
    const sign=Math.sign(tilt);
    const press=s(start-.012,start+.09,t),exit=s(end-.06,end,t);
    const scale=1+.057*knock(t,start,15)+.026*knock(t,hit,13)-.084*(1-press)-.03*exit;
    const cx=473+sign*(11*(1-press)-8*exit+3*Math.sin(3*t));
    const cy=y+27*(1-press)-17*exit+4*Math.sin(4*t);
    const roll=sign*(.046+.044*(1-press)+.008*Math.sin(t*3));
    this.plate.set(cx,cy,roll,scale);
    this.map=maps[Number(n>=hit)];
    const w=scale*(width+18),h=scale*180+Math.abs(Math.sin(roll))*w;
    if(cx-w/2<60||cx+w/2>886||cy-h/2<288||cy+h/2>1440)throw Error(`Unsafe type: ${text} ${t}`);
    const p=(window as any).__motion;
    if(!p?.probe||p.recordText===false)return;
    // Studio's analyzer expects normalized landscape coordinates even in a portrait pass.
    const x=cx*16/9,z=cy*9/16,sw=w*16/9,sh=h*9/16;
    p.textProbes.push({frameIdx:p.currentFrameIdx,t:n,text,fontFamily:'Wood',layerId:'letterpress',
      bbox:[x-sw/2,z-sh/2,x+sw/2,z+sh/2],cx:x,cy:z,w:sw,h:sh,hPct:5.14*scale,fontPx:99*scale,
      globalAlpha:1,fillStyle:Math.abs(tilt)>1?'#fff0cd':'#12362e',isStroke:false});
  }
  dispose(){this.rows.forEach(r=>r.maps.forEach(m=>m.dispose()));}
}
