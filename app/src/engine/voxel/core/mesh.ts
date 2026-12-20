// Voxel mesher (pure): grid -> typed-array quads per 32^3 render chunk and per pass (opaque / cutout / translucent).
// Every MC shape (cube, slab, stair, fence, wall, pane, cross, flat, vine, torch, lantern, chain, candle, water),
// vertex AO + MC face shading, smooth sky / block / timed light, logs by axis, animated tiles and sway / tint flags.
// Time-aware culling: a face toward a neighbour is dropped only if that neighbour is in place for the face's whole
// lifetime (span), so builds that appear block by block never show hollow interiors. Vertex layout:
//   position f32x3 | normal i8x3 | aUV u16x4 (u, v in 1/4 px, layer, flags) | aL u8x4 (ao, sky, blk, dyn); MC face
//   shading (top 1, sides .8/.9, bottom .55) is applied in the shader from the normal.
//   optional aC f32x3 (block centre, per-block waves) | aSpan f32x2 (appear, vanish) | aTim f32x4 (dyn t0,t1, emis t0,t1)
import { BLOCKS, blockTables, Shape, Pass, type BlockDef } from './blocks';
import { CS, Grid, cunkey } from './grid';
import type { LightRef } from './light';

export const RCS = 32;
/** flags in aUV.w */
export const FLAG = { frames: 15, swayShift: 4, tintShift: 6, emissive: 1 << 8, noShade: 1 << 9 } as const;

export interface MeshOpts {
  /** Raw-cell occupancy for culling / AO outside `grid` (host world). Default: none. */
  occ?: (x: number, y: number, z: number) => number;
  light?: LightRef | null;
  /** Constant [sky, blk] (0..15) when no light field is given. */
  constLight?: [number, number];
  /** Appear / vanish times per block (song or world seconds). null = always. Enables aSpan. */
  span?: (x: number, y: number, z: number, id: number) => [number, number] | null;
  /** Emissive window [t0, t1] per block (windows lighting up). Enables aTim. */
  emisWindow?: (x: number, y: number, z: number, id: number) => [number, number] | null;
  /** Emit block centres (aC) so per-block waves can lift whole blocks. */
  centres?: boolean;
  filter?: (x: number, y: number, z: number, id: number) => boolean;
  faceShade?: boolean;
  /** Skip faces pointing down below this y (world floor). */
  floorY?: number;
  /** Mesh only this render chunk origin list (keys `${ox},${oy},${oz}`); default all. */
  only?: Set<string>;
}

export interface MeshPass {
  pos: Float32Array; nrm: Int8Array; uv: Uint16Array; lt: Uint8Array;
  ctr?: Float32Array; span?: Float32Array; tim?: Float32Array;
  quads: number; min: [number, number, number]; max: [number, number, number];
}
export interface MeshChunk { key: string; origin: [number, number, number]; passes: [MeshPass | null, MeshPass | null, MeshPass | null] }

// ---------------------------------------------------------------- face tables
const FACES = [
  { n: [1, 0, 0], r: [0, 0, -1], u: [0, 1, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], r: [0, 0, 1], u: [0, 1, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], r: [1, 0, 0], u: [0, 0, -1], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], r: [1, 0, 0], u: [0, 0, 1], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], r: [1, 0, 0], u: [0, 1, 0], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], r: [-1, 0, 0], u: [0, 1, 0], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
] as const;
const CORNER_SIGN = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
/** Positional UV (px, v from the tile's top row) of a point (px units inside the block) on face f. */
function uvOf(f: number, x: number, y: number, z: number): [number, number] {
  switch (f) { case 0: return [16 - z, 16 - y]; case 1: return [z, 16 - y]; case 2: return [x, z]; case 3: return [x, 16 - z]; case 4: return [x, 16 - y]; default: return [16 - x, 16 - y]; }
}

// ---------------------------------------------------------------- growable quad buffer
class QuadBuf {
  cap = 256; n = 0;
  pos = new Float32Array(this.cap * 12); nrm = new Int8Array(this.cap * 12); uv = new Uint16Array(this.cap * 16); lt = new Uint8Array(this.cap * 16);
  ctr: Float32Array | null = null; span: Float32Array | null = null; tim: Float32Array | null = null;
  hasTim = false;
  min: [number, number, number] = [1e9, 1e9, 1e9]; max: [number, number, number] = [-1e9, -1e9, -1e9];
  constructor(public wantCtr: boolean, public wantSpan: boolean) { if (wantCtr) this.ctr = new Float32Array(this.cap * 12); if (wantSpan) this.span = new Float32Array(this.cap * 8); this.tim = new Float32Array(this.cap * 16); }
  private grow() {
    const c = this.cap * 2, g = <T extends Float32Array | Int8Array | Uint16Array | Uint8Array>(a: T, k: number): T => { const b = new (a.constructor as any)(c * k) as T; b.set(a as any); return b; };
    this.pos = g(this.pos, 12); this.nrm = g(this.nrm, 12); this.uv = g(this.uv, 16); this.lt = g(this.lt, 16);
    if (this.ctr) this.ctr = g(this.ctr, 12); if (this.span) this.span = g(this.span, 8); this.tim = g(this.tim!, 16);
    this.cap = c;
  }
  /** corners: 4 x [x,y,z]; uvs: 4 x [u,v]; ao 0..1 * shade, sky/blk/dyn 0..15 per corner. */
  quad(P: number[][], N: readonly number[], UV: number[][], layer: number, flags: number, ao: number[], sky: number[], blk: number[], dyn: number[], flip: boolean, c: number[] | null, sp: [number, number] | null, tim: [number, number, number, number] | null) {
    if (this.n >= this.cap) this.grow();
    const q = this.n++;
    for (let k = 0; k < 4; k++) {
      const s = flip ? (k + 1) & 3 : k, v = q * 4 + k, p = P[s]!;
      this.pos[v * 3] = p[0]!; this.pos[v * 3 + 1] = p[1]!; this.pos[v * 3 + 2] = p[2]!;
      if (p[0]! < this.min[0]) this.min[0] = p[0]!; if (p[1]! < this.min[1]) this.min[1] = p[1]!; if (p[2]! < this.min[2]) this.min[2] = p[2]!;
      if (p[0]! > this.max[0]) this.max[0] = p[0]!; if (p[1]! > this.max[1]) this.max[1] = p[1]!; if (p[2]! > this.max[2]) this.max[2] = p[2]!;
      this.nrm[v * 3] = N[0]! * 127; this.nrm[v * 3 + 1] = N[1]! * 127; this.nrm[v * 3 + 2] = N[2]! * 127;
      const uv = UV[s]!; this.uv[v * 4] = Math.round(uv[0]! * 4); this.uv[v * 4 + 1] = Math.round(uv[1]! * 4); this.uv[v * 4 + 2] = layer; this.uv[v * 4 + 3] = flags;
      this.lt[v * 4] = Math.max(0, Math.min(255, Math.round(ao[s]! * 255))); this.lt[v * 4 + 1] = Math.round(sky[s]! * 17); this.lt[v * 4 + 2] = Math.round(blk[s]! * 17); this.lt[v * 4 + 3] = Math.round(dyn[s]! * 17);
      if (this.ctr && c) { this.ctr[v * 3] = c[0]!; this.ctr[v * 3 + 1] = c[1]!; this.ctr[v * 3 + 2] = c[2]!; }
      if (this.span) { this.span[v * 2] = sp ? sp[0] : -1e9; this.span[v * 2 + 1] = sp ? sp[1] : 1e9; }
      const tm = this.tim!; if (tim) { this.hasTim = true; tm[v * 4] = tim[0]; tm[v * 4 + 1] = tim[1]; tm[v * 4 + 2] = tim[2]; tm[v * 4 + 3] = tim[3]; } else { tm[v * 4] = 1e6; tm[v * 4 + 1] = -1e6; tm[v * 4 + 2] = -1e9; tm[v * 4 + 3] = 1e9; }
    }
  }
  finish(): MeshPass | null {
    if (!this.n) return null;
    const v = this.n * 4;
    return { pos: this.pos.slice(0, v * 3), nrm: this.nrm.slice(0, v * 3), uv: this.uv.slice(0, v * 4), lt: this.lt.slice(0, v * 4),
      ctr: this.ctr ? this.ctr.slice(0, v * 3) : undefined, span: this.span ? this.span.slice(0, v * 2) : undefined, tim: this.hasTim ? this.tim!.slice(0, v * 4) : undefined,
      quads: this.n, min: this.min, max: this.max };
  }
}

// ---------------------------------------------------------------- shapes as px boxes
interface Box { b: [number, number, number, number, number, number]; /** stretch the whole tile over each face */ stretch?: boolean; skip?: number; tileFace?: number[] }
function shapeBoxes(def: BlockDef, state: number, conn: number): Box[] {
  switch (def.shape) {
    case Shape.Slab: return [{ b: state & 1 ? [0, 8, 0, 16, 16, 16] : [0, 0, 0, 16, 8, 16] }];
    case Shape.Stair: {
      const up = (state & 4) !== 0, f = state & 3;
      const base: Box = { b: up ? [0, 8, 0, 16, 16, 16] : [0, 0, 0, 16, 8, 16] };
      const yb = up ? [0, 8] : [8, 16];
      const hb: [number, number, number, number, number, number] = f === 0 ? [8, yb[0]!, 0, 16, yb[1]!, 16] : f === 1 ? [0, yb[0]!, 0, 8, yb[1]!, 16] : f === 2 ? [0, yb[0]!, 8, 16, yb[1]!, 16] : [0, yb[0]!, 0, 16, yb[1]!, 8];
      return [base, { b: hb, skip: up ? 1 << 2 : 1 << 3 }];
    }
    case Shape.Fence: case Shape.Wall: case Shape.Pane: {
      const w = def.shape === Shape.Fence ? [6, 10] : def.shape === Shape.Wall ? [4, 12] : [7, 9];
      const out: Box[] = [{ b: [w[0]!, 0, w[0]!, w[1]!, 16, w[1]!] }];
      const arm = (dx: number, dz: number, y0: number, y1: number, a0: number, a1: number) => {
        if (dx > 0) out.push({ b: [w[1]!, y0, a0, 16, y1, a1], skip: 1 << 1 }); if (dx < 0) out.push({ b: [0, y0, a0, w[0]!, y1, a1], skip: 1 << 0 });
        if (dz > 0) out.push({ b: [a0, y0, w[1]!, a1, y1, 16], skip: 1 << 5 }); if (dz < 0) out.push({ b: [a0, y0, 0, a1, y1, w[0]!], skip: 1 << 4 });
      };
      const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      dirs.forEach(([dx, dz], i) => {
        if (!(conn & (1 << i))) return;
        if (def.shape === Shape.Fence) { arm(dx, dz, 6, 9, 7, 9); arm(dx, dz, 12, 15, 7, 9); }
        else if (def.shape === Shape.Wall) arm(dx, dz, 0, 14, 5, 11);
        else arm(dx, dz, 0, 16, 7, 9);
      });
      return out;
    }
    case Shape.Flat: return [{ b: [0, 0, 0, 16, def.height, 16] }];
    case Shape.Lantern: { const h = state & 1 ? 4 : 0; return [{ b: [5, h, 5, 11, h + 7, 11], stretch: true }, { b: [6, h + 7, 6, 10, h + 9, 10], tileFace: [2, 2, 2, 2, 2, 2], stretch: true }]; }
    case Shape.Water: return [{ b: [0, 0, 0, 16, def.height, 16] }];
    case Shape.Trapdoor: {
      if (state & 4) { const f = state & 3; return [{ b: f === 0 ? [13, 0, 0, 16, 16, 16] : f === 1 ? [0, 0, 0, 3, 16, 16] : f === 2 ? [0, 0, 13, 16, 16, 16] : [0, 0, 0, 16, 16, 3] }]; }
      return [{ b: state & 8 ? [0, 13, 0, 16, 16, 16] : [0, 0, 0, 16, 3, 16] }];
    }
    default: return [{ b: [0, 0, 0, 16, 16, 16] }];
  }
}

// ---------------------------------------------------------------- mesher
const PAD = 2;
export function meshGrid(grid: Grid, o: MeshOpts = {}): MeshChunk[] {
  const T = blockTables();
  const keys = new Set<string>();
  for (const k of grid.chunks.keys()) { const [cx, cy, cz] = cunkey(k); const ox = Math.floor((cx * CS) / RCS) * RCS, oy = Math.floor((cy * CS) / RCS) * RCS, oz = Math.floor((cz * CS) / RCS) * RCS; const key = `${ox},${oy},${oz}`; if (!o.only || o.only.has(key)) keys.add(key); }
  const out: MeshChunk[] = [];
  const P = RCS + PAD * 2, P2 = P * P, PN = P * P * P;
  const raw = new Uint16Array(PN), opq = new Uint8Array(PN), own = new Uint8Array(PN);
  const spanA = o.span ? new Float32Array(PN * 2) : null;
  const lc = new Uint8Array(PN), lsky = new Float32Array(PN), lblk = new Float32Array(PN), ldyn = new Float32Array(PN), lt0 = new Float32Array(PN), lt1 = new Float32Array(PN);
  const L = o.light ?? null, lo = L?.offset ?? [0, 0, 0], ls = L?.scale ?? 1;
  const cst = o.constLight ?? [15, 0];
  const noShadeAll = o.faceShade === false ? FLAG.noShade : 0;
  for (const key of keys) {
    const [ox, oy, oz] = key.split(',').map(Number) as [number, number, number];
    let any = false;
    lc.fill(0);
    for (let x = -PAD; x < RCS + PAD; x++) for (let y = -PAD; y < RCS + PAD; y++) for (let z = -PAD; z < RCS + PAD; z++) {
      const X = ox + x, Y = oy + y, Z = oz + z, i = (x + PAD) * P2 + (y + PAD) * P + (z + PAD);
      let r = grid.raw(X, Y, Z), mine = 1;
      if (r && o.filter && !o.filter(X, Y, Z, r & 4095)) r = 0;
      if (!r && o.occ) { r = o.occ(X, Y, Z); mine = 0; }
      raw[i] = r; opq[i] = T.opaque[r & 4095]!; own[i] = r ? mine : 0;
      if (r && mine && x >= 0 && y >= 0 && z >= 0 && x < RCS && y < RCS && z < RCS) any = true;
      if (spanA) { const s = r && mine ? o.span!(X, Y, Z, r & 4095) : null; spanA[i * 2] = s ? s[0] : -1e9; spanA[i * 2 + 1] = s ? s[1] : 1e9; }
    }
    if (!any) continue;
    const bufs = [new QuadBuf(!!o.centres, !!o.span), new QuadBuf(!!o.centres, !!o.span), new QuadBuf(!!o.centres, !!o.span)];
    const at = (x: number, y: number, z: number) => (x + PAD) * P2 + (y + PAD) * P + (z + PAD);
    /** light of a padded cell (local coords), cached per chunk */
    const light = (x: number, y: number, z: number) => {
      const i = at(x, y, z);
      if (!lc[i]) {
        lc[i] = 1;
        if (!L) { lsky[i] = cst[0]; lblk[i] = cst[1]; ldyn[i] = 0; lt0[i] = 1e6; lt1[i] = -1e6; }
        else {
          const fx = Math.floor((ox + x + 0.5) * ls + lo[0]), fy = Math.floor((oy + y + 0.5) * ls + lo[1]), fz = Math.floor((oz + z + 0.5) * ls + lo[2]);
          const d = L.field.dynAt(fx, fy, fz);
          lsky[i] = L.field.skyAt(fx, fy, fz); lblk[i] = L.field.blkAt(fx, fy, fz); ldyn[i] = d[0]; lt0[i] = d[1]; lt1[i] = d[2];
        }
      }
      return i;
    };
    for (let lx = 0; lx < RCS; lx++) for (let ly = 0; ly < RCS; ly++) for (let lz = 0; lz < RCS; lz++) {
      const ci = at(lx, ly, lz), r = raw[ci]!; if (!r || !own[ci]) continue;
      const X = ox + lx, Y = oy + ly, Z = oz + lz;
      const id = r & 4095, st = r >> 12, def = BLOCKS[id]; if (!def) continue;
      const buf = bufs[def.pass]!;
      const s0 = spanA ? spanA[ci * 2]! : -1e9, s1 = spanA ? spanA[ci * 2 + 1]! : 1e9;
      const spOwn: [number, number] | null = spanA && (s0 > -1e8 || s1 < 1e8) ? [s0, s1] : null;
      const ew = o.emisWindow ? o.emisWindow(X, Y, Z, id) : null;
      const ctr = o.centres ? [X + 0.5, Y + 0.5, Z + 0.5] : null;
      const baseFlags = (def.sway << FLAG.swayShift) | (def.tint << FLAG.tintShift) | (def.emissive ? FLAG.emissive : 0) | noShadeAll;
      const covers = (ni: number) => !spanA || (spanA[ni * 2]! <= s0 && spanA[ni * 2 + 1]! >= s1);
      const hidden = (ni: number) => {
        const nr = raw[ni]!; if (!nr) return false;
        if (opq[ni]) return covers(ni);
        if ((nr & 4095) === id && def.selfCull) return covers(ni);
        return false;
      };
      /** [layer, frames, rotateUV] for face f (logs / pillars / hay by axis) */
      const tileFor = (f: number): [number, number, boolean] => {
        if (def.shape === Shape.Cube && (st === 1 || st === 2) && def.tiles[2] !== def.tiles[0]) {
          if (st === 1) return f < 2 ? [def.tiles[2]!, def.frames[2]!, false] : [def.tiles[0]!, def.frames[0]!, true];
          return f > 3 ? [def.tiles[2]!, def.frames[2]!, false] : [def.tiles[0]!, def.frames[0]!, f < 2];
        }
        return [def.tiles[f]!, def.frames[f]!, false];
      };
      const emitFace = (f: number, P4: number[][], UV: number[][], tileF: number, flags: number, onBoundary: boolean, rotUV = false) => {
        const F = FACES[f]!, nx = lx + F.n[0], ny = ly + F.n[1], nz = lz + F.n[2];
        const ao: number[] = [], sky: number[] = [], blk: number[] = [], dyn: number[] = [];
        let dT0 = 1e6, dT1 = -1e6;
        for (let k = 0; k < 4; k++) {
          const cs = CORNER_SIGN[k]!;
          const rx = F.r[0] * cs[0], ry = F.r[1] * cs[0], rz = F.r[2] * cs[0], ux = F.u[0] * cs[1], uy = F.u[1] * cs[1], uz = F.u[2] * cs[1];
          const a1 = opq[at(nx + rx, ny + ry, nz + rz)]!, a2 = opq[at(nx + ux, ny + uy, nz + uz)]!, cc = opq[at(nx + rx + ux, ny + ry + uy, nz + rz + uz)]!;
          ao.push(onBoundary ? (a1 && a2 ? 0 : 3 - (a1 + a2 + cc)) / 3 : (a1 && a2 ? 1.5 : 3 - (a1 + a2 + cc) * 0.5) / 3);
          let n = 0, s = 0, b = 0, d = 0;
          const cells = [[0, 0, 0], [rx, ry, rz], [ux, uy, uz], [rx + ux, ry + uy, rz + uz]];
          for (let c = 0; c < 4; c++) {
            if (c === 3 && a1 && a2) continue;
            const dd = cells[c]!, qx = nx + dd[0]!, qy = ny + dd[1]!, qz = nz + dd[2]!;
            if (opq[at(qx, qy, qz)] && (c > 0 || onBoundary)) continue;
            const li = light(qx, qy, qz);
            s += lsky[li]!; b += lblk[li]!; d += ldyn[li]!; if (ldyn[li]! > 0) { dT0 = Math.min(dT0, lt0[li]!); dT1 = Math.max(dT1, lt1[li]!); } n++;
          }
          if (!n) { const li = light(lx, ly, lz); s = lsky[li]!; b = lblk[li]!; d = ldyn[li]!; n = 1; }
          sky.push(s / n); blk.push(b / n); dyn.push(d / n);
        }
        const flip = ao[0]! + ao[2]! < ao[1]! + ao[3]!;
        const uvs = rotUV ? UV.map((p) => [p[1]!, 16 - p[0]!]) : UV;
        const tim: [number, number, number, number] | null = dT0 < 1e5 || ew ? [dT0, dT1, ew ? ew[0] : -1e9, ew ? ew[1] : 1e9] : null;
        buf.quad(P4, F.n, uvs, tileF, flags, ao, sky, blk, dyn, flip, ctr, spOwn, tim);
      };
      // ---- cube fast path
      if (def.shape === Shape.Cube) {
        for (let f = 0; f < 6; f++) {
          const F = FACES[f]!;
          if (f === 3 && o.floorY !== undefined && Y <= o.floorY) continue;
          if (hidden(at(lx + F.n[0], ly + F.n[1], lz + F.n[2]))) continue;
          const [tile, frames, rot] = tileFor(f);
          const P4 = F.c.map((c) => [X + c[0], Y + c[1], Z + c[2]]);
          const UV = F.c.map((c) => uvOf(f, c[0] * 16, c[1] * 16, c[2] * 16));
          emitFace(f, P4, UV, tile, baseFlags | (frames - 1), true, rot);
        }
        continue;
      }
      // ---- sprites: cross plants, torches, candles, chains, fire
      if (def.shape === Shape.Cross || def.shape === Shape.Torch || def.shape === Shape.Candle || def.shape === Shape.Chain) {
        const li = light(lx, ly, lz), sk = lsky[li]!, bl = lblk[li]!, dy = ldyn[li]!;
        const inset = def.shape === Shape.Chain ? 0.32 : def.shape === Shape.Cross ? 0.05 : 0.2;
        const hj = (k: number) => (((X * 73856093) ^ (Z * 19349663) ^ (k * 83492791)) >>> 0) % 1000 / 1000;
        const jx = def.shape === Shape.Cross ? (hj(1) - 0.5) * 0.3 : 0, jz = def.shape === Shape.Cross ? (hj(2) - 0.5) * 0.3 : 0;
        const quads = [[[inset, inset], [1 - inset, 1 - inset]], [[inset, 1 - inset], [1 - inset, inset]]];
        const flags = baseFlags | FLAG.noShade | (def.frames[0]! - 1);
        const tim: [number, number, number, number] | null = dy > 0 || ew ? [lt0[li]!, lt1[li]!, ew ? ew[0] : -1e9, ew ? ew[1] : 1e9] : null;
        for (const [a, b] of quads) {
          const P4 = [[X + a[0]! + jx, Y, Z + a[1]! + jz], [X + b[0]! + jx, Y, Z + b[1]! + jz], [X + b[0]! + jx, Y + 1, Z + b[1]! + jz], [X + a[0]! + jx, Y + 1, Z + a[1]! + jz]];
          buf.quad(P4, [0, 1, 0], [[0, 16], [16, 16], [16, 0], [0, 0]], def.tiles[0]!, flags, [1, 1, 1, 1], [sk, sk, sk, sk], [bl, bl, bl, bl], [dy, dy, dy, dy], false, ctr, spOwn, tim);
        }
        continue;
      }
      if (def.shape === Shape.Vine) {
        const li = light(lx, ly, lz), sk = lsky[li]!, bl = lblk[li]!, dy = ldyn[li]!, f = st & 3, e = 0.06;
        const P4 = f === 0 ? [[X + 1 - e, Y, Z + 1], [X + 1 - e, Y, Z], [X + 1 - e, Y + 1, Z], [X + 1 - e, Y + 1, Z + 1]]
          : f === 1 ? [[X + e, Y, Z], [X + e, Y, Z + 1], [X + e, Y + 1, Z + 1], [X + e, Y + 1, Z]]
          : f === 2 ? [[X, Y, Z + 1 - e], [X + 1, Y, Z + 1 - e], [X + 1, Y + 1, Z + 1 - e], [X, Y + 1, Z + 1 - e]]
          : [[X + 1, Y, Z + e], [X, Y, Z + e], [X, Y + 1, Z + e], [X + 1, Y + 1, Z + e]];
        const N = f === 0 ? [-1, 0, 0] : f === 1 ? [1, 0, 0] : f === 2 ? [0, 0, -1] : [0, 0, 1];
        buf.quad(P4, N, [[0, 16], [16, 16], [16, 0], [0, 0]], def.tiles[0]!, baseFlags, [0.9, 0.9, 0.9, 0.9], [sk, sk, sk, sk], [bl, bl, bl, bl], [dy, dy, dy, dy], false, ctr, spOwn, null);
        continue;
      }
      // ---- box shapes
      let conn = 0;
      if (def.connect) {
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        dirs.forEach(([dx, dz], i) => { const nid = raw[at(lx + dx!, ly, lz + dz!)]! & 4095; if (nid && (BLOCKS[nid]!.connect === def.connect || T.opaque[nid])) conn |= 1 << i; });
      }
      let boxes = shapeBoxes(def, st, conn);
      if (def.shape === Shape.Water && (raw[at(lx, ly + 1, lz)]! & 4095) === id) boxes = [{ b: [0, 0, 0, 16, 16, 16] }];
      const topOnly = def.shape === Shape.Flat && def.pass === Pass.Cutout;
      for (const bx of boxes) {
        const [x0, y0, z0, x1, y1, z1] = bx.b;
        for (let f = 0; f < 6; f++) {
          if (bx.skip && bx.skip & (1 << f)) continue;
          if (topOnly && f !== 2) continue;
          const F = FACES[f]!;
          const onB = (f === 0 && x1 === 16) || (f === 1 && x0 === 0) || (f === 2 && y1 === 16) || (f === 3 && y0 === 0) || (f === 4 && z1 === 16) || (f === 5 && z0 === 0);
          if (onB && hidden(at(lx + F.n[0], ly + F.n[1], lz + F.n[2]))) continue;
          if (f === 3 && o.floorY !== undefined && Y <= o.floorY && y0 === 0) continue;
          const P4 = F.c.map((c) => [X + (c[0] ? x1 : x0) / 16, Y + (c[1] ? y1 : y0) / 16, Z + (c[2] ? z1 : z0) / 16]);
          const UV = bx.stretch ? [[0, 16], [16, 16], [16, 0], [0, 0]] : F.c.map((c) => uvOf(f, c[0] ? x1 : x0, c[1] ? y1 : y0, c[2] ? z1 : z0));
          const [tile, frames] = tileFor(bx.tileFace ? bx.tileFace[f]! : f);
          emitFace(f, P4, UV, tile, baseFlags | (frames - 1), onB);
        }
      }
    }
    const passes = bufs.map((b) => b.finish()) as [MeshPass | null, MeshPass | null, MeshPass | null];
    if (passes.some((p) => p)) out.push({ key, origin: [ox, oy, oz], passes });
  }
  return out;
}

/** Total quads per pass (budget reports). */
export function meshStats(chunks: MeshChunk[]) {
  const q = [0, 0, 0]; for (const c of chunks) c.passes.forEach((p, i) => { if (p) q[i] += p.quads; });
  return { chunks: chunks.length, opaque: q[0]!, cutout: q[1]!, translucent: q[2]!, quads: q[0]! + q[1]! + q[2]! };
}
