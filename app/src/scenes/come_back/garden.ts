// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { cast } from '../deathbed/cast';
import { cos, PI, S, sin, windowed, type Slate } from '../deathbed/marks';
import { sails } from '../deathbed/valley';
import { box, Chips, group, noise, poppy } from '../deathbed/workbench';
import { floor, plate, printPose, pull, relief, reliefDepth, reliefScale, scale } from './score';

function mill(parent:T.Group){
  const base=group(parent,-.829,0,.176);
  const timbers=new Chips();
  for(let i=0;i<6;i++){
    const w=.333-i*.023;
    timbers.add(0,.064+.128*i,0,w,.13,w,i%3===0?0xddaa6f:0xffdfad);
    for(const side of [-1,1]){
      timbers.add(side*w*.45,.064+.128*i,w*.49,.028,.131,.034,0x613224);
      timbers.add(-w*.48,.064+.128*i,side*w*.47,.026,.131,.036,0x63301b);
    }
    timbers.add(0,.019+.128*i,0,w+.025,.028,w+.024,0x733619);
    if(i<5)timbers.add(0,.8+.051*i,0,.31-.057*i,.055,.31-.057*i,i%2?0xb02f22:0xd64d20);
    if(i===2||i===4)box(base,0,.066+.128*i,.51*w,.066,.072,.022,0xffac22,4);
  }
  timbers.add(0,.088,.169,.09,.177,.025,0x5b2823);
  timbers.add(0,1.096,0,.014,.183,.016,0x55312b);
  timbers.add(-.064,1.137,0,.13,.075,.015,0xf82a22);
  timbers.cast(base,.16);
  const blades=sails(base,0,.726,.18,.057);
  return (t:number)=>{
    const k=windowed(t,11.84,12.87,14.97,15.82);
    base.visible=k>0;
    base.scale.set(1,k,1);
    base.rotation.x=.83*(1-k);
    blades.rotation.z=.94-2.69*t;
    blades.scale.setScalar(.052*windowed(t,12.16,12.93,14.67,15.16));
  };
}

function blossom(parent:T.Group){
  const trunk=group(parent,.764,0,.162),b=new Chips();
  b.add(0,.318,0,.091,.636,.093,0x5f2f21);
  for(let i=0;i<3;i++)b.add((i-1)*.087,.53,0,.059,.46,.061,0x91402a,-.59*(i-1));
  b.cast(trunk,.22);
  const sprays=Array.from({length:7},(_,j)=>{
    const c=new Chips(),k=j*2.4;
    for(let i=-1;i<=1;i++)for(let m=-1;m<=1;m++)for(let n=-1;n<=1;n++){
      if(i*i+m*m+n*n>1.55+noise(i,j,n))continue;
      const r=noise(i+j,m+n);
      c.add(i*.098,m*.097,n*.1,.109,.107,.108,r<.27?0xf43562:r<.45?0xffc9bf:r<.77?0xff7296:0xffad9b);
    }
    const o=c.cast(trunk,.48);
    o.position.set(.194*cos(k),.719+.041*j,.127*sin(k));
    return o;
  });
  return (t:number)=>{
    const k=windowed(t,11.86,12.66,14.92,15.5);
    trunk.visible=k>0;
    trunk.scale.setScalar(k);
    sprays.forEach((o,i)=>o.scale.setScalar(windowed(t,12.23+i*.064,12.62+i*.064,14.87,15.28)));
  };
}

const length=.188;
function leaf(parent:T.Group,row:number){
  const fold=group(parent,0,0,row*length+.014);
  const chips=new Chips(),grass=new Chips();
  const left=row<2?-6:-5,right=row<2?5:3;
  const w=(right-left)*.16,x0=(left+right)*.08;
  chips.add(x0,-.152,.094,w+.018,.019,length,0xffedb8);
  chips.add(x0,-.134,.094,w,.012,length,0xb4583d);
  for(let x=left;x<right;x++){
    const j=noise(x,row),cx=(x+.5)*.16;
    const path=x===-1||x===0;
    chips.add(cx,-.079,.094,.159,.116,length-.001,j>.5?0x985536:0x67372a);
    chips.add(cx,-.019,.094,.159,.038,length-.001,path?0xe7b869:j>.63?0x97d033:0x6fa526);
    for(let i=0;i<13;i++){
      const a=noise(x,row,i),b=noise(row,i,x);
      chips.add(cx+.133*(a-.5),.0006,.017+.155*b,.024,.001,.022,
        path?i%2?0xefa052:0xb16f3e:i%2?0x487921:0xc8de5b);
      chips.add(cx+.133*(b-.5),-.045-a*.071,.188,.023,.016,.002,i%2?0xcf7b39:0x492313);
    }
    if(x===-5||x===2||x===4){
      for(let i=0;i<8;i++){
        const h=.025+.087*noise(i,row,x);
        grass.add(cx+.112*(noise(i,x)-.5),h*.5,.037+i*.014,.017,h,.013,
          i%2?0x66962b:0x9ed83d,.5*sin(i+row));
      }
      if(row>=2){
        const petal=row%2?0xffd044:0xfff5ca;
        grass.add(cx,.106,.118,.012,.187,.014,0x4b7223);
        grass.add(cx,.195,.118,.095,.029,.035,petal);
        grass.add(cx,.195,.116,.031,.09,.035,petal);
        grass.add(cx,.195,.14,.031,.026,.018,0xf87d12);
      }
    }
  }
  chips.cast(fold,.16);
  const shoots=grass.cast(fold,.31);
  if(row===4||row===7){
    const red=poppy(fold);
    red.position.set(row===4?-.679:-.622,.128,.087);
    red.scale.setScalar(.39);
  }
  return (t:number)=>{
    const delay=.079*row;
    const k=windowed(t,11.55+delay,11.96+delay,15.07+.062*(7-row),15.48+.062*(7-row));
    fold.visible=k>0;
    fold.scale.set(1,.04+.96*k,k);
    fold.position.z=(row*length+.014)*k;
    fold.rotation.x=(1-k)*1.38;
    shoots.scale.y=S(.45,1,k);
  };
}

function lights(root:T.Group){
  const lamp=new Chips(),gold=new Chips();
  for(let j=0;j<2;j++){
    const x=-.68+j*1.081,z=.9+j*.43,y=.34-j*.11;
    lamp.add(x,y*.5,z,.044,y,.051,0x6e3923);
    lamp.add(x,y+.014,z,.107,.027,.103,0x312339);
    lamp.add(x,y+.163,z,.118,.036,.108,0x263140);
    lamp.add(x,y+.203,z,.037,.048,.038,0x34213c);
    gold.add(x,y+.087,z,.082,.116,.082,0xff9e18);
    for(const sign of [-1,1])lamp.add(x+.043*sign,y+.091,z+.04,.012,.141,.013,0x883419);
  }
  const holder=group(root);
  lamp.cast(holder);gold.cast(holder,3.8);
  const light=new T.PointLight(0xffad47,0,1.64);
  light.position.set(-.613,.56,.97);root.add(light);
  return (t:number)=>{
    const k=windowed(t,12.57,13.16,14.94,15.36);
    holder.visible=k>0;
    holder.scale.y=k;light.intensity=k*.35;
  };
}

export function popUp(room:T.Group){
  const page=group(room),stage=group(page,0,floor,0);
  const rows=Array.from({length:8},(_,i)=>leaf(stage,i));
  const wheel=mill(stage),cherry=blossom(stage),light=lights(stage);
  const reliefRoot=group(stage),duo=[cast(reliefRoot,true),cast(reliefRoot,false)];
  // Relief is initially paper-thin. Increase depth about the ankle plane
  // while walking out so the figures and the paper have a common horizon.
  return {
    update(t:number,f:Slate){
      const {p,turn}=printPose(plate(t));
      page.position.set(...p);
      page.rotation.set(0,-.129*pull(t),turn);
      page.visible=t>11.54&&t<16;
      if(!page.visible)return;
      rows.forEach(fn=>fn(t));
      wheel(t);cherry(t);light(t);
      reliefRoot.visible=relief(t);
      const depth=reliefScale(t);
      reliefRoot.scale.set(scale,scale,depth);
      reliefRoot.position.z=reliefDepth(t)-.5*depth;
      duo.forEach((c,i)=>c.perform(f.cast[i],t));
    },
    dispose(){duo.forEach(o=>o.dispose());},
  };
}
