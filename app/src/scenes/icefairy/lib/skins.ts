// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Hand-painted 64x64 skins (MC box layout) for the two leads: the hero (original face, ICE's colour blocking: teal tee,
// blue jeans, dark brown hair) and the fairy (strawberry-blonde long hair, flower crown, pink layered dress).
// Expressions swap the face rows. Returns RGBA arrays for VoxelCharacter textures.
import * as THREE from 'three';
import { hash3 } from '../../../engine/voxel/core/math';
import type { VoxelCharacter, Expr } from '../../../engine/voxel/render/character';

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
  const set = (x: number, y: number, c: number | null, k = 1) => { const i = (y * 64 + x) * 4; if (c === null) { D[i + 3] = 0; return; } const C = hx(c), n = 1 + (hash3(x, y, seed) - 0.5) * 0.1 * k; D[i] = Math.min(255, C[0]! * n); D[i + 1] = Math.min(255, C[1]! * n); D[i + 2] = Math.min(255, C[2]! * n); D[i + 3] = 255; };
  const box = (p: Part, over: boolean, fn: Fn) => { const b = UV[p], [w, h, d] = b.size, [u0, v0] = over ? b.over : b.base; for (const f of ['top', 'bottom', 'right', 'front', 'left', 'back'] as Face[]) { const [ru, rv, rw, rh] = region(u0, v0, w, h, d, f); for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) set(ru + x, rv + y, fn(f, x, y, rw, rh)); } };
  return { D, box };
}

export function heroSkin(face: Expr = 'open'): Uint8Array {
  const { D, box } = painter(11);
  const SK = 0xc8956d, SKD = 0xb07f5a, H = 0x2e1f12, H2 = 0x3d2a18, EYE = 0x4a2f8a, TEE = 0x14a3a8, TEE2 = 0x0f8c91, JEAN = 0x3b44a8, JEAN2 = 0x323a90, SHOE = 0x56565c;
  box('head', false, (f, x, y) => {
    if (f === 'top') return (x + y) % 3 ? H : H2; if (f === 'bottom') return SKD;
    if (f === 'back') return y < 7 ? H : SKD;
    if (f === 'front') {
      if (y === 0) return H; if (y === 1) return x === 3 || x === 6 ? SK : H; if (y === 2) return x === 0 || x === 7 ? H : SK;
      if (y === 3) return face === 'surprise' && (x === 1 || x === 6) ? 0xffffff : SK;
      if (y === 4) { if (face === 'blink') return x === 1 || x === 2 || x === 5 || x === 6 ? SKD : SK; return x === 1 || x === 6 ? 0xffffff : x === 2 || x === 5 ? EYE : SK; }
      if (y === 5) return x === 3 || x === 4 ? 0x9a6a48 : SK;
      if (y === 6) return face === 'smile' ? (x >= 2 && x <= 5 ? 0x6a3a28 : SK) : face === 'surprise' ? (x === 3 || x === 4 ? 0x3a1a14 : SK) : x === 3 || x === 4 ? 0x7a4a34 : SK;
      if (y === 7) return face === 'surprise' && (x === 3 || x === 4) ? 0x3a1a14 : SK;
      return SK;
    }
    return y < 2 || (y < 3 && (f === 'right' ? x < 3 : x > 0)) ? H : SK;
  });
  box('head', true, (f, x, y) => (f === 'top' && hash3(x, y, 5) < 0.6 ? H2 : f === 'front' && y === 0 && (x < 2 || x > 5) ? H2 : f === 'back' && y < 5 ? H2 : null));
  box('body', false, (f, x, y) => { if (f === 'top') return TEE; if (f === 'bottom') return JEAN; if (y >= 11) return JEAN; if (f === 'front' && y === 0 && x >= 2 && x <= 5) return SK; return y === 10 ? TEE2 : (x + y * 3) % 7 === 0 ? TEE2 : TEE; });
  box('body', true, () => null);
  for (const a of ['armR', 'armL'] as Part[]) { box(a, false, (f, x, y) => (f === 'top' ? TEE : f === 'bottom' ? SKD : y < 4 ? (y === 3 ? TEE2 : TEE) : y >= 11 ? SKD : SK)); box(a, true, () => null); }
  for (const l of ['legR', 'legL'] as Part[]) { box(l, false, (f, x, y) => (f === 'top' ? JEAN : f === 'bottom' ? 0x3a3a3e : y >= 10 ? SHOE : y % 4 === 3 ? JEAN2 : JEAN)); box(l, true, () => null); }
  return D;
}

export function fairySkin(face: Expr = 'open', glow = false): Uint8Array {
  const { D, box } = painter(23);
  const SK = glow ? 0xffeef0 : 0xf6d2bf, SKD = 0xe8b9a4, H = 0xe0904a, H2 = 0xf2b06a, H3 = 0xc8743a, EYE = 0x3c9a5a, CH = 0xf3a0a8;
  const DR = 0xf6a6c8, DR2 = 0xfcd0e2, DR3 = 0xe884b0, LEAF = 0x5aa23c, LEAF2 = 0x3f8030, F1 = 0xffffff, F2 = 0xff8ac0, F3 = 0xffe070;
  box('head', false, (f, x, y) => {
    if (f === 'top') return (x * 3 + y) % 4 ? H : H2; if (f === 'bottom') return SKD;
    if (f === 'back') return (x + y) % 3 === 0 ? H3 : H;
    if (f === 'front') {
      if (y <= 1) return (x + y) % 3 ? H : H2; if (y === 2) return x === 0 || x === 7 || x === 1 ? H : (x === 4 ? H2 : SK);
      if (x === 0 || x === 7) return y % 2 ? H3 : H;
      if (y === 3) return face === 'surprise' && (x === 2 || x === 5) ? 0x2a2a2a : SK;
      if (y === 4) { if (face === 'blink') return x === 2 || x === 5 ? SKD : SK; return x === 1 || x === 6 ? 0xffffff : x === 2 || x === 5 ? EYE : SK; }
      if (y === 5) return x === 1 || x === 6 ? CH : SK;
      if (y === 6) return face === 'smile' ? (x === 3 || x === 4 ? 0xd0607a : SK) : x === 3 || x === 4 ? 0xe07a8a : SK;
      return SK;
    }
    return y % 2 ? H3 : H;
  });
  // flower crown band (overlay row 1-2) + long hair on the overlay sides/back
  box('head', true, (f, x, y) => {
    if (f === 'top') return x === 0 || x === 7 || y === 0 || y === 7 ? ((x + y) % 3 === 0 ? F2 : (x + y) % 3 === 1 ? LEAF : F1) : null;
    if (y === 1) return (x + (f === 'front' ? 0 : 2)) % 3 === 0 ? F2 : (x % 3 === 1 ? F1 : LEAF); if (y === 2) return x % 4 === 2 ? F3 : x % 2 ? LEAF2 : null;
    if (f === 'back') return y > 2 ? (x % 3 === 0 ? H3 : H2) : null;
    if (f === 'right' || f === 'left') return y > 2 ? ((x + y) % 4 === 0 ? H3 : H) : null;
    return null;
  });
  box('body', false, (f, x, y) => { if (f === 'top') return DR; if (f === 'bottom') return DR3; if (f === 'front' && y === 0) return x >= 2 && x <= 5 ? SK : DR2; if (y === 4) return DR2; if (y > 7) return (x + y) % 2 ? DR : DR2; return (x === 3 || x === 4) && f === 'front' && y < 4 ? DR2 : DR; });
  box('body', true, (f, x, y) => (y >= 9 && f !== 'top' && f !== 'bottom' ? ((x + y) % 2 ? DR2 : DR3) : null));
  for (const a of ['armR', 'armL'] as Part[]) { box(a, false, (f, x, y) => (f === 'top' ? DR2 : f === 'bottom' ? SKD : y < 3 ? (y === 2 ? DR2 : DR) : SK)); box(a, true, () => null); }
  for (const l of ['legR', 'legL'] as Part[]) { box(l, false, (f, x, y) => (f === 'top' ? DR : f === 'bottom' ? 0xd06090 : y < 5 ? ((x + y) % 2 ? DR : DR2) : y >= 10 ? 0xf080b0 : SK)); box(l, true, (f, x, y) => (y < 4 && f !== 'top' && f !== 'bottom' ? (y === 3 ? DR3 : DR2) : null)); }
  return D;
}

const tex = (d: Uint8Array) => { const t = new THREE.DataTexture(d, 64, 64, THREE.RGBAFormat); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.needsUpdate = true; return t; };
/** Replace a VoxelCharacter's expression textures with a painter. */
export function applySkin(c: VoxelCharacter, paint: (f: Expr) => Uint8Array) {
  for (const f of ['open', 'blink', 'smile', 'surprise'] as Expr[]) { c.faces[f].dispose(); c.faces[f] = tex(paint(f)); }
  c.mat.map = c.faces.open; c.mat.needsUpdate = true;
}
