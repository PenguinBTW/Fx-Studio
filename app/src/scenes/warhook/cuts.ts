// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// warhook seams: every shot change is a camera move that carries momentum across the cut (fx-transitions rule 1):
//   whip   - the outgoing camera accelerates into a pan, the incoming one decelerates out of the same pan (shutter blur hides the swap)
//   crash  - the outgoing camera crash-zooms into the next subject, the incoming shot lands out of a wider lens
//   bridge - one continuous camera move from the outgoing framing to the incoming one (nearby shots, the fight oner)
//   cut    - kept only for story hits and comedy beats (WAR, Except old Bram, everybody froze, BOOM, the hills, the flip, the impact, the flash)
// Keyed by the INCOMING shot id. Pure.
import type { Shot } from '../../engine/voxel/render/stage';
import type { V3 } from '../../engine/voxel/core/math';

export type CutKind = 'cut' | 'whip' | 'crash' | 'bridge';
export interface Cut { kind: CutKind; dur: number; dir?: 1 | -1; axis?: 'yaw' | 'pitch' }
const W = (dir: 1 | -1, dur = 0.2, axis: 'yaw' | 'pitch' = 'yaw'): Cut => ({ kind: 'whip', dur, dir, axis });
const C = (dur = 0.26): Cut => ({ kind: 'crash', dur });
const B = (dur = 0.36): Cut => ({ kind: 'bridge', dur });
const X: Cut = { kind: 'cut', dur: 0 };
export const CUTS: Record<string, Cut> = {
  B: W(1, 0.18), C: X, D: W(-1, 0.2, 'pitch'), E: W(1, 0.22, 'pitch'), F: C(0.3), G: C(0.24), H1: X, H2: W(1, 0.18), I: X, J: X, K: W(-1, 0.24, 'pitch'),
  L: X, M: C(0.28), N: B(0.3), O: X, P: X, Q: C(0.3), R: W(1, 0.2, 'pitch'), S: X, T: X, U: X, V: X, W: X, X: B(0.4), Y: C(0.28), Z: X,
  Z2: X, AA1: B(0.4), AA2: C(0.16), AA3: W(1, 0.14), AA4: W(-1, 0.16), AB: B(0.34), AB2: B(0.34), C1: X, C2: W(1, 0.18), D1: X, D2: W(1, 0.16), D3a: X, D3b: X, D4: X, D5: W(-1, 0.16), D6: X, D7: C(0.18), C3: X, C4: X, AC: X, AD: W(1), AE: W(-1),
};

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** rotate the look vector of a shot around world-up (yaw) or its own horizontal axis (pitch) */
function turn(s: Shot, ang: number, axis: 'yaw' | 'pitch'): Shot {
  const d = sub(s.l, s.p), L = len(d);
  if (axis === 'yaw') { const c = Math.cos(ang), n = Math.sin(ang); return { ...s, l: add(s.p, [d[0] * c + d[2] * n, d[1], -d[0] * n + d[2] * c]) }; }
  const h = Math.hypot(d[0], d[2]), el = Math.atan2(d[1], h) + ang, f: V3 = [d[0] / h, 0, d[2] / h];
  return { ...s, l: add(s.p, mul([f[0] * Math.cos(el), Math.sin(el), f[2] * Math.cos(el)], L)) };
}
const smoother = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
/** blend two shots across a seam; k in [0,1] over the transition window (0.5 = the cut frame) */
export function seam(cut: Cut, A: Shot, Bs: Shot, k: number): Shot {
  if (cut.kind === 'whip') {
    const amp = 1.25, dir = cut.dir ?? 1, ax = cut.axis ?? 'yaw';
    if (k < 0.5) { const q = k / 0.5; return { ...turn(A, dir * amp * q * q * q, ax), roll: (A.roll ?? 0) + dir * 0.06 * q * q, aperture: 0 }; }
    const q = (k - 0.5) / 0.5, r = 1 - q; return { ...turn(Bs, -dir * amp * r * r * r, ax), roll: (Bs.roll ?? 0) - dir * 0.06 * r * r, aperture: 0 };
  }
  if (cut.kind === 'crash') {
    if (k < 0.5) { const q = k / 0.5, aim = Math.min(1, q / 0.55), e = q * q; const am = aim * aim * (3 - 2 * aim), lift = Math.sin(Math.PI * Math.min(1, q * 1.2)) * 2.5 * am; const p = lerp3(A.p, Bs.l, 0.42 * e); return { ...A, p: [p[0], p[1] + lift, p[2]], l: lerp3(A.l, Bs.l, am), fov: A.fov * (1 - 0.75 * e), aperture: 0 }; }
    const q = (k - 0.5) / 0.5, r = 1 - q; return { ...Bs, fov: Bs.fov * (1 + 0.55 * r * r * r), aperture: 0 };
  }
  // bridge: one continuous move (position + look point + lens), eased so the velocity peaks on the cut
  const e = smoother(k);
  return { ...Bs, p: lerp3(A.p, Bs.p, e), l: lerp3(A.l, Bs.l, e), fov: A.fov + (Bs.fov - A.fov) * e, roll: (A.roll ?? 0) + ((Bs.roll ?? 0) - (A.roll ?? 0)) * e, aperture: (A.aperture ?? 0) * (1 - e) + (Bs.aperture ?? 0) * e, focus: Bs.focus, shadowAt: e < 0.5 ? A.shadowAt : Bs.shadowAt, shadowExt: Math.max(A.shadowExt ?? 60, Bs.shadowExt ?? 60), post: e < 0.5 ? A.post : Bs.post };
}
/** numeric blend of two looks (sun cheat, sky, light, grade) so a bridge never pops the lighting */
export function blendLook<T extends Record<string, any>>(a: T, b: T, k: number): T {
  if (a === b) return a;
  const out: any = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[key], y = b[key];
    if (typeof x === 'number' && typeof y === 'number') out[key] = x + (y - x) * k;
    else if (Array.isArray(x) && Array.isArray(y) && x.length === y.length && typeof x[0] === 'number') out[key] = x.map((v: number, i: number) => v + (y[i] - v) * k);
    else if (x && y && typeof x === 'object' && typeof y === 'object' && !Array.isArray(x)) out[key] = blendLook(x, y, k);
    else out[key] = k < 0.5 ? x : y;
  }
  return out;
}

// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
