// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Grid } from '../../engine/voxel/core/grid';
import { B } from '../../engine/voxel/core/blocks';
import { church } from '../../engine/voxel/gen/buildings';
import { cottage, oak, fir, scatter, tower, sails } from './valley';
import { box,group,noise,Chips,type SetBuilder,type Root } from './workbench';
import { sin,cos,S,PI } from './marks';

export function avenue(snow:boolean) {
  const g=new Grid('gooseberry lane');
  for(let x=-48;x<49;x++)for(let z=-40;z<23;z++){
    const a=noise(x,z);
    const path=z>=-1&&z<2, hill=Math.floor(Math.max(0,Math.abs(z)-7)*(.117+.108*sin(x*.3+z*.22)));
    const earth=snow?B.snow:B.grass;
    g.box(x,hill-3,z,x,hill-1,z,(_,y)=>y===hill-1?
      path?(a<.17?B.gravel:a<.3?B.coarse_dirt:B.path):earth:B.dirt);
    if(path)continue;
    if(!snow)scatter(g,x,hill,z,.88);
    else if(a<.37)g.set(x,hill,z,B.snow_layer);
  }
  for(let x=-39;x<43;x+=7) {
    const z=-8-Math.floor(noise(x,7)*5);
    if(Math.abs(x-16)>9) {
      if(snow)fir(g,x,0,z,10,true);else oak(g,x,0,z,6+(x%3),x%2===0);
    }
    if(x<0||x>25)cottage(g,x,2,-23,x%2===0);
    if(x%2===0)fir(g,x,0,14,8,snow);
  }
  for(let x=-36;x<36;x++){
    if(Math.abs(x-16)<4)continue;
    g.set(x,0,-5,B.spruce_fence);
    if(x%5===0){
      g.box(x,1,-5,x,3,-5,B.dark_oak_fence);
      g.set(x,4,-5,B.oak_slab);g.set(x,4,-4,B.spruce_slab);g.set(x,3,-4,B.lantern);
      if(snow)g.set(x,5,-5,B.snow_layer);
    }else if(x%2===0&&!snow)g.set(x,0,-4,B.rose_bush);
  }
  church(g,10,-30,11,12,1);
  tower(g,-10,0,-16);
  for(let i=0;i<4;i++){
    const x=-22+11*i;
    if(x>=10)continue;
    for(let u=-1;u<=1;u++) {
      g.set(x+u,0,-3,B.oak_slab);g.set(x+u,1,-4,B.spruce_trapdoor);
    }
  }
  return g;
}

function dog(parent:Root){
  const root=group(parent);
  const body=new Chips(),black=0x2c1920,brown=0xa34d1e,cream=0xfde3ae;
  body.add(0,.344,0,.57,.321,.27,brown);
  body.add(0,.233,0,.47,.126,.26,cream);
  body.add(-.233,.47,0,.147,.233,.298,0xe34732);
  for(const j of [-1,1]){
    body.add(j*.209,.131,.01,.127,.26,.26,brown);
    body.add(j*.209-.011,.054,.01,.155,.108,.268,cream);
  }
  body.cast(root);
  const tail=box(root,.32,.43,0,.095,.34,.099,brown);
  const head=group(root,-.284,.57,0),b=new Chips();
  b.add(0,0,0,.39,.34,.37,cream);
  b.add(-.13,.047,.108,.139,.164,.171,brown);
  b.add(-.223,-.056,.026,.202,.16,.221,cream);
  b.add(-.319,-.007,.026,.088,.096,.131,black);
  b.add(-.239,-.142,.051,.1,.081,.101,0xef7272);
  for(const j of [-1,1]){
    b.add(-.204,.048,.115*j,.036,.061,.057,black);
    b.add(.075,.038,.21*j,.189,.333,.105,brown,.18*j);
  }
  b.cast(head);
  return (t:number)=>{
    const k=S(89.38,91,t),y=Math.abs(sin(12*t))*.07;
    root.visible=t>89.2&&t<94;
    root.position.set(5.3-3.58*k,y,.43);
    root.rotation.y=-.21+.19*sin(t*3.31);
    tail.rotation.z=-.65+.42*sin(t*18);
    head.rotation.z=.23+.21*sin(9*t);
  };
}

export const lane:SetBuilder=(stage,root)=>{
  const spring=stage.addGrid(avenue(false),{parent:root});
  const winter=stage.addGrid(avenue(true),{parent:root});
  const mill=sails(root,-9.5,8.7,-12.65);
  const pet=dog(root);
  const blossoms=new Chips();
  for(let i=0;i<163;i++){
    const x=noise(i,4)*57-29,z=3.52+noise(7,i)*5;
    const h=.12+.34*noise(i,i);
    blossoms.add(x,h*.5,z,.029,h,.032,0x61772d,.19*sin(i));
    for(let j=0;j<5;j++)blossoms.add(x+.058*cos(j*1.257),h+.064*sin(j*1.257),z,.078,.08,.064,
      [0xffbd2a,0xfffddd,0xff6935,0xffefe1,0xeb8bc7][i%5]);
  }
  const meadow=blossoms.cast(root);
  const dust=new Chips();
  for(let i=0;i<2025;i++) {
    const s=.031+.042*noise(i,2);
    dust.add(noise(81,i)*50-25,noise(i,3)*17-4,noise(i,4)*24-18,s,s,.012,0xfffdfa,3*i);
  }
  const snow=dust.cast(root,1.15);
  return f=>{
    mill.rotation.z=f.time*.65;
    spring.visible=meadow.visible=f.season!==2;
    snow.visible=winter.visible=!spring.visible;
    snow.position.y=-(f.time-23)*1.74;
    snow.position.x=.74*sin(f.time*1.76);
    pet(f.time);
    if(f.season===1){
      stage.U.uTintFoliage.value.setRGB(1.8,.39,.11);stage.U.uTintGrass.value.setRGB(1.35,.77,.26);
    }
  };
};

// A small picture border sweeps past the eye. Look through the real opening;
// the actors keep moving on the other side even while the print is turning.
export function pictureFrame(root:Root) {
  const frame=group(root);
  const s=new Chips();
  for(const j of [-1,1]){
    s.add(j*.519,.0,0,.04,.671,.017,0xffefce);
    s.add(0,j*.302,0,1,.047,.017,0xffefce);
    s.add(0,j*.279,0,1.004,.003,.021,0x452425);
    s.add(j*.499,0,0,.003,.56,.021,0x452425);
  }
  s.add(0,-.351,0,1.078,.068,.017,0xffefce);
  s.cast(frame, .66);
  const tape=box(frame,.07,.336,.019,.294,.058,.008,0xe2ad75,.56);tape.rotation.z=-.045;
  return (cam:T.PerspectiveCamera,t:number)=>{
    frame.visible=t>=79.55&&t<106.95;
    if(!frame.visible)return;
    const stamps=[79.93,86.36,89.6,93.18,96.29,99.65,101.51,103.33,106.43];
    const nearest=stamps.reduce((a,b)=>Math.abs(t-a)<Math.abs(t-b)?a:b);
    const k=(1-S(.03,.74,Math.abs(nearest-t)))*S(79.55,79.95,t)*(1-S(106.13,106.91,t));
    const d=.75;
    frame.position.set(0,.014*k,-d).applyQuaternion(cam.quaternion).add(cam.position);
    frame.quaternion.copy(cam.quaternion);frame.rotateZ(.075*sin(t*2.03)*k);
    frame.scale.setScalar(2*d*Math.tan(cam.fov*PI/360)*cam.aspect*(1.27-.48*k));
  };
}
