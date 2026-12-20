// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 5 (63.1 - 70.6 s, "how am I gonna be an optimist about this" x2): the grey temple steps. The kids turn round and
// look up: a block plume climbs out of the volcano and throws the question into the sky word by word, far away. Then the
// camera cranes over the temple roof and the question comes again, nearer and bigger, until the ash takes the frame.
import * as THREE from 'three';
import { AshStage, ASH, mixLook, bar } from '../world/stage';
import { camTrack, type CamKey, type Shot } from '../../../engine/voxel/render/stage';
import type { Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { POSES, lerpPose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, fbm2, hash2, lerp, smooth, type V3 } from '../../../engine/voxel/core/math';
import { buildVesper, FORUM_Y, VOLCANO } from '../world/vesper';
import { MILO, WREN } from '../world/cast';

const T0 = bar(33), T_END = bar(37);
const WORDS = ['HOW', 'AM', 'I', 'GONNA', 'BE', 'AN', 'OPTIMIST', 'ABOUT', 'THIS'], LINE = [0, 0, 0, 1, 1, 1, 2, 3, 3], LTXT = ['HOW AM I', 'GONNA BE AN', 'OPTIMIST', 'ABOUT THIS'];
const W1 = [63.94, 64.4, 64.78, 65.02, 65.2, 65.36, 65.6, 66.26, 66.64], W2 = [67.82, 68.36, 68.56, 68.74, 68.96, 69.1, 69.36, 70.1, 70.44];
const T_CRANE = 67.25, FY = FORUM_Y + 1, KID_Z = -27, KID_Y = 15, PLUME: V3 = [VOLCANO.cx, 236, VOLCANO.cz], PS = 11;
const DARK: Look = { ...ASH, zenith: [0.08, 0.085, 0.1], mid: [0.2, 0.2, 0.22], horizon: [0.42, 0.4, 0.38], light: [0.8, 0.76, 0.76], fog: [0.36, 0.36, 0.37] };
const backOut = (u: number) => { const q = clamp(u) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
const shake = (t: number) => { let e = 0; for (const w of W2) if (t > w) e += Math.exp(-(t - w) * 7); return Math.min(1.5, e); };

export default class Act05 extends AshStage {
  private milo!: VoxelCharacter; private wren!: VoxelCharacter;
  protected build() {
    this.look = ASH;
    this.V = buildVesper();
    this.city(); this.volcano();

    // ---- the banner of act 4, still hanging, grey now
    const ban = new Grid('banner'), masts = new Grid('masts'), txt = new Set<string>();
    ['NOTHING', 'CHANGED', 'AT ALL'].forEach((w, i) => { const C = wordCells(w, 'block'), ox = -Math.floor(C.width / 2); for (const [c, r] of C.cells) txt.add(`${ox + c},${40 - i * 8 + r}`); });
    for (let x = -22; x <= 22; x++) for (let y = 23; y <= 47; y++) ban.set(x, y, -33, txt.has(`${x},${y}`) ? B.white_wool! : Math.abs(x) === 22 || y === 23 || y === 47 ? B.yellow_wool! : B.red_wool!);
    for (const x of [-23, 23]) { for (let y = FY; y <= 49; y++) masts.set(x, y, -33, B.stripped_spruce_log!); masts.set(x, 50, -33, B.gold_block!); }
    for (let x = -22; x <= 22; x++) masts.set(x, 48, -33, B.stripped_spruce_log!);
    this.addGrid(masts, { light: { field: this.lf } }); this.addGrid(ban, { constLight: [15, 0] });

    // ---- the plume: a hollow block column that climbs out of the crater and mushrooms
    const plume = new Grid('plume'), H = 62, rad = (y: number) => 3.2 + y * 0.06 + (y > 40 ? Math.pow((y - 40) / 22, 0.6) * 24 : 0) - (y > 56 ? (y - 56) * 3.2 : 0);
    for (let y = 0; y <= H; y++) { const r0 = rad(y), R = Math.ceil(r0 + 4);
      for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
        const n = fbm2(x * 0.22 + y * 0.13, z * 0.22 - y * 0.09, 31, 3), r = r0 * (0.72 + n * 0.6), d = Math.hypot(x, z);
        if (d > r || d < r - 2.2) continue;
        const sh = fbm2(x * 0.5, (y + z) * 0.5, 5, 2);
        plume.set(x, y, z, y < 3 && sh > 0.5 ? B.orange_concrete ?? B.gray_concrete! : sh > 0.7 ? B.light_gray_concrete! : sh > 0.36 ? B.gray_concrete! : B.black_concrete!);
      } }
    const riseT = (y: number) => T0 + 0.25 + Math.pow(y / H, 0.8) * 3.4;
    const pp = this.addPiece((t) => ({ p: [PLUME[0], PLUME[1], PLUME[2]], q: [0, Math.sin(t * 0.02), 0, Math.cos(t * 0.02)], s: PS }));
    this.addGrid(plume, { parent: pp.group, constLight: [15, 0], castShadow: false, span: (x, y, z) => [riseT(y) + hash2(x, z, 3) * 0.25, 1e7] });
    for (let i = 0; i < 40; i++) { const y = (i / 40) * H; this.fx.burst([PLUME[0] + (hash2(i, 1, 2) - 0.5) * 90, PLUME[1] + y * PS, PLUME[2] + 40], riseT(y), 8, PK.CLOUD, { speed: 22, dir: [0, 1, 0.3], spread: 0.9, life: 3.5, size: 46, col: [0.42, 0.42, 0.44], gain: 0.8, jitter: 0.4 }); }

    // ---- the question, twice: far and small, then near and huge
    const word = (i: number, pass: 0 | 1) => {
      const S = pass ? 5 : 4, z1 = pass ? -250 : -170, yTop = pass ? 196 : 226, tw = (pass ? W2 : W1)[i]!, li = LINE[i]!;
      const full = wordCells(LTXT[li]!, 'block'), first = LINE.indexOf(li), ci = WORDS.slice(first, i).reduce((a, w) => a + w.length + 1, 0), off = full.spans[ci]![0];
      const C = wordCells(WORDS[i]!, 'block'), g = new Grid('w'), D = pass ? 4 : 3;
      for (const [c, r] of C.cells) for (let d = 0; d < D; d++) g.set(c, r, -d, d === 0 ? B.black_concrete! : B.gray_concrete!);
      const x1 = (-full.width / 2 + off) * S, y1 = yTop - li * 9 * S, src: V3 = [PLUME[0] - C.width * 0.5, PLUME[1] + 330, PLUME[2]];
      const pc = this.addPiece((t) => {
        const u = pass ? backOut((t - tw + 0.3) / 0.42) : smooth(tw - 0.4, tw + 0.05, t), gone = pass ? 0 : smooth(T_CRANE + 0.15, T_CRANE + 0.6, t);
        const drift = pass ? Math.max(0, t - tw) * 9 : 0, sh = pass ? shake(t) * 1.6 : 0;
        return { p: [lerp(src[0], x1, u), lerp(src[1], y1, u) + Math.sin(t * 31 + i) * sh + gone * 60, lerp(src[2], z1, u) + drift + gone * -80], q: [0, 0, 0, 1], s: S * lerp(0.2, 1, clamp(u)) * (1 - gone) + 0.001 };
      }, { visible: (t) => t > tw - 0.42 && (pass === 1 || t < T_CRANE + 0.6) });
      this.addGrid(g, { parent: pc.group, constLight: [15, 0], castShadow: false });
      for (let k = 0; k < 4; k++) this.fx.burst([x1 + (k / 3) * C.width * S, y1 + 3 * S, z1 - 14], tw - 0.04, 5, PK.CLOUD, { speed: pass ? 26 : 14, dir: [0, 0.4, 0], spread: 1, life: 1.6, size: pass ? 26 : 14, col: [0.4, 0.4, 0.42], gain: 0.8, jitter: 0.1 });
    };
    for (let i = 0; i < WORDS.length; i++) { word(i, 0); word(i, 1); }

    this.milo = new VoxelCharacter(MILO, 5); this.wren = new VoxelCharacter(WREN, 6); this.S.add(this.milo.root, this.wren.root);
    // ---- air: ash fall everywhere, and the wall of it that takes the frame at the end
    this.fx.field(PK.SNOW, 2600, [90, 60, 90], [0.74, 0.74, 0.76], 1.0, 0.11, 71);
    this.fx.field(PK.DUST, 900, [70, 40, 70], [0.8, 0.8, 0.82], 0.9, 0.05, 72);
    for (let i = 0; i < 46; i++) this.fx.burst([(hash2(i, 1, 9) - 0.5) * 150, 60 + hash2(i, 2, 9) * 70, -130 + hash2(i, 3, 9) * 30]
, 69.75 + hash2(i, 4, 9) * 0.45, 8, PK.CLOUD, { speed: 70, dir: [0, 0, 1], spread: 0.35, life: 1.6, size: 34, col: [0.34, 0.34, 0.36], gain: 0.9, jitter: 0.2 });
  }

  protected override lookAt(t: number): Look {
    const L = mixLook(ASH, DARK, smooth(T0, 69.6, t)), f = smooth(70.05, T_END, t);
    return { ...L, fogDensity: lerp(0.0007, 0.0011, smooth(T0, 69, t)) + f * f * 0.12 };
  }
  protected override update(t: number) {
    const U = this.U;
    U.uWorldSat.value = 0.12; U.uMemOut.value.setRGB(0.78, 0.79, 0.82);
    U.uMem.value.set(0, 0, 30300, 30000); U.uMemEdge.value.set(0, 0, 0, 9);
    const turn = (d: number) => Math.PI * smooth(63.35 + d, 63.95 + d, t), up = smooth(63.7, 64.4, t);
    this.wren.set({ p: [0.9, KID_Y, KID_Z], yaw: -0.25 + turn(0.12) * -0.92 }, lerpPose(POSES.holdHand(t, -1), POSES.lookUp(t + 2), up), 1, 0);
    this.milo.set({ p: [-0.7, KID_Y, KID_Z], yaw: turn(0) }, POSES.lookUp(t), 1, 0);
    this.wren.setFace('open'); this.milo.setFace('surprise');
  }
  protected shot(t: number): Shot {
    const K: CamKey[] = [
      { t: T0, p: [0, 17.6, -19], l: [0, -0.02, 0], fov: 40 },
      { t: 63.85, p: [0, 17.2, -17.5], l: [0, 0, 0], fov: 40 },
      { t: 64.75, p: [0, 15, 36], l: [0, 0.44, 0], fov: 52 },
      { t: 66.0, p: [0, 15.3, 39], l: [0, 0.46, 0], fov: 52 },
      { t: 67.0, p: [0, 15.6, 40.6], l: [0, 0.47, 0], fov: 52 },
      { t: T_CRANE, p: [0, 16.4, 40.4], l: [0, 0.47, 0], fov: 52 },
      { t: 67.95, p: [0, 72, -8], l: [0, 0.2, 0], fov: 58 },
      { t: 70.0, p: [0, 84, -26], l: [0, 0.15, 0], fov: 60 },
      { t: T_END, p: [0, 88, -60], l: [0, 0.14, 0], fov: 62 },
      { t: T_END + 1, p: [0, 90, -110], l: [0, 0.14, 0], fov: 62 },
    ];
    const k = camTrack(K, t), sh = shake(t) * 0.5, yaw = k.l[0] + Math.sin(t * 37) * 0.004 * sh, pitch = k.l[1] + Math.sin(t * 43 + 1) * 0.005 * sh, p = k.p as V3;
    const l: V3 = [p[0] + Math.sin(yaw) * Math.cos(pitch) * 60, p[1] + Math.sin(pitch) * 60, p[2] - Math.cos(yaw) * Math.cos(pitch) * 60];
    const close = t < 64.0;
    return { p, l, fov: k.fov, shadowAt: [0, 12, -10], shadowExt: 110, aperture: close ? 0.8 : 0, focus: close ? Math.hypot(p[1] - 16.6, p[2] - KID_Z) : undefined, far: 3000 };
  }
}
