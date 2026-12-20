// MC character rig (pure): standard proportions (32 px = 2 blocks; head 8, body 12, legs 12, arms 4 wide), part
// pivots, a pose library (stand / walk / run / sit / lie / fly / fall / climb / wave / cheer / hug / hold hands /
// dance / hold-up / point / kneel / leap / land / look up / ride), pose blending, world part poses (render + QA share
// them: the renderer sets mesh matrices from exactly these) and part AABBs for clipping checks. Facing +z at yaw 0.
import { type V3, type Q4, type Pose as RigidPose, qAxis, qMul, poseApply, poseMul } from './math';

export type Euler = [number, number, number]; // pitch (x), yaw (y), roll (z)
export interface Pose {
  body: Euler; head: Euler; armR: Euler; armL: Euler; legR: Euler; legL: Euler;
  /** vertical hip offset in blocks (crouch < 0) */
  hip: number;
  /** Lower the jacket over the thighs without translating either foot (blocks). */
  tuck?: number;
  /** whole-body tilt about the hips (pitch forward +, roll) for flying / lying / falling */
  tilt?: [number, number];
}
export interface Placement { p: V3; yaw: number; scale?: number }
export type PartName = 'body' | 'head' | 'armR' | 'armL' | 'legR' | 'legL';
export const PART_NAMES: PartName[] = ['body', 'head', 'armR', 'armL', 'legR', 'legL'];
/** Part boxes in px relative to their pivot, and pivot offsets (px) relative to the parent frame. */
export const PARTS: Record<PartName, { box: [number, number, number, number, number, number]; pivot: V3; parent: 'hips' | 'body' }> = {
  body: { box: [-4, 0, -2, 4, 12, 2], pivot: [0, 0, 0], parent: 'hips' },
  head: { box: [-4, 0, -4, 4, 8, 4], pivot: [0, 12, 0], parent: 'body' },
  armR: { box: [-2, -10, -2, 2, 2, 2], pivot: [-6, 10, 0], parent: 'body' },
  armL: { box: [-2, -10, -2, 2, 2, 2], pivot: [6, 10, 0], parent: 'body' },
  legR: { box: [-2, -12, -2, 2, 0, 2], pivot: [-2, 0, 0], parent: 'hips' },
  legL: { box: [-2, -12, -2, 2, 0, 2], pivot: [2, 0, 0], parent: 'hips' },
};
const qE = (e: Euler, rollSign = 1): Q4 => qMul(qMul(qAxis([0, 1, 0], e[1]), qAxis([1, 0, 0], e[0])), qAxis([0, 0, 1], e[2] * rollSign));

export const POSE0 = (): Pose => ({ body: [0, 0, 0], head: [0, 0, 0], armR: [0, 0, 0], armL: [0, 0, 0], legR: [0, 0, 0], legL: [0, 0, 0], hip: 0 });
const LE = (a: Euler, b: Euler, k: number): Euler => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export function lerpPose(a: Pose, b: Pose, k: number): Pose {
  const ta = a.tilt ?? [0, 0], tb = b.tilt ?? [0, 0];
  return { body: LE(a.body, b.body, k), head: LE(a.head, b.head, k), armR: LE(a.armR, b.armR, k), armL: LE(a.armL, b.armL, k), legR: LE(a.legR, b.legR, k), legL: LE(a.legL, b.legL, k), hip: a.hip + (b.hip - a.hip) * k, tuck: (a.tuck ?? 0) * (1-k) + (b.tuck ?? 0) * k, tilt: [ta[0] + (tb[0] - ta[0]) * k, ta[1] + (tb[1] - ta[1]) * k] };
}

/** Pose library. Gaits take a phase in cycles; others take time t for idle motion. Arm pitch < 0 swings forward. */
export const POSES = {
  stand: (t = 0): Pose => { const b = Math.sin(t * 2.4) * 0.5; return { ...POSE0(), body: [0.02, 0, 0], head: [-0.03 + b * 0.02, 0, 0], armR: [-0.05, 0, 0.06 + b * 0.02], armL: [-0.05, 0, 0.06 + b * 0.02] }; },
  walk: (ph: number, k = 1): Pose => { const s = Math.sin(ph * Math.PI * 2); return { ...POSE0(), body: [0.05 * k, s * 0.06 * k, 0], head: [-0.04, -s * 0.05, 0], armR: [s * 0.6 * k, 0, 0.06], armL: [-s * 0.6 * k, 0, 0.06], legR: [-s * 0.6 * k, 0, 0], legL: [s * 0.6 * k, 0, 0], hip: -Math.abs(Math.cos(ph * Math.PI * 2)) * 0.02 * k }; },
  run: (ph: number, k = 1): Pose => { const s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 4); return { ...POSE0(), body: [0.24 * k, s * 0.12 * k, 0], head: [-0.14 * k, -s * 0.08 * k, 0], armR: [s * 1.05 * k, 0, 0.1], armL: [-s * 1.05 * k, 0, 0.1], legR: [-s * 0.95 * k, 0, 0], legL: [s * 0.95 * k, 0, 0], hip: -Math.abs(c) * 0.06 * k }; },
  sit: (t = 0): Pose => { const s = Math.sin(t * 3.1); return { ...POSE0(), body: [0.08, 0, 0], head: [0.15, 0, 0], armR: [-0.5, 0, 0.08], armL: [-0.5, 0, 0.08], legR: [-1.45 + s * 0.1, 0, 0.03], legL: [-1.5 - s * 0.1, 0, 0.03], hip: -0.55 }; },
  sitTogether: (t = 0, side = 1): Pose => { const p = POSES.sit(t); if (side > 0) p.armL = [-0.2, 0, 1.1]; else p.armR = [-0.2, 0, 1.1]; p.head = [0.1, side * 0.35, side * 0.12]; return p; },
  lie: (t = 0): Pose => ({ ...POSES.stand(t), tilt: [-1.5, 0], hip: -0.75 + 0.12, armR: [0, 0, 0.5], armL: [0, 0, 0.5] }),
  fly: (t = 0): Pose => { const s = Math.sin(t * 6) * 0.08; return { ...POSE0(), tilt: [1.3, 0], head: [-1.0, 0, 0], armR: [-2.9 + s, 0, 0.15], armL: [-0.2, 0, 0.3 - s], legR: [0.15 + s, 0, 0.05], legL: [0.05 - s, 0, 0.05] }; },
  fall: (t = 0): Pose => ({ ...POSE0(), body: [0.2 * Math.sin(t * 3), 0, 0.3 * Math.sin(t * 2.2)], head: [-0.25, 0, 0], armR: [-2.6 + Math.sin(t * 7) * 0.3, 0, 0.9], armL: [-2.6 + Math.cos(t * 7) * 0.3, 0, 0.9], legR: [0.4 + Math.sin(t * 6) * 0.4, 0, 0.2], legL: [0.2 - Math.sin(t * 6) * 0.4, 0, 0.2] }),
  climb: (ph: number): Pose => { const s = Math.sin(ph * Math.PI * 2); return { ...POSE0(), body: [0.1, 0, 0], head: [-0.5, 0, 0], armR: [-2.6 + s * 0.5, 0, 0.1], armL: [-2.6 - s * 0.5, 0, 0.1], legR: [-0.6 - s * 0.5, 0, 0], legL: [-0.6 + s * 0.5, 0, 0], hip: -0.05 }; },
  wave: (t = 0): Pose => { const p = POSES.stand(t); p.armR = [-2.8, 0, 0.3 + Math.sin(t * 9) * 0.35]; p.head = [-0.15, 0, 0]; return p; },
  cheer: (t = 0, k = 1): Pose => { const s = Math.sin(t * 9); const p = POSES.stand(t); p.armR = [-2.9 + s * 0.15 * k, 0, 0.35]; p.armL = [-2.9 - s * 0.15 * k, 0, 0.35]; p.head = [-0.35, 0, 0]; p.hip = -Math.abs(s) * 0.05 * k; return p; },
  holdUp: (t = 0): Pose => { const p = POSES.stand(t); p.armR = [-2.75 + Math.sin(t * 2) * 0.05, 0.1, 0.2]; p.head = [-0.3, 0, 0]; return p; },
  lookUp: (t = 0): Pose => { const p = POSES.stand(t); p.head = [-0.75, 0.12, 0]; p.body[0] = -0.08; return p; },
  point: (t = 0): Pose => { const p = POSES.stand(t); p.armR = [-1.55, 0.15, 0]; return p; },
  hug: (t = 0): Pose => { const p = POSES.stand(t); p.armR = [-1.35, 0.55, 0]; p.armL = [-1.35, -0.55, 0]; p.body[0] = 0.08; p.head = [0.12, 0, 0]; return p; },
  holdHand: (t = 0, side = 1): Pose => { const p = POSES.stand(t); if (side > 0) p.armL = [-0.15, 0, 0.42]; else p.armR = [-0.15, 0, 0.42]; return p; },
  dance: (ph: number): Pose => { const s = Math.sin(ph * Math.PI * 2); return { ...POSES.stand(0), body: [0.05, s * 0.25, s * 0.08], head: [-0.1, -s * 0.2, 0], armR: [-1.6 - s * 0.8, 0, 0.6], armL: [-1.6 + s * 0.8, 0, 0.6], legR: [s * 0.4, 0, 0], legL: [-s * 0.4, 0, 0], hip: -Math.abs(s) * 0.08 }; },
  kneel: (t = 0): Pose => ({ ...POSES.stand(t), legR: [-1.57, 0, 0], legL: [0.0, 0, 0], hip: -0.4, body: [0.1, 0, 0] }),
  leap: (k: number): Pose => ({ ...POSE0(), body: [0.35 - k * 0.2, 0, 0], head: [-0.3, 0, 0], armR: [-2.6 * k - 0.4, 0, 0.35], armL: [0.9 * k, 0, 0.4], legR: [-1.0 * k, 0, 0], legL: [0.7 * k, 0, 0] }),
  land: (k: number): Pose => ({ ...POSE0(), body: [0.55 * k, 0, 0], head: [-0.4 * k, 0, 0], armR: [-0.6 * k, 0, 0.5 * k], armL: [-0.6 * k, 0, 0.5 * k], legR: [-0.5 * k, 0, 0.05], legL: [0.25 * k, 0, 0.05], hip: -0.28 * k }),
  ride: (t = 0): Pose => { const s = Math.sin(t * 9) * 0.04; return { ...POSE0(), body: [-0.05 + s, 0, 0], head: [0.05, 0, 0], armR: [-0.7, 0, 0.15], armL: [-0.7, 0, 0.15], legR: [-1.45, 0, 0.02], legL: [-1.45, 0, 0.02], hip: -0.7 }; },
  idle: (t = 0, seed = 0): Pose => { const p = POSES.stand(t + seed * 7); p.head = [Math.sin(t * 0.7 + seed) * 0.1, Math.sin(t * 0.5 + seed * 3) * 0.4, 0]; return p; },
};

/** World rigid poses of the hips frame and each part pivot frame (scale = blocks per px * scale). */
export function partPoses(pl: Placement, pose: Pose): Record<PartName, RigidPose> {
  const s = (pl.scale ?? 1) / 16;
  const root: RigidPose = { p: pl.p, q: qAxis([0, 1, 0], pl.yaw), s };
  const tilt = pose.tilt ?? [0, 0];
  const hips = poseMul(root, { p: [0, 12 + pose.hip * 16, 0], q: qMul(qAxis([1, 0, 0], tilt[0]), qAxis([0, 0, 1], tilt[1])), s: 1 });
  const waist: V3 = pose.tuck ? [0, -16 * pose.tuck, -4 * pose.tuck] : PARTS.body.pivot;
  const body = poseMul(hips, { p: waist, q: qE(pose.body), s: 1 });
  const out = { body } as Record<PartName, RigidPose>;
  out.head = poseMul(body, { p: PARTS.head.pivot, q: qE(pose.head), s: 1 });
  out.armR = poseMul(body, { p: PARTS.armR.pivot, q: qE(pose.armR, -1), s: 1 });
  out.armL = poseMul(body, { p: PARTS.armL.pivot, q: qE(pose.armL, 1), s: 1 });
  out.legR = poseMul(hips, { p: PARTS.legR.pivot, q: qE(pose.legR, -1), s: 1 });
  out.legL = poseMul(hips, { p: PARTS.legL.pivot, q: qE(pose.legL, 1), s: 1 });
  return out;
}
/** World AABBs of the six parts (QA), shrunk by `inset` blocks so touching surfaces don't count as clipping. */
export function partBoxes(pl: Placement, pose: Pose, inset = 0.04): { name: PartName; min: V3; max: V3 }[] {
  const P = partPoses(pl, pose);
  return PART_NAMES.map((n) => {
    const [x0, y0, z0, x1, y1, z1] = PARTS[n].box, min: V3 = [1e9, 1e9, 1e9], max: V3 = [-1e9, -1e9, -1e9];
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { const w = poseApply(P[n], [x, y, z]); for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i]!, w[i]!); max[i] = Math.max(max[i]!, w[i]!); } }
    for (let i = 0; i < 3; i++) { min[i] = min[i]! + inset; max[i] = max[i]! - inset; }
    return { name: n, min, max };
  });
}
/** Hand tip (end of the arm) in world space — attach held items here. */
export function handPoint(pl: Placement, pose: Pose, arm: 'armR' | 'armL' = 'armR'): V3 { return poseApply(partPoses(pl, pose)[arm], [0, -10, 0]); }

/** A character track: placement + pose as pure functions of world time. */
export interface CharTrack { name: string; at: (t: number) => { pl: Placement; pose: Pose; grounded: boolean; host?: string } }
/**
 * Walk / run along a polyline of xz points at a speed, feet glued to `support(x, z, yHint)` (top surface) with a
 * smoothed step-up; gait phase = distance / stride, so the feet never slide. Pure.
 */
export function pathWalker(pts: [number, number][], o: { t0: number; speed: number; support: (x: number, z: number, y: number) => number; y0: number; stride?: number; gait?: 'walk' | 'run' }) {
  const seg: { a: [number, number]; b: [number, number]; L: number; s0: number }[] = []; let S = 0;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i]!, b = pts[i + 1]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, L, s0: S }); S += L; }
  const stride = o.stride ?? (o.gait === 'run' ? 2.2 : 1.6);
  const at = (t: number) => {
    const s = Math.max(0, Math.min(S, (t - o.t0) * o.speed));
    let k = seg.findIndex((g) => s <= g.s0 + g.L); if (k < 0) k = seg.length - 1;
    const g = seg[k]!, u = g.L ? (s - g.s0) / g.L : 0, x = g.a[0] + (g.b[0] - g.a[0]) * u, z = g.a[1] + (g.b[1] - g.a[1]) * u;
    const y = o.support(x, z, o.y0 + 3);
    const yaw = Math.atan2(g.b[0] - g.a[0], g.b[1] - g.a[1]);
    const moving = t > o.t0 && s < S;
    const ph = s / stride;
    return { pl: { p: [x, y, z] as V3, yaw }, pose: moving ? (o.gait === 'run' ? POSES.run(ph) : POSES.walk(ph)) : POSES.stand(t), grounded: true };
  };
  return { at, length: S, duration: S / o.speed };
}
