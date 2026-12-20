// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {canvas, tex, speckle, s, knock, T} from './stage';

const stocks:Record<string,string[]>={
  industrial:['#252922','#fff3cf','#ff9d31'], theatre:['#6e1a18','#fff2da','#ffce61'],
  optics:['#132933','#d3edff','#ffb269'], register:['#ffebbe','#1a2b31','#a02316'],
  architect:['#fdf2d5','#143247','#c12c0d']
};
export type Insert={text:string,start:number,hit:number,end:number,hits:(number|null)[]};

function stamp(row:Insert,style:string,active:number) {
  const [stock,ink,accent]=stocks[style],c=canvas(800,192);
  const words=row.text.split(' ');
  c.font='900 108px Pilot';c.textBaseline='middle';
  const widths=words.map(w=>c.measureText(w).width);
  const w=widths.reduce((a,b)=>a+b)+20*(words.length-1);
  const width=Math.min(w+105,698),l=400-width/2;
  c.beginPath();c.roundRect(l,21,width,150,style==='theatre'?44:8);
  c.fillStyle=stock;c.fill();
  c.strokeStyle=style==='industrial'?accent:ink;c.lineWidth=3;
  if(style==='register'||style==='theatre'){
    c.beginPath();c.roundRect(l+9,30,width-18,132,style==='theatre'?36:3);c.stroke();
  }else for(const d of [-1,1]){
    const x=400+d*(width/2-18);
    if(style==='industrial'){
      c.fillStyle=accent;
      for(let i=0;i<4;i++)c.fillRect(x-5,36+i*32,10,19);
    }else{
      c.beginPath();c.moveTo(x-d*38,35);c.lineTo(x,35);c.lineTo(x,157);c.lineTo(x-d*38,157);c.stroke();
    }
  }
  c.translate(l+44,0);c.scale((width-88)/w,1);
  for(const [k,word] of words.entries()){
    c.fillStyle=k===active?accent:ink;
    c.fillText(word,0,101);
    if(k===active)c.fillRect(0,143,widths[k],5);
    c.translate(widths[k]+20,0);
  }
  speckle(c,style==='register'?38:19);
  return {map:tex(c),width};
}

export class Inserts{
  readonly rect=new T.Vector4();
  private rows;
  constructor(rows:Insert[],style:string){
    this.rows=rows.map(q=>({...q,prints:Array.from({length:q.hits.length+1},(_,i)=>stamp(q,style,i-1))}));
  }
  at(t:number){
    const frame=Math.round(t*60)/60;
    const j=this.rows.findIndex(q=>q.start<=frame && frame<q.end);
    if(j<0){this.rect.w=0;return this.rows[0].prints[0].map;}
    const q=this.rows[j],dir=j%2?1:-1;
    // Editorial paraphrases have just one emphasis; literal inserts follow the spoken words.
    let active=frame>=q.hit?q.hits.length-1:-1,last=q.hit;
    for(const [k,v] of q.hits.entries())if(v!==null && frame>=v && v>=last){active=k;last=v;}
    const {map,width}=q.prints[active+1];
    const entry=1-s(q.start,q.start+.11,t),exit=s(q.end-.075,q.end,t);
    const scale=1-.08*entry+.04*knock(t,last,14)-.04*exit;
    const x=475+dir*(entry*12+3*Math.sin(4*t)),y=1263+22*entry-16*exit+5*Math.cos(3*t);
    const angle=dir*(.024+.038*entry+.008*Math.sin(3*t));
    const w=scale*(width+16),h=scale*(156+Math.abs(angle)*width);
    if(x-w/2<60||x+w/2>886||y-h/2<288||y+h/2>1440)throw Error('Unsafe '+q.text);
    this.rect.set(x,y,angle,scale);
    const p=(window as any).__motion;
    if(p?.probe && p.recordText!==false){
      const X=x*16/9,Y=y*9/16,W=w*16/9,H=h*9/16;
      p.textProbes.push({frameIdx:p.currentFrameIdx,t:frame,text:q.text,fontFamily:'Pilot',layerId:'insert',
        bbox:[X-W/2,Y-H/2,X+W/2,Y+H/2],cx:X,cy:Y,w:W,h:H,hPct:5.6*scale,fontPx:108*scale,
        globalAlpha:1,fillStyle:'#fff3cf',isStroke:false});
    }
    return map;
  }
  dispose(){this.rows.forEach(q=>q.prints.forEach(o=>o.map.dispose()));}
}
