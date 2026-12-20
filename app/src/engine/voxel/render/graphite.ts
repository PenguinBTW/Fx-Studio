// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import type { V3 } from '../core/math';

/** A world-space pencil stroke with varying pressure. Reveal and the
 * optional fold off the desktop are evaluated entirely in the vertex shader. */
export class Graphite {
  private pos:number[]=[];
  private end:number[]=[];
  private brush:number[]=[];
  private ink:number[]=[];
  private uv:number[]=[];
  private indices:number[]=[];
  private colour=new T.Color();
  clock={value:0};
  stroke(points:V3[],at:number,duration:number,width:number,colour:number,hinge=0) {
    const count=points.length-1, step=duration/count;
    this.colour.setHex(colour);
    for(let i=0;i<count;i++) {
      const a=points[i],b=points[i+1],idx=this.pos.length/3;
      for(let j=0;j<4;j++){
        this.pos.push(...a);this.end.push(...b);this.ink.push(...this.colour.toArray());
        this.uv.push(j>>1,j%2*2-1);
        this.brush.push(at+i*step,step,width*(1+.16*Math.sin(idx*4.172)),hinge);
      }
      this.indices.push(idx,idx+1,idx+2,idx+2,idx+1,idx+3);
    }
  }
  build(){
    const g=new T.BufferGeometry();
    for(const [name,array,size] of [['position',this.pos,3],['tip',this.end,3],['ink',this.ink,3],
      ['brush',this.brush,4],['corner',this.uv,2]] as const)
      g.setAttribute(name,new T.Float32BufferAttribute(array,size));
    g.setIndex(this.indices);
    const m=new T.ShaderMaterial({uniforms:{clock:this.clock},side:T.DoubleSide,
      vertexShader:`attribute vec3 tip,ink; attribute vec4 brush; attribute vec2 corner;
        varying vec3 graphite;varying float side;uniform float clock;
        vec3 fold(vec3 p){
          float a=brush.w*(1.-smoothstep(0.,.48,clock));
          return vec3(p.x,p.y*cos(a),p.z+p.y*sin(a));
        }
        void main(){
          float k=clamp((clock-brush.x)/max(.00001,brush.y),0.,1.);
          vec3 a=fold(position),b=fold(tip);
          vec3 p=mix(a,b,corner.x*k);
          vec3 dir=normalize(b-a+vec3(.000003));
          vec3 across=normalize(cross(cameraPosition-p,dir)+vec3(.000003));
          float pressure=brush.z*(.82+.23*sin(22.*p.x+9.*p.y+p.z*3.));
          p+=(across*corner.y+dir*(corner.x-.5)*.95)*pressure;
          graphite=ink;side=corner.y;
          gl_Position=k<=0.?vec4(3.,3.,3.,1.):projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`varying vec3 graphite;varying float side;
        void main(){
          float tooth=fract(sin(dot(floor(gl_FragCoord.xy),vec2(13.49,7.12)))*943.62);
          if(abs(side)>.84+tooth*.16)discard;
          gl_FragColor=vec4(graphite*(.85+.32*tooth)+vec3(.034*tooth),1.);
        }`});
    const strokes=new T.Mesh(g,m);strokes.frustumCulled=false;
    return strokes;
  }
}
