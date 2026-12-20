// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import {B} from '../../engine/voxel/core/blocks';
import {Grid,Set,node,box,disc,hoop,wire,cos,sin,PI,ink,mint,ivory,rose,gold,rng,daisy,hit,type Parent,type V3} from './studio';
import {cast,phones} from './cast';
import {boombox,melody} from './receiver';

function album(p:Parent,x:number,y:number,z:number,d:number,c:number){
  const cover=node(p,x,y,z);
  cover.scale.setScalar(d);
  box(cover,c,0,0,0,1,1,.059);
  box(cover,ivory,-.19,.39,.038,.54,.044,.014,.174);
  if(c===rose||c===0x26625b){
    for(let i=0;i<4;i++)box(cover,i%2?ivory:gold,-.077,-.371+i*.083,.037,.758,.035,.012);
    disc(cover,0xffb75b,.092,.067,.057,.246,.022,.32);
    disc(cover,ink,.248,.088,.077,.16,.014);
  }else if(c===0x77b5bf||c===0xfee394){
    daisy(cover,.064,-.062,.085,.35);
    box(cover,mint,.01,-.315,.061,.06,.307,.04).rotation.z=-.27;
  }else{
    for(let i=0;i<6;i++)box(cover,i%2?rose:ivory,(i-2.5)*.134,-.04,.047,.095,.22+.39*(i%3)/2,.027).rotation.z=.21;
  }
  return cover;
}
function lp(p:Parent,x:number,y:number,z:number,d:number,c:number){
  const a=node(p,x,y,z);
  disc(a,0x100e19,0,0,0,d,.025);
  for(let i=0;i<5;i++)hoop(a,0x393142,0,0,.014,d*(.51+.088*i),.0036);
  disc(a,c,0,0,.018,.344*d,.015);
  disc(a,ink,0,0,.029,.045*d,.015);return a;
}
const colors=[rose,0x77b5bf,0xd77f2a,0x374677,0x3d1f34,0x26625b,0xfee394];

function fixtures(set:Set){
  const g=new Grid('records'),r=rng(873);
  g.box(-12,-2,-9,14,-2,5,B.spruce_planks);
  g.box(-8,-1,-6,11,6,-6,B.bricks);
  g.box(-8,-1,-5,-8,6,5,B.dark_oak_planks);
  g.box(-6,-1,0,8,-1,1,B.spruce_planks);
  for(let x=-7;x<9;x++){
    g.set(x,1,-5,B.bookshelf);
    g.set(x,0,-5,B.dark_oak_planks);
    if(x<-3||x>5)g.set(x,2,-5,B.bookshelf);
    for(let j=0;j<3;j++){
      if((x+2)%4===0)g.set(x,j,-4,B.spruce_log);
      g.set(x,j+2,-5,j===0?B.spruce_slab:B.bookshelf);
    }
  }
  for(let x=-4;x<=8;x+=3){
    g.set(x,2,-3,B.lantern);
    g.box(x,3,-3,x,5,-3,B.chain);
    for(let i=0;i<7;i++){
      const a=x+Math.floor(r()*3)-1,y=3+Math.floor(r()*2);
      g.set(a,y,-4,B.azalea_leaves);
      if(r()<.58)g.set(a,y-1,-4,B.cave_vines_lit);
    }
  }
  set.grid(g);
  const p=set.root;
  for(let j=0;j<3;j++){
    box(p,0x512719,1,j*.841-.09,-3.71,13,.093,.69);
    box(p,0xd7ae74,1,j*.841-.081,-3.36,13,.034,.039);
    for(let i=0;i<15;i++){
      const x=i*.795-4.69;
      if((i+2*j)%4===0)lp(p,x,.326+j*.841,-3.59,.343,colors[(i+3*j)%7]);
      else album(p,x,.327+j*.841,-3.61,.728,colors[(i*2+j)%7]).rotation.x=-.221;
    }
  }
  for(let i=0;i<4;i++){
    const x=4.17+i*1.14;
    box(p,0xffdc92,x,1.54,-2.73,1.11,3.8,.087,2.52);
    box(p,0x4f2921,x-.544,1.54,-2.64,.083,4,.084);
    for(let j=0;j<3;j++)box(p,0x32182a,x,j*.346+1.66,-2.511,1.143,.059,.224);
  }
  for(let i=0;i<2;i++){
    const y=(x:number)=>1.84+.564*i+.42*cos(x*1.46+i);
    wire(p,ink,Array.from({length:22},(_,j):V3=>[j*.487-4,y(j*.487-4),-2.38+.58*i]),.012);
    for(let j=0;j<24;j++){
      const x=j*.376-3.38;
      box(p,ink,x,y(x)-.031,-2.38+.58*i,.038,.062,.039);
      box(p,j%2?0xffbb68:0xffedaf,x,y(x)-.09,-2.38+.58*i,.065,.073,.06,5.4,true);
    }
  }
  for(let i=0;i<26;i++){
    const x=r()*6.92-2.72;
    if(Math.abs(x)<1.43||Math.abs(x-2.37)<.91)continue;
    const z=.12+r()*.29;
    box(p,0x2d673b,x,.18,z,.039,.369,.037).rotation.z=.158;
    daisy(p,x-.04,.372+r()*.19,z,.108).rotation.z=x;
  }
  for(let i=0;i<4;i++){
    const x=[-1.81,1.052,3.622,-2.475][i];
    box(p,0x452222,x,.152,.328,.623,.304,.65);
    box(p,0x7e4831,x,.148,.677,.634,.289,.088);
    box(p,0xffe3b3,x,.162,.729,.294,.124,.024);
    for(let k=0;k<5;k++){
      const sleeve=album(p,x,.348-.011*k,.086*k+.128,.561,colors[(i*3+k)%7]);
      sleeve.rotation.x=-.39+.087*k;
      sleeve.rotation.z=.059*cos(k);
      set.moves.push(t=>{
        const v=hit(t,3.355+.053*k+.217*i,.156);
        sleeve.position.y=.318-.011*k+.114*v;
        sleeve.rotation.z=.059*cos(k)+.27*v;
      });
    }
  }
  for(let j=0;j<4;j++){
    const a=album(p,-.897,.019+.037*j,1.061,.632,colors[j]);
    a.rotation.set(-PI/2,.041,.31*cos(j*1.87));
  }
  lp(p,.938,.018,1.257,.351,rose).rotation.x=-PI/2;
  for(let j=0;j<7;j++)box(p,0xb27a45,1,.001,.05+.28*j,12,.002,.004);
  wire(p,ink,[[0,.015,.218],[-.53,.018,.076],[-.914,.019,.177],[-.983,.023,.597],[-.583,.023,.883],
    [.125,.023,.81],[.47,.023,1.06],[1.192,.023,.9],[2.34,.028,.729],[2.88,.061,.458],[2.978,.114,-.416],[2.937,.413,-.572],[2.858,.617,-.588]],.011);
}
export function shop(){
  const set=new Set();fixtures(set);
  const head=cast(set,false);phones(head);
  boombox(set);melody(set);
  const aperture=node(head,6.86,3.9,0);
  aperture.rotation.y=PI/2;
  return {set,aperture};
}
