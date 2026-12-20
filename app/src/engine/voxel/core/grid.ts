// Chunked sparse voxel grid: 16^3 chunks of Uint16 cells (id in the low 12 bits, a 4-bit block state above).
// Integer coordinates only (fractional coords would corrupt chunk keys, so they throw). Pure TS.
import { blockTables } from './blocks';

export const CS = 16;
const OFF = 512;
export const ckey = (cx: number, cy: number, cz: number) => ((cx + OFF) * 1024 + (cy + OFF)) * 1024 + (cz + OFF);
export const cunkey = (k: number): [number, number, number] => [Math.floor(k / 1048576) - OFF, (Math.floor(k / 1024) % 1024) - OFF, (k % 1024) - OFF];
export const cell = (id: number, state = 0) => (id & 4095) | ((state & 15) << 12);
export const cellId = (c: number) => c & 4095;
export const cellState = (c: number) => c >> 12;

export class Grid {
  chunks = new Map<number, Uint16Array>();
  min: [number, number, number] = [1e9, 1e9, 1e9];
  max: [number, number, number] = [-1e9, -1e9, -1e9];
  count = 0;
  private lastK = -1; private lastC: Uint16Array | undefined;
  private tops: Map<number, number> | null = null;
  constructor(public name = '') {}

  private chunk(x: number, y: number, z: number) {
    const k = ckey(x >> 4, y >> 4, z >> 4);
    if (k === this.lastK) return this.lastC;
    const c = this.chunks.get(k); this.lastK = k; this.lastC = c; return c;
  }
  /** Raw cell (id | state << 12). */
  raw(x: number, y: number, z: number): number { const c = this.chunk(x, y, z); return c ? c[((x & 15) * CS + (y & 15)) * CS + (z & 15)]! : 0; }
  get(x: number, y: number, z: number): number { return this.raw(x, y, z) & 4095; }
  state(x: number, y: number, z: number): number { return this.raw(x, y, z) >> 12; }
  set(x: number, y: number, z: number, id: number, state = 0) {
    if ((x | 0) !== x || (y | 0) !== y || (z | 0) !== z) throw new Error(`fractional voxel ${x},${y},${z}`);
    const k = ckey(x >> 4, y >> 4, z >> 4);
    let c = this.chunks.get(k);
    if (!c) { if (id === 0) return; c = new Uint16Array(CS * CS * CS); this.chunks.set(k, c); this.lastK = -1; }
    const i = ((x & 15) * CS + (y & 15)) * CS + (z & 15), old = c[i]!;
    if (old === 0 && id !== 0) this.count++; else if (old !== 0 && id === 0) this.count--;
    c[i] = id === 0 ? 0 : cell(id, state);
    if (id !== 0) {
      if (x < this.min[0]) this.min[0] = x; if (y < this.min[1]) this.min[1] = y; if (z < this.min[2]) this.min[2] = z;
      if (x > this.max[0]) this.max[0] = x; if (y > this.max[1]) this.max[1] = y; if (z > this.max[2]) this.max[2] = z;
    }
    this.tops = null;
  }
  setRaw(x: number, y: number, z: number, raw: number) { this.set(x, y, z, raw & 4095, raw >> 12); }
  /** Set only where empty. */
  put(x: number, y: number, z: number, id: number, state = 0) { if (!this.get(x, y, z)) this.set(x, y, z, id, state); }
  /** Inclusive box fill. `id` may be a function (x,y,z) -> id (0 leaves the cell untouched when `keep`). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, id: number | ((x: number, y: number, z: number) => number), state = 0) {
    const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1), az = Math.min(z0, z1), bz = Math.max(z0, z1);
    for (let x = ax; x <= bx; x++) for (let y = ay; y <= by; y++) for (let z = az; z <= bz; z++) this.set(x, y, z, typeof id === 'number' ? id : id(x, y, z), state);
  }
  /** Visit every non-empty cell. */
  each(fn: (x: number, y: number, z: number, id: number, state: number) => void) {
    for (const [k, c] of this.chunks) {
      const [cx, cy, cz] = cunkey(k), bx = cx * CS, by = cy * CS, bz = cz * CS;
      for (let i = 0; i < c.length; i++) { const v = c[i]!; if (!v) continue; fn(bx + (i >> 8), by + ((i >> 4) & 15), bz + (i & 15), v & 4095, v >> 12); }
    }
  }
  /** Copy into another grid with an integer offset (optionally remapping ids; 0 skips). */
  stamp(into: Grid, ox = 0, oy = 0, oz = 0, map?: (id: number, x: number, y: number, z: number) => number) {
    this.each((x, y, z, id, st) => { const n = map ? map(id, x, y, z) : id; if (n) into.set(x + ox, y + oy, z + oz, n, st); });
  }
  clone() { const g = new Grid(this.name); for (const [k, c] of this.chunks) g.chunks.set(k, c.slice()); g.min = [...this.min]; g.max = [...this.max]; g.count = this.count; return g; }
  /** Remove cells passing `fn` and return them as a new grid (same coordinates). */
  extract(fn: (x: number, y: number, z: number, id: number) => boolean) {
    const out = new Grid(); const del: number[] = [];
    this.each((x, y, z, id, st) => { if (fn(x, y, z, id)) { out.set(x, y, z, id, st); del.push(x, y, z); } });
    for (let i = 0; i < del.length; i += 3) this.set(del[i]!, del[i + 1]!, del[i + 2]!, 0);
    return out;
  }
  /** Highest y of a solid (collision) block in column x,z, or -1e9. Cached per column. */
  top(x: number, z: number): number {
    if (!this.tops) this.buildTops();
    return this.tops!.get((x + 32768) * 65536 + (z + 32768)) ?? -1e9;
  }
  private buildTops() {
    const T = blockTables().solid, m = new Map<number, number>();
    this.each((x, y, z, id) => { if (!T[id]) return; const k = (x + 32768) * 65536 + (z + 32768), v = m.get(k); if (v === undefined || y > v) m.set(k, y); });
    this.tops = m;
  }
  /** Highest y of an OPAQUE block in the column (sky-light rule). */
  opaqueTops(): Map<number, number> {
    const T = blockTables().opaque, m = new Map<number, number>();
    this.each((x, y, z, id) => { if (!T[id]) return; const k = (x + 32768) * 65536 + (z + 32768), v = m.get(k); if (v === undefined || y > v) m.set(k, y); });
    return m;
  }
  /**
   * Support height under a footprint centred at (x, z) with half-width hw, searching down from yFrom:
   * returns the top surface y of the highest solid shape (slabs, layers, partial heights respected), or -1e9.
   */
  supportAt(x: number, z: number, yFrom: number, hw = 0.3): number {
    const H = blockTables().height, S = blockTables().solid, sh = blockTables().shape;
    let best = -1e9;
    for (let bx = Math.floor(x - hw); bx <= Math.floor(x + hw); bx++) for (let bz = Math.floor(z - hw); bz <= Math.floor(z + hw); bz++) {
      for (let y = Math.floor(yFrom); y > yFrom - 64; y--) {
        const r = this.raw(bx, y, bz), id = r & 4095; if (!id || !S[id]) continue;
        let h = H[id]! / 16;
        if (sh[id] === 1 && (r >> 12) & 1) h = 1; // top slab
        const top = y + h; if (top <= yFrom + 0.51) { if (top > best) best = top; break; }
      }
    }
    return best;
  }
  bounds() { return { min: [...this.min] as [number, number, number], max: [...this.max] as [number, number, number] }; }
}
