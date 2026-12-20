// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// losermc text QA: renders frames (1 sample) and reads window.__lmcText from the Stage scenes: per visible lyric word,
// fraction inside the frame and fraction hidden behind solid voxels. Prints every failure.
// usage: bun scripts/lmc_textqa.ts --from 18.3 --to 145.5 --step 0.25 [--url http://localhost:5391] [--vertical]
import { chromium } from 'playwright-core';
const argv = process.argv.slice(2), opt = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1]! : d; };
const url = opt('url', 'http://localhost:5391'), from = +opt('from', '18.3'), to = +opt('to', '145.5'), step = +opt('step', '0.25');
const size = argv.includes('--vertical') ? '&size=1080x1920' : '';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }).catch(() => chromium.launch());
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(`${url}/?export=1&project=losermc${size}`);
await page.waitForFunction(() => (window as any).__motion?.ready || (window as any).__motion?.error, null, { timeout: 180000 });
await page.evaluate(() => { (window as any).__lmcQA = 1; });
const fails: string[] = [];
for (let t = from; t <= to + 1e-6; t += step) {
  await page.evaluate((tt) => (window as any).__motion.still(tt, 1, 0), t);
  const r: any = await page.evaluate(() => (window as any).__lmcText);
  if (!r || Math.abs(r.t - t) > 0.01) continue;
  for (const w of r.words) if (w.inFrame < 0.95 || w.occluded > 0.1) fails.push(`${t.toFixed(2)}  L${w.line}.${w.idx} "${w.text}"  inFrame ${(w.inFrame * 100).toFixed(0)}%  hidden ${(w.occluded * 100).toFixed(0)}%`);
}
console.log(fails.length ? fails.join('\n') : 'TEXT QA: ALL CLEAR');
console.log(`failures: ${fails.length}`);
await browser.close();
