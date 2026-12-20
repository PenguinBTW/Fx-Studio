// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Block registry + procedural 16x16 tile painter (our own pixel art, MC-style palettes). Pure TS: no DOM, so the
// bun QA scripts can import the registry. Tiles are painted into RGBA8 arrays (albedo + emissive) and uploaded by atlas.ts.

export const TS = 16;
type C3 = [number, number, number];
const hex = (h: number): C3 => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

export function hash3(x: number, y: number, z: number) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class Tile {
  px = new Uint8Array(TS * TS * 4);
  em = new Uint8Array(TS * TS * 4);
  constructor(public name: string, public seed: number) {}
  r(x: number, y: number, k = 0) { return hash3(x + k * 31, y - k * 17, this.seed); }
  set(x: number, y: number, c: C3, a = 255) {
    if (x < 0 || y < 0 || x >= TS || y >= TS) return;
    const i = (y * TS + x) * 4; this.px[i] = cl(c[0]); this.px[i + 1] = cl(c[1]); this.px[i + 2] = cl(c[2]); this.px[i + 3] = a;
  }
  get(x: number, y: number): C3 { const i = (y * TS + x) * 4; return [this.px[i]!, this.px[i + 1]!, this.px[i + 2]!]; }
  alpha(x: number, y: number, a: number) { this.px[(y * TS + x) * 4 + 3] = a; }
  emit(x: number, y: number, c: C3) { const i = (y * TS + x) * 4; this.em[i] = cl(c[0]); this.em[i + 1] = cl(c[1]); this.em[i + 2] = cl(c[2]); this.em[i + 3] = 255; }
  shade(x: number, y: number, k: number) { const c = this.get(x, y); this.set(x, y, [c[0] * k, c[1] * k, c[2] * k], this.px[(y * TS + x) * 4 + 3]); }
  emitFromAlbedo(gain = 1) { for (let i = 0; i < TS * TS; i++) { this.em[i * 4] = cl(this.px[i * 4]! * gain); this.em[i * 4 + 1] = cl(this.px[i * 4 + 1]! * gain); this.em[i * 4 + 2] = cl(this.px[i * 4 + 2]! * gain); this.em[i * 4 + 3] = 255; } }
}
const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const mix = (a: C3, b: C3, k: number): C3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const mul = (a: C3, k: number): C3 => [a[0] * k, a[1] * k, a[2] * k];

/** Palette noise with 2x2-ish clumping so it reads as MC pixel texture, not white noise. */
function noise(t: Tile, pal: number[], clump = 0.45) {
  const P = pal.map(hex);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const a = t.r(x, y), b = t.r(x >> 1, y >> 1, 3);
    const v = a * (1 - clump) + b * clump;
    t.set(x, y, P[Math.min(P.length - 1, Math.floor(v * P.length))]!);
  }
}
function blotch(t: Tile, col: number, n: number, k = 5) {
  for (let i = 0; i < n; i++) {
    const cx = Math.floor(t.r(i, 99, k) * TS), cy = Math.floor(t.r(99, i, k) * TS);
    const s = 1 + Math.floor(t.r(i, i, k + 1) * 2);
    for (let y = 0; y < s; y++) for (let x = 0; x < s + 1; x++) if (t.r(cx + x, cy + y, k + 2) < 0.75) t.set((cx + x) % TS, (cy + y) % TS, hex(col));
  }
}
function bricks(t: Tile, bw: number, bh: number, pal: number[], mortar: number, opts: { offset?: number; bevel?: boolean } = {}) {
  const P = pal.map(hex), M = hex(mortar), off = opts.offset ?? bw / 2;
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const row = Math.floor(y / bh), xo = (x + (row % 2) * off) % TS, col = Math.floor(xo / bw);
    const base = P[Math.floor(hash3(row, col, t.seed) * P.length)]!;
    let c = mul(base, 0.9 + t.r(x, y) * 0.2);
    if (opts.bevel !== false) {
      if (y % bh === 0) c = mul(c, 1.08);
      if (xo % bw === 0) c = mul(c, 1.05);
    }
    if (y % bh === bh - 1 || xo % bw === bw - 1) c = mul(M, 0.92 + t.r(x, y, 4) * 0.14);
    t.set(x, y, c);
  }
}
function planks(t: Tile, pal: number[], seam: number) {
  const P = pal.map(hex), S = hex(seam);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const board = y >> 2, cut = Math.floor(hash3(board, 7, t.seed) * 12) + 2;
    const base = P[Math.floor(hash3(board, x > cut ? 1 : 0, t.seed) * P.length)]!;
    let c = mul(base, 0.92 + 0.12 * hash3(x >> 2, y, t.seed + 3) + (t.r(x, y) - 0.5) * 0.06);
    if ((y & 3) === 3) c = S;
    else if (x === cut) c = mul(S, 1.1);
    else if ((y & 3) === 0) c = mul(c, 1.06);
    if (t.r(x, y, 9) < 0.06) c = mul(c, 0.85);
    t.set(x, y, c);
  }
}
function logSide(t: Tile, pal: number[], dark: number) {
  const P = pal.map(hex), D = hex(dark);
  for (let x = 0; x < TS; x++) {
    const stripe = hash3(x, 0, t.seed);
    for (let y = 0; y < TS; y++) {
      let c = P[Math.min(P.length - 1, Math.floor((stripe * 0.7 + t.r(x, y >> 2) * 0.3) * P.length))]!;
      if (stripe < 0.22 && t.r(x, y, 2) < 0.8) c = D;
      t.set(x, y, mul(c, 0.94 + t.r(x, y, 5) * 0.12));
    }
  }
}
function logTop(t: Tile, bark: number, ring: number[], ringDark: number) {
  const R = ring.map(hex), RD = hex(ringDark), B = hex(bark);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    const c = d > 6.6 ? B : (Math.floor(d) % 2 === 0 ? RD : R[Math.floor(t.r(x, y) * R.length)]!);
    t.set(x, y, mul(c, 0.95 + t.r(x, y, 3) * 0.1));
  }
}
function leaves(t: Tile, pal: number[], holes = 0.22) {
  noise(t, pal, 0.55);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    if (t.r(x, y, 7) < holes) t.alpha(x, y, 0);
    else if (t.r(x, y, 8) < 0.12) t.shade(x, y, 0.72);
  }
}
function bevelBlock(t: Tile, base: number, hi: number, lo: number, speck?: number) {
  const B = hex(base), Hh = hex(hi), L = hex(lo);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    let c = mul(B, 0.95 + t.r(x, y) * 0.1);
    if (speck !== undefined && t.r(x, y, 2) < 0.07) c = hex(speck);
    if (x === 0 || y === 0) c = Hh;
    if (x === TS - 1 || y === TS - 1) c = L;
    if ((x === 1 || y === 1) && x < 15 && y < 15) c = mix(c, Hh, 0.5);
    t.set(x, y, c);
  }
}
function frame(t: Tile, col: number, w = 1) { const C = hex(col); for (let i = 0; i < TS; i++) for (let k = 0; k < w; k++) { t.set(i, k, C); t.set(i, TS - 1 - k, C); t.set(k, i, C); t.set(TS - 1 - k, i, C); } }
function emitAll(t: Tile, k: number) { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) t.emit(x, y, mul(t.get(x, y), k)); }
function moss(t: Tile, thr: number, bias: (x: number, y: number) => number) {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const m = hash3(x >> 2, y >> 1, t.seed + 1) * 0.55 + t.r(x, y, 2) * 0.45 + bias(x, y);
    if (m > thr) t.set(x, y, hex([0x557a2c, 0x4a6b26, 0x638c34, 0x6f9a3c][Math.floor(t.r(x, y, 3) * 4)]!));
  }
}

/** A lit/unlit window pane with a mullion cross, curtains and a warm glow gradient. */
function windowTile(t: Tile, glow: number[] | null, frameCol: number, curtain?: number) {
  const F = hex(frameCol);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    let c: C3; let e: C3 | null = null;
    if (glow) {
      const g = glow.map(hex);
      c = mul(mix(g[0]!, g[1]!, y / 15), 0.93 + t.r(x, y) * 0.12);
      e = c;
      if (curtain !== undefined && (x < 4 || x > 11) && y > 1) { c = mul(hex(curtain), 0.9 + t.r(x, y, 2) * 0.15); e = mul(c, 0.55); }
    } else {
      c = mix(hex(0x1a2436), hex(0x2c3d58), (x + 15 - y) / 30);
      if (Math.abs(x - y - 3) < 1.2 || Math.abs(x - y + 5) < 0.8) c = hex(0x4a6288);
    }
    if (x === 0 || y === 0 || x === 15 || y === 15 || x === 7 || x === 8 || y === 7) { c = mul(F, 0.9 + t.r(x, y, 3) * 0.2); e = null; }
    t.set(x, y, c); if (e) t.emit(x, y, e);
  }
}

type Painter = (t: Tile) => void;
const PAINT: Record<string, Painter> = {
  stone: (t) => { noise(t, [0x6f6f6f, 0x7b7b7b, 0x828282, 0x8c8c8c, 0x767676]); blotch(t, 0x5f5f5f, 6); blotch(t, 0x969696, 4, 9); },
  cobble: (t) => {
    const cells = Array.from({ length: 9 }, (_, i) => [t.r(i, 1, 1) * 16, t.r(1, i, 2) * 16, 0.75 + t.r(i, i, 3) * 0.45] as const);
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      let d1 = 1e9, d2 = 1e9, k = 0;
      for (let i = 0; i < cells.length; i++) for (const ox of [-16, 0, 16]) for (const oy of [-16, 0, 16]) {
        const c = cells[i]!, d = Math.hypot(x - c[0] - ox, y - c[1] - oy);
        if (d < d1) { d2 = d1; d1 = d; k = i; } else if (d < d2) d2 = d;
      }
      const cc = cells[k]!;
      let c = mul(hex(0x7d7d7d), cc[2] * (0.92 + t.r(x, y) * 0.16));
      if (d2 - d1 < 1.1) c = hex(0x4c4c4c);
      else if (d2 - d1 < 2 && y < cc[1]) c = mul(c, 1.12);
      t.set(x, y, c);
    }
  },
  mossy_cobble: (t) => { PAINT.cobble!(t); moss(t, 0.6, () => 0); },
  stone_bricks: (t) => bricks(t, 8, 8, [0x7a7a7a, 0x858585, 0x7f7f7f, 0x8b8b8b], 0x575757),
  mossy_stone_bricks: (t) => { PAINT.stone_bricks!(t); moss(t, 0.62, (_x, y) => (y > 9 ? 0.15 : 0)); },
  cracked_stone_bricks: (t) => { PAINT.stone_bricks!(t); let x = 3, y = 1; for (let i = 0; i < 18; i++) { t.set(x, y, hex(0x464646)); if (t.r(i, 0, 4) < 0.5) x += t.r(i, 1, 4) < 0.5 ? 1 : -1; else y++; x = Math.max(0, Math.min(15, x)); } },
  chiseled_stone: (t) => { bevelBlock(t, 0x7f7f7f, 0x9a9a9a, 0x5a5a5a); for (let i = 3; i < 13; i++) { t.set(i, 3, hex(0x5f5f5f)); t.set(i, 12, hex(0x5f5f5f)); t.set(3, i, hex(0x5f5f5f)); t.set(12, i, hex(0x5f5f5f)); } for (let i = 6; i < 10; i++) for (let j = 6; j < 10; j++) t.set(i, j, hex(0x6a6a6a)); },
  deepslate_bricks: (t) => bricks(t, 8, 4, [0x4a4a50, 0x45454b, 0x515158, 0x3f3f45], 0x26262b),
  deepslate_tiles: (t) => bricks(t, 8, 8, [0x37373d, 0x3d3d44, 0x34343a], 0x1e1e22, { offset: 0 }),
  smooth_stone: (t) => bevelBlock(t, 0x9e9e9e, 0xb5b5b5, 0x787878),
  polished_andesite: (t) => { noise(t, [0x7f8483, 0x868b8a, 0x8d9291, 0x787d7c], 0.6); frame(t, 0x6b706f); },
  oak_planks: (t) => planks(t, [0xa2824e, 0x9c7a46, 0xaa8a55, 0x94723f], 0x6b5130),
  spruce_planks: (t) => planks(t, [0x725431, 0x6a4e2d, 0x7a5a35, 0x654a2a], 0x47331c),
  dark_oak_planks: (t) => planks(t, [0x4a3119, 0x43301a, 0x523820, 0x3d2914], 0x2a1c0d),
  birch_planks: (t) => planks(t, [0xc8b77a, 0xd0bf84, 0xbfae70, 0xd8c890], 0x9e8c58),
  cherry_planks: (t) => planks(t, [0xe2b1a8, 0xd9a49b, 0xeabdb4, 0xcf978e], 0xa86f68),
  spruce_log: (t) => logSide(t, [0x3b2a17, 0x45311b, 0x4f3920, 0x342514], 0x24180c),
  spruce_log_top: (t) => logTop(t, 0x3b2a17, [0x7a5a35, 0x6e5030], 0x5a4024),
  dark_oak_log: (t) => logSide(t, [0x3a2a1b, 0x2f2214, 0x443222], 0x21170d),
  cherry_log: (t) => logSide(t, [0x3a1f22, 0x45262a, 0x331b1e, 0x4f2c30], 0x24121a),
  grass_top: (t) => { noise(t, [0x5b9a37, 0x4f8a2f, 0x67a83f, 0x73b448, 0x57933a], 0.35); blotch(t, 0x3f7426, 5); },
  dirt: (t) => { noise(t, [0x866043, 0x79563b, 0x8f6849, 0x6c4c33, 0x9b7653]); blotch(t, 0x5a3e28, 5); blotch(t, 0xa98a6a, 3, 8); },
  grass_side: (t) => { PAINT.dirt!(t); const G = [0x5b9a37, 0x4f8a2f, 0x67a83f, 0x73b448]; for (let x = 0; x < TS; x++) { const d = 3 + Math.floor(t.r(x, 0, 5) * 3); for (let y = 0; y < d; y++) t.set(x, y, hex(G[Math.floor(t.r(x, y, 6) * 4)]!)); } },
  path_top: (t) => noise(t, [0x9a7d4e, 0x8f7246, 0xa48756, 0x86693f]),
  gravel: (t) => noise(t, [0x6e6a68, 0x847f7d, 0x5a5654, 0x9a9592, 0x77726f], 0.2),
  sand: (t) => noise(t, [0xdbd3a0, 0xd2c992, 0xe3dcae, 0xcbc18a], 0.3),
  moss: (t) => noise(t, [0x56762c, 0x4c6b26, 0x628336, 0x5d7d31, 0x6f9140], 0.5),
  oak_leaves: (t) => leaves(t, [0x2f6b1f, 0x3a7d26, 0x47912f, 0x28591a, 0x52a038]),
  cherry_leaves: (t) => { leaves(t, [0xe99cc4, 0xf2b5d4, 0xdc84b3, 0xfacbe2, 0xd06fa2], 0.18); for (let i = 0; i < 6; i++) t.set(Math.floor(t.r(i, 3, 9) * 16), Math.floor(t.r(3, i, 9) * 16), hex(0xfff0f6)); },
  spruce_leaves: (t) => leaves(t, [0x24452a, 0x2c5232, 0x1e3a23, 0x34603a], 0.2),
  copper_block: (t) => { noise(t, [0xc06b49, 0xb5613f, 0xcf7a55, 0xa9583a], 0.5); blotch(t, 0xe39a74, 5); frame(t, 0x9a4f33); },
  cut_copper: (t) => { noise(t, [0xc06b49, 0xb5613f, 0xcf7a55, 0xa9583a], 0.6); for (let i = 0; i < TS; i++) { t.set(i, 7, hex(0x8f4a30)); t.set(7, i, hex(0x8f4a30)); t.set(i, 0, hex(0xe0916a)); t.set(0, i, hex(0xe0916a)); t.set(i, 8, hex(0xd98a63)); t.set(8, i, hex(0xd98a63)); } },
  exposed_copper: (t) => { noise(t, [0xa77e5f, 0x9c7a5a, 0xb28a6a, 0x8a8a6a], 0.5); blotch(t, 0x7fa08a, 6); frame(t, 0x80624a); },
  oxidized_copper: (t) => { noise(t, [0x4fab90, 0x47a086, 0x5bb99c, 0x3e8f78, 0x62c2a3], 0.5); blotch(t, 0x3a7f6c, 5); },
  oxidized_cut_copper: (t) => { noise(t, [0x4fab90, 0x47a086, 0x5bb99c], 0.6); for (let i = 0; i < TS; i++) { t.set(i, 7, hex(0x2f7362)); t.set(7, i, hex(0x2f7362)); t.set(i, 0, hex(0x72d1b2)); t.set(0, i, hex(0x72d1b2)); } },
  gold_block: (t) => { bevelBlock(t, 0xf2cc35, 0xfff38a, 0xb88a14); blotch(t, 0xffe066, 6); for (let i = 2; i < 6; i++) t.set(i, 2, hex(0xffffc0)); },
  iron_block: (t) => bevelBlock(t, 0xd6d6d6, 0xf4f4f4, 0x9a9a9a, 0xc0c0c0),
  dark_iron: (t) => bevelBlock(t, 0x2e3036, 0x4a4d55, 0x16171a, 0x3a3c42),
  glowstone: (t) => { noise(t, [0xc9893e, 0xf3c45c, 0xffe28a, 0x9d6a2c, 0xe8b04d], 0.3); t.emitFromAlbedo(1.1); },
  sea_lantern: (t) => { noise(t, [0xbfd8cf, 0xd6eae3, 0xa9c8bd, 0xe8f6f1], 0.5); frame(t, 0x7f9e95); t.emitFromAlbedo(1); },
  shroomlight: (t) => { noise(t, [0xf09a3c, 0xffb453, 0xe2802c, 0xffcf7a], 0.4); t.emitFromAlbedo(1); },
  dial_glass: (t) => {
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      let c = mix(hex(0xfff3d6), hex(0xffd9a0), t.r(x >> 2, y >> 2) * 0.5 + t.r(x, y) * 0.2);
      if (x === 0 || y === 0) c = mul(c, 0.8);
      t.set(x, y, c); t.emit(x, y, c);
    }
  },
  dial_amber: (t) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { let c = mix(hex(0xffc76a), hex(0xff9e3d), t.r(x >> 2, y >> 2) * 0.6 + t.r(x, y) * 0.2); if (x === 0 || y === 0) c = mul(c, 0.8); t.set(x, y, c); t.emit(x, y, c); } },
  dial_rose: (t) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { let c = mix(hex(0xff9fb0), hex(0xf06c86), t.r(x >> 2, y >> 2) * 0.6 + t.r(x, y) * 0.2); if (x === 0 || y === 0) c = mul(c, 0.8); t.set(x, y, c); t.emit(x, y, c); } },
  dial_teal: (t) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { let c = mix(hex(0x9fe0d8), hex(0x5cb8c4), t.r(x >> 2, y >> 2) * 0.6 + t.r(x, y) * 0.2); if (x === 0 || y === 0) c = mul(c, 0.8); t.set(x, y, c); t.emit(x, y, c); } },
  bookshelf: (t) => { planks(t, [0x9c7a46, 0xa2824e, 0x94723f], 0x6b5130); const cols = [0x8a2a22, 0x2a4a8a, 0x2f6a34, 0xc9a24a, 0x6a3a7a, 0xd8d0c0, 0x3a6e7a, 0xa8572a]; for (const y0 of [1, 9]) { let x = 1; while (x < 15) { const w = 1 + Math.floor(t.r(x, y0, 3) * 2), c = hex(cols[Math.floor(t.r(x, y0, 4) * cols.length)]!), hgt = 5 + Math.floor(t.r(x, y0, 5) * 2); for (let k = 0; k < w && x + k < 15; k++) for (let y = y0 + 6 - hgt; y < y0 + 6; y++) t.set(x + k, y, mul(c, (k === 0 ? 1.1 : 0.9) * (0.92 + t.r(x + k, y, 6) * 0.16))); x += w; } } },
  candle: (t) => { noise(t, [0xf1ece0, 0xe8e2d4, 0xf6f2ea], 0.7); for (let y = 0; y < 3; y++) for (let x = 6; x < 10; x++) { t.set(x, y, hex(0xffd27a)); t.emit(x, y, hex(0xffc060)); } },
  window_warm: (t) => windowTile(t, [0xffd98a, 0xffa94d], 0x3b2a1a),
  window_warm2: (t) => windowTile(t, [0xffe4a8, 0xffbf6a], 0x3b2a1a, 0xc0503c),
  window_cool: (t) => windowTile(t, [0xcfe8ff, 0x8fbfff], 0x2b2f38),
  window_pink: (t) => windowTile(t, [0xffc8de, 0xff8fbd], 0x3b2a2e, 0x7a3a8c),
  window_dark: (t) => windowTile(t, null, 0x2a2522),
  bricks: (t) => bricks(t, 8, 4, [0x9c4a3a, 0xa8523f, 0x8f4334, 0xb35a48], 0xbdae9c),
  terracotta_white: (t) => noise(t, [0xd1b2a1, 0xc9a998, 0xd8bba9], 0.7),
  terracotta_orange: (t) => noise(t, [0xa2532a, 0x9a4e27, 0xab5a2f], 0.7),
  terracotta_red: (t) => noise(t, [0x8f3d2e, 0x87392b, 0x974232], 0.7),
  terracotta_brown: (t) => noise(t, [0x4d3324, 0x553828, 0x472f21], 0.7),
  terracotta_cyan: (t) => noise(t, [0x575b5b, 0x5d6262, 0x525555], 0.7),
  terracotta_yellow: (t) => noise(t, [0xba8523, 0xb37f21, 0xc28b27], 0.7),
  white_concrete: (t) => noise(t, [0xcfd5d6, 0xd4dadb, 0xcbd1d2], 0.8),
  black_concrete: (t) => noise(t, [0x0b0d12, 0x0e1016, 0x090b0f], 0.8),
  quartz: (t) => noise(t, [0xece6df, 0xe7e0d8, 0xf1ebe5], 0.7),
  quartz_pillar: (t) => { PAINT.quartz!(t); for (let y = 0; y < TS; y++) { t.set(2, y, hex(0xd2cbc2)); t.set(13, y, hex(0xd2cbc2)); t.set(0, y, hex(0xc9c2b8)); t.set(15, y, hex(0xc9c2b8)); } },
  quartz_bricks: (t) => bricks(t, 8, 8, [0xebe5dd, 0xe6dfd6, 0xefe9e2], 0xcfc7bc),
  red_wool: (t) => noise(t, [0xa12722, 0xa92b25, 0x98231e, 0xb3302a], 0.3),
  white_wool: (t) => noise(t, [0xe9ecec, 0xdfe3e3, 0xf2f4f4], 0.3),
  yellow_wool: (t) => noise(t, [0xf8c627, 0xefbd20, 0xffd23a], 0.3),
  letter_cream: (t) => { bevelBlock(t, 0xf6ecd4, 0xfffaea, 0xd9c8a2); emitAll(t, 0.16); },
  letter_red: (t) => { bevelBlock(t, 0xe0363f, 0xff7077, 0xa11d26); emitAll(t, 0.2); },
  letter_edge: (t) => planks(t, [0x4a3119, 0x43301a, 0x523820], 0x2a1c0d),
  lantern: (t) => {
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      let c: C3 = hex(0x2b2d33); let e: C3 | null = null;
      if (y > 2 && y < 14 && x > 1 && x < 14) { c = mix(hex(0xffd27a), hex(0xffa040), (y - 3) / 11); e = c; if (x === 7 || x === 8 || y === 8) { c = hex(0x3a3d44); e = null; } }
      t.set(x, y, c); if (e) t.emit(x, y, e);
    }
  },
  paper: (t) => { noise(t, [0xf4f1ea, 0xeeeae1, 0xf8f6f0], 0.8); for (let y = 3; y < 14; y += 3) for (let x = 2; x < 14; x++) if (t.r(x, y) < 0.8) t.set(x, y, hex(0x9aa3b8)); },
  chain: (t) => {
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) t.set(x, y, [0, 0, 0], 0);
    for (let y = 0; y < TS; y++) { const k = (y % 8) < 4; for (const x of k ? [6, 9] : [7, 8]) t.set(x, y, hex(k ? 0x3c4048 : 0x5a5f6a)); if (y % 8 === 0 || y % 8 === 3) { t.set(7, y, hex(0x4a4f58)); t.set(8, y, hex(0x4a4f58)); } }
  },
  black: (t) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) t.set(x, y, [6, 6, 8]); },
  water: (t) => noise(t, [0x2f5fb0, 0x3466ba, 0x2a56a3, 0x3a70c4], 0.6),
  lamp_warm: (t) => { bevelBlock(t, 0xffc46a, 0xffe2a0, 0xb07a30); t.emitFromAlbedo(1.2); },
  red_light: (t) => { bevelBlock(t, 0xff3030, 0xff8080, 0xa01010); t.emitFromAlbedo(1.4); },
  banner_red: (t) => { noise(t, [0xb0242a, 0xa82128, 0xb92a30], 0.6); for (let i = 0; i < TS; i++) { t.set(i, 1, hex(0xf2cc35)); t.set(i, 14, hex(0xf2cc35)); } },
};

export const TILE_NAMES = Object.keys(PAINT);
export const TILE: Record<string, number> = Object.fromEntries(TILE_NAMES.map((n, i) => [n, i]));
export function paintTiles(): Tile[] { return TILE_NAMES.map((n, i) => { const t = new Tile(n, 1000 + i * 7919); PAINT[n]!(t); return t; }); }

// ---------------------------------------------------------------- blocks
export interface BlockDef {
  name: string;
  /** Tile per face: [+x, -x, +y, -y, +z, -z]. */
  faces: [number, number, number, number, number, number];
  opaque: boolean;
  solid: boolean;
  cutout: boolean;
  /** Emitted block light (0..15) for the flood fill. */
  light: number;
  /** Don't cull faces against other blocks of the same id (fancy leaves). */
  fancy?: boolean;
}
export const BLOCKS: BlockDef[] = [];
export const BID: Record<string, number> = {};
type Six = [string, string, string, string, string, string];
function def(name: string, tiles: string | [string, string, string] | Six, o: Partial<BlockDef> = {}) {
  const tl: string[] = typeof tiles === 'string' ? [tiles, tiles, tiles, tiles, tiles, tiles] : tiles.length === 3 ? [tiles[2], tiles[2], tiles[0], tiles[1], tiles[2], tiles[2]] : tiles;
  const faces = tl.map((n) => { const k = TILE[n]; if (k === undefined) throw new Error('tile ' + n); return k; }) as BlockDef['faces'];
  BID[name] = BLOCKS.length; BLOCKS.push({ name, faces, opaque: true, solid: true, cutout: false, light: 0, ...o });
}
def('air', 'stone', { opaque: false, solid: false });
for (const n of ['stone', 'cobble', 'mossy_cobble', 'stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'chiseled_stone', 'deepslate_bricks', 'deepslate_tiles', 'smooth_stone', 'polished_andesite',
  'oak_planks', 'spruce_planks', 'dark_oak_planks', 'birch_planks', 'cherry_planks', 'dirt', 'gravel', 'sand', 'moss',
  'copper_block', 'cut_copper', 'exposed_copper', 'oxidized_copper', 'oxidized_cut_copper', 'gold_block', 'iron_block', 'dark_iron',
  'bricks', 'terracotta_white', 'terracotta_orange', 'terracotta_red', 'terracotta_brown', 'terracotta_cyan', 'terracotta_yellow', 'white_concrete', 'black_concrete',
  'quartz', 'quartz_bricks', 'red_wool', 'white_wool', 'yellow_wool', 'letter_cream', 'letter_red', 'letter_edge', 'window_dark', 'black', 'banner_red']) def(n, n);
def('spruce_log', ['spruce_log_top', 'spruce_log_top', 'spruce_log']);
def('dark_oak_log', ['spruce_log_top', 'spruce_log_top', 'dark_oak_log']);
def('cherry_log', ['spruce_log_top', 'spruce_log_top', 'cherry_log']);
def('quartz_pillar', ['quartz', 'quartz', 'quartz_pillar']);
def('grass', ['grass_top', 'dirt', 'grass_side']);
def('path', ['path_top', 'dirt', 'dirt']);
def('oak_leaves', 'oak_leaves', { opaque: false, cutout: true, fancy: true });
def('cherry_leaves', 'cherry_leaves', { opaque: false, cutout: true, fancy: true });
def('spruce_leaves', 'spruce_leaves', { opaque: false, cutout: true, fancy: true });
def('glowstone', 'glowstone', { light: 15 });
def('sea_lantern', 'sea_lantern', { light: 15 });
def('shroomlight', 'shroomlight', { light: 15 });
def('lamp_warm', 'lamp_warm', { light: 15 });
def('red_light', 'red_light', { light: 6 });
def('paper', 'paper');
def('bookshelf', ['oak_planks', 'oak_planks', 'bookshelf']);
def('candle', 'candle', { light: 12 });
def('dial_glass', 'dial_glass');
def('dial_amber', 'dial_amber');
def('dial_rose', 'dial_rose');
def('dial_teal', 'dial_teal');
for (const n of ['window_warm', 'window_warm2', 'window_cool', 'window_pink']) def(n, n);
/** Letter blocks: cream/red front (+z local) with dark-wood / gold edges (outline read). */
def('letter', ['letter_edge', 'letter_edge', 'letter_edge', 'letter_edge', 'letter_cream', 'letter_edge']);
def('letter_accent', ['gold_block', 'gold_block', 'gold_block', 'gold_block', 'letter_red', 'gold_block']);
def('water', 'water', { opaque: false, solid: false });

export const isOpaque = (id: number) => id !== 0 && BLOCKS[id]!.opaque;
export const isSolid = (id: number) => id !== 0 && BLOCKS[id]!.solid;
