// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Night city around the clock tower: street grid with lamp posts, townhouses (timber frames, gable roofs, lit windows,
// window boxes), towers (window bands, copper crowns, red beacons), domed halls, shop rows with striped awnings,
// cherry gardens; the arched sky-viaduct from the dial to the grand plaza, and the plaza + stepped terraces that
// carry the lyric monument. Writes into the static world grid; returns lights + lantern props.
import { BID, hash3 } from '../lib/blocks';
import { Grid, type LightSrc } from '../lib/voxel';
import type { LanternDef } from '../lib/props';
import { VIADUCT as V, PLAZA as P } from './layout';

const B = BID;
const H = (a: number, b: number, c = 0) => hash3(a * 7 + c * 13, b * 11 - c * 5, c * 29 + 101);

export interface CityOut { lights: LightSrc[]; lanterns: LanternDef[]; trees: [number, number, number][]; heightAt: (x: number, z: number) => number }

const EXTENT = { x0: -170, x1: 170, z0: -130, z1: 260 };
const STREET = 26, SW = 5;

/** Extra empty lots (set pieces placed by sections): [x0, z0, x1, z1]. */
export const EXTRA_LOTS: [number, number, number, number][] = [[-48, 92, -20, 138], [-78, 176, -24, 230]];
function excluded(x0: number, z0: number, x1: number, z1: number) {
  const hit = (ax: number, az: number, bx: number, bz: number) => x0 <= bx && x1 >= ax && z0 <= bz && z1 >= az;
  return hit(-21, -21, 21, 21) || hit(-9, 16, 9, 41) || hit(P.x0 - 2, P.z0 - 3, P.x1 + 2, P.z1 + 2) || EXTRA_LOTS.some((l) => hit(l[0], l[1], l[2], l[3]));
}

export function tree(W: Grid, x: number, y: number, z: number, s: number, leaf = B.cherry_leaves!, log = B.cherry_log!) {
  const h = 4 + Math.floor(H(x, z, 3) * 3);
  for (let i = 0; i < h; i++) W.set(x, y + i, z, log);
  const r = 2.6 + H(x, z, 4) * 1.6;
  for (let dx = -4; dx <= 4; dx++) for (let dy = -2; dy <= 3; dy++) for (let dz = -4; dz <= 4; dz++) {
    const d = Math.hypot(dx, dy * 1.4, dz) + H(x + dx, z + dz, dy + 9) * 0.9;
    if (d < r && W.get(x + dx, y + h + dy - 1, z + dz) === 0) W.set(x + dx, y + h + dy - 1, z + dz, leaf);
  }
  void s;
}

export function townhouse(W: Grid, x0: number, z0: number, w: number, d: number, floors: number, seed: number, lights: LightSrc[]) {
  const wallP = [B.bricks!, B.terracotta_white!, B.quartz_bricks!, B.birch_planks!, B.terracotta_orange!, B.white_concrete!, B.bricks!];
  const roofP = [B.deepslate_tiles!, B.terracotta_red!, B.spruce_planks!, B.deepslate_tiles!, B.dark_oak_planks!, B.oxidized_cut_copper!];
  const wall = wallP[Math.floor(H(seed, 1) * wallP.length)]!, roof = roofP[Math.floor(H(seed, 2) * roofP.length)]!;
  const frame = H(seed, 3) < 0.5 ? B.dark_oak_log! : B.spruce_log!;
  const hgt = floors * 4 + 1, x1 = x0 + w - 1, z1 = z0 + d - 1;
  for (let y = 1; y <= hgt; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (x !== x0 && x !== x1 && z !== z0 && z !== z1) continue;
    const corner = (x === x0 || x === x1) && (z === z0 || z === z1);
    const band = (y - 1) % 4 === 0;
    let id = corner || band ? frame : wall;
    const u = x === x0 || x === x1 ? z - z0 : x - x0, span = x === x0 || x === x1 ? d : w;
    const fy = (y - 1) % 4;
    if (!corner && !band && (fy === 2 || fy === 3) && u % 3 === 1 && u > 0 && u < span - 1) {
      const r = H(x * 3 + z, y, seed);
      id = r < 0.38 ? B.window_warm! : r < 0.55 ? B.window_warm2! : r < 0.62 ? B.window_pink! : r < 0.68 ? B.window_cool! : B.window_dark!;
    }
    if (y <= 4 && !corner && u === Math.floor(span / 2) && (fy === 1 || fy === 2) && (z === z0 || x === x0)) id = B.dark_oak_planks!;
    W.set(x, y, z, id);
  }
  // window boxes with flowers (red wool / moss) under some lit windows
  // gable roof along the longer axis
  const alongX = w >= d, span = alongX ? d : w;
  for (let k = 0; k <= Math.ceil(span / 2); k++) {
    const y = hgt + 1 + k;
    for (let a = alongX ? x0 - 1 : z0 - 1; a <= (alongX ? x1 + 1 : z1 + 1); a++) {
      const lo = (alongX ? z0 : x0) - 1 + k, hi = (alongX ? z1 : x1) + 1 - k;
      if (lo > hi) continue;
      for (const b of lo === hi ? [lo] : [lo, hi]) alongX ? W.set(a, y, b, roof) : W.set(b, y, a, roof);
      // gable end walls
      if (a === (alongX ? x0 : z0) || a === (alongX ? x1 : z1)) for (let b = lo + 1; b < hi; b++) alongX ? W.set(a, y, b, wall) : W.set(b, y, a, wall);
    }
  }
  if (H(seed, 5) < 0.6) { const cx = x0 + 1 + Math.floor(H(seed, 6) * (w - 2)), cz = z0 + 1; for (let y = hgt + 1; y <= hgt + 3 + span / 2; y++) W.set(cx, y, cz, B.bricks!); }
  if (H(seed, 7) < 0.35) lights.push({ x: x0 - 1, y: 3, z: z0 + Math.floor(d / 2), level: 12 });
}

function tower(W: Grid, x0: number, z0: number, w: number, d: number, hgt: number, seed: number, lights: LightSrc[]) {
  const wallP = [B.stone_bricks!, B.quartz!, B.deepslate_bricks!, B.white_concrete!, B.polished_andesite!, B.terracotta_white!];
  const wall = wallP[Math.floor(H(seed, 1) * wallP.length)]!;
  const trim = wall === B.quartz ? B.gold_block! : wall === B.deepslate_bricks ? B.polished_andesite! : B.quartz_pillar!;
  const x1 = x0 + w - 1, z1 = z0 + d - 1;
  const winType = H(seed, 2);
  for (let y = 1; y <= hgt; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (x !== x0 && x !== x1 && z !== z0 && z !== z1) continue;
    const corner = (x === x0 || x === x1) && (z === z0 || z === z1);
    const u = x === x0 || x === x1 ? z - z0 : x - x0, span = x === x0 || x === x1 ? d : w;
    let id = corner ? trim : wall;
    const fy = y % 4;
    if (!corner && y > 3 && fy !== 0 && u > 0 && u < span - 1 && (winType < 0.5 ? u % 2 === 1 : (u % 4 !== 0))) {
      const r = H(x + z * 5, Math.floor(y / 4), seed);
      id = r < 0.42 ? B.window_warm! : r < 0.55 ? B.window_cool! : r < 0.6 ? B.window_pink! : B.window_dark!;
    }
    if (fy === 0 && y > 3 && !corner) id = wall === B.quartz ? B.quartz_pillar! : B.smooth_stone!;
    W.set(x, y, z, id);
  }
  W.box(x0, hgt + 1, z0, x1, hgt + 1, z1, trim);
  const crown = H(seed, 4);
  if (crown < 0.45) { // copper pyramid crown
    for (let k = 0; k < Math.min(w, d) / 2 + 1; k++) for (let x = x0 + k; x <= x1 - k; x++) for (let z = z0 + k; z <= z1 - k; z++) if (x === x0 + k || x === x1 - k || z === z0 + k || z === z1 - k) W.set(x, hgt + 2 + k, z, k % 3 === 2 ? B.gold_block! : B.oxidized_cut_copper!);
  } else if (crown < 0.75) { // antenna + red beacon
    const cx = Math.floor((x0 + x1) / 2), cz = Math.floor((z0 + z1) / 2);
    for (let y = hgt + 2; y < hgt + 9; y++) W.set(cx, y, cz, B.dark_iron!);
    W.set(cx, hgt + 9, cz, B.red_light!);
  } else { // roof garden with a little cherry tree + lamp
    const cx = Math.floor((x0 + x1) / 2), cz = Math.floor((z0 + z1) / 2);
    W.box(x0 + 1, hgt + 1, z0 + 1, x1 - 1, hgt + 1, z1 - 1, B.grass!);
    tree(W, cx, hgt + 2, cz, 1);
    lights.push({ x: x0 + 1, y: hgt + 2, z: z0 + 1, level: 12 });
    W.set(x0 + 1, hgt + 2, z0 + 1, B.lamp_warm!);
  }
}

function dome(W: Grid, x0: number, z0: number, w: number, hgt: number, seed: number) {
  const x1 = x0 + w - 1, z1 = z0 + w - 1, c = (w - 1) / 2;
  for (let y = 1; y <= hgt; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (x !== x0 && x !== x1 && z !== z0 && z !== z1) continue;
    const u = x === x0 || x === x1 ? z - z0 : x - x0;
    let id = u % 4 === 0 ? B.quartz_pillar! : B.quartz_bricks!;
    if (u % 4 !== 0 && y > 3 && y < hgt - 2 && (u % 4 === 1 || u % 4 === 2) && y % 6 < 4) id = H(x, y, seed) < 0.7 ? B.window_warm! : B.window_cool!;
    W.set(x, y, z, id);
  }
  W.box(x0, hgt + 1, z0, x1, hgt + 1, z1, B.chiseled_stone!);
  const R = c + 0.5;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = 0; y <= R; y++) {
    const r = Math.hypot(x - x0 - c, y, z - z0 - c);
    if (r <= R && r > R - 1.3) W.set(x, hgt + 2 + y, z, y > R - 2 ? B.gold_block! : B.oxidized_copper!);
  }
}

export function shops(W: Grid, x0: number, z0: number, w: number, d: number, seed: number, lights: LightSrc[]) {
  const wall = [B.terracotta_yellow!, B.bricks!, B.cherry_planks!, B.terracotta_white!][Math.floor(H(seed, 1) * 4)]!;
  const x1 = x0 + w - 1, z1 = z0 + d - 1;
  for (let y = 1; y <= 8; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (x !== x0 && x !== x1 && z !== z0 && z !== z1) continue;
    let id = wall;
    if (y >= 2 && y <= 3 && (x + z) % 4 !== 0) id = B.window_warm!;
    if (y === 4) id = B.dark_oak_planks!;
    if (y >= 6 && y <= 7 && (x + z) % 3 === 1) id = H(x, z, seed) < 0.5 ? B.window_warm2! : B.window_dark!;
    W.set(x, y, z, id);
  }
  W.box(x0, 9, z0, x1, 9, z1, B.deepslate_tiles!);
  // striped awnings on the -z side
  for (let x = x0; x <= x1; x++) W.set(x, 4, z0 - 1, x % 2 ? B.red_wool! : B.white_wool!);
  lights.push({ x: x0 + 1, y: 2, z: z0 - 1, level: 13 });
}

export function buildCity(W: Grid): CityOut {
  const lights: LightSrc[] = [], lanterns: LanternDef[] = [], trees: [number, number, number][] = [];
  const E = EXTENT;
  // ground: streets on the grid, sidewalks, cobble plazas; grass in gardens
  for (let x = E.x0; x <= E.x1; x++) for (let z = E.z0; z <= E.z1; z++) {
    const sx = ((x % STREET) + STREET) % STREET, sz = ((z % STREET) + STREET) % STREET;
    const street = sx < SW || sz < SW;
    let id = street ? ((sx === 2 || sz === 2) && (x + z) % 4 < 2 ? B.smooth_stone! : B.path!) : (sx === SW || sz === SW || sx === STREET - 1 || sz === STREET - 1) ? B.polished_andesite! : B.cobble!;
    if (!street && H(Math.floor(x / STREET), Math.floor(z / STREET), 9) < 0.12) id = B.grass!;
    W.set(x, 0, z, id);
    // lamp posts along streets
    if (!street && (sx === SW || sz === SW) && (x + z) % 10 === 0 && !excluded(x, z, x, z)) {
      W.set(x, 1, z, B.dark_iron!); W.set(x, 2, z, B.dark_iron!); W.set(x, 3, z, B.dark_iron!); W.set(x, 4, z, B.lamp_warm!);
      lights.push({ x, y: 4, z, level: 12 });
    }
  }
  // lots
  for (let bx = Math.floor(E.x0 / STREET); bx < Math.ceil(E.x1 / STREET); bx++) for (let bz = Math.floor(E.z0 / STREET); bz < Math.ceil(E.z1 / STREET); bz++) {
    const X0 = bx * STREET + SW + 1, Z0 = bz * STREET + SW + 1, X1 = X0 + STREET - SW - 3, Z1 = Z0 + STREET - SW - 3;
    if (X0 < E.x0 || X1 > E.x1 || Z0 < E.z0 || Z1 > E.z1) continue;
    const seed = bx * 131 + bz * 977;
    const dist = Math.hypot((X0 + X1) / 2, (Z0 + Z1) / 2 - 40);
    const nearDeck = Math.abs((X0 + X1) / 2) < 34 && (Z0 + Z1) / 2 < 48 && (Z0 + Z1) / 2 > 0;
    const kind = H(bx, bz, 1);
    if (H(bx, bz, 9) < 0.12) { // garden
      for (let k = 0; k < 4; k++) { const tx = X0 + 3 + Math.floor(H(seed, k, 2) * (X1 - X0 - 6)), tz = Z0 + 3 + Math.floor(H(seed, k, 3) * (Z1 - Z0 - 6)); if (!excluded(tx - 4, tz - 4, tx + 4, tz + 4)) { tree(W, tx, 1, tz, 1); trees.push([tx, 1, tz]); } }
      lanterns.push({ x: (X0 + X1) >> 1, y: 1, z: (Z0 + Z1) >> 1, t: -1 }); lights.push({ x: (X0 + X1) >> 1, y: 1, z: (Z0 + Z1) >> 1, level: 14 });
      continue;
    }
    // split into 1, 2 or 4 lots
    const split = H(bx, bz, 2) < 0.4 ? 1 : H(bx, bz, 2) < 0.75 ? 2 : 4;
    const lots: [number, number, number, number][] = [];
    if (split === 1) lots.push([X0, Z0, X1, Z1]);
    else if (split === 2) { const m = (X0 + X1) >> 1; lots.push([X0, Z0, m - 1, Z1], [m + 1, Z0, X1, Z1]); }
    else { const mx = (X0 + X1) >> 1, mz = (Z0 + Z1) >> 1; lots.push([X0, Z0, mx - 1, mz - 1], [mx + 1, Z0, X1, mz - 1], [X0, mz + 1, mx - 1, Z1], [mx + 1, mz + 1, X1, Z1]); }
    lots.forEach(([a, b, c, d], i) => {
      if (excluded(a, b, c, d)) return;
      const s = seed + i * 17, w = c - a + 1, dd = d - b + 1;
      const tall = Math.max(0.2, 1 - dist / 260);
      let cap = nearDeck ? 30 : 200;
      const k2 = H(s, 3);
      if (split === 1 && kind < 0.25 && w >= 14) { dome(W, a + 1, b + 1, Math.min(w, dd) - 2, Math.min(cap - 12, 12 + Math.floor(H(s, 4) * 8)), s); return; }
      if (kind < 0.55 && k2 < tall * 0.9 && !nearDeck) { tower(W, a + 1, b + 1, w - 2, dd - 2, Math.min(cap, 22 + Math.floor(H(s, 5) * 50 * tall)), s, lights); return; }
      if (k2 > 0.82) { shops(W, a, b + 1, w, dd - 1, s, lights); return; }
      townhouse(W, a, b, w, dd, Math.min(Math.floor(cap / 4) - 1, 2 + Math.floor(H(s, 6) * 4)), s, lights);
    });
  }
  // ---- sky-viaduct from the dial to the plaza: deck, parapets, lantern posts, arches, piers
  const arches = [{ zc: 23, half: 3.5 }, { zc: 34.5, half: 4.5 }];
  for (let z = V.z0; z <= V.z1; z++) {
    for (let x = V.x0 - 1; x <= V.x1 + 1; x++) for (let y = 1; y <= V.y; y++) {
      const open = arches.some((A) => { const dz = Math.abs(z + 0.5 - A.zc); return dz < A.half && y < 24 + Math.sqrt(Math.max(0, A.half * A.half - dz * dz)) * 2.2; });
      if (open) continue;
      W.set(x, y, z, y === V.y ? (x === 0 ? B.polished_andesite! : B.stone_bricks!) : (H(x, y, z) < 0.12 ? B.mossy_stone_bricks! : y % 8 === 0 ? B.chiseled_stone! : B.stone_bricks!));
    }
    for (const sx of [-V.parapet, V.parapet]) { W.set(sx, V.y + 1, z, z % 6 === 2 ? B.chiseled_stone! : B.stone_bricks!); if (z % 6 === 2 && z > 18) { W.set(sx, V.y + 2, z, B.dark_oak_log!); lanterns.push({ x: sx, y: V.y + 3, z, t: -1 }); lights.push({ x: sx, y: V.y + 3, z, level: 15 }); } }
    if (z === 22 || z === 34) for (const sx of [-V.parapet, V.parapet]) { W.set(sx, V.y - 4, z, B.lamp_warm!); lights.push({ x: sx, y: V.y - 4, z, level: 13 }); }
  }
  // ---- grand plaza (top y = P.y + 1) on a hall with lit windows
  for (let x = P.x0; x <= P.x1; x++) for (let z = P.z0; z <= P.z1; z++) {
    const edge = x === P.x0 || x === P.x1 || z === P.z0 || z === P.z1;
    W.set(x, P.y, z, edge ? B.chiseled_stone! : (Math.abs(x - 0) <= 1 && z < 52 ? B.polished_andesite! : ((x + z) % 2 === 0 ? B.polished_andesite! : B.smooth_stone!)));
    if (edge) for (let y = 1; y < P.y; y++) {
      const u = z === P.z0 || z === P.z1 ? x : z;
      let id = y % 8 === 0 ? B.chiseled_stone! : B.stone_bricks!;
      if (y % 8 >= 3 && y % 8 <= 6 && ((u % 5) + 5) % 5 >= 2 && ((u % 5) + 5) % 5 <= 3) id = H(u, y, 77) < 0.6 ? B.window_warm! : B.window_dark!;
      W.set(x, y, z, id);
    }
  }
  // plaza parapet with lanterns, planters with cherry trees
  for (let x = P.x0; x <= P.x1; x++) for (const z of [P.z0, P.z1]) if (!(z === P.z0 && Math.abs(x) <= 3)) { W.set(x, P.y + 1, z, B.stone_bricks!); if (x % 7 === 0) { W.set(x, P.y + 2, z, B.dark_oak_log!); lanterns.push({ x, y: P.y + 3, z, t: -1 }); lights.push({ x, y: P.y + 3, z, level: 15 }); } }
  for (let z = P.z0; z <= P.z1; z++) for (const x of [P.x0, P.x1]) { W.set(x, P.y + 1, z, B.stone_bricks!); if (z % 7 === 0) { W.set(x, P.y + 2, z, B.dark_oak_log!); lanterns.push({ x, y: P.y + 3, z, t: -1 }); lights.push({ x, y: P.y + 3, z, level: 15 }); } }
  for (const [tx, tz] of [[-24, 46], [44, 46], [-22, 76], [46, 76], [-12, 49], [40, 49]] as const) { W.box(tx - 1, P.y + 1, tz - 1, tx + 1, P.y + 1, tz + 1, B.mossy_stone_bricks!); tree(W, tx, P.y + 2, tz, 1); trees.push([tx, P.y + 2, tz]); }
  const heightAt = (x: number, z: number) => { for (let y = 140; y >= 0; y--) if (W.get(x, y, z)) return y; return -1; };
  return { lights, lanterns, trees, heightAt };
}
