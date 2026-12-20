// Voxel materials: three's Lambert (opaque / cutout) and Phong (translucent glass / water, sun glints) patched to read
// the tile texture array (animated tiles, biome tint), apply vertex AO + MC face shading + sky / block / timed light,
// lift blocks with per-block waves, sway plants and leaves, hide blocks outside their [appear, vanish) span, and clip
// to a nest sphere. Every mesh gets a matching shadow-depth material running the same vertex program.
import * as THREE from 'three';
import type { VoxelAtlas } from './atlas';

/** Shared uniforms for every voxel material in a stage (one clock, one look). */
export class VoxelUniforms {
  /** song time (ambient: wind, tile animation, flicker) */
  uTime = { value: 0 };
  /** world / choreography clock (spans, timed light, flights, waves) */
  uWT = { value: 0 };
  /** wind: strength, frequency, -, - */
  uWind = { value: new THREE.Vector4(1, 2.1, 0, 0) };
  uWaves = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 1e6)) };
  uWaveP = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 20, 3, 0.02)) };
  uBlockCol = { value: new THREE.Color(1.0, 0.62, 0.3).multiplyScalar(1.6) };
  uAmbK = { value: 1 };
  uMinLight = { value: 0.06 };
  uEmisGain = { value: 2.2 };
  uGlowCol = { value: new THREE.Color(1.0, 0.78, 0.45).multiplyScalar(3) };
  uFaceShade = { value: 1 };
  uTintMap = { value: null as THREE.Texture | null };
  uTintRect = { value: new THREE.Vector4(0, 0, 0, 0) };
  uTintGrass = { value: new THREE.Color(0.56, 0.86, 0.36) };
  uTintFoliage = { value: new THREE.Color(0.48, 0.76, 0.3) };
  uTintWater = { value: new THREE.Color(1, 1, 1) };
  /** nest clip sphere: xyz centre, w radius (<= 0 off) */
  uClip = { value: new THREE.Vector4(0, 0, 0, -1) };
  /** extra flat ambient added to everything (night readability) */
  uFlatAmb = { value: new THREE.Color(0, 0, 0) };
  /** world saturation (characters keep theirs: selective colour) */
  uWorldSat = { value: 1 };
  /** memory ring: xyz centre, w radius (< 0 off). Inside the sphere the world keeps full colour, outside it follows uWorldSat. */
  uMem = { value: new THREE.Vector4(0, 0, 0, -1) };
  /** ring edge glow: rgb (HDR), w band width in blocks */
  uMemEdge = { value: new THREE.Vector4(3, 2.1, 0.9, 2.5) };
  /** tint multiplied into the world outside the ring (ash coat) */
  uMemOut = { value: new THREE.Color(1, 1, 1) };
  uAtlas: { value: THREE.Texture }; uEmis: { value: THREE.Texture };
  constructor(atlas: VoxelAtlas) { this.uAtlas = { value: atlas.albedo }; this.uEmis = { value: atlas.emissive }; }
  /** Set wave slot i: origin, start (world time), amplitude, speed (blocks/s), width, decay per block. */
  wave(i: number, o: [number, number, number], t0: number, amp = 1.5, speed = 28, width = 3, decay = 0.012) {
    this.uWaves.value[i]!.set(o[0], o[1], o[2], t0); this.uWaveP.value[i]!.set(amp, speed, width, decay);
  }
}

export const GLSL_VOX_COMMON = /* glsl */ `
uniform float uTime; uniform float uWT; uniform vec4 uWind; uniform vec4 uWaves[4]; uniform vec4 uWaveP[4];
float voxWaveLift(vec3 c) {
  float lift = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 w = uWaves[i]; vec4 q = uWaveP[i];
    if (q.x == 0.0 || uWT < w.w) continue;
    float dd = length(c.xz - w.xz) + abs(c.y - w.y) * 0.5;
    float ph = (uWT - w.w) * q.y - dd;
    lift += q.x * exp(-ph * ph / (q.z * q.z)) * exp(-dd * q.w);
  }
  return lift;
}
vec3 voxSway(vec3 p, vec3 wp, int sway, float vpx, vec3 n) {
  if (sway == 2) {
    float top = 1.0 - vpx / 16.0, ph = dot(wp.xz, vec2(0.37, 0.61));
    p.x += (sin(uTime * uWind.y + ph) * 0.09 + sin(uTime * uWind.y * 1.7 + ph * 1.3) * 0.04) * uWind.x * top;
    p.z += cos(uTime * uWind.y * 0.8 + ph) * 0.06 * uWind.x * top;
  } else if (sway == 1) {
    p += vec3(sin(uTime * 1.3 + wp.x * 0.5 + wp.y * 0.3), 0.0, cos(uTime * 1.1 + wp.z * 0.5 + wp.y * 0.2)) * 0.025 * uWind.x;
  } else if (sway == 3) {
    if (n.y > 0.5) p.y += sin(uTime * 1.6 + wp.x * 0.7 + wp.z * 0.5) * 0.035 - 0.035;
  }
  return p;
}
`;

export const VERT_PARS = /* glsl */ `
attribute vec4 aUV; attribute vec4 aL;
#ifdef VOX_CTR
attribute vec3 aC;
#endif
#ifdef VOX_SPAN
attribute vec2 aSpan;
#endif
#ifdef VOX_TIM
attribute vec4 aTim;
#endif
varying vec3 vTex; varying vec4 vL; varying float vFlags; varying vec3 vWorldV; varying vec4 vTim; varying vec3 vNo;
${GLSL_VOX_COMMON}
vec3 voxDisplace(vec3 P, vec3 n) {
  int flags = int(aUV.w + 0.5);
  vec3 wp = (modelMatrix * vec4(P, 1.0)).xyz;
  vec3 p = voxSway(P, wp, (flags >> 4) & 3, aUV.y / 4.0, n);
#ifdef VOX_CTR
  p.y += voxWaveLift(aC);
#endif
#ifdef VOX_SPAN
  if (uWT < aSpan.x || uWT >= aSpan.y) p = vec3(0.0);
#endif
  return p;
}
`;

export const FRAG_PARS = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uAtlas; uniform sampler2DArray uEmis;
uniform float uTime; uniform float uWT; uniform float uEmisGain; uniform float uAmbK; uniform float uMinLight; uniform float uFaceShade;
uniform vec3 uBlockCol; uniform vec3 uFlatAmb;
uniform sampler2D uTintMap; uniform vec4 uTintRect; uniform vec3 uTintGrass; uniform vec3 uTintFoliage; uniform vec3 uTintWater;
uniform vec4 uClip; uniform float uWorldSat; uniform vec4 uMem; uniform vec4 uMemEdge; uniform vec3 uMemOut;
varying vec3 vTex; varying vec4 vL; varying float vFlags; varying vec3 vWorldV; varying vec4 vTim; varying vec3 vNo;
vec3 voxTint(int tk) {
  vec3 tc = tk == 1 ? uTintGrass : tk == 2 ? uTintFoliage : uTintWater;
  if (tk < 3 && uTintRect.z > 0.0) { vec2 q = (vWorldV.xz - uTintRect.xy) * uTintRect.zw; if (q.x >= 0.0 && q.y >= 0.0 && q.x <= 1.0 && q.y <= 1.0) tc = texture(uTintMap, q).rgb; }
  return tc;
}
`;

/** Fragment body replacing <map_fragment>: samples the tile, tints, alpha-tests, clips. Defines vox* locals. */
export const FRAG_MAP = /* glsl */ `
if (uClip.w > 0.0 && distance(vWorldV, uClip.xyz) > uClip.w) discard;
int voxFlags = int(vFlags + 0.5);
int voxFrames = (voxFlags & 15) + 1;
float voxLayer = vTex.z + float(int(floor(uTime * 8.0)) % voxFrames);
vec2 voxUv = vTex.xy / 64.0;
vec3 voxUvw = vec3(fract(voxUv), voxLayer);
vec4 voxTexel = textureGrad(uAtlas, voxUvw, dFdx(voxUv), dFdy(voxUv));
#ifdef VOX_CUTOUT
if (voxTexel.a < 0.5) discard;
#endif
int voxTk = (voxFlags >> 6) & 3;
if (voxTk > 0) voxTexel.rgb *= voxTint(voxTk);
diffuseColor.rgb *= voxTexel.rgb;
#ifdef VOX_TRANSLUCENT
diffuseColor.a *= voxTexel.a;
#endif
`;

export const FRAG_EMIS = /* glsl */ `
float voxAo = vL.x, voxSky = vL.y, voxBlk = vL.z, voxDyn = vL.w;
float voxEmK = 1.0;
#ifdef VOX_TIM
voxDyn *= smoothstep(vTim.x, vTim.x + 0.15, uWT) * (1.0 - smoothstep(vTim.y, vTim.y + 0.15, uWT));
voxEmK = smoothstep(vTim.z, vTim.z + 0.08, uWT) * (1.0 - smoothstep(vTim.w, vTim.w + 0.08, uWT));
#endif
vec3 voxN = normalize(vNo);
float voxShade = abs(voxN.y) > 0.5 ? (voxN.y > 0.0 ? 1.0 : 0.55) : (abs(voxN.x) > 0.5 ? 0.8 : 0.9);
voxShade = mix(1.0, voxShade, uFaceShade * (((voxFlags >> 9) & 1) == 1 ? 0.0 : 1.0));
float voxVao = mix(0.3, 1.0, voxAo);
float voxBl = max(voxBlk, voxDyn);
if (((voxFlags >> 8) & 1) == 1) { totalEmissiveRadiance += texture(uEmis, voxUvw).rgb * uEmisGain * voxEmK;
#ifdef VOX_TIM
  diffuseColor.rgb *= mix(0.22, 1.0, voxEmK);
#endif
}
totalEmissiveRadiance += diffuseColor.rgb * uBlockCol * pow(voxBl, 2.2) * voxVao;
totalEmissiveRadiance += diffuseColor.rgb * uFlatAmb * voxVao * voxShade;
`;

export const FRAG_LIGHTS = /* glsl */ `
#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= voxVao * voxShade * mix(uMinLight, 1.0, pow(voxSky, 1.5)) * uAmbK;
reflectedLight.directDiffuse *= mix(0.55, 1.0, voxAo) * smoothstep(0.15, 0.75, voxSky);
#if defined(USE_SPECULARMAP) || defined(PHONG)
reflectedLight.directSpecular *= smoothstep(0.3, 0.9, voxSky);
#endif
`;

export const SAT_FRAG = `#include <opaque_fragment>
{
  float voxSat = uWorldSat; vec3 voxOut = vec3(1.0); float voxEdge = 0.0;
  if (uMem.w >= 0.0) {
    float md = distance(vWorldV, uMem.xyz) - uMem.w;
    float mk = smoothstep(-uMemEdge.w, 0.0, md);
    voxSat = mix(1.0, uWorldSat, mk); voxOut = mix(vec3(1.0), uMemOut, mk);
    voxEdge = exp(-abs(md) / max(uMemEdge.w, 0.01)) * step(0.5, uMem.w);
  }
  gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, voxSat) * voxOut + uMemEdge.rgb * voxEdge * (0.15 + dot(gl_FragColor.rgb, vec3(0.3333)));
}`;

export interface VoxMatOpts { pass: 0 | 1 | 2; ctr?: boolean; span?: boolean; tim?: boolean }
export interface VoxMat { mat: THREE.Material; depth: THREE.MeshDepthMaterial }

function defs(o: VoxMatOpts): Record<string, string> {
  const d: Record<string, string> = {};
  if (o.ctr) d.VOX_CTR = ''; if (o.span) d.VOX_SPAN = ''; if (o.tim) d.VOX_TIM = '';
  if (o.pass === 1) d.VOX_CUTOUT = ''; if (o.pass === 2) d.VOX_TRANSLUCENT = '';
  return d;
}
const keyOf = (o: VoxMatOpts) => `vox-${o.pass}${o.ctr ? 1 : 0}${o.span ? 1 : 0}${o.tim ? 1 : 0}`;

function patchVertex(src: string) {
  return src
    .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
    .replace('#include <begin_vertex>', `vec3 transformed = voxDisplace(position, normal);
vTex = vec3(aUV.x, aUV.y, aUV.z); vL = aL; vFlags = aUV.w; vNo = normal;
vWorldV = (modelMatrix * vec4(transformed, 1.0)).xyz;
#ifdef VOX_TIM
vTim = aTim;
#else
vTim = vec4(1e6, -1e6, -1e9, 1e9);
#endif`);
}

/** Material cache per stage (one program per define combination). */
export class VoxelMaterials {
  private cache = new Map<string, VoxMat>();
  constructor(public U: VoxelUniforms) {}
  get(o: VoxMatOpts): VoxMat {
    const k = keyOf(o); const hit = this.cache.get(k); if (hit) return hit;
    const U = this.U;
    const mat = o.pass === 2
      ? new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, depthWrite: false, shininess: 90, specular: new THREE.Color(0x777777), side: THREE.FrontSide })
      : new THREE.MeshLambertMaterial({ color: 0xffffff, side: o.pass === 1 ? THREE.DoubleSide : THREE.FrontSide });
    mat.defines = { ...defs(o) };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = patchVertex(sh.vertexShader);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
        .replace('#include <map_fragment>', FRAG_MAP)
        .replace('#include <emissivemap_fragment>', FRAG_EMIS)
        .replace('#include <lights_fragment_end>', FRAG_LIGHTS)
        .replace('#include <opaque_fragment>', SAT_FRAG);
    };
    mat.customProgramCacheKey = () => k;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: o.pass === 1 ? THREE.DoubleSide : THREE.FrontSide });
    depth.defines = { ...defs(o) };
    depth.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = patchVertex(sh.vertexShader);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
        .replace('#include <map_fragment>', `if (uClip.w > 0.0 && distance(vWorldV, uClip.xyz) > uClip.w) discard;
#ifdef VOX_CUTOUT
{ int f = int(vFlags + 0.5); vec2 uv = vTex.xy / 64.0; vec4 tx = textureGrad(uAtlas, vec3(fract(uv), vTex.z), dFdx(uv), dFdy(uv)); if (tx.a < 0.5) discard; }
#endif`);
    };
    depth.customProgramCacheKey = () => k + '-d';
    const vm = { mat, depth };
    this.cache.set(k, vm);
    return vm;
  }
  dispose() { for (const v of this.cache.values()) { v.mat.dispose(); v.depth.dispose(); } this.cache.clear(); }
}
