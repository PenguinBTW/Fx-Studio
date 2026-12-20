// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Whip smear (P5 -> P6): the camera whips right. The outgoing desk slides left inside a directional
// motion blur; the light table enters from the right inside the same blur; the cut hides at peak smear.
import type * as THREE from 'three';
import type { Frame, PostOverrides } from '../../../engine/scene';
import type { Transition, TransitionAPI, TransitionCtx } from '../../../engine/transition';
import { FSPass } from '../../../engine/gl';

const FRAG = /* glsl */ `
uniform sampler2D a; uniform sampler2D b; uniform float u;
void main() {
  float w = sin(3.14159265 * u);
  float blur = 0.22 * w * w;
  float sa = -0.35 * u * u;           // A accelerates out to the left
  float sb = 0.35 * (1.0 - u) * (1.0 - u); // B decelerates in from the right
  vec3 A = vec3(0.0), B = vec3(0.0);
  const int N = 28;
  for (int i = 0; i < N; i++) {
    float k = (float(i) / float(N - 1) - 0.5) * blur;
    A += texture(a, vUv - vec2(sa + k, 0.0)).rgb;
    B += texture(b, vUv - vec2(sb + k, 0.0)).rgb;
  }
  A /= float(N); B /= float(N);
  float m = smoothstep(0.42, 0.58, u);
  fragColor = vec4(mix(A, B, m), 1.0);
}`;

export default class WhipSmear implements Transition {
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
