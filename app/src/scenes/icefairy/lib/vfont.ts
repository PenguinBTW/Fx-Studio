// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Font outlines (PURE: bun + browser): TTF -> flattened glyph polygons (y up, baseline 0, 1 unit = 1 em * size),
// grouped per glyph into outers + holes, and a nonzero-winding rasterizer that turns any string in any font into
// voxel cells (the ICE ravine letters are smooth typefaces built out of blocks, not 5x7 pixel fonts).
import * as opentype from 'opentype.js';

export type Font = opentype.Font;
export type P2 = [number, number];
export interface GlyphPolys { i: number; ch: string; x0: number; x1: number; contours: P2[][] }
export interface TextPolys { glyphs: GlyphPolys[]; width: number; ascent: number; descent: number; minY: number; maxY: number }

export const parseFont = (buf: ArrayBuffer): Font => opentype.parse(buf);
const cache = new Map<string, Promise<Font>>();
/** Browser: fetch + parse once per url. */
export function loadFont(url: string): Promise<Font> {
  let p = cache.get(url);
  if (!p) { p = fetch(url).then((r) => { if (!r.ok) throw new Error(`font ${url}: ${r.status}`); return r.arrayBuffer(); }).then(parseFont); cache.set(url, p); }
  return p;
}

const area = (c: P2[]) => { let a = 0; for (let i = 0, n = c.length; i < n; i++) { const p = c[i]!, q = c[(i + 1) % n]!; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
export const polyArea = area;

/** Flattened outlines of `text` at `size` (units per em). letterSpacing in em. Curves -> `steps` segments. */
export function textPolys(font: Font, text: string, size: number, o: { letterSpacing?: number; steps?: number; kerning?: boolean } = {}): TextPolys {
  const steps = o.steps ?? 8, ls = (o.letterSpacing ?? 0) * size;
  const glyphs: GlyphPolys[] = []; let x = 0, minY = 1e9, maxY = -1e9;
  const chars = [...text];
  const gl = chars.map((ch) => font.charToGlyph(ch));
  for (let i = 0; i < chars.length; i++) {
    const g = gl[i]!, adv = ((g.advanceWidth ?? font.unitsPerEm * 0.5) / font.unitsPerEm) * size;
    const path = g.getPath(x, 0, size), contours: P2[][] = []; let cur: P2[] = [], px = 0, py = 0;
    for (const c of path.commands as any[]) {
      if (c.type === 'M') { if (cur.length > 2) contours.push(cur); cur = [[c.x, -c.y]]; px = c.x; py = c.y; }
      else if (c.type === 'L') { cur.push([c.x, -c.y]); px = c.x; py = c.y; }
      else if (c.type === 'Q') { for (let s = 1; s <= steps; s++) { const u = s / steps, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u; cur.push([a * px + b * c.x1 + d * c.x, -(a * py + b * c.y1 + d * c.y)]); } px = c.x; py = c.y; }
      else if (c.type === 'C') { for (let s = 1; s <= steps; s++) { const u = s / steps, a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, d = 3 * (1 - u) * u * u, e = u ** 3; cur.push([a * px + b * c.x1 + d * c.x2 + e * c.x, -(a * py + b * c.y1 + d * c.y2 + e * c.y)]); } px = c.x; py = c.y; }
      else if (c.type === 'Z') { if (cur.length > 2) contours.push(cur); cur = []; }
    }
    if (cur.length > 2) contours.push(cur);
    for (const c of contours) { // drop closing duplicate
      const a = c[0]!, b = c[c.length - 1]!; if (Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6) c.pop();
      for (const p of c) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
    }
    glyphs.push({ i, ch: chars[i]!, x0: x, x1: x + adv, contours });
    let kern = 0; if (o.kerning !== false && i < chars.length - 1) kern = (font.getKerningValue(g, gl[i + 1]!) / font.unitsPerEm) * size;
    x += adv + kern + (i < chars.length - 1 ? ls : 0);
  }
  return { glyphs, width: x, ascent: (font.ascender / font.unitsPerEm) * size, descent: (font.descender / font.unitsPerEm) * size, minY: minY === 1e9 ? 0 : minY, maxY: maxY === -1e9 ? 0 : maxY };
}

/** Split a glyph's contours into shapes: outers (dominant winding) with the holes they contain. */
export function glyphShapes(contours: P2[][]): { outer: P2[]; holes: P2[][] }[] {
  if (!contours.length) return [];
  const A = contours.map(area); let big = 0; A.forEach((a, k) => { if (Math.abs(a) > Math.abs(A[big]!)) big = k; });
  const sgn = Math.sign(A[big]!) || 1;
  const outers = contours.map((c, k) => ({ c, k })).filter(({ k }) => Math.sign(A[k]!) === sgn);
  const shapes = outers.map(({ c }) => ({ outer: c, holes: [] as P2[][] }));
  contours.forEach((c, k) => {
    if (Math.sign(A[k]!) === sgn) return;
    const p = c[0]!; let best = -1, ba = 1e18;
    shapes.forEach((s, j) => { if (inPoly(p[0], p[1], s.outer)) { const a = Math.abs(area(s.outer)); if (a < ba) { ba = a; best = j; } } });
    if (best >= 0) shapes[best]!.holes.push(c);
  });
  return shapes;
}
export function inPoly(x: number, y: number, c: P2[]) {
  let ins = false;
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) { const a = c[i]!, b = c[j]!; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) ins = !ins; }
  return ins;
}
/** Nonzero winding number of point (x, y) over a set of contours. */
function winding(x: number, y: number, cs: P2[][]) {
  let w = 0;
  for (const c of cs) for (let i = 0, n = c.length; i < n; i++) {
    const a = c[i]!, b = c[(i + 1) % n]!;
    if (a[1] <= y) { if (b[1] > y && (b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1]) > 0) w++; }
    else if (b[1] <= y && (b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1]) < 0) w--;
  }
  return w;
}
export interface VoxCells { cells: [number, number, number][]; width: number; height: number; glyphOf: (x: number) => number }
/** Rasterize text into integer cells [x, y, glyphIndex] (cell centre inside the outline), 1 cell = `cell` units.
 *  `size` is the em size in cells; baseline at y = 0; x from 0. */
export function voxelText(font: Font, text: string, size: number, o: { letterSpacing?: number; bold?: number } = {}): VoxCells {
  const tp = textPolys(font, text, size, { letterSpacing: o.letterSpacing, steps: 10 });
  const cells: [number, number, number][] = [];
  const b = o.bold ?? 0;
  for (const g of tp.glyphs) {
    if (!g.contours.length) continue;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const c of g.contours) for (const p of c) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let x = Math.floor(x0 - b); x <= Math.ceil(x1 + b); x++) for (let y = Math.floor(y0 - b); y <= Math.ceil(y1 + b); y++) {
      const cx = x + 0.5, cy = y + 0.5;
      let on = winding(cx, cy, g.contours) !== 0;
      if (!on && b > 0) on = [[b, 0], [-b, 0], [0, b], [0, -b]].some(([dx, dy]) => winding(cx + dx!, cy + dy!, g.contours) !== 0);
      if (on) cells.push([x, y, g.i]);
    }
  }
  const W = Math.ceil(tp.width);
  return { cells, width: W, height: Math.ceil(tp.maxY), glyphOf: (x: number) => { for (const g of tp.glyphs) if (x < g.x1) return g.i; return tp.glyphs.length - 1; } };
}
