// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Thumbnail candidates (packaging, brief section 10: carry the emotion, one strong visual, minimal words).
// params.style:
//   inside  : a tiny YOU banging on the inside of a giant head silhouette (screaming in an empty room)
//   padlock : a human silhouette with a padlock where the heart is; tiny you peers through the keyhole
//   cap     : a child-resistant cap ("PUSH DOWN & TURN") seen from above, its ridges forming a head
//   glass   : you pressed against the inside of a glass shaped like your own body
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { aim, fontCss } from '../child_lock_lab/lib/kit';
import { buildTheatre, drawFigure, giantHand, CW, CH, type Theatre } from '../child_lock_wild/w5_shadowplay';

const ST = new WeakMap<SceneContext, Theatre>();
const STAND = { lean: 0, aU: 0.15, aF: -0.2, bU: -0.1, bF: -0.2, walk: 0, head: 0 };

function headPath(c: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  c.beginPath();
  c.moveTo(cx - 150 * s, cy + 260 * s);
  c.bezierCurveTo(cx - 170 * s, cy + 120 * s, cx - 260 * s, cy + 20 * s, cx - 240 * s, cy - 120 * s);
  c.bezierCurveTo(cx - 220 * s, cy - 300 * s, cx + 140 * s, cy - 330 * s, cx + 220 * s, cy - 160 * s);
  c.bezierCurveTo(cx + 260 * s, cy - 80 * s, cx + 250 * s, cy - 20 * s, cx + 290 * s, cy + 30 * s);
  c.lineTo(cx + 240 * s, cy + 60 * s); c.lineTo(cx + 250 * s, cy + 130 * s);
  c.bezierCurveTo(cx + 220 * s, cy + 200 * s, cx + 100 * s, cy + 170 * s, cx + 90 * s, cy + 260 * s);
  c.closePath();
}

function draw(style: string, c: CanvasRenderingContext2D) {
  if (style === 'inside') {
    const g = c.createRadialGradient(640, 360, 40, 640, 360, 800); g.addColorStop(0, '#ffd9a0'); g.addColorStop(1, '#5a2410'); c.fillStyle = g; c.fillRect(0, 0, CW, CH);
    c.fillStyle = '#140a05'; headPath(c, 640, 380, 1.35); c.fill();
    c.save(); headPath(c, 640, 380, 1.28); c.clip(); c.fillStyle = '#e9a25c'; c.globalAlpha = 0.25; c.fillRect(0, 0, CW, CH); c.restore();
    c.fillStyle = '#140a05';
    c.save(); c.translate(470, 520 - 585 + 60); c.scale(0.8, 0.8); drawFigure(c, 640, 0, { ...STAND, aU: -2.4, aF: -0.5, bU: -2.2, bF: -0.6, lean: -0.15, head: -0.4 }); c.restore();
    c.fillStyle = '#fff3dc'; c.font = fontCss('Archivo-1125-900', 76); c.textAlign = 'left'; c.fillText('LET ME IN', 70, 650);
  } else if (style === 'padlock') {
    c.fillStyle = '#e9e1cf'; c.fillRect(0, 0, CW, CH);
    c.fillStyle = '#1c1c1c'; c.beginPath(); c.arc(640, 170, 90, 0, 7); c.fill();
    c.beginPath(); c.moveTo(450, 720); c.quadraticCurveTo(440, 300, 640, 290); c.quadraticCurveTo(840, 300, 830, 720); c.closePath(); c.fill();
    c.strokeStyle = '#d2a640'; c.lineWidth = 26; c.beginPath(); c.arc(640, 420, 60, Math.PI, 0); c.stroke();
    c.fillStyle = '#d2a640'; c.fillRect(560, 420, 160, 140);
    c.fillStyle = '#1c1c1c'; c.beginPath(); c.arc(640, 475, 18, 0, 7); c.fill(); c.fillRect(632, 480, 16, 50);
    c.fillStyle = '#d23a2a'; c.font = fontCss('Archivo-1125-900', 58); c.textAlign = 'left'; c.fillText('NO ENTRY.', 860, 400);
    c.fillStyle = '#1c1c1c'; c.font = fontCss('Archivo-1000-700', 34); c.fillText('(even for you)', 875, 450);
  } else if (style === 'cap') {
    c.fillStyle = '#0d0d10'; c.fillRect(0, 0, CW, CH);
    c.fillStyle = '#f2f0ea'; c.beginPath(); c.arc(640, 360, 300, 0, 7); c.fill();
    c.strokeStyle = '#c9c5bb'; c.lineWidth = 6;
    for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2; c.beginPath(); c.moveTo(640 + Math.cos(a) * 280, 360 + Math.sin(a) * 280); c.lineTo(640 + Math.cos(a) * 300, 360 + Math.sin(a) * 300); c.stroke(); }
    c.fillStyle = '#1b1b1b'; c.font = fontCss('Archivo-1125-900', 34); c.textAlign = 'center'; c.fillText('PUSH DOWN & TURN', 640, 230);
    c.lineWidth = 14; c.strokeStyle = '#1b1b1b'; c.beginPath(); c.arc(640, 380, 120, Math.PI * 0.15, Math.PI * 1.6); c.stroke();
    c.beginPath(); c.moveTo(560, 270); c.lineTo(530, 305); c.lineTo(585, 305); c.closePath(); c.fillStyle = '#1b1b1b'; c.fill();
    c.font = fontCss('Archivo-1125-900', 54); c.fillText('YOU CAN\'T.', 640, 560);
  } else {
    c.fillStyle = '#0b1220'; c.fillRect(0, 0, CW, CH);
    c.strokeStyle = 'rgba(190,225,255,0.9)'; c.lineWidth = 8;
    c.beginPath(); c.arc(640, 150, 85, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(460, 720); c.quadraticCurveTo(450, 270, 640, 250); c.quadraticCurveTo(830, 270, 820, 720); c.stroke();
    c.fillStyle = 'rgba(190,225,255,0.08)'; c.fill();
    c.fillStyle = '#e8f2ff';
    c.save(); c.translate(0, 80); drawFigure(c, 640, 0, { ...STAND, aU: -2.5, aF: -0.2, bU: -2.5, bF: -0.2, head: -0.5 }); c.restore();
    giantHand(c, 1060, -60, 0.4, 2.0);
    c.font = fontCss('Archivo-1125-900', 64); c.textAlign = 'left'; c.fillText('IT CAN\'T HEAR YOU', 60, 100);
  }
}

export default defineScene({
  id: 'thumbs',
  setup(ctx: SceneContext) {
    ST.set(ctx, buildTheatre(ctx));
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const st = ST.get(ctx)!;
    const c = st.c;
    c.save();
    c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    draw((ctx.sceneCtx.params.style as string) ?? 'inside', c);
    c.restore();
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 6;
    aim(ctx, f, [0, 2.0, 2.95], [0, 2.0, 0], 31);
    ctx.flush(out, true);
    return { bloom: 0.05, halation: 0.05, grain: 0.015, vignette: 0.12, ca: 0, toneMap: 'agx', exposure: 1.0 };
  },
});
