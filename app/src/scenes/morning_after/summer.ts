// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import type { Grid } from '../../engine/voxel/core/grid';
import { Chips, group, box, noise, type Root } from '../deathbed/workbench';
import { sin, cos, S } from '../deathbed/marks';

function skiff(parent:Root,side:number,x:number,z:number){
  const hull=group(parent),wood=new Chips();
  for(let i=-6;i<=6;i++){
    const x=i*.31,w=1.28-.032*i*i,h=.34+.009*i*i;
    wood.add(x,h*.5,0,.32,h,w,i%2?0x673520:0x753c24);
    wood.add(x,h+.064,0,.32,.129,w+.08,0xd69047);
  }
  wood.add(-.27,1.87,0,.092,3.71,.091,0x713422);
  wood.add(-.02,3.52,0,.58,.24,.086,side<0?0xce2821:0x2270af);
  for(let i=0;i<15;i++){
    const w=.18+i*.078,y=3.23-i*.155;
    wood.add(-.19+w*.5,y,.18*sin(i*.21),w,.16,.11,i===10||i===11?0x96332d:0xffebbb);
    if(i>4)wood.add(-.36-w*.29,y,0,w*.58,.16,.09,0xffdb99);
  }
  wood.cast(hull);
  box(hull,-1.31,.78,.27,.19,.32,.18,0xffb129,8);
  return (t:number)=>{
    hull.position.set(x+side*.93*(t-137),.06+.059*sin(t*2+x),z);
    hull.rotation.set(.04*sin(t*2.52),.25*side,.053*cos(t*1.84+x));
  };
}

function swallows(parent:Root){
  const flock=Array.from({length:9},(_,i)=>{
    const bird=group(parent),color=0x37202c;
    const wings=[-1,1].map(s=>{
      const pivot=group(bird);
      box(pivot,.56*s,.09,0,1.15,.17,.32,color,.37).rotation.z=.23*s;
      box(pivot,1.38*s,.1,0,.71,.112,.24,color,.37).rotation.z=-.36*s;
      return pivot;
    });
    bird.scale.setScalar(.59+noise(i,3)*.42);
    return {bird,wings};
  });
  return (t:number)=>flock.forEach(({bird,wings},i)=>{
    const x=4.36*(t-137)-60-3.27*i;
    bird.position.set(x,27.4+3.75*sin(.39*i)+cos(t+i*.76),-55-i*.82);
    const up=.08+.46*sin(9*t+5*i);
    wings[0].rotation.z=-up;wings[1].rotation.z=up;
  });
}

// Only the summer shore is harvested. Each row bends as the wind travels
// across the field, rather than rocking the entire bank as one object.
export function summer(parent:Root,shore:Grid){
  const memory=group(parent);
  memory.visible=false;
  const boats=[skiff(memory,-1,-23,12),skiff(memory,1,33,18)];
  const fly=swallows(memory);
  const fields:{row:ReturnType<Chips['cast']>;level:number}[]=[];
  for(const s of [-1,1])for(let i=0;i<50;i++){
    const x=(i+7)*s;
    if(s===1&&x>=24&&x<=32)continue;
    const blades=new Chips();
    const level=shore.top(x,-16);
    if(level<0||level>6)continue;
    let count=0;
    for(let z=-16;z<=-7;z++){
      const y=shore.top(x,z);
      if(y<0||y>6)continue;
      for(let j=0;j<9;j++){
        const a=noise(x,z,j),h=.48+.43*a;
        blades.add(a,h*.5+y-level-.04,z+noise(z,j,x),.078,h,.082,j%3?0xf8b81a:0xffdb68,.04+.13*a);
        count++;
      }
    }
    if(!count)continue;
    const row=blades.cast(memory,.53);
    row.position.set(x,level+1,0);row.castShadow=false;
    fields.push({row,level});
  }
  return {memory,play(t:number){
    fly(t);
    for(const sail of boats)sail(t);
    for(const {row,level} of fields){
      const x=row.position.x;
      row.rotation.z=.035*sin(2.6*t-.46*x)+.033*sin(t*3.87-x*.62);
      const grow=S(133.58+Math.abs(x)*.058,134.28+Math.abs(x)*.058,t);
      row.position.y=level+1-1.24*(1-grow);
      row.material.color.setScalar(.11+1.3*grow);
    }
  }};
}
