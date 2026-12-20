// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Shared stage for every act: the city mesh (optionally with per-block appear / vanish spans), the far volcano,
// the two looks of the film (GOLD = memory, ASH = now) and small helpers.
import * as THREE from 'three';
import { VoxelStage } from '../../../engine/voxel/render/stage';
import { LOOKS, lerpLook, type Look } from '../../../engine/voxel/render/looks';
import { LightField } from '../../../engine/voxel/core/light';
import type { MeshOpts } from '../../../engine/voxel/core/mesh';
import type { Grid } from '../../../engine/voxel/core/grid';
import { blockTables } from '../../../engine/voxel/core/blocks';
import { buildVesper, VOLCANO, type Vesper } from './vesper';
import beats from '../audio/analysis/beats.json';

export const BEATS: number[] = beats.beats;
export const BAR0 = 1.194, BAR = 60 / beats.bpm * 4, BEAT = BAR / 4;
/** time of bar k (0-indexed) + beat offset */
export const bar = (k: number, beat = 0) => BAR0 + k * BAR + beat * BEAT;

const G = LOOKS.goldenHour!;
export const GOLD: Look = {
  ...G,
  zenith: [0.1, 0.24, 0.62], mid: [0.56, 0.5, 0.66], horizon: [1.9, 0.98, 0.5], glow: [2.0, 0.95, 0.36],
  sunDir: [0.62, 0.2, -0.76], lightDir: [0.62, 0.3, -0.72], light: [4.6, 2.9, 1.6],
  hemiSky: [0.66, 0.66, 0.92], hemiGround: [0.5, 0.33, 0.2], hemi: 1.1,
  fog: [0.95, 0.66, 0.5], fogDensity: 0.0016, clouds: 0.8, cloudCover: 0.5, rays: 0.42,
  post: { ...G.post, bloom: 0.9, bloomThreshold: 0.92, vignette: 0.36 },
};
export const ASH: Look = {
  ...G,
  zenith: [0.2, 0.22, 0.26], mid: [0.36, 0.37, 0.4], horizon: [0.62, 0.6, 0.58], glow: [0.5, 0.46, 0.42], ground: [0.2, 0.2, 0.2],
  sunDir: [0.62, 0.2, -0.76], sunDisc: [2.2, 1.9, 1.6], sunSize: 0.035, halo: [0.5, 0.45, 0.4],
  light: [1.25, 1.2, 1.2], lightDir: [0.5, 0.6, -0.5],
  hemiSky: [0.62, 0.64, 0.7], hemiGround: [0.34, 0.33, 0.32], hemi: 1.15,
  fog: [0.56, 0.56, 0.57], fogDensity: 0.0085,
  cloud: [0.6, 0.6, 0.62], cloudShade: [0.24, 0.24, 0.27], clouds: 1, cloudCover: 0.86, rays: 0.06,
  minLight: 0.12,
  post: { ...G.post, bloom: 0.45, bloomThreshold: 1.0, halation: 0.12, vignette: 0.5, grade: { lift: [0.004, 0.004, 0.01], gamma: [0.98, 0.98, 1.0], gain: [0.98, 0.99, 1.03], saturation: 0.55 } as any },
};
export const mixLook = lerpLook;

export abstract class AshStage extends VoxelStage {
  V!: Vesper;
  lf!: LightField;
  farG = new THREE.Group();
  /** film time at which this act's entry starts: every act authors in absolute song time */
  protected t0 = 0;
  /** every meshed grid, for the camera-clip QA (scripts/ashfall_qa.ts) */
  private qaSolids: { grid: Grid; node: THREE.Object3D; span?: MeshOpts['span'] }[] = [];
  override addGrid(g: Grid, o: Parameters<VoxelStage['addGrid']>[1] = {}) {
    const ch = super.addGrid(g, o); this.qaSolids.push({ grid: g, node: ch, span: o.span }); return ch;
  }
  override render(f: any, out: THREE.WebGLRenderTarget) {
    const r = super.render({ ...f, t: f.t + this.t0 }, out);
    if ((globalThis as any).__ashQA) (globalThis as any).__ashCam = this.qaProbe(f.t + this.t0);
    return r;
  }
  /** Camera pose plus the name of any solid grid the camera (or a point 0.15 around it) sits inside. */
  private qaProbe(t: number) {
    const s = this.lastShot, wt = this.worldTime(t); if (!s) return null;
    const solid = blockTables().solid, inv = new THREE.Matrix4(), q = new THREE.Vector3(), M = 0.15; let hit: string | null = null;
    this.S.updateMatrixWorld(true);
    outer: for (const it of this.qaSolids) {
      for (let n: THREE.Object3D | null = it.node; n; n = n.parent) if (!n.visible) continue outer;
      if (!(Math.abs(it.node.matrixWorld.determinant()) >= 1e-12)) continue;
      inv.copy(it.node.matrixWorld).invert();
      for (const d of [[0, 0, 0], [M, 0, 0], [-M, 0, 0], [0, M, 0], [0, -M, 0], [0, 0, M], [0, 0, -M]]) {
        q.set(s.p[0] + d[0]!, s.p[1] + d[1]!, s.p[2] + d[2]!).applyMatrix4(inv);
        const x = Math.floor(q.x), y = Math.floor(q.y), z = Math.floor(q.z), id = it.grid.raw(x, y, z) & 4095;
        if (!id || !solid[id]) continue;
        const sp = it.span?.(x, y, z, id); if (sp && (wt < sp[0] || wt >= sp[1])) continue;
        hit = `${it.grid.name}@${x},${y},${z}`; break outer;
      }
    }
    return { t, p: s.p, l: s.l, fov: s.fov, hit };
  }
  /** Mesh the city (whole or filtered) with a shared light field. */
  protected city(o: MeshOpts = {}, grid?: Grid) {
    this.V ??= buildVesper();
    this.lf ??= LightField.fromGrids([this.V.g]);
    return this.addGrid(grid ?? this.V.g, { light: { field: this.lf }, ...o });
  }
  protected volcano() {
    this.V ??= buildVesper();
    const S = VOLCANO.scale;
    this.farG.scale.setScalar(S); this.farG.position.set(VOLCANO.cx, 0, VOLCANO.cz);
    this.S.add(this.farG);
    this.addGrid(this.V.far, { parent: this.farG, constLight: [15, 0], castShadow: false });
  }
}
