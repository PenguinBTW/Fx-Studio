// MC-style trees (pure): oak (round blob + side branches), fancy oak (branching), birch, spruce (tiered cone),
// cherry (diagonal branches + wide flat canopy), jungle-ish giant, bushes. Leaves only fill empty cells; trunks
// overwrite plants. `size` scales everything (1 = vanilla-ish, 2-3 = monumental).
import { Grid } from '../core/grid';
import { B } from '../core/blocks';
import { rng, type Rng } from '../core/math';

export type TreeKind = 'oak' | 'fancy_oak' | 'birch' | 'spruce' | 'cherry' | 'jungle' | 'dark_oak' | 'azalea' | 'bush';
const leafBlob = (g: Grid, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, leaf: number, r: Rng, holes = 0.12) => {
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
    const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + ((z + 0.5 - cz) / rz) ** 2;
    if (d <= 1 && !(d > 0.6 && r() < holes)) g.put(x, y, z, leaf);
  }
};
const trunk = (g: Grid, x: number, y0: number, z: number, h: number, log: number, w = 1) => { for (let y = y0; y < y0 + h; y++) for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) g.set(x + a, y, z + b, log); };
function branch(g: Grid, x: number, y: number, z: number, dx: number, dz: number, len: number, rise: number, log: number): [number, number, number] {
  let px = x, py = y, pz = z;
  for (let i = 1; i <= len; i++) { px = Math.round(x + dx * i); pz = Math.round(z + dz * i); py = Math.round(y + rise * i); g.set(px, py, pz, log, Math.abs(dx) > Math.abs(dz) ? 1 : 2); }
  return [px, py, pz];
}

/** Plant a tree whose trunk starts at (x, y, z) (y = first block above the ground). Returns the top y. */
export function tree(g: Grid, kind: TreeKind, x: number, y: number, z: number, o: { size?: number; seed?: number } = {}): number {
  const s = o.size ?? 1, r = rng(o.seed ?? (x * 73856093) ^ (z * 19349663));
  switch (kind) {
    case 'oak': {
      const h = Math.round((4 + r() * 2) * s); trunk(g, x, y, z, h, B.oak_log!);
      leafBlob(g, x + 0.5, y + h - 0.5, z + 0.5, 2.6 * s, 2.2 * s, 2.6 * s, B.oak_leaves!, r);
      if (s > 1.2) for (let k = 0; k < 3; k++) { const a = r() * 6.28, e = branch(g, x, y + Math.round(h * 0.6), z, Math.cos(a), Math.sin(a), Math.round(2 * s), 0.6, B.oak_log!); leafBlob(g, e[0] + 0.5, e[1] + 1, e[2] + 0.5, 2.0 * s, 1.5 * s, 2.0 * s, B.oak_leaves!, r); }
      return y + h + Math.ceil(2 * s);
    }
    case 'fancy_oak': {
      const h = Math.round((7 + r() * 3) * s), w = s > 1.8 ? 2 : 1; trunk(g, x, y, z, h, B.oak_log!, w);
      const n = 3 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) { const a = (k / n) * 6.28 + r(), e = branch(g, x, y + Math.round(h * (0.45 + r() * 0.4)), z, Math.cos(a), Math.sin(a), Math.round((2 + r() * 2) * s), 0.5, B.oak_log!); leafBlob(g, e[0] + 0.5, e[1] + 1.2, e[2] + 0.5, 2.4 * s, 1.6 * s, 2.4 * s, B.oak_leaves!, r); }
      leafBlob(g, x + 0.5, y + h, z + 0.5, 3 * s, 2.2 * s, 3 * s, B.oak_leaves!, r);
      return y + h + Math.ceil(2.2 * s);
    }
    case 'birch': {
      const h = Math.round((5 + r() * 3) * s); trunk(g, x, y, z, h, B.birch_log!);
      leafBlob(g, x + 0.5, y + h - 1, z + 0.5, 2.1 * s, 2.6 * s, 2.1 * s, B.birch_leaves!, r);
      return y + h + Math.ceil(1.6 * s);
    }
    case 'spruce': {
      const h = Math.round((8 + r() * 5) * s); trunk(g, x, y, z, h, B.spruce_log!, s > 1.8 ? 2 : 1);
      const base = y + Math.round(2 * s);
      for (let yy = base; yy <= y + h + 1; yy++) {
        const k = (yy - base) / Math.max(1, y + h + 1 - base), tier = (yy - base) % 3;
        const rad = Math.max(0.6, (1 - k) * 3.4 * s * (tier === 0 ? 1 : tier === 1 ? 0.75 : 0.55));
        for (let dx = -Math.ceil(rad); dx <= Math.ceil(rad); dx++) for (let dz = -Math.ceil(rad); dz <= Math.ceil(rad); dz++) if (Math.abs(dx) + Math.abs(dz) * 0.9 <= rad + 0.3) g.put(x + dx, yy, z + dz, B.spruce_leaves!);
      }
      g.put(x, y + h + 2, z, B.spruce_leaves!);
      return y + h + 2;
    }
    case 'cherry': {
      const h = Math.round((4 + r() * 2) * s); trunk(g, x, y, z, h, B.cherry_log!, s > 1.8 ? 2 : 1);
      const tips: [number, number, number][] = [[x, y + h, z]];
      const n = 2 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) { const a = (k / n) * 6.28 + r() * 1.2; tips.push(branch(g, x, y + h - 1, z, Math.cos(a), Math.sin(a), Math.round((2.5 + r() * 2) * s), 0.7, B.cherry_log!)); }
      for (const tp of tips) { leafBlob(g, tp[0] + 0.5, tp[1] + 1.2, tp[2] + 0.5, 3.2 * s, 1.7 * s, 3.2 * s, B.cherry_leaves!, r, 0.18); for (let i = 0; i < 6 * s; i++) { const hx = tp[0] + Math.round((r() - 0.5) * 5 * s), hz = tp[2] + Math.round((r() - 0.5) * 5 * s); for (let d = 0; d < 1 + Math.floor(r() * 2 * s); d++) g.put(hx, tp[1] - d, hz, B.cherry_leaves!); } }
      return y + h + Math.ceil(3 * s);
    }
    case 'jungle': {
      const h = Math.round((12 + r() * 6) * s); trunk(g, x, y, z, h, B.jungle_log!, 2);
      for (let k = 0; k < 4; k++) { const a = k * 1.57 + r(); const e = branch(g, x, y + Math.round(h * (0.5 + k * 0.1)), z, Math.cos(a), Math.sin(a), Math.round(3 * s), 0.4, B.jungle_log!); leafBlob(g, e[0] + 0.5, e[1] + 1, e[2] + 0.5, 2.6 * s, 1.4 * s, 2.6 * s, B.jungle_leaves!, r); }
      leafBlob(g, x + 1, y + h, z + 1, 4.2 * s, 2.4 * s, 4.2 * s, B.jungle_leaves!, r);
      for (let i = 0; i < 10; i++) { const vx = x + Math.round((r() - 0.5) * 8 * s), vz = z + Math.round((r() - 0.5) * 8 * s); for (let d = 0; d < 4 + r() * 6; d++) if (!g.get(vx, y + h - 2 - d, vz)) g.set(vx, y + h - 2 - d, vz, B.vine!, Math.floor(r() * 4)); }
      return y + h + 3;
    }
    case 'dark_oak': {
      const h = Math.round((6 + r() * 2) * s); trunk(g, x, y, z, h, B.dark_oak_log!, 2);
      leafBlob(g, x + 1, y + h, z + 1, 4 * s, 2 * s, 4 * s, B.dark_oak_leaves!, r);
      return y + h + 2;
    }
    case 'azalea': { trunk(g, x, y, z, 2, B.oak_log!); leafBlob(g, x + 0.5, y + 2.8, z + 0.5, 2.3 * s, 1.6 * s, 2.3 * s, B.azalea_leaves!, r); return y + 4; }
    case 'bush': default: { leafBlob(g, x + 0.5, y + 0.6, z + 0.5, 1.3 * s, 1.0 * s, 1.3 * s, B.oak_leaves!, r, 0.05); return y + 1; }
  }
}
