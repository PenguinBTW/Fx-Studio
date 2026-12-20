// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 6 (70.6 - 85.6 s, verse 2): the ash parts on a night festival in the amphitheatre. A ring dance under lantern
// strings, four banners that drop round the rim as the camera whips to each (CAUGHT UP / AND LOST / IN ALL OF / OUR VICES).
// "In your pose as the dust settled around us": the dance winds down, ash falls, a grey front closes in and everyone
// turns to stone mid-step; the line itself settles as dust on the arena floor. Only Milo and Wren keep their colour.
import { AshStage, ASH, mixLook, bar } from '../world/stage';
import { camTrack, type CamKey, type Shot } from '../../../engine/voxel/render/stage';
import { LOOKS, type Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, type Flight } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose, type Pose as RigPose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter, VoxelCrowd, type CrowdMember, type Look as Skin } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, hash2, lerp, smooth, type V3 } from '../../../engine/voxel/core/math';
import { buildVesper, ARENA, FORUM_Y } from '../world/vesper';
import { MILO, WREN } from '../world/cast';

const T0 = bar(37), T_END = bar(45), TAU = Math.PI * 2, A = ARENA, Y0 = FORUM_Y, FY = Y0 + 1;
const BAN = [['CAUGHT UP', 72.7], ['AND LOST', 74.38], ['IN ALL OF', 75.22], ['OUR VICES', 77.12]] as const;
const T_SLOW = 79.1, T_STOP = 81.9, T_STONE = 81.0, T_STONE1 = 83.7;
/** dance clock: runs with the song, winds down to a dead stop between "in your pose" and "the dust" */
const tau = (t: number) => t < T_SLOW ? t : t > T_STOP ? T_SLOW + (T_STOP - T_SLOW) / 2 : T_SLOW + (t - T_SLOW) - (t - T_SLOW) ** 2 / (2 * (T_STOP - T_SLOW));
const KID: V3 = [A.cx, FY, A.cz + 9.5];
/** the grey front closes in on the kids */
const stoneR = (t: number) => lerp(95, 2.4, smooth(T_STONE, T_STONE1, t));
const stoneT = (x: number, z: number) => { const d = Math.hypot(x - KID[0], z - KID[2]); let a = T_STONE, b = T_STONE1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (stoneR(m) > d) a = m; else b = m; } return a; };
const NIGHT: Look = { ...LOOKS.nightSnow!, zenith: [0.008, 0.012, 0.06], mid: [0.03, 0.035, 0.12], horizon: [0.16, 0.09, 0.14], light: [0.3, 0.36, 0.7], hemi: 0.42, fog: [0.07, 0.05, 0.1], fogDensity: 0.002, blockLight: [1.0, 0.56, 0.26], emisGain: 3.6, clouds: 0.3 } as Look;
const FOLK: Skin[] = [
  { skin: 0xd9a57c, hair: 0x3a2a1c, top: 0x8a1f3a, bottom: 0xe8dcc0, shoes: 0x5a4030, sleeves: 'short' },
  { skin: 0xf0c6a4, hair: 0x6a4a2a, top: 0xd8a02c, bottom: 0x7a2a3a, shoes: 0x4a3524, skirt: true, longHair: true },
  { skin: 0xa86e48, hair: 0x18100c, top: 0x6a2a7a, bottom: 0xd8c8a8, shoes: 0x3a2a1c, sleeves: 'short' },
  { skin: 0xe8b890, hair: 0xb07030, top: 0xc8322c, bottom: 0xf2ead8, shoes: 0x6a4a2a, skirt: true },
  { skin: 0xc98f66, hair: 0x2a1c12, top: 0xf2ead8, top2: 0xc8a030, bottom: 0x8a1f3a, shoes: 0x4a3524 },
  { skin: 0xf0c6a4, hair: 0x1c1418, top: 0x2f6a8a, bottom: 0xe8dcc0, shoes: 0x5a4030, longHair: true, skirt: true, scarf: 0xd8a02c },
  { skin: 0x8a5a3a, hair: 0x100c08, top: 0xe07a2c, bottom: 0x4a2a3a, shoes: 0x2a1c12, sleeves: 'short' },
  { skin: 0xe0b088, hair: 0x4a2a1a, top: 0x9a2a5a, bottom: 0xd8c8a8, shoes: 0x6a4a2a, skirt: true, beret: 0xd8a02c },
];
const STONE: Skin[] = [0, 1, 2, 3].map((i) => { const g = [0x9a9a9c, 0x8c8c90, 0xa6a6a8, 0x949498][i]!, d = [0x7c7c80, 0x747478, 0x88888c, 0x6e6e72][i]!; return { skin: g, hair: d, top: g, bottom: d, shoes: d, eyes: d, skirt: i % 2 === 1, longHair: i % 2 === 1 }; });

export default class Act06 extends AshStage {
  private milo!: VoxelCharacter; private wren!: VoxelCharacter; private live!: VoxelCrowd; private stone!: VoxelCrowd;
  protected build() {
    this.look = NIGHT;
    const V = this.V = buildVesper(), g = V.g, E = (e: number, a: number): [number, number] => [A.cx + Math.cos(a) * A.rx * e, A.cz + Math.sin(a) * A.rz * e];

    // ---- lantern strings: a ring round the dance floor and twelve lines up over the seats to the rim
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * TAU, a1 = ((i + 1) / 12) * TAU;
      for (let k = 1; k < 8; k++) { const a = lerp(a0, a1, k / 8), [x, z] = E(0.44, a); g.set(Math.round(x), Y0 + 10 - Math.round(Math.sin((k / 8) * Math.PI) * 2), Math.round(z), k % 2 ? B.shroomlight! : B.glowstone!); }
      for (let k = 1; k <= 13; k++) { const u = k / 14, [x, z] = E(lerp(0.44, 0.95, u), a0), y = Y0 + 10 + Math.round(u * 17 + Math.sin(u * Math.PI) * -1.5 + 6 * u * (1 - u)); if (k % 2 === 0) g.set(Math.round(x), y, Math.round(z), (k + i) % 4 === 0 ? B.shroomlight! : B.glowstone!); }
    }
    for (let x = A.cx - 22; x <= A.cx + 22; x++) for (let z = A.cz - 18; z <= A.cz + 18; z++) if (Math.hypot((x - A.cx) / A.rx, (z - A.cz) / A.rz) < 0.425) for (let y = FY; y <= FY + 3; y++) if (g.get(x, y, z)) g.set(x, y, z, 0);
    for (let i = 0; i < 24; i++) { const [x, z] = E(0.415, ((i + 0.5) / 24) * TAU); g.set(Math.round(x), FY, Math.round(z), B.cut_sandstone!); g.set(Math.round(x), FY + 1, Math.round(z), B.glowstone!); }
    this.city(); this.volcano();

    // ---- four banners on the rim, each facing the centre, unrolling on its words
    const SIDES: { c: V3; r: [number, number] }[] = [
      { c: [A.cx, 0, A.cz - A.rz + 1], r: [1, 0] }, { c: [A.cx + A.rx - 1, 0, A.cz], r: [0, 1] }, { c: [A.cx, 0, A.cz + A.rz - 1], r: [-1, 0] }, { c: [A.cx - A.rx + 1, 0, A.cz], r: [0, -1] }];
    BAN.forEach(([w, tw], i) => {
      const S = SIDES[i]!, C = wordCells(w, 'block'), W = C.width + 6, H = C.height + 4, yb = Y0 + 28, ban = new Grid('ban'), posts = new Grid('posts'), txt = new Set(C.cells.map(([c, r]) => `${c + 3},${r + 2}`));
      const at = (c: number): [number, number] => [Math.round(S.c[0] + S.r[0] * (c - W / 2)), Math.round(S.c[2] + S.r[1] * (c - W / 2))];
      const rowT = new Map<number, number>();
      for (let c = 0; c < W; c++) for (let r = 0; r < H; r++) { const [x, z] = at(c); ban.set(x, yb + r, z, txt.has(`${c},${r}`) ? B.white_wool! : c === 0 || c === W - 1 || r === 0 || r === H - 1 ? B.yellow_wool! : B.red_wool!); rowT.set(yb + r, tw - 0.12 + (H - 1 - r) * 0.035); }
      for (const c of [-1, W]) { const [x, z] = at(c); for (let y = Y0 + 24; y <= yb + H; y++) posts.set(x, y, z, B.stripped_spruce_log!); posts.set(x, yb + H + 1, z, B.glowstone!); }
      for (let c = 0; c < W; c++) { const [x, z] = at(c); posts.set(x, yb + H, z, B.stripped_spruce_log!); }
      this.addGrid(posts, { constLight: [6, 13] });
      this.addGrid(ban, { constLight: [7, 14], span: (_x, y) => [rowT.get(y) ?? 0, 1e7] });
      for (let k = 0; k < 10; k++) { const [x, z] = at((k / 9) * W); this.fx.burst([x, yb + H, z], tw - 0.1, 8, PK.SPARK, { speed: 7, dir: [0, 1, 0], spread: 0.8, life: 0.9, size: 0.16, col: [1, 0.75, 0.3], gain: 7 }); }
    });

    // ---- the line that settles as dust on the arena floor
    const LINES = ['IN YOUR POSE', 'AS THE DUST', 'SETTLED', 'AROUND US'], WT = [[79.1, 80.04, 80.28], [81.06, 81.94, 82.1], [82.7], [84.2, 85.0]];
    const cells = LINES.map((l) => wordCells(l, 'block')), s = 30 / Math.max(...cells.map((c) => c.width)), LH = cells[0]!.height + 2, zTop = A.cz - 2 - (LINES.length * LH * s) / 2, fl: Flight[] = [];
    cells.forEach((C, li) => {
      const words = LINES[li]!.split(' '), x0 = A.cx - (C.width * s) / 2, zb = zTop + (li + 1) * LH * s - s;
      for (const [c, r] of C.cells) {
        let wi = 0, acc = 0; for (let k = 0; k < words.length; k++) { const sp = C.spans[acc]; if (sp && c >= sp[0]) wi = k; acc += words[k]!.length + 1; }
        const x = x0 + (c + 0.5) * s, z = zb - r * s, h1 = hash2(c, r, 40 + li), h2 = hash2(c, r, 50 + li), t1 = WT[li]![wi]! + h1 * 0.4, dur = 1.1 + h2 * 0.7;
        fl.push({ id: B.white_concrete ?? B.quartz_block!, p0: [x + (h1 - 0.5) * 5, FY + 14 + h2 * 10, z + (h2 - 0.5) * 5], p1: [x, FY + s * 0.5 - 0.02, z], t0: t1 - dur, t1, t2: 1e7, path: PATH.Ease, spin: 2 + h1 * 3, s0: 0.3, size: s, ax: [h1 - 0.5, 0.5, h2 - 0.5, 0.2], sky: 15, blk: 15 });
      }
    });
    console.info('[act06] dust text blocks', fl.length, 'scale', s.toFixed(2));
    this.addFlights(fl);

    // ---- the festival: a ring dance on the sand, a crowd on the seats
    const mem: CrowdMember[] = [], RING = 44, beat = (t: number) => (tau(t) - 1.194) / 0.4689;
    for (let i = 0; i < RING; i++) {
      const a0 = (i / RING) * TAU, ph = hash2(i, 1, 60);
      mem.push({ skin: i, sky: 0.9, blk: 0.8, at: (t) => {
        const a = a0 + tau(t) * 0.36, [x, z] = E(0.385, a), b = beat(t), hop = Math.abs(Math.sin(b * Math.PI)) * 0.34 * (t < T_STOP ? 1 : 0.6);
        return { pl: { p: [x, FY + hop, z], yaw: Math.atan2(-Math.sin(a) * A.rx, Math.cos(a) * A.rz) + Math.sin(b * Math.PI * 0.5 + ph * 6) * 0.5 }, pose: POSES.dance(b * 0.5 + ph) };
      } });
    }
    for (let i = 0, k = 0; k < 150 && i < 3000; i++) {
      const tier = 1 + Math.floor(hash2(i, 2, 61) * 9), a = hash2(i, 3, 61) * TAU, e = 0.42 + 0.58 * (tier + 0.5) / 11;
      if (Math.min(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) < 0.11) continue;
      const [x, z] = E(e, a), xi = Math.round(x), zi = Math.round(z); let y = Y0 + 30; while (y > Y0 && !g.get(xi, y, zi)) y--;
      if (y > Y0 + 24 || g.get(xi, y, zi) === B.glowstone || g.get(xi, y, zi) === B.shroomlight) continue;
      const yaw = Math.atan2(A.cx - x, A.cz - z), ph = hash2(i, 4, 61) * 9, kind = hash2(i, 5, 61);
      mem.push({ skin: k + 3, sky: 0.8, blk: 0.55 + hash2(i, 6, 61) * 0.3, at: (t) => {
        const tt = tau(t) + ph, P: RigPose = kind < 0.4 ? POSES.cheer(tt, 1) : kind < 0.7 ? POSES.wave(tt) : POSES.dance(tt * 1.06);
        return { pl: { p: [xi + 0.5, y + 1 + (kind < 0.4 ? Math.max(0, Math.sin(tt * 6.7)) * 0.25 * (t < T_STOP ? 1 : 0) : 0), zi + 0.5], yaw }, pose: P };
      } }); k++;
    }
    const sT = mem.map((m) => { const p = m.at(T_STOP + 1).pl.p; return stoneT(p[0], p[2]); });
    this.live = new VoxelCrowd(mem.map((m, i) => ({ ...m, at: (t) => ({ ...m.at(t), visible: t < sT[i]! }) })), FOLK);
    this.stone = new VoxelCrowd(mem.map((m, i) => ({ ...m, sky: 1, blk: 0.25, at: (t) => ({ ...m.at(t), visible: t >= sT[i]! }) })), STONE);
    this.S.add(this.live.group, this.stone.group);
    mem.forEach((m, i) => { const p = m.at(T_STOP + 1).pl.p; this.fx.burst([p[0], p[1] + 1, p[2]], sT[i]!, 7, PK.PUFF, { speed: 1.5, dir: [0, 1, 0], spread: 1, life: 1.3, size: 1.0, col: [0.7, 0.7, 0.72], gain: 0.7, jitter: 0.1 }); });
    this.milo = new VoxelCharacter(MILO, 5); this.wren = new VoxelCharacter(WREN, 6); this.S.add(this.milo.root, this.wren.root);

    // ---- air: confetti sparks while they dance, then ash, timed
    for (let i = 0; i < 90; i++) { const [x, z] = E(hash2(i, 1, 70) * 0.5, hash2(i, 2, 70) * TAU); this.fx.burst([x, FY + 10 + hash2(i, 3, 70) * 14, z], 72.2 + hash2(i, 4, 70) * 6.6, 9, PK.TRAIL, { speed: 2.4, dir: [0.2, -1, 0.1], spread: 0.6, life: 4, size: 0.14, col: i % 3 ? [1, 0.7, 0.3] : [1, 0.35, 0.4], gain: 2.4, jitter: 0.6 }); }
    for (let i = 0; i < 320; i++) { const [x, z] = E(Math.sqrt(hash2(i, 1, 71)) * 0.6, hash2(i, 2, 71) * TAU); this.fx.burst([x, FY + 8 + hash2(i, 3, 71) * 34, z], 79.0 + hash2(i, 4, 71) * 6.4, 9, PK.TRAIL, { speed: 2.0, dir: [0.15, -1, 0.05], spread: 0.5, life: 6, size: 0.13, col: [0.62, 0.62, 0.66], gain: 1.5, jitter: 0.8 }); }
    this.fx.field(PK.DUST, 700, [60, 30, 60], [1, 0.7, 0.4], 1.2, 0.05, 73);
  }

  protected override lookAt(t: number): Look {
    const f = 1 - smooth(T0 - 0.3, 71.5, t), L = mixLook(mixLook(NIGHT, ASH, f * 0.8), { ...NIGHT, light: [0.9, 0.95, 1.15], hemi: 1.0 } as Look, smooth(T_STONE, T_STONE1, t));
    return { ...L, fogDensity: 0.002 + f * f * 0.09 };
  }
  private kids(t: number) {
    const a = tau(t) * 2.3, done = smooth(T_STOP - 0.2, T_STOP + 0.9, t), r = lerp(0.85, 0.62, done), b = (tau(t) - 1.194) / 0.4689, hop = Math.abs(Math.sin(b * Math.PI)) * 0.3 * (1 - done);
    const w: V3 = [KID[0] + Math.cos(a) * r, FY + hop, KID[2] + Math.sin(a) * r], m: V3 = [KID[0] - Math.cos(a) * r, FY + hop, KID[2] - Math.sin(a) * r];
    return { w, m, wy: Math.atan2(m[0] - w[0], m[2] - w[2]), my: Math.atan2(w[0] - m[0], w[2] - m[2]), done, b };
  }
  protected override update(t: number) {
    const U = this.U, k = this.kids(t);
    U.uWorldSat.value = 0.1; U.uMemOut.value.setRGB(0.8, 0.81, 0.85);
    U.uMem.value.set(KID[0], KID[1] + 1, KID[2], t < T_STONE ? 30000 : stoneR(t)); U.uMemEdge.value.set(0.55, 0.55, 0.6, t < T_STONE ? 9 : 1.6);
    this.wren.set({ p: k.w, yaw: k.wy }, lerpPose(POSES.dance(k.b * 0.5), POSES.holdHand(t, -1), k.done), 1, 0.8);
    this.milo.set({ p: k.m, yaw: k.my + k.done * 0.9 }, lerpPose(POSES.dance(k.b * 0.5 + 0.5), POSES.lookUp(t), k.done), 1, 0.8);
    this.wren.setFace(t < T_STOP ? 'smile' : 'surprise'); this.milo.setFace(t < T_STOP + 0.4 ? 'smile' : 'surprise');
    this.live.update(t); this.stone.update(t);
  }
  protected shot(t: number): Shot {
    const P = Math.PI, cy = Y0 + 14;
    const K: CamKey[] = [
      { t: T0, p: [A.cx, 66, A.cz + 92], l: [0, -0.5, 0], fov: 50 },
      { t: 72.5, p: [A.cx, cy, A.cz + 16], l: [0, 0.04, 0], fov: 56 },
      { t: 73.8, p: [A.cx, cy, A.cz + 15], l: [0, 0.04, 0], fov: 56 },
      { t: 74.4, p: [A.cx - 15, cy, A.cz], l: [P / 2, 0.03, 0], fov: 56 },
      { t: 74.95, p: [A.cx - 14.4, cy, A.cz], l: [P / 2, 0.03, 0], fov: 56 },
      { t: 75.45, p: [A.cx, cy, A.cz - 15], l: [P, 0.04, 0], fov: 56 },
      { t: 76.75, p: [A.cx, cy, A.cz - 14], l: [P, 0.04, 0], fov: 56 },
      { t: 77.3, p: [A.cx + 15, cy, A.cz], l: [P * 1.5, 0.03, 0], fov: 56 },
      { t: 78.3, p: [A.cx + 14, cy, A.cz], l: [P * 1.5, 0.03, 0], fov: 56 },
      { t: 79.2, p: [KID[0] + 1.9, FY + 1.8, KID[2] + 2.85], l: [TAU - 0.588, -0.04, 0], fov: 40 },
      { t: 81.2, p: [KID[0] - 2.2, FY + 1.7, KID[2] + 2.75], l: [TAU + 0.675, -0.02, 0], fov: 40 },
      { t: 83.0, p: [KID[0] - 5.5, FY + 5, KID[2] + 1.5], l: [TAU + 1.25, -0.42, 0], fov: 46 },
      { t: 84.6, p: [A.cx, FY + 34, A.cz + 4], l: [TAU, -1.45, 0], fov: 50 },
      { t: T_END, p: [A.cx, FY + 42, A.cz + 2], l: [TAU, -1.5, 0], fov: 50 },
      { t: T_END + 1, p: [A.cx, FY + 54, A.cz + 2], l: [TAU, -1.5, 0], fov: 50 },
    ];
    const k = camTrack(K, t), [yaw, pitch] = k.l, p = k.p as V3;
    const l: V3 = [p[0] + Math.sin(yaw) * Math.cos(pitch) * 60, p[1] + Math.sin(pitch) * 60, p[2] - Math.cos(yaw) * Math.cos(pitch) * 60];
    const close = t > 78.8 && t < 82.6;
    return { p, l, fov: k.fov, shadowAt: [A.cx, Y0, A.cz], shadowExt: 70, aperture: close ? 1.0 : 0, focus: close ? Math.hypot(p[0] - KID[0], p[2] - KID[2]) : undefined, far: 2500 };
  }
}
