// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// mcgoldenhour timeline (PURE, bun-importable). All times are SONG seconds (scene t + T0). Measured word onsets
// (app/public/data/mcgoldenhour/words.json, hand-checked on the vocal stem), act windows (STORYBOARD_V3.md), the car path,
// the camera (shots with optional blended hand-offs so the move carries through place changes) and character tracks.
import { type V3, clamp, smooth, lerp } from '../../engine/voxel/core/math';
import { spline } from '../../engine/voxel/core/cine';
import { POSES, lerpPose, type Pose, type Placement } from '../../engine/voxel/core/rig';
import { ROAD_LEN, ROAD_END, roadAt, LIGHTHOUSE, LAMP_Y, OVERLOOK } from './sets/coast';
import { O_CIT, LANDING, BRIDGE, bridgeY, CLOCK, CLOCK_R } from './sets/citadel';
import { SEAT } from './sets/props';
import { O_TOY, CLOUD_FLOOR, TRACK, TUNNEL_X } from './sets/toy';
import { O_CITY, RAIL_Y, PORTAL_X, CLOUD_BASE, CLOUD_TOP, SANC, POOL_R, BUBBLES, ARCH_AT } from './sets/city';

export const T0 = 16.6, T1 = 78.2, DUR = T1 - T0;
export const BAR = 1.9119, B8 = 16.74;
export const bar = (n: number) => B8 + (n - 8) * BAR;
/** word onsets (song s) */
export const W = {
  it: 17.12, was: 17.68, just: 18.02, two: 18.19, lovers: 18.36,
  sittin: 19.6, in1: 19.92, the1: 20.23, car: 20.44, listening: 20.72, to1: 21.0, blonde: 21.16,
  fallin: 21.54, for1: 21.8, each: 22.0, other: 22.33,
  pink: 23.55, and: 23.7, orange: 23.96, skies: 24.09, feelin: 24.51, super: 24.69, childish: 25.02,
  no1: 25.48, donald: 25.64, glover: 25.95,
  missed: 27.38, call: 27.47, from: 27.56, my1: 27.7, mother: 27.87,
  like: 28.97, where: 29.15, you1: 29.32, at: 29.46, tonight: 29.65, got1: 30.1, no2: 30.26, alibi: 30.41,
  I1: 31.1, was2: 31.2, all: 31.45, alone: 31.81, with: 32.34, the2: 32.7, love: 33.45, of: 34.0, my2: 34.6, life: 35.1,
  shes: 36.0, got2: 36.56, glitter: 36.9, for2: 37.39, skin: 37.75,
  my3: 38.48, radiant: 38.79, beam: 39.6, in2: 39.98, the3: 40.3, night: 40.7,
  I2: 42.79, dont: 43.4, need: 43.8, no3: 44.07, light: 44.39, to2: 45.3, see: 46.33, you2: 47.35,
  shine: 48.36, its: 52.23, your1: 53.19, golden1: 54.1, hour1: 55.75, oh1: 59.1,
  you3: 60.85, slow: 61.78, down: 62.7, time: 63.62,
  in3: 67.46, your2: 68.5, golden2: 69.35, hour2: 70.75, oh2: 74.46,
};
/** measured music events */
export const EV = { gap0: 20.6, reentry: 22.47, lift: 32.04, step: 45.42, fadeOut: 47.35, silence0: 47.95, slam: 48.4, vocalEnd: 77.0 };
/** act windows (song s): which set is on screen */
export const ACT = { A: T0, B: 21.58, C: 24.42, D: 27.3, E: 31.0, G: 36.0, N: 38.35, K: 42.79, F: 48.32, Z: 67.46, END: T1 };
export type ActName = 'A' | 'B' | 'C' | 'D' | 'E' | 'G' | 'N' | 'K' | 'F' | 'Z';
export const actAt = (s: number): ActName => { let a: ActName = 'A'; for (const k of Object.keys(ACT) as (ActName | 'END')[]) if (k !== 'END' && s >= ACT[k]) a = k; return a; };

// ---------------------------------------------------------------- car (A, A'')
export const CAR_V = 28, LAUNCH = W.listening, SPLASH = 21.54, G_CAR = 59, CAR_UP = 6;
export interface CarPose { p: V3; yaw: number; pitch: number; roll: number; visible: boolean }
export function car(s: number): CarPose {
  if (s < LAUNCH) { const R = roadAt(ROAD_LEN - (LAUNCH - s) * CAR_V); return { p: R.p, yaw: R.yaw, pitch: R.pitch, roll: 0, visible: true }; }
  if (s < SPLASH + 0.25) {
    const R = roadAt(ROAD_LEN - 0.01), tau = s - LAUNCH, f: V3 = [Math.sin(R.yaw), 0, Math.cos(R.yaw)];
    const vy = CAR_UP - G_CAR * tau;
    return { p: [ROAD_END[0] + f[0] * CAR_V * tau, ROAD_END[1] + CAR_UP * tau - 0.5 * G_CAR * tau * tau, ROAD_END[2] + f[2] * CAR_V * tau], yaw: R.yaw, pitch: lerp(R.pitch, Math.atan2(vy, CAR_V), smooth(0, 0.2, tau)), roll: Math.sin(tau * 3) * 0.08, visible: true };
  }
  return { p: [0, -50, 0], yaw: 0, pitch: 0, roll: 0, visible: false };
}
/** car-local (blocks) -> world */
export function carWorld(c: CarPose, l: V3): V3 {
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
  // pitch about the car's left axis (nose up = +pitch), then yaw
  const y1 = l[1] * cp + l[2] * sp, z1 = -l[1] * sp + l[2] * cp, x1 = l[0];
  return [c.p[0] + x1 * cy + z1 * sy, c.p[1] + y1, c.p[2] - x1 * sy + z1 * cy];
}

// ---------------------------------------------------------------- B: the fall (toy frame, world coords)
const OT = (x: number, y: number, z: number): V3 => [O_TOY[0] + x, O_TOY[1] + y, O_TOY[2] + z];
export const PUNCH = 24.25;
/** centre of the falling pair */
export function fallP(s: number): V3 {
  if (s < EV.reentry) { const k = (s - ACT.B) / (EV.reentry - ACT.B); return OT(2 - k, 305 - 19 * k, 34 - 4 * k); }
  const u = clamp((s - EV.reentry) / (PUNCH - EV.reentry)), e = Math.pow(u, 1.55);
  return OT(1 - u, 286 - (286 - CLOUD_FLOOR) * e + (s > PUNCH ? -(s - PUNCH) * 260 : 0), 30 - 28 * u);
}
// ---------------------------------------------------------------- C: toy train (local x of the engine) + jump
export const TRAIN_V = 38, TRAIN_T = 26.36;
export const trainX = (s: number, k = 0) => TUNNEL_X - 3 + TRAIN_V * (s - TRAIN_T) - 7 * k;
export const trainW = (s: number, k = 0): V3 => OT(trainX(s, k), TRACK.y + 1, TRACK.z);
export const JUMP0 = 25.98, JUMP1 = 26.32;

// ---------------------------------------------------------------- D/E/G: city + sanctuary (city frame, world coords)
const OC = (x: number, y: number, z: number): V3 => [O_CITY[0] + x, O_CITY[1] + y, O_CITY[2] + z];
export const METRO_V = 40;
export const metroX = (s: number, k = 0) => PORTAL_X + 32 + METRO_V * (s - ACT.D) - 13 * k;
export const metroW = (s: number, k = 0): V3 => OC(metroX(s, k), RAIL_Y + 1, 0);
/** bubble inflate times (one per word) and the hop schedule onto them */
export const BUB_T = [W.like, W.where, W.you1, W.at, W.tonight];
const HOPS: [number, V3][] = [[28.97, [0, 0, 0]], [29.25, BUBBLES[0]!], [29.52, BUBBLES[1]!], [29.78, BUBBLES[2]!], [30.03, BUBBLES[3]!], [30.3, BUBBLES[4]!]];
export const LEAP0 = 30.56, LEAP1 = 31.32, LAND_T = 31.32;
export const LAND: V3 = [SANC[0] - 6, SANC[1] + 1, SANC[2] + POOL_R + 1.6];
export const EMBRACE: V3 = [SANC[0] + 1, SANC[1], SANC[2] + POOL_R - 1.8];
export const RISE0 = 35.95;
export function cityPair(s: number, side: -1 | 1): { p: V3; yaw: number; pose: Pose; face?: CharState['face'] } {
  if (s < 28.97) { const w = metroW(s, 2); return { p: [w[0] + side * 0.6, w[1] + 4, w[2] + side * 0.5], yaw: Math.PI / 2, pose: { ...POSES.ride(s), legR: [-0.6, 0, 0.1], legL: [-0.2, 0, 0.1], hip: -0.35, body: [0.35, 0, 0], armR: side > 0 && s > 27.6 ? [-2.7, 0, 0.3] : [-0.8, 0, 0.2] } }; }
  if (s < LEAP0) {
    let i = 0; while (i < HOPS.length - 1 && s >= HOPS[i + 1]![0]) i++;
    const [t0, b0] = HOPS[i]!, nx = HOPS[Math.min(HOPS.length - 1, i + 1)]!;
    const w0 = metroW(28.97, 2);
    const a: V3 = i === 0 ? [w0[0] - O_CITY[0], w0[1] + 4 - O_CITY[1], 0] : [b0[0], b0[1] + 2.4, b0[2]];
    if (i === HOPS.length - 1) { const st = s < 30.12 ? POSES.land(1) : side > 0 ? POSES.cheer(s, 1) : POSES.holdHand(s, 1); return { p: OC(a[0] + side * 0.6, a[1], a[2] + side * 0.3), yaw: Math.PI * 0.5 + (s > 30.12 ? 0.6 : 0), pose: st, face: s > 30.1 && s < 30.35 ? 'surprise' : 'smile' }; }
    const b: V3 = [nx[1][0], nx[1][1] + 2.4, nx[1][2]], u = clamp((s - t0) / (nx[0] - t0));
    return { p: OC(lerp(a[0], b[0], u) + side * 0.6, lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * 3, lerp(a[2], b[2], u) + side * 0.3), yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), pose: POSES.leap(Math.sin(u * Math.PI)) };
  }
  if (s < LEAP1) { const B5 = BUBBLES[4]!, u = clamp((s - LEAP0) / (LEAP1 - LEAP0)), a: V3 = [B5[0], B5[1] + 2.4, B5[2]], b = LAND, peak = 22;
    return { p: OC(lerp(a[0], b[0], u) + side * 0.6, lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * peak, lerp(a[2], b[2], u)), yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), pose: { ...POSES.fly(s), armR: side > 0 ? [-3.0, 0, 0.2] : [-0.3, 0, 1.3], armL: side < 0 ? [-3.0, 0, 0.2] : [-0.3, 0, 1.3], tilt: [lerp(0.4, 0, u), 0] } };
  }
  const E = EMBRACE;
  if (s < RISE0) {
    const sp = s > 33.4 ? (s - 33.4) * 3.2 * (1 - smooth(35.0, 35.6, s)) : 0;
    if (side < 0) {
      const kai0: V3 = [LAND[0] + 3.5, LAND[1], LAND[2] - 0.5], w = smooth(32.5, 33.2, s), p = vl(OC(...kai0), OC(E[0] + 0.7, E[1], E[2]), w);
      return { p, yaw: lerp(Math.PI, -Math.PI / 2 - 0.3, smooth(32.3, 32.8, s)) + sp, pose: s < LAND_T + 0.12 ? POSES.land(1) : s > 33.2 ? POSES.hug(s) : w > 0 && w < 1 ? POSES.walk(s * 2.2) : POSES.idle(s, 1), face: 'smile' };
    }
    const jun0: V3 = [LAND[0] - 2.5, LAND[1], LAND[2] - 0.5], w = smooth(32.34, 33.15, s), p = vl(OC(...jun0), OC(E[0] - 0.4, E[1], E[2]), w);
    const lift = s > 33.4 ? Math.sin(clamp((s - 33.4) / 1.9) * Math.PI) * 0.55 : 0, C = OC(E[0], 0, E[2]);
    const spun: V3 = s > 33.4 ? [C[0] + Math.cos(-sp + Math.PI) * 0.65, p[1] + lift, C[2] + Math.sin(-sp + Math.PI) * 0.65] : p;
    return { p: spun, yaw: s > 33.4 ? sp + Math.PI / 2 : lerp(Math.PI, Math.PI / 2 + 0.3, smooth(32.3, 32.8, s)), pose: s < LAND_T + 0.12 ? POSES.land(1) : s > 33.2 ? { ...POSES.hug(s), legR: [0.5, 0, 0], legL: [0.2, 0, 0] } : w > 0 && w < 1 ? POSES.walk(s * 2.4) : POSES.idle(s, 2), face: 'smile' };
  }
  if (side < 0) return { p: OC(E[0] + 1.6, E[1], E[2] + 1.2), yaw: -Math.PI / 2 - 0.4, pose: POSES.lookUp(s), face: 'smile' };
  const u = smooth(RISE0, 37.6, s);
  return { p: OC(E[0] - 0.5, E[1] + u * 5.5 + Math.sin(s * 2) * 0.1 * u, E[2] - 0.5), yaw: (s - RISE0) * 2.6 * (1 - smooth(37.9, 38.3, s) * 0.8), pose: { ...POSES.stand(s), armR: [0, 0, 1.25 + u * 0.3], armL: [0, 0, 1.25 + u * 0.3], head: [-0.25 * u, 0, 0] }, face: 'smile' };
}

// ---------------------------------------------------------------- N/K: lighthouse gallery, blackout, the rise
export const GAL_Y = LIGHTHOUSE[1] + 36;
export const LAMP: V3 = [LIGHTHOUSE[0], LAMP_Y, LIGHTHOUSE[2]];
export const RISE_T0 = 45.2;
export const RINGS: [number, number, string][] = [[45.45, 84, 'to'], [46.45, 104, 'see'], [47.45, 124, 'you']];
export const DARK_Y = 138;
/** height of the pair during the rise */
export function riseY(s: number) {
  if (s < RISE_T0) return GAL_Y;
  const pts: [number, number][] = [[RISE_T0, GAL_Y], [45.45, 84], [46.45, 104], [47.45, 124], [47.95, 136], [48.32, 141]];
  for (let i = 0; i < pts.length - 1; i++) { const [t0, y0] = pts[i]!, [t1, y1] = pts[i + 1]!; if (s <= t1) { const u = (s - t0) / (t1 - t0); return y0 + (y1 - y0) * (i === 0 ? u * u : u); } }
  return 141 + (s - 48.32) * 20;
}
export function galleryPair(s: number, side: -1 | 1): CharState {
  const base: V3 = [LIGHTHOUSE[0] + side * 1.35, GAL_Y, LIGHTHOUSE[2] - 2.6];
  if (s < RISE_T0) {
    const facing = s < 42.79 ? Math.PI + 0.15 * side : Math.PI / 2 * -side + Math.PI;
    let pose = side > 0 ? (s > 39.5 && s < 40.6 ? POSES.point(s) : POSES.idle(s, 2)) : POSES.holdHand(s, -1);
    if (s >= 42.79) pose = { ...POSES.stand(s), armR: side > 0 ? [-0.9, -0.3, 0] : [-0.9, 0.3, 0], armL: side > 0 ? [-0.9, -0.3, 0] : [-0.9, 0.3, 0], head: [0.05, 0, 0] };
    const lean = s >= 42.79 ? 0.28 : 0;
    return { pl: { p: [base[0] - side * lean, base[1], base[2]], yaw: s >= 42.79 ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) : facing }, pose, visible: true, face: 'smile', glow: side > 0 ? (s < 42.79 ? 0.55 : 1.0) : 0 };
  }
  const y = riseY(s), sp = (s - RISE_T0) * 0.9;
  const pose = { ...POSES.stand(s), armR: side > 0 ? [-3.0, 0, 0.15] : [-0.2, 0, 0.9], armL: side < 0 ? [-3.0, 0, 0.15] : [-0.2, 0, 0.9], legR: [0.15, 0, 0.05], legL: [-0.1, 0, 0.05] } as Pose;
  if (side < 0) pose.armR = [-0.2, 0, -0.5]; else pose.armL = [-0.2, 0, -0.5];
  return { pl: { p: [LIGHTHOUSE[0] + Math.cos(sp + (side > 0 ? 0 : Math.PI)) * 0.6, y, LIGHTHOUSE[2] - 3.9 + Math.sin(sp + (side > 0 ? 0 : Math.PI)) * 0.6], yaw: -sp + (side > 0 ? -Math.PI / 2 : Math.PI / 2) }, pose, visible: true, face: 'smile', glow: side > 0 ? 1.0 : 0 };
}

// ---------------------------------------------------------------- F: the golden city (citadel frame, world coords)
const OF = (x: number, y: number, z: number): V3 => [O_CIT[0] + x, O_CIT[1] + y, O_CIT[2] + z];
export const GLIDE0 = 52.2, GLIDE1 = 55.7, FREEZE = W.you3;
export const BURST: V3 = [LANDING[0], 0, LANDING[2] + 12];
export function citPair(s: number, side: -1 | 1): CharState {
  const off = side * 0.85;
  if (s < 49.55) { const u = clamp((s - ACT.F) / (49.55 - ACT.F)), y = lerp(-2, LANDING[1] + 1, 1 - (1 - u) * (1 - u)) + Math.sin(u * Math.PI) * 5, z = lerp(BURST[2], LANDING[2] + 3, smooth(0.5, 1, u));
    const pose = { ...POSES.stand(s), armR: side > 0 ? [-3.0, 0, 0.15] : [-0.2, 0, 0.9], armL: side < 0 ? [-3.0, 0, 0.15] : [-0.2, 0, 0.9] } as Pose;
    return { pl: { p: OF(BURST[0] + off, y, z), yaw: Math.PI }, pose, visible: true, face: 'smile', glow: side > 0 ? 0.45 : 0 }; }
  if (s < GLIDE0) { const p = side > 0 ? (s < 50.6 ? POSES.holdUp(s) : POSES.holdHand(s, -1)) : POSES.holdHand(s, 1); return { pl: { p: OF(BURST[0] + off, LANDING[1] + 1, LANDING[2] + 3), yaw: Math.PI }, pose: s < 49.7 ? POSES.land(1 - (s - 49.55) / 0.15) : p, visible: true, face: 'smile', glow: side > 0 ? 0.25 : 0 }; }
  if (s < GLIDE1) { const u = smooth(GLIDE0, GLIDE1, s), z = lerp(LANDING[2] - 2, BRIDGE.z1 + 2, u), y = bridgeY(z) + 1.0, ph = (s - GLIDE0) * 1.9;
    const d = POSES.dance(ph + (side > 0 ? 0.5 : 0)); if (side < 0) d.armL = [-0.5, 0, 1.0]; else d.armR = [-0.5, 0, 1.0];
    return { pl: { p: OF(BRIDGE.x + off + Math.sin(ph * Math.PI) * 0.3 * side, y, z), yaw: Math.PI + Math.sin(ph * Math.PI * 2) * 0.4 }, pose: d, visible: true, face: 'smile', glow: side > 0 ? 0.25 : 0 }; }
  const top: V3 = [BRIDGE.x + off, bridgeY(BRIDGE.z1 + 2) + 1, BRIDGE.z1 + 2];
  if (s < FREEZE) { const p = s > 59.1 ? POSES.lookUp(s) : side > 0 ? POSES.holdHand(s, -1) : POSES.holdHand(s, 1); return { pl: { p: OF(...top), yaw: Math.PI }, pose: p, visible: true, face: 'smile', glow: side > 0 ? 0.25 : 0 }; }
  // the freeze: she raises her hand; they turn to each other and lean in
  const turn = smooth(61.3, 63.2, s), lean = smooth(63.6, 66.5, s);
  const p = side > 0 && s < 62.2 ? POSES.holdUp(s) : POSES.hug(s); p.body = [0.05 + lean * 0.12, 0, 0];
  return { pl: { p: OF(top[0] - side * lean * 0.25, top[1], top[2]), yaw: Math.PI + turn * (side > 0 ? -Math.PI / 2 : Math.PI / 2) }, pose: p, visible: true, face: 'smile', glow: side > 0 ? 0.3 : 0 };
}
export const DROPLET: V3 = OF(BRIDGE.x + 2.6, bridgeY(BRIDGE.z1 + 2) + 2.8, BRIDGE.z1 + 5.0);
// ---------------------------------------------------------------- Z: parked at the overlook (car faces the sea)
export const PARK_YAW = Math.PI;
export function parked(s: number): CarPose { const go = smooth(74.5, 77.8, s), R = roadAt(Math.max(0, ROAD_LEN - 300)); void R;
  const d = go * go * 78, x = OVERLOOK[0] - d; return { p: [x, OVERLOOK[1], lerp(OVERLOOK[2], 25 + 3 * Math.sin(x * 0.02), smooth(74.5, 75.4, s))], yaw: lerp(PARK_YAW, -Math.PI / 2, smooth(74.6, 75.6, s)), pitch: 0, roll: 0, visible: true }; }
function parkedChar(s: number, who: 'kai' | 'juno'): CharState {
  const c = parked(s), p = POSES.sit(s);
  if (who === 'juno') { p.legR = [-1.62, 0, 0.05]; p.legL = [-1.7, 0, 0.05]; p.head = [0.15, 0.3, 0.35]; p.body = [-0.18, 0, 0.12]; p.armL = [-0.3, 0, 0.9]; }
  else { p.head = [0.05, -0.25, -0.1]; p.armR = s > 74.5 ? [-1.1, 0.25, 0.1] : [-0.2, 0, -0.6]; p.armL = [-1.1, -0.25, -0.1]; }
  return { ...seated(c, who, p, who === 'juno' ? [0.12, 0.05, 0] : [0, 0, 0]), face: 'smile' };
}

// ---------------------------------------------------------------- characters
export interface CharState { pl: Placement; pose: Pose; visible: boolean; glow?: number; face?: 'open' | 'blink' | 'smile' | 'surprise' }
const HIDE: CharState = { pl: { p: [0, -99, 0], yaw: 0 }, pose: POSES.stand(0), visible: false };
const seated = (c: CarPose, who: 'kai' | 'juno', pose: Pose, lift: V3 = [0, 0, 0]): CharState => {
  const s = SEAT[who];
  return { pl: { p: carWorld(c, [s[0] + lift[0], s[1] + lift[1], s[2] + lift[2]]), yaw: c.yaw }, pose: { ...pose, tilt: [-c.pitch * 0.9, 0] }, visible: c.visible };
};
function skyDive(s: number, side: -1 | 1): CharState {
  const P = fallP(s), spin = s < EV.reentry ? (s - ACT.B) * 1.6 : 1.42 + (s - EV.reentry) * 0.35;
  const head = smooth(22.15, 22.5, s), off = 0.72 * side;
  const p: V3 = [P[0] + Math.cos(spin) * off, P[1], P[2] - Math.sin(spin) * off];
  const pose: Pose = { ...POSES.fall(s), armR: [-1.6, 0, 1.25], armL: [-1.6, 0, 1.25], legR: [0.35 + Math.sin(s * 5) * 0.15, 0, 0.25], legL: [0.25 - Math.sin(s * 5) * 0.15, 0, 0.25], head: [-0.8, 0, 0] };
  if (side < 0) pose.armL = [-0.2, 0, 1.45]; else pose.armR = [-0.2, 0, 1.45];
  pose.tilt = [lerp(1.45, 2.55, head), 0];
  if (head > 0) { const d = POSES.fly(s); pose.head = [lerp(-0.8, -1.2, head), 0, 0]; if (side > 0 && s > 23.3) pose.armL = [-2.9, 0.2, 0.2]; void d; }
  return { pl: { p, yaw: spin + (side < 0 ? 0 : 0) }, pose, visible: true, face: 'smile' };
}
const CRATE = (side: number): V3 => OT(7.2 + side * 0.9, 6, 2.6 + side * 0.25);
function toyChar(s: number, who: 'kai' | 'juno'): CharState {
  const side = who === 'kai' ? -1 : 1;
  // drop into the pit, burst up out of the balls onto the toy crate, cheer, leap onto the last wagon, ride into the tunnel
  if (s < 24.51) { const k = clamp((s - 24.4) / 0.11); return { pl: { p: OT(side * 0.8, lerp(30, 1.4, k * k), -1 + side * 0.3), yaw: 0 }, pose: { ...POSES.fall(s), tilt: [2.6, 0] }, visible: s > 24.42, face: 'smile' }; }
  const C0 = CRATE(side);
  if (s < 24.95) { const u = clamp((s - 24.51) / 0.44), a = OT(side * 0.9, 1.2, -1); return { pl: { p: [lerp(a[0], C0[0], u), lerp(a[1], C0[1], u) + Math.sin(u * Math.PI) * 6.5, lerp(a[2], C0[2], u)], yaw: 1.2 }, pose: u < 0.12 ? POSES.land(1) : POSES.leap(Math.sin(u * Math.PI)), visible: true, face: 'smile' }; }
  if (s < JUMP0) { const p = who === 'juno' && s > 25.45 && s < 25.95 ? POSES.point(s) : POSES.cheer(s, 0.8); return { pl: { p: C0, yaw: who === 'juno' && s > 25.45 && s < 25.95 ? -0.9 : 0.15 }, pose: s < 25.05 ? POSES.land(1 - (s - 24.95) / 0.1) : p, visible: true, face: 'smile' }; }
  if (s < JUMP1) { const u = clamp((s - JUMP0) / (JUMP1 - JUMP0)), b = trainW(JUMP1, 4); b[0] += side * 0.1; b[1] += 1.0; b[2] += side * 0.55;
    return { pl: { p: [lerp(C0[0], b[0], u), lerp(C0[1], b[1], u) + Math.sin(u * Math.PI) * 3.5, lerp(C0[2], b[2], u)], yaw: Math.PI * 0.5 }, pose: POSES.leap(Math.sin(u * Math.PI)), visible: true, face: 'smile' }; }
  const w = trainW(s, 4); const p = who === 'juno' ? POSES.cheer(s, 1) : POSES.holdHand(s, 1);
  return { pl: { p: [w[0] + side * 0.1, w[1] + 1.0, w[2] + side * 0.55], yaw: Math.PI * 0.5 }, pose: s < JUMP1 + 0.12 ? POSES.land(1 - (s - JUMP1) / 0.12) : p, visible: s < ACT.D, face: 'smile' };
}

export function kai(s: number): CharState {
  if (s >= ACT.B && s < ACT.C) return skyDive(s, -1);
  if (s >= ACT.C && s < ACT.D) return toyChar(s, 'kai');
  if (s >= ACT.Z) return parkedChar(s, 'kai');
  if (s >= ACT.F) return citPair(s, -1);
  if (s >= ACT.N && s < ACT.F) return galleryPair(s, -1);
  if (s >= ACT.D && s < ACT.N) { const c = cityPair(s, -1); return { pl: { p: c.p, yaw: c.yaw }, pose: c.pose, visible: true, face: c.face ?? 'smile' }; }
  if (s < ACT.B) {
    const c = car(s), t = s;
    const p = POSES.sit(t); p.armR = [-1.1, 0.25, 0.1]; p.armL = [-1.1, -0.25, -0.1];
    if (s >= LAUNCH) { const k = smooth(LAUNCH, LAUNCH + 0.18, s); p.armL = [lerp(-1.1, -2.9, k), 0, 0.3]; p.head = [-0.25 * k, 0, 0]; }
    return { ...seated(c, 'kai', p), face: s > LAUNCH && s < 21.1 ? 'surprise' : 'smile' };
  }
  return HIDE;
}
export function juno(s: number): CharState {
  if (s >= ACT.B && s < ACT.C) return skyDive(s, 1);
  if (s >= ACT.C && s < ACT.D) return toyChar(s, 'juno');
  if (s >= ACT.Z) return parkedChar(s, 'juno');
  if (s >= ACT.F) return citPair(s, 1);
  if (s >= ACT.N && s < ACT.F) return galleryPair(s, 1);
  if (s >= ACT.D && s < ACT.N) { const c = cityPair(s, 1); return { pl: { p: c.p, yaw: c.yaw }, pose: c.pose, visible: true, face: c.face ?? 'smile', glow: s < 35.4 ? (s > 32.34 ? 0.15 : 0) : 0.15 + smooth(35.4, 37.0, s) * 0.85 }; }
  if (s < ACT.B) {
    const c = car(s), t = s;
    // S2: up on the back of her seat, arms up; S3: leaning on his shoulder; S4: reaches the radio, then arms up in the air
    const up = smooth(18.25, 18.5, s) * (1 - smooth(19.35, 19.6, s));
    let p = POSES.sitTogether(t, -1);
    if (up > 0) { const ch = POSES.cheer(t, 1); const sp = POSES.sit(t); const m: Pose = { ...sp, armR: ch.armR, armL: ch.armL, head: [-0.3, 0, 0], body: [-0.1, 0, 0] }; p = lerpPose(p, m, up); }
    if (s >= 20.5 && s < LAUNCH + 0.05) { const k = smooth(20.5, 20.62, s); p = { ...POSES.sit(t) }; p.armL = [lerp(-0.5, -1.35, k), 0.35 * k, 0]; p.head = [0.3 * k, -0.25 * k, 0]; }
    if (s >= LAUNCH + 0.05) { const ch = POSES.cheer(t, 1.4), k = smooth(LAUNCH + 0.05, LAUNCH + 0.25, s); p = { ...POSES.sit(t) }; p.armR = [lerp(-0.5, ch.armR[0], k), 0, ch.armR[2]]; p.armL = [lerp(-1.35, ch.armL[0], k), 0, ch.armL[2]]; p.head = [-0.3 * k, 0, 0]; }
    return { ...seated(c, 'juno', p, [0, up * 0.55, -up * 0.45]), face: 'smile' };
  }
  return HIDE;
}

// ---------------------------------------------------------------- camera
export interface CamOut { p: V3; l: V3; fov: number; roll?: number; aperture?: number; focus?: number; near?: number; shadowExt?: number; shadowAt?: V3 }
interface ShotDef { t0: number; t1: number; f: (s: number) => CamOut; blend?: number }
interface Key { t: number; p: V3; l: V3; fov: number; roll?: number }
/** Catmull-Rom through time-keyed camera keys (uniform in key index, time-parameterised per segment). */
export function keyed(K: Key[], t: number): CamOut {
  if (t <= K[0]!.t) return { p: K[0]!.p, l: K[0]!.l, fov: K[0]!.fov, roll: K[0]!.roll ?? 0 };
  const n = K.length - 1; if (t >= K[n]!.t) return { p: K[n]!.p, l: K[n]!.l, fov: K[n]!.fov, roll: K[n]!.roll ?? 0 };
  let i = 0; while (i < n - 1 && t > K[i + 1]!.t) i++;
  const f = (t - K[i]!.t) / (K[i + 1]!.t - K[i]!.t), u = (i + f) / n;
  const F = spline(K.map((k) => [k.fov, k.roll ?? 0, 0] as V3), u);
  return { p: spline(K.map((k) => k.p), u), l: spline(K.map((k) => k.l), u), fov: F[0], roll: F[1] };
}
const vl = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const carCam = (s: number, off: V3, look: V3, fov: number): CamOut => { const c = car(s), f = s >= 20.56 ? { ...c, pitch: c.pitch * 0.35, roll: 0 } : c; return { p: carWorld(f, off), l: carWorld(f, look), fov }; };

const SHOTS: ShotDef[] = [
  // S1 It was just: skim low over the sea toward the cliffs, the words rise out of the water, climb the cliff face
  { t0: T0, t1: 18.3, f: (s) => keyed([
    { t: 16.6, p: [-15, 5, -96], l: [-18, 6, -20], fov: 50 },
    { t: 17.3, p: [-16, 5.5, -72], l: [-18, 5, -24], fov: 50 },
    { t: 17.95, p: [-19, 8, -56], l: [-20, 10, 0], fov: 52 },
    { t: 18.3, p: [-25, 24, -46], l: [-42, 48, 60], fov: 54 },
  ], s) },
  // S2 two lovers: crest the cliff, the landmark letters rise behind the town, the car swings onto the viaduct toward us
  { t0: 18.3, t1: W.sittin, f: (s) => keyed([
    { t: 18.3, p: [-25, 24, -46], l: [-42, 48, 60], fov: 54 },
    { t: 18.85, p: [-36, 36, -30], l: [-50, 46, 50], fov: 54 },
    { t: 19.6, p: [-44, 38, -30], l: car(19.6).p, fov: 52 },
  ], s), blend: 0 },
  // S3 sittin' in the car: chase cam behind and above, festival banners across the road ahead, the road ends at the sun
  { t0: W.sittin, t1: 20.56, f: (s) => { const k = smooth(W.sittin, 20.56, s); return carCam(s, [lerp(3.6, 2.7, k), lerp(3.0, 2.7, k), lerp(-4.8, -3.2, k)], [lerp(-0.6, -0.2, k), 1.7, 5], 52); } },
  // S4 listening to Blonde: inside, past her hand to the radio; the car leaves the road; pull back to see it fly at the
  // sun; follow it down into the sea
  { t0: 20.56, t1: ACT.B, f: (s) => {
    if (s < 20.95) { const k = smooth(20.56, 20.95, s); return carCam(s, [lerp(1.7, 1.2, k), lerp(2.3, 2.5, k), lerp(4.3, 4.9, k)], [-0.1, 1.85, -0.3], lerp(46, 52, k)); }
    const c = car(s), k = smooth(20.95, 21.32, s), k2 = smooth(21.3, SPLASH + 0.02, s);
    // orbit from the hood round Kai's side to behind the car (never through the cabin)
    const cf = { ...c, pitch: c.pitch * 0.35, roll: 0 }, a = 0.33 + k * (Math.PI - 0.6), r = lerp(5.1, 15.5, k), orb = carWorld(cf, [Math.sin(a) * r, lerp(2.5, 1.6, k) + Math.sin(k * Math.PI) * 2.5, Math.cos(a) * r]);
    const dive: V3 = [c.p[0] + 3, Math.max(0.6, c.p[1] + 4.5), c.p[2] + 7];
    const p = k2 > 0 ? vl(orb, dive, k2) : orb;
    return { p, l: vl(vl(carWorld(cf, [-0.05, 1.9, -0.6]), carWorld(cf, [0, 1.6, 3]), k), [c.p[0], c.p[1] - 2, c.p[2] - 4], k2), fov: lerp(lerp(56, 54, k), 64, k2) };
  } },
  // S5 Fallin' for each other: below them, looking up as they fall out of the reflection, holding hands, spinning
  // S6 Pink and orange skies: swing round their side to above-behind, dive with them (slow barrel roll) toward the cloud
  // floor where clouds gather into the words; through it; CUT to the ball pit
  { t0: ACT.B, t1: ACT.C, f: (s) => {
    const P = fallP(Math.min(s, PUNCH + 0.12)), k = smooth(22.1, 22.75, s), a = lerp(-1.05, 0.98, k) + smooth(23.1, 23.6, s) * 0.32, r = lerp(7.5, 7.0, k) + smooth(23.3, 24.0, s) * 6;
    const p: V3 = [P[0] + 1.2 + (1 - k) * 1.5, P[1] + Math.sin(a) * r, P[2] + Math.cos(a) * r];
    const l: V3 = k < 0.5 ? [P[0], P[1] + 1.2, P[2]] : vl([P[0], P[1] + 1.2, P[2]], [P[0], P[1] - 30, P[2] - 9], smooth(22.6, 23.3, s));
    return { p, l, fov: lerp(58, 64, k), roll: smooth(22.6, 24.2, s) * 0.45 + (1 - k) * 0.15 };
  } },
  // S7 feelin' super childish: low at the pit rim, they drop in, balls everywhere, burst out, ABC blocks tumble in
  { t0: ACT.C, t1: W.no1, f: (s) => keyed([
    { t: 24.42, p: OT(10, 10, 22), l: OT(0, 5, 0), fov: 56 },
    { t: 24.62, p: OT(11, 9.5, 24), l: OT(2, 4, -1), fov: 56 },
    { t: 25.05, p: OT(16, 8.5, 30), l: OT(14, 6, 3), fov: 54 },
    { t: 25.48, p: OT(12, 10, 28), l: OT(10, 7, 0), fov: 54 },
  ], s) },
  // S8 No Donald Glover: the jack springs, the train rolls past with a word per wagon, they leap onto the last wagon,
  // track with it into the tunnel
  { t0: W.no1, t1: ACT.D, f: (s) => {
    const ka = smooth(W.no1, W.no1 + 0.25, s), tx = trainX(s, 2), A: CamOut = { p: OT(lerp(12, tx - 1, ka), lerp(10, 17, ka), lerp(28, 9, ka)), l: OT(lerp(10, tx + 2, ka), lerp(7, 13.5, ka), lerp(0, -17, ka)), fov: lerp(54, 46, ka) };
    const w = trainW(s, 4), k = smooth(JUMP0, 27.3, s), j = smooth(JUMP0, JUMP1, s) * (1 - smooth(JUMP1, 26.6, s));
    const Bc: CamOut = { p: [w[0] - lerp(6, 5.5, k), w[1] + lerp(5, 1.9, k) + j * 2, w[2] + lerp(19, 0.6, k)], l: [w[0] + lerp(-2, 6, k), w[1] + 1 - j * 3, w[2] + j * 6], fov: lerp(54, 60, k) };
    const m = smooth(JUMP0 - 0.1, JUMP0 + 0.4, s); return { p: vl(A.p, Bc.p, m), l: vl(A.l, Bc.l, m), fov: lerp(A.fov, Bc.fov, m) };
  } },
  // S9 Missed call from my mother: burst out of the portal riding the metro roof, tilt up to the MISSED CALL tower
  { t0: ACT.D, t1: W.like, f: (s) => { const w = metroW(s, 2), k = smooth(27.45, 28.5, s), cx = cityPair(s, 1).p;
    return { p: [w[0] - lerp(3.5, 9, k), w[1] + lerp(5.6, 7, k), w[2] + lerp(4.5, 13, k)], l: vl([cx[0] + 6, cx[1] + 1.2, O_CITY[2]], OC(112, 84, 0), smooth(27.6, 28.4, s)), fov: lerp(62, 56, k) }; } },
  // S10 Like where you at tonight: the chat bubbles inflate; a rising arc alongside the hops
  { t0: W.like, t1: W.got1, f: (s) => { const c = cityPair(Math.min(s, 30.1), -1).p; return { p: [c[0] - 5, c[1] + 1.5, c[2] - 14], l: [c[0] + 3, c[1] + 2.5, c[2] + 2], fov: 56 }; }, blend: 0.35 },
  // S11 Got no alibi: the searchlight catches them; look up past them to the words on the cloud base; they leap up
  { t0: W.got1, t1: ACT.E, f: (s) => { const B5 = OC(...BUBBLES[4]!), c = cityPair(s, 1).p, k = smooth(LEAP0, ACT.E, s); return { p: [B5[0] - 14 + k * 3, B5[1] - 5 + k * 22, O_CITY[2] - 4], l: [lerp(B5[0] + 5, c[0], k), lerp(CLOUD_BASE + 6, c[1], k), lerp(B5[2] - 7, c[2], k)], fov: 64 }; }, blend: 0.35 },
  // S12 I was all alone: above the cloud sea they burst up; crane over the pool to read the words under the water
  { t0: ACT.E, t1: W.with, f: (s) => keyed([
    { t: 31.0, p: OC(SANC[0] - 26, SANC[1] + 14, SANC[2] + 44), l: OC(SANC[0] - 14, CLOUD_TOP + 6, SANC[2] + 22), fov: 58 },
    { t: 31.45, p: OC(SANC[0] - 6, SANC[1] + 30, SANC[2] + 26), l: OC(SANC[0], SANC[1], SANC[2] + 6), fov: 56 },
    { t: 32.34, p: OC(SANC[0] + 1, SANC[1] + 24, SANC[2] + 17), l: OC(SANC[0], SANC[1], SANC[2] + 3), fov: 56 },
  ], s) },
  // S13 with the love of my life: the gold wave from her footstep; 180-degree orbit low -> high around the embrace
  { t0: W.with, t1: 35.6, f: (s) => { const C = OC(EMBRACE[0], EMBRACE[1] + 1.6, EMBRACE[2]), k = smooth(W.with, 35.6, s), a = lerp(0.45, 2.35, k), r = lerp(6.5, 10, k), h = lerp(1.6, 6.5, k);
    return { p: [C[0] + Math.cos(a) * r, C[1] + h, C[2] + Math.sin(a) * r + 2], l: vl(C, OC(ARCH_AT[0], ARCH_AT[1] + 12, ARCH_AT[2]), smooth(33.3, 34.6, s) * 0.55), fov: 56 }; }, blend: 0.3 },
  // S14 She's got glitter for skin: close on her as she rises, spiralling up with her
  { t0: 35.6, t1: ACT.N, f: (s) => { const J = cityPair(s, 1).p, k = smooth(35.6, 38.3, s), a = 2.45 + k * 2.6, r = lerp(9, 30, smooth(36.2, 37.4, s)) - smooth(37.85, 38.3, s) * 26;
    const rr = lerp(9, 7.2, smooth(36.0, 37.0, s)) - smooth(37.9, 38.3, s) * 4, hh = lerp(0.5, -3.2, smooth(35.8, 36.6, s));
    return { p: [J[0] + Math.cos(a) * rr, Math.max(OC(0, SANC[1] + 2.6, 0)[1], J[1] + 1.4 + hh), J[2] + Math.sin(a) * rr], l: [J[0], J[1] + 2.6, J[2]], fov: 56 }; }, blend: 0.4 },
  // S15 My radiant beam in the night: pull back from the lamp to the gallery, the beam lights the sea letters; tilt up to
  // the constellation
  { t0: ACT.N, t1: W.I2, f: (s) => {
    const k = smooth(ACT.N, 39.3, s), up = smooth(39.85, 40.5, s) * (1 - smooth(41.3, 42.2, s)), push = smooth(41.4, 42.79, s);
    const c: V3 = [LIGHTHOUSE[0] + lerp(0.6, 3, k), lerp(LAMP[1] + 0.3, GAL_Y + 7, k) - up * 4 - push * 2, LIGHTHOUSE[2] + lerp(-3.4, -36, k) + push * 18];
    return { p: c, l: vl(vl(LAMP, [LIGHTHOUSE[0], GAL_Y - 1, LIGHTHOUSE[2]], smooth(38.45, 39.0, s)), [LIGHTHOUSE[0], 116, LIGHTHOUSE[2] + 40], up), fov: lerp(50, 62, k) - push * 10 };
  } },
  // S16 I don't need no light: the lamp dies, the town blacks out; tight slow circle round their faces lit only by her
  { t0: W.I2, t1: W.to2, f: (s) => { const C: V3 = [LIGHTHOUSE[0], GAL_Y + 1.6, LIGHTHOUSE[2] - 2.6], a = lerp(-0.4, 1.3, smooth(W.I2, W.to2, s)), r = lerp(5.5, 4.2, smooth(W.I2, W.to2, s));
    return { p: [C[0] + Math.sin(a) * r, C[1] + 0.2, C[2] - Math.cos(a) * r], l: [C[0], C[1] + 1.1, C[2]], fov: 56, aperture: 2.2, focus: r }; } },
  // S17-18 to see you: below them looking up as they rise through the three rings; the silence: rush in on her hand
  { t0: W.to2, t1: ACT.F, f: (s) => { const y = riseY(s), k = smooth(47.7, 48.25, s);
    return { p: [LIGHTHOUSE[0] + lerp(7, 1.8, k), y - lerp(9, 1.6, k), LIGHTHOUSE[2] - 3.9 + lerp(9, 2.0, k)], l: [LIGHTHOUSE[0], y + lerp(5, 3.2, k), LIGHTHOUSE[2] - 3.9], fov: lerp(62, 54, k) }; } },
  // S19 SHINE: burst through the cloud sea as the sun erupts; punch out to the whole golden city
  { t0: ACT.F, t1: W.its, f: (s) => { const J = citPair(s, 1).pl.p, k = smooth(48.45, 51.2, s), k2 = smooth(50.6, 52.2, s);
    const near: V3 = [J[0] + 2.6, J[1] - 1.2, J[2] + 5.5], far: V3 = OF(BURST[0] + 26, 46, LANDING[2] + 64);
    const ka = smooth(49.1, 52.1, s), ang = lerp(0.42, -0.5, ka), arc: V3 = OF(Math.sin(ang) * 118, lerp(58, 34, ka), Math.cos(ang) * 118 + 20), back: V3 = OF(BURST[0] - 9, LANDING[1] + 7, LANDING[2] + 16);
    const pArc = vl(vl(near, far, smooth(48.45, 49.2, s)), arc, smooth(49.0, 49.6, s)), p = vl(pArc, back, smooth(51.3, 52.2, s));
    return { p, l: vl(vl([J[0], J[1] + 2.5, J[2] - 4], OF(0, 66, -20), smooth(48.5, 49.4, s)), [J[0], J[1] + 2.5, J[2] - 8], smooth(51.4, 52.2, s)), fov: lerp(60, 54, k) }; } },
  // S20 It's your golden: alongside them gliding up the piano-key bridge, sweeping round them
  { t0: W.its, t1: W.hour1, f: (s) => { const J = citPair(s, -1).pl.p, k = smooth(W.its, W.hour1, s), a = lerp(0.9, -0.9, k), r = lerp(13, 11, k);
    return { p: [J[0] + Math.sin(a) * r, J[1] + lerp(4, 6, k), J[2] + Math.cos(a) * r], l: [J[0], J[1] + 2.2 + k * 8, J[2] - 6 - k * 20], fov: 56 }; }, blend: 0.4 },
  // S21 hour: grand crane up and back, the city framed inside the clock ring
  { t0: W.hour1, t1: W.oh1, f: (s) => { const J = citPair(s, -1).pl.p, k = smooth(W.hour1, W.oh1, s);
    return { p: vl([J[0] + 6, J[1] + 6, J[2] + 12], OF(BRIDGE.x + 70, 92, 220), k), l: vl([J[0], J[1] + 6, J[2] - 20], OF(CLOCK[0], CLOCK[1] - 4, CLOCK[2]), k), fov: lerp(56, 50, k) }; }, blend: 0.4 },
  // S22 (oh): birds lift off the towers; dive back toward the couple
  { t0: W.oh1, t1: FREEZE, f: (s) => { const J = citPair(s, -1).pl.p, k = smooth(W.oh1, FREEZE, s);
    return { p: vl(OF(BRIDGE.x + 70, 92, 220), [J[0] + 5, J[1] + 2.4, J[2] + 9], k * k * (3 - 2 * k)), l: vl(OF(CLOCK[0], CLOCK[1] - 4, CLOCK[2]), [J[0] - 0.8, J[1] + 1.8, J[2]], k), fov: lerp(50, 52, k) }; } },
  // S23 You slow down time: orbit between the frozen droplets; S24 time: push into the big frozen droplet
  { t0: FREEZE, t1: ACT.Z, f: (s) => { const J = citPair(FREEZE, -1).pl.p, C: V3 = [J[0] + 0.85, J[1] + 1.7, J[2]], k = smooth(FREEZE, 63.6, s), a = lerp(0.55, -0.35, k), r = lerp(10.3, 7, k), push = smooth(63.9, 67.4, s);
    const orb: V3 = [C[0] + Math.sin(a) * r, C[1] + 0.8, C[2] + Math.cos(a) * r];
    return { p: vl(orb, [DROPLET[0], DROPLET[1], DROPLET[2] + 0.4], push * push), l: vl(C, DROPLET, smooth(63.6, 64.6, s)), fov: lerp(52, 40, push), aperture: 2.0, focus: lerp(r, 1.5, push) }; } },
  // S25-27 In your golden hour: out of the rear-view mirror, into the car at the overlook, crane up, they drive into the sun
  { t0: ACT.Z, t1: T1, f: (s) => {
    const P0 = parked(ACT.Z), c = parked(s), cw = (l: V3) => carWorld(P0, l), k = smooth(ACT.Z, 68.5, s), k1 = smooth(68.4, 70.5, s), k2 = smooth(70.5, 74.5, s), k3 = smooth(74.4, 78.2, s);
    // 1: pull back from the mirror between the seats; 2: arc up over the windshield to the hood, looking back at their faces;
    // 3: crane up and out over the sea toward the sun where "hour" gathers; 4: keep rising as they drive off
    const a1 = cw([lerp(-0.12, 0, k), lerp(2.12, 2.9, k), lerp(-0.45, -2.2, k)]), arcTop = cw([0.4, 5.2, 1.0]), hood = cw([0.35, 2.95, 2.55]);
    const a2 = k1 < 0.5 ? vl(a1, arcTop, smooth(0, 0.5, k1)) : vl(arcTop, hood, smooth(0.5, 1, k1));
    const high: V3 = [P0.p[0] + 9, P0.p[1] + 12, P0.p[2] + 16], far: V3 = [c.p[0] + 14, c.p[1] + 22, c.p[2] + 30];
    const lift = (v: V3, k: number): V3 => [v[0], v[1] + Math.sin(k * Math.PI) * 7, v[2]];
    const p = k3 > 0 ? vl(high, far, k3) : k2 > 0 ? lift(vl(hood, high, k2), k2) : k1 > 0 ? a2 : a1;
    const faces = cw([-0.05, 2.15, -0.7]), sea: V3 = [P0.p[0] - 26, 10, P0.p[2] - 78], sun: V3 = [c.p[0] - 34, 8, c.p[2] - 80];
    const l = k3 > 0 ? vl(sea, sun, k3) : k2 > 0 ? vl(vl(faces, cw([0, 6, -8]), smooth(69.2, 70.2, s) * 0.22), sea, k2) : k1 > 0 ? vl(cw([0, 2.36, 4]), vl(faces, cw([0, 6, -8]), smooth(69.2, 70.2, s) * 0.22), smooth(0.35, 0.8, k1)) : cw([lerp(-0.125, 0, k), lerp(2.12, 2.36, k), lerp(0.88, 4, k)]);
    return { p, l, fov: k1 > 0 || k2 > 0 ? lerp(54, 50, k2) : lerp(44, 54, k) }; } },
];
SHOTS.sort((a, b) => a.t0 - b.t0);
export const CUTS = [W.sittin, 20.56, ACT.B, ACT.C, W.no1, ACT.D, ACT.E, ACT.N, W.I2, W.to2, ACT.F, ACT.Z];
export function camera(s: number): CamOut {
  let i = 0; for (let k = 0; k < SHOTS.length; k++) if (s >= SHOTS[k]!.t0) i = k;
  const S = SHOTS[i]!, c = S.f(s);
  if (S.blend && i > 0 && s < S.t0 + S.blend) { const P = SHOTS[i - 1]!.f(s), k = smooth(S.t0, S.t0 + S.blend, s); return { ...c, p: vl(P.p, c.p, k), l: vl(P.l, c.l, k), fov: lerp(P.fov, c.fov, k) }; }
  return c;
}
void clamp;
