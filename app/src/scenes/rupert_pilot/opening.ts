// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {opening} from '../viopls_reel/reel';
import {impact,gate,optical} from './sets/bench';
import {bath,chamber} from './sets/furnace';
import {words} from './assets/words.json';
import shots from './shots.json';

export const SHOW_SYNC_CAPTIONS=true;
export default opening({shots,words,captions:SHOW_SYNC_CAPTIONS,
  build:b=>({impact:impact(b),gate:gate(b),optical:optical(b),bath:bath(b),chamber:chamber(b)})});
