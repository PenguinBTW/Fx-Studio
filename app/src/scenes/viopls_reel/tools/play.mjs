import {resolve} from 'node:path';
import {readdirSync} from 'node:fs';

const out=resolve(import.meta.dir,'../../../../../out/Viopls_Piano_Cuts');
const names=new Set(readdirSync(out).filter(f=>/\.(mp4|jpg|html|txt)$/.test(f)));
for(const id of readdirSync(resolve(out,'Audio'))){
  for(const file of ['Piano.wav','Voice.wav','Score.pdf','Read.md']){
    names.add(`Audio/${id}/${file}`);
  }
}
const server=Bun.serve({
  hostname:'127.0.0.1',port:8796,
  fetch(req) {
    const name=new URL(req.url).pathname.slice(1)||'index.html';
    if(!names.has(name))return new Response(null,{status:404});
    const file=Bun.file(resolve(out,name));
    if(!file.size)return new Response(null,{status:404});
    const headers=new Headers({'Content-Type':file.type,'Accept-Ranges':'bytes','Cache-Control':'no-cache'});
    const range=req.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/);
    const start=range?Number(range[1]):0,end=range?.[2]?Math.min(file.size-1,Number(range[2])):file.size-1;
    if(start>end)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${file.size}`}});
    if(range)headers.set('Content-Range',`bytes ${start}-${end}/${file.size}`);
    headers.set('Content-Length',String(end+1-start));
    return new Response(req.method==='HEAD'?null:file.slice(start,end+1),{status:range?206:200,headers});
  }
});
console.log(`Viopls review: ${server.url}`);
