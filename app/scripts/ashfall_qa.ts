// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// ashfall camera QA: steps the film (1 sample per frame) and reads window.__ashCam from AshStage: the camera pose and
// any solid voxel grid the camera sits inside. Prints every clipping run, and every single-frame camera jump (a cut or
// a pop) so the list can be compared with the intended cuts.
// usage: bun scripts/ashfall_qa.ts [--from 0 --to 212.6 --fps 30] [--url http://localhost:5173] [--vertical]
import { chromium } from 'playwright-core';
const argv = process.argv.slice(2), opt = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1]! : d; };
const url = opt('url', 'http://localhost:5173'), from = +opt('from', '0'), to = +opt('to', '212.6'), fps = +opt('fps', '30');
const size = argv.includes('--vertical') ? '&size=1080x1920' : '&size=640x360';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=vulkan', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }).catch(() => chromium.launch());
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(`${url}/?export=1&project=ashfall${size}`);
await page.waitForFunction(() => (window as any).__motion?.ready || (window as any).__motion?.error, null, { timeout: 900000 });
await page.evaluate(() => { (window as any).__ashQA = 1; });
console.error('loaded');
type S = { t: number; p: number[]; l: number[]; fov: number; hit: string | null };
const rows: S[] = [];
for (let t = from; t <= to + 1e-6; t += 1 / fps) {
  await page.evaluate((tt) => (window as any).__motion.still(tt, 1, 0), t);
  const r: S | null = await page.evaluate(() => (window as any).__ashCam);
  if (r && Math.abs(r.t - t) < 0.02) rows.push({ ...r, t });
  if (rows.length % 150 === 1) console.error(`t=${t.toFixed(1)}`);
}
await browser.close();
const clips: string[] = []; let run: { a: number; b: number; hit: string } | null = null;
for (const r of rows) {
  if (r.hit) { if (run && r.t - run.b < 1.5 / fps) run.b = r.t; else { if (run) clips.push(`${run.a.toFixed(2)}-${run.b.toFixed(2)}  ${run.hit}`); run = { a: r.t, b: r.t, hit: r.hit }; } }
}
if (run) clips.push(`${run.a.toFixed(2)}-${run.b.toFixed(2)}  ${run.hit}`);
const dir = (r: S) => { const d = [r.l[0]! - r.p[0]!, r.l[1]! - r.p[1]!, r.l[2]! - r.p[2]!], n = Math.hypot(...d) || 1; return d.map((v) => v / n); };
const step = (a: S, b: S) => { const A = dir(a), B = dir(b); return { ang: Math.acos(Math.max(-1, Math.min(1, A[0]! * B[0]! + A[1]! * B[1]! + A[2]! * B[2]!))) * 180 / Math.PI, mv: Math.hypot(b.p[0]! - a.p[0]!, b.p[1]! - a.p[1]!, b.p[2]! - a.p[2]!) }; };
const jumps: string[] = [];
for (let i = 2; i < rows.length - 1; i++) {
  const s = step(rows[i - 1]!, rows[i]!), a = step(rows[i - 2]!, rows[i - 1]!), b = step(rows[i]!, rows[i + 1]!);
  if ((s.ang > 4 && s.ang > 4 * Math.max(a.ang, b.ang, 0.2)) || (s.mv > 1.5 && s.mv > 4 * Math.max(a.mv, b.mv, 0.05))) jumps.push(`${rows[i]!.t.toFixed(2)}  turn ${s.ang.toFixed(1)} deg  move ${s.mv.toFixed(1)}`);
}
const NL = String.fromCharCode(10);
console.log(`frames: ${rows.length}`);
console.log(clips.length ? `CAMERA INSIDE SOLID (${clips.length}):` + NL + clips.join(NL) : 'CAMERA CLIP: ALL CLEAR');
console.log(`CUTS / JUMPS (${jumps.length}):` + NL + jumps.join(NL));
