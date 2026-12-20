// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Grid } from '../../engine/voxel/core/grid';
import { smooth as s, hash3 } from '../../engine/voxel/core/math';
import { centre, cos, dish, fruit, lens, PI, radius, sin, tau } from './clock';
import { B, city, tree } from './plaster';
import { ball, batch, bowl, box, cream, gold, lemon, mat, mint, model, part, pink, rand,
  red, ring, round, sea, sweets, twins, white, wine, type Parent, type Stage } from './workshop';

export function avenue(winter:boolean){
  const g=new Grid(winter?'Frost Road':'Apricot Orchard');
  for(let x=-83;x<83;x++)for(let z=-81;z<81;z++){
    const a=Math.abs(x),k=hash3(x,z,13);
    const h=Math.floor(Math.max(0,a-10)*(.26+.13*sin(z*.1)+.095*cos(x*.17)));
    g.box(x,h-3,z,x,h-1,z,winter?k<.9?B.sugar:B.ice:a<9?B.wood:k<.25?B.moss:B.leaf);
    if(!winter&&a>9&&k>.78){
      g.set(x,h,z,B.lime);g.set(x,h+1,z,[B.butter,B.sugar,B.red,B.rose][Math.floor(4*hash3(x,z,5))]);
    }
  }
  for(let j=0;j<18;j++)for(const i of [-1,1])for(const a of [21,39,58]){
    const z=j*9-77,x=i*(a+Math.floor(rand(j,a)*5));
    const y=Math.floor((Math.abs(x)-10)*(.26+.13*sin(z*.1)+.095*cos(x*.17)));
    tree(g,x,y,z,10+Math.floor(rand(j,x)*13),winter?B.lime:(j+a)%3?B.bloom:B.moss,winter);
  }
  return g;
}
export function berry(p:Parent,x:number,y:number,z:number,d:number){
  const root=part(p,x,y,z,d);
  const shape=new T.SphereGeometry(1,42,28);
  const points=shape.attributes.position;
  for(let j=0;j<points.count;j++){
    const v=points.getY(j),m=.81+.27*v;
    points.setXYZ(j,points.getX(j)*m,v,points.getZ(j)*m);
  }
  shape.computeVertexNormals();
  const fruit=new T.Mesh(shape,mat(0xe91934,.22,true));root.add(fruit);
  const seeds=batch(root,240,.31,new T.IcosahedronGeometry(1));
  for(let j=0;j<140;j++){
    const h=j/76-.89,r=(.81+.27*h)*Math.sqrt(1-h*h),a=j*2.39996;
    seeds.put(r*sin(a),h,r*cos(a),.029,.067,.03,lemon,.03,a,.14);
  }
  for(let j=0;j<8;j++)seeds.put(.294*sin(j*.785),.98,.294*cos(j*.785),.176,.073,.481,j%2?0x6ead2c:0x218552,.244,j*.785);
  seeds.finish();return root;
}
export function scoop(p:Parent,x:number,y:number,z:number,r:number,c:number) {
  const q=part(p,x,y,z,r),a=new T.SphereGeometry(1,108,72),v=a.attributes.position;
  const col=new Float32Array(v.count*3),base=new T.Color(c);
  for(let j=0;j<v.count;j++){
    const x=v.getX(j),y=v.getY(j),z=v.getZ(j);
    const u=sin(9*x+cos(6*z))*sin(14*y+4*z)+.54*sin(35*x+41*z)*cos(47*y);
    const frost=sin(91*x+15*z)*cos(58*z-19*y)*cos(115*y);
    const m=1+.028*u+.013*frost;
    v.setXYZ(j,m*x,m*y,m*z);
    const k=.93+.094*u+.16*frost;
    col.set([base.r*k,base.g*k,base.b*k],j*3);
  }
  a.setAttribute('color',new T.BufferAttribute(col,3));a.computeVertexNormals();
  const material=new T.MeshLambertMaterial({vertexColors:true});
  const o=new T.Mesh(a,material);q.add(o);o.castShadow=o.receiveShadow=true;
  const flakes=batch(q,1540,0,new T.IcosahedronGeometry(0));
  for(let j=0;j<1500;j++){
    const y=rand(j)*2-1,r=Math.sqrt(1-y*y),a=j*2.41;
    flakes.put(r*sin(a),y,r*cos(a),.015,.023,.022,j%4?white:c,a,y,j);
  }
  flakes.finish();return {q,material};
}
function picnic(stage:Stage,p:Parent){
  const g=part(p);
  model(stage,g,city(),.84,0,-4.62,-46);
  const grove=new Grid('Picnic park');
  for(let i=-6;i<=6;i++){
    tree(grove,12*i,0,-51+Math.floor(3*sin(i)),10+Math.floor(rand(i)*9),i%3?B.moss:B.bloom);
  }
  model(stage,g,grove,.64,0,-5.6,-1);
  const china=mat(0xfffbde,.18,true);
  for(const i of [-1,1]){
    const setting=part(g,i*10.86,0,-5.78);
    setting.rotation.y=-.34*i;
    round(setting,0,.14,0,4.41,.36,china,4.02);
    for(const radius of [3.93,4.22])ring(setting,0,.331,0,radius,.043,sea).rotation.x=PI/2;
    const cup=part(setting,0,.34,0);
    const c=i<0?0xef2845:sea;
    round(cup,0,1.79,0,2.841,3.62,c,1.871);
    round(cup,0,3.62,0,2.73,.014,0x572828);
    ring(cup,0,3.63,0,2.77,.116,cream).rotation.x=PI/2;
    ring(cup,3*i,2,0,1.23,.32,c);
    for(let j=0;j<18;j++){
      const a=tau*j/18;
      ball(cup,2.42*sin(a),2.04,2.42*cos(a),.223,cream);
    }
    const waffle=part(g,8.34*i,.22,2.32);
    waffle.rotation.y=i*.714;
    box(waffle,0,0,0,2.87,.41,3.62,gold);
    for(let j=0;j<6;j++){
      box(waffle,-1.27+.514*j,.26,0,.134,.145,3.44,lemon);
      box(waffle,0,.26,-1.67+.66*j,2.76,.145,.137,lemon);
    }
    berry(waffle,1.56,.78,.35,1).rotation.z=1.16;
  }
  const sprinkles=batch(g,680,.14);
  for(let i=0;i<680;i++){
    const r=5.31+rand(i,3)*18;
    sprinkles.put(r*sin(i),.103,r*cos(i),.12,.142,.45,sweets[i%6],0,4*i);
  }
  sprinkles.finish();
  return g;
}
export function hill(stage:Stage,p:Parent,tall:boolean) {
  const snow=model(stage,p,avenue(true),.42),spring=model(stage,p,avenue(false),.42);
  const runs=[snow,spring].map(o=>{
    const rear=o.clone();p.add(rear);return [o,rear];
  });
  const moving=part(p),ice=scoop(moving,0,0,0,1,white);
  const dust=batch(moving,660,.06);
  const plate=bowl(p);plate.scale.setScalar(4.71);
  const treats=part(p);
  for(let i=0;i<9;i++){
    const a=tau*i/9;
    scoop(treats,3.33*sin(a),4.24+.23*sin(3*a),3.33*cos(a),1.39,[pink,cream,mint][i%3]);
    const b=berry(treats,3.87*sin(a+.34),5.03,3.87*cos(a+.34),.72);b.rotation.z=.47*sin(a);
  }
  for(const i of [-1,1]){
    const roll=part(treats,i*3.17,6.16,-1.08);roll.rotation.z=-.31*i;
    round(roll,0,0,0,.224,6.26,cream);
    for(let k=0;k<14;k++)round(roll,0,3.06-k*.45,0,.226,.21,i>0?red:wine);
    round(roll,0,3.14,0,.18,.025,wine);
  }
  const fruitPair=twins(treats,0,7.44,-1.36,1.93);
  const crumbs=batch(p,1630,.26);
  const cloth=part(p);
  const park=picnic(stage,cloth);
  const gingham=batch(cloth,2809,.18);
  for(let x=-26;x<27;x++)for(let z=-26;z<27;z++)
    gingham.put(1.3*x,-.148,1.3*z,1.3,.25,1.3,[cream,0xff8891,wine][Math.abs(x%2)+Math.abs(z%2)]);
  gingham.finish();
  const a=new T.Color(white),b=new T.Color(0xff6799);
  return (t:number)=>{
    const r=radius(t),[x,y]=centre(t),pink=fruit(t),d=dish(t),shift=s(64.8,65.61,t);
    const z=(t-60)*9.54;
    runs.forEach((pair,j)=>pair.forEach((o,k)=>{
      o.visible=(j?shift>0:shift<1)&&d<1;
      o.position.z=(z+14)%(162*.42)-14-k*162*.42;
      o.position.y=-36*d+(j?shift-1:-shift)*1.7;
    }));
    moving.position.set(x,y-r,0);moving.scale.setScalar(r);
    moving.rotation.x=(t-60)*4.18-3.84*Math.max(0,t-71);
    moving.rotation.z=.123*sin(t*3.2);
    ice.material.color.copy(a).lerp(b,pink);
    for(let i=0;i<415;i++){
      const h=i/208-1,u=i*2.3999,r=Math.sqrt(1-h*h),k=rand(i,3)*.048;
      dust.put(1.013*r*sin(u),1.013*h,1.013*r*cos(u),.026,.112+k,.023,
        rand(i,6)<pink?sweets[i%6]:white,i,u,u*.7);
    }
    dust.finish();
    // Catch the falling scoop before the gingham fills the frame. The back
    // of the bowl is already full of ice cream when the hero scoop lands.
    plate.position.y=-12*(1-s(73.16,76.73,t));treats.position.y=plate.position.y;
    plate.visible=treats.visible=d>.012;
    treats.rotation.y=.51*sin(1.65*t);cloth.position.y=plate.position.y-.04;
    park.visible=t>73.53;
    park.position.y=-18*(1-s(74.42,76.61,t));
    fruitPair.position.y=7.29;
    fruitPair.scale.setScalar(1.29*s(76.25,77.31,t));
    fruitPair.position.x=-1.68;
    const {p:[cx,cy,cz],l}=lens(t,tall);
    const dx=l[0]-cx,dy=l[1]-cy,dz=l[2]-cz,length2=dx*dx+dy*dy+dz*dz;
    for(let i=0;i<1600;i++){
      const q=rand(i,1),w=rand(i,2),l=rand(i,3),x=(q-.5)*40;
      const X=x+(x<0?-1:1)*1.41+sin(i+1.1*t),Y=(47+31*w-2.03*(t-60))%31-4,Z=((z+l*63)%63)-48;
      // Thin out the spray between the lens and the riders, leaving a
      // clear pocket at the depth of the lettering on both camera paths.
      const depth=((X-cx)*dx+(Y-cy)*dy+(Z-cz)*dz)/length2;
      const size=(.038+.067*rand(i,4))*s(.87,1.14,depth);
      crumbs.put(X,Y,Z,size*1.8,size,size*.5,t<65?white:t>73?sweets[i%6]:i%2?0xff7190:0xffcb4d,t*3+i,t*1.35,w*5+t);
    }
    crumbs.finish();
  };
}
