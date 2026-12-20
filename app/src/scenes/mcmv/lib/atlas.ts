// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Procedural 16×16 pixel-art block textures (our own designs), packed in one atlas + an emissive atlas.
import * as THREE from 'three';

export const TILE = 16, COLS = 16;
export const T = {
  grassTop: 0, grassSide: 1, dirt: 2, stone: 3, cobble: 4, planks: 5, logSide: 6, logTop: 7, leaves: 8, sand: 9,
  water: 10, glass: 11, snow: 12, snowSide: 13, ice: 14, brick: 15,
  roof: 16, paper: 17, gold: 18, lantern: 19, glow: 20, darkStone: 21, coralPink: 22, coralTeal: 23, coralGold: 24,
  woolWhite: 25, woolRed: 26, woolPink: 27, woolYellow: 28, woolTeal: 29, woolAmber: 30, woolNavy: 31,
  blossom: 32, mossStone: 33, copper: 34, copperGreen: 35, clockFace: 36, gear: 37, flowerRed: 38, flowerYellow: 39,
  rail: 40, path: 41, crystal: 42, aurora: 43, inkPaper: 44, woolLilac: 45, sandStone: 46, kelp: 47,
} as const;
const EMISSIVE = new Set<number>([T.lantern, T.glow, T.crystal, T.aurora, T.clockFace]);

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export { rng };
type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const jit = (c: RGB, r: () => number, a: number): RGB => { const k = 1 + (r() - 0.5) * a; return [c[0] * k, c[1] * k, c[2] * k]; };

type Px = (x: number, y: number, c: RGB, a?: number) => void;
type Painter = (px: Px, r: () => number) => void;
const each = (fn: (x: number, y: number) => void) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) fn(x, y); };
const noiseFill = (pal: string[], amt = 0.18): Painter => (px, r) => {
  const C = pal.map(hex);
  each((x, y) => px(x, y, jit(C[Math.floor(r() * C.length)]!, r, amt)));
};
const topLayer = (base: Painter, pal: string[], amt: number): Painter => (px, r) => {
  base(px, r);
  const C = pal.map(hex);
  for (let x = 0; x < 16; x++) { const d = 3 + Math.floor(r() * 3); for (let y = 0; y < d; y++) px(x, y, jit(C[Math.floor(r() * C.length)]!, r, amt)); }
};
const dots = (base: Painter, pts: number[][], cols: string[]): Painter => (px, r) => {
  base(px, r);
  for (const [x, y] of pts) { px(x!, y!, hex(cols[0]!)); px(x! + 1, y!, hex(cols[1]!)); px(x!, y! + 1, hex(cols[2] ?? cols[0]!)); }
};

const P: Record<number, Painter> = {};
P[T.grassTop] = noiseFill(['#5fae3f', '#55a03a', '#6cbb48', '#4c9433', '#78c452'], 0.14);
P[T.dirt] = noiseFill(['#8a5c3a', '#7a4f31', '#97683f', '#6c452a'], 0.14);
P[T.grassSide] = topLayer(P[T.dirt]!, ['#5fae3f', '#55a03a', '#6cbb48'], 0.12);
P[T.stone] = noiseFill(['#8b8d90', '#7f8184', '#96989b', '#75777a'], 0.1);
P[T.darkStone] = noiseFill(['#45464d', '#3c3d44', '#4f5058'], 0.12);
P[T.cobble] = (px, r) => {
  noiseFill(['#7d7f83', '#909296', '#6c6e72'], 0.1)(px, r);
  for (let i = 0; i < 26; i++) px(Math.floor(r() * 16), Math.floor(r() * 16), hex('#55575b'));
};
P[T.mossStone] = (px, r) => { P[T.cobble]!(px, r); for (let i = 0; i < 60; i++) px(Math.floor(r() * 16), Math.floor(r() * 16), jit(hex('#5d8a3c'), r, 0.2)); };
P[T.planks] = (px, r) => {
  const b = ['#b98a54', '#a87a48', '#c4955c'].map(hex);
  each((x, y) => { const row = Math.floor(y / 4); const seam = y % 4 === 3 || x === (row * 7) % 16; px(x, y, seam ? hex('#7c5630') : jit(b[row % 3]!, r, 0.06)); });
};
P[T.logSide] = (px, r) => each((x, y) => px(x, y, jit(hex(x % 4 === 0 ? '#4e3520' : '#6b4a2b'), r, 0.14)));
P[T.logTop] = (px, r) => each((x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); px(x, y, jit(hex(d > 6.5 ? '#5b3e24' : Math.floor(d) % 2 ? '#b08a5a' : '#c49c68'), r, 0.06)); });
P[T.leaves] = (px, r) => { const g = ['#3f8a35', '#367a2e', '#4b9b3d', '#2c6626'].map(hex); each((x, y) => px(x, y, jit(g[Math.floor(r() * 4)]!, r, 0.2), r() < 0.12 ? 0 : 1)); };
P[T.blossom] = (px, r) => { const g = ['#f4a7c4', '#f7bfd3', '#ea8db2', '#fcd5e3'].map(hex); each((x, y) => px(x, y, jit(g[Math.floor(r() * 4)]!, r, 0.1), r() < 0.1 ? 0 : 1)); };
P[T.sand] = noiseFill(['#e6d49b', '#dcc98e', '#efdda8', '#d4c084'], 0.08);
P[T.sandStone] = (px, r) => { noiseFill(['#dcc58b', '#d2ba80'], 0.06)(px, r); for (let x = 0; x < 16; x++) { px(x, 4, hex('#bfa56c')); px(x, 11, hex('#bfa56c')); } };
P[T.water] = (px, r) => each((x, y) => px(x, y, jit(hex((x + y * 2) % 7 < 2 ? '#4f8fd9' : '#3a74c4'), r, 0.06), 0.82));
P[T.glass] = (px) => each((x, y) => {
  const e = x === 0 || y === 0 || x === 15 || y === 15;
  const s = (x - y === 3 || x - y === 4) && x > 3 && x < 12;
  px(x, y, hex(e ? '#d8eef5' : s ? '#ffffff' : '#bfe3ee'), e ? 1 : s ? 0.7 : 0.18);
});
P[T.snow] = noiseFill(['#f4f8fb', '#eaf0f6', '#fbfdff'], 0.04);
P[T.snowSide] = topLayer(P[T.dirt]!, ['#f1f5f9', '#e8eef4'], 0.04);
P[T.ice] = (px, r) => { noiseFill(['#9fd0f2', '#a9d8f6', '#93c6ea'], 0.05)(px, r); for (let i = 0; i < 10; i++) px(3 + i, 2 + Math.floor(i * 0.7), hex('#e3f4ff')); };
P[T.brick] = (px, r) => each((x, y) => { const row = Math.floor(y / 4); const mortar = y % 4 === 3 || (x + (row % 2) * 4) % 8 === 7; px(x, y, mortar ? hex('#c9bfb2') : jit(hex('#a4523f'), r, 0.14)); });
P[T.roof] = (px, r) => each((x, y) => { const edge = y % 4 === 3; const alt = (x % 8 < 4) === (Math.floor(y / 4) % 2 === 0); px(x, y, edge ? hex('#6e2f2a') : jit(hex(alt ? '#b4473c' : '#a13f36'), r, 0.08)); });
P[T.paper] = noiseFill(['#f6efe0', '#efe6d3', '#faf5ea'], 0.03);
P[T.inkPaper] = (px, r) => { P[T.paper]!(px, r); for (let x = 0; x < 16; x++) px(x, 5 + Math.floor(Math.sin(x * 0.7) * 1.5), hex('#5b6e9a')); };
P[T.gold] = (px, r) => each((x, y) => { const e = x === 0 || y === 0 || x === 15 || y === 15; px(x, y, e ? hex('#c98f1b') : jit(hex((x + y) % 9 === 0 ? '#fff3a8' : '#f2c43c'), r, 0.06)); });
P[T.lantern] = (px, r) => each((x, y) => { const fr = x < 2 || x > 13 || y < 2 || y > 13 || x === 7 || x === 8; px(x, y, fr ? hex('#3b2a1e') : jit(hex('#ffcf6b'), r, 0.1)); });
P[T.glow] = (px, r) => each((x, y) => px(x, y, jit(hex((x * 3 + y * 5) % 7 < 2 ? '#fff0b0' : '#f5c25a'), r, 0.12)));
P[T.crystal] = (px, r) => each((x, y) => px(x, y, jit(hex(Math.abs(x - y) < 2 || Math.abs(x + y - 15) < 2 ? '#e6d6ff' : '#9a7cf0'), r, 0.1)));
P[T.aurora] = (px, r) => each((x, y) => px(x, y, jit(hex(y < 6 ? '#7df0c8' : y < 11 ? '#5bc6e8' : '#b48cf2'), r, 0.08)));
P[T.coralPink] = noiseFill(['#ff7aa8', '#f2669a', '#ff95ba'], 0.12);
P[T.coralTeal] = noiseFill(['#3cc9b5', '#2fb3a1', '#55dcc8'], 0.12);
P[T.coralGold] = noiseFill(['#ffb648', '#f2a13a', '#ffc96a'], 0.12);
P[T.kelp] = (px, r) => each((x, y) => px(x, y, jit(hex('#3e8f4a'), r, 0.15), Math.abs(x - 8 - Math.sin(y * 0.6) * 2) < 3 ? 1 : 0));
P[T.copper] = noiseFill(['#c8713f', '#b86536', '#d9844f'], 0.08);
P[T.copperGreen] = noiseFill(['#4fae94', '#5fbfa3', '#3f9a82', '#c8713f'], 0.08);
P[T.clockFace] = (px, r) => each((x, y) => {
  const d = Math.hypot(x - 7.5, y - 7.5);
  const tick = d > 5.2 && d < 7 && (Math.abs(x - 7.5) < 1 || Math.abs(y - 7.5) < 1);
  px(x, y, d > 7.4 ? hex('#6b4a2b') : tick ? hex('#3b2a1e') : jit(hex('#fff4d6'), r, 0.03));
});
P[T.gear] = (px, r) => each((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); px(x, y, jit(hex(d < 2.5 ? '#5e4a2c' : (x + y) % 4 === 0 ? '#e3b04b' : '#c99a3c'), r, 0.08)); });
P[T.flowerRed] = dots(P[T.grassTop]!, [[4, 4], [11, 6], [6, 11], [12, 12]], ['#e8413c', '#ff6b5e', '#c92f2c']);
P[T.flowerYellow] = dots(P[T.grassTop]!, [[3, 9], [10, 3], [12, 11], [6, 5]], ['#ffd447', '#fff08a', '#e0b02a']);
P[T.rail] = (px, r) => { P[T.planks]!(px, r); for (let y = 0; y < 16; y++) { px(3, y, hex('#9aa1a8')); px(12, y, hex('#9aa1a8')); px(4, y, hex('#6c737a')); px(11, y, hex('#6c737a')); } };
P[T.path] = noiseFill(['#a58a5a', '#b39866', '#9a7f50'], 0.08);
const WOOL: [number, string][] = [[T.woolWhite, '#eeeeea'], [T.woolRed, '#c8372f'], [T.woolPink, '#f08cb0'], [T.woolYellow, '#f6cf3a'], [T.woolTeal, '#2fa59a'], [T.woolAmber, '#e48a2a'], [T.woolNavy, '#2b3a6b'], [T.woolLilac, '#a98fe0']];
for (const [k, c] of WOOL) P[k] = (px, r) => each((x, y) => px(x, y, jit(hex(c), r, (x + y * 3) % 5 === 0 ? 0.25 : 0.08)));

let cached: { map: THREE.CanvasTexture; emissive: THREE.CanvasTexture; rows: number } | null = null;
export function atlas() {
  if (cached) return cached;
  const n = Math.max(...Object.values(T)) + 1, rows = Math.ceil(n / COLS);
  const mk = () => { const c = document.createElement('canvas'); c.width = COLS * TILE; c.height = rows * TILE; return c; };
  const cv = mk(), ce = mk();
  const g = cv.getContext('2d')!, ge = ce.getContext('2d')!;
  ge.fillStyle = '#000'; ge.fillRect(0, 0, ce.width, ce.height);
  for (let id = 0; id < n; id++) {
    const paint = P[id]; if (!paint) continue;
    const ox = (id % COLS) * TILE, oy = Math.floor(id / COLS) * TILE, r = rng(1000 + id * 7919);
    const img = g.createImageData(TILE, TILE);
    paint((x, y, c, a = 1) => {
      const i = (y * TILE + x) * 4;
      img.data[i] = Math.max(0, Math.min(255, c[0])); img.data[i + 1] = Math.max(0, Math.min(255, c[1])); img.data[i + 2] = Math.max(0, Math.min(255, c[2])); img.data[i + 3] = a * 255;
    }, r);
    g.putImageData(img, ox, oy);
    if (EMISSIVE.has(id)) ge.putImageData(img, ox, oy);
  }
  const tex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  cached = { map: tex(cv), emissive: tex(ce), rows };
  return cached;
}
/** UV rect [u0,v0,u1,v1] of a tile (inset against bleeding). */
export function tileUV(id: number): [number, number, number, number] {
  const rows = atlas().rows, W = COLS * TILE, H = rows * TILE;
  const x = (id % COLS) * TILE, y = Math.floor(id / COLS) * TILE, e = 0.02;
  return [(x + e) / W, 1 - (y + TILE - e) / H, (x + TILE - e) / W, 1 - (y + e) / H];
}
export const isEmissive = (id: number) => EMISSIVE.has(id);
export const isCutout = (id: number) => id === T.glass || id === T.water || id === T.leaves || id === T.blossom || id === T.kelp;
