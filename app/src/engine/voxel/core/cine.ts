// Cinematic camera (pure f(t)): a shot list where every shot is ONE clean eased move — static, line (push / pull /
// crane / truck / slider), orbit arc, follow (deterministic windowed smoothing of a moving target, so the camera never
// inherits path wobble), dolly-zoom — and shots change by hard cuts (put them on beats). No hermite overshoot, no
// cross-shot blending, roll only when asked. checkSmooth() in qa.ts measures the result.
import { type V3 } from './math';
import type { CamSample } from './qa';

export type EaseName = 'linear' | 'inOut' | 'out' | 'in' | 'drift';
const E: Record<EaseName, (u: number) => number> = {
  linear: (u) => u,
  inOut: (u) => 0.5 - 0.5 * Math.cos(Math.PI * u),
  out: (u) => Math.sin((u * Math.PI) / 2),
  in: (u) => 1 - Math.cos((u * Math.PI) / 2),
  // keeps moving through the cut (ICE style): 70 % linear + 30 % sine in-out
  drift: (u) => u * 0.7 + (0.5 - 0.5 * Math.cos(Math.PI * u)) * 0.3,
};
const L = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export type Move =
  | { kind: 'static'; p: V3; l: V3; fov: number }
  | { kind: 'line'; p0: V3; p1: V3; l0: V3; l1?: V3; fov0: number; fov1?: number; ease?: EaseName; roll?: [number, number] }
  | { kind: 'orbit'; c: V3; r0: number; r1?: number; h0: number; h1?: number; a0: number; a1: number; look?: V3; fov: number; ease?: EaseName }
  | { kind: 'follow'; target: (t: number) => V3; offset: V3 | ((u: number) => V3); look?: V3 | ((u: number) => V3); smooth?: number; fov: number; ease?: EaseName }
  | { kind: 'dolly'; p0: V3; p1: V3; l: V3; width: number; ease?: EaseName }
  | { kind: 'path'; p: V3[]; l: V3[]; fov: number | number[]; ease?: EaseName };
export interface Shot { t0: number; t1: number; move: Move; aperture?: number; focus?: number | ((u: number) => number); shadowExt?: number; near?: number; name?: string }

/** Windowed average of a target path over [t - w, t] (16 samples): pure smoothing, no state. */
export function smoothed(f: (t: number) => V3, t: number, w: number): V3 {
  if (w <= 0) return f(t);
  const n = 16; let x = 0, y = 0, z = 0, ws = 0;
  for (let i = 0; i < n; i++) { const k = i / (n - 1), wt = 0.5 - 0.5 * Math.cos(Math.PI * (k + 0.0001)), p = f(t - w * (1 - k)); x += p[0] * wt; y += p[1] * wt; z += p[2] * wt; ws += wt; }
  return [x / ws, y / ws, z / ws];
}
/** Uniform Catmull-Rom through points (u in 0..1 across all segments); passes through every point, no cusps. */
export function spline(P: V3[], u: number): V3 {
  if (P.length === 1) return P[0]!;
  const n = P.length - 1, x = Math.min(0.99999, Math.max(0, u)) * n, i = Math.floor(x), f = x - i;
  const p0 = P[Math.max(0, i - 1)]!, p1 = P[i]!, p2 = P[Math.min(n, i + 1)]!, p3 = P[Math.min(n, i + 2)]!;
  const f2 = f * f, f3 = f2 * f, c = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (-a + d) * f + (2 * a - 5 * b + 4 * d - e) * f2 + (-a + 3 * b - 3 * d + e) * f3);
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1]), c(p0[2], p1[2], p2[2], p3[2])];
}
export function evalMove(m: Move, t: number, t0: number, t1: number): CamSample {
  const u = Math.min(1, Math.max(0, (t - t0) / Math.max(1e-4, t1 - t0)));
  switch (m.kind) {
    case 'static': return { p: m.p, l: m.l, fov: m.fov };
    case 'line': { const k = E[m.ease ?? 'drift'](u); return { p: L(m.p0, m.p1, k), l: L(m.l0, m.l1 ?? m.l0, k), fov: m.fov0 + ((m.fov1 ?? m.fov0) - m.fov0) * k, roll: m.roll ? m.roll[0] + (m.roll[1] - m.roll[0]) * k : 0 }; }
    case 'orbit': { const k = E[m.ease ?? 'drift'](u), a = m.a0 + (m.a1 - m.a0) * k, r = m.r0 + ((m.r1 ?? m.r0) - m.r0) * k, h = m.h0 + ((m.h1 ?? m.h0) - m.h0) * k; return { p: [m.c[0] + Math.cos(a) * r, m.c[1] + h, m.c[2] + Math.sin(a) * r], l: m.look ?? m.c, fov: m.fov }; }
    case 'follow': { const k = E[m.ease ?? 'linear'](u), c = smoothed(m.target, t, m.smooth ?? 0.6), off = typeof m.offset === 'function' ? m.offset(k) : m.offset, lk = m.look ? (typeof m.look === 'function' ? m.look(k) : m.look) : [0, 0, 0]; return { p: add(c, off), l: add(c, lk as V3), fov: m.fov }; }
    case 'path': { const k = E[m.ease ?? 'linear'](u), F = typeof m.fov === 'number' ? m.fov : spline(m.fov.map((v) => [v, 0, 0] as V3), k)[0]; return { p: spline(m.p, k), l: spline(m.l, k), fov: F }; }
    case 'dolly': { const k = E[m.ease ?? 'inOut'](u), p = L(m.p0, m.p1, k), d = Math.hypot(m.l[0] - p[0], m.l[1] - p[1], m.l[2] - p[2]); return { p, l: m.l, fov: (2 * Math.atan(m.width / 2 / Math.max(0.01, d)) * 180) / Math.PI }; }
  }
}
/** Camera function for a shot list (hard cuts between shots). */
export function cine(shots: Shot[]) {
  const S = [...shots].sort((a, b) => a.t0 - b.t0);
  const at = (t: number) => { let s = S[0]!; for (const x of S) if (t >= x.t0) s = x; return s; };
  const cam = (t: number) => { const s = at(t), c = evalMove(s.move, t, s.t0, s.t1), u = Math.min(1, Math.max(0, (t - s.t0) / Math.max(1e-4, s.t1 - s.t0))); return { ...c, aperture: s.aperture, focus: typeof s.focus === 'function' ? s.focus(u) : s.focus, shadowExt: s.shadowExt, near: s.near }; };
  return { cam, shotAt: at, cuts: S.slice(1).map((s) => s.t0), shots: S };
}
