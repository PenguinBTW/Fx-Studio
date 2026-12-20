// Brushes: parametric shapes painted into a Grid (pure). Every brush takes a block id or a material function
// (x, y, z) -> id, and a mode: 'set' (overwrite), 'put' (only empty cells), 'carve' (clear).
import { Grid } from '../core/grid';
import type { V3 } from '../core/math';

export type Mat = number | ((x: number, y: number, z: number) => number);
export type Mode = 'set' | 'put' | 'carve';
const paint = (g: Grid, x: number, y: number, z: number, m: Mat, mode: Mode, st = 0) => {
  if (mode === 'carve') { g.set(x, y, z, 0); return; }
  const id = typeof m === 'number' ? m : m(x, y, z); if (!id) return;
  if (mode === 'put') g.put(x, y, z, id, st); else g.set(x, y, z, id, st);
};

export function box(g: Grid, a: V3, b: V3, m: Mat, mode: Mode = 'set') {
  for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++) for (let z = Math.min(a[2], b[2]); z <= Math.max(a[2], b[2]); z++) paint(g, x, y, z, m, mode);
}
/** Hollow box shell (walls `t` thick; floor / ceiling optional). */
export function shell(g: Grid, a: V3, b: V3, m: Mat, o: { t?: number; floor?: boolean; ceil?: boolean; mode?: Mode } = {}) {
  const t = o.t ?? 1, [x0, y0, z0] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])], [x1, y1, z1] = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
    const wall = x < x0 + t || x > x1 - t || z < z0 + t || z > z1 - t, fl = (o.floor ?? true) && y < y0 + t, cl = (o.ceil ?? true) && y > y1 - t;
    if (wall || fl || cl) paint(g, x, y, z, m, o.mode ?? 'set');
  }
}
export function ellipsoid(g: Grid, c: V3, r: V3, m: Mat, mode: Mode = 'set', jitter?: (x: number, y: number, z: number) => number) {
  for (let x = Math.floor(c[0] - r[0]); x <= Math.ceil(c[0] + r[0]); x++) for (let y = Math.floor(c[1] - r[1]); y <= Math.ceil(c[1] + r[1]); y++) for (let z = Math.floor(c[2] - r[2]); z <= Math.ceil(c[2] + r[2]); z++) {
    const d = ((x + 0.5 - c[0]) / r[0]) ** 2 + ((y + 0.5 - c[1]) / r[1]) ** 2 + ((z + 0.5 - c[2]) / r[2]) ** 2;
    if (d <= 1 + (jitter ? jitter(x, y, z) : 0)) paint(g, x, y, z, m, mode);
  }
}
export const sphere = (g: Grid, c: V3, r: number, m: Mat, mode: Mode = 'set') => ellipsoid(g, c, [r, r, r], m, mode);
/** Vertical cylinder (or ring when `inner` > 0) from y0 to y1. */
export function cylinder(g: Grid, cx: number, cz: number, y0: number, y1: number, r: number, m: Mat, o: { inner?: number; mode?: Mode } = {}) {
  for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
    const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz); if (d > r || d < (o.inner ?? -1)) continue;
    for (let y = y0; y <= y1; y++) paint(g, x, y, z, m, o.mode ?? 'set');
  }
}
/** Cone / tapered column: radius r0 at y0 to r1 at y1. */
export function cone(g: Grid, cx: number, cz: number, y0: number, y1: number, r0: number, r1: number, m: Mat, mode: Mode = 'set') {
  for (let y = y0; y <= y1; y++) { const r = r0 + (r1 - r0) * ((y - y0) / Math.max(1, y1 - y0)); cylinder(g, cx, cz, y, y, r, m, { mode }); }
}
/** Hemisphere dome (shell thickness t) on base y0. */
export function dome(g: Grid, c: V3, r: number, m: Mat, t = 1, mode: Mode = 'set') {
  for (let x = Math.floor(c[0] - r); x <= Math.ceil(c[0] + r); x++) for (let y = c[1]; y <= Math.ceil(c[1] + r); y++) for (let z = Math.floor(c[2] - r); z <= Math.ceil(c[2] + r); z++) {
    const d = Math.hypot(x + 0.5 - c[0], y + 0.5 - c[1], z + 0.5 - c[2]); if (d <= r && d > r - t) paint(g, x, y, z, m, mode);
  }
}
/** 3D line (DDA) with a square brush of half-size w. */
export function line(g: Grid, a: V3, b: V3, m: Mat, w = 0, mode: Mode = 'set') {
  const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2])) * 1.5) + 1;
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = Math.floor(a[0] + (b[0] - a[0]) * k), y = Math.floor(a[1] + (b[1] - a[1]) * k), z = Math.floor(a[2] + (b[2] - a[2]) * k);
    for (let dx = -w; dx <= w; dx++) for (let dy = -w; dy <= w; dy++) for (let dz = -w; dz <= w; dz++) paint(g, x + dx, y + dy, z + dz, m, mode);
  }
}
/** Point-in-polygon (xz). */
export function inPoly(x: number, z: number, poly: [number, number][]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i]!, [xj, zj] = poly[j]!; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; }
  return c;
}
/** Extrude an xz polygon from y0 to y1. */
export function extrude(g: Grid, poly: [number, number][], y0: number, y1: number, m: Mat, mode: Mode = 'set') {
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) for (let z = Math.floor(Math.min(...zs)); z <= Math.ceil(Math.max(...zs)); z++) if (inPoly(x + 0.5, z + 0.5, poly)) for (let y = y0; y <= y1; y++) paint(g, x, y, z, m, mode);
}
/** Revolve a radial profile r(y) around a vertical axis (solid, or shell of thickness t). */
export function revolve(g: Grid, cx: number, cz: number, y0: number, y1: number, r: (y: number) => number, m: Mat, t = 0, mode: Mode = 'set') {
  for (let y = y0; y <= y1; y++) { const R = r(y); if (R <= 0) continue; cylinder(g, cx, cz, y, y, R, m, { inner: t > 0 ? R - t : -1, mode }); }
}
/** Mirror existing cells across x = cx (copies -> +). */
export function mirrorX(g: Grid, cx: number) { const add: [number, number, number, number, number][] = []; g.each((x, y, z, id, st) => { if (x < cx) add.push([2 * cx - x - 1, y, z, id, st]); }); for (const a of add) g.set(a[0], a[1], a[2], a[3], a[4]); }
