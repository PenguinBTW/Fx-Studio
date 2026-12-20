// Interior kit (pure): MC furniture built from blocks + shapes — desks, chairs, bookshelf walls, beds, rugs, lamps,
// candle clusters, potted plants, wall shelves. Facing: 0 +x, 1 -x, 2 +z, 3 -z (the side the furniture faces).
import { Grid } from '../core/grid';
import { B } from '../core/blocks';
import { rng } from '../core/math';

const dirOf = (f: number): [number, number] => (f === 0 ? [1, 0] : f === 1 ? [-1, 0] : f === 2 ? [0, 1] : [0, -1]);
const side = (f: number): [number, number] => { const [dx, dz] = dirOf(f); return [-dz, dx]; };
/** 3-wide desk: top-half slabs (surface at y + 1) with fence legs at the ends below the next row. */
export function desk(g: Grid, x: number, y: number, z: number, facing: number, wood = 'spruce') {
  const [sx, sz] = side(facing);
  for (let k = -1; k <= 1; k++) g.set(x + sx * k, y, z + sz * k, B[`${wood}_slab`]!, 1);
  return y + 1;
}
export function chair(g: Grid, x: number, y: number, z: number, facing: number, wood = 'oak') {
  const st = facing === 0 ? 1 : facing === 1 ? 0 : facing === 2 ? 3 : 2; g.set(x, y, z, B[`${wood}_stairs`]!, st);
}
export function bookshelfWall(g: Grid, x0: number, z0: number, x1: number, z1: number, y0: number, h: number, seed = 3) {
  const r = rng(seed);
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (let y = y0; y < y0 + h; y++) g.set(x, y, z, y === y0 + h - 1 ? B.dark_oak_planks! : r() < 0.85 ? B.bookshelf! : B.dark_oak_planks!);
}
export function bed(g: Grid, x: number, y: number, z: number, facing: number, color = 'red') {
  const [dx, dz] = dirOf(facing);
  g.set(x, y, z, B.white_wool!); g.set(x + dx, y, z + dz, B[`${color}_wool`]!);
  g.set(x, y + 1, z, B.white_carpet!); g.set(x + dx, y + 1, z + dz, B[`${color}_carpet`]!);
  g.set(x - dx, y, z - dz, B.dark_oak_planks!); g.set(x - dx, y + 1, z - dz, B.dark_oak_slab!);
}
export function rug(g: Grid, x0: number, z0: number, x1: number, z1: number, y: number, a = 'red', b = 'yellow') {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) g.put(x, y, z, B[`${x === x0 || x === x1 || z === z0 || z === z1 ? b : a}_carpet`]!);
}
export function lamp(g: Grid, x: number, y: number, z: number) { g.set(x, y, z, B.dark_iron_fence!); g.set(x, y + 1, z, B.lantern!); }
export function candles(g: Grid, x: number, y: number, z: number, n = 3, seed = 1) { const r = rng(seed); for (let i = 0; i < n; i++) g.put(x + Math.round((r() - 0.5) * 2), y, z + Math.round((r() - 0.5) * 2), B.candle!); }
export function plantPot(g: Grid, x: number, y: number, z: number, plant = 'azalea_leaves') { g.set(x, y, z, B.brown_terracotta!); g.set(x, y + 1, z, B[plant] ?? B.oak_leaves!); }
export function wallShelf(g: Grid, x0: number, z0: number, x1: number, z1: number, y: number, seed = 4) {
  const r = rng(seed);
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) { g.set(x, y, z, B.spruce_slab!, 1); if (r() < 0.5) g.put(x, y + 1, z, [B.candle!, B.flower_pot ?? B.red_mushroom!, B.lantern!][Math.floor(r() * 3)]!); }
}
