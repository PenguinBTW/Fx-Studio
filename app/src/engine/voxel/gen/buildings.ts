// Detailed MC builds (pure), the way survival builders do them: palette-mixed walls, stone foundation, timber
// framing (log posts + beam belts), jettied upper floors on stair corbels, recessed windows with open trapdoor
// shutters, sills + flower boxes, lit / unlit windows, steep layered stair roofs with overhang, dormers, gable
// windows, ridge caps, chimneys, hanging door lanterns. Plus round towers with cone roofs, churches with buttresses
// and stained glass, arched bridges, market stalls, fountains and wells.
import { Grid } from '../core/grid';
import { B } from '../core/blocks';
import { rng, type Rng } from '../core/math';
import { PALETTES, resolver, type Palette } from './palette';

const FACE = { px: 0, nx: 1, pz: 2, nz: 3 };
const stairUp = (f: number) => f | 4;
export interface HouseOpts { x0: number; z0: number; x1: number; z1: number; y0: number; floors: number; style?: string; seed?: number; lit?: number; jetty?: boolean; dormers?: boolean; chimney?: boolean; door?: 0 | 1 | 2 | 3 }
/** Timber-frame / stone house; returns the roof ridge y. Footprint inclusive [x0..x1] x [z0..z1]. */
export function house(g: Grid, o: HouseOpts): number {
  const pal: Palette = PALETTES[o.style ?? 'medieval']!, r = rng(o.seed ?? (o.x0 * 31 + o.z0 * 17));
  const P = resolver(pal, o.seed ?? 3), lit = o.lit ?? 0.4, fh = 4;
  const { x0, z0, x1, z1, y0 } = o, w = x1 - x0, d = z1 - z0, alongX = w >= d;
  const door = o.door ?? (alongX ? FACE.nz : FACE.nx);
  // foundation (1 wider) + ground slab
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) { g.set(x, y0, z, P('base', x, y0, z)); g.set(x, y0 - 1, z, P('base', x, y0 - 1, z)); }
  let top = y0;
  for (let f = 0; f < o.floors; f++) {
    const jet = o.jetty !== false && f > 0 ? 1 : 0;
    const ax0 = alongX ? x0 : x0 - jet, ax1 = alongX ? x1 : x1 + jet, az0 = alongX ? z0 - jet : z0, az1 = alongX ? z1 + jet : z1;
    const yb = y0 + 1 + f * fh;
    for (let y = yb; y < yb + fh; y++) {
      const ly = y - yb;
      for (let x = ax0; x <= ax1; x++) for (let z = az0; z <= az1; z++) {
        const onX = x === ax0 || x === ax1, onZ = z === az0 || z === az1;
        if (!onX && !onZ) { if (ly === 0) g.set(x, y - 1 + (f === 0 ? 1 : 0), z, B.spruce_planks!); g.set(x, y, z, 0); continue; }
        const corner = onX && onZ, along = onZ ? x - ax0 : z - az0, len = onZ ? ax1 - ax0 : az1 - az0;
        const post = corner || (f > 0 && along % 4 === 0), face = onZ ? (z === az0 ? FACE.nz : FACE.pz) : (x === ax0 ? FACE.nx : FACE.px);
        let id: number;
        if (f === 0) id = corner ? P('frame', x, y, z) : P('wall', x, y, z, { y0, yBias: 1 });
        else if (ly === 0) id = P('beam', x, y, z);
        else id = post ? P('frame', x, y, z) : P('plaster', x, y, z);
        const bay = !post && along > 0 && along < len && (f === 0 ? along % 3 === 1 : along % 4 === 2);
        if (bay && (ly === 1 || ly === 2)) id = r() < lit ? (B.window_warm!) : P('window', x, y, z);
        // door on the street face
        if (f === 0 && face === door && Math.abs(along - Math.floor(len / 2)) < 1 && ly < 3) id = ly === 2 ? P('trim', x, y, z) : 0;
        g.set(x, y, z, id, id === B.glass_pane ? 0 : 0);
        // shutters + sills + flower boxes outside windows
        if (bay && ly === 1) {
          const [nx, nz] = face === FACE.px ? [1, 0] : face === FACE.nx ? [-1, 0] : face === FACE.pz ? [0, 1] : [0, -1];
          const [sx, sz] = [-nz, nx];
          const sh = B[pal.shutter![0]![0]] ?? B.spruce_trapdoor!;
          for (const k of [-1, 1]) for (const yy of [y, y + 1]) { const X = x + sx * k + nx, Z = z + sz * k + nz; const hinge = k > 0 ? (sx > 0 ? FACE.nx : sx < 0 ? FACE.px : sz > 0 ? FACE.nz : FACE.pz) : (sx > 0 ? FACE.px : sx < 0 ? FACE.nx : sz > 0 ? FACE.pz : FACE.nz); if (!g.get(X, yy, Z)) g.set(X, yy, Z, sh, 4 | hinge); }
          const sill = B[`${pal.trim![0]![0]}_stairs`] ?? B.spruce_stairs!;
          const fd = face === FACE.px ? FACE.nx : face === FACE.nx ? FACE.px : face === FACE.pz ? FACE.nz : FACE.pz;
          if (!g.get(x + nx, y - 1, z + nz)) g.set(x + nx, y - 1, z + nz, sill, stairUp(fd));
          if (f > 0 && r() < 0.55 && !g.get(x + nx, y - 2, z + nz)) { g.set(x + nx, y - 1, z + nz, B.oak_leaves!); g.set(x + nx, y, z + nz, [B.poppy!, B.dandelion!, B.tulip_pink!, B.cornflower!, B.allium!, B.azure_bluet!][Math.floor(r() * 6)]!); }
        }
      }
    }
    // jetty corbels: upside-down stairs under the overhang
    if (jet) { const yb0 = yb - 1; if (alongX) for (let x = x0; x <= x1; x += 2) { g.put(x, yb0, z0 - 1, B[`${pal.trim![0]![0]}_stairs`] ?? B.spruce_stairs!, stairUp(FACE.pz)); g.put(x, yb0, z1 + 1, B[`${pal.trim![0]![0]}_stairs`] ?? B.spruce_stairs!, stairUp(FACE.nz)); } else for (let z = z0; z <= z1; z += 2) { g.put(x0 - 1, yb0, z, B.spruce_stairs!, stairUp(FACE.px)); g.put(x1 + 1, yb0, z, B.spruce_stairs!, stairUp(FACE.nx)); } }
    top = yb + fh - 1;
  }
  // door: hanging lantern + step
  { const len = alongX ? w : d, mid = Math.floor(len / 2); const [dx, dz, ox, oz] = door === FACE.nz ? [x0 + mid, z0 - 1, 0, -1] : door === FACE.pz ? [x0 + mid, z1 + 1, 0, 1] : door === FACE.nx ? [x0 - 1, z0 + mid, -1, 0] : [x1 + 1, z0 + mid, 1, 0];
    void ox; void oz; g.set(dx, y0, dz, B[`${pal.trim![0]![0]}_slab`] ?? B.spruce_slab!); g.set(dx + (alongX ? 1 : 0), y0 + 3, dz + (alongX ? 0 : 1), B.lantern!, 1); g.put(dx + (alongX ? 1 : 0), y0 + 4, dz + (alongX ? 0 : 1), B.chain!); }
  // ---- roof: steep layered stairs with 1 overhang, gable ends filled, ridge slab
  const jet = o.jetty !== false && o.floors > 1 ? 1 : 0;
  const rx0 = alongX ? x0 - 1 : x0 - 1 - jet, rx1 = alongX ? x1 + 1 : x1 + 1 + jet, rz0 = alongX ? z0 - 1 - jet : z0 - 1, rz1 = alongX ? z1 + 1 + jet : z1 + 1;
  const span = alongX ? rz1 - rz0 : rx1 - rx0, half = Math.floor(span / 2);
  const rs = (x: number, y: number, z: number) => P('roofStair', x, y, z, { cluster: 3 });
  let ridge = top;
  for (let k = 0; k <= half; k++) {
    const y = top + 1 + k;
    if (alongX) for (let x = rx0; x <= rx1; x++) {
      const za = rz0 + k, zb = rz1 - k;
      if (za < zb) { g.set(x, y, za, rs(x, y, za), FACE.pz); g.set(x, y, zb, rs(x, y, zb), FACE.nz); for (let z = za + 1; z < zb; z++) if (x === rx0 + 1 || x === rx1 - 1) g.set(x, y, z, (z + y) % 5 === 0 ? P('beam', x, y, z) : P('plaster', x, y, z)); }
      else if (za === zb) g.set(x, y, za, B[pal.roofSlab![0]![0]] ?? B.slate_roof_slab!);
    }
    else for (let z = rz0; z <= rz1; z++) {
      const xa = rx0 + k, xb = rx1 - k;
      if (xa < xb) { g.set(xa, y, z, rs(xa, y, z), FACE.px); g.set(xb, y, z, rs(xb, y, z), FACE.nx); for (let x = xa + 1; x < xb; x++) if (z === rz0 + 1 || z === rz1 - 1) g.set(x, y, z, (x + y) % 5 === 0 ? P('beam', x, y, z) : P('plaster', x, y, z)); }
      else if (xa === xb) g.set(xa, y, z, B[pal.roofSlab![0]![0]] ?? B.slate_roof_slab!);
    }
    ridge = y;
  }
  // gable window
  { const gy = top + 2; if (alongX) { const cz = Math.round((rz0 + rz1) / 2); g.set(rx0 + 1, gy, cz, B.window_warm!); g.set(rx1 - 1, gy, cz, r() < 0.5 ? B.window_warm! : B.glass_pane!); } else { const cx = Math.round((rx0 + rx1) / 2); g.set(cx, gy, rz0 + 1, B.window_warm!); g.set(cx, gy, rz1 - 1, B.glass_pane!); } }
  // dormer on the street slope
  if (o.dormers !== false && (alongX ? w : d) >= 8) {
    const m = alongX ? Math.round((x0 + x1) / 2) : Math.round((z0 + z1) / 2), yb = top + 2;
    for (let a = -1; a <= 1; a++) for (let h = 0; h < 3; h++) {
      const [X, Z] = alongX ? [m + a, rz0 + 2] : [rx0 + 2, m + a];
      g.set(X, yb + h, Z, h === 2 ? (alongX ? rs(X, yb + h, Z) : rs(X, yb + h, Z)) : a === 0 && h < 2 ? (h === 0 ? B.window_warm! : P('plaster', X, yb + h, Z)) : P('frame', X, yb + h, Z), h === 2 ? (alongX ? FACE.pz : FACE.px) : 0);
    }
  }
  // chimney
  if (o.chimney !== false && r() < 0.8) { const cx = alongX ? x0 + 1 : x1 - 1, cz = alongX ? z1 - 1 : z0 + 1; for (let y = y0 + 1; y <= ridge + 2; y++) g.set(cx, y, cz, P('chimney', cx, y, cz)); g.set(cx, ridge + 3, cz, B.campfire!); }
  return ridge;
}

/** Round stone tower with slit windows, crenellated walk and a cone roof of stairs (+ spire). Returns top y. */
export function roundTower(g: Grid, cx: number, cz: number, y0: number, r0: number, h: number, o: { style?: string; seed?: number; roofH?: number } = {}): number {
  const P = resolver(PALETTES[o.style ?? 'castle']!, o.seed ?? 5);
  for (let y = y0; y < y0 + h; y++) for (let x = Math.floor(cx - r0 - 1); x <= Math.ceil(cx + r0 + 1); x++) for (let z = Math.floor(cz - r0 - 1); z <= Math.ceil(cz + r0 + 1); z++) {
    const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz); if (d > r0) continue;
    if (d > r0 - 1.2) { const slit = (y - y0) % 6 > 2 && (y - y0) % 6 < 5 && Math.abs(Math.sin(Math.atan2(z + 0.5 - cz, x + 0.5 - cx) * 4)) < 0.18; g.set(x, y, z, slit ? (Math.random() < 0 ? 0 : B.window_warm!) : P('wall', x, y, z, { y0, yBias: 1 })); }
    else if ((y - y0) % 6 === 0) g.set(x, y, z, B.spruce_planks!);
  }
  const yt = y0 + h;
  for (let x = Math.floor(cx - r0 - 1); x <= Math.ceil(cx + r0 + 1); x++) for (let z = Math.floor(cz - r0 - 1); z <= Math.ceil(cz + r0 + 1); z++) { const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz); if (d <= r0 + 0.8) { g.set(x, yt, z, P('trim', x, yt, z)); if (d > r0 - 0.3 && (x + z) % 2 === 0) g.set(x, yt + 1, z, P('wall', x, yt + 1, z)); } }
  const rh = o.roofH ?? Math.round(r0 * 2.2);
  for (let k = 0; k <= rh; k++) {
    const rr = (r0 + 0.6) * (1 - k / rh), y = yt + 2 + k;
    for (let x = Math.floor(cx - rr - 1); x <= Math.ceil(cx + rr + 1); x++) for (let z = Math.floor(cz - rr - 1); z <= Math.ceil(cz + rr + 1); z++) {
      const dx = x + 0.5 - cx, dz = z + 0.5 - cz, d = Math.hypot(dx, dz); if (d > rr || d < rr - 1.3) continue;
      const f = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? FACE.nx : FACE.px) : (dz > 0 ? FACE.nz : FACE.pz);
      g.set(x, y, z, P('roofStair', x, y, z), f);
    }
  }
  for (let k = 1; k <= 3; k++) g.set(Math.floor(cx), yt + 2 + rh + k, Math.floor(cz), k === 3 ? B.gold_block! : B.dark_iron_fence!);
  return yt + rh + 5;
}

/** Church: nave with buttresses + stained-glass lancets, steep roof, rose window, bell tower with spire. */
export function church(g: Grid, x0: number, z0: number, len: number, wid: number, y0: number, o: { seed?: number } = {}) {
  const P = resolver(PALETTES.castle!, o.seed ?? 9), x1 = x0 + wid, z1 = z0 + len, H = 11, glass = [B.blue_glass!, B.purple_glass!, B.red_glass!, B.yellow_glass!, B.cyan_glass!];
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) g.set(x, y0, z, P('base', x, y0, z));
  for (let y = y0 + 1; y <= y0 + H; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const e = x === x0 || x === x1 || z === z0 || z === z1; if (!e) { g.set(x, y, z, 0); continue; }
    const along = x === x0 || x === x1 ? z - z0 : x - x0, lancet = along % 4 === 2 && y > y0 + 2 && y < y0 + H - 1;
    g.set(x, y, z, lancet ? glass[(y + along) % glass.length]! : P('wall', x, y, z, { y0, yBias: 1 }));
    if ((x === x0 || x === x1) && along % 4 === 0) for (let k = 0; k < H - 2 - Math.floor((y - y0) / 4); k++) { const X = x === x0 ? x - 1 : x + 1; if (y === y0 + 1) for (let b = 1; b <= 2; b++) g.set(x === x0 ? x - b : x + b, y0 + 1 + k, z, P('trim', x, y, z)); void X; }
  }
  const half = Math.ceil(wid / 2) + 1;
  for (let k = 0; k <= half; k++) for (let z = z0 - 1; z <= z1 + 1; z++) { const y = y0 + H + 1 + k, xa = x0 - 1 + k, xb = x1 + 1 - k; if (xa < xb) { g.set(xa, y, z, P('roofStair', xa, y, z), FACE.px); g.set(xb, y, z, P('roofStair', xb, y, z), FACE.nx); if (z === z0 || z === z1) for (let x = xa + 1; x < xb; x++) g.set(x, y, z, P('wall', x, y, z)); } else if (xa === xb) g.set(xa, y, z, B.deepslate_bricks_slab!); }
  // rose window on the front gable
  const cx = (x0 + x1) / 2, cy = y0 + H - 2; for (let x = x0 + 1; x < x1; x++) for (let y = cy - 3; y <= cy + 3; y++) { const d = Math.hypot(x + 0.5 - cx, y - cy); if (d < 3.2) g.set(x, y, z0, d < 1.2 ? B.yellow_glass! : glass[Math.floor(Math.atan2(y - cy, x + 0.5 - cx) * 2 + 8) % glass.length]!); }
  // bell tower at the back + spire
  const tx = Math.round(cx), tz = z1 + 3; for (let y = y0; y <= y0 + H + 10; y++) for (let x = tx - 2; x <= tx + 2; x++) for (let z = tz - 2; z <= tz + 2; z++) { const e = Math.abs(x - tx) === 2 || Math.abs(z - tz) === 2; if (e) g.set(x, y, z, y > y0 + H + 5 && y < y0 + H + 9 && (x === tx || z === tz) ? 0 : P('wall', x, y, z)); }
  g.set(tx, y0 + H + 7, tz, B.gold_block!);
  for (let k = 0; k < 9; k++) { const rr = 3 - k * 0.34, y = y0 + H + 11 + k; for (let x = tx - 3; x <= tx + 3; x++) for (let z = tz - 3; z <= tz + 3; z++) { const dx = x - tx, dz = z - tz; if (Math.max(Math.abs(dx), Math.abs(dz)) !== Math.round(rr)) continue; g.set(x, y, z, P('roofStair', x, y, z), Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? FACE.nx : FACE.px) : dz > 0 ? FACE.nz : FACE.pz); } }
  g.set(tx, y0 + H + 21, tz, B.gold_block!);
}
/** Arched stone bridge from (xa, za) to (xb, zb) (axis-aligned along x or z), deck at y. */
export function bridge(g: Grid, a: [number, number], b: [number, number], y: number, w = 3, o: { seed?: number; arch?: number } = {}) {
  const P = resolver(PALETTES.medieval!, o.seed ?? 2), alongX = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]), L = alongX ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1]), s = Math.sign(alongX ? b[0] - a[0] : b[1] - a[1]) || 1;
  for (let i = 0; i <= L; i++) for (let k = -w - 1; k <= w + 1; k++) {
    const X = alongX ? a[0] + i * s : a[0] + k, Z = alongX ? a[1] + k : a[1] + i * s;
    const edge = Math.abs(k) === w + 1, arch = Math.round(Math.sin((i / L) * Math.PI) * (o.arch ?? 4));
    for (let yy = y - 1 - Math.max(0, (o.arch ?? 4) - arch); yy <= y - 1; yy++) g.set(X, yy, Z, P('wall', X, yy, Z));
    g.set(X, y, Z, edge ? P('wall', X, y, Z) : P('path', X, y, Z));
    if (edge) { g.set(X, y + 1, Z, B.stone_bricks_wall!); if (i % 8 === 4) { g.set(X, y + 2, Z, B.dark_iron_fence!); g.set(X, y + 3, Z, B.lantern!); } }
  }
}
/** Market stall: plank counter, wool awning stripes, goods. */
export function stall(g: Grid, x: number, z: number, y: number, facing: 0 | 1 | 2 | 3, r: Rng, color = 'red') {
  const along = facing < 2 ? 'z' : 'x';
  for (let a = -1; a <= 1; a++) {
    const X = along === 'x' ? x + a : x, Z = along === 'z' ? z + a : z;
    g.set(X, y, Z, B.barrel!); g.set(X, y + 1, Z, [B.hay!, B.pumpkin!, B.crate!, B.red_mushroom!, B.poppy!][Math.floor(r() * 5)]!);
    for (const yy of [y + 1, y + 2]) if (Math.abs(a) === 1) { const bx = along === 'x' ? X : x + (facing === 0 ? -1 : 1), bz = along === 'z' ? Z : z + (facing === 2 ? -1 : 1); g.set(bx, yy, bz, B.spruce_fence!); }
    for (let k = -1; k <= 1; k++) { const X2 = along === 'x' ? x + a : x + k, Z2 = along === 'z' ? z + a : z + k; g.set(X2, y + 3, Z2, (a + k) & 1 ? B[`${color}_wool`]! : B.white_wool!); }
  }
}
export function fountain(g: Grid, cx: number, cz: number, y: number, r = 4) {
  for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) { const d = Math.hypot(x - cx, z - cz); if (d > r + 0.4) continue; g.set(x, y, z, B.stone_bricks!); if (d > r - 0.8) g.set(x, y + 1, z, B.stone_bricks_slab!); else g.set(x, y + 1, z, B.water!); }
  for (let k = 1; k <= 4; k++) g.set(cx, y + k, cz, k === 4 ? B.sea_lantern! : B.polished_andesite!);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(cx + dx!, y + 3, cz + dz!, B.stone_bricks_stairs!, dx! > 0 ? 1 | 4 : dx! < 0 ? 0 | 4 : dz! > 0 ? 3 | 4 : 2 | 4);
}
export function well(g: Grid, cx: number, cz: number, y: number) {
  for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) { const e = x !== cx || z !== cz; g.set(x, y + 1, z, e ? B.cobble! : B.water!); }
  for (const [x, z] of [[cx - 1, cz - 1], [cx + 1, cz + 1], [cx - 1, cz + 1], [cx + 1, cz - 1]]) { g.set(x!, y + 2, z!, B.oak_fence!); g.set(x!, y + 3, z!, B.oak_fence!); }
  for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) g.set(x, y + 4, z, B.spruce_slab!);
  g.set(cx, y + 3, cz, B.lantern!, 1);
}
