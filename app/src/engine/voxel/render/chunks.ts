// Mesh data -> three.js meshes: one Mesh per render chunk and pass, a shared quad index buffer, chunk bounding
// boxes for frustum culling, CPU arrays released after upload, shadow-depth twins attached.
import * as THREE from 'three';
import type { MeshChunk, MeshPass } from '../core/mesh';
import type { VoxelMaterials } from './material';

let sharedIndex: THREE.BufferAttribute | null = null;
function quadIndex(quads: number) {
  if (!sharedIndex || sharedIndex.count < quads * 6) {
    const n = Math.max(quads, Math.ceil((sharedIndex?.count ?? 0) / 6) * 2, 65536), idx = new Uint32Array(n * 6);
    for (let q = 0; q < n; q++) { const v = q * 4, i = q * 6; idx[i] = v; idx[i + 1] = v + 1; idx[i + 2] = v + 2; idx[i + 3] = v; idx[i + 4] = v + 2; idx[i + 5] = v + 3; }
    sharedIndex = new THREE.BufferAttribute(idx, 1);
  }
  return sharedIndex;
}
const free = function (this: THREE.BufferAttribute) { (this as any).array = null; };

export function passGeometry(p: MeshPass): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const add = (name: string, a: THREE.BufferAttribute) => { a.onUpload(free); g.setAttribute(name, a); };
  add('position', new THREE.BufferAttribute(p.pos, 3));
  add('normal', new THREE.BufferAttribute(p.nrm, 3, true));
  add('aUV', new THREE.BufferAttribute(p.uv, 4, false));
  add('aL', new THREE.BufferAttribute(p.lt, 4, true));
  if (p.ctr) add('aC', new THREE.BufferAttribute(p.ctr, 3));
  if (p.span) add('aSpan', new THREE.BufferAttribute(p.span, 2));
  if (p.tim) add('aTim', new THREE.BufferAttribute(p.tim, 4));
  g.setIndex(quadIndex(p.quads)); g.setDrawRange(0, p.quads * 6);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(...p.min), new THREE.Vector3(...p.max));
  g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
  if (p.ctr) { g.boundingBox.max.y += 4; g.boundingSphere.radius += 4; } // waves lift blocks
  return g;
}

export interface ChunkGroupOpts { castShadow?: boolean; receiveShadow?: boolean; renderOrder?: number; layer?: number }
/** A group of chunk meshes for one meshed grid. */
export class VoxelChunks extends THREE.Group {
  quads = 0;
  constructor(chunks: MeshChunk[], mats: VoxelMaterials, o: ChunkGroupOpts = {}) {
    super();
    for (const c of chunks) c.passes.forEach((p, pass) => {
      if (!p) return;
      const vm = mats.get({ pass: pass as 0 | 1 | 2, ctr: !!p.ctr, span: !!p.span, tim: !!p.tim });
      const m = new THREE.Mesh(passGeometry(p), vm.mat);
      m.customDepthMaterial = vm.depth;
      m.castShadow = pass < 2 && (o.castShadow ?? true); m.receiveShadow = o.receiveShadow ?? true;
      if (pass === 2) m.renderOrder = 2 + (o.renderOrder ?? 0); else if (o.renderOrder) m.renderOrder = o.renderOrder;
      if (o.layer !== undefined) m.layers.set(o.layer);
      m.matrixAutoUpdate = false;
      this.quads += p.quads;
      this.add(m);
    });
  }
  disposeGeometry() { this.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); }
}
