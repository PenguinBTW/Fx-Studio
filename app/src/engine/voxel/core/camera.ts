// Camera key tracks (pure): velocity-continuous Hermite over time-keyed position / look / fov / roll (from losermc).
import type { V3 } from './math';

/** Smooth camera key track (Hermite, velocity-continuous), from losermc. */
export interface CamKey { t: number; p: V3; l: V3; fov: number; roll?: number }
export function camTrack(keys: CamKey[], t: number) {
  const n = keys.length;
  const ev = (get: (k: CamKey) => number) => {
    if (t <= keys[0]!.t) return get(keys[0]!);
    if (t >= keys[n - 1]!.t) return get(keys[n - 1]!);
    let i = 0; while (i < n - 2 && t > keys[i + 1]!.t) i++;
    const a = keys[i]!, b = keys[i + 1]!, h = b.t - a.t, u = (t - a.t) / h;
    const tan = (j: number) => { const p = keys[Math.max(0, j - 1)]!, q = keys[Math.min(n - 1, j + 1)]!; return (get(q) - get(p)) / Math.max(1e-6, q.t - p.t); };
    const m0 = (i === 0 ? 0 : tan(i)) * h, m1 = (i + 1 === n - 1 ? 0 : tan(i + 1)) * h;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * get(b) + (u3 - u2) * m1;
  };
  return { p: [ev((k) => k.p[0]), ev((k) => k.p[1]), ev((k) => k.p[2])] as V3, l: [ev((k) => k.l[0]), ev((k) => k.l[1]), ev((k) => k.l[2])] as V3, fov: ev((k) => k.fov), roll: ev((k) => k.roll ?? 0) };
}
