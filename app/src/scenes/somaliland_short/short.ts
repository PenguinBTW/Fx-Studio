// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {portrait,take} from '../viopls_reel/portrait';
import {chamber,valley,register} from '../lock_short/ledger';
import {street,civic} from '../borders_pilot/sets/hargeisa';
import {atlas} from '../borders_pilot/sets/table';
import edit from './edit.json';

export const SHOW_SYNC_CAPTIONS=true;
export default portrait(edit,SHOW_SYNC_CAPTIONS,b=>({
  council:chamber(b),valley:valley(b),ledger:register(b,edit.shots),
  atlas:take(atlas(b),(a,id,u,mm)=>{
    a.play(57.56+1.92*u,13,u);
    a.look([.23,0,-.65+.42*u],11.38-2.12*u,mm,-.15+.22*u,1.39,.06,21);
  }),
  street:take(street(b),(a,id,u,mm)=>{
    if(a.scene.fog && 'density' in a.scene.fog)a.scene.fog.density=.011;
    if(id==='town'){
      a.play(33.49+4.1*u,7,u);a.look([0,2.84-.63*u,-2],12.23+.86*u,mm,-.12+.27*u,.03+.08*u,0,15);
    }else{
      a.play(44.68+1.82*u,10,u);a.look([-.54,5.8+.76*u,.13],10.79-1.22*u,mm,-.23+.37*u,.06-.13*u,.022,21);
    }
  }),
  civic:take(civic(b),(a,id,u,mm)=>{
    if(id==='vote'){
      a.play(47.17+1.48*u,11,u);a.look([0,1.36,.13],8.21-.86*u,mm,-.21+.38*u,.48,.02,15);
    }else{
      a.play(id==='notes'?39.11+1.73*u:41.36+1.34*u,9,u);
      a.look([-.08+.11*u,.12,.43],id==='notes'?9.78:8.42-.82*u,mm,.21-.39*u,1.28+.15*u,-.027,24);
    }
  })
}));
