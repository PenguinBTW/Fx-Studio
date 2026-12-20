// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Voxel core: chunked integer grid, MC-style flood-fill light (sky + block, plus "dynamic" block light whose cells
// remember the ignite time of the lantern that lit them), and a face mesher with vertex AO, smooth light and
// per-block build/exit animation attributes for the GPU (see vmat.ts). Integer coordinates only.
import * as THREE from 'three';
import { BLOCKS, isOpaque } from './blocks';

const CS = 16, OFF = 512;
const ckey = (cx: number, cy: number, cz: number) => ((cx + OFF) * 1024 + (cy + OFF)) * 1024 + (cz + OFF);

export class Grid {
  chunks = new Map<number, Uint8Array>();
  min = [1e9, 1e9, 1e9]; max = [-1e9, -1e9, -1e9];
  count = 0;
  get(x: number, y: number, z: number): number {
    const c = this.chunks.get(ckey(x >> 4, y >> 4, z >> 4));
    return c ? c[((x & 15) * CS + (y & 15)) * CS + (z & 15)]! : 0;
  }
  set(x: number, y: number, z: number, id: number) {
    if ((x | 0) !== x || (y | 0) !== y || (z | 0) !== z) throw new Error(`fractional voxel ${x},${y},${z}`);
    const k = ckey(x >> 4, y >> 4, z >> 4);
    let c = this.chunks.get(k);
    if (!c) { if (id === 0) return; c = new Uint8Array(CS * CS * CS); this.chunks.set(k, c); }
    const i = ((x & 15) * CS + (y & 15)) * CS + (z & 15);
    if (c[i] === 0 && id !== 0) this.count++; else if (c[i] !== 0 && id === 0) this.count--;
    c[i] = id;
    if (id !== 0) {
      if (x < this.min[0]!) this.min[0] = x; if (y < this.min[1]!) this.min[1] = y; if (z < this.min[2]!) this.min[2] = z;
      if (x > this.max[0]!) this.max[0] = x; if (y > this.max[1]!) this.max[1] = y; if (z > this.max[2]!) this.max[2] = z;
    }
  }
  /** Inclusive box fill (coordinates are sorted). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, id: number | ((x: number, y: number, z: number) => number)) {
    const [ax, bx] = x0 < x1 ? [x0, x1] : [x1, x0], [ay, by] = y0 < y1 ? [y0, y1] : [y1, y0], [az, bz] = z0 < z1 ? [z0, z1] : [z1, z0];
    for (let x = ax; x <= bx; x++) for (let y = ay; y <= by; y++) for (let z = az; z <= bz; z++) this.set(x, y, z, typeof id === 'number' ? id : id(x, y, z));
  }
  each(fn: (x: number, y: number, z: number, id: number) => void) {
    for (const [k, c] of this.chunks) {
      const cz = (k % 1024) - OFF, cy = (Math.floor(k / 1024) % 1024) - OFF, cx = Math.floor(k / 1048576) - OFF;
      for (let i = 0; i < c.length; i++) {
        const id = c[i]!; if (!id) continue;
        const lz = i & 15, ly = (i >> 4) & 15, lx = i >> 8;
        fn(cx * CS + lx, cy * CS + ly, cz * CS + lz, id);
      }
    }
  }
  /** Copy (with integer offset) into another grid. */
  stamp(into: Grid, ox = 0, oy = 0, oz = 0) { this.each((x, y, z, id) => into.set(x + ox, y + oy, z + oz, id)); }
}

/** Light sources for the flood fill. `t` = ignite time for dynamic sources (undefined = always on). */
export interface LightSrc { x: number; y: number; z: number; level: number; t?: number }

/**
 * Light field over a region. Sky light is BFS-computed inside `region` (dense); outside it a column rule is used
 * (open to the sky = 15, else 9). Block light (static + dynamic) is BFS'd per source into chunked stores.
 */
export class LightField {
  private r: [number, number, number, number, number, number];
  private sky: Uint8Array;
  private nx: number; private ny: number; private nz: number;
  private blk = new Grid(); private dyn = new Grid(); private dynT = new Map<number, Float32Array>();
  private top = new Map<number, number>();
  constructor(private occ: (x: number, y: number, z: number) => boolean, region: [number, number, number, number, number, number], heightTop: (x: number, z: number) => number) {
    this.r = region;
    this.nx = region[3] - region[0] + 1; this.ny = region[4] - region[1] + 1; this.nz = region[5] - region[2] + 1;
    this.sky = new Uint8Array(this.nx * this.ny * this.nz);
    this.topFn = heightTop;
    this.computeSky();
  }
  private topFn: (x: number, z: number) => number;
  private idx(x: number, y: number, z: number) { return ((x - this.r[0]) * this.ny + (y - this.r[1])) * this.nz + (z - this.r[2]); }
  private inR(x: number, y: number, z: number) { return x >= this.r[0] && y >= this.r[1] && z >= this.r[2] && x <= this.r[3] && y <= this.r[4] && z <= this.r[5]; }
  private computeSky() {
    const [x0, y0, z0, x1, y1, z1] = this.r;
    const q = new Int32Array(this.nx * this.ny * this.nz); let qh = 0, qt = 0;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      if (this.topFn(x, z) > y1) continue; // column covered above the region
      for (let y = y1; y >= y0; y--) { if (this.occ(x, y, z)) break; const i = this.idx(x, y, z); this.sky[i] = 15; q[qt++] = i; }
    }
    const D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    while (qh < qt) {
      const i = q[qh++]!, l = this.sky[i]!; if (l <= 1) continue;
      const z = (i % this.nz) + z0, y = (Math.floor(i / this.nz) % this.ny) + y0, x = Math.floor(i / (this.nz * this.ny)) + x0;
      for (const d of D) {
        const X = x + d[0]!, Y = y + d[1]!, Z = z + d[2]!;
        if (!this.inR(X, Y, Z) || this.occ(X, Y, Z)) continue;
        const j = this.idx(X, Y, Z);
        if (this.sky[j]! < l - 1) { this.sky[j] = l - 1; q[qt++] = j; }
      }
    }
  }
  addLights(srcs: LightSrc[]) {
    const D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const s of srcs) {
      const dynamic = s.t !== undefined, store = dynamic ? this.dyn : this.blk;
      const L = s.level, N = 2 * L + 1;
      const seen = new Uint8Array(N * N * N);
      const qx: number[] = [s.x], qy: number[] = [s.y], qz: number[] = [s.z], ql: number[] = [L];
      for (let h = 0; h < qx.length; h++) {
        const x = qx[h]!, y = qy[h]!, z = qz[h]!, l = ql[h]!;
        const si = ((x - s.x + L) * N + (y - s.y + L)) * N + (z - s.z + L);
        if (seen[si]) continue; seen[si] = 1;
        if (store.get(x, y, z) < l) { store.set(x, y, z, l); if (dynamic) this.setT(x, y, z, s.t!); }
        else if (dynamic && store.get(x, y, z) === l && s.t! < this.getT(x, y, z)) this.setT(x, y, z, s.t!);
        if (l <= 1) continue;
        for (const d of D) {
          const X = x + d[0]!, Y = y + d[1]!, Z = z + d[2]!;
          if (Math.abs(X - s.x) > L || Math.abs(Y - s.y) > L || Math.abs(Z - s.z) > L || this.occ(X, Y, Z)) continue;
          qx.push(X); qy.push(Y); qz.push(Z); ql.push(l - 1);
        }
      }
    }
  }
  private setT(x: number, y: number, z: number, t: number) {
    const k = ckey(x >> 4, y >> 4, z >> 4); let c = this.dynT.get(k);
    if (!c) { c = new Float32Array(CS * CS * CS).fill(1e6); this.dynT.set(k, c); }
    c[((x & 15) * CS + (y & 15)) * CS + (z & 15)] = t;
  }
  private getT(x: number, y: number, z: number) { const c = this.dynT.get(ckey(x >> 4, y >> 4, z >> 4)); return c ? c[((x & 15) * CS + (y & 15)) * CS + (z & 15)]! : 1e6; }
  skyAt(x: number, y: number, z: number) {
    if (this.inR(x, y, z)) return this.sky[this.idx(x, y, z)]!;
    return this.topFn(x, z) <= y ? 15 : 9;
  }
  blkAt(x: number, y: number, z: number) { return this.blk.get(x, y, z); }
  dynAt(x: number, y: number, z: number): [number, number] { const l = this.dyn.get(x, y, z); return [l, l ? this.getT(x, y, z) : 1e6]; }
}

/** Per-block animation for the GPU. Times in song seconds. */
export interface BlockAnim {
  /** Build-in start, duration (0 = static), mode: 1 drop/rise (src = start offset), 2 stream (src = start point, model space), 3 pop. */
  t0: number; dur: number; mode: number;
  src?: [number, number, number];
  /** Exit start time and mode: 1 ballistic burst away from the model's uBurstO, 2 stream to uOutT, 3 pop out. */
  tOut?: number; outMode?: number;
  seed?: number;
}

export interface MeshOpts {
  /** Occupancy used for face culling + AO (defaults to the model grid). */
  occ?: (x: number, y: number, z: number) => number;
  cull?: boolean;
  light?: LightField | null;
  /** World offset of the model for light lookups. */
  lightOffset?: [number, number, number];
  /** Model voxel size in world blocks for light lookups (half-scale models = 0.5). */
  lightScale?: number;
  /** Constant light when no field is given: [sky 0..15, blk 0..15]. */
  constLight?: [number, number];
  anim?: (x: number, y: number, z: number, id: number) => BlockAnim | null;
  /** Only mesh blocks passing this filter (chunk splitting). */
  filter?: (x: number, y: number, z: number, id: number) => boolean;
  /** Explicit block list [x,y,z,id,...] to mesh instead of scanning the grid. */
  blocks?: Int32Array | number[];
  /** Skip faces pointing in these directions (index into FACES). */
  skipFaces?: number[];
  /** Darken faces by direction like MC (top 1, sides .8/.6, bottom .5) baked into AO. */
  faceShade?: boolean;
}

// face: normal, right, up, corners (BL, BR, TR, TL) as offsets from the block min corner
const FACES: { n: number[]; r: number[]; u: number[]; c: number[][] }[] = [
  { n: [1, 0, 0], r: [0, 0, -1], u: [0, 1, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], r: [0, 0, 1], u: [0, 1, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], r: [1, 0, 0], u: [0, 0, -1], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], r: [1, 0, 0], u: [0, 0, 1], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], r: [1, 0, 0], u: [0, 1, 0], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], r: [-1, 0, 0], u: [0, 1, 0], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];
const CORNER_UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
const CORNER_SIGN = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const SHADE = [0.8, 0.8, 1.0, 0.55, 0.9, 0.9];

/** Build a BufferGeometry for every block of `g` (optionally filtered). Returns null when empty. */
export function meshGrid(g: Grid, o: MeshOpts = {}): THREE.BufferGeometry | null {
  const occ = o.occ ?? ((x, y, z) => g.get(x, y, z));
  const cull = o.cull ?? true;
  const L = o.light ?? null, [lx, ly, lz] = o.lightOffset ?? [0, 0, 0], ls = o.lightScale ?? 1;
  const pos: number[] = [], nrm: number[] = [], uvl: number[] = [], al: number[] = [], ig: number[] = [];
  const aC: number[] = [], aB: number[] = [], aS: number[] = [], aX: number[] = [];
  const idx: number[] = [];
  const anim = o.anim;
  let vcount = 0, anyAnim = false;
  const opq = (x: number, y: number, z: number) => isOpaque(occ(x, y, z));
  const visit = (x: number, y: number, z: number, id: number) => {
    if (o.filter && !o.filter(x, y, z, id)) return;
    const b = BLOCKS[id]!;
    const a = anim ? anim(x, y, z, id) : null;
    if (a && a.dur > 0) anyAnim = true;
    if (a && (a.outMode ?? 0) > 0) anyAnim = true;
    for (let f = 0; f < 6; f++) {
      if (o.skipFaces?.includes(f)) continue;
      const F = FACES[f]!, nx = x + F.n[0]!, ny = y + F.n[1]!, nz = z + F.n[2]!;
      if (cull) {
        const nid = occ(nx, ny, nz);
        if (nid && (isOpaque(nid) || (nid === id && !b.fancy))) continue;
      }
      const tile = b.faces[f]!;
      const ao: number[] = [];
      for (let k = 0; k < 4; k++) {
        const cs = CORNER_SIGN[k]!, cr = F.c[k]!;
        const rx = F.r[0]! * cs[0]!, ry = F.r[1]! * cs[0]!, rz = F.r[2]! * cs[0]!;
        const ux = F.u[0]! * cs[1]!, uy = F.u[1]! * cs[1]!, uz = F.u[2]! * cs[1]!;
        const s1 = opq(nx + rx, ny + ry, nz + rz) ? 1 : 0, s2 = opq(nx + ux, ny + uy, nz + uz) ? 1 : 0;
        const cc = opq(nx + rx + ux, ny + ry + uy, nz + rz + uz) ? 1 : 0;
        const a0 = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
        ao.push(a0);
        // smooth light: average over the non-opaque cells of the 2x2 in front of this corner
        let sky = 15, blk = 0, dyn = 0, dT = 1e6;
        if (L) {
          let n = 0; sky = 0;
          const cells = [[0, 0, 0], [rx, ry, rz], [ux, uy, uz], [rx + ux, ry + uy, rz + uz]];
          for (let ci = 0; ci < 4; ci++) {
            if (ci === 3 && s1 && s2) continue;
            const d = cells[ci]!, X = Math.floor((nx + d[0]! + 0.5) * ls + lx), Y = Math.floor((ny + d[1]! + 0.5) * ls + ly), Z = Math.floor((nz + d[2]! + 0.5) * ls + lz);
            if (ci > 0 && opq(nx + d[0]!, ny + d[1]!, nz + d[2]!)) continue;
            sky += L.skyAt(X, Y, Z); blk += L.blkAt(X, Y, Z);
            const [dl, dt] = L.dynAt(X, Y, Z); dyn += dl; if (dl > 0 && dt < dT) dT = dt;
            n++;
          }
          if (n) { sky /= n; blk /= n; dyn /= n; } else { sky = 0; }
        } else if (o.constLight) { sky = o.constLight[0]; blk = o.constLight[1]; }
        const shade = o.faceShade === false ? 1 : SHADE[f]!;
        pos.push(x + cr[0]!, y + cr[1]!, z + cr[2]!);
        nrm.push(F.n[0]! * 127, F.n[1]! * 127, F.n[2]! * 127);
        const uv = CORNER_UV[k]!;
        uvl.push(uv[0]!, uv[1]!, tile & 255, tile >> 8);
        al.push(Math.round((a0 / 3) * shade * 255), Math.round(sky * 17), Math.round(blk * 17), Math.round(dyn * 17));
        ig.push(dT);
        if (a) {
          aC.push(x + 0.5, y + 0.5, z + 0.5);
          aB.push(a.t0, a.dur, a.mode, a.seed ?? ((x * 73 + y * 151 + z * 37) % 997) / 997 + 0.001);
          const s = a.src ?? [0, 0, 0]; aS.push(s[0], s[1], s[2]);
          aX.push(a.tOut ?? 1e6, a.outMode ?? 0);
        } else {
          aC.push(x + 0.5, y + 0.5, z + 0.5); aB.push(0, 0, 0, 0.5); aS.push(0, 0, 0); aX.push(1e6, 0);
        }
      }
      const v = vcount;
      if (ao[0]! + ao[2]! < ao[1]! + ao[3]!) idx.push(v + 1, v + 2, v + 3, v + 1, v + 3, v);
      else idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      vcount += 4;
    }
  };
  if (o.blocks) { const B = o.blocks; for (let i = 0; i < B.length; i += 4) visit(B[i]!, B[i + 1]!, B[i + 2]!, B[i + 3]!); }
  else g.each(visit);
  if (!vcount) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nrm), 3, true));
  geo.setAttribute('uvl', new THREE.BufferAttribute(new Uint8Array(uvl), 4, false));
  geo.setAttribute('aL', new THREE.BufferAttribute(new Uint8Array(al), 4, true));
  geo.setAttribute('aIg', new THREE.Float32BufferAttribute(ig, 1));
  if (anim) {
    geo.setAttribute('aC', new THREE.Float32BufferAttribute(aC, 3));
    geo.setAttribute('aB', new THREE.Float32BufferAttribute(aB, 4));
    geo.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 3));
    geo.setAttribute('aX', new THREE.Float32BufferAttribute(aX, 2));
  }
  geo.setIndex(vcount > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  geo.userData.animated = anyAnim;
  return geo;
}

/** Mesh a big static grid as tiles of `tile` x `tile` columns (frustum culling). */
export function meshTiled(g: Grid, tile: number, o: MeshOpts = {}): THREE.BufferGeometry[] {
  const buckets = new Map<string, number[]>();
  g.each((x, y, z, id) => {
    if (o.filter && !o.filter(x, y, z, id)) return;
    const k = `${Math.floor(x / tile)},${Math.floor(z / tile)}`;
    let b = buckets.get(k); if (!b) { b = []; buckets.set(k, b); }
    b.push(x, y, z, id);
  });
  const out: THREE.BufferGeometry[] = [];
  for (const b of buckets.values()) { const geo = meshGrid(g, { ...o, filter: undefined, blocks: b }); if (geo) out.push(geo); }
  return out;
}
