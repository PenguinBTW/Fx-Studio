// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// P3 "Signal Race" (blueprint schematic): a plotted profile on navy drafting film under a desk lamp.
// Your knowledge is instant (orange): the brain flares, its command races down the nerve and slams into
// a NO INPUT gate, again and again. The bleach crawls down the oesophagus at its own pace. Only when it
// physically reaches the stomach lining does the body's own sensor fire (cream). Design 10.4 s.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { LineBatch } from '../../engine/lines';
import { strokeText } from '../../engine/stroke';
import { clamp } from '../../engine/util';
import { kelvin, tau, seg, easeOut, easeIn, impulse, handheld, aim, path3, canvasTex, fontCss, makeNoise, type V3, beatPost } from './lib/kit';

const DESIGN = 10.4;
type P2 = [number, number];

const INK: V3 = [0.8, 0.79, 0.74];
const SIG: V3 = [1.0, 0.36, 0.1];

// ------------------------------------------------------------------ drawing (units: sheet metres, y up)
function catmull(pts: P2[], per = 8, closed = false): P2[] {
  const out: P2[] = [];
  const n = pts.length;
  const get = (i: number) => (closed ? pts[(i + n) % n]! : pts[Math.max(0, Math.min(n - 1, i))]!);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let k = 0; k < per; k++) {
      const u = k / per;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(closed ? out[0]! : pts[n - 1]!);
  return out;
}

const S = 1.6; // figure scale on the sheet
const sc = (pts: P2[]): P2[] => pts.map(([x, y]) => [x * S - 0.05, y * S - 0.62]);

const PROFILE = sc(catmull([
  [-0.15, 0.06], [-0.165, 0.2], [-0.185, 0.36], [-0.19, 0.5], [-0.165, 0.595], [-0.115, 0.645], [-0.1, 0.7],
  [-0.112, 0.765], [-0.126, 0.825], [-0.116, 0.893], [-0.082, 0.948], [-0.025, 0.983], [0.035, 0.986], [0.082, 0.958],
  [0.104, 0.912], [0.109, 0.876], [0.103, 0.861], [0.115, 0.85], [0.136, 0.826], [0.124, 0.817], [0.111, 0.815],
  [0.116, 0.803], [0.107, 0.795], [0.113, 0.786], [0.103, 0.773], [0.111, 0.758], [0.094, 0.743], [0.056, 0.736],
  [0.054, 0.7], [0.062, 0.655], [0.098, 0.618], [0.142, 0.578], [0.168, 0.49], [0.176, 0.36], [0.163, 0.22], [0.152, 0.06],
], 10));
const BRAIN = sc(catmull([
  [-0.085, 0.87], [-0.092, 0.905], [-0.072, 0.942], [-0.03, 0.962], [0.02, 0.962], [0.06, 0.945], [0.081, 0.915],
  [0.08, 0.885], [0.055, 0.872], [0.02, 0.874], [-0.01, 0.862], [-0.04, 0.86], [-0.065, 0.858],
], 10, true));
const SULCI = [
  sc(catmull([[-0.06, 0.94], [-0.04, 0.92], [-0.05, 0.9], [-0.03, 0.885]], 8)),
  sc(catmull([[-0.0, 0.958], [0.005, 0.93], [-0.01, 0.905], [0.01, 0.885]], 8)),
  sc(catmull([[0.045, 0.945], [0.035, 0.92], [0.055, 0.9]], 8)),
];
const STEM = sc(catmull([[-0.03, 0.865], [-0.035, 0.83], [-0.04, 0.8]], 8));
// oesophagus centreline: mouth -> pharynx -> down the neck -> stomach
const GULLET_C = sc(catmull([[0.098, 0.796], [0.06, 0.796], [0.025, 0.79], [0.008, 0.76], [0.002, 0.7], [-0.004, 0.62], [-0.004, 0.52], [0.004, 0.44], [0.02, 0.39]], 12));
const STOMACH = sc(catmull([
  [0.02, 0.395], [0.05, 0.4], [0.085, 0.385], [0.1, 0.35], [0.095, 0.3], [0.07, 0.265], [0.03, 0.255],
  [-0.01, 0.27], [-0.03, 0.3], [-0.02, 0.33], [0.005, 0.345], [0.012, 0.37],
], 10, true));
// vagus-ish nerve line from the brainstem down behind the gullet to the stomach
const NERVE = sc(catmull([[-0.04, 0.8], [-0.045, 0.74], [-0.05, 0.66], [-0.05, 0.56], [-0.045, 0.47], [-0.03, 0.4], [-0.01, 0.345]], 12));
const GATE_K = 0.42; // where on the nerve the gate sits (0..1 by length)

function offsetLine(c: P2[], d: number): P2[] {
  return c.map((p, i) => {
    const a = c[Math.max(0, i - 1)]!, b = c[Math.min(c.length - 1, i + 1)]!;
    const tx = b[0] - a[0], ty = b[1] - a[1];
    const L = Math.hypot(tx, ty) || 1;
    return [p[0] - (ty / L) * d, p[1] + (tx / L) * d];
  });
}
const GULLET_A = offsetLine(GULLET_C, 0.011);
const GULLET_B = offsetLine(GULLET_C, -0.011);

function lengths(pts: P2[]): Float32Array {
  const L = new Float32Array(pts.length);
  for (let i = 1; i < pts.length; i++) L[i] = L[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  return L;
}
function at(pts: P2[], L: Float32Array, k: number): P2 {
  const s = clamp(k, 0, 1) * L[L.length - 1]!;
  let i = 1;
  while (i < pts.length - 1 && L[i]! < s) i++;
  const u = (s - L[i - 1]!) / Math.max(1e-9, L[i]! - L[i - 1]!);
  return [pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * u, pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * u];
}

/** Writes polylines progressively onto the sheet (z just above the paper). */
class Plotter {
  constructor(public lb: LineBatch, public lamp: (x: number, y: number) => number) {}
  line(pts: P2[], k: number, w: number, col: V3, a = 1, z = 0.0005, lit = true) {
    if (k <= 0) return null;
    const L = lengths(pts);
    const end = clamp(k, 0, 1) * L[L.length - 1]!;
    let head: P2 | null = null;
    for (let i = 1; i < pts.length; i++) {
      if (L[i - 1]! >= end) break;
      const p = pts[i - 1]!;
      let q = pts[i]!;
      if (L[i]! > end) {
        const u = (end - L[i - 1]!) / Math.max(1e-9, L[i]! - L[i - 1]!);
        q = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
      }
      const b = lit ? this.lamp(p[0], p[1]) : 1;
      this.lb.seg(p[0], p[1], z, q[0], q[1], z, w, col[0] * b, col[1] * b, col[2] * b, a);
      head = q;
    }
    return head;
  }
  dashed(pts: P2[], k: number, w: number, col: V3, dash = 0.012, gap = 0.008, a = 1) {
    const L = lengths(pts);
    const total = L[L.length - 1]! * clamp(k, 0, 1);
    for (let s = 0; s < total; s += dash + gap) {
      const s1 = Math.min(total, s + dash);
      const p = at(pts, L, s / L[L.length - 1]!), q = at(pts, L, s1 / L[L.length - 1]!);
      const b = this.lamp(p[0], p[1]);
      this.lb.seg(p[0], p[1], 0.0005, q[0], q[1], 0.0005, w, col[0] * b, col[1] * b, col[2] * b, a);
    }
  }
  text(str: string, x: number, y: number, h: number, k: number, col: V3, w = 0.0016, font: 'tech' | 'sans' | 'readable' = 'tech') {
    const st = strokeText(str, font, 100);
    const s = h / Math.max(1e-6, st.capHeight);
    const end = clamp(k, 0, 1) * st.total;
    st.strokes.forEach((stroke, si) => {
      const start = st.startLen[si]!;
      if (start >= end) return;
      const pts: P2[] = stroke.map((p) => [x + p.x * s, y - p.y * s]);
      const Ls = st.lens[si]!;
      const sk = Math.min(1, (end - start) / Math.max(1e-6, Ls[Ls.length - 1]!));
      this.line(pts, sk, w, col, 1, 0.0006);
    });
    return st.width * s;
  }
}

const ST = new WeakMap<SceneContext, { ink: LineBatch; glow: LineBatch; plot: Plotter; glowPlot: Plotter }>();

export default defineScene({
  id: 'p3_blueprint',

  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.01;
    cam.far = 30;
    s.background = new THREE.Color(0.004, 0.005, 0.008);
    const nz = makeNoise(5);
    // drafting film: printed grid, border and title block; the figure is plotted live on top
    const paper = canvasTex(2048, 1365, (c, w0, h0) => {
      c.fillStyle = '#0b2d57';
      c.fillRect(0, 0, w0, h0);
      const img = c.getImageData(0, 0, w0, h0);
      for (let y = 0; y < h0; y += 1) {
        for (let x = 0; x < w0; x += 1) {
          const i = (y * w0 + x) * 4;
          const fib = nz.fbm(x / 4.5, y / 70, 2) * 0.6 + nz.fbm(x / 60, y / 3, 2) * 0.4;
          const blot = nz.fbm(x / 300, y / 300, 3);
          const k = 0.86 + 0.2 * fib + 0.12 * (blot - 0.5);
          img.data[i] = img.data[i]! * k;
          img.data[i + 1] = img.data[i + 1]! * k;
          img.data[i + 2] = img.data[i + 2]! * k;
        }
      }
      c.putImageData(img, 0, 0);
      c.scale(0.5, 0.5);
      const w = w0 * 2, h = h0 * 2;
      const m = 120;
      c.strokeStyle = 'rgba(160,190,220,0.10)';
      c.lineWidth = 2;
      for (let x = m; x <= w - m; x += 50) { c.beginPath(); c.moveTo(x, m); c.lineTo(x, h - m); c.stroke(); }
      for (let y = m; y <= h - m; y += 50) { c.beginPath(); c.moveTo(m, y); c.lineTo(w - m, y); c.stroke(); }
      c.strokeStyle = 'rgba(160,190,220,0.2)';
      for (let x = m; x <= w - m; x += 250) { c.beginPath(); c.moveTo(x, m); c.lineTo(x, h - m); c.stroke(); }
      for (let y = m; y <= h - m; y += 250) { c.beginPath(); c.moveTo(m, y); c.lineTo(w - m, y); c.stroke(); }
      c.strokeStyle = 'rgba(230,225,210,0.85)';
      c.lineWidth = 6;
      c.strokeRect(m, m, w - 2 * m, h - 2 * m);
      c.lineWidth = 3;
      c.strokeRect(m + 22, m + 22, w - 2 * m - 44, h - 2 * m - 44);
      // title block
      const bx = w - m - 22 - 1100, by = h - m - 22 - 330;
      c.lineWidth = 4;
      c.strokeRect(bx, by, 1100, 330);
      c.beginPath(); c.moveTo(bx, by + 120); c.lineTo(bx + 1100, by + 120); c.moveTo(bx + 700, by + 120); c.lineTo(bx + 700, by + 330); c.stroke();
      c.fillStyle = 'rgba(232,226,210,0.9)';
      c.font = fontCss('Plex-600', 64);
      c.textBaseline = 'middle';
      c.fillText('FIG. 3 — SIGNAL LATENCY', bx + 36, by + 62);
      c.font = fontCss('Plex-400', 40);
      c.fillText('KNOWN (CONSCIOUS) vs DETECTED (BODY)', bx + 36, by + 175);
      c.fillText('VIOPLS · CHILD LOCK', bx + 36, by + 250);
      c.fillText('SHEET 3 / 7', bx + 740, by + 175);
      c.fillText('NOT TO SCALE', bx + 740, by + 250);
    });
    paper.wrapS = paper.wrapT = THREE.ClampToEdgeWrapping;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.0), new THREE.MeshStandardMaterial({ map: paper, roughness: 0.72, metalness: 0 }));
    sheet.position.set(0.32, 0.18, 0);
    sheet.name = 'drafting_film';
    sheet.userData.fx_entity = 'p3.drafting_film';
    s.add(sheet);
    // drafting board edge beneath
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 0.04), new THREE.MeshStandardMaterial({ color: 0x15140f, roughness: 0.6 }));
    board.position.set(0.32, 0.18, -0.022);
    s.add(board);
    // warm desk lamp from upper left: falloff across the sheet
    const lamp = new THREE.SpotLight(kelvin(4300), 6, 6, 0.8, 0.95, 2);
    lamp.position.set(-0.6, 1.25, 1.0);
    lamp.target.position.set(0.1, 0.2, 0);
    s.add(lamp, lamp.target);
    s.add(new THREE.AmbientLight(new THREE.Color(0.25, 0.3, 0.4), 0.25));
    const lampFn = (x: number, y: number) => {
      const d = Math.hypot(x + 0.25, y - 0.75);
      return 0.45 + 0.55 * Math.exp(-d * d * 1.4);
    };
    const ink = new LineBatch(30000, { screen2D: false, worldWidth: true, blend: 'normal' });
    const glow = new LineBatch(8000, { screen2D: false, worldWidth: true, blend: 'add' });
    ST.set(ctx, { ink, glow, plot: new Plotter(ink, lampFn), glowPlot: new Plotter(glow, () => 1) });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const { ink, glow, plot, glowPlot } = ST.get(ctx)!;
    ink.clear();
    glow.clear();
    const W = 0.0019;

    // ---- plot-on
    plot.line(PROFILE, seg(t, 0.0, 1.5), W * 1.2, INK);
    plot.line(BRAIN, seg(t, 0.35, 1.3), W, INK);
    SULCI.forEach((sl, i) => plot.line(sl, seg(t, 0.9 + i * 0.1, 1.4 + i * 0.1), W * 0.7, INK, 0.8));
    plot.line(STEM, seg(t, 1.0, 1.3), W * 0.8, INK);
    plot.line(GULLET_A, seg(t, 0.6, 1.7), W * 0.8, INK);
    plot.line(GULLET_B, seg(t, 0.65, 1.75), W * 0.8, INK);
    plot.line(STOMACH, seg(t, 1.1, 1.9), W, INK);
    plot.dashed(NERVE, seg(t, 1.2, 2.0), W * 0.6, INK, 0.012, 0.009, 0.75);
    // receptor ticks on the stomach lining
    const SL = lengths(STOMACH);
    for (let i = 0; i < 18; i++) {
      const k = i / 18;
      const p = at(STOMACH, SL, k), q = at(STOMACH, SL, k + 0.004);
      const nx = -(q[1] - p[1]), ny = q[0] - p[0];
      const nl = Math.hypot(nx, ny) || 1;
      const kk = seg(t, 1.6 + k * 0.4, 1.8 + k * 0.4);
      if (kk > 0) plot.line([p, [p[0] + (nx / nl) * 0.012 * kk, p[1] + (ny / nl) * 0.012 * kk]], 1, W * 0.6, INK, 0.8);
    }
    // the gate on the nerve
    const NL = lengths(NERVE);
    const g = at(NERVE, NL, GATE_K);
    const gk = seg(t, 1.7, 2.1);
    if (gk > 0) {
      const gw = 0.05, gh = 0.022;
      const box: P2[] = [[g[0] - gw / 2, g[1] - gh / 2], [g[0] + gw / 2, g[1] - gh / 2], [g[0] + gw / 2, g[1] + gh / 2], [g[0] - gw / 2, g[1] + gh / 2], [g[0] - gw / 2, g[1] - gh / 2]];
      plot.line(box, gk, W, INK);
      plot.line([[g[0] - gw / 2, g[1] - gh / 2], [g[0] + gw / 2, g[1] + gh / 2]], gk, W * 0.7, INK);
      plot.line([[g[0] + gw / 2, g[1] - gh / 2], [g[0] - gw / 2, g[1] + gh / 2]], gk, W * 0.7, INK);
    }

    // ---- the race
    const GL = lengths(GULLET_C);
    // bleach: enters at 1.4, crawls (slowing) to the stomach by 8.3
    const dk = t < 1.4 ? 0 : t < 8.3 ? 0.05 + 0.95 * (1 - Math.pow(1 - (t - 1.4) / 6.9, 1.6)) : 1;
    const drop = at(GULLET_C, GL, dk);
    if (t > 1.35) {
      const pulse = 0.8 + 0.2 * Math.sin(t * 7);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2, b = ((i + 1) / 6) * Math.PI * 2, rr = 0.007 + 0.001 * pulse;
        glowPlot.line([[drop[0] + Math.cos(a) * rr, drop[1] + Math.sin(a) * rr], [drop[0] + Math.cos(b) * rr, drop[1] + Math.sin(b) * rr]], 1, 0.006, [SIG[0] * 2.4, SIG[1] * 2.4, SIG[2] * 2.4], 1, 0.0008, false);
      }
      // trail behind the drop
      const tr = Math.max(0, dk - 0.06);
      const trail = GULLET_C.filter((_, i) => { const kk = i / (GULLET_C.length - 1); return kk >= tr && kk <= dk; });
      if (trail.length > 1) glowPlot.line(trail, 1, 0.004, [SIG[0] * 0.9, SIG[1] * 0.9, SIG[2] * 0.9], 0.8, 0.0007, false);
    }
    // you know: the brain flares at 1.7
    const know = seg(t, 1.65, 1.9);
    if (know > 0) {
      const fl = 1.6 + 2.2 * impulse(t, 1.7, 3) + 0.25 * Math.sin(t * 9);
      glowPlot.line(BRAIN, 1, 0.005, [SIG[0] * fl * know, SIG[1] * fl * know, SIG[2] * fl * know], 1, 0.0009, false);
    }
    const bx = -0.05 + 0.2 * S, by = 0.95 * S - 0.62;
    plot.line([[0.02 * S - 0.05, 0.94 * S - 0.62], [bx - 0.01, by]], seg(t, 1.8, 2.0), W * 0.6, SIG, 1);
    plot.text("YOU KNOW: IT'S BLEACH", bx, by + 0.004, 0.022, seg(t, 1.95, 2.6), [SIG[0] * 1.3, SIG[1] * 1.3, SIG[2] * 1.3], 0.0024);
    plot.text('T + 0.4 s', bx, by - 0.036, 0.018, seg(t, 2.4, 2.8), INK, 0.002);

    // the command: three tries down the nerve, each slamming into the gate
    const TRIES = [2.5, 3.55, 4.35, 5.0, 10.0];
    for (const t0 of TRIES) {
      const d = t - t0;
      if (d < 0 || d > 1.4) continue;
      const travel = 0.28;
      const reach = d < travel ? easeIn(d, 0, travel, 1.6) : 1;
      const recoil = d >= travel ? Math.exp(-(d - travel) * 4.5) * Math.abs(Math.cos((d - travel) * 18)) : 1;
      const headK = GATE_K * (d < travel ? reach : 1 - 0.18 * (1 - recoil));
      const tailK = Math.max(0, headK - 0.22);
      const fade = d < travel ? 1 : Math.exp(-(d - travel) * 2.2);
      const pts = NERVE.filter((_, i) => { const kk = i / (NERVE.length - 1); return kk >= tailK && kk <= headK; });
      pts.push(at(NERVE, NL, headK));
      if (pts.length > 1) glowPlot.line(pts, 1, 0.0055, [SIG[0] * 3 * fade, SIG[1] * 3 * fade, SIG[2] * 3 * fade], 1, 0.0009, false);
      if (d >= travel) {
        const hit = Math.exp(-(d - travel) * 7);
        const gw = 0.05 + 0.02 * hit, gh = 0.022 + 0.01 * hit;
        glowPlot.line([[g[0] - gw / 2, g[1] - gh / 2], [g[0] + gw / 2, g[1] - gh / 2], [g[0] + gw / 2, g[1] + gh / 2], [g[0] - gw / 2, g[1] + gh / 2], [g[0] - gw / 2, g[1] - gh / 2]], 1, 0.004, [SIG[0] * 4 * hit, SIG[1] * 4 * hit, SIG[2] * 4 * hit], 1, 0.0009, false);
      }
    }
    const gx = g[0] - 0.6, gy = g[1] + 0.012;
    plot.line([[gx + 0.27, gy - 0.026], [g[0] - 0.03, g[1]]], seg(t, 2.85, 3.0), W * 0.6, INK);
    plot.text('NO INPUT', gx, gy, 0.026, seg(t, 2.8, 3.2), [SIG[0] * 1.3, SIG[1] * 1.3, SIG[2] * 1.3], 0.0028);
    plot.text('CONSCIOUS ACCESS: NONE', gx, gy - 0.036, 0.014, seg(t, 3.0, 3.5), INK, 0.0017);

    // timers: the drop's elapsed time, rolling
    const el = Math.max(0, t - 1.4) * (t < 8.3 ? 1 : 0) + (t >= 8.3 ? 6.9 : 0);
    const secs = Math.floor(el * 1.3);
    const tx = 0.15 * S - 0.05 + 0.04, ty = 0.36 * S - 0.62;
    plot.line([[0.1 * S - 0.05, 0.33 * S - 0.62], [tx - 0.01, ty - 0.008]], seg(t, 2.2, 2.4), W * 0.6, INK);
    plot.text('ARRIVAL', tx, ty + 0.03, 0.018, seg(t, 2.3, 2.7), INK, 0.002);
    if (t > 2.5) plot.text(`T + 0:${String(secs).padStart(2, '0')}`, tx, ty - 0.02, 0.028, 1, t < 8.3 ? INK : [1.4, 1.38, 1.3], 0.0026);

    // the body notices (only on physical arrival)
    const det = seg(t, 8.3, 8.6);
    if (det > 0) {
      const sq = impulse(t, 8.35, 3.5);
      const cx = 0.03 * S - 0.05, cy = 0.33 * S - 0.62;
      const contracted = STOMACH.map(([x, y]) => [cx + (x - cx) * (1 - 0.06 * sq), cy + (y - cy) * (1 - 0.06 * sq)] as P2);
      glowPlot.line(contracted, 1, 0.005, [1.6 * det, 1.55 * det, 1.4 * det], 1, 0.0009, false);
      // the sensor's alarm runs UP the nerve to the brainstem
      const up = seg(t, 8.45, 9.1);
      const pts = NERVE.filter((_, i) => { const kk = i / (NERVE.length - 1); return kk >= 1 - up; });
      if (pts.length > 1) glowPlot.line(pts, 1, 0.005, [1.8, 1.75, 1.6], 1, 0.0009, false);
      for (let k = 0; k < 3; k++) {
        const rk = seg(t, 8.35 + k * 0.18, 9.3 + k * 0.18);
        if (rk <= 0 || rk >= 1) continue;
        const rr = 0.06 + rk * 0.14;
        const ring: P2[] = [];
        for (let i = 0; i <= 48; i++) ring.push([cx + Math.cos((i / 48) * Math.PI * 2) * rr, cy + Math.sin((i / 48) * Math.PI * 2) * rr * 0.8]);
        glowPlot.line(ring, 1, 0.003, [1.3 * (1 - rk), 1.25 * (1 - rk), 1.1 * (1 - rk)], 1, 0.0008, false);
      }
      plot.text('BODY: DETECTED', tx, ty - 0.075, 0.022, seg(t, 8.6, 9.2), [1.5, 1.45, 1.35], 0.0026);
      plot.text('RESPONSE BEGINS', tx, ty - 0.108, 0.014, seg(t, 9.0, 9.5), INK, 0.0017);
    }

    // ---- camera: oblique over the sheet, head -> following the drop -> pulled back to see the gap
    const k1 = seg(t, 0, 2.4), k2 = seg(t, 2.2, 7.6), k3 = seg(t, 7.0, 9.6);
    const look = path3([
      [0.3, 0.8, 0],
      [0.16, 0.72, 0],
      [-0.3, 0.33, 0],
      [-0.1, 0.12, 0],
    ], (k1 * 0.33 + k2 * 0.34 + k3 * 0.33));
    const dist = 1.02 + 0.05 * k2 + 0.55 * k3;
    const yaw = 0.42 - 0.1 * k2 + 0.12 * k3, pitch = -0.32 + 0.1 * k2 + 0.18 * k3;
    const hh = handheld(t, 0.002, 0.4);
    const p: V3 = [look[0] + dist * Math.sin(yaw) * Math.cos(pitch) + hh[0], look[1] + dist * Math.sin(pitch) + hh[1], dist * Math.cos(yaw) * Math.cos(pitch) + hh[2]];
    const lookW: V3 = [look[0], look[1] * 1.0 - 0.0, 0];
    const lens = 50 - 12 * k3 + 6 * k2 * (1 - k3);
    aim(ctx, f, p, lookW, lens, 0.06 - 0.05 * k3);

    ctx.flush(out, true);
    ink.render(ctx.renderer, out, ctx.threeCam);
    glow.render(ctx.renderer, out, ctx.threeCam);

    const fd = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...lookW));
    return beatPost(ctx, f, {
      bloom: 0.3,
      bloomThreshold: 1.2,
      halation: 0.2,
      vignette: 0.45,
      grain: 0.05,
      ca: 0.7,
      toneMap: 'agx',
      depthFocusDist: fd,
      depthAperture: 12,
      depthDof: { enabled: true, near: 0.01, far: 30, maxRadius: 18, blades: 7 },
      grade: { saturation: 1.08, gain: [0.97, 1.0, 1.06] },
    });
  },
});
