// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// World-building helpers: deterministic value noise, terrain, trees, cottages, lamps, bridges, floating islands.
import { VoxelWorld, B, type BlockDef } from './voxel';

export function hash2(x: number, z: number, s = 0) { const h = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); }
export function vnoise(x: number, z: number, s = 0) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x: number, z: number, s = 0, oct = 4) => { let a = 0, f = 1, w = 0.5, n = 0; for (let i = 0; i < oct; i++) { a += vnoise(x * f, z * f, s + i * 17) * w; n += w; f *= 2; w *= 0.5; } return a / n; };

/** Column of terrain: top block + `depth` filler blocks + stone below. */
export function column(w: VoxelWorld, x: number, z: number, h: number, top: BlockDef, fill = B.dirt!, depth = 3, bottom = 0) {
  for (let y = bottom; y <= h; y++) w.set(x, y, z, y === h ? top : y > h - depth ? fill : B.stone!);
}

export function tree(w: VoxelWorld, x: number, y: number, z: number, s: number, leaves = B.leaves!, log = B.log!) {
  const h = 4 + Math.floor(hash2(x, z, s) * 3);
  for (let i = 0; i < h; i++) w.set(x, y + i, z, log);
  for (let dy = -2; dy <= 1; dy++) {
    const r = dy >= 0 ? 1 : 2;
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.abs(dx) === r && Math.abs(dz) === r && hash2(x + dx, z + dz, dy + s) < 0.6) continue;
      if (!w.has(x + dx, y + h + dy, z + dz)) w.set(x + dx, y + h + dy, z + dz, leaves);
    }
  }
  w.set(x, y + h + 2, z, leaves);
}

/** Cottage: footprint (x0..x0+wx, z0..z0+wz) on ground y; door faces +z; window holes filled with glass; pitched roof along x. */
export function cottage(w: VoxelWorld, x0: number, y: number, z0: number, wx: number, wz: number, wallH: number, o: { wall?: BlockDef; frame?: BlockDef; roof?: BlockDef; floor?: BlockDef; windows?: [number, number, 'z' | 'x' | 'Z' | 'X'][]; door?: number; hollow?: boolean } = {}) {
  const wall = o.wall ?? B.planks!, frame = o.frame ?? B.log!, roof = o.roof ?? B.roof!, floor = o.floor ?? B.planks!;
  for (let x = x0; x <= x0 + wx; x++) for (let z = z0; z <= z0 + wz; z++) {
    w.set(x, y, z, floor);
    const edge = x === x0 || x === x0 + wx || z === z0 || z === z0 + wz;
    const corner = (x === x0 || x === x0 + wx) && (z === z0 || z === z0 + wz);
    for (let yy = y + 1; yy <= y + wallH; yy++) {
      if (edge) w.set(x, yy, z, corner || yy === y + wallH ? frame : wall);
      else if (o.hollow === false) w.set(x, yy, z, wall);
    }
  }
  for (const [a, b, side] of o.windows ?? []) {
    const yy = y + 2;
    for (let d = 0; d < 2; d++) for (let e = 0; e < 2; e++) {
      if (side === 'z') w.set(x0 + a + d, yy + e, z0 + wz, B.glass!);
      if (side === 'Z') w.set(x0 + a + d, yy + e, z0, B.glass!);
      if (side === 'x') w.set(x0 + wx, yy + e, z0 + a + d, B.glass!);
      if (side === 'X') w.set(x0, yy + e, z0 + a + d, B.glass!);
    }
    void b;
  }
  if (o.door !== undefined) { w.set(x0 + o.door, y + 1, z0 + wz, null); w.set(x0 + o.door, y + 2, z0 + wz, null); }
  // gable roof along x, overhang 1
  const half = Math.ceil((wz + 2) / 2);
  for (let i = 0; i <= half; i++) for (let x = x0 - 1; x <= x0 + wx + 1; x++) {
    w.set(x, y + wallH + 1 + i, z0 - 1 + i, roof); w.set(x, y + wallH + 1 + i, z0 + wz + 1 - i, roof);
    if (x === x0 || x === x0 + wx) for (let z = z0 + i; z <= z0 + wz - i; z++) w.set(x, y + wallH + 1 + i, z, wall);
  }
}

export function lamp(w: VoxelWorld, x: number, y: number, z: number, h = 3) { for (let i = 0; i < h; i++) w.set(x, y + i, z, B.log!); w.set(x, y + h, z, B.lantern!); }

/** Floating island: noisy disc with a tapered stalactite underside. Returns top height. */
export function island(w: VoxelWorld, cx: number, cy: number, cz: number, r: number, seed: number, top = B.grass!, deco = true) {
  for (let x = -r - 2; x <= r + 2; x++) for (let z = -r - 2; z <= r + 2; z++) {
    const d = Math.hypot(x, z) / r + (vnoise(x * 0.3, z * 0.3, seed) - 0.5) * 0.35;
    if (d > 1) continue;
    const ht = Math.round((1 - d) * 2 + fbm(x * 0.15, z * 0.15, seed) * 2);
    const depth = Math.round((1 - d * d) * r * 0.9 * (0.7 + vnoise(x * 0.4, z * 0.4, seed + 3) * 0.6));
    for (let y = -depth; y <= ht; y++) w.set(cx + x, cy + y, cz + z, y === ht ? top : y > ht - 2 ? B.dirt! : B.stone!);
    if (deco && top === B.grass && hash2(x, z, seed + 9) > 0.93) w.set(cx + x, cy + ht, cz + z, hash2(x, z, seed) > 0.5 ? B.flowersR! : B.flowersY!);
  }
  return cy + 2;
}
