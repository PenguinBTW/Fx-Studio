// Voxel tile library: procedural 16x16 pixel-art tiles (our own art, MC-style palettes) painted into RGBA8 albedo +
// emissive arrays. Pure TS (no DOM) so compose-time tools and QA can read colours. Animated tiles occupy `frames`
// consecutive layers of the GPU texture array. Projects add tiles with TILES.add(name, painter, opts).
import { hash3 } from './math';

export const TS = 16;
export type C3 = [number, number, number];
export const hex = (h: number): C3 => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
export const mixc = (a: C3, b: C3, k: number): C3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const mulc = (a: C3, k: number): C3 => [a[0] * k, a[1] * k, a[2] * k];

export class Tile {
  px = new Uint8Array(TS * TS * 4);
  em = new Uint8Array(TS * TS * 4);
  constructor(public name: string, public seed: number, public frame = 0, public frames = 1) {}
  r(x: number, y: number, k = 0) { return hash3(x + k * 31, y - k * 17, this.seed); }
  set(x: number, y: number, c: C3, a = 255) {
    if (x < 0 || y < 0 || x >= TS || y >= TS) return;
    const i = (y * TS + x) * 4; this.px[i] = cl(c[0]); this.px[i + 1] = cl(c[1]); this.px[i + 2] = cl(c[2]); this.px[i + 3] = a;
  }
  get(x: number, y: number): C3 { const i = (y * TS + x) * 4; return [this.px[i]!, this.px[i + 1]!, this.px[i + 2]!]; }
  a(x: number, y: number) { return this.px[(y * TS + x) * 4 + 3]!; }
  alpha(x: number, y: number, a: number) { this.px[(y * TS + x) * 4 + 3] = a; }
  clear() { this.px.fill(0); }
  emit(x: number, y: number, c: C3) { if (x < 0 || y < 0 || x >= TS || y >= TS) return; const i = (y * TS + x) * 4; this.em[i] = cl(c[0]); this.em[i + 1] = cl(c[1]); this.em[i + 2] = cl(c[2]); this.em[i + 3] = 255; }
  shade(x: number, y: number, k: number) { const c = this.get(x, y); this.set(x, y, mulc(c, k), this.a(x, y)); }
  emitFromAlbedo(gain = 1) { for (let i = 0; i < TS * TS; i++) { this.em[i * 4] = cl(this.px[i * 4]! * gain); this.em[i * 4 + 1] = cl(this.px[i * 4 + 1]! * gain); this.em[i * 4 + 2] = cl(this.px[i * 4 + 2]! * gain); this.em[i * 4 + 3] = 255; } }
}
export type Painter = (t: Tile) => void;

// ---------------------------------------------------------------- painting helpers
export function noise(t: Tile, pal: number[], clump = 0.45) {
  const P = pal.map(hex);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const v = t.r(x, y) * (1 - clump) + t.r(x >> 1, y >> 1, 3) * clump;
    t.set(x, y, P[Math.min(P.length - 1, Math.floor(v * P.length))]!);
  }
}
export function blotch(t: Tile, col: number, n: number, k = 5) {
  for (let i = 0; i < n; i++) {
    const cx = Math.floor(t.r(i, 99, k) * TS), cy = Math.floor(t.r(99, i, k) * TS), s = 1 + Math.floor(t.r(i, i, k + 1) * 2);
    for (let y = 0; y < s; y++) for (let x = 0; x < s + 1; x++) if (t.r(cx + x, cy + y, k + 2) < 0.75) t.set((cx + x) % TS, (cy + y) % TS, hex(col), t.a((cx + x) % TS, (cy + y) % TS) || 255);
  }
}
export function bricks(t: Tile, bw: number, bh: number, pal: number[], mortar: number, o: { offset?: number; bevel?: boolean } = {}) {
  const P = pal.map(hex), M = hex(mortar), off = o.offset ?? bw / 2;
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const row = Math.floor(y / bh), xo = (x + (row % 2) * off) % TS, col = Math.floor(xo / bw);
    let c = mulc(P[Math.floor(hash3(row, col, t.seed) * P.length)]!, 0.9 + t.r(x, y) * 0.2);
    if (o.bevel !== false) { if (y % bh === 0) c = mulc(c, 1.08); if (xo % bw === 0) c = mulc(c, 1.05); }
    if (y % bh === bh - 1 || xo % bw === bw - 1) c = mulc(M, 0.92 + t.r(x, y, 4) * 0.14);
    t.set(x, y, c);
  }
}
export function planks(t: Tile, pal: number[], seam: number) {
  const P = pal.map(hex), S = hex(seam);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const board = y >> 2, cut = Math.floor(hash3(board, 7, t.seed) * 12) + 2;
    let c = mulc(P[Math.floor(hash3(board, x > cut ? 1 : 0, t.seed) * P.length)]!, 0.92 + 0.12 * hash3(x >> 2, y, t.seed + 3) + (t.r(x, y) - 0.5) * 0.06);
    if ((y & 3) === 3) c = S; else if (x === cut) c = mulc(S, 1.1); else if ((y & 3) === 0) c = mulc(c, 1.06);
    if (t.r(x, y, 9) < 0.06) c = mulc(c, 0.85);
    t.set(x, y, c);
  }
}
export function logSide(t: Tile, pal: number[], dark: number, stripes = 0.22) {
  const P = pal.map(hex), D = hex(dark);
  for (let x = 0; x < TS; x++) {
    const stripe = hash3(x, 0, t.seed);
    for (let y = 0; y < TS; y++) {
      let c = P[Math.min(P.length - 1, Math.floor((stripe * 0.7 + t.r(x, y >> 2) * 0.3) * P.length))]!;
      if (stripe < stripes && t.r(x, y, 2) < 0.8) c = D;
      t.set(x, y, mulc(c, 0.94 + t.r(x, y, 5) * 0.12));
    }
  }
}
export function birchSide(t: Tile) {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    let c = mulc(hex(0xd8d6cc), 0.94 + t.r(x, y) * 0.1);
    const band = hash3(0, y >> 1, t.seed) < 0.18, fleck = hash3(x >> 1, y, t.seed + 2) < 0.08;
    if ((band && t.r(x, y, 3) < 0.7) || fleck) c = hex(t.r(x, y, 4) < 0.5 ? 0x2c2a26 : 0x45423b);
    t.set(x, y, c);
  }
}
export function logTop(t: Tile, bark: number, ring: number[], ringDark: number) {
  const R = ring.map(hex), RD = hex(ringDark), B = hex(bark);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    t.set(x, y, mulc(d > 6.6 ? B : Math.floor(d) % 2 === 0 ? RD : R[Math.floor(t.r(x, y) * R.length)]!, 0.95 + t.r(x, y, 3) * 0.1));
  }
}
export function leaves(t: Tile, pal: number[], holes = 0.22) {
  noise(t, pal, 0.55);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { if (t.r(x, y, 7) < holes) t.alpha(x, y, 0); else if (t.r(x, y, 8) < 0.12) t.shade(x, y, 0.72); }
}
export function bevelBlock(t: Tile, base: number, hi: number, lo: number, speck?: number) {
  const B = hex(base), Hh = hex(hi), L = hex(lo);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    let c = mulc(B, 0.95 + t.r(x, y) * 0.1);
    if (speck !== undefined && t.r(x, y, 2) < 0.07) c = hex(speck);
    if (x === 0 || y === 0) c = Hh; if (x === TS - 1 || y === TS - 1) c = L;
    if ((x === 1 || y === 1) && x < 15 && y < 15) c = mixc(c, Hh, 0.5);
    t.set(x, y, c);
  }
}
export function frame(t: Tile, col: number, w = 1) { const C = hex(col); for (let i = 0; i < TS; i++) for (let k = 0; k < w; k++) { t.set(i, k, C); t.set(i, TS - 1 - k, C); t.set(k, i, C); t.set(TS - 1 - k, i, C); } }
export function emitAll(t: Tile, k: number) { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) if (t.a(x, y)) t.emit(x, y, mulc(t.get(x, y), k)); }
export function moss(t: Tile, thr: number, bias: (x: number, y: number) => number) {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const m = hash3(x >> 2, y >> 1, t.seed + 1) * 0.55 + t.r(x, y, 2) * 0.45 + bias(x, y);
    if (m > thr) t.set(x, y, hex([0x557a2c, 0x4a6b26, 0x638c34, 0x6f9a3c][Math.floor(t.r(x, y, 3) * 4)]!));
  }
}
function cobblePaint(t: Tile, base: number, crack: number) {
  const cells = Array.from({ length: 9 }, (_, i) => [t.r(i, 1, 1) * 16, t.r(1, i, 2) * 16, 0.75 + t.r(i, i, 3) * 0.45] as const);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    let d1 = 1e9, d2 = 1e9, k = 0;
    for (let i = 0; i < cells.length; i++) for (const ox of [-16, 0, 16]) for (const oy of [-16, 0, 16]) {
      const c = cells[i]!, d = Math.hypot(x - c[0] - ox, y - c[1] - oy);
      if (d < d1) { d2 = d1; d1 = d; k = i; } else if (d < d2) d2 = d;
    }
    const cc = cells[k]!;
    let c = mulc(hex(base), cc[2] * (0.92 + t.r(x, y) * 0.16));
    if (d2 - d1 < 1.1) c = hex(crack); else if (d2 - d1 < 2 && y < cc[1]) c = mulc(c, 1.12);
    t.set(x, y, c);
  }
}
/** Lit / unlit window pane with mullions (losermc). */
export function windowTile(t: Tile, glow: number[] | null, frameCol: number, curtain?: number) {
  const F = hex(frameCol);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    let c: C3; let e: C3 | null = null;
    if (glow) {
      const g = glow.map(hex);
      c = mulc(mixc(g[0]!, g[1]!, y / 15), 0.93 + t.r(x, y) * 0.12); e = c;
      if (curtain !== undefined && (x < 4 || x > 11) && y > 1) { c = mulc(hex(curtain), 0.9 + t.r(x, y, 2) * 0.15); e = mulc(c, 0.55); }
    } else {
      c = mixc(hex(0x1a2436), hex(0x2c3d58), (x + 15 - y) / 30);
      if (Math.abs(x - y - 3) < 1.2 || Math.abs(x - y + 5) < 0.8) c = hex(0x4a6288);
    }
    if (x === 0 || y === 0 || x === 15 || y === 15 || x === 7 || x === 8 || y === 7) { c = mulc(F, 0.9 + t.r(x, y, 3) * 0.2); e = null; }
    t.set(x, y, c); if (e) t.emit(x, y, e);
  }
}
/** Transparent sprite helpers (plants). */
function stem(t: Tile, x: number, y0: number, y1: number, col: number[]) { for (let y = y0; y <= y1; y++) t.set(x, y, hex(col[Math.floor(t.r(x, y, 11) * col.length)]!)); }
function blades(t: Tile, cols: number[], n: number, hMin: number, hMax: number, k = 0) {
  for (let i = 0; i < n; i++) {
    let x = 1 + Math.floor(t.r(i, k, 21) * 14); const h = hMin + Math.floor(t.r(k, i, 22) * (hMax - hMin + 1));
    for (let y = 0; y < h; y++) { if (y > h * 0.55 && t.r(i, y, 23) < 0.35) x += t.r(i, y, 24) < 0.5 ? -1 : 1; x = Math.max(0, Math.min(15, x)); t.set(x, 15 - y, mulc(hex(cols[Math.floor(t.r(x, y, 25) * cols.length)]!), y < 2 ? 0.75 : 1)); }
  }
}
function flowerHead(t: Tile, cx: number, cy: number, petal: number[], centre: number, r = 1) {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.abs(dx) + Math.abs(dy) > r + 0.5 && r > 1) continue; t.set(cx + dx, cy + dy, hex(petal[(Math.abs(dx) + Math.abs(dy)) % petal.length]!)); }
  t.set(cx, cy, hex(centre));
}
function flower(t: Tile, petal: number[], centre: number, h = 9, r = 1, leafCol = 0x3f8028) {
  stem(t, 7, 15 - h, 15, [0x3f8028, 0x4f9531]); t.set(6, 12, hex(leafCol)); t.set(8, 13, hex(leafCol)); t.set(5, 11, hex(leafCol)); t.set(9, 12, hex(leafCol));
  flowerHead(t, 7, 15 - h - 1, petal, centre, r);
}

// ---------------------------------------------------------------- colour tables
export const DYES: Record<string, number> = {
  white: 0xe9ecec, light_gray: 0x9d9d97, gray: 0x474f52, black: 0x1d1d21, brown: 0x835432, red: 0xb02e26, orange: 0xf9801d, yellow: 0xfed83d,
  lime: 0x80c71f, green: 0x5e7c16, cyan: 0x169c9c, light_blue: 0x3ab3da, blue: 0x3c44aa, purple: 0x8932b8, magenta: 0xc74ebd, pink: 0xf38baa,
};
export const DYE_NAMES = Object.keys(DYES);
export const WOODS: Record<string, { planks: number[]; seam: number; bark: number[]; barkDark: number; ring: number[]; ringDark: number; leaves: number[]; holes?: number }> = {
  oak: { planks: [0xa2824e, 0x9c7a46, 0xaa8a55, 0x94723f], seam: 0x6b5130, bark: [0x6b5434, 0x5e4a2e, 0x74593a, 0x524029], barkDark: 0x3a2c1a, ring: [0xb09060, 0xa07f50], ringDark: 0x8a6a40, leaves: [0x2f6b1f, 0x3a7d26, 0x47912f, 0x28591a, 0x52a038] },
  spruce: { planks: [0x725431, 0x6a4e2d, 0x7a5a35, 0x654a2a], seam: 0x47331c, bark: [0x3b2a17, 0x45311b, 0x4f3920, 0x342514], barkDark: 0x24180c, ring: [0x7a5a35, 0x6e5030], ringDark: 0x5a4024, leaves: [0x24452a, 0x2c5232, 0x1e3a23, 0x34603a], holes: 0.2 },
  birch: { planks: [0xc8b77a, 0xd0bf84, 0xbfae70, 0xd8c890], seam: 0x9e8c58, bark: [0xd8d6cc], barkDark: 0x2c2a26, ring: [0xd8c890, 0xc8b77a], ringDark: 0xb09c64, leaves: [0x5f8f3a, 0x6c9c42, 0x7aab4c, 0x557f33] },
  jungle: { planks: [0xa0704c, 0x986a46, 0xaa7a52, 0x8e6240], seam: 0x6a4a30, bark: [0x56451f, 0x4c3c1a, 0x615026, 0x463718], barkDark: 0x2e2410, ring: [0xb08860, 0xa07a50], ringDark: 0x8a6440, leaves: [0x2f7a1c, 0x3a8c22, 0x46a02c, 0x276616, 0x55b034] },
  acacia: { planks: [0xb0603a, 0xa65834, 0xba6a42, 0x9c5230], seam: 0x6e3820, bark: [0x605850, 0x544c46, 0x6a6258], barkDark: 0x3a3430, ring: [0xb86a40, 0xa65a34], ringDark: 0x8a4a2a, leaves: [0x5a8a26, 0x66982e, 0x4e7c20, 0x72a436] },
  dark_oak: { planks: [0x4a3119, 0x43301a, 0x523820, 0x3d2914], seam: 0x2a1c0d, bark: [0x3a2a1b, 0x2f2214, 0x443222], barkDark: 0x21170d, ring: [0x5a4024, 0x4a3420], ringDark: 0x3a2814, leaves: [0x24561a, 0x2c641e, 0x1e4a14, 0x346e24] },
  cherry: { planks: [0xe2b1a8, 0xd9a49b, 0xeabdb4, 0xcf978e], seam: 0xa86f68, bark: [0x3a1f22, 0x45262a, 0x331b1e, 0x4f2c30], barkDark: 0x24121a, ring: [0xd9a49b, 0xc88e86], ringDark: 0xa86f68, leaves: [0xe99cc4, 0xf2b5d4, 0xdc84b3, 0xfacbe2, 0xd06fa2], holes: 0.18 },
};

/** Fill transparent pixels' RGB with nearby opaque colours (alpha stays 0) so mipmaps of cutout sprites don't darken. */
export function bleed(px: Uint8Array) {
  const known = new Uint8Array(TS * TS); let anyHole = false;
  for (let i = 0; i < TS * TS; i++) { known[i] = px[i * 4 + 3]! >= 128 ? 1 : 0; if (!known[i]) anyHole = true; }
  if (!anyHole) return;
  for (let pass = 0; pass < 8; pass++) {
    const add: [number, number, number, number][] = [];
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      const i = y * TS + x; if (known[i]) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] as const) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= TS || Y >= TS) continue;
        const j = Y * TS + X; if (known[j]) { r += px[j * 4]!; g += px[j * 4 + 1]!; b += px[j * 4 + 2]!; n++; }
      }
      if (n) add.push([i, r / n, g / n, b / n]);
    }
    if (!add.length) break;
    for (const [i, r, g, b] of add) { px[i * 4] = r; px[i * 4 + 1] = g; px[i * 4 + 2] = b; known[i] = 1; }
  }
}

// ---------------------------------------------------------------- registry
export interface TileSpec { name: string; paint: (t: Tile) => void; frames: number; layer: number }
export class TileRegistry {
  specs: TileSpec[] = [];
  private byName = new Map<string, TileSpec>();
  layers = 0;
  add(name: string, paint: (t: Tile) => void, o: { frames?: number } = {}) {
    const ex = this.byName.get(name);
    if (ex) { ex.paint = paint; return ex.layer; }
    const s: TileSpec = { name, paint, frames: o.frames ?? 1, layer: this.layers };
    this.layers += s.frames; this.specs.push(s); this.byName.set(name, s);
    this.cache = null;
    return s.layer;
  }
  has(name: string) { return this.byName.has(name); }
  layer(name: string) { const s = this.byName.get(name); if (!s) throw new Error(`voxel tile '${name}' not registered`); return s.layer; }
  frames(name: string) { return this.byName.get(name)?.frames ?? 1; }
  spec(name: string) { return this.byName.get(name); }
  private cache: { albedo: Uint8Array; emis: Uint8Array; avg: Float32Array; layers: number } | null = null;
  /** Paint every layer: albedo/emissive RGBA8 arrays (layer-major) + per-layer average colour (linear-ish 0..1). */
  paint() {
    if (this.cache && this.cache.layers === this.layers) return this.cache;
    const n = this.layers, A = new Uint8Array(TS * TS * 4 * n), E = new Uint8Array(TS * TS * 4 * n), avg = new Float32Array(n * 4);
    this.specs.forEach((s, si) => {
      for (let f = 0; f < s.frames; f++) {
        const t = new Tile(s.name, 1000 + si * 7919, f, s.frames); s.paint(t);
        bleed(t.px);
        const L = s.layer + f; A.set(t.px, L * TS * TS * 4); E.set(t.em, L * TS * TS * 4);
        let r = 0, g = 0, b = 0, k = 0, cov = 0;
        for (let i = 0; i < TS * TS; i++) { const a = t.px[i * 4 + 3]!; if (a > 8) { r += t.px[i * 4]!; g += t.px[i * 4 + 1]!; b += t.px[i * 4 + 2]!; k++; } cov += a / 255; }
        avg[L * 4] = k ? r / k / 255 : 0; avg[L * 4 + 1] = k ? g / k / 255 : 0; avg[L * 4 + 2] = k ? b / k / 255 : 0; avg[L * 4 + 3] = cov / (TS * TS);
      }
    });
    return (this.cache = { albedo: A, emis: E, avg, layers: n });
  }
  /** Average colour [r,g,b] (0..1, sRGB) of a tile layer. */
  color(layer: number): C3 { const a = this.paint().avg; return [a[layer * 4]!, a[layer * 4 + 1]!, a[layer * 4 + 2]!]; }
}
export const TILES = new TileRegistry();
const T = (name: string, paint: (t: Tile) => void, o?: { frames?: number }) => TILES.add(name, paint, o);

// ---------------------------------------------------------------- default palette: earth & stone
T('stone', (t) => { noise(t, [0x6f6f6f, 0x7b7b7b, 0x828282, 0x8c8c8c, 0x767676]); blotch(t, 0x5f5f5f, 6); blotch(t, 0x969696, 4, 9); });
T('cobble', (t) => cobblePaint(t, 0x7d7d7d, 0x4c4c4c));
T('mossy_cobble', (t) => { cobblePaint(t, 0x7d7d7d, 0x4c4c4c); moss(t, 0.6, () => 0); });
T('stone_bricks', (t) => bricks(t, 8, 8, [0x7a7a7a, 0x858585, 0x7f7f7f, 0x8b8b8b], 0x575757));
T('mossy_stone_bricks', (t) => { bricks(t, 8, 8, [0x7a7a7a, 0x858585, 0x7f7f7f, 0x8b8b8b], 0x575757); moss(t, 0.62, (_x, y) => (y > 9 ? 0.15 : 0)); });
T('cracked_stone_bricks', (t) => { bricks(t, 8, 8, [0x7a7a7a, 0x858585, 0x7f7f7f, 0x8b8b8b], 0x575757); let x = 3, y = 1; for (let i = 0; i < 18; i++) { t.set(x, y, hex(0x464646)); if (t.r(i, 0, 4) < 0.5) x += t.r(i, 1, 4) < 0.5 ? 1 : -1; else y++; x = Math.max(0, Math.min(15, x)); } });
T('chiseled_stone', (t) => { bevelBlock(t, 0x7f7f7f, 0x9a9a9a, 0x5a5a5a); for (let i = 3; i < 13; i++) { t.set(i, 3, hex(0x5f5f5f)); t.set(i, 12, hex(0x5f5f5f)); t.set(3, i, hex(0x5f5f5f)); t.set(12, i, hex(0x5f5f5f)); } });
T('smooth_stone', (t) => bevelBlock(t, 0x9e9e9e, 0xb5b5b5, 0x787878));
T('andesite', (t) => noise(t, [0x7f8483, 0x868b8a, 0x8d9291, 0x787d7c, 0x6e7372], 0.25));
T('polished_andesite', (t) => { noise(t, [0x7f8483, 0x868b8a, 0x8d9291, 0x787d7c], 0.6); frame(t, 0x6b706f); });
T('granite', (t) => noise(t, [0x9a6a55, 0xa77663, 0x8c5c48, 0xb3826e, 0x7d5242], 0.3));
T('diorite', (t) => noise(t, [0xbcbcbc, 0xcfcfcf, 0xa8a8a8, 0xe0e0e0, 0x8f8f8f], 0.2));
T('calcite', (t) => noise(t, [0xdcdcd6, 0xe4e4de, 0xd2d2cc, 0xecece6], 0.5));
T('deepslate', (t) => { noise(t, [0x4a4a50, 0x45454b, 0x515158, 0x3f3f45], 0.35); for (let y = 0; y < 16; y += 3) for (let x = 0; x < 16; x++) if (t.r(x, y, 6) < 0.3) t.set(x, y, hex(0x38383e)); });
T('deepslate_bricks', (t) => bricks(t, 8, 4, [0x4a4a50, 0x45454b, 0x515158, 0x3f3f45], 0x26262b));
T('deepslate_tiles', (t) => bricks(t, 8, 8, [0x37373d, 0x3d3d44, 0x34343a], 0x1e1e22, { offset: 0 }));
T('blackstone', (t) => noise(t, [0x2a2428, 0x332c31, 0x241f23, 0x3b343a], 0.4));
T('polished_blackstone_bricks', (t) => bricks(t, 8, 4, [0x332d33, 0x3a333a, 0x2d282d], 0x1a171a));
T('grass_top', (t) => { noise(t, [0xa9a9a9, 0x9c9c9c, 0xb4b4b4, 0xbfbfbf, 0xa2a2a2], 0.35); blotch(t, 0x8a8a8a, 5); }); // tinted
T('grass_top_green', (t) => { noise(t, [0x5b9a37, 0x4f8a2f, 0x67a83f, 0x73b448, 0x57933a], 0.35); blotch(t, 0x3f7426, 5); });
T('dirt', (t) => { noise(t, [0x866043, 0x79563b, 0x8f6849, 0x6c4c33, 0x9b7653]); blotch(t, 0x5a3e28, 5); blotch(t, 0xa98a6a, 3, 8); });
T('coarse_dirt', (t) => { noise(t, [0x77563b, 0x6a4c33, 0x8a6648, 0x5a4028, 0x9b7653], 0.15); blotch(t, 0x6e6a68, 6, 3); });
T('grass_side', (t) => { noise(t, [0x866043, 0x79563b, 0x8f6849, 0x6c4c33, 0x9b7653]); blotch(t, 0x5a3e28, 5); const G = [0x5b9a37, 0x4f8a2f, 0x67a83f, 0x73b448]; for (let x = 0; x < TS; x++) { const d = 3 + Math.floor(t.r(x, 0, 5) * 3); for (let y = 0; y < d; y++) t.set(x, y, hex(G[Math.floor(t.r(x, y, 6) * 4)]!)); } });
T('snow_side', (t) => { noise(t, [0x866043, 0x79563b, 0x8f6849, 0x6c4c33, 0x9b7653]); blotch(t, 0x5a3e28, 5); for (let x = 0; x < TS; x++) { const d = 3 + Math.floor(t.r(x, 0, 5) * 3); for (let y = 0; y < d; y++) t.set(x, y, hex([0xf4f8fb, 0xe8eef4, 0xdfe7ef][Math.floor(t.r(x, y, 6) * 3)]!)); } });
T('podzol_top', (t) => { noise(t, [0x6a4a22, 0x5c401e, 0x7a5828, 0x4e3418], 0.4); blotch(t, 0x8a6a30, 6); });
T('path_top', (t) => noise(t, [0x9a7d4e, 0x8f7246, 0xa48756, 0x86693f]));
T('gravel', (t) => noise(t, [0x6e6a68, 0x847f7d, 0x5a5654, 0x9a9592, 0x77726f], 0.2));
T('sand', (t) => noise(t, [0xdbd3a0, 0xd2c992, 0xe3dcae, 0xcbc18a], 0.3));
T('red_sand', (t) => noise(t, [0xbe6621, 0xb05e1e, 0xc8722a, 0xa8561a], 0.3));
T('sandstone', (t) => { noise(t, [0xd8cb8f, 0xd0c284, 0xe0d39a], 0.6); for (let x = 0; x < 16; x++) { t.set(x, 3, hex(0xc2b277)); t.set(x, 12, hex(0xc2b277)); } });
T('sandstone_top', (t) => noise(t, [0xddd09a, 0xd5c68c, 0xe4d8a6], 0.7));
T('cut_sandstone', (t) => { noise(t, [0xd8cb8f, 0xd0c284, 0xe0d39a], 0.7); frame(t, 0xc2b277); for (let x = 1; x < 15; x++) t.set(x, 8, hex(0xc8b97e)); });
T('clay', (t) => noise(t, [0xa0a6b2, 0x9aa0ac, 0xa8aeba], 0.6));
T('mud_bricks', (t) => bricks(t, 8, 4, [0x8c6a50, 0x84644a, 0x947256], 0x6a503c));
T('bricks', (t) => bricks(t, 8, 4, [0x9c4a3a, 0xa8523f, 0x8f4334, 0xb35a48], 0xbdae9c));
T('snow', (t) => noise(t, [0xf4f8fb, 0xeaf0f6, 0xfbfdff, 0xe2eaf2], 0.5));
T('ice', (t) => { noise(t, [0x9fc4f2, 0xa9ccf6, 0x93baea], 0.6); for (let i = 0; i < 10; i++) t.set(3 + i, 2 + Math.floor(i * 0.7), hex(0xe3f0ff)); });
T('packed_ice', (t) => { noise(t, [0x8eb4ec, 0x98bef2, 0x84aae2], 0.6); frame(t, 0x7aa0d8); });
T('moss_block', (t) => noise(t, [0x56762c, 0x4c6b26, 0x628336, 0x5d7d31, 0x6f9140], 0.5));
T('mud', (t) => noise(t, [0x3c3530, 0x443c36, 0x352f2a], 0.5));
T('clay_tile_roof', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const row = y >> 2, alt = ((x + (row % 2) * 4) >> 3) % 2; let c = mulc(hex(alt ? 0xb4473c : 0xa13f36), 0.92 + t.r(x, y) * 0.14); if ((y & 3) === 3) c = hex(0x6e2f2a); if ((y & 3) === 0) c = mulc(c, 1.1); t.set(x, y, c); } });
T('slate_roof', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const row = y >> 2, alt = ((x + (row % 2) * 4) >> 3) % 2; let c = mulc(hex(alt ? 0x3d4452 : 0x353b48), 0.92 + t.r(x, y) * 0.14); if ((y & 3) === 3) c = hex(0x22262e); t.set(x, y, c); } });
T('asphalt', (t) => { noise(t, [0x2e2f33, 0x34353a, 0x28292d, 0x3a3b40], 0.15); for (let i = 0; i < 6; i++) t.set(Math.floor(t.r(i, 3, 1) * 16), Math.floor(t.r(3, i, 1) * 16), hex(0x4a4b50)); });
T('asphalt_line', (t) => { noise(t, [0x2e2f33, 0x34353a, 0x28292d, 0x3a3b40], 0.15); for (let y = 2; y < 14; y++) for (let x = 7; x < 9; x++) t.set(x, y, mulc(hex(0xe8e2c8), 0.92 + t.r(x, y) * 0.1)); });
T('sidewalk', (t) => { noise(t, [0xa9a7a0, 0xb2b0a8, 0x9f9d96], 0.6); frame(t, 0x8a8880); });
T('obsidian', (t) => { noise(t, [0x140f1e, 0x1b1428, 0x0f0b18, 0x281c3a], 0.4); blotch(t, 0x3e2a5c, 5); });
T('crying_obsidian', (t) => { noise(t, [0x140f1e, 0x1b1428, 0x0f0b18, 0x281c3a], 0.4); for (let i = 0; i < 8; i++) { const x = Math.floor(t.r(i, 1, 2) * 16), y = Math.floor(t.r(1, i, 2) * 16); t.set(x, y, hex(0x9a3cf0)); t.emit(x, y, hex(0x8a30e0)); } });
T('amethyst', (t) => { noise(t, [0x8a62c8, 0x9a72d8, 0x7a52b8, 0xb08ae8], 0.3); for (let i = 0; i < 6; i++) t.set(Math.floor(t.r(i, 1, 3) * 16), Math.floor(t.r(1, i, 3) * 16), hex(0xe8d6ff)); });
T('prismarine', (t) => { noise(t, [0x5fa898, 0x6ab3a3, 0x4f9888, 0x7abdac, 0x5a9bb0], 0.5); blotch(t, 0x3f7a80, 5); });
T('prismarine_bricks', (t) => bricks(t, 8, 8, [0x6ab3a3, 0x63ab9b, 0x72bdac], 0x3f7a70, { offset: 0 }));
T('dark_prismarine', (t) => bricks(t, 8, 8, [0x335c4c, 0x2e5446, 0x3a6656], 0x1e3a30, { offset: 0 }));

// ---------------------------------------------------------------- woods
for (const [w, d] of Object.entries(WOODS)) {
  T(`${w}_planks`, (t) => planks(t, d.planks, d.seam));
  T(`${w}_log`, (t) => (w === 'birch' ? birchSide(t) : logSide(t, d.bark, d.barkDark)));
  T(`${w}_log_top`, (t) => logTop(t, w === 'birch' ? 0xd8d6cc : d.bark[0]!, d.ring, d.ringDark));
  T(`${w}_leaves`, (t) => { leaves(t, d.leaves, d.holes ?? 0.22); if (w === 'cherry') for (let i = 0; i < 6; i++) t.set(Math.floor(t.r(i, 3, 9) * 16), Math.floor(t.r(3, i, 9) * 16), hex(0xfff0f6)); });
}
T('azalea_leaves', (t) => { leaves(t, [0x4f7a2a, 0x5a8a30, 0x456c24, 0x648f38], 0.2); for (let i = 0; i < 9; i++) { const x = Math.floor(t.r(i, 5, 9) * 15), y = Math.floor(t.r(5, i, 9) * 15); t.set(x, y, hex(0xe68ad2)); t.set(x + 1, y, hex(0xf2a6e0)); } });
T('bookshelf', (t) => { planks(t, [0x9c7a46, 0xa2824e, 0x94723f], 0x6b5130); const cols = [0x8a2a22, 0x2a4a8a, 0x2f6a34, 0xc9a24a, 0x6a3a7a, 0xd8d0c0, 0x3a6e7a, 0xa8572a]; for (const y0 of [1, 9]) { let x = 1; while (x < 15) { const w = 1 + Math.floor(t.r(x, y0, 3) * 2), c = hex(cols[Math.floor(t.r(x, y0, 4) * cols.length)]!), hg = 5 + Math.floor(t.r(x, y0, 5) * 2); for (let k = 0; k < w && x + k < 15; k++) for (let y = y0 + 6 - hg; y < y0 + 6; y++) t.set(x + k, y, mulc(c, (k === 0 ? 1.1 : 0.9) * (0.92 + t.r(x + k, y, 6) * 0.16))); x += w; } } });

// ---------------------------------------------------------------- dyed sets
for (const [name, c] of Object.entries(DYES)) {
  const C = hex(c);
  T(`${name}_wool`, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = t.r(x, y) * 0.6 + t.r(x >> 1, y >> 1, 3) * 0.4, weave = ((x + y) & 3) === 0 ? 0.94 : 1; t.set(x, y, mulc(C, (0.88 + v * 0.22) * weave)); } });
  T(`${name}_concrete`, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, mulc(C, 0.95 + t.r(x, y) * 0.06)); });
  const TC = mulc(mixc(C, [152, 94, 67], 0.5), 0.86);
  T(`${name}_terracotta`, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, mulc(TC, 0.93 + t.r(x, y) * 0.07 + t.r(x >> 2, y >> 2, 2) * 0.05)); });
  T(`${name}_glass`, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = x === 0 || y === 0 || x === 15 || y === 15, s = (x - y === 3 || x - y === 4) && x > 3 && x < 12; t.set(x, y, e ? mulc(C, 0.8) : s ? mixc(C, [255, 255, 255], 0.5) : C, e ? 235 : s ? 170 : 110); } });
}
T('glass', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = x === 0 || y === 0 || x === 15 || y === 15, s = (x - y === 3 || x - y === 4) && x > 3 && x < 12; t.set(x, y, hex(e ? 0xd8eef5 : s ? 0xffffff : 0xbfe3ee), e ? 255 : s ? 180 : 40); } });

// ---------------------------------------------------------------- metals & light
T('gold_block', (t) => { bevelBlock(t, 0xf2cc35, 0xfff38a, 0xb88a14); blotch(t, 0xffe066, 6); for (let i = 2; i < 6; i++) t.set(i, 2, hex(0xffffc0)); });
T('iron_block', (t) => bevelBlock(t, 0xd6d6d6, 0xf4f4f4, 0x9a9a9a, 0xc0c0c0));
T('dark_iron', (t) => bevelBlock(t, 0x2e3036, 0x4a4d55, 0x16171a, 0x3a3c42));
T('copper_block', (t) => { noise(t, [0xc06b49, 0xb5613f, 0xcf7a55, 0xa9583a], 0.5); blotch(t, 0xe39a74, 5); frame(t, 0x9a4f33); });
T('cut_copper', (t) => { noise(t, [0xc06b49, 0xb5613f, 0xcf7a55, 0xa9583a], 0.6); for (let i = 0; i < TS; i++) { t.set(i, 7, hex(0x8f4a30)); t.set(7, i, hex(0x8f4a30)); t.set(i, 0, hex(0xe0916a)); t.set(0, i, hex(0xe0916a)); } });
T('oxidized_copper', (t) => { noise(t, [0x4fab90, 0x47a086, 0x5bb99c, 0x3e8f78, 0x62c2a3], 0.5); blotch(t, 0x3a7f6c, 5); });
T('glowstone', (t) => { noise(t, [0xc9893e, 0xf3c45c, 0xffe28a, 0x9d6a2c, 0xe8b04d], 0.3); t.emitFromAlbedo(1.1); });
T('sea_lantern', (t) => { noise(t, [0xbfd8cf, 0xd6eae3, 0xa9c8bd, 0xe8f6f1], 0.5); frame(t, 0x7f9e95); t.emitFromAlbedo(1); });
T('shroomlight', (t) => { noise(t, [0xf09a3c, 0xffb453, 0xe2802c, 0xffcf7a], 0.4); t.emitFromAlbedo(1); });
T('lamp_warm', (t) => { bevelBlock(t, 0xffc46a, 0xffe2a0, 0xb07a30); t.emitFromAlbedo(1.2); });
T('lantern', (t) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { let c: C3 = hex(0x2b2d33); let e: C3 | null = null; if (y > 2 && y < 14 && x > 1 && x < 14) { c = mixc(hex(0xffd27a), hex(0xffa040), (y - 3) / 11); e = c; if (x === 7 || x === 8 || y === 8) { c = hex(0x3a3d44); e = null; } } t.set(x, y, c); if (e) t.emit(x, y, e); } });
T('lantern_top', (t) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) t.set(x, y, mulc(hex(0x3a3d44), 0.9 + t.r(x, y) * 0.2)); });
T('chain', (t) => { t.clear(); for (let y = 0; y < TS; y++) { const k = y % 8 < 4; for (const x of k ? [6, 9] : [7, 8]) t.set(x, y, hex(k ? 0x3c4048 : 0x5a5f6a)); if (y % 8 === 0 || y % 8 === 3) { t.set(7, y, hex(0x4a4f58)); t.set(8, y, hex(0x4a4f58)); } } });
T('iron_bars', (t) => { t.clear(); for (let y = 0; y < TS; y++) for (const x of [1, 5, 10, 14]) t.set(x, y, mulc(hex(0x6a6e74), 0.9 + t.r(x, y) * 0.2)); for (let x = 0; x < TS; x++) for (const y of [0, 15]) t.set(x, y, hex(0x55595f)); });
T('candle', (t) => { t.clear(); for (let y = 6; y < 16; y++) for (let x = 6; x < 10; x++) t.set(x, y, mulc(hex(0xf1ece0), x === 6 ? 1.05 : x === 9 ? 0.85 : 1)); t.set(7, 5, hex(0x2a2a2a)); for (const [x, y] of [[7, 2], [7, 3], [8, 3], [7, 4], [8, 4], [8, 2]] as const) { const c = hex(y < 3 ? 0xfff0b0 : 0xffb040); t.set(x, y, c); t.emit(x, y, c); } });
T('torch', (t) => { t.clear(); for (let y = 6; y < 16; y++) { t.set(7, y, hex(0x6b5130)); t.set(8, y, hex(0x5a4228)); } for (const [x, y] of [[7, 4], [8, 4], [7, 5], [8, 5], [7, 3], [8, 3]] as const) { const c = hex(y < 4 ? 0xfff6c0 : 0xffc040); t.set(x, y, c); t.emit(x, y, c); } });
T('fire', (t) => { t.clear(); const f = t.frame; for (let x = 0; x < 16; x++) { const h = 6 + Math.floor((Math.sin(x * 1.7 + f * 0.8) * 0.5 + 0.5) * 7 + hash3(x, f, 7) * 3); for (let y = 0; y < h; y++) { const k = y / h; const c = mixc(hex(0xffe27a), hex(0xd8401a), k); if (hash3(x, y, f + 3) < 0.9 - k * 0.3) { t.set(x, 15 - y, c); t.emit(x, 15 - y, c); } } } }, { frames: 8 });
T('water', (t) => { const f = t.frame; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const w = Math.sin((x + f * 2) * 0.8) * 0.5 + Math.sin((y * 1.3 - f * 1.5)) * 0.5; const c = mixc(hex(0x2b5fb8), hex(0x4f8fe0), 0.5 + w * 0.3 + (t.r(x, y) - 0.5) * 0.15); t.set(x, y, c, 170); } }, { frames: 8 });
T('lava', (t) => { const f = t.frame; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const w = Math.sin(x * 0.7 + f * 0.6) * Math.cos(y * 0.6 - f * 0.4); const c = mixc(hex(0xd8501a), hex(0xffc040), 0.5 + w * 0.5); t.set(x, y, c); t.emit(x, y, c); } }, { frames: 8 });
T('portal', (t) => { const f = t.frame; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = Math.atan2(y - 7.5, x - 7.5), r = Math.hypot(x - 7.5, y - 7.5); const w = Math.sin(a * 3 + r * 0.9 - f * 0.78) * 0.5 + 0.5; const c = mixc(hex(0x4a14a8), hex(0xb468ff), w * 0.8 + t.r(x, y) * 0.2); t.set(x, y, c, 200); t.emit(x, y, mulc(c, 0.9)); } }, { frames: 8 });

// ---------------------------------------------------------------- plants (alpha sprites)
const GR = [0x5da83a, 0x4f9531, 0x6dbb45, 0x3f8028];
T('short_grass', (t) => { t.clear(); blades(t, [0xb8b8b8, 0xa6a6a6, 0xc8c8c8, 0x969696], 14, 3, 9); }); // tinted
T('tall_grass', (t) => { t.clear(); blades(t, [0xb8b8b8, 0xa6a6a6, 0xc8c8c8, 0x969696], 18, 9, 16, 1); });
T('fern', (t) => { t.clear(); for (let k = 0; k < 5; k++) { const x0 = 3 + k * 2.5; for (let y = 0; y < 12; y++) { const x = Math.round(x0 + (y - 6) * (k - 2) * 0.15); t.set(x, 15 - y, hex(0x8a8a8a)); if (y % 2 === 0 && y > 2) { t.set(x - 1, 15 - y, hex(0x7a7a7a)); t.set(x + 1, 15 - y, hex(0x9a9a9a)); } } } });
T('poppy', (t) => { t.clear(); flower(t, [0xe5352c, 0xc42821], 0x2a1a12, 8); });
T('dandelion', (t) => { t.clear(); flower(t, [0xffd23a, 0xf2b81c], 0xffe680, 6); });
T('cornflower', (t) => { t.clear(); flower(t, [0x4f78e8, 0x3a5fd0], 0x9ab6ff, 8); });
T('allium', (t) => { t.clear(); stem(t, 7, 6, 15, [0x3f8028, 0x4f9531]); flowerHead(t, 7, 4, [0xb46ae0, 0xc888f0, 0x9a50c8], 0xd8a8ff, 2); });
T('azure_bluet', (t) => { t.clear(); for (const [x, h] of [[4, 6], [8, 8], [11, 5]] as const) { stem(t, x, 15 - h, 15, [0x4f9531]); flowerHead(t, x, 15 - h - 1, [0xeef2f8, 0xdde4ee], 0xf2d24a); } });
T('oxeye_daisy', (t) => { t.clear(); flower(t, [0xf6f6f0, 0xe8e8e0], 0xf2c43a, 8, 2); });
T('tulip_red', (t) => { t.clear(); flower(t, [0xe0402e, 0xc8301e], 0xf06040, 8); });
T('tulip_orange', (t) => { t.clear(); flower(t, [0xf0802a, 0xd86a1e], 0xffa050, 8); });
T('tulip_white', (t) => { t.clear(); flower(t, [0xf2f2ee, 0xdcdcd6], 0xffffff, 8); });
T('tulip_pink', (t) => { t.clear(); flower(t, [0xf2a0c4, 0xe088b0], 0xffc0dc, 8); });
T('lily_of_the_valley', (t) => { t.clear(); stem(t, 7, 5, 15, [0x3f8028]); for (const [x, y] of [[6, 6], [8, 8], [6, 10], [8, 5]] as const) { t.set(x, y, hex(0xf6f6f0)); t.set(x, y + 1, hex(0xe0e0d8)); } });
T('blue_orchid', (t) => { t.clear(); flower(t, [0x3ab0e8, 0x2a90d0], 0x9adcff, 9, 2); });
T('rose_bush', (t) => { t.clear(); blades(t, [0x2f6b27, 0x3a7d2e, 0x285a22], 12, 6, 14); for (let i = 0; i < 6; i++) flowerHead(t, 2 + Math.floor(t.r(i, 2, 4) * 12), 2 + Math.floor(t.r(2, i, 4) * 9), [0xd8202a, 0xb01820], 0xff4a50, 1); });
T('dead_bush', (t) => { t.clear(); blades(t, [0x8a6a3a, 0xa0804a, 0x6e5228], 9, 4, 10); });
T('sweet_berry_bush', (t) => { t.clear(); blades(t, [0x2e6e27, 0x3f8a35], 10, 4, 9); for (let k = 0; k < 5; k++) t.set(3 + k * 2, 10 + (k % 2), hex(0xc8233a)); });
T('red_mushroom', (t) => { t.clear(); for (let y = 10; y < 16; y++) t.set(7, y, hex(0xe8dcc8)); for (let x = 4; x <= 11; x++) for (let y = 7; y <= 9; y++) if (!(y === 7 && (x === 4 || x === 11))) t.set(x, y, hex(0xd8322a)); t.set(6, 8, hex(0xffffff)); t.set(9, 7, hex(0xffffff)); });
T('brown_mushroom', (t) => { t.clear(); for (let y = 11; y < 16; y++) t.set(7, y, hex(0xe8dcc8)); for (let x = 4; x <= 11; x++) for (let y = 9; y <= 10; y++) t.set(x, y, hex(0xa0703c)); for (let x = 5; x <= 10; x++) t.set(x, 8, hex(0xb08048)); });
T('sugar_cane', (t) => { t.clear(); for (const x0 of [3, 7, 11]) for (let y = 0; y < 16; y++) { t.set(x0, y, hex(y % 5 === 0 ? 0x7ab060 : 0x9acc7a)); t.set(x0 + 1, y, hex(0x86bc68)); } });
T('kelp', (t) => { t.clear(); for (let y = 0; y < 16; y++) { const x = 7 + Math.round(Math.sin(y * 0.7)); t.set(x, 15 - y, hex(0x3e8f4a)); if (y % 3 === 0) { t.set(x + 1, 15 - y, hex(0x56b062)); t.set(x - 1, 15 - y, hex(0x2e7038)); } } });
T('seagrass', (t) => { t.clear(); blades(t, [0x3e8f4a, 0x4aa056, 0x2e7a3a], 10, 6, 15); });
T('pink_petals', (t) => { t.clear(); for (let i = 0; i < 7; i++) { const cx = 2 + Math.floor(t.r(i, 1, 12) * 12), cy = 2 + Math.floor(t.r(1, i, 12) * 12); for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]] as const) t.set(cx + dx, cy + dy, hex(t.r(i, dx + 2, 13) < 0.5 ? 0xf2a6c8 : 0xe88ab4)); t.set(cx, cy, hex(0xfff0f6)); } for (let i = 0; i < 4; i++) t.set(Math.floor(t.r(i, 9, 2) * 16), Math.floor(t.r(9, i, 2) * 16), hex(0x5f8f3a)); });
T('white_petals', (t) => { t.clear(); for (let i = 0; i < 9; i++) { const cx = 1 + Math.floor(t.r(i, 1, 14) * 14), cy = 1 + Math.floor(t.r(1, i, 14) * 14); for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]] as const) t.set(cx + dx, cy + dy, hex(0xf4f2ec)); t.set(cx, cy, hex(0xf2d24a)); } });
T('leaf_litter', (t) => { t.clear(); for (let i = 0; i < 14; i++) { const cx = Math.floor(t.r(i, 1, 15) * 15), cy = Math.floor(t.r(1, i, 15) * 15); const c = hex([0xb0702a, 0xc88a3a, 0x8a5a22, 0xa8a03a][Math.floor(t.r(i, i, 16) * 4)]!); t.set(cx, cy, c); t.set(cx + 1, cy, c); } });
T('vine', (t) => { t.clear(); for (let k = 0; k < 4; k++) { let x = 2 + k * 4; for (let y = 0; y < 16; y++) { if (t.r(k, y, 17) < 0.3) x += t.r(y, k, 18) < 0.5 ? -1 : 1; x = Math.max(0, Math.min(15, x)); t.set(x, y, hex(0x8a8a8a)); if (t.r(x, y, 19) < 0.45) { t.set(x + 1, y, hex(0x9a9a9a)); t.set(x - 1, y + 1, hex(0x7a7a7a)); } } } });
T('lily_pad', (t) => { t.clear(); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 7 && !(x > 7 && Math.abs(y - 7.5) < 1.2)) t.set(x, y, mulc(hex(0x4a8a2a), 0.85 + t.r(x, y) * 0.3)); } });
T('snow_layer', (t) => noise(t, [0xf6f9fc, 0xedf2f8, 0xfdfeff, 0xe4ecf4], 0.5));

// ---------------------------------------------------------------- furniture / functional
T('note_block', (t) => { planks(t, [0x6a4a2e, 0x5e4028, 0x744f32], 0x40281a); frame(t, 0x3a2414); for (let y = 5; y < 11; y++) for (let x = 5; x < 11; x++) t.set(x, y, hex(0x2a1a10)); });
T('hay_side', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, mulc(hex(y === 4 || y === 11 ? 0x8a3a1a : 0xc8a22a), 0.88 + t.r(x >> 1 << 1, y, 3) * 0.24)); });
T('hay_top', (t) => noise(t, [0xc8a22a, 0xb8922a, 0xd8b23a, 0xa8822a], 0.2));
T('pumpkin_side', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, mulc(hex(x % 4 === 0 ? 0xb06010 : 0xd8801a), 0.92 + t.r(x, y) * 0.12)); });
T('paper', (t) => { noise(t, [0xf4f1ea, 0xeeeae1, 0xf8f6f0], 0.8); for (let y = 3; y < 14; y += 3) for (let x = 2; x < 14; x++) if (t.r(x, y) < 0.8) t.set(x, y, hex(0x9aa3b8)); });
T('black', (t) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) t.set(x, y, [6, 6, 8]); });
T('banner_red', (t) => { noise(t, [0xb0242a, 0xa82128, 0xb92a30], 0.6); for (let i = 0; i < TS; i++) { t.set(i, 1, hex(0xf2cc35)); t.set(i, 14, hex(0xf2cc35)); } });
T('window_warm', (t) => windowTile(t, [0xffd98a, 0xffa94d], 0x3b2a1a));
T('window_warm2', (t) => windowTile(t, [0xffe4a8, 0xffbf6a], 0x3b2a1a, 0xc0503c));
T('window_cool', (t) => windowTile(t, [0xcfe8ff, 0x8fbfff], 0x2b2f38));
T('window_pink', (t) => windowTile(t, [0xffc8de, 0xff8fbd], 0x3b2a2e, 0x7a3a8c));
T('window_dark', (t) => windowTile(t, null, 0x2a2522));
T('letter_cream', (t) => { bevelBlock(t, 0xf6ecd4, 0xfffaea, 0xd9c8a2); emitAll(t, 0.16); });
T('letter_red', (t) => { bevelBlock(t, 0xe0363f, 0xff7077, 0xa11d26); emitAll(t, 0.2); });
T('letter_gold', (t) => { bevelBlock(t, 0xffd24a, 0xfff2a0, 0xc08a1a); emitAll(t, 0.22); });



// ---------------------------------------------------------------- lush caves
T('cave_vines_lit', (t) => { t.clear(); for (const x0 of [4, 11]) for (let y = 0; y < 16; y++) { const x = x0 + (y % 5 === 0 ? 1 : 0); t.set(x, y, hex(y % 3 ? 0x3f7a2a : 0x2f5e20)); if (y % 4 === 2) { t.set(x + 1, y, hex(0xf2a33a)); t.set(x + 1, y + 1, hex(0xffc95a)); t.emit(x + 1, y, hex(0xffa23a)); t.emit(x + 1, y + 1, hex(0xffd070)); } } });
T('glow_lichen', (t) => { t.clear(); for (let i = 0; i < 26; i++) { const x = Math.floor(t.r(i, 1) * 16), y = Math.floor(t.r(i, 2) * 16); t.set(x, y, hex(0x9ad8c2)); t.emit(x, y, hex(0x6fd2b0)); if (t.r(i, 3) < 0.5) t.set((x + 1) % 16, y, hex(0x6aa898)); } });
T('moss_carpet', (t) => noise(t, [0x5a7d2a, 0x4f7224, 0x66893a, 0x48691f], 0.5));
T('dripstone', (t) => { t.clear(); for (let y = 0; y < 16; y++) { const w = Math.max(0, Math.round((16 - y) / 3)); for (let x = 8 - w; x <= 8 + w; x++) t.set(x, y, hex((x + y) % 3 ? 0x8a6a52 : 0x7a5c46)); } });
T('hanging_roots', (t) => { t.clear(); for (const x0 of [3, 7, 10, 13]) for (let y = 0; y < 10 + (x0 % 4) * 1.5; y++) t.set(x0 + (y > 6 ? 1 : 0), y, hex(y % 2 ? 0x8f6a4a : 0x7a5838)); });

// ---------------------------------------------------------------- builder detail tiles
for (const [w, d] of Object.entries(WOODS)) {
  T(`${w}_trapdoor`, (t) => { planks(t, d.planks, d.seam); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const hole = (x >= 3 && x <= 6 || x >= 9 && x <= 12) && (y >= 3 && y <= 6 || y >= 9 && y <= 12); if (hole) t.alpha(x, y, 0); if (x === 0 || y === 0 || x === 15 || y === 15 || x === 7 || x === 8) t.set(x, y, mulc(hex(d.seam), 1.05)); } });
  T(`stripped_${w}_log`, (t) => { const P = d.planks.map(hex); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, mulc(P[Math.floor(hash3(x, y >> 2, t.seed) * P.length)]!, (x % 4 === 0 ? 0.88 : 1) * (0.95 + t.r(x, y) * 0.08))); });
  T(`stripped_${w}_top`, (t) => logTop(t, d.planks[0]!, d.planks, d.seam));
}
T('iron_trapdoor', (t) => { bevelBlock(t, 0xc8c8c8, 0xe8e8e8, 0x8a8a8a); for (let y = 2; y < 14; y += 3) for (let x = 2; x < 14; x++) t.set(x, y, hex(0x9a9a9a)); });
T('polished_deepslate', (t) => { noise(t, [0x48484e, 0x4e4e55, 0x434349], 0.7); frame(t, 0x38383e); });
T('tuff_bricks', (t) => bricks(t, 8, 8, [0x6c6e64, 0x74766c, 0x666860], 0x4c4e46));
T('smooth_sandstone', (t) => noise(t, [0xddd09a, 0xd8cb93, 0xe2d6a2], 0.85));
T('polished_granite', (t) => { noise(t, [0xa3705a, 0x9a6a55, 0xab7863], 0.6); frame(t, 0x8a5c48); });
T('polished_diorite', (t) => { noise(t, [0xcfcfcf, 0xc6c6c6, 0xd8d8d8], 0.6); frame(t, 0xb0b0b0); });
T('quartz_bricks', (t) => bricks(t, 8, 8, [0xebe5dd, 0xe6dfd6, 0xefe9e2], 0xcfc7bc));
T('chiseled_bricks', (t) => { bricks(t, 8, 4, [0x9c4a3a, 0xa8523f, 0x8f4334], 0xbdae9c); for (let i = 4; i < 12; i++) { t.set(i, 4, hex(0x7a3428)); t.set(i, 11, hex(0x7a3428)); } });
T('barrel_side', (t) => { planks(t, [0x8a6a42, 0x7e603a, 0x94724a], 0x5a4026); for (let x = 0; x < 16; x++) { t.set(x, 2, hex(0x3a3d44)); t.set(x, 13, hex(0x3a3d44)); } });
T('barrel_top', (t) => { logTop(t, 0x5a4026, [0x8a6a42, 0x7e603a], 0x6a4e30); for (let x = 5; x < 11; x++) t.set(x, 7, hex(0x2a1c10)); });
T('crate', (t) => { planks(t, [0xb08850, 0xa27c48, 0xbc955a], 0x6b5130); frame(t, 0x6b5130, 2); for (let i = 2; i < 14; i++) t.set(i, i, hex(0x7a5c36)); });

// ---------------------------------------------------------------- art deco (skyscraper)
T('deco_stone', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c = mulc(hex(0xe3d7bd), 0.93 + t.r(x, y) * 0.08 + t.r(x >> 2, y >> 2, 2) * 0.04); if (y === 15) c = mulc(c, 0.86); if (x === 0) c = mulc(c, 1.05); t.set(x, y, c); } });
T('deco_stone_dark', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c = mulc(hex(0x2c3038), 0.9 + t.r(x, y) * 0.12); if (y === 15 || x === 15) c = mulc(c, 0.8); t.set(x, y, c); } });
T('deco_pier', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const f = x % 4; let c = mulc(hex(0xe8dcc2), f === 0 ? 0.78 : f === 1 ? 1.06 : 0.97); c = mulc(c, 0.95 + t.r(x, y) * 0.07); t.set(x, y, c); } });
T('deco_gold', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const chev = Math.abs(((x + 4) % 8) - 4) + (y % 8); let c = mulc(hex(0xd8a02a), 0.9 + t.r(x, y) * 0.12); if (chev % 8 === 0) c = hex(0xfff0a0); if (y === 0 || y === 15) c = hex(0x8a5a10); t.set(x, y, c); } emitAll(t, 0.08); });
T('deco_window', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c = mixc(hex(0x101a2c), hex(0x26385a), (x + 15 - y) / 30); if (Math.abs(x - y - 2) < 1) c = hex(0x3c5680); if (x === 0 || x === 15 || y === 0 || y === 15) c = hex(0x9a8a6a); else if (x === 8) c = hex(0x2a2e36); t.set(x, y, c); } });
T('deco_window_lit', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c: C3 = mulc(mixc(hex(0xffe0a0), hex(0xffa850), y / 15), 0.92 + t.r(x, y) * 0.1); let e: C3 | null = c; if (y % 4 === 3 && y < 8) { c = mulc(c, 0.75); e = mulc(c, 0.7); } if (x === 0 || x === 15 || y === 0 || y === 15) { c = hex(0x9a8a6a); e = null; } else if (x === 8) { c = hex(0x2a2e36); e = null; } t.set(x, y, c); if (e) t.emit(x, y, e); } });
T('deco_crown', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = Math.atan2(15 - y, x - 7.5), ray = Math.floor((a / Math.PI) * 9) % 2; let c = mulc(hex(ray ? 0xe9dcc0 : 0xd8a02a), 0.93 + t.r(x, y) * 0.08); if (y === 0) c = hex(0x8a5a10); t.set(x, y, c); } });
T('deco_spire', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const f = x % 5; t.set(x, y, mulc(hex(0xc8ccd2), (f === 0 ? 0.7 : f === 1 ? 1.15 : 1) * (0.94 + t.r(x, y) * 0.08))); } });
T('blueprint', (t) => { t.clear(); for (let i = 0; i < 16; i++) { for (const k of [0, 15]) { t.set(i, k, hex(0xd8f0ff)); t.set(k, i, hex(0xd8f0ff)); t.emit(i, k, hex(0x90d0ff)); t.emit(k, i, hex(0x90d0ff)); } } });
