// Floating islands (pure): an outline (circle / blob / heart) extruded into a grass top over a tapering underside of
// rainbow-ish strata (dirt, terracotta bands, stone, ore glints) with hanging drips, roots and vines, an optional
// waterfall pouring off the edge, and a garden on top (flowers, petals, a tree, lanterns). For diorama hops.
import { Grid } from '../core/grid';
import { B, FLOWERS } from '../core/blocks';
import { fbm2, hash3, rng, type V3 } from '../core/math';
import { tree, type TreeKind } from './trees';

export interface IslandOpts { c: V3; r: number; shape?: 'circle' | 'blob' | 'heart'; depth?: number; seed?: number; tree?: TreeKind | null; waterfall?: boolean; strata?: number[]; garden?: number }
export function island(g: Grid, o: IslandOpts) {
  const r = rng(o.seed ?? 3), [cx, cy, cz] = o.c, R = o.r, D = o.depth ?? Math.round(R * 1.4);
  const inside = (x: number, z: number) => {
    const u = (x - cx) / R, v = (z - cz) / R;
    if (o.shape === 'heart') { const a = u * 1.15, b = -v * 1.15 + 0.25, f = (a * a + b * b - 1) ** 3 - a * a * b * b * b; return f <= 0 ? 1 - Math.min(1, -f * 2) : -1; }
    const n = o.shape === 'blob' ? (fbm2(x / 9, z / 9, (o.seed ?? 3) + 1, 3) - 0.5) * 0.5 : 0; return 1 - Math.hypot(u, v) + n;
  };
  const strata = o.strata ?? [B.dirt!, B.brown_terracotta!, B.orange_terracotta!, B.yellow_terracotta!, B.white_terracotta!, B.stone!, B.andesite!];
  for (let x = Math.floor(cx - R * 1.3); x <= Math.ceil(cx + R * 1.3); x++) for (let z = Math.floor(cz - R * 1.3); z <= Math.ceil(cz + R * 1.3); z++) {
    const k = inside(x, z); if (k < 0) continue;
    const depth = Math.max(1, Math.round(D * Math.sqrt(Math.min(1, k * 1.6)) * (0.75 + hash3(x, 0, z) * 0.5)));
    for (let d = 0; d <= depth; d++) { const y = cy - d; g.set(x, y, z, d === 0 ? B.grass! : strata[Math.min(strata.length - 1, Math.floor((d + fbm2(x / 6, z / 6, 7, 2) * 3) / 2))]!); }
    if (hash3(x, 1, z) < 0.08) { const L = 2 + Math.floor(hash3(x, 2, z) * 5); for (let d = 1; d <= L; d++) g.put(x, cy - depth - d, z, d === L ? B.dripstone! : B.hanging_roots!); }
    const v = r(), garden = o.garden ?? 0.55;
    if (v < garden * 0.45) g.set(x, cy + 1, z, B.short_grass!); else if (v < garden * 0.75) g.set(x, cy + 1, z, B[FLOWERS[Math.floor(r() * FLOWERS.length)]!]!); else if (v < garden) g.set(x, cy + 1, z, B.pink_petals!);
  }
  if (o.tree !== null) tree(g, o.tree ?? 'cherry', Math.round(cx), cy + 1, Math.round(cz), { size: Math.max(1, R / 7), seed: (o.seed ?? 3) * 7 });
  if (o.waterfall) { const ex = Math.round(cx + R * 0.92), ez = Math.round(cz); for (let y = cy; y > cy - D - 30; y--) g.set(ex, y, ez, B.water!); for (let x = Math.round(cx); x < ex; x++) g.set(x, cy, ez, B.water!); }
  for (const a of [0.3, 2.4, 4.1]) { const lx = Math.round(cx + Math.cos(a) * R * 0.7), lz = Math.round(cz + Math.sin(a) * R * 0.7); if (inside(lx, lz) > 0.1) { g.set(lx, cy + 1, lz, B.spruce_fence!); g.set(lx, cy + 2, lz, B.lantern!); } }
}
