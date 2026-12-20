// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {portrait,take} from '../viopls_reel/portrait';
import {s} from '../viopls_reel/stage';
import {field,intake,ranks} from '../empire_pilot/sets/factory';
import {vault,tissue} from '../empire_pilot/sets/lineage';
import {blood} from './blood';
import edit from './edit.json';

export const SHOW_SYNC_CAPTIONS=true;
export default portrait(edit,SHOW_SYNC_CAPTIONS,b=>({
  blood:blood(b),
  intake:take(intake(b),(a,id,u,mm)=>{
    if(id==='doors'){
      a.play(12.95+1.64*u,3,u);a.look([0,1.36,.34],3.83-1.63*u,mm,-.16+.27*u,.04);
    }else if(id==='dose'){
      a.play(16.84+3.92*u,4,u);a.look([0,1.84-.41*s(0,.71,u),.12],2.91-1.35*u,mm,-.34+.58*u,.1,.036,26);
    }else{
      a.play(52.15+3.57*u,11,u);
      const h=id==='fuse'?.61+1.24*u:id==='red'?2.48-1.91*u:1.14-.87*u;
      a.look([0,1.406+.085*h,.216],h,mm,.26-.39*u,.1-.16*u,.016,21);
    }
  }),
  ranks:take(ranks(b),(a,id,u,mm)=>{
    if(a.scene.fog && 'density' in a.scene.fog)a.scene.fog.density=.021;
    if(id==='hall'){
      a.play(1+4.2*u,0,u);a.look([0,1.17,0],2.49+5.36*u,mm,-.36+.51*u,.09+.3*u,0,18);
    }else{
      const x=id==='empty'?56.6+1.41*u:50.72+7.12*u;
      a.play(x,12,u);
      a.look([.52*s(50.87,51.66,x),1.18,0],id==='empty'?5.53+3.4*u:3.12+3.2*u,mm,.27-.35*u,
        id==='empty'?1.06+.46*u:.14+.61*u,0,16);
    }
  }),
  field:take(field(b),(a,id,u,mm)=>{
    const i=['harvest','shell','remove'].indexOf(id);
    a.play([21.39,24.36,27.69][i]+[2.92,3.3,3.5][i]*u,5+i,u);
    a.look([0,i===0?.88+.32*u:1.2,.14],i===0?3.6-.8*u:i===1?1.95+.52*u:2.78+4.99*s(.05,.7,u),
      mm,i===2?-.16+.32*u:-.43+.72*u,i===2?.14+.19*u:.085,-.02,19);
  }),
  vault:take(vault(b),(a,id,u,mm)=>{
    const close=id==='close';
    a.play(close?34.26+4.94*u:41.13+4.94*u,close?8:9,u);
    a.look([0,0,.22],close?11.89-1.99*u:id==='seed'?4.6-2.7*u:1.53+1.67*u,mm,.21-.37*u,.17-.22*u,-.11*u,25);
  }),
  tissue:take(tissue(b),(a,id,u,mm)=>{
    a.play(id==='fold'?58.31+1.4*u:58.25+.09*u,13,u);
    a.look([0,0,.25],id==='reveal'?1.27+2.44*u:id==='steer'?5.44+2.12*u:3.17+1.6*u,mm,.36-.53*u,.14+.24*u,.25*u,26);
  })
}));
