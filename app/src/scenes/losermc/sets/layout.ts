// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// World layout + measured music map + Kit's closed-form path for the losermc intro (0 -> 18.29 s).
// Pure (no DOM / WebGL) so the bun QA scripts (clipping checks) can import it.

// ---------------------------------------------------------------- music (measured: scratch/loser/song + qa/l0_words.png)
export const M = {
  stab: [0.86, 3.78, 6.80, 9.68],
  runA: [2.02, 2.09, 2.23, 2.39],
  runB: [4.92, 5.11, 5.29, 5.50, 5.87],
  runC: [7.57, 7.83, 7.89, 8.03],
  stop: [10.0, 10.72],
  fill: [11.05, 11.25, 11.41, 11.60, 11.79, 11.97, 12.17, 12.28],
  drop: 12.51,
  bar5: 15.40,
  end: 18.29,
  beat: 0.72289,
  beat0: 0.944,
};
/** Song time -> world time: the world freezes (tiny creep) during the dead stop. */
export function worldTime(t: number) {
  const [a, b] = M.stop;
  if (t < a!) return t;
  if (t < b!) return a! + (t - a!) * 0.03;
  return t - (b! - a!) * 0.97;
}

// ---------------------------------------------------------------- tower
export const TOWER = {
  half: 16, wall: 2, top: 74, inner: 14,
  floorY: 16,
  dial: { cx: 0, cy: 52, r: 11, z0: 15, z1: 16 },
  /** shattered hole centre + per-fill-hit ring radius */
  hole: { cx: 0, cy: 48, ring: 0.95 },
  crack: { x0: -7, x1: -5, y0: 63, y1: 65, z: 15 },
  gantry: { y: 43, x0: -1, x1: 1, z0: -9, z1: 13 },
  beam: { y: 35, z0: -8, z1: -7 },
  helix: { cx: -5.5, cz: -1, r: 4, a0: (-121 * Math.PI) / 180, steps: 8 },
  pendulum: { px: 6, py: 62, pz: -2, len: 26, amp: 0.1 },
  shaftY: 52,
  posts: [-6, -2, 9, 12],
};
export const HELIX_DA = -TOWER.helix.a0 / (TOWER.helix.steps - 1);
/** Step k centre (x, z) and top surface y. */
export function helixStep(k: number) {
  const h = TOWER.helix, a = h.a0 + k * HELIX_DA;
  return { x: h.cx + h.r * Math.cos(a), z: h.cz + h.r * Math.sin(a), top: TOWER.beam.y + 2 + k, a };
}
/** Stair blocks (x, y, z, step k) — the same set tower.ts builds; Kit's feet follow their tops. */
let STAIR_CACHE: [number, number, number, number][] | null = null;
export function stairBlocks() {
  if (STAIR_CACHE) return STAIR_CACHE;
  const out = new Map<string, [number, number, number, number]>(), h = TOWER.helix;
  for (let k = 0; k < h.steps; k++) {
    const s = helixStep(k), y = s.top - 1;
    for (let dr = -0.9; dr <= 0.9001; dr += 0.3) for (let da = -0.5; da <= 0.5001; da += 0.25) {
      const a = s.a + da * HELIX_DA, r = h.r + dr, x = Math.floor(h.cx + r * Math.cos(a)), z = Math.floor(h.cz + r * Math.sin(a));
      if (x >= TOWER.gantry.x0) continue;
      out.set(`${x},${y},${z}`, [x, y, z, k]);
    }
  }
  return (STAIR_CACHE = [...out.values()]);
}
/** Highest stair top under a footprint (half-width hw) around (x, z); -1 if none. */
export function stairTop(x: number, z: number, hw = 0.3) {
  let best = -1;
  for (const [bx, by, bz] of stairBlocks()) if (x + hw > bx && x - hw < bx + 1 && z + hw > bz && z - hw < bz + 1) best = Math.max(best, by + 1);
  return best;
}
/** Which notes pop which steps (flights). */
export const FLIGHTS: number[][] = [[0, 1], [2, 3], [4], [5, 6], [7]];

// ---------------------------------------------------------------- exterior
export const VIADUCT = { y: 39, x0: -3, x1: 3, z0: 17, z1: 39, parapet: 4 };
export const PLAZA = { y: 39, x0: -32, x1: 52, z0: 40, z1: 84 };
/** Lyric monument rows: front face z, base y (standing surface), px, depth, word indices. Centred on x = MON_CX. */
export const MON = {
  // rows 0-2 FLOAT in the night sky over the plaza (assembled from light-streams rising out of the streets);
  // row 3 (the hook word) is GROUNDED: it erupts out of the plaza and lifts Kit.
  rows: [
    { words: [0, 1, 2], px: 1, depth: 2, z: 66, base: 70, float: true },
    { words: [3, 4], px: 1, depth: 2, z: 66, base: 61, float: true },
    { words: [5, 6, 7], px: 1, depth: 2, z: 66, base: 52, float: true },
    { words: [8], px: 2, depth: 3, z: 43, base: 40, float: false },
  ],
  accent: [6, 8],
};
/** Kit stands on the 2nd 'e' of the last word: its top-centre x (filled in by the scene from the font). */
export const KIT_E = { x: 1, z: 44.5 };
export const MON_CX = 12;
/** Direction toward the moon (sky disc, moonlight, the crack beam). */
export const MOON_DIR: [number, number, number] = [-0.25, 0.42, 0.87];

// ---------------------------------------------------------------- Kit path
export interface KitState { x: number; y: number; z: number; yaw: number; pose: string; k: number; ph: number }
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sm = (a: number, b: number, t: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const SIT = { x: -8.5, y: TOWER.beam.y + 1, z: -5.95 };
export const DECK_Y = TOWER.gantry.y + 1;
export const LEAP = { t0: 11.85, t1: M.drop, z0: 12.3, z1: 19.6, y0: DECK_Y, y1: VIADUCT.y + 1, apex: 46.0 };
/** Letter-rise lift for the last word: the 2nd 'e' rises 12 blocks (easeOutBack, same curve as the GPU) and carries Kit.
 *  t0 is set by the scene from the measured onset (word start - lead + letter stagger). */
export const LIFT = { t0: 16.37, dur: 0.3, drop: 12, to: VIADUCT.y + 1 + 10 };

/** Kit's root (feet) position, facing (yaw: 0 = +z) and pose name at song time t (world-time for the freeze). */
export function kitAt(t: number): KitState {
  const w = worldTime(t);
  if (w < 4.4) return { ...SIT, yaw: 0, pose: 'sit', k: sm(3.78, 3.95, w) * (1 - sm(4.1, 4.4, w)), ph: 0 };
  if (w < 4.98) { const k = sm(4.4, 4.95, w); const s0 = helixStep(0); return { x: lerp(SIT.x, SIT.x + 0.2, k), y: SIT.y, z: lerp(SIT.z, SIT.z + 0.25, k), yaw: lerp(0, Math.atan2(s0.x - SIT.x, s0.z - SIT.z), k), pose: 'standUp', k, ph: 0 }; }
  if (w < 6.55) {
    const u = clamp((w - 5.0) / 1.55), h = TOWER.helix;
    const a = h.a0 + u * (-h.a0);
    const R = h.r;
    const px = h.cx + R * Math.cos(a), pz = h.cz + R * Math.sin(a);
    // feet on the real step tops under the footprint (anticipating the next step by a few frames = a step-up hop)
    const a2 = h.a0 + clamp((w + 0.06 - 5.0) / 1.55) * (-h.a0);
    const y = Math.max(SIT.y, stairTop(px, pz), stairTop(h.cx + R * Math.cos(a2), h.cz + R * Math.sin(a2)));
    if (w < 5.0) { const s0 = helixStep(0); return { x: SIT.x + 0.2, y: SIT.y, z: SIT.z + 0.25, yaw: Math.atan2(s0.x - SIT.x, s0.z - SIT.z), pose: 'climb', k: 1, ph: 0 }; }
    return { x: h.cx + R * Math.cos(a), y, z: h.cz + R * Math.sin(a), yaw: Math.atan2(-Math.sin(a), Math.cos(a)), pose: 'climb', k: 1, ph: (w - 5.0) * 2.6 };
  }
  if (w < 6.9) { const k = sm(6.55, 6.85, w); const s7 = helixStep(7); return { x: lerp(s7.x, 0.5, k), y: lerp(DECK_Y, DECK_Y, k), z: lerp(s7.z, -0.5, k), yaw: lerp(Math.PI / 2, 0, k), pose: 'run', k: 0.6 * (1 - k), ph: (w - 5.0) * 2.6 }; }
  if (w < 8.1) return { x: 0.5, y: DECK_Y, z: -0.5, yaw: 0, pose: 'lookUp', k: sm(6.9, 7.3, w), ph: 0 };
  if (w < 9.6) { const k = sm(8.1, 9.5, w); return { x: 0.5, y: DECK_Y, z: lerp(-0.5, 4.5, k), yaw: 0, pose: 'walk', k: Math.sin(Math.PI * clamp((w - 8.1) / 1.4)), ph: (w - 8.1) * 1.3 }; }
  if (w < 10.72 - 0.0216) return { x: 0.5, y: DECK_Y, z: 4.5, yaw: 0, pose: 'hesitate', k: sm(9.68, 9.75, w) - sm(9.8, 10.0, w), ph: sm(9.75, 10.0, w) };
  const w2 = t; // after the freeze use song time (worldTime is continuous but shifted)
  if (w2 < LEAP.t0) { const u = clamp((w2 - 10.72) / (LEAP.t0 - 10.72)); const z = lerp(4.5, LEAP.z0, u * u * (2 - u) * 0.85 + u * 0.15); return { x: 0.5, y: DECK_Y, z, yaw: 0, pose: 'run', k: sm(10.72, 10.95, w2), ph: (w2 - 10.72) * 2.9 }; }
  if (w2 < LEAP.t1) {
    const u = (w2 - LEAP.t0) / (LEAP.t1 - LEAP.t0), T = LEAP.t1 - LEAP.t0;
    // parabola through (0, y0), apex near u=0.33, (1, y1)
    const ua = 0.33, A = LEAP.apex;
    const y = u < ua ? A - (A - LEAP.y0) * Math.pow((ua - u) / ua, 2) : A - (A - LEAP.y1) * Math.pow((u - ua) / (1 - ua), 2);
    return { x: 0.5, y, z: lerp(LEAP.z0, LEAP.z1, u), yaw: 0, pose: 'leap', k: Math.sin(Math.PI * Math.min(1, u * 1.2)), ph: T };
  }
  const RUN0 = 12.78, RUN1 = 16.05;
  if (w2 < RUN0) return { x: 0.5, y: LEAP.y1, z: LEAP.z1 + (w2 - LEAP.t1) * 2.5, yaw: 0, pose: 'land', k: 1 - sm(12.6, RUN0, w2), ph: 0 };
  const zR0 = LEAP.z1 + (RUN0 - LEAP.t1) * 2.5;
  if (w2 < RUN1) { const u = (w2 - RUN0) / (RUN1 - RUN0); const z = lerp(zR0, KIT_E.z, u * (1.08 - 0.08 * u) - 0.04 * u * (1 - u)); return { x: lerp(0.5, KIT_E.x, sm(0.6, 1, u)), y: LEAP.y1, z, yaw: 0, pose: 'run', k: sm(RUN0, RUN0 + 0.25, w2) * (1 - sm(15.85, RUN1, w2) * 0.6), ph: (w2 - RUN0) * 2.75 }; }
  // stands on the rising letter: feet follow its top surface; overshoot launches a short hop
  const y = liftY(w2);
  const turn = sm(16.75, 17.25, w2);
  return { x: KIT_E.x, y, z: KIT_E.z, yaw: lerp(0, Math.PI, turn), pose: w2 < 16.85 ? 'ride' : 'cheer', k: w2 < 16.85 ? sm(16.05, 16.27, w2) : sm(16.85, 17.2, w2), ph: w2 };
}
/** Feet height while riding the rising letter: follow its top to the overshoot peak, short ballistic hop, land on top. */
export function liftY(t: number) {
  const L = LIFT, base = VIADUCT.y + 1;
  const back = (p: number) => { const c1 = 1.9, c3 = c1 + 1, q = p - 1; return 1 + c3 * q * q * q + c1 * q * q; };
  const top = (p: number) => L.to - L.drop * (1 - back(p));
  const pk = 0.563, tPeak = L.t0 + pk * L.dur, yPeak = top(pk);
  if (t <= L.t0) return base;
  if (t < tPeak) return Math.max(base, top((t - L.t0) / L.dur));
  const tau = t - tPeak, v = 4, g = 40;
  const y = yPeak + v * tau - 0.5 * g * tau * tau;
  return Math.max(L.to, y);
}
