// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
import * as THREE from 'three';

/** The one eye: yellowed, veined sclera, a dull hazel human iris of crypts and fibres, a dark limbal ring and a wide round pupil,
 *  under a wet clearcoat (front = local +z). Built to survive a full-frame close-up. */
export function eyeMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 });
  m.userData.pupil = { value: 1 };   // pupil radius scale: pinned small in the light, blown wide when it comes at you
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPupil = m.userData.pupil;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEyeP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEyeP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uPupil;
varying vec3 vEyeP;
float eh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float en(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(eh(i), eh(i + vec2(1, 0)), f.x), mix(eh(i + vec2(0, 1)), eh(i + vec2(1, 1)), f.x), f.y); }
float eyePupil = 0.0;
float ef(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * en(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }`).replace('#include <dithering_fragment>', `#include <dithering_fragment>
gl_FragColor.rgb *= 1.0 - 0.9 * eyePupil;`).replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 n = normalize(vEyeP); float c = n.z;
  vec2 q = n.xy / max(1.0 - c * 0.35, 0.2);                    // roughly flat coords over the front
  float r = length(n.xy), a = atan(n.y, n.x);
  // sclera: yellowed, bloodshot toward the lids, veins as ridged noise that thicken outward
  vec3 col = mix(vec3(0.92, 0.88, 0.78), vec3(0.74, 0.64, 0.5), ef(q * 3.0));
  float v1 = 1.0 - abs(ef(q * 4.5 + 3.0) * 2.0 - 1.0), v2 = 1.0 - abs(ef(q * 9.0 + 11.0) * 2.0 - 1.0);
  float vein = (pow(v1, 18.0) + 0.6 * pow(v2, 22.0)) * smoothstep(0.5, 0.9, r);
  col = mix(col, vec3(0.5, 0.05, 0.03), clamp(vein * 0.8 + 0.3 * smoothstep(0.6, 0.95, r), 0.0, 0.85));
  // iris: radial fibres + crypts, a lighter collarette ring, dark limbus
  float ir = 0.42, ri = r / ir;
  float fib = ef(vec2(a * 9.0, ri * 2.0)) * 0.6 + ef(vec2(a * 31.0, ri * 6.0)) * 0.4;
  float crypt = smoothstep(0.55, 0.75, ef(vec2(a * 6.0, ri * 4.0) + 5.0));
  vec3 iris = mix(vec3(0.07, 0.07, 0.05), vec3(0.36, 0.3, 0.18), fib) * (1.0 - 0.6 * crypt);
  iris = mix(iris, vec3(0.7, 0.55, 0.22), 0.5 * smoothstep(0.42, 0.5, ri) * (1.0 - smoothstep(0.5, 0.6, ri)));
  iris *= mix(1.0, 0.08, smoothstep(0.74, 1.0, ri));
  float inIris = 1.0 - smoothstep(0.97, 1.02, ri);
  col = mix(col, iris, inIris * step(0.0, c));
  // a human pupil, blown wide in the dark, edge slightly ragged
  float pupil = (1.0 - smoothstep(0.36 * uPupil, 0.4 * uPupil, ri + 0.008 * en(vec2(a * 6.0, 1.0)))) * step(0.0, c);
  eyePupil = pupil;
  col = mix(col, vec3(0.008, 0.005, 0.004), pupil);
  diffuseColor.rgb = col;
}`);
  };
  m.customProgramCacheKey = () => 'seekereye2';
  return m;
}
