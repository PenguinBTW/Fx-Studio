// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Test bed for the Arcane hand-drawn FX (handdrawn.ts) over a real frame.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import { stroke, doodle, scrawl, explosion, contourOf, boilFrame, PINK, BLUE, PURPLE, CHALK, GOLD } from '../arcane/handdrawn';
const ST = new WeakMap<SceneContext, { src: FootageSource; mat: THREE.MeshBasicMaterial }>();
export default defineScene({
  id: 'arcane_fxtest',
  async setup(ctx) {
    const src = await FootageSource.load('footage/arcane/c_jinx_angry', 4);
    const mat = new THREE.MeshBasicMaterial({ map: src.tex }); const q = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false;
    const m2 = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'precision highp float; varying vec2 vUv; uniform sampler2D t; void main(){ vec2 q = (vUv - 0.5) / 1.34 + 0.5; gl_FragColor = vec4(texture2D(t, q).rgb, 1.0); }', uniforms: { t: { value: src.tex } }, depthTest: false });
    q.material = m2; ctx.scene3D.add(q); ST.set(ctx, { src, mat });
  },
  async prepare(ctx, a, b) { const st = ST.get(ctx); if (st) await st.src.prefetch(1.0 + a * 0.5, 1.0 + b * 0.5, { matte: true }); },
  render(ctx: SceneContext, f: Frame, out) {
    const st = ST.get(ctx)!; const t = f.lt; st.src.frame(1.0 + t * 0.5);
    const c = ctx.layer2d.ctx; c.clearRect(0, 0, 1920, 1080); const bf = boilFrame(t);
    const mt = st.src.matte(1.0 + t * 0.5).image as CanvasImageSource | undefined;
    if (mt) for (const line of contourOf(mt, 1920, 1080, (u, v) => [960 + (u - 0.5) * 1920 * 1.34, 540 + (v - 0.5) * 1080 * 1.34])) stroke(c, line, { w: 6, col: CHALK, boil: bf, jit: 4, chalk: 0.8, on: Math.min(1, t * 1.5), glow: 0.6, seed: 4 });
    doodle(c, 'monkey', 1550, 300, 120, { w: 7, col: PINK, boil: bf, on: t * 2, glow: 1, seed: 2 });
    doodle(c, 'star', 330, 250, 70, { w: 6, col: BLUE, boil: bf, on: t * 2 - 0.3, glow: 1, seed: 3 });
    doodle(c, 'x', 300, 760, 60, { w: 9, col: PINK, boil: bf, on: t * 3 - 0.5, seed: 5 });
    doodle(c, 'cloud', 1600, 800, 110, { w: 6, col: PURPLE, boil: bf, on: t * 2 - 0.6, glow: 0.8, seed: 6 });
    doodle(c, 'teeth', 960, 960, 220, { w: 7, col: BLUE, boil: bf, on: t * 2 - 0.8, seed: 7 });
    scrawl(c, 'GET JINXED', 960, 130, 110, { col: PINK, on: t * 1.2 - 0.2, boil: bf, outline: '#1a0613', glow: 1 });
    explosion(c, 600, 560, 220, t - 1.0, { seed: 9 });
    doodle(c, 'sparkle', 1300, 520, 60, { w: 5, col: GOLD, boil: bf, on: 1, glow: 1, seed: 8 });
    ctx.flush(out, true);
    return { toneMap: 'legacy', exposure: 1, bloom: 0.3, bloomThreshold: 0.8 };
  },
});
