// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { ball, Bench, dice, drum, group, mesh, Node, pipe, ring, tau, XYZ } from '../../child_lock_pilot/studio/bench';

// Each station defines the inside edge, outside edge and depth of a cast.
function casting(p:Node,mat:T.Material,stations:number[][],side:number){
  const spline=new T.CatmullRomCurve3(stations.map(([y,l,r])=>new T.Vector3(l,y,r)));
  const depth=new T.CatmullRomCurve3(stations.map(([y,,,z])=>new T.Vector3(z,y,0)));
  const g=new T.PlaneGeometry(1,1,84,96),uv=g.attributes.uv,v=g.attributes.position;
  for(let i=0;i<v.count;i++) {
    const h=uv.getY(i),angle=tau*(uv.getX(i)-.5)*side;
    const {x:l,y,z:r}=spline.getPoint(h),d=depth.getPoint(h).x;
    const x=l+(r-l)*(.5+.5*Math.sin(angle)),z=Math.cos(angle)*d;
    const pores=.009*Math.sin(7*y+x*5)*Math.cos(11*x-6*z)+.005*Math.sin(y*14-z*9);
    v.setXYZ(i,side*x,y+.092*z*Math.sin(x*2.5),z*(1+pores));
  }
  g.computeVertexNormals();
  mesh(p,g,mat);
}

export function lungs(p:Node,b:Bench){
  const root=group(p),coral=b.mat('#c45342',.54,.054),tissue=b.mat('#ffb484',.52);
  const cartilage=b.mat('#ffd9b0',.47),vein=b.mat('#752d2a',.52);
  coral.bumpScale=.017;
  const lobes:T.Group[]=[];
  for(const sign of [-1,1]){
    const lobe=group(root);lobes.push(lobe);
    casting(lobe,coral,[
      [-2.28,2.08,2.08,0],[-2.22,1.69,2.29,.28],[-2.03,.85,2.45,.58],
      [-1.74,sign>0?.78:.34,2.48,.81],[-1.16,sign>0?.97:.28,2.41,.898],
      [-.55,sign>0?.78:.28,2.32,.94],[.12,.31,2.2,.88],[.86,.25,1.985,.77],
      [1.62,.29,1.71,.65],[2.04,.42,1.41,.54],[2.37,.623,1.11,.35],[2.5,.843,.843,0]
    ],sign);
    const rng=dice(sign*870);
    const branch=(a:XYZ,d:XYZ,r:number,n:number)=>{
      const end=a.map((v,i)=>v+d[i]) as XYZ;
      const mid=a.map((v,i)=>v+d[i]*.46+.062*(rng()-.5)) as XYZ;
      pipe(lobe,n>=2?cartilage:tissue,[a,mid,end],r,14);
      ball(lobe,tissue,...end,r*1.04);
      if(n>0)for(const side of [-1,1]){
        const angle=side*(.48+.22*rng());
        const dx=(d[0]*Math.cos(angle)-d[1]*Math.sin(angle))*.62;
        const dy=(d[0]*Math.sin(angle)+d[1]*Math.cos(angle))*.59;
        if(Math.abs(end[0]+dx)<2.17&&Math.abs(end[0]+dx)>.42)
          branch(end,[dx,dy,-.035],r*.62,n-1);
      }
    };
    pipe(lobe,tissue,[[0,.65,.68],[.19*sign,.38,.85],[.78*sign,.1,.96],[sign,-.44,.95],
      [1.35*sign,-1.35,.711]],.099);
    for(const [x,y,z,dx,dy,dz] of [[.57,.19,.927,.315,.811,-.11],[.84,-.027,.947,.68,.37,-.026],
      [1,-.42,.96,.72,-.26,-.047],[1.21,-1,.92,.28,-.52,-.08],[.86,.93,.84,.1,.62,-.15]]){
      branch([x*sign,y,z],[dx*sign,dy,dz],.054,3);
    }
    pipe(lobe,vein,[[2.31*sign,-.57,.071],[2.07*sign,-.7,.635],[1.73*sign,-.85,.93],
      [1.32*sign,-1.18,.91],[1.09*sign,-1.64,.711]],.022);
  }
  drum(root,tissue,0,1.92,.65,.204,2.7);
  for(let n=0;n<17;n++)ring(root,cartilage,0,.719+n*.144,.65,.207,.037).rotation.x=Math.PI/2;
  drum(root,b.metal,0,3.17,.65,.31,.41);
  for(const y of [3,3.29])drum(root,b.edge,0,y,.65,.34,.063);
  return {root,fill:(f:number)=>{
    lobes.forEach((a,i)=>{
      a.scale.set(.925+.092*f,.902+.121*f,.84+.21*f);
      a.rotation.z=(i?1:-1)*(.04-.042*f);
    });
    coral.emissive.setRGB(.051+.088*f,.007+.009*f,.003);
  }};
}

export function bladder(p:Node,b:Bench){
  const root=group(p),vessel=group(root),rose=b.mat('#e88652',.42,.073),tube=b.mat('#ffb574',.58);
  rose.bumpScale=.016;
  casting(vessel,rose,[
    [-1.94,-.176,.176,.167],[-1.49,-.327,.327,.363],[-1.14,-.81,.81,.662],
    [-.67,-1.33,1.33,.96],[0,-1.57,1.57,1.086],[.56,-1.51,1.51,1.02],
    [.99,-1.17,1.17,.791],[1.31,-.56,.56,.43],[1.42,0,0,0]
  ],1);
  for(const sign of [-1,1]){
    pipe(root,tube,[[sign*1.91,2.64,-.37],[sign*1.98,1.73,-.22],[sign*1.74,.61,-.11],
      [sign*1.36,.12,0],[sign*.76,-.56,-.07]],.138);
    for(let j=0;j<5;j++){
      const x=(j+.58)*.202;
      pipe(vessel,b.mat('#c35736',.55),[[sign*.28*x,-1.44,.383],[sign*.88*x,-.85,.85-.22*x*x],
        [sign*1.27*x,-.19,1.082-.388*x*x],[sign*1.29*x,.34,1.072-.43*x*x],
        [sign*1.03*x,1,.796-.38*x*x],[sign*.36*x,1.34,.372]],.019);
    }
    drum(root,b.metal,sign*1.91,2.68,-.37,.221,.55);
    for(const y of [2.46,2.72,2.9])drum(root,b.edge,sign*1.91,y,-.37,.243,.063);
  }
  drum(root,tube,0,-2.2,0,.161,1.39);
  const clamp=group(root,0,-2.017,0);
  drum(clamp,b.metal,0,0,0,.345,.446);
  for(const y of [-.17,.16])drum(clamp,b.edge,0,y,0,.396,.054);
  return {root,fill:(f:number)=>{
    vessel.scale.set(.94+.118*f,.93+.096*f,.92+.17*f);
    vessel.position.y=-.078+.086*f;
    clamp.scale.x=1+.25*(1-f);
  }};
}
