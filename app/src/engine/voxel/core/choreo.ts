// Block choreography (pure, deterministic f(t)).
// FLIGHTS are the one model for moving blocks: a block leaves p0 at t0 (pose q0), travels by a path program, arrives
// at p1 at t1 (pose q1) and stays until t2 (Infinity = stays forever, e.g. rubble; t2 = t1 hands off to a chunk mesh
// whose block appears exactly at t1). The GPU (render/flights.ts) evaluates the same closed form as flightPose().
// Also: ordering helpers (distance / axis / height / flood / beat quantise), time remaps, block matching (morphs),
// fracture into rigid pieces, rigid topple tracks with an impact solver, and the rubble-pile solver.
import { type V3, type Q4, type Pose, QI, qAxis, qMul, qSlerp, qRot, add, sub, scale, len, norm, dot, clamp, easeInOutCubic, easeOutCubic, easeOutBack, easeElastic, smooth, rng, poseApply } from './math';
import { Grid } from './grid';

export const PATH = { Ease: 0, Arc: 1, Ballistic: 2, Pop: 3, Drop: 4, Vortex: 5, Rattle: 6 } as const;
export type PathKind = (typeof PATH)[keyof typeof PATH];
export const GRAVITY = 30;
export const RATTLE = 0.4;

export interface Flight {
  /** block id + state (tiles come from the block def) */
  id: number; state?: number;
  p0: V3; p1: V3; q0?: Q4; q1?: Q4;
  t0: number; t1: number; t2: number;
  path: PathKind;
  /** Arc: lift (fraction of distance) / Ballistic: unused / Drop: unused */
  lift?: number;
  /** tumble / spin radians */
  spin?: number;
  /** start scale (Arc / Ease / Drop) */
  s0?: number;
  /** emissive glow while flying */
  glow?: number;
  /** random unit axis (spin + arc side) and arc side amount; Vortex: [cx, cz, turns, 0] */
  ax?: [number, number, number, number];
  /** light at the destination (0..15) */
  sky?: number; blk?: number;
  /** block size (toy letters) */
  size?: number;
}

/** Deterministic per-flight random axis from an integer seed. */
export function randAxis(seed: number, side = 0.28): [number, number, number, number] {
  const r = rng(seed * 9781 + 17); const v = norm([r() - 0.5, r() - 0.5, r() - 0.5]);
  return [v[0], v[1], v[2], (r() - 0.5) * 2 * side];
}

/** Closed-form pose of a flight at time t (mirrors the vertex shader exactly). */
export function flightPose(f: Flight, t: number): { visible: boolean; p: V3; q: Q4; s: number; glow: number } {
  if (t < f.t0 || t >= f.t2) return { visible: false, p: f.p1, q: f.q1 ?? QI(), s: 0, glow: 0 };
  const q0 = f.q0 ?? QI(), q1 = f.q1 ?? QI(), ax = f.ax ?? [0, 1, 0, 0];
  const axis: V3 = [ax[0], ax[1], ax[2]];
  const T = Math.max(1e-4, f.t1 - f.t0), u = clamp((t - f.t0) / T), s0 = f.s0 ?? 1, spin = f.spin ?? 0, glowK = f.glow ?? 0;
  let p: V3 = f.p1, q: Q4 = q1, s = 1, glow = 0;
  if (u < 1) {
    glow = glowK * (1 - smooth(0.7, 1, u));
    switch (f.path) {
      case PATH.Ease: { const e = easeInOutCubic(u); p = add(f.p0, scale(sub(f.p1, f.p0), e)); s = s0 + (1 - s0) * e; q = qMul(qAxis(axis, (1 - e) * spin), qSlerp(q0, q1, e)); break; }
      case PATH.Arc: case PATH.Rattle: {
        let v = u;
        if (f.path === PATH.Rattle) {
          const rt = Math.min(RATTLE, T * 0.5), tr = t - f.t0;
          if (tr < rt) { const k = tr / rt, j = 0.07 * k; p = add(f.p0, [Math.sin(tr * 71 + ax[0] * 9) * j, Math.abs(Math.sin(tr * 53 + ax[1] * 7)) * j * 1.5, Math.sin(tr * 67 + ax[2] * 11) * j]); q = q0; s = 1; glow = glowK * k * 0.5; break; }
          v = clamp((tr - rt) / (T - rt));
        }
        const e = easeOutCubic(v), L = len(sub(f.p1, f.p0));
        const mid = add(scale(add(f.p0, f.p1), 0.5), add([0, L * (f.lift ?? 0.3), 0], scale(axis, L * ax[3])));
        const a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, c = e * e;
        p = [f.p0[0] * a + mid[0] * b + f.p1[0] * c, f.p0[1] * a + mid[1] * b + f.p1[1] * c, f.p0[2] * a + mid[2] * b + f.p1[2] * c];
        s = s0 + (1 - s0) * e; q = qMul(qAxis(axis, (1 - e) * spin), qSlerp(q0, q1, e)); break;
      }
      case PATH.Ballistic: {
        const tau = u * T, vy = (f.p1[1] - f.p0[1] + 0.5 * GRAVITY * T * T) / T;
        p = [f.p0[0] + (f.p1[0] - f.p0[0]) * u, f.p0[1] + vy * tau - 0.5 * GRAVITY * tau * tau, f.p0[2] + (f.p1[2] - f.p0[2]) * u];
        q = qMul(qAxis(axis, spin * u * (1 - u) * 4), qSlerp(q0, q1, u)); s = 1; break;
      }
      case PATH.Pop: { p = f.p1; s = easeElastic(u); q = q1; break; }
      case PATH.Drop: { const e = easeOutBack(u); p = add(f.p1, scale(sub(f.p0, f.p1), 1 - e)); s = 0.35 + 0.65 * smooth(0, 0.3, u); q = qMul(qAxis(axis, (1 - u) * (1 - u) * spin), q1); break; }
      case PATH.Vortex: {
        const cx = ax[0], cz = ax[1], turns = ax[2], e = easeInOutCubic(u);
        const r0 = Math.hypot(f.p0[0] - cx, f.p0[2] - cz), r1 = Math.hypot(f.p1[0] - cx, f.p1[2] - cz);
        const a0 = Math.atan2(f.p0[2] - cz, f.p0[0] - cx), a1 = Math.atan2(f.p1[2] - cz, f.p1[0] - cx);
        const r = r0 + (r1 - r0) * e, ang = a0 + (a1 - a0 + turns * Math.PI * 2) * e;
        p = [cx + Math.cos(ang) * r, f.p0[1] + (f.p1[1] - f.p0[1]) * e, cz + Math.sin(ang) * r];
        s = s0 + (1 - s0) * e; q = qMul(qAxis([0, 1, 0], (1 - e) * spin), q1); break;
      }
    }
  } else if (f.path === PATH.Ballistic) {
    const k = clamp((t - f.t1) / 0.22); p = [f.p1[0], f.p1[1] + Math.sin(k * Math.PI) * 0.12 * (1 - k), f.p1[2]];
  }
  return { visible: true, p, q, s: s * (f.size ?? 1), glow };
}

// ---------------------------------------------------------------- block lists & ordering
export interface Cell { x: number; y: number; z: number; id: number; st: number }
export function cellsOf(g: Grid, filter?: (x: number, y: number, z: number, id: number) => boolean): Cell[] {
  const out: Cell[] = []; g.each((x, y, z, id, st) => { if (!filter || filter(x, y, z, id)) out.push({ x, y, z, id, st }); }); return out;
}
const hj = (c: Cell, s = 0) => ((((c.x * 73856093) ^ (c.y * 19349663) ^ (c.z * 83492791) ^ (s * 2654435761)) >>> 0) % 100000) / 100000;
export const order = {
  /** t = at + |p - o| / speed + jitter */
  distance: (cells: Cell[], o: V3, at: number, speed: number, jitter = 0.1) => cells.map((c) => at + Math.hypot(c.x + 0.5 - o[0], c.y + 0.5 - o[1], c.z + 0.5 - o[2]) / speed + hj(c) * jitter),
  /** scan plane along an axis */
  axis: (cells: Cell[], o: V3, axis: V3, at: number, speed: number, jitter = 0.05) => { const a = norm(axis); return cells.map((c) => at + Math.max(0, dot([c.x + 0.5 - o[0], c.y + 0.5 - o[1], c.z + 0.5 - o[2]], a)) / speed + hj(c) * jitter); },
  /** floor by floor (y - y0) / rate */
  height: (cells: Cell[], y0: number, at: number, rate: number, jitter = 0.05) => cells.map((c) => at + (c.y - y0) / rate + hj(c) * jitter),
  random: (cells: Cell[], at: number, over: number, seed = 1) => cells.map((c) => at + hj(c, seed) * over),
  /** BFS steps from seed cells through the set's own connectivity ("grows along itself") */
  flood: (cells: Cell[], seeds: V3[], at: number, stepsPerSec: number, jitter = 0.05) => {
    const key = (x: number, y: number, z: number) => `${x},${y},${z}`, idx = new Map<string, number>(); cells.forEach((c, i) => idx.set(key(c.x, c.y, c.z), i));
    const d = new Int32Array(cells.length).fill(-1), q: number[] = [];
    for (const s of seeds) { const i = idx.get(key(Math.floor(s[0]), Math.floor(s[1]), Math.floor(s[2]))); if (i !== undefined && d[i] < 0) { d[i] = 0; q.push(i); } }
    if (!q.length && cells.length) { d[0] = 0; q.push(0); }
    for (let h = 0; h < q.length; h++) { const c = cells[q[h]!]!; for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const j = idx.get(key(c.x + dx!, c.y + dy!, c.z + dz!)); if (j !== undefined && d[j]! < 0) { d[j] = d[q[h]!]! + 1; q.push(j); } } }
    const mx = Math.max(0, ...Array.from(d));
    return cells.map((c, i) => at + (d[i]! < 0 ? mx + 1 : d[i]!) / stepsPerSec + hj(c) * jitter);
  },
};
/** Snap times to the nearest grid time at or after them (beat-locked builds: "a block per note"). */
export function quantize(times: number[], grid: number[], mode: 'next' | 'nearest' = 'next') {
  const g = [...grid].sort((a, b) => a - b);
  return times.map((t) => {
    let lo = 0, hi = g.length - 1; if (!g.length) return t;
    while (lo < hi) { const m = (lo + hi) >> 1; if (g[m]! < t) lo = m + 1; else hi = m; }
    if (mode === 'next') return g[lo]! >= t ? g[lo]! : t;
    const a = g[Math.max(0, lo - 1)]!, b = g[lo]!; return Math.abs(a - t) < Math.abs(b - t) ? a : b;
  });
}

// ---------------------------------------------------------------- time remap (slow motion)
export interface RateSeg { t0: number; t1: number; rate: number }
/** World time as the integral of a piecewise-constant rate (1 outside segments). Pure, monotonic. */
export function timeRemap(segs: RateSeg[]) {
  const s = [...segs].sort((a, b) => a.t0 - b.t0);
  return (t: number) => { let w = t; for (const g of s) { if (t <= g.t0) break; const e = Math.min(t, g.t1); w -= (e - g.t0) * (1 - g.rate); } return w; };
}

// ---------------------------------------------------------------- matching (morphs)
/** Pair source and destination cells for a morph: sort both by a shared key and zip (extra sources are dropped). */
export function matchCells<A extends { x: number; y: number; z: number }, Bc extends { x: number; y: number; z: number }>(from: A[], to: Bc[], key: (p: { x: number; y: number; z: number }) => number): [A, Bc][] {
  const a = [...from].sort((p, q) => key(p) - key(q)), b = [...to].sort((p, q) => key(p) - key(q));
  const out: [A, Bc][] = [];
  if (!a.length) return out;
  for (let i = 0; i < b.length; i++) out.push([a[Math.min(a.length - 1, Math.floor((i * a.length) / b.length))]!, b[i]!]);
  return out;
}

// ---------------------------------------------------------------- fracture + rigid tracks
/** Split a grid into pieces by nearest seed (anisotropic metric `w` stretches cells). Returns piece grids (same coords). */
export function fracture(g: Grid, seeds: V3[], w: V3 = [1, 1, 1]): Grid[] {
  const pieces = seeds.map(() => new Grid());
  g.each((x, y, z, id, st) => {
    let best = 0, bd = 1e18;
    for (let i = 0; i < seeds.length; i++) { const s = seeds[i]!, dx = (x - s[0]) * w[0], dy = (y - s[1]) * w[1], dz = (z - s[2]) * w[2], d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = i; } }
    pieces[best]!.set(x, y, z, id, st);
  });
  return pieces;
}
export interface Topple {
  /** release time */ t0: number;
  /** hinge point + axis (world) */ pivot: V3; axis: V3;
  /** angular acceleration (rad/s^2), optional initial angular speed */ alpha: number; omega0?: number;
  /** free-fall start delay after release (s) and horizontal drift velocity */ dropDelay?: number; drift?: V3;
  /** freeze at this time (impact) */ tStop?: number;
}
/** Rigid pose of a toppling piece at time t: rotation about the hinge, then free fall once it slips off. */
export function topplePose(tp: Topple, t: number): Pose {
  const tt = Math.min(t, tp.tStop ?? 1e9), tau = Math.max(0, tt - tp.t0);
  const ang = (tp.omega0 ?? 0) * tau + 0.5 * tp.alpha * tau * tau;
  const q = qAxis(tp.axis, ang);
  // rotate about pivot: p' = pivot + R (p - pivot)  =>  translation = pivot - R pivot
  const rp = qRot(q, tp.pivot);
  const fall = Math.max(0, tau - (tp.dropDelay ?? 0.4));
  const d = tp.drift ?? [0, 0, 0];
  return { p: [tp.pivot[0] - rp[0] + d[0] * tau, tp.pivot[1] - rp[1] - 0.5 * GRAVITY * 0.55 * fall * fall, tp.pivot[2] - rp[2] + d[2] * tau], q, s: 1 };
}
/** First time (>= t0) a piece's sample points reach the ground under them (ground(x,z) = surface y). */
export function solveImpact(tp: Topple, pts: V3[], ground: (x: number, z: number) => number, tMax = 12, dt = 1 / 120): number {
  for (let t = tp.t0; t < tp.t0 + tMax; t += dt) {
    const P = topplePose(tp, t);
    for (const p of pts) { const w = poseApply(P, p); if (w[1] <= ground(w[0], w[2]) + 0.5) return t; }
  }
  return tp.t0 + tMax;
}
/** Sample points of a grid (bounding corners + a strided subset) for impact tests. */
export function samplePoints(g: Grid, stride = 37): V3[] {
  const pts: V3[] = []; let i = 0;
  g.each((x, y, z) => { if (i++ % stride === 0) pts.push([x + 0.5, y + 0.5, z + 0.5]); });
  const { min, max } = g.bounds();
  for (const x of [min[0], max[0] + 1]) for (const y of [min[1], max[1] + 1]) for (const z of [min[2], max[2] + 1]) pts.push([x, y, z]);
  return pts;
}

// ---------------------------------------------------------------- rubble pile
export interface Debris { id: number; state?: number; p: V3; q: Q4; t: number }
export interface PileOpts {
  /** target mound height over ground at (x,z) (0 = no rubble here). Shape the pile (e.g. a heart). */
  capacity: (x: number, z: number) => number;
  ground: (x: number, z: number) => number;
  /** where a debris piece would naturally land before the pile shapes it */
  natural?: (d: Debris) => [number, number];
  /** spiral search radius limit */
  radius?: number;
  seed?: number;
  tilt?: number;
}
/**
 * Deterministic pile solver: debris (sorted by release time) land in the nearest column with spare capacity around
 * their natural landing spot, lowest layers first, so tens of thousands of blocks settle into a designed heap.
 * Returns ballistic flights (t2 = Infinity) from each debris pose to its resting cell.
 */
export function rubbleFlights(debris: Debris[], o: PileOpts): Flight[] {
  const R = o.radius ?? 48, r = rng(o.seed ?? 7);
  const offs: [number, number, number][] = [];
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) { const d = dx * dx + dz * dz; if (d <= R * R) offs.push([dx, dz, d]); }
  offs.sort((a, b) => a[2] - b[2]);
  const fill = new Map<number, number>(), key = (x: number, z: number) => (x + 32768) * 65536 + (z + 32768);
  const capCache = new Map<number, number>();
  const cap = (x: number, z: number) => { const k = key(x, z); let c = capCache.get(k); if (c === undefined) { c = Math.max(0, Math.floor(o.capacity(x + 0.5, z + 0.5))); capCache.set(k, c); } return c; };
  const order = debris.map((d, i) => i).sort((a, b) => debris[a]!.t - debris[b]!.t);
  const out: Flight[] = new Array(debris.length);
  const tilt = o.tilt ?? 0.25;
  for (const i of order) {
    const d = debris[i]!, nat = o.natural ? o.natural(d) : [d.p[0], d.p[2]] as [number, number];
    const nx = Math.floor(nat[0]), nz = Math.floor(nat[1]);
    let bx = nx, bz = nz, bestScore = 1e18;
    for (const [dx, dz, dd] of offs) {
      if (dd > bestScore) break;
      const x = nx + dx, z = nz + dz, c = cap(x, z); if (!c) continue;
      const f = fill.get(key(x, z)) ?? 0; if (f >= c) continue;
      const score = dd + f * f * 2.5;
      if (score < bestScore) { bestScore = score; bx = x; bz = z; }
    }
    const f = fill.get(key(bx, bz)) ?? 0; fill.set(key(bx, bz), f + 1);
    const gy = Math.floor(o.ground(bx + 0.5, bz + 0.5));
    const p1: V3 = [bx + 0.5 + (r() - 0.5) * 0.3, gy + f + 0.5, bz + 0.5 + (r() - 0.5) * 0.3];
    const yaw = Math.floor(r() * 4) * Math.PI / 2;
    const q1 = qMul(qAxis(norm([r() - 0.5, 0, r() - 0.5]), (r() - 0.5) * 2 * tilt), qAxis([0, 1, 0], yaw));
    const fallH = Math.max(0.5, d.p[1] - p1[1]), T = clamp(Math.sqrt((2 * fallH) / GRAVITY) * 1.15, 0.35, 4);
    out[i] = { id: d.id, state: d.state, p0: d.p, q0: d.q, p1, q1, t0: d.t, t1: d.t + T, t2: Infinity, path: PATH.Ballistic, spin: (r() - 0.5) * 9, ax: randAxis(i + 3), glow: 0 };
  }
  return out;
}
/** Heart outline mask in the xz plane: 1 inside (centre c, radius r, pointing toward +z), smooth mound height. */
export function heartMound(c: [number, number], r: number, h: number, rotation = 0) {
  return (x: number, z: number) => {
    const ca = Math.cos(rotation), sa = Math.sin(rotation);
    let u = ((x - c[0]) * ca - (z - c[1]) * sa) / r, v = ((x - c[0]) * sa + (z - c[1]) * ca) / r;
    v = -v; // tip toward +z
    const a = u * u + v * v - 1, f = a * a * a - u * u * v * v * v; // classic implicit heart
    if (f > 0) return 0;
    const depth = Math.min(1, -f * 4);
    return Math.max(1, Math.round(h * Math.sqrt(depth)));
  };
}
export { poseApply };
