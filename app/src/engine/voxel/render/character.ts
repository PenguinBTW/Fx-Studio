// MC-proportion characters: procedural 64x64 skins in the MC box layout (base + overlay layer) from a Look, a
// Character built from part boxes whose matrices come from core/rig.partPoses (so QA checks exactly what renders),
// held items at the hand, sky / block light uniforms, and instanced Crowds (one InstancedMesh per part, a skin
// texture array, per-member light) for hundreds of townsfolk driven by pure pose programs.
import * as THREE from 'three';
import { PARTS, PART_NAMES, partPoses, type PartName, type Placement, type Pose } from '../core/rig';
import { poseMatrix, hash3 } from '../core/math';

type C3 = [number, number, number];
const hx = (h: number): C3 => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const shadeHex = (h: number, k: number) => { const c = hx(h); return (Math.min(255, Math.round(c[0] * k)) << 16) | (Math.min(255, Math.round(c[1] * k)) << 8) | Math.min(255, Math.round(c[2] * k)); };

export interface Look {
  skin: number; hair: number; hair2?: number; eyes?: number;
  top: number; top2?: number; tee?: number; bottom: number; bottom2?: number; shoes: number; socks?: number;
  skirt?: boolean; longHair?: boolean; cheeks?: number; beret?: number; scarf?: number; sleeves?: 'long' | 'short';
}
const BOX_UV: Record<PartName, { base: [number, number]; over: [number, number]; size: [number, number, number] }> = {
  head: { base: [0, 0], over: [32, 0], size: [8, 8, 8] }, body: { base: [16, 16], over: [16, 32], size: [8, 12, 4] },
  armR: { base: [40, 16], over: [40, 32], size: [4, 12, 4] }, armL: { base: [32, 48], over: [48, 48], size: [4, 12, 4] },
  legR: { base: [0, 16], over: [0, 32], size: [4, 12, 4] }, legL: { base: [16, 48], over: [0, 48], size: [4, 12, 4] },
};
type Face = 'top' | 'bottom' | 'right' | 'front' | 'left' | 'back';
const region = (u0: number, v0: number, w: number, h: number, d: number, f: Face): [number, number, number, number] =>
  f === 'top' ? [u0 + d, v0, w, d] : f === 'bottom' ? [u0 + d + w, v0, w, d] : f === 'right' ? [u0, v0 + d, d, h] : f === 'front' ? [u0 + d, v0 + d, w, h] : f === 'left' ? [u0 + d + w, v0 + d, d, h] : [u0 + 2 * d + w, v0 + d, w, h];

/** Paint a 64x64 RGBA skin from a Look. */
export type Expr = 'open' | 'blink' | 'smile' | 'surprise';
export function paintSkin(L: Look, seed = 1, face: Expr = 'open'): Uint8Array {
  const D = new Uint8Array(64 * 64 * 4);
  const set = (x: number, y: number, c: number | null, k = 1) => { if (x < 0 || y < 0 || x > 63 || y > 63) return; const i = (y * 64 + x) * 4; if (c === null) { D[i + 3] = 0; return; } const C = hx(c), n = 1 + (hash3(x, y, seed) - 0.5) * 0.12 * k; D[i] = Math.min(255, C[0] * n); D[i + 1] = Math.min(255, C[1] * n); D[i + 2] = Math.min(255, C[2] * n); D[i + 3] = 255; };
  const box = (part: PartName, over: boolean, fn: (f: Face, x: number, y: number, w: number, h: number) => number | null) => {
    const b = BOX_UV[part], [w, h, d] = b.size, [u0, v0] = over ? b.over : b.base;
    for (const f of ['top', 'bottom', 'right', 'front', 'left', 'back'] as Face[]) { const [ru, rv, rw, rh] = region(u0, v0, w, h, d, f); for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) set(ru + x, rv + y, fn(f, x, y, rw, rh)); }
  };
  const SK = L.skin, SKD = shadeHex(SK, 0.86), H = L.hair, H2 = L.hair2 ?? shadeHex(H, 0.78), LH = !!L.longHair;
  box('head', false, (f, x, y) => {
    if (f === 'top') return H; if (f === 'bottom') return SKD;
    if (f === 'front') {
      if (y <= 1) return y === 1 && (x === 2 || x === 5) ? H2 : H;
      if (y === 2) return x === 0 || x === 7 ? H : SK;
      if (y === 3) return face === 'surprise' && (x === 2 || x === 5) ? (L.eyes ?? 0x2a1a10) : x === 1 || x === 2 || x === 5 || x === 6 ? H2 : (LH && (x === 0 || x === 7)) ? H : SK;
      if (y === 4) return face === 'blink' ? (x === 1 || x === 2 || x === 5 || x === 6 ? shadeHex(SK, 0.8) : (LH && (x === 0 || x === 7)) ? H : SK) : x === 1 || x === 6 ? 0xf4f4f4 : x === 2 || x === 5 ? L.eyes ?? 0x2a1a10 : (LH && (x === 0 || x === 7)) ? H : SK;
      if (y === 5) return face === 'smile' && (x === 2 || x === 5) ? shadeHex(SK, 0.62) : L.cheeks !== undefined && (x === 1 || x === 6) ? L.cheeks : (LH && (x === 0 || x === 7)) ? H : SK;
      if (y === 6) return x === 3 || x === 4 ? (face === 'surprise' ? 0x3a1414 : shadeHex(SK, 0.62)) : (LH && (x === 0 || x === 7)) ? H : SK;
      if (y === 7 && face === 'surprise' && (x === 3 || x === 4)) return 0x3a1414;
      return LH && (x === 0 || x === 7) ? H : SK;
    }
    if (f === 'back') return H;
    if (y < 3 || LH) return H;
    if (y === 4 && ((f === 'right' && x === 4) || (f === 'left' && x === 3))) return SKD;
    return SK;
  });
  box('head', true, (f, x, y) => {
    if (L.beret !== undefined && (f === 'top' || ((f !== 'bottom') && y === 0))) return f === 'top' && (x + y) % 5 === 0 ? shadeHex(L.beret, 1.15) : L.beret;
    if (f === 'top') return hash3(x, y, seed + 3) < 0.8 ? H : null;
    if (f === 'front') return y === 0 || (y === 1 && x !== 3 && x !== 4) ? H : null;
    if (f === 'back') return LH || y < 6 ? H : null;
    if (f === 'right' || f === 'left') return y < 3 || (LH && y < 8) ? H : null;
    return null;
  });
  const top = L.top, top2 = L.top2 ?? shadeHex(top, 0.8);
  box('body', false, (f, x, y) => {
    if (f === 'top') return top; if (f === 'bottom') return L.bottom;
    if (L.scarf !== undefined && y <= 1) return L.scarf;
    if (f === 'front' && L.tee !== undefined && x >= 2 && x <= 5 && y >= 1 && y <= 9) return L.tee;
    if (y >= 10) return L.skirt ? (L.bottom2 ?? L.bottom) : top2;
    return f === 'front' && (x === 0 || x === 7) ? top2 : top;
  });
  box('body', true, () => null);
  for (const arm of ['armR', 'armL'] as PartName[]) {
    box(arm, false, (f, x, y) => { if (f === 'top') return L.scarf ?? top; if (f === 'bottom') return SKD; const sl = L.sleeves === 'short' ? 4 : 9; if (y >= sl) return y >= 10 || L.sleeves === 'short' ? SK : top2; return y === 0 ? shadeHex(top, 1.08) : top; });
    box(arm, true, () => null);
  }
  for (const leg of ['legR', 'legL'] as PartName[]) {
    box(leg, false, (f, x, y) => {
      if (f === 'top') return L.bottom; if (f === 'bottom') return shadeHex(L.shoes, 0.7);
      if (y >= 10) return L.shoes;
      if (L.skirt) return y < 5 ? (L.bottom2 && (x + y) % 3 === 0 ? L.bottom2 : L.bottom) : L.socks ?? SK;
      if (L.socks !== undefined && y >= 8) return L.socks;
      return y % 4 === 3 ? shadeHex(L.bottom, 0.85) : L.bottom;
    });
    box(leg, true, () => null);
  }
  return D;
}

/** Box geometry for a part (px units around the pivot) with MC skin UVs. */
export function partGeometry(part: PartName, over = false, inflate = 0): THREE.BufferGeometry {
  const [x0, y0, z0, x1, y1, z1] = PARTS[part].box, b = BOX_UV[part], [w, h, d] = b.size, [u0, v0] = over ? b.over : b.base;
  const e = inflate, P = [x0 - e, y0 - e, z0 - e, x1 + e, y1 + e, z1 + e];
  const F: { n: number[]; c: number[][]; f: Face }[] = [
    { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], f: 'left' }, { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], f: 'right' },
    { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], f: 'top' }, { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], f: 'bottom' },
    { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], f: 'front' }, { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], f: 'back' },
  ];
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const fc of F) {
    const v = pos.length / 3, [ru, rv, rw, rh] = region(u0, v0, w, h, d, fc.f);
    const UV = [[ru, rv + rh], [ru + rw, rv + rh], [ru + rw, rv], [ru, rv]];
    fc.c.forEach((c, k) => { pos.push(c[0] ? P[3]! : P[0]!, c[1] ? P[4]! : P[1]!, c[2] ? P[5]! : P[2]!); nrm.push(...fc.n); uv.push(UV[k]![0]! / 64, UV[k]![1]! / 64); });
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
const PART_GEO = new Map<string, THREE.BufferGeometry>();
const geo = (p: PartName, over: boolean) => { const k = p + over; let g = PART_GEO.get(k); if (!g) { g = partGeometry(p, over, over ? (p === 'head' ? 0.5 : 0.25) : 0); PART_GEO.set(k, g); } return g; };

function patchLight(m: THREE.MeshLambertMaterial, u: Record<string, THREE.IUniform>, arr = false) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    if (arr) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSkin; attribute vec2 aLit; varying float vSkin; varying vec2 vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = aSkin; vLit = aLit;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uSkins; varying float vSkin; varying vec2 vLit;')
        .replace('#include <map_fragment>', 'vec4 sk = texture(uSkins, vec3(vMapUv, vSkin)); if (sk.a < 0.5) discard; diffuseColor.rgb *= sk.rgb;');
    }
    const sky = arr ? 'vLit.x' : 'uSky', blk = arr ? 'vLit.y' : 'uBlk';
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSky; uniform float uBlk; uniform vec3 uBlockCol; uniform float uRim;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uBlockCol * pow(${blk}, 2.2) + diffuseColor.rgb * uRim;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= mix(0.12, 1.0, pow(${sky}, 1.4));`);
  };
  m.customProgramCacheKey = () => (arr ? 'vox-crowd' : 'vox-char');
}

export class VoxelCharacter {
  root = new THREE.Group();
  meshes: { part: PartName; mesh: THREE.Mesh }[] = [];
  held: THREE.Object3D | null = null;
  u = { uSky: { value: 1 }, uBlk: { value: 0 }, uBlockCol: { value: new THREE.Color(1.0, 0.62, 0.3).multiplyScalar(1.6) }, uRim: { value: 0 } };
  mat: THREE.MeshLambertMaterial;
  faces: Record<Expr, THREE.DataTexture>;
  constructor(public look: Look, seed = 1, o: { layer?: number } = {}) {
    const mk = (f: Expr) => { const t = new THREE.DataTexture(paintSkin(look, seed, f), 64, 64, THREE.RGBAFormat); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.needsUpdate = true; return t; };
    this.faces = { open: mk('open'), blink: mk('blink'), smile: mk('smile'), surprise: mk('surprise') };
    const tex = this.faces.open;
    this.mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }); patchLight(this.mat, this.u);
    for (const p of PART_NAMES) for (const over of [false, true]) {
      const m = new THREE.Mesh(geo(p, over), this.mat); m.matrixAutoUpdate = false; m.castShadow = true; m.receiveShadow = true;
      if (o.layer !== undefined) m.layers.enable(o.layer);
      this.root.add(m); this.meshes.push({ part: p, mesh: m });
    }
  }
  /** Pose the character (world placement + pose) and light (0..1 sky, block). */
  set(pl: Placement, pose: Pose, sky = 1, blk = 0) {
    const P = partPoses(pl, pose);
    for (const { part, mesh } of this.meshes) { poseMatrix(P[part], mesh.matrix.elements); mesh.matrixWorldNeedsUpdate = true; }
    if (this.held) { const A = P.armR; const m = new THREE.Matrix4(); poseMatrix(A, m.elements); this.held.matrix.copy(m).multiply(new THREE.Matrix4().makeTranslation(0, -11, -1)).multiply(new THREE.Matrix4().makeScale(16, 16, 16)); this.held.matrixWorldNeedsUpdate = true; }
    this.u.uSky.value = sky; this.u.uBlk.value = blk;
  }
  /** Swap the face (expression) texture. */
  setFace(f: Expr) { if (this.mat.map !== this.faces[f]) this.mat.map = this.faces[f]; }
  hold(obj: THREE.Object3D) { obj.matrixAutoUpdate = false; this.root.add(obj); this.held = obj; }
  set visible(v: boolean) { this.root.visible = v; }
}

/** Instanced crowd: members are pure functions of time. */
export interface CrowdMember { at: (t: number) => { pl: Placement; pose: Pose; visible?: boolean }; skin: number; sky?: number; blk?: number; lantern?: number }
export class VoxelCrowd {
  group = new THREE.Group();
  private meshes: { part: PartName; mesh: THREE.InstancedMesh }[] = [];
  private lanterns: THREE.InstancedMesh | null = null;
  u = { uSky: { value: 1 }, uBlk: { value: 0 }, uBlockCol: { value: new THREE.Color(1.0, 0.62, 0.3).multiplyScalar(1.6) }, uRim: { value: 0 }, uSkins: { value: null as THREE.Texture | null } };
  constructor(public members: CrowdMember[], looks: Look[], o: { lanterns?: boolean; lanternIgnite?: (i: number) => number } = {}) {
    const n = members.length, data = new Uint8Array(64 * 64 * 4 * looks.length);
    looks.forEach((l, i) => data.set(paintSkin(l, i + 3), i * 64 * 64 * 4));
    const arr = new THREE.DataArrayTexture(data, 64, 64, looks.length); arr.magFilter = THREE.NearestFilter; arr.minFilter = THREE.NearestFilter; arr.colorSpace = THREE.SRGBColorSpace; arr.needsUpdate = true;
    this.u.uSkins.value = arr;
    const dummy = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); dummy.needsUpdate = true;
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: dummy, side: THREE.DoubleSide }); patchLight(mat, this.u, true);
    const skin = new Float32Array(n), lit = new Float32Array(n * 2);
    members.forEach((m, i) => { skin[i] = m.skin % looks.length; lit[i * 2] = m.sky ?? 1; lit[i * 2 + 1] = m.blk ?? 0; });
    for (const p of PART_NAMES) for (const over of [false, true]) {
      const g = geo(p, over).clone(); g.setAttribute('aSkin', new THREE.InstancedBufferAttribute(skin, 1)); g.setAttribute('aLit', new THREE.InstancedBufferAttribute(lit, 2));
      const im = new THREE.InstancedMesh(g, mat, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.group.add(im); this.meshes.push({ part: p, mesh: im });
    }
    if (o.lanterns) {
      const lg = new THREE.BoxGeometry(0.34, 0.42, 0.34); const ig = new Float32Array(n); members.forEach((m, i) => (ig[i] = m.lantern ?? o.lanternIgnite?.(i) ?? -1e6)); lg.setAttribute('aIg', new THREE.InstancedBufferAttribute(ig, 1));
      const lu = { uWT: { value: 0 } };
      const lm = new THREE.MeshBasicMaterial({ color: 0xffffff });
      lm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, lu); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aIg; uniform float uWT; varying float vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = smoothstep(aIg, aIg + 0.1, uWT) * (1.0 + 2.5 * exp(-max(uWT - aIg, 0.0) * 5.0) * step(aIg, uWT));'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOn;').replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4(mix(vec3(0.12, 0.1, 0.08), vec3(4.2, 2.6, 1.1), vOn), opacity);'); };
      lm.customProgramCacheKey = () => 'vox-crowd-lantern';
      this.lanterns = new THREE.InstancedMesh(lg, lm, n); this.lanterns.frustumCulled = false; this.lanterns.instanceMatrix.setUsage(THREE.DynamicDrawUsage); (this.lanterns as any).lu = lu;
      this.group.add(this.lanterns);
    }
  }
  update(t: number, wt = t) {
    const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    this.members.forEach((m, i) => {
      const s = m.at(t);
      if (s.visible === false) { for (const { mesh } of this.meshes) mesh.setMatrixAt(i, Z); this.lanterns?.setMatrixAt(i, Z); return; }
      const P = partPoses(s.pl, s.pose);
      for (const { part, mesh } of this.meshes) { poseMatrix(P[part], M.elements); mesh.setMatrixAt(i, M); }
      if (this.lanterns) { poseMatrix(P.armR, M.elements); M.multiply(new THREE.Matrix4().makeTranslation(0, -12, -1)).multiply(new THREE.Matrix4().makeScale(16, 16, 16)); this.lanterns.setMatrixAt(i, M); }
    });
    for (const { mesh } of this.meshes) mesh.instanceMatrix.needsUpdate = true;
    if (this.lanterns) { this.lanterns.instanceMatrix.needsUpdate = true; (this.lanterns as any).lu.uWT.value = wt; }
  }
}
