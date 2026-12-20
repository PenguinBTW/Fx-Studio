// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// icefairy timeline (PURE): measured song map + word times (demucs vocal stem, whisper, onset snap; see
// VioPls/scratch/icerec/REF_ANALYSIS.md), section windows matched to the ICE reference, the camera (one continuous
// spline per section, hard cuts only where ICE cuts: 6.73 flash, 10.92 heart, 33.83 pond) and character tracks.
import { type V3, clamp, smooth } from '../../engine/voxel/core/math';
import { spline } from '../../engine/voxel/core/cine';
import { POSES, lerpPose, type Pose, type Placement } from '../../engine/voxel/core/rig';

export const BAR = 1.9213, BEAT = BAR / 4, DB0 = 0.97;
export const downbeat = (n: number) => DB0 + n * BAR;
/** word onsets (song s) */
export const W = {
  till: 0.04, I: 0.44, fell: 0.82, straight: 1.5, down: 2.68,
  she: 3.55, was: 4.62, a: 6.02, fairy: 6.91,
  her: 8.42, love: 8.97, was2: 9.31, extra: 9.8,
  something: 12.35, straight2: 12.94, out: 13.72, of: 14.08, a2: 14.55, book: 14.71,
  she2: 15.11, had: 15.6, me: 16.0, hooked: 16.6, under: 16.98, her2: 18.01, spell: 18.28,
  I2: 20.8, was3: 21.44, a3: 22.02, daring: 22.25, heart: 23.77, looking: 24.29, for: 24.95, love2: 25.24, to: 25.54, carry: 25.54,
  one: 27.04, look: 28.08, was4: 28.41, all: 28.79, that: 29.1, it: 29.44, took: 29.96,
  she3: 30.37, had2: 30.97, me2: 31.34, hooked2: 31.7, hooked3: 32.75, on: 32.94, a4: 33.53, thrill: 33.63,
  but: 35.42, she4: 36.27, wasnt: 36.76, real: 37.45,
};
export const S = { A: 0, B: 3.3, C: 3.7, D: 6.733, E: 8.6, F: 10.92, G: 13.75, H: 15.0, I: 17.2, J: 20.3, K: 23.7, L: 27.3, M: 30.4, N: 31.3, O: 32.15, P: 33.83, Q: 35.4, END: 40.72 };
export type Section = keyof typeof S;
export const sectionAt = (t: number): Section => { let s: Section = 'A'; for (const k of Object.keys(S) as Section[]) if (k !== 'END' && t >= S[k]) s = k; return s; };

export interface CamOut { p: V3; l: V3; fov: number; roll?: number; aperture?: number; focus?: number; near?: number; shadowExt?: number; shadowAt?: V3 }
interface Key { t: number; p: V3; l: V3; fov: number; roll?: number }
/** Catmull-Rom through keys with time-parameterised segments (keys need not be evenly spaced). */
function keyed(K: Key[], t: number): { p: V3; l: V3; fov: number; roll: number } {
  if (t <= K[0]!.t) return { p: K[0]!.p, l: K[0]!.l, fov: K[0]!.fov, roll: K[0]!.roll ?? 0 };
  const n = K.length - 1; if (t >= K[n]!.t) return { p: K[n]!.p, l: K[n]!.l, fov: K[n]!.fov, roll: K[n]!.roll ?? 0 };
  let i = 0; while (i < n - 1 && t > K[i + 1]!.t) i++;
  const f = (t - K[i]!.t) / (K[i + 1]!.t - K[i]!.t), u = (i + f) / n;
  const P = spline(K.map((k) => k.p), u), Lk = spline(K.map((k) => k.l), u);
  const F = spline(K.map((k) => [k.fov, k.roll ?? 0, 0] as V3), u);
  return { p: P, l: Lk, fov: F[0], roll: F[1] };
}

// ---------------------------------------------------------------- characters
export interface CharState { pl: Placement; pose: Pose; visible: boolean; glow?: number; grounded?: boolean }
const HERO_FALL: Key[] = [
  { t: 0.0, p: [-3, 54, -3], l: [0, 0, 0], fov: 0 }, { t: 0.6, p: [-2, 46, -2], l: [0, 0, 0], fov: 0 }, { t: 1.2, p: [-1, 38, 0], l: [0, 0, 0], fov: 0 },
  { t: 1.65, p: [0.6, 30, 1.8], l: [0, 0, 0], fov: 0 }, { t: 2.12, p: [1.6, 19.2, 1.6], l: [0, 0, 0], fov: 0 }, { t: 2.3, p: [2.3, 18.7, 2.2], l: [0, 0, 0], fov: 0 },
  { t: 2.65, p: [2.5, 12, 4], l: [0, 0, 0], fov: 0 }, { t: 3.05, p: [1.2, 5, 6], l: [0, 0, 0], fov: 0 }, { t: 3.42, p: [0.5, 2.0, 4.6], l: [0, 0, 0], fov: 0 },
];
export function hero(t: number): CharState {
  if (t < 3.42) {
    const k = keyed(HERO_FALL, t), tumble = t * 2.1;
    // last 0.55 s: he turns flat on his back (arms + legs spread) so he slams the glade lying down
    const flatK = smooth(2.87, 3.3, t), spread = { ...POSES.lie(t), armR: [0, 0, 1.4] as [number, number, number], armL: [0, 0, 1.4] as [number, number, number], legR: [0, 0, 0.35] as [number, number, number], legL: [0, 0, -0.35] as [number, number, number] };
    const pose = flatK > 0 ? lerpPose(POSES.fall(t), spread, flatK) : POSES.fall(t);
    pose.tilt = flatK > 0 ? [lerpN(Math.PI * 0.85 + Math.sin(tumble) * 0.35, -1.5, flatK), 0] : [Math.PI * 0.85 + Math.sin(tumble) * 0.35, Math.sin(t * 1.3) * 0.4];
    pose.hip = lerpN(0, -0.63, flatK);
    const onDeck = smooth(2.02, 2.12, t) * (1 - smooth(2.3, 2.45, t));
    if (onDeck > 0) { const lie = POSES.lie(t); lie.armR = [-2.6, 0, 0.4]; lie.armL = [-0.3, 0, 0.9]; const m = lerpPose(pose, lie, onDeck); m.tilt = [lerpN(pose.tilt![0], 1.5, onDeck), 0]; return { pl: { p: [k.p[0], k.p[1] - 1 + onDeck * 0.2, k.p[2]], yaw: Math.PI * 0.6 }, pose: m, visible: true }; }
    return { pl: { p: [k.p[0], k.p[1] - 1, k.p[2]], yaw: Math.PI + Math.sin(t * 0.9) * 0.6 }, pose, visible: true };
  }
  if (t < S.D) {
    // lies on his back on the glade (head toward -z), sits up and reaches for the fairy at 6.1-6.6
    const lie = { ...POSES.lie(t), armR: [0.0, 0, 1.25] as [number, number, number], armL: [0.0, 0, 1.25] as [number, number, number], legR: [0, 0, 0.25] as [number, number, number], legL: [0, 0, -0.1] as [number, number, number] };
    const k = smooth(6.05, 6.5, t);
    const reach = { ...POSES.sit(t), tilt: [-0.35, 0] as [number, number], armR: [-2.3, 0, 0.2] as [number, number, number], armL: [-1.2, 0, 0.3] as [number, number, number], head: [-0.4, 0, 0] as [number, number, number] };
    const bounce = t < 3.75 ? Math.max(0, Math.sin(Math.min(1, (t - 3.42) / 0.3) * Math.PI)) * 0.35 : 0;
    const land = lerpPose(lie, reach, k);
    return { pl: { p: [0.5, 1 + bounce, 4.6 - k * 0.6], yaw: Math.PI }, pose: land, visible: true, grounded: bounce < 0.01 };
  }
  if (t < S.E) { const p = POSES.hug(t); p.head = [-0.55, 0.3, 0]; return { pl: { p: [-0.3, 1.0 + smooth(7.6, 8.6, t) * 0.6, 4.2], yaw: Math.PI * 0.92 }, pose: p, visible: true }; }
  if (t < S.F) { const y = 1.6 + smooth(8.6, 10.6, t) * 9.5; const p = POSES.holdHand(t, 1); p.legR = [0.25, 0, 0.1]; p.legL = [-0.15, 0, -0.05]; p.head = [-0.3, 0.2, 0]; return { pl: { p: [-0.6 + smooth(8.6, 10.6, t) * 0.4, y, 4.0], yaw: Math.PI * 0.88 }, pose: p, visible: true }; }
  return { pl: { p: [0, -100, 0], yaw: 0 }, pose: POSES.stand(0), visible: false };
}
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
export function fairy(t: number): CharState {
  if (t < 3.9) return { pl: { p: [0, -50, 0], yaw: 0 }, pose: POSES.stand(t), visible: false };
  if (t < 6.56) {
    const d = smooth(3.9, 5.2, t), m = smooth(5.3, 6.4, t);
    const p: V3 = [0.6 + Math.sin(t * 2.2) * 0.15 - m * 0.9, lerpN(15, 2.4, d) + Math.sin(t * 3) * 0.12 - m * 0.2, lerpN(-4.5, -3.5, d) + m * 6.2];
    const pose = { ...POSES.stand(t), armR: [-0.3, 0, 0.6] as [number, number, number], armL: [-0.3, 0, 0.6] as [number, number, number], legR: [0.2, 0, 0.05] as [number, number, number], legL: [-0.1, 0, -0.05] as [number, number, number] };
    if (m > 0) { pose.armR = [-1.4 * m - 0.3, 0, 0.3]; pose.body = [0.25 * m, 0, 0]; }
    return { pl: { p, yaw: 0 }, pose, visible: true, glow: 1 };
  }
  if (t < S.D) return { pl: { p: [0, -50, 0], yaw: 0 }, pose: POSES.stand(t), visible: false };
  if (t < S.E) { const p = POSES.hug(t); p.legR = [0.35, 0, 0.05]; p.legL = [0.1, 0, -0.05]; return { pl: { p: [0.5, 1.9 + Math.sin(t * 2.5) * 0.08 + smooth(7.6, 8.6, t) * 0.6, 4.0], yaw: -0.25 }, pose: p, visible: true, glow: 0.25 }; }
  if (t < S.F) { const y = 2.6 + smooth(8.6, 10.6, t) * 9.5; const p = POSES.holdHand(t, -1); p.legR = [0.4, 0, 0.05]; p.legL = [0.15, 0, -0.05]; p.armL = [-2.2, 0, 0.3]; return { pl: { p: [0.6, y + Math.sin(t * 2.5) * 0.1, 3.9], yaw: -0.3 }, pose: p, visible: true, glow: 0.25 }; }
  return { pl: { p: [0, -100, 0], yaw: 0 }, pose: POSES.stand(0), visible: false };
}

// ---------------------------------------------------------------- camera
const CAM_A: Key[] = [
  { t: 0.0, p: [-4, 57, 14], l: [-1, 49, -8], fov: 54 },
  { t: 0.6, p: [-4.5, 53, 14], l: [-1, 44, -7], fov: 54 },
  { t: 1.2, p: [-5.5, 47, 15], l: [0, 37, -4], fov: 55 },
  { t: 1.6, p: [-6, 41, 15.5], l: [1, 31, -2], fov: 56 },
  { t: 2.2, p: [-6, 29.5, 13], l: [3, 25, -1], fov: 58 },
  { t: 2.6, p: [-6, 22, 16.5], l: [2, 11, 2], fov: 60 },
  { t: 3.0, p: [-2, 11, 16], l: [1, 4, 3], fov: 60 },
  { t: 3.3, p: [2.0, 2.8, 11.6], l: [0.5, 1.2, 3.0], fov: 62 },
  { t: 3.7, p: [1.8, 3.0, 10.6], l: [0.4, 1.3, 1.5], fov: 62 },
  { t: 4.6, p: [1.1, 4.3, 9.6], l: [0.4, 1.5, 0.0], fov: 58 },
  { t: 5.7, p: [0.4, 4.0, 9.0], l: [0.2, 1.8, 0.0], fov: 58 },
  { t: 6.733, p: [-0.4, 3.4, 8.2], l: [0.0, 2.0, 0.0], fov: 58 },
];
const CAM_D: Key[] = [
  { t: 6.733, p: [1.6, 2.6, 7.6], l: [0.2, 3.4, 3.8], fov: 70 },
  { t: 7.6, p: [-4.2, 3.6, 8.8], l: [0.2, 3.5, 3.8], fov: 66 },
  { t: 8.6, p: [2.8, 2.8, 12.8], l: [0.2, 3.8, 3.8], fov: 64 },
];
const CAM_E: Key[] = [
  { t: 8.6, p: [1.8, 2.8, 12.8], l: [0.2, 3.8, 3.8], fov: 64 },
  { t: 9.3, p: [3.0, 5.5, 14.0], l: [0.2, 6.8, 3.8], fov: 62, roll: -0.14 },
  { t: 10.0, p: [3.2, 10.5, 14.5], l: [0, 11.2, 3.8], fov: 58, roll: -0.22 },
  { t: 10.6, p: [1.6, 12.8, 13.8], l: [0, 12.4, 3.8], fov: 56, roll: -0.06 },
  { t: 10.92, p: [0.4, 12.6, 9.5], l: [0, 12.4, 3.8], fov: 60, roll: 0 },
];
const mixCam = (a: CamOut, b: CamOut, k: number): CamOut => { const L = (x: number, y: number) => x + (y - x) * k, V = (x: V3, y: V3): V3 => [L(x[0], y[0]), L(x[1], y[1]), L(x[2], y[2])]; return { ...b, p: V(a.p, b.p), l: V(a.l, b.l), fov: L(a.fov, b.fov), roll: L(a.roll ?? 0, b.roll ?? 0), focus: L(a.focus ?? 10, b.focus ?? 10), aperture: L(a.aperture ?? 1.5, b.aperture ?? 1.5) }; };
/** travel-through blends where two camera programs meet (no hard cut: ICE keeps one take) */
const BLENDS: [number, number][] = [[30.3, 30.62], [35.35, 36.05]];
export function camera(t: number): CamOut {
  for (const [a, b] of BLENDS) if (t > a && t < b) { const k = smooth(a, b, t); return mixCam(camera0(a), camera0(b), k * k * (3 - 2 * k) * 0 + k); }
  return camera0(t);
}
function camera0(t: number): CamOut {
  const s = sectionAt(t);
  if (t < S.D) { const k = keyed(CAM_A, t); const near = t > 3.3; return { ...k, aperture: near ? 2.6 : 1.6, focus: near ? Math.max(3, dist(k.p, hero(t).pl.p) * 0.95) : Math.max(8, dist(k.p, hero(t).pl.p)), shadowExt: t < 3.3 ? 70 : 30, shadowAt: t < 3.3 ? [0, 30, 0] : [0, 2, 1] }; }
  if (t < S.E) { const k = keyed(CAM_D, t); return { ...k, aperture: 2.8, focus: dist(k.p, [0.2, 3, 4]), shadowExt: 24, shadowAt: [0, 2, 2] }; }
  if (t < S.F) { const k = keyed(CAM_E, t); return { ...k, aperture: 2.2, focus: dist(k.p, [0, hero(t).pl.p[1] + 1, 4]), shadowExt: 30, shadowAt: [0, 6, 3] }; }
  if (t < S.J) { const k = keyed(CAM_F, t); const inV = t < 13.7, inShaft = t > 18.2;
    const foc = inV ? Math.max(6, k.p[2] - (O_DESK[2] - 11)) : inShaft ? Math.max(10, k.p[1] - heroFI(t).pl.p[1]) : dist(k.p, k.l) * 0.95;
    return { ...k, aperture: inV ? 2.2 : inShaft ? 1.6 : 1.8, focus: foc, near: inShaft ? 0.3 : 0.2, shadowExt: inV ? 50 : inShaft ? 40 : 150, shadowAt: inV ? D(0, 8, 5) : inShaft ? D(0, Math.max(-150, k.p[1] - 30), 2) : D(0, 0, 0) }; }
  if (t < S.O) return camJN(t);
  return camOQ(t);
  void s;
}
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const CUTS = [S.D, S.F, S.P];
// ---------------------------------------------------------------- J-N: portal tunnel, stage + moon, checker path, sky island, sky heart
export const O_STAGE: V3 = [6000, 0, 0];
const ST = (x: number, y: number, z: number): V3 => [O_STAGE[0] + x, O_STAGE[1] + y, O_STAGE[2] + z];
export const PX = 424; // the checker path / island live far from the stage: the moon leap is a real scene change
export const ISLE = { c: [PX, -270] as [number, number], r: 60, top: 6, mazeRows: 40 };
export const MAZE_C: V3 = [PX, 7, -270 + 8 - 20];
export const MOON: V3 = [14, 14, -50];
/** hero position along the J-L route (stage local) */
export function heroRoute(t: number): { p: V3; yaw: number; gait: 'walk' | 'run' | 'jump' | 'stand'; ph: number } {
  if (t < 21.35) { const u = (t - 20.3) / 1.05, z = -28 + u * 24; return { p: [0, 0, z], yaw: 0, gait: 'walk', ph: (t - 20.3) * 1.9 }; }
  if (t < 22.55) { const u = (t - 21.35) / 1.2, x = u * 14; return { p: [x, 0, -4], yaw: Math.PI / 2, gait: 'walk', ph: (t - 21.35) * 1.9 }; }
  // the leap INTO the moon: turn to it, three running steps, take off at the deck edge, fly up into the disc
  if (t < 23.72) { const u = (t - 22.55) / 1.17, run = Math.min(1, u / 0.3), fly = Math.max(0, (u - 0.3) / 0.7);
    const z = -4 - run * 2.5 - fly * (MOON[2] + 6.5 - 4), y = fly > 0 ? Math.sin(fly * Math.PI * 0.62) * 9 + fly * 2 : 0;
    return { p: [14, y, z], yaw: Math.PI, gait: fly > 0 ? 'jump' : 'run', ph: (t - 22.55) * 2.6 }; }
  if (t < 26.3) { const z = -8 - (t - 23.72) * 21; return { p: [PX, 0, z], yaw: Math.PI, gait: 'run', ph: (t - 23.55) * 2.6 }; }
  if (t < 27.4) { const z = lerpN(-8 - 2.58 * 21, -214, smooth(26.3, 27.4, t)), y = z < -120 ? Math.min(6, Math.round(-(z + 120) * 0.12)) : 0; return { p: [PX, y, z], yaw: Math.PI, gait: 'run', ph: (t - 23.55) * 2.6 }; }
  if (t < 30.0) { const u = (t - 27.4) / 2.6, z = lerpN(-214, MAZE_C[2] + 4, smooth(0, 1, u) * 0.7 + u * 0.3); return { p: [PX, ISLE.top + 1, z], yaw: Math.PI, gait: 'walk', ph: (t - 27.4) * 2 }; }
  return { p: [PX, ISLE.top + 1, MAZE_C[2] + 4], yaw: Math.PI, gait: 'stand', ph: 0 };
}
export function heroJN(t: number): CharState {
  if (t < S.J || t >= S.M) return { pl: { p: [0, -999, 0], yaw: 0 }, pose: POSES.stand(0), visible: false };
  const R = heroRoute(t), pose = R.gait === 'walk' ? POSES.walk(R.ph) : R.gait === 'run' ? POSES.run(R.ph) : R.gait === 'jump' ? POSES.leap(0.9) : POSES.lookUp(t);
  return { pl: { p: ST(R.p[0], R.p[1] + 1, R.p[2]), yaw: R.yaw }, pose, visible: true, grounded: R.gait !== 'jump' };
}
export function fairyJN(t: number): CharState {
  if (t < 27.3 || t >= S.M) return { pl: { p: [0, -999, 0], yaw: 0 }, pose: POSES.stand(0), visible: false };
  const h = heroRoute(t).p, lead = 16 - smooth(28.5, 30.0, t) * 12, p = POSES.fly(t); p.tilt = [0.9, 0];
  const z = Math.max(MAZE_C[2] - 2, h[2] - lead);
  return { pl: { p: ST(PX + Math.sin(t * 1.7) * 1.5, ISLE.top + 5 + Math.sin(t * 2.3) * 0.6, z), yaw: Math.PI }, pose: p, visible: true, glow: 0.3 };
}
/** the puffy heart (rigid, stage local): rises out of the maze centre 29.9 -> into the sky, spins edge-on at night */
export function heartPose(t: number): { p: V3; yaw: number; s: number; sy: number; visible: boolean } {
  if (t < 29.9 || t >= S.O) return { p: [0, 0, 0], yaw: 0, s: 1, sy: 1, visible: false };
  // inflates out of the maze clearing while the red border streams into it (29.9-30.35), lifts off in a burst, spins into night, drops into the sea
  const inflate = smooth(29.9, 30.35, t), lift = Math.max(0, t - 30.35), drop = smooth(31.8, 32.15, t);
  const y = MAZE_C[1] + 0.5 + lift * 24 - lift * lift * 2.2 - drop * 40;
  return { p: [MAZE_C[0], y, MAZE_C[2]], yaw: t < 31.3 ? Math.sin(t * 2.2) * 0.4 : (t - 31.3) * 3.4, s: 0.85 + 0.15 * inflate, sy: 0.06 + 0.94 * inflate, visible: true };
}
const CAM_J: Key[] = [
  { t: 20.3, p: ST(0.6, 2.4, -12), l: ST(0, 1.8, -30), fov: 72 },
  { t: 20.9, p: ST(0.8, 1.9, -3), l: ST(0, 1.8, -20), fov: 66 },
  { t: 21.4, p: ST(2.5, 1.5, 7), l: ST(4, 2.6, -6), fov: 62 },
  { t: 21.9, p: ST(6, 1.4, 9.5), l: ST(9, 3.0, -6), fov: 62 },
  { t: 22.45, p: ST(20, 2.6, 8), l: ST(13, 9, -40), fov: 60 },
  { t: 23.0, p: ST(15, 3.6, 3), l: ST(14, 11, -50), fov: 58 },
  { t: 23.45, p: ST(14.2, 8, -16), l: ST(14, 13, -50), fov: 60 },
  { t: 23.72, p: ST(14, 13, -42), l: ST(14, 14, -52), fov: 66 },
];
export function camJN(t: number): CamOut {
  if (t < S.K) { const k = keyed(CAM_J, t), h = heroJN(t).pl.p; return { ...k, aperture: 2.2, focus: dist(k.p, h), shadowExt: 50, shadowAt: ST(10, 0, -10) }; }
  if (t < S.L) {
    // follow behind the runner (windowed smoothing of the route), rising to a high top-down at the dash
    const sm = (tt: number) => heroRoute(Math.max(23.72, tt)).p; let c: V3 = [0, 0, 0]; for (let i = 0; i < 10; i++) { const q = sm(t - i * 0.03); c = [c[0] + q[0] / 10, c[1] + q[1] / 10, c[2] + q[2] / 10]; }
    const up = smooth(26.2, 27.3, t), back = 5.5 - up * 0.5, hgt = 2.6 + up * 34 + Math.sin(t * 2.1) * 0.4, side = (-1.6 + Math.sin(t * 1.4) * 1.2) * (1 - up);
    const p = ST(c[0] + side, c[1] + hgt, c[2] + back), l = ST(c[0] + 0.5, c[1] + 2.0 - up * 4, c[2] - 14 - up * 10);
    return { p, l, fov: 64 + up * 6, roll: -0.04 * (1 - up), aperture: 1.6, focus: dist(p, ST(c[0], c[1] + 1, c[2])), shadowExt: 60, shadowAt: ST(c[0], c[1], c[2] - 20) };
  }
  if (t < S.M) {
    const h = heroRoute(t).p, u = smooth(S.L, 30.3, t), hgt = 22 + smooth(27.6, 30.35, t) ** 2 * 52, ahead = 10 + u * 10, c: V3 = [PX, ISLE.top, lerpN(h[2], MAZE_C[2], smooth(28.8, 30.2, t))];
    const p = ST(c[0] + 0.5, c[1] + hgt, c[2] - ahead + 10 * (1 - u)), l = ST(c[0], c[1], c[2] - ahead - 2);
    return { p, l, fov: 58, roll: (t - S.L) * 0.05, aperture: 0.8, focus: hgt, shadowExt: 160, shadowAt: ST(PX, ISLE.top, c[2]) };
  }
  // M/N: beside the rising heart (day -> night)
  const H = heartPose(t), hp = ST(H.p[0], H.p[1] + 6, H.p[2]), a = (t - S.M) * 1.1;
  const fall = smooth(31.8, 32.15, t), p: V3 = [hp[0] - 9.5 * Math.sin(a), hp[1] - 0.5 + (t - S.M) * 2.5 + fall * 6, hp[2] + 9.5 * Math.cos(a)];
  return { p, l: hp, fov: 54, aperture: 1.4, focus: dist(p, hp), shadowExt: 40, shadowAt: hp };
}
// ---------------------------------------------------------------- O-Q: reef, pond, POV ending
export const O_REEF: V3 = [12000, 0, 0];
export const O_POND: V3 = [15000, 0, 0];
const RF = (x: number, y: number, z: number): V3 => [O_REEF[0] + x, O_REEF[1] + y, O_REEF[2] + z];
const PD = (x: number, y: number, z: number): V3 => [O_POND[0] + x, O_POND[1] + y, O_POND[2] + z];
/** the hooked heart: reef (on the hook, pulled up) then the pond (out of the water) */
export function hookHeart(t: number): { p: V3; yaw: number; visible: boolean; frame: 'reef' | 'pond' } {
  if (t >= S.O && t < S.P) { const y = 10 + (1 - smooth(32.15, 32.55, t)) * 26 + Math.sin(t * 1.4) * 0.4 + smooth(32.9, 33.83, t) * 17; return { p: RF(0, y, 0), yaw: Math.sin(t * 0.9) * 0.35, visible: true, frame: 'reef' }; }
  if (t >= S.P && t < 36.2) { const y = -3 + smooth(S.P, 34.7, t) * 10 + Math.max(0, t - 35.0) * 14; return { p: PD(-1.5, y, -3), yaw: Math.sin(t * 1.2) * 0.3, visible: true, frame: 'pond' }; }
  return { p: [0, -999, 0], yaw: 0, visible: false, frame: 'pond' };
}
export function fairyPQ(t: number): CharState {
  if (t < S.P) return { pl: { p: [0, -999, 0], yaw: 0 }, pose: POSES.stand(0), visible: false };
  const p = POSES.holdUp(t); p.armR = [-2.2 + Math.min(0.9, Math.max(0, (t - 34.3) * 1.2)), 0.2, 0.15]; p.head = [-0.35 + smooth(35.0, 35.6, t) * 0.4, -0.3, 0];
  return { pl: { p: PD(4.5, 0.75, -0.5), yaw: -Math.PI * 0.62 + smooth(35.0, 35.8, t) * 0.7 }, pose: p, visible: t < 36.4, glow: t > 35.5 ? 0.6 + smooth(35.5, 36.3, t) * 2.4 : 0.6 };
}
export function heroPQ(t: number): CharState {
  if (t < S.Q) return { pl: { p: [0, -999, 0], yaw: 0 }, pose: POSES.stand(0), visible: false };
  const p = POSES.stand(t), k = smooth(35.6, 37.4, t); p.armR = [-1.3 - k * 0.3, 0.3 - k * 0.1, 0.0]; p.head = [0, 0, 0]; p.body = [0.12 * k, 0, 0];
  return { pl: { p: PD(-3.0, 1, 7.6), yaw: Math.atan2(7.5, -8.1) }, pose: p, visible: true };
}
export function camOQ(t: number): CamOut {
  if (t < S.P) {
    const K: Key[] = [{ t: 32.15, p: RF(18, 4, 20), l: RF(0, 10, 0), fov: 56 }, { t: 32.7, p: RF(4, 7, 13), l: RF(0, 11, 0), fov: 56 }, { t: 33.3, p: RF(-8, 5, 8), l: RF(0, 22, 0), fov: 60 }, { t: 33.83, p: RF(-10, 9, 9), l: RF(0, 28, 0), fov: 66 }];
    const k = keyed(K, t), hh = hookHeart(t).p, lk = smooth(32.15, 32.35, t) * (1 - smooth(33.2, 33.6, t)); k.l = [k.l[0] + (hh[0] - k.l[0]) * lk, k.l[1] + (hh[1] + 2.6 - k.l[1]) * lk, k.l[2] + (hh[2] - k.l[2]) * lk]; return { ...k, aperture: 2.0, focus: dist(k.p, hh), shadowExt: 50, shadowAt: RF(0, 4, 0) };
  }
  if (t < S.Q) { const K: Key[] = [{ t: 33.83, p: PD(0.5, 1.4, 11.5), l: PD(1.6, 4.0, -2), fov: 56 }, { t: 35.4, p: PD(0.8, 2.0, 10.0), l: PD(3, 3.0, -1), fov: 56 }]; const k = keyed(K, t); return { ...k, aperture: 2.6, focus: dist(k.p, PD(1, 4, -2)), shadowExt: 30, shadowAt: PD(0, 0, -2) }; }
  const K: Key[] = [{ t: 35.4, p: PD(-3.5, 2.72, 7.9), l: PD(4.5, 2.3, -0.5), fov: 62 }, { t: 40.72, p: PD(-3.2, 2.7, 7.6), l: PD(4.5, 2.5, -0.5), fov: 56 }];
  const k = keyed(K, t); k.p = [k.p[0] + Math.sin(t * 0.9) * 0.05, k.p[1] + Math.sin(t * 1.3) * 0.04, k.p[2]]; k.l = [k.l[0], k.l[1] + Math.sin(t * 0.7) * 0.12, k.l[2] + Math.sin(t * 0.5) * 0.15]; return { ...k, aperture: 2.4, focus: dist(k.p, PD(6.5, 2.4, 0.8)), near: 0.05, shadowExt: 24, shadowAt: PD(2, 0, 3) };
}

// ---------------------------------------------------------------- F-I: pop-up village on the book, desk, shaft
export const O_DESK: V3 = [3000, 0, 0];
const D = (x: number, y: number, z: number): V3 => [O_DESK[0] + x, O_DESK[1] + y, O_DESK[2] + z];
const CAM_F: Key[] = [
  { t: 10.92, p: D(0, 15, 3), l: D(0, 15.5, -14), fov: 70 },
  { t: 11.0, p: D(0, 14.5, 5), l: D(0, 15.5, -14), fov: 68 },
  { t: 11.6, p: D(0, 13.5, 10), l: D(0, 15, -14), fov: 64 },
  { t: 12.4, p: D(0.3, 13, 15), l: D(0, 14.5, -14), fov: 62 },
  { t: 13.0, p: D(0, 13.5, 19), l: D(0, 14, -14), fov: 62 },
  { t: 13.5, p: D(0, 15, 31), l: D(0, 14, -14), fov: 64 },
  { t: 13.78, p: D(0, 26, 44), l: D(0, 12, -10), fov: 60 },
  { t: 14.1, p: D(-5, 56, 78), l: D(0, 8, -2), fov: 52 },
  { t: 14.55, p: D(-10, 84, 108), l: D(0, 4, -2), fov: 50 },
  { t: 15.0, p: D(-8, 78, 100), l: D(2, 4, -2), fov: 50 },
  { t: 15.4, p: D(-40, 76, 96), l: D(2, 6, -2), fov: 52 },
  { t: 16.0, p: D(-6, 70, 102), l: D(4, 6, -2), fov: 52 },
  { t: 16.7, p: D(34, 72, 80), l: D(6, 6, 0), fov: 52 },
  { t: 17.25, p: D(2, 64, 56), l: D(1, 6, 2), fov: 54 },
  { t: 17.65, p: D(0.5, 60, 40), l: D(0, 4, 2), fov: 54 },
  { t: 18.0, p: D(0.3, 34, 14), l: D(0, -10, 2), fov: 60 },
  { t: 18.3, p: D(0.2, 5, 3.2), l: D(0, -40, 2), fov: 64 },
  { t: 18.8, p: D(0.1, -16, 2.5), l: D(0, -70, 2), fov: 66 },
  { t: 19.5, p: D(0, -36, 2.3), l: D(0, -70, 2), fov: 66 },
  { t: 20.12, p: D(0, -52, 2.15), l: D(0, -70, 2), fov: 66 },
  { t: 20.3, p: D(0, -68.6, 2.1), l: D(0, -85, 2), fov: 70 },
];
export function heroFI(t: number): CharState {
  if (t >= 11.0 && t < 13.9) { const p = POSES.holdHand(t, 1); p.head = [-0.1, 0.25, 0]; return { pl: { p: D(-0.9, 9, -10.2), yaw: 0.15 }, pose: p, visible: true, grounded: true }; }
  if (t >= 17.55 && t < 20.3) { const u = Math.min(1, (t - 17.55) / 1.55), y = 6 - (1 - Math.pow(1 - u, 1.6)) * 66 - smooth(19.6, 20.27, t) * 7; const p = POSES.fall(t); p.armR = [-2.4, 0, 1.3]; p.armL = [-2.4, 0, 1.3]; p.legR = [0.3, 0, 0.35]; p.legL = [0.3, 0, -0.35]; return { pl: { p: D(Math.sin(t * 1.3) * 0.8, y, 2 + Math.cos(t * 1.1) * 0.8), yaw: t * 1.8 }, pose: { ...p, tilt: [-1.45, 0] }, visible: true }; }
  return { pl: { p: [0, -999, 0], yaw: 0 }, pose: POSES.stand(0), visible: false };
}
export function fairyFI(t: number): CharState {
  if (t >= 11.0 && t < 13.9) { const p = POSES.holdHand(t, -1); p.head = [-0.05, -0.25, 0]; return { pl: { p: D(0.9, 9.4 + Math.sin(t * 2.4) * 0.08, -10.2), yaw: -0.15 }, pose: p, visible: true, glow: 0.2 }; }
  return { pl: { p: [0, -999, 0], yaw: 0 }, pose: POSES.stand(0), visible: false };
}
void clamp;
