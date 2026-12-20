// Voxel QA CLI (headless, pure): runs the mc-voxel-animation First 3 Checks at every frame on a scene's QA spec —
// character clipping + foot support, camera clipping, lyric in-frame / hidden (16:9 and optionally 9:16).
// The spec module exports qaSpec(): { from, to, cam, chars, words, solid, stats? } built from the scene's pure world.
// usage: bun scripts/voxqa.ts --spec src/scenes/<project>/qa.ts [--fps 30] [--from a --to b] [--vertical] [--only camera,char,words]
import { checkCamera, checkChars, checkWords, checkSmooth, summarize, type Fail } from '../src/engine/voxel/core/qa';

const argv = process.argv.slice(2), opt = (k: string, d?: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1]! : d; };
const specPath = opt('spec'); if (!specPath) { console.error('need --spec <module>'); process.exit(2); }
const mod = await import(`../${specPath}`);
const spec = mod.qaSpec();
const fps = +(opt('fps', '30')!), from = +(opt('from', String(spec.from))!), to = +(opt('to', String(spec.to))!);
const only = (opt('only', 'camera,char,words,smooth')!).split(',');
const times: number[] = []; for (let t = from; t <= to + 1e-9; t += 1 / fps) times.push(+t.toFixed(4));
if (spec.stats) console.log('world:', JSON.stringify(spec.stats));
const fails: Fail[] = [];
const t0 = performance.now();
if (only.includes('camera')) fails.push(...checkCamera(times, spec.cam, spec.solid));
if (only.includes('char')) fails.push(...checkChars(times, spec.chars, spec.solid));
if (only.includes('smooth')) fails.push(...checkSmooth(from, to, spec.cam, spec.cuts ?? []));
if (only.includes('words')) { fails.push(...checkWords(times, spec.words, spec.cam, spec.solid, 16 / 9)); if (argv.includes('--vertical')) fails.push(...checkWords(times, spec.words, spec.cam, spec.solid, 9 / 16).map((f) => ({ ...f, what: f.what + ' (9:16)' }))); }
const lines = summarize(fails, 1 / fps);
console.log(lines.length ? lines.join('\n') : 'VOXEL QA: ALL CLEAR');
const by = new Map<string, number>(); for (const f of fails) by.set(f.kind, (by.get(f.kind) ?? 0) + 1);
console.log(`\n${times.length} frames @${fps} fps, ${((performance.now() - t0) / 1000).toFixed(1)} s; failing frames by kind: ${[...by].map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}`);
process.exit(fails.length ? 1 : 0);
