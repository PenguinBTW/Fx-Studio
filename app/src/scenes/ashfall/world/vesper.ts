// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Vesper: the hill city of the film (pure grid generation, deterministic). One Grid for the whole city so every act
// shares the same geography: forum + mosaic (0, 10), temple to the north, stoas east / west, the aqueduct across the
// south edge of the forum (z = 70), the cardo running south down to the harbour, the amphitheatre to the east, Milo's
// workshop tower to the west, tile-roofed houses everywhere else, and the volcano far to the north (coarse grid).
import { wordCells } from '../../../engine/voxel/core/font';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { clamp, fbm2, hash2, hash3, rng, smooth, type V3 } from '../../../engine/voxel/core/math';

export const FORUM_Y = 12;               // top block of the forum pavement (characters stand at FORUM_Y + 1)
export const MOSAIC: V3 = [0, FORUM_Y, 10];
export const MOSAIC_R = 11;
export const AQ_Z = 70, AQ_TOP = 41;
export const TEMPLE = { x0: -19, x1: 19, z0: -82, z1: -36, podium: 6, colH: 15 };
export const ARENA = { cx: 150, cz: -6, rx: 46, rz: 38 };
export const WORKSHOP = { x0: -84, z0: 18, x1: -68, z1: 34, roofY: 0 };
export const VOLCANO = { cx: 0, cz: -560, r: 330, h: 250, scale: 6 };
export const SEA_Z = 214;
/** city gate over the lower avenue: its south face carries the word WALLS */
export const GATE = { z0: 112, z1: 114, hx: 17, arch: 6, crown: 18, top: 28, y0: 10 };

export const b = (n: string) => { const id = B[n]; if (id === undefined) throw new Error(`block ${n}`); return id; };
const flat = (x: number, z: number, x0: number, z0: number, x1: number, z1: number, blend: number) =>
  clamp(Math.min(x - x0, x1 - x, z - z0, z1 - z) / blend + 1);

/** Terrain height (top solid block y). */
export function ground(x: number, z: number): number {
  const n = fbm2(x * 0.018, z * 0.018, 5, 4) - 0.5;
  let h = FORUM_Y - 10 * smooth(AQ_Z + 6, 200, z);
  h += 34 * smooth(-96, -230, z) + 46 * smooth(-200, -340, z);
  const side = smooth(96, 190, Math.abs(x - 40) - 40);
  h += side * 16 * smooth(230, 40, z);
  const wild = clamp(Math.max(smooth(-92, -130, z), side));
  h += n * 26 * wild;
  h += (fbm2(x * 0.07, z * 0.07, 9, 2) - 0.5) * 3 * wild;
  if (z > 200) h = Math.min(h, 2 - (z - 200) * 0.45);
  const fa = flat(x, z, ARENA.cx - ARENA.rx - 6, ARENA.cz - ARENA.rz - 6, ARENA.cx + ARENA.rx + 6, ARENA.cz + ARENA.rz + 6, 14);
  h = h + (FORUM_Y - h) * fa;
  return Math.max(-4, Math.round(h));
}

export interface House { x0: number; z0: number; x1: number; z1: number; y0: number; top: number; floors: number }
export interface Vesper {
  g: Grid;
  far: Grid;
  houses: House[];
  lanterns: V3[];
  /** cells of the floor mosaic: [x, z, ring index 0..] */
  mosaic: [number, number, number][];
  awnings: { x: number; y: number; z: number; side: number }[];
  trees: V3[];
}

const WALLS = ['white_terracotta', 'smooth_sandstone', 'white_concrete', 'yellow_terracotta', 'smooth_sandstone', 'white_terracotta', 'orange_terracotta', 'pink_terracotta', 'quartz_bricks'];
const AWN = ['red', 'cyan', 'yellow', 'orange', 'white', 'red', 'blue', 'lime'];

/** Low-pitched Roman tile roof over [x0..x1] x [z0..z1] (1 overhang) starting at y. Returns ridge y. */
function tileRoof(g: Grid, x0: number, z0: number, x1: number, z1: number, y: number, seed: number) {
  const tile = b('clay_tile_roof'), slab = b('clay_tile_roof_slab'); let top = y;
  const maxD = Math.min(7, Math.floor(Math.min(x1 - x0, z1 - z0) / 2) + 1);
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) {
    const d = Math.min(maxD, Math.min(x - x0 + 1, x1 + 1 - x, z - z0 + 1, z1 + 1 - z));
    const full = d >> 1, half = d & 1;
    for (let k = Math.max(0, full - 2); k < full; k++) g.set(x, y + k, z, hash3(x, k, z + seed) < 0.12 ? b('terracotta') : tile);
    if (half) g.set(x, y + full, z, slab);
    top = Math.max(top, y + full);
  }
  return top;
}

export function cypress(g: Grid, x: number, y: number, z: number, h: number) {
  const leaf = b('spruce_leaves'), log = b('spruce_log');
  for (let k = 0; k < h; k++) {
    g.set(x, y + k, z, k < h - 2 ? log : leaf);
    const u = k / h, r = k < 1 ? 0 : u < 0.25 ? 1 : u < 0.72 ? (h > 10 ? 2 : 1) : u < 0.9 ? 1 : 0;
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { if (!dx && !dz) continue; if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue; if (r === 2 && (Math.abs(dx) === 2 || Math.abs(dz) === 2) && hash3(x + dx, k, z + dz) < 0.3) continue; g.put(x + dx, y + k, z + dz, leaf); }
  }
  g.set(x, y + h, z, leaf);
}
export function olive(g: Grid, x: number, y: number, z: number, seed: number) {
  const r = rng(seed), h = 3 + Math.floor(r() * 2), leaf = r() < 0.5 ? b('azalea_leaves') : b('oak_leaves');
  for (let k = 0; k < h; k++) g.set(x, y + k, z, b('stripped_oak_log'));
  for (let dx = -3; dx <= 3; dx++) for (let dy = -1; dy <= 2; dy++) for (let dz = -3; dz <= 3; dz++) {
    const d = Math.hypot(dx, dy * 1.5, dz) + r() * 0.9; if (d < 3.1) g.put(x + dx, y + h + dy, z + dz, leaf);
  }
}

/** A column: base, shaft, capital. */
export function column(g: Grid, x: number, z: number, y0: number, h: number, wide = false) {
  const shaft = b('quartz_pillar'), cap = b('chiseled_quartz_block'), base = b('smooth_quartz');
  if (wide) { for (let dx = 0; dx <= 1; dx++) for (let dz = 0; dz <= 1; dz++) for (let k = 0; k < h; k++) g.set(x + dx, y0 + k, z + dz, k === 0 ? base : k === h - 1 ? cap : shaft); }
  else for (let k = 0; k < h; k++) g.set(x, y0 + k, z, k === 0 ? base : k === h - 1 ? cap : shaft);
}

function house(g: Grid, V: Vesper, x0: number, z0: number, x1: number, z1: number, seed: number, floors: number, face: number /* 0 +x 1 -x 2 +z 3 -z street side */) {
  const r = rng(seed * 131 + 7);
  let y0 = -99; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]] as const) y0 = Math.max(y0, ground(x, z));
  const wall = b(WALLS[Math.floor(r() * WALLS.length)]!), trim = b(r() < 0.5 ? 'cut_sandstone' : 'smooth_sandstone'), baseB = b(r() < 0.6 ? 'sandstone' : 'stone_bricks');
  const fh = 5, top = y0 + floors * fh;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const edge = x === x0 || x === x1 || z === z0 || z === z1, corner = (x === x0 || x === x1) && (z === z0 || z === z1);
    for (let y = ground(x, z) - 1; y <= y0; y++) g.set(x, y, z, baseB);
    if (!edge) { g.set(x, y0, z, b('spruce_planks')); for (let f = 1; f < floors; f++) g.set(x, y0 + f * fh, z, b('spruce_planks')); g.set(x, top, z, trim); continue; }
    for (let y = y0 + 1; y <= top; y++) {
      const fy = (y - y0 - 1) % fh, f = Math.floor((y - y0 - 1) / fh);
      let id = wall;
      if (corner) id = trim; else if (y === y0 + 1) id = baseB; else if (fy === fh - 1) id = trim;
      const along = (x === x0 || x === x1) ? z - z0 : x - x0, span = (x === x0 || x === x1) ? z1 - z0 : x1 - x0;
      const win = !corner && along % 3 === 2 && along < span - 1 && (fy === 2 || fy === 3);
      if (win) id = f === 0 && fy === 2 && hash3(x, f, z) < 0.25 ? wall : (hash3(x, f + seed, z) < 0.45 ? b('window_warm') : b('glass_pane'));
      g.set(x, y, z, id);
    }
  }
  const horiz = face >= 2, a0 = horiz ? x0 : z0, a1 = horiz ? x1 : z1, mid = Math.floor((a0 + a1) / 2);
  const out = face === 0 ? x1 : face === 1 ? x0 : face === 2 ? z1 : z0, dir = face === 0 || face === 2 ? 1 : -1;
  const P = (a: number, o: number): [number, number] => horiz ? [a, out + o * dir] : [out + o * dir, a];
  { const [dx, dz] = P(mid, 0); g.set(dx, y0 + 1, dz, b('dark_oak_door_lower')); g.set(dx, y0 + 2, dz, b('dark_oak_door_upper')); g.set(dx, y0 + 3, dz, trim); }
  if (r() < 0.75 && a1 - a0 >= 6) {
    const col = AWN[Math.floor(r() * AWN.length)]!, cA = b(`${col}_carpet`), cB = b('white_carpet');
    const s0 = a0 + 1, s1 = a1 - 1;
    for (let a = s0; a <= s1; a++) {
      const stripe = ((a - s0) >> 1) & 1;
      const [ix, iz] = P(a, 1), [ox, oz] = P(a, 2);
      g.set(ix, y0 + 4, iz, stripe ? cA : cB);
      g.set(ox, y0 + 3, oz, stripe ? cA : cB);
      V.awnings.push({ x: ix, y: y0 + 4, z: iz, side: face });
    }
    for (const a of [s0, s1]) { const [ox, oz] = P(a, 2); g.set(ox, y0 + 1, oz, b('oak_fence')); g.set(ox, y0 + 2, oz, b('oak_fence')); }
    for (let a = s0 + 1; a < s1; a += 2) { if (r() < 0.6) { const [ix, iz] = P(a, 1); if (a !== mid) g.set(ix, y0 + 1, iz, b(['barrel', 'crate', 'hay_block', 'melon', 'composter', 'pumpkin'][Math.floor(r() * 6)]!)); } }
  }
  if (floors >= 2 && r() < 0.6) {
    const f = 1 + Math.floor(r() * (floors - 1)), by = y0 + f * fh, c = mid + Math.floor((r() - 0.5) * 4);
    for (let a = c - 2; a <= c + 2; a++) { if (a <= a0 || a >= a1) continue; const [ix, iz] = P(a, 1); g.set(ix, by, iz, b('smooth_sandstone_slab'), 1); g.set(ix, by + 1, iz, hash2(a, by, seed) < 0.5 ? b('flowering_azalea_leaves') : b('dark_iron_fence')); }
    const [dx, dz] = P(c, 0); g.set(dx, by + 1, dz, 0); g.set(dx, by + 2, dz, 0);
  }
  for (let a = a0 + 2; a < a1 - 1; a += 3) if (r() < 0.35 && floors >= 2) { const [ix, iz] = P(a, 1); if (!g.get(ix, y0 + fh + 2, iz)) g.set(ix, y0 + fh + 2, iz, b(r() < 0.5 ? 'flowering_azalea_leaves' : 'azalea_leaves')); }
  { const [lx, lz] = P(mid + 1, 1); if (!g.get(lx, y0 + 3, lz)) { g.set(lx, y0 + 3, lz, b('lantern'), 1); V.lanterns.push([lx, y0 + 3, lz]); } }
  let ridge: number;
  if (r() < 0.22 && floors <= 2) {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (x === x0 || x === x1 || z === z0 || z === z1) g.set(x, top + 1, z, (x + z) % 2 ? trim : b('smooth_sandstone_slab'));
    for (const [px, pz] of [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1]] as const) { g.set(px, top + 1, pz, b('oak_fence')); g.set(px, top + 2, pz, b('oak_fence')); g.set(px, top + 3, pz, b('oak_fence')); }
    for (let x = x0 + 1; x <= x1 - 1; x++) for (let z = z0 + 1; z <= z1 - 1; z++) if ((x + z) % 2 === 0) g.set(x, top + 4, z, hash2(x, z, seed) < 0.6 ? b('flowering_azalea_leaves') : b('oak_leaves'));
    ridge = top + 4;
  } else ridge = tileRoof(g, x0, z0, x1, z1, top + 1, seed);
  V.houses.push({ x0, z0, x1, z1, y0, top: ridge, floors });
  return ridge;
}

function temple(g: Grid, V: Vesper) {
  const T = TEMPLE, y0 = FORUM_Y, pod = b('smooth_quartz'), step = b('quartz_block'), wall = b('quartz_bricks');
  for (let x = T.x0; x <= T.x1; x++) for (let z = T.z0; z <= T.z1; z++) for (let y = y0 + 1; y <= y0 + T.podium; y++) g.set(x, y, z, y === y0 + T.podium ? ((x + z) % 2 ? b('polished_diorite') : pod) : (y === y0 + 1 ? b('cut_sandstone') : pod));
  // front steps (south): half-block risers
  for (let k = 0; k < T.podium * 2; k++) for (let x = T.x0 + 3; x <= T.x1 - 3; x++) { const z = T.z1 + 1 + k, hy = y0 + T.podium - Math.floor((k + 1) / 2); for (let y = y0 + 1; y <= hy; y++) g.set(x, y, z, step); if (k % 2 === 1) g.set(x, hy + 1, z, b('quartz_block_slab')); }
  for (const x of [T.x0 + 1, T.x0 + 2, T.x1 - 1, T.x1 - 2]) for (let z = T.z1 + 1; z <= T.z1 + 6; z++) for (let y = y0 + 1; y <= y0 + T.podium; y++) g.set(x, y, z, pod);
  for (const x of [T.x0 + 1, T.x1 - 2]) { g.box(x, y0 + T.podium + 1, T.z1 + 4, x + 1, y0 + T.podium + 1, T.z1 + 5, b('chiseled_quartz_block')); g.set(x, y0 + T.podium + 2, T.z1 + 4, b('campfire')); g.set(x + 1, y0 + T.podium + 2, T.z1 + 5, b('campfire')); V.lanterns.push([x, y0 + T.podium + 2, T.z1 + 4]); }
  const cy = y0 + T.podium + 1, H = T.colH;
  const xs: number[] = []; for (let i = 0; i < 6; i++) xs.push(Math.round(T.x0 + 1 + i * ((T.x1 - T.x0 - 3) / 5)));
  const zs: number[] = []; for (let i = 0; i < 7; i++) zs.push(Math.round(T.z0 + 1 + i * ((T.z1 - T.z0 - 3) / 6)));
  for (const x of xs) for (const z of [zs[0]!, zs[zs.length - 1]!]) column(g, x, z, cy, H, true);
  for (const z of zs) for (const x of [xs[0]!, xs[xs.length - 1]!]) column(g, x, z, cy, H, true);
  for (const x of xs.slice(1, 5)) column(g, x, zs[zs.length - 2]!, cy, H, true);
  const cx0 = T.x0 + 8, cx1 = T.x1 - 8, cz0 = T.z0 + 7, cz1 = T.z1 - 13;
  for (let x = cx0; x <= cx1; x++) for (let z = cz0; z <= cz1; z++) for (let y = cy; y < cy + H; y++) {
    const edge = x === cx0 || x === cx1 || z === cz0 || z === cz1; if (!edge) continue;
    if (z === cz1 && Math.abs(x) <= 2 && y < cy + 9) continue;
    g.set(x, y, z, y === cy ? b('cut_sandstone') : (y - cy) % 5 === 4 ? b('chiseled_quartz_block') : wall);
  }
  for (let x = -2; x <= 2; x++) for (let z = cz0 + 2; z <= cz0 + 5; z++) g.set(x, cy, z, b('gold_block'));
  for (let y = cy + 1; y <= cy + 7; y++) g.set(0, y, cz0 + 3, y > cy + 5 ? b('glowstone') : b('gold_block'));
  g.set(-1, cy + 5, cz0 + 3, b('gold_block')); g.set(1, cy + 5, cz0 + 3, b('gold_block'));
  for (const x of [cx0 + 2, cx1 - 2]) for (const z of [cz0 + 3, cz1 - 3]) { g.set(x, cy, z, b('shroomlight')); V.lanterns.push([x, cy, z]); }
  const ey = cy + H;
  for (let x = T.x0; x <= T.x1; x++) for (let z = T.z0; z <= T.z1; z++) {
    const edge = x <= T.x0 + 2 || x >= T.x1 - 2 || z <= T.z0 + 2 || z >= T.z1 - 2;
    if (edge) { g.set(x, ey, z, b('smooth_quartz')); g.set(x, ey + 1, z, (x + z) % 4 === 0 ? b('gold_block') : b('chiseled_quartz_block')); g.set(x, ey + 2, z, b('smooth_quartz')); }
    else if (x >= cx0 && x <= cx1 && z >= cz0 && z <= cz1) g.set(x, ey + 2, z, b('quartz_block'));
  }
  for (let x = T.x0 - 1; x <= T.x1 + 1; x++) for (let z = T.z0 - 1; z <= T.z1 + 1; z++) if (x < T.x0 || x > T.x1 || z < T.z0 || z > T.z1) g.set(x, ey + 2, z, b('smooth_quartz_slab'), 1);
  const half = (T.x1 - T.x0) / 2;
  for (let x = T.x0 - 1; x <= T.x1 + 1; x++) {
    const d = half + 1 - Math.abs(x), hh = d * 0.5, full = Math.floor(hh), isHalf = hh - full >= 0.5;
    for (let z = T.z0 - 1; z <= T.z1 + 1; z++) {
      const gable = z === T.z0 || z === T.z1;
      for (let k = gable ? 0 : Math.max(0, full - 1); k < full; k++) g.set(x, ey + 3 + k, z, gable && k < full - 1 ? (k === Math.floor(half / 4) && Math.abs(x) < 6 ? b('gold_block') : b('quartz_block')) : b('clay_tile_roof'));
      if (isHalf) g.set(x, ey + 3 + full, z, b('clay_tile_roof_slab'));
    }
  }
  const ry = ey + 3 + Math.floor((half + 1) * 0.5);
  for (const z of [T.z0, T.z1]) { g.set(0, ry, z, b('gold_block')); g.set(0, ry + 1, z, b('gold_block')); g.set(0, ry + 2, z, b('glowstone')); for (const x of [T.x0, T.x1]) { g.set(x, ey + 3, z, b('gold_block')); g.set(x, ey + 4, z, b('gold_block')); } }
}

function stoa(g: Grid, V: Vesper, side: 1 | -1) {
  const xf = side * 46, xb = side * 58, y0 = FORUM_Y, z0 = -30, z1 = 56;
  const lo = Math.min(xf, xb), hi = Math.max(xf, xb);
  for (let x = lo; x <= hi; x++) for (let z = z0; z <= z1; z++) g.set(x, y0 + 1, z, x === xf ? b('smooth_quartz') : (x + z) % 2 ? b('polished_andesite') : b('polished_diorite'));
  for (let z = z0; z <= z1; z++) {
    const k = (z - z0) % 5;
    for (let f = 0; f < 2; f++) {
      const fy = y0 + 2 + f * 8;
      if (k === 0) column(g, xf, z, fy, 7); else if (f === 1) g.set(xf, fy, z, b('dark_iron_fence'));
      for (let x = lo; x <= hi; x++) g.set(x, fy + 7, z, x === xf ? (k === 2 ? b('gold_block') : b('chiseled_quartz_block')) : b('smooth_sandstone'));
      for (let y = fy; y < fy + 7; y++) {
        const open = k >= 2 && k <= 3 && y < fy + 3, win = k === 2 && y === fy + 4;
        g.set(xb, y, z, open && f === 0 ? 0 : win ? b('window_warm') : (y === fy ? b('sandstone') : b('white_terracotta')));
        if (k === 0 && f === 0) for (let x = Math.min(xb, xb - side * 4); x <= Math.max(xb, xb - side * 4); x++) g.put(x, y, z, b('white_terracotta'));
      }
      if (f === 0 && k === 2) { g.set(xf + side, fy + 6, z, b('lantern'), 1); V.lanterns.push([xf + side, fy + 6, z]); }
    }
  }
  for (let x = lo - 1; x <= hi + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) {
    const d = side > 0 ? x - lo + 1 : hi + 1 - x, hh = d * 0.5, full = Math.floor(hh), yb = y0 + 2 + 16;
    for (let k = Math.max(0, full - 1); k < full; k++) g.set(x, yb + k, z, b('clay_tile_roof'));
    if (hh - full >= 0.5) g.set(x, yb + full, z, b('clay_tile_roof_slab'));
  }
}

function aqueduct(g: Grid) {
  const st = (x: number, y: number, z: number) => { const h = hash3(x >> 1, y >> 1, z); return b(h < 0.5 ? 'smooth_sandstone' : h < 0.78 ? 'cut_sandstone' : h < 0.92 ? 'sandstone' : 'chiseled_sandstone'); };
  const X0 = -208, X1 = 208, zA = AQ_Z, zB = AQ_Z + 3, top = AQ_TOP, archTop = 30, per = 18;
  for (let x = X0; x <= X1; x++) {
    const gate = Math.abs(x) <= 13;
    const u = ((x + 9 + per * 100) % per);
    let open: (y: number) => boolean;
    if (gate) open = (y) => Math.abs(x) <= 9 && (y <= 24 || Math.hypot(x, y - 24) <= 9.3);
    else { const c = u - 6.5; open = (y) => u < 14 && (y <= archTop - 9 || Math.hypot(c, y - (archTop - 9)) <= 7.2); }
    for (let z = zA; z <= zB; z++) {
      const gy = Math.min(ground(x, z), FORUM_Y);
      for (let y = gy - 2; y <= top; y++) {
        if (y <= (gate ? 36 : archTop) && open(y) && y > gy) continue;
        if (y > archTop + 1 && y < top - 2 && !gate) { const v = ((x + 600) % 6), c2 = v - 1.5; if (v < 4 && (y <= top - 5 || Math.hypot(c2, y - (top - 5)) <= 2.3)) continue; }
        g.set(x, y, z, y === archTop + 1 || y === top - 2 ? b('smooth_sandstone') : st(x, y, z));
      }
    }
    for (const z of [zA - 1, zB + 1]) { g.set(x, archTop + 1, z, b('smooth_sandstone_slab'), 1); g.set(x, top, z, b('smooth_sandstone_slab'), 1); }
    g.set(x, top + 1, zA, b('cut_sandstone')); g.set(x, top + 1, zB, b('cut_sandstone'));
    g.set(x, top, zA + 1, b('water')); g.set(x, top, zA + 2, b('water'));
    g.set(x, top - 1, zA + 1, b('cut_sandstone')); g.set(x, top - 1, zA + 2, b('cut_sandstone'));
  }
  for (const z of [zA - 1, zB + 1]) {
    for (const x of [-12, -11, 11, 12]) for (let y = FORUM_Y + 1; y <= 37; y++) g.set(x, y, z, y === FORUM_Y + 1 ? b('smooth_quartz') : y >= 36 ? b('chiseled_quartz_block') : b('quartz_pillar'));
    for (let x = -13; x <= 13; x++) { g.set(x, 38, z, b('smooth_quartz')); g.set(x, 39, z, Math.abs(x) % 3 === 0 ? b('gold_block') : b('chiseled_quartz_block')); g.set(x, 40, z, b('smooth_quartz')); }
    g.set(0, 34, z, b('gold_block')); g.set(0, 35, z, b('gold_block')); g.set(-1, 34, z, b('gold_block')); g.set(1, 34, z, b('gold_block'));
  }
}

function amphitheatre(g: Grid, V: Vesper) {
  const A = ARENA, y0 = FORUM_Y, H = 22;
  for (let x = A.cx - A.rx - 1; x <= A.cx + A.rx + 1; x++) for (let z = A.cz - A.rz - 1; z <= A.cz + A.rz + 1; z++) {
    const e = Math.hypot((x - A.cx) / A.rx, (z - A.cz) / A.rz); if (e > 1.0) continue;
    const ang = Math.atan2((z - A.cz) / A.rz, (x - A.cx) / A.rx);
    const gate = Math.min(Math.abs(ang), Math.abs(Math.abs(ang) - Math.PI), Math.abs(Math.abs(ang) - Math.PI / 2)) < 0.085;
    if (e < 0.42) { g.set(x, y0, z, hash2(x, z, 4) < 0.5 ? b('sand') : b('smooth_sandstone')); continue; }
    const u = (e - 0.42) / 0.58;
    if (e > 0.955) {
      const arc = Math.floor(ang / (Math.PI * 2) * 132 + 1000) % 4;
      for (let y = y0 + 1; y <= y0 + H + 2; y++) {
        const fy = (y - y0 - 1) % 7, f = Math.floor((y - y0 - 1) / 7);
        if (arc !== 0 && f < 3 && (fy < 4 || (fy === 4 && arc === 2))) continue;
        g.set(x, y, z, fy === 6 ? b('smooth_sandstone') : arc === 0 ? b('cut_sandstone') : (hash3(x, y, z) < 0.3 ? b('sandstone') : b('smooth_sandstone')));
      }
      if (arc === 0 && e > 0.975) g.set(x, y0 + H + 3, z, b('cut_sandstone'));
      continue;
    }
    if (gate && u < 0.5) { g.set(x, y0, z, b('smooth_sandstone')); if (u > 0.05) for (let y = y0 + 5; y <= y0 + 1 + Math.floor(u * H); y++) g.set(x, y, z, b('cut_sandstone')); continue; }
    const tier = Math.floor(u * 11), hTier = y0 + 2 + tier * 2;
    for (let y = Math.max(y0, hTier - 3); y <= hTier; y++) g.set(x, y, z, y === hTier ? (tier % 4 === 3 ? b('cut_sandstone') : b('smooth_sandstone')) : b('sandstone'));
    if (u < 0.06) g.set(x, hTier + 1, z, b('cut_sandstone'));
  }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = Math.round(A.cx + Math.cos(a) * A.rx * 0.44), z = Math.round(A.cz + Math.sin(a) * A.rz * 0.44); for (let y = y0 + 1; y <= y0 + 9; y++) g.set(x, y, z, b('spruce_fence')); g.set(x, y0 + 10, z, b('lantern')); V.lanterns.push([x, y0 + 10, z]); }
}

function forumFloor(g: Grid, V: Vesper) {
  const y = FORUM_Y, [mx, , mz] = MOSAIC, TAU = Math.PI * 2;
  for (let x = -62; x <= 62; x++) for (let z = -36; z <= AQ_Z + 6; z++) {
    const d = Math.hypot(x - mx, z - mz);
    let id: number;
    if (d <= MOSAIC_R + 0.3) {
      const a = (Math.atan2(z - mz, x - mx) + Math.PI) / TAU, ring = d < 1.2 ? 0 : d < 3.3 ? 1 : d < 4.6 ? 2 : d < 7.6 ? 3 : d < 8.8 ? 4 : d < 10.2 ? 5 : 6;
      const ray = Math.floor(a * 16 + 0.5) % 2;
      id = ring === 0 ? b('gold_block') : ring === 1 ? (ray ? b('yellow_terracotta') : b('orange_terracotta')) : ring === 2 ? b('white_concrete') : ring === 3 ? (ray ? b('cyan_terracotta') : b('light_blue_terracotta')) : ring === 4 ? b('white_concrete') : ring === 5 ? (Math.floor(a * 32 + 0.5) % 2 ? b('red_terracotta') : b('yellow_terracotta')) : b('lapis_block');
      if (ring === 3 && Math.abs((a * 8 + 0.5) % 1 - 0.5) < 0.13 * (1.4 - (d - 4.6) / 3)) id = b('gold_block');
      V.mosaic.push([x, z, ring]);
    } else {
      const band = x % 12 === 0 || (z - 10) % 12 === 0, h = hash2(x, z, 2);
      const cx = ((x % 12) + 12) % 12, cz = (((z - 10) % 12) + 12) % 12, inset = cx === 6 && cz === 6, diag = cx === cz || cx + cz === 12;
      id = band ? b('smooth_quartz') : d < MOSAIC_R + 2.2 ? b('cut_sandstone') : inset ? b('gold_block') : diag ? (h < 0.5 ? b('terracotta') : b('orange_terracotta')) : h < 0.45 ? b('smooth_sandstone') : h < 0.75 ? b('cut_sandstone') : h < 0.92 ? b('polished_diorite') : b('white_terracotta');
    }
    g.set(x, y, z, id); g.set(x, y - 1, z, b('sandstone')); g.set(x, y - 2, z, b('sandstone'));
  }
  for (const [fx, fz] of [[-26, 34], [26, 34]] as const) {
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const d = Math.hypot(x, z); if (d > 4.6) continue; g.set(fx + x, y + 1, fz + z, d > 3.5 ? b('smooth_quartz') : b('water')); }
    for (let k = 1; k <= 4; k++) g.set(fx, y + k, fz, k === 4 ? b('sea_lantern') : b('quartz_pillar')); V.lanterns.push([fx, y + 4, fz]);
  }
  for (const sx of [-1, 1]) for (let z = -24; z <= 52; z += 19) {
    const x = sx * 36;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) g.set(x + dx, y + 1, z + dz, dx && dz ? b('smooth_quartz') : dx || dz ? b('cut_sandstone') : b('grass'));
    cypress(g, x, y + 2, z, 12 + ((z * 7 + sx) & 3)); V.trees.push([x, y + 2, z]);
  }
  for (const sx of [-1, 1]) for (const z of [-14, 4, 16, 44]) {
    const x = sx * 18; g.box(x - 1, y + 1, z - 1, x + 1, y + 2, z + 1, b('smooth_quartz')); g.set(x, y + 3, z, b('chiseled_quartz_block')); g.set(x, y + 4, z, b('gold_block')); g.set(x, y + 5, z, b('gold_block')); g.set(x, y + 6, z, b('lantern')); V.lanterns.push([x, y + 6, z]);
  }
}

function terrain(g: Grid, V: Vesper) {
  const X0 = -250, X1 = 260, Z0 = -250, Z1 = 300;
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    const h = ground(x, z);
    const inCity = Math.abs(x) < 100 && z > -96 && z < 205;
    const road = Math.abs(x) <= 4 && z > AQ_Z && z < 212;
    for (let y = h - 3; y <= h; y++) {
      let id: number;
      if (y < h) id = h < 2 ? b('sand') : b('dirt');
      else if (h <= 1) id = b('sand');
      else if (road) { const q = hash2(x, z, 6); id = q < 0.5 ? b('stone_bricks') : q < 0.7 ? b('cobble') : q < 0.85 ? b('andesite') : q < 0.93 ? b('gravel') : b('mossy_cobble'); if (Math.abs(x) === 4) id = b('smooth_stone'); }
      else if (inCity) { const q = hash2(x, z, 7); id = q < 0.55 ? b('sandstone') : q < 0.8 ? b('smooth_sandstone') : q < 0.92 ? b('path') : b('coarse_dirt'); }
      else id = h > 70 ? (hash2(x, z, 3) < 0.5 ? b('stone') : b('andesite')) : b('grass');
      g.set(x, y, z, id);
    }
    if (h < 0) for (let y = h + 1; y <= 0; y++) g.set(x, y, z, b('water'));
    if (!inCity && h > 1 && h <= 70) {
      const q = hash2(x, z, 11);
      if (q < 0.22) g.set(x, h + 1, z, b('short_grass')); else if (q < 0.25) g.set(x, h + 1, z, b('poppy')); else if (q < 0.27) g.set(x, h + 1, z, b('dandelion')); else if (q < 0.285) g.set(x, h + 1, z, b('tall_dry_grass'));
    }
  }
  const r = rng(77);
  for (let i = 0; i < 1500; i++) {
    const x = Math.round(X0 + 6 + r() * (X1 - X0 - 12)), z = Math.round(Z0 + 6 + r() * (Z1 - Z0 - 12)), h = ground(x, z);
    if (Math.abs(x) < 104 && z > -100 && z < 210) continue; if (h < 3 || h > 66) continue;
    if (Math.hypot((x - ARENA.cx) / (ARENA.rx + 8), (z - ARENA.cz) / (ARENA.rz + 8)) < 1) continue;
    if (g.get(x, h, z) !== b('grass')) continue;
    if (r() < 0.55) cypress(g, x, h + 1, z, 8 + Math.floor(r() * 9)); else olive(g, x, h + 1, z, i);
    V.trees.push([x, h + 1, z]);
  }
}

function streets(g: Grid, V: Vesper) {
  let seed = 1;
  const taken: [number, number, number, number][] = [];
  const free = (x0: number, z0: number, x1: number, z1: number) => {
    if (x1 > -64 && x0 < 64 && z1 > -40 && z0 < AQ_Z + 8) return false;
    if (x1 > TEMPLE.x0 - 6 && x0 < TEMPLE.x1 + 6 && z1 > TEMPLE.z0 - 6 && z0 < TEMPLE.z1 + 16) return false;
    if (x1 > -6 && x0 < 6 && z0 > AQ_Z - 4) return false;
    if (z1 > AQ_Z - 6 && z0 < AQ_Z + 12) return false;
    if (Math.hypot(((x0 + x1) / 2 - ARENA.cx) / (ARENA.rx + 10), ((z0 + z1) / 2 - ARENA.cz) / (ARENA.rz + 10)) < 1.12) return false;
    if (x1 > WORKSHOP.x0 - 3 && x0 < WORKSHOP.x1 + 3 && z1 > WORKSHOP.z0 - 3 && z0 < WORKSHOP.z1 + 3) return false;
    for (const t of taken) if (x1 >= t[0] - 2 && x0 <= t[2] + 2 && z1 >= t[1] - 2 && z0 <= t[3] + 2) return false;
    return true;
  };
  const r = rng(5);
  const row = (fixed: number, a0: number, a1: number, alongZ: boolean, face: number, depthDir: number, tall: number) => {
    let a = a0;
    while (a < a1 - 7) {
      const w = 8 + Math.floor(r() * 7), d = 8 + Math.floor(r() * 6), fl = 1 + Math.floor(r() * tall + (r() < 0.25 ? 1 : 0));
      const x0 = alongZ ? (depthDir > 0 ? fixed : fixed - d) : a, x1 = alongZ ? (depthDir > 0 ? fixed + d : fixed) : a + w;
      const z0 = alongZ ? a : (depthDir > 0 ? fixed : fixed - d), z1 = alongZ ? a + w : (depthDir > 0 ? fixed + d : fixed);
      if (a + w <= a1 && free(x0, z0, x1, z1)) { house(g, V, x0, z0, x1, z1, seed++, Math.min(4, fl), face); taken.push([x0, z0, x1, z1]); }
      a += w + (r() < 0.2 ? 4 : 1);
    }
  };
  row(7, AQ_Z + 12, 208, true, 1, 1, 2.6); row(-7, AQ_Z + 12, 208, true, 0, -1, 2.6);
  for (const xs of [30, 54, 78]) { row(xs, AQ_Z + 12, 204, true, 1, 1, 2.2); row(-xs, AQ_Z + 12, 204, true, 0, -1, 2.2); }
  for (const xs of [66, 88]) { row(xs, -92, AQ_Z - 8, true, 1, 1, 2.4); row(-xs, -92, AQ_Z - 8, true, 0, -1, 2.4); }
  for (const zs of [-92, -70, -50]) { row(zs, 26, 62, false, 2, -1, 2.4); row(zs, -62, -26, false, 2, -1, 2.4); }
  row(-92, -24, 24, false, 2, -1, 2);
  for (let z = AQ_Z + 16; z < 206; z += 13) for (const sx of [-1, 1]) {
    const x = sx * 5, h = ground(x, z);
    if (((z / 13) | 0) % 2 === 0) { g.set(x, h + 1, z, b('cobble_wall')); g.set(x, h + 2, z, b('cobble_wall')); g.set(x, h + 3, z, b('lantern')); V.lanterns.push([x, h + 3, z]); }
  }
  const q = rng(19);
  for (let i = 0; i < 900; i++) {
    const x = Math.round(-98 + q() * 196), z = Math.round(-94 + q() * 296);
    if (!free(x - 2, z - 2, x + 2, z + 2)) continue; const h = ground(x, z); if (h < 3) continue;
    if (g.get(x, h + 1, z)) continue;
    g.set(x, h, z, b('grass'));
    if (q() < 0.5) cypress(g, x, h + 1, z, 9 + Math.floor(q() * 7)); else olive(g, x, h + 1, z, i + 400);
    taken.push([x - 1, z - 1, x + 1, z + 1]); V.trees.push([x, h + 1, z]);
  }
}

function workshop(g: Grid, V: Vesper) {
  const W = WORKSHOP, y0 = FORUM_Y, fl = 4, top = y0 + fl * 5;
  for (let x = W.x0; x <= W.x1; x++) for (let z = W.z0; z <= W.z1; z++) {
    const edge = x === W.x0 || x === W.x1 || z === W.z0 || z === W.z1, corner = (x === W.x0 || x === W.x1) && (z === W.z0 || z === W.z1);
    for (let y = y0 - 1; y <= top; y++) {
      if (!edge) { if (y === top || y === y0) g.set(x, y, z, b('spruce_planks')); continue; }
      const fy = (y - y0 - 1) % 5, along = (x === W.x0 || x === W.x1) ? z - W.z0 : x - W.x0;
      g.set(x, y, z, corner ? b('cut_sandstone') : fy === 4 ? b('cut_sandstone') : along % 4 === 2 && (fy === 2 || fy === 3) ? b('window_warm') : y <= y0 + 1 ? b('stone_bricks') : b('white_terracotta'));
    }
  }
  W.roofY = top;
  for (let x = W.x0; x <= W.x1; x++) for (let z = W.z0; z <= W.z1; z++) if (x === W.x0 || z === W.z0 || z === W.z1) g.set(x, top + 1, z, (x + z) % 2 ? b('cut_sandstone') : b('smooth_sandstone_slab'));
  for (const [px, pz] of [[W.x0 + 1, W.z0 + 1], [W.x0 + 1, W.z1 - 1], [W.x0 + 7, W.z0 + 1], [W.x0 + 7, W.z1 - 1]] as const) for (let y = top + 1; y <= top + 6; y++) g.set(px, y, pz, b('stripped_spruce_log'));
  for (let x = W.x0; x <= W.x0 + 8; x++) for (let z = W.z0; z <= W.z1; z++) g.set(x, top + 7, z, (x + z) % 5 === 0 ? b('weathered_cut_copper') : (x + z) % 3 === 0 ? b('exposed_cut_copper') : b('cut_copper'));
  for (let z = W.z0 + 3; z <= W.z1 - 3; z++) g.set(W.x0 + 2, top + 1, z, [b('crafting_table'), b('smithing_table'), b('cartography_table'), b('fletching_table'), b('loom'), b('barrel')][(z - W.z0) % 6]!);
  for (let z = W.z0 + 2; z <= W.z1 - 2; z += 2) g.set(W.x0 + 1, top + 3, z, b('bookshelf'));
  g.set(W.x0 + 5, top + 6, W.z0 + 4, b('lantern'), 1); g.set(W.x0 + 5, top + 6, W.z1 - 4, b('lantern'), 1);
  V.lanterns.push([W.x0 + 5, top + 6, W.z0 + 4], [W.x0 + 5, top + 6, W.z1 - 4]);
}

function harbour(g: Grid, V: Vesper) {
  for (let x = -60; x <= 60; x++) for (let z = 206; z <= 213; z++) for (let y = -3; y <= 2; y++) g.set(x, y, z, y === 2 && (x + z) % 2 ? b('smooth_stone') : b('stone_bricks'));
  for (let z = 214; z <= 246; z++) for (let x = -2; x <= 2; x++) { g.set(x, 2, z, b('spruce_planks')); if (Math.abs(x) === 2 && z % 4 === 0) for (let y = -3; y <= 3; y++) g.set(x, y, z, b('spruce_log')); }
  const lx = 44, lz = 232;
  for (let y = -3; y <= 30; y++) {
    const rr = y < 3 ? 5 : y < 24 ? 3 : y < 27 ? 4 : 2;
    for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) {
      const d = Math.hypot(dx, dz); if (d > rr + 0.3) continue;
      if (y >= 27 && y < 30) { g.set(lx + dx, y, lz + dz, b('glowstone')); continue; }
      if (d < rr - 1.2 && y > 2) continue;
      g.set(lx + dx, y, lz + dz, y < 3 ? b('stone_bricks') : y === 24 || y === 26 ? b('cut_sandstone') : (y % 8 < 4 ? b('white_concrete') : b('red_terracotta')));
    }
  }
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.hypot(dx, dz) < 2.6) g.set(lx + dx, 31, lz + dz, b('clay_tile_roof'));
  g.set(lx, 32, lz, b('gold_block')); V.lanterns.push([lx, 28, lz]);
  for (const [bx, bz, col] of [[-14, 224, 'red'], [12, 232, 'cyan'], [-9, 242, 'yellow'], [-36, 220, 'white'], [26, 220, 'orange']] as const) {
    for (let k = -5; k <= 5; k++) { const w = Math.abs(k) > 3 ? 1 : 2; for (let dx = -w; dx <= w; dx++) { g.set(bx + dx, 0, bz + k, b('spruce_planks')); if (Math.abs(dx) === w || Math.abs(k) === 5) g.set(bx + dx, 1, bz + k, b('dark_oak_planks')); } }
    for (let y = 1; y <= 10; y++) g.set(bx, y, bz, b('spruce_fence'));
    for (let y = 4; y <= 9; y++) for (let k = 1; k <= 10 - y; k++) g.set(bx, y, bz + k, (y & 1) ? b(`${col}_wool`) : b('white_wool'));
  }
}

function volcano(far: Grid) {
  const Vv = VOLCANO, S = Vv.scale, R = Math.ceil(Vv.r / S) + 70;
  for (let cx = -R; cx <= R; cx++) for (let cz = -R; cz <= Math.floor((-232 - Vv.cz) / S); cz++) {
    const wx = Vv.cx + cx * S, wz = Vv.cz + cz * S;
    const u = Math.hypot(cx * S, cz * S) / Vv.r;
    const n = fbm2(wx * 0.006, wz * 0.006, 21, 5), rdg = Math.abs(fbm2(wx * 0.013, wz * 0.013, 4, 4) - 0.5) * 2;
    let h = Vv.h * Math.pow(Math.max(0, 1 - u), 1.55) * (0.86 + rdg * 0.28);
    if (u < 0.16) h = Math.min(h, Vv.h * (0.62 + (u / 0.16) * 0.16) + n * 8);
    const foot = 78 + (n - 0.5) * 70 + (fbm2(wx * 0.02, wz * 0.02, 8, 3) - 0.5) * 22;
    h = Math.max(h + 60, foot);
    const top = Math.round(h / S);
    for (let y = Math.max(0, top - 3); y <= top; y++) {
      const wy = y * S, q = hash3(cx, y, cz);
      let id: number;
      if (u < 0.15 && wy < Vv.h * 0.72 + 60) id = b('magma');
      else if (wy > 235) id = q < 0.5 ? b('basalt') : b('blackstone');
      else if (wy > 175) id = q < 0.5 ? b('tuff') : b('deepslate');
      else if (wy > 125) id = q < 0.6 ? b('stone') : b('andesite');
      else id = y === top ? (q < 0.2 ? b('moss_block') : b('grass')) : b('dirt');
      far.set(cx, y, cz, id);
    }
    if (top * S <= 125 && hash2(cx, cz, 31) < 0.18) { far.set(cx, top + 1, cz, b('spruce_leaves')); if (hash2(cx, cz, 32) < 0.4) far.set(cx, top + 2, cz, b('spruce_leaves')); }
  }
}

let cached: Vesper | null = null;
function gate(g: Grid) {
  const G = GATE, y0 = G.y0, C = wordCells('WALLS', 'block'), lx = -Math.floor(C.width / 2), letter = new Set(C.cells.map(([c, r]) => `${lx + c},${y0 + G.crown + 2 + r}`));
  for (let x = -G.hx; x <= G.hx; x++) for (let z = G.z0; z <= G.z1; z++) {
    const ax = Math.abs(x), open = ax <= G.arch ? (ax <= 3 ? 11 : ax === 4 ? 10 : ax === 5 ? 9 : 7) : -1;
    for (let y = ground(x, z) - 1; y <= y0 + G.top; y++) {
      if (y > ground(x, z) && y <= y0 + open) continue;
      const h = hash3(x >> 1, y >> 1, z);
      let id = y === y0 + G.crown || y === y0 + G.top ? b('smooth_sandstone') : h < 0.5 ? b('smooth_sandstone') : h < 0.8 ? b('cut_sandstone') : b('sandstone');
      if (z === G.z1 && letter.has(`${x},${y}`)) id = b('red_terracotta');
      if (ax === G.arch + 1 && y <= y0 + 8) id = b('quartz_pillar');
      g.set(x, y, z, id);
    }
    if ((x + 100) % 2 === 0) g.set(x, y0 + G.top + 1, z, b('cut_sandstone'));
  }
  for (const z of [G.z0 - 1, G.z1 + 1]) for (let x = -G.hx; x <= G.hx; x++) g.set(x, y0 + G.crown, z, b('smooth_sandstone_slab'), 1);
}

export function buildVesper(): Vesper {
  if (cached) return cached;
  const V: Vesper = { g: new Grid('vesper'), far: new Grid('volcano'), houses: [], lanterns: [], mosaic: [], awnings: [], trees: [] };
  terrain(V.g, V);
  forumFloor(V.g, V);
  temple(V.g, V);
  stoa(V.g, V, 1); stoa(V.g, V, -1);
  aqueduct(V.g);
  workshop(V.g, V);
  amphitheatre(V.g, V);
  streets(V.g, V);
  gate(V.g);
  harbour(V.g, V);
  volcano(V.far);
  cached = V;
  return V;
}
