// Caves (pure): a lush RAVINE carved through a rock mass along a polyline — a fully enclosed world (walls, floor,
// sky crack) — dressed like MC lush caves: moss walls in patches, glow lichen, glowing cave vines and hanging roots
// from the ceiling ledges, dripstone, azalea + flowers + ferns on a mossy floor around a stream, waterfalls pouring
// from wall openings, and lantern rope bridges spanning the gap.
import { Grid } from '../core/grid';
import { B } from '../core/blocks';
import { fbm2, hash3, rng, type V3 } from '../core/math';
import { riverDist } from './terrain';

export interface RavineOpts {
  path: [number, number][];
  /** floor y, top (opening) y */
  y0: number; y1: number;
  /** half width at mid height */
  width: number;
  /** rock mass box (filled solid first) [x0,z0,x1,z1] */
  mass: [number, number, number, number];
  seed?: number;
  /** keep the top open (crack to the sky / plaza) */
  open?: boolean;
}
export interface RavineOut { bridges: { a: V3; b: V3 }[]; falls: V3[]; floor: (x: number, z: number) => number }

export function ravine(g: Grid, o: RavineOpts): RavineOut {
  const r = rng(o.seed ?? 5), H = o.y1 - o.y0;
  const halfW = (x: number, z: number, y: number) => { const k = (y - o.y0) / H; return o.width * (0.55 + Math.sin(Math.min(1, k * 1.1) * Math.PI) * 0.6) * (0.85 + fbm2(x / 17, (z + y) / 13, (o.seed ?? 5) + 3, 3) * 0.4) * (o.open !== false && k > 0.9 ? 0.45 : 1); };
  // rock mass
  const [mx0, mz0, mx1, mz1] = o.mass;
  for (let x = mx0; x <= mx1; x++) for (let z = mz0; z <= mz1; z++) for (let y = o.y0 - 4; y <= o.y1 - 1; y++) if (!g.get(x, y, z)) g.set(x, y, z, y < o.y0 + 6 ? (hash3(x, y, z) < 0.5 ? B.deepslate! : B.stone!) : hash3(x >> 1, y >> 1, z >> 1) < 0.15 ? B.calcite! : hash3(x, y, z) < 0.2 ? B.andesite! : B.stone!);
  // carve
  const floorY = (x: number, z: number) => o.y0 + Math.floor(fbm2(x / 9, z / 9, (o.seed ?? 5) + 7, 2) * 3);
  for (let x = mx0; x <= mx1; x++) for (let z = mz0; z <= mz1; z++) {
    const d = riverDist(x + 0.5, z + 0.5, o.path); if (d > o.width * 1.3) continue;
    const fy = floorY(x, z);
    for (let y = fy + 1; y <= o.y1 + 1; y++) if (d < halfW(x, z, y)) g.set(x, y, z, 0);
    if (d < o.width * 0.28) { g.set(x, fy, z, B.water!); g.set(x, fy - 1, z, B.clay!); }
    else if (d < halfW(x, z, fy + 1)) g.set(x, fy, z, hash3(x, fy, z) < 0.7 ? B.moss_block! : B.grass!);
  }
  // dressing: walls (moss patches + lichen), ceilings (vines, roots, dripstone), floor (azalea, flowers, ferns, moss carpet)
  const out: RavineOut = { bridges: [], falls: [], floor: floorY };
  for (let x = mx0; x <= mx1; x++) for (let z = mz0; z <= mz1; z++) {
    const d = riverDist(x + 0.5, z + 0.5, o.path); if (d > o.width * 1.4) continue;
    for (let y = o.y0; y <= o.y1; y++) {
      const id = g.get(x, y, z); if (!id || id === B.water) continue;
      const airUp = !g.get(x, y + 1, z), airDown = y > o.y0 && !g.get(x, y - 1, z);
      const airSide = !g.get(x + 1, y, z) || !g.get(x - 1, y, z) || !g.get(x, y, z + 1) || !g.get(x, y, z - 1);
      if (airSide && fbm2(x / 6 + z / 9, y / 5, (o.seed ?? 5) + 11, 2) > 0.52) g.set(x, y, z, B.moss_block!);
      if (airSide && hash3(x, y, z) < 0.035) { for (const [dx, dz, st] of [[1, 0, 1], [-1, 0, 0], [0, 1, 3], [0, -1, 2]] as const) if (!g.get(x + dx, y, z + dz)) { g.set(x + dx, y, z + dz, B.glow_lichen!, st); break; } }
      if (airDown) { const v = r(); if (v < 0.09) { const L = 2 + Math.floor(r() * 7); for (let k = 1; k <= L && !g.get(x, y - k, z); k++) g.set(x, y - k, z, B.cave_vines_lit!); } else if (v < 0.15) g.set(x, y - 1, z, B.hanging_roots!); else if (v < 0.19) g.set(x, y - 1, z, B.dripstone!); }
      if (airUp && (id === B.moss_block || id === B.grass) && y < o.y0 + 6) { const v = r(); if (v < 0.2) g.set(x, y + 1, z, B.moss_carpet!); else if (v < 0.3) g.set(x, y + 1, z, B.fern!); else if (v < 0.36) g.set(x, y + 1, z, [B.azure_bluet!, B.blue_orchid!, B.lily_of_the_valley!, B.allium!][Math.floor(r() * 4)]!); else if (v < 0.38) { g.set(x, y + 1, z, B.azalea_leaves!); g.put(x, y + 2, z, B.azalea_leaves!); } }
    }
  }
  // waterfalls from wall openings + bridges across the gap
  const path = o.path;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i]!, [bx, bz] = path[i + 1]!, mx = (ax + bx) / 2, mz = (az + bz) / 2, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
    // waterfall: find the wall on the +n side at 70% height and pour a column down to the floor
    const fy = o.y0 + Math.floor(H * 0.7);
    for (let k = 2; k < o.width * 2; k++) { const X = Math.round(mx + nx * k), Z = Math.round(mz + nz * k); if (g.get(X, fy, Z)) { for (let y = fy; y >= floorY(X, Z); y--) { g.set(X, y, Z, B.water!); g.set(X - Math.round(nx), y, Z - Math.round(nz), y > floorY(X, Z) + 1 ? B.water! : B.water!); } out.falls.push([X, fy, Z]); break; } }
    // bridge at 55% height
    const by = o.y0 + Math.floor(H * 0.55); let a: V3 | null = null, b: V3 | null = null;
    for (let k = 0; k < o.width * 2; k++) { const X = Math.round(mx - nx * k), Z = Math.round(mz - nz * k); if (g.get(X, by, Z)) { a = [X, by, Z]; break; } }
    for (let k = 0; k < o.width * 2; k++) { const X = Math.round(mx + nx * k), Z = Math.round(mz + nz * k); if (g.get(X, by, Z)) { b = [X, by, Z]; break; } }
    if (a && b) {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]));
      for (let s = 0; s <= n; s++) { const u = s / n, X = Math.round(a[0] + (b[0] - a[0]) * u), Z = Math.round(a[2] + (b[2] - a[2]) * u), sag = Math.round(Math.sin(u * Math.PI) * -2), Y = by + sag;
        for (const w of [-1, 0, 1]) { const XX = X + Math.round(-(b[2] - a[2]) / n * w), ZZ = Z + Math.round((b[0] - a[0]) / n * w); g.set(XX, Y, ZZ, B.spruce_slab!, 1); if (Math.abs(w) === 1) { g.set(XX, Y + 1, ZZ, B.spruce_fence!); if (s % 5 === 2) { g.set(XX, Y + 2, ZZ, B.chain!); g.set(XX, Y + 3, ZZ, B.lantern!); } } } }
      out.bridges.push({ a, b });
    }
  }
  return out;
}
