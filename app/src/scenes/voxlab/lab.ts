// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Voxel engine lab: validates the engine voxel subsystem end to end — shapes, plants, glass, water, AO + flood light,
// timed lanterns, flights (stream / pop / vortex), a toppling piece shattering into a heart-shaped rubble pile, looks.
import { VoxelStage, camTrack, type Shot } from '../../engine/voxel/render/stage';
import { LOOKS, lerpLook } from '../../engine/voxel/render/looks';
import { Grid } from '../../engine/voxel/core/grid';
import { B, FLOWERS, STATE } from '../../engine/voxel/core/blocks';
import { LightField } from '../../engine/voxel/core/light';
import { PATH, type Flight, randAxis, cellsOf, order, fracture, topplePose, solveImpact, samplePoints, rubbleFlights, heartMound, type Debris } from '../../engine/voxel/core/choreo';
import { hash2, poseApply, type V3 } from '../../engine/voxel/core/math';
import { PK } from '../../engine/voxel/render/particles';

export default class Lab extends VoxelStage {
  protected build() {
    this.look = LOOKS.goldenHour!;
    const g = new Grid();
    const H = (x: number, z: number) => Math.round(Math.sin(x * 0.08) * 2 + Math.cos(z * 0.1) * 2);
    for (let x = -60; x <= 60; x++) for (let z = -60; z <= 60; z++) {
      const h = H(x, z);
      for (let y = h - 3; y <= h; y++) g.set(x, y, z, y === h ? B.grass! : B.dirt!);
      const r = hash2(x, z, 3);
      if (Math.abs(x) > 14 || Math.abs(z) > 14) {
        if (r < 0.35) g.set(x, h + 1, z, B.short_grass!);
        else if (r < 0.42) g.set(x, h + 1, z, B[FLOWERS[Math.floor(hash2(x, z, 4) * FLOWERS.length)]!]!);
        else if (r < 0.46) g.set(x, h + 1, z, B.pink_petals!);
      }
    }
    // a cottage: stone base, planks, stairs roof, glass, fence, lanterns
    g.box(-6, 1, -6, 6, 1, 6, B.cobble!);
    g.box(-5, 2, -5, 5, 6, 5, (x, y, z) => (Math.abs(x) === 5 || Math.abs(z) === 5 ? ((Math.abs(x) === 5 && Math.abs(z) === 5) ? B.spruce_log! : (y === 4 && (x % 3 === 0 || z % 3 === 0) ? B.glass_pane! : B.oak_planks!)) : 0));
    for (let k = 0; k <= 6; k++) for (let x = -6; x <= 6; x++) { g.set(x, 7 + k, -6 + k, B.dark_oak_stairs!, 2); g.set(x, 7 + k, 6 - k, B.dark_oak_stairs!, 3); }
    g.box(-6, 13, 0, 6, 13, 0, B.dark_oak_slab!);
    for (let x = -12; x <= 12; x++) { g.set(x, 2, 10, B.oak_fence!); g.set(x, 2, -10, B.oak_fence!); }
    g.set(0, 2, 5, 0); g.set(0, 3, 5, 0);
    for (const [x, z] of [[-12, 10], [12, 10], [-12, -10], [12, -10]] as const) { g.set(x, 3, z, B.lantern!); }
    g.set(0, 2, 0, B.candle!); g.set(2, 2, -2, B.torch!);
    // pond
    for (let x = 18; x <= 30; x++) for (let z = -8; z <= 6; z++) { if (Math.hypot(x - 24, z + 1) > 6) continue; const h = H(x, z); for (let y = h - 2; y <= h; y++) g.set(x, y, z, y === h - 2 ? B.sand! : B.water!); for (let y = h + 1; y < h + 3; y++) g.set(x, y, z, 0); }
    // tree
    const tx = -24, tz = 18, th = H(tx, tz);
    for (let y = 1; y <= 7; y++) g.set(tx, th + y, tz, B.cherry_log!);
    for (let x = -4; x <= 4; x++) for (let y = 5; y <= 10; y++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, (y - 8) * 1.4, z) < 4.3 && !g.get(tx + x, th + y, tz + z)) g.set(tx + x, th + y, tz + z, B.cherry_leaves!);
    for (let y = 2; y <= 6; y++) g.set(-6, y, 2, B.vine!, 1);
    const lf = LightField.fromGrids([g], { region: [-8, -2, -8, 8, 16, 8], timed: (x) => (Math.abs(x) === 12 ? [2 + (x > 0 ? 0.5 : 0), 1e6] : null) });
    this.addGrid(g, { light: { field: lf }, centres: true, emisWindow: (x, y, z, id) => (id === B.lantern ? [2 + (x > 0 ? 0.5 : 0), 1e6] : null) });
    // flights: a gold arch streams in from the sky, letters pop, a vortex column
    const fl: Flight[] = [];
    for (let a = 0; a <= 28; a++) { const th2 = (a / 28) * Math.PI; const p1: V3 = [Math.round(Math.cos(th2) * 9) + 0.5, Math.round(Math.sin(th2) * 9) + 15.5, 0.5]; fl.push({ id: B.gold_block!, p0: [40, 60, -40], p1, t0: 1 + a * 0.03, t1: 2.4 + a * 0.03, t2: Infinity, path: PATH.Arc, lift: 0.35, spin: 8, s0: 0.3, glow: 1.2, ax: randAxis(a) }); }
    for (let i = 0; i < 60; i++) { const y = 2 + i * 0.4; const p1: V3 = [-30 + 0.5, 2.5 + Math.floor(i / 4), 0.5 + (i % 4)]; void y; fl.push({ id: B.amethyst!, p0: [-30 + Math.cos(i) * 12, 0, Math.sin(i) * 12], p1, t0: 3 + i * 0.02, t1: 4.5 + i * 0.02, t2: Infinity, path: PATH.Vortex, ax: [-29.5, 2, 1.5, 0], s0: 0.4, glow: 1.5, spin: 6 }); }
    // toppling tower: built from stone bricks, released at 6 s, shatters into a heart pile
    const tower = new Grid(); for (let y = 2; y <= 30; y++) for (let x = 34; x <= 38; x++) for (let z = 20; z <= 24; z++) if (x === 34 || x === 38 || z === 20 || z === 24 || y % 6 === 0) tower.set(x, y, z, y % 6 === 0 ? B.deco_gold! : B.stone_bricks!);
    const pieces = fracture(tower, [[36, 8, 22], [36, 16, 22], [36, 24, 22]], [1, 1.6, 1]);
    const debris: Debris[] = [];
    pieces.forEach((pg, i) => {
      if (i === 0) { this.addGrid(pg, { light: { field: lf } }); return; }
      const tp = { t0: 6 + (2 - i) * 0.25, pivot: [38, 8 * i, 22] as V3, axis: [0, 0, -1] as V3, alpha: 1.4 + i * 0.3, dropDelay: 0.5 };
      const ti = solveImpact(tp, samplePoints(pg), (x, z) => H(Math.floor(x), Math.floor(z)) + 1);
      const piece = this.addPiece((wt) => topplePose({ ...tp, tStop: ti }, wt), { visible: (wt) => wt < ti });
      this.addGrid(pg, { parent: piece.group, constLight: [15, 0] });
      const P = topplePose(tp, ti);
      for (const c of cellsOf(pg)) debris.push({ id: c.id, p: poseApply(P, [c.x + 0.5, c.y + 0.5, c.z + 0.5]), q: P.q, t: ti });
      this.fx.burst(poseApply(P, [36, 8 * i + 4, 22]), ti, 60, PK.CLOUD, { speed: 6, life: 2.5, size: 3, col: [0.75, 0.68, 0.6], gain: 1, spread: 1 });
    });
    const heart = heartMound([50, 30], 10, 4);
    this.addFlights([...fl, ...rubbleFlights(debris, { capacity: heart, ground: (x, z) => H(Math.floor(x), Math.floor(z)) + 1, natural: (d) => [50 + (d.p[0] - 44) * 0.4, 30 + (d.p[2] - 22) * 0.4] })]);
    void order;
    this.U.wave(0, [0, 2, 0], 8, 1.2, 26, 3, 0.02);
    this.fx.field(PK.PETAL, 500, [70, 30, 70], [0.98, 0.72, 0.82], 1, 0.08);
    this.fx.field(PK.DUST, 400, [60, 24, 60], [1, 0.85, 0.6], 2.2, 0.05);
    this.fx.firework([0, 20, -30], [0, 45, -30], 9, [1, 0.4, 0.6]);
    void STATE;
  }
  protected override lookAt(t: number) { return t < 9 ? LOOKS.goldenHour! : lerpLook(LOOKS.goldenHour!, LOOKS.nightSnow!, Math.min(1, (t - 9) / 2)); }
  protected shot(t: number): Shot {
    const k = camTrack([
      { t: 0, p: [34, 14, 40], l: [0, 6, 0], fov: 45 },
      { t: 3, p: [20, 9, 28], l: [-4, 8, 0], fov: 50 },
      { t: 5.5, p: [-10, 12, 34], l: [10, 10, 10], fov: 55 },
      { t: 8, p: [10, 22, 60], l: [44, 8, 24], fov: 55 },
      { t: 12, p: [30, 40, 70], l: [40, 4, 28], fov: 50 },
    ], t);
    return { ...k, aperture: 3, shadowExt: 70 };
  }
}
