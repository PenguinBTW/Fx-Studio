// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEK (from LULL) sound library: deterministic synthesis voices (no samples, no Math.random) and a small mixer
// (stereo buses, per-zone algorithmic reverb, K-weighted loudness, lookahead limiter). Used by sound.ts.
import { SR, SVF, Noise } from '../sfx/synth';
import { mulberry32 } from '../../src/engine/util';

export { SR };
export type Rng = () => number;
export const rngOf = (seed: number): Rng => mulberry32(Math.floor(seed * 7919) ^ 0x5bd1e995);
export const N = (s: number) => Math.max(1, Math.round(s * SR));
export const db = (d: number) => Math.pow(10, d / 20);
export const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const TAU = Math.PI * 2;

export class Bus {
  l: Float32Array; r: Float32Array;
  constructor(public len: number) { this.l = new Float32Array(len); this.r = new Float32Array(len); }
  /** Add a mono signal at time t (s) with gain (linear) and pan (−1..1, equal power). */
  put(sig: Float32Array, t: number, gain = 1, pan = 0) {
    const i0 = Math.round(t * SR), a = (Math.max(-1, Math.min(1, pan)) + 1) * Math.PI / 4;
    const gl = Math.cos(a) * gain, gr = Math.sin(a) * gain;
    for (let i = 0; i < sig.length; i++) { const k = i0 + i; if (k < 0 || k >= this.len) continue; this.l[k] += sig[i]! * gl; this.r[k] += sig[i]! * gr; }
  }
  /** Add a stereo pair (already panned). */
  put2(l: Float32Array, r: Float32Array, t: number, gain = 1) {
    const i0 = Math.round(t * SR);
    for (let i = 0; i < l.length; i++) { const k = i0 + i; if (k < 0 || k >= this.len) continue; this.l[k] += l[i]! * gain; this.r[k] += r[i]! * gain; }
  }
}

/** Mono buffer from a per-sample function of local time. */
export function gen(dur: number, f: (t: number, i: number) => number): Float32Array {
  const n = N(dur), o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = f(i / SR, i);
  return o;
}
/** Filtered noise with a time-varying cutoff and envelope. */
export function fnoise(rng: Rng, dur: number, fc: (t: number) => number, q: number, mode: 'lp' | 'bp' | 'hp', env: (t: number) => number, color: 'white' | 'pink' | 'brown' = 'white') {
  const nz = new Noise(rng, color), f = new SVF();
  return gen(dur, (t) => f.process(nz.next(), fc(t), q, mode) * env(t));
}
export const expEnv = (a: number, d: number) => (t: number) => (t < a ? t / a : Math.exp(-(t - a) / d));
/** Pitched thump: sine sweeping f0→f1 with an exponential decay, plus a short click. */
export function thud(rng: Rng, f0: number, f1: number, decay: number, click = 0.3) {
  let ph = 0; const dur = decay * 6;
  const c = fnoise(rng, 0.02, () => 2500, 0.7, 'lp', expEnv(0.0005, 0.004));
  return gen(dur, (t, i) => { const f = f1 + (f0 - f1) * Math.exp(-t / (decay * 0.5)); ph += f / SR; return Math.sin(TAU * ph) * Math.exp(-t / decay) * Math.min(1, t / 0.002) + (i < c.length ? c[i]! * click : 0); });
}
/** Inharmonic struck tone (music box tine, bell, glass). */
export function struck(f: number, partials: [number, number, number][], dur: number, rng: Rng, clickAmt = 0.15) {
  const ph = partials.map(() => rng());
  const c = fnoise(rng, 0.01, () => 5000, 0.8, 'hp', expEnv(0.0003, 0.002));
  return gen(dur, (t, i) => {
    let s = 0;
    for (let k = 0; k < partials.length; k++) { const [r, a, d] = partials[k]!; s += a * Math.sin(TAU * (f * r * t + ph[k]!)) * Math.exp(-t / d); }
    return s * Math.min(1, t / 0.0015) + (i < c.length ? c[i]! * clickAmt : 0);
  });
}
/** Struck object with the physics of one: a short noise burst rings a few damped 2-pole modes, each detuned per hit,
 *  so wood, plastic and wire knock rather than beep. Same arguments as struck(). */
export function knock(f: number, partials: [number, number, number][], dur: number, rng: Rng, clickAmt = 0.15) {
  const n = N(dur), o = new Float32Array(n), ex = fnoise(rng, 0.004 + 0.003 * rng(), () => 3000 + 3000 * rng(), 0.6, 'lp', expEnv(0.0004, 0.0012), 'pink');
  for (const [r, a, d] of partials) {
    const fr = f * r * (1 + 0.06 * (rng() - 0.5)), w = TAU * Math.min(fr, SR * 0.45) / SR, dd = Math.min(d, 0.06) * (0.7 + 0.6 * rng()), R = Math.exp(-1 / (dd * SR)), c1 = 2 * R * Math.cos(w), c2 = -R * R, g = a * (1 - R) * 4;
    let y1 = 0, y2 = 0;
    for (let i = 0; i < n; i++) { const x = i < ex.length ? ex[i]! : 0, y = c1 * y1 + c2 * y2 + x; y2 = y1; y1 = y; o[i] += y * g; }
  }
  const c = fnoise(rng, 0.006, () => 3500, 0.7, 'lp', expEnv(0.0004, 0.0015), 'pink');
  for (let i = 0; i < c.length && i < n; i++) o[i] += c[i]! * clickAmt * 0.5;
  return o;
}
export const MUSICBOX: [number, number, number][] = [[1, 1, 1.6], [2.01, 0.18, 0.7], [5.43, 0.26, 0.32], [8.93, 0.1, 0.16], [13.3, 0.05, 0.08]];
export const CHIME: [number, number, number][] = [[1, 1, 2.6], [2.76, 0.45, 1.2], [5.4, 0.25, 0.6], [8.93, 0.12, 0.3]];

/** Closed-mouth hum (formant-synthesised "mmm"): glottal pulse, nasal murmur resonances, breath, vibrato. */
export function hum(notes: { t: number; d: number; m: number }[], total: number, rng: Rng, opts: { vib?: number; breath?: number; bright?: number } = {}) {
  const vib = opts.vib ?? 0.25, breath = opts.breath ?? 0.06, bright = opts.bright ?? 0.6;
  const f1 = new SVF(), f2 = new SVF(), f3 = new SVF(), lp = new SVF(), nz = new Noise(rng, 'pink');
  let ph = 0, fcur = mtof(notes[0]?.m ?? 62);
  return gen(total, (t) => {
    let idx = -1; for (let k = 0; k < notes.length; k++) if (t >= notes[k]!.t) idx = k;
    const nt = idx >= 0 ? notes[idx]! : null;
    const on = nt && t < nt.t + nt.d ? 1 : 0;
    const target = mtof(nt ? nt.m : 62);
    fcur += (target - fcur) * (1 - Math.exp(-1 / (SR * 0.05)));          // 50 ms portamento
    const age = nt ? t - nt.t : 0;
    const v = 1 + (vib / 12) * Math.log(2) * Math.sin(TAU * 5.2 * t) * Math.min(1, Math.max(0, age - 0.25) / 0.4);
    const jit = 1 + 0.004 * Math.sin(TAU * 13.7 * t + Math.sin(t * 3.1));
    ph += (fcur * v * jit) / SR; ph -= Math.floor(ph);
    const glot = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, ph / 0.6))), 2) - (ph > 0.6 ? 0.25 : 0); // LF-like pulse
    const env = nt ? Math.min(1, age / 0.08) * (on ? 1 : Math.exp(-(t - nt.t - nt.d) / 0.09)) : 0;
    const src = glot * env + nz.next() * breath * (0.4 + env);
    const m1 = f1.process(src, 260, 4, 'bp'), m2 = f2.process(src, 1050, 6, 'bp') * 0.18 * bright, m3 = f3.process(src, 2400, 8, 'bp') * 0.05 * bright;
    return lp.process(m1 * 1.4 + m2 + m3 + src * 0.08, 3200, 0.7, 'lp');
  });
}

/** The lullaby (original, D Dorian, 6/8): [eighth-note start, length in eighths, midi]. 48 eighths = 8 bars. */
export const LULLABY: [number, number, number][] = [
  [0, 2, 69], [2, 1, 65], [3, 2, 69], [5, 1, 74], [6, 2, 72], [8, 1, 69], [9, 3, 67],
  [12, 2, 65], [14, 1, 67], [15, 2, 69], [17, 1, 71], [18, 6, 69],
  [24, 2, 69], [26, 1, 65], [27, 2, 69], [29, 1, 74], [30, 2, 76], [32, 1, 74], [33, 3, 72],
  [36, 2, 71], [38, 1, 69], [39, 2, 67], [41, 1, 64], [42, 6, 62],
];
export const LULL_BASS: [number, number][] = [[0, 50], [6, 48], [12, 53], [15, 55], [18, 45], [24, 50], [30, 48], [36, 43], [42, 50]];

/** Freeverb-style stereo reverb (8 damped combs + 4 allpasses per channel), O(n). */
export function freeverb(inL: Float32Array, inR: Float32Array, room: number, damp: number, wet: number) {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => Math.round(d * SR / 44100));
  const aps = [556, 441, 341, 225].map((d) => Math.round(d * SR / 44100));
  const outL = new Float32Array(inL.length), outR = new Float32Array(inR.length);
  for (const [inp, out, spread] of [[inL, outL, 0], [inR, outR, 23]] as [Float32Array, Float32Array, number][]) {
    const cb = combs.map((d) => ({ buf: new Float32Array(d + spread), i: 0, f: 0 })), ab = aps.map((d) => ({ buf: new Float32Array(d + spread), i: 0 }));
    for (let n = 0; n < inp.length; n++) {
      const x = inp[n]! * 0.015; let y = 0;
      for (const c of cb) { const o = c.buf[c.i]!; c.f = o * (1 - damp) + c.f * damp; c.buf[c.i] = x + c.f * room; c.i = (c.i + 1) % c.buf.length; y += o; }
      for (const a of ab) { const b = a.buf[a.i]!; const o = -y + b; a.buf[a.i] = y + b * 0.5; a.i = (a.i + 1) % a.buf.length; y = o; }
      out[n] = y * wet;
    }
  }
  return [outL, outR] as const;
}

/** K-weighted integrated loudness (BS.1770-style gating) of a stereo pair, in LUFS. */
export function lufs(l: Float32Array, r: Float32Array): number {
  const kw = (x: Float32Array) => {
    // stage 1: high shelf (+4 dB @ ~1.5 kHz), stage 2: high-pass (~38 Hz); 48 kHz coefficients
    const b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], a1 = [-1.69065929318241, 0.73248077421585];
    const b2 = [1, -2, 1], a2 = [-1.99004745483398, 0.99007225036621];
    const o = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, v1 = 0, v2 = 0;
    for (let i = 0; i < x.length; i++) {
      const xi = x[i]!; const y = b1[0]! * xi + b1[1]! * x1 + b1[2]! * x2 - a1[0]! * y1 - a1[1]! * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y;
      const v = b2[0]! * y + b2[1]! * u1 + b2[2]! * u2 - a2[0]! * v1 - a2[1]! * v2; u2 = u1; u1 = y; v2 = v1; v1 = v; o[i] = v;
    }
    return o;
  };
  const L = kw(l), R = kw(r), blk = N(0.4), hop = N(0.1), zs: number[] = [];
  for (let s = 0; s + blk <= L.length; s += hop) { let e = 0; for (let i = s; i < s + blk; i++) e += L[i]! * L[i]! + R[i]! * R[i]!; zs.push(e / blk); }
  const ld = (z: number) => -0.691 + 10 * Math.log10(z + 1e-12);
  const abs = zs.filter((z) => ld(z) > -70); const m1 = abs.reduce((a, b) => a + b, 0) / Math.max(1, abs.length);
  const rel = abs.filter((z) => ld(z) > ld(m1) - 10); const m2 = rel.reduce((a, b) => a + b, 0) / Math.max(1, rel.length);
  return ld(m2);
}

/** Lookahead peak limiter (in place). */
export function limit(l: Float32Array, r: Float32Array, ceilingDb = -1.8, lookMs = 2, relMs = 90) {
  const c = db(ceilingDb), la = N(lookMs / 1000), n = l.length, g = new Float32Array(n);
  const need = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = Math.max(Math.abs(l[i]!), Math.abs(r[i]!)); need[i] = p > c ? c / p : 1; }
  // min over the lookahead window, then smooth release
  let cur = 1; const rel = 1 - Math.exp(-1 / N(relMs / 1000));
  for (let i = 0; i < n; i++) {
    let m = 1; for (let k = i; k < Math.min(n, i + la); k++) if (need[k]! < m) m = need[k]!;
    cur = m < cur ? m : cur + (m - cur) * rel; g[i] = cur;
  }
  for (let i = 0; i < n; i++) { l[i]! *= 1; l[i] = l[i]! * g[i]!; r[i] = r[i]! * g[i]!; }
}
