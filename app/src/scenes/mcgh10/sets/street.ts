// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The festa street (PURE, coast-local coords): where the cliff road runs under the town, a stone arch spans the road, smothered in
// bougainvillea with hanging lanterns; lamp posts carry the pennant strings (meshes in fx/pennants.ts). The pennant layout (which
// string carries which lyric) lives here too so the camera + QA can read it.
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { hash3, type V3 } from '../../../engine/voxel/core/math';
import { ROAD_Y, zr } from '../../mcgoldenhour/sets/coast';
import { W } from '../timeline';
import type { PennantString } from '../fx/pennants';
import '../../mcgoldenhour/sets/blocks';

export const ARCH_X = 86;
const span = (x: number, t?: string, t0?: number): PennantString => t ? ({ a: [x + 0.5, ROAD_Y + 5.6, zr(x) - 5.5], b: [x + 0.5, ROAD_Y + 5.9, zr(x) + 6.5], sag: 0.5, text: t, t0, scale: 1.9 }) : ({ a: [x + 0.5, ROAD_Y + 7.2, zr(x) - 5.5], b: [x + 0.5, ROAD_Y + 7.6, zr(x) + 6.5], sag: 1.2, n: 13 });
/** coast-local pennant strings: three lyric strings at the car's position on each word + plain ones for density */
export const PENNANTS: PennantString[] = [span(97), span(93.5), span(90.4, 'Sittin\'', W.sittin), span(85.6, 'in the', W.in1), span(80.6, 'car,', W.the1 + 0.1), span(76), span(72.5), span(69)];

export function buildStreet(): Grid {
  const g = new Grid('festa');
  const x0 = ARCH_X, zc = Math.round(zr(x0)), y0 = ROAD_Y + 1;
  // the arch: two square pillars at the road edges + a round arch, 2 blocks deep, stone bricks with mossy patches and a keystone
  for (let dz = -7; dz <= 7; dz++) for (let y = y0; y <= y0 + 10; y++) for (let dx = 0; dx <= 1; dx++) {
    const r = Math.hypot(dz, Math.max(0, y - (y0 + 5))), inside = Math.abs(dz) <= 5 && (y < y0 + 5 || r < 5.4);
    if (inside || (y > y0 + 7 && Math.abs(dz) > 6)) continue;
    const id = dz === 0 && y >= y0 + 9 ? B.chiseled_stone_bricks ?? B.stone_bricks! : hash3(dz, y, dx) < 0.25 ? B.mossy_stone_bricks! : B.stone_bricks!;
    g.set(x0 + dx, y, zc + dz, id);
  }
  // bougainvillea pouring over the arch and down the pillars
  for (let dz = -8; dz <= 8; dz++) for (let y = y0 + 3; y <= y0 + 12; y++) for (let dx = -1; dx <= 2; dx++) {
    if (g.get(x0 + dx, y, zc + dz)) continue; const near = !!g.get(x0 + Math.max(0, Math.min(1, dx)), y - 1, zc + dz) || !!g.get(x0 + Math.max(0, Math.min(1, dx)), y + 1, zc + dz);
    const h = hash3(dz, y, dx + 9); if ((near && h < 0.62) || (y > y0 + 9 && h < 0.35)) g.set(x0 + dx, y, zc + dz, h < 0.4 ? B.gh_blossom ?? B.pink_wool! : h < 0.5 ? B.flowering_azalea_leaves ?? B.azalea_leaves! : B.azalea_leaves ?? B.oak_leaves!);
  }
  for (const dz of [-3, 0, 3]) { g.set(x0, y0 + 6 - (dz === 0 ? 0 : 1), zc + dz, B.chain ?? B.iron_bars!); g.set(x0, y0 + 5 - (dz === 0 ? 0 : 1), zc + dz, B.lantern!); }
  // lamp posts that carry the pennant strings (both road edges)
  for (const s of PENNANTS) for (const e of [s.a, s.b] as V3[]) { const x = Math.floor(e[0]), z = Math.round(e[2]); for (let y = y0; y <= Math.round(e[1]); y++) g.put(x, y, z, B.dark_oak_fence ?? B.oak_fence!); g.put(x, Math.round(e[1]) + 1, z, B.lantern!); }
  return g;
}
