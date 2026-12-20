// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// W2 "Ink" (fine-art slow-motion film): one drop of ink enters a backlit tank of clear water. It rolls
// into a vortex ring, the ring goes unstable and throws down lobes that become tendrils, and only when
// the ink physically reaches the floor membrane does it spread. Pure closed-form particles (f(t)) are
// accumulated as density and composited with Beer-Lambert absorption over the light table. 8 s.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { tau, seg, handheld } from '../child_lock_lab/lib/kit';
import { StylePass } from '../child_lock_lab/lib/style';

const DESIGN = 8.0;
const N = 140000;

const VERT = /* glsl */ `
precision highp float;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) { vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z) * 2.0 - 1.0; }
float snoise(vec3 p) { return vn(p) * 0.65 + vn(p * 2.1 + 7.0) * 0.35; }
attribute vec4 aR;
uniform float uTime, uPx;
varying float vA;
void main() {
  float t = uTime;
  float tau = max(0.0, t - 0.55);                  // ring forms when the drop lands
  float yc = 0.95 - 1.75 * (1.0 - exp(-tau / 3.2));  // ring descends, slowing
  float R = 0.07 + 0.42 * (1.0 - exp(-tau / 2.6));   // and expands
  float th = aR.x * 6.2831853;
  float stem = step(aR.w, 0.22);
  vec3 p;
  if (stem > 0.5) {
    // the wake: a thinning column from the entry point down to the ring
    float h = aR.y;
    float y = mix(1.25, yc + 0.04, h);
    float w = 0.015 + 0.05 * h * (1.0 - h) + 0.02 * aR.z;
    p = vec3(cos(th) * w, y, sin(th) * w);
    p += 0.06 * vec3(snoise(vec3(p.y * 3.0, t * 0.2, aR.z * 4.0)), 0.0, snoise(vec3(p.y * 3.0 + 9.0, t * 0.2, aR.z * 4.0)));
    vA = 0.5 * smoothstep(0.0, 0.4, tau + 0.3) * (1.0 - 0.6 * h);
  } else {
    // vortex ring: particles orbit the core while the ring travels; lobes grow and fall as tendrils
    float lobe = smoothstep(1.2, 4.0, tau) * pow(max(0.0, sin(th * 7.0 + 0.7)), 3.0);
    float drop = smoothstep(2.0, 7.5, tau) * pow(max(0.0, sin(th * 7.0 + 0.7)), 6.0);
    float phi = aR.y * 6.2831853 + 5.0 * tau / (1.0 + 0.4 * tau);
    float rc = (0.018 + 0.05 * sqrt(aR.z)) * (1.0 + 0.35 * tau);
    float Re = R * (1.0 + 0.22 * lobe);
    vec3 ring = vec3(cos(th) * Re, yc - drop * (0.6 + 0.7 * aR.z) - lobe * 0.08, sin(th) * Re);
    vec3 radial = vec3(cos(th), 0.0, sin(th));
    p = ring + radial * cos(phi) * rc + vec3(0.0, sin(phi) * rc, 0.0);
    // a stretched thread follows each falling lobe
    p.y += drop * aR.z * 0.5;
    p += 0.06 * (0.5 + tau * 0.16) * vec3(snoise(p * 3.1 + vec3(0.0, t * 0.15, 0.0)), snoise(p * 3.1 + vec3(5.0, t * 0.15, 2.0)), snoise(p * 3.1 + vec3(9.0, t * 0.15, 4.0)));
    vA = smoothstep(0.0, 0.25, tau) * (0.7 + 0.3 * aR.z);
  }
  // the floor membrane: ink that reaches it spreads out along it (only now does it touch anything)
  float floorY = -0.82;
  if (p.y < floorY) {
    float under = floorY - p.y;
    vec2 dir = normalize(p.xz + 1e-4);
    p.xz += dir * under * 0.8 + 0.08 * under * vec2(snoise(p * 4.0), snoise(p * 4.0 + 3.0));
    p.y = floorY + 0.004 + 0.01 * aR.z;
    vA *= 1.6;
  }
  // before the drop lands: a single falling bead
  if (t < 0.55) {
    float k = t / 0.55;
    p = vec3(0.0, mix(2.0, 1.0, k * k), 0.0) + 0.012 * (aR.xyz - 0.5);
    vA = 1.0;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(2.0, uPx * (0.016 + 0.014 * aR.z) / -mv.z);
}`;

const FRAG = /* glsl */ `
precision highp float;
varying float vA;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = 1.0 - smoothstep(0.2, 0.5, length(c));
  gl_FragColor = vec4(vec3(vA * d * d * 0.16), 1.0);
}`;

const LOOK = /* glsl */ `
void main() {
  vec2 px = 1.5 / uRes;
  float dens = texture(src, vUv).r * 0.4 + (texture(src, vUv + vec2(px.x, 0.0)).r + texture(src, vUv - vec2(px.x, 0.0)).r + texture(src, vUv + vec2(0.0, px.y)).r + texture(src, vUv - vec2(0.0, px.y)).r) * 0.15;
  // backlit opal glass: bright centre, soft falloff, a faint vertical tank seam and meniscus line
  vec2 c = vUv - vec2(0.5, 0.55);
  float back = 1.15 - 0.55 * dot(c * vec2(1.2, 1.6), c * vec2(1.2, 1.6));
  float seam = exp(-pow((vUv.x - 0.06) * 260.0, 2.0)) * 0.08 + exp(-pow((vUv.x - 0.94) * 260.0, 2.0)) * 0.08;
  float meniscus = exp(-pow((vUv.y - 0.93) * 300.0, 2.0)) * 0.12;
  vec3 light = vec3(1.0, 0.985, 0.96) * (back - seam + meniscus);
  // Beer-Lambert: indigo ink absorbs red most; thin veils go blue, thick cores go black
  vec3 absorb = vec3(1.35, 1.0, 0.55);
  vec3 col = light * exp(-dens * absorb * 2.4);
  // the floor membrane, a faint glass line
  fragColor = vec4(col, 1.0);
}`;

const ST = new WeakMap<SceneContext, { look: StylePass; mat: THREE.ShaderMaterial; floorLine: THREE.Mesh }>();

export default defineScene({
  id: 'w2_ink',
  setup(ctx: SceneContext) {
    const s = ctx.scene3D;
    const geo = new THREE.BufferGeometry();
    const aR = new Float32Array(N * 4);
    let seed = 1234567;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < N * 4; i++) aR[i] = rnd();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 4));
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { uTime: { value: 0 }, uPx: { value: 900 } },
      transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.name = 'ink';
    pts.userData.fx_entity = 'w2.ink';
    s.add(pts);
    const floorLine = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.004), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.02, 0.02) }));
    floorLine.position.set(0, -0.83, 0);
    floorLine.visible = false;
    ST.set(ctx, { look: new StylePass(LOOK), mat, floorLine });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    st.mat.uniforms.uTime!.value = t;
    st.mat.uniforms.uPx!.value = 900 * (ctx.renderer.getPixelRatio() || 1) * (out.height / 1080);
    // slow, reverent camera: a gentle descent with the ring and a slight orbit for parallax
    const k = seg(t, 0, DESIGN);
    const hh = handheld(t, 0.01, 0.3);
    const a = -0.25 + 0.5 * k;
    const ta = Math.max(0, t - 0.55);
    const y = 0.4 * (0.95 - 1.75 * (1 - Math.exp(-ta / 3.2))) + 0.6 * (0.75 - 0.9 * k);
    ctx.rig.position = [Math.sin(a) * 2.2 + hh[0], y + 0.15 + hh[1], Math.cos(a) * 2.2];
    ctx.rig.target = [0, y - 0.05, 0];
    ctx.rig.roll = 0;
    ctx.rig.setLensMm(45 - 8 * k);
    ctx.updateCamera(f.t, f.p);
    st.look.run(ctx, out, t, new THREE.Color(0, 0, 0));
    return { bloom: 0.05, bloomThreshold: 2.0, halation: 0.0, grain: 0.035, vignette: 0.25, ca: 0.2, toneMap: 'legacy', exposure: 1.0 };
  },
});
