// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// W6 "Riso" (two-ink risograph zine): the thesis as a printed poster that moves. Monumental extruded
// words in a hard-lit void: "YOU KNOW." stands in fluoro pink; "IT WAITS." crashes down in front of it
// in blue. The 3D render encodes ink masks and light; the look pass prints it as two halftone screens
// at different angles, misregistered, overprinting on off-white stock. 8 s.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { kelvin, tau, seg, easeOut, impulse, handheld, tremor, aim, enableShadows, type3D, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { StylePass } from '../child_lock_lab/lib/style';

const DESIGN = 8.0;
const T_DROP = 3.0;

const LOOK = /* glsl */ `
vec3 inks(vec2 uv) {
  vec3 c = texture(src, uv).rgb;
  float L = c.b;
  float mA = clamp(c.r / max(L, 1e-3), 0.0, 1.0);
  float mB = clamp(c.g / max(L, 1e-3), 0.0, 1.0);
  float Ls = clamp(L, 0.0, 1.0);
  float a = mA * (0.35 + 0.65 * (1.0 - Ls));
  float b = mB * (0.35 + 0.65 * (1.0 - Ls)) + (1.0 - mB) * (1.0 - smoothstep(0.08, 0.7, Ls)) * 0.85;
  return vec3(a, b, Ls);
}
float screen(vec2 p, float ang, float cell, float amount) {
  vec2 q = rot2(ang) * p / cell;
  vec2 f = fract(q) - 0.5;
  float r = sqrt(clamp(amount, 0.0, 1.0)) * 0.62;
  float d = length(f);
  return 1.0 - smoothstep(r - 0.07, r + 0.07, d);
}
void main() {
  vec2 px = 1.0 / uRes;
  vec2 mis = vec2(sin(uTime * 0.7), cos(uTime * 0.5)) * px * 1.2;
  float a = inks(vUv + vec2(4.0, -2.5) * px + mis).r;
  float b = inks(vUv + vec2(-2.5, 3.5) * px - mis).g;
  vec2 p = gl_FragCoord.xy;
  float grainA = 0.85 + 0.3 * hash12(floor(p * 0.5) + 3.0);
  float grainB = 0.85 + 0.3 * hash12(floor(p * 0.5) + 11.0);
  float covA = screen(p, 0.26, 11.0, a * grainA);
  float covB = screen(p, 1.31, 11.0, b * grainB);
  // solid fills where the ink is heavy (riso floods dense areas)
  covA = max(covA, smoothstep(0.93, 0.99, a));
  covB = max(covB, smoothstep(0.93, 0.99, b));
  vec3 paper = toLinear(vec3(0.95, 0.93, 0.88)) * (0.97 + 0.03 * hash12(floor(p * 0.7)));
  vec3 pink = toLinear(vec3(1.0, 0.28, 0.6));
  vec3 blue = toLinear(vec3(0.0, 0.47, 0.75));
  vec3 col = paper * mix(vec3(1.0), pink, covA * 0.95) * mix(vec3(1.0), blue, covB * 0.92);
  fragColor = vec4(col, 1.0);
}`;

const ST = new WeakMap<SceneContext, { look: StylePass; know: THREE.Mesh; waits: THREE.Mesh }>();

export default defineScene({
  id: 'w6_riso',
  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.05;
    cam.far = 80;
    // ink masks ride in R (pink) and G (blue); B carries the light (shading + shadows)
    const inkMat = (a: number, b: number) => new THREE.MeshLambertMaterial({ color: new THREE.Color(a, b, 1) });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), inkMat(0, 0));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    s.add(floor);
    const know = new THREE.Mesh(type3D('YOU KNOW.', { family: 'Archivo-1125-900', height: 1.0, depth: 0.45, bevel: 0.02 }), inkMat(1, 0));
    know.position.set(-0.2, 0, -1.2);
    know.castShadow = know.receiveShadow = true;
    const waits = new THREE.Mesh(type3D('IT WAITS.', { family: 'Archivo-1125-900', height: 1.25, depth: 0.55, bevel: 0.02 }), inkMat(0, 1));
    waits.castShadow = waits.receiveShadow = true;
    s.add(know, waits);
    const sun = new THREE.DirectionalLight(kelvin(6000), 2.4);
    sun.position.set(-6, 9, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    const sc = sun.shadow.camera;
    sc.left = -10; sc.right = 10; sc.top = 10; sc.bottom = -10; sc.near = 1; sc.far = 40;
    sun.shadow.bias = -0.0004;
    s.add(sun);
    s.add(new THREE.AmbientLight(0xffffff, 0.22));
    s.background = new THREE.Color(0, 0, 0.9);
    ST.set(ctx, { look: new StylePass(LOOK), know, waits });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    // IT WAITS. falls from above, slams, bounces once, settles tilted
    const d = t - T_DROP;
    const g = 9.81 * 1.6;
    const y0 = 7.5;
    const tf = Math.sqrt((2 * y0) / g);
    let y = y0;
    if (d > 0) y = d < tf ? y0 - 0.5 * g * d * d : Math.abs(Math.sin((d - tf) * 9)) * Math.exp(-(d - tf) * 6) * 0.35;
    st.waits.position.set(0.25, Math.max(0, y), 0.9);
    st.waits.rotation.set(0, -0.05, d > tf ? -0.035 * (1 - Math.exp(-(d - tf) * 5)) : 0.12 * Math.max(0, 1 - Math.max(0, d) / tf));
    // YOU KNOW. leans back from the impact a hair
    const hit = d > tf ? impulse(t, T_DROP + tf, 7) : 0;
    st.know.rotation.x = -0.04 * hit;
    // camera: low worm's-eye push, kicked by the impact
    const k = seg(t, 0, DESIGN);
    const hh = handheld(t, 0.01, 0.3);
    const tr = tremor(t, 0.06 * hit);
    const p: V3 = [-2.0 + 1.4 * k + hh[0] + tr[0], 0.6 + 0.3 * k + hh[1] + tr[1], 9.2 - 1.6 * easeOut(t, 0, DESIGN, 1.6) + hh[2]];
    aim(ctx, f, p, [0.35, 0.8, 0], 25 + 4 * k);
    st.look.run(ctx, out, t, new THREE.Color(0, 0, 0.9));
    return beatPost(ctx, f, { bloom: 0, halation: 0, grain: 0.015, vignette: 0.05, ca: 0, toneMap: 'legacy', exposure: 1.0, zoom: 1 + 0.01 * hit });
  },
});
