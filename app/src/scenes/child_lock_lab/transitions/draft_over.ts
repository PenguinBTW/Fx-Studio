// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Draft-over (P1 -> P3): the photoreal frame is edge-traced into cream plotter lines on navy film by a
// scanning front, then the live blueprint takes over. "Let's look at what's actually happening inside."
import type * as THREE from 'three';
import type { Frame, PostOverrides } from '../../../engine/scene';
import type { Transition, TransitionAPI, TransitionCtx } from '../../../engine/transition';
import { FSPass } from '../../../engine/gl';

const FRAG = /* glsl */ `
uniform sampler2D a; uniform sampler2D b; uniform float u;
float lum(vec3 c) { return log(1.0 + dot(max(c, 0.0), vec3(0.2126, 0.7152, 0.0722)) * 6.0); }
void main() {
  vec2 px = 1.0 / vec2(textureSize(a, 0));
  float s00 = lum(texture(a, vUv + px * vec2(-1.5, -1.5)).rgb), s10 = lum(texture(a, vUv + px * vec2(0.0, -1.5)).rgb), s20 = lum(texture(a, vUv + px * vec2(1.5, -1.5)).rgb);
  float s01 = lum(texture(a, vUv + px * vec2(-1.5, 0.0)).rgb),                                                        s21 = lum(texture(a, vUv + px * vec2(1.5, 0.0)).rgb);
  float s02 = lum(texture(a, vUv + px * vec2(-1.5, 1.5)).rgb), s12 = lum(texture(a, vUv + px * vec2(0.0, 1.5)).rgb), s22 = lum(texture(a, vUv + px * vec2(1.5, 1.5)).rgb);
  float gx = (s20 + 2.0 * s21 + s22) - (s00 + 2.0 * s01 + s02);
  float gy = (s02 + 2.0 * s12 + s22) - (s00 + 2.0 * s10 + s20);
  float e = smoothstep(0.12, 0.45, length(vec2(gx, gy)));
  vec3 navy = vec3(0.012, 0.035, 0.085);
  vec3 cream = vec3(0.8, 0.78, 0.72);
  // faint drafting grid so the traced frame already lives on film
  vec2 g = fract(vUv * vec2(48.0, 27.0));
  float grid = (step(g.x, 0.04) + step(g.y, 0.04)) * 0.06;
  vec3 draft = navy * (1.0 + grid * 4.0) + cream * e;
  vec3 A = texture(a, vUv).rgb, B = texture(b, vUv).rgb;
  // stage 1: a scanning front (left to right) converts A into its tracing
  float front = u / 0.55 * 1.25 - 0.12;
  float k1 = smoothstep(front + 0.06, front - 0.06, vUv.x);
  float scan = exp(-pow((vUv.x - front) * 40.0, 2.0)) * step(u, 0.55);
  vec3 col = mix(A, draft, k1) + vec3(1.0, 0.45, 0.15) * scan * 0.9;
  // stage 2: the tracing dissolves into the live blueprint
  float k2 = smoothstep(0.5, 1.0, u);
  col = mix(col, B, k2);
  fragColor = vec4(col, 1.0);
}`;

export default class DraftOver implements Transition {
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
