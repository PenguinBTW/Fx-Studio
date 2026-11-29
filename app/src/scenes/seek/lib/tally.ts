// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Tally marks gouged through wallpaper/paint: fresh strokes (uniform segments that grow with t) plus procedural old
// rounds (four verticals and a strike, thousands of games ago). Chained onto a wear() material in world space.
import * as THREE from 'three';
import { sstep } from './math';
import { CUE } from '../film';

export type Seg = [number, number, number, number];   // x0, y0, x1, y1 in wall-plane metres (stroke drawn from 0 to 1)
const V = (x: number): Seg => [x + 0.004, 1.81, x - 0.006, 1.5];
/** the current round on the count wall (wall plane = world x, y at z = -2.6): #1..#5 and #6..#10 */
export const STROKES: Seg[] = [V(0.14), V(0.2), V(0.26), V(0.32), [0.09, 1.73, 0.38, 1.55], V(0.52), V(0.58), V(0.64), V(0.7), [0.47, 1.73, 0.77, 1.55]];
/** progress of stroke i (0-based) at time t */
export function strokeK(i: number, t: number): number {
  if (t >= CUE.loop) return i < 5 ? 1 : i === 5 ? sstep(CUE.scratchEnd, CUE.scratchEnd + 0.42, t) : 0;
  if (i < 6) return 1;
  const s = CUE.scratch[i - 6]!; return sstep(s, s + (i === 9 ? 0.5 : 0.42), t);
}
export interface TallyOpts { axis: 'xy' | 'zy'; old: number; strokes: boolean; seed: number; rect?: [number, number, number, number]; pale?: boolean; cell?: [number, number] }
export function tally(m: THREE.MeshStandardMaterial, o: TallyOpts) {
  const uS = { value: STROKES.map((s) => new THREE.Vector4(...s)) }, uK = { value: new Array(10).fill(0) as number[] };
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.uniforms.uS = uS; sh.uniforms.uK = uK;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform vec4 uS[10]; uniform float uK[10];
float tl_h(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17)) + ${o.seed.toFixed(1)}) * 43758.5453); }
float tl_seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0); return length(pa - ba * h); }
// x: groove (0..1), y: torn rim
vec2 tl_mark(vec2 p, vec2 a, vec2 b, float w, float wob) {
  float d = tl_seg(p, a, b) + wob * (tl_h(floor(p * 900.0)) - 0.5) * 0.0016;
  return vec2(1.0 - smoothstep(w * 0.45, w, d), (1.0 - smoothstep(w, w * 2.6, d)) * smoothstep(w * 0.4, w, d));
}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      { vec2 p = ${o.axis === 'xy' ? 'vLW.xy' : 'vec2(-vLW.z, vLW.y)'}; vec2 g = vec2(0.0);
        ${o.rect ? `bool inR = p.x > ${o.rect[0].toFixed(3)} && p.x < ${o.rect[2].toFixed(3)} && p.y > ${o.rect[1].toFixed(3)} && p.y < ${o.rect[3].toFixed(3)};` : 'bool inR = true;'}
        if (inR && ${o.old.toFixed(3)} > 0.0) {
          vec2 cs = vec2(${(o.cell?.[0] ?? 0.36).toFixed(3)}, ${(o.cell?.[1] ?? 0.42).toFixed(3)}); vec2 c = floor(p / cs); vec2 f = p - c * cs;
          float pres = step(1.0 - ${o.old.toFixed(3)}, tl_h(c)) * smoothstep(0.35, 0.9, p.y) * smoothstep(2.3, 2.0, p.y);
          if (pres > 0.0) {
            float age = tl_h(c + 7.0); float sl = (tl_h(c + 3.0) - 0.5) * 0.12; vec2 o0 = vec2(0.04 + 0.03 * tl_h(c + 5.0), 0.05);
            for (int k = 0; k < 4; k++) { float x = o0.x + float(k) * 0.055; vec2 m = tl_mark(f, vec2(x + sl * 0.3, o0.y + 0.29), vec2(x - sl * 0.3, o0.y), 0.0032, 1.0); g = max(g, m * (0.45 + 0.4 * age)); }
            if (tl_h(c + 9.0) > 0.18) { vec2 m = tl_mark(f, vec2(o0.x - 0.04, o0.y + 0.22), vec2(o0.x + 0.21, o0.y + 0.05), 0.0032, 1.0); g = max(g, m * (0.45 + 0.4 * age)); }
          }
        }
        ${o.strokes ? `for (int i = 0; i < 10; i++) { if (uK[i] <= 0.0) continue; vec2 a = uS[i].xy, b = mix(a, uS[i].zw, uK[i]);
          g = max(g, tl_mark(p, a, b, 0.0042, 1.0)); }` : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.82, 0.7), 0.35 * g.y);        // paper torn up white along the edges
        diffuseColor.rgb = mix(diffuseColor.rgb, ${o.pale ? 'vec3(0.92, 0.86, 0.72)' : 'vec3(0.13, 0.08, 0.05)'}, 0.92 * g.x);       // gouged to the plaster underneath
        roughnessFactor = mix(roughnessFactor, 1.0, g.x); }`);
  };
  m.customProgramCacheKey = () => 'tally' + o.axis + o.old + o.strokes + o.seed + (o.pale ? 'p' : '') + (o.cell ?? '');
  return { mat: m, update(t: number) { for (let i = 0; i < 10; i++) uK.value[i] = o.strokes ? strokeK(i, t) : 0; } };
}
