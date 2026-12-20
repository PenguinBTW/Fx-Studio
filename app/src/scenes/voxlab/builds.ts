// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Builder showcase: a village street of palette-mixed timber houses (medieval / cherry / nordic), a round tower,
// a church, an arched bridge over a stream, market stalls, a fountain and a well — to judge the MC-build look.
import { VoxelStage, camTrack, type Shot } from '../../engine/voxel/render/stage';
import { LOOKS } from '../../engine/voxel/render/looks';
import { Grid } from '../../engine/voxel/core/grid';
import { B } from '../../engine/voxel/core/blocks';
import { LightField } from '../../engine/voxel/core/light';
import { rng, hash2 } from '../../engine/voxel/core/math';
import { house, roundTower, church, bridge, stall, fountain, well } from '../../engine/voxel/gen/buildings';
import { pick, PALETTES } from '../../engine/voxel/gen/palette';
import { fillTerrain, scatter } from '../../engine/voxel/gen/terrain';
import { tree } from '../../engine/voxel/gen/trees';
import { PK } from '../../engine/voxel/render/particles';

export default class Builds extends VoxelStage {
  protected build() {
    this.look = { ...LOOKS.goldenHour!, sunDir: [-0.55, 0.32, 0.6], lightDir: [-0.55, 0.38, 0.6], fogDensity: 0.0012 };
    const g = new Grid(), G = 10, r = rng(4);
    const height = (x: number, z: number) => G + (Math.abs(z) < 7 || Math.abs(x) < 70 && Math.abs(z) < 40 ? 0 : Math.sin(x * 0.05) * 2 + Math.cos(z * 0.07) * 2);
    fillTerrain(g, { rect: [-110, -90, 110, 90], height, biome: () => 'meadow', depth: 4 });
    // street (path palette) along x
    for (let x = -90; x <= 90; x++) for (let z = -3; z <= 3; z++) g.set(x, G, z, pick(PALETTES.medieval!, 'path', x, G, z, 3));
    // stream + bridge across the street
    for (let x = 52; x <= 60; x++) for (let z = -90; z <= 90; z++) { g.set(x, G, z, B.water!); g.set(x, G - 1, z, B.water!); g.set(x, G - 2, z, B.gravel!); }
    bridge(g, [50, 0], [62, 0], G + 1, 3, { arch: 3 });
    const styles = ['medieval', 'cherry', 'medieval', 'nordic', 'medieval', 'cherry'];
    let i = 0;
    for (let x = -80; x < 45; x += 15) for (const side of [-1, 1]) {
      const w = 9 + Math.floor(r() * 4), d = 7 + Math.floor(r() * 3), z0 = side < 0 ? -5 - d : 5;
      house(g, { x0: x, z0, x1: x + w, z1: z0 + d, y0: G, floors: 2 + Math.floor(r() * 2), style: styles[i++ % styles.length], seed: i * 13, door: side < 0 ? 2 : 3, lit: 0.45 });
    }
    roundTower(g, -95, -22, G, 5, 18, { seed: 3 });
    church(g, 70, 14, 26, 11, G, { seed: 4 });
    fountain(g, -20, -26, G); well(g, 20, 24, G);
    stall(g, -8, 6, G + 1, 3, r, 'red'); stall(g, 0, 6, G + 1, 3, r, 'blue'); stall(g, 8, 6, G + 1, 3, r, 'yellow');
    for (let k = 0; k < 14; k++) { const x = -100 + Math.floor(r() * 200), z = (r() < 0.5 ? -1 : 1) * (30 + Math.floor(r() * 50)); if (!g.get(x, G + 1, z)) tree(g, r() < 0.5 ? 'cherry' : 'oak', x, Math.floor(height(x, z)) + 1, z, { size: 1.3 }); }
    scatter(g, { rect: [-110, -90, 110, 90], height, biome: () => 'meadow', seed: 2, avoid: (x, z) => Math.abs(z) < 30 && Math.abs(x) < 100, treeScale: 0 });
    for (let x = -88; x <= 88; x += 9) for (const z of [-4, 4]) if (!g.get(x, G + 1, z) && hash2(x, z) < 0.8) { g.set(x, G + 1, z, B.dark_iron_fence!); g.set(x, G + 2, z, B.dark_iron_fence!); g.set(x, G + 3, z, B.lantern!); }
    const lf = LightField.fromGrids([g], {});
    this.addGrid(g, { light: { field: lf } });
    this.fx.field(PK.PETAL, 600, [80, 30, 80], [0.98, 0.72, 0.82], 1, 0.09);
    this.fx.field(PK.DUST, 500, [60, 24, 60], [1, 0.85, 0.6], 2, 0.05);
  }
  protected shot(t: number): Shot {
    const k = camTrack([
      { t: 0, p: [-70, 18, 0.5], l: [-40, 15, 0], fov: 55 },
      { t: 3, p: [-30, 16, 0.5], l: [0, 14, -2], fov: 55 },
      { t: 6, p: [10, 30, 40], l: [-10, 14, 0], fov: 50 },
      { t: 9, p: [44, 22, -30], l: [70, 18, 24], fov: 52 },
      { t: 12, p: [-60, 40, 50], l: [-90, 22, -20], fov: 50 },
    ], t - this.ctx.start);
    return { ...k, aperture: 2.5, shadowExt: 80 };
  }
}
