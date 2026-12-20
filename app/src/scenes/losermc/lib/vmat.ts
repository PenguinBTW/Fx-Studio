// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Voxel materials: MeshLambert (three's lights, shadows and fog) patched to sample the tile texture array, apply
// vertex AO + MC sky/block light (dynamic lanterns light up at their ignite time) and run the per-block GPU build /
// exit / shockwave animation. The shadow depth material runs the same vertex animation so flying blocks cast shadows.
import * as THREE from 'three';
import { paintTiles, TS } from './blocks';

const GLSL_ANIM_PARS = /* glsl */ `
attribute vec4 uvl; attribute vec4 aL; attribute float aIg;
#ifdef ANIM
attribute vec3 aC; attribute vec4 aB; attribute vec3 aS; attribute vec2 aX;
#endif
uniform float uTime;
uniform vec4 uWave; uniform float uWaveAmp; uniform float uWaveSpd;
uniform vec3 uBurstO; uniform vec3 uOutT; uniform float uBurstSpd; uniform float uBurstDrag; uniform float uBurstG;
varying vec3 vTex; varying vec4 vL; varying float vIg; varying float vGlow;
float vh1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
mat3 vrot(vec3 a, float g) { float s = sin(g), c = cos(g), oc = 1.0 - c;
  return mat3(oc*a.x*a.x + c, oc*a.x*a.y + a.z*s, oc*a.z*a.x - a.y*s,
              oc*a.x*a.y - a.z*s, oc*a.y*a.y + c, oc*a.y*a.z + a.x*s,
              oc*a.z*a.x + a.y*s, oc*a.y*a.z - a.x*s, oc*a.z*a.z + c); }
float vBack(float p) { float c1 = 1.9, c3 = c1 + 1.0; float q = p - 1.0; return 1.0 + c3 * q*q*q + c1 * q*q; }
float vElastic(float p) { if (p <= 0.0) return 0.0; if (p >= 1.0) return 1.0; return 1.0 - pow(2.0, -9.0 * p) * cos(p * 9.0) * (1.0 - 0.0) + pow(2.0, -9.0 * p) * sin(p * 9.0) * 0.18 - pow(2.0, -9.0) * 0.0; }
vec3 vAnim(vec3 P, inout vec3 N) {
  vGlow = 0.0;
#ifdef ANIM
  vec3 c = aC; vec3 lp = P - c; float sc = 1.0; mat3 R = mat3(1.0); vec3 off = vec3(0.0);
  float tIn = aB.x, dur = aB.y, mode = aB.z, seed = aB.w;
  vec3 ax = normalize(vec3(vh1(seed * 1.3) - 0.5, vh1(seed * 2.7) - 0.5, vh1(seed * 4.1) - 0.5) + 1e-3);
  if (dur > 0.0) {
    float p = clamp((uTime - tIn) / dur, 0.0, 1.0);
    if (p < 1.0) {
      if (mode < 1.5) {
        float e = vBack(p); off = aS * (1.0 - e); R = vrot(ax, (1.0 - p) * (1.0 - p) * 5.0); sc = 0.35 + 0.65 * smoothstep(0.0, 0.3, p);
        vGlow = (1.0 - smoothstep(0.55, 1.0, p)) * 0.55;
      } else if (mode < 2.5) {
        float e = 1.0 - pow(1.0 - p, 3.0);
        vec3 a = aS; float L = length(c - a);
        vec3 mid = mix(a, c, 0.5) + vec3(0.0, L * 0.3, 0.0) + ax * L * 0.28;
        vec3 q = mix(mix(a, mid, e), mix(mid, c, e), e);
        off = q - c; R = vrot(ax, (1.0 - e) * 10.0); sc = mix(0.3, 1.0, e);
        vGlow = 1.0 - smoothstep(0.7, 1.0, p);
      } else if (mode < 3.5) {
        sc = vElastic(p); vGlow = (1.0 - p) * 0.7;
      } else {
        float e = vBack(p); off = aS * (1.0 - e); off.x += sin(p * 80.0 + seed) * 0.05 * (1.0 - p); vGlow = (1.0 - p) * 0.25;
      }
      if (uTime < tIn) sc = 0.0;
    }
  }
  if (aX.y > 0.5 && uTime > aX.x) {
    float q = uTime - aX.x;
    if (aX.y < 1.5) {
      vec3 d = normalize(c - uBurstO + (vec3(vh1(seed * 5.1), vh1(seed * 6.3), vh1(seed * 7.7)) - 0.5) * 1.2);
      float sp = uBurstSpd * (0.55 + vh1(seed * 8.9) * 0.9);
      float k = uBurstDrag; float s = (1.0 - exp(-k * q)) / k;
      off += d * sp * s + vec3(0.0, -uBurstG, 0.0) * q * q * 0.5;
      R = vrot(ax, q * (3.0 + vh1(seed) * 7.0)) * R; sc *= mix(1.0, 0.5, smoothstep(0.0, 0.7, q)) * (1.0 - smoothstep(1.6, 2.6, q));
      vGlow = max(vGlow, exp(-q * 2.5) * 0.9);
    } else if (aX.y < 2.5) {
      float e = smoothstep(0.0, 1.0, clamp(q / (0.7 + vh1(seed * 3.3) * 0.5), 0.0, 1.0));
      vec3 a = c; float L = length(uOutT - a);
      vec3 mid = mix(a, uOutT, 0.5) + vec3(0.0, L * 0.25, 0.0) + ax * L * 0.3;
      vec3 qq = mix(mix(a, mid, e), mix(mid, uOutT, e), e);
      off += qq - c; R = vrot(ax, e * 9.0) * R; sc *= 1.0 - smoothstep(0.75, 1.0, e);
      vGlow = max(vGlow, smoothstep(0.0, 0.2, e));
    } else {
      sc *= 1.0 - smoothstep(0.0, 0.22, q);
    }
  }
  if (uWaveAmp > 0.0 && uTime > uWave.w) {
    float dd = length(c.xz - uWave.xz) + abs(c.y - uWave.y) * 0.5;
    float ph = (uTime - uWave.w) * uWaveSpd - dd;
    off.y += uWaveAmp * exp(-ph * ph * 0.25) * exp(-dd * 0.03);
  }
  N = R * N;
  return c + off + R * (lp * sc);
#else
  return P;
#endif
}
`;

const GLSL_FRAG_PARS = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uAtlas; uniform sampler2DArray uEmis;
uniform vec3 uBlockCol; uniform float uEmisGain; uniform float uTime; uniform vec3 uGlowCol; uniform float uAmbK;
uniform float uLightK; uniform float uGlowK;
varying vec3 vTex; varying vec4 vL; varying float vIg; varying float vGlow;
`;

export interface VoxUniforms {
  uWave: { value: THREE.Vector4 }; uWaveAmp: { value: number }; uWaveSpd: { value: number };
  uBurstO: { value: THREE.Vector3 }; uOutT: { value: THREE.Vector3 }; uBurstSpd: { value: number }; uBurstDrag: { value: number }; uBurstG: { value: number };
  uEmisGain: { value: number }; uLightK: { value: number }; uGlowK: { value: number };
}

export class VoxelKit {
  atlas: THREE.DataArrayTexture;
  emis: THREE.DataArrayTexture;
  /** Shared across every voxel material (one clock). */
  shared = {
    uTime: { value: 0 },
    uBlockCol: { value: new THREE.Color(1.0, 0.62, 0.3).multiplyScalar(2.2) },
    uGlowCol: { value: new THREE.Color(1.0, 0.75, 0.4).multiplyScalar(3.0) },
    uAmbK: { value: 1 },
  };
  constructor() {
    const tiles = paintTiles(), n = tiles.length;
    const A = new Uint8Array(TS * TS * 4 * n), E = new Uint8Array(TS * TS * 4 * n);
    tiles.forEach((t, i) => { A.set(t.px, i * TS * TS * 4); E.set(t.em, i * TS * TS * 4); });
    const mk = (d: Uint8Array) => {
      const tex = new THREE.DataArrayTexture(d, TS, TS, n);
      tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestMipmapLinearFilter; tex.generateMipmaps = true;
      tex.anisotropy = 8; tex.needsUpdate = true;
      return tex;
    };
    this.atlas = mk(A); this.emis = mk(E);
  }

  material(o: { anim?: boolean; cutout?: boolean; emisGain?: number } = {}): { mat: THREE.MeshLambertMaterial; depth: THREE.MeshDepthMaterial; u: VoxUniforms } {
    const u: VoxUniforms = {
      uWave: { value: new THREE.Vector4(0, 0, 0, 1e6) }, uWaveAmp: { value: 0 }, uWaveSpd: { value: 24 },
      uBurstO: { value: new THREE.Vector3() }, uOutT: { value: new THREE.Vector3() }, uBurstSpd: { value: 10 }, uBurstDrag: { value: 1.4 }, uBurstG: { value: 7 },
      uEmisGain: { value: o.emisGain ?? 2.2 }, uLightK: { value: 1 }, uGlowK: { value: 1 },
    };
    const defs: Record<string, string> = {};
    if (o.anim) defs.ANIM = '';
    if (o.cutout) defs.CUTOUT = '';
    const key = `lmc-vox-${o.anim ? 1 : 0}${o.cutout ? 1 : 0}`;
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    mat.defines = { ...defs };
    if (o.cutout) mat.side = THREE.DoubleSide;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.shared, u, { uAtlas: { value: this.atlas }, uEmis: { value: this.emis } });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${GLSL_ANIM_PARS}`)
        .replace('#include <beginnormal_vertex>', `vec3 objectNormal = vec3(normal);\nvec3 animP = vAnim(position, objectNormal);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif`)
        .replace('#include <begin_vertex>', `vec3 transformed = animP;\nvTex = vec3(uvl.x, 1.0 - uvl.y, uvl.z + uvl.w * 256.0); vL = aL; vIg = aIg;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${GLSL_FRAG_PARS}`)
        .replace('#include <map_fragment>', `vec4 texel = texture(uAtlas, vTex);\n#ifdef CUTOUT\nif (texel.a < 0.5) discard;\n#endif\ndiffuseColor.rgb *= texel.rgb;`)
        .replace('#include <emissivemap_fragment>', `float vao = mix(0.38, 1.0, vL.x);
float dynL = vL.w * smoothstep(vIg, vIg + 0.12, uTime);
float blL = max(vL.z, dynL) * uLightK;
totalEmissiveRadiance += texture(uEmis, vTex).rgb * uEmisGain;
totalEmissiveRadiance += diffuseColor.rgb * uBlockCol * pow(blL, 2.4) * vao;
totalEmissiveRadiance += uGlowCol * vGlow * uGlowK;`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= vao * mix(0.04, 1.0, pow(vL.y, 1.6)) * uAmbK;
reflectedLight.directDiffuse *= mix(0.55, 1.0, vao);`);
    };
    mat.customProgramCacheKey = () => key;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depth.defines = { ...defs };
    depth.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.shared, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${GLSL_ANIM_PARS}`)
        .replace('#include <begin_vertex>', `vec3 dn = vec3(0.0, 1.0, 0.0);\nvec3 transformed = vAnim(position, dn);`);
    };
    depth.customProgramCacheKey = () => key + '-d';
    return { mat, depth, u };
  }

  /** Mesh helper: material + shadow depth material + flags. */
  mesh(geo: THREE.BufferGeometry, o: { anim?: boolean; cutout?: boolean; emisGain?: number; shadow?: boolean } = {}) {
    const { mat, depth, u } = this.material(o);
    const m = new THREE.Mesh(geo, mat);
    m.customDepthMaterial = depth;
    m.castShadow = o.shadow ?? true; m.receiveShadow = true;
    if (o.anim) m.frustumCulled = false;
    m.userData.u = u;
    return m;
  }
}
