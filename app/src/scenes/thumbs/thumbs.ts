// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Thumbnail drafts for the long-form ("I tried making edits with just an AI"). One variant per second of timeline:
// render stills at t = 0.5, 1.5, 2.5 … Built from the real edits' frames + cut-out mattes, big type, the hand-drawn layer.
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import { stroke, doodle, scrawl, rnd, PINK, BLUE, CYAN, type Pt } from '../arcane/handdrawn';

const FONT = (px: number, w = 900) => `${w} ${px}px "Archivo-1125-${w}", "Archivo-w1125-${w}", Impact, sans-serif`;
const ls = (c: CanvasRenderingContext2D, px: number) => { (c as unknown as { letterSpacing: string }).letterSpacing = `${px}px`; };
type Img = HTMLCanvasElement;
interface St { img: Record<string, Img>; cut: Record<string, Img> }
const ST = new WeakMap<SceneContext, St>();
// [project/id, source time, wants a cut-out]
const SHOTS: Record<string, [string, number, boolean]> = {
  cry: ['arcane/s_jinx_cry', 0.5, true], stare: ['arcane/c_jinx_light', 0.5, true], grin: ['arcane/e_jinx_face', 0.4, true],
  scream: ['arcane/b_jinx_scream', 0.9, true], miles: ['spiderverse/p_swing_city', 5.2, true], crack: ['longform/lf_arc4', 5.9, false],
  sv1: ['longform/lf_sv1', 12.0, false], sv7: ['longform/lf_sv7', 9.2, false],
};
/** Footage bitmaps are decoded flipped for WebGL: flip back when `flip` is set. */
function toCanvas(src: CanvasImageSource, w = 1920, h = 1080, flip = false): Img { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!; if (flip) { g.translate(0, h); g.scale(1, -1); } g.drawImage(src, 0, 0, w, h); return cv; }
function cutout(img: Img, matte: CanvasImageSource): Img {
  const m = toCanvas(matte, img.width, img.height, true); const out = toCanvas(img, img.width, img.height);
  const a = m.getContext('2d')!.getImageData(0, 0, m.width, m.height).data; const g = out.getContext('2d')!; const d = g.getImageData(0, 0, out.width, out.height);
  for (let i = 0; i < a.length; i += 4) { const v = a[i]! / 255; d.data[i + 3] = Math.round(255 * Math.min(1, Math.max(0, (v - 0.3) / 0.4))); }
  g.putImageData(d, 0, 0); return out;
}
/** Draw a source crop (sx,sy,sw,sh in 0..1 of the frame) into a dest rect. */
function crop(c: CanvasRenderingContext2D, im: Img, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) {
  c.drawImage(im, sx * im.width, sy * im.height, sw * im.width, sh * im.height, dx, dy, dw, dh);
}
/** Cut-out with a coloured rim (stacked offset copies tinted). */
function rimmed(c: CanvasRenderingContext2D, cut: Img, col: string, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, rim = 10) {
  const tint = document.createElement('canvas'); tint.width = cut.width; tint.height = cut.height; const g = tint.getContext('2d')!;
  g.drawImage(cut, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, tint.width, tint.height);
  c.save(); c.shadowColor = col; c.shadowBlur = rim * 4;
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; crop(c, tint, sx, sy, sw, sh, dx + Math.cos(a) * rim, dy + Math.sin(a) * rim, dw, dh); }
  c.restore(); crop(c, cut, sx, sy, sw, sh, dx, dy, dw, dh);
}
function bigText(c: CanvasRenderingContext2D, lines: { s: string; col: string; px: number }[], x: number, y: number, o: { align?: CanvasTextAlign; rot?: number; stroke?: number } = {}) {
  c.save(); c.translate(x, y); c.rotate(o.rot ?? -0.04); c.textAlign = o.align ?? 'left'; c.textBaseline = 'alphabetic';
  let yy = 0;
  for (const l of lines) { c.font = FONT(l.px); ls(c, l.px * 0.01); yy += l.px * 0.92;
    c.lineJoin = 'round'; c.lineWidth = o.stroke ?? l.px * 0.16; c.strokeStyle = '#000'; c.strokeText(l.s, 0, yy);
    c.fillStyle = '#000'; c.fillText(l.s, l.px * 0.04, yy + l.px * 0.05); c.fillStyle = l.col; c.fillText(l.s, 0, yy); }
  c.restore();
}
function vignette(c: CanvasRenderingContext2D, k = 0.75) { const g = c.createRadialGradient(960, 540, 300, 960, 540, 1250); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`); c.fillStyle = g; c.fillRect(0, 0, 1920, 1080); }
function cracks(c: CanvasRenderingContext2D, x: number, y: number, n: number, len: number, col: string, seed: number) {
  for (let i = 0; i < n; i++) { let a = (i / n) * 6.283 + rnd(seed, i), px = x, py = y; const pts: Pt[] = [[px, py]];
    for (let k = 0; k < 12; k++) { a += (rnd(seed, i, k) - 0.5) * 0.8; const st = len / 12 * (0.6 + rnd(i, k)); px += Math.cos(a) * st; py += Math.sin(a) * st * 0.8; pts.push([px, py]); }
    stroke(c, pts, { w: 14, col: '#03121a', jit: 1, chalk: 0, alpha: 0.85, seed: seed + i }); stroke(c, pts, { w: 7, col, jit: 1, chalk: 0.1, glow: 2, seed: seed + i }); }
}

export default defineScene({
  id: 'thumbs',
  async setup(ctx: SceneContext) {
    const img: Record<string, Img> = {}, cut: Record<string, Img> = {};
    for (const [key, [path, t, wantCut]] of Object.entries(SHOTS)) {
      const src = await FootageSource.load(`footage/${path}`, 2); await src.prefetch(t, t, { matte: wantCut && src.hasMatte });
      img[key] = toCanvas(src.frame(t).image as CanvasImageSource, 1920, 1080, true);
      if (wantCut && src.hasMatte) cut[key] = cutout(img[key]!, src.matte(t).image as CanvasImageSource);
    }
    ST.set(ctx, { img, cut });
  },
  render(ctx: SceneContext, f: Frame, out) {
    const st = ST.get(ctx)!; const c = ctx.layer2d.ctx; c.clearRect(0, 0, 1920, 1080); c.fillStyle = '#000'; c.fillRect(0, 0, 1920, 1080);
    const v = Math.floor(f.lt);
    const I = st.img, K = st.cut;
    if (v === 0) { // A: "AI MADE THIS?" — Jinx's glowing eyes, cyan cracks, the question
      crop(c, I.cry!, 0.12, 0.14, 0.76, 0.72, 520, -40, 1560, 1160); vignette(c, 0.85);
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, 0, 760, 1080);
      cracks(c, 1780, 120, 7, 560, CYAN, 3); cracks(c, 860, 980, 5, 420, CYAN, 9);
      bigText(c, [{ s: 'AI', col: '#ffd84a', px: 330 }, { s: 'MADE', col: '#fff', px: 210 }, { s: 'THIS?', col: '#fff', px: 210 }], 80, 60, { rot: -0.05 });
      c.save(); c.translate(120, 930); c.rotate(-0.05); c.fillStyle = '#ff2b4e'; c.fillRect(0, 0, 470, 86); c.font = FONT(56); ls(c, 3); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText('NO EDITOR', 26, 46); c.restore();
    } else if (v === 1) { // B: v1 → v7 — the same AI's first and seventh try, Miles leaping across the divide
      c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(980, 0); c.lineTo(760, 1080); c.lineTo(0, 1080); c.closePath(); c.clip(); c.filter = 'grayscale(0.85) brightness(0.6) blur(2px)'; crop(c, I.sv1!, 0.15, 0.15, 0.7, 0.7, -200, 0, 1400, 1080); c.restore();
      c.save(); c.beginPath(); c.moveTo(980, 0); c.lineTo(1920, 0); c.lineTo(1920, 1080); c.lineTo(760, 1080); c.closePath(); c.clip(); c.filter = 'saturate(1.4) contrast(1.15)'; crop(c, I.sv7!, 0.12, 0.12, 0.76, 0.76, 640, 0, 1400, 1080); c.restore();
      c.strokeStyle = '#fff'; c.lineWidth = 16; c.beginPath(); c.moveTo(980, 0); c.lineTo(760, 1080); c.stroke();
      if (K.miles) rimmed(c, K.miles, '#ff2b4e', 0.17, 0.12, 0.3, 0.6, 480, 0, 1000, 1125, 9);
      bigText(c, [{ s: 'v1', col: '#bbbbbb', px: 260 }], 70, 40, { rot: -0.06 });
      bigText(c, [{ s: 'v7', col: '#ffd84a', px: 300 }], 1880, 40, { rot: -0.06, align: 'right' });
      c.save(); c.translate(100, 880); c.rotate(-0.05); c.font = FONT(78); ls(c, 2); c.lineWidth = 14; c.strokeStyle = '#000'; c.strokeText('SAME AI.', 0, 0); c.fillStyle = '#fff'; c.fillText('SAME AI.', 0, 0); c.restore();
    } else if (v === 2) { // C: "IT CAN'T HEAR MUSIC" — Jinx stare, glowing waveform with hit markers
      crop(c, I.stare!, 0.12, 0.14, 0.7, 0.72, 600, -60, 1500, 1180); vignette(c, 0.8);
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(0, 0, 820, 1080);
      c.save(); c.globalCompositeOperation = 'lighter'; for (let x = 40; x < 1880; x += 7) { const a = (Math.abs(Math.sin(x * 0.013) * Math.sin(x * 0.051)) * 0.9 + 0.1) * 150 * (0.5 + 0.5 * Math.sin(x * 0.004)); c.fillStyle = 'rgba(79,227,255,0.55)'; c.fillRect(x, 860 - a, 4, a * 2); } c.restore();
      [300, 620, 980, 1340, 1660].forEach((x) => { c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(x, 650, 14, 0, 7); c.fill(); c.fillStyle = '#ff4fb8'; c.fillRect(x - 3, 660, 6, 400); });
      bigText(c, [{ s: "IT CAN'T", col: '#fff', px: 170 }, { s: 'HEAR', col: '#ffd84a', px: 250 }, { s: 'MUSIC', col: '#fff', px: 170 }], 70, 40, { rot: -0.05 });
    } else if (v === 3) { // D: "JUST CODE." — a code window, Jinx bursting out of it
      c.fillStyle = '#0d0e14'; c.fillRect(0, 0, 1920, 1080);
      c.save(); c.translate(980, 560); c.rotate(-0.08); c.fillStyle = '#12131a'; c.fillRect(-760, -400, 1520, 800); c.fillStyle = '#1b1d27'; c.fillRect(-760, -400, 1520, 70);
      ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(-715 + i * 34, -365, 11, 0, 7); c.fill(); });
      c.font = '30px Consolas, monospace'; const code = ["sh({ t0: DROP, a: V('b_jinx_gun', DROP, G(5, 3)),", "  zoom: 1.5, slam: 0.2, fx: () => ({ flash: 1 }) });", "const ribbons = curves.map((cv) =>", "  new THREE.Mesh(new THREE.TubeGeometry(cv, 90, 0.022), mat));", "doodle(c, 'monkey', 1560, 250, 110, { col: PINK });", "explosion(c, 960, 560, 420, lt, { sparks: CYAN });"];
      code.forEach((l, i) => { c.fillStyle = i % 2 ? '#6fd3ff' : '#ff7ab6'; c.fillText(l, -700, -270 + i * 62); }); c.restore();
      if (K.miles) rimmed(c, K.miles, PINK, 0.17, 0.12, 0.3, 0.6, 880, -40, 1000, 1125, 10);
      bigText(c, [{ s: 'JUST', col: '#fff', px: 200 }, { s: 'CODE.', col: '#4fe3ff', px: 250 }], 60, 520, { rot: -0.06 });
    } else { // E: "AI vs ARCANE" — chalk & graffiti, Jinx screaming
      crop(c, I.scream!, 0.12, 0.14, 0.76, 0.72, 560, -40, 1520, 1160); vignette(c, 0.85); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, 0, 820, 1080);
      doodle(c, 'monkey', 1700, 160, 120, { w: 12, col: PINK, glow: 1.2, seed: 2 }); doodle(c, 'x', 1500, 900, 110, { w: 16, col: BLUE, glow: 1, seed: 5 }); doodle(c, 'star', 660, 150, 80, { w: 10, col: CYAN, glow: 1, seed: 3 });
      bigText(c, [{ s: 'AI', col: '#ffd84a', px: 300 }], 70, 40);
      scrawl(c, 'vs', 420, 470, 170, { col: '#fff', outline: '#000', glow: 0.6, rot: -0.12 });
      scrawl(c, 'ARCANE', 470, 760, 200, { col: PINK, outline: '#14030c', glow: 1.3, rot: -0.08 });
    }
    ctx.flush(out, true);
    return { toneMap: 'legacy', exposure: 1.0, bloom: 0.15, bloomThreshold: 0.9, halation: 0, grain: 0.01, vignette: 0, ca: 0 };
  },
});
