// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import type { Typeset } from './lettering';
import { Morning } from './stage';
import { firstLight } from './firstLight';
import { lane, pictureFrame } from './sundays';
import { keepsakes } from './keepsakes';
import { highWater } from './highWater';
import { fort } from './fort';
import { album } from './album';
import { lastPage } from './lastPage';

export default class Film extends Morning {
  protected override beats=[...firstLight,...highWater,...album,...lastPage];
  private print!:ReturnType<typeof pictureFrame>;
  private details!:ReturnType<typeof keepsakes>;
  protected override layout:Typeset=i=>{
    // The lens overtakes a pink crown halfway down the first orchard dive.
    if(i===6)return {x:.5,y:.15,width:.696,height:.108,face:'oak',depth:.16};
    if(i===9||i===10)return {x:.55,y:.145,width:.7,height:.116,face:'oak',depth:.28};
    if(i===13||i===15)return {x:.31,y:.147,width:.46,height:.103,face:'flour',depth:.5};
    if(i===14)return {x:.207,y:.778,width:.28,height:.089,face:'flour',depth:.76};
    if(i===16)return {x:.296,y:.144,width:.443,height:.095,face:'flour',depth:.45,split:3};
    if(i===18)return {x:.5,y:.164,width:.68,height:.113,face:'flour',depth:.52};
    if(i>=27&&i<=34)return {x:.5,y:.176,width:.714,height:.097,face:i===28||i===34?'flour':'note',depth:.26,angle:-.018};
    if(i===22||i===23)return {x:.294,y:.126,width:.46,height:.092,face:'oak',depth:.44};
    if(i===39||i===40)return {x:.699,y:.167,width:.451,height:.107,face:'flour',depth:.45};
    if(i===46)return {x:.5,y:.16,width:.58,height:.104,face:'note',depth:.34};
    if(i===37)return {x:.274,y:.164,width:.407,height:.095,face:'oak',depth:.39};
    if(i===38)return {x:.731,y:.127,width:.374,height:.093,face:'oak',depth:.39};
    if(i===42||i===43||i===44||i===45)return {x:.288,y:.152,width:.437,height:.098,face:'flour',depth:.5};
    if(i===35||i===36||i===41)return {x:.5,y:.129,width:.662,height:.099,face:'oak',depth:.46};
    const oak=[3,5,17,20,21,24].includes(i);
    const left=i<=2||i>=24&&i<=26;
    return {x:left?.293:.5,y:i===0?.21:.146,
      width:left?.425:.702,height:oak?.108:.122,
      depth:left?.39:.52,angle:.024*(i%2?1:-1),face:oak?'oak':'flour'};
  };
  protected override async build(){
    await super.build();
    this.register('lane',lane);
    this.register('prints',fort);
    this.print=pictureFrame(this.S);
    this.details=keepsakes(this);
  }
  protected override lookAt(){
    const look=super.lookAt();
    const {set,time}=this.frame;
    if(set==='hill'&&time>30){
      // Keep the sun below the ivory lettering as the house rises behind it.
      look.sunDir=time<45?[-.797,.106,-.86]:[-.62,.116,-.9];
    }
    return look;
  }
  protected override preRender(t:number){
    this.print(this.cam,t);
    this.details(this.frame);
    super.preRender(t);
  }
}
