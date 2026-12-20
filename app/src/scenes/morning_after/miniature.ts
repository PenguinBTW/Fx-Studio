// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import type { V3 } from '../../engine/voxel/core/math';
import { makeDesk } from '../deathbed/room';
import { leafFace, model, orchard } from '../deathbed/fold';
import { sails } from '../deathbed/valley';
import { box, group, type SetBuilder } from '../deathbed/workbench';
import { S, L, V, PI, cos, sin, lens, type Slate } from '../deathbed/marks';
import { descent } from './footholds';

const scale=.0274,angle=-.41;
function casePoint([x,y,z]:V3):V3{
  return [-.989+scale*(cos(angle)*x+sin(angle)*z),2.07+scale*y,.417+scale*(cos(angle)*z-sin(angle)*x)];
}

export function aWorldAway(desk:Slate,portrait:boolean){
  const t=desk.time,u=t-(portrait?13.19:70.44);
  const old=descent(t,portrait).lens,k=S(.21,portrait?2.01:2.83,u);
  const next=desk.lens;
  desk.lens=lens(V(casePoint(old.p),next.p,k),V(casePoint(old.l),next.l,k),
    L(old.fov,next.fov,k),L(old.roll??0,next.roll??0,k),.051+.36*S(1.96,3.36,u));
  return desk;
}

export const inGlass:SetBuilder=(stage,root)=>{
  let display!:ReturnType<typeof model>;
  const desk=makeDesk(stage,root,p=>display=model(p));
  const village=group(root,-.989,2.07,.417);
  village.scale.setScalar(scale);village.rotation.y=angle;
  const {top,grow}=orchard();
  stage.addGrid(top,{parent:village});stage.addGrid(grow,{parent:village});
  const mill=sails(village,7.5,8.7,-6.6);
  for(let i=0;i<4;i++){
    const pivot=group(village);pivot.rotation.y=i*PI/2;
    const side=group(pivot,0,-3.83,16);
    side.rotation.x=PI/2;
    stage.addGrid(leafFace(i),{parent:side});
    if(i===1){
      const end=group(side,0,0,32);end.rotation.x=PI/2;
      stage.addGrid(leafFace(4),{parent:end});
    }
  }
  for(const sign of [-1,1]){
    const x=sign*.56;
    box(village,x,.58,6.79,.92,1.11,.51,sign===1?0x148eef:0xfa9812);
    box(village,x,1.35,6.79,.61,.59,.6,0x492329);
  }
  return f=>{
    desk(f);
    village.visible=f.time>12&&f.time<20||f.time>69&&f.time<81;
    display.root.visible=!village.visible;
    mill.rotation.z=f.time*.88;
  };
};
