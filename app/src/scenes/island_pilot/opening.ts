// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {opening} from '../viopls_reel/reel';
import {kit,pacific,rig,estate} from './sets/model';
import {port,orbit,papers} from './sets/industry';
import {words} from './assets/words.json';
import shots from './shots.json';

export const SHOW_SYNC_CAPTIONS=true;
export default opening({shots,words,captions:SHOW_SYNC_CAPTIONS,
  build:b=>({pacific:pacific(b),kit:kit(b),rig:rig(b),estate:estate(b),port:port(b),orbit:orbit(b),papers:papers(b)})});
