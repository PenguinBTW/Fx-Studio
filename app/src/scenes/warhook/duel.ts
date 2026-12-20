// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// warhook DUEL: the second style flip. After the tide hits, the film goes FULL anime for 4.55 s: the army's Warlord (introduced
// on the hill, standing in front of his men) is the only thing the tide can't move. Bram's ram skids to a stop in front of him,
// both sets of eyes ignite, the ram powers up (gold aura, spiked wool, burning eyes), they clash (impact frames, locked
// struggle, shockwave), the Warlord swings, the ram dodges with afterimages, and one uppercut sends him to the stars (ping).
// Everything is a pure function of the duel clock d (seconds since D1). Backgrounds go flat (InkPass bg replace).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeOutCubic, easeOutBack, type V3 } from '../../engine/voxel/core/math';
import { POSES, partPoses, type Pose, type Placement } from '../../engine/voxel/core/rig';
import { poseApply } from '../../engine/voxel/core/math';
import type { Look as Skin } from '../../engine/voxel/render/character';
import { box, mat } from './props';
import { height } from './town';

export const DUEL_LEN = 4.55;
export const DT = { slam: 0.42, d2: 0.6, d3a: 1.05, d3b: 1.3, d4: 1.55, d5: 2.15, dash: 2.2, clash: 2.42, sep: 2.85, d6: 3.15, swing: 3.3, d7: 3.75, upper: 3.98, ping: 4.4 };
/** the Warlord stands in front of his army; the duel happens where he stands */
export const WARLORD: V3 = [0, 0, -150];
export const DC: V3 = [WARLORD[0] - 2.2, 0, WARLORD[2]];
const gy = (x: number, z: number) => height(x, z) + 1;
export const WARLORD_SKIN: Skin = { skin: 0x3a302c, hair: 0x0c0b0e, top: 0x1c1a22, top2: 0x100f14, tee: 0xb8941c, bottom: 0x15141a, bottom2: 0x0e0d12, shoes: 0x0a0a0c, sleeves: 'long' };
export const WARLORD_SCALE = 1.55;

// ---------------------------------------------------------------- the Warlord
/** pre-duel: marches over the crest with the army and plants himself in front; duel: the choreography */
export function warlordState(s: number, d: number | null, ridge: number): { pl: Placement; pose: Pose; flying: boolean; visible: boolean } {
  const x = WARLORD[0], z0 = WARLORD[2];
  if (d === null) {
    const march = smooth(ridge - 0.5, ridge + 2.2, s), z = z0 - 20 * (1 - march), p = march < 1 ? POSES.walk((s - ridge) * 1.6, 0.8) : POSES.stand(s);
    p.armR = [-0.35, 0, 0.12]; p.armL = [-0.2, 0, 0.1];
    return { pl: { p: [x, gy(x, z), z], yaw: 0, scale: WARLORD_SCALE }, pose: p, flying: false, visible: s > ridge - 0.6 };
  }
  const turn = smooth(0.0, 0.25, d), yaw = lerp(0, -Math.PI / 2, turn);
  let px = x, py = gy(x, z0), p = POSES.stand(d);
  p.legR = [-0.35, 0, 0.12]; p.legL = [0.3, 0, 0.12]; p.hip = -0.08; p.armL = [-0.5, 0, 0.35];
  if (d < DT.d2) { const up = smooth(0.12, 0.34, d), down = smooth(0.36, DT.slam, d); p.armR = [lerp(lerp(-0.6, -3.05, up), -0.55, down), 0, 0.15]; p.body = [lerp(0, -0.2, up) + down * 0.45, 0, 0]; p.head = [down * 0.25, 0, 0]; }
  else if (d < DT.d5) { p.armR = [-1.25, 0.35, 0.2]; p.body = [0.18, 0, 0]; p.head = [0.12, 0, 0]; }
  else if (d < DT.d6) {
    const raise = smooth(DT.d5, DT.dash, d), strike = smooth(DT.dash + 0.06, DT.clash, d), lock = d >= DT.clash && d < DT.sep, back = easeOutCubic(clamp((d - DT.sep) / 0.3));
    // the strike blends into the LOCK pose exactly (so the blade is where the horns are when they meet), the lock only jitters
    const j = lock ? Math.sin(d * 70) * 0.02 : 0, k = strike * (1 - back);
    p.armR = [lerp(lerp(-1.25, -2.95, raise), -1.72, strike) + j, 0, 0.15]; p.body = [lerp(0.18, 0.38, k), 0, 0]; p.head = [0.1, 0, 0];
    p.legR = [lerp(-0.35, -0.75, k), 0, 0.12]; p.legL = [lerp(0.3, 0.55, k), 0, 0.12]; p.hip = lerp(-0.08, -0.18, k);
    px = x + 1.4 * back;
  } else if (d < DT.upper) {
    const swing = smooth(DT.swing - 0.12, DT.swing + 0.08, d); px = x + 0.6;
    p.armR = [-1.55, lerp(1.5, -1.5, swing), 0.2]; p.body = [0.15, lerp(0.6, -0.7, swing), 0]; p.head = [0, -p.body[1] * 0.5, 0];
  } else {
    const u = d - DT.upper, vy = 15, T = 2.0, uu = Math.min(u, T);
    const fp = POSES.fall(u * 4); fp.tilt = [-u * 7, u * 2.5];
    return { pl: { p: [x + 0.6 + 3.5 * uu, py + vy * uu - 3.2 * uu * uu, z0 - 0.6 * uu], yaw: yaw + u * 6, scale: WARLORD_SCALE }, pose: fp, flying: true, visible: true };
  }
  return { pl: { p: [px, py, z0], yaw, scale: WARLORD_SCALE }, pose: p, flying: false, visible: true };
}
/** horned helm (covers the head; the visor slit glows), red cape, giant black sword */
export function buildWarlordGear() {
  const blk = mat(0x16151b, 0.02), trim = mat(0xb8941c, 0.25), bone = mat(0xe8dcc0), red = mat(0x9a1414, 0.08), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 0.6, 0.3) });
  const helm = new THREE.Group(); // in head-local blocks (head box is 0.5 wide); origin at the neck pivot
  helm.add(box(0.6, 0.56, 0.6, 0, 0.27, 0, blk), box(0.62, 0.06, 0.62, 0, 0.04, 0, trim), box(0.08, 0.18, 0.5, 0, 0.62, -0.02, red));
  for (const sx of [-1, 1]) { helm.add(box(0.12, 0.12, 0.12, sx * 0.34, 0.46, 0.05, bone), box(0.1, 0.22, 0.1, sx * 0.42, 0.6, 0.05, bone), box(0.08, 0.16, 0.08, sx * 0.45, 0.78, 0.02, bone)); }
  helm.add(box(0.36, 0.05, 0.02, 0, 0.3, 0.305, glow));
  const cape = new THREE.Group(); const cl = box(0.62, 1.15, 0.05, 0, -0.575, 0, red); cape.add(cl, box(0.64, 0.08, 0.08, 0, 0, 0, trim));
  const sword = new THREE.Group(); const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.25, 0.15) });
  sword.add(box(0.2, 1.95, 0.08, 0, -1.25, 0.06, mat(0x1c1b22, 0.05)), box(0.05, 1.95, 0.085, 0.09, -1.25, 0.06, edge), box(0.62, 0.12, 0.16, 0, -0.24, 0.06, trim), box(0.1, 0.36, 0.1, 0, 0.0, 0.06, mat(0x3a2418)));
  sword.scale.setScalar(1.0);
  return { helm, cape, sword };
}

// ---------------------------------------------------------------- the duel ram (Bram's ram, powered up)
const RS = 1.12, HEAD_FWD = 1.27, HEAD_UP = 1.3;            // ram scale; face front + face height in ram units (measured by duelqa.ts)
/** the Warlord's blade (hilt, tip) at duel time d */
export function bladeAt(d: number): [V3, V3] { const w = warlordState(1000 + d, d, 0), A = partPoses(w.pl, w.pose).armR; return [poseApply(A, [0, -11 - 0.3 * 16, -1]), poseApply(A, [0, -11 - 3.1 * 16, -1])]; }
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** where the horns meet the steel (CLANG) and where the ram's skull meets the Warlord's chin (the uppercut) */
export const CLASH_PT: V3 = (() => { const [h, t] = bladeAt(DT.clash + 0.1); return L3(h, t, 0.42); })();
export const CHIN_PT: V3 = (() => { const w = warlordState(1000 + DT.upper - 0.001, DT.upper - 0.001, 0), P = partPoses(w.pl, w.pose); const f = poseApply(P.body, [0, 10, 2.2]), n = poseApply(P.head, [0, 0, 0]); return [f[0] + 0.06, n[1] - 0.05, f[2]]; })();
/** ram origin so its face front sits exactly on point c (level head, pitch 0) */
/** face point of the ram in world-relative terms for a given pitch (positive = head down): rotate (0, up, fwd) about x */
export const faceOff = (pitch: number): [number, number] => [(HEAD_UP * Math.sin(pitch) + HEAD_FWD * Math.cos(pitch)) * RS, (HEAD_UP * Math.cos(pitch) - HEAD_FWD * Math.sin(pitch)) * RS];
const CHARGE = 0.35; // head-down like a real ram
const faceAt = (c: V3, pitch = 0): { x: number; lift: number } => { const [f, u] = faceOff(pitch), x = c[0] - f; return { x, lift: c[1] - (gy(x, c[2]) + u) }; };
export function duelRamState(d: number) {
  const inClash = smooth(DT.d4, DT.dash, d) * (1 - smooth(DT.sep, DT.sep + 0.3, d)), z = lerp(DC[2], CLASH_PT[2], inClash); let x = DC[0] - 3.0, lift = 0, pitch = 0, run = 0, skid = 0;
  const C = faceAt(CLASH_PT, CHARGE), U = faceAt(CHIN_PT), start = C.x - 2.6;
  if (d < DT.d2) x = start - 9;
  else if (d < DT.d5) { const u = clamp((d - DT.d2) / 0.42); x = lerp(start - 9, start, easeOutCubic(u)); skid = u < 1 ? 1 - u : 0; run = u < 0.5 ? 1 : 0; pitch = -0.25 * skid; }
  else if (d < DT.d6) {
    const dash = smooth(DT.dash, DT.clash, d), lock = d >= DT.clash && d < DT.sep, back = easeOutCubic(clamp((d - DT.sep) / 0.3));
    x = lerp(start, C.x, dash) - 2.6 * back; lift = C.lift * dash * (1 - back); pitch = CHARGE * smooth(DT.dash, DT.dash + 0.1, d) * (1 - back); run = d < DT.clash ? 1 : 0;
    if (lock) { x = C.x + Math.sin(d * 70) * 0.02; lift = C.lift; pitch = CHARGE; }
  } else if (d < DT.d7) { const u = clamp((d - (DT.swing - 0.1)) / 0.45); x = C.x - 2.6 + u * 0.4; lift = Math.sin(u * Math.PI) * 2.9; pitch = -0.4 * Math.sin(u * Math.PI); }
  else {
    const u = clamp((d - DT.d7) / (DT.upper - DT.d7)), af = d > DT.upper ? clamp((d - DT.upper) / 0.45) : 0, x0 = C.x - 2.2;
    x = d < DT.upper ? lerp(x0, U.x, 1 - (1 - u) * (1 - u)) : U.x + 0.5 * af; lift = d < DT.upper ? U.lift * (1 - (1 - u) * (1 - u)) : U.lift + 0.9 * Math.sin(af * Math.PI * 0.5) - (U.lift + 0.9) * af * af; pitch = d < DT.upper ? -0.3 * Math.sin(u * Math.PI) * (1 - u) : -0.5 * smooth(0.0, 0.3, af) * (1 - af); run = u < 1 ? 1 : 0;
  }
  const aura = smooth(DT.d4 + 0.05, DT.d4 + 0.45, d), spikes = easeOutBack(clamp((d - DT.d4 - 0.15) / 0.3), 2);
  return { p: [x, gy(x, z) + Math.max(-0.2, lift) + (run ? Math.abs(Math.sin(d * 13)) * 0.12 : 0), z] as V3, yaw: Math.PI / 2, pitch, run, phase: d * 13, aura, spikes, skid };
}
/** the ram's power-up: two additive aura shells, five gold wool spikes, brighter eyes; plus 3 afterimage ghosts */
export function buildPowerUp() {
  const add = (c: [number, number, number], o: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
  const aura = new THREE.Group(); const outer = box(1.9, 2.5, 2.4, 0, 1.15, 0, add([3.0, 1.6, 0.2], 0.4)), inner = box(1.35, 1.85, 1.85, 0, 1.0, 0, add([3.2, 2.6, 1.0], 0.3));
  outer.castShadow = inner.castShadow = false; aura.add(outer, inner);
  const spikes = new THREE.Group(); const gold = mat(0xffd84a, 0.55);
  for (const [x, y, z, rx, rz, h] of [[0, 1.85, 0.55, -0.5, 0, 0.55], [-0.22, 1.78, 0.4, -0.7, 0.35, 0.45], [0.22, 1.78, 0.4, -0.7, -0.35, 0.45], [0, 1.7, 0.1, -1.0, 0, 0.5], [0, 1.62, -0.35, -1.3, 0, 0.42]] as const) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, 0, rz); g.add(box(0.18, h, 0.18, 0, h / 2, 0, gold)); spikes.add(g);
  }
  const ghosts: THREE.Group[] = [];
  for (let k = 0; k < 3; k++) { const g = new THREE.Group(), m = add([1.8, 1.2, 0.4], 0.28 - k * 0.07); g.add(box(1.0, 0.9, 1.4, 0, 1.0, 0, m), box(0.55, 0.55, 0.62, 0, 1.3, 0.95, m)); ghosts.push(g); }
  return { aura, outer, inner, spikes, ghosts };
}

// ---------------------------------------------------------------- sheep bowled away by the Warlord's slam (D1)
export function bowledSheep(k: number, d: number) {
  const a = -1.2 + k * 0.8, r0 = 3.2 + (k % 2) * 1.2, x0 = WARLORD[0] + Math.cos(a) * r0, z0 = WARLORD[2] + Math.sin(a) * r0;
  const u = Math.max(0, d - DT.slam), vy = 7 + (k % 3), vr = 7;
  const x = x0 + Math.cos(a) * vr * u, z = z0 + Math.sin(a) * vr * u, y = Math.max(gy(x, z), gy(x0, z0) + vy * u - 12 * u * u);
  return { p: [x, d < DT.slam ? gy(x0, z0) : y, z] as V3, yaw: a + Math.PI / 2 + u * 8, roll: u * 9 };
}

// ---------------------------------------------------------------- render-mode envelope for the InkPass in the duel
/** bg flatten distance (camera space, blocks) per duel shot, impact-frame mode at the hits (1 = black on white, 2 = white on black) */
export function duelMode(shot: string, d: number): { bgDepth: number; impact: number } {
  const bg: Record<string, number> = { D1: 14, D2: 11, D3a: 4, D3b: 4, D4: 9, D5: 13, D6: 11, D7: 16 };
  const hit = (t0: number) => { const f = Math.floor((d - t0) * 30); return f < 0 || f > 3 ? 0 : [1, 2, 1, 2][f]!; };
  return { bgDepth: bg[shot] ?? 12, impact: hit(DT.slam) || hit(DT.clash) || hit(DT.upper) };
}

// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
