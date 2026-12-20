// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 4 (46.2 - 63.1 s, chorus 1): Wren closes her eyes on the grey quay and a gold ring grows from her. The collapse
// of act 3 plays backwards as the camera chases the ring up the avenue into the forum of her memory: a crowd, doves,
// a banner down the temple front (NOTHING CHANGED AT ALL), lanterns that rise into CLOSE YOUR EYES, and three great
// doors (BEEN / HERE / BEFORE) that swing open one after another. The third opens on grey.
import * as THREE from 'three';
import { AshStage, GOLD, ASH, mixLook, bar } from '../world/stage';
import { camTrack, type CamKey, type Shot } from '../../../engine/voxel/render/stage';
import type { Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Flock } from '../../../engine/voxel/render/life';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, type Flight } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose, type Pose as RigPose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter, VoxelCrowd, type CrowdMember, type Look as Skin } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, hash2, hash3, lerp, smooth, type V3 } from '../../../engine/voxel/core/math';
import { buildVesper, ground, FORUM_Y } from '../world/vesper';
import { MILO, WREN } from '../world/cast';
import { collapse, awnings, wrenAt, miloAt } from './act03';

const T0 = bar(24), T_END = bar(33), TAU = Math.PI * 2;
const T_EYES = 48.66, T_RING = 49.4, RING_V = 88, WZ = 198, T_SWAP = 50.9;
const ringT = (z: number) => T_RING + Math.abs(WZ - z) / RING_V;
const LINE_T = [53.0, 53.44, 54.58], LINES = ['NOTHING', 'CHANGED', 'AT ALL'], BAN_Z = -33, BAN_TOP = 47;
const LAN_T = [56.35, 56.75, 57.1], LAN_W = ['CLOSE', 'YOUR', 'EYES'], LAN_Y = [62, 53, 44], LAN_Z = 20;
const DOOR_Z = [28, 8, -12], DOOR_W = ['BEEN', 'HERE', 'BEFORE'], DOOR_UP = [58.3, 58.6, 58.9], DOOR_OPEN = [61.04, 61.62, 62.2], HW = 18, DH = 24, FY = FORUM_Y + 1;
const T_GREY = DOOR_OPEN[2]!;
/** the grey front that comes through the third door: everything north of it is ash again */
const greyZ = (t: number) => lerp(-200, 200, clamp((t - T_GREY) / 0.6));
const greyT = (z: number) => T_GREY + ((z + 200) / 400) * 0.6;
const backOut = (u: number) => { const q = clamp(u) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
const out3 = (u: number) => 1 - Math.pow(1 - clamp(u), 3);
const qy = (a: number): [number, number, number, number] => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
const DUSK: Look = { ...GOLD, zenith: [0.02, 0.03, 0.14], mid: [0.1, 0.07, 0.24], horizon: [0.7, 0.26, 0.22], glow: [0.8, 0.3, 0.16], light: [1.5, 0.9, 0.7], hemi: 0.7, clouds: 0.12, cloudCover: 0.2, fog: [0.3, 0.18, 0.26] };
const KID_Z = -27, KID_Y = 15;

export const SKINS: Skin[] = [
  { skin: 0xd9a57c, hair: 0x3a2a1c, top: 0xb5483a, bottom: 0xe8dcc0, shoes: 0x5a4030, sleeves: 'short' },
  { skin: 0xf0c6a4, hair: 0x6a4424, top: 0xe8e0cc, bottom: 0xcbb994, shoes: 0x6a4a30, longHair: true, skirt: true },
  { skin: 0xb07850, hair: 0x18120e, top: 0x3d6e9c, bottom: 0xd8c8a8, shoes: 0x4a3524, sleeves: 'short' },
  { skin: 0xe6b890, hair: 0x8a5a2c, top: 0xd9a233, bottom: 0xf0e8d8, shoes: 0x5a4030, skirt: true, longHair: true },
  { skin: 0xc98f66, hair: 0x2a1c12, top: 0x7a9a4a, bottom: 0xe0d4b8, shoes: 0x4a3524 },
  { skin: 0xf2d2b4, hair: 0xb8b0a8, top: 0xf4f0e6, bottom: 0xf4f0e6, shoes: 0x7a5a3a, skirt: true },
  { skin: 0x9a6840, hair: 0x100c0a, top: 0xc86a3a, bottom: 0x8a6a48, shoes: 0x3a2a1c, sleeves: 'short' },
  { skin: 0xe8be98, hair: 0x4a2c18, top: 0x8a4a8a, bottom: 0xe8dcc0, shoes: 0x5a4030, longHair: true, skirt: true },
] as Skin[];

export default class Act04 extends AshStage {
  private milo!: VoxelCharacter; private wren!: VoxelCharacter; private crowd!: VoxelCrowd; private doves!: Flock;
  protected build() {
    this.look = ASH;
    const V = this.V = buildVesper(), g = V.g;

    // ---- act 3's collapse, backwards: every fallen block is back home when the ring has passed it
    const C = collapse(g), back = new Map<number, number>(), fl: Flight[] = [];
    const homeT = (x: number, y: number, z: number) => ringT(z) + 0.3 + Math.max(0, y - ground(x, z)) * 0.022 + hash3(x, y, z) * 0.3;
    for (const k of C.gone.keys()) { const z = (k % 1024) - 512, y = (Math.floor(k / 1024) % 1024) - 64, x = Math.floor(k / 1048576) - 512; back.set(k, homeT(x, y, z)); }
    C.fl.forEach((f, i) => {
      const h = C.home[i]!, x = Math.floor(h[0]), y = Math.floor(h[1]), z = Math.floor(h[2]), t1 = homeT(x, y, z), h1 = hash3(x + 3, y, z), dur = 0.55 + h1 * 0.5;
      fl.push({ id: f.id, state: f.state, p0: f.p1, q0: f.q1, p1: f.p1, q1: f.q1, t0: -1e3, t1: -999, t2: t1 - dur, path: PATH.Ease, sky: 15 });
      fl.push({ id: f.id, state: f.state, p0: f.p1, q0: f.q1, p1: h, t0: t1 - dur, t1, t2: t1, path: PATH.Arc, lift: 0.25 + h1 * 0.35, spin: 3 + h1 * 5, glow: 0.07, ax: [h1 - 0.5, 0.6, hash3(x, y + 2, z) - 0.5, 0.3], sky: 15 });
    });
    console.info('[act04] rebuild flights', fl.length);
    this.city({ span: (x, y, z) => { const t = back.get(C.key(x, y, z)); return t === undefined ? null : [t, 1e7]; } });
    this.volcano();
    const A = awnings();
    this.addGrid(A.poles, { light: { field: this.lf } }); this.addGrid(A.sails, { constLight: [15, 0] });

    // ---- the banner down the temple front, one line per sung word
    const ban = new Grid('banner'), banT = new Map<string, number>(), masts = new Grid('masts');
    const rowT = (y: number) => y >= 39 ? LINE_T[0]! + (BAN_TOP - y) * 0.04 : y >= 31 ? LINE_T[1]! + (38 - y) * 0.04 : LINE_T[2]! + (30 - y) * 0.04;
    const txt = new Set<string>();
    LINES.forEach((w, i) => { const Cw = wordCells(w, 'block'), ox = -Math.floor(Cw.width / 2); for (const [c, r] of Cw.cells) txt.add(`${ox + c},${40 - i * 8 + r}`); });
    for (let x = -22; x <= 22; x++) for (let y = 23; y <= BAN_TOP; y++) {
      const id = txt.has(`${x},${y}`) ? B.white_wool! : Math.abs(x) === 22 || y === 23 || y === BAN_TOP ? B.yellow_wool! : B.red_wool!;
      ban.set(x, y, BAN_Z, id); banT.set(`${x},${y}`, rowT(y) + Math.abs(x) * 0.003);
    }
    for (const x of [-23, 23]) { for (let y = FY; y <= BAN_TOP + 2; y++) masts.set(x, y, BAN_Z, B.stripped_spruce_log!); masts.set(x, BAN_TOP + 3, BAN_Z, B.gold_block!); }
    for (let x = -22; x <= 22; x++) masts.set(x, BAN_TOP + 1, BAN_Z, B.stripped_spruce_log!);
    this.addGrid(masts, { light: { field: this.lf } });
    this.addGrid(ban, { constLight: [15, 0], span: (x, y) => [banT.get(`${x},${y}`) ?? 0, 1e7] });

    // ---- lanterns rise out of the crowd into CLOSE / YOUR / EYES
    const lan = new Grid('lanterns'), lanT = new Map<string, number>();
    LAN_W.forEach((w, i) => { const Cw = wordCells(w, 'block'), ox = -Math.floor(Cw.width / 2);
      for (const [c, r] of Cw.cells) {
        const x = ox + c, y = LAN_Y[i]! + r, h1 = hash3(x, y, 3), h2 = hash3(x, y, 8), t1 = LAN_T[i]! + c * 0.012 + h1 * 0.18;
        lan.set(x, y, LAN_Z, B.glowstone!); lanT.set(`${x},${y}`, t1);
        fl.push({ id: B.glowstone!, p0: [x * 1.5 + (h1 - 0.5) * 16, FY + 1.6, LAN_Z + (h2 - 0.5) * 34], p1: [x + 0.5, y + 0.5, LAN_Z + 0.5], t0: t1 - 1.5 - h2 * 0.7, t1, t2: t1, path: PATH.Arc, lift: 0.12, spin: 1.5, s0: 0.45, glow: 1, ax: [0, 1, 0, 0.2], sky: 15, blk: 15 });
      } });
    this.addGrid(lan, { constLight: [15, 15], castShadow: false, span: (x, y) => [lanT.get(`${x},${y}`) ?? 0, 1e7] });
    this.addFlights(fl);

    // ---- three doors rise out of the forum floor; each word is painted across a pair of leaves
    DOOR_Z.forEach((dz, i) => {
      const frame = new Grid('frame'), L = new Grid('leafL'), R = new Grid('leafR');
      for (let y = 0; y <= DH + 4; y++) for (let z = -1; z <= 1; z++) for (let x = -HW - 3; x <= HW + 2; x++) {
        const pillar = x < -HW || x >= HW; if (!pillar && y < DH) continue;
        frame.set(x, y, z, y === DH || y === DH + 4 ? B.chiseled_quartz_block! : pillar && (y === 0 || y === DH - 1) ? B.chiseled_quartz_block! : y > DH ? B.smooth_quartz! : B.quartz_pillar!);
      }
      for (let x = -HW - 4; x <= HW + 3; x++) for (let z = -2; z <= 2; z++) frame.set(x, DH + 5, z, B.cut_red_sandstone ?? B.smooth_quartz!);
      const Cw = wordCells(DOOR_W[i]!, 'block'), ox = -Math.floor(Cw.width / 2), T = new Set(Cw.cells.map(([c, r]) => `${ox + c},${8 + r}`));
      for (let x = -HW; x < HW; x++) for (let y = 0; y < DH; y++) {
        const id = T.has(`${x},${y}`) ? B.gold_block! : y === 2 || y === DH - 3 || x === -HW || x === HW - 1 || x === -1 || x === 0 ? B.dark_oak_planks! : B.spruce_planks!;
        if (x < 0) L.set(x + HW, y, 0, id); else R.set(x - HW, y, 0, id);
      }
      const rise = (t: number) => -(DH + 8) * (1 - out3((t - DOOR_UP[i]!) / 0.75)), ang = (t: number) => 1.72 * backOut((t - DOOR_OPEN[i]!) / 0.42) * (t > DOOR_OPEN[i]! ? 1 : 0);
      const vis = { visible: (t: number) => t >= DOOR_UP[i]! };
      const pf = this.addPiece((t) => ({ p: [0, FY + rise(t), dz], q: [0, 0, 0, 1], s: 1 }), vis);
      const pl = this.addPiece((t) => ({ p: [-HW, FY + rise(t), dz], q: qy(ang(t)), s: 1 }), vis);
      const pr = this.addPiece((t) => ({ p: [HW, FY + rise(t), dz], q: qy(-ang(t)), s: 1 }), vis);
      this.addGrid(frame, { parent: pf.group, constLight: [15, 0] }); this.addGrid(L, { parent: pl.group, constLight: [15, 0] }); this.addGrid(R, { parent: pr.group, constLight: [15, 0] });
      for (let k = 0; k < 14; k++) this.fx.burst([lerp(-HW - 3, HW + 3, k / 13), FY + 0.5, dz], DOOR_UP[i]! + hash2(k, i, 1) * 0.3, 5, PK.PUFF, { speed: 3, dir: [0, 1, 0.3], spread: 0.9, life: 1.4, size: 1.6, col: [0.9, 0.84, 0.72], gain: 0.8, jitter: 0.3 });
      this.fx.burst([0, FY + 12, dz], DOOR_OPEN[i]!, 60, PK.SPARK, { speed: 14, dir: [0, 0.2, -1], spread: 0.8, life: 0.7, size: 0.12, col: [1, 0.8, 0.35], gain: 7 });
    });

    // ---- the crowd of the memory: cheers at the banner, looks up at the lanterns, turns to dust when the grey arrives
    const members: CrowdMember[] = [];
    for (let i = 0, k = 0; k < 46 && i < 900; i++) {
      const x = (hash2(i, 1, 21) - 0.5) * 84, z = -22 + hash2(i, 2, 21) * 84;
      if (Math.abs(x) < 6 || DOOR_Z.some((dz) => Math.abs(z - dz) < 4 && Math.abs(x) < 25) || g.get(Math.round(x), FY, Math.round(z)) || g.get(Math.round(x), FY + 1, Math.round(z))) continue;
      const yaw = Math.PI + Math.atan2(x, 60) + (hash2(i, 3, 21) - 0.5) * 0.7, ph = hash2(i, 4, 21) * 7, kind = hash2(i, 5, 21), tg = greyT(z);
      members.push({ skin: k, at: (t) => {
        let P: RigPose = kind < 0.45 ? POSES.cheer(t + ph, 1) : kind < 0.7 ? POSES.wave(t + ph) : POSES.dance((t + ph) * 1.06);
        P = lerpPose(P, POSES.lookUp(t + ph), smooth(55.3 + ph * 0.06, 55.9 + ph * 0.06, t) * (1 - smooth(58.2, 58.7, t)));
        const hop = kind < 0.45 ? Math.max(0, Math.sin((t + ph) * 6.7)) * 0.28 : 0;
        return { pl: { p: [x, FY + hop, z], yaw }, pose: P, visible: t < tg };
      } });
      this.fx.burst([x, FY + 1, z], tg, 10, PK.PUFF, { speed: 1.6, dir: [0, 1, 0], spread: 1, life: 1.5, size: 1.1, col: [0.66, 0.66, 0.68], gain: 0.7, jitter: 0.3 });
      k++;
    }
    this.crowd = new VoxelCrowd(members, SKINS); this.S.add(this.crowd.group);
    this.doves = new Flock({ kind: 'bird', n: 90, centre: [0, FY + 24, 8], radius: [8, 52], height: [-12, 16], speed: 1.4, colors: [0xffffff, 0xf2ece0, 0xe4dccc], seed: 4, size: 1.5 });
    this.S.add(this.doves.mesh);
    this.milo = new VoxelCharacter(MILO, 5); this.wren = new VoxelCharacter(WREN, 6); this.S.add(this.milo.root, this.wren.root);

    // ---- air
    this.fx.field(PK.DUST, 1200, [70, 40, 70], [1, 0.82, 0.55], 1.4, 0.05, 43);
    this.fx.burst([0.6, 4.6, WZ], T_RING, 90, PK.SPARK, { speed: 9, dir: [0, 0.4, 0], spread: 1, life: 0.9, size: 0.1, col: [1, 0.8, 0.35], gain: 8 });
    for (let i = 0; i < 60; i++) { const x = (hash2(i, 1, 5) - 0.5) * 34, y = 12 + hash2(i, 2, 5) * 24, z = 110 + hash2(i, 3, 5) * 30;
      this.fx.burst([x, y, z], ringT(z) + 0.5 + hash2(i, 4, 5) * 0.5, 5, PK.PUFF, { speed: 2, dir: [0, 1, 0], spread: 1, life: 1.2, size: 1.6, col: [1, 0.86, 0.6], gain: 0.9, jitter: 0.3 }); }
    for (let i = 0; i < 70; i++) { const x = (hash2(i, 1, 6) - 0.5) * 80, z = -30 + hash2(i, 2, 6) * 96;
      this.fx.burst([x, FY + 22 + hash2(i, 3, 6) * 16, z], 51.2 + hash2(i, 4, 6) * 9, 14, PK.TRAIL, { speed: 2.6, dir: [0.3, -1, 0.1], spread: 0.6, life: 5, size: 0.16, col: [1, 0.55, 0.62], gain: 1.6, jitter: 0.6 }); }
    for (let i = 0; i < 40; i++) this.fx.burst([(hash2(i, 1, 7) - 0.5) * 60, FY + 4 + hash2(i, 2, 7) * 40, DOOR_Z[2]! - 2 - hash2(i, 3, 7) * 40], T_GREY + 0.1 + hash2(i, 4, 7) * 0.5, 8, PK.CLOUD, { speed: 3, dir: [0, 0.2, 1], spread: 0.8, life: 3, size: 2.2, col: [0.6, 0.6, 0.62], gain: 0.8, jitter: 0.5 });
  }

  protected override lookAt(t: number): Look {
    const dusk = mixLook(GOLD, ASH, 0.72), k = smooth(T_RING, T_RING + 1.75, t), g = smooth(T_GREY, T_GREY + 0.7, t);
    const d = smooth(55.2, 56.2, t) * (1 - smooth(58.0, 58.7, t));
    return mixLook(mixLook(mixLook(dusk, GOLD, k), DUSK, d), ASH, g);
  }
  protected override update(t: number) {
    const U = this.U, R = Math.max(0, t - T_RING) * RING_V, late = t > 55;
    U.uWorldSat.value = late ? 0.12 : 0.45; if (late) U.uMemOut.value.setRGB(0.78, 0.79, 0.82); else U.uMemOut.value.setRGB(0.42, 0.45, 0.56);
    if (t < T_RING) { U.uMem.value.set(0, 0, 215 + 30000, 30000); U.uMemEdge.value.set(0, 0, 0, 9); }
    else if (t < T_GREY) { U.uMem.value.set(0.6, 3, WZ, Math.max(0.6, R)); U.uMemEdge.value.set(1.1, 0.72, 0.26, 1 + R * 0.02); }
    else { U.uMem.value.set(0, 0, greyZ(t) + 30000, 30000); U.uMemEdge.value.set(0.5, 0.5, 0.55, 2.5); }
    if (t < T_SWAP) {
      const w = wrenAt(t), m = miloAt(t);
      this.wren.set(w.pl, w.pose, 1, 0); this.milo.set(m.pl, m.pose, 1, 0);
      this.wren.setFace(t > T_EYES ? 'blink' : 'surprise'); this.milo.setFace(t > T_RING + 0.5 ? 'surprise' : 'open');
    } else {
      const g = smooth(T_GREY + 0.15, T_GREY + 0.7, t);
      const wp = lerpPose(POSES.wave(t), POSES.holdHand(t, -1), g), mp = lerpPose(POSES.cheer(t + 1, 1), POSES.lookUp(t), g);
      this.wren.set({ p: [0.9, KID_Y, KID_Z], yaw: -0.25 * g }, wp, 1, 0); this.milo.set({ p: [-0.7, KID_Y, KID_Z], yaw: 0 }, mp, 1, 0);
      this.wren.setFace(g > 0.5 ? 'open' : 'smile'); this.milo.setFace(g > 0.5 ? 'surprise' : 'smile');
    }
    this.crowd.update(t); this.crowd.group.visible = t > T_SWAP;
    this.doves.update(t); this.doves.mesh.visible = t > 50.95 && t < T_GREY + 0.25;
  }
  protected shot(t: number): Shot {
    // p = world position, l = [yaw (0 = looking north, PI = south), pitch, 0]
    const K: CamKey[] = [
      { t: T0, p: [0.75, 4.85, 195.4], l: [Math.PI, -0.04, 0], fov: 36 },
      { t: T_EYES, p: [0.72, 4.8, 195.95], l: [Math.PI, -0.03, 0], fov: 33 },
      { t: T_RING, p: [0.72, 4.8, 196.0], l: [Math.PI, -0.03, 0], fov: 33 },
      { t: 49.85, p: [4.4, 6.5, 198.8], l: [Math.PI * 1.5, -0.3, 0], fov: 44 },
      { t: 50.35, p: [1.3, 6.7, 204.6], l: [TAU, -0.02, 0], fov: 58 },
      { t: 50.85, p: [0.4, 9, 190], l: [TAU, 0.04, 0], fov: 62 },
      { t: 51.2, p: [0, 16, 126], l: [TAU, 0.05, 0], fov: 62 },
      { t: 51.55, p: [0, 16.5, 113], l: [TAU, 0.06, 0], fov: 62 },
      { t: 52.0, p: [0, 22, 72], l: [TAU, 0.08, 0], fov: 58 },
      { t: 52.65, p: [0, 21, 32], l: [TAU, 0.1, 0], fov: 50 },
      { t: 55.3, p: [0, 20, 24], l: [TAU, 0.11, 0], fov: 48 },
      { t: 56.2, p: [0, 18, 66], l: [TAU, 0.62, 0], fov: 46 },
      { t: 58.0, p: [0, 18, 67], l: [TAU, 0.63, 0], fov: 46 },
      { t: 58.55, p: [0, 24, 67.5], l: [TAU, 0.06, 0], fov: 48 },
      { t: DOOR_OPEN[0]!, p: [0, 24, 62], l: [TAU, 0.05, 0], fov: 50 },
      { t: 61.36, p: [0, 24, 30], l: [TAU, 0.05, 0], fov: 62 },
      { t: DOOR_OPEN[1]!, p: [0, 24, 27], l: [TAU, 0.05, 0], fov: 62 },
      { t: 61.94, p: [0, 24, 10], l: [TAU, 0.05, 0], fov: 62 },
      { t: T_GREY, p: [0, 24, 7], l: [TAU, 0.04, 0], fov: 62 },
      { t: 62.55, p: [0, 22, -11], l: [TAU, 0, 0], fov: 54 },
      { t: T_END, p: [0, 17.6, -19], l: [TAU, -0.02, 0], fov: 40 },
      { t: T_END + 1, p: [0, 17.4, -20], l: [TAU, -0.02, 0], fov: 39 },
    ];
    const k = camTrack(K, t), [yaw, pitch] = k.l, p = k.p as V3;
    const l: V3 = [p[0] + Math.sin(yaw) * Math.cos(pitch) * 60, p[1] + Math.sin(pitch) * 60, p[2] - Math.cos(yaw) * Math.cos(pitch) * 60];
    const close = t < T_RING + 0.2, end = t > 62.8;
    return { p, l, fov: k.fov, shadowAt: [0, 12, clamp(p[2] - 35, -40, 175)], shadowExt: 120, aperture: close ? 1.4 : end ? 0.8 : 0, focus: close ? Math.hypot(p[0] - 0.6, p[2] - WZ) : end ? Math.hypot(p[1] - 16.6, p[2] - KID_Z) : undefined, far: 2500 };
  }
}
