// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { basic, Bench, box, canvas, cut, group, mesh, Node, pipe, speckle, tex } from '../studio/bench';

// Silhouette pivot is the mouth. Keep the facial contour readable in the wide hall.
export function profile(p:Node,b:Bench,withCoat=true) {
  const a=group(p);
  cut(a,b.ink,`M0 0 Q-.04 .052 .073 .132 L.043 .205 Q-.215 .201 -.19 .307
    L.058 .767 Q.04 .837 -.006 .93 L.064 1.39 L.035 1.55
    Q-.23 1.8 .138 2.017 L.022 2.04 Q.36 2.43 .876 2.374 L.69 2.498
    Q1.56 2.53 1.99 2.23 L1.919 2.38 Q2.62 2.04 2.683 1.446
    L2.76 1.58 Q2.8 .76 2.421 .204 L2.451 .412 L2.17 .065
    C2.03 -.64 2.45 -.81 2.94 -1.18 L1.442 -1.95
    Q1.21 -.392 .779 -.47 Q.025 -.746 .101 -.318
    L.123 -.218 Q-.05 -.181 .133 -.073 L.393 -.028 Z`,.08,.014);
  cut(a,b.iron,`M.048 1.52 Q.469 1.847 1.14 1.66 L.982 1.78 Q1.596 1.454 1.406 .64
    L1.574 .891 Q1.832 1.214 1.919 .78 L1.661 .122 Q2.455 .659 2.58 1.59
    Q2 2.425 1 2.33 Q-.217 2 .048 1.52`,.01,.006).position.z=.104;
  pipe(a,b.wood,[[1.514,.83,.116],[1.753,.953,.116],[1.816,.724,.116],[1.625,.449,.116]],.021);
  cut(a,b.metal,'M.069 .848 L.612 .939 L.275 .805 Z',.005,.003).position.z=.103;
  if(!withCoat)return a;
  cut(a,b.ink,'M.919 -1.46 L2.41 -.686 Q4 -.916 4.28 -2.35 L5 -7 L-.41 -7 Q-.59 -2.51 .919 -1.46',.09);
  cut(a,b.enamel,'M.875 -1.47 L2.394 -.605 L2.867 -.935 L.71 -2.309 Z',.02).position.z=.122;
  pipe(a,b.metal,[[.8,-1.61,.18],[1.48,-1.213,.18],[2.48,-.696,.18]],.019);
  return a;
}

export function hand(p:Node,b:Bench) {
  const palm=group(p);
  cut(palm,b.ink,'M1.65 .53 L.29 1.29 Q-.21 1.69 -.27 1.376 Q-.31 1.184 .044 .91 L.672 .39 Z',.074).position.z=-.42;
  cut(palm,b.ink,`M6 .55 L2 .634 Q1.191 .969 .342 .871 L-.661 .746
    Q-.989 .566 -.619 .416 L.681 .5 L-.869 .273 Q-1.101 .087 -.843 -.048
    L.696 .073 L-.75 -.16 Q-.903 -.415 -.576 -.467 L.76 -.327
    L-.267 -.59 Q-.464 -.762 -.187 -.887 L1.067 -.807
    Q1.69 -.77 2.156 -.437 L6 -.983 Z`,.095,.025);
  cut(palm,b.enamel,'M2.09 .7 L2.396 -1.06 L9 -2 L9 1.12 Z',.16,.025);
  pipe(palm,b.metal,[[2.173,.652,.201],[2.309,-.2,.201],[2.46,-.996,.201]],.022);
  return palm;
}

export function blinds(p:Node,b:Bench,z:number) {
  const c=canvas(1536,1024);
  const g=c.createRadialGradient(600,480,0,600,480,808);
  g.addColorStop(0,'#fff1cc');g.addColorStop(.42,'#ffbb69');g.addColorStop(.8,'#b45523');g.addColorStop(1,'#472324');
  c.fillStyle=g;c.fillRect(0,0,1536,1024);speckle(c,29);
  const pane=basic('#ffffff',2.18);pane.map=tex(c);
  mesh(p,new T.PlaneGeometry(25,16),pane,0,2,z);
  for(let j=-9;j<10;j++)box(p,b.iron,0,2+j*.82,z+.42,25,.087,.37).rotation.x=.23;
  for(const j of [-10,-5,3.7,8.7])box(p,b.iron,j,2,z+.75,.21,16,.6);
  return pane;
}
