// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import {loadFont,textPolys,glyphShapes,type Font} from '../icefairy/lib/vfont';
import type {SceneCtx} from '../../engine/scene';
import {easeOutBack} from '../../engine/voxel/core/math';
import {Forge,group,cos,sin,PI,min,s,beat} from './stage';

const faces=['/fonts/ArchivoItalic-w750-800.ttf','/fonts/Archivo-w750-900.ttf',
  '/mcpack/fonts/COOPBL.TTF','/mcpack/fonts/SHOWG.TTF','/mcpack/fonts/timesbd.ttf',
  '/mcpack/fonts/BAUHS93.TTF','/mcpack/fonts/FORTE.TTF'];
const ivory=0xfff5ce,caramel=0xffae21,ice=0x72fbff,ink=0x131332,berry=0x81142c;
// Typeface, face paint, pressed edge, altitude (frame-up), tilt, max width,
// mount: 0 cut-outs, 1 racing wing, 2 illuminated chassis, 3 fabric.
const styles:Record<string,number[]>={
  boot:[0,ivory,berry,.32,.047,.392,1],green:[1,ivory,0x103e4a,.312,-.04,.528,1],
  gilt:[3,0xffd028,0x8a340a,.323,.085,.308,0],bolt:[0,ivory,berry,.33,-.034,.411,1],
  pulse:[5,caramel,berry,-.32,.012,.46,2],jaw:[1,ivory,ink,.342,.048,.478,0],
  world:[2,ice,ink,-.307,-.044,.43,0],marble:[4,ivory,berry,.31,0,.346,3],
  regal:[4,caramel,ink,-.324,-.033,.37,0],flag:[2,ivory,berry,-.297,.015,.405,3],
  cheer:[0,caramel,ink,.294,.047,.43,0],dance:[5,ice,ink,.324,-.044,.46,2],
  city:[1,ivory,ink,-.315,-.058,.325,2],fall:[0,ivory,berry,-.31,-.052,.325,1],
  got:[3,ivory,ink,.302,.05,.38,2],step:[1,ivory,berry,-.302,.042,.45,1],
  time:[2,ivory,berry,.31,.027,.44,3],night:[5,caramel,ink,-.301,-.03,.457,2],
  rise:[3,ivory,berry,.324,.05,.341,0],brass:[1,0xffd14a,berry,-.31,-.045,.46,1],
  clock:[0,ice,ink,.318,.083,.358,0],electric:[1,ice,ink,.325,-.037,.474,2],
  shout:[3,caramel,ink,.311,-.027,.4,0],stop:[0,ivory,ink,-.304,.059,.435,1],
  edge:[1,ivory,ink,-.292,.023,.422,2],blast:[3,caramel,ink,.293,.05,.515,0],
};

function cast(font:Font,text:string,fill:number,edge:number){
  const glyphs=textPolys(font,text,1,{steps:5,letterSpacing:.028});
  const shapes:T.Shape[]=[];
  for(const g of glyphs.glyphs)for(const face of glyphShapes(g.contours)){
    const points=(a:number[][])=>a.map(([x,y])=>new T.Vector2(x-glyphs.width/2,y-.35));
    const shape=new T.Shape(points(face.outer));
    for(const hole of face.holes)shape.holes.push(new T.Path(points(hole)));
    shapes.push(shape);
  }
  const body=new T.Group();
  for(const [thick,z,c] of [[.037,-.162,edge],[.005,.022,fill]]){
    const geo=new T.ExtrudeGeometry(shapes,{depth:thick>.01?.154:.051,bevelThickness:thick,
      bevelSize:thick,bevelSegments:2,curveSegments:4});
    const mat=new T.MeshPhongMaterial({color:c,specular:0x594435,shininess:21,
      emissive:c,emissiveIntensity:thick>.01?.1:.73,fog:false});
    geo.computeBoundingBox();
    const mesh=new T.Mesh(geo,mat);mesh.position.z=z;body.add(mesh);
  }
  return {body,width:glyphs.width};
}

export async function lettering(ctx:Pick<SceneCtx,'lyrics'|'start'|'end'>,f:Forge,read=loadFont,
  onCast?:(word:SceneCtx['lyrics']['words'][number],face:T.Mesh)=>void){
  const list=ctx.lyrics.lines.filter(a=>a.start>=ctx.start&&a.start<ctx.end);
  const fonts=await Promise.all(faces.map(read));
  const lines=list.map(line=>{
    const kind=(line as typeof line&{kind:string}).kind;
    const [idx,c,side,h,bend,maxWidth,style]=styles[kind];
    const plate=group(f.root);
    const tokens=line.words.map((word,i)=>{
      const {body,width}=cast(fonts[idx],word.w.replaceAll('\u2019',"'"),i===line.words.length-1&&style===0&&c===ivory?caramel:c,side);
      const holder=group(plate);holder.add(body);
      onCast?.(word,body.children[1] as T.Mesh);
      return {body,width,word,holder};
    });
    const gap=idx===0?.38:.31;
    const w=tokens.reduce((a,b)=>a+b.width,0)+gap*(tokens.length-1);
    let left=-w*.5;
    tokens.forEach(a=>{a.holder.position.x=left+a.width*.5;left+=a.width+gap;});
    if(style){
      const size=w+.52;
      const slab=group(plate,0,0,-.233);
      f.brick(slab,side,[0,0,0],[size,1.047,.123]);
      for(const j of [-1,1]){
        if(style===1){
          const fin=group(slab,j*size*.5);
          for(let i=0;i<3;i++)
            f.brick(fin,i===1?c:side,[j*(.36-i*.104),.369-.299*i,0],[.84-i*.21,.164,.116],.81);
        }else if(style===2){
          f.brick(slab,caramel,[0,j*.501,.046],[size,.048,.148],2.12);
          for(let i=0;i<4;i++)f.brick(slab,c,[j*(size*.5+.12+i*.159),0,0],[.11,1-i*.214,.096],1.68);
        }else{
          f.brick(slab,0xc08328,[size*j*.5,0,0],[.095,1.49,.14]);
          f.brick(slab,0xefa71c,[0,j*.49,.068],[size,.033,.06],1.16);
          for(let i=0;i<6;i++)f.brick(slab,side,[j*(size*.5+.14+i*.136),.043*i,-.12],[.14,.931-.095*i,.052]);
        }
      }
    }
    return {kind,line,tokens,plate,w,h,bend,maxWidth,style};
  });
  const box=new T.Box3(),p=new T.Vector3(),vp=new T.Matrix4(),mvp=new T.Matrix4();
  return (t:number,cam:T.PerspectiveCamera,focus:number)=>{
    const bridge=(globalThis as any).__motion;
    for(const {line,plate,w,h,bend,maxWidth,tokens,style,kind} of lines){
      const start=line.start,end=line.end;
      plate.visible=t>=start-.046&&t<end+.022;
      if(!plate.visible)continue;
      const vertical=cam.aspect<1,dt=t-start;
      const u=s(start-.046,start+.091,t),v=s(end-.119,end+.022,t);
      const near=kind==='bolt'||kind==='regal'||kind==='gilt'||kind==='brass'||(vertical&&kind==='step');
      const depth=focus*((near?.31:.49)+.032*sin(dt*3.1)),height=2*depth*Math.tan(cam.fov*PI/360);
      const worldWidth=cam.aspect*height;
      const k=min(height*.175,worldWidth*(vertical?.636:maxWidth)/w);
      const size=k*(.09+.91*u)*(1-.964*v);
      const z=h*(vertical?.734:1)+.014*sin(dt*3.72);
      plate.position.set((vertical?-.038:.016*sin(3.14*dt))*worldWidth,height*z,-depth)
        .applyQuaternion(cam.quaternion).add(cam.position);
      plate.quaternion.copy(cam.quaternion);
      plate.rotateZ(bend-.039*sin(cam.rotation.z)+.011*sin(beat(t)*1.4));
      plate.rotateY(.129*cos(dt*2.11)+.135*v);
      plate.rotateX(.098*sin(dt*4.2)-.85*(1-u));
      plate.scale.setScalar(size);
      for(const {body,holder,word} of tokens){
        const a=body.visible=t>=word.start-.045;
        if(!a)continue;
        const k=easeOutBack((t-word.start+.045)/.169,.92);
        body.scale.setScalar(.015+.985*k);
        body.position.y=(k-1)*.186;
        body.rotation.x=(k-1)*.89;
        holder.position.y=style?0:.058*cos(holder.position.x*.71+dt*2.35);
        if(bridge?.probe&&bridge.recordText!==false&&k>.08){
          body.updateWorldMatrix(true,true);box.makeEmpty();vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
          for(const mesh of body.children as T.Mesh[]){
            mvp.multiplyMatrices(vp,mesh.matrixWorld);
            const g=mesh.geometry.getAttribute('position');
            for(let j=0;j<g.count;j++)box.expandByPoint(p.fromBufferAttribute(g,j).applyMatrix4(mvp));
          }
          const x=960*(1+box.min.x),y=540*(1-box.max.y),w=(box.max.x-box.min.x)*960,h=(box.max.y-box.min.y)*540;
          bridge.textProbes.push({frameIdx:bridge.currentFrameIdx,t,text:word.w,fontFamily:'Build '+kind,fontPx:h,fillStyle:'#fff',
            globalAlpha:1,layerId:'cast:'+start,bbox:[x,y,x+w,y+h],w,h,cx:x+w*.5,cy:y+h*.5,hPct:h/10.8,isStroke:false});
        }
      }
    }
  };
}
