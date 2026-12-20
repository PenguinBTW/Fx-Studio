// GPU flights: instanced full cubes whose pose is the closed form of core/choreo.flightPose() evaluated in the vertex
// shader from the world clock (uWT). Static instance buffers (uploaded once); flights are bucketed by time so only
// buckets overlapping the current time are drawn. Lit like chunks (sky / block light at the destination, Lambert sun,
// shadows via the depth twin) and glow while flying.
import * as THREE from 'three';
import { BLOCKS, blockTables } from '../core/blocks';
import { FLAG } from '../core/mesh';
import { type Flight, randAxis } from '../core/choreo';
import { FRAG_PARS, FRAG_MAP, FRAG_EMIS, FRAG_LIGHTS, GLSL_VOX_COMMON, SAT_FRAG, type VoxelUniforms } from './material';

const GLSL_FLIGHT = /* glsl */ `
attribute float aFace; attribute vec2 aFUV;
attribute vec3 aP0; attribute vec3 aP1; attribute vec4 aQ0; attribute vec4 aQ1; attribute vec4 aT; attribute vec4 aPar; attribute vec4 aAx;
attribute vec4 aTA; attribute vec4 aTB; attribute vec2 aLt;
varying vec3 vTex; varying vec4 vL; varying float vFlags; varying vec3 vWorldV; varying vec4 vTim; varying vec3 vNo; varying float vGlow;
${GLSL_VOX_COMMON}
vec4 fqmul(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
vec3 fqrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
vec4 fqaxis(vec3 ax, float a) { return vec4(normalize(ax) * sin(a * 0.5), cos(a * 0.5)); }
vec4 fqslerp(vec4 a, vec4 b, float t) {
  float c = dot(a, b); if (c < 0.0) { c = -c; b = -b; }
  if (c > 0.9995) return normalize(mix(a, b, t));
  float th = acos(c), s = sin(th); return a * (sin((1.0 - t) * th) / s) + b * (sin(t * th) / s);
}
float fInOut(float u) { float x = clamp(u, 0.0, 1.0); return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0; }
float fOut(float u) { return 1.0 - pow(1.0 - clamp(u, 0.0, 1.0), 3.0); }
float fBack(float u) { float q = clamp(u, 0.0, 1.0) - 1.0; return 1.0 + 2.9 * q * q * q + 1.9 * q * q; }
float fElastic(float u) { if (u <= 0.0) return 0.0; if (u >= 1.0) return 1.0; return 1.0 - pow(2.0, -9.0 * u) * cos(u * 9.0) + pow(2.0, -9.0 * u) * sin(u * 9.0) * 0.18; }
// pose: returns false when hidden
bool flightPose(float t, out vec3 p, out vec4 q, out float s, out float glow) {
  float t0 = aT.x, t1 = aT.y, t2 = aT.z; int path = int(aT.w + 0.5);
  p = aP1; q = aQ1; s = 1.0; glow = 0.0;
  if (t < t0 || t >= t2) return false;
  float T = max(1e-4, t1 - t0), u = clamp((t - t0) / T, 0.0, 1.0), s0 = aPar.z, spin = aPar.y, gk = aPar.w;
  vec3 ax = aAx.xyz;
  if (u < 1.0) {
    glow = gk * (1.0 - smoothstep(0.7, 1.0, u));
    if (path == 0) { float e = fInOut(u); p = mix(aP0, aP1, e); s = s0 + (1.0 - s0) * e; q = fqmul(fqaxis(ax, (1.0 - e) * spin), fqslerp(aQ0, aQ1, e)); }
    else if (path == 1 || path == 6) {
      float v = u; bool rattling = false;
      if (path == 6) {
        float rt = min(0.4, T * 0.5), tr = t - t0;
        if (tr < rt) { float k = tr / rt, j = 0.07 * k; p = aP0 + vec3(sin(tr * 71.0 + ax.x * 9.0) * j, abs(sin(tr * 53.0 + ax.y * 7.0)) * j * 1.5, sin(tr * 67.0 + ax.z * 11.0) * j); q = aQ0; s = 1.0; glow = gk * k * 0.5; rattling = true; }
        else v = clamp((tr - rt) / (T - rt), 0.0, 1.0);
      }
      if (!rattling) {
        float e = fOut(v), L = length(aP1 - aP0);
        vec3 mid = (aP0 + aP1) * 0.5 + vec3(0.0, L * aPar.x, 0.0) + ax * L * aAx.w;
        float a = (1.0 - e) * (1.0 - e), b = 2.0 * (1.0 - e) * e, c = e * e;
        p = aP0 * a + mid * b + aP1 * c; s = s0 + (1.0 - s0) * e; q = fqmul(fqaxis(ax, (1.0 - e) * spin), fqslerp(aQ0, aQ1, e));
      }
    } else if (path == 2) {
      float tau = u * T, vy = (aP1.y - aP0.y + 0.5 * 30.0 * T * T) / T;
      p = vec3(mix(aP0.x, aP1.x, u), aP0.y + vy * tau - 0.5 * 30.0 * tau * tau, mix(aP0.z, aP1.z, u));
      q = fqmul(fqaxis(ax, spin * u * (1.0 - u) * 4.0), fqslerp(aQ0, aQ1, u));
    } else if (path == 3) { p = aP1; s = fElastic(u); q = aQ1; }
    else if (path == 4) { float e = fBack(u); p = aP1 + (aP0 - aP1) * (1.0 - e); s = 0.35 + 0.65 * smoothstep(0.0, 0.3, u); q = fqmul(fqaxis(ax, (1.0 - u) * (1.0 - u) * spin), aQ1); }
    else if (path == 5) {
      float cx = aAx.x, cz = aAx.y, turns = aAx.z, e = fInOut(u);
      float r0 = length(aP0.xz - vec2(cx, cz)), r1 = length(aP1.xz - vec2(cx, cz));
      float a0 = atan(aP0.z - cz, aP0.x - cx), a1 = atan(aP1.z - cz, aP1.x - cx);
      float r = mix(r0, r1, e), ang = a0 + (a1 - a0 + turns * 6.2831853) * e;
      p = vec3(cx + cos(ang) * r, mix(aP0.y, aP1.y, e), cz + sin(ang) * r); s = s0 + (1.0 - s0) * e; q = fqmul(fqaxis(vec3(0.0, 1.0, 0.0), (1.0 - e) * spin), aQ1);
    }
  } else if (path == 2) {
    float k = clamp((t - t1) / 0.22, 0.0, 1.0); p.y += sin(k * 3.14159265) * 0.12 * (1.0 - k);
  }
  s *= aTB.w;
  return true;
}
`;

function cubeGeometry() {
  const pos: number[] = [], nrm: number[] = [], face: number[] = [], fuv: number[] = [], idx: number[] = [];
  const F = [
    { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
    { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] }, { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
    { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] }, { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
  ];
  const uvOf = (f: number, x: number, y: number, z: number) => { switch (f) { case 0: return [16 - z, 16 - y]; case 1: return [z, 16 - y]; case 2: return [x, z]; case 3: return [x, 16 - z]; case 4: return [x, 16 - y]; default: return [16 - x, 16 - y]; } };
  F.forEach((f, fi) => {
    const v = pos.length / 3;
    for (const c of f.c) { pos.push(c[0]! - 0.5, c[1]! - 0.5, c[2]! - 0.5); nrm.push(...f.n); face.push(fi); const uv = uvOf(fi, c[0]! * 16, c[1]! * 16, c[2]! * 16); fuv.push(uv[0]! * 4, uv[1]! * 4); }
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 1));
  g.setAttribute('aFUV', new THREE.Float32BufferAttribute(fuv, 2));
  g.setIndex(idx);
  return g;
}

const POSE_BODY = /* glsl */ `
vec3 fp; vec4 fq; float fs; float fglow;
bool fvis = flightPose(uWT, fp, fq, fs, fglow);
`;
const VERT_BODY = /* glsl */ `
int fi = int(aFace + 0.5);
float layer = fi == 0 ? aTA.x : fi == 1 ? aTA.y : fi == 2 ? aTA.z : fi == 3 ? aTA.w : fi == 4 ? aTB.x : aTB.y;
vec3 transformed = fvis ? fp + fqrot(fq, position * fs) : vec3(0.0);
vTex = vec3(aFUV, layer); vL = vec4(1.0, aLt.x / 15.0, aLt.y / 15.0, 0.0); vFlags = aTB.z; vGlow = fglow;
vNo = fqrot(fq, normal);
vWorldV = (modelMatrix * vec4(transformed, 1.0)).xyz; vTim = vec4(1e6, -1e6, -1e9, 1e9);
`;

let cube: THREE.InstancedBufferGeometry | null = null;
export interface FlightBatchOpts { bucket?: number; castShadow?: boolean; glowColor?: THREE.Color }
/** A set of flights drawn as time-bucketed instanced meshes. */
export class FlightBatch extends THREE.Group {
  buckets: { mesh: THREE.Mesh; t0: number; t2: number }[] = [];
  flightCount = 0;
  private static mats = new WeakMap<VoxelUniforms, { mat: THREE.MeshLambertMaterial; depth: THREE.MeshDepthMaterial }>();
  constructor(flights: Flight[], U: VoxelUniforms, o: FlightBatchOpts = {}) {
    super();
    this.flightCount = flights.length;
    const mats = FlightBatch.material(U);
    const sorted = flights.map((f, i) => ({ f, i })).sort((a, b) => a.f.t0 - b.f.t0);
    const N = o.bucket ?? 6144, tint = blockTables();
    void tint;
    cube ??= cubeGeometry();
    for (let s = 0; s < sorted.length; s += N) {
      const part = sorted.slice(s, s + N), n = part.length;
      const A = { P0: new Float32Array(n * 3), P1: new Float32Array(n * 3), Q0: new Float32Array(n * 4), Q1: new Float32Array(n * 4), T: new Float32Array(n * 4), Par: new Float32Array(n * 4), Ax: new Float32Array(n * 4), TA: new Float32Array(n * 4), TB: new Float32Array(n * 4), Lt: new Float32Array(n * 2) };
      let t0 = 1e9, t2 = -1e9;
      part.forEach(({ f, i }, k) => {
        const d = BLOCKS[f.id]!; const q0 = f.q0 ?? [0, 0, 0, 1], q1 = f.q1 ?? [0, 0, 0, 1], ax = f.ax ?? randAxis(i);
        A.P0.set(f.p0, k * 3); A.P1.set(f.p1, k * 3); A.Q0.set(q0, k * 4); A.Q1.set(q1, k * 4);
        A.T.set([f.t0, f.t1, Number.isFinite(f.t2) ? f.t2 : 1e9, f.path], k * 4);
        A.Par.set([f.lift ?? 0.3, f.spin ?? 0, f.s0 ?? 1, f.glow ?? 0], k * 4);
        A.Ax.set(ax, k * 4);
        A.TA.set([d.tiles[0]!, d.tiles[1]!, d.tiles[2]!, d.tiles[3]!], k * 4);
        A.TB.set([d.tiles[4]!, d.tiles[5]!, (d.tint << FLAG.tintShift) | (d.emissive ? FLAG.emissive : 0), f.size ?? 1], k * 4);
        A.Lt.set([f.sky ?? 15, f.blk ?? 0], k * 2);
        t0 = Math.min(t0, f.t0); t2 = Math.max(t2, Number.isFinite(f.t2) ? f.t2 : 1e9);
      });
      const g = new THREE.InstancedBufferGeometry();
      g.index = cube.index; for (const nm of ['position', 'normal', 'aFace', 'aFUV']) g.setAttribute(nm, cube.getAttribute(nm));
      const ia = (a: Float32Array, k: number) => new THREE.InstancedBufferAttribute(a, k);
      g.setAttribute('aP0', ia(A.P0, 3)); g.setAttribute('aP1', ia(A.P1, 3)); g.setAttribute('aQ0', ia(A.Q0, 4)); g.setAttribute('aQ1', ia(A.Q1, 4));
      g.setAttribute('aT', ia(A.T, 4)); g.setAttribute('aPar', ia(A.Par, 4)); g.setAttribute('aAx', ia(A.Ax, 4)); g.setAttribute('aTA', ia(A.TA, 4)); g.setAttribute('aTB', ia(A.TB, 4)); g.setAttribute('aLt', ia(A.Lt, 2));
      g.instanceCount = n;
      const m = new THREE.Mesh(g, mats.mat); m.customDepthMaterial = mats.depth;
      m.frustumCulled = false; m.castShadow = o.castShadow ?? true; m.receiveShadow = true;
      this.add(m); this.buckets.push({ mesh: m, t0, t2 });
    }
  }
  /** Show only buckets alive at world time wt. */
  tick(wt: number) { for (const b of this.buckets) b.mesh.visible = wt >= b.t0 - 1e-3 && wt < b.t2; }
  static material(U: VoxelUniforms) {
    const hit = FlightBatch.mats.get(U); if (hit) return hit;
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    mat.defines = { VOX_CUTOUT: '' };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${GLSL_FLIGHT}`)
        .replace('#include <beginnormal_vertex>', `${POSE_BODY}\nvec3 objectNormal = fqrot(fq, normal);`)
        .replace('#include <begin_vertex>', VERT_BODY);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAG_PARS}\nuniform vec3 uGlowCol; varying float vGlow;`)
        .replace('#include <map_fragment>', FRAG_MAP)
        .replace('#include <emissivemap_fragment>', `${FRAG_EMIS}\ntotalEmissiveRadiance += uGlowCol * vGlow + diffuseColor.rgb * vGlow * 2.0;`)
        .replace('#include <lights_fragment_end>', FRAG_LIGHTS)
        .replace('#include <opaque_fragment>', SAT_FRAG);
    };
    mat.customProgramCacheKey = () => 'vox-flight';
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depth.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${GLSL_FLIGHT}`).replace('#include <begin_vertex>', POSE_BODY + VERT_BODY);
    };
    depth.customProgramCacheKey = () => 'vox-flight-d';
    const r = { mat, depth }; FlightBatch.mats.set(U, r); return r;
  }
  disposeGeometry() { for (const b of this.buckets) { for (const n of ['aP0', 'aP1', 'aQ0', 'aQ1', 'aT', 'aPar', 'aAx', 'aTA', 'aTB', 'aLt']) b.mesh.geometry.deleteAttribute(n); b.mesh.geometry.dispose(); } }
}
