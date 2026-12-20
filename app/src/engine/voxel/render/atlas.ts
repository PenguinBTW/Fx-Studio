// GPU textures for the voxel tile library: albedo + emissive DataArrayTextures (one layer per tile frame, nearest
// sampling with mips) and the biome tint map (grass / foliage colour over world xz, bilinear).
import * as THREE from 'three';
import { TILES, TS } from '../core/tiles';
import { applyPack, type PackStats } from './pack';

export class VoxelAtlas {
  albedo: THREE.DataArrayTexture;
  emissive: THREE.DataArrayTexture;
  layers: number;
  constructor() {
    const p = TILES.paint();
    this.layers = p.layers;
    const mk = (d: Uint8Array) => {
      const t = new THREE.DataArrayTexture(d, TS, TS, p.layers);
      t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true;
      t.anisotropy = 8; t.needsUpdate = true;
      return t;
    };
    this.albedo = mk(p.albedo); this.emissive = mk(p.emis);
  }
  pack: PackStats = { replaced: 0, total: 0 };
  /** Overlay an imported texture pack (app/public/<base>/), if present. */
  async usePack(base = 'mcpack') {
    this.pack = await applyPack(this.albedo.image.data as Uint8Array, this.emissive.image.data as Uint8Array, base);
    if (this.pack.replaced) { this.albedo.needsUpdate = true; this.emissive.needsUpdate = true; }
    return this.pack;
  }
  dispose() { this.albedo.dispose(); this.emissive.dispose(); }
}

/** Biome tint map: rgb grass colour over a world xz rectangle (1 texel per `res` blocks). */
export function tintMap(x0: number, z0: number, sx: number, sz: number, res: number, color: (x: number, z: number) => [number, number, number]) {
  const w = Math.max(1, Math.ceil(sx / res)), h = Math.max(1, Math.ceil(sz / res)), d = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const c = color(x0 + (i + 0.5) * res, z0 + (j + 0.5) * res), k = (j * w + i) * 4;
    d[k] = Math.round(Math.max(0, Math.min(1, c[0])) * 255); d[k + 1] = Math.round(Math.max(0, Math.min(1, c[1])) * 255); d[k + 2] = Math.round(Math.max(0, Math.min(1, c[2])) * 255); d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  return { tex: t, rect: new THREE.Vector4(x0, z0, 1 / sx, 1 / sz) };
}
