// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 1 (0 - 16.2 s, chant intro): grey ruin field. Wren sets the one gold tile; every chant bar a ring runs out
// from the mosaic and the rubble flies back into Vesper, grey turning gold behind the ring front.
import * as THREE from 'three';
import { AshStage, GOLD, ASH, mixLook, bar, BAR } from '../world/stage';
import { camTrack, type CamKey, type Shot } from '../../../engine/voxel/render/stage';
import { PK } from '../../../engine/voxel/render/particles';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, type Flight } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose, handPoint, type Pose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, fbm2, hash2, hash3, smooth, type V3 } from '../../../engine/voxel/core/math';
import { ground, FORUM_Y, MOSAIC, MOSAIC_R, AQ_Z, AQ_TOP } from '../world/vesper';
import { MILO, WREN } from '../world/cast';

const [MX, , MZ] = MOSAIC;
// ring front radius at each bar start (pulse out on the downbeat, settle through the bar)
const RK = [0, 15, 40, 64, 104, 156, 240, 420, 600];
export function ringR(t: number) {
  const u = (t - bar(0)) / BAR; if (u <= 0) return 0; const k = Math.min(7, Math.floor(u)), f = clamp(u - k);
  return RK[k]! + (RK[k + 1]! - RK[k]!) * (1 - (1 - f) * (1 - f));
}
function ringT(d: number) {
  let k = 0; while (k < 7 && d > RK[k + 1]!) k++;
  const f = clamp((d - RK[k]!) / (RK[k + 1]! - RK[k]!));
  return bar(k) + (1 - Math.sqrt(1 - f)) * BAR;
}
const inForum = (x: number, z: number) => Math.abs(x) <= 62 && z >= -36 && z <= AQ_Z + 6;
/** top of what is still standing in the ruin at (x, z) */
function ruinY(x: number, z: number) {
  const base = inForum(x, z) ? FORUM_Y : ground(x, z);
  const n = fbm2(x * 0.09, z * 0.09, 51, 3), s = n > 0.62 ? Math.floor((n - 0.62) * 22 + hash2(x, z, 3) * 2.2) : hash2(x, z, 5) < 0.05 ? 1 : 0;
  return base + Math.min(5, s);
}
const TITLE_T = bar(6);
const WREN_P: V3 = [1.75, FORUM_Y + 1, 11.3];
const wrenKneel = (t: number): Pose => { const k = POSES.kneel(t); k.armR = [-0.95 - 0.35 * smooth(0.2, bar(0), t), 0.1, -0.35]; k.head = [0.45, 0, 0]; k.body = [0.32, 0, 0]; return k; };
const HAND = handPoint({ p: WREN_P, yaw: -2.1 }, wrenKneel(0.1));

// opening camera sits low inside the mosaic: keep its lens clear of flying blocks
const nearCam = (x: number, z: number, r: number) => Math.hypot(x + 3.7, z - 6.9) < r || Math.hypot(x + 1.6, z - 8.7) < r * 0.6;

export default class Act01 extends AshStage {
  private milo!: VoxelCharacter; private wren!: VoxelCharacter;
  protected build() {
    this.look = ASH;
    const arrive = (x: number, y: number, z: number): number | null => {
      const d = Math.hypot(x + 0.5 - MX - 0.5, z + 0.5 - MZ - 0.5);
      if (y === FORUM_Y && d <= MOSAIC_R + 0.3) return d < 0.3 ? bar(0) : bar(0) + 0.5 + d * 0.11 + hash2(x, z, 9) * 0.2;
      const ry = ruinY(x, z); if (y <= ry) return null;
      return Math.max(bar(0) + 0.5, ringT(d)) + Math.min(1.1, (y - ry) * 0.03) + hash3(x, y, z) * 0.22;
    };
    this.city({ span: (x, y, z) => { const t = arrive(x, y, z); return t === null ? null : [t, 1e7]; } });
    this.volcano();
    const g = this.V.g;

    // ---- flights: a share of the exposed blocks fly up out of the rubble and land exactly when their span opens
    const fl: Flight[] = [], rub = new Grid('rubble'), rubT = new Map<string, number>();
    const RUB = [B.cobble!, B.sandstone!, B.andesite!, B.smooth_sandstone!, B.tuff!, B.stone_bricks!, B.cut_sandstone!];
    g.each((x, y, z, id, st) => {
      const d = Math.hypot(x - MX, z - MZ); if (d > 190) return;
      const t1 = arrive(x, y, z); if (t1 === null) return;
      const mosaic = y === FORUM_Y && d <= MOSAIC_R + 0.3;
      if (!mosaic) {
        if (g.get(x + 1, y, z) && g.get(x - 1, y, z) && g.get(x, y + 1, z) && g.get(x, y, z + 1) && g.get(x, y, z - 1)) return;
        const p = d < 45 ? 0.5 : d < 80 ? 0.3 : d < 120 ? 0.16 : 0.07;
        if (hash3(x * 3 + 1, y * 5, z * 7 + 2) > p) return;
      }
      if (d < 0.3 && y === FORUM_Y) { fl.push({ id, state: st, p0: [HAND[0], HAND[1] - 0.1, HAND[2]], p1: [x + 0.5, y + 0.5, z + 0.5], t0: 0.25, t1, t2: t1, path: PATH.Ease, s0: 0.3, glow: 0, sky: 15 }); return; }
      const h1 = hash3(x, y, z + 11), h2 = hash3(x + 7, y, z), a = Math.atan2(z - MZ, x - MX) + (h1 - 0.5) * 1.6, out = mosaic ? 0.6 + h2 * 1.6 : -2 + h2 * 9;
      const jit = mosaic ? 0.8 : 5, sx = x + Math.cos(a) * out + (h2 - 0.5) * jit, sz = z + Math.sin(a) * out + (h1 - 0.5) * jit, sy = ruinY(Math.round(sx), Math.round(sz)) + 1.5;
      const dur = mosaic ? Math.min(t1 - bar(0) - 0.04, 0.7 + h1 * 0.4) : 0.85 + h2 * 0.75 + Math.min(0.5, (y - sy) * 0.02);
      if (t1 < bar(1) + 0.4 && (nearCam(sx, sz, 5) || nearCam(x, z, 5))) return;
      fl.push({ id, state: st, p0: [sx, sy, sz], p1: [x + 0.5, y + 0.5, z + 0.5], t0: Math.max(bar(0) + 0.03, t1 - dur), t1: Math.max(t1, bar(0) + 0.5), t2: Math.max(t1, bar(0) + 0.5), path: PATH.Arc, lift: mosaic ? 0.22 : 0.28 + h1 * 0.3, spin: 4 + h2 * 6, s0: mosaic ? 0.15 : 0.3, glow: 0.06, ax: [h1 - 0.5, 0.6, h2 - 0.5, 0.3], sky: 15 });
    });
    console.info('[act01] flights', fl.length);
    this.addFlights(fl);

    // ---- rubble lying in the ruin field, taken up as the ring passes
    for (let x = -170; x <= 170; x++) for (let z = -150; z <= 190; z++) {
      const d = Math.hypot(x - MX, z - MZ); if (d > 170 || d < 2.5) continue;
      const n = fbm2(x * 0.16, z * 0.16, 77, 3), hgt = n > 0.6 ? Math.min(3, Math.floor((n - 0.6) * 16)) + (hash2(x, z, 8) < 0.3 ? 1 : 0) : hash2(x, z, 12) < 0.035 ? 1 : 0;
      if (!hgt || nearCam(x, z, 3.2)) continue; const y0 = ruinY(x, z) + 1; if (g.get(x, y0 - 1, z) === B.water) continue;
      const t = Math.max(bar(0) + 0.15, ringT(d) - 0.35) + hash2(x, z, 14) * 0.3;
      for (let k = 0; k < hgt; k++) { rub.set(x, y0 + k, z, RUB[Math.floor(hash3(x, k, z) * RUB.length)]!); rubT.set(`${x},${y0 + k},${z}`, t - k * 0.08); }
    }
    this.addGrid(rub, { constLight: [15, 0], span: (x, y, z) => [-1e7, rubT.get(`${x},${y},${z}`) ?? 0] });

    // ---- title: POMPEII stands up on the aqueduct, letter by letter through bar 6
    const tg = new Grid('title'), tT = new Map<string, number>(), W = wordCells('POMPEII', 'block'), S = 2, x0 = Math.round((W.width * S) / 2), ty = AQ_TOP + 2, tf: Flight[] = [];
    for (let x = -x0 - 2; x <= x0 + 1; x++) for (const z of [AQ_Z + 1, AQ_Z + 2]) { tg.set(x, ty, z, B.smooth_quartz!); tT.set(`${x},${ty},${z}`, TITLE_T - 0.4 + Math.abs(x) * 0.006); }
    W.cells.forEach(([c, r]) => {
      const li = W.spans.findIndex(([a, w]) => c >= a && c < a + w);
      for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) for (const z of [AQ_Z + 1, AQ_Z + 2]) {
        const x = x0 - 1 - (c * S + i), y = ty + 1 + r * S + j, t1 = TITLE_T + li * 0.21 + r * 0.035 + hash3(x, y, z) * 0.12;
        tg.set(x, y, z, B.gold_block!); tT.set(`${x},${y},${z}`, t1);
        const h1 = hash3(x, y, z + 3), h2 = hash3(x + 5, y, z), sx = x * 0.6 + (h1 - 0.5) * 40, sz = 20 + h2 * 44;
        tf.push({ id: B.gold_block!, p0: [sx, FORUM_Y + 1.5, sz], p1: [x + 0.5, y + 0.5, z + 0.5], t0: t1 - 1.15 - h1 * 0.5, t1, t2: t1, path: PATH.Arc, lift: 0.35 + h2 * 0.25, spin: 6, s0: 0.25, glow: 0.1, ax: [h1 - 0.5, 0.5, h2 - 0.5, 0.25], sky: 15 });
      }
    });
    this.addGrid(tg, { constLight: [15, 0], span: (x, y, z) => [tT.get(`${x},${y},${z}`) ?? 0, 1e7] });
    this.addFlights(tf);

    // ---- cast
    this.milo = new VoxelCharacter(MILO, 5); this.wren = new VoxelCharacter(WREN, 6);
    this.S.add(this.milo.root, this.wren.root);

    // ---- air: ash everywhere, gold motes, dust kicked up at each ring pulse
    this.fx.field(PK.SNOW, 2600, [90, 50, 90], [0.62, 0.62, 0.64], 0.9, 0.09);
    this.fx.field(PK.DUST, 900, [70, 40, 70], [1, 0.8, 0.5], 1.6, 0.05, 31);
    for (let k = 1; k <= 6; k++) { const R = RK[k]!, n = Math.min(90, Math.round(R * 0.9));
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k, x = MX + Math.cos(a) * R, z = MZ + Math.sin(a) * R; if (R > 110 && Math.abs(x) > 90) continue;
        this.fx.burst([x, ruinY(Math.round(x), Math.round(z)) + 1, z], bar(k) - 0.05, 5, PK.PUFF, { speed: 2.2, dir: [Math.cos(a), 0.8, Math.sin(a)], spread: 0.5, life: 1.6, size: 1.5, col: [0.72, 0.68, 0.62], gain: 0.8, jitter: 0.25 }); } }
    this.fx.burst([MX + 0.5, FORUM_Y + 1.1, MZ + 0.5], bar(0), 70, PK.SPARK, { speed: 5, dir: [0, 1, 0], spread: 0.8, life: 1.1, size: 0.12, col: [1, 0.78, 0.3], gain: 9 });
  }

  protected override lookAt(t: number) { return mixLook(ASH, GOLD, smooth(bar(0) + 0.2, bar(2), t) * 0.55 + smooth(bar(2), bar(5), t) * 0.45); }
  protected override update(t: number) {
    const R = ringR(t), U = this.U;
    U.uWorldSat.value = 0.1; U.uMemOut.value.setRGB(0.78, 0.79, 0.82);
    if (t < bar(0)) U.uMem.value.set((HAND[0] + MX + 0.5) / 2, (HAND[1] + FORUM_Y) / 2, (HAND[2] + MZ + 0.5) / 2, 1.5); else U.uMem.value.set(MX + 0.5, FORUM_Y, MZ + 0.5, Math.max(0.9, R - 1.5));
    U.uMemEdge.value.set(1.1, 0.72, 0.26, 0.8 + R * 0.02);
    this.fx.u.uSat.value = 0.4 + 0.6 * smooth(bar(1), bar(5), t);
    // Wren kneels, sets the tile, then both stand and watch the city come back
    const up = smooth(bar(0) + 0.5, bar(0) + 1.5, t), cheer = smooth(bar(5), bar(5) + 0.8, t);
    const wK = wrenKneel(t);
    this.wren.set({ p: WREN_P, yaw: -2.1 + up * 0.9 + cheer * 3.3 }, lerpPose(lerpPose(wK, POSES.lookUp(t), up), POSES.cheer(t), cheer), 1, 0);
    this.wren.setFace(t < bar(0) + 0.6 ? 'open' : 'smile');
    this.milo.set({ p: [-1.9, FORUM_Y + 1, 12.6], yaw: 2.2 - up * 1.4 - cheer * 0.8 }, lerpPose(lerpPose(POSES.stand(t), POSES.lookUp(t + 1), up), POSES.point(t), cheer), 1, 0);
    this.milo.setFace(t < bar(0) + 0.4 ? 'open' : up < 1 ? 'surprise' : 'smile');
  }
  protected shot(t: number): Shot {
    // keys in polar form around the mosaic: p = [angle, radius, height above the forum]
    const K: CamKey[] = [
      { t: 0, p: [3.95, 5.2, 0.75], l: [0.9, 13.35, 10.8], fov: 30 },
      { t: bar(0), p: [4.05, 5.8, 0.95], l: [0.8, 13.3, 10.7], fov: 31 },
      { t: bar(1), p: [4.5, 15, 5.5], l: [0, 14, 9], fov: 42 },
      { t: bar(2), p: [5.3, 28, 11], l: [0, 17, 4], fov: 50 },
      { t: bar(4), p: [6.6, 33, 19], l: [0, 20, 6], fov: 52 },
      { t: bar(5), p: [8.1, 29, 19], l: [0, 24, 40], fov: 52 },
      { t: bar(6), p: [Math.PI * 3, 36, 16], l: [0, 29, 70], fov: 52 },
      { t: bar(7), p: [Math.PI * 3, 31, 15], l: [0, 31, 70], fov: 52 },
      { t: 16.2, p: [Math.PI * 3, -58, 9], l: [0, 22, 150], fov: 62 },
      { t: 17.6, p: [Math.PI * 3, -130, 12], l: [0, 22, 230], fov: 62 },
    ];
    const c = camTrack(K, t), [a, r, h] = c.p;
    const p: V3 = [MX + 0.5 + Math.sin(a) * r, FORUM_Y + 1 + h, MZ + 0.5 + Math.cos(a) * r];
    return { p, l: c.l, fov: c.fov, shadowAt: [0, FORUM_Y, 20], shadowExt: 130, aperture: t < bar(1) ? 2.2 : 0.8, focus: t < bar(1) ? Math.hypot(p[0] - 1.4, p[1] - 13.8, p[2] - 11) : undefined };
  }
}
