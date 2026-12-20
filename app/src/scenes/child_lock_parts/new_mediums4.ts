// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// New mediums, round 8 (params.style), full-frame on the theatre canvas:
//   board   : split-flap departures board: the body's responses, all "DELAYED: AWAITING ARRIVAL" (latency gag)
//   stitch  : cross-stitch sampler on aida cloth: "HOME SWEET HOME" becomes "YOUR BODY. NOT YOUR CALL."
//   pencil  : pencil-sketch flipbook on lined paper, boiling lines at 8 fps: the read-only window
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { tau, seg, easeOut, handheld, aim, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre, drawFigure, CW, CH, type Theatre } from '../child_lock_wild/w5_shadowplay';

const DESIGN: Record<string, number> = { board: 8, stitch: 7, pencil: 7 };
const ST = new WeakMap<SceneContext, Theatre>();
const STAND = { lean: 0, aU: 0.15, aF: -0.2, bU: -0.1, bF: -0.2, walk: 0, head: 0 };
const H = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };
const GLY = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-+.';

function board(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#121212'; c.fillRect(0, 0, CW, CH);
  c.fillStyle = '#f2c230'; c.font = fontCss('Archivo-1125-900', 34); c.textAlign = 'left'; c.fillText('BODY  ·  RESPONSES', 60, 70);
  const rows = [['02:14', 'KNOWLEDGE: TOXIN', 'ARRIVED'], ['02:14', 'LIVER: RAMP-UP', 'DELAYED'], ['02:14', 'NAUSEA', 'DELAYED'], ['02:14', 'IMMUNE ALERT', 'DELAYED'], ['02:14', 'HEART RATE +', 'ON TIME'], ['02:15', 'YOUR REQUEST', 'CANCELLED']];
  const cw = 30, chH = 48;
  rows.forEach((r, i) => {
    const line = (r[0]!.padEnd(6) + r[1]!.padEnd(19) + r[2]!).slice(0, 34);
    for (let j = 0; j < line.length; j++) {
      const x = 60 + j * (cw + 4), y = 110 + i * (chH + 22);
      const settle = 0.6 + i * 0.5 + j * 0.03;
      const flipping = t < settle;
      const ch = flipping ? GLY[Math.floor(H(j * 13 + i * 7 + Math.floor(t * 30)) * GLY.length)]! : line[j]!;
      c.fillStyle = '#1e1e1e'; c.fillRect(x, y, cw, chH);
      c.fillStyle = '#0c0c0c'; c.fillRect(x, y + chH / 2 - 1, cw, 2);
      const col = r[2] === 'DELAYED' && j >= 25 ? '#ff9a3c' : r[2] === 'CANCELLED' && j >= 25 ? '#ff5a4a' : '#f4f1e8';
      c.fillStyle = col; c.font = fontCss('Plex-600', 34); c.textAlign = 'center'; c.fillText(ch, x + cw / 2, y + 36);
    }
  });
  if (Math.floor(t * 1.5) % 2 === 0 && t > 4) { c.fillStyle = '#ff9a3c'; c.font = fontCss('Archivo-1000-700', 26); c.textAlign = 'left'; c.fillText('ALL RESPONSES AWAIT PHYSICAL ARRIVAL OF THE SUBSTANCE', 60, 660); }
}

function stitch(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#efe7d6'; c.fillRect(0, 0, CW, CH);
  const G = 12;
  c.fillStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < CW; x += G) c.fillRect(x, 0, 1, CH);
  for (let y = 0; y < CH; y += G) c.fillRect(0, y, CW, 1);
  // stitch a text phrase as cross stitches by rasterising it off-screen
  const phrase = t < 3.2 ? 'HOME SWEET HOME' : 'YOUR BODY.';
  const phrase2 = t < 3.2 ? '' : 'NOT YOUR CALL.';
  const off = document.createElement('canvas'); off.width = 106; off.height = 60;
  const o = off.getContext('2d')!;
  o.fillStyle = '#000'; o.font = 'bold 11px monospace'; o.textAlign = 'center';
  o.fillText(phrase, 53, 22); if (phrase2) o.fillText(phrase2, 53, 44);
  const img = o.getImageData(0, 0, 106, 60).data;
  const prog = t < 3.2 ? seg(t, 0.2, 2.6) : seg(t, 3.4, 6.2);
  let n = 0;
  const total = 106 * 60;
  for (let y = 0; y < 60; y++) for (let x = 0; x < 106; x++) {
    n++;
    if (img[(y * 106 + x) * 4 + 3]! < 120) continue;
    if (n / total > prog) continue;
    const px = 4 + x * G, py = 4 + y * G;
    c.strokeStyle = t < 3.2 ? '#2f6b4f' : '#a3262a'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(px + 2, py + 2); c.lineTo(px + G - 2, py + G - 2); c.moveTo(px + G - 2, py + 2); c.lineTo(px + 2, py + G - 2); c.stroke();
  }
  // unpicking: the old phrase's threads fall away between 3.0 and 3.4
  c.strokeStyle = '#7a5b3a'; c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(30, 30, CW - 60, CH - 60); c.setLineDash([]);
}

function pencil(c: CanvasRenderingContext2D, t: number) {
  const fr = Math.floor(t * 8);
  c.fillStyle = '#f7f4ec'; c.fillRect(0, 0, CW, CH);
  c.strokeStyle = 'rgba(80,120,200,0.25)'; c.lineWidth = 1.5;
  for (let y = 80; y < CH; y += 36) { c.beginPath(); c.moveTo(0, y); c.lineTo(CW, y); c.stroke(); }
  c.strokeStyle = 'rgba(210,80,80,0.35)'; c.beginPath(); c.moveTo(120, 0); c.lineTo(120, CH); c.stroke();
  const j = (k: number) => (H(fr * 17 + k) - 0.5) * 3;
  c.strokeStyle = 'rgba(40,40,45,0.85)'; c.lineWidth = 2.2; c.lineCap = 'round';
  // a window frame (you can look out, you can't climb out)
  for (let pass = 0; pass < 2; pass++) {
    c.beginPath(); c.rect(420 + j(1 + pass), 140 + j(2 + pass), 460 + j(3), 360 + j(4)); c.stroke();
    c.beginPath(); c.moveTo(650 + j(5 + pass), 140); c.lineTo(650 + j(6), 500); c.moveTo(420, 320 + j(7 + pass)); c.lineTo(880, 320 + j(8)); c.stroke();
  }
  // hatching inside the glass (the "outside" is the body's machinery, scribbled)
  c.lineWidth = 1;
  for (let i = 0; i < 40; i++) { const x = 430 + i * 11; c.beginPath(); c.moveTo(x + j(i + 20), 150); c.lineTo(x - 40 + j(i + 60), 490); c.globalAlpha = 0.25; c.stroke(); }
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(40,40,45,0.9)';
  c.save(); c.translate(j(90), 0); drawFigure(c, 640, t, { ...STAND, aU: -1.6, aF: -0.4, bU: -1.5, bF: -0.4, head: -0.2 }); c.restore();
  c.fillStyle = 'rgba(40,40,45,0.85)'; c.font = fontCss('CormorantItalic-600', 40); c.textAlign = 'left';
  if (t > 3.5) c.fillText('a passenger with a window...', 150 + j(99), 600);
  if (t > 5.0) c.fillText('...not a driver.', 680 + j(98), 650);
}

export default defineScene({
  id: 'new_mediums4',
  setup(ctx: SceneContext) {
    ST.set(ctx, buildTheatre(ctx));
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const style = (ctx.sceneCtx.params.style as string) ?? 'board';
    const t = tau(f, DESIGN[style] ?? 8);
    const st = ST.get(ctx)!;
    const c = st.c;
    c.save();
    c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    if (style === 'stitch') stitch(c, t);
    else if (style === 'pencil') pencil(c, t);
    else board(c, t);
    c.restore();
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 6;
    const hh = handheld(t, 0.003, 0.3);
    const p: V3 = [hh[0], 2.0 + hh[1], 2.95 - 0.12 * easeOut(t, 0, 8, 2)];
    aim(ctx, f, p, [0, 2.0, 0], 31);
    ctx.flush(out, true);
    return beatPost(ctx, f, { bloom: style === 'board' ? 0.25 : 0.03, bloomThreshold: 0.8, halation: 0.05, grain: 0.025, vignette: 0.2, ca: 0.1, toneMap: 'agx', exposure: 1.0 });
  },
});
