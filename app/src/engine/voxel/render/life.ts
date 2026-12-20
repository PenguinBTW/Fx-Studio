// Ambient life, closed form on the GPU (static instance buffers, pure f(time)): flocks of birds / bats / butterflies /
// bees circling or drifting around a centre that can SCATTER from a point at a time (pigeons bursting off a falling
// tower), and rising paper sky lanterns.
import * as THREE from 'three';

export interface FlockOpts {
  kind: 'bird' | 'bat' | 'butterfly' | 'bee';
  n: number; centre: [number, number, number];
  radius: [number, number]; height: [number, number]; speed?: number;
  colors?: number[];
  /** scatter: origin + time (world clock) + speed */
  scatter?: { at: [number, number, number]; t: number; speed?: number };
  seed?: number;
  size?: number;
}
export class Flock {
  mesh: THREE.Mesh;
  u = { uTime: { value: 0 }, uWT: { value: 0 }, uScatO: { value: new THREE.Vector3() }, uScatT: { value: 1e6 }, uScatV: { value: 16 } };
  constructor(o: FlockOpts) {
    const wing = o.kind === 'butterfly' ? 0.22 : o.kind === 'bee' ? 0.08 : o.kind === 'bat' ? 0.38 : 0.45;
    const sz = o.size ?? 1;
    // two wing quads hinged on the body axis (z forward) + a tiny body quad
    const pos = [0, 0, -0.12, -wing, 0, -0.05, -wing, 0, 0.1, 0, 0, 0.14, 0, 0, -0.12, wing, 0, -0.05, wing, 0, 0.1, 0, 0, 0.14].map((v) => v * sz);
    const side = [0, 1, 1, 0, 0, 1, 1, 0].map((v, i) => (i >= 4 ? v : -v));
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
    let s = (o.seed ?? 3) * 9973 + 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const A = new Float32Array(o.n * 4), Bv = new Float32Array(o.n * 4), C = new Float32Array(o.n * 3);
    const cols = (o.colors ?? (o.kind === 'butterfly' ? [0xf2a0d0, 0xfff0a0, 0xa0d8ff, 0xffffff] : o.kind === 'bee' ? [0xf2c43a] : o.kind === 'bat' ? [0x2a2430] : [0x3a3436, 0xe8e4dc, 0x6a6460])).map((h) => new THREE.Color(h));
    for (let i = 0; i < o.n; i++) {
      A.set([o.radius[0] + r() * (o.radius[1] - o.radius[0]), o.height[0] + r() * (o.height[1] - o.height[0]), r() * 6.283, (0.5 + r()) * (o.speed ?? 1) * (r() < 0.5 ? -1 : 1)], i * 4);
      Bv.set([r(), r(), r(), r()], i * 4); const c = cols[Math.floor(r() * cols.length)]!; C.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(Bv, 4)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(C, 3));
    g.instanceCount = o.n;
    if (o.scatter) { this.u.uScatO.value.set(...o.scatter.at); this.u.uScatT.value = o.scatter.t; this.u.uScatV.value = o.scatter.speed ?? 16; }
    const flap = o.kind === 'butterfly' ? 14 : o.kind === 'bee' ? 60 : o.kind === 'bat' ? 16 : 9, erratic = o.kind === 'butterfly' || o.kind === 'bee' ? 1 : 0;
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...this.u, uC: { value: new THREE.Vector3(...o.centre) }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } }, side: THREE.DoubleSide, fog: true,
      vertexShader: /* glsl */ `
        attribute float aSide; attribute vec4 aA; attribute vec4 aB; attribute vec3 aCol;
        uniform float uTime, uWT, uScatT, uScatV; uniform vec3 uC, uScatO; varying vec3 vCol; varying float vFogDepth;
        vec3 pathAt(float t) {
          float ang = aA.z + t * aA.w * (0.6 / max(aA.x, 1.0)) * 6.0;
          vec3 p = uC + vec3(cos(ang) * aA.x, aA.y + sin(t * (0.7 + aB.x) + aB.y * 6.0) * 1.5, sin(ang) * aA.x);
          ${erratic ? 'p += vec3(sin(t * 3.1 + aB.z * 20.0), sin(t * 2.3 + aB.w * 20.0) * 0.6, cos(t * 2.7 + aB.x * 20.0)) * 0.9;' : ''}
          return p;
        }
        void main() {
          float t = uTime; vec3 p = pathAt(t), q = pathAt(t + 0.05);
          if (uWT > uScatT) { float k = uWT - uScatT; vec3 p0 = pathAt(uScatT); vec3 d = normalize(p0 - uScatO + vec3(0.0, 4.0 + aB.x * 6.0, 0.0)); p = p0 + d * uScatV * (1.0 - exp(-k * 0.9)) / 0.9 + vec3(0.0, k * 2.0, 0.0); q = p + d; }
          vec3 fwd = normalize(q - p + vec3(1e-4)); vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd)); vec3 up = cross(fwd, right);
          float fl = sin(uTime * ${flap.toFixed(1)} * (0.8 + aB.y * 0.4) + aB.z * 6.28) * 0.9;
          vec3 lp = position; float sgn = sign(lp.x + 1e-5) * step(0.001, abs(lp.x));
          float c = cos(fl), s = sin(fl); vec3 w = vec3(lp.x * c, abs(lp.x) * s, lp.z);
          vec3 wp = p + right * w.x + up * w.y + fwd * w.z;
          vCol = aCol; vec4 mv = viewMatrix * vec4(wp, 1.0); vFogDepth = -mv.z; gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `uniform vec3 fogColor; uniform float fogDensity; varying vec3 vCol; varying float vFogDepth; void main() { float f = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth); gl_FragColor = vec4(mix(vCol * 0.9, fogColor, clamp(f, 0.0, 1.0)), 1.0); }`,
    });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false;
  }
  update(t: number, wt = t) { this.u.uTime.value = t; this.u.uWT.value = wt; }
}

/** Rising paper sky lanterns over an area (closed-form rise + sway, warm flicker). */
export class SkyLanterns {
  mesh: THREE.InstancedMesh;
  u = { uTime: { value: 0 }, uGain: { value: 3.2 }, uT0: { value: -1e6 } };
  constructor(n: number, area: { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }, o: { t0?: number; seed?: number } = {}) {
    const geo = new THREE.BoxGeometry(0.55, 0.7, 0.55);
    const s = new Float32Array(n * 4); let r = o.seed ?? 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) s.set([area.x0 + rnd() * (area.x1 - area.x0), area.z0 + rnd() * (area.z1 - area.z0), area.y0 + rnd() * (area.y1 - area.y0), rnd()], i * 4);
    geo.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4));
    this.u.uT0.value = o.t0 ?? -1e6;
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: /* glsl */ `attribute vec4 aS; uniform float uTime, uT0; varying float vF; varying float vY;
        void main() { float tt = max(0.0, uTime - uT0); float sp = 0.6 + aS.w * 0.9;
          vec3 p = vec3(aS.x + sin(uTime * 0.35 + aS.w * 20.0) * 1.5, aS.z + tt * sp, aS.y + cos(uTime * 0.3 + aS.w * 13.0) * 1.5);
          float sc = (0.8 + aS.w * 0.8) * step(uT0, uTime); vec3 q = position * sc; float a = uTime * 0.4 + aS.w * 6.0; q.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xz;
          vF = 0.75 + 0.25 * sin(uTime * (6.0 + aS.w * 5.0) + aS.w * 30.0); vY = position.y; gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.0); }`,
      fragmentShader: /* glsl */ `uniform float uGain; varying float vF; varying float vY; void main() { vec3 c = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.78, 0.4), smoothstep(-0.35, 0.3, vY)); gl_FragColor = vec4(c * uGain * vF, 1.0); }`,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, n); const m = new THREE.Matrix4(); for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, m); this.mesh.frustumCulled = false;
  }
  update(t: number) { this.u.uTime.value = t; }
}
