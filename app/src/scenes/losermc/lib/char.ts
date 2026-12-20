// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Kit — original MC-height character (32 px = 2 blocks): procedural 64x64 skin in the MC box layout (base + overlay
// layer), articulated rig (hips/body/head/arms/legs), pose blending, a trailing knitted red scarf and the confession
// letter in his right hand. Lambert materials patched to take the world's block light / sky light at his position.
import * as THREE from 'three';

const PX = 1 / 16;
type C3 = [number, number, number];
const hx = (h: number): C3 => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
function hs(x: number, y: number, s: number) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

class Skin {
  data = new Uint8Array(64 * 64 * 4);
  set(x: number, y: number, c: C3, a = 255) { if (x < 0 || y < 0 || x > 63 || y > 63) return; const i = (y * 64 + x) * 4; this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2]; this.data[i + 3] = a; }
  /** Fill one face of a box in MC layout. face: top|bottom|right|front|left|back. fn(x, y, w, h) -> colour or null (transparent). */
  face(u0: number, v0: number, w: number, h: number, d: number, face: string, fn: (x: number, y: number, fw: number, fh: number) => C3 | null) {
    const r: Record<string, [number, number, number, number]> = {
      top: [u0 + d, v0, w, d], bottom: [u0 + d + w, v0, w, d], right: [u0, v0 + d, d, h], front: [u0 + d, v0 + d, w, h], left: [u0 + d + w, v0 + d, d, h], back: [u0 + d + w + d, v0 + d, w, h],
    };
    const [fx, fy, fw, fh] = r[face]!;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const c = fn(x, y, fw, fh); if (c) this.set(fx + x, fy + y, c); else this.set(fx + x, fy + y, [0, 0, 0], 0); }
  }
  all(u0: number, v0: number, w: number, h: number, d: number, fn: (face: string, x: number, y: number, fw: number, fh: number) => C3 | null) {
    for (const f of ['top', 'bottom', 'right', 'front', 'left', 'back']) this.face(u0, v0, w, h, d, f, (x, y, fw, fh) => fn(f, x, y, fw, fh));
  }
}

const n = (c: number, x: number, y: number, s: number, k = 0.08): C3 => { const b = hx(c), m = 1 + (hs(x, y, s) - 0.5) * 2 * k; return [b[0] * m, b[1] * m, b[2] * m]; };

function paintKit(): Skin {
  const S = new Skin();
  const SKIN = 0xc98b64, SKIN_D = 0xb37552, HAIR = 0x5b3420, HAIR_D = 0x43261a, HAIR_L = 0x77482b;
  const JACK = 0x2f5d3a, JACK_D = 0x244a2e, JACK_L = 0x3c7349, CUFF = 0x1d3a26, COLLAR = 0xe9dcbf, TEE = 0xe2a92b;
  const JEAN = 0x2b3a5c, JEAN_D = 0x212d48, JEAN_L = 0x3a4d76, SHOE = 0xececec, SOLE = 0xc4302b;
  // head (0,0) 8x8x8
  S.all(0, 0, 8, 8, 8, (f, x, y) => {
    if (f === 'top') return n(HAIR, x, y, 1);
    if (f === 'bottom') return n(SKIN_D, x, y, 2);
    if (f === 'front') {
      if (y <= 1) return n(y === 1 && x === 5 ? HAIR_L : HAIR, x, y, 3);
      if (y === 2) return x === 0 || x >= 6 ? n(HAIR, x, y, 3) : n(x === 1 || x === 5 ? HAIR_D : SKIN, x, y, 3, 0.04);
      if (y === 3) return (x === 1 || x === 2 || x === 5 || x === 6) ? hx(HAIR_D) : n(SKIN, x, y, 4, 0.03);
      if (y === 4) { if (x === 1 || x === 6) return hx(0xf4f4f4); if (x === 2 || x === 5) return hx(0x2a1a10); return n(SKIN, x, y, 4, 0.03); }
      if (y === 5) return (x === 3 || x === 4) ? hx(SKIN_D) : n(SKIN, x, y, 5, 0.03);
      if (y === 6) return (x === 3 || x === 4) ? hx(0x7a3c30) : n(SKIN, x, y, 6, 0.03);
      return n(SKIN, x, y, 7, 0.03);
    }
    if (f === 'back') return n(y < 7 ? HAIR : HAIR_D, x, y, 8);
    // sides: hair to row 3 + sideburn, ear at row 4-5 near back
    if (y < 3) return n(HAIR, x, y, 9);
    if (y < 5 && ((f === 'right' && x < 3) || (f === 'left' && x > 4))) return n(HAIR, x, y, 9);
    if (y === 4 && ((f === 'right' && x === 4) || (f === 'left' && x === 3))) return hx(SKIN_D);
    return n(SKIN, x, y, 10, 0.04);
  });
  // hair overlay (32,0): messy fringe + cowlick bumps
  S.all(32, 0, 8, 8, 8, (f, x, y) => {
    if (f === 'top') return hs(x, y, 11) < 0.85 ? n(HAIR, x, y, 11) : null;
    if (f === 'bottom') return null;
    if (f === 'front') return y === 0 || (y === 1 && x !== 2 && x !== 3) || (y === 2 && (x === 0 || x === 6 || x === 7)) ? n(y === 0 ? HAIR_L : HAIR, x, y, 12) : null;
    if (f === 'back') return y < 7 ? n(HAIR, x, y, 13) : null;
    return y < 3 || (y < 5 && ((f === 'right' && x < 2) || (f === 'left' && x > 5))) ? n(HAIR, x, y, 14) : null;
  });
  // body (16,16) 8x12x4: open bomber over mustard tee
  S.all(16, 16, 8, 12, 4, (f, x, y) => {
    if (f === 'top') return n(COLLAR, x, y, 20);
    if (f === 'bottom') return n(CUFF, x, y, 21);
    if (f === 'front') {
      if (y === 0) return (x === 3 || x === 4) ? n(SKIN, x, y, 22) : n(COLLAR, x, y, 22);
      if (y === 1 && (x < 2 || x > 5)) return n(COLLAR, x, y, 22);
      if (y >= 10) return n(CUFF, x, y, 23, 0.05);
      if (x >= 3 && x <= 4 || (x === 2 || x === 5) && y > 1) {
        if (x === 3 && y === 5) return hx(0xc23b3b); if (x === 4 && y === 5) return hx(0xc23b3b); if (y === 6 && (x === 3 || x === 4)) return hx(0xa82f2f);
        return n(TEE, x, y, 24, 0.05);
      }
      if (x === 1 && y > 3 && y < 7) return n(JACK_D, x, y, 25);
      return n(x === 0 || x === 7 ? JACK_D : JACK, x, y, 25);
    }
    if (f === 'back') { if (y >= 10) return n(CUFF, x, y, 26, 0.05); if (y === 0) return n(COLLAR, x, y, 26); return n(y > 2 && y < 7 && x > 1 && x < 6 ? JACK_L : JACK, x, y, 26); }
    return y >= 10 ? n(CUFF, x, y, 27, 0.05) : n(JACK_D, x, y, 27);
  });
  // arms (right 40,16 / left 32,48) 4x12x4: green sleeves, cuffs, hands
  const arm = (u0: number, v0: number, s: number) => S.all(u0, v0, 4, 12, 4, (f, x, y) => {
    if (f === 'top') return n(JACK, x, y, s);
    if (f === 'bottom') return n(SKIN_D, x, y, s);
    if (y >= 10) return n(SKIN, x, y, s + 1, 0.04);
    if (y >= 8) return n(CUFF, x, y, s + 2, 0.05);
    return n(y < 1 ? JACK_L : JACK, x, y, s + 3);
  });
  arm(40, 16, 30); arm(32, 48, 40);
  // legs (right 0,16 / left 16,48) 4x12x4: jeans + white sneakers with red soles
  const leg = (u0: number, v0: number, s: number) => S.all(u0, v0, 4, 12, 4, (f, x, y) => {
    if (f === 'top') return n(JEAN, x, y, s);
    if (f === 'bottom') return hx(SOLE);
    if (y === 11) return hx(SOLE);
    if (y >= 9) return f === 'front' && y === 9 && (x === 1 || x === 2) ? hx(0xc4302b) : n(SHOE, x, y, s + 1, 0.03);
    if ((f === 'right' || f === 'left') && x === 1) return n(JEAN_L, x, y, s + 2);
    return n(y % 4 === 3 ? JEAN_D : JEAN, x, y, s + 3);
  });
  leg(0, 16, 50); leg(16, 48, 60);
  return S;
}

/** Generic original MC-height look: hair, face, top (+ tee panel), bottoms (skirt / trousers), shoes. */
export interface Look { skin: number; hair: number; hair2?: number; streak?: number; eyes?: number; top: number; top2?: number; tee?: number; bottom: number; bottom2?: number; skirt?: boolean; socks?: number; shoes: number; longHair?: boolean; cheeks?: number }
function shadeHex(h: number, k: number) { const c = hx(h); return (Math.round(c[0] * k) << 16) | (Math.round(c[1] * k) << 8) | Math.round(c[2] * k); }
function plaid(a: number, b: number, x: number, y: number): C3 { const A = hx(a), Bc = hx(b); if (x % 3 === 0 || y % 3 === 0) return (x % 3 === 0 && y % 3 === 0) ? Bc : [A[0] * 0.75, A[1] * 0.75, A[2] * 0.75]; return x % 6 === 1 ? [Math.min(255, A[0] * 1.3), A[1] * 1.2, A[2] * 1.2] : A; }
function paintLook(L: Look, seed: number): Skin {
  const S = new Skin(), sd = (k: number) => seed * 13 + k;
  const SK = L.skin, SKD = shadeHex(L.skin, 0.86), H = L.hair, H2 = L.hair2 ?? shadeHex(L.hair, 0.8), ST = L.streak, LH = !!L.longHair;
  S.all(0, 0, 8, 8, 8, (f, x, y) => {
    if (f === 'top') return n(H, x, y, sd(1));
    if (f === 'bottom') return n(SKD, x, y, sd(2));
    if (f === 'front') {
      const side = (x === 0 || x === 7) && LH;
      if (y <= 1) return n(ST !== undefined && x >= 5 ? ST : H, x, y, sd(3));
      if (y === 2) return x === 0 || x === 7 ? n(ST !== undefined && x === 7 ? ST : H, x, y, sd(3)) : n(SK, x, y, sd(3), 0.03);
      if (y === 3) return (x === 1 || x === 2 || x === 5 || x === 6) ? hx(H2) : side ? hx(H) : n(SK, x, y, sd(4), 0.03);
      if (y === 4) { if (x === 1 || x === 6) return hx(0xf4f4f4); if (x === 2 || x === 5) return hx(L.eyes ?? 0x2a1a10); if (side) return hx(H); return n(SK, x, y, sd(4), 0.03); }
      if (y === 5) { if (L.cheeks !== undefined && (x === 1 || x === 6)) return hx(L.cheeks); if (side) return hx(H); return n(SK, x, y, sd(5), 0.03); }
      if (y === 6) return (x === 3 || x === 4) ? hx(shadeHex(SK, 0.62)) : side ? hx(H) : n(SK, x, y, sd(6), 0.03);
      return side ? hx(H) : n(SK, x, y, sd(7), 0.03);
    }
    if (f === 'back') return n(ST !== undefined && x < 2 ? ST : H, x, y, sd(8));
    if (y < 3 || LH) return n(H, x, y, sd(9));
    return n(SK, x, y, sd(10), 0.04);
  });
  S.all(32, 0, 8, 8, 8, () => null);
  const TOP = L.top, TOP2 = L.top2 ?? shadeHex(L.top, 0.82), TEE = L.tee, PB = L.bottom2 ?? 0x3a0e12;
  S.all(16, 16, 8, 12, 4, (f, x, y) => {
    if (f === 'top') return n(TOP, x, y, sd(20));
    if (f === 'bottom') return n(L.bottom, x, y, sd(21));
    if (L.skirt && y >= 10) return plaid(L.bottom, PB, x, y);
    if (f === 'front' && TEE !== undefined && x >= 2 && x <= 5 && y < 10) return n(TEE, x, y, sd(22), 0.04);
    if (f === 'front' && y === 0 && (x === 3 || x === 4)) return n(SK, x, y, sd(23));
    return n(y >= 10 ? TOP2 : x === 0 || x === 7 ? TOP2 : TOP, x, y, sd(24));
  });
  const arm = (u0: number, v0: number, s2: number) => S.all(u0, v0, 4, 12, 4, (f, x, y) => {
    if (f === 'top') return n(TOP, x, y, s2);
    if (f === 'bottom' || y >= 10) return n(SK, x, y, s2 + 1, 0.04);
    return n(y >= 8 ? TOP2 : TOP, x, y, s2 + 2);
  });
  arm(40, 16, sd(30)); arm(32, 48, sd(40));
  const leg = (u0: number, v0: number, s2: number) => S.all(u0, v0, 4, 12, 4, (f, x, y) => {
    if (f === 'top') return L.skirt ? plaid(L.bottom, PB, x, y) : n(L.bottom, x, y, s2);
    if (f === 'bottom' || y >= 10) return n(L.shoes, x, y, s2 + 1, 0.05);
    if (L.skirt) { if (y <= 2) return plaid(L.bottom, PB, x, y); if (L.socks !== undefined && y >= 7) return n(L.socks, x, y, s2 + 2, 0.03); return n(SK, x, y, s2 + 3, 0.04); }
    return n(y % 4 === 3 ? shadeHex(L.bottom, 0.85) : L.bottom, x, y, s2 + 4);
  });
  leg(0, 16, sd(50)); leg(16, 48, sd(60));
  return S;
}
export const MIRA: Look = { skin: 0xe8b896, hair: 0x1d1a24, streak: 0xb48ee0, top: 0xd9a032, tee: 0xf1ede4, bottom: 0xb3262e, bottom2: 0x5e1015, skirt: true, socks: 0xf2f2f2, shoes: 0x6b3e22, longHair: true, cheeks: 0xe58c8c, eyes: 0x3a2a50 };
/** Deterministic townsfolk looks (original palettes). */
export function folkLook(i: number): Look {
  const r = (k: number) => hs(i, k, 77);
  const skins = [0xf1c8a4, 0xd9a07a, 0xb57a52, 0x8a5a3a, 0xe8b896], hairs = [0x2a1e16, 0x6b4224, 0xc9a24a, 0x1d1a24, 0x8a2e1e, 0xd9d4cc];
  const tops = [0x3f6fb5, 0xc2433d, 0x4a9a58, 0xe0b23a, 0x7b4fa8, 0xe8e2d4, 0x2f8a8a, 0xd46a2a], bots = [0x2b3a5c, 0x4a3a2a, 0x3a3a3f, 0x5a6e3a, 0x7a2a2a];
  const pick = <T,>(a: T[], k: number) => a[Math.floor(r(k) * a.length)]!;
  return { skin: pick(skins, 1), hair: pick(hairs, 2), top: pick(tops, 3), tee: r(4) < 0.4 ? 0xf1ede4 : undefined, bottom: pick(bots, 5), skirt: r(6) < 0.3, socks: 0xeeeeee, shoes: r(7) < 0.5 ? 0x2a2a2e : 0x6b3e22, longHair: r(8) < 0.4, cheeks: r(9) < 0.3 ? 0xe58c8c : undefined };
}

/** Box geometry (w,h,d in px) with MC-layout UVs at (u0,v0) on a 64x64 skin; origin at the pivot offset `pv` (px). */
function partGeo(w: number, h: number, d: number, u0: number, v0: number, pv: [number, number, number], inflate = 0) {
  const g = new THREE.BoxGeometry((w + inflate * 2) * PX, (h + inflate * 2) * PX, (d + inflate * 2) * PX);
  g.translate(pv[0] * PX, pv[1] * PX, pv[2] * PX);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  // three box face order: +x (left), -x (right), +y (top), -y (bottom), +z (front), -z (back)
  const rects: [number, number, number, number, boolean][] = [
    [u0 + d + w, v0 + d, d, h, false], [u0, v0 + d, d, h, false], [u0 + d, v0, w, d, false], [u0 + d + w, v0, w, d, true], [u0 + d, v0 + d, w, h, false], [u0 + d + w + d, v0 + d, w, h, false],
  ];
  for (let f = 0; f < 6; f++) {
    const [rx, ry, rw, rh, flip] = rects[f]!;
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k, U = uv.getX(i), V = uv.getY(i);
      const vv = flip ? V : 1 - V;
      uv.setXY(i, (rx + U * rw) / 64, (ry + vv * rh) / 64);
    }
  }
  return g;
}

export interface Pose {
  /** root offset (blocks) and yaw (rad) are given separately; these are joint angles in radians */
  body: [number, number, number]; // pitch (lean fwd +), yaw, roll
  head: [number, number, number];
  armR: [number, number, number]; // pitch (fwd swing -), yaw, roll (outward +)
  armL: [number, number, number];
  legR: [number, number, number];
  legL: [number, number, number];
  /** vertical hip offset in blocks (crouch < 0) */
  hip: number;
}
export const POSE0 = (): Pose => ({ body: [0, 0, 0], head: [0, 0, 0], armR: [0, 0, 0], armL: [0, 0, 0], legR: [0, 0, 0], legL: [0, 0, 0], hip: 0 });
export function lerpPose(a: Pose, b: Pose, k: number): Pose {
  const L = (p: [number, number, number], q: [number, number, number]): [number, number, number] => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  return { body: L(a.body, b.body), head: L(a.head, b.head), armR: L(a.armR, b.armR), armL: L(a.armL, b.armL), legR: L(a.legR, b.legR), legL: L(a.legL, b.legL), hip: a.hip + (b.hip - a.hip) * k };
}
const D = Math.PI / 180;
/** Library of poses (phase in cycles for gaits). */
export const POSES = {
  stand: (t: number): Pose => { const b = Math.sin(t * 2.4) * 0.5; return { ...POSE0(), body: [0.02, 0, 0], head: [-0.03 + b * 0.02, 0, 0], armR: [-0.05, 0, 0.06 + b * 0.02], armL: [-0.05, 0, -0.06 - b * 0.02] }; },
  /** sitting on an edge, legs dangling and swinging; arms holding the letter on the lap */
  sit: (t: number): Pose => { const s = Math.sin(t * 3.1); return { ...POSE0(), body: [0.12, 0, 0], head: [0.35, 0, 0], armR: [-0.9, 0.2, 0.05], armL: [-0.85, -0.25, -0.05], legR: [-1.25 + s * 0.12, 0, 0.03], legL: [-1.3 - s * 0.12, 0, -0.03], hip: -0.75 }; },
  run: (ph: number, k = 1): Pose => {
    const s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 4);
    return { ...POSE0(), body: [0.22 * k, s * 0.12 * k, 0], head: [-0.12 * k, -s * 0.08 * k, 0], armR: [s * 1.05 * k, 0, 0.1], armL: [-s * 1.05 * k, 0, -0.1], legR: [-s * 0.95 * k, 0, 0], legL: [s * 0.95 * k, 0, 0], hip: -Math.abs(c) * 0.06 * k };
  },
  climb: (ph: number): Pose => { const p = POSES.run(ph, 0.85); p.body[0] = 0.32; p.head[0] = -0.25; return p; },
  leap: (k: number): Pose => ({ ...POSE0(), body: [0.35 - k * 0.2, 0, 0], head: [-0.3, 0, 0], armR: [-2.6 * k - 0.4, 0, 0.35], armL: [0.9 * k, 0, -0.4], legR: [-1.0 * k, 0, 0], legL: [0.7 * k, 0, 0], hip: 0 }),
  /** look up in awe */
  lookUp: (t: number): Pose => { const p = POSES.stand(t); p.head = [-0.7, 0.15, 0]; p.body[0] = -0.08; return p; },
  /** looking down at the letter held in both hands */
  readLetter: (t: number): Pose => { const p = POSES.stand(t); p.head = [0.45, 0, 0]; p.armR = [-1.1, 0.35, 0.05]; p.armL = [-1.0, -0.35, -0.05]; return p; },
  /** sitting in a cart: legs forward, knees hidden by the cart */
  cartSit: (t: number): Pose => { const s = Math.sin(t * 9) * 0.04; return { ...POSE0(), body: [-0.05 + s, 0, 0], head: [0.05, 0, 0], armR: [-0.7, 0, 0.15], armL: [-0.7, 0, -0.15], legR: [-1.45, 0, 0.02], legL: [-1.45, 0, -0.02], hip: -0.7 }; },
  /** standing in the cart, letter arm raised high */
  cartCheer: (t: number): Pose => { const s = Math.sin(t * 6); return { ...POSE0(), body: [-0.12, 0, 0.04 * s], head: [-0.35, 0, 0], armR: [-2.9, 0, 0.25 + s * 0.06], armL: [-0.3, 0, -0.9 - s * 0.1], legR: [0.05, 0, 0.04], legL: [-0.05, 0, -0.04], hip: -0.06 }; },
  crouchLand: (k: number): Pose => ({ ...POSE0(), body: [0.55 * k, 0, 0], head: [-0.4 * k, 0, 0], armR: [-0.6 * k, 0, 0.5 * k], armL: [-0.6 * k, 0, -0.5 * k], legR: [-0.5 * k, 0, 0.05], legL: [0.25 * k, 0, -0.05], hip: -0.28 * k }),
};

export class Character {
  root = new THREE.Group();
  hips = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group();
  armR = new THREE.Group(); armL = new THREE.Group(); legR = new THREE.Group(); legL = new THREE.Group();
  letter: THREE.Mesh;
  scarfSegs: THREE.Mesh[] = [];
  private scarfNeck: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  letterMat!: THREE.MeshLambertMaterial;
  u = { uBlk: { value: 0 }, uSky: { value: 1 }, uBlockCol: { value: new THREE.Color(1.0, 0.62, 0.3).multiplyScalar(2.2) }, uRim: { value: 0 }, uSat: { value: 1 } };
  /** World-space AABB (min, max) of the body voxels at the last pose (for clipping QA). */
  constructor(look: 'kit' | Look = 'kit', opts: { scarf?: boolean; letter?: 'red' | 'blue' | null; beret?: number; seed?: number } = {}) {
    const isKit = look === 'kit';
    const skin = isKit ? paintKit() : paintLook(look, opts.seed ?? 1);
    const tex = new THREE.DataTexture(skin.data, 64, 64, THREE.RGBAFormat);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.needsUpdate = true;
    this.mat = this.patch(new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.FrontSide }));
    const overlayMat = this.patch(new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, m = this.mat) => { const me = new THREE.Mesh(geo, m); me.castShadow = true; me.receiveShadow = true; parent.add(me); return me; };
    this.root.add(this.hips);
    this.hips.position.set(0, 12 * PX, 0);
    this.hips.add(this.body); this.body.add(this.head);
    this.head.position.set(0, 12 * PX, 0);
    add(this.body, partGeo(8, 12, 4, 16, 16, [0, 6, 0]));
    add(this.head, partGeo(8, 8, 8, 0, 0, [0, 4, 0]));
    add(this.head, partGeo(8, 8, 8, 32, 0, [0, 4, 0], 0.55), overlayMat);
    // cowlick tuft
    if (isKit) { const tuft = new THREE.Mesh(new THREE.BoxGeometry(2 * PX, 2 * PX, 1 * PX), new THREE.MeshLambertMaterial({ color: 0x5b3420 })); tuft.position.set(1 * PX, 8.9 * PX, -1 * PX); tuft.rotation.z = -0.4; tuft.castShadow = true; this.head.add(tuft); }
    if (opts.beret !== undefined) { const bm = this.patch(new THREE.MeshLambertMaterial({ color: opts.beret })); const b1 = new THREE.Mesh(new THREE.BoxGeometry(9.6 * PX, 1.6 * PX, 9.6 * PX), bm); b1.position.set(-0.6 * PX, 8.6 * PX, -0.4 * PX); b1.rotation.z = 0.12; const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.2 * PX, 1.2 * PX, 1.2 * PX), bm); b2.position.set(0, 9.9 * PX, 0); for (const b of [b1, b2]) { b.castShadow = true; this.head.add(b); } }
    this.body.add(this.armR, this.armL);
    this.armR.position.set(-6 * PX, 10 * PX, 0); this.armL.position.set(6 * PX, 10 * PX, 0);
    add(this.armR, partGeo(4, 12, 4, 40, 16, [0, -4, 0]));
    add(this.armL, partGeo(4, 12, 4, 32, 48, [0, -4, 0]));
    this.hips.add(this.legR, this.legL);
    this.legR.position.set(-2 * PX, 0, 0); this.legL.position.set(2 * PX, 0, 0);
    add(this.legR, partGeo(4, 12, 4, 0, 16, [0, -6, 0]));
    add(this.legL, partGeo(4, 12, 4, 16, 48, [0, -6, 0]));
    // letter: envelope in the right hand with a red pixel-heart wax seal
    const lt = new Uint8Array(16 * 16 * 4);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const i = (y * 16 + x) * 4; let c: C3 = [244, 240, 230];
      if (Math.abs(x - 7.5) * 0.9 + 4 > y + 2 && y < 8 && Math.abs(Math.abs(x - 7.5) - (7 - y)) < 1) c = [205, 196, 182];
      const heart = [[6, 7], [7, 7], [9, 7], [10, 7], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8], [10, 8], [11, 8], [6, 9], [7, 9], [8, 9], [9, 9], [10, 9], [7, 10], [8, 10], [9, 10], [8, 11]];
      const star = [[8, 6], [7, 7], [8, 7], [9, 7], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8], [10, 8], [11, 8], [7, 9], [8, 9], [9, 9], [6, 10], [7, 10], [9, 10], [10, 10]];
      if (opts.letter === 'blue') { c = [126, 168, 222]; if (Math.abs(Math.abs(x - 7.5) - (7 - y)) < 1 && y < 8) c = [98, 136, 190]; if (star.some(([a, b2]) => a === x && b2 === y)) c = [246, 206, 64]; }
      else if (heart.some(([hx2, hy]) => hx2 === x && hy === y)) c = [212, 30, 48];
      if (x === 0 || y === 0 || x === 15 || y === 15) c = [214, 206, 192];
      lt[i] = c[0]; lt[i + 1] = c[1]; lt[i + 2] = c[2]; lt[i + 3] = 255;
    }
    const ltex = new THREE.DataTexture(lt, 16, 16); ltex.magFilter = THREE.NearestFilter; ltex.colorSpace = THREE.SRGBColorSpace; ltex.needsUpdate = true;
    const lm = this.patch(new THREE.MeshLambertMaterial({ map: ltex, emissive: 0xffe2b8, emissiveMap: ltex, emissiveIntensity: 0 }));
    this.letterMat = lm;
    this.letter = new THREE.Mesh(new THREE.BoxGeometry(8 * PX, 5.5 * PX, 0.6 * PX), lm);
    this.letter.position.set(0, -12.5 * PX, -3.2 * PX); this.letter.rotation.set(-1.25, 0, 0);
    this.letter.castShadow = true; this.armR.add(this.letter); this.letter.visible = opts.letter !== null;
    // scarf: knitted red neck wrap + trailing segments (world space, posed in update)
    const scTex = new Uint8Array(8 * 8 * 4);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = (y * 8 + x) * 4; const k = (x + y) % 3 === 0 ? 0.78 : 1; const c: C3 = y === 7 ? [236, 222, 196] : [200 * k, 36 * k, 46 * k]; scTex[i] = c[0]; scTex[i + 1] = c[1]; scTex[i + 2] = c[2]; scTex[i + 3] = 255; }
    const st = new THREE.DataTexture(scTex, 8, 8); st.magFilter = THREE.NearestFilter; st.colorSpace = THREE.SRGBColorSpace; st.needsUpdate = true;
    const sm = this.patch(new THREE.MeshLambertMaterial({ map: st }));
    this.scarfNeck = new THREE.Mesh(new THREE.BoxGeometry(9.2 * PX, 2.2 * PX, 5.2 * PX), sm);
    this.scarfNeck.position.set(0, 11.2 * PX, 0); this.scarfNeck.castShadow = true; this.body.add(this.scarfNeck);
    const scarf = opts.scarf ?? isKit; this.scarfNeck.visible = scarf;
    for (let i = 0; i < (scarf ? 9 : 0); i++) {
      const g = new THREE.BoxGeometry(3 * PX, 0.9 * PX, 3.2 * PX); g.translate(0, 0, -1.6 * PX);
      const m = new THREE.Mesh(g, sm); m.castShadow = true; this.scarfSegs.push(m);
    }
  }
  /** Lambert patch: world block light + sky light at the character, rim boost, desaturation (time freeze). */
  private patch(m: THREE.MeshLambertMaterial) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uBlk, uSky, uRim, uSat; uniform vec3 uBlockCol;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uBlockCol * pow(uBlk, 2.4);')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= mix(0.06, 1.0, pow(uSky, 1.6));');
    };
    m.customProgramCacheKey = () => 'lmc-char';
    return m;
  }
  /** Scarf trail: `anchorAt(dt)` returns the neck-back world position dt seconds ago (closed-form path). */
  addTo(scene: THREE.Object3D) { scene.add(this.root); for (const s of this.scarfSegs) scene.add(s); }
  pose(p: Pose) {
    this.hips.position.y = 12 * PX + p.hip;
    this.body.rotation.set(p.body[0], p.body[1], p.body[2], 'YXZ');
    this.head.rotation.set(p.head[0], p.head[1], p.head[2], 'YXZ');
    this.armR.rotation.set(p.armR[0], p.armR[1], -p.armR[2], 'XYZ');
    this.armL.rotation.set(p.armL[0], p.armL[1], -p.armL[2], 'XYZ');
    this.legR.rotation.set(p.legR[0], p.legR[1], p.legR[2]);
    this.legL.rotation.set(p.legL[0], p.legL[1], p.legL[2]);
  }
  place(pos: THREE.Vector3, yaw: number) { this.root.position.copy(pos); this.root.rotation.set(0, yaw, 0); this.root.updateMatrixWorld(true); }
  /** Pose the scarf tail. hist[k] = world neck position k*lag seconds ago (k = 0 now). wind: world vector (blocks/s). */
  scarf(t: number, hist: THREE.Vector3[], wind: THREE.Vector3, freeze = false) {
    const neck = new THREE.Vector3(0, 10.6 * PX, -2.6 * PX); this.body.localToWorld(neck);
    const off = neck.clone().sub(hist[0]!);
    let prev = neck.clone();
    const L = 2.9 * PX, d = new THREE.Vector3(), tgt = new THREE.Vector3(), fl = freeze ? 0 : 1;
    for (let i = 0; i < this.scarfSegs.length; i++) {
      const h = hist[Math.min(i + 1, hist.length - 1)]!;
      tgt.copy(h).add(off);
      d.copy(tgt).sub(prev);
      d.y -= 0.16;
      d.addScaledVector(wind, 0.012 * (1 + 0.5 * Math.sin(t * 11 - i * 0.9) * fl));
      d.x += Math.sin(t * 13 - i * 1.3) * 0.03 * fl * Math.min(1, wind.length() * 0.2);
      d.z += Math.cos(t * 12.1 - i) * 0.03 * fl * Math.min(1, wind.length() * 0.2);
      if (d.lengthSq() < 1e-8) d.set(0, -1, 0);
      d.normalize();
      const seg = this.scarfSegs[i]!;
      seg.position.copy(prev);
      seg.lookAt(tgt.copy(prev).sub(d));
      prev.addScaledVector(d, L);
    }
  }
  /** Light at the character (0..1 sky, 0..1 block). */
  setLight(sky: number, blk: number) { this.u.uSky.value = sky; this.u.uBlk.value = blk; }
  /** World-space boxes of the main parts (for clipping checks). */
  parts(): THREE.Box3[] {
    const out: THREE.Box3[] = [];
    this.root.updateMatrixWorld(true);
    for (const g of [this.body, this.head, this.armR, this.armL, this.legR, this.legL]) { const b = new THREE.Box3(); for (const c of g.children) if ((c as THREE.Mesh).isMesh && c !== this.letter) b.expandByObject(c); out.push(b); }
    return out;
  }
}
