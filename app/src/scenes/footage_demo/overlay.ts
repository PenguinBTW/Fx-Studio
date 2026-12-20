// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Footage overlay demo: graphics that render with a TRANSPARENT background so scripts/footage.ts can
// composite them over an edited video plate (docs/cli/footage-compositing.md).
// The three rules for an overlay scene:
//   1. no scene3D.background (leave it null) and clear `out` to alpha 0 yourself,
//   2. return `transparent: true` from render (post keeps alpha; grain/vignette are gated by it),
//   3. keep full-frame effects off (vignette 0, no fades to black): anything opaque hides the footage.
// params.kind: 'lowerThird' | 'callout' | 'title3d'; callout takes params.x/y (px, 1920x1080 space) + params.label.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { clearRT } from '../../engine/gl';
import { seg, easeOut, easeIn, aim, type3D, panelEnv, kelvin } from '../child_lock_lab/lib/kit';

const CREAM = '#f2ebdd', INK = '#151311', BRASS = '#c9a35a';
const ST = new WeakMap<SceneContext, { letters: THREE.Mesh[]; width: number }>();

function lowerThird(c: CanvasRenderingContext2D, t: number, d: number, title: string, kicker: string, sub: string) {
  const inK = easeOut(t, 0, 0.7, 3), out = easeIn(t, d - 0.6, d, 2.5);
  const x = 96, y = 820, w = 760 * inK * (1 - out), h = 150;
  if (w < 1) return;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 24; c.shadowOffsetY = 6;
  c.fillStyle = CREAM; c.fillRect(x, y, 760, h);
  c.shadowColor = 'transparent';
  c.fillStyle = BRASS; c.fillRect(x, y, 10, h);
  const tk = seg(t, 0.25, 0.9) * (1 - out);
  c.globalAlpha = tk;
  c.fillStyle = INK; c.font = '700 22px "Archivo-1125-700"'; (c as unknown as { letterSpacing: string }).letterSpacing = '6px';
  c.fillText(kicker, x + 44, y + 46 + 8 * (1 - tk));
  (c as unknown as { letterSpacing: string }).letterSpacing = '0px';
  c.font = '600 54px "Cormorant-600"'; c.fillText(title, x + 42, y + 100 + 10 * (1 - tk));
  c.font = '600 26px "CormorantItalic-600"'; c.fillStyle = '#5a4e40'; c.fillText(sub, x + 44, y + 134 + 10 * (1 - tk));
  c.fillStyle = BRASS; c.fillRect(x + 44, y + 62, 300 * seg(t, 0.4, 1.2), 2);
  c.restore();
}

function callout(c: CanvasRenderingContext2D, t: number, d: number, px: number, py: number, label: string) {
  const out = easeIn(t, d - 0.5, d, 2.5), a = 1 - out;
  const ring = easeOut(t, 0, 0.8, 3), line = seg(t, 0.6, 1.1), tag = easeOut(t, 1.0, 1.5, 3);
  c.save();
  c.globalAlpha = a;
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10;
  c.strokeStyle = CREAM; c.lineWidth = 4;
  c.beginPath(); c.arc(px, py, 70, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ring); c.stroke();
  const lx = px + 70 * Math.cos(-0.6), ly = py + 70 * Math.sin(-0.6), ex = px + 260, ey = py - 150;
  c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + (ex - lx) * line, ly + (ey - ly) * line); c.stroke();
  if (tag > 0.01) {
    c.font = '600 30px "Archivo-1125-500"';
    const tw = c.measureText(label).width + 44;
    c.fillStyle = CREAM; c.fillRect(ex, ey - 34, tw * tag, 60);
    c.shadowColor = 'transparent';
    c.save(); c.beginPath(); c.rect(ex, ey - 34, tw * tag, 60); c.clip();
    c.fillStyle = INK; c.fillText(label, ex + 22, ey + 6); c.restore();
    c.fillStyle = BRASS; c.fillRect(ex, ey + 26, tw * tag, 3);
  }
  c.restore();
}

export default defineScene({
  id: 'footage_overlay',
  setup(ctx: SceneContext) {
    const s = ctx.scene3D;
    s.background = null;
    const letters: THREE.Mesh[] = [];
    let width = 1;
    if (ctx.sceneCtx.params.kind === 'title3d') {
      s.environment = panelEnv(ctx.renderer, [{ pos: [-3, 3, 5], size: [4, 2], color: kelvin(3200), intensity: 6 }, { pos: [5, 1, 3], size: [1.5, 3], color: kelvin(6500), intensity: 3 }, { pos: [0, -2, 4], size: [6, 1], color: kelvin(4000), intensity: 2 }], new THREE.Color(0.12, 0.11, 0.1), new THREE.Color(0.05, 0.045, 0.04));
      const brass = new THREE.MeshPhysicalMaterial({ color: 0xd8b26a, metalness: 1, roughness: 0.22, clearcoat: 0.4 });
      const text = String(ctx.sceneCtx.params.text ?? 'PERMANENT CHILD LOCK');
      let x = 0;
      const glyphs = [...text].map((ch) => {
        if (ch === ' ') { x += 0.32; return null; }
        const g = type3D(ch, { family: 'Archivo-1125-900', height: 0.8, depth: 0.18, bevel: 0.015 }); g.computeBoundingBox();
        const bb = g.boundingBox!; g.translate(-bb.min.x, 0, -0.09);
        const m = new THREE.Mesh(g, brass); m.position.x = x; x += bb.max.x - bb.min.x + 0.06;
        return m;
      });
      glyphs.forEach((m) => { if (m) { m.position.x -= x / 2; s.add(m); letters.push(m); } });
      width = x;
      const key = new THREE.DirectionalLight(kelvin(3400), 2.5); key.position.set(-2, 3, 4); s.add(key);
    }
    ST.set(ctx, { letters, width });
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const r = ctx.renderer, p = ctx.sceneCtx.params;
    const t = f.lt, d = f.end - f.start;
    const prevA = r.getClearAlpha();
    clearRT(r, out, [0, 0, 0], 0);
    r.setClearAlpha(0);
    const kind = String(p.kind ?? 'lowerThird');
    if (kind === 'title3d') {
      const st = ST.get(ctx)!;
      const out2 = easeIn(t, d - 0.7, d, 2.5);
      st.letters.forEach((m, i) => {
        const k = easeOut(t, 0.05 + i * 0.045, 0.75 + i * 0.045, 3);
        m.position.y = -0.4 - 1.2 * (1 - k) - 1.4 * out2;
        m.rotation.x = -1.2 * (1 - k) + 0.9 * out2;
        m.scale.setScalar(Math.max(1e-3, k * (1 - out2)));
      });
      // frame the whole word: distance from its width (lens 50 on a 36 mm gate: tan(hfov/2) = 0.36)
      const dist = (st.width / 2) * 1.25 / 0.36;
      aim(ctx, f, [0.3 * Math.sin(t * 0.3), 0.1, dist * (1.0 - 0.03 * seg(t, 0, d))], [0, -0.1, 0], 50);
    } else {
      const c = ctx.layer2d.ctx;
      c.clearRect(0, 0, 1920, 1080);
      if (kind === 'lowerThird') lowerThird(c, t, d, String(p.title ?? 'The Museum of You'), String(p.kicker ?? 'VIOPLS'), String(p.sub ?? 'presentation test, after closing'));
      else callout(c, t, d, Number(p.x ?? 960), Number(p.y ?? 540), String(p.label ?? 'look here'));
    }
    ctx.flush(out, false);
    r.setClearAlpha(prevA);
    // 'legacy' tone mapping is identity below the shoulder, so flat 2D colours land exactly; the 3D title gets agx
    return { transparent: true, bloom: kind === 'title3d' ? 0.2 : 0, bloomThreshold: 0.95, halation: 0, grain: 0, vignette: 0, ca: 0, toneMap: kind === 'title3d' ? 'agx' : 'legacy', exposure: kind === 'title3d' ? 1.3 : 1.0 };
  },
});
