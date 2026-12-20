// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Kai + Juno: hand-painted 64x64 skins (MC box layout). Kai: dark messy hair, teal-slate jacket open over a cream tee,
// dark jeans, white sneakers. Juno: long honey-gold hair with a gold clip, freckles, peach-ivory knit dress, cream shoes.
// Expressions swap the face rows; `glow` lifts Juno's skin toward warm gold (acts 5-9).
import { hash3 } from '../../../engine/voxel/core/math';
import type { Expr } from '../../../engine/voxel/render/character';
export { applySkin } from '../../icefairy/lib/skins';

type Part = 'head' | 'body' | 'armR' | 'armL' | 'legR' | 'legL';
type Face = 'top' | 'bottom' | 'right' | 'front' | 'left' | 'back';
const UV: Record<Part, { base: [number, number]; over: [number, number]; size: [number, number, number] }> = {
  head: { base: [0, 0], over: [32, 0], size: [8, 8, 8] }, body: { base: [16, 16], over: [16, 32], size: [8, 12, 4] },
  armR: { base: [40, 16], over: [40, 32], size: [4, 12, 4] }, armL: { base: [32, 48], over: [48, 48], size: [4, 12, 4] },
  legR: { base: [0, 16], over: [0, 32], size: [4, 12, 4] }, legL: { base: [16, 48], over: [0, 48], size: [4, 12, 4] },
};
const region = (u0: number, v0: number, w: number, h: number, d: number, f: Face): [number, number, number, number] =>
  f === 'top' ? [u0 + d, v0, w, d] : f === 'bottom' ? [u0 + d + w, v0, w, d] : f === 'right' ? [u0, v0 + d, d, h] : f === 'front' ? [u0 + d, v0 + d, w, h] : f === 'left' ? [u0 + d + w, v0 + d, d, h] : [u0 + 2 * d + w, v0 + d, w, h];
const hx = (h: number) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
type Fn = (f: Face, x: number, y: number, w: number, h: number) => number | null;
function painter(seed: number) {
  const D = new Uint8Array(64 * 64 * 4);
  const set = (x: number, y: number, c: number | null) => { const i = (y * 64 + x) * 4; if (c === null) { D[i + 3] = 0; return; } const C = hx(c), n = 1 + (hash3(x, y, seed) - 0.5) * 0.08; D[i] = Math.min(255, C[0]! * n); D[i + 1] = Math.min(255, C[1]! * n); D[i + 2] = Math.min(255, C[2]! * n); D[i + 3] = 255; };
  const box = (p: Part, over: boolean, fn: Fn) => { const b = UV[p], [w, h, d] = b.size, [u0, v0] = over ? b.over : b.base; for (const f of ['top', 'bottom', 'right', 'front', 'left', 'back'] as Face[]) { const [ru, rv, rw, rh] = region(u0, v0, w, h, d, f); for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) set(ru + x, rv + y, fn(f, x, y, rw, rh)); } };
  return { D, box };
}

export function kaiSkin(face: Expr = 'open'): Uint8Array {
  const { D, box } = painter(31);
  const SK = 0xd29a74, SKD = 0xb8805e, H = 0x1e1612, H2 = 0x34261c, EYE = 0x3a5a8a, JK = 0x2f6a72, JK2 = 0x245459, TEE = 0xf2e8d4, JEAN = 0x283050, JEAN2 = 0x1f2640, SHOE = 0xf4f4f0;
  box('head', false, (f, x, y) => {
    if (f === 'top') return (x * 2 + y) % 3 ? H : H2; if (f === 'bottom') return SKD;
    if (f === 'back') return y < 7 ? ((x + y) % 4 ? H : H2) : SKD;
    if (f === 'front') {
      if (y === 0) return H; if (y === 1) return x === 2 || x === 5 || x === 6 ? SK : H; if (y === 2) return x === 0 || x === 7 ? H : x === 1 ? H2 : SK;
      if (y === 3) return x === 1 || x === 2 || x === 5 || x === 6 ? (face === 'surprise' ? SK : 0x4a3626) : SK;
      if (y === 4) { if (face === 'blink') return x === 1 || x === 2 || x === 5 || x === 6 ? SKD : SK; return x === 1 || x === 6 ? 0xffffff : x === 2 || x === 5 ? EYE : SK; }
      if (y === 5) return x === 3 || x === 4 ? 0xbc8462 : SK;
      if (y === 6) return face === 'smile' ? (x >= 2 && x <= 5 ? 0x7a3a2a : SK) : face === 'surprise' ? (x === 3 || x === 4 ? 0x3a1a14 : SK) : x === 3 || x === 4 ? 0x8a5040 : SK;
      if (y === 7) return face === 'smile' && (x === 3 || x === 4) ? 0xe8e0d8 : SK;
      return SK;
    }
    return y < 3 || (y < 4 && (f === 'right' ? x < 2 : x > 1)) ? H : SK;
  });
  box('head', true, (f, x, y) => (f === 'top' && hash3(x, y, 5) < 0.7 ? H2 : f === 'front' && y === 0 && (x < 3 || x > 5) ? H : f === 'back' && y < 6 ? H2 : (f === 'left' || f === 'right') && y < 2 ? H2 : null));
  box('body', false, (f, x, y) => { if (f === 'top') return JK; if (f === 'bottom') return JEAN; if (y >= 11) return JEAN; if (f === 'front') return x >= 2 && x <= 5 ? (y === 0 ? SK : TEE) : (x === 1 || x === 6) && y < 10 ? JK2 : JK; return y === 10 ? JK2 : JK; });
  box('body', true, (f, x, y) => (f === 'front' && (x === 1 || x === 6) && y < 9 ? JK2 : f === 'front' && (x === 0 || x === 7) && y === 6 ? JK2 : null));
  for (const a of ['armR', 'armL'] as Part[]) { box(a, false, (f, x, y) => (f === 'top' ? JK : f === 'bottom' ? SKD : y < 10 ? (y === 9 ? JK2 : JK) : SK)); box(a, true, (f, x, y) => (y === 9 && f !== 'top' && f !== 'bottom' ? JK2 : null)); }
  for (const l of ['legR', 'legL'] as Part[]) { box(l, false, (f, x, y) => (f === 'top' ? JEAN : f === 'bottom' ? 0xd8d8d0 : y >= 10 ? (y === 10 ? 0xe0e0d8 : SHOE) : y % 4 === 3 ? JEAN2 : JEAN)); box(l, true, () => null); }
  return D;
}

export function junoSkin(face: Expr = 'open', glow = 0): Uint8Array {
  const { D, box } = painter(47);
  const mix = (a: number, b: number, k: number) => { const A = hx(a), Bc = hx(b); return (Math.round(A[0]! + (Bc[0]! - A[0]!) * k) << 16) | (Math.round(A[1]! + (Bc[1]! - A[1]!) * k) << 8) | Math.round(A[2]! + (Bc[2]! - A[2]!) * k); };
  const SK = mix(0xf4d0b4, 0xffe6b0, glow), SKD = mix(0xe0b496, 0xf8d090, glow), FR = 0xd89a78, H = 0xe8b860, H2 = 0xf6d68a, H3 = 0xc8943e, EYE = 0x5a8a4a, CH = 0xf0a0a0, CLIP = 0xffd040;
  const DR = 0xf8cfb4, DR2 = 0xfde6d4, DR3 = 0xe8b49a, SHOE = 0xf0e4d0;
  box('head', false, (f, x, y) => {
    if (f === 'top') return (x * 3 + y) % 4 ? H : H2; if (f === 'bottom') return SKD;
    if (f === 'back') return (x + y) % 3 === 0 ? H3 : H;
    if (f === 'front') {
      if (y <= 1) return (x + y) % 3 ? H : H2; if (y === 2) return x <= 1 || x === 7 ? H : x === 6 ? CLIP : SK;
      if (x === 0 || x === 7) return y % 2 ? H3 : H;
      if (y === 3) return face === 'surprise' && (x === 2 || x === 5) ? 0x2a2a2a : SK;
      if (y === 4) { if (face === 'blink') return x === 2 || x === 5 ? SKD : SK; return x === 1 || x === 6 ? 0xffffff : x === 2 || x === 5 ? EYE : SK; }
      if (y === 5) return x === 1 || x === 6 ? CH : (x === 2 || x === 5) && glow < 0.5 ? FR : SK;
      if (y === 6) return face === 'smile' ? (x >= 3 && x <= 4 ? 0xd0607a : x === 2 || x === 5 ? 0xe08a90 : SK) : x === 3 || x === 4 ? 0xe07a8a : SK;
      return SK;
    }
    return y % 2 ? H3 : H;
  });
  box('head', true, (f, x, y) => {
    if (f === 'top') return hash3(x, y, 9) < 0.5 ? H2 : null;
    if (f === 'back') return y > 1 ? (x % 3 === 0 ? H3 : H2) : null;
    if (f === 'right' || f === 'left') return y > 1 ? ((x + y) % 4 === 0 ? H3 : H) : null;
    if (f === 'front' && y === 2 && x === 6) return CLIP;
    return null;
  });
  box('body', false, (f, x, y) => { if (f === 'top') return DR; if (f === 'bottom') return DR3; if (f === 'front' && y === 0) return x >= 2 && x <= 5 ? SK : DR2; if (f === 'back' && y < 6) return (x + y) % 3 === 0 ? H3 : H; if (y === 6) return DR3; return (x + y * 2) % 4 === 0 ? DR2 : DR; });
  box('body', true, (f, x, y) => (y >= 8 && f !== 'top' && f !== 'bottom' ? ((x + y) % 2 ? DR : DR2) : f === 'back' && y < 7 ? (x % 2 ? H : H2) : null));
  for (const a of ['armR', 'armL'] as Part[]) { box(a, false, (f, x, y) => (f === 'top' ? DR : f === 'bottom' ? SKD : y < 4 ? (y === 3 ? DR3 : DR) : SK)); box(a, true, () => null); }
  for (const l of ['legR', 'legL'] as Part[]) { box(l, false, (f, x, y) => (f === 'top' ? DR : f === 'bottom' ? 0xd8c8b0 : y < 4 ? ((x + y) % 2 ? DR : DR2) : y >= 10 ? SHOE : SK)); box(l, true, (f, x, y) => (y < 3 && f !== 'top' && f !== 'bottom' ? (y === 2 ? DR3 : DR2) : null)); }
  return D;
}
