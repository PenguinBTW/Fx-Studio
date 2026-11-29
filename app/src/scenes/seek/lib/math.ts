// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEK (from LULL) pure maths (no DOM, no three): monotone keyframes, eased keys, arc-length routes, closed-form lag.
// Everything here is a pure function of its inputs so scenes, transitions and the sound script agree.
import { hash, noise1, springStep } from '../../../engine/util';

export { hash, noise1, springStep };
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a || 1e-9));
  return t * t * (3 - 2 * t);
};
export const sstep5 = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a || 1e-9));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** 1 at t0, decaying with half-life hl (0 before t0). */
export const pulse = (t: number, t0: number, hl: number) => (t < t0 ? 0 : Math.pow(0.5, (t - t0) / hl));
/** Output-frame index (constant over a frame's shutter window), for per-frame flicker. */
export const frameIdx = (t: number) => Math.round(t * 60);
/** Smooth value noise in [-1, 1] summed over octaves. */
export const fbm = (x: number, seed: number, oct = 3) => {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise1(x * f, seed + i * 13); n += a; f *= 2.03; a *= 0.5; }
  return s / n;
};

export type K = [number, number];

/** Monotone cubic (PCHIP) through [t, v] keys: no overshoot, so distance keys never run backwards. */
export class Pchip {
  private t: number[]; private v: number[]; private m: number[];
  constructor(keys: K[]) {
    this.t = keys.map((k) => k[0]); this.v = keys.map((k) => k[1]);
    const n = keys.length, d: number[] = [], h: number[] = [];
    for (let i = 0; i < n - 1; i++) { h[i] = this.t[i + 1]! - this.t[i]!; d[i] = (this.v[i + 1]! - this.v[i]!) / h[i]!; }
    const m = new Array(n).fill(0);
    if (n > 1) {
      m[0] = d[0]; m[n - 1] = d[n - 2];
      for (let i = 1; i < n - 1; i++) {
        if (d[i - 1]! * d[i]! <= 0) m[i] = 0;
        else { const w1 = 2 * h[i]! + h[i - 1]!, w2 = h[i]! + 2 * h[i - 1]!; m[i] = (w1 + w2) / (w1 / d[i - 1]! + w2 / d[i]!); }
      }
      // ends: flat (stops start/finish at rest)
      m[0] = 0; m[n - 1] = 0;
    }
    this.m = m;
  }
  private seg(x: number) {
    const t = this.t; let lo = 0, hi = t.length - 1;
    if (x <= t[0]!) return -1; if (x >= t[hi]!) return hi;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (t[mid]! <= x) lo = mid; else hi = mid; }
    return lo;
  }
  at(x: number) {
    const i = this.seg(x);
    if (i < 0) return this.v[0]!; if (i >= this.t.length - 1) return this.v[this.v.length - 1]!;
    const h = this.t[i + 1]! - this.t[i]!, u = (x - this.t[i]!) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * this.v[i]! + (u3 - 2 * u2 + u) * h * this.m[i]! + (-2 * u3 + 3 * u2) * this.v[i + 1]! + (u3 - u2) * h * this.m[i + 1]!;
  }
  d(x: number) {
    const i = this.seg(x);
    if (i < 0 || i >= this.t.length - 1) return 0;
    const h = this.t[i + 1]! - this.t[i]!, u = (x - this.t[i]!) / h, u2 = u * u;
    return ((6 * u2 - 6 * u) * this.v[i]! + (3 * u2 - 4 * u + 1) * h * this.m[i]! + (-6 * u2 + 6 * u) * this.v[i + 1]! + (3 * u2 - 2 * u) * h * this.m[i + 1]!) / h;
  }
  get start() { return this.t[0]!; }
  get end() { return this.t[this.t.length - 1]!; }
}

/** Eased keys: each segment eases (smootherstep) from key i to key i+1; holds outside. */
export function eased(keys: K[], x: number): number {
  if (!keys.length) return 0;
  if (x <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i]!;
    if (x <= b[0]) { const a = keys[i - 1]!; return lerp(a[1], b[1], sstep5(a[0], b[0], x)); }
  }
  return keys[keys.length - 1]![1];
}
/** Step keys: value of the last key at or before x. */
export function stepped(keys: K[], x: number, def = 0): number {
  let v = def;
  for (const k of keys) { if (k[0] <= x) v = k[1]; else break; }
  return v;
}

/** Centripetal Catmull-Rom route through 2D (x, z) points, arc-length parameterised. */
export class Route {
  private px: Float64Array; private pz: Float64Array; private len: Float64Array;
  readonly length: number; private spp: number; private nPts: number;
  constructor(pts: [number, number][], samplesPerSeg = 48) {
    this.spp = samplesPerSeg; this.nPts = pts.length;
    const P = pts.length === 1 ? [pts[0]!, pts[0]!] : pts;
    const ext = [[2 * P[0]![0] - P[1]![0], 2 * P[0]![1] - P[1]![1]], ...P, [2 * P[P.length - 1]![0] - P[P.length - 2]![0], 2 * P[P.length - 1]![1] - P[P.length - 2]![1]]] as [number, number][];
    const xs: number[] = [], zs: number[] = [];
    for (let i = 1; i < ext.length - 2; i++) {
      const [p0, p1, p2, p3] = [ext[i - 1]!, ext[i]!, ext[i + 1]!, ext[i + 2]!];
      const tj = (a: [number, number], b: [number, number]) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-4, 0.5);
      const t0 = 0, t1 = t0 + tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3);
      for (let k = 0; k < samplesPerSeg; k++) {
        const t = t1 + (t2 - t1) * (k / samplesPerSeg);
        const A1 = mixp(p0, p1, (t1 - t) / (t1 - t0), (t - t0) / (t1 - t0));
        const A2 = mixp(p1, p2, (t2 - t) / (t2 - t1), (t - t1) / (t2 - t1));
        const A3 = mixp(p2, p3, (t3 - t) / (t3 - t2), (t - t2) / (t3 - t2));
        const B1 = mixp(A1, A2, (t2 - t) / (t2 - t0), (t - t0) / (t2 - t0));
        const B2 = mixp(A2, A3, (t3 - t) / (t3 - t1), (t - t1) / (t3 - t1));
        const C = mixp(B1, B2, (t2 - t) / (t2 - t1), (t - t1) / (t2 - t1));
        xs.push(C[0]); zs.push(C[1]);
      }
    }
    xs.push(P[P.length - 1]![0]); zs.push(P[P.length - 1]![1]);
    this.px = Float64Array.from(xs); this.pz = Float64Array.from(zs);
    this.len = new Float64Array(xs.length);
    for (let i = 1; i < xs.length; i++) this.len[i] = this.len[i - 1]! + Math.hypot(xs[i]! - xs[i - 1]!, zs[i]! - zs[i - 1]!);
    this.length = this.len[xs.length - 1]!;
  }
  /** Arc length at a (fractional) control-point index. */
  sAtPoint(i: number): number {
    const x = clamp(i, 0, Math.max(0, this.nPts - 1)) * this.spp, k = Math.floor(x);
    if (k >= this.len.length - 1) return this.length;
    return lerp(this.len[k]!, this.len[k + 1]!, x - k);
  }
  private find(s: number) {
    const L = this.len; let lo = 0, hi = L.length - 1;
    s = clamp(s, 0, this.length);
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (L[mid]! <= s) lo = mid; else hi = mid; }
    const seg = L[hi]! - L[lo]!;
    return { lo, hi, u: seg > 0 ? (s - L[lo]!) / seg : 0 };
  }
  at(s: number): [number, number] {
    const { lo, hi, u } = this.find(s);
    return [lerp(this.px[lo]!, this.px[hi]!, u), lerp(this.pz[lo]!, this.pz[hi]!, u)];
  }
  /** Heading (yaw, three.js convention: 0 looks down -z, +yaw turns left) at s, smoothed over a window. */
  heading(s: number, win = 0.6): number {
    const a = this.at(s - win * 0.5), b = this.at(s + win * 0.5);
    let dx = b[0] - a[0], dz = b[1] - a[1];
    if (Math.hypot(dx, dz) < 1e-6) { const c = this.at(Math.min(this.length, s + 0.05)), d = this.at(Math.max(0, s - 0.05)); dx = c[0] - d[0]; dz = c[1] - d[1]; }
    return Math.atan2(-dx, -dz);
  }
}
function mixp(a: [number, number], b: [number, number], wa: number, wb: number): [number, number] {
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb];
}

/** Unwrap angle b to be within ±π of a. */
export const near = (a: number, b: number) => b + TAU * Math.round((a - b) / TAU);

/**
 * Closed-form second-order lag of a signal: convolution with a damped-spring impulse response over the
 * last `span` seconds. Pure function of t (the signal is evaluated at past times, never accumulated).
 */
export function lagged(f: (t: number) => number, t: number, w: number, zeta: number, span = 0.8, n = 28): number {
  const wd = w * Math.sqrt(Math.max(1e-4, 1 - zeta * zeta));
  let s = 0, ws = 0;
  for (let i = 0; i < n; i++) {
    const tau = ((i + 0.5) / n) * span;
    const h = Math.exp(-zeta * w * tau) * Math.sin(wd * tau);
    s += h * f(t - tau); ws += h;
  }
  return ws !== 0 ? s / ws : f(t);
}
