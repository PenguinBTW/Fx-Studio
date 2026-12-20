// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Stateless GPU particles (pos = f(uTime) per instance): MC-style square pixels and soft glows for dust motes,
// spark bursts, glass shards, dust puffs and fireworks (rocket trail + shell burst with drag, gravity, crackle).
import * as THREE from 'three';

export const KIND = { DUST: 0, SPARK: 1, SHARD: 2, PUFF: 3, FW: 4, TRAIL: 5, EMBER: 6 } as const;

interface P { p: [number, number, number]; v: [number, number, number]; t0: number; life: number; size: number; kind: number; col: [number, number, number]; gain: number; seed: number }

export class Particles {
  private list: P[] = [];
  mesh: THREE.Mesh | null = null;
  u = { uTime: { value: 0 }, uFreeze: { value: 0 }, uSat: { value: 1 }, uScale: { value: 1 }, uBeamO: { value: new THREE.Vector3(0, -1e4, 0) }, uBeamD: { value: new THREE.Vector3(0, 1, 0) }, uBeamK: { value: 0 } };
  add(p: Omit<P, 'seed'> & { seed?: number }) { this.list.push({ seed: this.list.length * 0.6180339 % 1, ...p }); }

  /** Floating dust motes in a box (always alive: life huge, slow curl drift handled in the shader). */
  dust(n: number, box: [number, number, number, number, number, number], col: [number, number, number], gain = 1, size = 0.05) {
    let r = 11 + this.list.length; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) this.add({ p: [box[0] + rnd() * (box[3] - box[0]), box[1] + rnd() * (box[4] - box[1]), box[2] + rnd() * (box[5] - box[2])], v: [0, 0, 0], t0: -100, life: 1e4, size: size * (0.5 + rnd()), kind: KIND.DUST, col, gain: gain * (0.4 + rnd() * 0.9) });
  }
  /** Radial burst (sparks, shards, puffs). dir = bias direction, spread 0..1 (1 = sphere). */
  burst(at: [number, number, number], t0: number, n: number, kind: number, o: { speed: number; dir?: [number, number, number]; spread?: number; life: number; size: number; col: [number, number, number]; gain: number }) {
    let r = Math.floor(t0 * 1000 + at[0] * 13 + at[2] * 7) % 2147483646 + 1; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    const d = o.dir ?? [0, 1, 0], spread = o.spread ?? 1;
    for (let i = 0; i < n; i++) {
      const th = rnd() * Math.PI * 2, cz = rnd() * 2 - 1, sz = Math.sqrt(1 - cz * cz);
      const s: [number, number, number] = [sz * Math.cos(th), cz, sz * Math.sin(th)];
      const v: [number, number, number] = [d[0] * (1 - spread) + s[0] * spread, d[1] * (1 - spread) + s[1] * spread, d[2] * (1 - spread) + s[2] * spread];
      const L = Math.hypot(v[0], v[1], v[2]) || 1, sp = o.speed * (0.35 + rnd() * 0.9);
      this.add({ p: [...at], v: [v[0] / L * sp, v[1] / L * sp, v[2] / L * sp], t0: t0 + rnd() * 0.03, life: o.life * (0.6 + rnd() * 0.7), size: o.size * (0.6 + rnd() * 0.8), kind, col: o.col, gain: o.gain * (0.6 + rnd() * 0.8) });
    }
  }
  /** Firework: rocket trail from `from` reaching `at` at t0, then a spherical shell. */
  firework(from: [number, number, number], at: [number, number, number], t0: number, col: [number, number, number], n = 140, speed = 16) {
    const rise = 0.75;
    for (let i = 0; i < 26; i++) {
      const k = i / 26, tt = t0 - rise * (1 - k);
      this.add({ p: [from[0] + (at[0] - from[0]) * k, from[1] + (at[1] - from[1]) * k * (2 - k), from[2] + (at[2] - from[2]) * k], v: [0, -0.5, 0], t0: tt, life: 0.45, size: 0.22, kind: KIND.TRAIL, col: [1, 0.75, 0.45], gain: 6 });
    }
    this.burst(at, t0, n, KIND.FW, { speed, life: 1.9, size: 0.55, col, gain: 14 });
    this.burst(at, t0 + 0.02, Math.floor(n / 3), KIND.FW, { speed: speed * 0.45, life: 1.4, size: 0.45, col: [1, 0.95, 0.8], gain: 12 });
  }

  build() {
    const n = this.list.length;
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index; g.setAttribute('position', quad.getAttribute('position'));
    const P0 = new Float32Array(n * 3), V0 = new Float32Array(n * 3), T = new Float32Array(n * 4), C = new Float32Array(n * 4), S = new Float32Array(n);
    this.list.forEach((p, i) => { P0.set(p.p, i * 3); V0.set(p.v, i * 3); T.set([p.t0, p.life, p.size, p.kind], i * 4); C.set([...p.col, p.gain], i * 4); S[i] = p.seed; });
    g.setAttribute('aP0', new THREE.InstancedBufferAttribute(P0, 3)); g.setAttribute('aV0', new THREE.InstancedBufferAttribute(V0, 3));
    g.setAttribute('aT', new THREE.InstancedBufferAttribute(T, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4));
    g.setAttribute('aSd', new THREE.InstancedBufferAttribute(S, 1));
    g.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aP0, aV0; attribute vec4 aT, aC; attribute float aSd;
        uniform float uTime, uScale; uniform vec3 uBeamO, uBeamD; uniform float uBeamK; varying vec4 vC; varying vec2 vQ; varying float vK; varying float vA;
        void main() {
          float tau = uTime - aT.x; float life = aT.y; float kind = aT.w;
          vec3 p = aP0; float a = 1.0; float sz = aT.z * uScale;
          if (kind < 0.5) { // dust: curl-ish drift, twinkle
            float s = aSd * 40.0;
            p += vec3(sin(uTime * 0.31 + s) * 0.9 + sin(uTime * 0.13 + s * 1.7) * 1.4, sin(uTime * 0.23 + s * 2.3) * 0.6 + uTime * 0.05, cos(uTime * 0.27 + s * 1.1) * 0.9);
            a = 0.55 + 0.45 * sin(uTime * (1.5 + aSd * 3.0) + s);
            vec3 bo = p - uBeamO; float along = dot(bo, uBeamD); float db = length(bo - uBeamD * along);
            a *= 1.0 + uBeamK * 6.0 * exp(-db * db / 1.6) * step(0.0, along);
          } else {
            if (tau < 0.0 || tau > life) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); return; }
            float k = kind < 1.5 ? 2.2 : kind < 2.5 ? 1.2 : kind < 3.5 ? 3.5 : kind < 4.5 ? 1.6 : kind < 5.5 ? 0.5 : 1.0;
            float g = kind < 1.5 ? 14.0 : kind < 2.5 ? 18.0 : kind < 3.5 ? -0.6 : kind < 4.5 ? 3.2 : kind < 5.5 ? 0.0 : 1.5;
            float s = (1.0 - exp(-k * tau)) / k;
            p += aV0 * s - vec3(0.0, g, 0.0) * tau * tau * 0.5;
            float u = tau / life;
            a = (1.0 - u) * (1.0 - u);
            if (kind > 3.5 && kind < 4.5) { a = (1.0 - smoothstep(0.55, 1.0, u)) * (0.75 + 0.25 * sin(tau * 40.0 + aSd * 60.0)); sz *= 1.0 - u * 0.5; }
            if (kind > 2.5 && kind < 3.5) { sz *= 1.0 + u * 2.5; a = (1.0 - u) * 0.6; }
          }
          vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vec3 wp = p + (right * position.x + up * position.y) * sz;
          vC = aC; vQ = position.xy * 2.0; vK = kind; vA = a;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }`,
      fragmentShader: /* glsl */ `uniform float uSat; varying vec4 vC; varying vec2 vQ; varying float vK; varying float vA;
        void main() {
          float m;
          if (vK < 0.5 || (vK > 4.5 && vK < 5.5)) m = exp(-dot(vQ, vQ) * 3.0);
          else { vec2 q = abs(vQ); m = step(max(q.x, q.y), 0.8); }
          vec3 c = vC.rgb * vC.a * vA * m;
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          gl_FragColor = vec4(mix(vec3(l), c, uSat), 1.0);
        }`,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    return this.mesh;
  }
}
