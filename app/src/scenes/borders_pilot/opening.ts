// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {opening} from '../viopls_reel/reel';
import {council,atlas} from './sets/table';
import {relief} from './sets/valley';
import {street,civic} from './sets/hargeisa';
import {words} from './assets/words.json';
import shots from './shots.json';

export const SHOW_SYNC_CAPTIONS=true;
export default opening({shots,words,captions:SHOW_SYNC_CAPTIONS,
  build:b=>({council:council(b),relief:relief(b),atlas:atlas(b),street:street(b),civic:civic(b)})});
