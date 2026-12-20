// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as T from 'three';
import { Grid } from '../../../engine/voxel/core/grid';
import { easeOutBack, smooth } from '../../../engine/voxel/core/math';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { loadFont, voxelText, type Font } from '../../icefairy/lib/vfont';
import { Text3D } from '../../icefairy/lib/text3d';
import { B } from '../sets/tiles';
import { rows, anchor } from '../score';

export function marquee(stage:VoxelStage,word:string,font:Font,lit:boolean) {
  const {cells,width}=voxelText(font,word,22,{bold:.32,letterSpacing:.034});
  const g=new Grid('enamel letters'), group=new T.Group();
  for (const [x,y] of cells) g.box(x-1,y-1,0,x+1,y+1,1,B.night);
  for (const [x,y] of cells) {
    g.set(x,y,2,lit?B.trim:B.aqua);
    g.set(x,y,3,lit && y<5 ? B.hot : B.paper);
  }
  const obj=stage.addGrid(g,{parent:group,constLight:[15,0],castShadow:false});
  obj.position.set(-width/2,-8,-2);
  group.scale.setScalar(1/22);
  return {group,width:width/22};
}

export async function lettering(stage:VoxelStage,room:T.Group,city:T.Group) {
  const [round,serif,brush,show]=await Promise.all(['ARLRDBD.TTF','georgiab.ttf','SCRIPTBL.TTF','COOPBL.TTF'].map(n=>loadFont(`mcpack/fonts/${n}`)));
  const glint={value:0};
  const update:((t:number)=>void)[]=[];
  for (const [i,row] of rows.entries()) {
    const root=new T.Group(), art=new T.Group();
    (i>=4?city:room).add(root);root.add(art);
    const line=row.words.map(([w,start])=>{
      const voxel=i===2 || i===4;
      const type=voxel?marquee(stage,w,round,i===4):new Text3D(w,{
        size:1,font:i===3?brush:i===5?show:i===1?serif:round,
        mat:i===3||i===0?'gold':i===5?'lav':'cream',depth:i===3?.17:.085,
        emissive:i===3?1.02:i===0?.81:.72,bevel:i===3?.009:.0095,steps:10,ls:i===5?.029:i===3?.01:0,
      });
      const obj=new T.Group();
      obj.add(type.group);art.add(obj);
      if(type instanceof Text3D){
        if(i===3 || i===5){
          const color=i===3?0xffca45:0xfff6e9;
          const enamel=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:i===3?1.53:1.18,
            metalness:.28,roughness:.34});
          if(i===3){
            enamel.onBeforeCompile=shader=>{
              shader.uniforms.glint=glint;
              shader.vertexShader='varying vec3 foil;\n'+shader.vertexShader.replace('#include <begin_vertex>',
                '#include <begin_vertex>\nfoil=(modelMatrix*vec4(position,1.)).xyz;');
              shader.fragmentShader='varying vec3 foil; uniform float glint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
                float v=smoothstep(2.26,2.57,foil.y);
                float stripe=exp(-abs(foil.x-.4*(foil.y-2.47)-glint)*33.);
                outgoingLight=mix(vec3(1.25,.26,.014),vec3(2.19,1.42,.38),v)+
                   stripe*vec3(3.7,2.42,1.6)+.16*outgoingLight;
                #include <opaque_fragment>`);
            };
          }
          for(const {mesh} of type.glyphs) mesh.material=enamel;
        }
        const bbox=new T.Box3().setFromObject(type.group);
        type.group.position.y=i===5 ? 0 : -bbox.min.y-(/[gy]/i.test(w)?.19:0)-.33;
        if (i>=3) {
          const back=type.group.clone();
          back.position.z-=.086;back.position.y-=i===3?.041:.053;
          const m=new T.MeshLambertMaterial({color:i===3?0xae3216:0x35142d,emissive:i===3?0x7e240b:0x20103a});
          back.traverse(o=>{if(o instanceof T.Mesh) o.material=m;});
          obj.add(back);
          if(i===5) {
            for(const {mesh} of type.glyphs){
              const outline=mesh.clone();
              outline.material=m;
              outline.position.z-=.077;
              outline.scale.set(1.205,1.173,1.27);
              back.add(outline);
            }
          }
        }
      }
      return {start,obj,width:type.width};
    });
    const gap=i===4||i===2?.45:i===5?.42:.33;
    let x=0;
    for(const word of line) {
      word.obj.position.x=x+word.width*.5;
      x+=word.width+gap;
    }
    art.position.x=-(x-gap)/2;
    art.updateMatrixWorld(true);
    const bb=new T.Box3().setFromObject(art);
    art.position.y=-(bb.max.y+bb.min.y)/2;
    if(i===2 || i===4) {
      art.position.y=0;
      root.scale.set(row.w/(x-gap),row.h/.82,row.h*1.5);
    } else root.scale.set(row.w/(bb.max.x-bb.min.x),row.h/(bb.max.y-bb.min.y),row.h);
    update.push(t=>{
      root.visible=t>line[0].start-.05 && t<row.out+.22;
      if(!root.visible)return;
      root.position.set(...anchor(i,t));
      if(i===3) {
        glint.value=-1.31+2.01*smooth(9.38,10.28,t);
        root.rotation.z=.047+.012*Math.sin(t*3);
      }
      for (const [j,word] of line.entries()) {
        const dt=t-word.start+.043, u=smooth(0,.173,dt), out=smooth(row.out+.018*j,row.out+.153+.018*j,t);
        const k=easeOutBack(dt/(i===3?.238:.171),1.24);
        word.obj.visible=dt>0 && out<1;
        word.obj.scale.setScalar(Math.max(.0001,k*(1-out)));
        word.obj.position.y=(i<2?-.12:-.39)*(1-u)+out*(i<2?-.6:1.6);
        word.obj.rotation.x=(1-u)*(i<2?1.32:-.54)-out*.72;
      }
    });
  }
  return (t:number)=>{for(const f of update)f(t);};
}
