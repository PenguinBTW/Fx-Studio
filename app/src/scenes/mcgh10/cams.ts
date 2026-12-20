// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// mcgh10 camera (PURE): one continuous performance. Segment A: macro on the needle drop -> up the tone arm to the corkboard -> push
// into the polaroid (crossing exactly at CROSS, where the room camera maps through the window onto the coast) -> continue in the
// coast with the same velocity, swoop down over the road toward the oncoming convertible -> 3/4 front medium on the couple.
import type { V3 } from '../../engine/voxel/core/math';
import { smooth, lerp, clamp } from '../../engine/voxel/core/math';
import { keyed } from '../mcgoldenhour/timeline';
import { RECORD } from './sets/bedroom';
import { PHOTO, CROSS, CROSS2, NEEDLE, mapRoom, mapDeck, carLocal, carPose, QYAW, O_CAS, fallLocal, toCas, LAND_L, giant } from './timeline';

export interface Cam { p: V3; l: V3; fov: number; roll?: number; aperture?: number; focus?: number; world: 'room' | 'coast' }
const vl = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------------------------------------------------------- room (16.60 -> CROSS)
const TIP: V3 = [RECORD[0] + 0.33, RECORD[1] + 0.03, RECORD[2] - 0.05];
const ROOM_KEYS = [
  { t: 16.6, p: [RECORD[0] + 0.78, RECORD[1] + 0.16, RECORD[2] + 0.52] as V3, l: TIP, fov: 34 },
  { t: 16.95, p: [RECORD[0] + 0.55, RECORD[1] + 0.32, RECORD[2] + 0.75] as V3, l: [RECORD[0] + 0.1, RECORD[1] + 0.05, RECORD[2]] as V3, fov: 38 },
  { t: 17.12, p: [1.9, 3.35, -2.85] as V3, l: [0.9, 3.95, -5.6] as V3, fov: 42 },
  { t: 17.3, p: [0.95, 3.85, -3.6] as V3, l: [PHOTO[0], PHOTO[1] - 0.3, PHOTO[2]] as V3, fov: 44 },
  { t: CROSS, p: [PHOTO[0] - 0.05, PHOTO[1] - 0.24, PHOTO[2] + 0.02] as V3, l: [PHOTO[0] - 0.05, PHOTO[1] - 0.16, PHOTO[2] - 2] as V3, fov: 46 },
];
export function roomCam(s: number): Cam {
  // the push into the photo accelerates (ease-in) so the crossing has speed
  if (s > 17.3) { const u = (s - 17.3) / (CROSS - 17.3), e = u * u * (1.6 - 0.6 * u); const a = ROOM_KEYS[3]!, b = ROOM_KEYS[4]!; return { p: vl(a.p, b.p, e), l: vl(a.l, b.l, smooth(0, 0.6, u)), fov: lerp(a.fov, b.fov, u), aperture: 2.2, focus: Math.hypot(PHOTO[0] - lerp(a.p[0], b.p[0], e), PHOTO[1] - lerp(a.p[1], b.p[1], e), PHOTO[2] - lerp(a.p[2], b.p[2], e)), world: 'room' }; }
  const c = keyed(ROOM_KEYS.slice(0, 4), s), focus = s < 16.95 ? 0.6 : lerp(0.9, 2.4, smooth(16.95, 17.3, s));
  return { ...c, aperture: s < 17.0 ? 3.4 : 2.4, focus, world: 'room' };
}
/** the room camera mapped through the polaroid window into the coast */
export function mappedCam(s: number): Cam { const c = roomCam(s); return { p: mapRoom(c.p), l: mapRoom(c.l), fov: c.fov, world: 'coast' }; }

// ---------------------------------------------------------------- coast (CROSS -> segment B)
function coastKeys() {
  const a = mappedCam(CROSS), b = mappedCam(CROSS - 0.02), v: V3 = [(a.p[0] - b.p[0]) / 0.02, (a.p[1] - b.p[1]) / 0.02, (a.p[2] - b.p[2]) / 0.02];
  const fwd = (k: number): V3 => [a.p[0] + v[0] * k, a.p[1] + v[1] * k, a.p[2] + v[2] * k];
  return [
    { t: CROSS - 0.25, p: fwd(-0.25), l: a.l, fov: a.fov },
    { t: CROSS, p: a.p, l: a.l, fov: a.fov },
    { t: 18.15, p: fwd(0.32), l: vl(a.l, carLocal(18.3, [0, 1.2, 0]), 0.55), fov: 50 },
    { t: 18.75, p: carLocal(18.75, [-9, 6.5, 15]), l: carLocal(18.75, [0, 1.8, 0]), fov: 46 },
    { t: 19.35, p: carLocal(19.35, [-2.9, 3.1, 5.8]), l: carLocal(19.35, [0, 1.85, -0.3]), fov: 40 },
    { t: 19.7, p: carLocal(19.7, [-1.7, 2.9, 4.0]), l: carLocal(19.7, [0, 1.9, -0.5]), fov: 38 },
    { t: 20.15, p: carLocal(20.15, [-1.3, 2.75, 4.4]), l: carLocal(20.15, [0, 2.3, -1.4]), fov: 42 },
    { t: 20.42, p: carLocal(20.42, [-1.0, 2.62, 4.75]), l: carLocal(20.42, [0, 2.45, -2.0]), fov: 45 },
  ];
}
let CK: ReturnType<typeof coastKeys> | null = null;
/** 20.42-21.0: whip round the sea side of the car (180 deg) to behind the seats; 21.0-21.54: the dash + cassette, push into the deck */
function cabinCam(s: number): Cam {
  // 20.42-21.0: swing round the sea side to Juno's door (90 deg), low; 21.0-21.54: curve in past her shoulder to the deck window
  const k = smooth(20.42, 21.0, s), a = k * Math.PI / 2, R = lerp(4.8, 2.5, k);
  const lookA: V3 = [0, 2.3, -0.8], lookB: V3 = [0.05, 1.32, 0.5], win: V3 = [0.11, 1.28, 0.47];
  if (s < 21.0) return { p: carLocal(s, [-Math.sin(a) * R, lerp(2.62, 1.85, k), Math.cos(a) * R + k * 0.15]), l: carLocal(s, vl(lookA, lookB, smooth(0.4, 1, k))), fov: lerp(45, 40, k), aperture: 2.0, world: 'coast' };
  const u = clamp((s - 21.0) / 0.54), e = 0.55 * (1 - Math.pow(1 - u, 2.4)) + 0.45 * u * u * (3 - 2 * u) * 0.0 + 0.45 * u, A: V3 = [-2.5, 1.85, 0.15], Cc: V3 = [-0.55, 1.42, -0.42], Bw: V3 = [win[0], win[1], win[2] - 0.004];
  const q = (t: number): V3 => [(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * Cc[0] + t * t * Bw[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * Cc[1] + t * t * Bw[1], (1 - t) * (1 - t) * A[2] + 2 * (1 - t) * t * Cc[2] + t * t * Bw[2]];
  return { p: carLocal(s, q(e)), l: carLocal(s, vl(lookB, [win[0], win[1], win[2] + 1], smooth(0.35, 0.9, u))), fov: lerp(40, 46, u), aperture: 2.6, focus: Math.max(0.05, Math.hypot(...([q(e)[0] - win[0], q(e)[1] - win[1], q(e)[2] - win[2]] as V3))), world: 'coast' };
}
export function coastCam(s: number): Cam { if (s >= 20.42) return cabinCam(s); CK ??= coastKeys(); const c = keyed(CK, s); return { ...c, aperture: s > 18.9 ? 1.8 : 0.8, world: 'coast' }; }

// ---------------------------------------------------------------- inside the giant cassette (CROSS2 ->)
function casKeys() {
  const at = (s: number) => { const c = coastCam(s); return { p: mapDeck(s, c.p), l: mapDeck(s, c.l) }; };
  const a = at(CROSS2 - 1e-3), b = at(CROSS2 - 0.02), v: V3 = [(a.p[0] - b.p[0]) / 0.02, (a.p[1] - b.p[1]) / 0.02, (a.p[2] - b.p[2]) / 0.02];
  const C = (x: number, y: number, z: number): V3 => [O_CAS[0] + x, O_CAS[1] + y, O_CAS[2] + z];
  return [
    { t: CROSS2 - 0.2, p: [a.p[0] - v[0] * 0.2, a.p[1] - v[1] * 0.2, a.p[2] - v[2] * 0.2] as V3, l: a.l, fov: 46 },
    { t: CROSS2, p: a.p, l: a.l, fov: 46 },
    { t: 21.72, p: C(0, -8, -14), l: C(0, -50, -22), fov: 56 },
    { t: 22.47, p: C(5, fallLocal(22.47)[1] + 3, -38), l: toCas(fallLocal(22.47)), fov: 50 },
    { t: 23.0, p: C(0, -80, -235), l: C(0, -98, -24), fov: 48 },
    { t: 23.25, p: C(4, -215, -70), l: toCas(fallLocal(23.25)), fov: 54 },
    { t: 23.46, p: C(0.8, LAND_L[1] + 26, LAND_L[2] + 4.0), l: C(0, LAND_L[1], LAND_L[2] + 2.6), fov: 56 },
    { t: 24.4, p: C(0.5, LAND_L[1] + 36, LAND_L[2] + 4.4), l: C(0, LAND_L[1], LAND_L[2] + 2.8), fov: 56 },
    { t: 25.38, p: C(0.3, LAND_L[1] + 38, LAND_L[2] + 4.5), l: C(0, LAND_L[1], LAND_L[2] + 2.9), fov: 56 },
    { t: 25.75, p: C(2, LAND_L[1] + 92, LAND_L[2] + 40), l: C(0, LAND_L[1] + 6, LAND_L[2] + 8), fov: 54 },
    { t: 26.15, p: giant([-0.75, 3.4, -3.05]), l: giant([-1.0, 2.62, -4.45]), fov: 50 },
    { t: 26.6, p: giant([-0.05, 3.8, -2.25]), l: giant([-0.35, 2.95, -4.75]), fov: 50 },
  ];
}
let CAK: ReturnType<typeof casKeys> | null = null;
/** falling with them: a close follow (slow orbit) locked to the pair, so they stay framed while the tape pours past */
function fallCam(s: number): { p: V3; l: V3; fov: number } {
  const P = toCas(fallLocal(s)), a = -0.35 + (s - 21.8) * 0.5, r = 10.5;
  return { p: [P[0] + Math.sin(a) * r, P[1] + 3.2, P[2] - Math.cos(a) * r], l: [P[0], P[1] + 0.6, P[2]], fov: 48 };
}
export function casCam(s: number): Cam {
  CAK ??= casKeys();
  if (s < 21.72 || s >= 22.47) { const c = keyed(CAK, s); if (s >= 22.47 && s < 22.75) { const f = fallCam(22.47), k = smooth(22.47, 22.75, s); return { p: vl(f.p, c.p, k), l: vl(f.l, c.l, k), fov: lerp(f.fov, c.fov, k), aperture: 1.0, world: 'coast' }; } return { ...c, aperture: 1.0, world: 'coast' }; }
  const f = fallCam(s), k = smooth(21.72, 21.95, s), c = keyed(CAK, Math.min(s, 21.72));
  return { p: vl(c.p, f.p, k), l: vl(c.l, f.l, k), fov: lerp(c.fov, f.fov, k), aperture: 1.6, focus: 10.5, world: 'coast' };
}
export function camera(s: number): Cam { return s < CROSS ? roomCam(s) : s < CROSS2 ? coastCam(s) : casCam(s); }
void carPose; void QYAW; void NEEDLE;
