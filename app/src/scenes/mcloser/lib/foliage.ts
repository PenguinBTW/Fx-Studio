// Dense MC-style plant cover: crossed-quad billboards (grass tufts, tall grass, flowers, ferns, mushrooms, kelp) with our own
// pixel art, instanced and swaying in the wind (closed-form in time). Scatter them on the top faces of a VoxelWorld.
import * as THREE from 'three';
import type { VoxelWorld } from '../../mcmv/lib/voxel';

export const PL = { grass: 0, tall: 1, poppy: 2, dandelion: 3, tulip: 4, blue: 5, fern: 6, mushroomR: 7, mushroomB: 8, kelp: 9, deadBush: 10, pinkFlower: 11, lily: 12, coral: 13, cactusFlower: 14, berry: 15 } as const;
const N = 16;
let atlasTex: THREE.CanvasTexture | null = null;
function plantAtlas() {
  if (atlasTex) return atlasTex;
  const c = document.createElement('canvas'); c.width = 16 * N; c.height = 16; const g = c.getContext('2d')!;
  const px = (i: number, x: number, y: number, col: string) => { g.fillStyle = col; g.fillRect(i * 16 + x, y, 1, 1); };
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const blades = (i: number, cols: string[], n: number, hMin: number, hMax: number) => { for (let k = 0; k < n; k++) { const x = 1 + Math.floor(r() * 14), h = hMin + Math.floor(r() * (hMax - hMin)); for (let y = 0; y < h; y++) px(i, Math.min(15, Math.max(0, x + (y > h * 0.6 ? (r() < 0.5 ? -1 : 1) : 0))), 15 - y, cols[Math.floor(r() * cols.length)]!); } };
  const G = ['#5da83a', '#4f9531', '#6dbb45', '#3f8028'];
  blades(PL.grass, G, 14, 3, 9); blades(PL.tall, G, 18, 8, 16);
  const flower = (i: number, petal: string[], centre: string, h = 9) => { for (let y = 0; y < h; y++) px(i, 7, 15 - y, '#3f8028'); px(i, 6, 11, '#4f9531'); px(i, 8, 12, '#4f9531'); for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) px(i, 7 + dx!, 15 - h - 1 + dy!, petal[(Math.abs(dx! + dy!)) % petal.length]!); px(i, 7, 15 - h - 1, centre); };
  flower(PL.poppy, ['#e5352c', '#c42821'], '#2a1a12'); flower(PL.dandelion, ['#ffd23a', '#f2b81c'], '#ffe680', 7); flower(PL.tulip, ['#ff7aa8', '#ef5f92'], '#ff9cc0', 8);
  flower(PL.blue, ['#4f8fff', '#3a6fe0'], '#bcd6ff', 8); flower(PL.pinkFlower, ['#f7a8d8', '#e88ac4'], '#fff0fa', 6); flower(PL.lily, ['#ffffff', '#e8e8f0'], '#ffd23a', 7);
  blades(PL.fern, ['#3f8a35', '#2e6e27', '#4ea040'], 10, 6, 12);
  const mush = (i: number, cap: string, dot: string) => { for (let y = 0; y < 5; y++) px(i, 7, 15 - y, '#e8dcc8'); px(i, 8, 15 - 2, '#e8dcc8'); for (let x = 4; x <= 11; x++) for (let y = 5; y <= 7; y++) if (!(y === 7 && (x === 4 || x === 11))) px(i, x, 15 - y, cap); px(i, 6, 9, dot); px(i, 9, 8, dot); };
  mush(PL.mushroomR, '#d8322a', '#ffffff'); mush(PL.mushroomB, '#a0703c', '#c89a62');
  for (let y = 0; y < 16; y++) { px(PL.kelp, 7 + Math.round(Math.sin(y * 0.7)), 15 - y, '#3e8f4a'); if (y % 3 === 0) px(PL.kelp, 8 + Math.round(Math.sin(y * 0.7)), 15 - y, '#56b062'); }
  blades(PL.deadBush, ['#8a6a3a', '#a0804a'], 9, 4, 10);
  for (let k = 0; k < 6; k++) { const x = 3 + k * 2; for (let y = 0; y < 6 + (k % 3) * 2; y++) px(PL.coral, x + (y % 2), 15 - y, ['#ff6fae', '#ff9a50', '#6ff0d0'][k % 3]!); }
  for (let y = 0; y < 6; y++) px(PL.cactusFlower, 7, 15 - y, '#4e9a3a'); for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1]]) px(PL.cactusFlower, 7 + dx!, 9 + dy!, '#ff5fa8');
  blades(PL.berry, ['#2e6e27', '#3f8a35'], 10, 4, 8); for (let k = 0; k < 5; k++) px(PL.berry, 3 + k * 2, 10 + (k % 2), '#c8233a');
  atlasTex = new THREE.CanvasTexture(c); atlasTex.magFilter = THREE.NearestFilter; atlasTex.minFilter = THREE.NearestFilter; atlasTex.colorSpace = THREE.SRGBColorSpace;
  return atlasTex;
}

export class Plants {
  readonly mesh: THREE.InstancedMesh;
  readonly u = { uT: { value: 0 }, uWind: { value: 1 } };
  private n = 0;
  constructor(readonly cap = 20000) {
    const q1 = new THREE.PlaneGeometry(1, 1); q1.translate(0, 0.5, 0);
    const q2 = q1.clone(); q2.rotateY(Math.PI / 2);
    const geo = new THREE.BufferGeometry();
    const merge = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) => { for (const name of ['position', 'normal', 'uv']) { const A = a.getAttribute(name).array as Float32Array, Bv = b.getAttribute(name).array as Float32Array; const out = new Float32Array(A.length + Bv.length); out.set(A); out.set(Bv, A.length); geo.setAttribute(name, new THREE.BufferAttribute(out, name === 'uv' ? 2 : 3)); } const ia = a.getIndex()!.array, ib = b.getIndex()!.array, off = a.getAttribute('position').count; geo.setIndex([...ia, ...Array.from(ib, (v) => v + off)]); };
    q1.rotateY(Math.PI / 4); q2.rotateY(Math.PI / 4); merge(q1, q2);
    const kind = new Float32Array(cap), phase = new Float32Array(cap);
    geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(kind, 1)); geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
    const mat = new THREE.MeshStandardMaterial({ map: plantAtlas(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
    const u = this.u;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'attribute float aKind; attribute float aPhase; uniform float uT; uniform float uWind;\n' + sh.vertexShader
        .replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv = vec2((aKind + uv.x * 0.98 + 0.01) / ${N}.0, uv.y);`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n float sw = (sin(uT * 2.1 + aPhase * 6.28) * 0.12 + sin(uT * 3.7 + aPhase * 11.0) * 0.05) * uWind * position.y; transformed.x += sw; transformed.z += sw * 0.6;');
      sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = vec3(0.0, 1.0, 0.0);');
    };
    mat.customProgramCacheKey = () => 'mcplants';
    this.mesh = new THREE.InstancedMesh(geo, mat, cap); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
  }
  add(x: number, y: number, z: number, kind: number, scale = 1, phase = Math.random()) {
    if (this.n >= this.cap) return;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), phase * 6.28), new THREE.Vector3(scale, scale, scale));
    this.mesh.setMatrixAt(this.n, m);
    (this.mesh.geometry.getAttribute('aKind') as THREE.InstancedBufferAttribute).setX(this.n, kind);
    (this.mesh.geometry.getAttribute('aPhase') as THREE.InstancedBufferAttribute).setX(this.n, phase);
    this.n++; this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true; (this.mesh.geometry.getAttribute('aKind') as THREE.InstancedBufferAttribute).needsUpdate = true; (this.mesh.geometry.getAttribute('aPhase') as THREE.InstancedBufferAttribute).needsUpdate = true;
  }
  /** Scatter on every exposed top face of `w` whose block passes `on`, with probability `density`, picking kinds by weight. */
  scatter(w: VoxelWorld, box: [number, number, number, number, number, number], on: (b: any) => boolean, density: number, kinds: [number, number][], seed = 1, skip?: (x: number, z: number) => boolean) {
    let s = seed * 9973 + 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const tot = kinds.reduce((a, k) => a + k[1], 0);
    const [x0, y0, z0, x1, y1, z1] = box;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      if (skip?.(x, z)) continue;
      for (let y = y1; y >= y0; y--) {
        const b = w.get(x, y, z); if (!b) continue;
        if (on(b) && !w.has(x, y + 1, z) && r() < density) { let p = r() * tot, k = kinds[0]![0]; for (const [kk, wt] of kinds) { if ((p -= wt) <= 0) { k = kk; break; } } this.add(x + 0.5 + (r() - 0.5) * 0.4, y + 1, z + 0.5 + (r() - 0.5) * 0.4, k, 0.8 + r() * 0.5, r()); }
        break;
      }
    }
  }
}
