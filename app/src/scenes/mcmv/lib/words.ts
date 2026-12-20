// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Block letters: our own 5×7 pixel font turned into voxels that are placed block by block (drop, squash, settle),
// pop on the sung moment and can fly apart again. Rendered through a BlockSwarm.
import * as THREE from 'three';
import { BlockSwarm } from './voxel';

const G: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'], D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'], H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'], J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'], L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'], X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'], Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'], '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'], '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'], '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'], '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'], '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  "'": ['..#..', '..#..', '.....', '.....', '.....', '.....', '.....'], '’': ['..#..', '..#..', '.....', '.....', '.....', '.....', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'], '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  ',': ['.....', '.....', '.....', '.....', '.....', '..#..', '.#...'], '.': ['.....', '.....', '.....', '.....', '.....', '.....', '..#..'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'], '♥': ['.....', '##.##', '#####', '#####', '.###.', '..#..', '.....'],
  ' ': ['...', '...', '...', '...', '...', '...', '...'],
};

export interface WordBlock { p: THREE.Vector3; order: number; tile: number; edge: boolean }
/** Voxel positions of a text block in its local frame (x right, y up), centred; `depth` blocks thick. */
export function layoutText(text: string, opts: { tile: number; edgeTile?: number; depth?: number; tracking?: number; lineGap?: number } ) {
  const lines = text.toUpperCase().split('\n');
  const out: WordBlock[] = [];
  const tr = opts.tracking ?? 1, depth = opts.depth ?? 1, lh = 7 + (opts.lineGap ?? 2);
  let order = 0;
  const widths = lines.map((l) => [...l].reduce((s, ch) => s + (G[ch] ?? G['?']!)[0]!.length + tr, -tr));
  const H = lines.length * lh - (opts.lineGap ?? 2);
  lines.forEach((line, li) => {
    let cx = -widths[li]! / 2;
    for (const ch of line) {
      const g = G[ch] ?? G['?']!;
      for (let col = 0; col < g[0]!.length; col++) for (let row = 6; row >= 0; row--) {
        if (g[row]![col] !== '#') continue;
        for (let dz = 0; dz < depth; dz++) {
          const edge = dz === 0;
          out.push({ p: new THREE.Vector3(cx + col + 0.5, H / 2 - li * lh - row - 0.5, -dz), order: order + (6 - row) * 0.15 + col * 0.05, tile: edge ? opts.tile : (opts.edgeTile ?? opts.tile), edge });
        }
      }
      cx += g[0]!.length + tr; order += 1;
    }
  });
  return { blocks: out, width: Math.max(...widths), height: H, letters: order };
}

export type Placement = 'drop' | 'rise' | 'fly' | 'pop' | 'swirl';
/**
 * A word made of blocks, placed in the world at `pose` (position/quaternion/scale = block size).
 * in: time the first block starts arriving; dur: seconds until every block is placed; out: time it breaks apart (optional).
 */
export class BlockWord {
  readonly L: ReturnType<typeof layoutText>;
  constructor(text: string, readonly pose: { pos: THREE.Vector3; quat?: THREE.Quaternion; scale: number }, readonly tile: number,
    readonly timing: { in: number; dur: number; out?: number; outDur?: number; mode?: Placement; glow?: number; edgeTile?: number; depth?: number }) {
    this.L = layoutText(text, { tile, edgeTile: timing.edgeTile, depth: timing.depth ?? 1 });
  }
  private v = new THREE.Vector3(); private e = new THREE.Euler();
  /** Push this word's blocks for time t. Returns 0..1 how complete it is (for camera/flash cues). */
  emit(sw: BlockSwarm, t: number, wob = 0) {
    const { pos, quat, scale } = this.pose, T = this.timing, n = this.L.letters;
    if (t < T.in - 0.05) return 0;
    if (T.out !== undefined && t > T.out + (T.outDur ?? 0.8) + 0.1) return 0;
    const mode = T.mode ?? 'drop';
    let done = 0;
    for (const b of this.L.blocks) {
      const start = T.in + (b.order / Math.max(1, n)) * T.dur * 0.8;
      const k = Math.min(1, Math.max(0, (t - start) / 0.28));
      if (k <= 0) continue;
      const e = 1 - Math.pow(1 - k, 3), bounce = k < 1 ? Math.sin(k * Math.PI) * 0.25 : 0;
      const h = (Math.sin(b.p.x * 12.9898 + b.p.y * 78.233) * 43758.5453) % 1;
      this.v.copy(b.p);
      let s = 1;
      if (mode === 'drop') this.v.y += (1 - e) * 9;
      else if (mode === 'rise') this.v.y -= (1 - e) * 6;
      else if (mode === 'fly') this.v.z += (1 - e) * 18, this.v.x += (1 - e) * (h - 0.5) * 10;
      else if (mode === 'pop') s = e + bounce;
      else { const a = (1 - e) * 6 + h * 6; this.v.x += Math.cos(a) * (1 - e) * 8; this.v.y += Math.sin(a) * (1 - e) * 8; this.v.z += (1 - e) * 4; }
      if (mode !== 'pop') s = 0.4 + 0.6 * e + bounce * 0.4;
      // out: blocks burst outwards and shrink
      if (T.out !== undefined && t > T.out) {
        const ko = Math.min(1, (t - T.out - (h * 0.25)) / (T.outDur ?? 0.8));
        if (ko > 0) { const eo = ko * ko; this.v.x += (b.p.x * 0.15 + (h - 0.5) * 3) * eo * 6; this.v.y += (2 + h * 4) * eo * 3 - eo * eo * 6; this.v.z += (h - 0.3) * 8 * eo; s *= 1 - eo; }
      }
      if (wob) this.v.y += Math.sin(t * 3 + b.p.x * 0.4) * wob;
      this.v.multiplyScalar(scale);
      if (quat) this.v.applyQuaternion(quat);
      this.v.add(pos);
      this.e.set((1 - e) * (h - 0.5) * 3, (1 - e) * h * 3, 0);
      if (quat) { const q = new THREE.Quaternion().setFromEuler(this.e).premultiply(quat); this.e.setFromQuaternion(q); }
      sw.push(this.v, b.tile, s * scale, this.e, T.glow ?? 0);
      done += k;
    }
    return done / this.L.blocks.length;
  }
}
