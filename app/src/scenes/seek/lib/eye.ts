// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as THREE from 'three';

/** The one eye: yellowed, veined sclera, a dirty amber iris of crypts and fibres, a dark limbal ring and a goat-slit pupil,
 *  under a wet clearcoat (front = local +z). Built to survive a full-frame close-up. */
export function eyeMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEyeP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEyeP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vEyeP;
float eh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float en(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(eh(i), eh(i + vec2(1, 0)), f.x), mix(eh(i + vec2(0, 1)), eh(i + vec2(1, 1)), f.x), f.y); }
float ef(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * en(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }`).replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 n = normalize(vEyeP); float c = n.z;
  vec2 q = n.xy / max(1.0 - c * 0.35, 0.2);                    // roughly flat coords over the front
  float r = length(n.xy), a = atan(n.y, n.x);
  // sclera: yellowed, bloodshot toward the lids, veins as ridged noise that thicken outward
  vec3 col = mix(vec3(0.78, 0.72, 0.56), vec3(0.62, 0.5, 0.36), ef(q * 3.0));
  float v1 = 1.0 - abs(ef(q * 4.5 + 3.0) * 2.0 - 1.0), v2 = 1.0 - abs(ef(q * 9.0 + 11.0) * 2.0 - 1.0);
  float vein = (pow(v1, 14.0) + 0.6 * pow(v2, 18.0)) * smoothstep(0.25, 0.75, r);
  col = mix(col, vec3(0.5, 0.05, 0.03), clamp(vein * 1.4 + 0.35 * smoothstep(0.55, 0.95, r), 0.0, 0.9));
  // iris: radial fibres + crypts, a lighter collarette ring, dark limbus
  float ir = 0.42, ri = r / ir;
  float fib = ef(vec2(a * 9.0, ri * 2.0)) * 0.6 + ef(vec2(a * 31.0, ri * 6.0)) * 0.4;
  float crypt = smoothstep(0.55, 0.75, ef(vec2(a * 6.0, ri * 4.0) + 5.0));
  vec3 iris = mix(vec3(0.36, 0.22, 0.06), vec3(0.62, 0.44, 0.14), fib) * (1.0 - 0.45 * crypt);
  iris = mix(iris, vec3(0.7, 0.55, 0.22), 0.5 * smoothstep(0.42, 0.5, ri) * (1.0 - smoothstep(0.5, 0.6, ri)));
  iris *= mix(1.0, 0.25, smoothstep(0.78, 1.0, ri));
  float inIris = 1.0 - smoothstep(0.97, 1.02, ri);
  col = mix(col, iris, inIris * step(0.0, c));
  // goat pupil: a horizontal-ish slit gone vertical, ragged edge
  float px = abs(n.x) / (0.06 + 0.03 * (1.0 - smoothstep(0.0, 0.35, abs(n.y)))) + 0.15 * en(vec2(n.y * 40.0, 3.0));
  float pupil = (1.0 - smoothstep(0.85, 1.05, px)) * (1.0 - smoothstep(0.34, 0.4, abs(n.y))) * step(0.0, c);
  col = mix(col, vec3(0.008, 0.005, 0.004), pupil);
  diffuseColor.rgb = col;
}`);
  };
  m.customProgramCacheKey = () => 'seekereye2';
  return m;
}
