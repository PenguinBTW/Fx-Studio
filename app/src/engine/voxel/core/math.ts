// Small pure math kit for the voxel core (no three.js): vectors, quaternions, 4x4 rigid transforms, easing,
// integer hashes and a seeded RNG. Shared by the compose-time solvers, the QA tools and (mirrored) the shaders.

export type V3 = [number, number, number];
export type Q4 = [number, number, number, number]; // x, y, z, w

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, t: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const easeOutCubic = (u: number) => 1 - Math.pow(1 - clamp(u), 3);
export const easeInOutCubic = (u: number) => { const x = clamp(u); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeOutBack = (u: number, s = 1.9) => { const q = clamp(u) - 1; return 1 + (s + 1) * q * q * q + s * q * q; };
/** Elastic 0 -> 1 with overshoot (matches GLSL vElastic). */
export const easeElastic = (u: number) => { if (u <= 0) return 0; if (u >= 1) return 1; return 1 - Math.pow(2, -9 * u) * Math.cos(u * 9) + Math.pow(2, -9 * u) * Math.sin(u * 9) * 0.18; };

export const v3 = (x = 0, y = 0, z = 0): V3 => [x, y, z];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const madd = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const vlerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

export const QI = (): Q4 => [0, 0, 0, 1];
export function qAxis(axis: V3, ang: number): Q4 { const a = norm(axis), s = Math.sin(ang / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(ang / 2)]; }
export function qMul(a: Q4, b: Q4): Q4 {
  return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
}
export function qRot(q: Q4, v: V3): V3 {
  const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
}
export const qConj = (q: Q4): Q4 => [-q[0], -q[1], -q[2], q[3]];
export function qSlerp(a: Q4, b: Q4, t: number): Q4 {
  let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; let bb = b;
  if (c < 0) { c = -c; bb = [-b[0], -b[1], -b[2], -b[3]]; }
  if (c > 0.9995) { const r: Q4 = [a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t, a[2] + (bb[2] - a[2]) * t, a[3] + (bb[3] - a[3]) * t]; const l = Math.hypot(...r); return [r[0] / l, r[1] / l, r[2] / l, r[3] / l]; }
  const th = Math.acos(c), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
  return [a[0] * wa + bb[0] * wb, a[1] * wa + bb[1] * wb, a[2] * wa + bb[2] * wb, a[3] * wa + bb[3] * wb];
}
export const qYaw = (yaw: number): Q4 => qAxis([0, 1, 0], yaw);

/** Rigid pose (position + rotation + uniform scale). */
export interface Pose { p: V3; q: Q4; s: number }
export const POSE_ID = (): Pose => ({ p: [0, 0, 0], q: [0, 0, 0, 1], s: 1 });
export const poseApply = (P: Pose, v: V3): V3 => add(P.p, scale(qRot(P.q, v), P.s));
export const poseInvApply = (P: Pose, v: V3): V3 => scale(qRot(qConj(P.q), sub(v, P.p)), 1 / P.s);
export const poseMul = (A: Pose, B: Pose): Pose => ({ p: poseApply(A, B.p), q: qMul(A.q, B.q), s: A.s * B.s });

/** Column-major 4x4 from a pose (three.js Matrix4.elements layout). */
export function poseMatrix(P: Pose, out: number[] | Float32Array = new Array(16)): number[] | Float32Array {
  const [x, y, z, w] = P.q, s = P.s, x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  out[0] = (1 - (yy + zz)) * s; out[1] = (xy + wz) * s; out[2] = (xz - wy) * s; out[3] = 0;
  out[4] = (xy - wz) * s; out[5] = (1 - (xx + zz)) * s; out[6] = (yz + wx) * s; out[7] = 0;
  out[8] = (xz + wy) * s; out[9] = (yz - wx) * s; out[10] = (1 - (xx + yy)) * s; out[11] = 0;
  out[12] = P.p[0]; out[13] = P.p[1]; out[14] = P.p[2]; out[15] = 1;
  return out;
}

// ---------------------------------------------------------------- hashing / rng
/** Integer hash of 3 ints -> [0,1). Same constants as the losermc tile painter (kept for texture parity). */
export function hash3(x: number, y: number, z: number) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const hash2 = (x: number, y: number, s = 0) => hash3(x, y, s * 7919 + 13);
/** Mulberry32 seeded RNG. */
export function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export type Rng = ReturnType<typeof rng>;

/** Smooth 2D value noise in [0,1] (fast, for terrain/biomes). */
export function vnoise2(x: number, z: number, seed = 0) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm2(x: number, z: number, seed = 0, oct = 5, lac = 2, gain = 0.5) {
  let v = 0, a = 1, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { v += vnoise2(x * f, z * f, seed + i * 31) * a; n += a; a *= gain; f *= lac; }
  return v / n;
}
/** Ridged fbm in [0,1] (mountain ridges). */
export function ridge2(x: number, z: number, seed = 0, oct = 5) {
  let v = 0, a = 1, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { const r = 1 - Math.abs(vnoise2(x * f, z * f, seed + i * 17) * 2 - 1); v += r * r * a; n += a; a *= 0.5; f *= 2.03; }
  return v / n;
}
