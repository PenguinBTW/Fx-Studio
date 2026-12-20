// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 11 (147.5 - 162.5 s, pre-chorus 3): the walls tumble UP. The pile flies back into the WALLS gate letter by
// letter, the kids run through it and an avenue raises itself ahead of them, the stone crowd regains colour as they
// pass and runs after them, the ash turns back to grass, and the sun clears the volcano: flare to gold.
import * as THREE from 'three';
import { GOLD, mixLook, bar } from '../world/stage';
import type { Shot } from '../../../engine/voxel/render/stage';
import type { Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, type Flight } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose, type Pose } from '../../../engine/voxel/core/rig';
import { VoxelCrowd, type CrowdMember } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, hash2, lerp, smooth, type V3 } from '../../../engine/voxel/core/math';
import { cypress } from '../world/vesper';
import Act10, { ashH, BLUE, PILE, FIG_Z, M2, WREN_END, miloAt, wrenAt, tileAt, T_SET10 } from './act10';
import { SKINS } from './act04';

const T0 = bar(78), T_END = bar(86), PI = Math.PI;
const GX = -3, WZ = -19, WX0 = GX - 24, WX1 = GX + 24, WH = 21, ARCH_HW = 4, ARCH_H = 9;
const LT = [149.28, 149.66, 150.12, 150.46, 150.8];        // W A L L S on "walls kept tum-bling down"
const T_RUN = 151.0, V_RUN = 8.2, Z_RUN0 = -14.5, Z_STOP = -98, T_SUN = 161.3;
export const AV_END = -150;
/** the kids' z on the run, and its inverse */
const runZ = (t: number) => { const u = Math.max(0, t - T_RUN), T = (Z_RUN0 - Z_STOP) / V_RUN; return u < T - 1 ? Z_RUN0 - V_RUN * u : Z_RUN0 - V_RUN * (T - 1) - V_RUN * (1 - Math.exp(-(u - T + 1))); };
const runT = (z: number) => T_RUN + (Z_RUN0 - z) / V_RUN;
/** when the rebuild front reaches a ground cell: a ring out of the gate, then a wedge that runs ahead of the kids */
const frontT = (x: number, z: number) => (z > WZ - 2 ? 147.9 + Math.hypot(x - GX, z - WZ) * 0.05 : runT(z) - 2.7 + Math.abs(x - GX) * 0.05);
const inWall = (x: number, y: number) => x >= WX0 && x <= WX1 && y >= 1 && y <= WH && !(Math.abs(x - GX) <= ARCH_HW && y <= ARCH_H - (Math.abs(x - GX) === ARCH_HW ? 1 : 0)) && !(y === WH && (x - WX0) % 3 === 1);

export default class Act11 extends Act10 {
  private alive!: VoxelCrowd; private fT: number[] = [];
  protected override rad = 300;
  protected override slabEnd = 147.4;
  private pileT(x: number, y: number, z: number) { return 147.6 + (1 - clamp((y - 1) / 8)) * 2.2 + hash2(x * 3 + y, z, 501) * 0.5; }
  protected override groundEnd(x: number, y: number, z: number) {
    if (y > ashH(x, z)) return Math.hypot(x - PILE.x, z - PILE.z) < PILE.r + 4 ? this.pileT(x, y, z) : frontT(x, z) + 0.5 + hash2(x, z, 502) * 0.6;
    return y === ashH(x, z) ? frontT(x, z) + hash2(x, z, 503) * 0.25 : 1e7;
  }
  protected override darkEnd(x: number, z: number) { return frontT(x, z) + hash2(x, z, 503) * 0.25; }
  protected override figEnd(i: number) { return this.fT[i] ?? 1e9; }
  protected override tilePos(t: number): V3 { if (t < T0) return tileAt(t); const w = this.wrenAt11(t), f = [Math.sin(w.pl.yaw), Math.cos(w.pl.yaw)], up = w.up; return [w.pl.p[0] + f[0]! * 0.5, w.pl.p[1] + lerp(1.1, 2.75, up), w.pl.p[2] + f[1]! * 0.5]; }

  // ---- the kids
  private miloAt11(t: number): { pl: { p: V3; yaw: number }; pose: Pose } {
    if (t < T_RUN) {
      const a = miloAt(Math.max(t, T_SET10)), back = smooth(148.0, 149.2, t), go = smooth(T_RUN - 0.5, T_RUN, t);
      const p: V3 = [lerp(lerp(a.pl.p[0], M2[0] + 3, back), GX - 1.1, go), 1, lerp(lerp(a.pl.p[2], M2[1] + 5.5, back), Z_RUN0, go)];
      const mv = back > 0.02 && back < 0.98, pose = mv ? POSES.walk(t * 2.2) : lerpPose(a.pose, lerpPose(POSES.lookUp(t), POSES.cheer(t, 1), smooth(149.2, 149.6, t) * 0.7), smooth(147.7, 148.2, t));
      return { pl: { p, yaw: PI + lerp(0, 0.5, back) * (1 - go) }, pose: go > 0.02 ? POSES.run(t * 3) : pose };
    }
    return this.runner(t, -1.1, 0);
  }
  private wrenAt11(t: number): { pl: { p: V3; yaw: number }; pose: Pose; up: number } {
    if (t < T_RUN) {
      const a = wrenAt(T_SET10), go = smooth(147.6, 149.4, t), g2 = smooth(T_RUN - 0.5, T_RUN, t), tx = GX + 1.1, tz = Z_RUN0 + 2.5;
      const p: V3 = [lerp(lerp(WREN_END[0], tx, go), GX + 1.1, g2), 1, lerp(lerp(WREN_END[1], tz, go), Z_RUN0, g2)], mv = (go > 0.01 && go < 0.99) || g2 > 0.01, up = smooth(149.3, 149.8, t) * (1 - g2);
      const hold: Pose = { ...POSES.stand(t), armR: [-2.9, 0, -0.2], armL: [-2.9, 0, 0.2], head: [-0.5, 0, 0] };
      return { pl: { p, yaw: mv ? Math.atan2(tx - WREN_END[0], tz - WREN_END[1]) * (1 - g2) + PI * g2 : PI }, pose: mv ? { ...POSES.run(t * 3), armR: a.pose.armR, armL: a.pose.armL } : lerpPose(a.pose, hold, up), up };
    }
    const r = this.runner(t, 1.1, 1.3); return { ...r, up: smooth(Z_STOP + 8, Z_STOP + 1, -runZ(t) * -1) * 0 + smooth(T_SUN - 1.4, T_SUN - 0.4, t) };
  }
  private runner(t: number, dx: number, ph: number): { pl: { p: V3; yaw: number }; pose: Pose } {
    const z = runZ(t), stop = smooth(Z_STOP + 5, Z_STOP + 0.6, z), sw = Math.sin(t * 1.3 + ph) * 0.35 * (1 - stop);
    const pose = lerpPose(POSES.run((Z_RUN0 - z) / 2.2 + ph), dx < 0 ? POSES.holdHand(t, 1) : POSES.stand(t), stop);
    return { pl: { p: [GX + dx * lerp(1, 0.72, stop) + sw, 1, z + ph * 0.3 * (1 - stop)], yaw: PI }, pose: dx < 0 ? lerpPose(pose, POSES.lookUp(t), stop * 0.5) : pose };
  }

  protected override moreFigs(_g: Grid) {
    for (let i = 0, k = 0; k < 46 && i < 400; i++) {
      const z = -27 - hash2(i, 1, 510) * 112, side = hash2(i, 2, 510) < 0.5 ? -1 : 1, x = GX + side * (2.4 + hash2(i, 3, 510) * 3.0), ph = hash2(i, 4, 510) * 9, kd = hash2(i, 5, 510);
      if (Math.abs(z - FIG_Z) < 2 || this.figs.some((f) => Math.hypot(f.p[0] - x, f.p[2] - z) < 1.6)) continue;
      this.figs.push({ p: [x, 1, z], yaw: hash2(i, 6, 510) * 6.283, pose: kd < 0.25 ? POSES.holdUp(ph) : kd < 0.5 ? POSES.lookUp(ph) : kd < 0.7 ? POSES.kneel(ph) : kd < 0.85 ? POSES.run(ph) : POSES.hug(ph) }); k++;
    }
  }

  protected override build() {
    super.build();
    const R = Math.round, fl: Flight[] = [], g = this.P.g, QP = B.quartz_pillar ?? B.calcite!, QB = B.quartz_block ?? B.calcite!, QC = B.chiseled_quartz_block ?? B.calcite!;

    // ---- the gate: the pile flies up into it course by course, WALLS set in gold one letter a beat
    const wall = new Grid('walls'), wallT = new Map<string, number>(), gold = new Grid('letters'), goldT = new Map<string, number>(), src: V3[] = [];
    g.each((x, y, z) => { if (y > ashH(x, z) && Math.hypot(x - PILE.x, z - PILE.z) < PILE.r + 4) src.push([x + 0.5, y + 0.5, z + 0.5]); });
    let c0 = 0; const LC = [...'WALLS'].map((ch) => { const C = wordCells(ch, 'block'), o = { C, c0 }; c0 += C.width + 1; return o; }), LW = c0 - 1;
    LC.forEach(({ C, c0 }, li) => { for (const [c, r] of C.cells) { const x = GX - R(LW / 2) + c0 + c, y = 12 + r; gold.set(x, y, WZ, B.gold_block!); goldT.set(`${x},${y}`, LT[li]! - 0.03 + r * 0.008); } });
    const stone = [B.cut_sandstone!, B.cut_sandstone!, B.sandstone!, B.cut_sandstone!, B.smooth_sandstone ?? B.sandstone!];
    let n = 0;
    for (let x = WX0; x <= WX1; x++) for (let y = 1; y <= WH; y++) for (const z of [WZ - 1, WZ]) {
      if (!inWall(x, y) || (z === WZ && goldT.has(`${x},${y}`))) continue;
      const h = hash2(x * 5 + y, z + y * 3, 520), ta = 147.75 + (y / WH) * 2.45 + Math.abs(x - GX) * 0.012 + h * 0.3, trim = y === WH - 1 || y === ARCH_H + 1 || Math.abs(x - GX) === ARCH_HW + 1 && y <= ARCH_H;
      const id = trim ? QB : stone[Math.floor(hash2(x, y, 521) * stone.length)]!; wall.set(x, y, z, id); wallT.set(`${x},${y},${z}`, ta);
      const s = src[n++ % src.length]!; fl.push({ id, p0: s, p1: [x + 0.5, y + 0.5, z + 0.5], t0: ta - 0.75 - h * 0.5, t1: ta, t2: ta, path: PATH.Arc, lift: 0.35 + h * 0.3, spin: 5 + h * 9, ax: [h - 0.5, 0.4, 0.5 - h, 0], sky: 15 });
    }
    this.addGrid(wall, { constLight: [15, 0], span: (x, y, z) => [wallT.get(`${x},${y},${z}`)!, 1e7] });
    this.addGrid(gold, { constLight: [15, 13], castShadow: false, span: (x, y) => [goldT.get(`${x},${y}`)!, 1e7] });
    for (const [k, ta] of goldT) { const [x, y] = k.split(',').map(Number) as [number, number], h = hash2(x, y, 522), s = this.tilePos(ta - 0.3); fl.push({ id: B.gold_block!, p0: s, p1: [x + 0.5, y + 0.5, WZ + 0.5], t0: ta - 0.42 - h * 0.12, t1: ta, t2: ta, path: PATH.Arc, lift: 0.25, spin: 8, s0: 0.2, glow: 1, sky: 15, blk: 15 }); }
    LC.forEach(({ C, c0 }, li) => { const x = GX - R(LW / 2) + c0 + C.width / 2; this.fx.burst([x, 15.5, WZ + 1.3], LT[li]!, 46, PK.SPARK, { speed: 9, dir: [0, 0.2, 1], spread: 0.85, life: 1.1, size: 0.28, col: [1, 0.78, 0.3], gain: 7, jitter: 0.03 }); });
    for (let i = 0; i < 40; i++) this.fx.burst([PILE.x + (hash2(i, 1, 523) - 0.5) * 16, 2 + hash2(i, 2, 523) * 4, PILE.z + (hash2(i, 3, 523) - 0.5) * 16], 147.6 + hash2(i, 4, 523) * 2, 5, PK.PUFF, { speed: 3, dir: [0, 1, 0], spread: 0.8, life: 1.8, size: 2.6, col: [0.6, 0.62, 0.7], gain: 0.4, jitter: 0.2 });

    // ---- the avenue beyond: colonnade, cross arches, houses, cypresses, each bay up just ahead of the runners
    const av = new Grid('avenue');
    for (let z = WZ - 8, k = 0; z >= AV_END; z -= 6, k++) {
      for (const sd of [-1, 1]) {
        const x = GX + sd * 7;
        for (let y = 1; y <= 8; y++) av.set(x, y, z, y === 8 ? QC : QP);
        for (let dz = 0; dz < 6; dz++) av.set(x, 9, z - dz, QB);
        if (k % 2 === 0) {      // a house behind this bay and the next
          const hx = x + sd * 5, fh = 6 + Math.floor(hash2(k, sd, 530) * 4), wcol = [B.white_terracotta!, B.sandstone!, B.white_concrete!, B.cut_sandstone!][Math.floor(hash2(k, sd, 531) * 4)]!;
          for (let a = 0; a <= 8; a++) for (let b = 0; b <= 9; b++) {
            const X = hx + sd * a, Z = z - 1 - b, edge = a === 0 || a === 8 || b === 0 || b === 9;
            if (edge) for (let y = 1; y <= fh; y++) { const win = a === 0 && (b === 3 || b === 6) && (y === 3 || y === 4), door = a === 0 && b === 1 && y <= 2; if (!door) av.set(X, y, Z, win ? B.glowstone! : wcol); }
            const ry = fh + 1 + Math.min(a, 8 - a); av.set(X, ry, Z, B.clay_tile_roof!); if (a === 4) av.set(X, ry - 1, Z, B.clay_tile_roof!);
          }
        } else { const tx = x + sd * (7 + Math.floor(hash2(k, sd, 532) * 5)); cypress(av, tx, 1, z - 3, 9 + Math.floor(hash2(k, sd, 533) * 6)); }
      }
      if (k % 2 === 1) for (let dx = -7; dx <= 7; dx++) { const ry = 10 + R(2.6 * (1 - (dx / 7) * (dx / 7))); av.set(GX + dx, ry, z, B.cut_sandstone!); av.set(GX + dx, ry + 1, z, dx % 2 ? QB : B.cut_sandstone!); if (Math.abs(dx) === 7) av.set(GX + dx, 10, z, B.cut_sandstone!); }
    }
    const avT = (x: number, y: number, z: number) => frontT(x, z) + 0.2 + y * 0.036 + hash2(x * 3 + y, z, 534) * 0.2;
    av.each((x, y, z, id) => {
      const out = !(av.get(x + 1, y, z) && av.get(x - 1, y, z) && av.get(x, y + 1, z) && av.get(x, y - 1, z) && av.get(x, y, z + 1) && av.get(x, y, z - 1)), h = hash2(x * 7 + y, z * 3 - y, 535);
      if (!out || h > 0.62) return;
      const ta = avT(x, y, z), sd = Math.sign(x - GX) || 1;
      fl.push({ id, p0: [x + 0.5 + sd * (2 + h * 14), 1.4, z + 5 + hash2(x, z, 536) * 14], p1: [x + 0.5, y + 0.5, z + 0.5], t0: ta - 0.6 - h * 0.6, t1: ta, t2: ta, path: PATH.Arc, lift: 0.3 + h * 0.4, spin: 5 + h * 10, ax: [h - 0.5, 0.4, 0.5 - h, 0], sky: 15 });
    });
    this.addGrid(av, { constLight: [15, 0], span: (x, y, z) => [avT(x, y, z), 1e7] });
    this.addFlights(fl);

    // ---- the ash turns back to grass (and a paved road down the middle) as the front passes; flowers follow
    const grass = new Grid('grass'), GR = B.grass_green ?? B.grass!, flowers = [B.poppy!, B.dandelion!, B.oxeye_daisy!, B.cornflower!, B.short_grass!, B.short_grass!, B.short_grass!];
    g.each((x, y, z) => {
      if (y !== ashH(x, z) || frontT(x, z) > T_END + 0.5) return;
      const road = Math.abs(x - GX) <= 5 && z < WZ + 14, h = hash2(x, z, 540);
      grass.set(x, y, z, road ? (h < 0.5 ? B.smooth_sandstone ?? B.sandstone! : B.cut_sandstone!) : GR);
      if (!road && h < 0.16 && !g.get(x, y + 1, z) && !av.get(x, y + 1, z) && !wall.get(x, y + 1, z)) grass.set(x, y + 1, z, flowers[Math.floor(h / 0.16 * flowers.length)]!);
    });
    this.addGrid(grass, { constLight: [15, 0], castShadow: false, span: (x, y, z) => [frontT(x, z) + hash2(x, z, 503) * 0.25 + (y > ashH(x, z) ? 0.5 : 0), 1e7] });
    for (let z = WZ; z > Z_STOP - 30; z -= 2) for (const sd of [-1, 1]) this.fx.burst([GX + sd * (6 + hash2(z, sd, 541) * 9), 1.4, z], frontT(GX + sd * 10, z), 7, PK.BIT, { speed: 9, dir: [0, 1, 0], spread: 0.5, life: 1.3, size: 0.2, col: hash2(z, sd, 542) < 0.5 ? [0.95, 0.5, 0.45] : [1, 0.85, 0.5], gain: 1.3, jitter: 0.25 });
    this.volcano(); this.farG.position.y = -72;

    // ---- the stone crowd wakes: colour pops as the kids pass, then each one runs after them
    const members: CrowdMember[] = [];
    this.figs.forEach((f, i) => {
      const [x, , z] = f.p, near = Math.abs(x - GX) < 8 && z < WZ - 4;
      const tw = near ? runT(z) + 0.12 + Math.abs(x - GX) * 0.03 : frontT(x, z) + 0.5;
      if (tw > T_END - 0.3) return;
      this.fT[i] = tw; const lane = GX + (x > GX ? 1 : -1) * (1.4 + hash2(i, 1, 550) * 3.6), gap = 6.5 + (i % 11) * 1.25 + hash2(i, 2, 550), ph = hash2(i, 3, 550) * 6;
      const far = !near && Math.abs(x - GX) > 26;
      members.push({ skin: i % SKINS.length, sky: 1, at: (t) => {
        if (t < tw) return { pl: { p: f.p, yaw: f.yaw }, pose: f.pose, visible: false };
        const u = t - tw, turn = smooth(0, 0.45, u), hop = Math.sin(clamp(u / 0.4) * PI) * 0.5;
        if (far) return { pl: { p: [x, 1 + hop, z], yaw: lerp(f.yaw, Math.atan2(GX - x, runZ(t) - z), turn) }, pose: lerpPose(f.pose, POSES.cheer(t + ph, 1), turn) };
        const go = Math.max(0, u - 0.4), zr = z - go * 9.4, zc = Math.max(zr, runZ(t) + gap), held = zc > zr + 0.01, k = smooth(0, 1.2, go);
        const still = smooth(Z_STOP + 5, Z_STOP + 0.6, runZ(t)) * (held ? 1 : 0);
        return { pl: { p: [lerp(x, lane, k), 1 + hop, z > runZ(t) + gap ? zc : z], yaw: lerp(f.yaw, PI, turn) }, pose: lerpPose(lerpPose(f.pose, POSES.run((go * 9.4) / 2.2 + ph), turn), POSES.cheer(t + ph, 1), still) };
      } });
      this.fx.burst([x, 2.2, z], tw, near ? 26 : 10, PK.SPARK, { speed: 5, dir: [0, 1, 0], spread: 1, life: 0.8, size: 0.22, col: [1, 0.82, 0.4], gain: 5, jitter: 0.02 });
      this.fx.burst([x, 1.6, z], tw, 8, PK.SHARD, { speed: 4, dir: [0, 1, 0], spread: 1, life: 0.9, size: 0.3, col: [0.5, 0.52, 0.58], gain: 1, jitter: 0.02 });
    });
    this.alive = new VoxelCrowd(members, SKINS); this.S.add(this.alive.group);
    // the sun clears the crater
  }

  protected override lookAt(t: number): Look {
    const DAWN: Look = { ...GOLD, lightDir: [0.1, 0.34, -1], fogDensity: 0.0022 };
    const u = smooth(147.8, 160.5, t), sy = lerp(-0.08, 0.35, smooth(149, T_SUN - 0.3, t)) + 0.12 * smooth(T_SUN - 0.3, T_END + 0.8, t), fl = smooth(T_SUN - 0.25, T_SUN + 0.1, t) * (1 - smooth(T_SUN + 0.2, T_END + 0.6, t) * 0.55);
    const L = mixLook(BLUE, DAWN, u), up = (c: [number, number, number], k: number): [number, number, number] => [c[0] * k, c[1] * k, c[2] * k];
    return { ...L, sunDir: [0.0, sy, -1], sunDisc: up([26, 15, 6], smooth(-0.02, 0.2, sy) * (1 + fl * 4)), sunSize: 0.045 + fl * 0.05, halo: up(L.halo, 1 + fl * 3), rays: lerp(0.06, 0.5, u) + fl * 0.6,
      post: { ...L.post, bloom: (L.post.bloom ?? 0.5) + fl * 1.2, bloomThreshold: lerp(L.post.bloomThreshold ?? 1, 0.7, fl) } };
  }

  protected override update(t: number) {
    const U = this.U, tp = this.tilePos(t), u = smooth(147.8, 158, t);
    this.fx.u.uSat.value = 1; U.uWorldSat.value = lerp(0.75, 1, u); U.uMemOut.value.setRGB(1, 1, 1);
    U.uMem.value.set(tp[0], tp[1], tp[2], 2.6 + u * 3); U.uMemEdge.value.set(1.5, 1.0, 0.36, 1.4 * (1 - smooth(148, 152, t)));
    const m = this.miloAt11(t), w = this.wrenAt11(t);
    this.milo.set(m.pl, m.pose, 1, 0); this.wren.set(w.pl, w.pose, 1, 0.2);
    this.milo.setFace(t < 149.2 ? 'surprise' : 'smile'); this.wren.setFace('smile');
    this.crowd.update(t); this.alive.update(t);
  }

  protected override shot(t: number): Shot {
    const z = runZ(t); let p: V3, l: V3, fov: number, sExt = 60, sAt: V3 = [GX, 1, z];
    if (t < T_RUN + 0.35) {            // A: the wall goes up, letter by letter
      const u = smooth(T0, T_RUN, t), pu = smooth(T_RUN - 0.6, T_RUN + 0.35, t);
      p = [GX + lerp(7, 0, u), lerp(2.2, 3.6, u) , lerp(4, 12, u) - pu * pu * 10]; l = [GX - lerp(5, 0, u), lerp(8, 11.5, u) - pu * 6, WZ]; fov = lerp(60, 64, u); sAt = [GX, 1, WZ + 6]; sExt = 70;
    } else if (t < 154.25) {           // B: through the arch behind them, the avenue raising itself ahead
      const u = (t - T_RUN - 0.35) / (154.25 - T_RUN - 0.35);
      p = [GX + Math.sin(t * 0.9) * 0.8, lerp(2.4, 4.4, u), z + lerp(5.5, 8.5, u)]; l = [GX, lerp(3.2, 5.5, u), z - 22]; fov = lerp(66, 74, u);
    } else if (t < 157.75) {           // C: ahead of them, looking back: stone turning to colour and falling in behind
      const u = (t - 154.25) / 3.5, a = lerp(0.5, -0.35, u);
      p = [GX + Math.sin(a) * 9, lerp(1.5, 2.6, u), z - Math.cos(a) * lerp(7, 10, u)]; l = [GX, 2.3, z + 3]; fov = 56;
    } else if (t < T_SUN) {            // D: crane up over the avenue towards the mountain, the sun coming
      const u = smooth(157.75, T_SUN, t);
      p = [GX + lerp(-2.5, 0, u), lerp(3, 36, u * u), z + lerp(8, 30, u)]; l = [lerp(GX, 0, u), lerp(4, 130, u), lerp(z - 40, -560, u)]; fov = lerp(60, 55, u); sExt = 110;
    } else {                           // E: two small figures, the tile held up into the sun
      const u = smooth(T_SUN, T_END + 0.5, t);
      p = [GX + lerp(1.6, 0.4, u), lerp(1.3, 1.7, u), Z_STOP + lerp(4.6, 3.6, u)]; l = [GX, lerp(4.6, 5.6, u), Z_STOP - 20]; fov = 48; sAt = [GX, 1, Z_STOP]; sExt = 40;
    }
    return { p, l, fov, shadowAt: sAt, shadowExt: sExt, aperture: 0, far: 1600 };
  }
}
