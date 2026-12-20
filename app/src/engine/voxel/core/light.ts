// MC-style light field: sky light (open-sky columns = 15, BFS into covered air inside a dense region; a column rule
// outside it) and block light (multi-source BFS from emitters). Timed lights carry a [t0, t1] window so lanterns can
// ignite / go dark at song times (the dominant source wins per cell). Pure TS; sampled by the mesher per vertex.
import { BLOCKS, blockTables } from './blocks';
import { Grid, ckey, CS } from './grid';

export interface LightSrc { x: number; y: number; z: number; level: number; /** timed source: lit during [t0, t1) */ t0?: number; t1?: number }
export interface LightOpts {
  /** Dense sky-light BFS box [x0,y0,z0,x1,y1,z1] (interiors, caves, under bridges). Outside: column rule. */
  region?: [number, number, number, number, number, number];
  /** Sky level for covered cells outside the region (default 9). */
  coveredSky?: number;
}

const D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
const ci = (x: number, y: number, z: number) => ((x & 15) * CS + (y & 15)) * CS + (z & 15);

export class LightField {
  private r: [number, number, number, number, number, number] | null;
  private sky: Uint8Array | null = null;
  private nx = 0; private ny = 0; private nz = 0;
  private blk = new Map<number, Uint8Array>();
  private dyn = new Map<number, Uint8Array>();
  private dynT = new Map<number, Float32Array>();
  private covered: number;
  constructor(private opaque: (x: number, y: number, z: number) => boolean, private top: (x: number, z: number) => number, o: LightOpts = {}) {
    this.r = o.region ?? null;
    this.covered = o.coveredSky ?? 9;
    if (this.r) this.computeSky();
  }
  /** Light field for one or more grids (union occupancy); emitters collected from block defs unless `lights` given. */
  static fromGrids(grids: Grid[], o: LightOpts & { lights?: LightSrc[]; extraLights?: LightSrc[]; timed?: (x: number, y: number, z: number, id: number) => [number, number] | null } = {}) {
    const T = blockTables().opaque;
    const tops = new Map<number, number>();
    for (const g of grids) for (const [k, v] of g.opaqueTops()) { const p = tops.get(k); if (p === undefined || v > p) tops.set(k, v); }
    const occ = (x: number, y: number, z: number) => { for (const g of grids) if (T[g.get(x, y, z)]) return true; return false; };
    const lf = new LightField(occ, (x, z) => tops.get((x + 32768) * 65536 + (z + 32768)) ?? -1e9, o);
    let lights = o.lights;
    if (!lights) {
      lights = [];
      const L = blockTables().light;
      for (const g of grids) g.each((x, y, z, id) => { const l = L[id]!; if (!l) return; const tw = o.timed?.(x, y, z, id); lights!.push(tw ? { x, y, z, level: l, t0: tw[0], t1: tw[1] } : { x, y, z, level: l }); });
    }
    lf.addLights([...lights, ...(o.extraLights ?? [])]);
    return lf;
  }
  private idx(x: number, y: number, z: number) { const r = this.r!; return ((x - r[0]) * this.ny + (y - r[1])) * this.nz + (z - r[2]); }
  private inR(x: number, y: number, z: number) { const r = this.r!; return x >= r[0] && y >= r[1] && z >= r[2] && x <= r[3] && y <= r[4] && z <= r[5]; }
  private computeSky() {
    const [x0, y0, z0, x1, y1, z1] = this.r!;
    this.nx = x1 - x0 + 1; this.ny = y1 - y0 + 1; this.nz = z1 - z0 + 1;
    const N = this.nx * this.ny * this.nz, sky = new Uint8Array(N), q = new Int32Array(Math.min(N, 1 << 26));
    let qh = 0, qt = 0;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const t = this.top(x, z);
      for (let y = y1; y >= y0; y--) {
        if (y > t) { sky[this.idx(x, y, z)] = 15; continue; }
        if (this.opaque(x, y, z)) continue;
        // covered air: seed from open neighbours
        let seed = 0;
        for (const d of D6) { const X = x + d[0], Y = y + d[1], Z = z + d[2]; if (Y > this.top(X, Z)) { seed = 14; break; } }
        if (seed) { const i = this.idx(x, y, z); sky[i] = seed; if (qt < q.length) q[qt++] = i; }
      }
    }
    while (qh < qt) {
      const i = q[qh++]!, l = sky[i]!; if (l <= 1) continue;
      const z = (i % this.nz) + z0, y = (Math.floor(i / this.nz) % this.ny) + y0, x = Math.floor(i / (this.nz * this.ny)) + x0;
      for (const d of D6) {
        const X = x + d[0], Y = y + d[1], Z = z + d[2];
        if (!this.inR(X, Y, Z) || this.opaque(X, Y, Z)) continue;
        const j = this.idx(X, Y, Z);
        if (sky[j]! < l - 1) { sky[j] = l - 1; if (qt < q.length) q[qt++] = j; }
      }
    }
    this.sky = sky;
  }
  private store(m: Map<number, Uint8Array>, x: number, y: number, z: number, create: boolean) {
    const k = ckey(x >> 4, y >> 4, z >> 4); let c = m.get(k);
    if (!c && create) { c = new Uint8Array(CS * CS * CS); m.set(k, c); }
    return c;
  }
  addLights(srcs: LightSrc[]) {
    // static: one multi-source relaxation BFS
    const st = srcs.filter((s) => s.t0 === undefined);
    const qx: number[] = [], qy: number[] = [], qz: number[] = [], ql: number[] = [];
    for (const s of st) { qx.push(s.x); qy.push(s.y); qz.push(s.z); ql.push(s.level); }
    for (let h = 0; h < qx.length; h++) {
      const x = qx[h]!, y = qy[h]!, z = qz[h]!, l = ql[h]!;
      const c = this.store(this.blk, x, y, z, true)!, i = ci(x, y, z);
      if (c[i]! >= l) continue;
      c[i] = l;
      if (l <= 1) continue;
      for (const d of D6) { const X = x + d[0], Y = y + d[1], Z = z + d[2]; if (this.opaque(X, Y, Z)) continue; const c2 = this.store(this.blk, X, Y, Z, false); if (c2 && c2[ci(X, Y, Z)]! >= l - 1) continue; qx.push(X); qy.push(Y); qz.push(Z); ql.push(l - 1); }
    }
    // timed: per source (dominant level wins; ties keep the earliest ignition)
    for (const s of srcs) {
      if (s.t0 === undefined) continue;
      const L = s.level, N = 2 * L + 1, seen = new Uint8Array(N * N * N);
      const bx: number[] = [s.x], by: number[] = [s.y], bz: number[] = [s.z], bl: number[] = [L];
      for (let h = 0; h < bx.length; h++) {
        const x = bx[h]!, y = by[h]!, z = bz[h]!, l = bl[h]!;
        const si = ((x - s.x + L) * N + (y - s.y + L)) * N + (z - s.z + L);
        if (seen[si]) continue; seen[si] = 1;
        const c = this.store(this.dyn, x, y, z, true)!, i = ci(x, y, z);
        const k = ckey(x >> 4, y >> 4, z >> 4);
        let tt = this.dynT.get(k); if (!tt) { tt = new Float32Array(CS * CS * CS * 2).fill(1e6); for (let j = 1; j < tt.length; j += 2) tt[j] = -1e6; this.dynT.set(k, tt); }
        if (c[i]! < l || (c[i] === l && s.t0 < tt[i * 2]!)) { c[i] = l; tt[i * 2] = s.t0; tt[i * 2 + 1] = s.t1 ?? 1e6; }
        if (l <= 1) continue;
        for (const d of D6) { const X = x + d[0], Y = y + d[1], Z = z + d[2]; if (Math.abs(X - s.x) > L || Math.abs(Y - s.y) > L || Math.abs(Z - s.z) > L || this.opaque(X, Y, Z)) continue; bx.push(X); by.push(Y); bz.push(Z); bl.push(l - 1); }
      }
    }
  }
  skyAt(x: number, y: number, z: number) {
    if (this.r && this.sky && this.inR(x, y, z)) return this.sky[this.idx(x, y, z)]!;
    return this.top(x, z) < y ? 15 : this.covered;
  }
  blkAt(x: number, y: number, z: number) { const c = this.store(this.blk, x, y, z, false); return c ? c[ci(x, y, z)]! : 0; }
  /** [level, t0, t1] of the timed light at a cell. */
  dynAt(x: number, y: number, z: number): [number, number, number] {
    const c = this.store(this.dyn, x, y, z, false); if (!c) return [0, 1e6, -1e6];
    const i = ci(x, y, z), l = c[i]!; if (!l) return [0, 1e6, -1e6];
    const tt = this.dynT.get(ckey(x >> 4, y >> 4, z >> 4))!; return [l, tt[i * 2]!, tt[i * 2 + 1]!];
  }
}
/** Light lookups used by meshes / props: field + offset (model space -> field space) + scale. */
export interface LightRef { field: LightField; offset?: [number, number, number]; scale?: number }
export const lightName = (id: number) => BLOCKS[id]?.name ?? '?';
