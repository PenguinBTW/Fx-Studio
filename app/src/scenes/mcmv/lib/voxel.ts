// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Voxel worlds: face-culled meshing with Minecraft-style vertex AO, GPU "assemble block by block" build animation,
// and an instanced animated-block layer (word blocks, falling blocks, flying debris).
import * as THREE from 'three';
import { atlas, tileUV, isCutout, isEmissive, T, COLS } from './atlas';

export interface BlockDef { top: number; side: number; bottom: number; glow?: number }
export const B: Record<string, BlockDef> = {};
const reg = (name: string, top: number, side = top, bottom = top, glow?: number) => (B[name] = { top, side, bottom, glow });
reg('grass', T.grassTop, T.grassSide, T.dirt); reg('dirt', T.dirt); reg('stone', T.stone); reg('cobble', T.cobble);
reg('planks', T.planks); reg('log', T.logTop, T.logSide, T.logTop); reg('leaves', T.leaves); reg('sand', T.sand);
reg('water', T.water); reg('glass', T.glass); reg('snow', T.snow, T.snowSide, T.dirt); reg('snowBlock', T.snow); reg('ice', T.ice);
reg('brick', T.brick); reg('roof', T.roof); reg('paper', T.paper); reg('inkPaper', T.inkPaper); reg('gold', T.gold);
reg('lantern', T.lantern, T.lantern, T.lantern, 2.2); reg('glow', T.glow, T.glow, T.glow, 2.0); reg('darkStone', T.darkStone);
reg('coralPink', T.coralPink); reg('coralTeal', T.coralTeal); reg('coralGold', T.coralGold); reg('blossom', T.blossom);
reg('mossStone', T.mossStone); reg('copper', T.copper); reg('copperGreen', T.copperGreen); reg('clock', T.clockFace, T.clockFace, T.clockFace, 1.2);
reg('gear', T.gear); reg('flowersR', T.flowerRed, T.grassSide, T.dirt); reg('flowersY', T.flowerYellow, T.grassSide, T.dirt);
reg('rail', T.rail, T.planks, T.planks); reg('path', T.path, T.dirt, T.dirt); reg('crystal', T.crystal, T.crystal, T.crystal, 2.4);
reg('aurora', T.aurora, T.aurora, T.aurora, 2.5); reg('sandStone', T.sandStone); reg('kelp', T.kelp);
for (const w of ['White', 'Red', 'Pink', 'Yellow', 'Teal', 'Amber', 'Navy', 'Lilac']) reg('wool' + w, (T as any)['wool' + w]);

const K = (x: number, y: number, z: number) => ((x + 1024) * 2048 + (y + 1024)) * 2048 + (z + 1024);

/** Shared build-animation uniforms. t = seconds on the build clock; blocks at distance d from origin land at d/speed. */
export interface BuildU { uBT: { value: number }; uBO: { value: THREE.Vector3 }; uBS: { value: number }; uBJ: { value: number }; uBH: { value: number }; uBD: { value: number }; uBDir: { value: number }; uBMode: { value: number }; uBSrc: { value: THREE.Vector3 }; uBAxis: { value: THREE.Vector3 }; uBGlow: { value: number } }
export const buildUniforms = (): BuildU => ({ uBT: { value: 1e6 }, uBO: { value: new THREE.Vector3() }, uBS: { value: 20 }, uBJ: { value: 0.6 }, uBH: { value: 14 }, uBD: { value: 0.55 }, uBDir: { value: 1 }, uBMode: { value: 0 }, uBSrc: { value: new THREE.Vector3(0, 30, 0) }, uBAxis: { value: new THREE.Vector3(1, 0, 0) }, uBGlow: { value: 0 } });

// build modes: 0 drop (fly in from above, original), 1 STREAM (blocks spiral out of uBSrc along a bezier arc into their slot, glowing in
// flight), 2 SCAN (blocks pop in with overshoot as a plane sweeps along uBAxis), 3 SHOCKWAVE (built blocks bob up in a ring moving out
// from uBO; uBT = seconds since the wave). vFly drives an emissive flight glow when uBGlow > 0.
const BUILD_VS = /* glsl */ `
attribute vec3 aCenter;
uniform float uBT; uniform vec3 uBO; uniform float uBS; uniform float uBJ; uniform float uBH; uniform float uBD; uniform float uBDir; uniform float uBMode; uniform vec3 uBSrc; uniform vec3 uBAxis;
varying float vFly;
float h31(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 buildXform(vec3 pos){
  vec3 rel = pos - aCenter;
  float dl = length(aCenter - uBO);
  vFly = 0.0;
  if (uBMode > 2.5) { float ring = exp(-pow(dl - uBT * uBS, 2.0) * 0.35) * exp(-uBT * 0.8); vFly = ring; return pos + vec3(0.0, ring * uBH, 0.0); }
  float d = uBMode > 1.5 ? dot(aCenter - uBO, normalize(uBAxis)) / uBS + h31(aCenter) * uBJ * 0.15 : dl / uBS + h31(aCenter) * uBJ * clamp(dl / 6.0, 0.0, 1.0);
  float k = clamp((uBT - d) / uBD, 0.0, 1.0);
  float e = 1.0 - pow(1.0 - k, 3.0);
  vFly = (k > 0.0 && k < 1.0) ? (1.0 - k) : 0.0;
  if (uBMode > 1.5) { float s2 = max(0.0001, e + sin(k * 3.14159) * 0.35); return aCenter + rel * s2; }
  if (uBMode > 0.5) {
    float h = h31(aCenter + 7.7);
    vec3 src = uBSrc + vec3(cos(h * 40.0), sin(h * 23.0) * 0.5, sin(h * 40.0)) * (2.0 + h * 5.0);
    vec3 mid = mix(src, aCenter, 0.5) + vec3(0.0, 6.0 + h * 14.0, 0.0);
    vec3 p = mix(mix(src, mid, e), mix(mid, aCenter, e), e);
    float ang = (1.0 - e) * 9.0 * (1.0 + h);
    p.xz += vec2(cos(ang), sin(ang)) * (1.0 - e) * (2.0 + h * 3.0);
    float s3 = k <= 0.0 ? 0.0001 : 0.35 + 0.65 * e + sin(k * 3.14159) * 0.2;
    float spin3 = (1.0 - e) * 10.0 * (h - 0.5); float c3 = cos(spin3), n3 = sin(spin3); rel.xz = mat2(c3, -n3, n3, c3) * rel.xz; rel.xy = mat2(c3, -n3, n3, c3) * rel.xy;
    return p + rel * s3;
  }
  float back = k < 1.0 ? sin(k * 3.14159) * 0.12 : 0.0;
  float s = max(e, 0.0001);
  float spin = (1.0 - e) * (h31(aCenter + 3.1) - 0.5) * 4.0;
  float c = cos(spin), sn = sin(spin);
  rel.xz = mat2(c, -sn, sn, c) * rel.xz;
  return aCenter + rel * (s + back) + vec3(0.0, (1.0 - e) * uBH * uBDir, 0.0);
}
`;

function patchBuild(mat: THREE.Material, U: BuildU) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = BUILD_VS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = buildXform(transformed);');
    sh.fragmentShader = 'uniform float uBGlow; varying float vFly;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += (diffuseColor.rgb * 2.5 + vec3(1.0, 0.85, 0.6)) * vFly * uBGlow;');
  };
  mat.customProgramCacheKey = () => 'mcbuild2';
}

export function blockMaterials(U: BuildU) {
  const A = atlas();
  const opaque = new THREE.MeshStandardMaterial({ map: A.map, emissiveMap: A.emissive, emissive: 0xffffff, emissiveIntensity: 1.6, vertexColors: true, roughness: 0.92, metalness: 0 });
  const cutout = new THREE.MeshStandardMaterial({ map: A.map, emissiveMap: A.emissive, emissive: 0xffffff, emissiveIntensity: 1.6, vertexColors: true, roughness: 0.9, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ map: A.map, vertexColors: true, roughness: 0.05, metalness: 0, transparent: true, depthWrite: false, side: THREE.FrontSide });
  for (const m of [opaque, cutout, glass]) patchBuild(m, U);
  return { opaque, cutout, glass };
}

// face table: normal, 4 corners (CCW from outside), uv order
const FACES: { n: [number, number, number]; c: [number, number, number][]; which: 'top' | 'side' | 'bottom' }[] = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], which: 'side' },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], which: 'side' },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], which: 'top' },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], which: 'bottom' },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], which: 'side' },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], which: 'side' },
];

export class VoxelWorld {
  private m = new Map<number, BlockDef>();
  readonly U = buildUniforms();
  set(x: number, y: number, z: number, b: BlockDef | null) { const k = K(x, y, z); if (b) this.m.set(k, b); else this.m.delete(k); }
  get(x: number, y: number, z: number) { return this.m.get(K(x, y, z)); }
  has(x: number, y: number, z: number) { return this.m.has(K(x, y, z)); }
  fill(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, b: BlockDef | null) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, b);
  }
  get size() { return this.m.size; }
  /** fully enclosed by 26 solid neighbours (never visible, even mid-build) */
  private buried(x: number, y: number, z: number) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if ((a || b || c) && !this.solid(x + a, y + b, z + c)) return false; return y < 9; }
  private solid(x: number, y: number, z: number) { const b = this.get(x, y, z); return !!b && !isCutout(b.side); }

  /** Build meshes (opaque / cutout / glass). `offset` shifts the whole world. */
  build(offset = new THREE.Vector3(), cull = true): THREE.Group {
    const buf = { opaque: new Buf(), cutout: new Buf(), glass: new Buf() };
    for (const [k, b] of this.m) {
      const z = (k % 2048) - 1024, y = (Math.floor(k / 2048) % 2048) - 1024, x = Math.floor(k / (2048 * 2048)) - 1024;
      const cut = isCutout(b.side);
      const kind = b.side === T.glass || b.side === T.water ? 'glass' : cut ? 'cutout' : 'opaque';
      for (const f of FACES) {
        const nx = x + f.n[0], ny = y + f.n[1], nz = z + f.n[2];
        const nb = this.get(nx, ny, nz);
        if (cull && nb && (!isCutout(nb.side) || (cut && nb === b))) continue;
        if (!cull && nb && this.buried(x, y, z)) continue;
        const tile = b[f.which];
        const uv = tileUV(tile);
        const out = buf[kind];
        const ao: number[] = [];
        for (const c of f.c) {
          // AO from the 3 neighbours around this vertex in the face plane (tangent axes u, v)
          const ax = f.n[0] !== 0 ? 0 : f.n[1] !== 0 ? 1 : 2;
          const u = (ax + 1) % 3, v = (ax + 2) % 3;
          const du = c[u]! * 2 - 1, dv = c[v]! * 2 - 1;
          const q = [nx, ny, nz];
          const at = (iu: number, iv: number) => { const p = [...q] as number[]; p[u] = p[u]! + iu; p[v] = p[v]! + iv; return this.solid(p[0]!, p[1]!, p[2]!); };
          const s1 = at(du, 0), s2 = at(0, dv), cr = at(du, dv);
          const occ = s1 && s2 ? 3 : (s1 ? 1 : 0) + (s2 ? 1 : 0) + (cr ? 1 : 0);
          ao.push([1, 0.78, 0.6, 0.45][occ]!);
        }
        const shade = f.n[1] === 1 ? 1 : f.n[1] === -1 ? 0.55 : f.n[0] !== 0 ? 0.8 : 0.88;
        out.quad(x + offset.x, y + offset.y, z + offset.z, f, uv, ao.map((a) => a * shade), ao[0]! + ao[2]! < ao[1]! + ao[3]!);
      }
    }
    const mats = blockMaterials(this.U);
    const g = new THREE.Group();
    for (const [kind, bf] of Object.entries(buf)) {
      if (!bf.pos.length) continue;
      const mesh = new THREE.Mesh(bf.geometry(), (mats as any)[kind]);
      mesh.castShadow = kind !== 'glass'; mesh.receiveShadow = true;
      if (kind === 'glass') mesh.renderOrder = 2;
      g.add(mesh);
    }
    return g;
  }
}

class Buf {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; cen: number[] = []; idx: number[] = [];
  quad(x: number, y: number, z: number, f: (typeof FACES)[number], uv: [number, number, number, number], ao: number[], flip: boolean) {
    const base = this.pos.length / 3;
    const UVS = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    for (let i = 0; i < 4; i++) {
      const c = f.c[i]!;
      this.pos.push(x + c[0], y + c[1], z + c[2]); this.nor.push(...f.n); this.uv.push(UVS[i]![0]!, UVS[i]![1]!);
      this.col.push(ao[i]!, ao[i]!, ao[i]!); this.cen.push(x + 0.5, y + 0.5, z + 0.5);
    }
    if (flip) this.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
    else this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aCenter', new THREE.Float32BufferAttribute(this.cen, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/** Instanced animated blocks: each instance has its own tile (all faces) and matrix set per frame. */
export class BlockSwarm {
  readonly mesh: THREE.InstancedMesh;
  private tiles: Float32Array;
  private glow: Float32Array;
  private dummy = new THREE.Object3D();
  n = 0;
  constructor(readonly cap: number, opts: { size?: number; shadows?: boolean } = {}) {
    const s = opts.size ?? 1;
    const geo = new THREE.BoxGeometry(s, s, s);
    this.tiles = new Float32Array(cap); this.glow = new Float32Array(cap);
    geo.setAttribute('aTile', new THREE.InstancedBufferAttribute(this.tiles, 1));
    geo.setAttribute('aGlow', new THREE.InstancedBufferAttribute(this.glow, 1));
    const A = atlas();
    const mat = new THREE.MeshStandardMaterial({ map: A.map, roughness: 0.85, metalness: 0, alphaTest: 0.5 });
    const rows = A.rows;
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute float aTile; attribute float aGlow; varying float vGlow;\n' + sh.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
         { float col = mod(aTile, ${COLS}.0); float row = floor(aTile / ${COLS}.0);
           vMapUv = (vec2(col, ${rows}.0 - 1.0 - row) + 0.01 + uv * 0.98) / vec2(${COLS}.0, ${rows}.0); vGlow = aGlow; }`);
      sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vGlow;');
    };
    mat.customProgramCacheKey = () => 'mcswarm';
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.castShadow = opts.shadows ?? true; this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }
  begin() { this.n = 0; }
  push(p: THREE.Vector3 | [number, number, number], tile: number, scale = 1, rot?: THREE.Euler, glow = 0) {
    if (this.n >= this.cap || scale <= 0.001) return;
    const d = this.dummy;
    if (Array.isArray(p)) d.position.set(p[0], p[1], p[2]); else d.position.copy(p);
    if (rot) d.rotation.copy(rot); else d.rotation.set(0, 0, 0);
    d.scale.setScalar(scale); d.updateMatrix();
    this.mesh.setMatrixAt(this.n, d.matrix);
    this.tiles[this.n] = tile; this.glow[this.n] = glow || (isEmissive(tile) ? 1.5 : 0);
    this.n++;
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    (this.mesh.geometry.getAttribute('aTile') as THREE.InstancedBufferAttribute).needsUpdate = true;
    (this.mesh.geometry.getAttribute('aGlow') as THREE.InstancedBufferAttribute).needsUpdate = true;
  }
}
