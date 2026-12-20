// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Look-dev tour of Vesper (not in the film timeline).
import { AshStage, GOLD, ASH, mixLook } from '../world/stage';
import type { Shot } from '../../../engine/voxel/render/stage';
import { PK } from '../../../engine/voxel/render/particles';

const VIEWS: Shot[] = [
  { p: [0, 30, 150], l: [0, 28, 0], fov: 50 },
  { p: [30, 19, 58], l: [0, 24, -40], fov: 55 },
  { p: [0, 16, 104], l: [0, 22, 60], fov: 60 },
  { p: [-120, 90, 190], l: [10, 10, 0], fov: 45 },
  { p: [0, 15.5, 22], l: [0, 13, 10], fov: 40 },
  { p: [-60, 40, 60], l: [0, 20, -40], fov: 55 },
  { p: [150, 40, 60], l: [150, 14, -6], fov: 55 },
  { p: [20, 8, 190], l: [0, 14, 100], fov: 55 },
  { p: [40, 60, 290], l: [0, 20, 100], fov: 40 },
  { p: [-70, 36, 30], l: [0, 22, 0], fov: 60 },
  { p: [0, 24, 20], l: [0, 34, -60], fov: 50 },
  { p: [0, 120, 320], l: [0, 80, -300], fov: 35 },
];
export default class Tour extends AshStage {
  protected build() {
    this.look = GOLD;
    const t0 = performance.now();
    this.city(); this.volcano();
    console.info('[tour] mesh ms', Math.round(performance.now() - t0));
    this.fx.field(PK.DUST, 500, [80, 40, 80], [1, 0.85, 0.6], 2, 0.06);
  }
  protected override lookAt(t: number) { return t >= 12 ? mixLook(GOLD, ASH, 1) : GOLD; }
  protected override update(t: number) { this.U.uWorldSat.value = t >= 12 ? 0.12 : 1; }
  protected shot(t: number): Shot {
    const v = VIEWS[Math.floor(t) % 12]!;
    return { ...v, shadowAt: v.l, shadowExt: 140, aperture: 0.6 };
  }
}
