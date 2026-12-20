// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { smooth, type V3 } from '../../engine/voxel/core/math';
import type { WordProbe } from '../../engine/voxel/core/qa';

// Vocal attacks from the isolated stem (seconds after the 19.447 in-point).
export const rows = [
  {style:'foil',o:[-.366,1.056,.696],w:1.01,h:.117,out:8.06, words:[['You',5.63],['would',5.84],['not',6.06]]},
  {style:'cream',o:[-.366,.89,.696],w:1.30,h:.131,out:8.06, words:[['believe',6.49],['your',6.98],['eyes',7.32]]},
  {style:'pearl',o:[-.355,2.779,.424],w:1.285,h:.163,out:10.41, words:[['If',8.31],['ten',8.50],['million',8.71]]},
  {style:'script',o:[-.355,2.453,.424],w:1.58,h:.397,out:10.41, words:[['Fireflies',9.14]]},
  {style:'lamps',o:[0,41.7,-13],w:31.2,h:3.46,out:14.14, words:[['Lit',10.98],['up',11.28],['the',11.45],['world',11.68]]},
  {style:'dream',o:[0,35.9,-13],w:31,h:4.34,out:14.14, words:[['as',12.16],['I',12.32],['fell',12.67],['asleep',12.91]]},
] as const;
export function anchor(i:number,t:number):V3 {
  const [x,y,z]=rows[i].o;
  if(i<2) return [x,y,z];
  if(i<4) return [x,y+.016*Math.sin(t*3.1),z];
  const u=smooth(10.45,15.8,t);
  return [x+2.6-5.55*u,y+11.5*u,z];
}
export const probes: WordProbe[]=rows.map((row,line)=>({
  line,word:0,text:row.words.map(w=>w[0]).join(' '),tIn:row.words[0][1]+.13,tOut:row.out,
  pts(t) {
    const [x,y,z]=anchor(line,t), pts:V3[]=[];
    for(let i=-8;i<=8;i++) for(let j=-1;j<=1;j++) pts.push([x+row.w*i/16,y+j*row.h/2,z]);
    return pts;
  },
}));
