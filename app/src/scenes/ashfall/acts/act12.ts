// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 12 (162.5 - 196.2 s, final chorus + optimist + chorus tail): Vesper whole. Out of the sunrise flare the camera
// flies up the avenue under the aqueduct (CLOSE YOUR EYES in gold on its parapet) into a full forum: the banner
// unrolls NOTHING CHANGED AT ALL, the amphitheatre roars, three ships bring BEEN / HERE / BEFORE in on their sails.
// Dusk: Milo answers "how am I gonna be an optimist" by letting go of the first lantern; on the second line the whole
// city lets theirs go and they write OPTIMIST over the temple. Then the camera rises with the lanterns, straight up,
// until the city is the picture inside a mosaic whose border reads NOTHING CHANGED AT ALL.
import * as THREE from 'three';
import { AshStage, GOLD, mixLook, bar } from '../world/stage';
import { camTrack, type CamKey, type Shot } from '../../../engine/voxel/render/stage';
import type { Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Flock } from '../../../engine/voxel/render/life';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, type Flight } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose, type Pose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter, VoxelCrowd, type CrowdMember } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, hash2, lerp, smooth, type V3 } from '../../../engine/voxel/core/math';
import { buildVesper, ground, FORUM_Y, ARENA, AQ_Z, MOSAIC } from '../world/vesper';
import { MILO, WREN } from '../world/cast';
import { awnings } from './act03';
import { SKINS } from './act04';

export const T0 = bar(86), T_END = bar(104), PI = Math.PI, TAU = PI * 2, FY = FORUM_Y + 1;
const T_AQ = [165.36, 165.8, 166.12], T_BAN = [169.7, 170.18, 171.26], T_ARENA = 172.3, T_AR = [172.92, 173.36, 173.7];
const T_SEA = 174.8, T_SAIL = [177.8, 178.12, 178.88], T_KIDS = 179.42, T_LIT = 180.86, T_GO = 182.32, T_WIDE = 184.54, T_ALL = 185.0, T_OPT = 186.08;
export const T_UP = 187.6, T_FR = [192.26, 192.9, 194.12], FRAME_Y = 110, FS = 5, HOLE = 32, BAND = 17;
const BAN_Z = -33, BAN_TOP = 47, OPT_Y = 60, OPT_Z = -20, SHIP_Z = 296;
export const KIDS: V3 = [0, FY, MOSAIC[2] + 3];
/** camera height on the last pull: exponential out of the forum, easing to a stop far above the frame */
export const upY = (t: number) => { const a = FY + 4 * Math.exp(1.1 * Math.min(t - T_UP, 4.3)); return t - T_UP < 4.3 ? a : a + (720 - a) * (1 - Math.exp(-(t - T_UP - 4.3) * 1.1)); };
export const DUSK: Look = { ...GOLD, zenith: [0.02, 0.03, 0.14], mid: [0.1, 0.07, 0.24], horizon: [0.7, 0.26, 0.22], glow: [0.8, 0.3, 0.16], light: [1.5, 0.9, 0.7], hemi: 0.7, clouds: 0.12, cloudCover: 0.2, fog: [0.3, 0.18, 0.26], stars: 0.6, fogDensity: 0.0012, sunDir: [0.62, -0.08, -0.76], sunDisc: [0, 0, 0], rays: 0.1 };
export const EVE: Look = { ...DUSK, zenith: [0.012, 0.018, 0.09], mid: [0.05, 0.045, 0.17], horizon: [0.34, 0.16, 0.2], glow: [0.4, 0.18, 0.14], light: [0.75, 0.6, 0.7], hemi: 0.62, stars: 1, fog: [0.12, 0.09, 0.17], fogDensity: 0.0005, emisGain: 3.2 };
const FW_COL: [number, number, number][] = [[1, 0.75, 0.3], [1, 0.4, 0.35], [0.5, 0.8, 1], [1, 0.55, 0.85], [0.7, 1, 0.6], [1, 0.95, 0.8]];

export default class Act12 extends AshStage {
  protected milo!: VoxelCharacter; protected wren!: VoxelCharacter; protected crowd!: VoxelCrowd; protected doves!: Flock;
  protected arenaY = 0;
  protected build() {
    this.look = GOLD;
    const V = this.V = buildVesper(), g = V.g, R = Math.round, fl: Flight[] = [];
    this.city(); this.volcano();
    const A = awnings(); this.addGrid(A.poles, { light: { field: this.lf } }); this.addGrid(A.sails, { constLight: [15, 0] });
    const topY = (x: number, z: number, from = 70) => { for (let y = from; y > -4; y--) if (g.get(R(x), y, R(z))) return y; return -4; };
    const sparks = (p: V3, t: number, n = 30, dir: V3 = [0, 0.2, 1]) => this.fx.burst(p, t, n, PK.SPARK, { speed: 9, dir, spread: 0.85, life: 1.0, size: 0.3, col: [1, 0.8, 0.35], gain: 6, jitter: 0.04 });

    // ---- CLOSE YOUR EYES in gold on the aqueduct parapet over the gate
    { const aq = new Grid('aq'), aqT = new Map<string, number>(), W = ['CLOSE', 'YOUR', 'EYES'].map((w) => wordCells(w, 'block')), tot = W.reduce((s, c) => s + c.width, 0) + 8; let x0 = -R(tot / 2);
      W.forEach((C, i) => { for (const [c, r] of C.cells) { const x = x0 + c, y = 34 + r, ta = T_AQ[i]! + c * 0.004; aq.set(x, y, AQ_Z + 4, B.gold_block!); aqT.set(`${x},${y}`, ta);
        fl.push({ id: B.gold_block!, p0: [x + 0.5, y + 0.5 - 26, AQ_Z + 12], p1: [x + 0.5, y + 0.5, AQ_Z + 4.5], t0: ta - 0.4 - hash2(x, y, 601) * 0.2, t1: ta, t2: ta, path: PATH.Arc, lift: 0.2, spin: 6, s0: 0.3, glow: 1, sky: 15, blk: 15 }); }
        for (let k = 0; k < 4; k++) sparks([x0 + (k + 0.5) * C.width / 4, 37, AQ_Z + 5.5], T_AQ[i]!, 22); x0 += C.width + 4; });
      this.addGrid(aq, { constLight: [15, 12], castShadow: false, span: (x, y) => [aqT.get(`${x},${y}`)!, 1e7] }); }

    // ---- the banner down the temple front
    { const ban = new Grid('banner'), banT = new Map<string, number>(), masts = new Grid('masts'), txt = new Set<string>(), L = ['NOTHING', 'CHANGED', 'AT ALL'];
      const rowT = (y: number) => y >= 39 ? T_BAN[0]! - 0.3 + (BAN_TOP - y) * 0.04 : y >= 31 ? T_BAN[1]! - 0.3 + (38 - y) * 0.04 : T_BAN[2]! - 0.3 + (30 - y) * 0.04;
      L.forEach((w, i) => { const Cw = wordCells(w, 'block'), ox = -Math.floor(Cw.width / 2); for (const [c, r] of Cw.cells) txt.add(`${ox + c},${40 - i * 8 + r}`); });
      for (let x = -22; x <= 22; x++) for (let y = 23; y <= BAN_TOP; y++) { ban.set(x, y, BAN_Z, txt.has(`${x},${y}`) ? B.white_wool! : Math.abs(x) === 22 || y === 23 || y === BAN_TOP ? B.yellow_wool! : B.red_wool!); banT.set(`${x},${y}`, rowT(y) + Math.abs(x) * 0.003); }
      for (const x of [-23, 23]) { for (let y = FY; y <= BAN_TOP + 2; y++) masts.set(x, y, BAN_Z, B.stripped_spruce_log!); masts.set(x, BAN_TOP + 3, BAN_Z, B.gold_block!); }
      for (let x = -22; x <= 22; x++) masts.set(x, BAN_TOP + 1, BAN_Z, B.stripped_spruce_log!);
      this.addGrid(masts, { light: { field: this.lf } }); this.addGrid(ban, { constLight: [15, 0], span: (x, y) => [banT.get(`${x},${y}`) ?? 0, 1e7] });
      T_BAN.forEach((t, i) => { for (let k = 0; k < 6; k++) sparks([-20 + k * 8, 43 - i * 8, BAN_Z + 1.5], t, 14); }); }

    // ---- the amphitheatre: CLOSE YOUR EYES laid into the sand, a word a beat
    const ay = this.arenaY = topY(ARENA.cx, ARENA.cz, 40);
    { const ar = new Grid('arena'), arT = new Map<string, number>();
      ['CLOSE', 'YOUR', 'EYES'].forEach((w, i) => { const C = wordCells(w, 'block'), ox = ARENA.cx - Math.floor(C.width / 2);
        for (const [c, r] of C.cells) { const x = ox + c, z = ARENA.cz - 9 + i * 9 - r + 3; ar.set(x, ay + 1, z, B.red_wool!); arT.set(`${x},${z}`, T_AR[i]! + c * 0.006);
          fl.push({ id: B.red_wool!, p0: [x + 0.5, ay + 14 + hash2(x, z, 602) * 8, z + 0.5], p1: [x + 0.5, ay + 1.5, z + 0.5], t0: T_AR[i]! - 0.45 - hash2(x, z, 603) * 0.2, t1: T_AR[i]! + c * 0.006, t2: T_AR[i]! + c * 0.006, path: PATH.Drop, spin: 4, glow: 1, sky: 15, blk: 12 }); }
        sparks([ARENA.cx, ay + 2, ARENA.cz - 9 + i * 9], T_AR[i]!, 24, [0, 1, 0]); });
      this.addGrid(ar, { constLight: [15, 0], castShadow: false, span: (x, _y, z) => [arT.get(`${x},${z}`)!, 1e7] }); }

    // ---- one tall ship: BEEN / HERE / BEFORE unfurl down its three sails (read from the pier, looking south)
    { const s = new Grid('ship'), hw = 22, L = 30, pc = this.addPiece((t) => { const u = smooth(T_SEA - 1, T_KIDS + 1, t), bob = Math.sin(t * 1.4) * 0.2, a = Math.sin(t * 1.1) * 0.015; return { p: [0, -0.6 + bob, SHIP_Z + (1 - u) * 26] as V3, q: [0, 0, Math.sin(a / 2), Math.cos(a / 2)] as [number, number, number, number], s: 1.5 }; });
      for (let k = -L; k <= L; k++) { const wd = Math.round(6 * Math.sqrt(Math.max(0.08, 1 - (k / (L + 1)) ** 2))); for (let dz = -wd; dz <= wd; dz++) for (let y = 0; y <= 4; y++) { const rim = Math.abs(dz) === wd || Math.abs(k) === L; if (y > 0 && y < 4 && !rim) continue; s.set(k, y, dz, y === 4 && !rim ? B.spruce_planks! : y === 3 ? B.red_wool! : B.dark_oak_planks!); } }
      for (let y = 5; y <= 47; y++) s.set(0, y, 1, B.spruce_log!); s.set(0, 48, 1, B.gold_block!);
      for (const y of [8, 19, 20, 31, 32, 43]) for (let x = -hw; x <= hw; x++) s.set(x, y, 0, B.stripped_spruce_log!);
      this.addGrid(s, { parent: pc.group, constLight: [15, 0] });
      ['BEEN', 'HERE', 'BEFORE'].forEach((w, i) => { const sail = new Grid('sail'), C = wordCells(w, 'block'), top = 42 - i * 12, T = new Set(C.cells.map(([c, r]) => `${Math.floor(C.width / 2) - c},${top - 8 + r}`));
        const txt = new Grid('sailT'); for (let x = -hw + 1; x <= hw - 1; x++) for (let y = top - 10; y <= top; y++) { sail.set(x, y, 0, B.white_wool!); if (T.has(`${x},${y}`)) txt.set(x, y, -1, B.red_wool!); }
        this.addGrid(sail, { parent: pc.group, constLight: [15, 0], span: (_x, y) => [T_SEA - 0.2 + i * 0.25 + (top - y) * 0.05, 1e7] });
        this.addGrid(txt, { parent: pc.group, constLight: [15, 0], castShadow: false, span: (x) => [T_SAIL[i]! - 0.12 - x * 0.004, 1e7] }); }); }

    // ---- everyone: forum, avenue, amphitheatre floor + seats, the quay. Each carries a lantern, lit at dusk.
    const members: CrowdMember[] = [], spots: V3[] = [];
    const add = (x: number, y: number, z: number, yaw: number, i: number) => {
      const ph = hash2(i, 4, 610) * 7, kind = hash2(i, 5, 610), look = smooth(T_GO - 0.4 + ph * 0.1, T_GO + 0.6 + ph * 0.1, 0);
      void look; spots.push([x, y, z]);
      members.push({ skin: i % SKINS.length, lantern: T_LIT + 0.6 + Math.hypot(x - KIDS[0], z - KIDS[2]) * 0.012 + ph * 0.05, at: (t) => {
        let P: Pose = kind < 0.4 ? POSES.cheer(t + ph, 1) : kind < 0.65 ? POSES.wave(t + ph) : POSES.dance((t + ph) * 1.06);
        P = lerpPose(P, POSES.lookUp(t + ph), smooth(T_KIDS + ph * 0.05, T_KIDS + 0.8 + ph * 0.05, t) * (1 - smooth(T_ALL - 0.5, T_ALL, t)) * 0.9);
        P = lerpPose(P, POSES.holdUp(t + ph), smooth(T_ALL - 0.4, T_ALL + 0.2, t) * (1 - smooth(T_ALL + 1.2, T_ALL + 2.2, t)));
        const hop = kind < 0.4 ? Math.max(0, Math.sin((t + ph) * 6.7)) * 0.28 * (1 - smooth(T_KIDS, T_KIDS + 1, t) * (1 - smooth(T_UP, T_UP + 1, t))) : 0;
        return { pl: { p: [x, y + hop, z], yaw }, pose: P };
      } });
    };
    let n = 0;
    for (let i = 0, k = 0; k < 130 && i < 3000; i++) {       // forum
      const x = (hash2(i, 1, 611) - 0.5) * 96, z = -24 + hash2(i, 2, 611) * 86;
      if (Math.hypot(x - MOSAIC[0], z - MOSAIC[2]) < 13.5 || (Math.abs(x) < 4.5 && z > 20) || g.get(R(x), FY, R(z)) || g.get(R(x), FY + 1, R(z)) || !g.get(R(x), FY - 1, R(z))) continue;
      add(x, FY, z, Math.atan2(MOSAIC[0] - x, MOSAIC[2] - z) + (hash2(i, 3, 611) - 0.5) * 0.8, n++); k++;
    }
    for (let i = 0, k = 0; k < 44 && i < 900; i++) {        // the avenue, both sides
      const sd = i % 2 ? 1 : -1, x = sd * (5.2 + hash2(i, 1, 612) * 3.2), z = 78 + hash2(i, 2, 612) * 124, y = ground(R(x), R(z)) + 1;
      if (g.get(R(x), y, R(z)) || g.get(R(x), y + 1, R(z)) || !g.get(R(x), y - 1, R(z))) continue;
      add(x, y, z, -sd * PI / 2 + (hash2(i, 3, 612) - 0.5) * 0.9, n++); k++;
    }
    for (let i = 0, k = 0; k < 90 && i < 2500; i++) {       // the amphitheatre
      const a = hash2(i, 1, 613) * TAU, rr = 0.42 + hash2(i, 2, 613) * 0.52, x = ARENA.cx + Math.cos(a) * ARENA.rx * rr, z = ARENA.cz + Math.sin(a) * ARENA.rz * rr, y = topY(x, z, 60) + 1;
      if (y < ay || y > ay + 30 || Math.abs(topY(x + 1, z, 60) + 1 - y) > 2) continue;
      add(x, y, z, Math.atan2(ARENA.cx - x, ARENA.cz - z), n++); k++;
    }
    for (let k = 0; k < 26; k++) add(-52 + k * 4 + hash2(k, 1, 614) * 2, 3, 207.5 + hash2(k, 2, 614) * 4, hash2(k, 3, 614) - 0.5, n++);   // the quay
    this.crowd = new VoxelCrowd(members, SKINS, { lanterns: true }); this.S.add(this.crowd.group);
    this.doves = new Flock({ kind: 'bird', n: 140, centre: [0, FY + 26, 20], radius: [10, 70], height: [-12, 20], speed: 1.4, colors: [0xffffff, 0xf2ece0, 0xe4dccc], seed: 12, size: 1.5 }); this.S.add(this.doves.mesh);
    this.milo = new VoxelCharacter(MILO, 5); this.wren = new VoxelCharacter(WREN, 6); this.S.add(this.milo.root, this.wren.root);

    // ---- lanterns: Milo's first, then everyone's; 48 of them write OPTIMIST over the temple, the rest go up for good
    const first = this.addPiece((t) => { const u = clamp((t - T_GO) / 14), e = u * u * (3 - 2 * u) ; return { p: [KIDS[0] - 0.8 - 0.25 + Math.sin(t * 0.8) * e * 3, FY + 1.35 + smooth(T_GO - 0.5, T_GO, t) * 1.3 + e * 380 + smooth(T_GO, T_GO + 2.2, t) * 5, KIDS[2] + 0.62 - 0.25] as V3, q: [0, 0, 0, 1] as [number, number, number, number], s: 0.5 }; }, { visible: (t) => t > T_KIDS - 2 });
    { const lg = new Grid('first'); lg.set(0, 0, 0, B.glowstone!); this.addGrid(lg, { parent: first.group, constLight: [15, 15], castShadow: false, span: () => [T_LIT, 1e7] });
      const lg0 = new Grid('first0'); lg0.set(0, 0, 0, B.white_wool!); this.addGrid(lg0, { parent: first.group, constLight: [15, 0], castShadow: false, span: () => [-1e7, T_LIT] }); }
    const OC = wordCells('OPTIMIST', 'block'), opt = new Grid('opt'), optT = new Map<string, number>(), ox = -Math.floor(OC.width / 2);
    OC.cells.forEach(([c, r], j) => { const x = ox + c, y = r, s = spots[(j * 7) % 130]!, h = hash2(x, y, 620), ta = T_OPT + c * 0.012 + h * 0.2; opt.set(x, y, 0, B.glowstone!); optT.set(`${x},${y}`, ta);
      fl.push({ id: B.glowstone!, p0: [s[0], s[1] + 2.6, s[2]], p1: [x * 2 + 1, OPT_Y + y * 2 + 1, OPT_Z + 1], t0: T_ALL + h * 0.25, t1: ta, t2: ta, path: PATH.Arc, lift: 0.1, spin: 1.5, s0: 0.25, size: 2, glow: 1, ax: [0, 1, 0, 0.2], sky: 15, blk: 15 }); });
    const optP = this.addPiece(() => ({ p: [0, OPT_Y, OPT_Z], q: [0, 0, 0, 1], s: 2 }));
    this.addGrid(opt, { parent: optP.group, constLight: [15, 15], castShadow: false, span: (x, y) => [optT.get(`${x},${y}`)!, 1e7] });
    for (let i = 0; i < 700; i++) {
      const sp = i < spots.length ? spots[i]! : null, h = (k: number) => hash2(i, k, 621);
      let x: number, y: number, z: number;
      if (sp) { [x, y, z] = sp; y += 2.6; } else { x = (h(1) - 0.5) * 380; z = -90 + h(2) * 310; y = topY(x, z, 60) + 2; if (y < 3) continue; }
      const t0 = T_ALL + h(3) * (sp ? 0.5 : 2.6) + (sp ? 0 : Math.hypot(x, z - 10) * 0.004), top = 160 + h(4) * 560;
      fl.push({ id: B.glowstone!, p0: [x, y, z], p1: [x + (h(5) - 0.5) * 50, top, z + (h(6) - 0.5) * 50], t0, t1: t0 + 9 + h(7) * 8, t2: 1e7, path: PATH.Ease, s0: 0.5, size: lerp(0.5, 0.8, clamp((top - 160) / 560)), glow: 1, sky: 15, blk: 15 });
    }
    this.addFlights(fl, { castShadow: false });

    // ---- the mosaic the city turns out to be: a floor of big tesserae far overhead with the city in its window
    { const fr = new Grid('frame'), let_ = new Grid('frameT'), letT = new Map<string, number>(), N = 124, E = HOLE + BAND, E2 = E + BAND;
      const terr = B.terracotta ?? B.red_terracotta!, cream = B.white_terracotta ?? B.calcite!, sand = B.smooth_sandstone ?? B.sandstone!, navy = B.blue_terracotta ?? B.deepslate!;
      for (let cx = -N; cx <= N; cx++) for (let cz = -N; cz <= N; cz++) {
        const d = Math.max(Math.abs(cx), Math.abs(cz)); if (d < HOLE) continue;
        const plaque = cz >= E && cz < E2 && Math.abs(cx) < E;
        let id: number;
        if (d < E || plaque) id = d === HOLE || (d === E - 1 && !(cz === E - 1 && Math.abs(cx) < E - 1)) || (plaque && (cz === E2 - 1 || Math.abs(cx) === E - 1)) ? B.gold_block! : navy;
        else { const lat = (cx + cz + 1200) % 14 === 0 || (cx - cz + 1200) % 14 === 0, node = (cx + cz + 1200) % 14 === 0 && (cx - cz + 1200) % 14 === 0; id = node ? B.gold_block! : lat ? terr : ((d - E) >> 2) % 3 === 0 ? sand : hash2(cx, cz, 630) < 0.12 ? B.calcite! : cream; }
        fr.set(cx, 0, cz, id);
      }
      const put = (w: string, czBase: number, t: number) => { const C = wordCells(w, 'block'), x0 = -C.width; for (const [c, r] of C.cells) for (let e = 0; e < 4; e++) { const x = x0 + c * 2 + (e & 1), z = czBase - r * 2 - (e >> 1); let_.set(x, 1, z, B.gold_block!); letT.set(`${x},${z}`, t + c * 0.006); }
        for (let k = 0; k < 8; k++) this.fx.burst([(x0 + (k + 0.5) * C.width / 4) * FS, FRAME_Y + 8, (czBase - 7) * FS + MOSAIC[2]], t, 30, PK.SPARK, { speed: 70, dir: [0, 1, 0], spread: 0.9, life: 1.2, size: 3, col: [1, 0.8, 0.35], gain: 7, jitter: 0.05 }); };
      put('NOTHING', -(HOLE + 2), T_FR[0]!); put('CHANGED', HOLE + 15, T_FR[1]!); put('AT ALL', E + 15, T_FR[2]!);
      const pc = this.addPiece(() => ({ p: [MOSAIC[0], FRAME_Y, MOSAIC[2]], q: [0, 0, 0, 1], s: FS }), { visible: (t) => t >= T_UP });
      this.addGrid(fr, { parent: pc.group, constLight: [8, 2], castShadow: false });
      this.addGrid(let_, { parent: pc.group, constLight: [15, 15], castShadow: false, span: (x, _y, z) => [letT.get(`${x},${z}`)!, 1e7] }); }

    // ---- fireworks on the beat from the banner on; air
    for (let k = 0, t = bar(89); t < T_END + 0.5; t += (bar(1) - bar(0)) / 4, k++) for (let j = 0; j < 2; j++) {
      const h = (q: number) => hash2(k, q + j * 9, 640), site = t > T_ARENA - 0.6 && t < T_SEA ? 1 : t >= T_SEA - 0.3 && t < T_KIDS ? 2 : t < T_ALL ? 3 : 0;
      if (site === 3 && k % 4) continue;
      const at: V3 = site === 1 ? [ARENA.cx + (h(1) - 0.5) * 90, 48 + h(2) * 26, ARENA.cz + (h(3) - 0.5) * 80] : site === 2 ? [(h(1) - 0.5) * 150, 34 + h(2) * 30, 300 + h(3) * 50] : [(h(1) - 0.5) * (site ? 200 : 150), 58 + h(2) * 34, site ? -100 - h(3) * 60 : -90 + h(3) * 190];
      this.fx.firework([at[0] + (h(4) - 0.5) * 8, at[1] - 44, at[2]], at, t + j * 0.12, FW_COL[Math.floor(h(5) * FW_COL.length)]!, 150, 15 + h(6) * 6);
    }
    this.fx.field(PK.DUST, 1200, [70, 40, 70], [1, 0.82, 0.55], 1.4, 0.05, 643);
    this.fx.field(PK.PETAL, 420, [56, 30, 56], [1, 0.62, 0.7], 1.1, 0.13, 644);
  }

  protected override lookAt(t: number): Look {
    const sunset = mixLook(GOLD, DUSK, 0.5);
    let L = t < T_SEA ? GOLD : t < T_KIDS ? sunset : mixLook(DUSK, EVE, 0.35 + 0.65 * smooth(T_WIDE - 0.5, T_WIDE + 1.5, t));
    if (t >= T_SEA - 0.01 && t < T_KIDS) L = { ...L, sunDir: [-0.5, 0.1, 0.86], lightDir: [-0.5, 0.26, 0.82] };   // the sun sits behind the sails
    const hi = smooth(T_UP + 1.5, T_UP + 3.5, t); if (hi > 0) L = { ...L, clouds: L.clouds * (1 - hi), cloudCover: L.cloudCover * (1 - hi), fogDensity: L.fogDensity * (1 - hi * 0.9), rays: 0 };
    const fl = 1 - smooth(T0 - 0.2, T0 + 1.1, t);
    if (fl > 0) L = { ...L, fog: [lerp(L.fog[0], 2.2, fl), lerp(L.fog[1], 1.6, fl), lerp(L.fog[2], 1.0, fl)], fogDensity: L.fogDensity + fl * fl * 0.05, post: { ...L.post, bloom: (L.post.bloom ?? 0.5) + fl * 1.0 } };
    return L;
  }

  protected kids(t: number): { m: { pl: { p: V3; yaw: number }; pose: Pose }; w: { pl: { p: V3; yaw: number }; pose: Pose } } {
    const [kx, ky, kz] = KIDS, a = smooth(T_KIDS - 1, T_KIDS - 0.2, t) * (1 - smooth(T_UP - 0.6, T_UP, t)), go = smooth(T_GO - 0.1, T_GO + 0.5, t);
    const carry: Pose = { ...POSES.stand(t), armR: [-1.35, 0, -0.25], armL: [-1.35, 0, 0.25], head: [0.25, 0, 0] };
    const mp = lerpPose(POSES.cheer(t + 1, 1), lerpPose(lerpPose(carry, POSES.holdUp(t), smooth(T_GO - 0.5, T_GO, t)), POSES.lookUp(t), smooth(T_GO + 0.5, T_GO + 1.2, t)), a), up = smooth(T_UP, T_UP + 0.8, t);
    const reach: Pose = { ...POSES.stand(t), armR: [lerp(-0.6, -2.3, smooth(T_LIT - 0.7, T_LIT, t)), 0, 0], head: [-0.3, 0, 0] };
    const wp = lerpPose(POSES.wave(t), lerpPose(reach, POSES.lookUp(t), go), a);
    return { m: { pl: { p: [kx - 0.8, ky, kz], yaw: 0 }, pose: lerpPose(mp, POSES.wave(t + 2), up) }, w: { pl: { p: [kx + 0.85, ky, kz + 0.1], yaw: -0.75 * a * (1 - go) }, pose: lerpPose(wp, POSES.cheer(t, 1), up) } };
  }

  protected override update(t: number) {
    const U = this.U; U.uWorldSat.value = 1; U.uMem.value.set(0, 0, 0, -1); this.fx.u.uSat.value = 1;
    const k = this.kids(t);
    this.milo.set(k.m.pl, k.m.pose, 1, smooth(T_LIT, T_LIT + 0.3, t) * (1 - smooth(T_GO, T_GO + 2, t)) * 0.8); this.wren.set(k.w.pl, k.w.pose, 1, smooth(T_LIT, T_LIT + 0.3, t) * (1 - smooth(T_GO, T_GO + 2, t)) * 0.8);
    this.milo.setFace('smile'); this.wren.setFace(t > T_LIT - 0.2 && t < T_LIT + 1 ? 'surprise' : 'smile');
    this.crowd.update(t); this.doves.update(t); this.doves.mesh.visible = t < T_UP + 3;
  }

  protected override shot(t: number): Shot {
    let p: V3, l: V3, fov: number, roll = 0, sAt: V3 | undefined, sExt = 120, ap = 0, focus: number | undefined;
    const aim = (q: V3, yaw: number, pitch: number): V3 => [q[0] + Math.sin(yaw) * Math.cos(pitch) * 60, q[1] + Math.sin(pitch) * 60, q[2] - Math.cos(yaw) * Math.cos(pitch) * 60];
    if (t < T_ARENA) {            // 1+2: up the avenue, under the aqueduct, into the forum and the banner
      const K: CamKey[] = [
        { t: T0, p: [0, 13, 152], l: [TAU, 0.14, 0], fov: 68 }, { t: 164.2, p: [0, 16.5, 124], l: [TAU, 0.2, 0], fov: 66 }, { t: 165.3, p: [0, 20, 112], l: [TAU, 0.3, 0], fov: 62 },
        { t: 166.5, p: [0, 22, 104], l: [TAU, 0.3, 0], fov: 60 }, { t: 167.5, p: [0, 20, 68], l: [TAU, 0.04, 0], fov: 64 }, { t: 169.2, p: [0, 19, 46], l: [TAU, 0.14, 0], fov: 56 },
        { t: 171.4, p: [0, 23, 26], l: [TAU, 0.2, 0], fov: 52 }, { t: T_ARENA + 0.5, p: [0, 24, 21], l: [TAU, 0.21, 0], fov: 51 }];
      const k = camTrack(K, t); p = k.p as V3; l = aim(p, k.l[0], k.l[1]); fov = k.fov; sAt = [0, 12, clamp(p[2] - 40, -30, 150)];
    } else if (t < T_SEA) {       // 3: the amphitheatre from above, turning
      const u = (t - T_ARENA) / (T_SEA - T_ARENA), a = lerp(1.9, 1.35, u);
      p = [ARENA.cx + Math.cos(a) * 22, this.arenaY + lerp(34, 29, u), ARENA.cz + Math.sin(a) * 40]; l = [ARENA.cx, this.arenaY, ARENA.cz - 2]; fov = 62; sAt = [ARENA.cx, this.arenaY, ARENA.cz]; sExt = 90;
    } else if (t < T_KIDS) {      // 4: from the pier, the three ships coming in against the sun
      const u = (t - T_SEA) / (T_KIDS - T_SEA);
      p = [lerp(5, -3, u), lerp(7, 5.5, u), lerp(236, 243, u)]; l = [0, lerp(30, 34, u), SHIP_Z]; fov = lerp(66, 62, u); sAt = [0, 2, 260]; sExt = 100;
    } else if (t < T_WIDE) {      // 5a: the two of them, the first lantern; follow it up
      const u = (t - T_KIDS) / (T_WIDE - T_KIDS), up = smooth(T_GO, T_WIDE, t);
      p = [KIDS[0] + lerp(2.6, 1.2, u), FY + lerp(1.5, 1.0, u), KIDS[2] + lerp(4.6, 4.0, u) + up * 5]; l = [KIDS[0] - 0.2, FY + 1.7 + up * 3.4, KIDS[2]]; fov = lerp(38, 58, u); sAt = KIDS; sExt = 40; ap = 1.2; focus = 4.6;
    } else if (t < T_UP) {        // 5b: everyone lets go; OPTIMIST over the temple
      const u = (t - T_WIDE) / (T_UP - T_WIDE);
      p = [lerp(-5, 0, u), lerp(27, 31, u), lerp(60, 54, u)]; l = aim(p, TAU + lerp(0.05, 0, u), lerp(0.22, 0.34, u)); fov = 62; sAt = [0, 12, 10];
    } else {                      // 6: straight up with the lanterns until the city is a picture in a floor
      const y = upY(t), dz = smooth(T_UP + 3.5, T_UP + 6.5, t) * BAND * FS * 0.5; p = [KIDS[0], y, KIDS[2] + 0.2 + dz]; l = [KIDS[0], FY, KIDS[2] + 0.2 + dz - y * 0.002]; fov = 60; roll = (1 - smooth(T_UP, T_UP + 4.6, t)) * 1.1; sAt = [0, 12, 10]; sExt = clamp(y * 1.2, 40, 240);
    }
    return { p, l, fov, roll, shadowAt: sAt, shadowExt: sExt, aperture: ap, focus, far: 3000 };
  }
}
