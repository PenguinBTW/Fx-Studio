// Terrain (pure): composable height fields (base + rolling hills + ridged mountain ring + carved rivers / lakes +
// flattened plots, blended), biome map, layered fill with water, dense MC ground cover + trees per biome, a biome tint
// colour for the grass colour map, and a coarse LOD ring (scale-N voxels) so the world reaches the horizon.
import { Grid } from '../core/grid';
import { B, FLOWERS } from '../core/blocks';
import { fbm2, ridge2, hash2, clamp, smooth, rng } from '../core/math';
import { tree, type TreeKind } from './trees';

export type Biome = 'meadow' | 'flowers' | 'forest' | 'cherry' | 'birch' | 'taiga' | 'snowy' | 'beach' | 'mountain' | 'riverbank' | 'park' | 'city';
export interface HeightOpts {
  seed?: number; base: number;
  hills?: { amp: number; scale: number };
  /** ridged mountains rising beyond radius r0 from centre (reaching amp at r1) */
  mountains?: { c: [number, number]; r0: number; r1: number; amp: number; scale?: number };
  /** carved river: polyline (xz), half width, bed depth below water */
  rivers?: { path: [number, number][]; width: number; depth: number; bank?: number }[];
  lakes?: { c: [number, number]; r: number; depth: number }[];
  /** flatten zones: rect [x0,z0,x1,z1] at height h, blended over `blend` blocks */
  flats?: { rect: [number, number, number, number]; h: number; blend?: number }[];
  /** terraces (MC farm hills): step height */
  terrace?: number;
  water?: number;
}
const segDist = (x: number, z: number, a: [number, number], b: [number, number]) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export function riverDist(x: number, z: number, path: [number, number][]) { let d = 1e9; for (let i = 0; i < path.length - 1; i++) d = Math.min(d, segDist(x, z, path[i]!, path[i + 1]!)); return d; }

/** Build a height function (float; floor it for block tops). */
export function heightField(o: HeightOpts) {
  const s = o.seed ?? 1, water = o.water ?? o.base - 2;
  return (x: number, z: number) => {
    let h = o.base;
    if (o.hills) h += (fbm2(x / o.hills.scale, z / o.hills.scale, s, 5) - 0.5) * 2 * o.hills.amp;
    if (o.mountains) { const m = o.mountains, d = Math.hypot(x - m.c[0], z - m.c[1]), k = smooth(m.r0, m.r1, d); if (k > 0) h += k * (ridge2(x / (m.scale ?? 90), z / (m.scale ?? 90), s + 7, 5) * 0.75 + 0.25) * m.amp; }
    if (o.terrace) h = Math.round(h / o.terrace) * o.terrace + (h % o.terrace) * 0.15;
    for (const f of o.flats ?? []) { const [x0, z0, x1, z1] = f.rect, bl = f.blend ?? 8; const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1), d = Math.hypot(dx, dz); const k = 1 - smooth(0, bl, d); h = h + (f.h - h) * k; }
    for (const r of o.rivers ?? []) { const d = riverDist(x, z, r.path), bank = r.bank ?? 6; if (d < r.width + bank) { const k = 1 - smooth(r.width * 0.6, r.width + bank, d); h = Math.min(h, h + (water - r.depth + 0.5 - h) * k); } }
    for (const l of o.lakes ?? []) { const d = Math.hypot(x - l.c[0], z - l.c[1]); if (d < l.r + 6) { const k = 1 - smooth(l.r * 0.5, l.r + 6, d); h = Math.min(h, h + (water - l.depth - h) * k); } }
    return h;
  };
}

export interface BiomeDef { top: number; under: number; deep: number; plants: [string, number][]; density: number; trees: [TreeKind, number, number][]; treeDensity: number; tint: [number, number, number]; petals?: number }
export const BIOMES: Record<Biome, BiomeDef> = {
  meadow: { top: B.grass!, under: B.dirt!, deep: B.stone!, plants: [['short_grass', 8], ['tall_grass', 2], ['poppy', 0.6], ['dandelion', 0.6], ['oxeye_daisy', 0.5], ['azure_bluet', 0.5], ['cornflower', 0.3]], density: 0.5, trees: [['oak', 3, 1], ['fancy_oak', 1, 1.3]], treeDensity: 0.004, tint: [0.56, 0.84, 0.36] },
  flowers: { top: B.grass!, under: B.dirt!, deep: B.stone!, plants: [['short_grass', 3], ...FLOWERS.map((f) => [f, 1] as [string, number])], density: 0.75, trees: [['birch', 1, 1]], treeDensity: 0.001, tint: [0.58, 0.86, 0.38] },
  forest: { top: B.grass!, under: B.dirt!, deep: B.stone!, plants: [['short_grass', 6], ['fern', 3], ['sweet_berry_bush', 0.4], ['red_mushroom', 0.2], ['brown_mushroom', 0.2], ['lily_of_the_valley', 0.4]], density: 0.5, trees: [['oak', 3, 1.2], ['fancy_oak', 2, 1.4], ['birch', 2, 1.1], ['bush', 2, 1]], treeDensity: 0.028, tint: [0.44, 0.72, 0.3] },
  cherry: { top: B.grass!, under: B.dirt!, deep: B.stone!, plants: [['short_grass', 4], ['pink_petals', 4], ['tulip_pink', 0.6], ['allium', 0.5], ['tulip_white', 0.4]], density: 0.65, trees: [['cherry', 3, 1.3], ['cherry', 1, 1.8]], treeDensity: 0.012, tint: [0.6, 0.86, 0.42], petals: 0.35 },
  birch: { top: B.grass!, under: B.dirt!, deep: B.stone!, plants: [['short_grass', 6], ['tall_grass', 2], ['oxeye_daisy', 0.6], ['lily_of_the_valley', 0.5]], density: 0.55, trees: [['birch', 4, 1.1]], treeDensity: 0.02, tint: [0.62, 0.82, 0.4] },
  taiga: { top: B.podzol!, under: B.dirt!, deep: B.stone!, plants: [['fern', 5], ['sweet_berry_bush', 1], ['short_grass', 2]], density: 0.35, trees: [['spruce', 4, 1.2], ['spruce', 1, 1.8]], treeDensity: 0.025, tint: [0.4, 0.62, 0.36] },
  snowy: { top: B.snowy_grass!, under: B.dirt!, deep: B.stone!, plants: [['fern', 1]], density: 0.04, trees: [['spruce', 3, 1.2]], treeDensity: 0.012, tint: [0.5, 0.7, 0.5] },
  beach: { top: B.sand!, under: B.sand!, deep: B.sandstone!, plants: [['dead_bush', 0.2], ['sugar_cane', 0.4]], density: 0.03, trees: [], treeDensity: 0, tint: [0.56, 0.8, 0.4] },
  mountain: { top: B.stone!, under: B.stone!, deep: B.stone!, plants: [], density: 0, trees: [['spruce', 1, 1]], treeDensity: 0.003, tint: [0.5, 0.7, 0.45] },
  riverbank: { top: B.grass!, under: B.dirt!, deep: B.clay!, plants: [['short_grass', 4], ['sugar_cane', 1.5], ['blue_orchid', 0.6], ['tall_grass', 2]], density: 0.5, trees: [['oak', 1, 1]], treeDensity: 0.004, tint: [0.5, 0.82, 0.4] },
  park: { top: B.grass!, under: B.dirt!, deep: B.stone!, plants: [['short_grass', 6], ['poppy', 0.8], ['dandelion', 0.8], ['tulip_red', 0.6], ['tulip_orange', 0.5], ['azure_bluet', 0.5], ['pink_petals', 1]], density: 0.55, trees: [['cherry', 2, 1.1], ['oak', 2, 1.1], ['azalea', 1, 1]], treeDensity: 0.012, tint: [0.56, 0.86, 0.38], petals: 0.1 },
  city: { top: B.grass!, under: B.dirt!, deep: B.stone!, plants: [['short_grass', 4]], density: 0.3, trees: [], treeDensity: 0, tint: [0.55, 0.82, 0.38] },
};

export interface FillOpts {
  rect: [number, number, number, number];
  height: (x: number, z: number) => number;
  biome: (x: number, z: number, h: number) => Biome;
  water?: number;
  /** blocks of fill below the surface (default 5) */
  depth?: number;
  /** skip columns (they stay empty: e.g. city plots filled by the city generator) */
  skip?: (x: number, z: number) => boolean;
  /** snow-cap height (stone + snow above this) */
  snowLine?: number;
  seed?: number;
}
/** Fill terrain columns + water. */
export function fillTerrain(g: Grid, o: FillOpts) {
  const [x0, z0, x1, z1] = o.rect, depth = o.depth ?? 5, water = o.water ?? -1e9;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (o.skip?.(x, z)) continue;
    const hf = o.height(x, z), h = Math.floor(hf), bi = BIOMES[o.biome(x, z, h)]!;
    const underWater = h < water;
    for (let y = h - depth; y <= h; y++) {
      let id = y === h ? bi.top : y > h - 3 ? bi.under : bi.deep;
      if (underWater && y >= h - 1) id = hash2(x, z, 9) < 0.5 ? B.sand! : B.gravel!;
      if (o.snowLine !== undefined && h > o.snowLine + hash2(x, z, 5) * 6) id = y === h ? B.snow! : B.stone!;
      g.set(x, y, z, id);
    }
    if (underWater) for (let y = h + 1; y <= water; y++) g.set(x, y, z, B.water!);
  }
}
export interface ScatterOpts extends FillOpts { plantScale?: number; treeScale?: number; avoid?: (x: number, z: number) => boolean }
/** Ground cover + trees on every exposed biome top inside rect. Returns tree positions. */
export function scatter(g: Grid, o: ScatterOpts) {
  const [x0, z0, x1, z1] = o.rect, r = rng(o.seed ?? 3), trees: [number, number, number][] = [];
  const pick = (list: [string, number][], v: number) => { const tot = list.reduce((a, b) => a + b[1], 0); let p = v * tot; for (const [n, w] of list) { if ((p -= w) <= 0) return n; } return list[0]![0]; };
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (o.skip?.(x, z) || o.avoid?.(x, z)) continue;
    const h = Math.floor(o.height(x, z)), b = o.biome(x, z, h), bi = BIOMES[b]!;
    if (g.get(x, h, z) !== bi.top || g.get(x, h + 1, z)) continue;
    const v = r();
    if (bi.trees.length && v < bi.treeDensity * (o.treeScale ?? 1)) {
      let tot = 0; for (const t of bi.trees) tot += t[1];
      let p = r() * tot, kind: TreeKind = bi.trees[0]![0], size = bi.trees[0]![2];
      for (const t of bi.trees) { if ((p -= t[1]) <= 0) { kind = t[0]; size = t[2]; break; } }
      tree(g, kind, x, h + 1, z, { size: size * (0.85 + r() * 0.35), seed: x * 31 + z * 17 });
      trees.push([x, h + 1, z]); continue;
    }
    if (v < bi.density * (o.plantScale ?? 1) + bi.treeDensity) {
      const n = pick(bi.plants, r()); const id = B[n]; if (id) g.set(x, h + 1, z, id);
    } else if (bi.petals && r() < bi.petals) g.set(x, h + 1, z, B.pink_petals!);
  }
  return trees;
}
/** Scale-N coarse terrain for the far ring (one coarse voxel = N blocks; mesh it with group scale N). */
export function coarseTerrain(o: { rect: [number, number, number, number]; scale: number; height: (x: number, z: number) => number; biome: (x: number, z: number, h: number) => Biome; hole?: [number, number, number, number]; water?: number; snowLine?: number; trees?: number }) {
  const g = new Grid(), N = o.scale, [x0, z0, x1, z1] = o.rect, r = rng(77);
  for (let X = Math.floor(x0 / N); X <= Math.floor(x1 / N); X++) for (let Z = Math.floor(z0 / N); Z <= Math.floor(z1 / N); Z++) {
    const wx = X * N + N / 2, wz = Z * N + N / 2;
    if (o.hole && wx >= o.hole[0] && wx <= o.hole[2] && wz >= o.hole[1] && wz <= o.hole[3]) continue;
    const h = o.height(wx, wz), H = Math.floor(h / N), b = BIOMES[o.biome(wx, wz, Math.floor(h))]!;
    const water = o.water !== undefined ? Math.floor(o.water / N) : -1e9;
    for (let y = H - 2; y <= H; y++) {
      let id = y === H ? b.top : b.under;
      if (o.snowLine !== undefined && h > o.snowLine) id = y === H ? B.snow! : B.stone!;
      if (h < (o.water ?? -1e9)) id = B.sand!;
      g.set(X, y, Z, id);
    }
    for (let y = H + 1; y <= water; y++) g.set(X, y, Z, B.water!);
    if (o.trees && b.treeDensity > 0.005 && r() < Math.min(0.6, b.treeDensity * (o.trees ?? 1) * N * N) && h > (o.water ?? -1e9) + 1) {
      const leaf = b === BIOMES.taiga || b === BIOMES.snowy ? B.spruce_leaves! : b === BIOMES.cherry ? B.cherry_leaves! : B.oak_leaves!;
      g.set(X, H + 1, Z, leaf); if (r() < 0.4) g.set(X, H + 2, Z, leaf);
    }
  }
  return g;
}
/** Grass colour for the tint map. */
export function biomeTint(biome: (x: number, z: number) => Biome, x: number, z: number): [number, number, number] {
  const c = BIOMES[biome(x, z)]!.tint; const n = (fbm2(x / 60, z / 60, 99, 3) - 0.5) * 0.1;
  return [c[0] + n, c[1] + n * 0.5, c[2] + n * 0.3];
}
