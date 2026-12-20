// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// PRIME NOAH: HEAVEN ON REINHART (multiversal level threat). An over-the-top anime edit of three Veo clips (PLAN.md).
// One scene: an internal edit decision list (shots with source-time maps and effect envelopes) drives a single
// fullscreen effects shader over in-engine footage (engine/footage.ts, frames + ISNet subject mattes).
// Text "behind" the subject is drawn to its own canvas and sandwiched between background and matte in the shader;
// front text/overlays go on the DSL 2D layer. Edit time 0 = song 8.286 s (project.json audioOffset).
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import HITS from './hits.json';

type V3 = [number, number, number];
interface Fx {
  zoom: number; cx: number; cy: number; rot: number; shx: number; shy: number;
  rgb: number; zblur: number; invert: number; ink: number; half: number; desat: number; sat: number; contrast: number; expo: number; tint: V3;
  flash: number; black: number; vhs: number; glitch: number; letter: number;
  cut: number; bg: number; lines: number; linesOver: number; spin: number; echo: number; aura: number; auraCol: V3; sil: number; silCol: V3; textBehind: number;
}
const BASE: Fx = {
  zoom: 1, cx: 0.5, cy: 0.5, rot: 0, shx: 0, shy: 0, rgb: 0, zblur: 0, invert: 0, ink: 0, half: 0, desat: 0, sat: 1.25, contrast: 1.2, expo: 1, tint: [1, 1, 1],
  flash: 0, black: 0, vhs: 0, glitch: 0, letter: 0, cut: 0, bg: 0, lines: 0, linesOver: 0, spin: 0, echo: 0, aura: 0, auraCol: [1, 0.25, 0.15], sil: 0, silCol: [0, 0, 0], textBehind: 0,
};
type Draw = (c: CanvasRenderingContext2D, e: number, lt: number, d: number) => void;
interface Shot { t0: number; t1: number; clip: 1 | 2 | 3; src: (lt: number) => number; m?: boolean; fx?: (e: number, lt: number, d: number) => Partial<Fx>; back?: Draw; front?: Draw }

// ------------------------------------------------------------------ timing helpers
const KICKS: number[] = (HITS as { kick: number[] }).kick;
const SNARES: number[] = (HITS as { snare: number[] }).snare;
const envAt = (list: number[], e: number, decay: number) => { let v = 0; for (const k of list) { if (k > e) break; v = Math.exp(-(e - k) * decay); } return v; };
const kick = (e: number, decay = 13) => envAt(KICKS, e, decay);
const snare = (e: number, decay = 16) => envAt(SNARES, e, decay);
const beat = (e: number, decay = 9) => Math.exp(-(e % 0.5) * decay);
const hit = (lt: number, at = 0, decay = 10) => (lt >= at ? Math.exp(-(lt - at) * decay) : 0);
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const shake = (e: number, amp: number): Partial<Fx> => ({ shx: (rnd(Math.floor(e * 60)) - 0.5) * amp, shy: (rnd(Math.floor(e * 60) + 7.3) - 0.5) * amp, rot: (rnd(Math.floor(e * 60) + 3.1) - 0.5) * amp * 1.5 });
const lin = (s0: number, sp: number) => (lt: number) => s0 + lt * sp;
const frz = (s: number) => () => s;
const ramp = (keys: [number, number][]) => (lt: number) => {
  if (lt <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) { const [a, va] = keys[i - 1]!, [b, vb] = keys[i]!; if (lt <= b) { const u = (lt - a) / (b - a); const s2 = u * u * (3 - 2 * u); return va + (vb - va) * s2; } }
  return keys[keys.length - 1]![1];
};

// ------------------------------------------------------------------ text helpers (canvas, 1920x1080 logical)
const JP = '"Yu Gothic", "YuGothic", "Meiryo", "MS Gothic", sans-serif';
const HEAVY = '"Archivo-1125-900", "Arial Black", sans-serif';
function slam(c: CanvasRenderingContext2D, txt: string, x: number, y: number, px: number, lt: number, o: { fill?: string; shadow?: string; skew?: number; rot?: number; font?: string; stroke?: number; spacing?: number } = {}) {
  if (lt < 0) return;
  const s = 1 + 1.8 * Math.exp(-lt * 20), a = Math.min(1, lt * 40), j = 14 * Math.exp(-lt * 9);
  c.save();
  c.globalAlpha = a;
  c.translate(x + (rnd(lt * 97) - 0.5) * j, y + (rnd(lt * 53) - 0.5) * j);
  c.rotate(o.rot ?? -0.04);
  c.transform(1, 0, o.skew ?? -0.2, 1, 0, 0);
  c.scale(s, s);
  c.font = `900 ${px}px ${o.font ?? HEAVY}`;
  (c as unknown as { letterSpacing: string }).letterSpacing = `${o.spacing ?? 2}px`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const glitch = Math.exp(-lt * 12);
  if (glitch > 0.05) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,0,40,0.8)'; c.fillText(txt, -10 * glitch, 0); c.fillStyle = 'rgba(0,220,255,0.8)'; c.fillText(txt, 10 * glitch, 0); c.globalCompositeOperation = 'source-over'; }
  c.fillStyle = o.shadow ?? '#d0021b'; c.fillText(txt, px * 0.06, px * 0.06);
  c.strokeStyle = '#000'; c.lineWidth = o.stroke ?? Math.max(8, px * 0.09); c.strokeText(txt, 0, 0);
  c.fillStyle = o.fill ?? '#ffffff'; c.fillText(txt, 0, 0);
  c.restore();
}
function jp(c: CanvasRenderingContext2D, txt: string, x: number, y: number, px: number, col = '#e0001b', vertical = false, alpha = 1) {
  c.save(); c.globalAlpha = alpha; c.font = `900 ${px}px ${JP}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = px * 0.08; c.strokeStyle = '#000'; c.fillStyle = col;
  if (vertical) [...txt].forEach((ch, i) => { c.strokeText(ch, x, y + i * px * 1.02); c.fillText(ch, x, y + i * px * 1.02); });
  else { c.strokeText(txt, x, y); c.fillText(txt, x, y); }
  c.restore();
}
function typed(c: CanvasRenderingContext2D, txt: string, x: number, y: number, px: number, p: number, col = '#ff2a2a') {
  const n = Math.floor(txt.length * Math.min(1, Math.max(0, p)));
  c.save(); c.font = `700 ${px}px "Archivo-1125-700", monospace`; (c as unknown as { letterSpacing: string }).letterSpacing = '4px';
  c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 12; c.fillText(txt.slice(0, n) + (Math.floor(p * 20) % 2 && p < 1.2 ? '▌' : ''), x, y); c.restore();
}
function warnBars(c: CanvasRenderingContext2D, e: number, a: number) {
  c.save(); c.globalAlpha = a;
  for (const y of [0, 1080 - 70]) {
    c.fillStyle = '#c8001a'; c.fillRect(0, y, 1920, 70);
    c.fillStyle = '#000'; for (let x = -200 + ((e * 300) % 120); x < 2000; x += 120) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 60, y); c.lineTo(x + 20, y + 70); c.lineTo(x - 40, y + 70); c.fill(); }
  }
  c.restore();
}
function stamp(c: CanvasRenderingContext2D, txt: string, x: number, y: number, px: number, lt: number, rot = -0.08) {
  if (lt < 0) return;
  const s = 1 + 2.5 * Math.exp(-lt * 26);
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.globalAlpha = Math.min(1, lt * 30);
  c.font = `900 ${px}px ${HEAVY}`; const w = c.measureText(txt).width + px * 0.8;
  c.strokeStyle = '#ff1a2e'; c.lineWidth = px * 0.1; c.strokeRect(-w / 2, -px * 0.75, w, px * 1.5);
  c.fillStyle = '#ff1a2e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 0, 4);
  c.restore();
}
function brackets(c: CanvasRenderingContext2D, a: number) {
  c.save(); c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = 6;
  for (const [x, y, sx, sy] of [[60, 60, 1, 1], [1860, 60, -1, 1], [60, 1020, 1, -1], [1860, 1020, -1, -1]] as number[][]) { c.beginPath(); c.moveTo(x!, y! + 80 * sy!); c.lineTo(x!, y!); c.lineTo(x! + 80 * sx!, y!); c.stroke(); }
  c.restore();
}

// ------------------------------------------------------------------ the edit (edit seconds)
const UV = { lion: [0.33, 0.6], core1: [0.5, 0.66], feet: [0.5, 0.2], boost: [0.16, 0.72], core3: [0.5, 0.24], face: [0.5, 0.64] } as const;
const C = (k: keyof typeof UV, zoom: number): Partial<Fx> => ({ cx: UV[k][0], cy: UV[k][1], zoom });
const S: Shot[] = [];
const add = (s: Shot) => S.push(s);

// 0-1 cold open: warning
add({ t0: 0, t1: 1, clip: 1, src: lin(0.2, 0.3), fx: (e, lt) => ({ black: 0.75 - 0.35 * (rnd(Math.floor(e * 15)) > 0.6 ? 1 : 0), vhs: 1, glitch: 0.7, desat: 1, contrast: 1.4, tint: [0.7, 0.9, 1], zoom: 1.3 }),
  front: (c, e, lt) => { warnBars(c, e, rnd(Math.floor(e * 12)) > 0.25 ? 1 : 0.2); stamp(c, 'WARNING', 960, 430, 120, lt - 0.05); jp(c, '警告', 960, 600, 150, '#ff1a2e', false, rnd(Math.floor(e * 20)) > 0.2 ? 1 : 0.3); typed(c, 'MULTIVERSAL LEVEL THREAT DETECTED', 560, 860, 34, lt * 1.6); } });
// 1-4 build: the walk, half speed, punch per beat
add({ t0: 1, t1: 4, clip: 1, src: lin(0.4, 0.55), fx: (e, lt) => ({ zoom: 1.12 + 0.1 * beat(e, 7), letter: 0.12, desat: 0.45, tint: [0.78, 0.95, 1.05], contrast: 1.3, vhs: 0.35, rgb: 0.012 * beat(e), flash: 0.18 * beat(e, 14), ...shake(e, 0.006 * beat(e)) }),
  front: (c, e, lt) => { typed(c, 'SUBJECT: PRIME NOAH', 120, 930, 38, (lt - 0.2) * 1.2, '#ffffff'); typed(c, 'CLASS: MULTIVERSAL', 120, 980, 30, (lt - 1.2) * 1.4); brackets(c, 0.7); jp(c, '危険', 1760, 260, 90, '#ff1a2e', true, 0.85); } });
// 4-6 crop-zoom cuts on every beat
const zc: [1 | 2 | 3, number, keyof typeof UV, number][] = [[1, 2.4, 'lion', 2.3], [1, 3.0, 'core1', 2.6], [3, 0.4, 'core3', 2.4], [1, 4.2, 'feet', 2.0]];
zc.forEach(([clip, s0, k, z], i) => add({ t0: 4 + i * 0.5, t1: 4.5 + i * 0.5, clip, src: lin(s0, 0.6), fx: (e, lt) => ({ ...C(k, z * (1 + 0.25 * hit(lt, 0, 9))), flash: 0.9 * hit(lt, 0, 22), rgb: 0.03 * hit(lt, 0, 8), contrast: 1.35, sat: 1.4, vhs: 0.2, ...shake(e, 0.03 * hit(lt, 0, 8)), invert: i === 3 && lt < 0.06 ? 1 : 0 }),
  front: (c, e, lt) => { if (i === 1) jp(c, '核', 1650, 540, 220, '#ff1a2e', false, 0.9); if (i === 3) slam(c, 'STOMP', 1500, 880, 120, lt, { rot: -0.1 }); } }));
// 6-7 1/8 strobe on the booster ignition
for (let k = 0; k < 8; k++) add({ t0: 6 + k * 0.125, t1: 6.125 + k * 0.125, clip: 2, src: frz(0.15 + k * 0.06), fx: (e, lt) => ({ cx: 0.36, cy: 0.62, zoom: k % 2 ? 1.5 : 1.15, expo: 0.8, invert: k % 4 === 1 ? 1 : 0, ink: k % 4 === 3 ? 1 : 0, flash: lt < 1 / 30 ? 0.4 : 0, rgb: 0.02, zblur: 0.1 + k * 0.03, sat: 1.5, contrast: 1.4, ...shake(e, 0.04) }),
  front: (c, e) => { const w = ['HEAVEN', 'HEAVEN', 'ON', 'ON', 'REINHART', 'REINHART', 'HEAVEN ON REINHART', 'HEAVEN ON REINHART'][k]!; slam(c, w, 960, 540, k >= 6 ? 130 : 210, e - (6 + Math.floor(k / 2) * 0.25)); } });
// 7-7.875 pre-drop freeze: cut-out over a red burst, manga ink on the last half
add({ t0: 7, t1: 7.875, clip: 2, src: frz(1.5), m: true, fx: (e, lt) => ({ zoom: 1.15 + 0.15 * lt, cx: 0.42, cy: 0.5, cut: 1, bg: 0, lines: 1, spin: e * 0.6, echo: 0.6, aura: 0.9, auraCol: [1, 1, 1], ink: lt > 0.5 ? 1 : 0, flash: 0.7 * hit(lt, 0, 15) + 0.6 * hit(lt, 0.5, 25), ...shake(e, 0.01) }),
  back: (c, e, lt) => { jp(c, '天国', 1300, 300, 330, '#ffffff', true, 0.95); } });
// 7.875-8: black anticipation
add({ t0: 7.875, t1: 8, clip: 2, src: frz(1.5), fx: () => ({ black: 1 }) });
// 8-9.5 DROP: the charge, sped up
add({ t0: 8, t1: 9.5, clip: 2, src: lin(0.4, 1.6), fx: (e, lt) => ({ zoom: 1.08 + 0.3 * hit(lt, 0, 6), cx: 0.45, flash: hit(lt, 0, 7), rgb: 0.012 + 0.03 * kick(e), zblur: 0.35 * hit(lt, 0, 3) + 0.15 * kick(e), linesOver: 0.55, sat: 1.35, contrast: 1.25, ...shake(e, 0.012 + 0.03 * kick(e)) }),
  front: (c, e, lt) => { slam(c, 'BOOST', 1450, 250, 150, lt - 0.5, { rot: 0.06 }); } });
// 9.5-10 impact frames on contact
const imp: Partial<Fx>[] = [{ flash: 0.85, contrast: 1.6 }, { invert: 1, contrast: 1.6 }, { ink: 1 }, { cut: 1, bg: 2, sil: 1, silCol: [0, 0, 0] }];
imp.forEach((f, k) => add({ t0: 9.5 + k * 0.125, t1: 9.625 + k * 0.125, clip: 2, src: frz(2.75 + k * 0.03), m: true, fx: (e) => ({ zoom: 1.25 + k * 0.08, cx: 0.5, cy: 0.42, ...f, ...shake(e, 0.06) }), front: (c, e) => { if (k >= 2) jp(c, 'ドン', 1500, 300, 220, '#000000'); } }));
// 10-12 slow-mo push through the tank, PRIME / NOAH sandwiched behind the mech
add({ t0: 10, t1: 12, clip: 2, src: lin(2.78, 0.33), m: true, fx: (e, lt) => ({ zoom: 1.05 + 0.08 * lt, cx: 0.48, textBehind: 1, rgb: 0.006 + 0.02 * kick(e), sat: 1.3, contrast: 1.25, flash: 0.35 * kick(e, 20), ...shake(e, 0.006 + 0.02 * kick(e)) }),
  back: (c, e, lt) => { slam(c, 'PRIME', 960, 330, 330, lt, { spacing: 10 }); slam(c, 'NOAH', 960, 690, 330, lt - 1.0, { spacing: 10 }); } });
// 12-14 the wall explodes: play, freeze + echo cut-out, unfreeze
add({ t0: 12, t1: 12.75, clip: 2, src: lin(3.95, 0.9), fx: (e, lt) => ({ zoom: 1.1, flash: hit(lt, 0.4, 9) * 0.8, rgb: 0.02 * kick(e), zblur: 0.2 * hit(lt, 0.4, 4), ...shake(e, 0.02 + 0.04 * hit(lt, 0.4, 5)) }) });
add({ t0: 12.75, t1: 13.5, clip: 2, src: frz(4.62), m: true, fx: (e, lt) => ({ zoom: 1.2 + 0.1 * lt, cx: 0.4, cut: 1, bg: 0, lines: 1, spin: -e * 0.8, echo: 1, aura: 0.7, flash: 0.8 * hit(lt, 0, 18), ...shake(e, 0.008) }), front: (c, e, lt) => jp(c, '爆', 1560, 520, 300, '#ffffff', false, 1) });
add({ t0: 13.5, t1: 14, clip: 2, src: lin(4.62, 2.2), fx: (e, lt) => ({ zoom: 1.12 + 0.2 * lt, zblur: 0.4, rgb: 0.03, flash: 0.5 * hit(lt, 0, 20), ...shake(e, 0.04) }) });
// 14-18 the walk as a cut-out under a red sky, MULTIVERSAL / LEVEL / THREAT behind him
add({ t0: 14, t1: 18, clip: 1, src: lin(2.0, 0.85), m: true, fx: (e, lt) => ({ zoom: 1.05 + 0.05 * kick(e), cut: lt < 2 ? 1 : 0, bg: 1, spin: e * 0.4, textBehind: 1, echo: 0.9 * kick(e, 9), aura: 0.6, auraCol: [1, 0.2, 0.1], rgb: 0.006 + 0.025 * kick(e), linesOver: lt >= 2 ? 0.35 : 0, flash: 0.5 * hit(lt, 0, 12) + 0.6 * hit(lt, 2, 14), contrast: 1.3, sat: 1.3, ...shake(e, 0.005 + 0.03 * kick(e)) }),
  back: (c, e, lt) => { const words = ['MULTIVERSAL', 'LEVEL', 'THREAT']; const i = Math.min(2, Math.floor(lt / 1.333)); slam(c, words[i]!, 960, 470, i === 0 ? 250 : 360, lt - i * 1.333, { spacing: 6 }); },
  front: (c, e, lt) => { brackets(c, 0.8); typed(c, `THREAT INDEX ${(9e15 + lt * 7.7e14).toExponential(3).toUpperCase()}`, 120, 1000, 30, lt * 2, '#ff2a2a'); } });
// 18-22 velocity montage: per beat, then 1/8, then 1/16
const mont: [1 | 2 | 3, number, number][] = [[2, 0.9, 1.15], [1, 5.5, 1.1], [2, 4.3, 1.3], [3, 0.8, 1.6], [1, 6.6, 1.25], [2, 2.9, 1.5], [1, 1.2, 1.8], [2, 5.4, 1.2], [3, 1.6, 2.0], [2, 3.3, 1.35], [1, 3.6, 2.2], [2, 6.4, 1.15]];
let tc = 18, mi = 0;
const seg = (len: number, n: number) => { for (let k = 0; k < n; k++, mi++) { const [clip, s0, z] = mont[mi % mont.length]!; const t0 = tc; const idx = mi; add({ t0, t1: t0 + len, clip, src: lin(s0, 0.9), fx: (e, lt) => ({ zoom: z * (1 + 0.3 * hit(lt, 0, 10)), rot: (idx % 2 ? 1 : -1) * 0.06 * hit(lt, 0, 6), flash: lt < 1 / 30 ? (len < 0.2 ? 0.35 : 0.7) : 0, invert: len < 0.2 && k % 3 === 2 ? 1 : 0, rgb: 0.025, zblur: Math.min(0.25, (t0 - 18) / 4 * 0.3), sat: 1.4, contrast: 1.3, ...shake(e, 0.02 + 0.03 * kick(e)) }) }); tc += len; } };
seg(0.5, 4); seg(0.125, 12); seg(0.0625, 8);
// 22-24 the riser: reaching for the helmet
add({ t0: 22, t1: 23.75, clip: 3, src: lin(0.9, 0.7), fx: (e, lt) => ({ zoom: 1.08 + 0.07 * beat(e, 6) + 0.05 * lt, desat: 0.85, contrast: 1.4, letter: 0.14, vhs: 0.3, glitch: 0.15 * sm(1, 1.75, lt), tint: [1, 0.9, 0.9] }),
  front: (c, e, lt) => { typed(c, 'IDENTITY: CLASSIFIED', 120, 940, 40, lt * 1.1, '#ffffff'); jp(c, '天', 1720, 540, 200, '#e0001b', false, 0.4 + 0.6 * beat(e, 4)); } });
add({ t0: 23.75, t1: 24, clip: 3, src: frz(2.1), fx: () => ({ black: 1 }), front: (c, e, lt) => jp(c, '…', 960, 540, 120, '#ffffff') });
// 24-25.5 DROP 2: the helmet comes off
add({ t0: 24, t1: 25.5, clip: 3, src: ramp([[0, 2.2], [0.45, 3.3], [1.5, 4.35]]), fx: (e, lt) => ({ zoom: 1.1 + 0.2 * hit(lt, 0, 5), cy: 0.56, flash: hit(lt, 0, 6), zblur: 0.3 * hit(lt, 0, 3), rgb: 0.03 * kick(e), sat: 1.3, contrast: 1.3, ...shake(e, 0.015 + 0.03 * kick(e)) }) });
// 25.5-27.5 FREEZE: Noah cut out, aura, burst, PRIME NOAH behind
add({ t0: 25.5, t1: 27.5, clip: 3, src: frz(5.1), m: true, fx: (e, lt) => ({ zoom: 1.12 + 0.06 * lt + 0.04 * kick(e), cy: 0.6, cut: 1, bg: 0, lines: 1, spin: e * 0.5, textBehind: 1, aura: 1.2 + 0.6 * kick(e), auraCol: [1, 0.85, 0.7], echo: 0.35, flash: 0.9 * hit(lt, 0, 10), rgb: 0.01 * kick(e), ...shake(e, 0.004 + 0.015 * kick(e)) }),
  back: (c, e, lt) => { slam(c, 'PRIME', 470, 430, 270, lt, { spacing: 10 }); slam(c, 'NOAH', 1470, 430, 270, lt - 0.25, { spacing: 10 }); },
  front: (c, e, lt) => { jp(c, '天国', 1850, 700, 110, '#e0001b', true, 1); stamp(c, 'HEAVEN ON REINHART', 420, 960, 54, lt - 0.6, -0.05); } });
// 27.5-30 face push-in, HEAVEN · ON · REINHART stamped, ink impact
add({ t0: 27.5, t1: 30, clip: 3, src: lin(5.1, 0.5), m: true, fx: (e, lt) => ({ ...C('face', 1.25 + 0.3 * lt / 2.5), ink: lt > 1.5 && lt < 1.75 ? 1 : 0, invert: lt > 2.0 && lt < 2.06 ? 1 : 0, half: lt > 1.75 && lt < 2.0 ? 1 : 0, rgb: 0.006 + 0.02 * kick(e), flash: 0.4 * beat(e, 14), sat: 1.3, contrast: 1.3, ...shake(e, 0.004 + 0.02 * kick(e)) }),
  front: (c, e, lt) => { const i = Math.floor(lt / 0.5); if (i < 3) slam(c, ['HEAVEN', 'ON', 'REINHART'][i]!, 960, 820, i === 2 ? 220 : 260, lt - i * 0.5); else slam(c, 'HEAVEN ON REINHART', 960, 880, 130, lt - 1.5); } });
// 30-32 inserts per beat
const ins: [1 | 2 | 3, number, Partial<Fx>, boolean][] = [[1, 6.0, { cut: 1, bg: 1, aura: 0.8, echo: 0.6 }, true], [2, 2.8, { ink: 1, zoom: 1.3 }, false], [3, 6.8, { half: 1, ...C('face', 1.5) }, false], [2, 4.5, { linesOver: 0.6, zblur: 0.3 }, false]];
ins.forEach(([clip, s0, f, m], k) => add({ t0: 30 + k * 0.5, t1: 30.5 + k * 0.5, clip, src: lin(s0, 0.7), m, fx: (e, lt) => ({ zoom: 1.15, spin: e, ...f, flash: 0.8 * hit(lt, 0, 20), rgb: 0.02, sat: 1.4, contrast: 1.3, ...shake(e, 0.03 * hit(lt, 0, 6)) }), front: (c, e, lt) => { if (k === 1) jp(c, '最強', 1500, 540, 220, '#e0001b', true); if (k === 3) slam(c, 'MULTIVERSAL', 960, 540, 200, lt); } }));
// 32-34 finale: freeze, aura, title lockup, flash to black
add({ t0: 32, t1: 34, clip: 3, src: frz(7.3), m: true, fx: (e, lt) => ({ zoom: 1.2 + 0.05 * lt, cy: 0.58, cut: 1, bg: 0, lines: 1, spin: e * 0.3, aura: 1.4, auraCol: [1, 0.3, 0.2], flash: hit(lt, 0, 8) + sm(1.55, 1.7, lt) * (1 - sm(1.75, 1.85, lt)), black: sm(1.8, 1.95, lt), rgb: 0.01 * kick(e), ...shake(e, 0.004 + 0.015 * kick(e)) }),
  front: (c, e, lt) => { slam(c, 'PRIME NOAH', 960, 760, 230, lt - 0.1, { spacing: 8 }); slam(c, 'HEAVEN ON REINHART', 960, 900, 92, lt - 0.45, { fill: '#ffd7a0' }); stamp(c, 'MULTIVERSAL LEVEL THREAT', 960, 96, 52, lt - 0.8, 0.02); jp(c, '天国', 220, 420, 160, '#e0001b', true, 1); } });

const shotAt = (e: number) => { for (const s of S) if (e >= s.t0 && e < s.t1) return s; return S[S.length - 1]!; };

// ------------------------------------------------------------------ the effects shader
const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex, uMatte, uText;
uniform vec2 uRes, uCenter, uShake;
uniform float uTime, uZoom, uRot, uRGB, uZBlur, uInvert, uInk, uHalf, uDesat, uSat, uContrast, uExpo, uFlash, uBlack, uVHS, uGlitch, uLetter;
uniform float uCut, uBg, uLines, uLinesOver, uSpin, uEcho, uAura, uSil, uTextBehind, uHasMatte;
uniform vec3 uTint, uAuraCol, uSilCol;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 xf(vec2 uv, float zoom) {
  float ar = uRes.x / uRes.y;
  vec2 p = (uv - 0.5) * vec2(ar, 1.0);
  float c = cos(uRot), s = sin(uRot);
  p = mat2(c, -s, s, c) * p / zoom;
  p.x /= ar;
  return p + uCenter + uShake;
}
vec3 foot(vec2 uv) { return texture2D(uTex, clamp(uv, 0.001, 0.999)).rgb; }
float mt(vec2 uv) { return smoothstep(0.25, 0.75, texture2D(uMatte, clamp(uv, 0.001, 0.999)).r); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main() {
  vec2 uv = vUv;
  float band = floor(uv.y * 26.0), tq = floor(uTime * 24.0);
  uv.x += step(1.0 - 0.4 * uGlitch, h(vec2(band, tq))) * (h(vec2(tq, band)) - 0.5) * 0.14 * uGlitch;
  vec2 fu = xf(uv, uZoom);
  vec2 dir = fu - (uCenter + uShake);
  vec3 col = vec3(0.0);
  float N = 1.0 + floor(uZBlur * 14.0);
  for (int i = 0; i < 15; i++) {
    if (float(i) >= N) break;
    float k = float(i) / max(1.0, N - 1.0);
    vec2 q = fu - dir * uZBlur * 0.3 * k;
    col += vec3(foot(q + dir * uRGB).r, foot(q).g, foot(q - dir * uRGB).b);
  }
  col /= N;
  float m = uHasMatte > 0.5 ? mt(fu) : 0.0;
  // generated backgrounds
  float ar = uRes.x / uRes.y;
  vec2 sp = (vUv - 0.5) * vec2(ar, 1.0);
  float ang = atan(sp.y, sp.x), rad = length(sp);
  vec3 bg;
  if (uBg < 0.5) {
    float rays = step(0.5, fract(ang * 14.0 / 6.2832 + uSpin));
    bg = mix(vec3(0.45, 0.0, 0.02), vec3(1.0, 0.1, 0.06), rays * 0.55) * (1.25 - rad * 0.9);
    bg += vec3(1.0, 0.8, 0.6) * pow(max(0.0, 1.0 - rad * 1.7), 3.0);
  } else if (uBg < 1.5) {
    vec2 d2 = sp - vec2(0.0, 0.8);
    float gr = pow(max(0.0, sin(atan(d2.y, d2.x) * 26.0 + uSpin * 2.0)), 8.0) * smoothstep(1.6, 0.0, length(d2));
    bg = mix(vec3(0.03, 0.0, 0.0), vec3(0.75, 0.04, 0.03), smoothstep(-0.55, 0.6, sp.y)) + vec3(1.0, 0.45, 0.25) * gr * 0.55;
  } else if (uBg < 2.5) bg = vec3(0.85, 0.02, 0.03);
  else if (uBg < 3.5) bg = vec3(0.0);
  else bg = vec3(1.0);
  // anime speed lines: thin radial streaks, re-rolled 24x a second
  float bins = 150.0;
  float bi = floor((ang / 6.2832 + 0.5) * bins);
  float fb = fract((ang / 6.2832 + 0.5) * bins);
  float thin = smoothstep(0.3, 0.5, fb) * smoothstep(0.7, 0.5, fb);
  float lines = thin * step(0.72, h(vec2(bi, floor(uTime * 24.0)))) * smoothstep(0.22, 0.85, rad);
  vec3 back = mix(col, bg, uCut);
  back = mix(back, vec3(1.0), lines * uLines * uCut);
  // echo trails: the subject repeated, scaled out from the centre, tinted
  if (uEcho > 0.001 && uHasMatte > 0.5) {
    for (int k = 3; k >= 1; k--) {
      float s = 1.0 + float(k) * 0.07 * uEcho;
      vec2 q = (fu - (uCenter + uShake)) / s + (uCenter + uShake);
      float me = mt(q);
      vec3 ec = mix(vec3(1.0, 0.15, 0.1), vec3(1.0), float(k == 1)) * (0.6 + 0.4 * lum(foot(q)));
      back = mix(back, ec, me * uEcho * (0.75 - 0.18 * float(k)));
    }
  }
  vec4 tb = texture2D(uText, vUv);
  back = mix(back, tb.rgb, tb.a * uTextBehind);
  // aura: rim outside the matte, flickering
  if (uAura > 0.001 && uHasMatte > 0.5) {
    float mx = m;
    float r = 0.006 + 0.004 * h(vec2(floor(uTime * 30.0), 1.0));
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 0.5236;
      mx = max(mx, mt(fu + vec2(cos(a), sin(a) * ar) * r));
      mx = max(mx, mt(fu + vec2(cos(a), sin(a) * ar) * r * 2.2) * 0.6);
    }
    float rim = clamp(mx - m, 0.0, 1.0);
    back += uAuraCol * rim * uAura * (0.75 + 0.5 * h(vec2(floor(uTime * 24.0), floor(vUv.y * 40.0))));
  }
  vec3 fg = mix(col, uSilCol, uSil);
  float fa = (uCut > 0.001 || uTextBehind > 0.001 || uSil > 0.001) && uHasMatte > 0.5 ? m : 1.0;
  col = mix(back, fg, fa);
  col = mix(col, vec3(1.0), lines * uLinesOver);
  // grade
  float l = lum(col);
  col = mix(vec3(l), col, uSat);
  col = mix(col, vec3(l), uDesat);
  col = max(vec3(0.0), (col - 0.18) * uContrast + 0.18) * uExpo * uTint;
  // manga ink: hard threshold + edges from the footage
  if (uInk > 0.001) {
    vec2 px = vec2(1.5 / uRes.x, 1.5 / uRes.y) / uZoom;
    float gx = lum(foot(fu + vec2(px.x, 0.0))) - lum(foot(fu - vec2(px.x, 0.0)));
    float gy = lum(foot(fu + vec2(0.0, px.y))) - lum(foot(fu - vec2(0.0, px.y)));
    float e = length(vec2(gx, gy));
    float inkv = smoothstep(0.2, 0.26, lum(col)) * (1.0 - smoothstep(0.05, 0.14, e));
    col = mix(col, vec3(inkv), uInk);
  }
  if (uHalf > 0.001) {
    vec2 g = mat2(0.707, -0.707, 0.707, 0.707) * gl_FragCoord.xy / 7.0;
    float d = length(fract(g) - 0.5);
    float lv = lum(col);
    float dotv = 1.0 - smoothstep(0.5 * sqrt(1.0 - lv) - 0.06, 0.5 * sqrt(1.0 - lv) + 0.06, d);
    vec3 ink2 = vec3(0.03);
    col = mix(col, mix(vec3(0.96, 0.94, 0.9), ink2, dotv), uHalf);
  }
  col = mix(col, 1.0 - clamp(col, 0.0, 1.0), uInvert);
  col *= 1.0 - uVHS * 0.22 * (0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159));
  col += (h(gl_FragCoord.xy + uTime * 100.0) - 0.5) * 0.12 * uVHS;
  col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 1.0));
  col *= 1.0 - clamp(uBlack, 0.0, 1.0);
  if (abs(vUv.y - 0.5) > 0.5 - uLetter) col = vec3(0.0);
  gl_FragColor = vec4(col, 1.0);
}`;

interface St { src: Record<number, FootageSource>; mat: THREE.ShaderMaterial; backCanvas: HTMLCanvasElement; backTex: THREE.CanvasTexture; blank: THREE.Texture }
const ST = new WeakMap<SceneContext, St>();

export default defineScene({
  id: 'prime_noah_edit',
  async setup(ctx: SceneContext) {
    const src: Record<number, FootageSource> = {};
    for (const i of [1, 2, 3]) src[i] = await FootageSource.load(`footage/prime_noah/veo${i}`, 30);
    const backCanvas = document.createElement('canvas'); backCanvas.width = 1920; backCanvas.height = 1080;
    const backTex = new THREE.CanvasTexture(backCanvas); backTex.colorSpace = THREE.SRGBColorSpace;
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    const u: Record<string, THREE.IUniform> = { uTex: { value: blank }, uMatte: { value: blank }, uText: { value: backTex }, uRes: { value: new THREE.Vector2(1920, 1080) }, uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uShake: { value: new THREE.Vector2() }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uAuraCol: { value: new THREE.Vector3() }, uSilCol: { value: new THREE.Vector3() }, uHasMatte: { value: 0 } };
    for (const k of ['uTime', 'uZoom', 'uRot', 'uRGB', 'uZBlur', 'uInvert', 'uInk', 'uHalf', 'uDesat', 'uSat', 'uContrast', 'uExpo', 'uFlash', 'uBlack', 'uVHS', 'uGlitch', 'uLetter', 'uCut', 'uBg', 'uLines', 'uLinesOver', 'uSpin', 'uEcho', 'uAura', 'uSil', 'uTextBehind']) u[k] = { value: 0 };
    const mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
    ctx.scene3D.add(quad);
    ST.set(ctx, { src, mat, backCanvas, backTex, blank });
  },
  async prepare(ctx: SceneContext, a: number, b: number) {
    const st = ST.get(ctx);
    if (!st) return;
    const jobs: Promise<void>[] = [];
    for (const s of S) {
      if (b < s.t0 || a >= s.t1) continue;
      const la = Math.max(a, s.t0) - s.t0, lb = Math.min(b, s.t1 - 1e-4) - s.t0;
      jobs.push(st.src[s.clip]!.prefetch(s.src(la), s.src(lb), { matte: !!s.m }));
    }
    await Promise.all(jobs);
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const st = ST.get(ctx)!;
    const e = f.lt;
    const s = shotAt(e);
    const lt = e - s.t0, d = s.t1 - s.t0;
    const fx: Fx = { ...BASE, ...(s.fx ? s.fx(e, lt, d) : {}) };
    const fs = st.src[s.clip]!;
    const t = s.src(lt);
    const u = st.mat.uniforms;
    u.uTex!.value = fs.frame(t);
    const useM = !!s.m && fs.hasMatte;
    u.uMatte!.value = useM ? fs.matte(t) : st.blank;
    u.uHasMatte!.value = useM ? 1 : 0;
    u.uTime!.value = e;
    (u.uCenter!.value as THREE.Vector2).set(fx.cx, fx.cy);
    (u.uShake!.value as THREE.Vector2).set(fx.shx, fx.shy);
    (u.uTint!.value as THREE.Vector3).set(...fx.tint);
    (u.uAuraCol!.value as THREE.Vector3).set(...fx.auraCol);
    (u.uSilCol!.value as THREE.Vector3).set(...fx.silCol);
    const map: [string, number][] = [['uZoom', fx.zoom], ['uRot', fx.rot], ['uRGB', fx.rgb], ['uZBlur', fx.zblur], ['uInvert', fx.invert], ['uInk', fx.ink], ['uHalf', fx.half], ['uDesat', fx.desat], ['uSat', fx.sat], ['uContrast', fx.contrast], ['uExpo', fx.expo], ['uFlash', fx.flash], ['uBlack', fx.black], ['uVHS', fx.vhs], ['uGlitch', fx.glitch], ['uLetter', fx.letter], ['uCut', fx.cut], ['uBg', fx.bg], ['uLines', fx.lines], ['uLinesOver', fx.linesOver], ['uSpin', fx.spin], ['uEcho', fx.echo], ['uAura', fx.aura], ['uSil', fx.sil], ['uTextBehind', fx.textBehind]];
    for (const [k, v] of map) u[k]!.value = v;
    // text behind the subject
    const bc = st.backCanvas.getContext('2d')!;
    bc.clearRect(0, 0, 1920, 1080);
    if (s.back) s.back(bc, e, lt, d);
    st.backTex.needsUpdate = true;
    // front text / overlays
    const c = ctx.layer2d.ctx;
    c.clearRect(0, 0, 1920, 1080);
    if (s.front && fx.black < 0.99) s.front(c, e, lt, d);
    ctx.flush(out, true);
    return { toneMap: 'legacy', exposure: 1.0, bloom: 0.18, bloomThreshold: 0.92, halation: 0.08, grain: 0.06, vignette: 0.4, ca: 0 };
  },
});
