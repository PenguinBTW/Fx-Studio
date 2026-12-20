// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// warhook props built from boxes at MC scale (block units): held items (origin = fist, along -y = along the arm), the
// MC-scale sheep and chicken (merged geometries for instancing + detailed parts), helmets, the letter, pixel textures.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash3 } from '../../engine/voxel/core/math';

export const mat = (c: number, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(e) });
export function box(w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material | THREE.Material[]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; return b; }
/** tiny nearest-filtered pixel texture */
export function pixTex(n: number, f: (x: number, y: number) => [number, number, number]) {
  const cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d')!;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [r, g, b] = f(x, y); c.fillStyle = `rgb(${r},${g},${b})`; c.fillRect(x, y, 1, 1); }
  const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const IRON = 0xdfe6ea, WOOD = 0x7a5232, GOLD = 0xe8b830;

// ---------------------------------------------------------------- held items
export function sword() { const g = new THREE.Group(); g.add(box(0.13, 1.45, 0.07, 0, -0.95, 0.06, mat(IRON, 0.25)), box(0.06, 1.45, 0.075, 0.035, -0.95, 0.06, mat(0xffffff, 0.4)), box(0.5, 0.11, 0.13, 0, -0.2, 0.06, mat(GOLD, 0.2)), box(0.09, 0.32, 0.09, 0, 0.0, 0.06, mat(0x5a3a22))); return g; }
export function tinySword() { const g = sword(); g.scale.setScalar(0.55); const o = new THREE.Group(); o.add(g); return o; }
export function uprightSpear() { const g = new THREE.Group(); g.add(box(0.09, 3.4, 0.09, 0, 0.5, 0.22, mat(WOOD)), box(0.2, 0.42, 0.06, 0, 2.35, 0.22, mat(IRON, 0.2))); return g; }
export function dagger() { const g = new THREE.Group(); g.add(box(0.08, 0.5, 0.05, 0, -0.42, 0.05, mat(IRON, 0.3)), box(0.24, 0.07, 0.08, 0, -0.14, 0.05, mat(0x8a6a3a))); return g; }
/** the baker's war hammer: long handle, big iron head with a gold band */
export function warHammer() { const g = new THREE.Group(); g.add(box(0.1, 1.6, 0.1, 0, -0.6, 0.06, mat(WOOD)), box(0.62, 0.42, 0.42, 0, -1.45, 0.06, mat(0x8a9298, 0.1)), box(0.64, 0.1, 0.44, 0, -1.45, 0.06, mat(GOLD, 0.2))); return g; }
/** wooden bucket held by the handle (hangs below the fist), full of wheat */
export function bucket() { const g = new THREE.Group(); g.add(box(0.5, 0.48, 0.5, 0, -0.42, 0.06, mat(0x8a6038)), box(0.52, 0.06, 0.52, 0, -0.62, 0.06, mat(0x5a5a5e)), box(0.52, 0.06, 0.52, 0, -0.28, 0.06, mat(0x5a5a5e)), box(0.42, 0.06, 0.42, 0, -0.2, 0.06, mat(0xe8c050, 0.15)), box(0.04, 0.3, 0.04, -0.22, -0.05, 0.06, mat(0x5a5a5e)), box(0.04, 0.3, 0.04, 0.22, -0.05, 0.06, mat(0x5a5a5e)), box(0.48, 0.04, 0.04, 0, 0.08, 0.06, mat(0x5a5a5e))); return g; }
/** war horn (curved, banded) held to the mouth */
export function horn() { const g = new THREE.Group(); const m = mat(0xe8dcc0), band = mat(GOLD, 0.2); g.add(box(0.12, 0.12, 0.5, 0, -0.05, 0.2, m), box(0.18, 0.18, 0.45, 0, 0.0, 0.62, m), box(0.26, 0.26, 0.35, 0, 0.08, 0.98, m), box(0.3, 0.3, 0.06, 0, 0.08, 1.16, band), box(0.2, 0.2, 0.06, 0, 0.0, 0.42, band)); return g; }
/** mail bag strap is painted in the skin; the letter is a separate flying prop */
export function letter() { const g = new THREE.Group(); const cv = document.createElement('canvas'); cv.width = 32; cv.height = 22; const c = cv.getContext('2d')!; c.fillStyle = '#f4ead2'; c.fillRect(0, 0, 32, 22); c.strokeStyle = '#b89a6a'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(16, 12); c.lineTo(32, 0); c.stroke(); c.fillStyle = '#b8241c'; c.fillRect(13, 9, 6, 6); const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; g.add(box(0.62, 0.42, 0.03, 0, 0, 0, [mat(0xe8dcc0), mat(0xe8dcc0), mat(0xe8dcc0), mat(0xe8dcc0), new THREE.MeshLambertMaterial({ map: t }), new THREE.MeshLambertMaterial({ map: t })])); return g; }

// ---------------------------------------------------------------- MC-scale animals
const woolTex = () => pixTex(8, (x, y) => { const v = 232 + Math.round((hash3(x, y, 3) - 0.5) * 30); return [v, v, v - 6]; });
const sheepFace = () => pixTex(8, (x, y) => (y <= 1 ? [236, 234, 228] : y === 3 && (x === 1 || x === 6) ? [255, 255, 255] : y === 3 && (x === 2 || x === 5) ? [24, 18, 16] : y === 6 && x >= 3 && x <= 4 ? [196, 140, 136] : [200, 188, 172]));
export const SHEEP_NECK: [number, number, number] = [0, 1.2, 0.62];
/** detailed sheep parts: body group (legs + body) and head group (pivot at the neck), facing +z */
export function sheepParts() {
  const wm = new THREE.MeshLambertMaterial({ map: woolTex() }), sk = new THREE.MeshLambertMaterial({ color: 0xc8bcaa }), fm = new THREE.MeshLambertMaterial({ map: sheepFace() });
  const body = new THREE.Group(); body.add(box(0.95, 0.85, 1.35, 0, 0.98, 0, wm)); for (const [x, z] of [[-0.3, 0.45], [0.3, 0.45], [-0.3, -0.45], [0.3, -0.45]] as const) body.add(box(0.26, 0.6, 0.26, x, 0.3, z, sk));
  const head = new THREE.Group(); const hb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.55), [sk, sk, sk, sk, fm, sk]); hb.position.set(0, 0.05, 0.3); hb.castShadow = true;
  head.add(hb, box(0.6, 0.24, 0.5, 0, 0.32, 0.22, wm), box(0.58, 0.42, 0.22, 0, 0.1, 0.0, wm), box(0.12, 0.08, 0.2, -0.3, 0.12, 0.2, sk), box(0.12, 0.08, 0.2, 0.3, 0.12, 0.2, sk));
  return { body, head, mats: { wm, sk, fm } };
}
/** one merged sheep geometry per material (wool / skin / face) for instancing; legs get a vertex attribute for the gallop */
export function sheepGeos(headDown = 0.0) {
  const g = (w: number, h: number, d: number, x: number, y: number, z: number, rot = 0, pivot: [number, number, number] = [0, 0, 0]) => { const b = new THREE.BoxGeometry(w, h, d).translate(x - pivot[0], y - pivot[1], z - pivot[2]); if (rot) b.rotateX(rot); return b.translate(...pivot); };
  const N = SHEEP_NECK;
  const wool = mergeGeometries([g(0.95, 0.85, 1.35, 0, 0.98, 0), g(0.6, 0.24, 0.5, 0, N[1] + 0.32, N[2] + 0.22, headDown, N), g(0.58, 0.42, 0.22, 0, N[1] + 0.1, N[2], headDown, N)]);
  const legs = [[-0.3, 0.45], [0.3, 0.45], [-0.3, -0.45], [0.3, -0.45]].map(([x, z]) => g(0.26, 0.6, 0.26, x!, 0.3, z!));
  const skin = mergeGeometries([...legs, g(0.5, 0.5, 0.55, 0, N[1] + 0.05, N[2] + 0.3, headDown, N), g(0.12, 0.08, 0.2, -0.3, N[1] + 0.12, N[2] + 0.2, headDown, N), g(0.12, 0.08, 0.2, 0.3, N[1] + 0.12, N[2] + 0.2, headDown, N)]);
  return { wool, skin };
}
export function sheepMats() { return { wool: new THREE.MeshLambertMaterial({ map: woolTex() }), skin: new THREE.MeshLambertMaterial({ color: 0xc8bcaa }) }; }
/** iron helmet that sits on a sheep head (instanced on the final shots) */
export function sheepHelmetGeo() { const N = SHEEP_NECK; return mergeGeometries([new THREE.BoxGeometry(0.66, 0.2, 0.6).translate(0, N[1] + 0.48, N[2] + 0.26), new THREE.BoxGeometry(0.7, 0.06, 0.66).translate(0, N[1] + 0.38, N[2] + 0.26), new THREE.BoxGeometry(0.08, 0.24, 0.08).translate(0, N[1] + 0.66, N[2] + 0.26)]); }

/** MC chicken (facing +z): white body, red wattle, yellow beak + legs; and a tiny iron helmet that can pop off */
export function chickenParts() {
  const w = mat(0xf4f2ec), y = mat(0xe8b830), r = mat(0xc8302a), k = mat(0x1a1410);
  const body = new THREE.Group(); body.add(box(0.38, 0.36, 0.5, 0, 0.42, 0, w), box(0.06, 0.24, 0.32, -0.22, 0.44, -0.02, w), box(0.06, 0.24, 0.32, 0.22, 0.44, -0.02, w));
  const legL = box(0.05, 0.24, 0.05, -0.08, 0.12, 0.02, y), legR = box(0.05, 0.24, 0.05, 0.08, 0.12, 0.02, y); body.add(legL, legR);
  const head = new THREE.Group(); head.position.set(0, 0.62, 0.22); head.add(box(0.26, 0.32, 0.2, 0, 0.06, 0, w), box(0.26, 0.08, 0.12, 0, 0.02, 0.14, y), box(0.1, 0.12, 0.06, 0, -0.08, 0.13, r), box(0.04, 0.05, 0.02, -0.11, 0.12, 0.1, k), box(0.04, 0.05, 0.02, 0.11, 0.12, 0.1, k));
  const helmet = new THREE.Group(); helmet.add(box(0.32, 0.12, 0.28, 0, 0.0, 0, mat(0xb8c0c8, 0.1)), box(0.36, 0.04, 0.32, 0, -0.06, 0, mat(0x8a9298)), box(0.04, 0.12, 0.04, 0, 0.1, 0, mat(0xc8302a)));
  return { body, head, helmet, legL, legR };
}

// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
