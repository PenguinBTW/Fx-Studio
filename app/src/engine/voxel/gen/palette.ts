// Builder palettes (pure): how real MC builders texture a wall — several blocks per role mixed in noise CLUSTERS
// (patches, not salt-and-pepper), darker / mossier near the ground and lighter higher up. A Palette maps roles
// (base, wall, plaster, frame, beam, trim, roof, roofDark, window, accent, path...) to weighted block names;
// pick() resolves a role at a cell deterministically. Presets cover the usual MC styles.
import { B } from '../core/blocks';
import { hash3, vnoise2 } from '../core/math';

export type Weighted = [string, number][];
export type Palette = Record<string, Weighted>;

export const PALETTES: Record<string, Palette> = {
  medieval: {
    base: [['cobble', 4], ['stone', 2], ['andesite', 2], ['mossy_cobble', 2], ['gravel', 0.5]],
    wall: [['stone_bricks', 6], ['cracked_stone_bricks', 1.2], ['mossy_stone_bricks', 1.2], ['andesite', 1], ['cobble', 0.8]],
    plaster: [['white_terracotta', 3], ['calcite', 2.5], ['diorite', 1], ['smooth_stone', 0.6]],
    frame: [['spruce_log', 1]], beam: [['dark_oak_planks', 3], ['spruce_planks', 1]],
    trim: [['spruce_planks', 1]], roof: [['deepslate_tiles', 3], ['slate_roof', 2], ['deepslate_bricks', 1]],
    roofStair: [['slate_roof_stairs', 3], ['deepslate_bricks_stairs', 1]], roofSlab: [['slate_roof_slab', 1]],
    window: [['glass_pane', 1]], shutter: [['spruce_trapdoor', 1]], door: [['spruce_planks', 1]],
    accent: [['bricks', 2], ['mud_bricks', 1]], chimney: [['bricks', 2], ['cobble', 1]],
    path: [['path', 4], ['gravel', 2], ['cobble', 2], ['coarse_dirt', 1], ['mossy_cobble', 1]],
  },
  cherry: {
    base: [['stone_bricks', 3], ['mossy_stone_bricks', 1], ['cobble', 1]],
    wall: [['calcite', 3], ['white_terracotta', 2], ['quartz_bricks', 1]],
    plaster: [['cherry_planks', 3], ['pink_terracotta', 1], ['calcite', 1]],
    frame: [['cherry_log', 1]], beam: [['dark_oak_planks', 1]], trim: [['cherry_planks', 1]],
    roof: [['deepslate_tiles', 2], ['slate_roof', 2], ['polished_deepslate', 1]],
    roofStair: [['slate_roof_stairs', 1]], roofSlab: [['slate_roof_slab', 1]],
    window: [['glass_pane', 1]], shutter: [['cherry_trapdoor', 1]], door: [['cherry_planks', 1]],
    accent: [['pink_concrete', 1], ['cherry_planks', 1]], chimney: [['stone_bricks', 1]],
    path: [['path', 3], ['stone_bricks', 1], ['gravel', 1], ['pink_petals', 1]],
  },
  nordic: {
    base: [['cobble', 3], ['mossy_cobble', 2], ['stone', 1]],
    wall: [['spruce_planks', 4], ['stripped_spruce_log', 2], ['spruce_log', 1]],
    plaster: [['spruce_planks', 2], ['dark_oak_planks', 1]],
    frame: [['dark_oak_log', 1]], beam: [['dark_oak_planks', 1]], trim: [['stripped_spruce_log', 1]],
    roof: [['dark_oak_planks', 2], ['spruce_planks', 1]], roofStair: [['dark_oak_stairs', 2], ['spruce_stairs', 1]], roofSlab: [['dark_oak_slab', 1]],
    window: [['glass_pane', 1]], shutter: [['dark_oak_trapdoor', 1]], door: [['dark_oak_planks', 1]],
    accent: [['red_wool', 1]], chimney: [['cobble', 1]], path: [['path', 3], ['coarse_dirt', 2], ['podzol', 1]],
  },
  desert: {
    base: [['sandstone', 3], ['cut_sandstone', 2]], wall: [['smooth_sandstone', 4], ['cut_sandstone', 2], ['sandstone', 1]],
    plaster: [['white_terracotta', 2], ['smooth_sandstone', 2]], frame: [['stripped_oak_log', 1]], beam: [['oak_planks', 1]], trim: [['cut_sandstone', 1]],
    roof: [['smooth_sandstone', 2], ['orange_terracotta', 1]], roofStair: [['cut_sandstone_stairs', 1]], roofSlab: [['cut_sandstone_slab', 1]],
    window: [['glass_pane', 1]], shutter: [['oak_trapdoor', 1]], door: [['oak_planks', 1]], accent: [['orange_terracotta', 1], ['cyan_terracotta', 1]],
    chimney: [['sandstone', 1]], path: [['sand', 3], ['smooth_sandstone', 1]],
  },
  castle: {
    base: [['deepslate_bricks', 3], ['cobble', 2], ['mossy_cobble', 1], ['polished_deepslate', 1]],
    wall: [['stone_bricks', 5], ['cracked_stone_bricks', 1.5], ['mossy_stone_bricks', 1.2], ['tuff_bricks', 1], ['andesite', 0.6]],
    plaster: [['stone_bricks', 1]], frame: [['polished_deepslate', 1]], beam: [['dark_oak_planks', 1]], trim: [['polished_andesite', 2], ['smooth_stone', 1]],
    roof: [['deepslate_tiles', 3], ['polished_deepslate', 1]], roofStair: [['deepslate_bricks_stairs', 1]], roofSlab: [['deepslate_bricks_slab', 1]],
    window: [['glass_pane', 1]], shutter: [['iron_trapdoor', 1]], door: [['dark_oak_planks', 1]], accent: [['banner_red', 1]],
    chimney: [['cobble', 1]], path: [['stone_bricks', 3], ['cobble', 2], ['gravel', 1], ['mossy_cobble', 1]],
  },
};

/**
 * Resolve a palette role at a cell: weighted choice driven by clustered noise (blocks form 2-4 cell patches),
 * optionally biased toward the first entries near the ground (`yBias`: 0 none .. 1 strong).
 */
export function pick(pal: Palette, role: string, x: number, y: number, z: number, seed = 0, o: { cluster?: number; y0?: number; yBias?: number } = {}): number {
  const list = pal[role] ?? pal.wall!;
  if (list.length === 1) return B[list[0]![0]] ?? B.stone!;
  const c = o.cluster ?? 2.6;
  let v = vnoise2((x + z * 0.7) / c, (y + z * 0.37) / c, seed + 17) * 0.65 + hash3(x, y, z + seed) * 0.35;
  if (o.yBias && o.y0 !== undefined) v *= 1 - o.yBias * Math.max(0, 1 - (y - o.y0) / 6) * 0.6;
  const tot = list.reduce((a, b) => a + b[1], 0); let p = v * tot;
  for (const [n, w] of list) { if ((p -= w) <= 0) return B[n] ?? B.stone!; }
  return B[list[list.length - 1]![0]] ?? B.stone!;
}
/** Role -> block resolver bound to a palette and seed. */
export const resolver = (pal: Palette, seed = 0) => (role: string, x: number, y: number, z: number, o?: { cluster?: number; y0?: number; yBias?: number }) => pick(pal, role, x, y, z, seed, o);
