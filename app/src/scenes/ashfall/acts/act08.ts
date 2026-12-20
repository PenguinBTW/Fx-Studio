// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 8 (100.6 - 117.5 s, chorus 2): inside the dust the kids close their eyes and rise. On "eyes" they break through
// the cloud top into gold sun: a sky archipelago, every island carrying an intact piece of Vesper. They run it: the
// mosaic island, stepping stones that fly up under their feet, the market island past the NOTHING CHANGED AT ALL
// banner, the fountain island, then one long leap onto Milo's rooftop under BEEN HERE BEFORE. The island shudders.
import * as THREE from 'three';
import { AshStage, GOLD, ASH, mixLook, bar } from '../world/stage';
import type { Shot } from '../../../engine/voxel/render/stage';
import type { Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Flock } from '../../../engine/voxel/render/life';
import { Grid } from '../../../engine/voxel/core/grid';
import { LightField } from '../../../engine/voxel/core/light';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, type Flight } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, fbm2, hash2, lerp, smooth, type V3 } from '../../../engine/voxel/core/math';
import { buildVesper, cypress, olive, column, FORUM_Y, TEMPLE, WORKSHOP, AQ_Z } from '../world/vesper';
import { MILO, WREN } from '../world/cast';

const T0 = bar(53), T_END = bar(62), PI = Math.PI;
export const TOP = 60, SKY_ROOF = { y: TOP - 6, z: -122 }, SKY_TEMPLE = { x: -112, z: -78, y: TOP - 14 };
const T_CLOSE = 103.28, T_BURST = 104.0, T_LAND = 105.3, SPD = 11.3, Z_LAND = 8, Z_EDGE = -96;
const T_LEAP = T_LAND + (Z_LAND - Z_EDGE) / SPD, T_ROOF = 116.82, Z_ROOF = -122, ROOF_Y = TOP - 6, T_SHUD = 117.02;
const T_SIDE = 105.9, T_FACE = 110.18, T_BACK = 112.72;
const HOPS = [[-14, -18.5, -23, -27.5, -32], [-58, -62, -66, -70, -74]];
const BAN_X = -46, BAN_Z = -33, BAN_Y = TOP + 12, BAN_LINES = [['NOTHING', 107.56], ['CHANGED', 108.08], ['AT ALL', 109.14]] as const;
const SIGN = [['BEEN', 116.0], ['HERE', 116.32], ['BEFORE', 116.82]] as const, SIGN_Z = Z_ROOF - 17;
const tAt = (z: number) => T_LAND + (Z_LAND - z) / SPD;
const backOut = (u: number) => { const q = clamp(u) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };

/** where the pair is: p = feet, ref = the same without hops (for the camera), mode 0 rise 1 burst 2 run 3 hop 4 leap 5 roof */
function kid(t: number): { p: V3; ref: V3; mode: number; u: number; dist: number } {
  if (t < T_BURST) { const y = 2 - (T_BURST - t) * 9; return { p: [0, y, 26], ref: [0, y, 26], mode: 0, u: 0, dist: 0 }; }
  if (t < T_LAND) { const u = (t - T_BURST) / (T_LAND - T_BURST), p: V3 = [0, lerp(2, TOP + 1, u) + 40 * u * (1 - u), lerp(26, Z_LAND, u)]; return { p, ref: p, mode: 1, u, dist: 0 }; }
  if (t < T_LEAP) {
    const z = Z_LAND - SPD * (t - T_LAND);
    for (const h of HOPS) for (let i = 0; i + 1 < h.length; i++) if (z <= h[i]! && z > h[i + 1]!) { const u = (h[i]! - z) / (h[i]! - h[i + 1]!); return { p: [0, TOP + 1 + 6.4 * u * (1 - u), z], ref: [0, TOP + 1, z], mode: 3, u, dist: Z_LAND - z }; }
    return { p: [0, TOP + 1, z], ref: [0, TOP + 1, z], mode: 2, u: 0, dist: Z_LAND - z };
  }
  if (t < T_ROOF) { const u = (t - T_LEAP) / (T_ROOF - T_LEAP), z = lerp(Z_EDGE, Z_ROOF, u), y0 = lerp(TOP + 1, ROOF_Y + 1, u); return { p: [0, y0 + 38 * u * (1 - u), z], ref: [0, y0 + 26 * u * (1 - u), z], mode: 4, u, dist: 0 }; }
  const z = Z_ROOF - 4.6 * (1 - Math.exp(-(t - T_ROOF) * 5));
  return { p: [0, ROOF_Y + 1, z], ref: [0, ROOF_Y + 1, z], mode: 5, u: clamp((t - T_ROOF) / 0.5), dist: 0 };
}
const shud = (t: number) => (t > T_SHUD ? Math.min(1, (t - T_SHUD) * 4) * (0.6 + 0.4 * Math.sin(t * 23)) : 0);

export function island(g: Grid, cx: number, cz: number, rx: number, rz: number, top: number, depth: number, seed: number, surf?: (x: number, z: number, d: number) => number) {
  const grass = B.grass!, dirt = B.dirt!, stone = B.stone!, and = B.andesite!, moss = B.mossy_cobble!, leaf = B.oak_leaves!;
  for (let x = Math.floor(cx - rx - 3); x <= cx + rx + 3; x++) for (let z = Math.floor(cz - rz - 3); z <= cz + rz + 3; z++) {
    const d = Math.hypot((x - cx) / rx, (z - cz) / rz) + (fbm2(x * 0.13, z * 0.13, seed, 3) - 0.5) * 0.3; if (d > 1) continue;
    const h = Math.max(1, Math.round(depth * Math.pow(1 - d, 0.6) * (0.55 + fbm2(x * 0.31, z * 0.31, seed + 5, 2) * 0.9)));
    for (let k = 0; k < h; k++) { const q = hash2(x * 3 + k, z * 5 - k, seed); g.set(x, top - k, z, k === 0 ? (surf ? surf(x, z, d) : grass) : k < 3 ? dirt : q < 0.2 ? and : q < 0.3 ? moss : stone); }
    if (d > 0.72 && hash2(x, z, seed + 9) < 0.3) for (let k = 0, n = 1 + Math.floor(hash2(x, z, seed + 11) * 5); k < n; k++) g.set(x, top - h - k, z, leaf);
  }
}

export default class Act08 extends AshStage {
  protected milo!: VoxelCharacter; protected wren!: VoxelCharacter; protected doves!: Flock;
  /** act 9 hooks: when a sky / deck block crumbles away, extra geometry, and when the signs go */
  protected skySpan?: (x: number, y: number, z: number, id: number) => [number, number] | null;
  protected deckSpan?: (x: number, y: number, z: number, id: number) => [number, number] | null;
  protected tOff = 1e7;
  protected skyGrid!: Grid;
  protected extra(_W: Grid) {}
  protected build() {
    this.look = GOLD;
    const V = (this.V = buildVesper()), W = new Grid('sky'), R = Math.round;
    const quartz = B.quartz_block!, sand = B.cut_sandstone!, dio = B.polished_diorite!;

    // ---- the route: mosaic island, market island, fountain island, rooftop island
    island(W, 0, 0, 15, 15, TOP, 24, 1, (x, z) => ((x + z) & 1 ? sand : dio));
    island(W, 0, -45, 13, 14, TOP, 22, 2, (x, z, d) => (Math.abs(x) < 3 ? ((x + z) & 1 ? sand : B.stone_bricks!) : d > 0.8 ? B.grass! : B.cobble!));
    island(W, 0, -85, 13, 12, TOP, 20, 3, (x, z, d) => (d > 0.84 ? B.grass! : (R(Math.hypot(x, z + 85)) & 3) === 0 ? quartz : (x + z) & 1 ? dio : sand));
    island(W, 0, Z_ROOF - 6, 12, 12, ROOF_Y - 9, 22, 4);
    // ---- scenery islands: the temple, an aqueduct run, houses, groves, and the two spires the banner hangs from
    const TI = { x: -112, z: -78, y: TOP - 14 }, AI = { x: 78, z: -150, y: TOP - 22 };
    island(W, TI.x, TI.z, 30, 40, TI.y, 44, 5, (x, z) => ((x + z) & 1 ? sand : dio));
    island(W, AI.x, AI.z, 40, 9, AI.y, 26, 6);
    for (const dz of [-27, 27]) { island(W, BAN_X - 3, BAN_Z + dz, 5, 5, BAN_Y + 27, 58, 7 + dz); cypress(W, BAN_X - 4, BAN_Y + 28, BAN_Z + dz, 9); }
    const crops: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; o: V3 }[] = [];
    crops.push({ x0: -13, x1: 13, y0: FORUM_Y, y1: FORUM_Y, z0: -3, z1: 23, o: [0, TOP - FORUM_Y, -10] });
    crops.push({ x0: TEMPLE.x0 - 2, x1: TEMPLE.x1 + 2, y0: FORUM_Y + 1, y1: 70, z0: TEMPLE.z0 - 2, z1: TEMPLE.z1 + 13, o: [TI.x, TI.y - FORUM_Y, TI.z + 56] });
    crops.push({ x0: -36, x1: 36, y0: FORUM_Y + 1, y1: 60, z0: AQ_Z - 3, z1: AQ_Z + 3, o: [AI.x, AI.y - FORUM_Y, AI.z - AQ_Z] });
    const WS = WORKSHOP; crops.push({ x0: WS.x0, x1: WS.x1, y0: WS.roofY - 9, y1: WS.roofY + 9, z0: WS.z0, z1: WS.z1, o: [-(WS.x0 + 12), ROOF_Y - WS.roofY, Z_ROOF - 6 - (WS.z0 + WS.z1) / 2] });
    const HP: V3[] = [[44, TOP - 18, -38], [62, TOP - 6, -84], [-52, TOP - 26, 14], [38, TOP - 30, -112], [-64, TOP + 4, -150], [96, TOP - 12, -30], [-30, TOP - 24, -176], [30, TOP + 2, -196], [120, TOP - 34, -110], [-150, TOP - 30, 10]];
    const hs = V.houses.filter((h) => h.x1 - h.x0 < 15 && h.z1 - h.z0 < 15).filter((_, i) => i % 5 === 0).slice(0, HP.length);
    hs.forEach((h, i) => { const [x, y, z] = HP[i]!, w = h.x1 - h.x0, d = h.z1 - h.z0;
      island(W, x, z, w * 0.5 + 6, d * 0.5 + 6, y, 16 + (i % 3) * 7, 20 + i);
      crops.push({ x0: h.x0 - 1, x1: h.x1 + 1, y0: h.y0 + 1, y1: h.top + 3, z0: h.z0 - 1, z1: h.z1 + 1, o: [R(x - (h.x0 + h.x1) / 2), y - h.y0, R(z - (h.z0 + h.z1) / 2)] });
      (i & 1 ? cypress : (g: Grid, a: number, b: number, c: number) => olive(g, a, b, c, i))(W, R(x + w * 0.5 + 3), y + 1, R(z + d * 0.5 + 2), 8 + (i % 3) * 2); });
    V.g.each((x, y, z, id, st) => { for (const c of crops) if (x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1 && z >= c.z0 && z <= c.z1) W.set(x + c.o[0], y + c.o[1], z + c.o[2], id, st); });
    for (let i = 0; i < 9; i++) { const a = hash2(i, 1, 77) * 6.283, r = 150 + hash2(i, 2, 77) * 170, x = R(Math.cos(a) * r), z = R(-60 + Math.sin(a) * r), y = TOP - 40 + R(hash2(i, 3, 77) * 60), s = 7 + hash2(i, 4, 77) * 10;
      island(W, x, z, s, s * 0.8, y, s * 2.2, 40 + i); for (let k = 0; k < 3; k++) (k & 1 ? cypress : (g: Grid, a2: number, b2: number, c2: number) => olive(g, a2, b2, c2, i * 7 + k))(W, x + R((hash2(i, k, 78) - 0.5) * s), y + 1, z + R((hash2(i, k, 79) - 0.5) * s * 0.8), 7 + k * 2); }

    // ---- dressing on the route
    for (let z = TI.z - 44; z <= TI.z + 44; z++) for (let y = 5; y <= TI.y; y++) for (let x = -96; x <= -84; x++) {
      const q = hash2(x * 3 + y, z * 5 - y, 88), ragged = y < 9 + fbm2(z * 0.2, x * 0.2, 89, 2) * 8 && x > -90;
      if (x <= -90) W.set(x, y, z, y === TI.y ? ((x + z) & 1 ? sand : dio) : x === -90 ? (q < 0.3 ? B.deepslate_tiles! : B.deepslate_bricks!) : B.deepslate!);
      else if (!ragged && x - -90 <= 2 + fbm2(z * 0.15, y * 0.15, 90, 3) * 5) W.set(x, y, z, y === TI.y ? B.grass! : y > TI.y - 3 ? B.dirt! : q < 0.2 ? B.andesite! : q < 0.3 ? B.mossy_cobble! : B.stone!);
    }
    for (const [x, z] of [[-11, -6], [11, -6], [-11, 6], [11, 6]] as const) column(W, x, z, TOP + 1, x < 0 ? 9 : 5 + ((z + 6) / 12) * 2);
    olive(W, -8, TOP + 1, 10, 3);
    const stall = (x0: number, z0: number, cloth: number, hgt: number) => {
      for (const [px, pz] of [[0, 0], [3, 0], [0, 4], [3, 4]] as const) for (let k = 1; k <= hgt; k++) W.set(x0 + px, TOP + k, z0 + pz, B.stripped_spruce_log!);
      for (let dx = -1; dx <= 4; dx++) for (let dz = -1; dz <= 5; dz++) W.set(x0 + dx, TOP + hgt + 1, z0 + dz, (dz & 1) ? B.white_wool! : cloth);
      W.set(x0 + 1, TOP + 1, z0 + 1, B.barrel!); W.set(x0 + 2, TOP + 1, z0 + 3, B.hay_block!); W.set(x0 + 1, TOP + 2, z0 + 1, B.melon!); W.set(x0 + 1, TOP + hgt, z0 + 2, B.lantern!, 1);
    };
    stall(-10, -40, B.red_wool!, 4); stall(-10, -50, B.yellow_wool!, 4); stall(-9, -57, B.red_wool!, 3); stall(17, -46, B.red_wool!, 3); stall(17, -56, B.yellow_wool!, 3);
    cypress(W, -8, TOP + 1, -34, 10); olive(W, 20, TOP + 1, -36, 5);
    // fountain (west of the path), cypress pair and the launch arch
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) { const r = Math.hypot(dx, dz); if (r > 4.4) continue; W.set(-7 + dx, TOP + 1, -85 + dz, r > 3.4 ? quartz : B.light_blue_concrete!); }
    for (let k = 1; k <= 5; k++) W.set(-7, TOP + k, -85, k === 5 ? B.sea_lantern! : B.quartz_pillar!);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) W.set(-7 + dx, TOP + 4, -85 + dz, B.smooth_quartz!);
    cypress(W, -11, TOP + 1, -91, 9); olive(W, -9, TOP + 1, -77, 9);
    for (const x of [-4, 4]) column(W, x, Z_EDGE + 1, TOP + 1, 9);
    for (let x = -5; x <= 5; x++) { W.set(x, TOP + 10, Z_EDGE + 1, B.smooth_quartz!); W.set(x, TOP + 11, Z_EDGE + 1, x % 2 ? B.chiseled_quartz_block! : B.gold_block!); }
    // sign masts on the rooftop island
    for (const x of [-20, 20]) { for (let y = ROOF_Y - 8; y <= ROOF_Y + 34; y++) W.set(x, y, SIGN_Z, B.stripped_spruce_log!); W.set(x, ROOF_Y + 35, SIGN_Z, B.gold_block!); }
    for (let x = -19; x <= 19; x++) { W.set(x, ROOF_Y + 33, SIGN_Z, B.stripped_spruce_log!); W.set(x, ROOF_Y + 6, SIGN_Z, B.stripped_spruce_log!); }
    this.extra(W); this.skyGrid = W;
    this.lf = LightField.fromGrids([W]);
    this.addGrid(W, { light: { field: this.lf }, span: this.skySpan });

    // ---- the cloud deck: coarse white blocks far below the islands, with the hole the kids punch through it
    const cl = new Grid('deck'), CS = 9;
    for (let x = -72; x <= 72; x++) for (let z = -80; z <= 64; z++) {
      if (Math.hypot(x, z - 3) < 2.6) continue;
      const n = fbm2(x * 0.1, z * 0.1, 3, 4), h = n > 0.46 ? 1 + Math.min(3, Math.floor((n - 0.46) * 16)) : 0;
      for (let k = 0; k <= h; k++) cl.set(x, k, z, B.white_concrete!);
    }
    const deck = this.addPiece(() => ({ p: [0, -24, 0], q: [0, 0, 0, 1], s: CS }));
    this.addGrid(cl, { parent: deck.group, constLight: [15, 0], castShadow: false, span: this.deckSpan });

    // ---- the banner of acts 4 and 5, whole again, unrolling a line per sung word between two rock spires
    const ban = new Grid('banner'), bt = new Map<string, number>(), txt = new Set<string>(), HW = 22;
    BAN_LINES.forEach(([w], i) => { const C = wordCells(w, 'block'), o = -Math.floor(C.width / 2); for (const [c, r] of C.cells) txt.add(`${o + c},${17 - i * 8 + r}`); });
    for (let c = -HW; c <= HW; c++) for (let y = 0; y <= 24; y++) {
      const li = clamp(2 - Math.floor((y - 0.5) / 8), 0, 2), z = BAN_Z - c;
      ban.set(BAN_X, BAN_Y + y, z, txt.has(`${c},${y}`) ? B.white_wool! : Math.abs(c) === HW || y === 0 || y === 24 ? B.yellow_wool! : B.red_wool!);
      bt.set(`${BAN_Y + y},${z}`, BAN_LINES[li]![1] - 0.12 + (c + HW) * 0.007);
    }
    this.addGrid(ban, { constLight: [15, 0], span: (_x, y, z) => [bt.get(`${y},${z}`)!, this.tOff] });
    const rope = new Grid('rope'); for (let z = BAN_Z - HW - 2; z <= BAN_Z + HW + 2; z++) rope.set(BAN_X, BAN_Y + 25, z, B.stripped_spruce_log!);
    this.addGrid(rope, { constLight: [15, 0], span: () => [-1, this.tOff] });
    BAN_LINES.forEach(([, tw], i) => { for (let k = 0; k < 6; k++) this.fx.burst([BAN_X + 2, BAN_Y + 20 - i * 8, BAN_Z + HW - k * 8], tw + k * 0.05, 6, PK.SPARK, { speed: 7, dir: [1, 0.3, 0], spread: 0.9, life: 0.9, size: 0.3, col: [1, 0.8, 0.4], gain: 5, jitter: 0.05 }); });

    // ---- BEEN HERE BEFORE: glowing words that slam onto the board over Milo's roof
    const board = new Grid('board'); for (let x = -19; x <= 19; x++) for (let y = ROOF_Y + 7; y <= ROOF_Y + 32; y++) board.set(x, y, SIGN_Z, (x + y) % 7 === 0 ? B.dark_oak_planks! : B.spruce_planks!);
    this.addGrid(board, { constLight: [13, 0], span: () => [-1, this.tOff] });
    SIGN.forEach(([w, tw], i) => {
      const C = wordCells(w, 'block'), g = new Grid('w'), y = ROOF_Y + 24 - i * 8, x0 = -C.width / 2;
      for (const [c, r] of C.cells) g.set(c, r, 0, B.glowstone!);
      const pc = this.addPiece((t) => { const u = backOut((t - tw + 0.16) / 0.3); return { p: [x0, y + (1 - clamp(u, 0, 1.3)) * 46, SIGN_Z + 1], q: [0, 0, 0, 1], s: 1 }; }, { visible: (t) => t > tw - 0.16 && t < this.tOff });
      this.addGrid(g, { parent: pc.group, constLight: [15, 15], castShadow: false });
      for (let k = 0; k < 5; k++) this.fx.burst([x0 + (k / 4) * C.width, y + 3, SIGN_Z + 2], tw + 0.1, 8, PK.SPARK, { speed: 10, dir: [0, 0.2, 1], spread: 1, life: 0.8, size: 0.35, col: [1, 0.8, 0.35], gain: 6, jitter: 0.04 });
    });

    // ---- stepping stones: fly up out of the cloud just ahead of each footfall, drop away behind
    const fl: Flight[] = [], SB = [quartz, sand, dio, B.smooth_quartz!, B.gold_block!];
    HOPS.forEach((h, hi) => h.slice(1, -1).forEach((z, i) => {
      const ta = tAt(z);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = 0; dy >= -1; dy--) {
        if (dy < 0 && (Math.abs(dx) > 1 || dz !== 0)) continue;
        const q = hash2(dx + i * 7, dz + hi * 13 + dy * 3, 51), id = !dx && !dz && !dy ? B.gold_block! : SB[Math.floor(q * 4)]!, p1: V3 = [dx + 0.5, TOP + dy + 0.5, R(z) + dz + 0.5];
        const p0: V3 = [p1[0] + (q - 0.5) * 30, TOP - 46 - q * 10, p1[2] + (hash2(dx, dz + i, 52) - 0.5) * 30 - 10];
        fl.push({ id, p0, p1, t0: ta - 1.25 - q * 0.3, t1: ta - 0.22 - q * 0.1, t2: ta + 0.3 + q * 0.25, path: PATH.Arc, lift: 0.25, spin: 5, s0: 0.4, glow: 0.12, ax: [q - 0.5, 0.7, 0.3, 0.3], sky: 15 });
        fl.push({ id, p0: p1, p1: [p1[0] + (q - 0.5) * 6, TOP - 60, p1[2] + 4], t0: ta + 0.3 + q * 0.25, t1: ta + 2.6, t2: ta + 2.6, path: PATH.Ease, spin: 4, ax: [0.5, 0.2, q - 0.5, 0], sky: 15 });
      }
      this.fx.burst([0, TOP + 1.1, z], ta, 10, PK.SPARK, { speed: 5, dir: [0, 1, 0], spread: 1, life: 0.6, size: 0.25, col: [1, 0.85, 0.5], gain: 5, jitter: 0.02 });
    }));
    this.addFlights(fl);

    // ---- air: the grey they rise through, the burst out of the deck, gold motes, petals, doves; the shudder at the end
    for (let i = 0; i < 26; i++) this.fx.burst([(hash2(i, 1, 5) - 0.5) * 30, -6 + hash2(i, 2, 5) * 6, 26 + (hash2(i, 3, 5) - 0.5) * 30], T_BURST - 0.08 + hash2(i, 4, 5) * 0.25, 7, PK.CLOUD, { speed: 26, dir: [0, 1, 0], spread: 0.7, life: 3.2, size: 16, col: [1.25, 1.1, 0.95], gain: 0.9, jitter: 0.2 });
    for (let i = 0; i < 14; i++) this.fx.burst([(hash2(i, 6, 5) - 0.5) * 6, 4, 26 + (hash2(i, 7, 5) - 0.5) * 6], T_BURST, 6, PK.BIT, { speed: 34, dir: [0, 1, -0.2], spread: 0.45, life: 2.2, size: 0.9, col: [1, 0.97, 0.92], gain: 1.1, jitter: 0.1 });
    for (let i = 0; i < 10; i++) { const u = i / 10; this.fx.burst([0, lerp(4, TOP + 12, u) + 40 * u * (1 - u) * 0.9, lerp(26, Z_LAND, u)], T_BURST + u * (T_LAND - T_BURST), 8, PK.SPARK, { speed: 3, dir: [0, -1, 0], spread: 1, life: 1.2, size: 0.3, col: [1, 0.85, 0.45], gain: 5, jitter: 0.02 }); }
    this.fx.burst([0, TOP + 1.2, Z_LAND], T_LAND, 26, PK.PETAL, { speed: 7, dir: [0, 1, 0], spread: 1, life: 2.4, size: 0.07, col: [1, 0.62, 0.7], gain: 1.2, jitter: 0.03 });
    this.fx.burst([0, ROOF_Y + 1.2, Z_ROOF], T_ROOF, 30, PK.PUFF, { speed: 6, dir: [0, 0.4, 0], spread: 1, life: 1.2, size: 1.4, col: [1, 0.92, 0.8], gain: 0.7, jitter: 0.03 });
    this.fx.field(PK.PETAL, 1100, [90, 50, 90], [1, 0.66, 0.72], 1.1, 0.022, 81);
    this.fx.field(PK.DUST, 900, [70, 40, 70], [1, 0.88, 0.6], 1.2, 0.05, 82);
    for (let i = 0; i < 40; i++) { const a = hash2(i, 1, 91) * 6.283, r = hash2(i, 2, 91) * 11; this.fx.burst([Math.cos(a) * r, ROOF_Y - 12 - hash2(i, 3, 91) * 8, Z_ROOF - 6 + Math.sin(a) * r], T_SHUD + hash2(i, 4, 91) * 0.45, 5, PK.BIT, { speed: 5, dir: [0, -1, 0], spread: 0.5, life: 2, size: 0.7, col: [0.45, 0.42, 0.4], gain: 1, jitter: 0.1 }); }
    for (let i = 0; i < 12; i++) this.fx.burst([(hash2(i, 5, 91) - 0.5) * 16, ROOF_Y + 1, Z_ROOF - 6 + (hash2(i, 6, 91) - 0.5) * 14], T_SHUD + hash2(i, 7, 91) * 0.4, 4, PK.PUFF, { speed: 3, dir: [0, 1, 0], spread: 0.8, life: 1, size: 1.2, col: [0.8, 0.74, 0.66], gain: 0.6, jitter: 0.05 });
    this.doves = new Flock({ kind: 'bird', n: 140, centre: [-10, TOP + 16, -50], radius: [16, 110], height: [-22, 26], speed: 1.5, colors: [0xffffff, 0xf2ece0, 0xe4dccc], seed: 8, size: 1.6, scatter: { at: [0, ROOF_Y, Z_ROOF - 6], t: T_SHUD, speed: 20 } });
    this.S.add(this.doves.mesh);
    this.milo = new VoxelCharacter(MILO, 5); this.wren = new VoxelCharacter(WREN, 6); this.S.add(this.milo.root, this.wren.root);
  }

  protected override lookAt(t: number): Look {
    if (t < T_BURST) {
      const w = smooth(T_CLOSE, T_BURST, t), warm = (a: number[], b: number[]) => a.map((v, i) => lerp(v, b[i]!, w)) as [number, number, number];
      return { ...ASH, fog: warm([0.33, 0.33, 0.35], [1.5, 1.2, 0.8]), light: warm(ASH.light as number[], [3, 2.3, 1.5]), hemiSky: warm(ASH.hemiSky as number[], [1.2, 1.0, 0.8]), fogDensity: lerp(0.14, 0.09, smooth(T0, T_CLOSE, t)) + w * w * 0.25, rays: 0 };
    }
    const f = 1 - smooth(T_BURST, T_BURST + 0.5, t), L = mixLook(GOLD, { ...GOLD, light: [3.6, 2.5, 1.7], fog: [0.8, 0.62, 0.52] }, smooth(T_SHUD, T_END, t) * 0.5);
    return { ...L, fog: [lerp(L.fog[0]!, 1.5, f), lerp(L.fog[1]!, 1.2, f), lerp(L.fog[2]!, 0.8, f)], fogDensity: 0.0013 + f * f * 0.05 };
  }
  protected override update(t: number) {
    const U = this.U, k = kid(t), p = k.p;
    if (t < T_BURST) { const g = Math.max(0, t - T_CLOSE) / (T_BURST - T_CLOSE), Rm = 0.5 + g * g * g * 300; U.uWorldSat.value = 0.12; U.uMemOut.value.setRGB(0.78, 0.79, 0.82); U.uMem.value.set(p[0], p[1] + 1, p[2], t < T_CLOSE ? 0 : Rm); U.uMemEdge.value.set(1.1, 0.72, 0.26, 1 + Rm * 0.02); }
    else { U.uWorldSat.value = 1; U.uMemOut.value.setRGB(1, 1, 1); U.uMem.value.set(0, 0, 0, 1e5); U.uMemEdge.value.set(0, 0, 0, 9); }
    const ph = k.dist / 2.6, sh = shud(t);
    let pw = POSES.run(ph), pm = POSES.run(ph + 0.5), yaw = PI, bob = 0, sep = 0.9;
    if (k.mode === 0) { const sway = Math.sin(t * 1.3) * 0.25; pw = lerpPose(POSES.holdHand(t, -1), POSES.lookUp(t), smooth(102.0, 102.9, t) * (1 - smooth(T_CLOSE - 0.2, T_CLOSE + 0.2, t)) * 0.6); pm = lerpPose(POSES.holdHand(t, 1), POSES.lookUp(t + 1), smooth(101.6, 102.5, t) * 0.5); yaw = sway * 0.3; bob = Math.sin(t * 2.1) * 0.08; sep = 0.8; }
    else if (k.mode === 1) { pw = POSES.leap(1 - k.u); pm = POSES.leap(1 - k.u * 0.9); yaw = PI * smooth(0, 0.5, k.u); }
    else if (k.mode === 2) bob = Math.abs(Math.sin(ph * PI * 2)) * 0.16;
    else if (k.mode === 3) { const a = Math.sin(k.u * PI); pw = lerpPose(POSES.run(ph), POSES.leap(0.8), a * 0.8); pm = lerpPose(POSES.run(ph + 0.5), POSES.leap(0.6), a * 0.8); }
    else if (k.mode === 4) { const a = smooth(0, 0.12, k.u), fl = smooth(0.25, 0.8, k.u); pw = lerpPose(POSES.run(ph), lerpPose(POSES.leap(1), POSES.fall(t), fl * 0.45), a); pm = lerpPose(POSES.run(ph + 0.5), lerpPose(POSES.leap(0.85), POSES.fall(t + 1), fl * 0.45), a); }
    else { const l = Math.exp(-(t - T_ROOF) * 5), up = smooth(T_ROOF + 0.25, T_ROOF + 0.6, t); pw = lerpPose(lerpPose(POSES.land(l), POSES.holdHand(t, -1), 1 - l), POSES.lookUp(t), up * 0.7); pm = lerpPose(lerpPose(POSES.land(l), POSES.holdHand(t, 1), 1 - l), POSES.lookUp(t + 1), up * 0.7); }
    const jx = Math.sin(t * 41) * 0.05 * sh;
    this.wren.set({ p: [yaw > 1 ? -sep : sep, p[1] + bob, p[2] + jx], yaw: yaw + (k.mode === 0 ? -0.25 : 0) }, pw, 1, 0);
    this.milo.set({ p: [yaw > 1 ? sep : -sep, p[1] + bob * 0.9, p[2] + (k.mode >= 2 ? 0.5 : 0) - jx], yaw: yaw + (k.mode === 0 ? 0.25 : 0) }, pm, 1, 0);
    const shut = (t > T_CLOSE && t < T_BURST + 0.35) || (t > 110.82 && t < 112.6), face = shut ? 'blink' : t > T_SHUD ? 'surprise' : t < T_CLOSE ? 'open' : 'smile';
    this.wren.setFace(face); this.milo.setFace(t < 102.6 ? 'open' : face);
    this.doves.update(t); this.doves.mesh.visible = t > T_BURST;
  }
  protected shot(t: number): Shot {
    const k = kid(t), r = k.ref, sh = shud(t), F = 3000;
    let p: V3, l: V3, fov = 50, aperture = 0, focus: number | undefined;
    if (t < T_BURST) {
      const u = (t - T0) / (T_BURST - T0), a = lerp(0.55, -0.35, smooth(0, 1, u)), d = lerp(4.4, 6.2, u * u);
      p = [Math.sin(a) * d, r[1] + lerp(1.9, 0.9, u), r[2] + Math.cos(a) * d]; l = [0, r[1] + lerp(1.35, 1.7, u), r[2]]; fov = lerp(38, 46, u); aperture = 0.6; focus = d;
    } else if (t < T_SIDE) {
      const u = smooth(T_BURST, T_SIDE, t), v = smooth(T_BURST + 0.5, T_SIDE, t);
      p = [lerp(46, 15, u), TOP + lerp(20, 3.6, u), lerp(52, r[2] + 7, v)];
      l = [lerp(k.p[0], -6, v), lerp(Math.max(k.p[1], 20), TOP + 5, v), lerp(k.p[2], r[2] - 4, v)]; fov = lerp(58, 50, u);
    } else if (t < T_FACE) {
      const u = (t - T_SIDE) / (T_FACE - T_SIDE), e = smooth(0, 1, u);
      p = [lerp(15, 11, e), TOP + lerp(3.6, 2.4, e), r[2] + lerp(7, -2.5, e)]; l = [-6, TOP + lerp(5, 8.5, smooth(0.25, 0.7, u)) - smooth(0.85, 1, u) * 2, r[2] - 4 - e * 3]; fov = 50;
    } else if (t < T_BACK) {
      const u = (t - T_FACE) / (T_BACK - T_FACE);
      p = [lerp(2.8, -2.4, smooth(0, 1, u)), TOP + lerp(2.9, 2.3, u), r[2] - lerp(6.4, 4.6, u)]; l = [0, TOP + 2.45, r[2]]; fov = 40; aperture = 0.9; focus = Math.hypot(p[0], p[2] - r[2]);
    } else {
      const u = (t - T_BACK) / (T_END - T_BACK), e = smooth(0, 1, u), land = smooth(T_ROOF - 0.5, T_END, t);
      p = [lerp(6, 1.5, e), r[1] + lerp(5.5, 2.2, e) + land * 2.5, r[2] + lerp(10, 7.5, e) + land * 12];
      l = [0, r[1] + lerp(2.5, 7, smooth(0.35, 0.9, u)) + land * 3, r[2] - 14]; fov = lerp(56, 62, e);
    }
    p = [p[0] + Math.sin(t * 47) * 0.12 * sh, p[1] + Math.sin(t * 59 + 2) * 0.16 * sh, p[2]];
    return { p, l, fov, shadowAt: [0, TOP, r[2] - 10], shadowExt: 120, aperture, focus, far: F };
  }
}
