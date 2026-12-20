// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// StylePass: render the scene's 3D world into an internal HDR target (with depth), then run a bespoke
// fullscreen "look" shader into `out` (engraving, riso, endoscope optics...). The frag gets `src`,
// `depth`, `uTime`, `uRes` plus any extra uniforms; GLSL_COMMON (hash, snoise, fbm, engrave...) is in scope.
import * as THREE from 'three';
import { FSPass, makeRT, W, H } from '../../../engine/gl';
import type { SceneContext } from '../../../engine/dsl';

export class StylePass {
  rt: THREE.WebGLRenderTarget;
  pass: FSPass;
  constructor(frag: string, uniforms: Record<string, THREE.IUniform> = {}) {
    this.rt = makeRT(W, H, { depthTexture: true });
    this.pass = new FSPass(
      `uniform sampler2D src; uniform sampler2D depth; uniform float uTime; uniform vec2 uRes;\n${frag}`,
      { src: { value: null }, depth: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(W, H) }, ...uniforms },
    );
  }
  get u() {
    return this.pass.u;
  }
  /** Render scene3D (+ optional extra scenes) into the internal target, then the look into `out`. */
  run(ctx: SceneContext, out: THREE.WebGLRenderTarget, t: number, clear: THREE.Color = new THREE.Color(0, 0, 0), extra?: (r: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget) => void) {
    const r = ctx.renderer;
    r.setRenderTarget(this.rt);
    r.setClearColor(clear, 1);
    r.clear(true, true, true);
    r.render(ctx.scene3D, ctx.threeCam);
    extra?.(r, this.rt);
    r.setClearColor(0x000000, 0);
    this.pass.u.src!.value = this.rt.texture;
    this.pass.u.depth!.value = this.rt.depthTexture;
    this.pass.u.uTime!.value = t;
    this.pass.render(r, out, true);
    r.resetState();
  }
}
