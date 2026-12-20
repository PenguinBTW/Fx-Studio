// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { smooth as s } from '../../engine/voxel/core/math';
import { edges, PI, sin, cos, tau } from './clock';
import { ball, batch, box, cream, heart, ink, lemon, mint, part, pink, rand, red, ring, sea,
  sweets, twins, white, wine, type Parent } from './workshop';

// Physical close passes. One focal-plane unit is the frustum height at the prop.
export function doorways(parent:Parent,short:boolean) {
  const root=part(parent);
  const awning=part(root);
  for(let j=-10;j<=10;j++){
    const c=j%2?cream:red;
    box(awning,.22*j,0,0,.221,1.61,.035,c,.22);
    ball(awning,.22*j,-.79,0,.111,c,.27);
    box(awning,.22*j,-.626,.04,.221,.027,.02,lemon,.26);
  }
  const cherry=twins(root,0,0,0,1);
  const candy=part(root);ball(candy,0,0,0,.52,red,.28);
  const dot=part(root);
  for(let j=0;j<5;j++){
    const h=ring(dot,0,0,0,.39-j*.064,.038,[wine,lemon,cream,red,lemon][j],.29);
    h.position.z=.026*j;
  }
  ball(dot,0,0,0,.136,sea,.28);
  const flakes=part(root);
  const foam=batch(flakes,211,.15,new T.IcosahedronGeometry(1,1));
  for(let j=0;j<210;j++){
    const r=.102+.136*rand(j);
    foam.put(3.6*rand(j,1)-1.8,1.24*rand(j,2)-.62,.13*rand(j),r,r,r,j%3?white:0xb9e5ff);
  }
  foam.finish();
  box(flakes,0,0,-.11,3.19,1.4,.02,white);
  const page=part(root);
  box(page,0,0,0,2.58,1.66,.046,cream,.23);
  for(let j=0;j<49;j++)for(const i of [-1,1])ball(page,(j-24)*.052,i*.83,0,.026,cream);
  for(let j=0;j<3;j++){
    box(page,0,.61-j*.059,.037,2.4,.042,.018,[red,ink,mint][j],.32);
    box(page,0,-.61+j*.059,.037,2.4,.042,.018,[mint,ink,red][j],.32);
  }
  const seal=heart(page,0,0,.068,.76,red);
  const vinyl=part(root);
  const disc=new T.Mesh(new T.CircleGeometry(.6,88),new T.MeshPhongMaterial({color:ink}));
  vinyl.add(disc);
  for(let j=0;j<16;j++)ring(vinyl,0,0,.002,.224+.024*j,.0022,j%2?sea:wine,.3);
  const label=new T.Mesh(new T.CircleGeometry(.217,58),new T.MeshLambertMaterial({color:red}));
  label.position.z=.005;vinyl.add(label);
  twins(vinyl,0,-.061,.056,.174);
  const punch=heart(root,0,0,0,1,red,.18);
  const spokes=part(root);
  for(let j=0;j<28;j++){
    const arm=part(spokes);arm.rotation.z=tau*j/28;
    box(arm,0,.62,0,.269,1.45,.018,j%2?lemon:red,.38);
  }
  heart(spokes,0,0,.11,.53,wine);
  const bars=part(root);
  for(let j=0;j<7;j++)box(bars,(j-3)*.433,0,0,.435,2.56,.018,[red,pink,cream,lemon,mint,sea,ink][j],.41);
  const objects=[awning,dot,candy,spokes,flakes,cherry,bars,punch,flakes,page,vinyl,spokes,cherry];
  const gates=short?[{at:60.15-1/120,id:4},{at:80.1-1/120,id:5}]:edges.map((at,id)=>({at,id}));
  return (song:number,cam:T.PerspectiveCamera)=>{
    const t=short&&song>180?song-100.05:song;
    const d=1.15,scale=2*d*Math.tan(cam.fov*PI/360);
    const gate=gates.find(g=>Math.abs(g.at-t)<.436);
    root.visible=!!gate;if(!gate)return;
    const {id,at}=gate,dt=t-at,m=objects[id];
    for(const o of root.children)o.visible=o===m;
    root.quaternion.copy(cam.quaternion);root.position.set(0,0,-d).applyMatrix4(cam.matrixWorld);
    root.scale.setScalar(scale);
    const k=s(-.362,0,dt)-s(.014,.354,dt);
    const a=s(-.337,.337,dt)*2-1;
    m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.setScalar(1);
    if(m===awning){m.position.y=-1.88*a;m.rotation.z=.097;}
    if(m===bars){m.position.x=3.37*a;m.rotation.z=.28;}
    if(m===flakes){m.position.y=a*2.12;m.rotation.z=-.082;}
    if(m===page){m.position.x=a*3.56;m.rotation.z=.211*a;seal.rotation.z=sin(dt*10)*.21;}
    if(m===cherry){
      // Angular radius of a sphere is asin(radius/distance). Keep the camera
      // outside the skin even at the widest portrait field of view.
      const cover=Math.hypot(cam.aspect,1)*.637;
      const r=cover/Math.hypot(1,cover*scale/d)/.269*k*k;
      m.scale.setScalar(r);m.position.set(.279*r+.21*a,.046*r+.087*a,0);m.rotation.z=.149*a;
    }
    if(m===candy||m===dot||m===vinyl||m===punch||m===spokes) {
      m.scale.setScalar((m===spokes?1.11:m===dot?2.93:2.12)*k*k);
      m.rotation.z=(dt+.021)*(m===vinyl?13:m===punch?2:7.61);
      m.position.x=.076*a;m.position.y=(m===punch?.08:0)+.063*a;
    }
    m.visible=Math.abs(dt)<.376;
  };
}
