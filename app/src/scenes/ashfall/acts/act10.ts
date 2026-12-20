// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 10 (132.5 - 147.5 s, bridge): the ash plain at blue hour. Small and still. WHERE DO WE BEGIN lies in pale rubble
// on the ground, THE RUBBLE is a slab leaning out of the pile, OR OUR SINS are the long shadows of the stone crowd.
// Wren finds the gold tile under the ash; Milo carries one block and sets it down on the bar the drums return.
import * as THREE from 'three';
import { AshStage, ASH, bar } from '../world/stage';
import type { Shot } from '../../../engine/voxel/render/stage';
import type { Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { LightField } from '../../../engine/voxel/core/light';
import { POSES, lerpPose, type Pose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter, VoxelCrowd, type CrowdMember, type Look as Skin } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, fbm2, hash2, lerp, smooth, type V3 } from '../../../engine/voxel/core/math';
import { MILO, WREN } from '../world/cast';

export const T0 = bar(70), T_END = bar(78), PI = Math.PI;
export { M2, W1 as WREN_END, STONE, STONE2 };
export const T_SET10 = bar(78);
const T_CUT1 = 136.75, T_CUT2 = 138.5, T_CUT3 = 140.75, T_CUT4 = 144.55, T_SET = bar(78);
const T_TILE = 142.2;
// ---- geography (origin = where they landed; ground top at y = 1)
const WORDS = [{ w: 'WHERE', t: 134.5 }, { w: 'DO', t: 134.72 }, { w: 'WE', t: 135.0 }, { w: 'BEGIN', t: 135.3 }];
export const PILE = { x: -24, z: -17, r: 11, h: 7 };
export const STUB = { x: -10, z: -19 };
export const FIG_Z = -72, SH_LEN = 2, SH_STEP = 7;
const SINS = [{ w: 'OR', t: 138.76 }, { w: 'OUR', t: 139.22 }, { w: 'SINS', t: 139.76 }];
export const TILE: V3 = [3.4, 1.12, -4.6];
const flat = (x: number, z: number) => {
  const a = smooth(7, 34, Math.hypot(x, z));
  const words = 1 - smooth(0, 10, Math.max(Math.abs(x) - 50, Math.abs(z - 28) - 20));
  const sins = 1 - smooth(0, 10, Math.max(Math.abs(x) - 52, Math.abs(z - (FIG_Z + 14)) - 20));
  const work = 1 - smooth(0, 8, Math.hypot(x - STUB.x, z - STUB.z) - 9);
  const av = (1 - smooth(0, 10, Math.abs(x + 3) - 27)) * (1 - smooth(-22, -10, z));
  return a * (1 - words) * (1 - sins) * (1 - work) * (1 - av);
};
export const ashH = (x: number, z: number) => Math.round((fbm2(x * 0.045, z * 0.045, 360, 3) - 0.5) * 9 * flat(x, z));
const STONE: Skin = { skin: 0x8f9296, hair: 0x7c7f84, top: 0x9a9da2, top2: 0x85888d, bottom: 0x7e8186, shoes: 0x6c6f74 };
const STONE2: Skin = { skin: 0x9a9ca0, hair: 0x86888c, top: 0x8a8c91, bottom: 0x94969a, shoes: 0x75777b, longHair: true, skirt: true };

// ---- the kids: pure functions of time
const seg = (a: [number, number], b: [number, number], ta: number, tb: number, t: number) => {
  const u = smooth(ta, tb, t), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { x: lerp(a[0], b[0], u), z: lerp(a[1], b[1], u), yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), ph: (u * L) / 1.5, moving: t > ta && t < tb };
};
const M0: [number, number] = [0.7, 1.32], M1: [number, number] = [PILE.x + 10.2, PILE.z + 4.5], M2: [number, number] = [STUB.x + 0.5, STUB.z + 2.2];
const reach = (t: number, k: number): Pose => { const p = POSES.kneel(t); p.armR = [-1.1 - 0.3 * k, 0, -0.25]; p.armL = [-1.1 - 0.3 * k, 0, 0.25]; p.body = [0.35 + 0.2 * k, 0, 0]; p.head = [0.3, 0, 0]; return p; };
const carry = (p: Pose): Pose => ({ ...p, armR: [-1.25, 0, -0.3], armL: [-1.25, 0, 0.3] });
export function miloAt(t: number): { pl: { p: V3; yaw: number }; pose: Pose; held: number } {
  if (t < 135.4) { const up = smooth(134.6, 135.4, t); return { pl: { p: [M0[0], 1 - 0.15 * (1 - up), M0[1]], yaw: lerp(-0.3, -2.2, up) }, pose: lerpPose(POSES.sit(t + 1), POSES.stand(t), up), held: 0 }; }
  if (t < 144.6) { const s = seg(M0, M1, 135.4, 143.2, t), look = smooth(143.0, 143.8, t); return { pl: { p: [s.x, 1 + ashH(s.x, s.z), s.z], yaw: s.yaw }, pose: s.moving ? POSES.walk(s.ph, 0.8) : lerpPose(POSES.stand(t), reach(t, 0), look * smooth(144.0, 144.6, t)), held: 0 }; }
  if (t < 145.9) { const k = smooth(144.6, 145.3, t), up = smooth(145.35, 145.9, t), s = seg(M0, M1, 0, 1, 2); return { pl: { p: [s.x, 1, s.z], yaw: s.yaw }, pose: lerpPose(reach(t, k), carry(POSES.stand(t)), up), held: smooth(145.25, 145.35, t) }; }
  const s = seg(M1, M2, 145.9, 147.0, t), dn = smooth(147.0, T_SET, t), after = smooth(T_SET, T_SET + 0.5, t);
  const yaw = lerp(s.yaw, PI, smooth(146.8, 147.2, t));
  return { pl: { p: [s.x, 1, s.z], yaw }, pose: lerpPose(lerpPose(carry(s.moving ? POSES.walk(s.ph) : POSES.stand(t)), reach(t, 0.6), dn), POSES.stand(t), after), held: 1 };
}
const W0: [number, number] = [-0.7, -1.32], W1: [number, number] = [TILE[0] - 0.9, TILE[2] + 0.9];
const brush = (t: number): Pose => { const p = POSES.kneel(t), s = Math.sin(t * 9); p.armR = [-1.0, 0, -0.3 + s * 0.35]; p.body = [0.4, s * 0.05, 0]; p.head = [0.45, 0, 0]; return p; };
const cup = (t: number): Pose => { const p = POSES.kneel(t); p.armR = [-1.35, 0, -0.35]; p.armL = [-1.35, 0, 0.35]; p.body = [0.22, 0, 0]; p.head = [0.4, 0, 0]; return p; };
export function wrenAt(t: number): { pl: { p: V3; yaw: number }; pose: Pose } {
  const yawT = Math.atan2(TILE[0] - W1[0], TILE[2] - W1[1]);
  if (t < 137.6) { const up = smooth(136.6, 137.6, t); return { pl: { p: [W0[0], 1 - 0.15 * (1 - up), W0[1]], yaw: lerp(0.3, 1.2, up) }, pose: lerpPose(POSES.sit(t), POSES.stand(t), up) }; }
  const s = seg(W0, W1, 137.6, 139.8, t);
  if (t < 139.8) return { pl: { p: [s.x, 1, s.z], yaw: s.yaw }, pose: POSES.walk(s.ph, 0.7) };
  const kn = smooth(139.8, 140.6, t), br = smooth(140.6, 141.0, t) * (1 - smooth(T_TILE - 0.15, T_TILE + 0.2, t)), cp = smooth(T_TILE + 0.5, T_TILE + 1.3, t), up = smooth(145.2, 146.2, t);
  let p = lerpPose(POSES.stand(t), POSES.kneel(t), kn); p = lerpPose(p, brush(t), br); p = lerpPose(p, cup(t), cp);
  p = lerpPose(p, { ...POSES.stand(t), armR: [-1.3, 0, -0.35], armL: [-1.3, 0, 0.35], head: [0.25, 0, 0] }, up);
  return { pl: { p: [W1[0], 1, W1[1]], yaw: lerp(lerp(s.yaw, yawT, kn), Math.atan2(M2[0] - W1[0], M2[1] - W1[1]), smooth(146.2, 147.2, t)) }, pose: p };
}
/** where the tile is: in the ash until she lifts it, then in her hands */
export function tileAt(t: number): V3 {
  const w = wrenAt(t), k = smooth(T_TILE + 0.5, T_TILE + 1.3, t), up = smooth(145.2, 146.2, t), f = [Math.sin(w.pl.yaw), Math.cos(w.pl.yaw)];
  const hand: V3 = [w.pl.p[0] + f[0]! * 0.62, lerp(1.62, 2.12, up), w.pl.p[2] + f[1]! * 0.62];
  return [lerp(TILE[0], hand[0], k), lerp(TILE[1], hand[1], k), lerp(TILE[2], hand[2], k)];
}

export const BLUE: Look = {
  ...ASH,
  zenith: [0.035, 0.055, 0.13], mid: [0.1, 0.15, 0.3], horizon: [0.42, 0.5, 0.72], glow: [0.5, 0.52, 0.7], ground: [0.08, 0.09, 0.13],
  sunDir: [0.05, -0.06, -1], sunDisc: [0, 0, 0], halo: [0.35, 0.4, 0.6],
  light: [1.7, 1.95, 2.8], lightDir: [0.04, 0.27, -1],
  hemiSky: [0.3, 0.4, 0.74], hemiGround: [0.13, 0.15, 0.22], hemi: 0.62,
  fog: [0.15, 0.2, 0.34], fogDensity: 0.005, cloud: [0.24, 0.28, 0.42], cloudShade: [0.07, 0.09, 0.16], clouds: 1, cloudCover: 0.6, rays: 0,
  minLight: 0.1,
  post: { ...ASH.post, bloom: 0.75, bloomThreshold: 0.9, vignette: 0.55, grade: { lift: [0.0, 0.004, 0.016], gamma: [0.97, 0.99, 1.03], gain: [0.95, 1.0, 1.1], saturation: 0.9 } as any },
};

/** Everything standing on the plain, shared with act 11 (which rebuilds it). */
export function buildPlain(RAD = 170) {
  const R = Math.round, g = new Grid('plain'), gravel = B.gravel!;
  const top = (x: number, z: number) => ashH(x, z);
  // shadow letters: one stone figure per letter, the letter is its shadow stretched away from the low light
  const shadow = new Map<string, number>(), figs: { x: number; z: number; t: number }[] = [];
  const letters = SINS.flatMap((s, wi) => [...s.w].map((ch, i) => ({ ch, t: s.t + i * 0.09, gap: wi })));
  const total = letters.length * SH_STEP + 2 * SH_STEP; let slot = 0, lastGap = 0;
  for (const L of letters) {
    if (L.gap !== lastGap) { slot++; lastGap = L.gap; }
    const xc = R(total / 2 - SH_STEP / 2 - slot * SH_STEP); slot++;
    const C = wordCells(L.ch, 'block');
    for (const [c, r] of C.cells) for (let k = 0; k < SH_LEN; k++) {
      const x = xc + R(C.width / 2) - c, z = FIG_Z + 3 + r * SH_LEN + k;
      shadow.set(`${x},${z}`, L.t + (r * SH_LEN + k) * 0.012);
    }
    figs.push({ x: xc, z: FIG_Z, t: L.t });
  }
  for (let x = -RAD; x <= RAD; x++) for (let z = -RAD; z <= RAD; z++) {
    const d = Math.hypot(x, z); if (d > RAD) continue;
    const h = top(x, z);
    for (let k = h - 2; k <= h; k++) g.set(x, k, z, hash2(x, z, 361) < 0.16 ? B.andesite! : gravel);
  }
  // the words on the ground: pale rubble, two courses in places
  const words = new Grid('where'), wT = new Map<string, number>(), pale = [B.calcite!, B.white_concrete!, B.white_concrete!, B.calcite!, B.diorite!];
  const lines = [[WORDS[0]!, WORDS[1]!, WORDS[2]!], [WORDS[3]!]];
  lines.forEach((line, li) => {
    const Cs = line.map((w) => wordCells(w.w, 'block')), width = Cs.reduce((a, c) => a + c.width, 0) + (line.length - 1) * 5; let c0 = -R(width / 2);
    Cs.forEach((C, i) => { for (const [c, r] of C.cells) for (let e = 0; e < 4; e++) {
      const x = -(c0 + c) * 2 - (e & 1), z = 31 - li * 18 + r * 2 + (e >> 1), t = line[i]!.t - 0.1 + c * 0.012 + hash2(x, z, 401) * 0.12;
      words.set(x, 1, z, pale[Math.floor(hash2(x, z, 402) * pale.length)]!); wT.set(`${x},${z}`, t);
      if (hash2(x, z, 403) < 0.07) words.set(x, 2, z, pale[Math.floor(hash2(z, x, 404) * pale.length)]!);
    } c0 += C.width + 5; });
  });
  // the pile
  const rub = [B.stone!, B.cobble!, B.andesite!, B.stone_bricks!, B.cracked_stone_bricks!, B.cut_sandstone!, B.calcite!];
  for (let x = -PILE.r - 3; x <= PILE.r + 3; x++) for (let z = -PILE.r - 3; z <= PILE.r + 3; z++) {
    const d = Math.hypot(x, z) / PILE.r, h = R(PILE.h * Math.max(0, 1 - d * d) * (0.6 + 0.6 * fbm2(x * 0.3, z * 0.3, 410, 2)) + (d < 1.15 && hash2(x, z, 411) < 0.12 ? 1 : 0));
    for (let k = 1; k <= h; k++) g.set(PILE.x + x, top(PILE.x + x, PILE.z + z) + k, PILE.z + z, rub[Math.floor(hash2(x * 3 + k, z, 412) * rub.length)]!);
  }
  // ruins: column stumps, broken arches, wall fragments, thicker and taller away from the middle
  const clear = (x: number, z: number) => (Math.abs(x) < 54 && Math.abs(z - 28) < 24) || (Math.abs(x) < 58 && z < FIG_Z + 34 && z > FIG_Z - 6) || Math.hypot(x, z) < 12 || Math.hypot(x - PILE.x, z - PILE.z) < PILE.r + 4 || Math.hypot(x - STUB.x, z - STUB.z) < 8 || (x > -16 && x < 8 && z > -22 && z < 4) || (Math.abs(x) < 66 && z < FIG_Z - 5);
  const QP = B.quartz_pillar ?? B.calcite!, QB = B.quartz_block ?? B.calcite!, QC = B.chiseled_quartz_block ?? B.calcite!;
  for (let i = 0; i < 520; i++) {
    const a = hash2(i, 1, 420) * 6.283, d = 14 + Math.pow(hash2(i, 2, 420), 0.8) * 150, x = R(Math.cos(a) * d), z = R(Math.sin(a) * d); if (clear(x, z)) continue;
    const y = top(x, z), kind = hash2(i, 3, 420), big = 1 + d / 70;
    if (kind < 0.55) { const m = 2 + Math.floor(hash2(i, 4, 420) * 7 * big); for (let k = 1; k <= m; k++) g.set(x, y + k, z, k === m && m > 5 ? QC : QP); if (m > 6) { g.set(x + 1, y + 1, z, QB); g.set(x - 1, y + 1, z, QB); } }
    else if (kind < 0.8) { const w = 4 + Math.floor(hash2(i, 5, 420) * 7), ax = hash2(i, 6, 420) < 0.5; for (let u = 0; u < w; u++) { const m = Math.max(1, R((2 + hash2(i, u, 421) * 4) * big * (1 - Math.abs(u - w / 2) / w))); for (let k = 1; k <= m; k++) g.set(x + (ax ? u : 0), top(x + (ax ? u : 0), z + (ax ? 0 : u)) + k, z + (ax ? 0 : u), hash2(u, k, 422 + i) < 0.3 ? B.cracked_stone_bricks! : B.stone_bricks!); } }
    else { const hgt = R(5 + hash2(i, 7, 420) * 5 * big), sp = 4, ax = hash2(i, 8, 420) < 0.5, broke = hash2(i, 9, 420);
      for (let u = 0; u <= sp + 1; u++) for (let k = 1; k <= hgt; k++) { const post = u === 0 || u === sp + 1, arch = k >= hgt - 1 && !(k === hgt - 1 && u > 1 && u < sp); if (!(post || arch)) continue; if (broke < 0.6 && u > sp * broke * 1.6 && k > 2 + hash2(u, i, 423) * 3) continue; g.set(x + (ax ? u : 0), y + k, z + (ax ? 0 : u), B.cut_sandstone!); } }
  }
  // far ruins for the horizon line
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + hash2(i, 1, 430), d = 120 + hash2(i, 2, 430) * 40, x = R(Math.cos(a) * d), z = R(Math.sin(a) * d), w = 6 + R(hash2(i, 3, 430) * 12), hgt = 10 + R(hash2(i, 4, 430) * 22), y = top(x, z);
    for (let u = 0; u < w; u++) for (let v = 0; v < 3; v++) { const m = R(hgt * (0.35 + 0.65 * hash2(R(u / 3), i, 431))); for (let k = 1; k <= m; k++) if (u % 6 < 2 || k > m - 2 || k < 3) g.set(x + u, y + k, z + v, B.stone_bricks!); } }
  return { g, words, wT, shadow, figs };
}

export default class Act10 extends AshStage {
  protected milo!: VoxelCharacter; protected wren!: VoxelCharacter; protected crowd!: VoxelCrowd;
  protected P!: ReturnType<typeof buildPlain>;
  protected rad = 170;
  protected figs: { p: V3; yaw: number; pose: Pose }[] = [];
  /** hooks for act 11, which rebuilds this plain */
  protected groundEnd(_x: number, _y: number, _z: number): number { return 1e7; }
  protected darkEnd(_x: number, _z: number): number { return 1e7; }
  protected figEnd(_i: number): number { return 1e9; }
  protected slabEnd = 1e9;
  protected tilePos(t: number): V3 { return tileAt(t); }
  protected moreFigs(_g: Grid) {}
  protected build() {
    this.look = BLUE;
    const P = (this.P = buildPlain(this.rad)), g = P.g;
    const dark = new Grid('shadow');
    for (const [k] of P.shadow) { const [x, z] = k.split(',').map(Number) as [number, number]; dark.set(x, ashH(x, z), z, B.blackstone ?? B.black_concrete!); }
    this.lf = LightField.fromGrids([g, P.words]);
    this.addGrid(g, { light: { field: this.lf }, span: (x, y, z) => { const t = P.shadow.get(`${x},${z}`); return t !== undefined && y === ashH(x, z) ? [-1, t] : [-1, this.groundEnd(x, y, z)]; } });
    this.addGrid(dark, { constLight: [9, 0], castShadow: false, span: (x, _y, z) => [P.shadow.get(`${x},${z}`)!, this.darkEnd(x, z)] });
    this.addGrid(P.words, { constLight: [15, 7], span: (x, _y, z) => [P.wT.get(`${x},${z}`)!, 1e7] });
    for (const [k, t] of P.wT) { const [x, z] = k.split(',').map(Number) as [number, number]; if (hash2(x, z, 440) > 0.07) continue; this.fx.burst([x + 0.5, 1.6, z + 0.5], t, 4, PK.PUFF, { speed: 2.4, dir: [0.4, 1, 0], spread: 0.8, life: 1.5, size: 1.0, col: [0.5, 0.55, 0.66], gain: 0.4, jitter: 0.3 }); }

    // ---- THE RUBBLE: a fallen slab of wall leaning out of the pile, the words still on it
    const slab = new Grid('slab'), SS = 0.5, C1 = wordCells('THE', 'block'), C2 = wordCells('RUBBLE', 'block'), SW = C2.width + 6, SH = 22, ink = B.blackstone ?? B.deepslate!;
    for (let c = 0; c < SW; c++) for (let r = 0; r < SH; r++) { const e = Math.min(c, SW - 1 - c, SH - 1 - r); if (e < 2 && hash2(c, r, 450) < 0.5) continue; slab.set(c, r, 0, hash2(c, r, 451) < 0.22 ? B.diorite! : B.calcite!); if (hash2(c, r, 452) < 0.5) slab.set(c, r, -1, B.stone_bricks!); }
    for (const [c, r] of C1.cells) slab.set(3 + c, SH - 9 + r, 0, ink);
    for (const [c, r] of C2.cells) slab.set(3 + c, SH - 18 + r, 0, ink);
    const sy = Math.atan2(-PILE.x, -PILE.z) - 0.25, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, sy, 0.07, 'YXZ'));
    const sx = PILE.x + Math.sin(sy) * 9.5 - Math.cos(sy) * SW * SS * 0.5, sz = PILE.z + Math.cos(sy) * 9.5 + Math.sin(sy) * SW * SS * 0.5;
    const pc = this.addPiece(() => ({ p: [sx, 1.0, sz], q: [q.x, q.y, q.z, q.w], s: SS }), { visible: (t) => t < this.slabEnd });
    this.addGrid(slab, { parent: pc.group, constLight: [13, 0] });

    // ---- the stone crowd: one per shadow letter, and the rest scattered where they stood
    const members: CrowdMember[] = [], frozen = (i: number): Pose => { const k = hash2(i, 1, 460), ph = hash2(i, 2, 460) * 9; return k < 0.2 ? POSES.holdUp(ph) : k < 0.4 ? POSES.lookUp(ph) : k < 0.55 ? POSES.kneel(ph) : k < 0.7 ? POSES.hug(ph) : k < 0.85 ? POSES.run(ph) : POSES.point(ph); };
    P.figs.forEach((f, i) => { const pose = i % 3 === 0 ? POSES.lookUp(i) : i % 3 === 1 ? POSES.holdUp(i) : POSES.stand(i); this.figs.push({ p: [f.x + 0.5, 1, f.z + 0.5], yaw: PI + (hash2(i, 3, 461) - 0.5) * 0.5, pose }); });
    for (let i = 0, k = 0; k < 44 && i < 900; i++) {
      const a = hash2(i, 4, 462) * 6.283, d = 9 + hash2(i, 5, 462) * 60, x = Math.cos(a) * d, z = Math.sin(a) * d, rx = Math.round(x), rz = Math.round(z);
      if ((Math.abs(x) < 54 && Math.abs(z - 28) < 24) || (Math.abs(x) < 56 && z < FIG_Z + 32) || Math.hypot(x - PILE.x, z - PILE.z) < PILE.r + 2 || Math.hypot(x - STUB.x, z - STUB.z) < 9 || Math.hypot(x - M1[0], z - M1[1]) < 9 || g.get(rx, ashH(rx, rz) + 1, rz)) continue;
      const pose = frozen(i), yaw = hash2(i, 6, 462) * 6.283, y = 1 + ashH(rx, rz);
      this.figs.push({ p: [x, y, z], yaw, pose }); k++;
    }
    this.moreFigs(g);
    this.figs.forEach((f, i) => members.push({ skin: i % 2, sky: 0.9, at: (t) => ({ pl: { p: f.p, yaw: f.yaw }, pose: f.pose, visible: t < this.figEnd(i) }) }));
    this.crowd = new VoxelCrowd(members, [STONE, STONE2]); this.S.add(this.crowd.group);

    // ---- the block Milo carries, and where he sets it: the first course of a wall that is not there yet
    const one = new Grid('one'); one.set(0, 0, 0, B.cut_sandstone!);
    const hb = this.addPiece((t) => {
      t = Math.min(t, T_SET + 0.4); const m = miloAt(t), f = [Math.sin(m.pl.yaw), Math.cos(m.pl.yaw)], dn = smooth(147.0, T_SET, t), src: V3 = [M1[0] + f[0]! * 0.9, 1.0, M1[1] + f[1]! * 0.9];
      const hand: V3 = [m.pl.p[0] + f[0]! * lerp(0.75, 1.2, dn), m.pl.p[1] + lerp(0.85, 0.02, dn * dn), m.pl.p[2] + f[1]! * lerp(0.75, 1.2, dn)];
      const k = smooth(145.3, 145.9, t);
      return { p: [lerp(src[0], hand[0], k) - 0.5, lerp(src[1], hand[1], k), lerp(src[2], hand[2], k) - 0.5], q: [0, 0, 0, 1], s: 1 };
    });
    this.addGrid(one, { parent: hb.group, constLight: [13, 0] });
    this.fx.burst([M2[0], 1.1, M2[1] - 1.2], T_SET, 26, PK.PUFF, { speed: 3.2, dir: [0, 0.4, 0], spread: 1, life: 1.6, size: 1.2, col: [0.55, 0.6, 0.7], gain: 0.6, jitter: 0.02 });

    // ---- the gold tile under the ash
    const tg = new Grid('tile'); tg.set(0, 0, 0, B.gold_block!);
    const tp = this.addPiece((t) => { const p = this.tilePos(t); return { p: [p[0] - 0.25, p[1] - 0.06, p[2] - 0.25], q: [0, 0, 0, 1], s: 1 }; });
    const flat = new THREE.Group(); flat.scale.set(0.5, 0.12, 0.5); tp.group.add(flat);
    this.addGrid(tg, { parent: flat, constLight: [15, 15], castShadow: false });
    const cover = new Grid('cover'); for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) cover.set(x, 0, z, B.gravel!);
    const cv = this.addPiece((t) => { const u = smooth(140.9, T_TILE + 0.1, t); return { p: [TILE[0] - 0.45, 1 - 0.02 - u * 0.3, TILE[2] - 0.45], q: [0, 0, 0, 1], s: 0.3 }; }, { visible: (t) => t < T_TILE + 0.1 });
    this.addGrid(cover, { parent: cv.group, constLight: [12, 0], castShadow: false });
    for (let i = 0; i < 9; i++) this.fx.burst([TILE[0], 1.25, TILE[2]], 140.8 + i * 0.16, 7, PK.PUFF, { speed: 1.6, dir: [i % 2 ? 0.8 : -0.8, 0.5, 0.3], spread: 0.6, life: 1.2, size: 0.5, col: [0.5, 0.55, 0.66], gain: 0.5, jitter: 0.02 });
    this.fx.burst([TILE[0], 1.3, TILE[2]], T_TILE, 40, PK.SPARK, { speed: 2.6, dir: [0, 1, 0], spread: 0.7, life: 1.8, size: 0.09, col: [1, 0.78, 0.3], gain: 7, jitter: 0.05 });
    for (let i = 0; i < 26; i++) this.fx.burst(tileAt(T_TILE + 0.4 + i * 0.2), T_TILE + 0.4 + i * 0.2, 4, PK.SPARK, { speed: 0.7, dir: [0, 1, 0], spread: 1, life: 1.6, size: 0.06, col: [1, 0.8, 0.36], gain: 6, jitter: 0.1 });

    // ---- ash falling like snow, landing dust still hanging
    this.fx.field(PK.SNOW, 2600, [70, 36, 70], [0.72, 0.78, 0.92], 0.9, 0.05, 471);
    for (let i = 0; i < 12; i++) { const a = hash2(i, 1, 472) * 6.283, r = 2 + hash2(i, 2, 472) * 7; this.fx.burst([Math.cos(a) * r, 1.6 + hash2(i, 3, 472) * 2, Math.sin(a) * r], T0 - 0.8, 5, PK.PUFF, { speed: 0.9, dir: [Math.cos(a), 0.3, Math.sin(a)], spread: 0.5, life: 4.5, size: 2.4, col: [0.5, 0.54, 0.64], gain: 0.42, jitter: 0.1 }); }

    this.milo = new VoxelCharacter(MILO, 1); this.wren = new VoxelCharacter(WREN, 2); this.S.add(this.milo.root, this.wren.root);
  }

  protected override lookAt(t: number): Look {
    const settle = 1 - smooth(T0 - 0.5, T0 + 2.6, t), glow = smooth(T_TILE, T_TILE + 1.5, t);
    return { ...BLUE, fog: [lerp(BLUE.fog[0]!, 0.3, settle), lerp(BLUE.fog[1]!, 0.32, settle), lerp(BLUE.fog[2]!, 0.36, settle)], fogDensity: BLUE.fogDensity + settle * 0.012,
      post: { ...BLUE.post, bloom: 0.75 + glow * 0.25 } };
  }

  protected override update(t: number) {
    const U = this.U, tp = tileAt(t), on = smooth(T_TILE - 0.05, T_TILE + 0.6, t);
    this.fx.u.uSat.value = 1; U.uWorldSat.value = 0.75; U.uMemOut.value.setRGB(1, 1, 1);
    U.uMem.value.set(tp[0], tp[1], tp[2], on > 0 ? on * (2.6 + Math.sin(t * 2.6) * 0.25) : -1); U.uMemEdge.value.set(1.5, 1.0, 0.36, 1.4);
    const m = miloAt(t), w = wrenAt(t);
    this.milo.set(m.pl, m.pose, 0.85, 0); this.wren.set(w.pl, w.pose, 0.85, on * 0.22);
    this.milo.setFace(t < 134.4 ? 'blink' : 'open'); this.wren.setFace(t < 135.6 ? 'blink' : t > T_TILE && t < T_TILE + 1.4 ? 'surprise' : t > 145.4 ? 'smile' : 'open');
    this.crowd.update(t);
  }

  protected override shot(t: number): Shot {
    const mix = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
    let p: V3, l: V3, fov: number, sAt: V3 = [0, 1, 0], sExt = 70;
    if (t < T_CUT1) {       // 1: from the landing, crane up and back until the plain is a page
      const u = smooth(T0 + 0.3, 135.6, t), d = (t - T0) * 0.5;
      p = mix([-0.2, 1.7, -9.5], [0, 31 + d * 0.6, -17 - d * 0.6], u); l = mix([0, 1.2, 0], [0, 0, 21], smooth(T0 + 0.3, 134.8, t)); fov = lerp(50, 60, u); sAt = [0, 1, 10]; sExt = 90;
    } else if (t < T_CUT2) { // 2: Milo, small, walking to the pile and its slab
      const u = (t - T_CUT1) / (T_CUT2 - T_CUT1), m = miloAt(t).pl.p;
      p = [m[0] + 10 - u * 1.2, 2.3, m[2] + 11 - u * 0.8]; l = [lerp(m[0], PILE.x + 6, 0.75), 5.6, lerp(m[2], PILE.z + 6, 0.75)]; fov = 42; sAt = [PILE.x + 6, 1, PILE.z + 6]; sExt = 50;
    } else if (t < T_CUT3) { // 3: behind the stone crowd, their shadows stretching away as letters
      const u = (t - T_CUT2) / (T_CUT3 - T_CUT2);
      p = [lerp(5, -5, u), 21 + u * 3, FIG_Z - 25 - u * 2]; l = [lerp(2, -2, u), 0, FIG_Z + 6]; fov = 70; sAt = [0, 1, FIG_Z + 12]; sExt = 80;
    } else if (t < T_CUT4) { // 4: Wren and the tile, close
      const u = (t - T_CUT3) / (T_CUT4 - T_CUT3), tp = tileAt(t), a = -0.75 + u * 0.5, d = lerp(5.6, 4.2, smooth(0, 0.6, u));
      p = [TILE[0] + Math.sin(a) * d, lerp(2.1, 1.75, u), TILE[2] - Math.cos(a) * d]; l = [lerp(TILE[0], tp[0], 0.8) - 0.2, lerp(1.5, tp[1], 0.7), lerp(TILE[2], tp[2], 0.8)]; fov = 38; sAt = TILE; sExt = 24;
    } else {                 // 5: Milo lifts one block, carries it, sets it down
      const u = smooth(T_CUT4, T_SET, t), m = miloAt(t).pl.p;
      p = [lerp(M1[0] + 5.5, M2[0] + 6, u), lerp(2.2, 2.6, u), lerp(M1[1] + 4, M2[1] + 7, u)]; l = [m[0] - 0.6, 2.3, m[2] - 0.6]; fov = lerp(36, 44, u); sAt = [m[0], 1, m[2]]; sExt = 40;
    }
    return { p, l, fov, shadowAt: sAt, shadowExt: sExt, aperture: 0, far: 1200 };
  }
}
