// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Fortiche-style hand-drawn FX for the Arcane edit, drawn into a Canvas2D overlay (logical 1920x1080 units scaled to the canvas):
// tapered, pressure-varying strokes that WRITE ON, then BOIL (re-jittered on twos, 12 fps) with a chalk/crayon dab texture.
// Doodle library (Jinx's scribbles), handwriting scrawls (Windows "Ink Free"), chalk contours traced from a matte, cel-shaded
// 2D explosions with spark lines, and painterly brush strokes for wipe masks. Everything is deterministic in (seed, time).

export type Pt = [number, number];
export const PINK = '#ff4fb8', BLUE = '#2fd6ff', PURPLE = '#b14cff', CYAN = '#7ff7ff', GOLD = '#ffc94a', WHITE = '#fff6ec', CHALK = '#f4efe6';
const HAND = '"Ink Free", "Segoe Print", "Comic Sans MS", cursive';

/** Hash noise in [0,1). */
export const rnd = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Boil frame index: the drawing is re-jittered 12 times a second (animation on twos at 24 fps). */
export const boilFrame = (t: number) => Math.floor(t * 12);

export interface StrokeOpts { w?: number; col?: string; on?: number; boil?: number; jit?: number; chalk?: number; alpha?: number; seed?: number; glow?: number }

/** Resample a polyline to roughly uniform spacing (px). */
function resample(pts: Pt[], step: number): Pt[] {
  const out: Pt[] = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!, [x1, y1] = pts[i]!; const L = Math.hypot(x1 - x0, y1 - y0); const n = Math.max(1, Math.ceil(L / step));
    for (let k = 1; k <= n; k++) out.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]);
  }
  return out;
}

/**
 * Draw one hand-drawn stroke: jittered per boil frame, tapered at both ends, pressure wobble, written on to fraction `on`,
 * rendered as overlapping dabs (chalk/crayon texture) plus an optional soft glow pass.
 */
export function stroke(c: CanvasRenderingContext2D, pts: Pt[], o: StrokeOpts = {}) {
  if (pts.length < 2) return;
  const w = o.w ?? 8, on = Math.min(1, Math.max(0, o.on ?? 1)), bf = o.boil ?? 0, jit = o.jit ?? 3, chalk = o.chalk ?? 0.6, seed = o.seed ?? 1;
  if (on <= 0) return;
  const P = resample(pts, Math.max(2, w * 0.45));
  const n = Math.max(2, Math.floor(P.length * on));
  // low-frequency boil: each control region wobbles together (reads as a redrawn line, not noise)
  const wob = (i: number, k: number) => (rnd(seed, Math.floor(i / 6), bf * 7 + k) - 0.5) * 2 * jit + (rnd(seed, i, bf * 13 + k) - 0.5) * jit * 0.35;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (o.glow) { c.globalAlpha = (o.alpha ?? 1) * 0.35 * o.glow; c.strokeStyle = o.col ?? PINK; c.lineWidth = w * 3.2; c.filter = `blur(${w * 0.9}px)`; c.beginPath();
    for (let i = 0; i < n; i++) { const [x, y] = P[i]!; i ? c.lineTo(x + wob(i, 0), y + wob(i, 1)) : c.moveTo(x + wob(i, 0), y + wob(i, 1)); } c.stroke(); c.filter = 'none'; }
  c.fillStyle = o.col ?? PINK;
  for (let i = 0; i < n; i++) {
    const u = i / Math.max(1, P.length - 1);
    const taper = Math.min(1, u * 6, (1 - u) * 5 + 0.15);
    const press = 0.75 + 0.35 * Math.sin(u * 9 + seed) * (rnd(seed, i >> 3, bf) * 0.6 + 0.4);
    const r = Math.max(0.6, w * 0.5 * taper * press);
    const [x, y] = P[i]!; const px = x + wob(i, 0), py = y + wob(i, 1);
    c.globalAlpha = (o.alpha ?? 1) * (1 - chalk * 0.55 * rnd(seed, i, bf * 3 + 9));
    c.beginPath(); c.arc(px, py, r, 0, 6.2832); c.fill();
    if (chalk > 0) { // grainy crumbs off the edge of the line
      for (let k = 0; k < 2; k++) { const a = rnd(seed, i, k + bf * 5) * 6.28, d = r * (0.6 + rnd(i, seed, k) * 0.9); c.globalAlpha = (o.alpha ?? 1) * chalk * 0.5 * rnd(i, k, bf);
        c.beginPath(); c.arc(px + Math.cos(a) * d, py + Math.sin(a) * d, Math.max(0.5, r * 0.28), 0, 6.2832); c.fill(); }
    }
  }
  c.restore();
}

// ------------------------------------------------------------------ doodle library (unit space, ~[-1,1], y down)
const circ = (cx: number, cy: number, r: number, n = 20, a0 = 0, sweep = 6.2832): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + sweep * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as Pt; });
export const DOODLES: Record<string, Pt[][]> = {
  star: [[[0, -1], [0.24, -0.3], [0.95, -0.3], [0.38, 0.12], [0.6, 0.85], [0, 0.42], [-0.6, 0.85], [-0.38, 0.12], [-0.95, -0.3], [-0.24, -0.3], [0, -1]]],
  x: [[[-0.8, -0.8], [0.8, 0.8]], [[0.8, -0.8], [-0.8, 0.8]]],
  heart: [[[0, 0.85], [-0.85, 0], [-0.9, -0.5], [-0.5, -0.85], [0, -0.45], [0.5, -0.85], [0.9, -0.5], [0.85, 0], [0, 0.85]]],
  spiral: [Array.from({ length: 40 }, (_, i) => { const a = i * 0.45, r = 0.05 + i * 0.023; return [Math.cos(a) * r, Math.sin(a) * r] as Pt; })],
  arrow: [[[-0.9, 0.3], [-0.2, -0.1], [0.4, -0.2], [0.85, -0.55]], [[0.45, -0.75], [0.85, -0.55], [0.7, -0.1]]],
  bolt: [[[0.1, -1], [-0.35, 0.05], [0.05, 0.05], [-0.15, 1], [0.45, -0.2], [0.05, -0.2], [0.3, -1]]],
  teeth: [[[-1, 0], [-0.75, 0.5], [-0.5, 0], [-0.25, 0.5], [0, 0], [0.25, 0.5], [0.5, 0], [0.75, 0.5], [1, 0]]],
  sparkle: [[[0, -1], [0, 1]], [[-1, 0], [1, 0]], [[-0.45, -0.45], [0.45, 0.45]], [[0.45, -0.45], [-0.45, 0.45]]],
  cloud: [[...circ(-0.5, 0.1, 0.38, 10, 1.4, 3.6), ...circ(-0.1, -0.25, 0.42, 10, 3.4, 3.2), ...circ(0.45, -0.05, 0.4, 10, 4.6, 2.6), ...circ(0.1, 0.35, 0.32, 8, 0.2, 3.0)]],
  monkey: [circ(0, 0, 0.62, 22), circ(-0.78, -0.05, 0.22, 12), circ(0.78, -0.05, 0.22, 12),
    [[-0.38, -0.22], [-0.14, -0.02]], [[-0.14, -0.22], [-0.38, -0.02]], [[0.14, -0.22], [0.38, -0.02]], [[0.38, -0.22], [0.14, -0.02]],
    [[-0.32, 0.28], [-0.12, 0.4], [0.12, 0.4], [0.32, 0.28]]],
  skull: [[...circ(0, -0.15, 0.62, 16, 2.6, 4.2)], [[-0.4, 0.3], [-0.38, 0.72], [0.38, 0.72], [0.4, 0.3]], circ(-0.25, -0.15, 0.16, 10), circ(0.25, -0.15, 0.16, 10), [[-0.12, 0.72], [-0.12, 0.5]], [[0.12, 0.72], [0.12, 0.5]]],
  crack: [[[0, 0], [0.25, -0.35], [0.2, -0.7], [0.45, -1]], [[0, 0], [-0.4, -0.15], [-0.7, -0.05], [-1, -0.25]], [[0, 0], [0.15, 0.4], [0.5, 0.55], [0.6, 0.95]], [[0, 0], [-0.25, 0.45], [-0.2, 0.8]]],
  scribble: [Array.from({ length: 60 }, (_, i) => [Math.sin(i * 0.9) * (0.4 + 0.5 * Math.sin(i * 0.13)), Math.cos(i * 1.3) * 0.5 + (i / 60 - 0.5) * 0.6] as Pt)],
  ring: [circ(0, 0, 1, 28)],
  underline: [[[-1, 0], [-0.3, 0.06], [0.4, -0.02], [1, 0.08]], [[-0.8, 0.22], [0.7, 0.24]]],
};

/** Draw a doodle at (x,y) with size s (px), rotation, written on by `on`; strokes are sequenced. */
export function doodle(c: CanvasRenderingContext2D, name: string, x: number, y: number, s: number, o: StrokeOpts & { rot?: number } = {}) {
  const parts = DOODLES[name]; if (!parts) return;
  const on = o.on ?? 1, cs = Math.cos(o.rot ?? 0), sn = Math.sin(o.rot ?? 0);
  parts.forEach((part, k) => {
    const local = Math.min(1, Math.max(0, on * parts.length - k));
    if (local <= 0) return;
    stroke(c, part.map(([u, v]) => [x + (u * cs - v * sn) * s, y + (u * sn + v * cs) * s] as Pt), { ...o, on: local, seed: (o.seed ?? 1) * 13 + k });
  });
}

/** Hand-lettered scrawl in a handwriting face, written on left to right, boiling. */
export function scrawl(c: CanvasRenderingContext2D, txt: string, x: number, y: number, px: number, o: { col?: string; on?: number; boil?: number; rot?: number; outline?: string; glow?: number } = {}) {
  const on = Math.min(1, Math.max(0, o.on ?? 1)); if (on <= 0) return;
  const bf = o.boil ?? 0;
  c.save(); c.translate(x + (rnd(bf, 1) - 0.5) * px * 0.03, y + (rnd(bf, 2) - 0.5) * px * 0.03); c.rotate((o.rot ?? -0.06) + (rnd(bf, 3) - 0.5) * 0.02);
  c.font = `700 ${px}px ${HAND}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const W = c.measureText(txt).width;
  c.beginPath(); c.rect(-W / 2 - px, -px, (W + 2 * px) * on, px * 2); c.clip();
  if (o.glow) { c.shadowColor = o.col ?? PINK; c.shadowBlur = px * 0.35 * o.glow; }
  if (o.outline) { c.lineJoin = 'round'; c.lineWidth = px * 0.14; c.strokeStyle = o.outline; c.strokeText(txt, 0, 0); }
  c.fillStyle = o.col ?? PINK; c.fillText(txt, 0, 0);
  c.restore();
}

// ------------------------------------------------------------------ chalk contour from a matte (marching squares on a small grid)
const scratch = typeof document !== 'undefined' ? document.createElement('canvas') : null;
/** Trace the subject outline of a matte image (ImageBitmap/canvas) into polylines in output px (W x H frame mapping `map`). */
export function contourOf(img: CanvasImageSource, W: number, H: number, map: (u: number, v: number) => Pt, grid = 96, th = 0.5): Pt[][] {
  if (!scratch) return [];
  const gw = grid, gh = Math.round(grid * 9 / 16); scratch.width = gw; scratch.height = gh;
  const g = scratch.getContext('2d', { willReadFrequently: true })!; g.clearRect(0, 0, gw, gh); g.drawImage(img, 0, 0, gw, gh);
  const d = g.getImageData(0, 0, gw, gh).data; const v = (x: number, y: number) => d[(y * gw + x) * 4]! / 255;
  const segs: [Pt, Pt][] = [];
  for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) {
    const a = v(x, y) > th ? 1 : 0, b = v(x + 1, y) > th ? 2 : 0, cc = v(x + 1, y + 1) > th ? 4 : 0, dd = v(x, y + 1) > th ? 8 : 0; const k = a | b | cc | dd;
    if (k === 0 || k === 15) continue;
    const T: Pt = [x + 0.5, y], R: Pt = [x + 1, y + 0.5], B: Pt = [x + 0.5, y + 1], L: Pt = [x, y + 0.5];
    const table: Record<number, [Pt, Pt][]> = { 1: [[L, T]], 2: [[T, R]], 3: [[L, R]], 4: [[R, B]], 5: [[L, T], [R, B]], 6: [[T, B]], 7: [[L, B]], 8: [[B, L]], 9: [[B, T]], 10: [[T, R], [B, L]], 11: [[B, R]], 12: [[R, L]], 13: [[R, T]], 14: [[T, L]] };
    for (const s of table[k] ?? []) segs.push(s);
  }
  // chain segments into polylines
  const key = (p: Pt) => `${p[0]},${p[1]}`; const adj = new Map<string, number[]>();
  segs.forEach((s, i) => { for (const p of s) { const k = key(p); (adj.get(k) ?? adj.set(k, []).get(k)!).push(i); } });
  const used = new Uint8Array(segs.length); const lines: Pt[][] = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue; used[i] = 1; const line: Pt[] = [segs[i]![0], segs[i]![1]];
    for (let guard = 0; guard < 4000; guard++) { const end = line[line.length - 1]!; const nx = (adj.get(key(end)) ?? []).find((j) => !used[j]); if (nx === undefined) break; used[nx] = 1; const s = segs[nx]!; line.push(key(s[0]) === key(end) ? s[1] : s[0]); }
    if (line.length > 8) lines.push(line.filter((_, k) => k % 2 === 0).map(([x, y]) => map(x / (gw - 1), y / (gh - 1))));
  }
  return lines.sort((a, b) => b.length - a.length).slice(0, 6);
}

// ------------------------------------------------------------------ cel-shaded 2D explosion (puffs + ink outline + spark lines)
export function explosion(c: CanvasRenderingContext2D, x: number, y: number, R: number, t: number, o: { seed?: number; fill?: string; core?: string; ink?: string; sparks?: string } = {}) {
  if (t < 0) return; const seed = o.seed ?? 3; const bf = boilFrame(t);
  const grow = 1 - Math.exp(-t * 7), fade = Math.max(0, 1 - Math.max(0, t - 0.22) / 0.6);
  if (fade <= 0) return;
  const fill = o.fill ?? '#ff7a3d', core = o.core ?? '#fff3cf', ink = o.ink ?? '#1a0613';
  const puffs = 13;
  const P = Array.from({ length: puffs }, (_, i) => { const a = (i / puffs) * 6.283 + rnd(seed, i) * 0.5, d = R * grow * (0.3 + 0.5 * rnd(seed, i, 2)), r = R * grow * (0.24 + 0.26 * rnd(seed, i, 3)) * (1 + 0.05 * (rnd(bf, i) - 0.5));
    return [x + Math.cos(a) * d, y + Math.sin(a) * d - t * R * 0.3 * (0.5 + rnd(seed, i, 4)), r] as [number, number, number]; });
  c.save(); c.globalAlpha = fade;
  // dark smoke rim behind (painted, soft), then the lit puffs with a radial gradient and a shaded crescent
  for (const [px, py, r] of P) { const g = c.createRadialGradient(px, py, r * 0.2, px, py, r * 1.25); g.addColorStop(0, 'rgba(40,10,30,0.85)'); g.addColorStop(1, 'rgba(40,10,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(px, py + r * 0.15, r * 1.25, 0, 6.2832); c.fill(); }
  for (const [i, [px, py, r]] of P.entries()) {
    const g = c.createRadialGradient(px - r * 0.3, py - r * 0.35, r * 0.1, px, py, r); g.addColorStop(0, core); g.addColorStop(0.45, i % 3 ? fill : core); g.addColorStop(1, ink);
    c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, 6.2832); c.fill();
  }
  const cg = c.createRadialGradient(x, y - t * R * 0.2, 0, x, y - t * R * 0.2, R * grow * 0.6); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.5, core); cg.addColorStop(1, 'rgba(255,240,220,0)');
  c.globalCompositeOperation = 'lighter'; c.fillStyle = cg; c.beginPath(); c.arc(x, y - t * R * 0.2, R * grow * 0.6, 0, 6.2832); c.fill(); c.globalCompositeOperation = 'source-over';
  c.restore();
  // hand-drawn ink outlines on the outer puffs (boiling) + spark lines
  for (const [i, [px, py, r]] of P.entries()) if (i % 2 === 0) stroke(c, Array.from({ length: 14 }, (_, k) => [px + Math.cos(k / 13 * 3.6 + 2.4) * r, py + Math.sin(k / 13 * 3.6 + 2.4) * r] as Pt), { w: 3.5, col: ink, boil: bf, jit: 1.5, chalk: 0.3, alpha: fade * 0.8, seed: seed * 7 + i });
  for (let i = 0; i < 16; i++) {
    const a = rnd(seed, i, 7) * 6.283, r0 = R * (0.5 + grow * 0.6), r1 = r0 + R * (0.4 + rnd(seed, i, 8) * 0.9) * Math.min(1, t * 6);
    stroke(c, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], { w: 5 + 4 * rnd(i, seed), col: o.sparks ?? '#fff6c8', boil: bf, jit: 2, chalk: 0.2, alpha: fade, glow: 0.8, seed: seed * 31 + i });
  }
}

// ------------------------------------------------------------------ painterly brush strokes (for wipe masks): broad dragged strokes
export function brushSweep(c: CanvasRenderingContext2D, W: number, H: number, k: number, seed = 5) {
  // k: 0 → nothing, 1 → frame fully painted. Five diagonal strokes, each dragged across with bristle streaks.
  const n = 5;
  c.save(); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const local = Math.min(1, Math.max(0, k * (n + 1.5) - i * 1.1)); if (local <= 0) continue;
    const y0 = H * (-0.1 + (i + 0.5) / n * 1.2), tilt = H * (0.25 - rnd(seed, i) * 0.5);
    const x1 = -W * 0.1 + (W * 1.2) * local;
    const thick = H / n * 1.6;
    for (let b = 0; b < 26; b++) { // bristles
      const off = (b / 25 - 0.5) * thick, wv = rnd(seed, i, b);
      c.globalAlpha = 0.55 + 0.45 * wv; c.lineWidth = thick / 26 * (1.4 + wv * 2.2);
      c.beginPath(); c.moveTo(-W * 0.1, y0 + off + tilt * -0.1); c.quadraticCurveTo(W * 0.5, y0 + off + tilt * 0.5 + Math.sin(b) * 6, x1 - wv * 60 * (1 - local), y0 + off + tilt); c.stroke();
    }
  }
  c.restore();
}
