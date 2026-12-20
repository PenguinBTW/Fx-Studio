// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// New mediums, round 12 (params.style), full-frame on the theatre canvas:
//   safety : airline safety card: "In the event of poisoning": panels light up one by one; the last is a ✗
//   manual : flat-pack assembly manual: "Override your body": steps 1–3 fine, step 4 "NOT SUPPORTED"
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { tau, seg, easeOut, handheld, aim, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre, drawFigure, CW, CH, type Theatre } from '../child_lock_wild/w5_shadowplay';

const DESIGN: Record<string, number> = { safety: 9, manual: 9 };
const ST = new WeakMap<SceneContext, Theatre>();
const STAND = { lean: 0, aU: 0.15, aF: -0.2, bU: -0.1, bF: -0.2, walk: 0, head: 0 };

function mini(c: CanvasRenderingContext2D, x: number, y: number, s: number, pose: Partial<typeof STAND>, t: number) {
  c.save(); c.translate(x, y); c.scale(s, s); c.translate(-640, -585); drawFigure(c, 640, t, { ...STAND, ...pose }); c.restore();
}

function safety(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#f3efe4'; c.fillRect(0, 0, CW, CH);
  c.fillStyle = '#c8302a'; c.fillRect(0, 0, CW, 70);
  c.fillStyle = '#fff'; c.font = fontCss('Archivo-1125-900', 34); c.textAlign = 'left'; c.fillText('SAFETY INSTRUCTIONS  ·  YOUR BODY', 40, 47);
  const P: [number, number][] = [[40, 100], [350, 100], [660, 100], [970, 100]];
  const caps = ['1  You notice the danger', '2  You know what it is', '3  Tell your body', '4  Body acts on ARRIVAL'];
  P.forEach(([x, y], i) => {
    const k = seg(t, 0.5 + i * 1.6, 1.0 + i * 1.6);
    c.globalAlpha = 0.25 + 0.75 * k;
    c.fillStyle = '#ffffff'; c.fillRect(x, y, 270, 470); c.strokeStyle = '#1a1a1a'; c.lineWidth = 3; c.strokeRect(x, y, 270, 470);
    c.fillStyle = '#2a5d9a'; c.strokeStyle = '#2a5d9a';
    if (i === 0) { c.fillRect(x + 40, y + 300, 190, 8); mini(c, x + 120, y + 380, 0.55, { aU: -1.8, aF: -0.6, head: -0.2 }, t); c.font = fontCss('Archivo-1125-900', 80); c.fillStyle = '#e8a33a'; c.textAlign = 'center'; c.fillText('!', x + 210, y + 160); }
    if (i === 1) { mini(c, x + 135, y + 380, 0.55, { head: 0.3, aU: -2.2, aF: -1.2 }, t); c.fillStyle = '#1a1a1a'; c.font = fontCss('Archivo-1125-900', 40); c.textAlign = 'center'; c.fillText('?!', x + 200, y + 150); }
    if (i === 2) { mini(c, x + 100, y + 380, 0.55, { aU: -1.0, aF: -0.9 }, t); c.lineWidth = 3; for (let r = 0; r < 3; r++) { c.beginPath(); c.arc(x + 140, y + 200, 30 + r * 20, -0.7, 0.7); c.stroke(); } c.strokeStyle = '#c8302a'; c.lineWidth = 10; c.beginPath(); c.moveTo(x + 190, y + 150); c.lineTo(x + 250, y + 250); c.moveTo(x + 250, y + 150); c.lineTo(x + 190, y + 250); c.stroke(); }
    if (i === 3) { c.fillStyle = '#2a5d9a'; c.beginPath(); c.arc(x + 135, y + 240, 60, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = fontCss('Archivo-1125-900', 26); c.textAlign = 'center'; c.fillText('LATER', x + 135, y + 250); c.fillStyle = '#1a1a1a'; c.font = fontCss('Archivo-1000-700', 22); c.fillText('(not before)', x + 135, y + 360); }
    c.globalAlpha = 1;
    c.fillStyle = '#1a1a1a'; c.font = fontCss('Archivo-1000-700', 19); c.textAlign = 'left'; c.fillText(caps[i]!, x + 10, y + 450);
  });
  c.fillStyle = '#1a1a1a'; c.font = fontCss('Archivo-1000-500', 20); c.fillText('Your conscious mind cannot deploy internal defences. Please remain seated.', 40, 640);
}

function manual(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, CW, CH);
  c.fillStyle = '#111'; c.font = fontCss('Archivo-1125-900', 40); c.textAlign = 'left'; c.fillText('HUMAN · OVERRIDE KIT', 40, 70);
  c.font = fontCss('Archivo-1000-500', 22); c.fillText('Contents: 1 × conscious mind, 0 × keys', 40, 105);
  const steps = [[60, 150], [680, 150], [60, 420], [680, 420]];
  steps.forEach(([x, y], i) => {
    const k = seg(t, 0.4 + i * 1.8, 0.9 + i * 1.8);
    if (k <= 0) return;
    c.globalAlpha = k;
    c.strokeStyle = '#111'; c.lineWidth = 2; c.strokeRect(x!, y!, 540, 240);
    c.fillStyle = '#111'; c.font = fontCss('Archivo-1125-900', 56); c.fillText(String(i + 1), x! + 16, y! + 60);
    c.fillStyle = '#222';
    if (i === 0) { mini(c, x! + 270, y! + 220, 0.4, { aU: -0.9, aF: -0.6 }, t); c.lineWidth = 3; c.strokeRect(x! + 330, y! + 120, 60, 40); }
    if (i === 1) { mini(c, x! + 270, y! + 220, 0.4, { aU: -2.0, aF: -0.3, head: -0.3 }, t); c.font = fontCss('Archivo-1000-700', 22); c.fillText('locate: heart, liver, immune', x! + 100, y! + 60); }
    if (i === 2) { mini(c, x! + 200, y! + 220, 0.4, { aU: -1.3, aF: -0.2 }, t); c.beginPath(); c.arc(x! + 360, y! + 140, 40, 0, 7); c.stroke(); c.fillRect(x! + 355, y! + 100, 10, 30); }
    if (i === 3) { mini(c, x! + 200, y! + 220, 0.4, { head: 0.5, aU: 0.3, lean: 0.2 }, t); c.strokeStyle = '#d0281c'; c.lineWidth = 14; c.beginPath(); c.moveTo(x! + 340, y! + 60); c.lineTo(x! + 470, y! + 190); c.moveTo(x! + 470, y! + 60); c.lineTo(x! + 340, y! + 190); c.stroke(); c.fillStyle = '#d0281c'; c.font = fontCss('Archivo-1125-900', 28); c.fillText('NOT SUPPORTED', x! + 300, y! + 228); }
    c.globalAlpha = 1;
  });
  if (t > 7.6) { c.fillStyle = '#111'; c.font = fontCss('Archivo-1000-700', 22); c.fillText('Customer service: call poison control. (External interface only.)', 60, 690); }
}

export default defineScene({
  id: 'new_mediums8',
  setup(ctx: SceneContext) {
    ST.set(ctx, buildTheatre(ctx));
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const style = (ctx.sceneCtx.params.style as string) ?? 'safety';
    const t = tau(f, DESIGN[style] ?? 9);
    const st = ST.get(ctx)!;
    const c = st.c;
    c.save();
    c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    if (style === 'manual') manual(c, t); else safety(c, t);
    c.restore();
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 6;
    const hh = handheld(t, 0.003, 0.3);
    const p: V3 = [hh[0], 2.0 + hh[1], 2.95 - 0.1 * easeOut(t, 0, 9, 2)];
    aim(ctx, f, p, [0, 2.0, 0], 31);
    ctx.flush(out, true);
    return beatPost(ctx, f, { bloom: 0.02, halation: 0.02, grain: 0.015, vignette: 0.12, ca: 0.05, toneMap: 'agx', exposure: 1.0 });
  },
});
