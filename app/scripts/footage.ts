#!/usr/bin/env bun
// Footage compositing: edit existing video files into a plate and put f(x) Studio graphics over them.
// The graphics are rendered with alpha (ProRes 4444, premultiplied) and composited over the plate with
// FFmpeg, so renders stay deterministic (the engine never decodes video). Docs: docs/cli/footage-compositing.md
//
//   probe:  bun scripts/footage.ts probe <file>
//   plate:  bun scripts/footage.ts plate  [--project p] [--fps 30] [--size WxH] [--force]
//   stills: bun scripts/footage.ts stills --t 1.5,4,9 [--project p] [--url http://localhost:5391] [--samples 4] [--out dir] [--cols 4]
//   frames: bun scripts/footage.ts frames <file> --id <name> [--project p] [--fps 60] [--from s] [--to s] [--width 1920] [--q 3]
//           extracts a JPEG sequence + meta.json to app/public/footage/<project>/<id>/ for in-engine use (engine/footage.ts)
//   video:  bun scripts/footage.ts video  [--project p] [--from 0] [--to <plate end>] [--fps 30] [--samples 2] [--shutter 0.5]
//                                         [--url ...] [--out file.mp4] [--reuse-overlay] [--loudnorm -16] [--crf 16]
//
// project.json:
//   "footage": {
//     "clips": [ { "src": "footage/a.mp4", "in": 3.0, "out": 9.5, "at": 0, "speed": 1, "volume": 0, "fit": "cover" }, ... ],
//     "fit": "cover" | "contain" | "stretch",   "background": "black",   "fps": 30,
//     "audio": "keep" | "mute",   "gain": 0,   "duck": false,   "duckRatio": 6
//   }
// Relative paths (src, --out) follow render.ts: src is project-folder-relative (app/ and repo root as fallbacks),
// --out is repo-root-relative. Intermediates go to out/<project>/footage/.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const argv = process.argv.slice(2);
const mode = argv[0] ?? 'help';
const isVal = (v?: string) => v !== undefined && !v.startsWith('--');
const opt = (k: string, d?: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 && isVal(argv[i + 1]) ? argv[i + 1] : d; };
const flag = (k: string) => argv.includes(`--${k}`);
const APP = path.resolve(import.meta.dir, '..');
const ROOT = path.resolve(APP, '..');
const resolveOut = (p: string) => (path.isAbsolute(p) ? p : path.join(ROOT, p));
const num = (v: number) => v.toFixed(6);

function run(cmd: string[], what: string, inherit = false): string {
  const p = Bun.spawnSync(cmd, { cwd: APP, stdout: inherit ? 'inherit' : 'pipe', stderr: inherit ? 'inherit' : 'pipe' });
  if (p.exitCode !== 0) throw new Error(`[footage] ${what} failed (exit ${p.exitCode})${p.stderr ? '\n' + new TextDecoder().decode(p.stderr) : ''}`);
  return p.stdout ? new TextDecoder().decode(p.stdout) : '';
}
/** Forward render options to scripts/render.ts. */
const passthrough = (keys: string[]) => keys.flatMap((k) => (opt(k) !== undefined ? [`--${k}`, opt(k)!] : []));

// ------------------------------------------------------------------ probe
interface Info { duration: number; fps: number; width: number; height: number; hasAudio: boolean }
function probe(file: string): Info {
  const j = JSON.parse(run(['ffprobe', '-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file], `ffprobe ${file}`));
  const v = j.streams.find((s: any) => s.codec_type === 'video');
  if (!v) throw new Error(`[footage] no video stream in ${file}`);
  const [n, d] = String(v.avg_frame_rate && v.avg_frame_rate !== '0/0' ? v.avg_frame_rate : v.r_frame_rate ?? '30/1').split('/').map(Number);
  const rotation = Number(v.tags?.rotate ?? v.side_data_list?.find((s: any) => s.rotation !== undefined)?.rotation ?? 0);
  const quarter = Math.abs(rotation) % 180 === 90; // phone footage: FFmpeg auto-rotates, so swap the reported size
  return {
    duration: Number(j.format?.duration ?? v.duration ?? 0),
    fps: d ? n! / d : n!,
    width: quarter ? v.height : v.width,
    height: quarter ? v.width : v.height,
    hasAudio: j.streams.some((s: any) => s.codec_type === 'audio'),
  };
}

// ------------------------------------------------------------------ project + edit
function loadProject() {
  const name: string = opt('project') ?? JSON.parse(readFileSync(path.join(APP, 'src/scenes/active.json'), 'utf8')).project;
  const top = path.join(APP, 'src/scenes', name);
  const dir = existsSync(path.join(top, 'project.json')) ? top : path.join(APP, 'src/scenes/_prereq_demos', name);
  const mf = path.join(dir, 'project.json');
  if (!existsSync(mf)) throw new Error(`[footage] no project.json for project '${name}' (looked in ${top})`);
  const manifest = JSON.parse(readFileSync(mf, 'utf8'));
  const at = (p: string) => (path.isAbsolute(p) ? p : existsSync(path.join(dir, p)) ? path.join(dir, p) : existsSync(path.join(APP, p)) ? path.join(APP, p) : existsSync(path.join(ROOT, p)) ? path.join(ROOT, p) : path.join(dir, p));
  const size = (opt('size') && /^\d+x\d+$/.test(opt('size')!) ? opt('size')!.split('x').map(Number) : manifest.size ?? [1920, 1080]) as [number, number];
  return { name, dir, manifest, at, size };
}
type Project = ReturnType<typeof loadProject>;
type Fit = 'cover' | 'contain' | 'stretch';
interface Clip { src: string; in?: number; out?: number; at?: number; speed?: number; volume?: number; fit?: Fit }
interface Footage { clips: Clip[]; fit?: Fit; background?: string; fps?: number; audio?: 'keep' | 'mute'; gain?: number; duck?: boolean; duckRatio?: number }
interface Placed { file: string; info: Info; in: number; out: number; at: number; len: number; speed: number; volume: number; fit: Fit }

function footageOf(p: Project): Footage {
  const fo = p.manifest.footage as Footage | undefined;
  if (!fo?.clips?.length) throw new Error(`[footage] project '${p.name}' has no "footage": { "clips": [...] } block in project.json`);
  return fo;
}
/** Resolve clips onto the plate timeline: `at` defaults to the end of the previous clip (a straight cut sequence). */
function place(p: Project, fo: Footage): Placed[] {
  let cursor = 0;
  return fo.clips.map((c, i) => {
    const file = p.at(c.src);
    if (!existsSync(file)) throw new Error(`[footage] clip ${i}: file not found: ${file}`);
    const info = probe(file);
    const a = Math.max(0, c.in ?? 0), b = Math.min(info.duration, c.out ?? info.duration);
    if (!(b > a)) throw new Error(`[footage] clip ${i} (${c.src}): "out" (${b}) must be after "in" (${a}) and inside the file (${info.duration.toFixed(2)} s)`);
    const speed = c.speed ?? 1;
    if (!(speed >= 0.25 && speed <= 4)) throw new Error(`[footage] clip ${i}: speed ${speed} outside 0.25–4`);
    const start = c.at ?? cursor, len = (b - a) / speed;
    if (start < 0) throw new Error(`[footage] clip ${i}: "at" must be >= 0`);
    cursor = start + len;
    return { file, info, in: a, out: b, at: start, len, speed, volume: c.volume ?? 0, fit: c.fit ?? fo.fit ?? 'cover' };
  });
}
const atempo = (s: number) => { const f: string[] = []; while (s > 2) { f.push('atempo=2'); s /= 2; } while (s < 0.5) { f.push('atempo=0.5'); s /= 0.5; } if (Math.abs(s - 1) > 1e-6) f.push(`atempo=${s}`); return f.map((x) => x + ',').join(''); };

interface Plate { video: string; audio: string | null; duration: number; fps: number; clips: Placed[] }
function plate(p: Project, force = false): Plate {
  const fo = footageOf(p);
  const fps = Number(opt('fps') ?? fo.fps ?? 30);
  const [W, H] = p.size;
  const clips = place(p, fo);
  const duration = Math.max(...clips.map((c) => c.at + c.len));
  const outDir = path.join(ROOT, 'out', p.name, 'footage');
  mkdirSync(outDir, { recursive: true });
  const video = path.join(outDir, 'plate.mp4'), audio = path.join(outDir, 'plate.wav'), stamp = path.join(outDir, 'plate.key');
  const keepAudio = (fo.audio ?? 'keep') === 'keep' && clips.some((c) => c.info.hasAudio);
  const key = createHash('sha1').update(JSON.stringify({ fo, fps, W, H, files: clips.map((c) => [c.file, statSync(c.file).size, statSync(c.file).mtimeMs]) })).digest('hex');
  const result: Plate = { video, audio: keepAudio ? audio : null, duration, fps, clips };
  if (!force && !flag('force') && existsSync(video) && existsSync(stamp) && readFileSync(stamp, 'utf8') === key && (!keepAudio || existsSync(audio))) return result;
  const bg = fo.background ?? 'black';
  const fit = (c: Placed) => c.fit === 'contain' ? `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=${bg}`
    : c.fit === 'stretch' ? `scale=${W}:${H}` : `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}`;
  const args = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `color=c=${bg}:s=${W}x${H}:r=${fps}:d=${num(duration)}`];
  clips.forEach((c) => args.push('-i', c.file));
  const f: string[] = ['[0:v]format=yuv420p,setsar=1[b0]'];
  clips.forEach((c, i) => {
    f.push(`[${i + 1}:v]trim=start=${num(c.in)}:end=${num(c.out)},setpts=(PTS-STARTPTS)/${c.speed}+${num(c.at)}/TB,fps=${fps},${fit(c)},setsar=1,format=yuv420p[v${i}]`);
    f.push(`[b${i}][v${i}]overlay=eof_action=pass:repeatlast=0:enable='between(t,${num(c.at)},${num(c.at + c.len)})'[b${i + 1}]`);
  });
  const al: string[] = [];
  if (keepAudio) clips.forEach((c, i) => {
    if (!c.info.hasAudio) return;
    const ms = Math.round(c.at * 1000);
    f.push(`[${i + 1}:a]atrim=start=${num(c.in)}:end=${num(c.out)},asetpts=PTS-STARTPTS,${atempo(c.speed)}volume=${c.volume}dB,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${ms}|${ms}[a${i}]`);
    al.push(`[a${i}]`);
  });
  if (al.length) f.push(`${al.join('')}${al.length > 1 ? `amix=inputs=${al.length}:normalize=0:dropout_transition=0,` : ''}apad,atrim=0:${num(duration)}[aout]`);
  args.push('-filter_complex', f.join(';'), '-map', `[b${clips.length}]`, '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-r', String(fps), '-t', num(duration), video);
  if (al.length) args.push('-map', '[aout]', '-c:a', 'pcm_s16le', '-ar', '48000', '-t', num(duration), audio);
  console.log(`[footage] building plate: ${clips.length} clip(s), ${duration.toFixed(2)} s at ${fps} fps, ${W}x${H}${al.length ? ', with footage audio' : ''}`);
  run(args, 'plate build');
  writeFileSync(stamp, key);
  return result;
}

// ------------------------------------------------------------------ modes
function printPlan(pl: Plate) {
  for (const [i, c] of pl.clips.entries()) {
    console.log(`  clip ${i}: ${path.basename(c.file)}  src ${c.in.toFixed(2)}–${c.out.toFixed(2)} s  ->  plate ${c.at.toFixed(2)}–${(c.at + c.len).toFixed(2)} s  (${c.fit}${c.speed !== 1 ? `, ${c.speed}x` : ''}${c.info.hasAudio ? '' : ', no audio'})`);
  }
}

function stillsMode() {
  const p = loadProject();
  const pl = plate(p);
  const times = (opt('t') ?? '').split(',').filter(Boolean).map(Number);
  if (!times.length || times.some((t) => !Number.isFinite(t))) throw new Error('[footage] stills needs --t 1.5,4,9');
  const outDir = resolveOut(opt('out') ?? `out/${p.name}/footage/stills`);
  rmSync(outDir, { recursive: true, force: true });
  const rawDir = path.join(outDir, 'overlay');
  mkdirSync(rawDir, { recursive: true });
  run(['bun', 'scripts/render.ts', 'stills', '--project', p.name, '--t', times.join(','), '--alpha', '--out', rawDir, ...passthrough(['url', 'samples', 'shutter', 'size'])], 'overlay stills', true);
  const index: string[] = [];
  times.forEach((t, i) => {
    const ov = path.join(rawDir, `f_${t.toFixed(2).padStart(7, '0')}.png`);
    if (!existsSync(ov)) throw new Error(`[footage] missing overlay still ${ov}`);
    const tt = Math.min(Math.max(0, t), Math.max(0, pl.duration - 1 / pl.fps));
    const outFile = path.join(outDir, `c_${String(i).padStart(3, '0')}.png`);
    run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', num(tt), '-i', pl.video, '-i', ov, '-filter_complex', '[0:v][1:v]overlay=format=rgb:alpha=premultiplied,format=rgb24', '-frames:v', '1', outFile], `composite still t=${t}`);
    index.push(`c_${String(i).padStart(3, '0')}.png  t=${t}`);
  });
  writeFileSync(path.join(outDir, 'index.txt'), index.join('\n') + '\n');
  const cols = Math.max(1, Number(opt('cols') ?? Math.min(4, times.length)));
  const rows = Math.ceil(times.length / cols);
  run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path.join(outDir, 'c_%03d.png'), '-vf', `scale=480:-1,tile=${cols}x${rows}:padding=6:color=0x202020`, '-frames:v', '1', path.join(outDir, 'sheet.jpg')], 'contact sheet');
  console.log(`[footage] wrote ${times.length} composite(s) + sheet.jpg to ${outDir} (raw alpha overlays in ${rawDir})`);
}

function videoMode() {
  const p = loadProject();
  const fo = footageOf(p);
  const pl = plate(p);
  printPlan(pl);
  const from = Number(opt('from') ?? 0), to = Number(opt('to') ?? pl.duration);
  if (!(to > from)) throw new Error(`[footage] --to (${to}) must be after --from (${from})`);
  const len = to - from;
  const outDir = path.join(ROOT, 'out', p.name, 'footage');
  const overlay = path.join(outDir, 'overlay.mov');
  if (!(flag('reuse-overlay') && existsSync(overlay))) {
    run(['bun', 'scripts/render.ts', 'video', '--project', p.name, '--format', 'prores-4444', '--noaudio', '--fps', String(pl.fps), '--from', String(from), '--to', String(to), '--out', overlay, ...passthrough(['url', 'samples', 'shutter', 'size'])], 'overlay render', true);
  }
  // project audio (VO / music / mix) only when the project declares one: render.ts would otherwise fall back to a shared song
  let projAudio: string | null = null;
  if (p.manifest.audio || p.manifest.mix) {
    projAudio = path.join(outDir, 'project_audio.wav');
    run(['bun', 'scripts/render.ts', 'audio', '--project', p.name, '--from', String(from), '--to', String(to), '--out', projAudio, ...passthrough(['url'])], 'project audio', true);
  }
  const out = resolveOut(opt('out') ?? `out/${p.name}/${p.name}_composite.mp4`);
  mkdirSync(path.dirname(out), { recursive: true });
  const a = ['ffmpeg', '-y', '-loglevel', 'error', '-ss', num(from), '-t', num(len), '-i', pl.video, '-i', overlay];
  let idx = 2, fa = -1, pa = -1;
  if (pl.audio) { a.push('-ss', num(from), '-t', num(len), '-i', pl.audio); fa = idx++; }
  if (projAudio) { a.push('-i', projAudio); pa = idx++; }
  const f = ['[0:v][1:v]overlay=format=rgb:alpha=premultiplied:eof_action=pass,format=yuv420p[v]'];
  const gain = fo.gain ?? 0;
  if (fa >= 0 && pa >= 0) {
    f.push(`[${fa}:a]volume=${gain}dB[fa]`);
    if (fo.duck) f.push(`[${pa}:a]asplit=2[pa][sc]`, `[fa][sc]sidechaincompress=threshold=0.03:ratio=${fo.duckRatio ?? 6}:attack=30:release=450[fd]`, '[fd][pa]amix=inputs=2:normalize=0:duration=longest[am]');
    else f.push(`[fa][${pa}:a]amix=inputs=2:normalize=0:duration=longest[am]`);
  } else if (fa >= 0) f.push(`[${fa}:a]volume=${gain}dB[am]`);
  else if (pa >= 0) f.push(`[${pa}:a]anull[am]`);
  const hasA = fa >= 0 || pa >= 0;
  if (hasA) f.push(`[am]apad,atrim=0:${num(len)}${opt('loudnorm') ? `,loudnorm=I=${opt('loudnorm')}:TP=-1.5:LRA=11` : ''}[a]`);
  a.push('-filter_complex', f.join(';'), '-map', '[v]');
  if (hasA) a.push('-map', '[a]', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000');
  a.push('-c:v', 'libx264', '-crf', opt('crf') ?? '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', num(len), out);
  run(a, 'composite');
  console.log(`[footage] wrote ${out} (${len.toFixed(2)} s; overlay ${path.relative(ROOT, overlay)}${projAudio ? '; footage + project audio' : pl.audio ? '; footage audio' : ''})`);
}

/** Image sequence for in-engine footage (FootageSource): f_00000.jpg ... + meta.json under app/public/footage/<project>/<id>/. */
function framesMode() {
  const file = argv[1];
  if (!file || file.startsWith('--') || !existsSync(path.resolve(file))) throw new Error('usage: bun scripts/footage.ts frames <file> --id <name> [--project p] [--fps 60] [--from s] [--to s] [--width 1920] [--q 3]');
  const id = opt('id');
  if (!id || !/^[\w-]+$/.test(id)) throw new Error('[footage] frames needs --id <name> (letters, digits, - and _)');
  const name: string = opt('project') ?? JSON.parse(readFileSync(path.join(APP, 'src/scenes/active.json'), 'utf8')).project;
  const info = probe(path.resolve(file));
  const fps = Number(opt('fps') ?? Math.round(info.fps));
  const from = Number(opt('from') ?? 0), to = Math.min(info.duration, Number(opt('to') ?? info.duration));
  const width = Number(opt('width') ?? info.width);
  const dir = path.join(APP, 'public/footage', name, id);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', num(from), '-t', num(to - from), '-i', path.resolve(file), '-vf', `fps=${fps},scale=${width}:-2:flags=lanczos`, '-q:v', opt('q') ?? '3', '-start_number', '0', path.join(dir, 'f_%05d.jpg')], 'frame extraction');
  const count = readdirSync(dir).filter((f) => /^f_\d{5}\.jpg$/.test(f)).length;
  const height = Math.round((info.height * width) / info.width / 2) * 2;
  writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ fps, count, width, height, ext: 'jpg', source: path.resolve(file), from, to }, null, 2));
  console.log(`[footage] ${count} frames (${fps} fps, ${width}x${height}) -> ${dir}`);
}

try {
  if (mode === 'probe') {
    const file = argv[1];
    if (!file || !existsSync(file)) throw new Error('usage: bun scripts/footage.ts probe <file>');
    console.log(JSON.stringify(probe(path.resolve(file)), null, 2));
  } else if (mode === 'plate') {
    const pl = plate(loadProject(), true);
    printPlan(pl);
    console.log(`[footage] plate: ${pl.video}${pl.audio ? `\n[footage] audio: ${pl.audio}` : ''}\n[footage] duration ${pl.duration.toFixed(2)} s at ${pl.fps} fps`);
  } else if (mode === 'frames') framesMode();
  else if (mode === 'stills') stillsMode();
  else if (mode === 'video') videoMode();
  else {
    console.log(readFileSync(import.meta.path, 'utf8').split('\n').filter((l) => l.startsWith('//')).slice(0, 22).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
