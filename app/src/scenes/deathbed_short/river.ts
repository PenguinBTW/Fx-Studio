// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { Morning } from '../deathbed/stage';
import { shortBeats } from './score';
import type { Typeset } from '../deathbed/lettering';

export default class Below extends Morning {
  protected override beats=shortBeats;
  protected override lookAt(){
    const look=super.lookAt();
    // Let the sun enter below the words, on the first falling blocks.
    if(this.frame.set==='hill')look.sunDir=[-.611,.166,-.898];
    return look;
  }
  protected override layout:Typeset=i=>{
    const beat=i%7;
    const handoff=beat===3?3:beat===2||beat===5||beat===6?2:undefined;
    if(i===2)return {x:.289,y:.216,width:.403,height:.052,face:'flour',depth:.55,angle:-.03,handoff};
    return {
      x:i===0?.378:i===1?.363:i>=12?.359:.438,y:i<2?.188:i===9?.24:i>=12?.193:.205,
      width:i===0?.594:i===1?.557:i>=12?.552:.686,height:i<2?.049:i>=12?.048:.062,
      face:i>=9&&i<=11?'note':i===3||i===5||i===6||i===8?'oak':'flour',
      depth:i===7||i===8?.42:.62,angle:i%2?.03:-.024,handoff,
    };
  };
}
