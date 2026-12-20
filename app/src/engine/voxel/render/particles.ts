// Stateless GPU particles for voxel worlds (pos = f(time) per instance, static buffers): MC square pixels and soft
// glows. Additive kinds (sparks, embers, fireworks, trails, fireflies, glints) and alpha kinds (petals, snow, dust
// puffs / dust walls, debris bits, glass shards) render in two layers. Ambient fields (dust, snow, petals, fireflies)
// live in a box that wraps around a centre (follows the camera if you move it).
import * as THREE from 'three';

export const PK = { DUST: 0, SPARK: 1, SHARD: 2, PUFF: 3, FW: 4, TRAIL: 5, EMBER: 6, SNOW: 7, PETAL: 8, BIT: 9, FIREFLY: 10, CLOUD: 11 } as const;
const ALPHA_KINDS = new Set<number>([PK.SHARD, PK.PUFF, PK.SNOW, PK.PETAL, PK.BIT, PK.CLOUD]);
interface P { p: [number, number, number]; v: [number, number, number]; t0: number; life: number; size: number; kind: number; col: [number, number, number]; gain: number; seed: number }
export type BurstOpts = { speed: number; dir?: [number, number, number]; spread?: number; life: number; size: number; col: [number, number, number]; gain: number; jitter?: number };

export class VoxelParticles {
  private list: P[] = [];
  meshes: THREE.Mesh[] = [];
  u = { uTime: { value: 0 }, uWT: { value: 0 }, uSat: { value: 1 }, uScale: { value: 1 }, uWrapC: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3(1.2, 0, 0.4) }, uLight: { value: new THREE.Color(1, 1, 1) } };
  add(p: Omit<P, 'seed'> & { seed?: number }) { this.list.push({ seed: (this.list.length * 0.6180339) % 1, ...p }); }
  private rnd(seed: number) { let r = (Math.floor(Math.abs(seed)) % 2147483646) + 1; return () => ((r = (r * 16807) % 2147483647) / 2147483647); }
  /** Ambient field in a wrapping box around uWrapC: kind DUST / SNOW / PETAL / FIREFLY. */
  field(kind: number, n: number, box: [number, number, number], col: [number, number, number], gain = 1, size = 0.06, seed = 11) {
    const r = this.rnd(seed + this.list.length);
    for (let i = 0; i < n; i++) this.add({ p: [(r() - 0.5) * box[0], (r() - 0.5) * box[1], (r() - 0.5) * box[2]], v: [box[0], box[1], box[2]], t0: -1e5, life: 1e9, size: size * (0.55 + r() * 0.9), kind, col, gain: gain * (0.5 + r() * 0.8) });
  }
  /** Radial burst. dir = bias direction, spread 0..1 (1 = sphere). Times are world time. */
  burst(at: [number, number, number], t0: number, n: number, kind: number, o: BurstOpts) {
    const r = this.rnd(t0 * 1000 + at[0] * 13 + at[2] * 7 + this.list.length);
    const d = o.dir ?? [0, 1, 0], spread = o.spread ?? 1, j = o.jitter ?? 0.03;
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2, cz = r() * 2 - 1, sz = Math.sqrt(1 - cz * cz);
      const s: [number, number, number] = [sz * Math.cos(th), cz, sz * Math.sin(th)];
      const v = [d[0] * (1 - spread) + s[0] * spread, d[1] * (1 - spread) + s[1] * spread, d[2] * (1 - spread) + s[2] * spread];
      const L = Math.hypot(v[0]!, v[1]!, v[2]!) || 1, sp = o.speed * (0.35 + r() * 0.9);
      this.add({ p: [...at], v: [v[0]! / L * sp, v[1]! / L * sp, v[2]! / L * sp], t0: t0 + r() * j, life: o.life * (0.6 + r() * 0.7), size: o.size * (0.6 + r() * 0.8), kind, col: o.col, gain: o.gain * (0.6 + r() * 0.8) });
    }
  }
  /** Firework: rocket trail from `from` reaching `at` at t0, then a shell (+ a white inner shell). */
  firework(from: [number, number, number], at: [number, number, number], t0: number, col: [number, number, number], n = 160, speed = 16) {
    const rise = 0.7;
    for (let i = 0; i < 24; i++) { const k = i / 24; this.add({ p: [from[0] + (at[0] - from[0]) * k, from[1] + (at[1] - from[1]) * k * (2 - k), from[2] + (at[2] - from[2]) * k], v: [0, -0.5, 0], t0: t0 - rise * (1 - k), life: 0.45, size: 0.22, kind: PK.TRAIL, col: [1, 0.75, 0.45], gain: 6 }); }
    this.burst(at, t0, n, PK.FW, { speed, life: 1.9, size: 0.55, col, gain: 14 });
    this.burst(at, t0 + 0.02, Math.floor(n / 3), PK.FW, { speed: speed * 0.45, life: 1.4, size: 0.45, col: [1, 0.95, 0.8], gain: 12 });
  }
  build(): THREE.Mesh[] {
    const parts = [this.list.filter((p) => !ALPHA_KINDS.has(p.kind)), this.list.filter((p) => ALPHA_KINDS.has(p.kind))];
    this.meshes = parts.map((list, li) => {
      const n = Math.max(1, list.length), quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
      g.index = quad.index; g.setAttribute('position', quad.getAttribute('position'));
      const P0 = new Float32Array(n * 3), V0 = new Float32Array(n * 3), T = new Float32Array(n * 4), C = new Float32Array(n * 4), S = new Float32Array(n);
      list.forEach((p, i) => { P0.set(p.p, i * 3); V0.set(p.v, i * 3); T.set([p.t0, p.life, p.size, p.kind], i * 4); C.set([...p.col, p.gain], i * 4); S[i] = p.seed; });
      g.setAttribute('aP0', new THREE.InstancedBufferAttribute(P0, 3)); g.setAttribute('aV0', new THREE.InstancedBufferAttribute(V0, 3));
      g.setAttribute('aT', new THREE.InstancedBufferAttribute(T, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4)); g.setAttribute('aSd', new THREE.InstancedBufferAttribute(S, 1));
      g.instanceCount = list.length;
      const mat = new THREE.ShaderMaterial({
        uniforms: this.u, transparent: true, depthWrite: false, blending: li === 0 ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: /* glsl */ `
          attribute vec3 aP0, aV0; attribute vec4 aT, aC; attribute float aSd;
          uniform float uTime, uWT, uScale; uniform vec3 uWrapC, uWind; varying vec4 vC; varying vec2 vQ; varying float vK; varying float vA; varying float vRot;
          void main() {
            float kind = aT.w; vec3 p = aP0; float a = 1.0; float sz = aT.z * uScale; vRot = 0.0;
            if (kind < 0.5 || (kind > 6.5 && kind < 8.5) || (kind > 9.5 && kind < 10.5)) { // ambient wrapping fields
              float s = aSd * 40.0; vec3 box = aV0; vec3 q = aP0;
              if (kind < 0.5) q += vec3(sin(uTime * 0.31 + s) * 0.9 + sin(uTime * 0.13 + s * 1.7) * 1.4, sin(uTime * 0.23 + s * 2.3) * 0.6 + uTime * 0.05, cos(uTime * 0.27 + s * 1.1) * 0.9);
              else if (kind < 7.5) q += vec3(sin(uTime * 0.7 + s) * 0.6 + uWind.x * uTime * 0.4, -uTime * (1.2 + aSd * 0.8), cos(uTime * 0.5 + s) * 0.6 + uWind.z * uTime * 0.4);
              else if (kind < 8.5) { q += vec3(uWind.x * uTime * (0.8 + aSd), -uTime * (0.5 + aSd * 0.4) + sin(uTime * 1.3 + s) * 0.4, uWind.z * uTime + cos(uTime * 1.1 + s) * 0.8); vRot = uTime * (1.5 + aSd * 3.0) + s; }
              else q += vec3(sin(uTime * 0.9 + s) * 1.2, sin(uTime * 1.3 + s * 1.7) * 0.6, cos(uTime * 0.8 + s * 1.3) * 1.2);
              q = mod(q - uWrapC + box * 0.5, box) - box * 0.5 + uWrapC;
              p = q;
              a = kind < 0.5 ? 0.55 + 0.45 * sin(uTime * (1.5 + aSd * 3.0) + s) : kind > 9.5 ? pow(0.5 + 0.5 * sin(uTime * (2.0 + aSd * 3.0) + s), 3.0) : 1.0;
              float dc = length(p - uWrapC) / (length(box) * 0.5); a *= 1.0 - smoothstep(0.75, 1.0, dc);
            } else {
              float tau = uWT - aT.x; float life = aT.y;
              if (tau < 0.0 || tau > life) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); return; }
              float k = kind < 1.5 ? 2.2 : kind < 2.5 ? 0.8 : kind < 3.5 ? 3.5 : kind < 4.5 ? 1.6 : kind < 5.5 ? 0.5 : kind < 9.5 ? 0.6 : 1.2;
              float g = kind < 1.5 ? 14.0 : kind < 2.5 ? 22.0 : kind < 3.5 ? -0.6 : kind < 4.5 ? 3.2 : kind < 5.5 ? 0.0 : kind < 9.5 ? 26.0 : -0.25;
              float s = (1.0 - exp(-k * tau)) / k;
              p += aV0 * s - vec3(0.0, g, 0.0) * tau * tau * 0.5;
              float u = tau / life;
              a = (1.0 - u) * (1.0 - u);
              if (kind > 3.5 && kind < 4.5) { a = (1.0 - smoothstep(0.55, 1.0, u)) * (0.75 + 0.25 * sin(tau * 40.0 + aSd * 60.0)); sz *= 1.0 - u * 0.5; }
              if (kind > 2.5 && kind < 3.5) { sz *= 1.0 + u * 2.5; a = (1.0 - u) * 0.55; }
              if (kind > 10.5) { sz *= 1.0 + u * 1.8; a = smoothstep(0.0, 0.08, u) * (1.0 - u) * 0.5; }
              if (kind > 1.5 && kind < 2.5 || kind > 8.5 && kind < 9.5) { vRot = tau * (4.0 + aSd * 8.0); a = 1.0 - smoothstep(0.8, 1.0, u); }
            }
            vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
            vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
            vec2 q2 = position.xy; float cr = cos(vRot), sr = sin(vRot); q2 = vec2(cr * q2.x - sr * q2.y, sr * q2.x + cr * q2.y);
            vec3 wp = p + (right * q2.x + up * q2.y) * sz;
            vC = aC; vQ = position.xy * 2.0; vK = kind; vA = a;
            gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
          }`,
        fragmentShader: /* glsl */ `uniform float uSat; uniform vec3 uLight; varying vec4 vC; varying vec2 vQ; varying float vK; varying float vA;
          void main() {
            float m;
            if (vK < 0.5 || (vK > 4.5 && vK < 5.5) || (vK > 9.5 && vK < 10.5) || (vK > 2.5 && vK < 3.5) || vK > 10.5) m = exp(-dot(vQ, vQ) * 3.0);
            else if (vK > 7.5 && vK < 8.5) { vec2 q = abs(vQ); m = step(q.x + q.y * 0.6, 0.8); }
            else { vec2 q = abs(vQ); m = step(max(q.x, q.y), 0.8); }
            vec3 c = vC.rgb * vC.a;
            float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);
            ${li === 0 ? 'gl_FragColor = vec4(c * vA * m, 1.0);' : 'if (m * vA < 0.02) discard; gl_FragColor = vec4(c * uLight, vA * m);'}
          }`,
      });
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = li === 0 ? 6 : 5;
      return mesh;
    });
    return this.meshes;
  }
}
