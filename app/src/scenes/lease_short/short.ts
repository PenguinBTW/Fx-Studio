// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {portrait,take} from '../viopls_reel/portrait';
import {pacific} from '../island_pilot/sets/model';
import {papers} from '../island_pilot/sets/industry';
import {site,line,contract} from './estate';
import edit from './edit.json';

export const SHOW_SYNC_CAPTIONS=true;
export default portrait(edit,SHOW_SYNC_CAPTIONS,b=>({
  island:take(pacific(b),(a,id,u,mm)=>{
    if(a.scene.fog && 'density' in a.scene.fog)a.scene.fog.density=.009;
    const v=id==='return'?1-u:u;
    a.play(id==='return'?5+u:u*3,0,v);
    if(id==='reveal')a.look([0,.91,0],9.78+3.06*u,mm,-.21-.61*u,.53+.57*u,.031,19);
    else a.look([.66-.64*v,2.59-1.33*v,-.24],4.16+4.7*v,mm,.52-.73*v,.12+.27*v,-.03+.03*v,20);
  }),
  papers:take(papers(b),(a,id,u,mm)=>{
    if(a.scene.fog && 'density' in a.scene.fog)a.scene.fog.density=.008;
    const first=id==='myth';
    a.play(first?41.41+1.75*u:43.16+1.81*u,first?11:12,u);
    a.look([first?.65*(1-u):0,-.46,.42],first?10.15-1.63*u:8.64+.59*u,mm,.15-.21*u,1.21+.25*u,.02,19);
  }),
  site:site(b),line:line(b),contract:contract(b)
}));
