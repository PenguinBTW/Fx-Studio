// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Spider-Verse velocity edit (PLAN.md): 25 trailer shots as separate FootageSources, a shot list on the
// "What's Up Danger" beat grid, velocity speed ramps, momentum-matched transitions (zoom-through, whip, spin:
// the outgoing shot accelerates into the cut, the incoming one continues the motion) and a comic-print shader
// (CMY misregistration, Ben-Day halftone, ink, dimension glitch, spider-sense squiggles, cut-outs, text behind).
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import HITS from './hits.json';

type V3 = [number, number, number];
interface Fx {
  zoom: number; cx: number; cy: number; rot: number; shx: number; shy: number; dbx: number; dby: number;
  rgb: number; mis: number; zblur: number; invert: number; ink: number; half: number; sat: number; contrast: number; expo: number;
  flash: number; black: number; glitch: number; cut: number; bg: number; lines: number; spin: number; echo: number; aura: number; auraCol: V3;
  sense: number; senseX: number; senseY: number; textBehind: number; letter: number; leak: number;
}
const BASE: Fx = {
  zoom: 1, cx: 0.5, cy: 0.5, rot: 0, shx: 0, shy: 0, dbx: 0, dby: 0, rgb: 0, mis: 0.0006, zblur: 0, invert: 0, ink: 0, half: 0, sat: 1.32, contrast: 1.16, expo: 1.04,
  flash: 0, black: 0, glitch: 0, cut: 0, bg: 0, lines: 0, spin: 0, echo: 0, aura: 0, auraCol: [1, 1, 1], sense: 0, senseX: 0.5, senseY: 0.35, textBehind: 0, letter: 0, leak: 0,
};
type Draw = (c: CanvasRenderingContext2D, e: number, lt: number, d: number) => void;
type Tr = 'zoom' | 'whipL' | 'whipR' | 'spin' | 'flash' | 'none';
interface Shot { t0: number; t1: number; id: string; src: (lt: number) => number; m?: boolean; fx?: (e: number, lt: number, d: number) => Partial<Fx>; back?: Draw; front?: Draw; tin?: Tr; tout?: Tr }

const H = HITS as { kick: number[]; snare: number[] };
const BT = 0.6316;
const K = (k: number) => -0.002 + BT * k; // beat k (edit seconds); drop at k8
const envAt = (list: number[], e: number, decay: number) => { let v = 0; for (const t of list) { if (t > e) break; v = Math.exp(-(e - t) * decay); } return v; };
const kick = (e: number, d = 12) => envAt(H.kick, e, d);
const snare = (e: number, d = 14) => envAt(H.snare, e, d);
const beat = (e: number, d = 8) => Math.exp(-(((e + 0.005) % BT) + BT) % BT * d);
const hit = (lt: number, at = 0, decay = 10) => (lt >= at ? Math.exp(-(lt - at) * decay) : 0);
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lin = (s0: number, sp: number) => (lt: number) => s0 + lt * sp;
const frz = (s: number) => () => s;
/** Velocity ramp: race through `fast` of the source in the first `at` of the shot, then crawl to `end`. */
const vel = (L: number, D: number, at = 0.3, fast = 0.65, end = 0.95) => (lt: number) => {
  const u = lt / L;
  if (u < at) { const k = u / at; return D * fast * (1 - (1 - k) * (1 - k)); }
  return D * (fast + (end - fast) * ((u - at) / (1 - at)));
};
/** Smooth decaying shake (sinusoidal, not jitter): what editors do with keyframed shakes. */
const sshake = (e: number, amp: number): Partial<Fx> => ({ shx: amp * Math.sin(e * 41), shy: amp * 0.8 * Math.cos(e * 33), rot: amp * 1.2 * Math.sin(e * 27) });
const bounce = (e: number, amt = 0.07) => 1 + amt * beat(e, 7);

// ------------------------------------------------------------------ lettering
const COMIC = '"Comic Sans MS", "Archivo-1125-700", sans-serif';
const HEAVY = '"Archivo-1125-900", "Impact", sans-serif';
function caption(c: CanvasRenderingContext2D, txt: string, x: number, y: number, lt: number, px = 40) {
  if (lt < 0) return;
  const n = Math.floor(Math.min(1, lt * 2.2) * txt.length);
  c.save(); c.font = `700 ${px}px ${COMIC}`; c.textBaseline = 'middle';
  const w = c.measureText(txt).width + px * 1.1, h = px * 1.8;
  const s = 1 + 0.25 * Math.exp(-lt * 18);
  c.translate(x, y); c.rotate(-0.02); c.scale(s, s);
  c.fillStyle = '#000'; c.fillRect(-w / 2 + 8, -h / 2 + 8, w, h);
  c.fillStyle = '#ffe23a'; c.fillRect(-w / 2, -h / 2, w, h);
  c.strokeStyle = '#000'; c.lineWidth = 5; c.strokeRect(-w / 2, -h / 2, w, h);
  c.fillStyle = '#111'; c.textAlign = 'left'; c.fillText(txt.slice(0, n), -w / 2 + px * 0.55, 2);
  c.restore();
}
/** Comic SFX / title lettering with misregistered CMY drop shadows. */
function sfx(c: CanvasRenderingContext2D, txt: string, x: number, y: number, px: number, lt: number, o: { rot?: number; fill?: string; font?: string; skew?: number } = {}) {
  if (lt < 0) return;
  const s = 1 + 1.4 * Math.exp(-lt * 20), j = 10 * Math.exp(-lt * 10);
  c.save(); c.translate(x + Math.sin(lt * 90) * j, y + Math.cos(lt * 70) * j); c.rotate(o.rot ?? -0.06); c.transform(1, 0, o.skew ?? -0.12, 1, 0, 0); c.scale(s, s);
  c.globalAlpha = Math.min(1, lt * 30); c.font = `900 ${px}px ${o.font ?? HEAVY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.fillStyle = '#00d9ff'; c.fillText(txt, -px * 0.05, px * 0.04);
  c.fillStyle = '#ff2bd6'; c.fillText(txt, px * 0.05, px * 0.07);
  c.lineWidth = px * 0.11; c.strokeStyle = '#0a0a12'; c.strokeText(txt, 0, 0);
  c.fillStyle = o.fill ?? '#ffffff'; c.fillText(txt, 0, 0);
  c.restore();
}
/** Glitching title: the word splits into RGB slices that jitter. */
function glitchTitle(c: CanvasRenderingContext2D, txt: string, x: number, y: number, px: number, e: number, a = 1) {
  c.save(); c.globalAlpha = a; c.font = `900 ${px}px ${HEAVY}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const r = (n: number) => { const v = Math.sin(n * 91.7 + Math.floor(e * 18) * 13.1) * 4375.5; return v - Math.floor(v); };
  for (let i = 0; i < 9; i++) {
    const y0 = y - px * 0.55 + (i / 9) * px * 1.1, hh = px * 1.1 / 9;
    c.save(); c.beginPath(); c.rect(x - 1200, y0, 2400, hh + 1); c.clip();
    const dx = (r(i) - 0.5) * 60 * (r(i + 20) > 0.8 ? 1 : 0.04);
    c.fillStyle = '#ff2bd6'; c.fillText(txt, x + dx - 9, y); c.fillStyle = '#00d9ff'; c.fillText(txt, x + dx + 9, y); c.fillStyle = '#ffffff'; c.fillText(txt, x + dx, y);
    c.restore();
  }
  c.restore();
}

// ------------------------------------------------------------------ the edit
const S: Shot[] = [];
const add = (s: Shot) => S.push(s);
const D: Record<string, number> = { swing1: 1.04, swing2: 4.08, gwen_portal: 1.29, miguel_mask: 1.0, hand: 0.5, fall_pink: 4.75, miles_angry: 0.83, train_run: 1.54, train_run2: 1.33, punk_bike: 1.2, glitch_green: 3.67, gwen_pop: 1.04, miguel_hex: 0.58, crowd: 1.37, neon_lines: 1.46, explosion: 0.79, swing_dark: 6.5, jump_purple: 0.83, miles_top: 1.42, fall_sky: 1.04, miles_2099: 2.33, portal_miles: 0.71, portal_hex: 2.79, upside: 3.29, hands_dark: 5.54 };

// ---- v2: camera-driven velocity edit, no graphics. Beat k at K(k); drop at k8 (5.05 s), end k48 (30.31 s).
const ease3 = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
/** Editor-style camera: zoom bounce on every beat (eased), motion-blurred shake bursts on snares, slow drift. */
const cam = (e: number, lt: number, d: number, o: { z?: number; drift?: number; b?: number; sh?: number; cx?: number; cy?: number } = {}): Partial<Fx> => {
  const bp = ((e + 0.002) % BT + BT) % BT;
  const bz = (o.b ?? 0.09) * Math.exp(-bp * 9);
  const sn = snare(e, 11) * (o.sh ?? 1);
  return {
    zoom: (o.z ?? 1.06) * (1 + (o.drift ?? 0.05) * (lt / Math.max(0.3, d))) * (1 + bz),
    cx: o.cx ?? 0.5, cy: o.cy ?? 0.5,
    shx: 0.022 * sn * Math.sin(e * 88), shy: 0.018 * sn * Math.cos(e * 71), rot: 0.035 * sn * Math.sin(e * 63),
    rgb: 0.012 * sn, flash: 0.12 * kick(e, 20),
  };
};
const VEL = (L: number, Dsrc: number, at = 0.22, fast = 0.62, end = 0.97) => vel(L, Dsrc, at, fast, end);
const DI = (id: string) => D[id.replace(/_i$/, '')]!;
const shot = (k0: number, k1: number, id: string, src: (lt: number) => number, tin: Tr, tout: Tr, extra: (e: number, lt: number, d: number) => Partial<Fx> = () => ({}), camO: Parameters<typeof cam>[3] = {}) =>
  add({ t0: K(k0), t1: K(k1), id, src, tin, tout, fx: (e, lt, d) => ({ ...cam(e, lt, d, camO), ...extra(e, lt, d) }) });

// INTRO k0-k8: one cut per beat, dark lifting to bright, a zoom riser into the drop
shot(0, 1, 'miles_top', lin(0.2, 0.8), 'none', 'zoom', (e, lt) => ({ expo: 0.8 + 0.25 * lt }), { z: 1.25, drift: -0.12 });
shot(1, 2, 'hands_dark', lin(1.2, 1.3), 'zoom', 'whipL', () => ({ expo: 0.85 }), { z: 1.15 });
shot(2, 3, 'miguel_mask', lin(0.0, 0.9), 'whipL', 'spin', () => ({ expo: 0.9 }), { z: 1.12 });
shot(3, 4, 'gwen_portal', lin(0.1, 0.9), 'spin', 'zoom', () => ({ expo: 0.95 }), { z: 1.08 });
shot(4, 5, 'portal_hex', lin(0.6, 1.5), 'zoom', 'whipR', () => ({}), { z: 1.06 });
shot(5, 6, 'miles_angry_i', lin(0.0, 0.6), 'whipR', 'zoom', () => ({}), { z: 1.2, cy: 0.55 });
shot(6, 6.5, 'miguel_hex', lin(0.0, 0.9), 'zoom', 'none', () => ({ flash: 0.3 }), { z: 1.15 });
shot(6.5, 7, 'glitch_green', lin(0.5, 1.2), 'none', 'none', () => ({ rgb: 0.02 }), { z: 1.1 });
// the riser: continuous accelerating push into the drop, white-out on the last 1/8
add({ t0: K(7), t1: K(8), id: 'fall_sky_i', src: lin(0.1, 0.55), tin: 'flash', tout: 'flash', fx: (e, lt, d) => ({ zoom: 1.05 + 1.1 * Math.pow(lt / d, 3), zblur: 0.6 * Math.pow(lt / d, 2), rot: 0.25 * Math.pow(lt / d, 3), rgb: 0.02 * lt / d, flash: Math.max(0, (lt - d + 0.12) / 0.12) }) });

// DROP k8-k48
shot(8, 10, 'train_run_i', VEL(2 * BT, DI('train_run_i'), 0.18, 0.5, 0.97), 'flash', 'whipR', (e, lt) => ({ flash: hit(lt, 0, 6), zblur: 0.25 * hit(lt, 0, 4) }), { z: 1.08, b: 0.12 });
shot(10, 11, 'train_run2_i', VEL(BT, DI('train_run2_i'), 0.3, 0.7), 'whipR', 'zoom', () => ({}), { z: 1.06 });
shot(11, 12, 'punk_bike_i', VEL(BT, DI('punk_bike_i'), 0.3, 0.65), 'zoom', 'spin', () => ({}), { z: 1.08 });
shot(12, 14, 'swing2_i', VEL(2 * BT, DI('swing2_i'), 0.3, 0.45, 0.8), 'spin', 'whipL', () => ({}), { z: 1.05, b: 0.11 });
shot(14, 14.5, 'jump_purple_i', lin(0.1, 1.0), 'whipL', 'none', () => ({}), { z: 1.1 });
shot(14.5, 15, 'explosion', lin(0.0, 1.4), 'none', 'flash', (e, lt) => ({ flash: hit(lt, 0, 14), zblur: 0.3 }), { z: 1.15, b: 0.2 });
shot(15, 16, 'gwen_pop_i', VEL(BT, DI('gwen_pop_i'), 0.25, 0.4, 0.95), 'flash', 'zoom', () => ({}), { z: 1.1, drift: 0.12 });
shot(16, 18, 'crowd_i', VEL(2 * BT, DI('crowd_i'), 0.25, 0.65), 'zoom', 'spin', () => ({}), { z: 1.08 });
shot(18, 20, 'glitch_green', lin(0.3, 1.2), 'spin', 'whipR', (e) => ({ glitch: 0.35 * snare(e, 8), rgb: 0.02 * snare(e, 8) }), { z: 1.08 });
shot(20, 21, 'neon_lines', VEL(BT, D.neon_lines, 0.3, 0.6), 'whipR', 'zoom', () => ({}), { z: 1.1 });
shot(21, 22, 'upside', lin(1.0, 1.4), 'zoom', 'spin', () => ({}), { z: 1.08 });
shot(22, 24, 'swing_dark', VEL(2 * BT, D.swing_dark, 0.35, 0.55, 0.8), 'spin', 'whipL', () => ({}), { z: 1.06 });
// half-beat montage with eased transitions
const m1: [string, number, Tr][] = [['fall_pink_i', 1.2, 'whipL'], ['train_run_i', 0.7, 'zoom'], ['punk_bike_i', 0.3, 'spin'], ['swing1_i', 0.2, 'whipR'], ['jump_purple_i', 0.3, 'zoom'], ['miles_2099_i', 0.4, 'whipL'], ['crowd_i', 0.6, 'spin'], ['portal_miles', 0.1, 'zoom']];
m1.forEach(([id, s0, tr], i) => shot(24 + i * 0.5, 24.5 + i * 0.5, id, lin(s0, 0.9), i ? m1[i - 1]![2] : 'whipL', tr, () => ({}), { z: 1.08, b: 0.12 }));
// hero slow-mo
shot(28, 30, 'miles_2099_i', VEL(2 * BT, DI('miles_2099_i'), 0.15, 0.35, 0.95), 'zoom', 'whipR', (e, lt) => ({ flash: 0.6 * hit(lt, 0, 7), leak: 0.6 }), { z: 1.06, drift: 0.08 });
shot(30, 32, 'fall_pink_i', VEL(2 * BT, DI('fall_pink_i'), 0.3, 0.5, 0.85), 'whipR', 'spin', () => ({}), { z: 1.06 });
shot(32, 34, 'train_run_i', VEL(2 * BT, DI('train_run_i'), 0.12, 0.3, 0.9), 'spin', 'flash', (e, lt) => ({ leak: 0.5 }), { z: 1.1, b: 0.1 });
// quarter-beat flicker strobe
const fl = ['punk_bike_i', 'gwen_pop_i', 'miguel_mask', 'train_run2_i', 'explosion', 'crowd_i', 'swing1_i', 'miles_angry_i'];
fl.forEach((id, i) => shot(34 + i * 0.25, 34.25 + i * 0.25, id, frz(Math.min(DI(id) - 0.1, 0.3 + (i % 3) * 0.2)), 'none', 'none', (e, lt) => ({ flash: lt < 1 / 40 ? 0.45 : 0, invert: i === 3 || i === 7 ? 1 : 0, rgb: 0.02 }), { z: 1.12 + 0.04 * (i % 2), b: 0 }));
shot(36, 37, 'swing1_i', VEL(BT, DI('swing1_i'), 0.3, 0.6), 'flash', 'zoom', () => ({}), { z: 1.06 });
shot(37, 38, 'miguel_mask', lin(0.0, 0.9), 'zoom', 'whipL', () => ({}), { z: 1.12 });
shot(38, 39, 'gwen_portal', lin(0.2, 0.9), 'whipL', 'spin', () => ({}), { z: 1.08 });
shot(39, 40, 'portal_miles', lin(0.0, 0.7), 'spin', 'flash', () => ({}), { z: 1.1 });
// the final run: slow-mo push on Miles, freeze-flash, hero shot, out on the last beat
shot(40, 44, 'miles_angry_i', VEL(4 * BT, DI('miles_angry_i'), 0.1, 0.25, 0.97), 'flash', 'zoom', (e, lt) => ({ flash: 0.7 * hit(lt, 0, 6), leak: 0.4 }), { z: 1.12, drift: 0.25, cy: 0.56 });
shot(44, 48, 'train_run2_i', VEL(4 * BT, DI('train_run2_i'), 0.12, 0.3, 0.95), 'zoom', 'none', (e, lt, d) => ({ leak: 0.6, flash: 0.8 * hit(lt, 0, 6) + Math.max(0, (lt - d + 0.1) / 0.1), black: lt > d - 0.03 ? 1 : 0 }), { z: 1.08, drift: 0.1 });

const shotAt = (e: number) => { for (const s of S) if (e >= s.t0 && e < s.t1) return s; return S[S.length - 1]!; };
/** Momentum-matched transitions: outgoing accelerates into the cut, incoming continues the motion. */
const W = 0.2;
function transition(fx: Fx, s: Shot, lt: number, d: number) {
  const o = sm(d - W, d, lt), i = 1 - sm(0, W, lt);
  const oo = o * o, ii = i * i;
  const apply = (tr: Tr | undefined, k: number, out: boolean) => {
    if (!tr || k <= 0) return;
    if (tr === 'zoom') { fx.zoom *= out ? 1 + 2.2 * k : 1 + 1.6 * k; fx.zblur += 0.9 * k; }
    else if (tr === 'whipL' || tr === 'whipR') { const dir = tr === 'whipL' ? -1 : 1; fx.shx += (out ? dir * 0.55 : -dir * 0.55) * k; fx.dbx += dir * 0.06 * k; }
    else if (tr === 'spin') { fx.rot += (out ? 1.1 : -1.1) * k; fx.zoom *= 1 + 0.4 * k; fx.zblur += 0.5 * k; }
    else if (tr === 'flash') fx.flash = Math.max(fx.flash, out ? sm(0.5, 1, k) : k);
  };
  apply(s.tout, oo, true); apply(s.tin, ii, false);
}

// ------------------------------------------------------------------ comic-print shader
const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex, uMatte, uText, uFront;
uniform vec2 uRes, uCenter, uShake, uDirBlur, uSense;
uniform float uTime, uZoom, uRot, uRGB, uMis, uZBlur, uInvert, uInk, uHalf, uSat, uContrast, uExpo, uFlash, uBlack, uGlitch, uLetter;
uniform float uCut, uBg, uLines, uSpin, uEcho, uAura, uSenseAmt, uTextBehind, uHasMatte, uLeak;
uniform vec3 uAuraCol;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec2 xf(vec2 uv, float zoom) {
  float ar = uRes.x / uRes.y; vec2 p = (uv - 0.5) * vec2(ar, 1.0);
  float c = cos(uRot), s = sin(uRot); p = mat2(c, -s, s, c) * p / zoom; p.x /= ar;
  return p + uCenter + uShake;
}
vec3 foot(vec2 uv) { vec2 q = abs(mod(uv + 1.0, 2.0) - 1.0); return texture2D(uTex, q).rgb; }
float mt(vec2 uv) { vec2 q = abs(mod(uv + 1.0, 2.0) - 1.0); return smoothstep(0.3, 0.7, texture2D(uMatte, q).r); }
void main() {
  vec2 uv = vUv;
  float band = floor(uv.y * 30.0), tq = floor(uTime * 24.0);
  uv.x += step(1.0 - 0.45 * uGlitch, h(vec2(band, tq))) * (h(vec2(tq, band)) - 0.5) * 0.16 * uGlitch;
  vec2 fu = xf(uv, uZoom);
  vec2 dir = fu - (uCenter + uShake);
  vec3 col = vec3(0.0);
  float N = 1.0 + floor(clamp(uZBlur + length(uDirBlur) * 8.0, 0.0, 1.0) * 14.0);
  for (int i = 0; i < 15; i++) {
    if (float(i) >= N) break;
    float k = float(i) / max(1.0, N - 1.0) - 0.5;
    vec2 q = fu - dir * uZBlur * 0.35 * (k + 0.5) - uDirBlur * k;
    vec2 m = vec2(uMis, uMis * 0.6) + dir * uRGB;
    col += vec3(foot(q + m).r, foot(q).g, foot(q - m).b);
  }
  col /= N;
  // dimension glitch: channel swaps in random blocks
  if (uGlitch > 0.001) {
    vec2 blk = floor(vUv * vec2(16.0, 9.0));
    float g = step(1.0 - 0.3 * uGlitch, h(blk + tq));
    col = mix(col, col.brg * vec3(1.2, 0.8, 1.3), g);
  }
  float m = uHasMatte > 0.5 ? mt(fu) : 0.0;
  float ar = uRes.x / uRes.y;
  vec2 sp = (vUv - 0.5) * vec2(ar, 1.0);
  float ang = atan(sp.y, sp.x), rad = length(sp);
  vec3 bg;
  if (uBg < 0.5) {
    // comic Ben-Day background: magenta dots on yellow, cyan halftone vignette
    vec2 g = mat2(0.866, -0.5, 0.5, 0.866) * gl_FragCoord.xy / 18.0;
    float dd = length(fract(g) - 0.5);
    float cov = 0.25 + 0.2 * sin(rad * 6.0 - uTime * 2.0);
    bg = mix(vec3(1.0, 0.88, 0.2), vec3(1.0, 0.18, 0.62), 1.0 - smoothstep(cov - 0.05, cov + 0.05, dd));
    bg = mix(bg, vec3(0.1, 0.75, 1.0), smoothstep(0.55, 1.1, rad) * 0.8);
  } else if (uBg < 1.5) {
    float rays = step(0.5, fract(ang * 16.0 / 6.2832 + uSpin));
    bg = mix(vec3(0.08, 0.02, 0.2), mix(vec3(1.0, 0.1, 0.45), vec3(0.1, 0.6, 1.0), 0.5 + 0.5 * sin(ang * 3.0 + uTime)), rays * 0.7) * (1.3 - rad * 0.6);
  } else bg = vec3(0.02, 0.0, 0.04);
  float bins = 150.0, fb = fract((ang / 6.2832 + 0.5) * bins), bi = floor((ang / 6.2832 + 0.5) * bins);
  float lines = smoothstep(0.3, 0.5, fb) * smoothstep(0.7, 0.5, fb) * step(0.72, h(vec2(bi, tq))) * smoothstep(0.25, 0.85, rad);
  vec3 back = mix(col, bg, uCut);
  if (uEcho > 0.001 && uHasMatte > 0.5) {
    for (int k = 3; k >= 1; k--) {
      float s = 1.0 + float(k) * 0.075 * uEcho;
      vec2 q = (fu - uCenter - uShake) / s + uCenter + uShake;
      vec3 ec = k == 1 ? vec3(1.0, 0.15, 0.55) : (k == 2 ? vec3(0.1, 0.8, 1.0) : vec3(1.0, 0.9, 0.2));
      back = mix(back, ec, mt(q) * uEcho * 0.8);
    }
  }
  vec4 tb = texture2D(uText, vUv);
  back = mix(back, tb.rgb, tb.a * uTextBehind);
  if (uAura > 0.001 && uHasMatte > 0.5) {
    float mx = m;
    for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; mx = max(mx, mt(fu + vec2(cos(a), sin(a) * ar) * 0.007)); }
    back += uAuraCol * clamp(mx - m, 0.0, 1.0) * uAura * (0.8 + 0.4 * h(vec2(tq, 2.0)));
  }
  float fa = (uCut > 0.001 || uTextBehind > 0.001) && uHasMatte > 0.5 ? m : 1.0;
  col = mix(back, col, fa);
  col = mix(col, vec3(1.0), lines * uLines);
  float l = lum(col);
  col = mix(vec3(l), col, uSat);
  col = max(vec3(0.0), (col - 0.18) * uContrast + 0.18) * uExpo;
  if (uInk > 0.001) {
    vec2 px = vec2(1.5) / uRes / uZoom;
    float gx = lum(foot(fu + vec2(px.x, 0.0))) - lum(foot(fu - vec2(px.x, 0.0)));
    float gy = lum(foot(fu + vec2(0.0, px.y))) - lum(foot(fu - vec2(0.0, px.y)));
    float e = smoothstep(0.06, 0.18, length(vec2(gx, gy)));
    col = mix(col, mix(col, vec3(0.02, 0.0, 0.05), e), uInk);
  }
  if (uHalf > 0.001) {
    // CMY Ben-Day halftone: each ink on its own screen angle
    vec3 inkc = 1.0 - clamp(col, 0.0, 1.0);
    vec3 dots;
    for (int c = 0; c < 3; c++) {
      float a = float(c) * 0.52 + 0.26;
      vec2 g = mat2(cos(a), -sin(a), sin(a), cos(a)) * gl_FragCoord.xy / 6.0;
      float dd = length(fract(g) - 0.5);
      float cov = c == 0 ? inkc.r : (c == 1 ? inkc.g : inkc.b);
      dots[c] = 1.0 - smoothstep(0.55 * sqrt(cov) - 0.05, 0.55 * sqrt(cov) + 0.05, dd);
    }
    vec3 printed = vec3(1.0) - dots;
    col = mix(col, printed * vec3(0.98, 0.96, 0.92), uHalf);
  }
  // spider-sense: squiggly concentric lines around the head
  if (uSenseAmt > 0.001) {
    vec2 sv = (vUv - uSense) * vec2(ar, 1.0);
    float r = length(sv), a = atan(sv.y, sv.x);
    float w = fract(r * 22.0 - uTime * 5.0 + 0.18 * sin(a * 11.0 + uTime * 25.0));
    float lnn = smoothstep(0.1, 0.0, abs(w - 0.5) - 0.03) * smoothstep(0.06, 0.12, r) * smoothstep(0.5, 0.25, r);
    float sel = step(0.5, fract(a * 3.0 / 6.2832 + floor(uTime * 12.0) * 0.37));
    vec3 sc = mix(vec3(1.0, 0.15, 0.3), vec3(1.0), sel);
    col = mix(col, sc, lnn * uSenseAmt * step(0.35, h(vec2(floor(a * 6.0), floor(r * 22.0 - uTime * 5.0)))));
  }
  col = mix(col, 1.0 - clamp(col, 0.0, 1.0), uInvert);
  col += (h(gl_FragCoord.xy + uTime * 100.0) - 0.5) * 0.04;
  // light leaks: two drifting warm/pink blooms
  col += uLeak * 0.55 * (vec3(1.0, 0.45, 0.18) * exp(-length((vUv - vec2(0.12 + 0.1 * sin(uTime * 0.7), 0.85)) * vec2(1.4, 2.0)) * 3.0)
       + vec3(1.0, 0.18, 0.6) * exp(-length((vUv - vec2(0.9, 0.2 + 0.12 * cos(uTime * 0.5))) * vec2(1.4, 2.0)) * 3.4));
  vec4 ft = texture2D(uFront, vUv);
  col = mix(col, ft.rgb, ft.a);
  col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 1.0));
  col *= 1.0 - clamp(uBlack, 0.0, 1.0);
  if (abs(vUv.y - 0.5) > 0.5 - uLetter) col = vec3(0.0);
  gl_FragColor = vec4(col, 1.0);
}`;

interface St { src: Record<string, FootageSource>; mat: THREE.ShaderMaterial; backCanvas: HTMLCanvasElement; backTex: THREE.CanvasTexture; frontCanvas: HTMLCanvasElement; frontTex: THREE.CanvasTexture; blank: THREE.Texture }
const ST = new WeakMap<SceneContext, St>();

export default defineScene({
  id: 'spiderverse_edit',
  async setup(ctx: SceneContext) {
    const src: Record<string, FootageSource> = {};
    for (const id of new Set(S.map((s) => s.id))) src[id] = await FootageSource.load(`footage/spiderverse/${id}`, 16);
    const backCanvas = document.createElement('canvas'); backCanvas.width = 1920; backCanvas.height = 1080;
    const backTex = new THREE.CanvasTexture(backCanvas); backTex.colorSpace = THREE.SRGBColorSpace;
    const frontCanvas = document.createElement('canvas'); frontCanvas.width = 1920; frontCanvas.height = 1080;
    const frontTex = new THREE.CanvasTexture(frontCanvas); frontTex.colorSpace = THREE.SRGBColorSpace;
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    const u: Record<string, THREE.IUniform> = { uTex: { value: blank }, uMatte: { value: blank }, uText: { value: backTex }, uFront: { value: frontTex }, uRes: { value: new THREE.Vector2(1920, 1080) }, uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uShake: { value: new THREE.Vector2() }, uDirBlur: { value: new THREE.Vector2() }, uSense: { value: new THREE.Vector2(0.5, 0.5) }, uAuraCol: { value: new THREE.Vector3() }, uHasMatte: { value: 0 } };
    for (const k of ['uTime', 'uZoom', 'uRot', 'uRGB', 'uMis', 'uZBlur', 'uInvert', 'uInk', 'uHalf', 'uSat', 'uContrast', 'uExpo', 'uFlash', 'uBlack', 'uGlitch', 'uLetter', 'uCut', 'uBg', 'uLines', 'uSpin', 'uEcho', 'uAura', 'uSenseAmt', 'uTextBehind', 'uLeak']) u[k] = { value: 0 };
    const mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
    ctx.scene3D.add(quad);
    ST.set(ctx, { src, mat, backCanvas, backTex, frontCanvas, frontTex, blank });
  },
  async prepare(ctx: SceneContext, a: number, b: number) {
    const st = ST.get(ctx);
    if (!st) return;
    const jobs: Promise<void>[] = [];
    for (const s of S) {
      if (b < s.t0 || a >= s.t1) continue;
      const la = Math.max(a, s.t0) - s.t0, lb = Math.min(b, s.t1 - 1e-4) - s.t0;
      jobs.push(st.src[s.id]!.prefetch(s.src(la), s.src(lb), { matte: !!s.m }));
    }
    await Promise.all(jobs);
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const st = ST.get(ctx)!;
    const e = f.lt;
    const s = shotAt(e);
    const lt = e - s.t0, d = s.t1 - s.t0;
    const fx: Fx = { ...BASE, ...(s.fx ? s.fx(e, lt, d) : {}) };
    transition(fx, s, lt, d);
    const fs = st.src[s.id]!;
    const t = s.src(lt);
    const u = st.mat.uniforms;
    u.uTex!.value = fs.frame(t);
    const useM = !!s.m && fs.hasMatte;
    u.uMatte!.value = useM ? fs.matte(t) : st.blank;
    u.uHasMatte!.value = useM ? 1 : 0;
    u.uTime!.value = e;
    (u.uCenter!.value as THREE.Vector2).set(fx.cx, fx.cy);
    (u.uShake!.value as THREE.Vector2).set(fx.shx, fx.shy);
    (u.uDirBlur!.value as THREE.Vector2).set(fx.dbx, fx.dby);
    (u.uSense!.value as THREE.Vector2).set(fx.senseX, fx.senseY);
    (u.uAuraCol!.value as THREE.Vector3).set(...fx.auraCol);
    const map: [string, number][] = [['uZoom', fx.zoom], ['uRot', fx.rot], ['uRGB', fx.rgb], ['uMis', fx.mis], ['uZBlur', fx.zblur], ['uInvert', fx.invert], ['uInk', fx.ink], ['uHalf', fx.half], ['uSat', fx.sat], ['uContrast', fx.contrast], ['uExpo', fx.expo], ['uFlash', fx.flash], ['uBlack', fx.black], ['uGlitch', fx.glitch], ['uLetter', fx.letter], ['uCut', fx.cut], ['uBg', fx.bg], ['uLines', fx.lines], ['uSpin', fx.spin], ['uEcho', fx.echo], ['uAura', fx.aura], ['uSenseAmt', fx.sense], ['uTextBehind', fx.textBehind], ['uLeak', fx.leak]];
    for (const [k, v] of map) u[k]!.value = v;
    const bc = st.backCanvas.getContext('2d')!;
    bc.clearRect(0, 0, 1920, 1080);
    bc.fillStyle = 'rgba(0,0,0,0.004)'; bc.fillRect(0, 0, 1, 1);
    if (s.back) s.back(bc, e, lt, d);
    st.backTex.needsUpdate = true;
    const c = st.frontCanvas.getContext('2d')!;
    c.clearRect(0, 0, 1920, 1080);
    // Chrome skips re-uploading a canvas that was only cleared (the old text stays on the GPU texture): one near-invisible pixel forces it
    c.fillStyle = 'rgba(0,0,0,0.004)'; c.fillRect(0, 0, 1, 1);
    if (s.front && fx.black < 0.99) s.front(c, e, lt, d);
    st.frontTex.needsUpdate = true;
    ctx.flush(out, true);
    return { toneMap: 'legacy', exposure: 1.0, bloom: 0.45, bloomThreshold: 0.78, halation: 0.2, grain: 0.02, vignette: 0.25, ca: 0 };
  },
});
