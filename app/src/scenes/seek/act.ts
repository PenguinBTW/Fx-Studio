// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEK — the Seeker's performance as a pure function of t: where it stands, which way it faces, its pose (bone
// rotations blended between keyed poses) and how open its one eye is. The tally arm is solved once (IK) against the
// stroke positions so the nail really cuts the marks the wall shows.
import * as THREE from 'three';
import { CUE } from './film';
import type { V3 } from './film';
import { clamp, lerp, sstep, sstep5, noise1 } from './lib/math';
import { STROKES } from './lib/tally';
import { solveIK, type Rot, type Seeker } from './lib/seeker';

export interface Act { visible: boolean; pos: V3; yaw: number; flip: boolean; rots: Rot[]; eye: number }
type P = Record<string, number>;
const mix = (a: P, b: P, k: number): P => { const o: P = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = lerp(a[key] ?? 0, b[key] ?? 0, k); return o; };
const add = (...ps: P[]): P => { const o: P = {}; for (const p of ps) for (const k in p) o[k] = (o[k] ?? 0) + p[k]!; return o; };
// the head-hands grow from neck1, so a 'head' turn is applied there: skull, eye and hands always move as one
const rots = (p: P): Rot[] => Object.entries(p).map(([k, v]) => { const [b, a] = k.split('.'); return [b === 'head' ? 'neck1' : b!, a as 'x' | 'y' | 'z', v]; });
const legs = (th: number, sh: number, ft = 0): P => ({ 'thighL.x': th, 'thighR.x': th, 'shinL.x': sh, 'shinR.x': sh, 'footL.x': ft, 'footR.x': ft });

const STOOP: P = { 'spine1.x': 0.15, 'spine2.x': 0.22, 'chest.x': 0.18, 'neck0.x': 0.45, 'neck1.x': 0.2, 'head.x': 0.1, 'upperL.x': -0.1, 'upperR.x': -0.1, 'upperL.z': -0.08, 'upperR.z': 0.08, 'foreL.x': -0.2, 'foreR.x': -0.2, ...legs(-0.1, 0.18, -0.05) };
const COUNT: P = { 'spine1.x': 0.22, 'spine2.x': 0.3, 'chest.x': 0.22, 'neck0.x': 0.42, 'neck1.x': 0.25, 'head.x': 0.12, 'upperL.x': -0.05, 'upperL.z': -0.06, 'foreL.x': -0.12, ...legs(-0.12, 0.2, -0.06) };
const TALL: P = { 'spine1.x': 0.02, 'spine2.x': 0.06, 'chest.x': 0.08, 'neck0.x': 0.95, 'neck1.x': 0.55, 'head.x': 0.25, 'upperL.x': -0.05, 'upperR.x': -0.05, 'upperL.z': -0.1, 'upperR.z': 0.1, 'foreL.x': -0.1, 'foreR.x': -0.1, ...legs(-0.02, 0.05) };
const CROUCH: P = { ...legs(-1.95, 2.35, -0.45), 'spine1.x': 0.5, 'spine2.x': 0.45, 'chest.x': 0.35, 'neck0.x': 0.3, 'neck1.x': 0.2, 'head.x': 0.1, 'upperR.x': -1.3, 'foreR.x': -0.2, 'upperL.x': -0.7, 'upperL.z': -0.3, 'foreL.x': -0.4 };
let SLAT: P = { 'spine1.x': 0.35, 'spine2.x': 0.42, 'chest.x': 0.32, 'neck0.x': 0.2, 'neck1.x': -0.5, 'head.x': -1.6, ...legs(-0.75, 1.1, -0.3) };
const LURK: P = { 'spine1.x': 0.25, 'spine2.x': 0.3, 'chest.x': 0.25, 'neck0.x': 0.9, 'neck1.x': 0.45, 'head.x': 0.2, 'upperL.x': 0.02, 'upperR.x': 0.02, 'foreL.x': -0.05, 'foreR.x': -0.05, ...legs(-0.15, 0.25, -0.05) };
const LEAN_IN: P = { 'spine1.x': 0.55, 'spine2.x': 0.55, 'chest.x': 0.4, 'neck0.x': 0.3, 'neck1.x': 0.1, 'upperL.x': -1.2, 'upperR.x': -1.2, 'upperL.z': -0.5, 'upperR.z': 0.5, ...legs(-0.4, 0.6, -0.1) };
// on the ceiling (holder flipped): belly to the plaster, head craned back to hang its face over you
// (holder lies it flat under the plaster, face down: limbs splayed along the ceiling like a spider)
const CEIL: P = { 'spine1.x': 0.05, 'spine2.x': 0.05, 'neck0.x': 0.1, 'upperL.z': -1.35, 'upperR.z': 1.35, 'upperL.x': 0.2, 'upperR.x': 0.2, 'foreL.z': 0.9, 'foreR.z': -0.9,
  'thighL.z': -0.55, 'thighR.z': 0.55, 'shinL.x': 0.9, 'shinR.x': 0.9, 'footL.x': -0.6, 'footR.x': -0.6 };
/** fingers over the face part to show the eye (k = 0..1), or all splay (wide) */
function part(k: number, wide = 0): P {
  const o: P = {};
  for (const S of ['L', 'R']) {
    const s = S === 'L' ? 1 : -1;
    for (const [i, a] of [[0, 0.15], [1, 0.3], [2, 0.42], [3, -0.42], [4, -0.3]] as [number, number][]) {
      const amp = a * k + (i < 2 ? 0.5 : i === 2 ? 0.6 : -0.6) * wide;
      o[`x${i}a${S}.z`] = s * amp; o[`x${i}b${S}.z`] = s * amp * 0.4;
    }
    o[`face${S}.z`] = -s * 0.25 * wide;
  }
  return o;
}
function walk(t: number, amp: number, period = 1.45, t0 = 9.7): P {
  const ph = ((t - t0) / period) * Math.PI * 2, sn = Math.sin(ph);
  return { 'thighL.x': -0.42 * amp * sn, 'thighR.x': 0.42 * amp * sn, 'shinL.x': 0.55 * amp * Math.max(0, Math.sin(ph + 1.2)), 'shinR.x': 0.55 * amp * Math.max(0, -Math.sin(ph + 1.2)),
    'upperL.x': 0.22 * amp * sn, 'upperR.x': -0.22 * amp * sn, 'spine2.z': 0.05 * amp * sn, 'neck1.z': -0.06 * amp * sn };
}

// ---- the solved arms ----
const ARM: [string, 'x' | 'y' | 'z'][] = [['upperR', 'x'], ['upperR', 'z'], ['upperR', 'y'], ['foreR', 'x'], ['handR', 'x']];
const ARML: [string, 'x' | 'y' | 'z'][] = [['upperL', 'x'], ['upperL', 'z'], ['upperL', 'y'], ['foreL', 'x'], ['handL', 'x']];
const armP = (v: number[], A = ARM): P => Object.fromEntries(A.map(([b, a], i) => [`${b}.${a}`, v[i]!]));
const COUNT_AT: V3 = [0.95, 0, -1.85]; const HEAD_MAX = 2.02; const SLAT_AT: V3 = [-0.34, -0.32, 0.86];
let STROKE_SOL: [P, P][] = []; let SLAT_SOL: P[] = [];
export function prepareAct(s: Seeker, holder: THREE.Object3D) {
  const place = (p: V3, yaw: number) => { holder.position.set(...p); holder.rotation.set(0, yaw, 0, 'YXZ'); };
  // it is taller than the room: every standing pose bows its spine and neck until the skull sits under the plaster
  place([0, 0, 0], 0);
  const BOW: [string, 'x' | 'y' | 'z'][] = [['spine2', 'x'], ['chest', 'x'], ['neck0', 'x'], ['neck1', 'x']];
  const hp = new THREE.Vector3(), headObj = s.root.getObjectByName('head')!;
  for (const pose of [COUNT, STOOP, TALL, LURK, LEAN_IN]) {
    s.pose(rots(pose)); holder.updateMatrixWorld(true); hp.setFromMatrixPosition(headObj.matrixWorld);
    if (hp.y <= HEAD_MAX) continue;
    const target = new THREE.Vector3(hp.x, HEAD_MAX - 0.02, hp.z + 0.9 * (hp.y - HEAD_MAX));
    const v = solveIK(s, holder, rots(Object.fromEntries(Object.entries(pose).filter(([k]) => !BOW.some(([b, a]) => k === `${b}.${a}`)))), BOW, BOW.map(([b, a]) => pose[`${b}.${a}`] ?? 0), 'head', target, 1.4);
    Object.assign(pose, armP(v, BOW));
  }
  place(COUNT_AT, Math.PI);
  const base = rots(COUNT); let guess = [-1.3, 0, 0, -0.3, 0];
  STROKE_SOL = STROKES.map((seg) => {
    const a = solveIK(s, holder, base, ARM, guess, 'nail_index', new THREE.Vector3(seg[0], seg[1], -2.592));
    const b = solveIK(s, holder, base, ARM, a, 'nail_index', new THREE.Vector3(seg[2], seg[3], -2.592)); guess = a;
    return [armP(a), armP(b)];
  });
  place(SLAT_AT, Math.PI * 2);
  // bend the spine and neck until its eye sits right behind your slats
  const BODY: [string, 'x' | 'y' | 'z'][] = [['spine1', 'x'], ['spine2', 'x'], ['chest', 'x'], ['neck0', 'x']];
  const legsOnly = rots(Object.fromEntries(Object.entries(SLAT).filter(([k]) => !BODY.some(([b, a]) => k === `${b}.${a}`))));
  const hv = solveIK(s, holder, legsOnly, BODY, BODY.map(([b, a]) => SLAT[`${b}.${a}`] ?? 0), 'eye', new THREE.Vector3(-0.34, 1.27, 1.29), 1.6);
  SLAT = { ...SLAT, ...armP(hv, BODY) };
  s.pose(rots(SLAT)); holder.updateMatrixWorld(true); const ep = new THREE.Vector3().setFromMatrixPosition(s.eye.matrixWorld);
  console.log('[seek ik] slat eye', ep.x.toFixed(3), ep.y.toFixed(3), ep.z.toFixed(3), JSON.stringify(hv.map((v) => +v.toFixed(2))));
  const sb = rots(SLAT);
  const r0 = solveIK(s, holder, sb, ARM, [-1.2, 0, 0, -0.4, 0], 'nail_index', new THREE.Vector3(-0.12, 1.52, 1.22));
  const r1 = solveIK(s, holder, sb, ARM, r0, 'nail_index', new THREE.Vector3(-0.12, 1.52, 1.37));
  const l0 = solveIK(s, holder, sb, ARML, [-1.2, 0, 0, -0.4, 0], 'f0cL', new THREE.Vector3(-0.56, 1.36, 1.2));
  const l1 = solveIK(s, holder, sb, ARML, l0, 'f0cL', new THREE.Vector3(-0.56, 1.36, 1.36));
  SLAT_SOL = [armP(r0), armP(r1), armP(l0, ARML), armP(l1, ARML)];
}
const SEQ: { s: number; d: number; i: number }[] = [
  ...CUE.scratch.map((s, k) => ({ s, d: k === 3 ? 0.5 : 0.42, i: 6 + k })),
];
const HANG: P = { 'upperR.x': -0.1, 'upperR.z': 0.08, 'foreR.x': -0.2 };
const transit = (a: P, b: P, u: number) => mix(mix(a, b, u), HANG, 0.22 * Math.sin(Math.PI * u));
function countArm(t: number): P {
  if (!STROKE_SOL.length) return HANG;
  const A = (i: number) => STROKE_SOL[i]![0], B = (i: number) => STROKE_SOL[i]![1];
  if (t >= CUE.loop) {
    const s = CUE.scratchEnd, d = 0.42;
    if (t < s - 0.9) return HANG;
    if (t < s) return mix(HANG, A(5), sstep(s - 0.9, s, t));
    if (t < s + d) return mix(A(5), B(5), sstep(s, s + d, t));
    return transit(B(5), A(6), sstep(s + d, 40.5, t));
  }
  if (t < SEQ[0]!.s) return A(6);
  for (let k = 0; k < SEQ.length; k++) {
    const q = SEQ[k]!, n = SEQ[k + 1];
    if (t < q.s + q.d) return mix(A(q.i), B(q.i), sstep(q.s, q.s + q.d, t));
    if (n && t < n.s) return transit(B(q.i), A(n.i), sstep(q.s + q.d, n.s, t));
  }
  return mix(B(9), HANG, sstep(5.95, 6.7, t));
}

// ---- where it is: keys [t, x, z, yaw, y]; eased between keys ----
type Key = [number, number, number, number, number];
const TAU = Math.PI * 2;
const TRACK: Key[] = [
  [0, ...COUNT_AT.slice(0, 1), COUNT_AT[2], Math.PI, 0] as Key, [8.3, COUNT_AT[0], COUNT_AT[2], Math.PI, 0], [9.0, 0.9, -1.75, TAU, 0], [9.6, 0.62, -1.5, TAU - 0.88, 0],
  [11.4, -0.48, -0.6, TAU - 1.2, 0], [11.9, -0.55, -0.55, TAU - Math.PI / 2, -0.85], [12.2, -0.64, -0.55, TAU - Math.PI / 2, -0.88], [13.6, -0.62, -0.55, TAU - Math.PI / 2, -0.88],
  [14.1, -0.55, -0.45, TAU - 0.4, 0], [15.3, SLAT_AT[0], SLAT_AT[2], TAU, SLAT_AT[1]], [18.6, SLAT_AT[0], SLAT_AT[2], TAU, SLAT_AT[1]], [19.2, 0.4, 0.2, TAU + 2.2, 0],
  [24.0, 0.33, 6.2, Math.PI, 0], [27.0, 0.33, 6.2, Math.PI, 0],
  [27.0, 1.2, -0.9, TAU - 0.6, 0], [27.8, 0.05, 0.72, TAU, 0], [28.3, 0.05, 0.85, TAU, 0], [29.4, 0.05, 0.92, TAU, 0], [30.0, 0.05, 0.75, TAU, 0],
];
function track(t: number): Key {
  let i = 0; while (i < TRACK.length - 1 && TRACK[i + 1]![0] <= t) i++;
  const a = TRACK[i]!, b = TRACK[i + 1];
  if (!b || b[0] === a[0]) return a;
  const k = sstep(a[0], b[0], t);
  return [t, lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k), lerp(a[4], b[4], k)];
}
const breathe = (t: number, a = 1): P => ({ 'chest.x': 0.025 * a * Math.sin(t * 1.9), 'spine2.x': 0.012 * a * Math.sin(t * 1.9 - 0.6) });
const twitch = (t: number): P => ({ 'x1aL.z': 0.04 * noise1(t * 3, 1), 'x2aR.z': 0.05 * noise1(t * 2.6, 2), 'x3aL.y': 0.04 * noise1(t * 3.3, 3) });
const HIDDEN: Act = { visible: false, pos: [0, -50, 0], yaw: 0, flip: false, rots: [], eye: 0 };

export function seekerAt(t: number): Act {
  if ((t >= 19.2 && t < 27.0) || (t >= CUE.crawlOut && t < CUE.creak) || (t >= CUE.black + 0.38 && t < CUE.loop)) return HIDDEN;
  const tr = track(t); let pos: V3 = [tr[1], tr[4], tr[2]], yaw = tr[3], p: P, eye = 0, flip = false;
  if (t < 6.6 || t >= CUE.loop) {
    const listen = 0.38 * sstep(CUE.listen, CUE.listen + 0.35, t) * (1 - sstep(4.95, 5.3, t));
    p = add(COUNT, countArm(t), breathe(t), twitch(t), { 'neck1.z': listen, 'head.z': 0.5 * listen });
    if (t >= CUE.loop) pos = [COUNT_AT[0], 0, COUNT_AT[2]], yaw = Math.PI;
  } else if (t < 9.0) {
    const T = 0.9 * Math.PI * sstep5(CUE.headTurn, 8.1, t) * (1 - sstep(CUE.bodyTurn, 9.0, t));
    const peek = sstep(7.7, 8.0, t) * (1 - sstep(8.7, 8.95, t));   // the turn pays off: a crack between the fingers, a slit of eye
    p = add(mix(COUNT, STOOP, sstep(6.6, 8.6, t)), countArm(t), breathe(t, 0.4), { 'neck0.y': 0.4 * T, 'neck1.y': 0.35 * T, 'head.y': 0.25 * T }, part(0.35 * peek)); eye = 0.35 * peek;
  } else if (t < 11.4) {
    const amp = sstep(9.4, 9.8, t) * (1 - sstep(11.0, 11.4, t));
    p = add(mix(STOOP, TALL, sstep(9.0, 9.8, t)), walk(t, amp));
  } else if (t < 13.6) {
    const push = sstep(CUE.underBed, CUE.underBed + 0.5, t);
    p = add(mix(TALL, CROUCH, sstep(11.4, 11.95, t)), { 'neck0.x': 0.25 * push, 'upperR.y': 0.35 * noise1(t * 1.3, 9) * push }, breathe(t, 1.5));
  } else if (t < 15.4) {
    const amp = sstep(14.0, 14.2, t) * (1 - sstep(15.0, 15.3, t));
    p = add(mix(CROUCH, STOOP, sstep5(13.6, 14.1, t)), walk(t, amp, 1.3, 14.1), { 'neck0.y': 0.5 * (1 - sstep(13.6, 14.4, t)) });
  } else if (t < 19.2) {
    const into = sstep(CUE.fingers, CUE.fingers + 0.5, t), sl = SLAT_SOL.length ? add(mix(SLAT_SOL[0]!, SLAT_SOL[1]!, into), mix(SLAT_SOL[2]!, SLAT_SOL[3]!, into)) : {};
    const off = sstep(18.6, 19.0, t), k = sstep(CUE.part, CUE.part + 0.3, t) * (1 - sstep(CUE.close, CUE.close + 0.2, t));
    eye = sstep(CUE.eyeOpen, CUE.eyeOpen + 0.12, t) * (1 - sstep(CUE.blink, CUE.blink + 0.05, t) + sstep(CUE.blink + 0.11, CUE.blink + 0.18, t)) * (1 - sstep(CUE.close, CUE.close + 0.15, t));
    p = add(mix(add(mix(STOOP, SLAT, sstep(15.0, 15.6, t)), mix({}, sl, sstep(15.2, 15.6, t))), STOOP, off), part(k), walk(t, off, 1.3, 18.8), breathe(t, 1.6));
  } else if (t < 27.0) {
    const g = sstep(CUE.gap - 0.15, CUE.gap + 0.1, t);
    p = add(LURK, { 'neck0.x': -0.55 * g, 'neck0.y': -0.5 * g }, part(0.9 * g), twitch(t)); eye = g;
  } else if (t < CUE.crawlOut) {
    const amp = 1 - sstep(27.5, 27.8, t), lean = sstep(28.2, 28.7, t) * (1 - sstep(29.3, 29.9, t)), reach = sstep(27.7, 28.0, t) * (1 - sstep(28.2, 28.6, t));
    p = add(mix(STOOP, LEAN_IN, lean), walk(t, amp, 1.3, 27.0), { 'upperL.x': -1.2 * reach, 'upperR.x': -1.2 * reach });
  } else {
    // the ceiling: it was above you the whole time. Lunge: drops its head at you and the fingers fly open
    flip = true; yaw = Math.PI * 0.5;
    const L = sstep5(CUE.lunge, CUE.lunge + 0.26, t), H = sstep(CUE.ceiling, CUE.ceiling + 0.4, t);   // H: the head already hangs at you, hands parted, through the hold
    // above the door: body along the ceiling toward it, head hanging upside down in front of the door, face back at you
    pos = [lerp(-0.6, -0.75, L), lerp(2.2, 1.78, L), -1.8];   // drops off the plaster at you
    p = add(CEIL, { 'neck0.x': -0.9 + 0.55 * H, 'neck1.x': -0.35 + 0.6 * H, 'head.x': 0.55 * H, 'upperR.x': 1.3 * L, 'upperL.x': 1.3 * L, 'foreL.z': -0.6 * L, 'foreR.z': 0.6 * L, 'head.z': 0.22 * H }, part(0.3 + 0.6 * H + 0.4 * L, 0.85 * H + 0.4 * L), breathe(t, 2), twitch(t)); eye = sstep(CUE.ceiling + 0.3, CUE.ceiling + 0.45, t);
  }
  return { visible: true, pos, yaw, flip, rots: rots(p), eye: clamp(eye) };
}
