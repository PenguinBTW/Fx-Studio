// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 7 (85.6 - 100.6 s, pre-chorus 2): out of the amphitheatre and over the grey forum. "The walls kept tumbling down":
// both stoa colonnades fall into the square bay by bay, then the aqueduct drops span by span. On "Great" the volcano goes:
// a block column, glowing bombs over the roofs, and a dark wall of dust that comes down the forum. Each word of the line
// punches up out of the pavement as a giant standing slab and is knocked flat by the wall as the kids run at the camera.
import { AshStage, ASH, mixLook, bar } from '../world/stage';
import { camTrack, type CamKey, type Shot } from '../../../engine/voxel/render/stage';
import type { Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { topplePose, solveImpact, samplePoints, rubbleFlights, type Topple, type Debris } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, hash2, lerp, smooth, poseApply, poseMul, type V3, type Pose } from '../../../engine/voxel/core/math';
import { buildVesper, FORUM_Y, VOLCANO, AQ_Z } from '../world/vesper';
import { MILO, WREN } from '../world/cast';

const T0 = bar(45), T_END = bar(53), FY = FORUM_Y + 1, PI = Math.PI;
const T_ERUPT = 93.44;
const WORDS = ['GREAT', 'CLOUDS', 'ROLL', 'OVER', 'HILLS', 'BRINGING', 'DARKNESS', 'FROM', 'ABOVE'];
const WT = [93.44, 94.52, 95.04, 95.58, 96.28, 96.96, 97.38, 97.98, 98.52];
const camZ = (t: number) => clamp(19 + (t - 94.82) * 12.25, 19, 68);
const ROW_Z = WORDS.map((_, i) => (i ? Math.round(camZ(WT[i]! + 0.3) - 34) : -26)), FALL = WORDS.map((_, i) => (WT[i + 1] ?? 99.5) - 0.3);
/** the dust front: it is at each word when that word goes over */
const WALL: [number, number][] = [[93.9, -70], ...FALL.map((t, i) => [t, ROW_Z[i]! - 3] as [number, number]), [100.5, 74]];
const wallZ = (t: number) => { if (t <= WALL[0]![0]) return -1e3; for (let i = 1; i < WALL.length; i++) if (t <= WALL[i]![0]) return lerp(WALL[i - 1]![1], WALL[i]![1], (t - WALL[i - 1]![0]) / (WALL[i]![0] - WALL[i - 1]![0])); return 74 + (t - 100.5) * 40; };
const IMPACTS: number[] = [];
const shake = (t: number) => { let s = 0; for (const ti of IMPACTS) if (t > ti && t < ti + 0.7) s += Math.exp(-(t - ti) * 6); return Math.min(2.2, s) + smooth(T_ERUPT, T_ERUPT + 0.3, t) * 0.25; };
const backOut = (u: number) => { const x = clamp(u) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
const DARK: Look = { ...ASH, zenith: [0.02, 0.02, 0.024], mid: [0.05, 0.045, 0.045], horizon: [0.95, 0.3, 0.07], glow: [1.2, 0.4, 0.1], light: [0.5, 0.42, 0.38], hemi: 0.5, fog: [0.13, 0.12, 0.12], blockLight: [1, 0.5, 0.22], emisGain: 3.2, post: { ...ASH.post, bloom: 0.8, bloomThreshold: 0.9, halation: 0.3, grade: { lift: [0.006, 0.002, 0.0], gamma: [0.96, 0.98, 1.0], gain: [1.08, 0.98, 0.92], saturation: 1.3 } as any } } as Look;
const K: CamKey[] = [
  { t: T0, p: [150, FY + 42, -4], l: [0, -1.5, 0], fov: 50 },
  { t: 87.1, p: [74, 74, -52], l: [-2.15, -0.52, 0], fov: 56 },
  { t: 88.7, p: [0, 60, -44], l: [-PI, -0.46, 0], fov: 58 },
  { t: 90.6, p: [0, 42, -6], l: [-PI, -0.13, 0], fov: 60 },
  { t: 92.3, p: [0, 24, 16], l: [-PI, -0.03, 0], fov: 60 },
  { t: 93.3, p: [0, FY + 20, 30], l: [-PI * 2, 0.16, 0], fov: 60 },
  { t: 94.2, p: [0, FY + 16, 30.5], l: [-PI * 2, 0.2, 0], fov: 60 },
  { t: 94.82, p: [0, FY + 5, 19], l: [-PI * 2, 0.1, 0], fov: 60 },
  { t: 98.82, p: [0, FY + 4.6, 68], l: [-PI * 2, 0.1, 0], fov: 60 },
  { t: T_END, p: [0, FY + 3.2, 68], l: [-PI * 2, 0.1, 0], fov: 56 },
  { t: T_END + 1, p: [0, FY + 3.2, 68.4], l: [-PI * 2, 0.1, 0], fov: 56 },
];

export default class Act07 extends AshStage {
  private milo!: VoxelCharacter; private wren!: VoxelCharacter;
  protected build() {
    this.look = ASH;
    const V = this.V = buildVesper(), g = V.g, gone = new Map<number, number>(), key = (x: number, y: number, z: number) => ((x + 512) * 1024 + (y + 64)) * 1024 + (z + 512);
    const flat = () => FY - 0.5;

    // ---- the colonnades: each bay of the stoa front tips into the square, north to south, both sides
    const debris: Debris[] = [];
    for (const side of [1, -1]) for (let i = 0; i < 18; i++) {
      const sg = new Grid('bay'), z0 = -31 + i * 5 + (i === 0 ? 0 : 1), z1 = -30 + i * 5 + 5, t0 = 86.35 + i * 0.145 + (side < 0 ? 0.07 : 0);
      for (let z = z0; z <= Math.min(z1, 57); z++) for (let x = 45; x <= 59; x++) for (let y = FY + 1; y <= FY + 34; y++) { const id = g.get(side * x, y, z); if (!id) continue; sg.set(side * x, y, z, id); gone.set(key(side * x, y, z), t0); }
      const tp: Topple = { t0, pivot: [side * 45, FY + 1, (z0 + z1) / 2], axis: [0, 0, side], alpha: 4.2, omega0: 0.45 };
      tp.tStop = solveImpact(tp, samplePoints(sg, 11), flat); IMPACTS.push(tp.tStop);
      const tS = tp.tStop, P = topplePose(tp, tS);
      sg.each((x, y, z, id) => { debris.push({ id, p: poseApply(P, [x + 0.5, y + 0.5, z + 0.5]), q: P.q, t: tS + hash2(x + y, z, 12) * 0.05 }); });
      const pc = this.addPiece((t) => topplePose(tp, t), { visible: (t) => t >= t0 && t < tS });
      this.addGrid(sg, { parent: pc.group, constLight: [13, 0] });
      for (let k = 0; k < 6; k++) this.fx.burst([side * (42 - k * 5), FY + 1, (z0 + z1) / 2], tp.tStop - 0.03, 6, PK.PUFF, { speed: 7, dir: [-side, 0.5, 0], spread: 0.8, life: 2.2, size: 4.5, col: [0.62, 0.6, 0.58], gain: 0.8, jitter: 0.12 });
    }

    const rf = rubbleFlights(debris, { ground: () => FY - 1, radius: 16, seed: 9, tilt: 0.5, capacity: (x, z) => (Math.abs(x) > 15 && Math.abs(x) < 60 && z > -36 && z < 62 ? 1 + hash2(Math.floor(x / 2), Math.floor(z / 2), 13) * 2.4 + (Math.abs(x) > 44 ? 3 : 0) : 0) });
    for (const f of rf) f.sky = 13;
    this.addFlights(rf);
    console.info('[act07] stoa rubble', rf.length);

    // ---- the aqueduct: every span but the gate drops between its piers, outside in
    for (let k = -11; k <= 11; k++) {
      if (Math.abs(k) < 2) continue;
      const sg = new Grid('span'), x0 = 18 * k - 9, cx = x0 + 6.5, t0 = 92.05 - (Math.abs(k) - 2) * 0.47 + (k > 0 ? 0.234 : 0), tilt = (hash2(k, 1, 5) - 0.5) * 0.34, drop = 8.4 + hash2(k, 2, 5) * 1.2;
      for (let x = x0; x < x0 + 14; x++) for (let z = AQ_Z - 1; z <= AQ_Z + 4; z++) for (let y = 21; y <= 43; y++) { const id = g.get(x, y, z); if (!id) continue; sg.set(x, y, z, id); gone.set(key(x, y, z), t0); }
      const tHit = t0 + Math.sqrt(2 * drop / 26); if (Math.abs(k) < 7) IMPACTS.push(tHit);
      const pc = this.addPiece((t): Pose => {
        const dt = clamp(t - t0, 0, tHit - t0), u = dt / (tHit - t0), a = tilt * u, c = Math.cos(a), s = Math.sin(a), py = 21;
        // rotate about z through (cx, py), then drop
        return { p: [cx - (c * cx - s * py), py - (s * cx + c * py) - 13 * dt * dt + Math.sin(t * 50) * 0.08 * smooth(t0 - 0.35, t0, t) * (1 - u), 0], q: [0, 0, Math.sin(a / 2), Math.cos(a / 2)], s: 1 };
      });
      this.addGrid(sg, { parent: pc.group, constLight: [13, 0] });
      for (let i = 0; i < 6; i++) this.fx.burst([x0 + i * 2.6, FY + 2, AQ_Z + 1.5], tHit - 0.02, 6, PK.PUFF, { speed: 7, dir: [0, 0.6, hash2(i, k, 3) - 0.5], spread: 0.8, life: 2.6, size: 6, col: [0.66, 0.62, 0.56], gain: 0.8, jitter: 0.1 });
      for (let i = 0; i < 3; i++) this.fx.burst([x0 + 2 + i * 5, 24, AQ_Z + 1.5], t0 - 0.3 + i * 0.08, 5, PK.PUFF, { speed: 2, dir: [0, -1, 0], spread: 0.5, life: 1, size: 2, col: [0.7, 0.66, 0.6], gain: 0.7, jitter: 0.2 });
    }
    this.city({ span: (x, y, z) => { const t = gone.get(key(x, y, z)); return t === undefined ? null : [-1e7, t]; } });
    this.volcano();

    // ---- the line: one giant word at a time, up through the pavement on the sung word, flattened by the wall
    const face = B.black_concrete!, back = B.gray_concrete!;
    WORDS.forEach((w, i) => {
      const C = wordCells(w, 'block'), sg = new Grid('word'), z = ROW_Z[i]!, S = clamp(58 / C.width, 1.2, 2), H = C.height * S, hw = C.width / 2;
      for (const [c, r] of C.cells) for (let d = 0; d < 2; d++) sg.set(c, r, -d, d === 0 ? face : back);
      const M: Pose = { p: [-hw * S, FY, z], q: [0, 0, 0, 1], s: S };
      const tp: Topple = { t0: FALL[i]!, pivot: [0, FY, z + S], axis: [1, 0, 0], alpha: 60, omega0: 5 };
      { const ang = PI / 2 - 0.02 - (i % 2) * 0.03, w0 = tp.omega0!; tp.tStop = tp.t0 + (-w0 + Math.sqrt(w0 * w0 + 2 * tp.alpha * ang)) / tp.alpha; } IMPACTS.push(tp.tStop);
      const up = WT[i]! - 0.1;
      const pc = this.addPiece((t): Pose => {
        if (t >= tp.t0) return poseMul(topplePose(tp, t), M);
        const u = backOut((t - up) / 0.2);
        return { p: [M.p[0] + Math.sin(t * 61 + i) * 0.12 * (1 - clamp((t - WT[i]!) / 0.3)), FY - (H + 1) * (1 - u), z], q: [0, 0, 0, 1], s: S };
      }, { visible: (t) => t > up });
      this.addGrid(sg, { parent: pc.group, constLight: [15, 0] });
      IMPACTS.push(WT[i]! - 0.05);
      for (let k = 0; k <= 10; k++) {
        const x = (k / 10 - 0.5) * C.width * S;
        this.fx.burst([x, FY + 0.5, z + 1], up, 6, PK.BIT, { speed: 13, dir: [0, 1, 0.4], spread: 0.5, life: 1.1, size: 0.34, col: [0.8, 0.78, 0.74], gain: 1, jitter: 0.08 });
        this.fx.burst([x, FY + 1, z + H], tp.tStop, 3, PK.PUFF, { speed: 10, dir: [0, 0.15, 1], spread: 0.5, life: 0.7, size: 1.3, col: [0.6, 0.58, 0.56], gain: 0.8, jitter: 0.04 });
        this.fx.burst([x, FY + 1, z + H], tp.tStop, 5, PK.BIT, { speed: 12, dir: [0, 0.6, 1], spread: 0.6, life: 1.0, size: 0.3, col: [0.25, 0.25, 0.26], gain: 1, jitter: 0.04 });
      }
    });

    // ---- the mountain: a block column out of the crater, with a hot core
    const PL: V3 = [VOLCANO.cx, 236, VOLCANO.cz], PS = 12, plume = new Grid('plume'), PH = 70;
    const rad = (y: number) => 3.4 + y * 0.07 + (y > 46 ? Math.pow((y - 46) / 24, 0.6) * 26 : 0) - (y > 64 ? (y - 64) * 3.4 : 0);
    for (let y = 0; y < PH; y++) { const R = rad(y) + 2; for (let x = -Math.ceil(R); x <= R; x++) for (let z = -Math.ceil(R); z <= R; z++) {
      const r = Math.hypot(x, z), rr = rad(y) + (hash2(x + y * 3, z - y * 7, 9) - 0.5) * 3.4 + Math.sin(y * 0.8 + Math.atan2(z, x) * 3) * 1.2;
      if (r > rr || r < rr - 2.2) continue;
      const sh = hash2(x * 5 + y, z * 3 - y, 4), hot = y < 34 && sh > 0.3 + y * 0.018;
      plume.set(x, y, z, hot ? (sh > 0.8 ? B.shroomlight! : B.orange_concrete ?? B.shroomlight!) : sh > 0.78 ? B.light_gray_concrete! : sh > 0.35 ? B.gray_concrete! : B.black_concrete ?? B.gray_concrete!);
    } }
    const riseT = (y: number) => T_ERUPT - 0.05 + Math.pow(y / PH, 0.8) * 1.5;
    const pp = this.addPiece((t) => ({ p: [PL[0], PL[1], PL[2]], q: [0, Math.sin(t * 0.03), 0, Math.cos(t * 0.03)], s: PS }));
    this.addGrid(plume, { parent: pp.group, constLight: [15, 15], castShadow: false, span: (x, y, z) => [riseT(y) + hash2(x, z, 3) * 0.2, 1e7] });
    for (let i = 0; i < 46; i++) { const y = (i / 46) * PH; this.fx.burst([PL[0] + (hash2(i, 1, 2) - 0.5) * 110, PL[1] + y * PS, PL[2] + 50], riseT(y), 8, PK.CLOUD, { speed: 26, dir: [0, 1, 0.3], spread: 0.9, life: 4, size: 52, col: [0.75, 0.4, 0.24], gain: 0.8, jitter: 0.4 }); }
    for (let i = 0; i < 30; i++) this.fx.burst([PL[0] + (hash2(i, 5, 2) - 0.5) * 60, PL[1] + 10, PL[2] + 40], T_ERUPT + i * 0.24, 30, PK.EMBER, { speed: 150, dir: [0, 1, 0.1], spread: 0.35, life: 3.2, size: 6, col: [1, 0.45, 0.12], gain: 5, jitter: 0.2 });

    // ---- bombs: glowing boulders lobbed over the temple into the town
    const ball = new Grid('bomb');
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) < 3) ball.set(x, y, z, hash2(x + y * 3, z, 7) > 0.45 ? B.shroomlight! : B.magma_block ?? B.orange_concrete ?? B.shroomlight!);
    for (let i = 0; i < 34; i++) {
      const h = (k: number) => hash2(i, k, 31), near = i % 3 === 0, t0 = T_ERUPT + 0.15 + (i / 34) * 5.6, T = 2.6 + h(1) * 1.2, t1 = t0 + T;
      const side = h(2) > 0.5 ? 1 : -1, p1: V3 = near ? [side * (50 + h(3) * 14), FY + 16, -40 + h(4) * 60] : [side * (24 + h(3) * 190), 10, -150 + h(4) * 150];
      const p0: V3 = [PL[0] + (h(5) - 0.5) * 40, PL[1] + 40, PL[2]], apex = 330 + h(6) * 170, s0 = 7, s1 = near ? 1.6 : 3;
      const at = (t: number): V3 => { const u = clamp((t - t0) / T); return [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) + 4 * apex * u * (1 - u), lerp(p0[2], p1[2], u)]; };
      const pc = this.addPiece((t): Pose => { const a = t * (3 + h(7) * 4); return { p: at(t), q: [Math.sin(a) * 0.6, Math.sin(a) * 0.8, 0, Math.cos(a)], s: lerp(s0, s1, clamp((t - t0) / T)) }; }, { visible: (t) => t > t0 && t < t1 });
      this.addGrid(ball, { parent: pc.group, constLight: [15, 15], castShadow: false });
      for (let k = 1; k < 26; k++) { const tt = t0 + (k / 26) * T, sz = lerp(s0, s1, k / 26); this.fx.burst(at(tt), tt, 5, PK.TRAIL, { speed: 2, dir: [0, 1, 0], spread: 1, life: 1.1, size: sz * 0.9, col: [1, 0.42, 0.1], gain: 4, jitter: 0.04 }); this.fx.burst(at(tt), tt + 0.05, 2, PK.CLOUD, { speed: 3, dir: [0, 1, 0], spread: 1, life: 2.4, size: sz * 2.4, col: [0.16, 0.15, 0.15], gain: 0.7, jitter: 0.05 }); }
      this.fx.burst(p1, t1, 46, PK.SPARK, { speed: 26, dir: [0, 1, 0], spread: 0.75, life: 1.3, size: 0.5, col: [1, 0.5, 0.15], gain: 8, jitter: 0.02 });
      this.fx.burst(p1, t1, 12, PK.PUFF, { speed: 9, dir: [0, 1, 0], spread: 0.9, life: 2.6, size: 8, col: [0.3, 0.28, 0.27], gain: 0.8, jitter: 0.05 });
      if (near) IMPACTS.push(t1);
    }

    // ---- the wall of dust: far over the hills first, then down the forum, dark, with embers in its face
    for (let i = 0; i < 60; i++) { const u = i / 60, tt = T_ERUPT + 0.3 + u * 1.6; this.fx.burst([(hash2(i, 1, 40) - 0.5) * 420, 30 + hash2(i, 2, 40) * 50, lerp(-330, -100, u)], tt, 6, PK.CLOUD, { speed: 22, dir: [0, 0.3, 1], spread: 0.5, life: 9, size: 60, col: [0.85, 0.5, 0.3], gain: 0.9, jitter: 0.3 }); }
    for (let tt = 93.9; tt < 101.3; tt += 0.085) {
      const z = wallZ(tt), n = Math.round(tt * 100);
      for (let k = 0; k < 15; k++) {
        const x = (k - 7) * 10 + (hash2(n, k, 41) - 0.5) * 8, hy = hash2(n, k, 42), y = FY + 2 + hy * hy * 74;
        this.fx.burst([x, y, z - 14 - hy * 10], tt, 3, PK.CLOUD, { speed: 3, dir: [0, 0.5, 1], spread: 0.45, life: 5.5, size: 15 + y * 0.3, col: hash2(n, k, 46) < 0.3 ? [0.42, 0.24, 0.17] : [1.0, 0.44 + hy * 0.16, 0.16 + hy * 0.2], gain: 1.0, jitter: 0.09 });
      }
      for (let k = 0; k < 5; k++) this.fx.burst([(hash2(n, k, 47) - 0.5) * 100, FY + 1 + hash2(n, k, 48) * 12, z - 2], tt, 4, PK.BIT, { speed: 16, dir: [0, 0.7, 1], spread: 0.5, life: 1.6, size: 0.8, col: [0.3, 0.29, 0.28], gain: 1, jitter: 0.08 });
      for (let k = 0; k < 4; k++) this.fx.burst([(hash2(n, k, 44) - 0.5) * 110, FY + 1 + hash2(n, k, 45) * 22, z - 1], tt, 5, PK.EMBER, { speed: 9, dir: [0, 0.5, 1], spread: 0.6, life: 1.5, size: 0.3, col: [1, 0.5, 0.16], gain: 6, jitter: 0.08 });
    }
    this.fx.field(PK.SNOW, 2200, [90, 60, 90], [0.7, 0.7, 0.72], 1.0, 0.11, 71);
    this.milo = new VoxelCharacter(MILO, 5); this.wren = new VoxelCharacter(WREN, 6); this.S.add(this.milo.root, this.wren.root);
  }

  protected override lookAt(t: number): Look {
    const L = mixLook(ASH, DARK, smooth(T_ERUPT + 0.3, 99.5, t) * 0.4 + smooth(T_ERUPT - 0.1, T_ERUPT + 0.9, t) * 0.6), f = smooth(99.75, T_END, t);
    return { ...L, fogDensity: lerp(0.0009, 0.0016, smooth(T_ERUPT, 99, t)) + f * f * 0.14 };
  }
  private kidZ(t: number) { return Math.max(12, Math.min(60.5, camTrack(K, t).p[2]! - lerp(11, 7, smooth(94.4, 96, t)))); }
  protected override update(t: number) {
    const U = this.U;
    U.uWorldSat.value = lerp(0.12, 0.08, smooth(T_ERUPT, T_ERUPT + 0.4, t)); U.uMemOut.value.setRGB(0.78, 0.79, 0.82);
    this.fx.u.uSat.value = 1;
    U.uMem.value.set(0, 0, 30300, 30000); U.uMemEdge.value.set(0, 0, 0, 9);
    const z = this.kidZ(t), v = (this.kidZ(t + 0.05) - this.kidZ(t - 0.05)) / 0.1, run = clamp(v / 6), turn = smooth(93.95, 94.4, t), end = smooth(99.0, 99.6, t);
    const ph = z / 2.5, hop = Math.abs(Math.sin(ph * PI * 2)) * 0.16 * run, up = smooth(92.6, 93.3, t) * (1 - turn);
    const idle = lerpPose(POSES.holdHand(t, -1), POSES.lookUp(t), up);
    this.wren.set({ p: [0.95, FY + hop, z], yaw: PI * (1 - turn) + end * 0.7 }, lerpPose(lerpPose(idle, POSES.run(ph), run), POSES.holdHand(t, -1), end), 1, 0);
    this.milo.set({ p: [-0.85, FY + hop, z - 0.5], yaw: PI * (1 - turn) - end * 0.7 }, lerpPose(lerpPose(POSES.lookUp(t + 1), POSES.run(ph + 0.5), run), POSES.holdHand(t, 1), end), 1, 0);
    this.wren.setFace(t < 92.8 ? 'open' : 'surprise'); this.milo.setFace(t < 92.8 ? 'open' : 'surprise');
  }
  protected shot(t: number): Shot {
    const k = camTrack(K, t), sh = shake(t), p: V3 = [k.p[0]! + Math.sin(t * 47) * 0.05 * sh, k.p[1]! + Math.sin(t * 59 + 2) * 0.07 * sh, k.p[2]!];
    const yaw = k.l[0]! + Math.sin(t * 37) * 0.004 * sh, pitch = k.l[1]! + Math.sin(t * 43 + 1) * 0.006 * sh;
    const l: V3 = [p[0] + Math.sin(yaw) * Math.cos(pitch) * 60, p[1] + Math.sin(pitch) * 60, p[2] - Math.cos(yaw) * Math.cos(pitch) * 60];
    return { p, l, fov: k.fov, shadowAt: [0, 12, 10], shadowExt: 110, far: 3000 };
  }
}
