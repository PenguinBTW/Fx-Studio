// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Viopls fade-to-black text card: black frame, bold white type, a slow push, fades in and out (params.text).
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { canvasTex, fontCss, aim, seg } from '../child_lock_lab/lib/kit';

const ST = new WeakMap<SceneContext, { mat: THREE.MeshBasicMaterial; plane: THREE.Mesh }>();

export default defineScene({
  id: 'card',
  setup(ctx: SceneContext) {
    const s = ctx.scene3D;
    s.background = new THREE.Color(0, 0, 0);
    const text = String(ctx.sceneCtx.params.text ?? '');
    const tex = canvasTex(2048, 1152, (c, w, h) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#f4f1ea'; c.textAlign = 'center'; c.textBaseline = 'middle';
      let px = 118; c.font = fontCss('Archivo-1125-900', px);
      const words = text.split(' ');
      const lines: string[] = [];
      let cur = '';
      for (const wd of words) { const tryL = cur ? cur + ' ' + wd : wd; if (c.measureText(tryL).width > w * 0.78 && cur) { lines.push(cur); cur = wd; } else cur = tryL; }
      if (cur) lines.push(cur);
      while (lines.some((l) => c.measureText(l).width > w * 0.84) && px > 40) { px -= 4; c.font = fontCss('Archivo-1125-900', px); }
      (c as any).letterSpacing = '2px';
      lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * px * 1.15));
    });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0 });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), mat);
    s.add(plane);
    ST.set(ctx, { mat, plane });
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const st = ST.get(ctx)!;
    const dur = f.end - f.start;
    st.mat.opacity = seg(f.lt, 0.15, 0.55) * (1 - seg(f.lt, dur - 0.4, dur - 0.05));
    st.plane.scale.setScalar(1 + 0.025 * (f.lt / Math.max(1, dur)));
    aim(ctx, f, [0, 0, 2.6], [0, 0, 0], 50);
    ctx.flush(out, true);
    return { bloom: 0.05, grain: 0.05, vignette: 0.3, ca: 0, toneMap: 'legacy', exposure: 1.0 };
  },
});
