// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Spider-Verse v4 (PLAN_v4_gemini.md): "Superhero (Heroes & Villains)", 117 BPM, 16 bars, drop at edit 8.20 (song 8.33).
// Every cut sits on a tier-1 accent (accents_v4.json), every clip's ACTION PEAK (anchors_v4.json) lands on its hit through a
// V-curve speed ramp (slam-in 450% -> valley -> whip-out), tier-2 accents fire micro events only. Layers per frame:
//   background FULL compositor quad (footage, panels, stencil portal, slash split, clone echoes, ink frames, roto text)
//   + 3D overlays (screen wall, glass shards, zine page with Hobie roto and 3D text, sprites).
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import { canvasTex } from '../child_lock_lab/lib/kit';
import { doodle, scrawl, explosion, stroke, contourOf, boilFrame, PINK, BLUE, PURPLE, CYAN, GOLD, CHALK } from './handdrawn';
import { buildCrackWorld, updateCrackWorld, type CrackWorld } from './crackworld';
import { buildChalk, updateChalk, buildStack, updateStack, buildSplit, updateSplit, type ChalkWorld, type StackWorld, type SplitWorld } from './worlds';
import ACC from './accents.json';
import ANC from './anchors.json';
import PORT_ from './portals.json';
import LBX_ from './letterbox.json';
import TRK_ from './track.json';
const TRK = TRK_ as unknown as Record<string, { fps: number; x: number[] }>;
const trackX = (id: string, t: number) => { const tr = TRK[id.replace(/_s$/, '')]; if (!tr || !tr.x.length) return 0.5; const f = t * tr.fps, i = Math.max(0, Math.min(tr.x.length - 1, Math.floor(f))), j = Math.min(tr.x.length - 1, i + 1), u = f - Math.floor(f); return tr.x[i]! * (1 - u) + tr.x[j]! * u; };
const LBX = LBX_ as unknown as Record<string, [number, number]>;
/** Minimum zoom that hides the clip's letterbox bars (+ the watermark crop). */
const lbZoom = (id: string) => { const b = LBX[id.replace(/_s$/, '')] ?? [0, 0]; const need = 1 / Math.max(0.3, 1 - 2 * Math.max(b[0], b[1])) + 0.03; return Math.max(/^[ab]_/.test(id) ? 1.5 : 1.2, need); }; // a_/b_ = Netflix trailers: logo inside the picture
const PORT = PORT_ as unknown as Record<string, { kind: string; th: number; c: [number, number]; s: number }>;
const KIND: Record<string, number> = { matte: 0, dark: 1, bright: 2, iris: 3 };

// ------------------------------------------------------------------ musical time
const A = ACC as unknown as { beat: number; bar: number; tier1: number[]; tier2: number[]; deadStop: [number, number]; end: number };
const BEAT = A.beat, BAR = A.bar, DROP = 6.216, END = 43.66;
const ALL = [...A.tier1, ...A.tier2].sort((x, y) => x - y);
/** Grid time (bar m, beat b) snapped to the nearest detected accent within 80 ms: cuts sit on the real hits, not the metronome. */
const G = (m: number, b = 1) => { const g = DROP + (m - 5) * BAR + (b - 1) * BEAT; if (g < DROP + 0.05) return g; let best = g, d = 0.08; for (const t of ALL) if (Math.abs(t - g) < d) { d = Math.abs(t - g); best = t; } return best; };
/** Snap a grid time to the nearest detected tier-1 accent within 70 ms (the real hit), else keep the grid. */
const H = (m: number, b = 1) => { const g = G(m, b); let best = g, d = 0.07; for (const t of A.tier1) if (Math.abs(t - g) < d) { d = Math.abs(t - g); best = t; } return best; };
const T2 = A.tier2;
const imp = (list: number[], e: number, tau: number) => { let v = 0; for (const t of list) { if (t > e + 1e-4) break; v = Math.max(v, Math.exp(-(e - t) / tau)); } return v; };
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 4);
const easeIn = (x: number) => Math.pow(clamp01(x), 3);
const F = 1 / 60;
const ANCH = ANC as Record<string, { dur: number; peaks: number[]; vin: number[]; vout: number[] }>;

// ------------------------------------------------------------------ V-curve time remap
/** Source time for a shot [t0,t1]: slam in at `sIn`x decaying to `v`x, whip out to `sOut`x; source anchor `a` lands at `hit`. */
function vcurve(id: string, t0: number, t1: number, a: number, hit = t0, o: { v?: number; sIn?: number; sOut?: number } = {}) {
  const sIn = o.sIn ?? 4.5, sOut = o.sOut ?? 5, k1 = 0.06, k2 = 0.045;
  const D = (ANCH[id]?.dur ?? 2) - 0.05;
  const integ = (t: number, v: number) => v * (t - t0) + (sIn - v) * k1 * (1 - Math.exp(-(t - t0) / k1)) + (sOut - v) * k2 * (Math.exp(-(t1 - t) / k2) - Math.exp(-(t1 - t0) / k2));
  // pick the valley speed so the whole shot fits inside the clip, never below 0.08x
  let v = o.v ?? 0.3;
  const need = (vv: number) => integ(t1, vv);
  const avail = D;
  if (need(v) > avail) v = Math.max(0.08, v * avail / need(v));
  const off = a - integ(hit, v);
  const start = Math.max(0, Math.min(off, D - need(v)));
  return (t: number) => Math.min(D, Math.max(0, start + integ(Math.min(t1, Math.max(t0, t)), v)));
}
const lin = (s0: number, sp: number, t0: number) => (t: number) => s0 + (t - t0) * sp;
const peak = (id: string, k = 0) => ANCH[id]?.peaks[k] ?? (ANCH[id]?.dur ?? 1) * 0.5;

// ------------------------------------------------------------------ shot list
type Tr = 'zoom' | 'whipL' | 'whipR' | 'whipU' | 'whipD' | 'spin' | 'pull' | 'flash' | 'none';
interface Lay { id: string; src: (t: number) => number; m?: boolean }
interface Shot {
  t0: number; t1: number; a: Lay; b?: Lay; c?: Lay; d?: Lay;
  mode?: 'full' | 'panels2' | 'panels4' | 'stencil' | 'slash' | 'echo' | 'void' | 'pip' | 'dive' | 'parallax' | 'break';
  par?: number; hop?: number; sprite?: (lt: number, d: number) => [number, number, number, number];
  /** Hand-drawn overlay for this shot (logical 1920x1080 canvas, drawn on top of the graded frame). */
  draw?: (c: CanvasRenderingContext2D, e: number, lt: number, d: number, h: DrawHelp) => void;
  zoom?: number; cx?: number; cy?: number; hitAt?: number; slam?: number; tin?: Tr; tout?: Tr;
  fx?: (e: number, lt: number, d: number) => Record<string, number>;
  text?: { s: string; px: number; y?: number; t0?: number; behind?: boolean };
}
let PORTRAIT = false;
const BOOK_ON = false, MOSAIC_ON = false, SHATTER_ON = false;
const STACK: [string, number][] = [['s_powder_small', 0.3], ['s_vi_leave', 0.2], ['a_powder', 0.3], ['s_powder_face', 0.5], ['s_jinx_tea', 0.5], ['s_vi_tea2', 0.5]];
interface DrawHelp { chalk: (id: string, col: string, on: number) => void }
const S: Shot[] = [];
const sh = (s: Shot) => S.push(s);
const V = (id: string, t0: number, t1: number, a = peak(id), o: Parameters<typeof vcurve>[5] = {}, m = false, hit = t0): Lay => ({ id, src: vcurve(id, t0, t1, a, hit, o), m });
const P = (id: string, s0: number, sp: number, t0: number, m = false): Lay => ({ id, src: lin(s0, sp, t0), m });

// ---- ARCANE v2 (PLAN.md "v2 BAR MAP"): a Jinx story at the references' pace, with 4 set pieces where it goes crazy.
const M = (l: Lay): Lay => ({ ...l, m: true });
const BF = (e: number) => boilFrame(e);
/** Burst shot: tiny, ends on a 2-frame white flash frame (the references' drop language). */
const burst = (t0: number, t1: number, id: string, o: Partial<Shot> = {}) => sh({ t0, t1, a: P(id, Math.max(0, peak(id) - 0.08), 0.7, t0), zoom: 1.25, slam: 0.18, tin: 'none', tout: 'none',
  fx: (e, lt, d) => ({ flash: lt > d - 2 * F ? 1 : 0 }), ...o });
// BUILD bars 1–3: long holds on the story (Powder crying, Vi and Powder in the fire, Jinx's pink eyes), slow pushes
sh({ t0: 0, t1: G(2, 1), a: M(P('s_powder_small', 0.1, 0.55, 0)), zoom: 1.3, tin: 'none', tout: 'none', fx: (e, lt) => ({ fadeIn: sm(0, 0.25, lt), drift: 0.06 }) });
sh({ t0: G(2, 1), t1: G(3, 1), a: P('s_vi_leave', 0.1, 0.6, G(2, 1)), zoom: 1.3, tin: 'none', tout: 'none', fx: () => ({ drift: 0.07, warm: 0.5 }) });
sh({ t0: G(3, 1), t1: G(4, 1), a: P('s_jinx_pinkeyes', 0.0, 0.3, G(3, 1)), zoom: 1.3, tin: 'none', tout: 'none', fx: () => ({ drift: 0.09 }),
  draw: (c, e, lt, d) => { const bf = BF(e); doodle(c, 'crack', 700, 520, 260, { w: 5, col: CYAN, boil: bf, on: lt / d * 1.2, glow: 1.2, seed: 5, chalk: 0.2 }); } });
// bar 4 + drop: SET PIECE A, the hex cracks (3D overlay crackworld.ts); background void
sh({ t0: G(4, 1), t1: DROP + 0.42, a: P('s_blue_boom2', 0.2, 0.5, G(4, 1)), mode: 'void', tin: 'none', tout: 'none' });
// DROP burst: Jinx firing, then tiny shots with white flash frames
sh({ t0: DROP + 0.42, t1: G(5, 3), a: M(V('b_jinx_gun', DROP + 0.42, G(5, 3), peak('b_jinx_gun'), { v: 0.3 })), zoom: 1.5, slam: 0.2, tin: 'none', tout: 'none', fx: (e, lt, d) => ({ flash: lt > d - 2 * F ? 1 : 0 }) });
['b_pink_laser', 'c_laser', 'e_gun', 'h_jinx_elec', 'c_orange_boom', 's_jinx_scream2', 's_monster', 'b_explode'].forEach((id, i) => burst(G(5, 3 + i * 0.5), G(5, 3.5 + i * 0.5), id));
// VERSE bars 7–10: one shot per vocal phrase (~1 bar), the hallucinations creeping in
sh({ t0: G(7, 1), t1: G(8, 1), a: M(V('s_jinx_cry', G(7, 1), G(8, 1), 0.5, { v: 0.35 })), zoom: 1.3, slam: 0.15, tin: 'flash', tout: 'none' });
sh({ t0: G(8, 1), t1: G(8, 3), a: P('s_mylo_ghost', 0.0, 0.5, G(8, 1)), zoom: 1.3, slam: 0.2, tin: 'none', tout: 'none', hop: 4 });
sh({ t0: G(8, 3), t1: G(9, 1), a: P('s_neon_eyes', 0.0, 0.6, G(8, 3)), zoom: 1.25, slam: 0.15, tin: 'none', tout: 'none' });
sh({ t0: G(9, 1), t1: G(10, 1), a: P('s_jinx_eyes_blue', 0.0, 0.45, G(9, 1)), zoom: 1.3, slam: 0.1, tin: 'none', tout: 'none', fx: () => ({ drift: 0.08 }) });
sh({ t0: G(10, 1), t1: G(10, 3), a: P('s_monster2', 0.0, 0.5, G(10, 1)), zoom: 1.25, slam: 0.22, tin: 'flash', tout: 'none' });
sh({ t0: G(10, 3), t1: G(11, 1), a: P('s_ghost2', 0.0, 0.5, G(10, 3)), zoom: 1.25, slam: 0.15, tin: 'none', tout: 'none' });
// bars 11–12: SET PIECE B, chalk memories (s_crying) — placeholder until chalkworld.ts: chalk contour + ghosts
sh({ t0: G(11, 1), t1: G(13, 1), a: P('s_crying', 0.3, 0.6, G(11, 1)), mode: 'void', tin: 'none', tout: 'none' });
// bars 13–14: the tea party, held
sh({ t0: G(13, 1), t1: G(14, 1), a: M(P('s_vi_tea', 0.2, 0.5, G(13, 1))), zoom: 1.3, tin: 'none', tout: 'none', fx: () => ({ drift: 0.06 }) });
sh({ t0: G(14, 1), t1: G(15, 1), a: M(P('s_jinx_tea', 0.3, 0.5, G(14, 1))), zoom: 1.3, tin: 'none', tout: 'none', fx: () => ({ drift: 0.06 }) });
// bars 15–16: SET PIECE C, memory stack (placeholder: mosaic slams until stackworld.ts)
sh({ t0: G(15, 1), t1: G(17, 1), a: P('s_powder_face', 0.2, 0.5, G(15, 1)), mode: 'void', tin: 'none', tout: 'none' });
// bars 17–18: SECOND BURST, Vi vs Jinx
['c_vi_blue', 'b_vi_punch', 'c_jinx_angry', 'd_vi_punch', 'c_vi_jinx', 'e_ekko_kick', 'c_green_boom', 'b_vi_gaunt'].forEach((id, i) => burst(G(17, 1 + i), G(17, 2 + i), id, { slam: 0.28 }));
// BODY bars 19–24: phrase shots: the fight story + Paint the Town Blue
sh({ t0: G(19, 1), t1: G(20, 1), a: M(V('c_jinx_close', G(19, 1), G(20, 1), peak('c_jinx_close'), { v: 0.3 })), zoom: 1.25, slam: 0.2, tin: 'flash', tout: 'none' });
sh({ t0: G(20, 1), t1: G(21, 1), a: P('f_jinx_blue', 0.2, 0.6, G(20, 1)), zoom: 1.2, slam: 0.15, tin: 'none', tout: 'none' });
sh({ t0: G(21, 1), t1: G(21, 3), a: P('f_wall', 0.2, 0.8, G(21, 1)), zoom: 1.2, slam: 0.15, tin: 'none', tout: 'none' });
sh({ t0: G(21, 3), t1: G(22, 1), a: P('f_x', 0.1, 0.8, G(21, 3)), zoom: 1.2, slam: 0.2, tin: 'none', tout: 'none' });
sh({ t0: G(22, 1), t1: G(23, 1), a: P('f_scream', 0.0, 0.5, G(22, 1)), zoom: 1.2, slam: 0.25, tin: 'flash', tout: 'none' });
sh({ t0: G(23, 1), t1: G(24, 1), a: M(P('s_jinx_pink', 0.3, 0.6, G(23, 1))), zoom: 1.25, slam: 0.1, tin: 'none', tout: 'none' });
sh({ t0: G(24, 1), t1: G(25, 1), a: M(V('e_jinx_swing', G(24, 1), G(25, 1), peak('e_jinx_swing'), { v: 0.28 })), zoom: 1.2, slam: 0.25, tin: 'flash', tout: 'none' });
// bars 25–26: SET PIECE D, sisters split (placeholder: panels2 until splitworld.ts)
sh({ t0: G(25, 1), t1: G(27, 1), a: P('c_vi_red', 0.2, 0.4, G(25, 1)), mode: 'void', tin: 'none', tout: 'none' });
// bars 27–28: Jinx alone, held, into black on the breakdown
sh({ t0: G(27, 1), t1: END, a: M(V('c_jinx_light', G(27, 1), END - 0.35, peak('c_jinx_light'), { v: 0.16, sOut: 1 })), zoom: 1.25, slam: 0.2, tin: 'flash', tout: 'none',
  text: { s: 'ARCANE', px: 250, y: 0.15, t0: G(27, 1) + 0.4, behind: true }, fx: (e, lt, d) => ({ toBlack: sm(d - 0.4, d - 0.05, lt) }) });

const shotAt = (e: number) => S.find((s) => e >= s.t0 && e < s.t1) ?? S[S.length - 1]!;
const IDS = [...new Set(S.flatMap((s) => [s.a, s.b, s.c, s.d].filter(Boolean).map((l) => l!.id)).concat(['a_jinx_eyes', 'd_vi_punch', 'c_boom3', 'e_jinx_run', 'b_wanted', 's_blue_boom2', 's_powder_run2', 'b_jinx_gun', 's_crying', 's_mylo_ghost', 's_ghost2', 's_vi_tea', 's_powder_small', 's_vi_leave', 'a_powder', 's_powder_face', 's_jinx_tea', 's_vi_tea2', 'c_vi_red', 'c_jinx_blue', 'c_jinx_light']))];
const MOSAIC = ['e_fight', 'c_laser', 'e_board', 'c_vi_blue', 'e_jinx_run', 'b_vi_punch', 'd_vi_punch', 'e_ekko_kick', 'c_orange_boom'];
const WALL = ['b_wanted', 'a_piltover', 'b_tower', 'b_council', 'a_airship', 'g_mel', 'a_jayce', 'b_jinx_neon', 'f_graffiti', 'f_x', 'f_skull', 'f_tag', 'e_jinx_face', 'c_jinx_blue', 'b_jinx_gun', 'a_powder', 'h_fishbones', 'b_pink_laser', 'c_green_boom', 'b_hex_glow', 'g_gold', 'b_explode', 'd_red', 'a_fire'];

// ------------------------------------------------------------------ the FULL compositor shader
const FRAG = /* glsl */ `
precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB, uC, uD, uMA, uMB, uMD, uE1, uE2, uE3, uME1, uME2, uME3, uText, uFront;
uniform vec4 uPA, uPB, uSprT; uniform float uFAR, uZB2; uniform float uThA, uThB, uDiveK, uHasC, uS1, uS2, uS3, uSprOn, uHop, uParZ; uniform vec2 uPar;
uniform float uMode, uZoom, uRot, uZB, uRGB, uFlash, uInk, uHasM, uTime, uSplit, uSlide, uSlash, uStencil, uEcho, uTint, uWarm, uPastel, uDrain, uGlow, uGlowBehind, uTextBehind, uBlack, uLines, uSense, uFade, uCrimson, uNeg, uVoid;
uniform vec2 uC0, uShake, uDB, uRes, uSenseP;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 mir(vec2 q) { return abs(mod(q + 1.0, 2.0) - 1.0); }
vec2 xf(vec2 uv, float zoom, float rot, vec2 c) { float ar = uRes.x / uRes.y; vec2 p = (uv - 0.5) * vec2(ar, 1.0); float cs = cos(rot), sn = sin(rot); p = mat2(cs, -sn, sn, cs) * p / zoom; p.x /= uFAR; return p + c; }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 samp(sampler2D t, vec2 uv) {
  vec2 dir = uv - uC0; vec3 col = vec3(0.0); float N = 1.0 + floor(clamp(uZB + length(uDB) * 10.0, 0.0, 1.0) * 12.0);
  for (int i = 0; i < 13; i++) { if (float(i) >= N) break; float k = float(i) / max(1.0, N - 1.0) - 0.5; vec2 q = uv - dir * uZB * 0.35 * (k + 0.5) - uDB * k; vec2 m = dir * uRGB + vec2(uRGB * 0.3, 0.0);
    col += vec3(texture2D(t, mir(q + m)).r, texture2D(t, mir(q)).g, texture2D(t, mir(q - m)).b); }
  return col / N;
}
float matte(sampler2D t, vec2 uv) { return smoothstep(0.3, 0.7, texture2D(t, mir(uv)).r); }
vec3 inkify(sampler2D t, vec2 uv) {
  vec2 px = vec2(1.6) / uRes;
  float gx = lum(texture2D(t, mir(uv + vec2(px.x, 0.0))).rgb) - lum(texture2D(t, mir(uv - vec2(px.x, 0.0))).rgb);
  float gy = lum(texture2D(t, mir(uv + vec2(0.0, px.y))).rgb) - lum(texture2D(t, mir(uv - vec2(0.0, px.y))).rgb);
  float e = smoothstep(0.06, 0.18, length(vec2(gx, gy)));
  float l = lum(texture2D(t, mir(uv)).rgb);
  vec3 c = vec3(step(0.32, l)); c = mix(c, vec3(0.0), e);
  return c;
}
float pmask(float kind, float th, sampler2D t, sampler2D mt, vec2 q, vec2 c, float s) {
  float ar = uRes.x / uRes.y; float d = length((q - c) * vec2(ar, 1.0));
  float lim = 1.0 - smoothstep(s * 0.55, s * 0.95, d);
  if (kind < 0.5) return smoothstep(0.3, 0.7, texture2D(mt, mir(q)).r);
  if (kind < 1.5) return (1.0 - smoothstep(th * 0.6, th, lum(texture2D(t, mir(q)).rgb))) * lim;
  if (kind < 2.5) return smoothstep(th, th + 0.08, lum(texture2D(t, mir(q)).rgb)) * lim;
  return 1.0 - smoothstep(s * 0.45, s * 0.5, d);
}
void main() {
  vec2 uv = vUv; float ar = uRes.x / uRes.y;
  if (uHop > 0.0) { float tq = floor(uTime * 30.0); vec2 blk = floor(uv * vec2(12.0, 18.0)); float g = step(0.55, h(blk + tq));
    uv.x += g * (h(vec2(tq, blk.y)) - 0.5) * 0.22 * uHop; uv.y += g * (h(vec2(blk.x, tq)) - 0.5) * 0.05 * uHop; }
  vec2 fu = xf(uv, uZoom, uRot, uC0 + uShake);
  vec3 col;
  if (uVoid > 0.5) {
    vec2 p = (uv - 0.5) * vec2(ar, 1.0);
    col = mix(vec3(0.05, 0.01, 0.09), vec3(0.0), smoothstep(0.0, 1.0, length(p))) + vec3(0.3, 0.05, 0.4) * 0.15 * (0.5 + 0.5 * sin(p.y * 40.0 + uTime * 2.0));
  } else if (uMode > 0.5 && uMode < 2.5) {
    // slanted panels: 2 (diagonal) or 4 (fractured), each slamming in from its own edge
    bool por = uRes.y > uRes.x; vec2 pu = por ? vec2(1.0 - uv.y, uv.x) : uv;
    float x = pu.x + (pu.y - 0.5) * 0.3;
    float slot; vec2 off;
    if (uMode < 1.5) { slot = x < 0.5 ? 0.0 : 1.0; off = vec2(slot < 0.5 ? -uSlide : uSlide, 0.0); }
    else { float yy = pu.y - (pu.x - 0.5) * 0.2; slot = (x < 0.5 ? 0.0 : 1.0) + (yy < 0.5 ? 0.0 : 2.0); off = vec2(mod(slot, 2.0) < 0.5 ? -uSlide : uSlide, slot < 1.5 ? -uSlide : uSlide) * 0.6; }
    if (por) off = vec2(off.y, -off.x);
    vec2 q = xf(uv - off, uZoom * 1.15, uRot, uC0 + uShake);
    col = slot < 0.5 ? samp(uA, q) : (slot < 1.5 ? samp(uB, q) : (slot < 2.5 ? samp(uC, q) : samp(uD, q)));
    float g1 = abs(x - 0.5); float gut = smoothstep(0.009, 0.004, g1);
    if (uMode > 1.5) { float yy = pu.y - (pu.x - 0.5) * 0.2; gut = max(gut, smoothstep(0.009, 0.004, abs(yy - 0.5))); }
    col = mix(col, vec3(0.0), gut); col = mix(col, vec3(1.0), gut * step(0.5, fract(uTime * 7.0)) * 0.0);
  } else if (uMode > 2.5 && uMode < 3.5) {
    // stencil portal: inside Miles' silhouette, the next world; the silhouette scales up and swallows the frame
    float s = 1.0 + 8.0 * uStencil * uStencil;
    vec2 su = (fu - vec2(0.5)) / s + vec2(0.5);
    float m = matte(uMA, su);
    vec3 a = samp(uA, fu);
    vec3 ink = mix(vec3(0.96, 0.95, 0.92), vec3(0.03), step(0.45, lum(a)) * 0.0 + (1.0 - step(0.35, lum(a))));
    vec3 bgA = mix(a, ink, 0.85);
    vec3 b = samp(uB, xf(uv, 1.1 + 0.2 * uStencil, 0.0, vec2(0.5)));
    col = mix(bgA, b, max(m, step(0.98, uStencil)));
    float mx = 0.0; for (int i = 0; i < 8; i++) { float aa = float(i) * 0.785; mx = max(mx, matte(uMA, su + vec2(cos(aa), sin(aa) * ar) * 0.006)); }
    col += vec3(1.0, 0.3, 0.7) * clamp(mx - m, 0.0, 1.0) * (1.0 - uStencil);
  } else if (uMode > 6.5 && uMode < 7.5) {
    // PORTAL DIVE: the next clip lives inside a real portal of this one (pupil, hole, glowing core, silhouette); the camera
    // travels from its framing (uC0, uZoom) to the portal and the total zoom grows so the portal fills the frame at k = 1
    vec2 cA = uPA.xy; float sA = uPA.z; float k = uDiveK;
    vec2 cen = mix(uC0, cA, smoothstep(0.0, 1.0, min(1.0, k * 1.6)));
    float zt = exp(mix(log(uZoom), log(1.0 / sA), k));
    vec2 d0 = (uv - 0.5) * vec2(ar / uFAR, 1.0);
    float cs = cos(uRot), sn = sin(uRot); d0 = mat2(cs, -sn, sn, cs) * d0;
    vec2 uvA = cen + d0 / zt + uShake;
    float thA = uThA * (1.0 + 1.3 * k);
    float mA = pmask(uPA.w, thA, uA, uMA, uvA, cA, sA * (1.0 + 0.6 * k));
    mA = max(mA, smoothstep(0.86, 1.0, k));
    vec3 a = samp(uA, uvA);
    vec2 uvBr = 0.5 + (uvA - cA) / sA;
    vec2 uvB = 0.5 + (uvBr - 0.5) / uZB2;
    vec3 b = texture2D(uB, mir(uvB)).rgb;
    if (uHasC > 0.5) { vec2 cB = uPB.xy; float sB = uPB.z; float mB = pmask(uPB.w, uThB, uB, uMB, uvB, cB, sB); vec2 uvC = 0.5 + (uvB - cB) / sB / 1.3; b = mix(b, texture2D(uC, mir(uvC)).rgb, mB * 0.95); }
    float edge = mA * (1.0 - mA) * 4.0;
    b *= mix(0.55, 1.0, smoothstep(0.0, 0.7, mA + k * 0.6));
    vec3 bE = vec3(texture2D(uB, mir(uvB + vec2(0.004, 0.0))).r, b.g, texture2D(uB, mir(uvB - vec2(0.004, 0.0))).b);
    b = mix(b, bE, edge);
    col = mix(a, b, mA);
  } else if (uMode > 7.5 && uMode < 8.5) {
    // 2.5D PARALLAX: subject and background separated by the matte, moved with parallax, text between the layers
    vec2 fgUV = xf(uv, uZoom * (1.0 + uParZ), uRot, uC0 + uShake - uPar);
    vec2 bgUV = xf(uv, uZoom, uRot * 0.5, uC0 + uShake + uPar * 0.7);
    float mF = matte(uMA, fgUV);
    float mBg = matte(uMA, bgUV);
    vec3 bg = samp(uA, bgUV);
    vec3 fill = vec3(0.0); float wsum = 0.0;
    for (int i = 0; i < 12; i++) { float aa = float(i) * 0.5236; for (int r = 1; r <= 2; r++) { vec2 o = vec2(cos(aa), sin(aa) * ar) * 0.045 * float(r); float mm = matte(uMA, bgUV + o); float w = 1.0 - mm; fill += texture2D(uA, mir(bgUV + o)).rgb * w; wsum += w; } }
    fill /= max(wsum, 1e-3);
    bg = mix(bg, fill * 0.92, smoothstep(0.15, 0.6, mBg));
    vec4 tb = texture2D(uText, vUv); bg = mix(bg, tb.rgb, tb.a * uTextBehind);
    col = mix(bg, samp(uA, fgUV), mF);
  } else if (uMode > 8.5 && uMode < 9.5) {
    // PANEL BREAK: three slanted panels slam in; a roto sprite leaps across the gutters over the borders
    bool por = uRes.y > uRes.x; vec2 pu = por ? vec2(1.0 - uv.y, uv.x) : uv;
    float x = pu.x + (pu.y - 0.5) * 0.25;
    float slot = x < 0.333 ? 0.0 : (x < 0.666 ? 1.0 : 2.0);
    float sl = slot < 0.5 ? uS1 : (slot < 1.5 ? uS2 : uS3);
    vec2 so = vec2(0.0, (mod(slot, 2.0) < 0.5 ? 1.0 : -1.0) * sl); if (por) so = vec2(so.y, -so.x);
    vec2 q = xf(uv + so, uZoom * 1.15, uRot, uC0 + uShake);
    col = slot < 0.5 ? samp(uA, q) : (slot < 1.5 ? samp(uB, q) : samp(uC, q));
    col *= step(sl, 0.999);
    float gut = smoothstep(0.009, 0.004, min(abs(x - 0.333), abs(x - 0.666)));
    col = mix(col, vec3(0.02), gut);
  } else if (uMode > 5.5 && uMode < 6.5) {
    // frame break: the outgoing shot shrinks into a tilted comic panel and flies off, the next clip slams in behind it
    float k = uSplit; vec2 p = (uv - 0.5) * vec2(ar, 1.0);
    vec2 c = vec2(-0.55, 0.35) * k * k; float sc = 1.0 - 0.6 * k; float rr = 0.35 * k;
    vec2 q = p - c; q = mat2(cos(rr), sin(rr), -sin(rr), cos(rr)) * q / sc;
    vec2 qu = q / vec2(ar, 1.0) + 0.5;
    float inside = step(abs(qu.x - 0.5), 0.5) * step(abs(qu.y - 0.5), 0.5);
    float border = inside * (1.0 - step(abs(qu.x - 0.5), 0.5 - 0.012 / sc) * step(abs(qu.y - 0.5), 0.5 - 0.02 / sc));
    vec3 b = samp(uB, xf(uv, uZoom * (1.0 + 0.25 * (1.0 - k)), uRot, uC0 + uShake));
    vec3 a = samp(uA, xf(qu, 1.16, 0.0, vec2(0.5)));
    float shadow = (1.0 - inside) * smoothstep(0.12, 0.0, max(abs(qu.x - 0.5) - 0.5, abs(qu.y - 0.5) - 0.5) - 0.01) * 0.6;
    col = mix(b * (1.0 - shadow), a, inside); col = mix(col, vec3(1.0), border);
  } else if (uMode > 3.5 && uMode < 4.5) {
    // claw slash: frame splits along a 45 degree line, halves slide apart, the next clip waits in the gap
    vec2 n = normalize(vec2(1.0, 1.0)); float sd = dot((uv - 0.5) * vec2(ar, 1.0), n);
    float side = sign(sd); float sep = uSlash * 0.55;
    vec2 shift = n * side * sep / vec2(ar, 1.0);
    vec2 q = xf(uv - shift, uZoom * (1.0 + 0.15 * uSlash), uRot + side * 0.08 * uSlash, uC0 + uShake);
    vec3 a = samp(uA, q);
    float gap = step(abs(sd), sep * 0.98);
    vec3 b = samp(uB, xf(uv, 1.25 - 0.15 * uSlash, 0.0, vec2(0.5)));
    col = mix(a, b, gap);
    float edge = exp(-abs(abs(sd) - sep) * 160.0) * step(0.001, uSlash);
    col += vec3(1.0, 0.1, 0.15) * edge * 2.5;
  } else {
    col = samp(uA, fu);
    float m = uHasM > 0.5 ? matte(uMA, fu) : 0.0;
    if (uMode > 4.5 && uMode < 5.5) {
      // clone echoes: time-delayed copies of his matte trailing behind, cyan/magenta halftone
      vec2 g = mat2(0.866, -0.5, 0.5, 0.866) * gl_FragCoord.xy / 7.0; float dot = length(fract(g) - 0.5);
      float e1 = matte(uME1, xf(uv, uZoom * 0.96, uRot, uC0 + uShake + vec2(0.03, 0.0)));
      float e2 = matte(uME2, xf(uv, uZoom * 0.92, uRot, uC0 + uShake + vec2(0.06, 0.0)));
      float e3 = matte(uME3, xf(uv, uZoom * 0.88, uRot, uC0 + uShake + vec2(0.09, 0.0)));
      vec3 bg = col;
      bg = mix(bg, vec3(0.1, 0.9, 1.0), e3 * 0.55 * step(dot, 0.42) * uEcho);
      bg = mix(bg, vec3(1.0, 0.2, 0.7), e2 * 0.65 * step(dot, 0.45) * uEcho);
      bg = mix(bg, vec3(1.0, 0.95, 0.3), e1 * 0.75 * uEcho);
      col = mix(bg, col, m);
    }
    if (uGlowBehind > 0.0 && uHasM > 0.5) {
      float mx = 0.0; for (int i = 0; i < 10; i++) { float aa = float(i) * 0.628; mx = max(mx, matte(uMA, fu + vec2(cos(aa), sin(aa) * ar) * 0.012)); }
      col += vec3(1.0, 0.85, 0.25) * clamp(mx - m, 0.0, 1.0) * 1.6 * uGlowBehind;
    }
    vec4 tb = texture2D(uText, vUv);
    col = mix(col, mix(tb.rgb, col, m * uTextBehind), tb.a);
  }
  // roto sprite on top of everything (panel break): white outline + drop shadow
  if (uSprOn > 0.5) {
    vec2 p = (uv - uSprT.xy) * vec2(ar, 1.0); float cs = cos(uSprT.w), sn = sin(uSprT.w); p = mat2(cs, sn, -sn, cs) * p / uSprT.z; p.x /= uFAR; vec2 su = p + 0.5;
    float inb = step(abs(su.x - 0.5), 0.5) * step(abs(su.y - 0.5), 0.5);
    float m = matte(uMD, su) * inb;
    float o = 0.0; for (int i = 0; i < 12; i++) { float aa = float(i) * 0.5236; o = max(o, matte(uMD, su + vec2(cos(aa), sin(aa) * ar) * 0.008)); } o *= inb;
    float shd = matte(uMD, su + vec2(-0.012, 0.02)) * inb;
    col *= 1.0 - 0.5 * shd * (1.0 - o);
    col = mix(col, vec3(1.0), clamp(o - m, 0.0, 1.0));
    col = mix(col, texture2D(uD, su).rgb * 1.1, m);
  }
  if (uHop > 0.0) { vec2 blk = floor(vUv * vec2(16.0, 9.0)); float g = step(0.6, h(blk + floor(uTime * 30.0))); col = mix(col, col.brg * vec3(1.3, 0.7, 1.4), g * uHop); col += vec3(0.6, 0.0, 0.5) * step(0.97, h(vec2(floor(vUv.y * 90.0), floor(uTime * 30.0)))) * uHop; }
  // ink / sakuga frame
  if (uInk > 0.5) col = inkify(uA, fu);
  // grades
  float l = lum(col);
  col = mix(vec3(l), col, 1.28 + 0.2 * uPastel);
  col = max(vec3(0.0), (col - 0.18) * 1.14 + 0.18) * 1.04;
  col *= mix(vec3(1.0), vec3(1.25, 0.82, 0.8), uTint * 0.35);
  col *= mix(vec3(1.0), vec3(1.18, 1.05, 0.82), uWarm * 0.4);
  col = mix(col, col * vec3(1.05, 0.95, 1.12) + 0.05, uPastel * 0.4);
  col = mix(col, vec3(lum(col)) * vec3(0.25, 0.3, 0.55), uDrain * 0.8);
  col = mix(col, vec3(0.9, 0.05, 0.1) * (0.3 + lum(col)), uCrimson * 0.6);
  // spider-sense ticks around a point
  if (uSense > 0.0) { vec2 sv = (vUv - uSenseP) * vec2(ar, 1.0); float r = length(sv), a = atan(sv.y, sv.x);
    float tick = step(0.82, fract(a * 6.0 / 6.2832 + 0.5)) * smoothstep(0.22, 0.25, r) * smoothstep(0.36, 0.33, r - 0.02 * sin(a * 18.0 + uTime * 30.0));
    col = mix(col, vec3(1.0), tick * uSense * step(0.5, fract(uTime * 8.0))); }
  // radial speed lines
  if (uLines > 0.0) { vec2 sp = (vUv - 0.5) * vec2(ar, 1.0); float ang = atan(sp.y, sp.x); float b = floor((ang / 6.2832 + 0.5) * 140.0), fb = fract((ang / 6.2832 + 0.5) * 140.0);
    col = mix(col, vec3(1.0), uLines * smoothstep(0.3, 0.5, fb) * smoothstep(0.7, 0.5, fb) * step(0.75, h(vec2(b, floor(uTime * 24.0)))) * smoothstep(0.35, 0.9, length(sp))); }
  col = mix(col, vec3(1.0) - clamp(col, 0.0, 1.0), uNeg);
  col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 1.0));
  col *= uFade * (1.0 - uBlack);
  gl_FragColor = vec4(col, 1.0);
}`;
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const QV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const QVB = 'varying vec2 vUv; uniform float uTurn, uBend; void main(){ vUv = uv; vec3 p = position; float a = uTurn * 3.14159 + uBend * sin(uTurn * 3.14159) * smoothstep(0.0, 1.62, p.x); p.xy = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }';
/** Same turn as QVB, for objects riding on the page (angle at distance x from the spine). */
const pageAngle = (T: number, x: number, bend = 0.9) => T * Math.PI + bend * Math.sin(T * Math.PI) * (x <= 0 ? 0 : x >= 1.62 ? 1 : (x / 1.62) * (x / 1.62) * (3 - 2 * x / 1.62));
const QF = /* glsl */ `precision highp float; varying vec2 vUv; uniform sampler2D uT, uM; uniform float uUseM, uBright, uInk, uAlpha; uniform vec4 uCrop;
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main(){ vec2 uv = uCrop.xy + vUv * uCrop.zw; vec3 c = texture2D(uT, uv).rgb * uBright; float a = uAlpha;
  if (uUseM > 0.5) a *= smoothstep(0.3, 0.7, texture2D(uM, uv).r);
  if (uInk > 0.0) { float l = lum(c); c = mix(c, mix(vec3(0.02), vec3(0.97), step(0.35, l)), uInk); }
  if (a < 0.01) discard; gl_FragColor = vec4(c, a); }`;

interface St {
  crack: CrackWorld; chalk: ChalkWorld; stack: StackWorld; split: SplitWorld; src: Record<string, FootageSource>; blank: THREE.Texture; mat: THREE.ShaderMaterial; textCanvas: HTMLCanvasElement; textTex: THREE.CanvasTexture; frontCanvas: HTMLCanvasElement; frontTex: THREE.CanvasTexture;
  wall: THREE.Group; wallMats: THREE.ShaderMaterial[]; home: THREE.Vector3[];
  shards: THREE.InstancedMesh; shardMat: THREE.ShaderMaterial; shardSeed: { d: THREE.Vector3; r: THREE.Vector3; p: THREE.Vector3; uv: THREE.Vector2 }[];
  burst: THREE.Mesh; burstMat: THREE.ShaderMaterial; miles: THREE.Mesh; milesMat: THREE.ShaderMaterial;
  book: THREE.Group; turner: THREE.Group; pageMats: Record<'l1' | 'r1' | 'l2' | 'r2', THREE.ShaderMaterial>; cards: Record<'hobie' | 'no' | 'rules' | 'gwen' | 'spot', THREE.Group>;
  hobieMat: THREE.ShaderMaterial; gwenMat: THREE.ShaderMaterial; spotMat: THREE.ShaderMaterial; bendMats: THREE.ShaderMaterial[]; shadows: Record<'gwen' | 'spot', THREE.Mesh>;
}
const ST = new WeakMap<SceneContext, St>();
const qmat = (blank: THREE.Texture, transparent = false) => new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader: QF, transparent, side: THREE.DoubleSide, depthWrite: !transparent,
  uniforms: { uT: { value: blank }, uM: { value: blank }, uUseM: { value: transparent ? 1 : 0 }, uBright: { value: 1 }, uInk: { value: 0 }, uAlpha: { value: 1 }, uCrop: { value: new THREE.Vector4(0, 0, 1, 1) } } });

export const DEF: Parameters<typeof defineScene>[0] = {
  id: 'arcane_edit',
  async setup(ctx: SceneContext) {
    const s = ctx.scene3D;
    const src: Record<string, FootageSource> = {};
    for (const id of IDS) src[id] = await FootageSource.load(`footage/arcane/${id}`, 4);
    for (const k of [1, 2, 3]) src[`e_jinx_run#${k}`] = await FootageSource.load('footage/arcane/e_jinx_run', 3);
    for (const id of new Set([...WALL, ...MOSAIC])) src[id + '_s'] = await FootageSource.load(`footage/arcane/${id}_s`, 3);
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    const textCanvas = document.createElement('canvas'); textCanvas.width = 1920; textCanvas.height = 1080;
    const textTex = new THREE.CanvasTexture(textCanvas); textTex.colorSpace = THREE.SRGBColorSpace;
    const u: Record<string, THREE.IUniform> = {};
    for (const k of ['uA', 'uB', 'uC', 'uD', 'uMA', 'uMB', 'uMD', 'uE1', 'uE2', 'uE3', 'uME1', 'uME2', 'uME3']) u[k] = { value: blank };
    for (const k of ['uThA', 'uThB', 'uDiveK', 'uHasC', 'uS1', 'uS2', 'uS3', 'uSprOn', 'uHop', 'uParZ']) u[k] = { value: 0 };
    u.uFAR = { value: 16 / 9 }; u.uZB2 = { value: 1.33 };
    for (const k of ['uPA', 'uPB', 'uSprT']) u[k] = { value: new THREE.Vector4() };
    u.uPar = { value: new THREE.Vector2() };
    u.uText = { value: textTex };
    const frontCanvas = document.createElement('canvas'); frontCanvas.width = 1920; frontCanvas.height = 1080;
    const frontTex = new THREE.CanvasTexture(frontCanvas); frontTex.colorSpace = THREE.SRGBColorSpace; u.uFront = { value: frontTex };
    for (const k of ['uMode', 'uZoom', 'uRot', 'uZB', 'uRGB', 'uFlash', 'uInk', 'uHasM', 'uTime', 'uSplit', 'uSlide', 'uSlash', 'uStencil', 'uEcho', 'uTint', 'uWarm', 'uPastel', 'uDrain', 'uGlow', 'uGlowBehind', 'uTextBehind', 'uBlack', 'uLines', 'uSense', 'uFade', 'uCrimson', 'uNeg', 'uVoid']) u[k] = { value: 0 };
    for (const k of ['uC0', 'uShake', 'uDB', 'uSenseP']) u[k] = { value: new THREE.Vector2() };
    u.uRes = { value: new THREE.Vector2(1920, 1080) };
    const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; quad.renderOrder = -10; s.add(quad);
    // WALL of 24 screens
    const wall = new THREE.Group(); s.add(wall);
    const wallMats: THREE.ShaderMaterial[] = [], home: THREE.Vector3[] = [];
    WALL.forEach((id, i) => {
      const m = qmat(blank); (m.uniforms.uCrop!.value as THREE.Vector4).set(0.07, 0.09, 0.86, 0.84); const q = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), m);
      const col = i % 6, row = Math.floor(i / 6);
      const p = new THREE.Vector3((col - 2.5) * 1.95 + (row % 2) * 0.4, (row - 1.5) * 1.2, -Math.abs(col - 2.5) * 1.1 - (i % 3) * 0.7 - 1.5);
      q.position.copy(p); q.lookAt(0, 0, 10); q.userData.id = id + '_s'; wall.add(q); wallMats.push(m); home.push(p);
    });
    // the centre screen Miles bursts through (full-res lens shot -> chase), and its glass shards
    const burstMat = qmat(blank); (burstMat.uniforms.uCrop!.value as THREE.Vector4).set(0.07, 0.09, 0.86, 0.84); const burst = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), burstMat); wall.add(burst);
    const milesMat = qmat(blank, true); const miles = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), milesMat); miles.visible = false; s.add(miles);
    const shardMat = new THREE.ShaderMaterial({ vertexShader: 'attribute vec2 aUv; varying vec2 vUv; void main(){ vUv = aUv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'precision highp float; varying vec2 vUv; uniform sampler2D uT; uniform float uA; void main(){ vec3 c = texture2D(uT, vUv).rgb * 1.2 + vec3(0.25, 0.3, 0.4); gl_FragColor = vec4(c, uA); }', uniforms: { uT: { value: blank }, uA: { value: 1 } }, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.09, -0.06, 0, 0.1, -0.04, 0, 0.0, 0.09, 0], 3));
    const N = 90; const shards = new THREE.InstancedMesh(tri, shardMat, N); shards.frustumCulled = false;
    const aUv = new Float32Array(N * 2); const shardSeed: St['shardSeed'] = [];
    for (let i = 0; i < N; i++) { const r = (k: number) => { const v = Math.sin(i * 91.7 + k * 13.3) * 43758.5; return v - Math.floor(v); };
      const uv = new THREE.Vector2(r(1), r(2)); aUv[i * 2] = uv.x; aUv[i * 2 + 1] = uv.y;
      shardSeed.push({ uv, p: new THREE.Vector3((uv.x - 0.5) * 1.6, (uv.y - 0.5) * 0.9, 0), d: new THREE.Vector3((uv.x - 0.5) * 3 + (r(3) - 0.5), (uv.y - 0.5) * 2 + (r(4) - 0.5), 4 + r(5) * 5), r: new THREE.Vector3(r(6) * 9, r(7) * 9, r(8) * 9) }); }
    tri.setAttribute('aUv', new THREE.InstancedBufferAttribute(aUv, 2)); s.add(shards);
    // POP-UP COMIC BOOK (3D): the book lies open (pages in XZ, spine along z at x = 0); characters stand up off the pages as roto cards
    const book = new THREE.Group(); s.add(book);
    const spineShade = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.08), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 })); spineShade.rotation.x = -Math.PI / 2; spineShade.position.y = 0.002; book.add(spineShade);
    const CROP = (m: THREE.ShaderMaterial, x0 = 0.07, y0 = 0.09, w = 0.86, hh = 0.84) => { (m.uniforms.uCrop!.value as THREE.Vector4).set(x0, y0, w, hh); return m; };
    const flat = (m: THREE.Material, x0: number, x1: number, y = 0.001, zd = 0.82) => { const g = new THREE.PlaneGeometry(x1 - x0, zd, 32, 1); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, 0); return new THREE.Mesh(g, m); };
    const bendify = (m: THREE.ShaderMaterial) => { m.vertexShader = QVB; m.uniforms.uTurn = { value: 0 }; m.uniforms.uBend = { value: 0.9 }; m.needsUpdate = true; return m; };
    const paperTex = canvasTex(1024, 320, (c, W, Hh) => { c.fillStyle = '#f3ede0'; c.fillRect(0, 0, W, Hh); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${90 + Math.random() * 60},${70 + Math.random() * 40},40,${Math.random() * 0.06})`; c.fillRect(Math.random() * W, Math.random() * Hh, 2, 2); } const g = c.createLinearGradient(W / 2 - 90, 0, W / 2 + 90, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(60,40,20,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, Hh); });
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(3.45, 1.08), new THREE.MeshBasicMaterial({ map: paperTex })); paper.rotation.x = -Math.PI / 2; paper.position.y = -0.003; book.add(paper);
    const panelOverlay = (caption: string, diag: boolean) => canvasTex(1024, 540, (c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = '#0b0b0b'; c.lineWidth = 10; c.strokeRect(8, 8, W - 16, Hh - 16);
      if (diag) { c.fillStyle = '#f3ede0'; c.beginPath(); c.moveTo(W * 0.58, 0); c.lineTo(W * 0.64, 0); c.lineTo(W * 0.5, Hh); c.lineTo(W * 0.44, Hh); c.closePath(); c.fill(); c.beginPath(); c.moveTo(W * 0.58, 0); c.lineTo(W * 0.44, Hh); c.moveTo(W * 0.64, 0); c.lineTo(W * 0.5, Hh); c.stroke(); }
      for (let y = 0; y < 120; y += 9) for (let x = W - 160; x < W; x += 9) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.arc(x, Hh - 120 + y, 2.6 * ((x - W + 160) / 160), 0, 7); c.fill(); }
      c.font = '700 30px "Comic Sans MS", "Archivo-1125-700", sans-serif'; const tw = c.measureText(caption).width + 30; c.fillStyle = '#ffe23a'; c.fillRect(26, 26, tw, 52); c.lineWidth = 4; c.strokeRect(26, 26, tw, 52); c.fillStyle = '#111'; c.fillText(caption, 41, 63); });
    const over = (t: THREE.Texture, bend = false) => { const m = new THREE.ShaderMaterial({ vertexShader: bend ? QVB : QV, fragmentShader: 'precision highp float; varying vec2 vUv; uniform sampler2D uT; void main(){ vec4 c = texture2D(uT, vUv); if (c.a < 0.02) discard; gl_FragColor = c; }', uniforms: { uT: { value: t }, uTurn: { value: 0 }, uBend: { value: 0.9 } }, transparent: true, side: THREE.DoubleSide, depthWrite: false }); return m; };
    const pageMats = { l1: CROP(qmat(blank)), r1: CROP(qmat(blank)), l2: CROP(qmat(blank)), r2: CROP(qmat(blank)) };
    const l1 = flat(pageMats.l1, -1.62, -0.08), r2 = flat(pageMats.r2, 0.08, 1.62); book.add(l1, r2);
    book.add(flat(over(panelOverlay('EARTH-138. LONDON.', true)), -1.62, -0.08, 0.0035), flat(over(panelOverlay('EARTH-65. MEANWHILE...', false)), 0.08, 1.62, 0.0035));
    // the turning page: front = spread-1 right page, back = spread-2 left page (mirrored), pivoting on the spine
    const turner = new THREE.Group(); book.add(turner);
    bendify(pageMats.r1); bendify(pageMats.l2);
    const r1 = flat(pageMats.r1, 0.08, 1.62, 0.004); turner.add(r1);
    const r1o = flat(over(panelOverlay('SPIDER-PUNK. NO GODS, NO MASTERS.', false), true), 0.08, 1.62, 0.006); turner.add(r1o);
    const backG = new THREE.PlaneGeometry(1.54, 0.82, 32, 1); backG.rotateX(Math.PI / 2); backG.translate(0.85, 0.002, 0);
    const back = new THREE.Mesh(backG, CROP(pageMats.l2, 0.93, 0.09, -0.86, 0.84)); turner.add(back);
    const paperMat = new THREE.ShaderMaterial({ vertexShader: QVB, fragmentShader: 'precision highp float; varying vec2 vUv; void main(){ float g = 0.95 - 0.12 * smoothstep(0.85, 1.0, 1.0 - vUv.x); gl_FragColor = vec4(vec3(0.953, 0.929, 0.878) * g, 1.0); }', uniforms: { uTurn: { value: 0 }, uBend: { value: 0.9 } }, side: THREE.DoubleSide });
    const paperT = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.08, 32, 1).rotateX(-Math.PI / 2).translate(0.85, 0.003, 0), paperMat); turner.add(paperT);
    // pop-up cards: a pivot at the card's feet, the plane above it
    const card = (parent: THREE.Object3D, mat: THREE.Material, w: number, hh: number, x: number, z: number) => {
      const pv = new THREE.Group(); pv.position.set(x, 0.006, z); parent.add(pv);
      const g = new THREE.PlaneGeometry(w, hh); g.translate(0, hh / 2, 0); pv.add(new THREE.Mesh(g, mat));
      return pv;
    };
    const hobieMat = CROP(qmat(blank), 0.1, 0.07, 0.62, 0.88);
    const gwenMat = CROP(qmat(blank, true), 0.04, 0.06, 0.48, 0.88);
    const spotMat = CROP(qmat(blank, true), 0.38, 0.14, 0.5, 0.72);
    const word = (t: string, col: string) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: canvasTex(800, 400, (c, W, Hh) => {
      c.clearRect(0, 0, W, Hh); c.save(); c.translate(W / 2, Hh / 2); c.rotate(-0.06); c.font = `900 ${t.length > 3 ? 210 : 300}px "Archivo-1125-900", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#000'; c.fillText(t, 12, 14); c.fillStyle = col; c.fillText(t, 0, 0); c.lineWidth = 8; c.strokeStyle = '#000'; c.strokeText(t, 0, 0);
      for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect((Math.random() - 0.5) * W, (Math.random() - 0.5) * Hh, 3 + Math.random() * 10, 2); } c.restore(); }) });
    const cards = {
      hobie: (() => { const pv = new THREE.Group(); pv.position.set(0.82, 0.006, -0.1); turner.add(pv);
        const torn = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, map: canvasTex(512, 448, (c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.fillStyle = '#f6f1e4'; c.beginPath(); const n = 46; for (let i = 0; i <= n; i++) { const t = i / n; const per = t < 0.25 ? [t * 4 * W, 0] : t < 0.5 ? [W, (t - 0.25) * 4 * Hh] : t < 0.75 ? [W - (t - 0.5) * 4 * W, Hh] : [0, Hh - (t - 0.75) * 4 * Hh]; const j = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1; const x = per[0]! + (per[0]! < W / 2 ? 1 : -1) * (6 + j * 14), y = per[1]! + (per[1]! < Hh / 2 ? 1 : -1) * (6 + ((j * 7) % 1) * 14); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.fill(); c.fillStyle = '#d61f45'; c.save(); c.translate(W * 0.82, 24); c.rotate(0.5); c.fillRect(-40, -9, 80, 18); c.restore(); }) });
        const g1 = new THREE.PlaneGeometry(1.0, 0.88); g1.translate(0, 0.44, 0); pv.add(new THREE.Mesh(g1, torn));
        const g2 = new THREE.PlaneGeometry(0.87, 0.75); g2.translate(0, 0.445, 0.004); pv.add(new THREE.Mesh(g2, hobieMat)); pv.rotation.y = -0.12; return pv; })(),
      no: card(book, word('NO', '#ff2a5a'), 0.9, 0.45, -1.15, 0.18),
      rules: card(book, word('RULES', '#ffe81a'), 1.05, 0.52, -0.5, -0.14),
      gwen: card(book, gwenMat, 0.7, 0.8, 0.5, -0.16),
      spot: card(book, word('GWEN', '#ff7ad9'), 1.0, 0.5, -0.62, 0.02),
    };
    const shadowOf = (srcMat: THREE.ShaderMaterial, w: number, hh: number, x: number, z: number) => { const m = srcMat.clone(); m.uniforms = THREE.UniformsUtils.clone(srcMat.uniforms); m.uniforms.uBright!.value = 0; m.uniforms.uAlpha!.value = 0.45; m.depthWrite = false;
      const g = new THREE.PlaneGeometry(w, hh); g.translate(0, hh / 2, 0); g.rotateX(-Math.PI / 2); const sh = new THREE.Mesh(g, m); sh.position.set(x, 0.0045, z); book.add(sh); return sh; };
    const shadows = { gwen: shadowOf(gwenMat, 0.7, 0.8, 0.5, -0.16), spot: shadowOf(gwenMat, 0.01, 0.01, -9, 0) };
    cards.hobie.rotation.order = 'ZYX';
    const crack = buildCrackWorld(s), chalk = buildChalk(s), stack = buildStack(s, 6), split = buildSplit(s);
    ST.set(ctx, { crack, chalk, stack, split, src, blank, mat, textCanvas, textTex, frontCanvas, frontTex, wall, wallMats, home, shards, shardMat, shardSeed, burst, burstMat, miles, milesMat, book, turner, pageMats, cards, hobieMat, gwenMat, spotMat, bendMats: [pageMats.r1, pageMats.l2, paperMat, r1o.material as THREE.ShaderMaterial], shadows });
  },

  async prepare(ctx: SceneContext, a: number, b: number) {
    const st = ST.get(ctx); if (!st) return;
    const need = new Map<string, [number, number, boolean]>();
    const want = (id: string, t: number, m = false) => { const o = need.get(id); need.set(id, o ? [Math.min(o[0], t), Math.max(o[1], t), o[2] || m] : [t, t, m]); };
    for (const e of [a, (a + b) / 2, b]) {
      const s = shotAt(e);
      for (const l of [s.a, s.b, s.c, s.d]) if (l) want(l.id, l.src(e), !!l.m);
      if (s.mode === 'echo') [1, 2, 3].forEach((k) => want(`e_jinx_run#${k}`, Math.max(0, s.a.src(e) - 0.12 * k), true));
      if (e >= G(11, 1) && e < G(13, 1)) { want('s_crying', 0.3 + (e - G(11, 1)) * 0.6); want('s_mylo_ghost', Math.min(0.85, (e - G(11, 1)) * 0.3)); want('s_ghost2', Math.min(0.75, (e - G(11, 1)) * 0.3)); want('s_vi_tea', 0.2); }
      if (e >= G(15, 1) && e < G(17, 1)) STACK.forEach(([id, t]) => want(id, t + (e - G(15, 1)) * 0.3));
      if (e >= G(25, 1) && e < G(27, 1)) { want('c_vi_red', 0.3 + (e - G(25, 1)) * 0.3); want('c_jinx_blue', 0.4 + (e - G(25, 1)) * 0.3); want('c_jinx_light', Math.max(0, peak('c_jinx_light') - 0.5)); }
      if (e >= G(4, 1) && e < DROP + 0.42) { want('s_blue_boom2', 0.2 + (e - G(4, 1)) * 0.4); want('s_powder_run2', 1.95 + Math.floor((e - G(4, 1)) * 12) / 12 * 0.22, true); want('b_jinx_gun', Math.max(0, peak('b_jinx_gun') - 0.3)); }
      if (false) { WALL.forEach((id, i) => want(id + '_s', wallT(id + '_s', e, i))); want('a_jinx_eyes', 1.6 + (e - G(4, 1)) * 0.5); want('d_vi_punch', 0.6 + (e - DROP) * 0.4, true); }
      if (e >= G(12, 1) && e < G(13, 1)) MOSAIC.forEach((id, i) => want(id + '_s', mosT(id, e, i)));
      if (BOOK_ON && e >= G(9, 1) && e < G(10, 3)) for (const [id, t, m] of bookUses(e)) want(id, t, m);
    }
    await Promise.all([...need].map(([id, [t0, t1, m]]) => st.src[id]!.prefetch(t0, t1, { matte: m })));
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const st = ST.get(ctx)!;
    (st.mat.uniforms.uRes!.value as THREE.Vector2).set(out.width, out.height); PORTRAIT = out.height > out.width;
    const e = f.lt;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    st.wall.visible = st.book.visible = st.shards.visible = st.miles.visible = false; st.crack.group.visible = false; st.chalk.g.visible = st.stack.g.visible = st.split.g.visible = false;
    cam.up.set(0, 1, 0);
    full(st, e);
    if (e >= G(11, 1) && e < G(13, 1)) updateChalk(st.chalk, cam, e, G(11, 1), G(13, 1), [st.src.s_crying!, 0.3 + (e - G(11, 1)) * 0.6], [[st.src.s_mylo_ghost!, Math.min(0.85, (e - G(11, 1)) * 0.3)], [st.src.s_ghost2!, Math.min(0.75, (e - G(11, 1)) * 0.3)]], [st.src.s_vi_tea!, 0.2]);
    if (e >= G(15, 1) && e < G(17, 1)) updateStack(st.stack, cam, e, G(15, 1), G(17, 1), STACK.map(([id, t]) => [st.src[id]!, t + (e - G(15, 1)) * 0.3] as [FootageSource, number]));
    if (e >= G(25, 1) && e < G(27, 1)) updateSplit(st.split, cam, e, G(25, 1), G(25, 3), G(27, 1), [st.src.c_vi_red!, 0.3 + (e - G(25, 1)) * 0.3], [st.src.c_jinx_blue!, 0.4 + (e - G(25, 1)) * 0.3], [st.src.c_jinx_light!, Math.max(0, peak('c_jinx_light') - 0.5)]);
    if (e >= G(4, 1) && e < DROP + 0.42) updateCrackWorld(st.crack, cam, e, { t0: G(4, 1), tPull: G(4, 3), tDrop: DROP, tEnd: DROP + 0.42 },
      [st.src.s_blue_boom2!, 0.2 + (e - G(4, 1)) * 0.4], [st.src.s_powder_run2!, 1.95 + Math.floor((e - G(4, 1)) * 12) / 12 * 0.22], [st.src.b_jinx_gun!, Math.max(0, peak('b_jinx_gun') - 0.3)]);
    if (BOOK_ON && e >= G(9, 1) && e < G(10, 3)) bookFx(st, cam, e);
    if (MOSAIC_ON && e >= G(12, 1) && e < G(13, 1)) mosaicFx(st, cam, e);
    if (SHATTER_ON && e >= G(14, 4) + 4 * F && e < G(15, 1) + 0.2) lensShatter(st, cam, e);
    // hand-drawn layer on top of everything, including the 3D overlays
    { const L = ctx.layer2d; const lc = L.ctx; lc.save(); lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, L.canvas.width, L.canvas.height); lc.drawImage(st.frontCanvas, 0, 0, L.canvas.width, L.canvas.height); lc.restore(); }
    ctx.flush(out, true);
    return { toneMap: 'legacy', exposure: 1.0, bloom: 0.42, bloomThreshold: 0.8, halation: 0.18, grain: 0.02, vignette: 0.22, ca: 0 };
  },
};
export default defineScene(DEF);
export { G, END, DROP, BAR };

// ------------------------------------------------------------------ helpers for the overlays' source times
const wallT = (id: string, e: number, i: number) => { const d = (ANCH[id.replace(/_s$/, '')]?.dur ?? 1) - 0.05; return ((Math.floor((e * 2 + i * 0.37) * 8) / 8) % d + d) % d; };
const zineT = (e: number, id: string) => Math.min((ANCH[id]?.dur ?? 1) - 0.05, 0.2 + (e - G(9, 1)) * 0.5);
const hobieT = (e: number) => Math.min(3.25, 1.0 + Math.floor((e - G(9, 1)) * 12) / 12 * 0.9); // stepped at 12 fps

// ------------------------------------------------------------------ the FULL layer (camera system + modes)
function full(st: St, e: number) {
  const s = shotAt(e); const u = st.mat.uniforms; const lt = e - s.t0, d = s.t1 - s.t0;
  const RW0 = () => (u.uRes!.value as THREE.Vector2).x, RH0 = () => (u.uRes!.value as THREE.Vector2).y;
  const set = (k: string, v: number) => { u[k]!.value = v; };
  const tex = (l?: Lay) => (l ? st.src[l.id]!.frame(l.src(e)) : st.blank);
  u.uA!.value = tex(s.a); u.uB!.value = tex(s.b); u.uC!.value = tex(s.c); u.uD!.value = tex(s.d);
  const am = s.a.m && st.src[s.a.id]!.hasMatte;
  u.uMA!.value = am ? st.src[s.a.id]!.matte(s.a.src(e)) : st.blank; set('uHasM', am ? 1 : 0);
  const fx = s.fx ? s.fx(e, lt, d) : {};
  // hits: tier-1 at the shot start (slam), tier-2 inside the shot (micro)
  const slam = s.slam ?? 0;
  const h1 = Math.exp(-lt / 0.07); // the cut IS the hit
  const t2 = imp(T2.filter((t) => t > s.t0 + 0.06 && t < s.t1 - 0.03), e, 0.06);
  const wm = lbZoom(s.a.id); // crop letterbox bars + channel watermarks out of every source
  let zoom = Math.max(wm, (s.zoom ?? 1.08) * wm / 1.08) * (1 + slam * h1 * (lt < 7 * F ? 1 : 1)) * (1 + 0.07 * t2) * (1 + (fx.drift ?? 0.025) * lt / Math.max(0.4, d));
  const shAmp = slam * 0.09 * h1 + 0.012 * t2;
  const w = 2 * Math.PI * 18;
  let shx = shAmp * Math.sin(w * lt) * Math.exp(-lt / 0.09), shy = shAmp * 0.8 * Math.cos(w * 0.9 * lt) * Math.exp(-lt / 0.09), rot = shAmp * 0.6 * Math.sin(w * 0.7 * lt);
  let zb = 0, dbx = 0, dby = 0;
  // transitions: whip-out accelerates over the last 6 f and the cut lands at peak velocity; whip-in decelerates over 6 f
  const W6 = 6 * F; const o = easeIn(sm(d - W6, d, lt)), i = 1 - easeOut(lt / W6);
  const tr = (t: Tr | undefined, k: number, out: boolean) => {
    if (!t || k <= 0) return; const sg = out ? 1 : -1;
    if (t === 'zoom') { zoom *= 1 + (out ? 2.2 : 1.4) * k; zb += 0.9 * k; }
    else if (t === 'pull') { zoom *= 1 / (1 + 1.5 * k); zb += 0.7 * k; }
    else if (t === 'whipL' || t === 'whipR') { const dir = t === 'whipL' ? -1 : 1; shx += dir * sg * 0.5 * k; dbx += dir * 0.08 * k; }
    else if (t === 'whipU' || t === 'whipD') { const dir = t === 'whipU' ? 1 : -1; shy += dir * sg * 0.45 * k; dby += dir * 0.08 * k; }
    else if (t === 'spin') { rot += sg * 1.1 * k; zoom *= 1 + 0.4 * k; zb += 0.5 * k; }
  };
  tr(s.tout, o, true); tr(s.tin, i, false);
  if (fx.endZoom) { zoom *= 1 + 6 * fx.endZoom; zb += fx.endZoom; }
  const mode = { full: 0, panels2: 1, panels4: 2, stencil: 3, slash: 4, echo: 5, void: 0, pip: 6, dive: 7, parallax: 8, break: 9 }[s.mode ?? 'full'];
  if (s.mode === 'dive') {
    const pa = PORT[s.a.id]!; (u.uPA!.value as THREE.Vector4).set(pa.c[0], pa.c[1], pa.s, KIND[pa.kind]!); set('uThA', pa.th);
    if (pa.kind === 'matte' && st.src[s.a.id]!.hasMatte) { u.uMA!.value = st.src[s.a.id]!.matte(s.a.src(e)); }
    const pb = s.c ? PORT[s.b!.id] : undefined; set('uHasC', pb ? 1 : 0);
    if (pb) { (u.uPB!.value as THREE.Vector4).set(pb.c[0], pb.c[1], pb.s, KIND[pb.kind]!); set('uThB', pb.th); u.uMB!.value = pb.kind === 'matte' && st.src[s.b!.id]!.hasMatte ? st.src[s.b!.id]!.matte(s.b!.src(e)) : st.blank; }
    set('uDiveK', Math.pow(clamp01(lt / d), 2.3));
    set('uZB2', lbZoom(s.b!.id));
  }
  if (s.mode === 'parallax') { const amp = s.par ?? 0.03; const k = easeOut(lt / d); (u.uPar!.value as THREE.Vector2).set(amp * (k - 0.5) * 2, amp * 0.4 * Math.sin(lt * 1.7)); set('uParZ', 0.05 * k); }
  if (s.mode === 'break') { const sl = (j: number) => 1 - easeOut((lt - j * BEAT * 0.5) / (7 * F)); set('uS1', sl(0)); set('uS2', lt < BEAT * 0.5 ? 1 : sl(1)); set('uS3', lt < BEAT ? 1 : sl(2)); }
  set('uSprOn', 0);
  if (s.sprite && s.d) { const [x, y, sc, r] = s.sprite(lt, d); (u.uSprT!.value as THREE.Vector4).set(x, y, sc, r); set('uSprOn', 1); u.uMD!.value = st.src[s.d.id]!.matte(s.d.src(e)); }
  set('uHop', s.hop && lt < s.hop * F ? 1 - lt / (s.hop * F) * 0.5 : 0);
  if (s.mode === 'pip') set('uSplit', easeOut(lt / (14 * F)));
  set('uMode', mode); set('uVoid', s.mode === 'void' ? 1 : 0);
  set('uZoom', zoom); set('uRot', rot); set('uZB', zb); set('uRGB', 0.011 * slam * h1 / 0.3 * Math.exp(-lt / 0.13) + 0.006 * t2 + 0.01 * zb);
  const flash = (s.tin === 'flash' ? 0.5 * Math.exp(-lt / 0.035) : 0) + (slam >= 0.25 ? 0.3 * Math.exp(-lt / 0.025) : 0) + 0.06 * t2 + (fx.flash ?? 0);
  set('uFlash', flash); set('uInk', fx.ink ?? 0); set('uTime', e);
  set('uSlide', s.mode === 'panels2' || s.mode === 'panels4' ? 1 - easeOut(lt / (7 * F)) : 0);
  set('uStencil', s.mode === 'stencil' ? easeIn(sm(d - 15 * F, d, lt)) : 0);
  const slashAt = G(11, 2) - s.t0;
  set('uSlash', s.mode === 'slash' ? easeOut((lt - slashAt) / 0.5) * (lt > slashAt ? 1 : 0) + easeIn(sm(d - 0.45, d, lt)) * 0.8 : 0);
  set('uEcho', s.mode === 'echo' ? 1 : 0);
  if (s.mode === 'echo') { [1, 2, 3].forEach((k) => { const fs = st.src[`e_jinx_run#${k}`]!; const t = Math.max(0, s.a.src(e) - 0.12 * k); u[`uME${k}`]!.value = fs.matte(t); }); }
  set('uTint', fx.tint ?? 0); set('uWarm', fx.warm ?? 0); set('uPastel', fx.pastel ?? 0); set('uDrain', fx.drain ?? 0); set('uCrimson', fx.crimson ?? 0);
  set('uGlowBehind', (fx.glowBehind ?? 0) * (0.6 + 0.8 * h1)); set('uLines', (fx.lines ?? 0) * h1 + 0.25 * t2 * 0);
  set('uSense', fx.sense ?? 0); (u.uSenseP!.value as THREE.Vector2).set(0.5, 0.62);
  set('uFade', fx.fadeIn ?? 1); set('uBlack', s.mode === 'void' && ((e >= G(4, 1) && e < DROP + 0.42) || (e >= G(11, 1) && e < G(13, 1)) || (e >= G(15, 1) && e < G(17, 1)) || (e >= G(25, 1) && e < G(27, 1))) ? 1 : (fx.toBlack ?? 0));
  // negative flash 4 frames before the drop
  set('uNeg', e > DROP - 4 * F && e < DROP - 2 * F ? 1 : 0);
  let cx0 = s.cx ?? 0.5;
  if (PORTRAIT && s.cx === undefined) { const hw = 0.5 * (RW0() / RH0()) / (16 / 9) / Math.max(1, zoom); cx0 = Math.min(1 - hw, Math.max(hw, trackX(s.a.id, s.a.src(e)))); }
  (u.uC0!.value as THREE.Vector2).set(cx0, (s.cy ?? 0.5) + (/^[pv]_/.test(s.a.id) ? 0.025 : 0)); (u.uShake!.value as THREE.Vector2).set(shx, shy); (u.uDB!.value as THREE.Vector2).set(dbx, dby);
  // roto text
  const RW = (u.uRes!.value as THREE.Vector2).x, RH = (u.uRes!.value as THREE.Vector2).y;
  if (st.textCanvas.width !== RW || st.textCanvas.height !== RH) { st.textCanvas.width = RW; st.textCanvas.height = RH; st.textTex.dispose(); }
  const c = st.textCanvas.getContext('2d')!; c.clearRect(0, 0, RW, RH); c.fillStyle = 'rgba(0,0,0,0.004)'; c.fillRect(0, 0, 1, 1);
  if (s.text && e >= (s.text.t0 ?? s.t0)) {
    const tl = e - (s.text.t0 ?? s.t0); const sc = 1 + 0.25 * Math.exp(-tl / 0.08) + 0.02 * tl;
    const k = Math.min(RW / 1920, RH / 1080);
    c.save(); c.translate(RW / 2, RH * (PORTRAIT ? 0.2 : (s.text.y ?? 0.45))); c.scale(sc * k, sc * k); c.transform(1, 0, -0.12, 1, 0, 0);
    c.font = `900 ${s.text.px}px "Archivo-1125-900", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; (c as unknown as { letterSpacing: string }).letterSpacing = '8px';
    { const w = c.measureText(s.text.s).width * sc * k * 1.06; if (w > 0.9 * RW) c.scale(0.9 * RW / w, 0.9 * RW / w); }
    c.fillStyle = '#ff2b6b'; c.fillText(s.text.s, -10, 8); c.fillStyle = '#20e0ff'; c.fillText(s.text.s, 10, -6); c.fillStyle = '#fff'; c.fillText(s.text.s, 0, 0); c.restore();
  }
  st.textTex.needsUpdate = true; set('uTextBehind', s.text?.behind ? 1 : 0);
  // hand-drawn overlay (Fortiche layer)
  if (st.frontCanvas.width !== RW || st.frontCanvas.height !== RH) { st.frontCanvas.width = RW; st.frontCanvas.height = RH; st.frontTex.dispose(); }
  const fc = st.frontCanvas.getContext('2d')!; fc.setTransform(1, 0, 0, 1, 0, 0); fc.clearRect(0, 0, RW, RH); fc.fillStyle = 'rgba(0,0,0,0.004)'; fc.fillRect(0, 0, 1, 1);
  fc.setTransform(RW / 1920, 0, 0, RH / 1080, 0, 0);
  const zNow = zoom, cxNow = (u.uC0!.value as THREE.Vector2).x, cyNow = (u.uC0!.value as THREE.Vector2).y;
  const help: DrawHelp = { chalk: (id, col, on) => { const l = [s.a, s.b, s.c, s.d].find((x) => x?.id === id); const fs = st.src[id]; if (!l || !fs?.hasMatte) return; const img = fs.matte(l.src(e)).image as CanvasImageSource | undefined; if (!img) return;
    const map = (uu: number, vv: number): [number, number] => [(0.5 + (uu - cxNow) * zNow) * 1920, (0.5 + (vv - (1 - cyNow)) * zNow) * 1080];
    contourOf(img, 1920, 1080, map, 112).slice(0, 2).forEach((line, k) => stroke(fc, line, { w: 7, col, boil: boilFrame(e), jit: 1.5, chalk: 0.6, glow: 0.8, on, seed: 7 + k })); } };
  if (s.draw && (fx.toBlack ?? 0) < 0.99) s.draw(fc, e, lt, d, help);
  // sparks on every slammed cut after the drop, at the subject
  if (e > DROP && (s.slam ?? 0) >= 0.2 && lt < 0.3 && s.mode !== 'void') { const x = (0.5 + (trackX(s.a.id, s.a.src(e)) - cxNow) * zNow) * 1920; for (let i = 0; i < 7; i++) { const a = i * 0.9 + s.t0 * 3, r0 = 120 + lt * 900, r1 = r0 + 90 * (1 - lt / 0.3); stroke(fc, [[x + Math.cos(a) * r0, 540 + Math.sin(a) * r0 * 0.7], [x + Math.cos(a) * r1, 540 + Math.sin(a) * r1 * 0.7]], { w: 6, col: i % 2 ? CYAN : PINK, boil: boilFrame(e), jit: 2, chalk: 0.3, glow: 1, alpha: 1 - lt / 0.3, seed: 200 + i }); } }
  st.frontTex.needsUpdate = true;
}

// ------------------------------------------------------------------ SIGNATURE 1: pull out of his eye into the wall, slam, dead stop, burst
function wallFx(st: St, cam: THREE.PerspectiveCamera, e: number) {
  st.wall.visible = true;
  const t0 = G(4, 1), lt = e - t0;
  const slamT = G(4, 3) - t0;
  const slam = easeOut((lt - slamT) / (6 * F)) * (lt > slamT ? 1 : 0);
  const after = lt >= DROP - t0;
  st.wall.children.forEach((q, i) => {
    if (q === st.burst) return;
    q.visible = !after;
    const m = st.wallMats[i]!; const id = q.userData.id as string;
    m.uniforms.uT!.value = st.src[id]!.frame(wallT(id, e, i));
    const flare = Math.exp(-((e - (t0 + Math.floor(lt / (BEAT / 2)) * BEAT / 2)) / 0.05)) * ((i + Math.floor(lt / (BEAT / 2))) % 5 === 0 ? 1 : 0);
    m.uniforms.uBright!.value = 1.15 + 1.2 * flare; m.uniforms.uInk!.value = slam;
    const p = st.home[i]!; const tight = new THREE.Vector3(((i % 6) - 2.5) * 1.62, (Math.floor(i / 6) - 1.5) * 0.92, -1.5);
    q.position.copy(p).lerp(tight, slam); q.position.z += 0.3 * Math.sin(e * 1.4 + i) * (1 - slam);
    q.rotation.set(0.12 * Math.sin(e + i) * (1 - slam), -p.x * 0.1 * (1 - slam), 0);
  });
  // centre screen: Miles' eye (pull-out source) -> at the drop, Miles bursts through
  const burstAt = DROP - t0;
  st.burst.position.set(0, 0, -1.2); st.burst.scale.setScalar(1);
  const bm = st.burstMat.uniforms; bm.uT!.value = st.src.a_jinx_eyes!.frame(1.6 + lt * 0.5); bm.uInk!.value = slam * 0.6; bm.uBright!.value = 1.2;
  st.burst.visible = lt < burstAt;
  // camera: starts inside the eye (screen fills frame), rockets back, banks; reverses on the slam; creeps through the dead stop
  const pull = easeOut(lt / (slamT * 0.9));
  const back = new THREE.Vector3(0, 0, -1.2 + 0.62).lerp(new THREE.Vector3(0.4, 0.2, 7.5), pull);
  const push = easeOut((lt - slamT) / 0.25) * (lt > slamT ? 1 : 0);
  const p = back.clone().lerp(new THREE.Vector3(0, 0, 2.6), push);
  const dead = A.deadStop; if (e > dead[0]) p.z -= (e - dead[0]) * 0.25;
  const jit = e > DROP - 8 * F ? 0.01 : 0; p.x += jit * Math.sin(e * 300); p.y += jit * Math.cos(e * 270);
  cam.position.copy(p); cam.lookAt(0, 0, -1.2); cam.fov = 50; cam.updateProjectionMatrix(); cam.rotateZ(-0.1 + 0.2 * pull - 0.1 * push);
  // the burst: shards of the centre screen fly past the lens for 14 frames after the drop
  st.miles.visible = false;
  if (lt >= burstAt - 3 * F) {
    // roto Miles bursts through the centre screen toward the lens
    const k = (lt - (burstAt - 3 * F)) / (9 * F); const sp = st.src.d_vi_punch!; const tt = 0.6 + (e - DROP) * 0.4;
    const mm = st.milesMat.uniforms; mm.uT!.value = sp.frame(tt); mm.uM!.value = sp.matte(tt); mm.uBright!.value = 1.2;
    st.miles.visible = k < 1.6; st.miles.position.set(0, -0.05, -1.25 + 3.2 * easeIn(Math.min(1, k)) ); st.miles.scale.setScalar(0.8 + 1.4 * k); st.miles.lookAt(cam.position);
  }
  if (lt >= burstAt) shardsFly(st, cam, e - DROP, st.src.a_jinx_eyes!.frame(2.0), new THREE.Vector3(0, 0, -1.2));
}
function shardsFly(st: St, cam: THREE.PerspectiveCamera, t: number, tex: THREE.Texture, origin: THREE.Vector3) {
  st.shards.visible = true; st.shardMat.uniforms.uT!.value = tex; st.shardMat.uniforms.uA!.value = Math.max(0, 1 - t / 0.35);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
  st.shardSeed.forEach((sd, i) => {
    const p = origin.clone().add(sd.p).addScaledVector(sd.d, t * (1.2 - 0.6 * t));
    eu.set(sd.r.x * t, sd.r.y * t, sd.r.z * t); q.setFromEuler(eu);
    m4.compose(p, q, new THREE.Vector3(1, 1, 1).multiplyScalar(1.4)); st.shards.setMatrixAt(i, m4);
  });
  st.shards.instanceMatrix.needsUpdate = true;
}
function lensShatter(st: St, cam: THREE.PerspectiveCamera, e: number) {
  const t = e - (G(14, 4) + 4 * F);
  cam.position.set(0, 0, 2); cam.lookAt(0, 0, 0); cam.fov = 50; cam.updateProjectionMatrix();
  shardsFly(st, cam, t, st.src.c_boom3!.frame(0.3), new THREE.Vector3(0, 0, 0.9));
}

// ------------------------------------------------------------------ bar 12 reprise: 3x3 mosaic slams on the tier-1 hits
const mosT = (id: string, e: number, i: number) => { const d = (ANCH[id]?.dur ?? 1) - 0.05; return ((0.2 + (e - G(12, 1)) * 0.9 + i * 0.11) % d + d) % d; };
function mosaicFx(st: St, cam: THREE.PerspectiveCamera, e: number) {
  st.wall.visible = true; st.burst.visible = false;
  const lt = e - G(12, 1), D = G(13, 1) - G(12, 1);
  const hits = A.tier1.filter((t) => t >= G(12, 1) - 0.01 && t < G(13, 1) - 0.1);
  if (!hits.length) hits.push(G(12, 1));
  let slam = 0; for (const h of hits) { const k = e - h; if (k >= 0) slam = Math.max(slam, easeOut(k / (6 * F)) * (1 - sm(0.18, 0.42, k))); }
  const final = easeIn(sm(D - 0.3, D, lt));
  st.wall.children.forEach((q, i) => {
    if (q === st.burst) return;
    if (i >= 9) { q.visible = false; return; }
    q.visible = true; const id = MOSAIC[i]! + '_s'; const m = st.wallMats[i]!;
    m.uniforms.uT!.value = st.src[id]!.frame(mosT(MOSAIC[i]!, e, i)); m.uniforms.uInk!.value = 0; m.uniforms.uBright!.value = 1.15 + 0.6 * slam;
    const c = i % 3, r = Math.floor(i / 3);
    const tight = new THREE.Vector3((c - 1) * 1.62, (1 - r) * 0.92, 0);
    const loose = new THREE.Vector3((c - 1) * 2.1 + Math.sin(i * 2.1) * 0.3, (1 - r) * 1.25 + Math.cos(i * 1.7) * 0.2, -0.6 - (i % 4) * 0.5);
    q.position.copy(loose).lerp(tight, Math.max(slam, final));
    q.rotation.set(0.25 * Math.sin(i + e * 1.5) * (1 - slam), 0.3 * Math.cos(i * 1.3 + e) * (1 - slam), 0.08 * Math.sin(i * 3.1) * (1 - slam));
  });
  const centre = st.wall.children[4]!.position;
  const p = new THREE.Vector3(0.5 * Math.sin(lt * 1.7), 0.15 * Math.cos(lt * 1.3), 3.3 - 0.5 * slam).lerp(new THREE.Vector3(centre.x, centre.y, 0.62), final);
  cam.position.copy(p); cam.lookAt(centre.x * final, centre.y * final, 0); cam.fov = 48; cam.updateProjectionMatrix(); cam.rotateZ(0.12 * Math.sin(lt * 2.2) * (1 - final));
}

// ------------------------------------------------------------------ bars 9–10.3: the pop-up comic book
const BK = { l1: 'p_zine1', r1: 'p_hero', l2: 'v_pavitr', r2: 'c_hex' } as const;
const bkT = (e: number, id: string, rate = 0.5) => Math.min((ANCH[id]?.dur ?? 1) - 0.05, Math.max(0, 0.15 + (e - G(9, 1)) * rate));
const hexT = (e: number) => Math.max(0, peak('c_hex') - 0.45 + (e - G(10, 1)) * 0.5);
const hobie2T = (e: number) => Math.min(1.4, 0.15 + Math.floor((e - G(9, 1)) * 12) / 12 * 0.75);
const gwenT = (e: number) => Math.min(3.4, 2.2 + Math.floor((e - G(9, 1)) * 12) / 12 * 0.5);
const spotT = (e: number) => Math.min(1.9, 0.9 + Math.floor((e - G(9, 1)) * 12) / 12 * 0.4);
function bookUses(e: number): [string, number, boolean][] {
  return [[BK.l1, bkT(e, BK.l1), false], [BK.r1, bkT(e, BK.r1), false], [BK.l2, bkT(e, BK.l2), false], [BK.r2, hexT(e), false],
    ['p_hobie2', hobie2T(e), false], ['c_gwen_swing', gwenT(e), true], ['v_pavitr_swing', spotT(e), true]];
}
/** Pop-up rise: flat (−90°) → standing with a springy overshoot over ~9 frames, triggered at t. */
const rise = (e: number, t: number) => {
  if (e < t) return -Math.PI / 2;
  const k = (e - t) / (9 * F);
  const over = k < 1 ? easeOut(k) * 1.1 : 1 + 0.1 * Math.exp(-(k - 1) * 3) * Math.cos((k - 1) * 4);
  return -Math.PI / 2 * (1 - over);
};
function bookFx(st: St, cam: THREE.PerspectiveCamera, e: number) {
  st.book.visible = true;
  const lt = e - G(9, 1);
  const tex = (id: string, t: number) => st.src[id]!.frame(t);
  st.pageMats.l1.uniforms.uT!.value = tex(BK.l1, bkT(e, BK.l1)); st.pageMats.r1.uniforms.uT!.value = tex(BK.r1, bkT(e, BK.r1));
  st.pageMats.l2.uniforms.uT!.value = tex(BK.l2, bkT(e, BK.l2)); st.pageMats.r2.uniforms.uT!.value = tex(BK.r2, hexT(e));
  const pulse = imp(A.tier1.concat(T2).sort((x, y) => x - y), e, 0.06);
  for (const m of Object.values(st.pageMats)) m.uniforms.uBright!.value = 1.05 + 0.25 * pulse;
  const hm = st.hobieMat.uniforms; const ht = hobie2T(e); hm.uT!.value = st.src.p_hobie2!.frame(ht); hm.uBright!.value = 1.15;
  const gm = st.gwenMat.uniforms; const gt = gwenT(e); gm.uT!.value = st.src.c_gwen_swing!.frame(gt); gm.uM!.value = st.src.c_gwen_swing!.matte(gt); gm.uBright!.value = 1.1;
  const sm2 = st.spotMat.uniforms; const stt = spotT(e); sm2.uT!.value = st.src.v_pavitr_swing!.frame(stt); sm2.uM!.value = st.src.v_pavitr_swing!.matte(stt); sm2.uBright!.value = 1.1;
  // cards: Hobie (9.1), NO (9.2), RULES (9.3); the guitar hit (9.4) shatters the words and turns the page; Gwen (10.1), Spot (10.2)
  const brk = G(9, 4);
  const hit94 = imp([brk], e, 0.08);
  const foldH = sm(brk + 0.02, brk + 0.2, e);
  st.cards.hobie.rotation.x = (rise(e, G(9, 1)) + 0.35 * hit94) * (1 - foldH) - Math.PI / 2 * foldH;
  st.cards.no.rotation.x = rise(e, G(9, 2)); st.cards.rules.rotation.x = rise(e, G(9, 3));
  st.cards.no.visible = st.cards.rules.visible = e < brk;
  const fold = easeIn(sm(G(10, 3) - 0.42, G(10, 3) - 0.12, e));
  st.cards.gwen.rotation.x = rise(e, G(10, 1)) * (1 - fold) - Math.PI / 2 * fold; st.cards.spot.rotation.x = rise(e, G(10, 2));
  st.cards.gwen.visible = e >= G(10, 1) - 0.01; st.cards.spot.visible = e >= G(10, 2) - 0.01;
  const turn = sm(brk + 0.02, G(10, 1) - 0.02, e);
  st.turner.rotation.z = 0;
  for (const m of st.bendMats) m.uniforms.uTurn!.value = turn;
  { const x = 0.82, a = pageAngle(turn, x); st.cards.hobie.position.set(x * Math.cos(a) - 0.006 * Math.sin(a), x * Math.sin(a) + 0.006 * Math.cos(a), -0.1); st.cards.hobie.rotation.z = a; }
  st.cards.hobie.visible = turn < 0.97;
  for (const k of ['gwen', 'spot'] as const) { const c = st.cards[k], sh = st.shadows[k]; const up = clamp01((c.rotation.x + Math.PI / 2) / (Math.PI / 2)); sh.visible = c.visible; sh.scale.set(1, 1, 0.15 + 0.55 * up); sh.rotation.y = 0.35;
    const src = (k === 'gwen' ? st.gwenMat : st.spotMat).uniforms, dst = (sh.material as THREE.ShaderMaterial).uniforms; dst.uT!.value = src.uT!.value; dst.uM!.value = src.uM!.value; dst.uAlpha!.value = 0.42 * up; }
  st.cards.gwen.rotation.y = 0.08 * Math.sin(lt * 2.1); st.cards.spot.rotation.y = -0.08 * Math.sin(lt * 1.7 + 1);
  if (e >= brk && e < brk + 0.4) shardsFly(st, cam, e - brk, st.src.p_hero!.frame(1.0), new THREE.Vector3(-0.85, 0.15, 0.0));
  // camera: low over the open book, swinging and punching in on the hits; then it rises and dives straight down into the right page
  const punch = imp([G(9, 1), G(9, 2), G(9, 3), brk, G(10, 1), G(10, 2)], e, 0.07);
  const yaw = -0.28 + 0.56 * easeOut(lt / (BAR * 1.75));
  const orbit = new THREE.Vector3(Math.sin(yaw) * 1.25, 1.62 - 0.14 * punch, Math.cos(yaw) * 1.25 + 0.2 - 0.22 * punch);
  const look = new THREE.Vector3(0.08 * Math.sin(yaw), 0.05, -0.12);
  const diveK = easeIn(sm(G(10, 3) - 0.42, G(10, 3), e));
  const top = new THREE.Vector3(0.85, PORTRAIT ? 0.62 : 0.93, 0.0);
  if (PORTRAIT) { const tx = 0.8 + (-0.75 - 0.8) * sm(G(9, 2) - 0.1, G(9, 2) + 0.05, e) + (0.1 + 0.75) * sm(G(9, 4) - 0.05, G(9, 4) + 0.15, e) + (0.55 - 0.1) * sm(G(10, 1) - 0.15, G(10, 1), e);
    orbit.set(tx + 0.25 * Math.sin(yaw), 1.5 - 0.12 * punch, 1.05 - 0.2 * punch); look.set(tx, 0.18, -0.1); }
  if (diveK > 0) cam.up.set(0, 1, 0).lerp(new THREE.Vector3(0, 0, -1), diveK).normalize();
  cam.position.copy(orbit).lerp(top, diveK);
  cam.lookAt(look.lerp(new THREE.Vector3(0.85, 0, 0), diveK));
  cam.fov = PORTRAIT ? 62 + 6 * diveK : 50 + 2 * diveK; cam.updateProjectionMatrix();
  if (diveK <= 0) cam.rotateZ(0.05 * Math.sin(lt * 2.3) - 0.04 * punch);
}
