import { resolve } from 'node:path';

const out = resolve(import.meta.dir, '../../../../../out/child_lock_short');
const file = Bun.file(resolve(out, 'Viopls_Child_Lock_Short_1080x1920_60fps.mp4'));
if (!await file.exists()) throw new Error('Render the delivery before opening playback.');

const page = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Viopls | Your Body Has a Permanent Child Lock</title>
<style>
body{background:radial-gradient(ellipse at 50% 33%,#15302b,#060909 74%);margin:0;display:grid;place-items:center;height:100dvh}
video{width:min(100vw,56.25dvh);height:min(100dvh,177.77778vw);box-shadow:0 0 85px #000b}
</style></head><body>
<video src="/short.mp4" aria-label="Your Body Has a Permanent Child Lock, narrated by Viopls" controls playsinline loop preload="auto"></video>
</body></html>`;

const server = Bun.serve({
  hostname: '127.0.0.1', port: 8794,
  fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === '/') return new Response(page, { headers: { 'Content-Type':'text/html; charset=utf-8' } });
    if (path !== '/short.mp4') return new Response(null, { status:404 });
    const headers = new Headers({ 'Content-Type':'video/mp4', 'Accept-Ranges':'bytes', 'Cache-Control':'no-store' });
    const range = req.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/);
    const start = range ? Number(range[1]) : 0;
    const end = range?.[2] ? Math.min(Number(range[2]),file.size-1) : file.size-1;
    if (end < start) return new Response(null,{ status:416, headers:{ 'Content-Range':`bytes */${file.size}` } });
    headers.set('Content-Length',String(end-start+1));
    if (range) headers.set('Content-Range',`bytes ${start}-${end}/${file.size}`);
    return new Response(req.method === 'HEAD' ? null : file.slice(start,end+1),{status:range?206:200,headers});
  }
});
console.log(`Review: ${server.url}`);
