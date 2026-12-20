// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// New mediums, round 7 (params.style), full-frame on the theatre canvas:
//   comic : four-panel comic page that fills in panel by panel (halftone, inks, balloons): the whole hook
//   pixel : 8-bit game: P1 (you) has a controller; P2 (the body) runs itself; your inputs are ignored
//   noir  : film noir: the detective knows who did it; the precinct (the body) won't take the call
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { tau, seg, easeOut, handheld, aim, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre, drawFigure, CW, CH, type Theatre } from '../child_lock_wild/w5_shadowplay';

const DESIGN: Record<string, number> = { comic: 9, pixel: 8, noir: 8 };
const ST = new WeakMap<SceneContext, Theatre>();
const STAND = { lean: 0, aU: 0.15, aF: -0.2, bU: -0.1, bF: -0.2, walk: 0, head: 0 };

function halftone(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string, amt: number) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = col;
  for (let yy = y; yy < y + h; yy += 9) for (let xx = x + ((yy / 9) % 2) * 4.5; xx < x + w; xx += 9) { c.beginPath(); c.arc(xx, yy, 3.2 * amt, 0, 7); c.fill(); }
  c.restore();
}
function bubble(c: CanvasRenderingContext2D, x: number, y: number, text: string, px = 24) {
  c.font = fontCss('Archivo-1125-900', px);
  const w = c.measureText(text).width + 30;
  c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(x, y, w / 2, px * 1.1, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 1);
}

function comic(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#f4efe2'; c.fillRect(0, 0, CW, CH);
  const P: [number, number, number, number][] = [[30, 30, 600, 320], [650, 30, 600, 320], [30, 370, 600, 320], [650, 370, 600, 320]];
  P.forEach(([x, y, w, h], i) => {
    const k = seg(t, 0.3 + i * 2.0, 0.9 + i * 2.0);
    if (k <= 0) return;
    c.save(); c.globalAlpha = k;
    c.fillStyle = ['#f6d6a0', '#a8d1e6', '#f0a08c', '#c8c8c8'][i]!; c.fillRect(x, y, w, h);
    halftone(c, x, y, w, h, 'rgba(0,0,0,0.18)', 0.6 + 0.3 * i / 3);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x + w / 2 - 640, y + h - 30 - 585); c.fillStyle = '#111'; c.strokeStyle = '#111';
    if (i === 0) { c.fillRect(470, 465, 230, 12); drawFigure(c, 640, t, { ...STAND, aU: -1.9, aF: -0.7, head: -0.3 }); }
    if (i === 1) { c.font = fontCss('Archivo-1125-900', 120); c.textAlign = 'center'; c.fillText('!', 760, 420); drawFigure(c, 600, t, { ...STAND, aU: -2.2, aF: -1.2, bU: -1.8, bF: -1.2, head: 0.4 }); }
    if (i === 2) { drawFigure(c, 560, t, { ...STAND, lean: -0.1, aU: -0.8, aF: -1.0, head: -0.1 }); c.fillRect(820, 300, 150, 290); }
    if (i === 3) { drawFigure(c, 640, t, { ...STAND, lean: 0.3, head: 0.6, aU: 0.3 }); }
    c.restore();
    c.strokeStyle = '#111'; c.lineWidth = 6; c.strokeRect(x, y, w, h);
    const caps = ['2:14 A.M.', 'That taste...', 'Body? Hello?', 'It waited. Again.'];
    c.fillStyle = '#fff6c8'; c.fillRect(x + 10, y + 10, 220, 40); c.strokeRect(x + 10, y + 10, 220, 40);
    c.fillStyle = '#111'; c.font = fontCss('Archivo-1000-700', 22); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(caps[i]!, x + 22, y + 31);
    if (i === 1 && k > 0.9) bubble(c, x + 430, y + 90, 'WHAT WAS IN THAT?!');
    if (i === 2 && k > 0.9) bubble(c, x + 400, y + 90, 'DO SOMETHING!');
    if (i === 3 && k > 0.9) bubble(c, x + 420, y + 90, '...why can\'t I tell it?', 20);
    c.restore();
  });
}

function pixel(c: CanvasRenderingContext2D, t: number) {
  const S = 8;
  c.fillStyle = '#1b1b3a'; c.fillRect(0, 0, CW, CH);
  const px = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x / S) * S, Math.round(y / S) * S, Math.round(w / S) * S, Math.round(h / S) * S); };
  for (let x = 0; x < CW; x += 64) px(x, 560, 64, 160, (x / 64) % 2 ? '#3c7d3c' : '#357035');
  // P2: the body, running itself
  const run = (t * 220) % 1400 - 100;
  const bob = Math.floor(t * 8) % 2 ? 0 : 8;
  px(run, 440 - bob, 48, 64, '#e8b24a'); px(run + 8, 400 - bob, 32, 40, '#f2d6b0'); px(run + 24, 412 - bob, 8, 8, '#111');
  px(run + (bob ? 0 : 16), 504, 16, 56, '#2f4f8f'); px(run + (bob ? 32 : 16), 504, 16, 56, '#2f4f8f');
  // HUD-like text is part of the game screen itself
  c.fillStyle = '#fff'; c.font = fontCss('Plex-600', 26); c.textAlign = 'left';
  c.fillText('P1  YOU', 60, 70); c.fillText('P2  YOUR BODY  (CPU)', 820, 70);
  const press = ['A', 'B', 'UP', 'A', 'START'];
  press.forEach((b, i) => { const k = seg(t, 1 + i * 0.9, 1.3 + i * 0.9); if (k > 0) { c.globalAlpha = 1 - seg(t, 1.5 + i * 0.9, 2.2 + i * 0.9); c.fillStyle = '#ffd84a'; c.fillText('> ' + b, 60, 120 + i * 34); c.fillStyle = '#ff5a5a'; c.fillText('  input ignored', 180, 120 + i * 34); c.globalAlpha = 1; } });
  if (Math.floor(t * 2) % 2 === 0) { c.fillStyle = '#ff5a5a'; c.fillText('P1 CONTROLLER: READ-ONLY', 440, 300); }
  for (let y = 0; y < CH; y += 4) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(0, y, CW, 1); }
}

function noir(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#0d0d0d'; c.fillRect(0, 0, CW, CH);
  // venetian-blind light slats across the wall
  c.save(); c.translate(820, 0); c.rotate(0.35);
  for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(230,225,210,${0.55 + 0.05 * Math.sin(t + i)})`; c.fillRect(-200, 60 + i * 70, 900, 34); }
  c.restore();
  c.save(); c.translate(300, 0);
  c.fillStyle = '#050505';
  drawFigure(c, 520, t, { ...STAND, aU: -1.85, aF: -1.3, head: 0.1, lean: -0.05 });
  // a telephone receiver at the ear; the cord; a desk
  c.fillRect(300, 470, 560, 18); c.fillRect(320, 488, 14, 100); c.fillRect(826, 488, 14, 100);
  c.beginPath(); c.ellipse(560, 455, 40, 16, 0, 0, 7); c.fill();
  // smoke from the ashtray
  c.save(); c.globalAlpha = 0.4; c.strokeStyle = '#cfcfcf'; c.lineWidth = 3; c.beginPath();
  for (let i = 0; i <= 40; i++) { const y = 460 - i * 8; const x = 760 + Math.sin(i * 0.4 + t * 1.5) * 14 * (i / 40); i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke(); c.restore();
  c.restore();
  const lines = ['"I know what it was. I know how much."', '"I need you to act. Now."', '...the line just hummed.'];
  lines.forEach((ln, i) => { const k = seg(t, 0.8 + i * 2.0, 1.4 + i * 2.0); if (k > 0) { c.globalAlpha = k * (1 - seg(t, 7.0, 8.0)); c.fillStyle = '#e8e2d2'; c.font = fontCss('CormorantItalic-600', 40); c.textAlign = 'left'; c.fillText(ln, 90, 110 + i * 56); c.globalAlpha = 1; } });
  const v = c.createRadialGradient(560, 380, 150, 640, 360, 800); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.8)'); c.fillStyle = v; c.fillRect(0, 0, CW, CH);
}

export default defineScene({
  id: 'new_mediums3',
  setup(ctx: SceneContext) {
    ST.set(ctx, buildTheatre(ctx));
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const style = (ctx.sceneCtx.params.style as string) ?? 'comic';
    const t = tau(f, DESIGN[style] ?? 8);
    const st = ST.get(ctx)!;
    const c = st.c;
    c.save();
    c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    if (style === 'pixel') pixel(c, t);
    else if (style === 'noir') noir(c, t);
    else comic(c, t);
    c.restore();
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 6;
    const hh = handheld(t, 0.003, 0.3);
    const p: V3 = [hh[0], 2.0 + hh[1], 2.95 - 0.12 * easeOut(t, 0, 8, 2)];
    aim(ctx, f, p, [0, 2.0, 0], 31);
    ctx.flush(out, true);
    return beatPost(ctx, f, { bloom: style === 'pixel' ? 0.3 : 0.05, bloomThreshold: 0.8, halation: style === 'noir' ? 0.3 : 0.05, grain: style === 'noir' ? 0.1 : 0.02, vignette: 0.2, ca: 0.15, toneMap: 'agx', exposure: 1.0, grade: style === 'noir' ? { saturation: 0 } : undefined });
  },
});
