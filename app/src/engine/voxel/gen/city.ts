// City district generator (pure): a road grid (asphalt + lane dashes, sidewalks, lantern posts, street trees), lots
// subdivided into buildings — townhouses (gable roofs, bays, balconies, flower boxes, chimneys), shop houses
// (awnings, big windows), apartment blocks (roof gardens, water tanks) and glass towers near the centre — every one
// with real facade relief (piers, cornices, recessed windows, sills). Returns building footprints, roof cells (for
// block flights), lantern positions and light sources.
import { Grid } from '../core/grid';
import { B } from '../core/blocks';
import { rng, type Rng, type V3 } from '../core/math';
import type { LightSrc } from '../core/light';
import { tree } from './trees';
import { house as mcHouse, roundTower, stall } from './buildings';
import { PALETTES, pick } from './palette';

export interface CityOpts {
  rect: [number, number, number, number];
  /** street level: the top of the road surface is at y = ground */
  ground: number;
  seed?: number;
  lot?: number; road?: number;
  /** skip a cell from buildings + roads (plazas, rivers) */
  skip?: (x: number, z: number) => boolean;
  /** leave lots whose centre passes this empty (parks, plazas) */
  park?: (x: number, z: number) => boolean;
  /** floors range by lot centre (taller toward the centre) */
  floors?: (x: number, z: number) => [number, number];
  litChance?: number;
  /** timed street lights: ignite time per lantern position (null = always lit) */
  ignite?: (x: number, z: number) => number | null;
  /** MC-builder style ('medieval' | 'cherry' | 'nordic' | 'desert' | 'castle'): path streets + palette houses. Default: modern. */
  style?: string;
}
export interface Building { x0: number; z0: number; x1: number; z1: number; y0: number; y1: number; kind: 'townhouse' | 'shop' | 'apartment' | 'tower' }
export interface CityOut { buildings: Building[]; lanterns: V3[]; lights: LightSrc[]; roads: [number, number, number, number][]; parks: [number, number, number, number][]; trees: V3[] }

const WALLS = [
  { wall: 'bricks', trim: 'stone_bricks', corner: 'stone_bricks', roof: 'clay_tile_roof' },
  { wall: 'white_terracotta', trim: 'spruce_planks', corner: 'spruce_log', roof: 'slate_roof' },
  { wall: 'calcite', trim: 'smooth_stone', corner: 'polished_andesite', roof: 'clay_tile_roof' },
  { wall: 'oak_planks', trim: 'dark_oak_planks', corner: 'dark_oak_log', roof: 'slate_roof' },
  { wall: 'yellow_terracotta', trim: 'smooth_stone', corner: 'stone_bricks', roof: 'clay_tile_roof' },
  { wall: 'light_blue_terracotta', trim: 'white_concrete', corner: 'white_concrete', roof: 'slate_roof' },
  { wall: 'pink_terracotta', trim: 'calcite', corner: 'calcite', roof: 'clay_tile_roof' },
  { wall: 'mud_bricks', trim: 'spruce_planks', corner: 'spruce_log', roof: 'clay_tile_roof' },
  { wall: 'deepslate_bricks', trim: 'polished_andesite', corner: 'deepslate_tiles', roof: 'slate_roof' },
  { wall: 'cherry_planks', trim: 'stripped_none', corner: 'cherry_log', roof: 'slate_roof' },
];
const LIT = ['window_warm', 'window_warm', 'window_warm2', 'window_pink', 'window_cool'];
const bid = (n: string, fb = 'stone_bricks') => B[n] ?? B[fb]!;

export function buildCity(g: Grid, o: CityOpts): CityOut {
  const r = rng(o.seed ?? 11), [X0, Z0, X1, Z1] = o.rect, G = o.ground, lot = o.lot ?? 26, rw = o.road ?? 7, P = lot + rw;
  const out: CityOut = { buildings: [], lanterns: [], lights: [], roads: [], parks: [], trees: [] };
  const sk = (x: number, z: number) => !!o.skip?.(x, z);
  // ---- roads + sidewalks
  const isRoad = (v: number, v0: number) => (((v - v0) % P) + P) % P < rw;
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    if (sk(x, z)) continue;
    const rx = isRoad(x, X0), rz = isRoad(z, Z0);
    if (!rx && !rz) continue;
    const lx = (((x - X0) % P) + P) % P, lz = (((z - Z0) % P) + P) % P;
    const edge = (rx && (lx === 0 || lx === rw - 1)) || (rz && (lz === 0 || lz === rw - 1));
    const kerbX = rx && !rz && (lx === 0 || lx === rw - 1), kerbZ = rz && !rx && (lz === 0 || lz === rw - 1);
    const PS = o.style ? PALETTES[o.style] : null;
    let id = PS ? pick(PS, 'path', x, G, z, 7) : B.asphalt!;
    if (kerbX || kerbZ || (edge && rx && rz && (lx === 0 || lx === rw - 1) && (lz === 0 || lz === rw - 1))) id = PS ? pick(PS, 'base', x, G, z, 9) : B.sidewalk!;
    else if (!PS && rx && !rz && lx === (rw >> 1) && ((z >> 1) & 1)) id = B.asphalt_line!;
    else if (!PS && rz && !rx && lz === (rw >> 1) && ((x >> 1) & 1)) id = B.asphalt_line!;
    g.set(x, G, z, id); g.set(x, G - 1, z, B.stone!); g.set(x, G - 2, z, B.stone!);
    // lantern posts on kerbs every 10 blocks
    if ((kerbX && z % 10 === 0) || (kerbZ && x % 10 === 0)) {
      const post = PS ? B.spruce_fence! : B.dark_iron_fence!; g.set(x, G + 1, z, PS ? B.cobble_wall! : post); g.set(x, G + 2, z, post); g.set(x, G + 3, z, post); g.set(x, G + 4, z, B.lantern!);
      out.lanterns.push([x, G + 4, z]);
      const it = o.ignite?.(x, z); out.lights.push(it === null || it === undefined ? { x, y: G + 4, z, level: 15 } : { x, y: G + 4, z, level: 15, t0: it });
    }
  }
  // ---- lots
  for (let lx0 = X0 + rw; lx0 + lot - 1 <= X1; lx0 += P) for (let lz0 = Z0 + rw; lz0 + lot - 1 <= Z1; lz0 += P) {
    const lx1 = lx0 + lot - 1, lz1 = lz0 + lot - 1, cx = (lx0 + lx1) / 2, cz = (lz0 + lz1) / 2;
    if (sk(cx, cz) || sk(lx0, lz0) || sk(lx1, lz1) || sk(lx0, lz1) || sk(lx1, lz0)) continue;
    // ground slab of the lot (sidewalk ring + base)
    const PSL = o.style ? PALETTES[o.style] : null;
    for (let x = lx0; x <= lx1; x++) for (let z = lz0; z <= lz1; z++) { g.set(x, G, z, PSL ? (x === lx0 || x === lx1 || z === lz0 || z === lz1 ? pick(PSL, 'base', x, G, z, 9) : B.grass!) : B.sidewalk!); g.set(x, G - 1, z, B.stone!); g.set(x, G - 2, z, B.stone!); }
    if (o.park?.(cx, cz)) { park(g, lx0 + 1, lz0 + 1, lx1 - 1, lz1 - 1, G, r, out); continue; }
    const [f0, f1] = o.floors?.(cx, cz) ?? [2, 5];
    // split into 1-4 buildings
    const parts: [number, number, number, number][] = [];
    const split = r();
    if (split < 0.3) parts.push([lx0 + 1, lz0 + 1, lx1 - 1, lz1 - 1]);
    else if (split < 0.6) { const m = lx0 + Math.floor(lot * (0.4 + r() * 0.2)); parts.push([lx0 + 1, lz0 + 1, m - 1, lz1 - 1], [m + 1, lz0 + 1, lx1 - 1, lz1 - 1]); }
    else { const mx = lx0 + Math.floor(lot * (0.4 + r() * 0.2)), mz = lz0 + Math.floor(lot * (0.4 + r() * 0.2)); parts.push([lx0 + 1, lz0 + 1, mx - 1, mz - 1], [mx + 1, lz0 + 1, lx1 - 1, mz - 1], [lx0 + 1, mz + 1, mx - 1, lz1 - 1], [mx + 1, mz + 1, lx1 - 1, lz1 - 1]); }
    for (const [a, b, c, d] of parts) {
      const floors = Math.round(f0 + r() * (f1 - f0));
      const kind: Building['kind'] = floors >= 14 ? 'tower' : floors >= 7 ? 'apartment' : r() < 0.35 ? 'shop' : 'townhouse';
      let top: number;
      if (o.style) {
        const fl = Math.max(2, Math.min(5, Math.round(floors * 0.45 + 1)));
        if (c - a >= 9 && d - b >= 9 && r() < 0.12) top = roundTower(g, (a + c) / 2 + 0.5, (b + d) / 2 + 0.5, G + 1, Math.min(c - a, d - b) / 2 - 0.5, 10 + fl * 3, { style: 'castle', seed: a * 7 + b });
        else { top = mcHouse(g, { x0: a + 1, z0: b + 1, x1: c - 1, z1: d - 1, y0: G, floors: fl, style: r() < 0.25 ? (o.style === 'medieval' ? 'cherry' : 'medieval') : o.style, seed: a * 31 + b * 7, lit: o.litChance ?? 0.4 });
          if (kind === 'shop' && r() < 0.6) stall(g, Math.round((a + c) / 2), b - 1, G + 1, 3, r, ['red', 'blue', 'yellow', 'green', 'pink'][Math.floor(r() * 5)]!); }
      } else top = kind === 'tower' ? glassTower(g, a, b, c, d, G + 1, floors, r) : house(g, a, b, c, d, G + 1, floors, kind, r, o.litChance ?? 0.38);
      out.buildings.push({ x0: a, z0: b, x1: c, z1: d, y0: G + 1, y1: top, kind });
    }
  }
  return out;
}

function park(g: Grid, x0: number, z0: number, x1: number, z1: number, G: number, r: Rng, out: CityOut) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const edge = x === x0 || z === z0 || x === x1 || z === z1, path = Math.abs(x - (x0 + x1) / 2) < 1.2 || Math.abs(z - (z0 + z1) / 2) < 1.2;
    g.set(x, G, z, edge ? B.stone_bricks! : path ? B.path! : B.grass!);
    if (edge) { if ((x + z) % 2 === 0) g.set(x, G + 1, z, B.oak_fence!); continue; }
    if (!path) { const v = r(); if (v < 0.5) g.set(x, G + 1, z, B.short_grass!); else if (v < 0.75) g.set(x, G + 1, z, [B.poppy!, B.dandelion!, B.tulip_pink!, B.allium!, B.oxeye_daisy!, B.cornflower!][Math.floor(r() * 6)]!); else if (v < 0.85) g.set(x, G + 1, z, B.pink_petals!); }
  }
  for (let k = 0; k < 4; k++) { const tx = x0 + 3 + Math.floor(r() * (x1 - x0 - 6)), tz = z0 + 3 + Math.floor(r() * (z1 - z0 - 6)); if (Math.abs(tx - (x0 + x1) / 2) < 3 || Math.abs(tz - (z0 + z1) / 2) < 3) continue; tree(g, r() < 0.6 ? 'cherry' : 'oak', tx, G + 1, tz, { size: 1 + r() * 0.4, seed: tx * 7 + tz }); out.trees.push([tx, G + 1, tz]); }
  out.parks.push([x0, z0, x1, z1]);
}

/** Pitched / flat-roof house with bays, cornices, sills, balconies; returns the roof top y. */
function house(g: Grid, x0: number, z0: number, x1: number, z1: number, y0: number, floors: number, kind: Building['kind'], r: Rng, lit: number): number {
  const S = WALLS[Math.floor(r() * WALLS.length)]!, wall = bid(S.wall), trim = bid(S.trim), corner = bid(S.corner);
  const fh = 4, h = floors * fh, top = y0 + h - 1;
  const w = x1 - x0, d = z1 - z0;
  const winLit = () => (r() < lit ? bid(LIT[Math.floor(r() * LIT.length)]!) : B.window_dark!);
  for (let y = y0; y <= top; y++) {
    const ly = (y - y0) % fh, floor = Math.floor((y - y0) / fh);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const onX = x === x0 || x === x1, onZ = z === z0 || z === z1;
      if (!onX && !onZ) { if (ly === 0 && floor > 0) g.set(x, y, z, B.spruce_planks!); continue; }
      const cornerCell = onX && onZ;
      const along = onZ ? x - x0 : z - z0, len = onZ ? w : d;
      let id = cornerCell ? corner : ly === 0 && floor > 0 ? trim : wall;
      const bay = along > 0 && along < len && along % 3 !== 0;
      if (!cornerCell && bay && (ly === 1 || ly === 2)) {
        if (kind === 'shop' && floor === 0) id = r() < 0.7 ? B.glass_pane! : winLit();
        else id = winLit();
      }
      if (floor === 0 && !cornerCell && along === Math.floor(len / 2) && ly < 3) id = ly === 2 ? trim : 0; // door
      g.set(x, y, z, id);
    }
    // per-floor details on the street faces: sills + flower boxes / awnings / balconies
    if (ly === 0 && floor > 0) {
      for (let x = x0 - 1; x <= x1 + 1; x++) { g.put(x, y, z0 - 1, bid(`${S.trim}_slab`, 'smooth_stone_slab'), 1); g.put(x, y, z1 + 1, bid(`${S.trim}_slab`, 'smooth_stone_slab'), 1); }
      for (let z = z0; z <= z1; z++) { g.put(x0 - 1, y, z, bid(`${S.trim}_slab`, 'smooth_stone_slab'), 1); g.put(x1 + 1, y, z, bid(`${S.trim}_slab`, 'smooth_stone_slab'), 1); }
    }
    if (ly === 1 && floor > 0 && r() < 0.5) for (let x = x0 + 1; x < x1; x++) if ((x - x0) % 3 !== 0 && r() < 0.6) { g.put(x, y - 1, z0 - 1, B.oak_leaves!); if (r() < 0.6) g.put(x, y, z0 - 1, [B.poppy!, B.dandelion!, B.tulip_pink!, B.cornflower!][Math.floor(r() * 4)]!); }
    if (ly === 0 && floor === 1 && kind === 'shop') { const wc = bid(['red_wool', 'green_wool', 'light_blue_wool', 'yellow_wool', 'pink_wool'][Math.floor(r() * 5)]!); for (let x = x0; x <= x1; x++) { g.set(x, y, z0 - 1, (x & 1) ? wc : B.white_wool!); g.set(x, y - 1, z0 - 2, (x & 1) ? wc : B.white_wool!); } }
    if (ly === 0 && floor > 1 && r() < 0.25) { const bx = x0 + 2 + Math.floor(r() * Math.max(1, w - 5)); for (let x = bx; x < bx + 3 && x < x1; x++) { g.set(x, y, z1 + 1, bid(`${S.trim}_slab`, 'smooth_stone_slab')); g.set(x, y + 1, z1 + 2, B.dark_iron_fence!); g.set(x, y, z1 + 2, bid(`${S.trim}_slab`, 'smooth_stone_slab')); } }
  }
  // cornice
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) if (x === x0 - 1 || x === x1 + 1 || z === z0 - 1 || z === z1 + 1) g.set(x, top + 1, z, trim);
  if (kind === 'apartment' || w > 12 && d > 12) {
    // flat roof: parapet, roof garden or tanks
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const e = x === x0 || x === x1 || z === z0 || z === z1;
      g.set(x, top + 1, z, e ? trim : B.smooth_stone!);
      if (e) g.set(x, top + 2, z, bid(`${S.corner}_wall`, 'stone_bricks_wall'));
    }
    if (r() < 0.5) { for (let x = x0 + 2; x <= x1 - 2; x++) for (let z = z0 + 2; z <= z1 - 2; z++) { g.set(x, top + 1, z, B.grass!); const v = r(); if (v < 0.4) g.set(x, top + 2, z, B.short_grass!); else if (v < 0.55) g.set(x, top + 2, z, [B.poppy!, B.tulip_pink!, B.dandelion!][Math.floor(r() * 3)]!); } if (w > 6) tree(g, 'azalea', Math.round((x0 + x1) / 2), top + 2, Math.round((z0 + z1) / 2), { seed: x0 * 3 + z0 }); }
    else { const tx = x0 + 2, tz = z0 + 2; for (let y = top + 2; y <= top + 5; y++) for (let x = tx; x <= tx + 2; x++) for (let z = tz; z <= tz + 2; z++) if (y === top + 2 ? (x !== tx + 1 || z !== tz + 1) && (x === tx || x === tx + 2) && (z === tz || z === tz + 2) : y > top + 2) g.set(x, y, z, y === top + 2 ? B.dark_iron_fence! : B.spruce_planks!); }
    return top + 2;
  }
  // gable roof along the longer axis with stairs, ridge slab, chimney
  const roof = bid(`${S.roof}_stairs`, 'clay_tile_roof_stairs'), alongX = w >= d;
  const span = alongX ? d : w, half = Math.ceil((span + 2) / 2);
  for (let k = 0; k <= half; k++) {
    const y = top + 2 + k;
    if (alongX) for (let x = x0 - 1; x <= x1 + 1; x++) { const za = z0 - 1 + k, zb = z1 + 1 - k; if (za < zb) { g.set(x, y, za, roof, 2); g.set(x, y, zb, roof, 3); for (let z = za + 1; z < zb; z++) if (x === x0 - 1 || x === x1 + 1) g.set(x, y, z, wall); } else if (za === zb) g.set(x, y, za, bid(`${S.roof}_slab`, 'clay_tile_roof_slab')); }
    else for (let z = z0 - 1; z <= z1 + 1; z++) { const xa = x0 - 1 + k, xb = x1 + 1 - k; if (xa < xb) { g.set(xa, y, z, roof, 0); g.set(xb, y, z, roof, 1); for (let x = xa + 1; x < xb; x++) if (z === z0 - 1 || z === z1 + 1) g.set(x, y, z, wall); } else if (xa === xb) g.set(xa, y, z, bid(`${S.roof}_slab`, 'clay_tile_roof_slab')); }
  }
  if (r() < 0.7) { const cx = x0 + 2 + Math.floor(r() * Math.max(1, w - 4)), cz = z0 + 2; for (let y = top + 2; y <= top + half + 2; y++) g.set(cx, y, cz, B.bricks!); }
  return top + 2 + half;
}

function glassTower(g: Grid, x0: number, z0: number, x1: number, z1: number, y0: number, floors: number, r: Rng): number {
  const fh = 4, top = y0 + floors * fh - 1, glass = bid(['light_blue_glass', 'cyan_glass', 'blue_glass', 'light_gray_glass'][Math.floor(r() * 4)]!), band = bid(['white_concrete', 'light_gray_concrete', 'polished_andesite', 'calcite'][Math.floor(r() * 4)]!);
  for (let y = y0; y <= top; y++) {
    const ly = (y - y0) % fh;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const onX = x === x0 || x === x1, onZ = z === z0 || z === z1;
      if (!onX && !onZ) { if (ly === 0) g.set(x, y, z, B.smooth_stone!); continue; }
      const c = onX && onZ, along = onZ ? x - x0 : z - z0;
      g.set(x, y, z, c || ly === 0 ? band : along % 4 === 0 ? band : r() < 0.18 ? bid(LIT[Math.floor(r() * LIT.length)]!) : glass);
    }
  }
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) g.set(x, top + 1, z, x === x0 || x === x1 || z === z0 || z === z1 ? band : B.smooth_stone!);
  const mx = Math.round((x0 + x1) / 2), mz = Math.round((z0 + z1) / 2);
  for (let y = top + 2; y <= top + 8; y++) g.set(mx, y, mz, B.dark_iron_fence!); g.set(mx, top + 9, mz, B.red_concrete!);
  return top + 9;
}
