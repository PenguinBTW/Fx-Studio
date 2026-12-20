// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import { chromium } from 'playwright-core';

// Measure the actual ink in the render pass that carries it (including the
// mirror), not the projected bounding rectangle of a possibly hidden word.
const short=process.argv[2]==='short';
const project=process.env.MORNING_PROJECT??(short?'deathbed_short':'deathbed');
const base=process.argv[3]??'http://localhost:5394';
const size=short?'360x640':'640x360';
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=vulkan','--enable-gpu-rasterization','--ignore-gpu-blocklist']});
try {
  const page=await browser.newPage();
  await page.goto(`${base}/?export=1&project=${project}&size=${size}`);
  await page.waitForFunction(()=> (window as any).__motion?.ready,null,{timeout:120000});
  const result=await page.evaluate(async ({start,end})=>{
    const p=(window as any).__motion;
    if(p.errors?.length)throw Error(JSON.stringify(p.errors));
    const engine=p.engine,r=engine.renderer,gl=r.getContext();
    const shot=engine.loaded.get(p.timeline[0].id).scene;
    const group=shot.words,draw=r.render.bind(r),mask=new shot.S.constructor();
    const lines=engine.lyrics.lines;
    const pixels=new Float32Array(p.width*p.height*4);
    const materials=new Map();
    const failures:{frame:number;line:number;word:number;hidden:number}[]=[];
    let index=0,frames=0,measured=0,mirror=0,worst=0;
    r.render=(world:any,cam:any)=>{
      if(group.parent!==world||!group.visible)return draw(world,cam);
      const line=group.children.find((l:any)=>l.visible);
      if(!line)return draw(world,cam);
      const bodies=line.children.filter((b:any)=>b.visible&&b.scale.x>.15);
      if(!bodies.length)return draw(world,cam);
      // In this isolated browser only, retain scenery depth, then lay down
      // green IDs without depth and overwrite visible fragments with red.
      group.visible=false;
      try {draw(world,cam);} finally {group.visible=true;}
      const target=r.getRenderTarget(),{width,height}=target;
      if(!target.depthBuffer||width*height>pixels.length/4)throw Error(`Unexpected target ${width}x${height}`);
      group.updateWorldMatrix(true,true);
      mask.clear();
      for(const [i,b] of bodies.entries()){
        const face=b.children[1],m=face.clone(false);
        if(!materials.has(i)){
          const ink=face.material.clone();
          ink.color.setRGB(0,0,0);ink.emissiveIntensity=1;ink.depthWrite=false;ink.fog=false;
          materials.set(i,ink);
        }
        m.material=materials.get(i);m.castShadow=false;
        m.matrixAutoUpdate=false;m.matrix.copy(face.matrixWorld);
        mask.add(m);
      }
      const clear=r.autoClear;
      try {
        r.autoClear=false;r.setClearColor(0,1);r.clear(true,false,false);
        for(const test of [false,true]){
          mask.children.forEach((m:any,i:number)=>{
            m.material.depthTest=test;
            m.material.emissive.setRGB(test?i+1:0,i+1,0);
          });
          draw(mask,cam);
        }
        gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,pixels);
        if(gl.getError()!==gl.NO_ERROR)throw Error('Cannot read word masks');
      } finally {r.autoClear=clear;}
      const total=new Uint32Array(bodies.length+1),visible=total.slice();
      for(let j=0;j<width*height*4;j+=4){
        total[pixels[j+1]]++;visible[pixels[j]]++;
      }
      frames++;
      if(cam!==shot.cam)mirror++;
      for(let i=1;i<total.length;i++){
        if(!total[i])throw Error(`Missing word mask at frame ${index}`);
        const hidden=1-visible[i]/total[i];
        worst=Math.max(hidden,worst);measured++;
        if(hidden>.1)failures.push({frame:index,line:group.children.indexOf(line),word:i-1,hidden});
      }
    };
    for(index=start;index<Math.round(Math.min(p.duration,end)*60);index++){
      const t=index/60;
      if(lines.some((l:any)=>t>=l.start-.05&&t<l.end))await p.still(t,1,0);
    }
    return {frames,measured,mirror,worst,failures};
  },{start:Math.round(Number(process.argv[4]??0)*60),end:Number(process.argv[5]??134)});
  console.log(project,{...result,failures:result.failures.length},result.failures.slice(0,6));
  if(!result.measured||result.failures.length)process.exitCode=1;
} finally {
  await browser.close();
}
