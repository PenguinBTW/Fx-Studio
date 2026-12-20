// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// New mediums, round 9 (params.style), full-frame on the theatre canvas:
//   bauhaus : geometric poster in motion: red circle = YOU, blue square = THE BODY, yellow triangle = the lock
//   cctv    : night-vision security footage of your own kitchen; the timestamp runs; the response is late
//   water   : watercolour storybook page: washes bloom with wet edges, ink line over the top
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { tau, seg, easeOut, handheld, aim, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre, drawFigure, CW, CH, GROUND, type Theatre } from '../child_lock_wild/w5_shadowplay';

const DESIGN: Record<string, number> = { bauhaus: 7, cctv: 8, water: 7 };
const ST = new WeakMap<SceneContext, Theatre>();
const STAND = { lean: 0, aU: 0.15, aF: -0.2, bU: -0.1, bF: -0.2, walk: 0, head: 0 };
const H = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };

function bauhaus(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#ece4d2'; c.fillRect(0, 0, CW, CH);
  // the body: a big blue square that rotates on its own rhythm
  c.save(); c.translate(760, 380); c.rotate(Math.sin(t * 0.9) * 0.15 + t * 0.1); c.fillStyle = '#1f4aa8'; c.fillRect(-190, -190, 380, 380); c.restore();
  // the lock: a yellow triangle wedged between you and it
  const wedge = easeOut(t, 1.5, 2.4, 3);
  c.save(); c.translate(560, 380 + (1 - wedge) * -500); c.fillStyle = '#f2c02a'; c.beginPath(); c.moveTo(0, -120); c.lineTo(70, 120); c.lineTo(-70, 120); c.closePath(); c.fill(); c.restore();
  // you: the red circle, pushing, bouncing back
  const push = Math.max(0, Math.sin((t - 2.6) * 3)) * seg(t, 2.6, 3.0);
  c.fillStyle = '#d2352a'; c.beginPath(); c.arc(360 + 80 * push, 380, 110, 0, 7); c.fill();
  c.fillStyle = '#111'; c.fillRect(80, 620, 1120, 10);
  c.font = fontCss('Archivo-1125-900', 54); c.textAlign = 'left'; c.fillText('YOU', 300, 700);
  c.textAlign = 'right'; c.fillText('YOUR BODY', 1180, 700);
  // one narrow door: a thin slot in the triangle that opens at the end
  const slot = seg(t, 5.0, 6.0);
  if (slot > 0) { c.fillStyle = '#ece4d2'; c.fillRect(556, 300, 8, 160 * slot); }
}

function cctv(c: CanvasRenderingContext2D, t: number) {
  const fr = Math.floor(t * 12);
  c.fillStyle = '#071108'; c.fillRect(0, 0, CW, CH);
  const g = c.createRadialGradient(640, 380, 50, 640, 380, 700); g.addColorStop(0, 'rgba(140,255,150,0.35)'); g.addColorStop(1, 'rgba(10,40,12,0.0)'); c.fillStyle = g; c.fillRect(0, 0, CW, CH);
  c.fillStyle = 'rgba(180,255,190,0.55)';
  c.fillRect(200, GROUND - 120, 520, 12); c.fillRect(218, GROUND - 110, 10, 110); c.fillRect(692, GROUND - 110, 10, 110);
  c.fillRect(880, 140, 220, GROUND - 140);
  const lift = seg(t, 0.4, 1.4) * (1 - seg(t, 1.9, 2.2)), freeze = seg(t, 2.4, 2.8);
  c.fillStyle = 'rgba(200,255,205,0.8)';
  drawFigure(c, 620, t, { ...STAND, aU: -(0.4 + 1.9 * lift) - 0.8 * freeze, aF: -0.6 * lift - 0.9 * freeze, head: 0.2 * freeze - 0.3 * lift, lean: 0.03 * Math.sin(t * 9) * freeze });
  // timestamp: the clock jumps forward between cuts; the body's response is logged much later
  const base = 2 * 3600 + 14 * 60 + 7;
  const jumped = t < 4.5 ? base + Math.floor(t) : base + 4 * 3600 + 12 * 60 + Math.floor(t - 4.5);
  const hh = Math.floor(jumped / 3600), mm = Math.floor((jumped % 3600) / 60), ss = jumped % 60;
  const ts = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  c.fillStyle = '#d8ffdc'; c.font = fontCss('Plex-600', 28); c.textAlign = 'left';
  c.fillText('CAM 03  KITCHEN', 50, 60); c.fillText(ts, 1060, 60);
  if (Math.floor(t * 2) % 2 === 0) { c.fillStyle = '#ff4a3a'; c.beginPath(); c.arc(1040, 50, 9, 0, 7); c.fill(); }
  if (t > 4.5) { c.fillStyle = '#d8ffdc'; c.fillText('+4 HRS  ·  FIRST SYMPTOMS', 50, 680); }
  for (let y = 0; y < CH; y += 3) { c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(0, y, CW, 1); }
  for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(200,255,200,${H(fr * 7 + i) * 0.25})`; c.fillRect(H(i * 3 + fr) * CW, H(i * 5 + fr * 2) * CH, 2, 2); }
  if (H(fr) > 0.85) { c.fillStyle = 'rgba(200,255,200,0.12)'; c.fillRect(0, H(fr + 1) * CH, CW, 18); }
}

function water(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#f5efe1'; c.fillRect(0, 0, CW, CH);
  const wash = (x: number, y: number, r: number, col: string, k: number, seed: number) => {
    if (k <= 0) return;
    c.save(); c.globalAlpha = 0.35;
    for (let l = 0; l < 4; l++) {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; const rr = r * k * (0.85 + 0.25 * H(seed * 31 + i * 7 + l)); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.75; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.closePath(); c.fill();
    }
    c.globalAlpha = 0.5; c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    c.restore();
  };
  wash(380, 300, 320, '#e7a66b', seg(t, 0.2, 1.6), 1);
  wash(900, 280, 300, '#7fa9c9', seg(t, 0.6, 2.0), 2);
  wash(640, 600, 520, '#9fbf86', seg(t, 1.0, 2.4), 3);
  wash(330, 230, 120, '#e06a4a', seg(t, 3.4, 4.6), 4);
  c.fillStyle = '#2a2420'; c.strokeStyle = '#2a2420';
  c.fillRect(260, GROUND - 120, 230, 8); c.fillRect(278, GROUND - 112, 6, 112); c.fillRect(470, GROUND - 112, 6, 112);
  const realise = seg(t, 3.4, 4.2);
  drawFigure(c, 600, t, { ...STAND, aU: -0.5 - 1.6 * realise, aF: -0.9, bU: -1.6 * realise, bF: -0.8, head: 0.35 * realise });
  c.font = fontCss('CormorantItalic-600', 44); c.textAlign = 'center'; c.globalAlpha = seg(t, 4.6, 5.4);
  c.fillText('It knew. The rest of it did not.', 640, 690); c.globalAlpha = 1;
}

export default defineScene({
  id: 'new_mediums5',
  setup(ctx: SceneContext) {
    ST.set(ctx, buildTheatre(ctx));
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const style = (ctx.sceneCtx.params.style as string) ?? 'bauhaus';
    const t = tau(f, DESIGN[style] ?? 7);
    const st = ST.get(ctx)!;
    const c = st.c;
    c.save();
    c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    if (style === 'cctv') cctv(c, t);
    else if (style === 'water') water(c, t);
    else bauhaus(c, t);
    c.restore();
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 6;
    const hh = handheld(t, 0.003, 0.3);
    const p: V3 = [hh[0], 2.0 + hh[1], 2.95 - 0.12 * easeOut(t, 0, 8, 2)];
    aim(ctx, f, p, [0, 2.0, 0], 31);
    ctx.flush(out, true);
    return beatPost(ctx, f, { bloom: style === 'cctv' ? 0.35 : 0.03, bloomThreshold: 0.8, halation: 0.05, grain: style === 'cctv' ? 0.12 : 0.02, vignette: 0.2, ca: style === 'cctv' ? 0.6 : 0.1, toneMap: 'agx', exposure: 1.0 });
  },
});
