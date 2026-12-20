// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Block sheet: every registered block on a stone floor, rows of 40, for texture / shape review.
import { VoxelStage, type Shot } from '../../engine/voxel/render/stage';
import { LOOKS } from '../../engine/voxel/render/looks';
import { Grid } from '../../engine/voxel/core/grid';
import { B, BLOCKS } from '../../engine/voxel/core/blocks';

export default class Sheet extends VoxelStage {
  protected build() {
    this.look = { ...LOOKS.day!, fogDensity: 0.0004 };
    const g = new Grid();
    for (let x = -2; x < 82; x++) for (let z = -2; z < 44; z++) g.set(x, 0, z, B.smooth_stone!);
    BLOCKS.forEach((d, i) => { if (i === 0) return; const x = (i % 40) * 2, z = Math.floor(i / 40) * 2; g.set(x, 1, z, d.id, d.shape === 14 ? 8 : 0); });
    this.addGrid(g, { constLight: [15, 0] });
  }
  protected shot(t: number): Shot {
    const lt = t - this.ctx.start, k = Math.min(1, lt / 6);
    return { p: [k * 60 + 10, 26, 52], l: [k * 60 + 10, 0, 12], fov: 50, shadowExt: 60 };
  }
}
