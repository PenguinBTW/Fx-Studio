// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LONG-FORM: "I tried making edits with just an AI". The talking timeline (the VO, 268.9 s, after a 2.6 s cold-open sting).
// The four full plays (Spider-Verse v1 + final, Arcane v1 + final) are spliced in by ffmpeg at the VO markers (see NOTES.md).
// Layers: blurred/sharp edit backdrop (fullscreen shader, crossfades between sources) → floating 3D footage windows (rounded,
// shadowed, tiltable, optional cut-out matte) → 2D motion graphics (gfx.ts) incl. word-by-word captions.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import WORDS_ from './words.json';
import SONG from '../spiderverse/audio/analysis/superhero.json';
import ACC from '../spiderverse/accents_v4.json';
import { C, FONT, MONO, HERO, captions, bubble, stamp, codePanel, chatPanel, bars, waveform, callout, subscribe, phoneFeed, env, easeOut, back, clamp01, rr, type Msg } from './gfx';
import { doodle, scrawl, boilFrame, PINK, BLUE, CYAN } from '../arcane/handdrawn';
import { slam2, glitchTitle, terminalCard, comicCard, chalkCard } from './titles';

const W = WORDS_ as unknown as { words: [number, number, string][]; phrases: number[][] };
export const OFF = 2.6;      // cold-open sting before the VO starts
export const VO_DUR = 268.92;
export const MARKERS = { sv1: 85.8, sv7: 121.5, arc1: 160.8, arc4: 204.9 }; // VO times where the plays are spliced in
const IDS = ['lf_sv7', 'lf_arc4', 'lf_noah', 'lf_sv1', 'lf_sv2', 'lf_sv3', 'lf_sv4', 'lf_sv5', 'lf_sv6', 'lf_arc1', 'lf_old'];
const DUR: Record<string, number> = { lf_sv7: 32.9, lf_arc4: 43.6, lf_noah: 23.3, lf_sv1: 35.2, lf_sv2: 4, lf_sv3: 4, lf_sv4: 4, lf_sv5: 4, lf_sv6: 6, lf_arc1: 43.5, lf_old: 6.3 };
const loop = (id: string, t: number) => { const d = DUR[id]! - 0.05; return ((t % d) + d) % d; };

// ------------------------------------------------------------------ backdrop plan (VO time → source, source time, blur, dark)
interface Bg { id: string; s: number; blur: number; dark: number }
function backdrop(vo: number): Bg {
  const cut = (list: [number, string, number][]) => { let cur = list[0]!; for (const c of list) if (vo >= c[0]) cur = c; return { id: cur[1], s: cur[2] + (vo - cur[0]) }; };
  if (vo < 0) { const k = cut([[-OFF, 'lf_arc4', 4.95], [-OFF + 0.7, 'lf_sv7', 8.15], [-OFF + 1.35, 'lf_noah', 8.0], [-OFF + 1.95, 'lf_arc4', 6.2]]); return { ...k, blur: 0, dark: 0 }; }
  if (vo < 7.0) { const k = cut([[0, 'lf_sv7', 11.0], [1.9, 'lf_arc4', 9.3], [3.6, 'lf_noah', 12.0], [5.3, 'lf_sv7', 19.0]]); return { ...k, blur: vo > 3.6 ? 0.25 : 0, dark: vo > 3.6 ? 0.35 : 0.1 }; }
  if (vo < 10.7) return { id: 'lf_arc4', s: 14 + vo, blur: 1, dark: 0.65 };
  if (vo < 14.3) { const k = cut([[10.7, 'lf_sv7', 23.0], [12.6, 'lf_arc4', 15.5]]); return { ...k, blur: 0.15, dark: 0.35 }; }
  if (vo < 16.1) return { id: 'lf_sv7', s: 26 + vo, blur: 1, dark: 0.7 };
  if (vo < 23.1) { const k = cut([[16.1, 'lf_sv7', 9.0], [18.4, 'lf_arc4', 26.0], [19.9, 'lf_sv7', 13.8], [21.3, 'lf_arc4', 20.0]]); return { ...k, blur: 0.1, dark: 0.3 }; }
  if (vo < 26.3) return { id: 'lf_arc4', s: 6.0 + (vo - 23.1) * 0.5, blur: vo > 24.9 ? 1 : 0, dark: vo > 24.9 ? 0.85 : 0.15 };
  if (vo < 75) return { id: 'lf_noah', s: loop('lf_noah', vo * 0.6), blur: 0.9, dark: 0.62 };
  if (vo < 139) return { id: 'lf_sv7', s: loop('lf_sv7', vo * 0.7), blur: 0.9, dark: 0.6 };
  if (vo < 207) return { id: 'lf_arc4', s: loop('lf_arc4', vo * 0.7), blur: 0.9, dark: 0.6 };
  if (vo < 244) return { id: 'lf_arc4', s: loop('lf_arc4', vo * 0.6 + 7), blur: 0.95, dark: 0.66 };
  return { id: 'lf_sv7', s: loop('lf_sv7', vo * 0.6), blur: 0.95, dark: 0.66 };
}

// ------------------------------------------------------------------ footage windows (3D, rounded, shadowed, optional matte)
interface Win { id: string; s: number; x: number; y: number; w: number; k: number; rx?: number; ry?: number; rz?: number; matte?: boolean }
function windows(vo: number): Win[] {
  const out: Win[] = [];
  const k = (t0: number, t1: number) => env(vo, t0, t1, 0.25, 0.2);
  // old videos, picture in picture
  if (vo > 39.6 && vo < 47.4) out.push({ id: 'lf_old', s: loop('lf_old', (vo - 39.6) * 0.8), x: 1380, y: 470, w: 760, k: k(39.6, 47.4), ry: -0.25 });
  // the pipeline: take a clip, cut, move, 3D space, cut a character out, effect, render
  if (vo > 55.8 && vo < 64.6) {
    const kk = k(55.8, 64.6); const mv = easeOut((vo - 57.6) / 0.5), d3 = easeOut((vo - 58.6) / 0.6);
    out.push({ id: 'lf_sv7', s: 3.0 + (vo - 55.8) * 0.4, x: 960 - 260 * mv, y: 520, w: 900 - 120 * d3, k: kk * (vo < 59.6 ? 1 : 0.5), ry: 0.55 * d3, rx: -0.12 * d3 });
    if (vo > 59.6) out.push({ id: 'lf_sv7', s: 3.0 + (vo - 55.8) * 0.4, x: 1180, y: 500, w: 820, k: kk * easeOut((vo - 59.6) / 0.4), ry: -0.2, matte: true });
  }
  // Spider-Verse v1 in a window
  if (vo > 87.0 && vo < 96.0) out.push({ id: 'lf_sv1', s: 8 + (vo - 87) * 1.0, x: 760, y: 500, w: 980, k: k(87.0, 96.0), ry: 0.12, rz: -0.02 });
  // the versions, v1 → v7, fanned out
  if (vo > 113.6 && vo < 121.6) {
    ['lf_sv1', 'lf_sv2', 'lf_sv3', 'lf_sv4', 'lf_sv5', 'lf_sv6', 'lf_sv7'].forEach((id, i) => {
      const on = clamp01((vo - 113.8 - i * 0.55) / 0.3); if (on <= 0) return;
      const fin = easeOut((vo - 119.4) / 0.8); const last = i === 6;
      const x = 230 + i * 243, y = 470 + (i % 2 ? 40 : -40);
      out.push({ id, s: loop(id, (id === 'lf_sv1' ? 9 : id === 'lf_sv7' ? 8 : 0) + (vo - 113.8) * 0.8), x: last ? x + (960 - x) * fin : x, y: last ? y + (520 - y) * fin : y, w: last ? 300 + 1100 * fin : 300, k: on * env(vo, 113.6, 121.6, 0.2, 0.15) * (last ? 1 : 1 - fin), ry: last ? 0 : (i - 3) * -0.12 });
    });
  }
  // the final Spider-Verse with labels
  if (vo > 123.0 && vo < 131.0) out.push({ id: 'lf_sv7', s: 9 + (vo - 123) * 0.9, x: 960, y: 500, w: 1180, k: k(123.0, 131.0), ry: 0.06 * Math.sin(vo) });
  // Arcane v1 in a window
  if (vo > 161.2 && vo < 169.4) out.push({ id: 'lf_arc1', s: 6.2 + (vo - 161.2) * 1.0, x: 760, y: 500, w: 980, k: k(161.2, 169.4), ry: 0.12, rz: -0.02 });
  // the crack world, looping slowly with callouts
  if (vo > 190.4 && vo < 203.6) out.push({ id: 'lf_arc4', s: 4.65 + ((vo - 190.4) * 0.35) % 2.0, x: 1030, y: 500, w: 1100, k: k(190.4, 203.6), ry: -0.1 });
  return out;
}

// ------------------------------------------------------------------ data for the graphics
const CODE = [
  '// V-curve time remap: slam in, valley, whip out; the action peak lands ON the hit',
  'function vcurve(id, t0, t1, a, hit = t0, o = {}) {',
  '  const sIn = o.sIn ?? 4.5, sOut = o.sOut ?? 5, k1 = 0.06, k2 = 0.045;',
  '  const D = (ANCH[id]?.dur ?? 2) - 0.05;',
  '  let v = o.v ?? 0.3;',
  '  if (need(v) > D) v = Math.max(0.08, v * D / need(v));',
  '  const off = a - integ(hit, v);',
  '  return (t) => start + integ(clamp(t, t0, t1), v);',
  '}',
  '',
  "// DROP: the plane shatters, the camera falls onto Jinx firing",
  "sh({ t0: DROP + 0.42, t1: G(5, 3), a: M(V('b_jinx_gun', DROP + 0.42, G(5, 3), peak('b_jinx_gun'))),",
  "  zoom: 1.5, slam: 0.2, fx: (e, lt, d) => ({ flash: lt > d - 2 * F ? 1 : 0 }) });",
  "['b_pink_laser', 'c_laser', 'e_gun', 'h_jinx_elec'].forEach((id, i) =>",
  '  burst(G(5, 3 + i * 0.5), G(5, 3.5 + i * 0.5), id));',
  '',
  '// cracks peel out of the frame as 3D ribbons into the void',
  'const curves = cracks2d.map((c, i) => new THREE.CatmullRomCurve3(',
  '  c.map((p, j) => toW(p, j / (c.length - 1), i))));',
  'const ribbons = curves.map((cv) => new THREE.Mesh(new THREE.TubeGeometry(cv, 90, 0.022, 8), ribbonMat));',
];
const CHAT1: Msg[] = [
  { at: 97.4, who: 'you', text: 'make a spiderverse edit, pick the song and clips, should absolutely blow me away' },
  { at: 98.6, who: 'devin', text: 'Downloading trailers, analysing "What\u2019s Up Danger" (95 BPM), building the edit…' },
  { at: 99.4, who: 'tool', text: 'bun scripts/render.ts video --project spiderverse' },
  { at: 100.6, who: 'you', text: 'feels like random cuts, slow, not on the beat' },
  { at: 101.8, who: 'devin', text: 'Measured the real hits: cutting on kicks and snares now, action peaks land on the hit.' },
  { at: 103.0, who: 'you', text: 'its better still feel like it could be a little more ambitious and flashy and plays it safe in some areas' },
  { at: 104.4, who: 'you', text: 'the hoby bit doesn\u2019t rll lock eyes onto hoby as you have a badly rotoed miles head' },
  { at: 105.6, who: 'devin', text: 'Rebuilt Hobie as a pop-up comic book. Cut audit: median 1.1 frames off a hit.' },
];
const CHAT2: Msg[] = [
  { at: 220.4, who: 'you', text: 'its ok ig but the doodles are kinda meh' },
  { at: 221.0, who: 'devin', text: 'Measured your three references: they cut 3\u20135\u00d7 less than v1.' },
  { at: 221.6, who: 'tool', text: 'python scripts/footage_shots.py ref/r1.mp4 ref/r2.mp4 ref/r3.mp4' },
  { at: 222.2, who: 'you', text: 'on the hex explosion the hand drawn cracks pull out from the 2d frame into the 3d void where young jinx is running along them' },
  { at: 223.2, who: 'devin', text: 'Built crackworld.ts: cracks extrude as ribbons, Powder runs one, the plane shatters, we fall onto Jinx.' },
  { at: 224.0, who: 'tool', text: 'bun scripts/render.ts stills --t 5.6,5.85,6.1' },
  { at: 224.6, who: 'you', text: 'you cannot see powder rll' },
  { at: 225.3, who: 'devin', text: 'Swapped to the close-up, cropped out the hand, scaled her up. Re-rendering.' },
  { at: 226.0, who: 'tool', text: 'bun scripts/render.ts video --project arcane_edit' },
  { at: 226.8, who: 'you', text: 'sounds good' },
];
const SKILLS = ['fx-footage-edits', 'design-around-audio', 'grounding-yourself', 'fx-transitions', 'fx-kinetic-typography', 'fx-scenes', 'fx-3d-assets', 'video-assembly-and-finishing'];
const RMS = (SONG as unknown as { envelopes: { fps: number; rms: number[] } }).envelopes;
const HITS = (ACC as unknown as { tier1: number[] }).tier1.map((t) => t + 0.13);

// ------------------------------------------------------------------ shaders
const BGV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BGF = `precision highp float; varying vec2 vUv; uniform sampler2D uT; uniform float uBlur, uDark, uZoom, uTime, uFlash;
void main(){
  vec2 q = (vUv - 0.5) / uZoom + 0.5;
  vec3 c = vec3(0.0); float tw = 0.0;
  float r = uBlur * 0.028;
  for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996; float d = sqrt(float(i) / 24.0) * r; vec2 o = vec2(cos(a), sin(a) * 1.7778) * d; c += texture2D(uT, q + o).rgb; tw += 1.0; }
  c /= tw;
  c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))), uBlur * 0.25);
  c *= 1.0 - uDark; c += uFlash;
  float v = smoothstep(1.2, 0.35, length(vUv - 0.5)); c *= mix(0.65, 1.0, v);
  gl_FragColor = vec4(c, 1.0);
}`;
const WV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const WF = `precision highp float; varying vec2 vUv; uniform sampler2D uT, uM; uniform float uK, uMatte; uniform vec2 uSize; uniform float uPad;
float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 full = uSize + 2.0 * uPad; vec2 p = (vUv - 0.5) * full;
  float d = sdRR(p, uSize * 0.5, 22.0);
  vec2 q = (p / uSize) + 0.5; q = (q - 0.5) / 1.06 + 0.5;
  vec3 c = texture2D(uT, q).rgb;
  float inside = 1.0 - smoothstep(-1.0, 1.0, d);
  float a = inside;
  if (uMatte > 0.5) { float m = smoothstep(0.3, 0.7, texture2D(uM, q).r); a *= m; c *= 1.08; }
  float border = (1.0 - smoothstep(0.0, 3.0, abs(d + 2.0))) * (1.0 - uMatte);
  c = mix(c, vec3(1.0), border * 0.6);
  float sh = (1.0 - inside) * 0.55 * exp(-max(d, 0.0) / 28.0) * (1.0 - uMatte);
  gl_FragColor = vec4(mix(vec3(0.0), c, step(0.5, inside + 0.5 * (1.0 - step(0.0, d)))), (max(a, sh)) * uK);
}`;

interface St { tiles: HTMLCanvasElement[]; src: Record<string, FootageSource>; matteSrc: FootageSource; bg: THREE.ShaderMaterial; wins: THREE.Mesh[]; wmats: THREE.ShaderMaterial[] }
const ST = new WeakMap<SceneContext, St>();
const PXU = 1 / 306.2; // px → world units at z = 0 (camera z = 10, fov 20)

function uses(t: number): [string, number, boolean][] {
  const vo = t - OFF; const b = backdrop(vo); const out: [string, number, boolean][] = [[b.id, b.s, false]];
  for (const w of windows(vo)) out.push([w.id, w.s, false]);
  return out;
}

export default defineScene({
  id: 'longform',
  async setup(ctx: SceneContext) {
    const src: Record<string, FootageSource> = {};
    for (const id of IDS) src[id] = await FootageSource.load(`footage/longform/${id}`, id === 'lf_sv7' || id === 'lf_arc4' ? 16 : 8);
    const matteSrc = await FootageSource.load('footage/spiderverse/p_swing_city', 4);
    // still tiles for the 'AI slop' phone feed, copied once into canvases (no per-frame decodes)
    const tiles: HTMLCanvasElement[] = [];
    for (const [id, tt] of [['lf_noah', 5.0], ['lf_sv7', 14.0], ['lf_arc4', 21.0], ['lf_noah', 15.0]] as [string, number][]) {
      await src[id]!.prefetch(tt, tt + 0.05); const img = src[id]!.frame(tt).image as CanvasImageSource; const cv = document.createElement('canvas'); cv.width = 640; cv.height = 360;
      const g = cv.getContext('2d')!; try { g.drawImage(img, 0, 0, 640, 360); } catch { g.fillStyle = '#333'; g.fillRect(0, 0, 640, 360); } tiles.push(cv); }
    const s = ctx.scene3D;
    const bg = new THREE.ShaderMaterial({ vertexShader: BGV, fragmentShader: BGF, depthTest: false, depthWrite: false, uniforms: { uT: { value: null }, uBlur: { value: 0 }, uDark: { value: 0 }, uZoom: { value: 1 }, uTime: { value: 0 }, uFlash: { value: 0 } } });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bg); quad.frustumCulled = false; quad.renderOrder = -10; s.add(quad);
    const wmats: THREE.ShaderMaterial[] = [], wins: THREE.Mesh[] = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.ShaderMaterial({ vertexShader: WV, fragmentShader: WF, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uT: { value: null }, uM: { value: null }, uK: { value: 0 }, uMatte: { value: 0 }, uSize: { value: new THREE.Vector2(800, 450) }, uPad: { value: 60 } } });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.visible = false; q.renderOrder = 1 + i; s.add(q); wmats.push(m); wins.push(q);
    }
    ST.set(ctx, { tiles, src, matteSrc, bg, wins, wmats });
  },
  async prepare(ctx: SceneContext, a: number, b: number) {
    const st = ST.get(ctx); if (!st) return;
    // each distinct (source, frame) once: merging a source's uses into one min–max range made the backdrop and a window of the
    // same clip prefetch hundreds of frames per call and thrash the cache until a fetch failed
    const want = new Map<string, number>();
    for (let t = a; t <= b + 1e-6; t += 1 / 60) for (const [id, s] of uses(t)) want.set(`${id}@${Math.round(s * 30)}`, s);
    await Promise.all([...want].map(([key, s]) => st.src[key.split('@')[0]!]!.prefetch(s, s)));
    const vo = a - OFF; if (vo > 55 && vo < 65) await st.matteSrc.prefetch(5.2, 5.2, { matte: true });
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const st = ST.get(ctx)!; const t = f.lt, vo = t - OFF;
    const cam = ctx.threeCam as THREE.PerspectiveCamera; cam.position.set(0, 0, 10); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.fov = 20; cam.updateProjectionMatrix();
    // backdrop
    const b = backdrop(vo); const u = st.bg.uniforms;
    u.uT!.value = st.src[b.id]!.frame(b.s); u.uBlur!.value = b.blur; u.uDark!.value = b.dark; u.uTime!.value = t;
    u.uZoom!.value = 1.06 + 0.03 * Math.sin(t * 0.21) + 0.05 * (b.blur > 0.5 ? 1 : 0);
    // flash on hard cuts of the sharp montage sections
    const cuts = [-OFF + 0.7, -OFF + 1.35, -OFF + 1.95, 0, 1.9, 3.6, 5.3, 10.7, 12.6, 16.1, 18.4, 19.9, 21.3, 23.1];
    const lastCut = cuts.filter((c) => vo >= c).pop() ?? -99; u.uFlash!.value = 0.5 * Math.exp(-(vo - lastCut) / 0.05);
    // windows
    const wl = windows(vo);
    st.wins.forEach((m, i) => {
      const w = wl[i]; m.visible = !!w && w.k > 0.01; if (!w || !m.visible) return;
      const mat = st.wmats[i]!; const h = w.w * 9 / 16, pad = 60;
      mat.uniforms.uT!.value = st.src[w.id]!.frame(w.s); mat.uniforms.uK!.value = w.k;
      mat.uniforms.uMatte!.value = w.matte ? 1 : 0; if (w.matte) { mat.uniforms.uT!.value = st.matteSrc.frame(5.2); mat.uniforms.uM!.value = st.matteSrc.matte(5.2); }
      (mat.uniforms.uSize!.value as THREE.Vector2).set(w.w, h); mat.uniforms.uPad!.value = pad;
      m.scale.set((w.w + 2 * pad) * PXU, (h + 2 * pad) * PXU, 1); m.position.set((w.x - 960) * PXU, (540 - w.y) * PXU, 0);
      m.rotation.set(w.rx ?? 0, w.ry ?? 0, w.rz ?? 0); const pop = 0.92 + 0.08 * back(w.k); m.scale.multiplyScalar(pop);
    });
    // 2D motion graphics
    const c = ctx.layer2d.ctx; c.clearRect(0, 0, 1920, 1080);
    drawGraphics(c, vo, st);
    ctx.flush(out, true);
    return { toneMap: 'legacy', exposure: 1.0, bloom: 0.22, bloomThreshold: 0.85, halation: 0.08, grain: 0.025, vignette: 0.18, ca: 0 };
  },
});

// ------------------------------------------------------------------ the 2D timeline (VO time)
function drawGraphics(c: CanvasRenderingContext2D, vo: number, st: St) {
  const bf = boilFrame(vo); HERO.on = false;
  let hideCaps = false;
  // ---- HOOK
  if (vo < 0) { slam2(c, 'AI MADE THIS.', 960, 540, 150, vo, -0.75, 0.05, { hi: 'AI' }); hideCaps = true; }
  slam2(c, "SURELY AN AI CAN'T…", 960, 470, 120, vo, 3.55, 6.6, { hi: 'AI' });
  if (vo > 7.0 && vo < 10.9) {
    const imgs: CanvasImageSource[] = st.tiles;
    if (imgs.length) { c.save(); c.filter = 'hue-rotate(70deg) saturate(2.6) contrast(1.4) blur(1.5px)'; phoneFeed(c, imgs, vo, 7.0, 10.9); c.restore(); }
    stamp(c, 1420, 380, 'AI SLOP', vo, 8.3, 10.9, C.red, 110, -0.18); stamp(c, 520, 640, 'SLOP', vo, 9.2, 10.9, C.red, 80, 0.14);
  }
  slam2(c, 'THIS IS ART.', 960, 500, 170, vo, 11.75, 12.65, { hi: 'ART.' });
  slam2(c, 'PEOPLE SPEND DAYS ON THIS.', 960, 500, 110, vo, 12.65, 14.3, { hi: 'DAYS' });
  glitchTitle(c, vo, 14.35, 16.1, 'the challenge:', 'CAN AN AI EDIT?', C.yellow, 'EDIT?');
  if (vo > 14.35 && vo < 16.1) hideCaps = true;
  ([[17.3, 18.4, 'THIS GOOD'], [18.4, 19.9, 'FEELS LIKE THIS'], [19.9, 21.3, 'HITS THE BEAT'], [21.3, 23.1, 'TELLS A STORY']] as [number, number, string][]).forEach(([a, b, s]) => slam2(c, s, 960, 200, 96, vo, a, b, { hi: s.split(' ').pop() }));
  slam2(c, 'I WAS SHOCKED.', 960, 520, 150, vo, 23.9, 24.95, { hi: 'SHOCKED.' });
  glitchTitle(c, vo, 24.9, 26.35, 'i tried making edits with', 'JUST AN AI', C.yellow, 'AI');
  // ---- HOW IT WORKS
  terminalCard(c, vo, 26.3, 28.6, 'fx explain --how-is-this-possible', 'HOW?', 'THE AI NEVER OPENS AN EDITOR');
  if (vo > 26.3 && vo < 28.6) hideCaps = true;
  if (vo > 28.7 && vo < 35.0) { // the editors it never opens, crossed out
    const k = env(vo, 28.7, 35.0, 0.2, 0.2);
    ([['AFTER EFFECTS', 560, 29.0, 30.6], ['DAVINCI RESOLVE', 1360, 30.6, 32.4]] as [string, number, number, number][]).forEach(([name, x, a]) => {
      const e = easeOut((vo - a) / 0.3); if (e <= 0) return;
      c.save(); c.globalAlpha = k * e; c.translate(x, 470);
      c.fillStyle = C.panel; rr(c, -330, -190, 660, 380, 22); c.fill();
      for (let r = 0; r < 4; r++) { c.fillStyle = ['#3d6bff', '#2bb673', '#e0a030', '#c04cff'][r]!; for (let j = 0; j < 5; j++) { rr(c, -300 + j * 120 + (r * 37) % 60, -110 + r * 62, 90 + (j * 13) % 40, 44, 6); c.fill(); } }
      c.font = FONT(900, 40); c.textAlign = 'center'; c.fillStyle = C.paper; c.fillText(name, 0, 160);
      const xk = easeOut((vo - a - 0.5) / 0.25); c.strokeStyle = C.red; c.lineWidth = 22; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-260, -150); c.lineTo(-260 + 520 * xk, -150 + 300 * xk); c.stroke(); if (xk >= 1) { const x2 = easeOut((vo - a - 0.75) / 0.25); c.beginPath(); c.moveTo(260, -150); c.lineTo(260 - 520 * x2, -150 + 300 * x2); c.stroke(); }
      c.restore();
    });
  }
  slam2(c, 'IT JUST WRITES CODE.', 960, 140, 92, vo, 35.1, 39.0, { hi: 'CODE.' });
  codePanel(c, 260, 220, 1400, 640, CODE, vo, 35.2, 39.7);
  if (vo > 36.7 && vo < 39.7) { const k = env(vo, 36.7, 39.7, 0.15, 0.2); c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(0, 0, 1920, 1080); c.restore(); slam2(c, 'FX STUDIO', 960, 500, 210, vo, 36.75, 39.7, { hi: 'FX', hiCol: C.cyan, sub: 'A PIECE OF SOFTWARE I MAKE' }); }
  if (vo > 39.7 && vo < 47.3) {
    ['3D GRAPHICS', 'ANIMATION', 'TRANSITIONS', 'WORLDS IN BLENDER'].forEach((tag, i) => { const a = 40.0 + i * 1.1; const k = env(vo, a, 47.3, 0.15, 0.2); if (k <= 0) return;
      c.save(); c.globalAlpha = k; c.font = FONT(900, 52); c.textAlign = 'left'; c.textBaseline = 'middle'; const x = 140 + 30 * (1 - easeOut((vo - a) / 0.3));
      c.fillStyle = C.cyan; c.fillRect(x - 24, 330 + i * 92 - 26, 10, 52); c.fillStyle = C.paper; c.fillText(tag, x, 330 + i * 92); c.restore(); });
    callout(c, 1380, 720, 1380, 790, 'MY OLDER VIDEOS', vo, 45.4, 47.3, C.cyan);
  }
  slam2(c, 'WHY NOT VIDEO EDITING?', 960, 470, 116, vo, 50.0, 54.0, { hi: 'VIDEO EDITING?' });
  slam2(c, '"SURELY IT CAN\'T BE THAT BAD."', 960, 470, 84, vo, 53.8, 55.6, {});
  ([[56.2, 'TAKE A CLIP'], [57.0, 'CUT IT'], [57.6, 'MOVE IT'], [58.6, 'PUT IT IN 3D'], [59.6, 'CUT A CHARACTER OUT'], [61.3, 'BUILD AN EFFECT'], [62.6, 'ALL IN CODE'], [63.4, 'RENDER']] as [number, string][]).forEach(([a, s], i, arr) => {
    const b = i + 1 < arr.length ? arr[i + 1]![0] : 64.6; slam2(c, s, 960, 140, 78, vo, a, b, { hi: s.split(' ').pop() });
  });
  if (vo > 57.0 && vo < 57.6) { c.save(); c.strokeStyle = C.paper; c.lineWidth = 6; c.setLineDash([18, 12]); c.beginPath(); c.moveTo(960, 230); c.lineTo(960, 790); c.stroke(); c.restore(); }
  if (vo > 61.3 && vo < 64.6) { const k = env(vo, 61.3, 64.6, 0.1, 0.2); c.save(); c.globalAlpha = k; doodle(c, 'ring', 1180, 520, 330, { w: 9, col: CYAN, boil: bf, on: (vo - 61.3) * 2, glow: 1.2, seed: 5 }); doodle(c, 'sparkle', 1460, 300, 60, { w: 6, col: PINK, boil: bf, on: (vo - 61.6) * 3, glow: 1, seed: 6 }); c.restore(); }
  if (vo > 63.4 && vo < 64.6) { const p = clamp01((vo - 63.4) / 1.0); c.save(); c.fillStyle = C.panel; rr(c, 560, 860, 800, 40, 20); c.fill(); c.fillStyle = C.yellow; rr(c, 566, 866, 788 * p, 28, 14); c.fill(); c.font = MONO(24); c.fillStyle = C.paper; c.textAlign = 'center'; c.fillText(`rendering… ${Math.floor(p * 2620)} / 2620 frames`, 960, 830); c.restore(); }
  if (vo > 64.8 && vo < 74.3) {
    hideCaps = vo > 67.7 && vo < 68.9;
    waveform(c, RMS.rms, RMS.fps, HITS, [8.0, 13.5], vo, 64.8, 74.3, clamp01((vo - 69.0) / 1.2));
    slam2(c, 'IT NEVER HEARS THE MUSIC', 960, 160, 76, vo, 64.9, 67.8, {});
    slam2(c, 'IT MEASURES IT.', 960, 160, 110, vo, 67.8, 72.4, { hi: 'MEASURES' });
    slam2(c, 'BEATS · DROPS · HITS = NUMBERS', 960, 900, 54, vo, 68.8, 72.4, {});
    slam2(c, 'AND STILL MAKES THIS.', 960, 160, 96, vo, 72.4, 74.3, { hi: 'THIS.' });
  }
  // ---- ROUND 1: SPIDER-VERSE
  comicCard(c, vo, 74.9, 77.4, 'ROUND 1', 'SPIDER-VERSE', 'IT PICKS THE SONG · FINDS THE CLIPS · DOES EVERYTHING');
  if (vo > 74.9 && vo < 77.4) hideCaps = true;
  ([[78.0, 'PICKED THE SONG'], [78.9, 'FOUND THE CLIPS'], [79.5, 'DID EVERYTHING']] as [number, string][]).forEach(([a, s], i) => {
    const k = env(vo, a, 82.5, 0.15, 0.2); if (k <= 0) return; const x = 380 + i * 580;
    c.save(); c.globalAlpha = k; c.translate(x, 520); c.scale(back((vo - a) / 0.3), back((vo - a) / 0.3));
    c.fillStyle = C.panel; rr(c, -250, -150, 500, 300, 24); c.fill(); c.strokeStyle = C.red; c.lineWidth = 5; rr(c, -250, -150, 500, 300, 24); c.stroke();
    c.font = FONT(900, 120); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = C.red; c.fillText(['♪', '▦', '✓'][i]!, 0, -30);
    c.font = FONT(900, 40); c.fillStyle = C.paper; c.fillText(s, 0, 95); c.restore();
  });
  slam2(c, 'HERE\u2019S ITS FIRST ATTEMPT.', 960, 500, 110, vo, 84.0, 85.85, { hi: 'FIRST' });
  if (vo > 87.0 && vo < 96.0) {
    stamp(c, 330, 250, 'v1', vo, 87.2, 96.0, C.red, 120, -0.15);
    bubble(c, 1290, 210, 'it looks like a slideshow with transitions', vo, 88.9, 96.0, { who: 'ME', col: C.paper });
    bubble(c, 1330, 470, 'the cuts feel random', vo, 91.0, 96.0, { who: 'ME' });
    bubble(c, 1290, 690, 'no flair, no interest', vo, 93.6, 96.0, { who: 'ME' });
  }
  slam2(c, 'LIKE A JUNIOR EDITOR', 960, 120, 78, vo, 97.2, 99.4, { hi: 'JUNIOR' });
  chatPanel(c, 360, 170, 1200, 720, CHAT1, vo, 97.2, 107.4);
  if (vo > 97.2 && vo < 107.4) hideCaps = vo > 99.4;
  slam2(c, 'IT LEARNED.', 960, 520, 220, vo, 109.2, 110.4, { hi: 'LEARNED.' });
  if (vo > 110.4 && vo < 113.8) { // beat grid vs real hits
    const k = env(vo, 110.4, 113.8, 0.2, 0.2); c.save(); c.globalAlpha = k;
    c.font = FONT(900, 44); c.textAlign = 'left'; c.fillStyle = C.dim; c.fillText('BEAT GRID', 160, 360); c.fillStyle = C.yellow; c.fillText('THE ACTUAL HITS', 160, 640);
    for (let i = 0; i < 16; i++) { const x = 560 + i * 80; c.fillStyle = 'rgba(244,241,234,0.45)'; c.fillRect(x - 3, 320, 6, 80); }
    const hits = [0, 2.6, 3.0, 5.4, 7.9, 8.4, 10.6, 13.1, 13.5, 15.2];
    hits.forEach((h, i) => { const on = clamp01((vo - 110.6 - i * 0.12) / 0.15); const x = 560 + h * 80; c.fillStyle = C.yellow; c.globalAlpha = k * on; c.fillRect(x - 5, 590, 10, 100);
      const snap = easeOut((vo - 112.2) / 0.6); const gx = 560 + Math.round(h) * 80; c.strokeStyle = C.pink; c.lineWidth = 5; c.beginPath(); c.moveTo(gx + (x - gx) * snap, 300); c.lineTo(gx + (x - gx) * snap, 700); c.stroke(); });
    c.restore();
  }
  slam2(c, 'STOPPED LINGERING', 960, 130, 80, vo, 113.9, 115.4, {});
  slam2(c, 'CAMERA THROUGH THE CLIPS', 960, 130, 80, vo, 115.4, 118.3, { hi: 'THROUGH' });
  if (vo > 113.8 && vo < 119.4) ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7'].forEach((s, i) => { const k = env(vo, 113.8 + i * 0.55, 119.4, 0.15, 0.2); if (k <= 0) return; c.save(); c.globalAlpha = k; c.font = FONT(900, 46); c.textAlign = 'center'; c.fillStyle = i === 6 ? C.yellow : C.paper; c.fillText(s, 230 + i * 243, 700); c.restore(); });
  slam2(c, 'SEVEN VERSIONS LATER', 960, 160, 90, vo, 119.4, 121.55, { hi: 'SEVEN' });
  if (vo > 123.0 && vo < 131.0) {
    callout(c, 600, 300, 380, 200, '3D', vo, 123.3, 131.0, C.cyan); callout(c, 760, 690, 520, 820, '2D', vo, 124.1, 131.0, C.pink);
    callout(c, 1300, 330, 1560, 200, 'REAL SCENES, REBUILT', vo, 124.6, 131.0); callout(c, 1360, 650, 1560, 800, 'FLUID CAMERA', vo, 126.4, 131.0, C.cyan);
    slam2(c, 'NOT DONE BY HAND.', 960, 960, 70, vo, 128.4, 131.0, { hi: 'NOT' }); hideCaps = true;
  }
  if (vo > 131.6 && vo < 138.4) { slam2(c, 'FX STUDIO UPDATE · SOON', 960, 360, 84, vo, 131.7, 138.4, { hi: 'SOON', hiCol: C.cyan }); subscribe(c, 960, 600, vo, 135.8, 138.4); }
  // ---- ROUND 2: ARCANE
  slam2(c, 'GO HARDER.', 960, 500, 190, vo, 142.8, 145.2, { hi: 'HARDER.', hiCol: C.pink });
  if (vo > 145.3 && vo < 154.3) { chalkCard(c, vo, 145.3, 154.3, 'round 2', 'Arcane', 'THE EDITORS ARE INSANE'); hideCaps = true; }
  slam2(c, "SURELY AN AI CAN'T DO THAT?", 960, 500, 104, vo, 154.7, 158.8, { hi: "CAN'T", hiCol: C.pink });
  slam2(c, 'ITS FIRST TRY?', 960, 500, 140, vo, 159.5, 160.85, { hi: 'FIRST' });
  if (vo > 161.2 && vo < 169.4) {
    stamp(c, 330, 250, 'v1', vo, 161.4, 169.4, C.red, 120, -0.15);
    bubble(c, 1290, 210, 'its ok ig but the doodles are kinda meh', vo, 162.5, 169.4, { who: 'ME' });
    bubble(c, 1330, 470, 'it just doesn\u2019t have something about it', vo, 164.6, 169.4, { who: 'ME' });
    bubble(c, 1290, 690, 'kinda a let down with the pacing', vo, 166.8, 169.4, { who: 'ME' });
  }
  if (vo > 169.7 && vo < 179.2) { // the three references
    hideCaps = vo > 171;
    ([['Jinx Edit V1', 'skyw', '5.0M'], ['Jinx | Bubblegum B*tch', 'Grievous', '5.7M'], ['Jinx || Are You Insane Like Me?', 'Klaus Jackson', '10.9M']] as [string, string, string][]).forEach(([ti, ch, views], i) => {
      const a = 170.0 + i * 0.6; const k = env(vo, a, 179.2, 0.15, 0.2); if (k <= 0) return; const x = 360 + i * 600;
      c.save(); c.globalAlpha = k; c.translate(x, 420); const s = back((vo - a) / 0.3); c.scale(s, s);
      c.fillStyle = C.panel; rr(c, -260, -200, 520, 400, 24); c.fill(); c.strokeStyle = C.pink; c.lineWidth = 4; rr(c, -260, -200, 520, 400, 24); c.stroke();
      c.font = FONT(900, 92); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = C.pink; c.fillText(views, 0, -60);
      c.font = FONT(700, 28); c.fillStyle = C.dim; c.fillText('VIEWS', 0, 0); c.font = FONT(900, 30); c.fillStyle = C.paper; c.fillText(ti.length > 26 ? ti.slice(0, 25) + '…' : ti, 0, 80); c.font = FONT(700, 26); c.fillStyle = C.dim; c.fillText(ch, 0, 125);
      c.restore();
    });
    slam2(c, 'SLOW DOWN · THINK · BUILD', 960, 830, 72, vo, 175.8, 179.2, { hi: 'BUILD' });
  }
  if (vo > 179.4 && vo < 190.4) {
    bars(c, 360, 250, 1200, 460, [{ label: 'Jinx Edit V1', v: 0.4, col: C.cyan }, { label: 'Bubblegum B*tch', v: 0.7, col: C.cyan }, { label: 'Are You Insane Like Me?', v: 0.4, col: C.cyan }, { label: 'ITS v1', v: 2.3, col: C.red }], 2.5, vo, 179.4, 190.4, '/s');
    slam2(c, 'CUTS PER SECOND', 960, 150, 64, vo, 179.5, 190.4, {});
    slam2(c, 'HOLD ON THE FACES. BURST ON THE DROP.', 960, 920, 54, vo, 184.0, 190.4, { hi: 'BURST' }); hideCaps = true;
  }
  if (vo > 190.4 && vo < 203.6) {
    bubble(c, 90, 150, 'on the hex explosion the cracks pull out from the 2d frame into the 3d void where young jinx is running along them, then it shatters', vo, 190.7, 197.6, { who: 'MY CHALLENGE', w: 640 });
    callout(c, 760, 380, 540, 240, 'FRAME → 3D PLANE', vo, 197.5, 203.6, C.cyan);
    callout(c, 1300, 300, 1560, 180, 'CRACKS → 3D RIBBONS', vo, 198.3, 203.6, C.paper);
    callout(c, 980, 600, 640, 800, 'POWDER, CUT OUT', vo, 199.1, 203.6, C.pink);
    callout(c, 1400, 700, 1580, 840, 'SHATTER → FALL', vo, 199.9, 203.6, C.yellow);
    hideCaps = vo > 197.4;
  }
  slam2(c, 'LET\u2019S SEE IT.', 960, 500, 170, vo, 203.8, 204.95, { hi: 'SEE' });
  // ---- REACTION + HONESTY
  ([[207.5, 211.3, '1', '"THOSE ARE SH*T"', 'I POLITELY DISAGREE'], [213.2, 215.3, '2', 'WHAT THE HELL?', 'HOW DID AN AI MAKE THAT'], [217.2, 219.8, '3', 'HOW CAN I MAKE THAT?', '']] as [number, number, string, string, string][]).forEach(([a, b, n, s, sub]) => {
    const k = env(vo, a, b + 0.2, 0.12, 0.15); if (k <= 0) return; c.save(); c.globalAlpha = k * 0.9; c.font = FONT(900, 420); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,216,74,0.18)'; c.fillText(n, 960, 520); c.restore();
    slam2(c, s, 960, 500, 110, vo, a, b + 0.2, { sub: vo > a + 1.2 ? sub : '' });
  });
  if (vo > 207.2 && vo < 220.0) hideCaps = true;
  slam2(c, 'IT\u2019S NOT ONE PROMPT.', 960, 520, 140, vo, 220.2, 222.4, { hi: 'NOT' });
  chatPanel(c, 360, 170, 1200, 720, CHAT2, vo, 222.4, 228.0);
  if (vo > 222.4 && vo < 228) hideCaps = true;
  if (vo > 227.8 && vo < 237.0) {
    slam2(c, 'TOOLS · SKILLS · AN ANIMATION SYSTEM BUILT FOR AI', 960, 150, 52, vo, 227.9, 237.0, {});
    SKILLS.forEach((sk, i) => { const a = 228.6 + i * 0.45; const k = env(vo, a, 237.0, 0.15, 0.2); if (k <= 0) return;
      c.save(); c.globalAlpha = k; const x = 300 + (i % 2) * 700, y = 300 + Math.floor(i / 2) * 120;
      c.fillStyle = C.panel; rr(c, x, y, 620, 90, 16); c.fill(); c.fillStyle = C.cyan; rr(c, x, y, 12, 90, 6); c.fill();
      c.font = MONO(34); c.fillStyle = C.paper; c.textBaseline = 'middle'; c.fillText(`${sk}/SKILL.md`, x + 36, y + 46); c.restore(); });
    hideCaps = true;
  }
  slam2(c, 'NOT PERFECT. YET.', 960, 500, 150, vo, 237.4, 243.6, { hi: 'YET.' });
  if (vo > 244.4 && vo < 256.4) {
    const k = env(vo, 244.4, 256.4, 0.2, 0.2); c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, 0, 1920, 1080); c.restore();
    slam2(c, 'CLAUDE OPUS 5.5', 960, 430, 150, vo, 244.6, 256.4, { hi: 'OPUS 5.5', hiCol: '#ff9a62', sub: 'EVERYTHING IN THIS VIDEO' });
    slam2(c, 'OTHERS: GPT SOL 6.2 · SONNET (CHEAPER) · YOU NEED A STRONG MODEL FOR 3D', 960, 720, 40, vo, 249.0, 256.4, {}); hideCaps = true;
  }
  if (vo > 257.2 && vo < 266.2) {
    const k = env(vo, 257.2, 266.2, 0.2, 0.2); const e = back((vo - 257.2) / 0.35);
    c.save(); c.globalAlpha = k; c.translate(960, 470); c.scale(e, e); c.fillStyle = C.panel; rr(c, -560, -170, 1120, 340, 30); c.fill(); c.strokeStyle = C.paper; c.lineWidth = 4; rr(c, -560, -170, 1120, 340, 30); c.stroke();
    c.font = FONT(900, 34); c.fillStyle = C.dim; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GITHUB · LINK IN THE DESCRIPTION', 0, -90);
    c.font = MONO(64); c.fillStyle = C.paper; c.fillText('fx-studio-demos', 0, 0); c.font = FONT(700, 32); c.fillStyle = C.cyan; c.fillText('spiderverse · arcane · prime noah scenes', 0, 90); c.restore();
    slam2(c, 'FIRST DRAFTS. MORE COMING.', 960, 820, 64, vo, 262.4, 266.2, { hi: 'MORE' }); hideCaps = true;
  }
  if (vo > 266.3) { slam2(c, 'THANKS FOR WATCHING', 960, 380, 90, vo, 266.3, 280, {}); subscribe(c, 960, 600, vo, 266.6, 280); hideCaps = true; }
  captions(c, vo, W.words, W.phrases, { hide: hideCaps || vo < 0 });
}
