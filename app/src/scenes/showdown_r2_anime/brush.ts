// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { abs,cos,exp,PI,s,sat,sin,frame } from './acting';

const tau=PI*2;
const pr=(k:number)=>{const n=sin(452.23*k+37.66)*8123.7;return n-Math.floor(n);};
type Point=[number,number];
const white=0xfffde8, black=0x0a071c, red=0xf12835, blue=0x00eaff, indigo=0x135de5;

// Variable-width ink. Each mark is a row of joined chisel strokes in a single depth-sorted cel.
export class Brush {
  data=new Float32Array(7*320000);
  cursor=0;
  geo=new T.BufferGeometry();
  attr=new T.InterleavedBuffer(this.data,7);
  col=new T.Color();
  opacity=1;
  mesh:T.Mesh;
  constructor(){
    this.attr.setUsage(T.DynamicDrawUsage);
    this.geo.setAttribute('position',new T.InterleavedBufferAttribute(this.attr,3,0));
    this.geo.setAttribute('dye',new T.InterleavedBufferAttribute(this.attr,4,3));
    this.mesh=new T.Mesh(this.geo,new T.ShaderMaterial({
      depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:`attribute vec4 dye; varying vec4 v;void main(){v=dye;gl_Position=vec4(position.x/960.-1.,1.-position.y/540.,0.,1.);}`,
      fragmentShader:`varying vec4 v;void main(){gl_FragColor=v;}`,
    }));
    this.mesh.renderOrder=500;this.mesh.frustumCulled=false;
  }
  color(hex:number,a=1,g=1){this.col.set(hex).multiplyScalar(g);this.opacity=a;}
  dot(x:number,y:number){
    const d=this.data;
    d[this.cursor++]=x;d[this.cursor++]=y;d[this.cursor++]=0;
    d[this.cursor++]=this.col.r;d[this.cursor++]=this.col.g;d[this.cursor++]=this.col.b;d[this.cursor++]=this.opacity;
  }
  splinter(x:number,y:number,a:number,len:number,w:number){
    const dx=cos(a),dy=sin(a);
    this.dot(x+dx*len,y+dy*len);this.dot(x-w*dy,y+w*dx);this.dot(x+w*dy-dx*len*.13,y-w*dx-dy*len*.13);
  }
  mark(n:number,w:number,stroke:(v:number)=>Point,seed=0){
    let A=0,B=0,C=0,D=0;
    let [x,y]=stroke(0);
    for(let k=0;k<=n;k++){
      const v=k/n,[X,Y]=stroke((k+1)/n),dx=X-x,dy=Y-y;
      const l=w*(.84+.26*pr(seed+3*k))*Math.pow(Math.max(0,sin(PI*v)),.76)/Math.max(.001,Math.hypot(dx,dy));
      const a=x-dy*l,b=y+dx*l,c=x+dy*l,d=y-dx*l;
      if(k){
        this.dot(A,B);this.dot(C,D);this.dot(a,b);
        this.dot(a,b);this.dot(c,d);this.dot(C,D);
      }
      A=a;B=b;C=c;D=d;x=X;y=Y;
    }
  }
  ring(x:number,y:number,R:number,a:number,span:number,w:number,tilt:number,squish:number,seed:number){
    const c=cos(tilt),d=sin(tilt);
    this.mark(54,w,v=>{
      const b=a+span*v, r=R*(1+.077*sin(b*2+seed)+.008*sin(15*b+seed)+.12*(v-.5));
      return [x+r*(c*cos(b)-d*sin(b)*squish),y+r*(d*cos(b)+c*sin(b)*squish)];
    },seed);
  }
  impact(k:number,x:number,y:number){
    const base=k===1?0xffffff:0;
    this.color(base);
    this.dot(0,0);this.dot(3840,0);this.dot(0,2160);
    this.color(0xffffff-base);
    for(let i=0;i<210;i++){
      const a=pr(5*i+k*3)*tau,r=244+pr(i*11)*760;
      this.splinter(x+r*cos(a),y+r*sin(a),PI+a,(.26+pr(i+41)*.75)*r,pr(i+8)**4*110+1);
    }
    for(let j=0;j<22;j++){
      const a=pr(j+317)*tau;
      this.ring(x,y,170+215*pr(j+45)+k*94,a,.6+2*pr(j+89),5+45*pr(j+76)**4,k*.53,.44+.22*k,j);
    }
    this.splinter(x,y,k*.13-.64,2000,94);
    this.splinter(x,y,k*.13-.64+PI,2000,78);
    this.splinter(x,y,k*.31+1.1,2100,55);
    this.splinter(x,y,k*.31+1.1+PI,2100,38);
    this.color(base);
    this.mark(34,36,v=>[-300+v*2800,y+120*sin(v*11+k)+(v-.5)*370],k);
    this.ring(x,y,126,-3,tau,85,k,1,52);
  }
  draw(t:number,j:number,hand:T.Vector3,eye:T.Vector3){
    this.cursor=0;
    const f=frame(t),q=Math.floor((f+.01)/5),u=q/12;
    const X=(1+hand.x)*960,Y=(1-hand.y)*540;
    const gust=j>=4&&j<=7;
    const strength=j===4?.98:j===5?.68:j===6?.99:j===7?.62:0;
    if(j===8)this.impact(f-864,1120,485);
    if(gust){
      for(let i=0;i<216;i++){
        const r=pr(4*i+q*2),a=tau*pr(2*i+77),d=510+620*r;
        this.color(i%4?black:white,.18+.44*pr(i+81),1.86);
        if(j===4||j===5){
          const x=pr(78*i+q)*2420-250;
          const y=pr(i*34)*1310-105;
          if(abs(y-540)<290&&i%7!==0)continue;
          this.splinter(x,y,PI+.08*sin(u*5),190+754*r,1+2.3*pr(i+2));
        }else{
          this.splinter(1030+cos(a)*d*1.6,519+sin(a)*d,a+PI,140+r**3*720,.85+pr(i)*6);
        }
      }
    }
    if(j===2||j===7){
      const k=j===2?s(5.18,6.2,t):s(13.6,14.21,t);
      const x=960*(1+eye.x)+25,y=540*(1-eye.y)+12;
      this.color(0xff9b35,k*.41,2.4);
      this.splinter(x,y,-.12,1054,6);
      this.splinter(x,y,PI-.12,898,4);
      for(let b=0;b<5;b++){
        this.color(0xffc148,.84*k,2.2);
        this.ring(x,y,(j===2?41:14)*(1+.21*b),u*9+b*2,.97,3.1,-.2,.83,b);
      }
    }
    if(gust||j===9){
      const k=j===6?s(12,12.5,t):j===9?1-s(15,16.67,t):strength;
      const a=j===6?u*8:-.47+sin(u*5)*.31;
      if(j!==7)for(let z=0;z<(j===9?3:2);z++){
        const R=(j===9?430+(u-14.45)*485:395)+z*101;
        const cx=j===9?X:j===6?793:741;
        const cy=j===9?Y:554;
        const tilt=j===9?.41+z*.23:a-.12;
        const squash=j===6?.61:j===9?.68+.06*z:.37;
        const start=j===9?u*3.6+z*2:j===6?u*7+z*2:1.74+.45*cos(u*5+z);
        const span=j===9?2.34:2.85;
        for(let pass=0;pass<3;pass++){
          this.color([indigo,blue,white][pass],[.69,.91,.99][pass]*k,[1.15,1.36,2.27][pass]);
          this.ring(cx,cy,R+pass*3,start+.04*pass,span-.08*pass,[33,26,14][pass]*k,tilt,squash,z+q);
        }
        for(let b=0;b<10;b++){
          this.color(b%2===0?blue:white,.82*k,1.85);
          this.ring(cx,cy,R+pr(q+b+3)*183-92,start+pr(b)*2.4,.17+.8*pr(b+23),1+5*pr(b+4),tilt,squash,b+237);
        }
      }
      if(j===5||j===6||j===9){
        const r=j===9?197+450*(u-14.45):82+33*sin(t*15);
        for(let i=0;i<27;i++){
          this.color(i%2===0?white:blue,.82*k,2.2);
          this.ring(X,Y,r*(.34+1.1*pr(i+31)),i+u*13,.46+pr(i+72),1.6+pr(i)*7,i,.78,i);
        }
      }
    }
    if(j===9){
      const dt=t-14.45;
      for(let i=0;i<186;i++){
        const a=pr(i+36)*tau,v=pr(i+67),D=(1-exp(-dt*2.5))*(260+v*1170);
        const x=1120+D*(cos(a)+.24),y=470+D*sin(a)+147*dt*dt;
        if(x>577&&x<1020&&y>295&&y<637&&i%7!==0) continue;
        this.color(i%6===0?red:black,1-s(1.26,2.03,dt));
        this.splinter(x,y,a+u*(pr(i)*2-1),18+pr(i+3)**3*113,2+21*pr(i+22));
        this.color(i%6?0xff8a3f:white,1-s(1.2,2,dt),2.53);
        this.splinter(x+7,y,a+u*(pr(i)*2-1),32+pr(i+3)**3*132,1.88);
      }
    }
    if(j!==8&&j!==2&&j!==11){
      for(let i=0;i<(gust?116:63);i++){
        const n=pr(i*3+52);
        const x=(((pr(i+12)*2311-t*(53+n*515)*(gust?4:1))%2311)+2311)%2311-168;
        const y=pr(4*i+41)*1310-108+57*sin(i+t*3);
        if(abs(x-930)<353&&abs(y-458)<217&&n>.55)continue;
        const a=sin(4*t+i)*1.62;
        this.color(i%2===0?red:0xff962d,.94,1.19);
        this.splinter(x,y,a,(3+n**5*31),1+9*n**4);
        this.color(0xffde9a,.82,1.5);
        this.splinter(x+2,y-2,a,2+n**5*23,1.45*n);
      }
      if(j===10) for(let j=0;j<68;j++) {
        const k=sat((t-16.72)/2.3);
        const x=1260+k*(pr(j*5)*1410-705),y=326+k*(pr(j*17)*870-533);
        const r=3+15*pr(j*43);
        this.color(black,.87);
        for(const side of [-1,1]){
          this.mark(8,r*.135,v=>[x+side*v*r*1.5,y-v*r*sin(u*8+j)-r*.44*sin(PI*v)]);
        }
      }
    }
    if(this.cursor>this.data.length)throw Error('Ink batch exhausted');
    this.attr.clearUpdateRanges();this.attr.addUpdateRange(0,this.cursor);this.attr.needsUpdate=true;
    this.geo.setDrawRange(0,this.cursor/7);this.mesh.visible=!!this.cursor;
  }
}
