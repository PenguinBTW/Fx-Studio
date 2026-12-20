// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Instanced props: MC-style lanterns (6x7 px body + cap, glowing, per-instance ignite time + sway), hanging chains
// (crossed cutout quads) and sky lanterns (rising paper lanterns, closed-form motion). All stateless in uTime.
import * as THREE from 'three';

const PX = 1 / 16;

function lanternTex() {
  const d = new Uint8Array(16 * 16 * 4), e = new Uint8Array(16 * 16 * 4);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const i = (y * 16 + x) * 4; let c = [43, 45, 51], g = [0, 0, 0];
    const body = y >= 3 && y <= 13 && x >= 2 && x <= 13;
    if (body) { const k = (y - 3) / 10; c = [255, 214 - k * 40, 122 - k * 60]; g = [255, 190 - k * 50, 90 - k * 50]; if (x === 2 || x === 13 || y === 3 || y === 13 || x === 7 || x === 8) { c = [58, 61, 68]; g = [0, 0, 0]; } }
    d[i] = c[0]!; d[i + 1] = c[1]!; d[i + 2] = c[2]!; d[i + 3] = 255; e[i] = g[0]!; e[i + 1] = g[1]!; e[i + 2] = g[2]!; e[i + 3] = 255;
  }
  const mk = (a: Uint8Array) => { const t = new THREE.DataTexture(a, 16, 16); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return [mk(d), mk(e)] as const;
}

export interface LanternDef { x: number; y: number; z: number; /** ignite time (song s); -1 = always lit */ t: number; hang?: boolean; scale?: number }

export class Lanterns {
  mesh: THREE.InstancedMesh;
  u = { uTime: { value: 0 }, uGain: { value: 3.2 }, uSway: { value: 1 } };
  constructor(defs: LanternDef[]) {
    const g = new THREE.BoxGeometry(6 * PX, 7 * PX, 6 * PX); g.translate(0, 3.5 * PX, 0);
    const cap = new THREE.BoxGeometry(4 * PX, 2 * PX, 4 * PX); cap.translate(0, 8 * PX, 0);
    const geo = mergeBoxes([g, cap]);
    const ig = new Float32Array(defs.length), ph = new Float32Array(defs.length);
    defs.forEach((d, i) => { ig[i] = d.t; ph[i] = (i * 0.618) % 1; });
    geo.setAttribute('aIg', new THREE.InstancedBufferAttribute(ig, 1));
    geo.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1));
    const [map, em] = lanternTex();
    const mat = new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aIg; attribute float aPh; uniform float uTime, uSway; varying float vOn;')
        .replace('#include <begin_vertex>', `vec3 transformed = position;
float sw = sin(uTime * 2.1 + aPh * 6.28) * 0.06 * uSway; transformed.x += sw * (transformed.y - 0.6); 
vOn = aIg < 0.0 ? 1.0 : smoothstep(aIg, aIg + 0.08, uTime) * (1.0 + 2.0 * exp(-max(uTime - aIg, 0.0) * 6.0) * step(aIg, uTime));`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGain; varying float vOn;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uGain * vOn;');
    };
    mat.customProgramCacheKey = () => 'lmc-lantern';
    this.mesh = new THREE.InstancedMesh(geo, mat, defs.length);
    const m = new THREE.Matrix4();
    defs.forEach((d, i) => { const s = d.scale ?? 1; m.makeScale(s, s, s).setPosition(d.x + 0.5, d.y, d.z + 0.5); this.mesh.setMatrixAt(i, m); });
    this.mesh.castShadow = false; this.mesh.receiveShadow = false; this.mesh.frustumCulled = false;
  }
}

export interface ChainDef { x: number; y0: number; y1: number; z: number }
export class Chains {
  mesh: THREE.InstancedMesh;
  constructor(defs: ChainDef[]) {
    const d = new Uint8Array(16 * 16 * 4);
    for (let y = 0; y < 16; y++) { const k = (y % 8) < 4; for (const x of k ? [6, 9] : [7, 8]) { const i = (y * 16 + x) * 4; const c = k ? 60 : 92; d[i] = c; d[i + 1] = c + 4; d[i + 2] = c + 12; d[i + 3] = 255; } if (y % 8 === 0 || y % 8 === 3) for (const x of [7, 8]) { const i = (y * 16 + x) * 4; d[i] = 74; d[i + 1] = 79; d[i + 2] = 88; d[i + 3] = 255; } }
    const tex = new THREE.DataTexture(d, 16, 16); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace; tex.wrapT = THREE.RepeatWrapping; tex.needsUpdate = true;
    const q1 = new THREE.PlaneGeometry(1, 1); const q2 = q1.clone(); q2.rotateY(Math.PI / 2);
    const geo = mergeBoxes([q1, q2]); geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.y *= instanceMatrix[1][1];\n#endif'); };
    mat.customProgramCacheKey = () => 'lmc-chain';
    this.mesh = new THREE.InstancedMesh(geo, mat, defs.length);
    const m = new THREE.Matrix4();
    defs.forEach((c, i) => { m.makeScale(1, c.y1 - c.y0, 1).setPosition(c.x + 0.5, c.y0, c.z + 0.5); this.mesh.setMatrixAt(i, m); });
    this.mesh.castShadow = true; this.mesh.frustumCulled = false;
  }
}

/** Rising paper sky lanterns over the city: closed-form rise + sway, warm emissive, flicker. */
export class SkyLanterns {
  mesh: THREE.InstancedMesh;
  u = { uTime: { value: 0 }, uGain: { value: 3.0 } };
  constructor(n: number, area: { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }, seed = 7) {
    const geo = new THREE.BoxGeometry(0.55, 0.7, 0.55);
    const s = new Float32Array(n * 4);
    let r = seed; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) { s[i * 4] = area.x0 + rnd() * (area.x1 - area.x0); s[i * 4 + 1] = area.z0 + rnd() * (area.z1 - area.z0); s[i * 4 + 2] = area.y0 + rnd() * (area.y1 - area.y0); s[i * 4 + 3] = rnd(); }
    geo.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4));
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: /* glsl */ `attribute vec4 aS; uniform float uTime; varying float vF; varying vec3 vN; varying float vY;
        void main() {
          float sp = 0.6 + aS.w * 0.9;
          vec3 p = vec3(aS.x + sin(uTime * 0.35 + aS.w * 20.0) * 1.5, aS.z + uTime * sp, aS.y + cos(uTime * 0.3 + aS.w * 13.0) * 1.5);
          float sc = 0.8 + aS.w * 0.8;
          vec3 q = position * sc; float a = uTime * 0.4 + aS.w * 6.0; q.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xz;
          vF = 0.75 + 0.25 * sin(uTime * (6.0 + aS.w * 5.0) + aS.w * 30.0); vN = normal; vY = position.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.0);
        }`,
      fragmentShader: /* glsl */ `uniform float uGain; varying float vF; varying vec3 vN; varying float vY;
        void main() { vec3 c = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.78, 0.4), smoothstep(-0.35, 0.3, vY)); float top = step(0.9, vN.y); gl_FragColor = vec4(c * uGain * vF * (1.0 - top * 0.7), 1.0); }`,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    const m = new THREE.Matrix4(); for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, m);
    this.mesh.frustumCulled = false;
  }
}

/** Merge non-indexed copies of simple geometries (same attributes). */
export function mergeBoxes(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const parts = gs.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const arrs = parts.map((p) => p.getAttribute(name) as THREE.BufferAttribute);
    const n = arrs.reduce((s, a) => s + a.array.length, 0), sz = arrs[0]!.itemSize;
    const buf = new Float32Array(n); let o = 0; for (const a of arrs) { buf.set(a.array as Float32Array, o); o += a.array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(buf, sz));
  }
  return out;
}
