// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 13 (196.2 - 212.6 s, chant outro): the pull-out keeps going. The city was the picture in a floor mosaic, and the
// floor is the forum's, at night: Milo and Wren sit beside it, the size of the temple hill, while the lanterns the
// city let go come up out of the picture past their faces. The camera spirals down from overhead to their level.
// On the third chant Wren sets the one gold tile into the border and it lights. Hold, and out with the last note.
import { bar } from '../world/stage';
import type { Shot } from '../../../engine/voxel/render/stage';
import type { Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import type { Flight } from '../../../engine/voxel/core/choreo';
import { PATH } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose, type Pose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter } from '../../../engine/voxel/render/character';
import { hash2, lerp, smooth, type V3 } from '../../../engine/voxel/core/math';
import { MOSAIC } from '../world/vesper';
import { MILO, WREN } from '../world/cast';
import Act12, { EVE, FRAME_Y, FS, HOLE, BAND, T_UP, upY } from './act12';

const T0 = bar(104), T_TILE = bar(108), T_FADE = 210.9, T_OUT = 212.5, PI = Math.PI, GS = 64;
const E2 = HOLE + BAND * 2, FLOOR = FRAME_Y + FS, SIT_Z = MOSAIC[2] + (E2 + 9) * FS, TILE: V3 = [0, FLOOR, MOSAIC[2] + (E2 + 3) * FS];
const C: V3 = [0, FLOOR + 52, SIT_Z - 30];

export default class Act13 extends Act12 {
  private gm!: VoxelCharacter; private gw!: VoxelCharacter;
  protected override build() {
    super.build();
    this.gm = new VoxelCharacter(MILO, 15); this.gw = new VoxelCharacter(WREN, 16); this.S.add(this.gm.root, this.gw.root);
    // the forum around the floor, at their scale: a ring of columns and a lintel, lost in the dark
    { const col = new Grid('gcol'), R = 47;
      for (let k = 0; k < 28; k++) { const a = k / 28 * PI * 2, x = Math.round(Math.cos(a) * R), z = Math.round(Math.sin(a) * R);
        for (let y = 0; y < 34; y++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { if (y > 1 && y < 32 && Math.abs(dx) + Math.abs(dz) === 2) continue; col.set(x + dx, y, z + dz, y < 2 || y > 31 ? B.smooth_sandstone ?? B.sandstone! : B.quartz_pillar ?? B.quartz_block!); } }
      for (let k = 0; k < 720; k++) { const a = k / 720 * PI * 2, x = Math.round(Math.cos(a) * R), z = Math.round(Math.sin(a) * R); for (let y = 34; y < 38; y++) for (let d = -1; d <= 1; d++) { col.set(x + d, y, z, y === 37 ? B.gold_block! : B.quartz_block!); col.set(x, y, z + d, y === 37 ? B.gold_block! : B.quartz_block!); } }
      const pc = this.addPiece(() => ({ p: [MOSAIC[0], FLOOR, MOSAIC[2] + 60], q: [0, 0, 0, 1], s: 12 }), { visible: (t) => t > T_UP + 5 });
      this.addGrid(col, { parent: pc.group, constLight: [5, 3], castShadow: false }); }
    // the gold tile: carried in Wren's hand, set into the border's one empty socket
    { const tg = new Grid('gtile'); tg.set(0, 0, 0, B.gold_block!);
      const pc = this.addPiece((t) => { const u = smooth(T_TILE - 1.3, T_TILE, t), h = this.hand(t); return { p: [lerp(h[0], TILE[0], u), lerp(h[1], TILE[1], u) + Math.sin(u * PI) * 14, lerp(h[2], TILE[2], u)] as V3, q: [0, 0, 0, 1] as [number, number, number, number], s: lerp(6, 11, u) }; }, { visible: (t) => t > T_UP + 5 });
      pc.group.position.x -= 0; this.addGrid(tg, { parent: pc.group, constLight: [15, 15], castShadow: false });
      for (let k = 0; k < 3; k++) this.fx.burst([TILE[0], TILE[1] + 4, TILE[2]], T_TILE + k * 0.03, 70, PK.SPARK, { speed: 90 + k * 40, dir: [0, 1, 0], spread: 1, life: 1.6, size: 3.2, col: [1, 0.8, 0.35], gain: 8, jitter: 0.05 }); }
    // lanterns out of the picture, a wave on every chant
    const fl: Flight[] = [];
    for (let w = 0; w < 4; w++) for (let i = 0; i < 95; i++) { const h = (k: number) => hash2(i + w * 200, k, 700), x = (h(1) - 0.5) * 300, z = MOSAIC[2] + (h(2) - 0.5) * 300, t0 = bar(104 + w * 2) - 2.2 + h(3) * 1.5;
      fl.push({ id: B.glowstone!, p0: [x, 30 + h(6) * 30, z], p1: [x + (h(4) - 0.5) * 220, FLOOR + 260 + h(5) * 500, z + (h(6) - 0.5) * 220 + 60], t0, t1: t0 + 9 + h(7) * 7, t2: 1e7, path: PATH.Ease, s0: 1, size: 1.6 + h(8) * 1.8, glow: 1, sky: 15, blk: 15 }); }
    for (let i = 0; i < 110; i++) { const h = (k: number) => hash2(i, k, 710), x = (h(1) - 0.5) * 420, z = SIT_Z - 190 + h(2) * 300, t0 = 201.5 + h(3) * 8;
      if (Math.abs(x) < 80 && Math.abs(z - SIT_Z) < 40) continue;
      fl.push({ id: B.glowstone!, p0: [x, FLOOR - 30, z], p1: [x + (h(4) - 0.5) * 60, FLOOR + 240 + h(5) * 200, z + (h(6) - 0.5) * 60], t0, t1: t0 + 14 + h(7) * 8, t2: 1e7, path: PATH.Ease, s0: 1, size: 2.2 + h(8) * 2.2, glow: 1, spin: 0.3, sky: 15, blk: 15 }); }
    this.addFlights(fl, { castShadow: false });
  }

  private sitP(side: number): V3 { return [side * 92, FLOOR, SIT_Z]; }
  private hand(t: number): V3 { const s = this.sitP(1), u = smooth(T_TILE - 1.3, T_TILE - 0.3, t); return [s[0] - 20 + u * 6, FLOOR + 44 - u * 14, s[2] - 30 - u * 30]; }

  protected override lookAt(t: number): Look {
    if (t < T0 - 0.5) return super.lookAt(t);
    const lit = smooth(T_TILE, T_TILE + 0.5, t), f = 1 - smooth(T_FADE, T_OUT, t), g = (EVE.post as any).grade?.gain ?? [1, 1, 1];
    return { ...EVE, clouds: 0, cloudCover: 0, rays: 0, fog: [0.03, 0.025, 0.07], fogDensity: 0.00075, stars: 1, horizon: [0.1, 0.06, 0.14], glow: [0.1, 0.06, 0.1], mid: [0.03, 0.03, 0.1], emisGain: (EVE.emisGain ?? 1) * (1 + lit * 0.5), post: { ...EVE.post, bloom: ((EVE.post as any).bloom ?? 0.6) + lit * 0.25, grade: { ...(EVE.post as any).grade, gain: [g[0] * f, g[1] * f, g[2] * f], lift: [0, 0, 0] } as any } };
  }

  protected override update(t: number) {
    super.update(t);
    const on = t > T_UP + 5; this.gm.root.visible = this.gw.root.visible = on; this.farG.visible = !on; if (!on) return;
    const lean = smooth(T_TILE - 1.4, T_TILE - 0.2, t) * (1 - smooth(T_TILE + 0.4, T_TILE + 1.8, t)), tog = smooth(T_TILE + 1.2, T_TILE + 3, t);
    const mBase = POSES.sit(t * 0.5), wBase = POSES.sit(t * 0.5 + 2);
    const reach: Pose = { ...wBase, body: [0.55, 0, 0], armR: [-1.9, 0.2, 0], head: [0.2, 0, 0] };
    const mp = lerpPose(lerpPose(mBase, { ...mBase, head: [0.3, -0.5, 0] }, lean), POSES.sitTogether(t * 0.5, 1), tog);
    const wp = lerpPose(lerpPose(wBase, reach, lean), POSES.sitTogether(t * 0.5 + 2, -1), tog);
    const sx = lerp(92, 47, tog), glow = 0.55 + smooth(T_TILE, T_TILE + 0.4, t) * 0.3;
    this.gm.set({ p: [-sx, FLOOR, SIT_Z], yaw: PI, scale: GS }, mp, 0.5, glow); this.gw.set({ p: [sx, FLOOR, SIT_Z], yaw: PI, scale: GS }, wp, 0.5, glow);
    this.gm.setFace('smile'); this.gw.setFace('smile');
  }

  protected override shot(t: number): Shot {
    if (t < T0) return super.shot(t);
    // spiral down: overhead (matching act 12's last frame) -> their eye level, facing them across the picture
    const u = smooth(T0, bar(110) + 0.5, t), e = u * u * (3 - 2 * u), y0 = upY(T0), el = lerp(PI / 2 - 0.002, 0.13, e), az = lerp(0, PI * 1.08, e), r = lerp(y0 - C[1], 215, e * e), k = smooth(0, 0.6, e);
    const c: V3 = [lerp(MOSAIC[0], C[0], k), lerp(12, C[1], k), lerp(MOSAIC[2] + 0.2 + BAND * FS * 0.5, C[2], k)];
    const p: V3 = [c[0] + Math.sin(az) * Math.cos(el) * r, lerp(y0, c[1] + Math.sin(el) * r, smooth(0, 0.05, e)), c[2] + Math.cos(az) * Math.cos(el) * r];
    return { p, l: c, fov: lerp(60, 42, e), aperture: e * 6, focus: r, shadowAt: [0, 12, 10], shadowExt: 240, far: 4000 };
  }
}
