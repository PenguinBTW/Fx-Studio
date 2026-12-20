// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// PRIME NOAH, version 2: a 90s anime OPENING. Same three clips, a different direction from the phonk edit:
// cel-shaded TV look (posterized bands, ink lines, film weave, chroma bleed), Evangelion-style title cards,
// Japanese opening credits, 3-panel split screens, character intro freeze cards, cross-shaped light bursts.
// Music: "A Cruel Angel's Thesis" (TV size, temp); edit 0 = song 1.8 s. Footage + mattes from prime_noah.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import HITS from './hits.json';

type V3 = [number, number, number];
interface Fx {
  zoom: number; cx: number; cy: number; rot: number; shx: number; shy: number;
  cel: number; ink: number; desat: number; sat: number; contrast: number; expo: number; tint: V3;
  flash: number; black: number; weave: number; cut: number; bg: number; aura: number; auraCol: V3; sil: number; silCol: V3;
  panels: number; pSlide: number; cross: number; crossX: number; crossY: number; card: number; textBehind: number; rgb: number;
  lines: number; linesPar: number; lineart: number; impact: number; invert: number; bgCol: V3; echo: number; spin: number;
}
const BASE: Fx = {
  zoom: 1, cx: 0.5, cy: 0.5, rot: 0, shx: 0, shy: 0, cel: 1, ink: 1, desat: 0, sat: 1.3, contrast: 1.1, expo: 1.05, tint: [1.04, 1.0, 0.94],
  flash: 0, black: 0, weave: 1, cut: 0, bg: 0, aura: 0, auraCol: [1, 0.95, 0.8], sil: 0, silCol: [0, 0, 0],
  panels: 0, pSlide: 1, cross: 0, crossX: 0.5, crossY: 0.5, card: 0, textBehind: 0, rgb: 0.0015,
  lines: 0, linesPar: 0, lineart: 0, impact: 0, invert: 0, bgCol: [0.9, 0.1, 0.15], echo: 0, spin: 0,
};
type Draw = (c: CanvasRenderingContext2D, e: number, lt: number, d: number) => void;
interface Shot { t0: number; t1: number; clip: 1 | 2 | 3; src: (lt: number) => number; m?: boolean; fx?: (e: number, lt: number, d: number) => Partial<Fx>; back?: Draw; front?: Draw; panels?: [number, number, number] }

const KICKS: number[] = (HITS as { kick: number[] }).kick;
const B = (n: number) => 0.464 + 0.4659 * n; // beat n (edit seconds)
const envAt = (list: number[], e: number, decay: number) => { let v = 0; for (const k of list) { if (k > e) break; v = Math.exp(-(e - k) * decay); } return v; };
const kick = (e: number, decay = 12) => envAt(KICKS, e, decay);
const hit = (lt: number, at = 0, decay = 10) => (lt >= at ? Math.exp(-(lt - at) * decay) : 0);
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lin = (s0: number, sp: number) => (lt: number) => s0 + lt * sp;
const frz = (s: number) => () => s;
const ramp = (keys: [number, number][]) => (lt: number) => {
  if (lt <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) { const [a, va] = keys[i - 1]!, [b, vb] = keys[i]!; if (lt <= b) { const u = (lt - a) / (b - a); return va + (vb - va) * u * u * (3 - 2 * u); } }
  return keys[keys.length - 1]![1];
};

// ------------------------------------------------------------------ type: Eva-style cards, credits, name cards
const MIN = '"Yu Mincho", "YuMincho", "MS Mincho", "Hiragino Mincho ProN", serif';
const SERIF = '"Times New Roman", "Yu Mincho", serif';
const HEAVY = '"Archivo-1125-900", "Arial Black", sans-serif';
interface Ln { t: string; x: number; y: number; px: number; sx?: number; jp?: boolean; align?: CanvasTextAlign; col?: string }
/** Evangelion-style title card: white heavy serif on black, condensed, irregular sizes. */
function evaCard(c: CanvasRenderingContext2D, lines: Ln[], lt: number) {
  c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, 1920, 1080);
  const glow = 0.85 + 0.15 * Math.sin(lt * 40) * Math.exp(-lt * 6);
  for (const l of lines) {
    c.save(); c.translate(l.x, l.y); c.scale(l.sx ?? 0.72, 1);
    c.font = `900 ${l.px}px ${l.jp ? MIN : SERIF}`; c.textAlign = l.align ?? 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = l.col ?? `rgba(255,255,255,${glow})`; c.shadowColor = 'rgba(255,255,255,0.35)'; c.shadowBlur = 6; c.fillText(l.t, 0, 0);
    c.restore();
  }
  c.restore();
}
function credit(c: CanvasRenderingContext2D, role: string, name: string, x: number, y: number, lt: number, d: number) {
  const a = sm(0, 0.25, lt) * (1 - sm(d - 0.3, d, lt));
  if (a <= 0) return;
  c.save(); c.globalAlpha = a; c.textBaseline = 'alphabetic';
  c.shadowColor = 'rgba(0,0,0,0.9)'; c.shadowBlur = 6; c.fillStyle = '#ffffff';
  c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,0.85)';
  c.font = `700 38px ${MIN}`; c.lineWidth = 6; c.strokeText(role, x, y); c.fillText(role, x, y);
  c.font = `900 70px ${MIN}`; c.lineWidth = 9; c.strokeText(name, x + 44, y + 80); c.fillText(name, x + 44, y + 80);
  c.restore();
}
function nameCard(c: CanvasRenderingContext2D, lt: number, name: string, kana: string, sub: string, col: string, side: 1 | -1) {
  const k = sm(0, 0.35, lt);
  c.save();
  c.translate(side > 0 ? 1920 - 860 * k : 860 * k - 860, 0);
  c.fillStyle = col; c.beginPath(); c.moveTo(120, 640); c.lineTo(860, 600); c.lineTo(860, 860); c.lineTo(60, 900); c.closePath(); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(120, 640); c.lineTo(860, 600); c.lineTo(860, 612); c.lineTo(118, 652); c.closePath(); c.fill();
  c.fillStyle = '#ffffff'; c.font = `900 26px ${MIN}`; c.fillText(kana, 150, 700);
  c.save(); c.translate(150, 800); c.transform(1, 0, -0.18, 1, 0, 0); c.font = `900 108px ${HEAVY}`; { const w = c.measureText(name).width; if (w > 660) c.scale(660 / w, 660 / w); } c.lineWidth = 10; c.strokeStyle = '#000'; c.strokeText(name, 0, 0); c.fillText(name, 0, 0); c.restore();
  c.font = `700 28px ${MIN}`; c.fillText(sub, 154, 850);
  c.restore();
}
function logo(c: CanvasRenderingContext2D, lt: number) {
  const k = sm(0, 0.4, lt), s = 1 + 0.6 * Math.exp(-lt * 9);
  c.save(); c.translate(960, 470); c.scale(s, s); c.globalAlpha = k;
  c.textAlign = 'center';
  c.font = `900 70px ${MIN}`; c.fillStyle = '#ffd24a'; c.strokeStyle = '#3a0010'; c.lineWidth = 10; c.strokeText('天国の機神', 0, -150); c.fillText('天国の機神', 0, -150);
  c.save(); c.transform(1, 0, -0.15, 1, 0, 0); c.font = `900 200px ${HEAVY}`;
  const g = c.createLinearGradient(0, -120, 0, 40); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#ffd9a0'); g.addColorStop(1, '#ff5a2a');
  c.lineWidth = 22; c.strokeStyle = '#1a0008'; c.strokeText('PRIME NOAH', 0, 0); c.fillStyle = g; c.fillText('PRIME NOAH', 0, 0); c.restore();
  c.font = `900 58px ${SERIF}`; c.fillStyle = '#ffffff'; c.strokeStyle = '#1a0008'; c.lineWidth = 8; c.strokeText('— HEAVEN ON REINHART —', 0, 110); c.fillText('— HEAVEN ON REINHART —', 0, 110);
  c.restore();
}

// ------------------------------------------------------------------ the opening (edit seconds; B(n) = beat n)
const S: Shot[] = [];
const add = (s: Shot) => S.push(s);
const cardShot = (t0: number, t1: number, lines: Ln[]) => add({ t0, t1, clip: 1, src: frz(0), fx: () => ({ card: 1 }), front: (c, e, lt) => evaCard(c, lines, lt) });
// a cappella: title cards and glimpses
cardShot(0, B(1), [{ t: 'EPISODE:01', x: 210, y: 300, px: 120 }, { t: 'Heaven', x: 210, y: 620, px: 330 }, { t: 'on Reinhart', x: 760, y: 860, px: 200 }]);
add({ t0: B(1), t1: B(3), clip: 3, src: lin(0.3, 0.35), fx: (e, lt) => ({ cx: 0.5, cy: 0.26, zoom: 2.3 + 0.2 * lt, desat: 0.6, flash: hit(lt, 0, 14) * 0.5 }) });
cardShot(B(3), B(5), [{ t: '天', x: 220, y: 760, px: 640, jp: true, sx: 0.9 }, { t: '国', x: 1000, y: 880, px: 420, jp: true, sx: 0.9 }, { t: 'HEAVEN', x: 1060, y: 330, px: 110 }]);
add({ t0: B(5), t1: B(7), clip: 1, src: lin(2.2, 0.35), fx: (e, lt) => ({ cx: 0.33, cy: 0.6, zoom: 2.6 - 0.25 * lt, desat: 0.5, flash: hit(lt, 0, 14) * 0.5 }) });
cardShot(B(7), B(9), [{ t: '第壱話', x: 200, y: 420, px: 230, jp: true }, { t: 'PRIME', x: 200, y: 760, px: 300 }, { t: 'NOAH', x: 980, y: 960, px: 300 }]);
add({ t0: B(9), t1: B(11), clip: 2, src: frz(0.35), m: true, fx: (e, lt) => ({ zoom: 1.2 + 0.1 * lt, cx: 0.4, cut: 1, bg: 3, sil: 1, silCol: [0.02, 0.0, 0.03], cel: 0, ink: 0, flash: hit(lt, 0, 12) * 0.5 }), front: (c, e, lt) => evaCard(c, [{ t: '機神', x: 1300, y: 900, px: 300, jp: true }], 1) });
cardShot(B(11), B(12) - 0.12, [{ t: 'REINHART', x: 960, y: 640, px: 420, align: 'center', sx: 0.55 }]);
add({ t0: B(12) - 0.12, t1: B(12), clip: 1, src: frz(2.0), fx: () => ({ card: 1, flash: 1 }) });
// ---- flashy helpers (canvas)
const PRIM: V3[] = [[0.95, 0.08, 0.16], [0.1, 0.32, 0.95], [1.0, 0.78, 0.08]];
const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const shk = (e: number, amp: number): Partial<Fx> => ({ shx: (rnd(Math.floor(e * 60)) - 0.5) * amp, shy: (rnd(Math.floor(e * 60) + 5.1) - 0.5) * amp });
const bt = (lt: number) => lt % 0.4659;
const punch = (lt: number, z: number, amt = 0.14) => z * (1 + amt * Math.exp(-bt(lt) * 9));
function gogo(c: CanvasRenderingContext2D, e: number, lt: number, ch: string, pts: [number, number, number][]) {
  pts.forEach(([x, y, px], i) => {
    const a = Math.min(1, Math.max(0, (lt - i * 0.12) * 6));
    if (a <= 0) return;
    const fy = Math.sin(e * 3 + i) * 10, sx = 1 + 0.08 * Math.sin(e * 9 + i * 2);
    c.save(); c.globalAlpha = a; c.translate(x, y + fy); c.scale(sx, 1); c.rotate(-0.12 + 0.05 * Math.sin(e * 2 + i));
    c.font = `900 ${px}px ${MIN}`; c.textAlign = 'center'; c.lineJoin = 'round';
    c.lineWidth = px * 0.16; c.strokeStyle = '#ffffff'; c.strokeText(ch, 0, 0);
    c.lineWidth = px * 0.08; c.strokeStyle = '#120014'; c.strokeText(ch, 0, 0);
    c.fillStyle = '#7a1fb8'; c.fillText(ch, 0, 0); c.restore();
  });
}
function glint(c: CanvasRenderingContext2D, x: number, y: number, s: number, a: number) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha = a; c.translate(x, y); c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.5); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,220,180,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 0.5, 0, 7); c.fill();
  c.fillStyle = '#ffffff';
  for (const r of [0, Math.PI / 2]) { c.save(); c.rotate(r + 0.2); c.beginPath(); c.moveTo(-s, 0); c.lineTo(0, -s * 0.06); c.lineTo(s, 0); c.lineTo(0, s * 0.06); c.closePath(); c.fill(); c.restore(); }
  c.restore();
}
function sparkles(c: CanvasRenderingContext2D, e: number, pts: [number, number][], size = 90) {
  pts.forEach(([x, y], i) => { const ph = (e * 1.7 + i * 0.37) % 1; glint(c, x, y, size * (0.4 + Math.sin(ph * Math.PI)), Math.sin(ph * Math.PI)); });
}
function kslam(c: CanvasRenderingContext2D, txt: string, x: number, y: number, px: number, lt: number, rot = -0.08) {
  if (lt < 0) return;
  const s = 1 + 1.6 * Math.exp(-lt * 22);
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.globalAlpha = Math.min(1, lt * 40);
  c.font = `900 ${px}px ${MIN}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = px * 0.2; c.strokeStyle = '#ffffff'; c.strokeText(txt, 0, 0);
  c.lineWidth = px * 0.1; c.strokeStyle = '#c8001e'; c.strokeText(txt, 0, 0);
  c.fillStyle = '#ffd000'; c.fillText(txt, 0, 0); c.restore();
}
/** 90s impact frame by index: white, line art, red/black two-tone, invert. */
const IMP = (k: number): Partial<Fx> => [{ flash: 0.92 }, { lineart: 1 }, { impact: 1 }, { invert: 1 }][k % 4]!;

// band hit: cross-light burst into the walk, punches on every beat
add({ t0: B(12), t1: B(14), clip: 1, src: lin(1.0, 1.0), fx: (e, lt) => ({ zoom: punch(lt, 1.08, 0.18), cross: 2.4 * hit(lt, 0, 4), crossX: 0.5, crossY: 0.45, flash: hit(lt, 0, 6), lines: 0.6 * hit(lt, 0, 3), lineart: lt > 0.466 && lt < 0.53 ? 1 : 0, ...shk(e, 0.02 * hit(bt(lt), 0, 10)) }), front: (c, e, lt, d) => credit(c, '企画・原作', 'PRIME NOAH', 120, 900, lt - 0.3, d - 0.3) });
// panels, twice as fast, re-sliding
add({ t0: B(14), t1: B(16), clip: 1, src: lin(3.0, 0.8), panels: [1, 2, 3], fx: (e, lt) => ({ panels: 1, pSlide: lt * 2, flash: 0.45 * hit(bt(lt), 0, 18), lines: 0.25, ...shk(e, 0.01 * hit(bt(lt), 0, 10)) }) });
add({ t0: B(16), t1: B(18), clip: 2, src: lin(1.0, 0.8), panels: [2, 3, 1], fx: (e, lt) => ({ panels: 1, pSlide: lt * 2, flash: 0.45 * hit(bt(lt), 0, 18), invert: lt > 0.86 && lt < 0.93 ? 1 : 0 }), front: (c, e, lt, d) => credit(c, '監督', 'VIOPLS', 1300, 900, lt - 0.1, d - 0.1) });
// the charge: motion lines, shake, line-art flash on each bar
add({ t0: B(18), t1: B(22), clip: 2, src: lin(0.4, 1.1), fx: (e, lt) => ({ zoom: punch(lt, 1.08, 0.1), cx: 0.46, linesPar: 0.75, lineart: (lt < 0.07 || (lt > 0.93 && lt < 1.0)) ? 1 : 0, rgb: 0.004, ...shk(e, 0.012 + 0.02 * kick(e)) }), front: (c, e, lt, d) => credit(c, 'メカニックデザイン', 'REINHART', 120, 900, lt - 0.2, d - 0.2) });
// sunset walk: echo pulses, menacing ゴゴゴ, glints
add({ t0: B(22), t1: B(25), clip: 1, src: lin(4.0, 0.7), m: true, fx: (e, lt) => ({ cut: 1, bg: 5, aura: 0.8, echo: 0.9 * kick(e, 7), zoom: punch(lt, 1.06, 0.08), cy: 0.52, lines: 0.2, ...shk(e, 0.008 * kick(e)) }),
  front: (c, e, lt, d) => { gogo(c, e, lt, 'ゴ', [[1500, 300, 150], [1650, 470, 120], [1560, 640, 100], [330, 380, 130], [240, 560, 100]]); sparkles(c, e, [[900, 330], [1010, 450], [820, 560]]); credit(c, '絵コンテ', '天国', 1300, 900, lt - 0.2, d - 0.2); } });
// drums: 8 half-beat cuts, impact frames, ドドドド
const dr: [1 | 2 | 3, number, number, number, number][] = [[3, 0.6, 0.5, 0.25, 2.2], [1, 6.2, 0.5, 0.2, 2.0], [2, 1.2, 0.2, 0.7, 2.4], [3, 1.4, 0.6, 0.3, 2.6], [1, 2.5, 0.33, 0.6, 2.4], [2, 2.4, 0.5, 0.45, 1.6], [3, 0.9, 0.5, 0.24, 3.0], [1, 4.4, 0.5, 0.66, 2.8]];
dr.forEach(([clip, s0, cx, cy, z], k) => add({ t0: B(25) + k * 0.4659 * 0.375, t1: B(25) + (k + 1) * 0.4659 * 0.375, clip, src: lin(s0, 0.5), fx: (e, lt) => ({ cx, cy, zoom: z * (1 + 0.15 * hit(lt, 0, 12)), ...(k % 2 ? IMP(k >> 1) : { flash: 0.5 * hit(lt, 0, 25) }), ...shk(e, 0.03) }),
  front: (c, e) => { const n = Math.min(4, k + 1); for (let i = 0; i < n; i++) kslam(c, 'ド', 260 + i * 300, 860 - i * 40, 210, e - (B(25) + i * 0.4659 * 0.75)); } }));
// charge into the tank: impact frame burst on contact
add({ t0: B(28), t1: B(31), clip: 2, src: ramp([[0, 1.6], [1.0, 2.7], [1.4, 2.78]]), fx: (e, lt) => {
  const ik = lt >= 1.0 && lt < 1.0 + 4 * 0.0583 ? Math.floor((lt - 1.0) / 0.0583) : -1;
  return { zoom: 1.08 + 0.12 * sm(0.9, 1.4, lt), cx: 0.5, cross: 2.6 * hit(lt, 1.25, 3), crossX: 0.55, crossY: 0.45, flash: ik < 0 ? 0.8 * hit(lt, 1.25, 8) : 0, linesPar: lt < 1.0 ? 0.7 : 0, lines: lt >= 1.0 ? 0.6 * hit(lt, 1.0, 1.5) : 0, ...(ik >= 0 ? IMP(ik) : {}), ...shk(e, 0.008 + 0.05 * hit(lt, 1.0, 4)) }; },
  front: (c, e, lt) => kslam(c, 'ドン', 1450, 280, 230, lt - 1.0, 0.1) });
// explosion, then freeze cut-out with echoes and primary-colour flashes
add({ t0: B(31), t1: B(32.5), clip: 2, src: lin(3.9, 0.6), fx: (e, lt) => ({ zoom: punch(lt, 1.12, 0.1), cx: 0.6, flash: 0.5 * hit(lt, 0.4, 8), ...shk(e, 0.015 + 0.03 * kick(e)) }) });
add({ t0: B(32.5), t1: B(34), clip: 2, src: frz(4.62), m: true, fx: (e, lt) => ({ cut: 1, bg: 8, bgCol: PRIM[Math.floor(lt / 0.233) % 3]!, spin: e * 0.8, echo: 1, aura: 1, auraCol: [1, 1, 1], zoom: 1.2 + 0.08 * lt, cx: 0.42, lines: 0.5, flash: 0.6 * hit(lt, 0, 14), ...shk(e, 0.01) }), front: (c, e, lt) => kslam(c, '爆', 1560, 520, 340, lt, 0.06) });
// character intro: REINHART, punches, glints
add({ t0: B(34), t1: B(38), clip: 1, src: frz(5.6), m: true, fx: (e, lt) => ({ cut: 1, bg: 6, zoom: punch(lt, 1.1, 0.06), cx: 0.55, aura: 1.0, auraCol: [1, 1, 1], lines: 0.3, flash: hit(lt, 0, 10) * 0.7 }),
  front: (c, e, lt) => { nameCard(c, lt, 'REINHART', 'ラインハルト', '天国級機動兵器 / heaven-class war frame', '#c8102e', -1); sparkles(c, e, [[1120, 300], [1290, 420], [980, 520], [1180, 640]], 110); } });
// the walk, menacing: ゴゴゴゴ, kick shake, line-art on each beat
add({ t0: B(38), t1: B(41), clip: 1, src: lin(5.2, 0.9), fx: (e, lt) => ({ zoom: punch(lt, 1.15, 0.12), cy: 0.45, ink: 1.6, lineart: bt(lt) < 0.04 ? 1 : 0, impact: lt > 1.165 && lt < 1.25 ? 1 : 0, flash: 0.3 * kick(e, 16), ...shk(e, 0.006 + 0.025 * kick(e)) }),
  front: (c, e, lt, d) => { gogo(c, e, lt, 'ゴ', [[300, 250, 170], [420, 450, 140], [320, 650, 120], [1620, 300, 160], [1500, 500, 130], [1640, 700, 110]]); credit(c, '作画監督', 'VEO', 1300, 900, lt - 0.2, d - 0.2); } });
add({ t0: B(41), t1: B(45), clip: 3, src: lin(0.6, 0.55), fx: (e, lt) => ({ zoom: punch(lt, 1.08 + 0.04 * lt, 0.05), cy: 0.52, desat: 0.15 }), front: (c, e) => sparkles(c, e, [[860, 180], [1080, 240], [700, 520], [1240, 600]], 100) });
add({ t0: B(45), t1: B(49), clip: 3, src: ramp([[0, 1.9], [1.9, 4.4]]), fx: (e, lt) => ({ zoom: 1.1 + 0.06 * lt, cy: 0.58, flash: lt > 1.85 && lt < 1.91 ? 1 : 0.7 * hit(lt, 1.97, 6), lineart: lt >= 1.91 && lt < 1.97 ? 1 : 0, cross: 1.8 * hit(lt, 1.97, 3), crossX: 0.5, crossY: 0.25, lines: 0.5 * hit(lt, 1.97, 1.2) }), front: (c, e, lt) => kslam(c, '降臨', 1550, 300, 170, lt - 1.97, 0.08) });
// character intro: PRIME NOAH, background flashing per beat
add({ t0: B(49), t1: B(54), clip: 3, src: frz(5.3), m: true, fx: (e, lt) => { const k = Math.floor(lt / 0.4659); return { cut: 1, bg: k % 2 ? 8 : 5, bgCol: PRIM[k % 3]!, spin: e * 0.6, zoom: punch(lt, 1.15 + 0.04 * lt, 0.06), cy: 0.62, aura: 1.2, auraCol: [1, 0.95, 0.75], echo: 0.4 * hit(bt(lt), 0, 6), lines: k % 2 ? 0.4 : 0, flash: hit(lt, 0, 9) * 0.8 }; },
  front: (c, e, lt) => { nameCard(c, lt, 'PRIME NOAH', 'プライム・ノア', 'マルチバースレベルの脅威 / multiversal level threat', '#1f3c88', 1); sparkles(c, e, [[760, 240], [1160, 260], [700, 480], [1220, 470]], 120); } });
// face / insert alternation on half beats
const fa: [1 | 2 | 3, number, Partial<Fx>][] = [[3, 5.4, { cx: 0.5, cy: 0.64, zoom: 1.4, ink: 0.7, cel: 0.8 }], [3, 5.6, { cx: 0.5, cy: 0.64, zoom: 1.5, lineart: 1 }], [1, 6.4, { zoom: 1.3, linesPar: 0.5 }], [3, 5.9, { cx: 0.5, cy: 0.64, zoom: 1.6, impact: 1 }],
  [2, 4.0, { zoom: 1.3, lines: 0.5 }], [3, 6.2, { cx: 0.5, cy: 0.64, zoom: 1.7, ink: 0.7 }], [1, 3.1, { invert: 1, zoom: 1.4 }], [3, 6.5, { cx: 0.5, cy: 0.62, zoom: 1.45, ink: 0.7, cel: 0.8 }]];
fa.forEach(([clip, s0, f], k) => add({ t0: B(54) + k * 0.233, t1: B(54) + (k + 1) * 0.233, clip, src: lin(s0, 0.5), fx: (e, lt) => ({ ...f, flash: 0.45 * hit(lt, 0, 25), ...shk(e, 0.02) }), front: (c, e) => credit(c, '主演', 'PRIME NOAH', 120, 900, e - B(54) - 0.1, 1.86) }));
// panels re-sliding with flashes, cross at the end
([[3, 1, 2], [2, 3, 1], [1, 2, 3]] as [number, number, number][]).forEach((pn, k) => add({ t0: B(58 + k * 2), t1: B(60 + k * 2), clip: 3, src: lin(6.0 + k * 0.3, 0.6), panels: pn, fx: (e, lt) => ({ panels: 1, pSlide: lt * 2.2, flash: 0.45 * hit(bt(lt), 0, 18), lines: 0.3, cross: k === 2 ? 2.4 * hit(lt, 0.7, 2.5) : 0, crossX: 0.5, crossY: 0.5, ...shk(e, 0.012 * hit(bt(lt), 0, 10)) }) }));
// final burst: 12 half-beat cuts, impact frames, crosses on the downbeats
const fin: [1 | 2 | 3, number, number, number, number][] = [[2, 0.9, 0.45, 0.5, 1.1], [1, 3.4, 0.5, 0.55, 1.3], [2, 4.4, 0.6, 0.5, 1.15], [3, 6.6, 0.5, 0.62, 1.5], [1, 6.0, 0.33, 0.6, 2.0], [3, 7.4, 0.5, 0.26, 2.2], [2, 2.8, 0.5, 0.42, 1.4], [1, 5.0, 0.5, 0.4, 1.2], [3, 7.0, 0.5, 0.64, 1.7], [2, 5.4, 0.5, 0.5, 1.2], [1, 2.0, 0.33, 0.6, 2.4], [3, 7.6, 0.5, 0.6, 1.4]];
fin.forEach(([clip, s0, cx, cy, z], k) => add({ t0: B(64) + k * 0.233, t1: B(64) + (k + 1) * 0.233, clip, src: lin(s0, 0.7), fx: (e, lt) => ({ cx, cy, zoom: z * (1 + 0.15 * hit(lt, 0, 10)), ...(k % 3 === 2 ? IMP(k) : { flash: hit(lt, 0, 20) * 0.6 }), cross: k % 4 === 0 ? 1.6 * hit(lt, 0, 5) : 0, crossX: 0.5, crossY: 0.45, lines: 0.35, ...shk(e, 0.025) }) }));
// title logo: glints, punches; white out
add({ t0: B(70), t1: 36.4, clip: 1, src: frz(6.6), m: true, fx: (e, lt, d) => ({ cut: 1, bg: 5, sil: 1, silCol: [0.06, 0.02, 0.08], zoom: punch(lt, 0.96 + 0.04 * lt, 0.04), cy: 0.55, flash: hit(lt, 0, 6) + sm(d - 0.5, d, lt), aura: 0.8, lines: 0.35 }),
  front: (c, e, lt) => { logo(c, lt - 0.1); sparkles(c, e, [[560, 380], [1380, 330], [1500, 520], [460, 560], [960, 250]], 130); } });


const shotAt = (e: number) => { for (const s of S) if (e >= s.t0 && e < s.t1) return s; return S[S.length - 1]!; };

// ------------------------------------------------------------------ cel shader
const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex, uTex2, uTex3, uMatte, uText;
uniform vec2 uRes, uCenter, uShake, uCross;
uniform float uTime, uZoom, uRot, uCel, uInk, uDesat, uSat, uContrast, uExpo, uFlash, uBlack, uWeave, uCut, uBg, uAura, uSil, uHasMatte, uPanels, uPSlide, uCrossAmt, uCard, uTextBehind, uRGB;
uniform float uLines, uLinesPar, uLineart, uImpact, uInvert, uEcho, uSpin;
uniform vec3 uTint, uAuraCol, uSilCol, uBgCol;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec2 xf(vec2 uv, vec2 c, float zoom) {
  float ar = uRes.x / uRes.y;
  vec2 p = (uv - 0.5) * vec2(ar, 1.0);
  float cs = cos(uRot), sn = sin(uRot);
  p = mat2(cs, -sn, sn, cs) * p / zoom; p.x /= ar;
  return p + c + uShake;
}
vec3 tap(sampler2D t, vec2 uv) { return texture2D(t, clamp(uv, 0.001, 0.999)).rgb; }
// soft 5-tap pre-blur (90s broadcast softness, removes AI micro-detail before posterizing)
vec3 soft(sampler2D t, vec2 uv) { vec2 d = vec2(1.6) / uRes / uZoom; return (tap(t, uv) * 2.0 + tap(t, uv + vec2(d.x, 0.0)) + tap(t, uv - vec2(d.x, 0.0)) + tap(t, uv + vec2(0.0, d.y)) + tap(t, uv - vec2(0.0, d.y))) / 6.0; }
vec3 celify(sampler2D t, vec2 uv, float zoom) {
  vec3 c = soft(t, uv);
  vec3 cr = vec3(tap(t, uv + vec2(uRGB, 0.0)).r, c.g, tap(t, uv - vec2(uRGB, 0.0)).b);
  c = mix(c, cr, 0.6);
  float l = lum(c);
  float bands = 4.0;
  float lq = (floor(l * bands) + smoothstep(0.35, 0.65, fract(l * bands))) / bands;
  vec3 chroma = c / max(l, 1e-3);
  vec3 cel = clamp(chroma * lq, 0.0, 1.4);
  c = mix(c, cel, uCel);
  vec2 px = vec2(1.4) / uRes / zoom;
  float gx = lum(tap(t, uv + vec2(px.x, 0.0))) - lum(tap(t, uv - vec2(px.x, 0.0)));
  float gy = lum(tap(t, uv + vec2(0.0, px.y))) - lum(tap(t, uv - vec2(0.0, px.y)));
  float e = smoothstep(0.07, 0.2, length(vec2(gx, gy)) * uInk);
  return mix(c, vec3(0.06, 0.03, 0.05), e * min(1.0, uInk));
}
float mt(vec2 uv) { return smoothstep(0.3, 0.7, texture2D(uMatte, clamp(uv, 0.001, 0.999)).r); }
void main() {
  vec2 uv = vUv;
  // film gate weave
  uv += uWeave * vec2(sin(uTime * 13.0) * 0.0012, cos(uTime * 9.0) * 0.0016 + (h(vec2(floor(uTime * 24.0), 3.0)) - 0.5) * 0.0012);
  float ar = uRes.x / uRes.y;
  vec2 fu = xf(uv, uCenter, uZoom);
  vec3 col;
  if (uPanels > 0.5) {
    // three slanted panels sliding in one per beat, each a different clip
    float x = uv.x + (uv.y - 0.5) * 0.18;
    float slot = x < 0.333 ? 0.0 : (x < 0.666 ? 1.0 : 2.0);
    float appear = step(slot * 0.4659, uPSlide);
    float lt = max(0.0, uPSlide - slot * 0.4659);
    float off = (1.0 - smoothstep(0.0, 0.25, lt)) * (mod(slot, 2.0) > 0.5 ? -1.0 : 1.0);
    vec2 q = vec2((x - (slot + 0.5) / 3.0) * 3.0 * 0.6 + 0.5, uv.y + off);
    vec2 pq = xf(q, vec2(0.5, 0.5), 1.25 + 0.05 * lt);
    vec3 a = slot < 0.5 ? celify(uTex, pq, 1.25) : (slot < 1.5 ? celify(uTex2, pq, 1.25) : celify(uTex3, pq, 1.25));
    float border = smoothstep(0.004, 0.0, min(abs(x - 0.333), abs(x - 0.666)));
    col = mix(vec3(0.0), a, appear);
    col = mix(col, vec3(1.0), border);
  } else {
    col = celify(uTex, fu, uZoom);
  }
  float m = uHasMatte > 0.5 ? mt(fu) : 0.0;
  // backgrounds for cut-outs
  vec2 sp = (vUv - 0.5) * vec2(ar, 1.0);
  vec3 bg = vec3(0.0);
  if (uBg > 4.5 && uBg < 5.5) {
    // 90s anime sunset: posterized gradient, big sun, horizontal cloud streaks
    float y = vUv.y;
    vec3 top = vec3(0.16, 0.08, 0.32), mid = vec3(0.92, 0.32, 0.38), low = vec3(1.0, 0.72, 0.32);
    vec3 g = y > 0.55 ? mix(mid, top, (y - 0.55) / 0.45) : mix(low, mid, y / 0.55);
    g = floor(g * 7.0) / 7.0;
    float sun = smoothstep(0.205, 0.2, length(sp - vec2(0.45, -0.08)));
    g = mix(g, vec3(1.0, 0.93, 0.7), sun);
    float cl = step(0.86, sin(vUv.y * 60.0 + sin(vUv.x * 5.0 + uTime * 0.2) * 2.0)) * step(0.35, vUv.y) * step(vUv.y, 0.8);
    bg = mix(g, vec3(1.0, 0.82, 0.78), cl * 0.6);
  } else if (uBg > 5.5) {
    // character card: diagonal red/white bands, slowly sliding
    float d = sp.x * 0.8 + sp.y + uTime * 0.12;
    bg = mix(vec3(0.75, 0.04, 0.12), vec3(0.95, 0.92, 0.88), step(0.5, fract(d * 3.0)));
    bg = mix(bg, vec3(0.08, 0.02, 0.05), step(0.92, fract(d * 3.0)));
  } else if (uBg > 2.5 && uBg < 3.5) bg = vec3(0.0);
  if (uBg > 6.5 && uBg < 7.5) bg = uBgCol;
  if (uBg > 7.5) { float a8 = atan(sp.y, sp.x); bg = mix(uBgCol, vec3(1.0, 0.95, 0.75), step(0.5, fract(a8 * 12.0 / 6.2832 + uSpin))) * (1.15 - length(sp) * 0.5); }
  vec3 back = mix(col, bg, uCut);
  if (uEcho > 0.001 && uHasMatte > 0.5) {
    for (int k = 3; k >= 1; k--) {
      float s = 1.0 + float(k) * 0.08 * uEcho;
      vec2 q = (fu - uCenter - uShake) / s + uCenter + uShake;
      vec3 ec = k == 1 ? vec3(1.0, 0.95, 0.4) : (k == 2 ? vec3(0.2, 0.6, 1.0) : vec3(1.0, 0.2, 0.4));
      back = mix(back, ec, mt(q) * uEcho * 0.85);
    }
  }
  vec4 tb = texture2D(uText, vUv);
  back = mix(back, tb.rgb, tb.a * uTextBehind);
  if (uAura > 0.001 && uHasMatte > 0.5) {
    float mx = m;
    for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; mx = max(mx, mt(fu + vec2(cos(a), sin(a) * ar) * 0.006)); }
    back += uAuraCol * clamp(mx - m, 0.0, 1.0) * uAura;
  }
  vec3 fg = mix(col, uSilCol, uSil);
  float fa = (uCut > 0.001 || uTextBehind > 0.001) && uHasMatte > 0.5 ? m : 1.0;
  col = mix(back, fg, fa);
  // grade: warm broadcast, lifted blacks, chroma bleed
  float l = lum(col);
  col = mix(vec3(l), col, uSat);
  col = mix(col, vec3(l), uDesat);
  col = max(vec3(0.0), (col - 0.2) * uContrast + 0.2) * uExpo * uTint;
  col = col * 0.94 + vec3(0.025, 0.02, 0.035);
  // Eva cross-shaped light burst
  if (uCrossAmt > 0.001) {
    vec2 cp = (vUv - uCross) * vec2(ar, 1.0);
    float v = exp(-abs(cp.x) * 38.0) * smoothstep(0.75, 0.0, abs(cp.y + 0.05));
    float hz = exp(-abs(cp.y - 0.12) * 38.0) * smoothstep(0.34, 0.0, abs(cp.x));
    float core = exp(-length(cp) * 6.0);
    col += vec3(1.0, 0.9, 0.95) * (v + hz) * uCrossAmt * 1.4 + vec3(1.0, 0.75, 0.85) * core * uCrossAmt * 0.6;
  }
  // 90s impact frames
  if (uLineart > 0.001) {
    vec2 px2 = vec2(1.6) / uRes / uZoom;
    float gx2 = lum(tap(uTex, fu + vec2(px2.x, 0.0))) - lum(tap(uTex, fu - vec2(px2.x, 0.0)));
    float gy2 = lum(tap(uTex, fu + vec2(0.0, px2.y))) - lum(tap(uTex, fu - vec2(0.0, px2.y)));
    float e2 = smoothstep(0.05, 0.16, length(vec2(gx2, gy2)));
    col = mix(col, mix(vec3(0.98, 0.96, 0.92), vec3(0.05, 0.03, 0.08), e2), uLineart);
  }
  if (uImpact > 0.001) { float l2 = lum(col); col = mix(col, l2 > 0.33 ? vec3(1.0, 0.12, 0.18) : vec3(0.03, 0.0, 0.05), uImpact); }
  col = mix(col, vec3(1.0) - clamp(col, 0.0, 1.0), uInvert);
  // anime speed lines: radial (burst) and horizontal (motion)
  {
    vec2 sp2 = (vUv - 0.5) * vec2(ar, 1.0);
    float ang = atan(sp2.y, sp2.x), rad = length(sp2);
    float bins = 140.0, fb = fract((ang / 6.2832 + 0.5) * bins), bi = floor((ang / 6.2832 + 0.5) * bins);
    float rl = smoothstep(0.25, 0.5, fb) * smoothstep(0.75, 0.5, fb) * step(0.7, h(vec2(bi, floor(uTime * 24.0)))) * smoothstep(0.25, 0.9, rad);
    float row = floor(vUv.y * 120.0), fr = fract(vUv.y * 120.0);
    float hl = smoothstep(0.2, 0.5, fr) * smoothstep(0.8, 0.5, fr) * step(0.82, h(vec2(row, floor(uTime * 24.0)))) * smoothstep(0.1, 0.45, abs(vUv.y - 0.5) + 0.25 * h(vec2(row, 9.0)));
    col = mix(col, vec3(1.0), clamp(rl * uLines + hl * uLinesPar, 0.0, 1.0));
  }
  col += (h(gl_FragCoord.xy + floor(uTime * 24.0)) - 0.5) * 0.05;
  col *= 1.0 - 0.35 * smoothstep(0.55, 1.05, length((vUv - 0.5) * vec2(1.25, 1.0)));
  col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 1.0));
  col *= 1.0 - clamp(uBlack, 0.0, 1.0);
  if (uCard > 0.5) col = vec3(0.0);
  gl_FragColor = vec4(col, 1.0);
}`;

interface St { src: Record<number, FootageSource>; mat: THREE.ShaderMaterial; backCanvas: HTMLCanvasElement; backTex: THREE.CanvasTexture; blank: THREE.Texture }
const ST = new WeakMap<SceneContext, St>();

export default defineScene({
  id: 'prime_noah_op',
  async setup(ctx: SceneContext) {
    const src: Record<number, FootageSource> = {};
    for (const i of [1, 2, 3]) src[i] = await FootageSource.load(`footage/prime_noah/veo${i}`, 30);
    const backCanvas = document.createElement('canvas'); backCanvas.width = 1920; backCanvas.height = 1080;
    const backTex = new THREE.CanvasTexture(backCanvas); backTex.colorSpace = THREE.SRGBColorSpace;
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    const u: Record<string, THREE.IUniform> = { uTex: { value: blank }, uTex2: { value: blank }, uTex3: { value: blank }, uMatte: { value: blank }, uText: { value: backTex }, uRes: { value: new THREE.Vector2(1920, 1080) }, uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uShake: { value: new THREE.Vector2() }, uCross: { value: new THREE.Vector2(0.5, 0.5) }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uAuraCol: { value: new THREE.Vector3() }, uSilCol: { value: new THREE.Vector3() }, uHasMatte: { value: 0 } };
    for (const k of ['uTime', 'uZoom', 'uRot', 'uCel', 'uInk', 'uDesat', 'uSat', 'uContrast', 'uExpo', 'uFlash', 'uBlack', 'uWeave', 'uCut', 'uBg', 'uAura', 'uSil', 'uPanels', 'uPSlide', 'uCrossAmt', 'uCard', 'uTextBehind', 'uRGB', 'uLines', 'uLinesPar', 'uLineart', 'uImpact', 'uInvert', 'uEcho', 'uSpin']) u[k] = { value: 0 };
    u.uBgCol = { value: new THREE.Vector3() };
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
      if (s.panels) for (const c of s.panels) jobs.push(st.src[c]!.prefetch(s.src(la), s.src(lb)));
      else jobs.push(st.src[s.clip]!.prefetch(s.src(la), s.src(lb), { matte: !!s.m }));
    }
    await Promise.all(jobs);
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const st = ST.get(ctx)!;
    const e = f.lt;
    const s = shotAt(e);
    const lt = e - s.t0, d = s.t1 - s.t0;
    const fx: Fx = { ...BASE, ...(s.fx ? s.fx(e, lt, d) : {}) };
    const t = s.src(lt);
    const u = st.mat.uniforms;
    if (s.panels) { u.uTex!.value = st.src[s.panels[0]]!.frame(t); u.uTex2!.value = st.src[s.panels[1]]!.frame(t); u.uTex3!.value = st.src[s.panels[2]]!.frame(t); }
    else u.uTex!.value = st.src[s.clip]!.frame(t);
    const fs = st.src[s.clip]!;
    const useM = !!s.m && !s.panels && fs.hasMatte;
    u.uMatte!.value = useM ? fs.matte(t) : st.blank;
    u.uHasMatte!.value = useM ? 1 : 0;
    u.uTime!.value = e;
    (u.uCenter!.value as THREE.Vector2).set(fx.cx, fx.cy);
    (u.uShake!.value as THREE.Vector2).set(fx.shx, fx.shy);
    (u.uCross!.value as THREE.Vector2).set(fx.crossX, fx.crossY);
    (u.uTint!.value as THREE.Vector3).set(...fx.tint);
    (u.uAuraCol!.value as THREE.Vector3).set(...fx.auraCol);
    (u.uSilCol!.value as THREE.Vector3).set(...fx.silCol);
    (u.uBgCol!.value as THREE.Vector3).set(...fx.bgCol);
    const map: [string, number][] = [['uLines', fx.lines], ['uLinesPar', fx.linesPar], ['uLineart', fx.lineart], ['uImpact', fx.impact], ['uInvert', fx.invert], ['uEcho', fx.echo], ['uSpin', fx.spin], ['uZoom', fx.zoom], ['uRot', fx.rot], ['uCel', fx.cel], ['uInk', fx.ink], ['uDesat', fx.desat], ['uSat', fx.sat], ['uContrast', fx.contrast], ['uExpo', fx.expo], ['uFlash', fx.flash], ['uBlack', fx.black], ['uWeave', fx.weave], ['uCut', fx.cut], ['uBg', fx.bg], ['uAura', fx.aura], ['uSil', fx.sil], ['uPanels', fx.panels], ['uPSlide', fx.pSlide], ['uCrossAmt', fx.cross], ['uCard', fx.card], ['uTextBehind', fx.textBehind], ['uRGB', fx.rgb]];
    for (const [k, v] of map) u[k]!.value = v;
    const bc = st.backCanvas.getContext('2d')!;
    bc.clearRect(0, 0, 1920, 1080);
    if (s.back) s.back(bc, e, lt, d);
    st.backTex.needsUpdate = true;
    const c = ctx.layer2d.ctx;
    c.clearRect(0, 0, 1920, 1080);
    if (s.front) s.front(c, e, lt, d);
    ctx.flush(out, true);
    return { toneMap: 'legacy', exposure: 1.0, bloom: 0.22, bloomThreshold: 0.88, halation: 0.18, grain: 0.07, vignette: 0.2, ca: 0 };
  },
});
