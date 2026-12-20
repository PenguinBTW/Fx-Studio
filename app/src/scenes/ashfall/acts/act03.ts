// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 3 (31.2 - 46.2 s, pre-chorus 1): the lower avenue. The tile lands at Wren's feet, the gate that says WALLS
// tumbles letter by letter, houses pancake behind the running kids, awnings unroll THE CITY THAT WE LOVE, and a
// block cloud bank that spells GREY CLOUDS rolls over the hills dragging a shadow line across the city.
import { AshStage, GOLD, ASH, mixLook, bar } from '../world/stage';
import { camTrack, type CamKey, type Shot } from '../../../engine/voxel/render/stage';
import type { Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, rubbleFlights, topplePose, solveImpact, samplePoints, type Flight, type Debris, type Topple } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose, handPoint, type Pose as RigPose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, fbm2, hash2, hash3, lerp, poseApply, smooth, vlerp, type V3 } from '../../../engine/voxel/core/math';
import { buildVesper, ground, GATE } from '../world/vesper';
import { MILO, WREN } from '../world/cast';

const T0 = bar(16), T_RUN = 33.0, T_END = bar(24);
const W_WALLS = 32.62, W_TUMBLE = 33.38;
const SAIL_T = [35.28, 35.44, 35.94, 36.24, 36.34], SAIL_W = ['THE', 'CITY', 'THAT', 'WE', 'LOVE'], SAIL_Z = [141, 152, 163, 174, 185], SAIL_Y = 30, SAIL_HX = 12;
const W_GREY = 39.32, W_CLOUDS = 39.92, T_DARK = 41.6;
/** smoothed street height (top block y) along the avenue axis */
export const gy = (z: number) => { let s = 0; for (const d of [-1.5, -0.5, 0.5, 1.5]) s += ground(0, Math.round(z + d)); return s / 4; };
export const gr = (x: number, z: number) => ground(Math.round(x - 0.5), Math.round(z - 0.5));

// ---- the kids (pure tracks)
const ZW = 141, Z_STOP = 198, V_RUN = 10;
const runD = (t: number) => { const u = t - T_RUN, uc = (Z_STOP - ZW - 5) / V_RUN; if (u <= 0) return 0; if (u < uc) return V_RUN * u; const v = Math.min(1, (u - uc)); return V_RUN * uc + 10 * v - 5 * v * v; };
const T_STOP = T_RUN + (Z_STOP - ZW - 5) / V_RUN + 1;
const turnBack = (t: number) => smooth(T_STOP - 0.1, T_STOP + 0.5, t);
export function wrenAt(t: number): { pl: { p: V3; yaw: number }; pose: RigPose } {
  const z = ZW + runD(t), run = t > T_RUN && t < T_STOP;
  const kneel = smooth(31.75, 32.05, t) * (1 - smooth(32.45, 32.75, t)), turn = smooth(T_RUN - 0.2, T_RUN + 0.1, t);
  let P: RigPose = lerpPose(POSES.lookUp(t), POSES.kneel(t), kneel);
  if (kneel > 0) { P.armR = [lerp(P.armR[0], -1.0, kneel), 0.1, -0.2]; P.head = [0.4 * kneel, 0, 0]; }
  if (t > 32.75) P = lerpPose(POSES.stand(t), POSES.holdHand(t, -1), 1);
  if (run) { P = POSES.run((z - ZW) / 2.2); P.armL = [-0.3, 0, 0.5]; }
  if (t >= T_STOP) { P = lerpPose(POSES.stand(t), POSES.lookUp(t), turnBack(t)); }
  return { pl: { p: [0.6, gy(z) + 1, z], yaw: Math.PI * (1 - turn) + Math.PI * turnBack(t) }, pose: P };
}
export function miloAt(t: number): { pl: { p: V3; yaw: number }; pose: RigPose } {
  const u = clamp((t - T0) / (T_RUN - 0.1 - T0)), z0 = lerp(121, ZW - 0.3, u), z = t < T_RUN ? z0 : ZW - 0.3 + runD(t);
  let P = POSES.run((z - 100) / 2.2 + 0.5);
  if (u > 0.8 || t >= T_RUN) P.armR = [-0.3, 0, -0.5];
  if (t >= T_STOP) P = lerpPose(POSES.stand(t + 2), POSES.point(t), turnBack(t) * smooth(39.3, 39.9, t));
  if (t >= T_STOP && t > 44.2) P = lerpPose(P, POSES.lookUp(t), smooth(44.2, 44.8, t));
  return { pl: { p: [lerp(0, -0.75, u), gy(z) + 1, z], yaw: Math.PI * turnBack(t) }, pose: P };
}
const TILE_REST: V3 = [0.75, 8.22, 139.9];
function tileAt(t: number): V3 {
  const tl = T0 + 0.42, w = wrenAt(t), hand = handPoint(w.pl, w.pose);
  if (t < tl) { const u = tl - t; return [TILE_REST[0] - u * 1.2, TILE_REST[1] + 15 * u * u + 4 * u, TILE_REST[2] - u * 2]; }
  const b1 = clamp((t - tl) / 0.34), b2 = clamp((t - tl - 0.34) / 0.2), hop = t < tl + 0.34 ? 0.7 * 4 * b1 * (1 - b1) : 0.2 * 4 * b2 * (1 - b2);
  return vlerp([TILE_REST[0], TILE_REST[1] + hop, TILE_REST[2]], [hand[0], hand[1] - 0.1, hand[2]], smooth(32.05, 32.4, t));
}

// collapse schedule: [x0, z0, x1, z1, time]
const FALLS: [number, number, number, number, number][] = [[-18, 105, -7, 119, 33.78], [7, 119, 20, 133, 34.02], [-17, 134, -7, 145, 34.49], [7, 137, 18, 145, 34.72]];
const IMPACTS: number[] = [];


const shake = (t: number) => { let e = 0.5 * Math.exp(-Math.max(0, t - W_WALLS) * 3) * (t > W_WALLS ? 1 : 0); for (const ti of IMPACTS) if (t > ti) e += Math.exp(-(t - ti) * 3.2); return Math.min(1.6, e); };
// cloud bank front (world z of its south face) and the shadow line it drags
const frontZ = (t: number) => lerp(-240, 40, clamp((t - 38.4) / (T_END - 38.4)));
const shadowZ = (t: number) => lerp(-420, 215, smooth(T_DARK, 45.25, t));

/** The whole collapse as data (act 4 plays it backwards): vanish times per cell, rubble flights (p0 = home, p1 = rest), dust cues, toppling slabs. */
export function collapse(g: Grid) {
  const G = GATE;
  const gone = new Map<number, number>(), key = (x: number, y: number, z: number) => ((x + 512) * 1024 + (y + 64)) * 1024 + (z + 512);
  const home: V3[] = [], debris: Debris[] = [], nat: [number, number][] = [], dust: [V3, number, number][] = [];

  // ---- the gate: five letter blocks topple south off the arch crown, left to right, then the arch gives way
  const C = wordCells('WALLS', 'block'), lx = -Math.floor(C.width / 2), cuts = C.spans.map(([a], i) => i === 0 ? -99 : lx + a - 1), yc = G.y0 + G.crown;
  const segOf = (x: number) => { let k = 0; for (let i = 1; i < cuts.length; i++) if (x >= cuts[i]!) k = i; return k; };
  const segs = C.spans.map(() => new Grid('seg'));
  for (let x = -G.hx; x <= G.hx; x++) for (let z = G.z0 - 1; z <= G.z1 + 1; z++) for (let y = ground(x, z) + 1; y <= G.y0 + G.top + 1; y++) {
    const id = g.get(x, y, z); if (!id) continue;
    if (y > yc) segs[segOf(x)]!.set(x, y, z, id);
    else {
      const stub = Math.abs(x) > G.arch && y <= G.y0 + 2 + hash2(x, z, 4) * 5; if (stub) continue;
      const t = 34.25 + hash3(x, y, z) * 0.35 + (yc - y) * 0.012; gone.set(key(x, y, z), t);
      home.push([x + 0.5, y + 0.5, z + 0.5]); debris.push({ id, p: [x + 0.5, y + 0.5, z + 0.5], q: [0, 0, 0, 1], t }); nat.push([x + 0.5, z + 0.5 + hash3(x, y, z + 2) * 4]);
    }
  }
  const topples: { g: Grid; tp: Topple }[] = [];
  segs.forEach((sg, i) => {
    const b = sg.bounds(), cx = (b.min[0] + b.max[0] + 1) / 2, t0 = W_TUMBLE + i * 0.234;
    const tp: Topple = { t0, pivot: [cx, yc + 1, G.z1 + 1], axis: [1, 0, 0], alpha: 9, omega0: 1.3, dropDelay: 0.3, drift: [(i - 2) * 0.5, 0, 2.2] };
    tp.tStop = solveImpact(tp, samplePoints(sg, 11), gr);
    IMPACTS.push(tp.tStop);
    const P = topplePose(tp, tp.tStop);
    sg.each((x, y, z, id) => {
      gone.set(key(x, y, z), t0);
      const p = poseApply(P, [x + 0.5, y + 0.5, z + 0.5]);
      home.push([x + 0.5, y + 0.5, z + 0.5]); debris.push({ id, p, q: P.q, t: tp.tStop! + hash3(x, y, z) * 0.04 }); nat.push([p[0], p[2]]);
    });
    dust.push([[cx, gy(124) + 1, 124], tp.tStop, 18]);
    topples.push({ g: sg, tp });
  });

  // ---- houses pancake behind the kids (bottom storey first), spilling into the street
  for (const [x0, z0, x1, z1, tc] of FALLS) {
    const side = x0 > 0 ? -1 : 1; IMPACTS.push(tc + 0.35);
    for (let x = x0 - 3; x <= x1 + 3; x++) for (let z = z0 - 1; z <= z1 + 1; z++) { const y0 = ground(x, z);
      for (let y = y0 + 1; y <= y0 + 30; y++) {
        const id = g.get(x, y, z); if (!id) continue;
        if (y <= y0 + 1 + hash2(x, z, 8) * 2.6 && hash2(x, z, 2) < 0.7) continue; // ragged stubs stay
        if (x0 === 7 && z0 === 119 && y > 13 + hash2(x, z, 6) * 2.2) { gone.set(key(x, y, z), -1e6); continue; } // sightline to the S of WALLS
        const t = tc + (y - y0) * 0.03 + hash3(x, y, z) * 0.22 + Math.abs(z - (z0 + z1) / 2) * 0.012; gone.set(key(x, y, z), t);
        const h = hash3(x, z, y + 5), h2 = hash3(z, y, x + 9);
        home.push([x + 0.5, y + 0.5, z + 0.5]); debris.push({ id, p: [x + 0.5, y + 0.5, z + 0.5], q: [0, 0, 0, 1], t }); nat.push([x + 0.5 + side * h * h * 9, z + 0.5 + (h2 - 0.5) * 5]);
      } }
    for (let i = 0; i < 9; i++) dust.push([[lerp(x0, x1, hash2(i, x0, 1)), ground(x0, z0) + 2, lerp(z0, z1, hash2(i, z0, 2))], tc + 0.15 + i * 0.05, 14]);
  }
  const inFall = (x: number, z: number) => FALLS.some(([x0, z0, x1, z1]) => x >= x0 - 6 && x <= x1 + 6 && z >= z0 - 4 && z <= z1 + 4);
  const di = new Map<Debris, number>(); debris.forEach((d, i) => di.set(d, i));
  const fl = rubbleFlights(debris, { ground: gr, radius: 14, seed: 5, tilt: 0.5, natural: (d) => nat[di.get(d)!]!,
    capacity: (x, z) => (Math.abs(x) < 9 && z > G.z0 - 3 && z < G.z1 + 16) ? 1.5 + fbm2(x * 0.3, z * 0.3, 3, 2) * 3.5 : inFall(x, z) ? 1 + fbm2(x * 0.25, z * 0.25, 7, 2) * 4.5 : 0 });
  return { gone, key, fl, dust, topples, home };
}

/** The five lyric awnings over the lower avenue: cloth grid, pole grid, per-cell unroll time and the unroll flights. */
export function awnings() {
  const sails = new Grid('sails'), sailT = new Map<number, number>(), poles = new Grid('poles'), sfl: Flight[] = [];
  const key = (x: number, y: number, z: number) => ((x + 512) * 1024 + (y + 64)) * 1024 + (z + 512);
  SAIL_W.forEach((word, i) => {
    const Cw = wordCells(word, 'block'), rows = Cw.cells.map((c) => c[1]), r0 = Math.min(...rows), r1 = Math.max(...rows), depth = r1 - r0 + 5;
    const z0 = SAIL_Z[i]!, yb = SAIL_Y, cloth = i % 2 ? B.cyan_wool! : B.red_wool!, ox = -Math.floor(Cw.width / 2);
    const txt = new Set(Cw.cells.map(([c, r]) => `${ox + c},${2 + (r1 - r)}`));
    const yAt = (_j: number) => yb;
    for (let j = 0; j < depth; j++) for (let x = -SAIL_HX; x <= SAIL_HX; x++) {
      const id = txt.has(`${x},${j}`) ? B.white_wool! : Math.abs(x) === SAIL_HX || j === 0 || j === depth - 1 ? B.yellow_wool! : cloth, y = yAt(j), z = z0 + j, t1 = SAIL_T[i]! + j * 0.045 + Math.abs(x) * 0.004;
      sails.set(x, y, z, id); sailT.set(key(x, y, z), t1);
      sfl.push({ id, p0: [x + 0.5, yAt(0) + 1.5, z0 + 0.5], p1: [x + 0.5, y + 0.5, z + 0.5], t0: SAIL_T[i]! - 0.05, t1, t2: t1, path: PATH.Ease, sky: 15 });
    }
    for (const x of [-SAIL_HX - 1, SAIL_HX + 1]) { if (i === 0) { poles.set(x, yAt(0) + 1, z0, B.stripped_spruce_log!); } if (i > 0) for (let y = gr(x, z0) + 1; y <= yAt(0) + 1; y++) poles.set(x, y, z0, B.stripped_spruce_log!); for (let y = gr(x, z0 + depth - 1) + 1; y <= yAt(depth - 1); y++) poles.set(x, y, z0 + depth - 1, B.stripped_spruce_log!); poles.set(x, yAt(0) + 2, z0, B.red_wool!); }
    for (let x = -SAIL_HX; x <= SAIL_HX; x++) poles.set(x, yAt(0) + 1, z0, B.stripped_spruce_log!);
  });
  return { sails, poles, sailT, sfl, key };
}

export default class Act03 extends AshStage {
  private milo!: VoxelCharacter; private wren!: VoxelCharacter;
  protected build() {
    this.look = GOLD;
    const V = this.V = buildVesper(), g = V.g, G = GATE;
    const { gone, key, fl, dust, topples } = collapse(g);
    this.city({ span: (x, y, z) => { const t = gone.get(key(x, y, z)); return t === undefined ? null : [-1e7, t]; } });
    this.volcano();
    for (const f of fl) { f.sky = 15; }
    topples.forEach(({ g: sg, tp }) => {
      const pc = this.addPiece((t) => topplePose(tp, t), { visible: (t) => t >= tp.t0 && t < tp.tStop! });
      this.addGrid(sg, { parent: pc.group, light: { field: this.lf } });
    });

    // ---- awnings: five stepped cloth sails over the street, each unrolls its word from the north bar on the sung word
    const { sails, poles, sailT, sfl } = awnings(); fl.push(...sfl);
    this.addGrid(poles, { light: { field: this.lf } });
    // the camera dives through the last awning: the cloth tears open around its path just before it arrives
    const TEAR = 44.6, torn = (x: number, z: number) => Math.hypot(x - 0.4, z - 189.2) < 3.6;
    this.addGrid(sails, { constLight: [15, 0], span: (x, y, z) => [sailT.get(key(x, y, z)) ?? 0, torn(x, z) ? TEAR : 1e7] });
    for (let x = -4; x <= 4; x++) for (let z = 185; z <= 194; z++) {
      const id = sails.get(x, SAIL_Y, z); if (!id || !torn(x, z)) continue;
      const dx = x - 0.4, dz = z - 189.2, d = Math.hypot(dx, dz) || 1, h = hash2(x, z, 77);
      fl.push({ id, p0: [x + 0.5, SAIL_Y + 0.5, z + 0.5], p1: [x + 0.5 + dx / d * (5 + h * 5), SAIL_Y - 7 - h * 6, z + 0.5 + dz / d * (5 + h * 5)], t0: TEAR, t1: TEAR + 0.9 + h * 0.3, t2: TEAR + 0.9 + h * 0.3, path: PATH.Ballistic, sky: 15 });
    }
    this.addFlights(fl);

    // ---- the cloud bank: block cumulus rolling south, GREY and CLOUDS push out of its face on their words
    const bank = new Grid('bank'), S = 10;
    for (let x = -46; x <= 46; x++) for (let z = -16; z <= 14; z++) {
      const edge = Math.min(1, (46 - Math.abs(x)) / 10) * Math.min(1, (14 - z) / 3 + 0.35) * Math.min(1, (z + 16) / 8);
      const n = fbm2(x * 0.12, z * 0.12, 11, 4), lump = fbm2(x * 0.35, z * 0.35, 23, 2), top = Math.round((2.5 + n * 8 + (lump > 0.55 ? 3 : 0)) * edge), bot = 0;
      for (let y = bot; y <= top; y++) bank.set(x, y, z, y <= bot ? B.light_gray_wool! : B.white_wool!);
    }
    const bankY = 96;
    const bp = this.addPiece((t) => ({ p: [0, bankY, frontZ(t) - 14 * S], q: [0, 0, 0, 1], s: S }));
    this.addGrid(bank, { parent: bp.group, constLight: [15, 0], castShadow: false });
    const LS = 3.4, full = wordCells('GREY CLOUDS', 'block'), wx0 = -(full.width * LS) / 2;
    ([['GREY', 0, W_GREY], ['CLOUDS', 5, W_CLOUDS]] as const).forEach(([word, ci, tw]) => {
      const Cw = wordCells(word, 'block'), lg = new Grid('cw'), off = full.spans[ci]![0];
      for (const [c, r] of Cw.cells) for (let d = 0; d < 3; d++) lg.set(off + c, r, -d, d === 0 ? B.black_concrete! : B.gray_concrete!);
      const pc = this.addPiece((t) => ({ p: [wx0, bankY + 20 + 14 * (1 - smooth(tw - 0.35, tw + 0.3, t)), frontZ(t) + lerp(-60, 9, smooth(tw - 0.45, tw + 0.25, t))], q: [0, 0, 0, 1], s: LS }));
      this.addGrid(lg, { parent: pc.group, constLight: [15, 0], castShadow: false });
    });

    // ---- cast + the tile
    this.milo = new VoxelCharacter(MILO, 5); this.wren = new VoxelCharacter(WREN, 6); this.S.add(this.milo.root, this.wren.root);
    const tg = new Grid('tile'); tg.set(0, 0, 0, B.gold_block!);
    const tp = this.addPiece((t) => { const a = Math.max(0, T0 + 0.42 - t) * 9; return { p: tileAt(t), q: [0, Math.sin(a), 0, Math.cos(a)], s: 0.44 }; });
    const tm = this.addGrid(tg, { parent: tp.group, constLight: [15, 0] }); tm.position.set(-0.5, -0.5, -0.5); tm.updateMatrix();

    // ---- air
    this.fx.field(PK.DUST, 1200, [70, 40, 70], [1, 0.82, 0.55], 1.4, 0.05, 43);
    this.fx.burst([TILE_REST[0], TILE_REST[1], TILE_REST[2]], T0 + 0.42, 26, PK.SPARK, { speed: 3.5, dir: [0, 1, 0], spread: 0.9, life: 0.6, size: 0.08, col: [1, 0.8, 0.35], gain: 8 });
    for (let i = 0; i < 26; i++) this.fx.burst([(hash2(i, 1, 1) - 0.5) * 30, G.y0 + 12 + hash2(i, 2, 1) * 10, G.z1 + 1.5], W_WALLS + hash2(i, 3, 1) * 0.5, 4, PK.PUFF, { speed: 1.5, dir: [0, -1, 0.4], spread: 0.5, life: 1.3, size: 1.1, col: [0.86, 0.8, 0.7], gain: 0.8, jitter: 0.2 });
    for (const [p, t, n] of dust) this.fx.burst(p, t, n, PK.PUFF, { speed: 6, dir: [0, 0.7, 0.5], spread: 1, life: 2.6, size: 3.2, col: [0.84, 0.78, 0.68], gain: 0.85, jitter: 0.3 });
    for (let t = T_RUN; t < T_STOP; t += 0.22) { const z = ZW + runD(t); this.fx.burst([0, gy(z) + 1.1, z], t, 3, PK.PUFF, { speed: 1.2, dir: [0, 1, -0.6], spread: 0.6, life: 0.7, size: 0.5, col: [0.9, 0.84, 0.72], gain: 0.6 }); }
  }

  protected override lookAt(t: number): Look { const clear = smooth(37.5, 39.3, t) * (1 - smooth(43, 44.5, t)); return mixLook({ ...GOLD, fogDensity: GOLD.fogDensity * (1 - 0.5 * clear) }, mixLook(GOLD, ASH, 0.72), smooth(42.6, 45.6, t)); }
  protected override update(t: number) {
    const U = this.U, zs = shadowZ(t);
    U.uWorldSat.value = 0.45; U.uMemOut.value.setRGB(0.42, 0.45, 0.56);
    U.uMem.value.set(0, 0, zs + 30000, 30000); U.uMemEdge.value.set(0, 0, 0, 9);
    const w = wrenAt(t), m = miloAt(t);
    this.wren.set(w.pl, w.pose, 1, 0); this.milo.set(m.pl, m.pose, 1, 0);
    this.wren.setFace(t < 31.7 ? 'surprise' : t < W_WALLS ? 'smile' : t < 41 ? 'open' : 'surprise');
    this.milo.setFace(t < T_STOP ? 'open' : 'surprise');
  }
  protected shot(t: number): Shot {
    // p = world position, l = [yaw (0 = looking north, PI = south), pitch, 0]
    const e = gy(Z_STOP);
    const K: CamKey[] = [
      { t: T0, p: [1.9, 8.3, 148.2], l: [-0.06, 0.44, 0], fov: 60 },
      { t: 32.6, p: [1.8, 8.4, 148.5], l: [-0.055, 0.45, 0], fov: 60 },
      { t: T_RUN, p: [1.7, gy(150.5) + 2.2, 150.5], l: [-0.05, 0.38, 0], fov: 59 },
      { t: 33.6, p: [2.2, gy(155) + 2.2, 155], l: [-0.06, 0.3, 0], fov: 58 },
      { t: 34.0, p: [1.4, gy(159) + 2.4, 159], l: [-0.03, 0.24, 0], fov: 58 },
      { t: 34.3, p: [1.6, gy(163) + 4, 163.5], l: [-0.04, 0.16, 0], fov: 57 },
      { t: 34.8, p: [0.6, 34, 192], l: [0, -0.32, 0], fov: 50 },
      { t: 35.3, p: [0, 72, 226], l: [0, -0.66, 0], fov: 42 },
      { t: 37.3, p: [0, 75, 229], l: [0, -0.67, 0], fov: 41 },
      { t: 38.4, p: [0, 50, 192], l: [0, -0.1, 0], fov: 48 },
      { t: 39.3, p: [0, 44, 177], l: [0, 0.22, 0], fov: 50 },
      { t: 43.2, p: [0, 43, 166], l: [0, 0.36, 0], fov: 52 },
      { t: 44.3, p: [0, 44, 180], l: [Math.PI, -0.95, 0], fov: 50 },
      { t: 44.9, p: [0.5, 27, 191.5], l: [Math.PI, -1.0, 0], fov: 46 },
      { t: 45.5, p: [1.0, e + 7, 194.4], l: [Math.PI, -0.6, 0], fov: 40 },
      { t: T_END, p: [0.75, e + 2.85, 195.4], l: [Math.PI, -0.04, 0], fov: 36 },
      { t: T_END + 1, p: [0.7, e + 2.8, 196.2], l: [Math.PI, 0, 0], fov: 34 },
    ];
    const k = camTrack(K, t), [yaw, pitch] = k.l, s = shake(t) * 0.16;
    const p: V3 = [k.p[0] + Math.sin(t * 53) * s, k.p[1] + Math.sin(t * 67 + 1) * s, k.p[2]];
    const l: V3 = [p[0] + Math.sin(yaw) * Math.cos(pitch) * 60, p[1] + Math.sin(pitch) * 60, p[2] - Math.cos(yaw) * Math.cos(pitch) * 60];
    const w = wrenAt(t).pl.p, close = t > 44.6;
    return { p, l, fov: k.fov, shadowAt: [0, gy(p[2] - 25), Math.min(p[2] - 25, 175)], shadowExt: t > 35 ? 130 : 80, aperture: close ? 1.4 : t < T_RUN ? 0.8 : 0, focus: close ? Math.hypot(p[0] - w[0], p[1] - w[1] - 1.7, p[2] - w[2]) : t < T_RUN ? 9 : undefined, far: 2500 };
  }
}
