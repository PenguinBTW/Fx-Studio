// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// New mediums, round 6 (params.style), full-frame on the theatre canvas:
//   glass   : stained-glass window: YOU in a leaded panel, the body's hand in the tracery; light sweeps through
//   xray    : x-ray negative: a ribcage and spine; the swallowed tablets show up white, the liver glows late
//   origami : folded-paper figure on a grid board; panels fold shut around it (locked in), one flap stays open
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { tau, seg, easeOut, handheld, aim, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre, drawFigure, giantHand, GROUND, CW, CH, type Theatre } from '../child_lock_wild/w5_shadowplay';

const DESIGN: Record<string, number> = { glass: 7, xray: 8, origami: 7 };
const ST = new WeakMap<SceneContext, Theatre>();
const STAND = { lean: 0, aU: 0.15, aF: -0.2, bU: -0.1, bF: -0.2, walk: 0, head: 0 };

function glass(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#0c0a08'; c.fillRect(0, 0, CW, CH);
  const sweep = (t / 7) * 1.6 - 0.3;
  const cols = ['#9b1d20', '#1f4fa0', '#d9a22b', '#2c7a4b', '#6a2c8a', '#c45a1c'];
  // arched window of quarries
  c.save();
  c.beginPath(); c.moveTo(380, 680); c.lineTo(380, 260); c.quadraticCurveTo(640, -40, 900, 260); c.lineTo(900, 680); c.closePath(); c.clip();
  for (let y = 0; y < 14; y++) for (let x = 0; x < 9; x++) {
    const px = 380 + x * 58 + (y % 2) * 29, py = 40 + y * 48;
    const lit = Math.max(0, 1 - Math.abs((px - 380) / 520 - sweep) * 2.2);
    c.globalAlpha = 0.55 + 0.45 * lit;
    c.fillStyle = cols[(x * 3 + y * 5) % cols.length]!;
    c.beginPath(); c.moveTo(px, py - 24); c.lineTo(px + 29, py); c.lineTo(px, py + 24); c.lineTo(px - 29, py); c.closePath(); c.fill();
  }
  c.globalAlpha = 1;
  c.restore();
  // lead cames and the figure / hand as solid lead silhouettes
  c.fillStyle = '#121010'; c.strokeStyle = '#121010'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(380, 680); c.lineTo(380, 260); c.quadraticCurveTo(640, -40, 900, 260); c.lineTo(900, 680); c.stroke();
  drawFigure(c, 640, t, { ...STAND, aU: -2.2, aF: -0.3, head: -0.4 });
  giantHand(c, 640, -150 + 20 * Math.sin(t), 0, 1.3);
}

function xray(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#05080c'; c.fillRect(0, 0, CW, CH);
  const glow = (a: number) => `rgba(170,205,235,${a})`;
  c.save(); c.filter = 'blur(2px)';
  c.fillStyle = glow(0.12); c.beginPath(); c.ellipse(640, 400, 300, 340, 0, 0, 7); c.fill();
  c.strokeStyle = glow(0.75); c.lineWidth = 16;
  for (let i = 0; i < 9; i++) { const y = 200 + i * 40; c.beginPath(); c.ellipse(640, y, 230 - i * 6, 46, 0, Math.PI * 0.08, Math.PI * 0.92); c.stroke(); }
  c.lineWidth = 22; c.beginPath(); c.moveTo(640, 120); c.lineTo(640, 690); c.stroke();
  c.restore();
  // swallowed tablets: bright, dense, sliding down
  const k = seg(t, 0.5, 4.5);
  for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(610 + (i % 3) * 18, 150 + k * 330 + i * 9, 9, 5, 0.4, 0, 7); c.fill(); }
  // the liver lights only later (ramp-up), not when you know
  const late = seg(t, 5.0, 7.5);
  c.save(); c.filter = 'blur(10px)'; c.fillStyle = `rgba(255,190,120,${0.55 * late})`; c.beginPath(); c.ellipse(560, 520, 150, 70, -0.2, 0, 7); c.fill(); c.restore();
  c.fillStyle = 'rgba(210,230,245,0.8)'; c.font = fontCss('Plex-500', 22); c.fillText('R', 120, 120);
}

function origami(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#e9e4da'; c.fillRect(0, 0, CW, CH);
  c.strokeStyle = 'rgba(80,70,60,0.15)'; c.lineWidth = 1;
  for (let x = 0; x < CW; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, CH); c.stroke(); }
  for (let y = 0; y < CH; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(CW, y); c.stroke(); }
  // folded crane-like figure (facets)
  const cx = 640, cy = 420;
  const facets: [number, number, number, number, number, number, string][] = [[0, -120, -50, 0, 0, 30, '#c9473c'], [0, -120, 50, 0, 0, 30, '#a8382f'], [-50, 0, 0, 30, -20, 120, '#d65a4c'], [50, 0, 0, 30, 20, 120, '#b5433a'], [0, -120, 0, -170, 20, -140, '#8f2e27']];
  for (const [ax, ay, bx, by, dx, dy, col] of facets) { c.fillStyle = col; c.beginPath(); c.moveTo(cx + ax, cy + ay); c.lineTo(cx + bx, cy + by); c.lineTo(cx + dx, cy + dy); c.closePath(); c.fill(); }
  // four paper panels fold in around it; the last stays a crack open
  const folds = [seg(t, 1.0, 2.0), seg(t, 1.8, 2.8), seg(t, 2.6, 3.6), 0.86 * seg(t, 3.4, 4.6)];
  const sides: [number, number, number, number][] = [[cx - 300, cy - 260, 300, 520], [cx, cy - 260, 300, 520], [cx - 300, cy - 260, 600, 260], [cx - 300, cy, 600, 260]];
  sides.forEach(([x, y, w, h], i) => {
    const f = folds[i]!;
    if (f <= 0) return;
    c.save();
    c.fillStyle = i % 2 ? '#d8d0c0' : '#cfc6b4';
    c.globalAlpha = 0.95;
    if (i === 0) c.fillRect(x - w * (1 - f), y, w * f, h);
    else if (i === 1) c.fillRect(x + w, y, -w * f, h);
    else if (i === 2) c.fillRect(x, y - h * (1 - f), w, h * f);
    else c.fillRect(x, y + h, w, -h * f);
    c.restore();
  });
  c.fillStyle = '#3a2f28'; c.font = fontCss('Cormorant-600', 40); c.textAlign = 'center';
  c.globalAlpha = seg(t, 5.0, 5.8); c.fillText('one flap left open', 640, 690); c.globalAlpha = 1;
}

export default defineScene({
  id: 'new_mediums2',
  setup(ctx: SceneContext) {
    ST.set(ctx, buildTheatre(ctx));
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const style = (ctx.sceneCtx.params.style as string) ?? 'glass';
    const t = tau(f, DESIGN[style] ?? 7);
    const st = ST.get(ctx)!;
    const c = st.c;
    c.save();
    c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.globalAlpha = 1;
    if (style === 'xray') xray(c, t);
    else if (style === 'origami') origami(c, t);
    else glass(c, t);
    c.restore();
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 6;
    const hh = handheld(t, 0.004, 0.3);
    const p: V3 = [hh[0], 2.0 + hh[1], 2.95 - 0.15 * easeOut(t, 0, 7, 2)];
    aim(ctx, f, p, [0, 2.0, 0], 31);
    ctx.flush(out, true);
    void GROUND;
    return beatPost(ctx, f, { bloom: style === 'glass' ? 0.45 : style === 'xray' ? 0.35 : 0.05, bloomThreshold: 0.7, halation: 0.15, grain: style === 'xray' ? 0.08 : 0.03, vignette: 0.25, ca: 0.2, toneMap: 'agx', exposure: 1.0 });
  },
});
