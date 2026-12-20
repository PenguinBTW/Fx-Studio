// Mixed-media 3D line art in the voxel world: camera-facing thick segments (blueprint wireframes that draw
// themselves ahead of a build, sparkle hearts drawn around characters, halo rings) revealed along their length by
// time and faded out later. Additive HDR (blooms), static buffers, pure f(world time).
import * as THREE from 'three';
import type { V3 } from '../core/math';

/** A segment: endpoints, reveal start (world t) of the first point, reveal duration, fade-out start. */
export interface RevealSeg { a: V3; b: V3; t0: number; dur: number; out: number }
export class RevealLines {
  mesh: THREE.Mesh;
  u = { uWT: { value: 0 }, uTime: { value: 0 }, uCol: { value: new THREE.Color(0.6, 0.9, 1.6) }, uWidth: { value: 0.07 }, uSparkle: { value: 0 } };
  constructor(segs: RevealSeg[], o: { color?: [number, number, number]; width?: number; sparkle?: number } = {}) {
    if (o.color) this.u.uCol.value.setRGB(...o.color); if (o.width) this.u.uWidth.value = o.width; if (o.sparkle) this.u.uSparkle.value = o.sparkle;
    const n = segs.length, A = new Float32Array(n * 4 * 3), Bp = new Float32Array(n * 4 * 3), S = new Float32Array(n * 4 * 2), T = new Float32Array(n * 4 * 3), idx: number[] = [];
    segs.forEach((s, i) => {
      for (let k = 0; k < 4; k++) { const v = i * 4 + k; A.set(s.a, v * 3); Bp.set(s.b, v * 3); S.set([k < 2 ? 0 : 1, k % 2 ? 1 : -1], v * 2); T.set([s.t0, s.dur, s.out], v * 3); }
      const v = i * 4; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('aB', new THREE.BufferAttribute(Bp, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 2)); g.setAttribute('aT', new THREE.BufferAttribute(T, 3)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `attribute vec3 aB; attribute vec2 aS; attribute vec3 aT; uniform float uWT, uWidth; varying float vA; varying float vAlong;
        void main() {
          float k = clamp((uWT - aT.x) / max(aT.y, 1e-3), 0.0, 1.0);
          vec3 a = position, b = mix(position, aB, k);
          vec3 p = mix(a, b, aS.x);
          vec3 vd = normalize(cameraPosition - p), dir = normalize(aB - position + 1e-5), side = normalize(cross(dir, vd));
          p += side * aS.y * uWidth * (1.0 + 0.004 * length(cameraPosition - p));
          vA = step(aT.x, uWT) * (1.0 - smoothstep(aT.z, aT.z + 0.35, uWT)) * (k > 0.0 ? 1.0 : 0.0); vAlong = aS.x * k;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `uniform vec3 uCol; uniform float uTime, uSparkle; varying float vA; varying float vAlong;
        void main() { if (vA <= 0.001) discard; float tw = 1.0 + uSparkle * (0.6 * sin(uTime * 23.0 + vAlong * 40.0)); gl_FragColor = vec4(uCol * vA * tw * (0.7 + 0.6 * vAlong), 1.0); }`,
    });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
  }
  update(t: number, wt = t) { this.u.uWT.value = wt; this.u.uTime.value = t; }
}
/** Box wireframe edges (12 segments) revealed starting at t0 over dur, out at `out`. */
export function boxEdges(min: V3, max: V3, t0: number, dur: number, out: number): RevealSeg[] {
  const c = (i: number): V3 => [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  return E.map(([a, b], i) => ({ a: c(a!), b: c(b!), t0: t0 + (i % 4) * dur * 0.08, dur, out }));
}
/** Polyline (e.g. a heart curve) drawn progressively from t0 over dur. */
export function curveSegs(pts: V3[], t0: number, dur: number, out: number): RevealSeg[] {
  const n = pts.length - 1; return pts.slice(0, -1).map((a, i) => ({ a, b: pts[i + 1]!, t0: t0 + (i / n) * dur, dur: dur / n, out }));
}
