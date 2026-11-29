// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEK (from LULL) material library: final-look materials keyed by the Blender material names, with procedural surface
// wear injected in world space (no UVs needed): colour mottling, grime in crevices (from the baked vertex AO),
// scuffs and roughness breakup. Every asset loaded through `loadAsset` gets its materials swapped here.
import * as THREE from 'three';
import { eyeMat } from './eye';
import { GLTFManager, type GLTFInstance } from '../../../engine/gltf';
import { resolveAsset } from '../../../engine/assets';

export interface Wear { mottle?: number; scuff?: number; grime?: number; scale?: number; roughVar?: number; seed?: number }

const NOISE = /* glsl */ `
float lw_h(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float lw_n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(lw_h(i), lw_h(i + vec3(1,0,0)), f.x), mix(lw_h(i + vec3(0,1,0)), lw_h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(lw_h(i + vec3(0,0,1)), lw_h(i + vec3(1,0,1)), f.x), mix(lw_h(i + vec3(0,1,1)), lw_h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float lw_f(vec3 p) { return 0.5 * lw_n(p) + 0.25 * lw_n(p * 2.07 + 3.1) + 0.125 * lw_n(p * 4.3 + 7.7); }`;

/** Inject world-space wear into a standard/physical material. */
export function wear(m: THREE.MeshStandardMaterial, w: Wear = {}): THREE.MeshStandardMaterial {
  const mottle = w.mottle ?? 0.12, scuff = w.scuff ?? 0.2, grime = w.grime ?? 0.6, sc = w.scale ?? 1, rv = w.roughVar ?? 0.15, seed = w.seed ?? 0;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvLW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;\n' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 q = vLW * ${(3 * sc).toFixed(3)} + ${(seed * 13.7).toFixed(2)};
          float mo = lw_f(q * 0.7); float sc1 = smoothstep(0.72, 0.95, lw_n(q * 6.0)) * smoothstep(0.35, 0.8, lw_n(q * 1.3 + 5.1));
          diffuseColor.rgb *= 1.0 - ${mottle.toFixed(3)} * (mo - 0.5) * 2.0;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62 + 0.03, ${scuff.toFixed(3)} * sc1);
          #ifdef USE_COLOR
          diffuseColor.rgb *= mix(1.0, vColor.r, ${grime.toFixed(3)}) / max(vColor.r, 0.05);
          #endif
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + ${rv.toFixed(3)} * (lw_f(vLW * ${(7 * sc).toFixed(3)}) - 0.5) * 2.0, 0.1, 1.0);`);
  };
  m.customProgramCacheKey = () => `lw${mottle}${scuff}${grime}${sc}${rv}${seed}`;
  return m;
}

type Factory = () => THREE.Material;
const P = (color: number, rough: number, w: Wear = {}, extra: THREE.MeshStandardMaterialParameters = {}) => () =>
  wear(new THREE.MeshStandardMaterial({ color, roughness: rough, vertexColors: true, ...extra }), w);
/** Star wallpaper: faded cream paper, small yellow stars and blue dots on a half-drop grid, vertical strip seams, a
 *  damp bloom near the ceiling. World space (no UVs). Chained after wear(). */
function wallpaper() {
  const m = wear(new THREE.MeshStandardMaterial({ color: 0xa89a7c, roughness: 0.88, vertexColors: true }), { mottle: 0.16, grime: 0.9, scuff: 0.15, scale: 1.5 });
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      { vec3 q = vLW; float along = abs(q.x) > 1.95 ? q.z : q.x;
        vec2 g = vec2(along, q.y) / 0.16; float row = floor(g.y); g.x += 0.5 * mod(row, 2.0); vec2 f = fract(g) - 0.5;
        float ang = atan(f.y, f.x); float rr = length(f); float star = 1.0 - smoothstep(0.0, 0.02, rr - (0.12 + 0.07 * cos(5.0 * ang + 1.57)));
        vec2 f2 = fract(g + 0.5) - 0.5; float dot2 = 1.0 - smoothstep(0.03, 0.045, length(f2));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.6, 0.22), 0.55 * star);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.42, 0.56), 0.35 * dot2);
        float seam = 1.0 - smoothstep(0.0, 0.006, abs(fract(along / 0.53) - 0.5) - 0.494);
        float damp = smoothstep(1.7, 2.35, q.y) * smoothstep(0.45, 0.8, lw_n(vec3(along * 1.3, q.y * 0.8, 3.0)));
        diffuseColor.rgb *= 1.0 - 0.2 * seam - 0.3 * damp; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.28, 0.16), 0.2 * damp); }`);
  };
  m.customProgramCacheKey = () => 'seekwallpaper';
  return m;
}
export const LIB: Record<string, Factory> = {
  floorboards: P(0x5a3a22, 0.55, { mottle: 0.25, scuff: 0.35, grime: 0.9, scale: 2, roughVar: 0.25 }),
  wallpaper,
  ceiling_paint: P(0xb8b2a0, 0.92, { mottle: 0.15, grime: 0.8 }),
  wood_white: P(0xcfc8b8, 0.42, { scuff: 0.35, grime: 0.85, mottle: 0.08, scale: 2.5 }),
  wood_dark: P(0x4a3020, 0.5, { scuff: 0.2, grime: 0.8, scale: 2 }),
  skirting: P(0xd0cabb, 0.45, { scuff: 0.4, grime: 0.9 }),
  quilt: P(0x8a6070, 0.95, { mottle: 0.2, grime: 0.9, scale: 3 }),
  sheet: P(0xc8c2b4, 0.9, { mottle: 0.1, grime: 0.8 }),
  coat_a: P(0x3a2a1e, 0.92, { mottle: 0.2, grime: 0.9, scale: 4 }),
  coat_b: P(0x26303e, 0.92, { mottle: 0.2, grime: 0.9, scale: 4 }),
  coat_c: P(0x6a2018, 0.92, { mottle: 0.2, grime: 0.9, scale: 4 }),
  coat_d: P(0x8a7c58, 0.92, { mottle: 0.2, grime: 0.9, scale: 4 }),
  brass: () => new THREE.MeshStandardMaterial({ color: 0xa88a52, roughness: 0.35, metalness: 0.9 }),
  curtain: P(0x3a4466, 0.95, { mottle: 0.15, grime: 0.9 }),
  rug: P(0x7a3428, 0.98, { mottle: 0.3, grime: 0.9, scale: 5 }),
  toy_red: P(0xa8241a, 0.45, { scuff: 0.4, grime: 0.8 }),
  toy_blue: P(0x24488a, 0.5, { scuff: 0.35, grime: 0.8 }),
  toy_yellow: P(0xc8961e, 0.45, { scuff: 0.4, grime: 0.8 }),
  teddy: P(0x7a5434, 0.98, { mottle: 0.25, grime: 0.9, scale: 6 }),
  slipper: P(0xa07a8a, 0.95, { mottle: 0.2, grime: 0.9, scale: 4 }),
  nightlight: () => new THREE.MeshStandardMaterial({ color: 0x201810, emissive: 0xffb860, emissiveIntensity: 2.2, roughness: 0.6 }),
  glass: () => new THREE.MeshStandardMaterial({ color: 0x0a0e16, roughness: 0.05, metalness: 0.2 }),
  seeker_nail: () => new THREE.MeshPhysicalMaterial({ color: 0x5a4c34, roughness: 0.3, clearcoat: 0.6 }),
  seeker_eye: () => eyeMat(),
};

/** Load a project asset, swap materials from LIB (per instance, so retints never leak), enable shadows. */
export async function loadAsset(id: string): Promise<GLTFInstance> {
  const a = resolveAsset(id, 'seek');
  const asset = await GLTFManager.load(a.url);
  const inst = asset.instantiate({ castShadow: true, receiveShadow: true });
  const cache = new Map<string, THREE.Material>();
  inst.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const name = (m.material as THREE.Material).name;
    const f = LIB[name];
    if (f) { if (!cache.has(name)) cache.set(name, f()); m.material = cache.get(name)!; }
    else m.material = (m.material as THREE.Material).clone();
    if (!m.geometry.getAttribute('color')) {
      const mt = m.material as THREE.MeshStandardMaterial; if (mt.vertexColors) { mt.vertexColors = false; mt.needsUpdate = true; }
    }
    m.castShadow = true; m.receiveShadow = true;
  });
  return inst;
}
