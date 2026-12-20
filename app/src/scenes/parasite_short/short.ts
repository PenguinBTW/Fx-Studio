// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {portrait,take} from '../viopls_reel/portrait';
import {tissue} from '../empire_pilot/sets/lineage';
import {stage,works} from './theatre';
import edit from './edit.json';

export const SHOW_SYNC_CAPTIONS=true;
export default portrait(edit,SHOW_SYNC_CAPTIONS,b=>({
  stage:stage(b),works:works(b),
  basement:take(tissue(b),(a,id,u,mm)=>{
    a.play(58.26+.09*u,13,u);
    a.look([0,0,.26],2.62+6.98*u,mm,.31-.44*u,.32-.29*u,-.28*u,17);
  })
}));
