// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {opening} from '../viopls_reel/reel';
import {ranks,intake,field} from './sets/factory';
import {vault,tissue} from './sets/lineage';
import {words} from './assets/words.json';
import shots from './shots.json';

export const SHOW_SYNC_CAPTIONS=true;
export default opening({shots,words,captions:SHOW_SYNC_CAPTIONS,
  build:b=>({ranks:ranks(b),intake:intake(b),field:field(b),vault:vault(b),tissue:tissue(b)})});
