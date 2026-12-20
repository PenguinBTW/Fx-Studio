// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// mcgh10 timeline (PURE, bun-importable): song time s = scene t + S0. Word onsets, the beat grid, the world frames, the polaroid
// window mapping (room -> coast), the car path on the coast road. See STORYBOARD.md.
import type { V3 } from '../../engine/voxel/core/math';
import { roadAt, ROAD_LEN, ROAD_Y, zr } from '../mcgoldenhour/sets/coast';

export const S0 = 16.6, S1 = 26.6;
export const W = {
  it: 17.12, was: 17.68, just: 18.02, two: 18.19, lovers: 18.36, sittin: 19.6, in1: 19.92, the1: 20.23, car: 20.44,
  listening: 20.72, to1: 21.0, blonde: 21.16, fallin: 21.54, for1: 21.8, each: 22.0, other: 22.33,
  pink: 23.55, and: 23.7, orange: 23.96, skies: 24.09, feelin: 24.51, super: 24.69, childish: 25.02, no: 25.48, donald: 25.64, glover: 25.95,
};
export const BEATS = [16.75, 17.23, 17.71, 18.19, 18.67, 19.15, 19.63, 20.11, 20.58, 21.06, 21.54, 22.02, 22.5, 22.98, 23.46, 23.94, 24.42, 24.9, 25.38, 25.85, 26.33];
export const BARS = [17.71, 19.63, 21.54, 23.46, 25.38];
export const NEEDLE = 16.75, CROSS = 17.71, THIN0 = 20.6, REENTRY = 22.47;
/** world frames: each place has its own origin far from the others */
export const O_ROOM: V3 = [0, 0, 0];
export const O_COAST: V3 = [6000, 0, 0];
export const toCoast = (p: V3): V3 => [p[0] + O_COAST[0], p[1] + O_COAST[1], p[2] + O_COAST[2]];

// ---------------------------------------------------------------- the polaroid window (room -> coast, cut-free)
/** centre of the hero polaroid's photo area in the room (faces +z, toward the room) */
export const PHOTO: V3 = [0.55, 4.45, -5.86];
export const PHOTO_W = 0.78, PHOTO_H = 0.74;
/** scale of the window: 1 room block = K coast blocks */
export const K = 12;
/** the coast point the camera passes at the crossing, and the coast heading the room's -z maps to */
export const Q: V3 = toCoast([34, ROAD_Y + 13, zr(34) - 30]);
export const QDIR: V3 = (() => { const d: V3 = [0.48, 0, 0.88]; const n = Math.hypot(d[0], d[2]); return [d[0] / n, 0, d[2] / n]; })();
/** yaw that turns the room's -z into QDIR */
export const QYAW = Math.atan2(-QDIR[0], -QDIR[2]);
/** map a room point through the window into the coast */
export function mapRoom(p: V3): V3 {
  const dx = (p[0] - PHOTO[0]) * K, dy = (p[1] - PHOTO[1]) * K, dz = (p[2] - PHOTO[2]) * K, c = Math.cos(QYAW), s = Math.sin(QYAW);
  return [Q[0] + dx * c + dz * s, Q[1] + dy, Q[2] - dx * s + dz * c];
}

// ---------------------------------------------------------------- the car on the coast road (east -> west along the cliff)
export const CAR_V = 15;
/** arc length along the road at song time s (meets the camera at the bend ~19.3) */
export const carD = (s: number) => 40 + CAR_V * (s - 17.0);
export function carPose(s: number) { const r = roadAt(Math.min(carD(s), ROAD_LEN - 2)); return { p: toCoast(r.p), yaw: r.yaw, pitch: r.pitch }; }
/** a car-local point (x right, y up, z forward) in world space */
export function carLocal(s: number, l: V3): V3 { const c = carPose(s), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw); return [c.p[0] + l[0] * cy + l[2] * sy, c.p[1] + l[1], c.p[2] - l[0] * sy + l[2] * cy]; }

// ---------------------------------------------------------------- the deck window (car -> giant cassette, cut-free at CROSS2)
export const O_CAS: V3 = [12000, 0, 0];
export const CROSS2 = 21.54;
/** deck window centre in car-local space (the plane faces -z, toward the seats) */
export const WIN_L: V3 = [0.11, 1.28, 0.47];
/** 1 car-local block = K2 cassette blocks; the cassette's front face (window) sits at z = -10 in cassette-local space */
export const K2 = 400;
/** world point -> car-local (inverse of carLocal at time s) */
export function toCarLocal(s: number, p: V3): V3 { const c = carPose(s), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), dx = p[0] - c.p[0], dy = p[1] - c.p[1], dz = p[2] - c.p[2]; return [dx * cy - dz * sy, dy, dx * sy + dz * cy]; }
/** map a world point through the deck window into the cassette world at time s */
/** where the window centre looks into the cassette (aimed at the big left reel, label above it) */
export const DECK_AIM: V3 = [0, 16, -10];
export function mapDeck(s: number, p: V3): V3 { const l = toCarLocal(s, p); return [O_CAS[0] + DECK_AIM[0] + (l[0] - WIN_L[0]) * K2, O_CAS[1] + DECK_AIM[1] + (l[1] - WIN_L[1]) * K2, O_CAS[2] + (l[2] - WIN_L[2]) * K2 + DECK_AIM[2]]; }

// ---------------------------------------------------------------- the fall out of the cassette + the tape heart (cassette-local coords)
export const FALL0 = 21.54, FALL1 = REENTRY;
/** heart cusp just under the head opening, in front of the cassette; scale 4.2 -> ~134 wide, 92 tall */
export const HEART = { cusp: [0, -50, -24] as V3, k: 4.2 };
/** one half of the heart outline from the cusp (t 0) to the bottom tip (t PI); side +1 right, -1 left */
export function heartPt(t: number, side: 1 | -1): V3 {
  const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [HEART.cusp[0] + side * x * HEART.k, HEART.cusp[1] + (y - 5) * HEART.k, HEART.cusp[2]];
}
export const HEART_TIP: V3 = heartPt(Math.PI, 1);
/** the couple fall straight down the middle of the heart from the opening to its tip (cassette-local) */
/** the meadow they land in, far below the heart (cassette-local), and the landing time (bar 23.46) */
export const LAND_L: V3 = [0, -330, -24];
export const LAND = 23.46, SWAP1 = 24.42, SWAP2 = 24.9, RISE = 25.38;
export function fallLocal(s: number): V3 {
  if (s <= FALL1) { const u = Math.max(0, Math.min(1, (s - FALL0) / (FALL1 - FALL0))); return [0, -47 + (HEART_TIP[1] + 4 + 47) * Math.pow(u, 1.35), HEART.cusp[2] + 2 * Math.sin(u * Math.PI)]; }
  const y0 = HEART_TIP[1] + 4, u = Math.min(1, (s - FALL1) / (LAND - FALL1)); return [0, s >= LAND ? LAND_L[1] + 1 : y0 + (LAND_L[1] + 1.6 - y0) * (u * u * (0.35 + 0.65 * u)), LAND_L[2]];
}
export const toCas = (p: V3): V3 => [p[0] + O_CAS[0], p[1] + O_CAS[1], p[2] + O_CAS[2]];

// ---------------------------------------------------------------- the scale reveal: the toy floor is a toy box on her desk (room x GIANT)
export const GIANT = 110;
/** where the toy box stands on the desk (room coords, its floor centre) */
export const BOX_ROOM: V3 = [-1.05, 2.5 + 3 / 110, -4.42];
/** world position of the giant room's origin so that the toy floor centre (LAND_L in the cassette frame) sits on BOX_ROOM */
export const GIANT_O: V3 = [O_CAS[0] + LAND_L[0] - BOX_ROOM[0] * GIANT, O_CAS[1] + LAND_L[1] - BOX_ROOM[1] * GIANT, O_CAS[2] + LAND_L[2] - BOX_ROOM[2] * GIANT];
export const giant = (p: V3): V3 => [GIANT_O[0] + p[0] * GIANT, GIANT_O[1] + p[1] * GIANT, GIANT_O[2] + p[2] * GIANT];
