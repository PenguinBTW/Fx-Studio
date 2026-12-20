// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// 9:16 SHORT trailer for the long-form ("Can AI make edits?"): 39.4 s, the user's VO excerpts, instant hook, 1–3 word text,
// everything inside the shorts safe core (x 60–886, y 288–1440). Background shader: full-bleed "cover" crops or a sharp 16:9
// "band" over its own blurred fill. 2D layer: hook text, word captions, code/waveform graphics, stamps, CTA.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import WORDS_ from '../longform/words.json';
import SONG from '../spiderverse/audio/analysis/superhero.json';
import { C, FONT, MONO, HERO, env, easeOut, back, clamp01, codePanel, waveform, bubble, stamp, rr } from '../longform/gfx';
import { slam2 } from '../longform/titles';
import { doodle, scrawl, boilFrame, PINK, BLUE, CYAN } from '../arcane/handdrawn';

const W = WORDS_ as unknown as { words: [number, number, string][] };
// short time T → VO time: [T0, voA, voB]
export const VO: [number, number, number][] = [
  [0.15, 1.2, 6.3], [5.6, 66.0, 68.62], [20.8, 141.4, 144.84], [25.2, 190.6, 197.2], [36.75, 220.1, 222.36],
];
export const DUR = 40.2;
const voAt = (t: number) => { for (const [T0, a, b] of VO) if (t >= T0 && t < T0 + (b - a)) return a + (t - T0); return -1; };

interface Bg { id: string; s: number; mode: 0 | 1; cx?: number; blur?: number; dark?: number; zoom?: number }
const SRC: Record<string, [string, number]> = { // id → [path, aspect]
  svs: ['lfshort/lfs_svshort', 9 / 16], arcA: ['lfshort/lfs_arc_a', 16 / 9], arcB: ['lfshort/lfs_arc_b', 16 / 9], sv1: ['lfshort/lfs_sv1', 16 / 9], sv7: ['longform/lf_sv7', 16 / 9],
};
function bg(t: number): Bg {
  if (t < 2.1) return { id: 'arcA', s: 1.5 + t * 0.45, mode: 0, cx: 0.45 };
  if (t < 4.23) return { id: 'arcB', s: 3.0 + (t - 2.1) * 0.6, mode: 0, cx: 0.42 };
  if (t < 20.58) return { id: 'svs', s: t - 4.17, mode: 0 };                                   // dives → wall → drop → the play, through the pop-up book
  if (t < 24.25) return { id: 'arcA', s: 0.2 + (t - 20.58) * 0.3, mode: 0, cx: 0.5, blur: 1, dark: 0.55 };
  if (t < 25.2) return { id: 'arcA', s: 1.3, mode: 0, cx: 0.5, blur: 1, dark: 0.8 };
  if (t < 31.8) return { id: 'arcA', s: 0.6 + (t - 25.2) * 0.21, mode: 1, blur: 1, dark: 0.45 };
  if (t < 32.0) return { id: 'arcA', s: 2.216 + (t - 31.93), mode: 1, blur: 1, dark: 0.45 };
  if (t < 36.6) return { id: 'arcA', s: 2.286 + (t - 32.0), mode: 0, cx: 0.5 };
  return { id: 'arcB', s: 2.0 + (t - 36.6) * 0.5, mode: 0, cx: 0.42, blur: t > 39.0 ? 1 : 0.6, dark: t > 39.0 ? 0.6 : 0.4 };
}
const HARD = [2.1, 4.23, 20.58, 24.25, 25.2, 31.8, 32.0, 36.6, 39.0];
// white flashes only where the music hits: the hook beats and the two drops
const FLASH = [8.27, 31.93];

const BV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BF = `precision highp float; varying vec2 vUv; uniform sampler2D uT; uniform float uAR, uMode, uCx, uZoom, uBlur, uDark, uFlash;
vec3 cover(vec2 uv, float blur){ float fx = min(1.0, 0.5625 / uAR); vec2 q = vec2(uCx + (uv.x - 0.5) * fx / uZoom, 0.5 + (uv.y - 0.5) / uZoom);
  if (blur <= 0.0) return texture2D(uT, q).rgb; vec3 c = vec3(0.0); for (int i = 0; i < 20; i++) { float a = float(i) * 2.39996; float d = sqrt(float(i) / 20.0) * blur * 0.03; c += texture2D(uT, q + vec2(cos(a) / uAR, sin(a)) * d).rgb; } return c / 20.0; }
void main(){
  vec3 c;
  if (uMode < 0.5) { c = cover(vUv, uBlur); c *= 1.0 - uDark; }
  else { c = cover(vUv, 1.0) * 0.42; float bh = 0.5625 * 0.5625; float y0 = 0.5 - bh / 2.0;
    if (vUv.y > y0 && vUv.y < y0 + bh) { vec2 q = vec2(0.5 + (vUv.x - 0.5) / uZoom, 0.5 + ((vUv.y - y0) / bh - 0.5) / uZoom); c = texture2D(uT, q).rgb; }
    float e = min(abs(vUv.y - y0), abs(vUv.y - y0 - bh)); c = mix(c, vec3(1.0), smoothstep(0.003, 0.0, e) * 0.9); }
  c += uFlash; gl_FragColor = vec4(c, 1.0);
}`;
interface St { src: Record<string, FootageSource>; mat: THREE.ShaderMaterial }
const ST = new WeakMap<SceneContext, St>();
const RMS = (SONG as unknown as { envelopes: { fps: number; rms: number[] } }).envelopes;
const CODE = ["sh({ t0: DROP, a: V('b_jinx_gun'),", "  zoom: 1.5, slam: 0.2 });", "const ribbons = curves.map(", "  (cv) => new TubeGeometry(cv));", "doodle(c, 'monkey', { col: PINK });", "explosion(c, 960, 560, 420, lt);"];

export default defineScene({
  id: 'lfshort',
  async setup(ctx: SceneContext) {
    const src: Record<string, FootageSource> = {};
    for (const [k, [p]] of Object.entries(SRC)) src[k] = await FootageSource.load(`footage/${p}`, 8);
    const mat = new THREE.ShaderMaterial({ vertexShader: BV, fragmentShader: BF, depthTest: false, depthWrite: false, uniforms: { uT: { value: null }, uAR: { value: 1 }, uMode: { value: 0 }, uCx: { value: 0.5 }, uZoom: { value: 1 }, uBlur: { value: 0 }, uDark: { value: 0 }, uFlash: { value: 0 } } });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; q.renderOrder = -10; ctx.scene3D.add(q);
    ST.set(ctx, { src, mat });
  },
  async prepare(ctx: SceneContext, a: number, b: number) {
    const st = ST.get(ctx); if (!st) return; const want = new Map<string, number>();
    for (let t = a; t <= b + 1e-6; t += 1 / 60) { const g = bg(t); want.set(`${g.id}@${Math.round(g.s * 30)}`, g.s); }
    await Promise.all([...want].map(([k, s]) => st.src[k.split('@')[0]!]!.prefetch(s, s)));
  },
  render(ctx: SceneContext, f: Frame, out) {
    const st = ST.get(ctx)!; const t = f.lt; const g = bg(t); const u = st.mat.uniforms;
    const last = HARD.filter((h) => t >= h).pop() ?? -9; const since = t - last;
    u.uT!.value = st.src[g.id]!.frame(g.s); u.uAR!.value = SRC[g.id]![1]; u.uMode!.value = g.mode; u.uCx!.value = g.cx ?? 0.5;
    u.uZoom!.value = (g.zoom ?? 1) * (1 + (FLASH.includes(last) ? 0.12 : 0.06) * Math.exp(-since / 0.12)) * (1 + 0.02 * since); u.uBlur!.value = g.blur ?? 0; u.uDark!.value = g.dark ?? 0;
    const lf = FLASH.filter((h) => t >= h).pop() ?? -9; u.uFlash!.value = 0.42 * Math.exp(-(t - lf) / 0.05);
    const c = ctx.layer2d.ctx; c.clearRect(0, 0, 1080, 1920); HERO.on = false;
    draw(c, t);
    ctx.flush(out, true);
    return { toneMap: 'legacy', exposure: 1.0, bloom: 0.2, bloomThreshold: 0.85, halation: 0.05, grain: 0.02, vignette: 0.15, ca: 0 };
  },
});

/** Word captions for the current VO excerpt: 1–3 words at a time, centred low in the safe core. */
function caps(c: CanvasRenderingContext2D, t: number) {
  if (HERO.on) return; const v = voAt(t); if (v < 0) return;
  const ws = W.words; const i = ws.findIndex(([a, b]) => v >= a - 0.05 && v < b + 0.12); if (i < 0) return;
  const g0 = i - (i % 3); const grp = ws.slice(g0, g0 + 3).filter(([a]) => a < v + 0.6 && a > ws[g0]![0] - 0.01);
  c.save(); c.font = FONT(900, 92); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const line = grp.map((w) => w[2].toUpperCase()).join(' '); let px = 92; while (c.measureText(line).width > 820 && px > 50) { px -= 4; c.font = FONT(900, px); }
  const pop = 1 + 0.1 * Math.exp(-(v - ws[i]![0]) / 0.07);
  c.translate(540, 1240); c.scale(pop, pop); c.lineWidth = 16; c.strokeStyle = '#000'; c.strokeText(line, 0, 0);
  c.fillStyle = C.paper; c.fillText(line, 0, 0);
  const cur = ws[i]![2].toUpperCase(); const before = grp.slice(0, grp.findIndex((w) => w === ws[i])).map((w) => w[2].toUpperCase() + ' ').join('');
  const W0 = c.measureText(line).width, xb = c.measureText(before).width; c.textAlign = 'left'; c.fillStyle = C.yellow; c.fillText(cur, -W0 / 2 + xb, 0);
  c.restore();
}
/** Draw a 1920x1080-designed component scaled into the portrait core at a given y. */
function scaled(c: CanvasRenderingContext2D, y: number, fn: () => void, s = 0.5625) { c.save(); c.translate(0, y); c.scale(s, s); fn(); c.restore(); }

/** slam2 that always fits inside the safe core (max 780 px wide). */
function fit(c: CanvasRenderingContext2D, text: string, px: number) { c.save(); c.font = FONT(900, px); const w = c.measureText(text).width * (1 + 0.02 * text.length / 4) ; c.restore(); return w > 840 ? Math.floor(px * 840 / w) : px; }
function draw(c: CanvasRenderingContext2D, t: number) {
  const bf = boilFrame(t); const X = 540; // true centre (text fits inside 110..970)
  const slamF = (cc: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, tt: number, t0: number, t1: number, o: Parameters<typeof slam2>[8] = {}) => slam2(cc, text, x, y, fit(cc, text, px), tt, t0, t1, o);
  const label = (txt: string, t0: number, t1: number) => { const k = env(t, t0, t1, 0.25, 0.3); if (k <= 0) return; c.save(); c.globalAlpha = k; c.font = FONT(900, 46); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = '#000'; c.strokeText(txt, X, 330); c.fillStyle = C.paper; c.fillText(txt, X, 330); c.restore(); };
  // hook: the question from frame 0, over the two most striking shots
  if (t < 4.23) { slamF(c, 'AI MADE', X, 470, 150, t, 0.0, 4.2, { hi: 'AI' }); slamF(c, 'THIS?', X, 640, 190, t, 0.06, 4.2, {}); HERO.on = false; }
  // "it never even listens to the music. It measures it." over the dives and the wall, the drop right after
  if (t >= 5.6 && t < 8.33) { slamF(c, "CAN'T HEAR", X, 420, 120, t, 5.7, 7.45, { hi: 'HEAR' }); slamF(c, 'THE MUSIC', X, 560, 120, t, 5.8, 7.45, {});
    slamF(c, 'IT MEASURES', X, 440, 116, t, 7.5, 8.3, { hi: 'MEASURES' }); slamF(c, 'IT.', X, 580, 150, t, 7.6, 8.3, {}); }
  if (t >= 8.27 && t < 20.58) { label('SPIDER-VERSE \u00b7 MADE BY AI', 8.9, 11.8); HERO.on = true; }
  // the Arcane half
  if (t >= 20.58 && t < 24.25) { slamF(c, 'GO', X, 760, 150, t, 22.96, 24.22, {}); slamF(c, 'HARDER.', X, 930, 180, t, 23.24, 24.22, { hi: 'HARDER.', hiCol: C.pink }); }
  if (t >= 24.25 && t < 25.2) { HERO.on = true;
    scrawl(c, 'Arcane', X, 860, 230, { col: PINK, on: (t - 24.25) * 3, boil: bf, outline: '#14030c', glow: 1.3, rot: -0.07 });
    doodle(c, 'monkey', 800, 560, 90, { w: 9, col: PINK, boil: bf, on: (t - 24.4) * 3, glow: 1, seed: 2 }); doodle(c, 'star', 260, 600, 60, { w: 8, col: BLUE, boil: bf, on: (t - 24.4) * 3, glow: 1, seed: 3 }); }
  if (t >= 25.2 && t < 31.8) bubble(c, 110, 330, 'the cracks pull out of the frame into 3D, young Jinx running along them', t, 25.5, 31.8, { who: 'MY CHALLENGE', w: 800 });
  if (t >= 31.8 && t < 36.6) { label('ARCANE \u00b7 MADE BY AI', 32.6, 35.4); HERO.on = true; }
  if (t >= 36.6 && t < 39.0) { slamF(c, 'NOT ONE', X, 760, 150, t, 38.35, 38.98, {}); slamF(c, 'PROMPT.', X, 930, 170, t, 38.45, 38.98, { hi: 'PROMPT.' }); }
  if (t >= 39.0) {
    HERO.on = true; slamF(c, 'FULL VIDEO', X, 700, 130, t, 39.0, 42, { hi: 'FULL' });
    const k = clamp01((t - 39.15) / 0.2); c.save(); c.globalAlpha = k; c.font = FONT(900, 64); c.textAlign = 'center'; c.fillStyle = C.paper; c.strokeStyle = '#000'; c.lineWidth = 10; c.strokeText('LINKED BELOW', X, 860); c.fillText('LINKED BELOW', X, 860);
    const bob = Math.sin(t * 8) * 16; c.fillStyle = C.yellow; c.beginPath(); c.moveTo(X - 60, 980 + bob); c.lineTo(X + 60, 980 + bob); c.lineTo(X, 1080 + bob); c.closePath(); c.fill(); c.restore();
  }
  if (t < 5.3) caps(c, t); // captions only in the hook: elsewhere the slam/bubble IS the text, never both
  void MONO; void rr; void back; void easeOut; void CYAN;
}
