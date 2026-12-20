// Voxel QA (pure, runs headless in bun at every frame): the mc-voxel-animation "First 3 Checks" made automatic.
//  1. characters: no part box inside a solid block; feet supported when grounded
//  2. camera: eye + a margin shell (near-plane corners) clear of solids
//  3. lyrics: every built word >= 95 % of its probe points in frame (16:9 and 9:16) and <= 10 % hidden behind voxels
// A SolidQuery aggregates static grids, rigid pieces (pose per time) and timed spans so the checks see the world
// exactly as it is at time t.
import { BLOCKS, blockTables } from './blocks';
import type { Grid } from './grid';
import { type V3, type Pose, poseInvApply, sub, dot, norm, cross, len } from './math';
import { partBoxes, type Placement, type Pose as RigPose } from './rig';

export interface SolidSrc { name: string; grid: Grid; pose?: (t: number) => Pose | null; span?: (x: number, y: number, z: number, id: number) => [number, number] | null }
export class SolidQuery {
  srcs: SolidSrc[] = [];
  /** extra solid boxes at time t (e.g. stepping stones, held letters) */
  boxes: ((t: number) => { min: V3; max: V3; name: string }[])[] = [];
  add(s: SolidSrc) { this.srcs.push(s); return this; }
  /** Name of the first source solid at p (time t), or null. */
  at(p: V3, t: number, skip?: string): string | null {
    const S = blockTables().solid;
    for (const s of this.srcs) {
      if (s.name === skip) continue;
      let q = p;
      if (s.pose) { const P = s.pose(t); if (!P) continue; q = poseInvApply(P, p); }
      const x = Math.floor(q[0]), y = Math.floor(q[1]), z = Math.floor(q[2]), raw = s.grid.raw(x, y, z), id = raw & 4095;
      if (!id || !S[id]) continue;
      const h = BLOCKS[id]!.height / 16, top = BLOCKS[id]!.shape === 1 && (raw >> 12) & 1;
      if (!top && q[1] - y > h) continue;
      if (s.span) { const sp = s.span(x, y, z, id); if (sp && (t < sp[0] || t >= sp[1])) continue; }
      return s.name;
    }
    for (const b of this.boxes) for (const B of b(t)) if (p[0] >= B.min[0] && p[0] <= B.max[0] && p[1] >= B.min[1] && p[1] <= B.max[1] && p[2] >= B.min[2] && p[2] <= B.max[2]) return B.name;
    return null;
  }
  /** True when the segment a->b (stopping `stop` before b) passes through a solid. */
  blocked(a: V3, b: V3, t: number, stop = 1.2, step = 0.4): boolean {
    const d = sub(b, a), L = len(d); if (L <= stop) return false; const n: V3 = [d[0] / L, d[1] / L, d[2] / L];
    for (let s = step; s < L - stop; s += step) if (this.at([a[0] + n[0] * s, a[1] + n[1] * s, a[2] + n[2] * s], t)) return true;
    return false;
  }
}

export interface CamSample { p: V3; l: V3; fov: number; roll?: number; near?: number }
export interface Fail { t: number; kind: 'camera' | 'char' | 'float' | 'word-frame' | 'word-hidden' | 'word-solid' | 'camera-jerk'; what: string; detail: string }

/** Project a world point into normalised device coords for a camera (aspect = w/h; portrait keeps 62% coverage). */
export function project(c: CamSample, aspect: number, q: V3): [number, number, number] {
  const f = norm(sub(c.l, c.p)), upRef: V3 = Math.abs(f[1]) > 0.995 ? [0, 0, -1] : [0, 1, 0];
  let r = norm(cross(f, upRef)), u = cross(r, f);
  if (c.roll) { const cr = Math.cos(c.roll), sr = Math.sin(c.roll); const r2: V3 = [r[0] * cr + u[0] * sr, r[1] * cr + u[1] * sr, r[2] * cr + u[2] * sr]; u = cross(r2, f); r = r2; }
  let fov = c.fov;
  if (aspect < 1) { const h169 = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (16 / 9)), hv = h169 * 0.62; fov = (2 * Math.atan(Math.tan(hv / 2) / aspect) * 180) / Math.PI; }
  const ty = Math.tan((fov * Math.PI) / 360), tx = ty * aspect, d = sub(q, c.p), z = dot(d, f);
  return [dot(d, r) / (Math.max(1e-4, z) * tx), dot(d, u) / (Math.max(1e-4, z) * ty), z];
}

export function checkCamera(times: number[], cam: (t: number) => CamSample, S: SolidQuery, margin = 0.15): Fail[] {
  const out: Fail[] = [];
  for (const t of times) {
    const c = cam(t), f = norm(sub(c.l, c.p)), r = norm(cross(f, Math.abs(f[1]) > 0.995 ? [0, 0, -1] : [0, 1, 0])), u = cross(r, f);
    const pts: V3[] = [c.p];
    for (const [a, b, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]] as const) pts.push([c.p[0] + (r[0] * a + u[0] * b + f[0] * k) * margin, c.p[1] + (r[1] * a + u[1] * b + f[1] * k) * margin, c.p[2] + (r[2] * a + u[2] * b + f[2] * k) * margin]);
    for (const p of pts) { const hit = S.at(p, t); if (hit) { out.push({ t, kind: 'camera', what: hit, detail: `cam ${c.p.map((v) => v.toFixed(1)).join(',')}` }); break; } }
  }
  return out;
}
export interface CharQA { name: string; at: (t: number) => { pl: Placement; pose: RigPose; grounded: boolean; host?: string; visible?: boolean } }
export function checkChars(times: number[], chars: CharQA[], S: SolidQuery): Fail[] {
  const out: Fail[] = [];
  for (const t of times) for (const c of chars) {
    const s = c.at(t); if (s.visible === false) continue;
    for (const b of partBoxes(s.pl, s.pose, 0.06)) {
      let hit: string | null = null;
      for (const x of [b.min[0], (b.min[0] + b.max[0]) / 2, b.max[0]]) for (const y of [b.min[1], (b.min[1] + b.max[1]) / 2, b.max[1]]) for (const z of [b.min[2], (b.min[2] + b.max[2]) / 2, b.max[2]]) if (!hit) hit = S.at([x, y, z], t);
      if (hit) { out.push({ t, kind: 'char', what: c.name, detail: `${b.name} in ${hit}` }); break; }
    }
    if (s.grounded) { const p = s.pl.p, sc = s.pl.scale ?? 1; let sup = false; for (const [dx, dz] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]] as const) if (S.at([p[0] + dx * sc, p[1] - 0.08, p[2] + dz * sc], t)) sup = true; if (!sup) out.push({ t, kind: 'float', what: c.name, detail: `feet at ${p.map((v) => v.toFixed(2)).join(',')}` }); }
  }
  return out;
}
export interface WordProbe { line: number; word: number; text: string; tIn: number; tOut: number; pts: (t: number) => V3[] }
export function checkWords(times: number[], words: WordProbe[], cam: (t: number) => CamSample, S: SolidQuery, aspect = 16 / 9, o: { minIn?: number; maxHidden?: number } = {}): Fail[] {
  const out: Fail[] = [];
  for (const t of times) {
    const c = cam(t);
    for (const w of words) {
      if (t < w.tIn || t > w.tOut - 0.05) continue;
      const pts = w.pts(t); if (!pts.length) continue;
      let inF = 0, hid = 0;
      for (const q of pts) { const n = project(c, aspect, q); if (n[2] > 0.1 && Math.abs(n[0]) <= 1 && Math.abs(n[1]) <= 1) inF++; if (S.blocked(c.p, q, t)) hid++; }
      const fi = inF / pts.length, hd = hid / pts.length;
      if (fi < (o.minIn ?? 0.95)) out.push({ t, kind: 'word-frame', what: `L${w.line}.${w.word}`, detail: `in frame ${(fi * 100).toFixed(0)}%` });
      if (hd > (o.maxHidden ?? 0.1)) out.push({ t, kind: 'word-hidden', what: `L${w.line}.${w.word}`, detail: `hidden ${(hd * 100).toFixed(0)}%` });
    }
  }
  return out;
}

/**
 * Camera smoothness (ICE grammar): within a shot the view may not turn faster than maxDeg deg/s, move faster than
 * maxSpeed blocks/s relative to subject distance, or change angular speed abruptly (jerk). Frames adjacent to a hard
 * cut (cuts[]) are skipped.
 */
export function checkSmooth(from: number, to: number, cam: (t: number) => CamSample, cuts: number[] = [], o: { fps?: number; maxDeg?: number; maxJerk?: number } = {}): Fail[] {
  const fps = o.fps ?? 60, dt = 1 / fps, maxDeg = o.maxDeg ?? 90, maxJerk = o.maxJerk ?? 900, out: Fail[] = [];
  const dir = (c: CamSample) => norm(sub(c.l, c.p));
  let prevW = -1;
  for (let t = from; t < to - dt; t += dt) {
    if (cuts.some((c) => c > t - dt * 1.5 && c <= t + dt * 1.5)) { prevW = -1; continue; }
    const a = cam(t), b = cam(t + dt), da = dir(a), db = dir(b);
    const w = (Math.acos(Math.min(1, dot(da, db))) * 180 / Math.PI) / dt;
    if (w > maxDeg) out.push({ t, kind: 'camera-jerk', what: 'turn', detail: `${w.toFixed(0)} deg/s` });
    if (prevW >= 0 && Math.abs(w - prevW) / dt > maxJerk) out.push({ t, kind: 'camera-jerk', what: 'jerk', detail: `${(Math.abs(w - prevW) / dt).toFixed(0)} deg/s^2` });
    prevW = w;
  }
  return out;
}
/** Group consecutive failures into ranges for a readable report. */
export function summarize(fails: Fail[], dt: number) {
  const key = (f: Fail) => `${f.kind} ${f.what}`, groups = new Map<string, { t0: number; t1: number; n: number; detail: string }[]>();
  for (const f of [...fails].sort((a, b) => a.t - b.t)) {
    const k = key(f), arr = groups.get(k) ?? []; const last = arr[arr.length - 1];
    if (last && f.t - last.t1 <= dt * 1.5) { last.t1 = f.t; last.n++; } else arr.push({ t0: f.t, t1: f.t, n: 1, detail: f.detail });
    groups.set(k, arr);
  }
  const lines: string[] = []; for (const [k, arr] of groups) for (const g of arr) lines.push(`${g.t0.toFixed(2)}-${g.t1.toFixed(2)}  ${k}  (${g.n} frames) ${g.detail}`);
  return lines;
}
