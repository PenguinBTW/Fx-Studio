// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Chunky variable-width pixel font (x-height 5, ascender 7, descender 2) and word -> voxel grid conversion for the
// monumental block lyrics. Rows are listed top (ascender) to bottom (descender); baseline sits under row 6.
import { Grid } from './voxel';

const G: Record<string, string[]> = {
  a: ['', '', '.##.', '...#', '.###', '#..#', '.###'],
  b: ['#...', '#...', '###.', '#..#', '#..#', '#..#', '###.'],
  c: ['', '', '.###', '#...', '#...', '#...', '.###'],
  d: ['...#', '...#', '.###', '#..#', '#..#', '#..#', '.###'],
  e: ['', '', '.##.', '#..#', '####', '#...', '.###'],
  f: ['..##', '.#..', '####', '.#..', '.#..', '.#..', '.#..'],
  g: ['', '', '.###', '#..#', '#..#', '#..#', '.###', '...#', '.##.'],
  h: ['#...', '#...', '###.', '#..#', '#..#', '#..#', '#..#'],
  i: ['#', '', '#', '#', '#', '#', '#'],
  j: ['.#', '', '.#', '.#', '.#', '.#', '.#', '.#', '#.'],
  k: ['#...', '#...', '#..#', '#.#.', '##..', '#.#.', '#..#'],
  l: ['#.', '#.', '#.', '#.', '#.', '#.', '.#'],
  m: ['', '', '####.', '#.#.#', '#.#.#', '#.#.#', '#.#.#'],
  n: ['', '', '###.', '#..#', '#..#', '#..#', '#..#'],
  o: ['', '', '.##.', '#..#', '#..#', '#..#', '.##.'],
  p: ['', '', '###.', '#..#', '#..#', '#..#', '###.', '#...', '#...'],
  q: ['', '', '.###', '#..#', '#..#', '#..#', '.###', '...#', '...#'],
  r: ['', '', '#.##', '##..', '#...', '#...', '#...'],
  s: ['', '', '.###', '#...', '.##.', '...#', '###.'],
  t: ['.#.', '.#.', '###', '.#.', '.#.', '.#.', '..#'],
  u: ['', '', '#..#', '#..#', '#..#', '#..#', '.###'],
  v: ['', '', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  w: ['', '', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  x: ['', '', '#..#', '#..#', '.##.', '#..#', '#..#'],
  y: ['', '', '#..#', '#..#', '#..#', '#..#', '.###', '...#', '.##.'],
  z: ['', '', '####', '...#', '.##.', '#...', '####'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  ',': ['', '', '', '', '', '.#', '.#', '#.'],
  "'": ['#', '#', ''],
  '.': ['', '', '', '', '', '', '#'],
  '!': ['#', '#', '#', '#', '#', '', '#'],
  '?': ['.##.', '#..#', '...#', '..#.', '.#..', '', '.#..'],
};

/** Cells of a word: [col, row-from-baseline (0 = baseline row, up +)], plus width in cells. */
export function wordCells(word: string): { cells: [number, number][]; width: number } {
  const cells: [number, number][] = [];
  let x = 0;
  for (const ch of word) {
    const g = G[ch] ?? G[ch.toLowerCase()];
    if (!g) { x += 3; continue; }
    const w = Math.max(...g.map((r) => r.length), 1);
    g.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c] === '#') cells.push([x + c, 6 - r]); });
    x += w + 1;
  }
  return { cells, width: Math.max(0, x - 1) };
}

export const SPACE = 3;

/** Per-character spans [x0, width] in cells (same advance rules as wordCells). */
export function letterSpans(word: string): [number, number][] {
  const out: [number, number][] = []; let x = 0;
  for (const ch of word) { const g = G[ch] ?? G[ch.toLowerCase()]; if (!g) { out.push([x, 0]); x += 3; continue; } const w = Math.max(...g.map((r) => r.length), 1); out.push([x, w]); x += w + 1; }
  return out;
}

/**
 * Voxelise a word: each font cell becomes a px x px column `depth` blocks deep. Local frame: +x along the text,
 * +y up (baseline at y = 0, descenders below), front face at z = depth - 1 facing +z.
 */
export function wordGrid(word: string, px: number, depth: number, id: number, edgeId?: number): { grid: Grid; width: number } {
  const { cells, width } = wordCells(word);
  const grid = new Grid();
  for (const [c, r] of cells) for (let a = 0; a < px; a++) for (let b = 0; b < px; b++) for (let d = 0; d < depth; d++)
    grid.set(c * px + a, r * px + b, d, d === depth - 1 || edgeId === undefined ? id : edgeId);
  return { grid, width: width * px };
}
