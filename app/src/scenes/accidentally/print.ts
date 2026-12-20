// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { easeOutBack, smooth as s } from '../../engine/voxel/core/math';
import { sin, cos, PI, tau, kick, card } from './clock';
import { rand, part, type Parent } from './workshop';

type C=CanvasRenderingContext2D;
const key='#211737',paper='#fff2ca',scarlet='#ed2841',gold='#ffca39',jade='#22ccb3',navy='#1266a5';
function shape(c:C,fill:string,d:string,line=9){
  const p=new Path2D(d);c.fillStyle=fill;c.fill(p);
  if(line){c.strokeStyle=key;c.lineWidth=line;c.stroke(p);}
}
function oval(c:C,x:number,y:number,w:number,h:number,fill:string,line=0) {
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=fill;c.fill();
  if(line){c.strokeStyle=key;c.lineWidth=line;c.stroke();}
}
function dots(c:C,x:number,y:number,w:number,h:number,size:number,colour=key){
  for(let j=0;j<h;j+=size)for(let k=0;k<w;k+=size) {
    const r=size*.32*(1-j/h);
    oval(c,x+k+(j/size%2)*size*.5,y+j,r,r,colour);
  }
}
export function painting(p:Parent,w:number,h:number,density:number,draw:(c:C)=>void){
  const cv=document.createElement('canvas');cv.width=Math.round(w*density);cv.height=Math.round(h*density);
  const c=cv.getContext('2d')!;c.lineCap='round';c.lineJoin='round';draw(c);
  const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const q=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  p.add(q);return q;
}
function hair(c:C,n:boolean) {
  shape(c,n?'#8c2227':key,n?
    'M204 286Q100 307 130 480L94 626 228 578 309 636 359 538 444 291Z':
    'M100 227Q111 132 198 156L156 100 266 127 333 72 336 116 433 97 411 148Q555 170 471 300L223 401 193 484Q67 406 100 227Z');
}
export function portrait(c:C,n:boolean,closed:boolean) {
  const skin=n?'#ffbf8e':'#d8874f',hairCol=n?'#963827':key;
  c.save();c.translate(3,7);hair(c,n);
  shape(c,n?scarlet:navy,'M60 770Q52 538 229 515L313 496Q439 498 490 628L557 780Z',15);
  shape(c,n?paper:gold,'M201 485L247 458 391 480 416 541 358 566 202 541Z');
  shape(c,n?paper:gold,'M325 557L379 558 443 726 373 771 335 643 306 666Z');
  shape(c,skin,'M169 243Q227 138 399 210Q486 256 473 365L503 396 469 410Q478 505 381 519Q195 522 158 403Q88 380 125 329L167 336Z',12);
  shape(c,hairCol,n?
    'M146 369Q74 195 231 160Q422 86 480 266L400 205 381 269 336 227 246 305 196 405 189 346Z':
    'M133 330Q109 221 189 172L396 163 478 210 392 224 409 250 336 238 261 286 238 258 221 348 194 382 171 323Z');
  if(n){
    shape(c,scarlet,'M93 234Q-8 104 156 77Q283 39 395 112Q464 113 468 189Q266 128 93 234Z',15);
    shape(c,'#b91d36','M94 234Q234 151 468 189L455 222Q281 165 98 273Z');
    for(let j=0;j<7;j++)oval(c,155+41*sin(tau*j/7),223+40*cos(tau*j/7),23,23,paper,5);
    oval(c,155,223,22,22,gold,5);
  } else {
    shape(c,gold,'M89 214L403 175 399 208 90 263Z');
    for(const x of [282,413]){
      oval(c,x,183,69,64,gold,11);oval(c,x,183,51,46,navy,6);
      shape(c,jade,`M${x-48} 187l50 -48 26 5 -66 65Z`,0);
      oval(c,x+16,161,12,9,paper);
    }
  }
  for(const x of [293,425]){
    const w=x>400?28:39;
    if(!closed){
      oval(c,x,342,w,54,paper,9);oval(c,x+10,344,w*.61,42,key);
      oval(c,x+17,320,9,11,'#fff');
    }else shape(c,key,`M${x-w} 344 q${w} -54 ${w*2} 0 q${-w} -29 ${-w*2} 0`,7);
    shape(c,key,`M${x-w} 270 q${w} -38 ${w*2} -5 l-9 4 Q${x} 254 ${x-w} 270`,5);
    if(n)shape(c,key,`M${x-w} 335l-23 -23 29 6Z`,5);
  }
  for(let k=0;k<3;k++)shape(c,'#ed5341',`M${251+21*k} 393l-8 26 7 -4 7 -23Z`,0);
  shape(c,key,closed?'M335 442Q374 477 434 427Q381 506 335 442Z':'M370 444Q389 424 402 444Q392 478 370 444Z',6);
  c.globalAlpha=.33;dots(c,168,534,76,178,14);c.restore();
}
export function comic(p:Parent){
  const sun=painting(p,15,15,108,c=>{
    const r=810;c.translate(r,r);c.fillStyle=gold;c.fillRect(-r,-r,2*r,2*r);
    for(let j=0;j<60;j++){
      c.rotate(tau/60);
      shape(c,j%2?scarlet:gold,'M0 0L1400 0 1400 153Z',0);
    }
    c.globalAlpha=.23;dots(c,-r,-r,1620,1620,14);
  });sun.position.z=-1.83;
  const people=[-1,1].map(i=>{
    const root=part(p);root.scale.x=-i;
    const open=painting(root,3.78,4.44,170,c=>portrait(c,i>0,false));
    const blink=painting(root,3.78,4.44,170,c=>portrait(c,i>0,true));
    const panel=painting(p,8,8,160,c=>{
      c.fillStyle=i>0?scarlet:navy;c.fillRect(0,0,1280,1280);
      c.globalAlpha=.32;dots(c,0,0,1280,1280,22,paper);
      c.globalAlpha=1;
      for(let j=0;j<62;j++){
        const x=640+640*cos(tau*j/62),y=640+640*sin(tau*j/62),l=rand(j)*.54;
        shape(c,j%4?key:paper,`M${x} ${y}l23 7 L${640+(x-640)*l} ${640+(y-640)*l}Z`,0);
      }
    });panel.position.z=-.84;
    return {i,root,open,blink,panel};
  });
  const bolt=painting(p,1.81,6.3,201,c=>{
    shape(c,paper,'M248 -34L33 662 180 628 12 1342 369 470 217 501 420 -56Z',31);
    shape(c,gold,'M263 31L119 584 244 545 84 1106 329 521 193 533Z',0);
  });bolt.position.z=.18;
  const stamp=painting(p,3.16,3.16,220,c=>{
    shape(c,scarlet,'M341 609C-231 260 188 -59 345 184C576 -58 874 318 341 609Z',28);
    shape(c,paper,'M142 310Q146 147 282 199Q181 206 142 310Z',0);
    dots(c,267,458,143,111,13);
  });stamp.position.z=.64;
  return (t:number)=>{
    const a=s(87.89,89.56,t),b=s(89.35,91.92,t);
    sun.rotation.z=t*.589;
    const inkTime=Math.floor(t*13)/13;
    for(const {i,root,open,blink,panel} of people){
      panel.position.x=i*(4+5.4*a);
      root.position.set(i*(2.14-.921*a+.16*sin(inkTime*5.2)),1.035+.125*sin(inkTime*5.3+i),0);
      root.rotation.z=i*(.115+.086*cos(inkTime*6.42));
      blink.visible=(t>89.8&&t<90.62)||sin(inkTime*7+i)>.876;open.visible=!blink.visible;
    }
    bolt.scale.x=(1-s(88.56,88.95,t))*(1+.45*kick(t));bolt.rotation.z=.097*sin(inkTime*9.69);
    stamp.scale.setScalar((.22+.094*b+.048*kick(t))*easeOutBack((t-88.65)/.416));
    stamp.position.y=.56+.097*sin(4.16*t);
  };
}
export function perforations(p:Parent) {
  const rim=painting(p,16,9,108,c=>{
    const w=c.canvas.width,h=c.canvas.height;
    c.fillStyle=paper;c.fillRect(0,0,w,h);
    c.clearRect(79,73,w-158,h-146);
    c.strokeStyle=key;c.lineWidth=7;c.strokeRect(72,66,w-144,h-132);
    c.fillStyle=key;c.globalAlpha=.82;
    for(let j=0;j<w;j+=33)for(const y of [8,h-8])oval(c,j,y,11,11,key);
    for(let j=0;j<h;j+=33)for(const x of [8,w-8])oval(c,x,j,11,11,key);
    c.globalAlpha=.14;
    for(let i=0;i<13514;i++){
      const x=rand(i)*w,y=rand(i,2)*h;
      if(x<70||x>w-70||y<65||y>h-65)c.fillRect(x,y,4,3);
    }
  });
  const post=painting(p,3.8,2,154,c=>{
    c.globalAlpha=.87;c.strokeStyle=key;c.lineWidth=7;
    for(let j=0;j<5;j++){
      c.beginPath();c.moveTo(34,99+j*27);c.bezierCurveTo(145,21+j*27,196,160+j*27,340,93+j*27);c.stroke();
    }
    for(const r of [100,119]){c.beginPath();c.arc(442,151,r,0,tau);c.stroke();}
    shape(c,key,'M442 214Q308 105 398 101Q423 101 442 128Q502 57 511 133Q513 158 442 214Z',0);
  });
  rim.renderOrder=6;post.renderOrder=7;
  return (t:number,cam:T.PerspectiveCamera)=>{
    const time=t-[122.8,126.5,129.96,133.43,136.91,140.39,143.86,147.34][card(t)];
    for(const [j,q] of [rim,post].entries()){
      const k=2*2.6*Math.tan(cam.fov*PI/360)/9;
      q.position.set(j?5.56*k:0,j?-2.48*k:0,-2.6).applyMatrix4(cam.matrixWorld);
      q.quaternion.copy(cam.quaternion);q.rotateZ(j?-.164:.009*sin(t*2.5));
      q.scale.setScalar(k*(j?easeOutBack((time-1.35)/.165):1.014));
    }
  };
}
