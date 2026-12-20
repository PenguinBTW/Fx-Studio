// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {portrait,take} from '../viopls_reel/portrait';
import {impact,optical} from '../rupert_pilot/sets/bench';
import {bath,chamber} from '../rupert_pilot/sets/furnace';
import {test} from './specimen';
import edit from './edit.json';

export const SHOW_SYNC_CAPTIONS=true;
export default portrait(edit,SHOW_SYNC_CAPTIONS,b=>({
  impact:take(impact(b,true),(a,id,u,mm)=>{
    if(id==='bullet'){
      a.play(2.34+3.61*u,1,u);
      a.look([-2.15+.54*u,0,0],4.39-.81*u,mm,-.15+.22*u,.08,-.83+.37*u,24);
    }else if(id==='tip'){
      a.play(7.16+3.76*u,2,u);
      a.look([1.42+1.01*u,.42+.24*u,0],3.7-2.07*u,mm,.17-.31*u,-.09,-.88,22);
    }else{
      a.play(10.92+2.99*u,3,u);
      a.look([.46-.79*u,.21,0],6.56+1.13*u,mm,-.24+.36*u,.12,-1.21,22);
    }
  }),
  optical:take(optical(b),(a,id,u,mm)=>{
    const wide=id==='beam';
    a.play(wide?26.6+2.68*u:29.28+4.93*u,8,u);
    a.look([wide?-.36+.74*u:1.19+.86*u,.33,0],wide?7.3-.95*u:3.95-1.21*u,mm,.34-.45*u,.07,-1.29+.29*u,26);
  }),
  bath:take(bath(b),(a,id,u,mm)=>{
    const i=['molten','falling','splash'].indexOf(id);
    const v=[0,.34,.737][i]+[.34,.397,.263][i]*u;
    a.play(43.46+3.81*v,11,v);
    a.camera.zoom=[.87,.71,.85][i];a.camera.setViewOffset(1080,1920,65,315,1080,1920);
  }),
  chamber:take(chamber(b,true),(a,id,u,mm)=>{
    const k=['float','heat','wide','fields','lasers'].indexOf(id);
    a.play(47.85+1.28*(k+u),14,u);
    const h=[7.18,3.1,8.85,4.37,5.86][k];
    a.look([0,0,0],h*(1.21-.39*u),mm,.39-.65*u,.024+.16*u,.46-.68*u,19);
  }),
  test:test(b)
}));
