// Voxel lyrics (pure): measured word timing (the mc-voxel-animation rules: start 2-3 frames before the onset, fully
// built in <= 0.25 s, hold until 0.3 s after the line), row layout in voxel cells with an accent word, placement
// frames, and three physical treatments that all feed the same QA probes:
//   letterFlights  — floating / mounted block letters assembled by flights from a source (stream / pop / drop)
//   windowWords    — window typography: a facade's window grid lights up letter cells per word onset
//   cellPositions  — generic cell -> world points (crowd letters, carved / inlaid letters, flowers, lanterns)
import { wordCells, fontSpace, type FontName } from './font';
import { PATH, type Flight, randAxis } from './choreo';
import { type V3, add, scale, hash3 } from './math';

export interface LWord { text: string; start: number; end: number }
export interface LLine { start: number; end: number; words: LWord[] }
/** Read engine lyrics JSON ({lines:[{start,end,words:[{w,start,end}]}]}) into lines. */
export function linesFromJSON(j: any): LLine[] { return ((j?.lines ?? []) as any[]).map((l) => ({ start: +l.start, end: +l.end, words: ((l.words ?? []) as any[]).map((w) => ({ text: String(w.w ?? w.text), start: +w.start, end: +w.end })) })); }

export const LEAD = 0.045, BUILD_MAX = 0.25, HOLD = 0.3;
/** Build window of a word: [t0, t1] (t1 - t0 <= 0.25, t0 = onset - 2.7 frames). */
export function wordWindow(w: LWord) { const t0 = w.start - LEAD; return [t0, t0 + Math.min(BUILD_MAX, Math.max(0.12, (w.end - w.start) * 0.6))] as [number, number]; }

export interface LayoutWord { i: number; text: string; cells: [number, number][]; x0: number; y0: number; w: number; px: number; accent: boolean }
/**
 * Lay out a line's words in rows (indices per row), voxel cells in a line-local frame: x right, y up, origin at the
 * centre of the first row's baseline. `px` = blocks per font cell; accent words get `accentPx`.
 */
export function layoutLine(words: string[], o: { rows: number[][]; px: number; accent?: number[]; accentPx?: number; font?: FontName; rowGap?: number; align?: 'center' | 'left' }) {
  const font = o.font ?? 'chunky', out: LayoutWord[] = []; let y = 0, widest = 0;
  o.rows.forEach((row, ri) => {
    const pxs = row.map((i) => (o.accent?.includes(i) ? o.accentPx ?? o.px : o.px));
    const rowPx = Math.max(...pxs);
    if (ri > 0) y -= (9 + (o.rowGap ?? 2)) * rowPx;
    const ws = row.map((i, k) => wordCells(words[i]!, font).width * pxs[k]!);
    const total = ws.reduce((a, b) => a + b, 0) + fontSpace(font) * o.px * (row.length - 1);
    widest = Math.max(widest, total);
    let x = o.align === 'left' ? 0 : -Math.round(total / 2);
    row.forEach((i, k) => {
      const wc = wordCells(words[i]!, font), px = pxs[k]!, cells: [number, number][] = [];
      for (const [c, r] of wc.cells) for (let a = 0; a < px; a++) for (let b = 0; b < px; b++) cells.push([x + c * px + a, y + r * px + b]);
      out.push({ i, text: words[i]!, cells, x0: x, y0: y, w: ws[k]!, px, accent: !!o.accent?.includes(i) });
      x += ws[k]! + fontSpace(font) * o.px;
    });
  });
  return { words: out, width: widest, height: -y + 9 * o.px };
}

/** Placement frame: world origin + orthonormal right / up / normal (text faces +normal). */
export interface Frame3 { o: V3; right: V3; up: V3; normal: V3 }
export const frameYaw = (o: V3, yaw: number, pitch = 0): Frame3 => {
  const right: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], n0: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
  const c = Math.cos(pitch), s = Math.sin(pitch);
  return { o, right, up: [n0[0] * -s, c, n0[2] * -s], normal: [n0[0] * c, s, n0[2] * c] };
};
export const cellWorld = (F: Frame3, x: number, y: number, z = 0): V3 => add(add(add(F.o, scale(F.right, x + 0.5)), scale(F.up, y + 0.5)), scale(F.normal, z + 0.5));

export interface LetterStyle { face: number; edge?: number; accentFace?: number; accentEdge?: number; depth?: number; path?: 'stream' | 'pop' | 'drop' | 'rise'; glow?: number }
/**
 * Block letters as flights: each cell x depth becomes a block arriving on the word's window from `src` (stream) or in
 * place (pop / drop / rise), holding until `exit` (then a second set of flights can carry them on). Returns flights +
 * per-word probes (front-face points).
 */
export function letterFlights(L: LLine, lay: ReturnType<typeof layoutLine>, F: Frame3, st: LetterStyle, o: { src?: (i: number, k: number) => V3; exit: number; sky?: number; blk?: number; seed?: number; srcSpread?: number }) {
  const fl: Flight[] = [], probes: { word: number; pts: V3[]; tIn: number; tOut: number }[] = [];
  const depth = st.depth ?? 2; let k = 0;
  for (const w of lay.words) {
    const W = L.words[w.i]!, [t0, t1] = wordWindow(W), pts: V3[] = [];
    const face = w.accent ? st.accentFace ?? st.face : st.face, edge = w.accent ? st.accentEdge ?? st.edge ?? face : st.edge ?? face;
    for (const [cx, cy] of w.cells) {
      const col = (cx - w.x0) / Math.max(1, w.w);
      for (let d = 0; d < depth; d++) {
        const p1 = cellWorld(F, cx, cy, -d), h = hash3(cx, cy, d + (o.seed ?? 0));
        const a = t0 + col * 0.08 + h * 0.03, b = Math.min(t1 + 0.05, a + 0.16 + h * 0.06);
        const id = d === 0 ? face : edge;
        const base: Flight = { id, p0: p1, p1, t0: a, t1: b, t2: o.exit + h * 0.12 + col * 0.08, path: PATH.Pop, sky: o.sky ?? 15, blk: o.blk ?? 10, glow: st.glow ?? 0.6, ax: randAxis(k++) };
        if (st.path === 'stream' && o.src) { const s = o.src(w.i, k); fl.push({ ...base, p0: s, t0: a - 0.35, path: PATH.Arc, lift: 0.25, spin: 7, s0: 0.35, glow: st.glow ?? 1.2 }); }
        else if (st.path === 'drop') fl.push({ ...base, p0: add(p1, scale(F.up, 8 + h * 4)), path: PATH.Drop, spin: 4 });
        else if (st.path === 'rise') fl.push({ ...base, p0: add(p1, scale(F.up, -6 - h * 3)), path: PATH.Drop, spin: 3 });
        else fl.push(base);
      }
      if ((cx + cy) % 2 === 0) pts.push(cellWorld(F, cx, cy, 0.55));
    }
    probes.push({ word: w.i, pts, tIn: t1, tOut: o.exit });
  }
  return { flights: fl, probes };
}

/** Window typography: map a line layout onto a facade window grid (u right, v up); returns per-window emissive windows. */
export function windowWords<Win extends { u: number; v: number }>(L: LLine, lay: ReturnType<typeof layoutLine>, windows: Win[], o: { u0: number; v0: number; uScale?: number; vScale?: number; tOff?: number; hold?: number }) {
  const byUV = new Map<string, Win>(); for (const w of windows) byUV.set(`${w.u},${w.v}`, w);
  const lit = new Map<Win, [number, number]>(), probes: { word: number; wins: Win[]; tIn: number; tOut: number }[] = [];
  for (const w of lay.words) {
    const W = L.words[w.i]!, [t0] = wordWindow(W), tOff = o.tOff ?? 1e9, list: Win[] = [];
    for (const [cx, cy] of w.cells) {
      const col = (cx - w.x0) / Math.max(1, w.w);
      for (let a = 0; a < (o.uScale ?? 1); a++) for (let b = 0; b < (o.vScale ?? 1); b++) {
        const win = byUV.get(`${o.u0 + cx * (o.uScale ?? 1) + a},${o.v0 + cy * (o.vScale ?? 1) + b}`); if (!win) continue;
        lit.set(win, [t0 + col * 0.12, tOff]); list.push(win);
      }
    }
    probes.push({ word: w.i, wins: list, tIn: t0 + 0.25, tOut: tOff });
  }
  return { lit, probes };
}
