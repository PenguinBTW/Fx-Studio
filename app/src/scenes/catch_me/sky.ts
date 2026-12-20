// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { PK } from '../../engine/voxel/render/particles';
import type { VoxelStage } from '../../engine/voxel/render/stage';
import { Chips, group, noise } from '../deathbed/workbench';
import { sails } from '../deathbed/valley';
import { S, cos, sin, type Slate } from '../deathbed/marks';
import { blue, gold, free, travel } from './score';
import { island } from './island';

// Long scraps of cloud and drifting pieces of distant islands give the fall
// a reference velocity even before there is ground under the characters.
function cloudbank(root:T.Group){
  const sky=group(root),cloud=new Chips();
  for(let j=0;j<127;j++){
    const x=noise(9,j)*140-70,z=-12-noise(j,14)*79;
    const y=noise(j,9)*90-68,w=1.1+noise(j,4)*2.75;
    for(let i=-3;i<=3;i++){
      const h=.63+noise(i,j)*2.5;
      cloud.add(x+i*w*.67,y+h*.46,z+sin(i+j)*1.3,w,h,3.9,
        j%3===1?0xffedbe:j%3?0xfffbef:0xffd8ce);
    }
  }
  for(let i=0;i<48;i++){
    const x=(i%2?1:-1)*(6+noise(1,i)*31),y=noise(i,12)*64-47,z=-12-noise(3,i)*28;
    const r=1+Math.floor(noise(14,i)*3);
    for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
      const h=r+.51-Math.hypot(a,b);
      if(h<=0)continue;
      cloud.add(x+a,y-h,z+b,1.01,h*2,1.01,h>1.7?0x614127:0x926848);
      cloud.add(x+a,y+.13,z+b,1.01,.26,1.01,0x78bc3e);
    }
    cloud.add(x,y+1.54,z,.46,2.6,.46,0x6e4527);
    for(let k=-1;k<=1;k++)cloud.add(x+k,y+3+.51*cos(k*2),z,1.47,1.6,2.4,i%3?0xf99fbe:0x74ad26);
  }
  const clouds=cloud.cast(sky,.33);
  clouds.castShadow=clouds.receiveShadow=false;
  const scraps=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),206);
  scraps.frustumCulled=false;
  for(let i=0;i<scraps.count;i++)scraps.setColorAt(i,new T.Color([0xffd893,0xff3541,0xfff8d0,0xf87598,0x98df51][i%5]));
  root.add(scraps);
  const obj=new T.Object3D();
  return (u:number,t:number)=>{
    const air=free(u);
    const flow=u>10?u-40/3:u;
    sky.position.y=air*(flow*14-5);
    sky.position.x=sin(t*.49)*1.2;
    scraps.visible=air>0;
    if(!scraps.visible)return;
    for(let j=0;j<scraps.count;j++){
      const a=j*2.4+.51*flow,r=1.7+noise(j,11)*5;
      const v=(noise(44,j)+flow*(.69+.51*noise(3,j))+6)%1;
      const z=r*sin(a);
      const size=(.038+.116*noise(j,3))*air*S(0,.14,v)*(1-S(.89,1,v))*(1-S(2.45,4,z));
      obj.position.set(r*cos(a),v*20-6,z);
      obj.rotation.set(.17+j+.41*flow,a,a*.73);
      obj.scale.set(size,size*(j%3?.75:1.96),size*.32);
      obj.updateMatrix();scraps.setMatrixAt(j,obj.matrix);
    }
    scraps.instanceMatrix.needsUpdate=true;
  };
}

export function meadow(stage:VoxelStage,root:T.Group){
  const {garden,flights,span}=island(),land=group(root),sky=cloudbank(root);
  stage.addGrid(garden,{parent:land,span});
  stage.addFlights(flights,{parent:land});
  const mill=sails(land,7.5,8.7,-5.61);
  stage.fx.field(PK.PETAL,65,[16,10,8],[1,.51,.39],1.64,.071,556);
  stage.fx.field(PK.DUST,147,[13,11,8],[1,.83,.52],2.11,.038,67);
  for(const [x,t] of [[.5,blue],[-.5,gold]]){
    stage.fx.burst([x,.023,.5],t,48,PK.BIT,{col:[.49,.84,.11],gain:1.61,speed:3.5,spread:.82,size:.102,life:.41});
    stage.fx.burst([x,.023,.5],t,28,PK.SPARK,{col:[1,.62,.15],gain:6,speed:3.2,spread:.83,size:.113,life:.27});
  }
  for(const sign of [-1,1]){
    for(let j=0;j<9;j++)stage.fx.burst([sign*1.37,.1,.65],.87+j*.132,15,PK.SPARK,
      {col:[1,.74,.15],gain:2.73,speed:2.2,life:.51,size:.079,spread:.59});
    stage.fx.burst([sign*1.19,.1,.63],11.49,78,PK.BIT,
      {col:[1,.28,.19],gain:2.1,speed:4.63,life:.97,size:.087,spread:.76});
  }
  return (s:Slate)=>{
    const u=s.build!;
    land.position.z=-travel(u);
    mill.rotation.z=s.time*1.44;
    mill.scale.setScalar(Math.max(.0001,S(2.51,3.31,u)*(1-S(9.46,9.91,u))));
    sky(u,s.time);
  };
}
