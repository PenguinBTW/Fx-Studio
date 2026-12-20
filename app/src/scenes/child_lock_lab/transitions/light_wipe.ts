// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Light wipe (P6 -> P7): the light table's glow blooms over the frame (brightest pixels first) and
// resolves into the warm doorway light of the staircase. A luminance match, not a crossfade.
import type * as THREE from 'three';
import type { Frame, PostOverrides } from '../../../engine/scene';
import type { Transition, TransitionAPI, TransitionCtx } from '../../../engine/transition';
import { FSPass } from '../../../engine/gl';

const FRAG = /* glsl */ `
uniform sampler2D a; uniform sampler2D b; uniform float u;
float lum(vec3 c) { return dot(max(c, 0.0), vec3(0.2126, 0.7152, 0.0722)); }
void main() {
  vec3 A = texture(a, vUv).rgb, B = texture(b, vUv).rgb;
  float w = pow(sin(3.14159265 * u), 1.4);
  // bright regions saturate first (outgoing), dark regions of B emerge last (incoming)
  float la = smoothstep(0.0, 1.2, lum(A));
  float lb = smoothstep(0.0, 1.2, lum(B));
  float outK = clamp(w * (1.6 + la * 1.5), 0.0, 1.0) * step(u, 0.5) + step(0.5, u);
  float inK = smoothstep(0.5, 1.0, u + lb * 0.25);
  vec3 white = vec3(1.25, 1.12, 0.98) * (1.0 + 1.5 * w);
  vec3 col = mix(A, white, outK);
  col = mix(col, B * (1.0 + 1.2 * (1.0 - inK)), inK);
  fragColor = vec4(col, 1.0);
}`;

export default class LightWipe implements Transition {
  private pass: FSPass;
  constructor(private ctx: TransitionCtx) {
    this.pass = new FSPass(FRAG, { a: { value: null }, b: { value: null }, u: { value: 0 } });
  }
  render(_f: Frame, out: THREE.WebGLRenderTarget, a: THREE.Texture, b: THREE.Texture, api: TransitionAPI): PostOverrides | void {
    const r = this.ctx.renderer;
    this.pass.u.a!.value = a;
    this.pass.u.b!.value = b;
    this.pass.u.u!.value = api.u;
    this.pass.render(r, out, true);
    r.resetState();
  }
  dispose() {
    this.pass.dispose();
  }
}
