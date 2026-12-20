// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// New mediums, round 11 (params.style), full-frame on the theatre canvas:
//   sand    : sand animation on a lightbox: a finger scrapes the figure, then the padlocked door, out of sand
//   vector  : oscilloscope / vector CRT: a phosphor heartbeat trace that morphs into a padlock, then a question mark
//   weather : TV weather map of the body: "toxin front moving in", response "expected later tonight"
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { tau, seg, easeOut, handheld, aim, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre, drawFigure, CW, CH, GROUND, type Theatre } from '../child_lock_wild/w5_shadowplay';

const DESIGN: Record<string, number> = { sand: 8, vector: 8, weather: 8 };
const ST = new WeakMap<SceneContext, Theatre & { sandNoise?: HTMLCanvasElement }>();
const STAND = { lean: 0, aU: 0.15, aF: -0.2, bU: -0.1, bF: -0.2, walk: 0, head: 0 };
const H = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };

function sandTex(): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const c = cv.getContext('2d')!;
  const img = c.createImageData(CW, CH);
  for (let i = 0; i < CW * CH; i++) { const v = 40 + H(i * 0.37) * 50; img.data[i * 4] = v * 0.95; img.data[i * 4 + 1] = v * 0.78; img.data[i * 4 + 2] = v * 0.55; img.data[i * 4 + 3] = 255; }
  c.putImageData(img, 0, 0);
  return cv;
}

function sand(c: CanvasRenderingContext2D, t: number, noise: HTMLCanvasElement) {
  c.fillStyle = '#fff2d6'; c.fillRect(0, 0, CW, CH);
  // the sand layer, with shapes scraped away (light shows through) as the finger draws
  const layer = document.createElement('canvas'); layer.width = CW; layer.height = CH;
  const l = layer.getContext('2d')!;
  l.drawImage(noise, 0, 0);
  l.globalCompositeOperation = 'destination-out';
  l.filter = 'blur(6px)';
  l.fillStyle = '#000';
  // scraped figure (revealed progressively by a moving clip), then the door
  const k1 = seg(t, 0.3, 3.0), k2 = seg(t, 3.2, 5.6);
  l.save(); l.beginPath(); l.rect(0, CH * (1 - k1), CW, CH); l.clip();
  drawFigure(l, 520, t, { ...STAND, aU: -1.2 * seg(t, 5.8, 6.4), aF: -0.4 });
  l.restore();
  l.save(); l.beginPath(); l.rect(0, 0, CW * (0.6 + 0.4 * k2), CH); l.clip();
  if (k2 > 0) { l.fillRect(820, GROUND - 260, 140, 260); }
  l.restore();
  l.globalCompositeOperation = 'source-over'; l.filter = 'none';
  // the padlock is drawn in thick sand (added back)
  if (k2 > 0.8) { l.fillStyle = 'rgba(60,44,28,0.95)'; l.fillRect(800, GROUND - 160, 54, 46); l.lineWidth = 10; l.strokeStyle = 'rgba(60,44,28,0.95)'; l.beginPath(); l.arc(827, GROUND - 162, 18, Math.PI, 0); l.stroke(); }
  c.drawImage(layer, 0, 0);
  // the finger tip (a soft dark blob) moving along the stroke
  const fx = k2 > 0 && k2 < 1 ? 820 + 140 * k2 : 520 + Math.sin(t * 3) * 40, fy = k2 > 0 && k2 < 1 ? GROUND - 260 + 260 * k2 : CH * (1 - k1) + 20;
  if (t < 5.8) { c.save(); c.filter = 'blur(14px)'; c.fillStyle = 'rgba(30,20,12,0.55)'; c.beginPath(); c.ellipse(fx + 30, fy - 60, 40, 90, 0.4, 0, 7); c.fill(); c.restore(); }
}

function vector(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#020502'; c.fillRect(0, 0, CW, CH);
  c.strokeStyle = 'rgba(60,140,70,0.18)'; c.lineWidth = 1;
  for (let x = 0; x <= CW; x += 80) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, CH); c.stroke(); }
  for (let y = 0; y <= CH; y += 80) { c.beginPath(); c.moveTo(0, y); c.lineTo(CW, y); c.stroke(); }
  // three shapes sampled as N points; morph between them: ECG trace → padlock → question mark
  const N = 400;
  const ecg = (u: number): [number, number] => { const x = 140 + u * 1000; const ph = (u * 4) % 1; const y = 360 - (ph > 0.42 && ph < 0.48 ? 180 * Math.sin((ph - 0.42) / 0.06 * Math.PI) : 0) + (ph > 0.5 && ph < 0.56 ? 60 * Math.sin((ph - 0.5) / 0.06 * Math.PI) : 0); return [x, y]; };
  const lock = (u: number): [number, number] => { if (u < 0.4) { const a = Math.PI + (u / 0.4) * Math.PI; return [640 + Math.cos(a) * 110, 300 + Math.sin(a) * 110]; } const v = (u - 0.4) / 0.6; const per = 4 * 300; const d = v * per; if (d < 300) return [490 + d, 300]; if (d < 600) return [790, 300 + (d - 300) * (260 / 300)]; if (d < 900) return [790 - (d - 600), 560]; return [490, 560 - (d - 900) * (260 / 300)]; };
  const qm = (u: number): [number, number] => { if (u < 0.75) { const a = -Math.PI * 1.1 + (u / 0.75) * Math.PI * 1.6; const r = 120; const p: [number, number] = u < 0.55 ? [640 + Math.cos(a) * r, 260 + Math.sin(a) * r] : [640, 380 + (u - 0.55) / 0.2 * 90]; return p; } const a = ((u - 0.75) / 0.25) * Math.PI * 2; return [640 + Math.cos(a) * 16, 560 + Math.sin(a) * 16]; };
  const m1 = seg(t, 2.4, 3.4), m2 = seg(t, 5.0, 6.0);
  c.strokeStyle = '#7dff8a'; c.lineWidth = 4; c.shadowColor = '#7dff8a'; c.shadowBlur = 18;
  c.beginPath();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const scroll = m1 < 1 ? (u + t * 0.25) % 1 : u;
    const a = ecg(scroll), b = lock(u), q = qm(u);
    const x = a[0] + (b[0] - a[0]) * m1 + (q[0] - b[0]) * m2, y = a[1] + (b[1] - a[1]) * m1 + (q[1] - b[1]) * m2;
    if (i === 0 || (m1 < 0.05 && Math.abs(scroll - ((i - 1) / N + t * 0.25) % 1) > 0.5)) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke(); c.shadowBlur = 0;
  c.fillStyle = 'rgba(125,255,138,0.8)'; c.font = fontCss('Plex-500', 20); c.fillText('CH1  2 V/div   200 ms/div', 60, 690);
}

function weather(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#2a6fb0'; c.fillRect(0, 0, CW, CH);
  // a body-shaped landmass (the map)
  c.fillStyle = '#7cbf6a'; c.strokeStyle = '#f6f6f0'; c.lineWidth = 4;
  c.beginPath(); c.arc(520, 150, 70, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(400, 700); c.quadraticCurveTo(380, 250, 520, 230); c.quadraticCurveTo(660, 250, 640, 700); c.closePath(); c.fill(); c.stroke();
  // isobars
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2;
  for (let r = 60; r < 400; r += 60) { c.beginPath(); c.ellipse(520 + Math.sin(t * 0.3) * 10, 450, r, r * 0.7, 0.2, 0, 7); c.stroke(); }
  // the toxin front: a cold-front line with triangles, moving down the gut
  const y = 230 + 260 * seg(t, 0.5, 6.0);
  c.strokeStyle = '#2b62d9'; c.fillStyle = '#2b62d9'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(430, y); c.quadraticCurveTo(520, y + 30, 610, y); c.stroke();
  for (let i = 0; i < 5; i++) { const x = 445 + i * 38; c.beginPath(); c.moveTo(x, y + 6 + (i === 2 ? 8 : 0)); c.lineTo(x + 12, y + 26); c.lineTo(x + 24, y + 6); c.closePath(); c.fill(); }
  // presenter's panel (diegetic graphics of a weather broadcast)
  c.fillStyle = 'rgba(10,20,40,0.85)'; c.fillRect(780, 120, 440, 420);
  c.fillStyle = '#ffd34a'; c.font = fontCss('Archivo-1125-900', 34); c.textAlign = 'left'; c.fillText('TONIGHT: YOU', 810, 175);
  c.fillStyle = '#fff'; c.font = fontCss('Archivo-1000-700', 26);
  const rows = [['02:14', 'Toxin front moving in'], ['02:15', 'You: fully aware'], ['02:20', 'Body: clear skies'], ['LATER', 'Response expected'], ['', '"once it arrives"']];
  rows.forEach(([a, b], i) => { if (t > 1.0 + i * 0.7) { c.fillStyle = '#9cc8ff'; c.fillText(a!, 810, 235 + i * 56); c.fillStyle = '#fff'; c.fillText(b!, 910, 235 + i * 56); } });
  c.fillStyle = '#c0262a'; c.fillRect(0, 640, CW, 80); c.fillStyle = '#fff'; c.font = fontCss('Archivo-1125-900', 30);
  const ticker = 'WEATHER WARNING  ·  YOUR BODY WILL NOT ACT ON FORECASTS  ·  ONLY ON ARRIVALS  ·  ';
  const tw = c.measureText(ticker).width; const off = (t * 180) % tw;
  c.fillText(ticker + ticker, -off + 20, 690);
}

export default defineScene({
  id: 'new_mediums7',
  setup(ctx: SceneContext) {
    const th = buildTheatre(ctx) as Theatre & { sandNoise?: HTMLCanvasElement };
    th.sandNoise = sandTex();
    ST.set(ctx, th);
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const style = (ctx.sceneCtx.params.style as string) ?? 'sand';
    const t = tau(f, DESIGN[style] ?? 8);
    const st = ST.get(ctx)!;
    const c = st.c;
    c.save();
    c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    if (style === 'vector') vector(c, t);
    else if (style === 'weather') weather(c, t);
    else sand(c, t, st.sandNoise!);
    c.restore();
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 6;
    const hh = handheld(t, 0.003, 0.3);
    const p: V3 = [hh[0], 2.0 + hh[1], 2.95 - 0.12 * easeOut(t, 0, 8, 2)];
    aim(ctx, f, p, [0, 2.0, 0], 31);
    ctx.flush(out, true);
    return beatPost(ctx, f, { bloom: style === 'vector' ? 0.6 : 0.05, bloomThreshold: 0.7, halation: style === 'vector' ? 0.3 : 0.05, grain: 0.03, vignette: 0.25, ca: style === 'vector' ? 0.5 : 0.1, toneMap: 'agx', exposure: 1.0 });
  },
});
