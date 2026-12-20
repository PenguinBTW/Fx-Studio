// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// New mediums, round 10 (params.style), full-frame on the theatre canvas:
//   ukiyoe     : woodblock print: a traveller on stone steps below a gate, one step missing; waves of cloud
//   manuscript : illuminated manuscript page: gold initial, marginalia of a man knocking at a locked door
//   flipdot    : flip-dot sign (bus destination board): YOU KNOW → IT WAITS → WHY?
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { tau, seg, easeOut, handheld, aim, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre, drawFigure, CW, CH, type Theatre } from '../child_lock_wild/w5_shadowplay';

const DESIGN: Record<string, number> = { ukiyoe: 7, manuscript: 7, flipdot: 8 };
const ST = new WeakMap<SceneContext, Theatre>();
const STAND = { lean: 0, aU: 0.15, aF: -0.2, bU: -0.1, bF: -0.2, walk: 0, head: 0 };

function ukiyoe(c: CanvasRenderingContext2D, t: number) {
  const sky = c.createLinearGradient(0, 0, 0, CH); sky.addColorStop(0, '#2b4f7a'); sky.addColorStop(0.5, '#e9d9b6'); sky.addColorStop(1, '#e2cfa6');
  c.fillStyle = sky; c.fillRect(0, 0, CW, CH);
  // stylised cloud bands drifting
  c.fillStyle = '#f3ead6'; c.strokeStyle = '#1b2433'; c.lineWidth = 4;
  for (let b = 0; b < 3; b++) { const y = 140 + b * 90, off = (t * 20 * (b + 1)) % 200; c.beginPath(); for (let x = -200 + off; x < CW + 200; x += 100) { c.arc(x, y, 50, Math.PI, 0); } c.lineTo(CW + 200, y + 30); c.lineTo(-200, y + 30); c.closePath(); c.fill(); c.stroke(); }
  // stone steps with one missing, a torii-like gate at the top
  c.fillStyle = '#8a8274';
  for (let i = 0; i < 7; i++) { if (i === 5) continue; c.fillRect(260 + i * 80, 600 - i * 50, 420 - i * 30, 50); c.strokeRect(260 + i * 80, 600 - i * 50, 420 - i * 30, 50); }
  c.fillStyle = '#b8322a'; c.fillRect(760, 160, 24, 200); c.fillRect(960, 160, 24, 200); c.fillRect(720, 150, 300, 26); c.fillRect(740, 200, 260, 16);
  c.strokeRect(720, 150, 300, 26);
  c.fillStyle = '#1b2433';
  const climb = seg(t, 0.5, 3.5);
  const step = Math.min(4, Math.floor(climb * 5));
  c.save(); c.translate(300 + step * 80, (600 - step * 50) - 585); drawFigure(c, 120, t, { ...STAND, walk: climb < 1 ? climb * 30 : 0, head: -0.4 * seg(t, 3.6, 4.4) }); c.restore();
  // cartouche
  c.fillStyle = '#f3ead6'; c.fillRect(1080, 40, 120, 300); c.strokeRect(1080, 40, 120, 300);
  c.fillStyle = '#1b2433'; c.font = fontCss('Cormorant-600', 30); c.textAlign = 'center';
  ['ONE', 'STEP', 'SHORT'].forEach((w, i) => c.fillText(w, 1140, 110 + i * 80));
}

function manuscript(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#ead9b0'; c.fillRect(0, 0, CW, CH);
  c.fillStyle = 'rgba(120,80,30,0.08)'; for (let i = 0; i < 60; i++) c.fillRect((i * 211) % CW, (i * 97) % CH, 90, 50);
  // gold initial Y with a red frame
  const gold = c.createLinearGradient(150, 120, 330, 330); gold.addColorStop(0, '#f6d77a'); gold.addColorStop(0.5, '#c8952c'); gold.addColorStop(1, '#f2d06a');
  c.fillStyle = '#7a1c1c'; c.fillRect(140, 110, 200, 220);
  c.fillStyle = gold; c.font = fontCss('Cormorant-600', 220); c.textAlign = 'center'; c.fillText('Y', 240, 300);
  c.fillStyle = '#2a1a10'; c.font = fontCss('CormorantItalic-600', 46); c.textAlign = 'left';
  const lines = ['our body hath a lock upon it,', 'and thou art not given the key.', 'Thou knowest the poison;', 'the flesh knoweth it not, until it come.'];
  lines.forEach((ln, i) => { const k = seg(t, 0.4 + i * 1.1, 1.3 + i * 1.1); if (k > 0) { c.save(); c.beginPath(); c.rect(360, 150 + i * 70, 840 * k, 70); c.clip(); c.fillText(ln, 365, 200 + i * 70); c.restore(); } });
  // marginalia: a small man knocking at a locked door, a hand from a cloud above
  c.save(); c.translate(0, 120); c.fillStyle = '#2a1a10';
  c.save(); c.translate(420, 300); c.scale(0.45, 0.45); drawFigure(c, 640, t, { ...STAND, aU: -1.4 + 0.3 * Math.max(0, Math.sin(t * 6)), aF: -0.5 }); c.restore();
  c.fillStyle = '#5a3418'; c.fillRect(780, 435, 70, 130); c.fillStyle = gold; c.fillRect(790, 490, 22, 20);
  c.fillStyle = '#4c6fa6'; c.beginPath(); c.arc(830, 380, 34, 0, 7); c.arc(870, 370, 30, 0, 7); c.fill();
  c.restore();
}

function flipdot(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#101010'; c.fillRect(0, 0, CW, CH);
  const cols = 84, rows = 21, R = 6.2, G = 14.4;
  const msgs = ['YOU KNOW', 'IT WAITS', 'WHY?'];
  const mi = Math.min(2, Math.floor(t / 2.6));
  const prev = Math.max(0, mi - 1);
  const flip = seg(t, mi * 2.6, mi * 2.6 + 0.7);
  const raster = (m: string) => { const o = document.createElement('canvas'); o.width = cols; o.height = rows; const x = o.getContext('2d')!; x.fillStyle = '#000'; x.font = 'bold 17px monospace'; x.textAlign = 'center'; x.fillText(m, cols / 2, 16); return x.getImageData(0, 0, cols, rows).data; };
  const A = raster(msgs[prev]!), B = raster(msgs[mi]!);
  const x0 = (CW - cols * G) / 2, y0 = (CH - rows * G) / 2;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const on = (x / cols < flip ? B : A)[(y * cols + x) * 4 + 3]! > 100;
    c.fillStyle = on ? '#f4d23a' : '#232323';
    c.beginPath(); c.arc(x0 + x * G + G / 2, y0 + y * G + G / 2, R, 0, 7); c.fill();
  }
}

export default defineScene({
  id: 'new_mediums6',
  setup(ctx: SceneContext) {
    ST.set(ctx, buildTheatre(ctx));
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const style = (ctx.sceneCtx.params.style as string) ?? 'ukiyoe';
    const t = tau(f, DESIGN[style] ?? 7);
    const st = ST.get(ctx)!;
    const c = st.c;
    c.save();
    c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    if (style === 'manuscript') manuscript(c, t);
    else if (style === 'flipdot') flipdot(c, t);
    else ukiyoe(c, t);
    c.restore();
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 6;
    const hh = handheld(t, 0.003, 0.3);
    const p: V3 = [hh[0], 2.0 + hh[1], 2.95 - 0.12 * easeOut(t, 0, 8, 2)];
    aim(ctx, f, p, [0, 2.0, 0], 31);
    ctx.flush(out, true);
    return beatPost(ctx, f, { bloom: style === 'flipdot' ? 0.3 : 0.03, bloomThreshold: 0.8, halation: 0.05, grain: 0.03, vignette: 0.25, ca: 0.1, toneMap: 'agx', exposure: 1.0 });
  },
});
