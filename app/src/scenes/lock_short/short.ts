// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {portrait} from '../viopls_reel/portrait';
import {chamber,valley,register} from './ledger';
import edit from './edit.json';

export const SHOW_SYNC_CAPTIONS=true;
export default portrait(edit,SHOW_SYNC_CAPTIONS,b=>({
  council:chamber(b),valley:valley(b),ledger:register(b,edit.shots)
}));
