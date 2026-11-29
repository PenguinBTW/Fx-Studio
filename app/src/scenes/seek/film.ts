// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEK one clock: every cut, camera move and story cue is a pure function of t (seconds). Scene and sound read this.
// three.js coordinates: count wall at z = -2.6, wardrobe doors at z = +1.4 (you are behind them at z ≈ 1.6).
import { clamp, lerp, sstep, noise1 } from './lib/math';

export type V3 = [number, number, number];
/** story time runs 40.5 s; the film plays it in 35.0. Each row maps a film span onto a story span [f0, f1, s0, s1]:
 *  a 0.55 s flash of the eye first (a flash-forward, so it has no inverse), the count told at 1.8x, the head turn at 1.2x,
 *  the crawl-out and the door tightened, the lunge stretched so it reads, then after 0.25 s of black it smashes back into the count. */
const SEG: [number, number, number, number][] = [];
{ let f = 0; for (const [s0, s1, d] of [[17.0, 17.35, 0.55], [0, 6.6, 3.1], [6.6, 9.0, 2.0], [9.0, 12.2, 3.6], [12.2, 23.45, 12.05], [24.6, 27.0, 2.4], [27.0, 30.0, 2.8], [30.0, 32.4, 2.35], [32.4, 34.4, 1.05], [34.4, 34.9, 0.9], [35.5, 36.25, 1.55], [36.25, 36.6, 0.45], [36.6, 37.1, 0.75], [39.0, 40.5, 1.45]] as [number, number, number][]) { SEG.push([f, f + d, s0, s1]); f += d; } }
const INV = SEG.slice(1);                       // the flash-forward is not where the story happens
const at = (g: [number, number, number, number], t: number) => g[2] + (t - g[0]) * (g[3] - g[2]) / (g[1] - g[0]);
const ta = (g: [number, number, number, number], s: number) => g[0] + (s - g[2]) * (g[1] - g[0]) / (g[3] - g[2]);
export const STORY_END = 40.5, FILM_END = SEG[SEG.length - 1]![1];
export const story = (t: number) => { if (t < 0) return at(SEG[1]!, t + SEG[1]![0] - SEG[0]![0]) - at(SEG[1]!, SEG[1]![0]); for (const g of SEG) if (t < g[1]) return at(g, t); return at(SEG[SEG.length - 1]!, t); };
export const film = (s: number) => { if (s < 0) return ta(INV[0]!, s); for (let i = 0; i < INV.length; i++) { const g = INV[i]!; if (s < g[3]) return s >= g[2] ? ta(g, s) : INV[i - 1]![1]; } return ta(INV[INV.length - 1]!, s); };
/** film seconds per story second at story time s */
export const rate = (s: number) => { for (const g of INV) if (s >= g[2] && s < g[3]) return (g[1] - g[0]) / (g[3] - g[2]); return 1; };
/** tally scratch times: #7 is at 0.15 (frame 0 is mid-count); #6 at the end loops into it */
export const CUE = {
  scratch: [0.15, 2.05, 3.85, 5.45] as number[],      // 7, 8, 9, 10 (10 is the long diagonal strike)
  listen: 4.3, silence: 6.2, headTurn: 6.75, bodyTurn: 8.3,
  stand: 9.0, steps: [9.7, 10.5, 11.2] as number[], fold: 11.5, underBed: 12.2, rise: 13.6,
  approach: [14.1, 14.75] as number[], fingers: 15.5, part: 16.6, eyeOpen: 16.9, blink: 18.0, close: 18.4, away: 18.8,
  lookDown: 19.3, torches: 19.9, turnBack: 21.6, backOpen: 21.75, crawl: 24.0, gap: 26.4,
  underBedPov: 27.0, doorsOpen: 27.8, crawlOut: 30.0, lookBack: 31.0, gone: 31.4, doorTally: 32.4, reach: 33.6,
  creak: 34.4, lookUp: 34.7, ceiling: 35.0, lunge: 36.25, black: 36.6, loop: 39.0, scratchEnd: 38.9,
};
export interface Shot { id: string; t0: number; t1: number; pos: [V3, V3]; look: [V3, V3]; fov: [number, number]; shake: number; ease?: [number, number]; track?: [string, number, number]; ex?: number; rel?: [string, number, number, number?, number?] }
const W = (x: number, y: number, z: number): V3 => [x, y, z];
const EYE = W(-0.3, 1.2, 1.6);                 // crouched in the wardrobe
export const SHOTS: Shot[] = [
  { id: 's1_count7', t0: 0, t1: 1.9, pos: [W(-0.3, 1.46, 1.72), W(-0.29, 1.47, 1.68)], look: [W(0.5, 2.0, -2.6), W(0.52, 2.0, -2.6)], fov: [22, 20], shake: 1, track: ['head', 0.85, 0.85], ex: 2.6 },
  { id: 's2_nail8', t0: 1.9, t1: 3.6, pos: [W(1.45, 2.3, -1.6), W(1.4, 2.27, -1.65)], look: [W(0.4, 1.95, -2.45), W(0.4, 1.95, -2.45)], fov: [58, 52], shake: 1.4, track: ['head', 1, 1], ex: 1.8 },
  { id: 's3_listen9', t0: 3.6, t1: 5.2, pos: [W(0.25, 0.45, -0.5), W(0.24, 0.5, -0.55)], look: [W(0.4, 1.9, -2.3), W(0.4, 1.95, -2.3)], fov: [46, 42], shake: 1, track: ['head', 1, 1], ex: 1.6 },
  { id: 's4_strike10', t0: 5.2, t1: 6.6, pos: [W(-0.3, 1.2, 1.70), W(-0.3, 1.2, 1.69)], look: [W(0.45, 1.75, -2.6), W(0.45, 1.75, -2.6)], fov: [30, 27], shake: 0.8, track: ['head', 0.7, 0.7], ex: 1.6 },
  { id: 's5_turn', t0: 6.6, t1: 7.75, pos: [W(1.1, 1.7, 0.2), W(1.05, 1.72, 0.1)], look: [W(0.4, 2.0, -2.3), W(0.4, 2.0, -2.3)], fov: [40, 30], shake: 1.2, track: ['head', 1, 1], ex: 1.8 },
  { id: 's5b_tallies', t0: 7.75, t1: 9.0, pos: [W(-0.24, 1.36, 1.45), W(-0.24, 1.38, 1.40)], look: [W(0.62, 1.6, -2.6), W(0.62, 1.62, -2.6)], fov: [14, 10], shake: 1.6, track: ['nail_index', 1, 1], ex: 1.8 },
  { id: 's6_unfold', t0: 9.0, t1: 11.4, pos: [W(1.68, 1.12, 1.1), W(1.62, 1.08, 0.98)], look: [W(0.2, 1.4, -1.2), W(-0.4, 1.3, -0.6)], fov: [62, 58], shake: 0.8, track: ['chest', 0.5, 0.6] },
  { id: 's7_underbed', t0: 11.4, t1: 13.6, ex: 3.4, pos: [W(-0.12, 0.62, 1.62), W(-0.12, 0.6, 1.6)], look: [W(-1.3, 0.35, 0.2), W(-1.35, 0.3, 0.3)], fov: [34, 30], shake: 1, track: ['head', 0.9, 0.9] },
  { id: 's8_rise', t0: 13.6, t1: 15.4, pos: [W(-0.3, 1.2, 1.7), W(-0.3, 1.2, 1.72)], look: [W(-0.9, 1.9, 0.0), W(0.0, 1.8, 0.6)], fov: [46, 54], shake: 1.6, track: ['head', 0.8, 0.8], ex: 2.0 },
  { id: 's9_eye', t0: 15.4, t1: 18.4, pos: [W(-0.34, 1.24, 1.70), W(-0.34, 1.25, 1.72)], look: [W(-0.34, 1.3, 1.2), W(-0.34, 1.32, 1.2)], fov: [58, 38], shake: 1.8, track: ['eye', 1, 1], ex: 0.75 },
  { id: 's10_away', t0: 18.4, t1: 19.2, pos: [W(-0.34, 1.24, 1.70), W(-0.36, 1.16, 1.66)], look: [W(-0.34, 1.3, 1.2), W(-0.2, 1.5, -0.6)], fov: [52, 50], shake: 1.2, track: ['head', 0.6, 0] },
  { id: 's11_torches', t0: 19.2, t1: 21.6, pos: [W(-0.28, 1.1, 1.66), W(0.02, 0.92, 1.7)], look: [W(0.05, 0.4, 1.3), W(0.0, 0.08, 1.75)], fov: [52, 56], shake: 0.9 },
  { id: 's12_back', t0: 21.6, t1: 24.0, pos: [W(0.0, 0.62, 1.62), W(0.0, 0.66, 2.3)], look: [W(0.25, 0.5, 2.3), W(0.0, 0.66, 4.0)], fov: [72, 56], shake: 1, ex: 2.2 },
  { id: 's13_coats', t0: 24.0, t1: 27.0, pos: [W(0.0, 0.7, 2.3), W(0.0, 0.62, 5.6)], look: [W(0.0, 0.68, 4.0), W(0.0, 0.55, 8.0)], fov: [58, 60], shake: 1.5, ex: 2.0 },
  { id: 's14_underpov', t0: 27.0, t1: 30.0, pos: [W(-1.15, 0.12, 0.15), W(-1.12, 0.12, 0.1)], look: [W(-0.4, 0.3, 1.4), W(-0.38, 0.32, 1.4)], fov: [58, 54], shake: 0.8, track: ['shinL', 0.25, 0.25], ex: 3.0 },
  { id: 's15_out', t0: 30.0, t1: 32.4, pos: [W(-0.9, 0.5, -0.9), W(1.2, 1.55, -1.5)], look: [W(0.2, 0.9, -1.4), W(0.0, 1.0, 1.4)], fov: [54, 50], shake: 2, ease: [0, 0.75], ex: 1.5 },
  { id: 's16_door', t0: 32.4, t1: 34.72, pos: [W(1.2, 1.55, -1.5), W(1.05, 1.52, -1.76)], look: [W(2.0, 1.3, -1.86), W(2.0, 1.1, -1.86)], fov: [64, 56], shake: 1.2, ex: 0.9 },
  { id: 's17_ceiling', t0: 34.72, t1: 35.0, pos: [W(1.05, 1.52, -1.76), W(0.9, 1.46, -1.76)], look: [W(2.0, 1.1, -1.86), W(1.9, 2.05, -1.8)], fov: [46, 60], shake: 1.5, ease: [0.1, 0.8], track: ['eye', 0, 1], ex: 2.4 },
  // the lunge: the camera rides the face's own axis, so whatever it does it comes straight down the lens
  // the hold: face-on to it, lit from below, creeping in on its own axis
  { id: 's17_hold', t0: 35.0, t1: 36.3, pos: [W(0.9, 1.46, -1.76), W(0.9, 1.46, -1.76)], look: [W(1.9, 2.05, -1.8), W(1.9, 2.05, -1.8)], fov: [54, 36], shake: 1.2, ex: 0.26, rel: ['eye', 0.28, 0.26, 0.22] },
  { id: 's17_lunge', t0: 36.3, t1: 36.98, pos: [W(0.9, 1.46, -1.76), W(0.9, 1.46, -1.76)], look: [W(1.9, 2.05, -1.8), W(1.9, 2.05, -1.8)], fov: [50, 20], shake: 2.4, ease: [0, 0.42], ex: 0.85, rel: ['eye', 0.42, 0.42, 0.21, 1] },
  { id: 's18_black', t0: 36.98, t1: 37.1, pos: [W(0.9, 1.46, -1.76), W(0.9, 1.46, -1.76)], look: [W(1.9, 2.05, -1.8), W(1.9, 2.05, -1.8)], fov: [60, 60], shake: 0 },
  { id: 's19_loop', t0: 39.0, t1: STORY_END, pos: [W(-0.29, 1.48, 1.66), W(-0.3, 1.46, 1.72)], look: [W(0.45, 1.95, -2.6), W(0.5, 2.0, -2.6)], fov: [24, 22], shake: 1, track: ['head', 0.85, 0.85], ex: 2.6 },
];
void EYE;
export function shotAt(t: number): Shot { for (const s of SHOTS) if (t < s.t1) return s; return SHOTS[SHOTS.length - 1]!; }
export interface CamPose { pos: V3; look: V3; fov: number; roll: number }
/** Camera for time t: eased move inside the shot + held-breath handheld (bigger when scared). */
export function camAt(t: number): CamPose {
  const s = shotAt(t), u = clamp((t - s.t0) / (s.t1 - s.t0));
  const [e0, e1] = s.ease ?? [0, 1]; const k = sstep(e0, e1, u);
  const L = (a: V3, b: V3): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const pos = L(s.pos[0], s.pos[1]), look = L(s.look[0], s.look[1]);
  const fov = lerp(s.fov[0], s.fov[1], sstep(0, 1, u));
  const h = 0.0035 * s.shake, sh = (seed: number, f: number) => 0.5 * noise1(t * f, seed);
  pos[0] += h * (sh(1, 0.9) + 0.5 * sh(2, 2.3)); pos[1] += h * (sh(3, 0.7) + 0.4 * sh(4, 1.9)) + 0.0025 * Math.sin(t * 1.4) * s.shake;
  look[0] += h * 12 * sh(5, 0.6); look[1] += h * 10 * sh(6, 0.5);
  return { pos, look, fov, roll: 0.01 * s.shake * sh(7, 0.4) };
}
