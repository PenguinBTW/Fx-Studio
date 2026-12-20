// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// warhook FULL: "In this town, we prepare for war." 42 s, 9:16, 35 shots cut to the measured narration (timeline.json is
// generated from the VO word times by scratch/warhook_audio/make_timeline.py). Story: a town that has trained for war
// for 300 years; the enemy finally comes; everyone freezes; old Bram, who only ever fed the sheep, shakes his bucket once
// and fifty thousand sheep flatten the army. New normal: the sheep go first. Hook rules from STORYBOARD.md hold for every
// shot: rule visible on bodies, bright faces (sun cheated per shot), big readable subjects, 0.2-2 s shots, impact frames
// only on the three story hits (WAR, BOOM, the crash), one-word captions. World state is a pure f(world time).
import * as THREE from 'three';
import { VoxelStage, camTrack, type Shot } from '../../engine/voxel/render/stage';
import { LOOKS, type Look } from '../../engine/voxel/render/looks';
import { VoxelCharacter, VoxelCrowd, type Look as Skin, type CrowdMember } from '../../engine/voxel/render/character';
import { LightField } from '../../engine/voxel/core/light';
import { POSES, partPoses, lerpPose, type Pose, type Placement } from '../../engine/voxel/core/rig';
import { poseApply, poseMatrix, qAxis, qMul, smooth, clamp, lerp, hash3, easeOutCubic, easeOutBack, type V3 } from '../../engine/voxel/core/math';
import { PK } from '../../engine/voxel/render/particles';
import { W, H } from '../../engine/gl';
import type { Frame, PostOverrides } from '../../engine/scene';
import { CUTS, seam, blendLook } from './cuts';
import { buildDamage, chunkPose } from './gate';
import { DT, DC, CLASH_PT, CHIN_PT, WARLORD, WARLORD_SKIN, warlordState, buildWarlordGear, duelRamState, buildPowerUp, bowledSheep, duelMode } from './duel';
import { InkPass, storyTime, ramState, buildRam, RAM_HIT_POINT, FLANKER, flankerState, helmetPose, buildHelmet, toppleAngle } from './fight';
import TL from './timeline.json';
import {
  buildTown, buildDummy, buildDoor, buildSiege, height, G, WTOP, WZ0, WZ1, TALLY, CROWD, KID, DUMMY, SCRATCHER, LOOKOUTS, SHEEP,
  BRAM, FLOCK, ARMY, SIEGE, BAKER, COUNTER, CATAPULT, LETTER_AT, CRADLE, CHICKENS, WALLFOLK, HORNER,
} from './town';
import { box, mat, sword, uprightSpear, dagger, warHammer, bucket, horn, letter, sheepParts, sheepGeos, sheepMats, sheepHelmetGeo, chickenParts, SHEEP_NECK } from './props';

// ---------------------------------------------------------------- timeline
const EV = TL.events as Record<string, number>;
const SHOTS = TL.shots.map((s, i) => ({ id: s.id, t0: s.t0, t1: i + 1 < TL.shots.length ? TL.shots[i + 1]!.t0 : TL.end }));
export const END = TL.end;
const shotAt = (t: number) => { let s = SHOTS[0]!; for (const x of SHOTS) if (t >= x.t0) s = x; return s; };
const S = Object.fromEntries(SHOTS.map((s) => [s.id, s])) as Record<string, { id: string; t0: number; t1: number }>;
const KEY = new Set(['WAR', 'THREE', 'HUNDRED', 'NEVER', 'HAMMER', 'CATAPULT', 'SWORD', 'HELMETS', 'BRAM', 'SHEEP', 'HORN', 'TEN', 'THOUSAND', 'FROZE', 'BOOM!', 'ONCE', 'MOVE', 'FIFTY', 'CLOSE', 'FIRST', 'MORNING', 'SINGLE', 'EVERY']);
const THRUSTS = Array.from({ length: 140 }, (_, k) => -1 + k * 0.35);
const HX = SCRATCHER.x + 0.375;
const KYAW = Math.atan2(DUMMY.x - KID.x, DUMMY.z - KID.z);
const AFTER_SKIP = 8;
const DUEL_END = 4.55;
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; // AC shows the field a few seconds later in story time

// ---------------------------------------------------------------- looks (sun cheated per shot so faces are lit)
const MORNING: Look = {
  ...LOOKS.day!,
  zenith: [0.14, 0.32, 0.86], mid: [0.45, 0.62, 1.0], horizon: [1.25, 1.05, 0.85], glow: [0.9, 0.6, 0.3],
  sunDisc: [26, 20, 12], halo: [1.8, 1.3, 0.8], light: [4.4, 3.6, 2.6], hemiSky: [0.7, 0.8, 1.0], hemiGround: [0.5, 0.4, 0.28], hemi: 1.35,
  fog: [0.8, 0.84, 0.95], fogDensity: 0.0011, minLight: 0.14, rays: 0.35, clouds: 0.7, cloudCover: 0.5,
  post: { ...LOOKS.day!.post, bloom: 0.55, bloomThreshold: 1.0, halation: 0.18, vignette: 0.28, grade: { lift: [0.0, 0.0, 0.01], gamma: [0.94, 0.94, 0.96], gain: [1.12, 1.06, 0.98], saturation: 1.6 } as any },
};
const sunLook = (d: V3, extra: Partial<Look> = {}): Look => ({ ...MORNING, sunDir: d, lightDir: [d[0], Math.max(0.25, d[1]), d[2]], ...extra });
const battle = (d: V3): Look => sunLook(d, {
  zenith: [0.12, 0.22, 0.62], mid: [1.0, 0.58, 0.45], horizon: [2.0, 0.95, 0.42], glow: [2.2, 1.0, 0.35], sunDisc: [34, 18, 6], halo: [2.8, 1.3, 0.5],
  light: [5.4, 3.6, 2.1], hemiSky: [0.8, 0.78, 0.92], hemiGround: [0.6, 0.45, 0.3], hemi: 1.55, fog: [1.1, 0.72, 0.5], fogDensity: 0.0011, rays: 0.8, clouds: 0.8, cloudCover: 0.5,
  cloud: [2.5, 1.5, 1.0], cloudShade: [0.8, 0.45, 0.45],
  post: { ...MORNING.post, bloom: 0.75, bloomThreshold: 0.95, halation: 0.35, ca: 2.0, vignette: 0.36, grade: { lift: [0.0, 0.0, 0.01], gamma: [0.96, 0.95, 0.96], gain: [1.12, 1.02, 0.92], saturation: 1.35 } as any },
});
const LK = {
  front: sunLook([0.42, 0.5, -0.76]), south: sunLook([0.5, 0.55, 0.67]), meadow: sunLook([0.55, 0.26, -0.8], { rays: 0.55, fogDensity: 0.0007 }),
  east: sunLook([0.86, 0.45, -0.22]), west: sunLook([-0.86, 0.45, -0.22]),
  // raking warm morning sun across the tally wall (inner face of the north wall faces south)
  tally: sunLook([0.78, 0.3, 0.55], { light: [6.0, 4.1, 2.4], hemi: 1.15, glow: [1.4, 0.8, 0.35] }),
  // the fight sky: blood-orange horizon, violet zenith, low hard sun, big rays (still bright: faces + subjects lit)
  bWest: battle([-0.82, 0.32, -0.45]), bEast: battle([0.82, 0.32, -0.45]), bSouth: battle([0.35, 0.36, 0.86]), bBack: battle([0.25, 0.2, -0.95]),
};
const SHOT_LOOK: Record<string, keyof typeof LK> = {
  A: 'front', B: 'front', C: 'front', D: 'tally', E: 'meadow', F: 'east', G: 'front', H1: 'front', H2: 'east', I: 'front', J: 'west', K: 'front',
  L: 'front', M: 'south', N: 'south', O: 'front', P: 'front', Q: 'south', R: 'south', S: 'front', T: 'front', U: 'front', V: 'west', W: 'south',
  X: 'meadow', Y: 'front', Z: 'meadow', Z2: 'bEast', AA1: 'bEast', AA2: 'bEast', AA3: 'bSouth', AA4: 'bEast', AB: 'bSouth', AB2: 'bSouth', C1: 'bSouth', C2: 'bSouth', D1: 'bSouth', D2: 'bSouth', D3a: 'bWest', D3b: 'bEast', D4: 'bSouth', D5: 'bSouth', D6: 'bEast', D7: 'bSouth', C3: 'bEast', C4: 'bEast', AC: 'south', AD: 'front', AE: 'front',
};

// ---------------------------------------------------------------- skins
const SK = { light: 0xf0c8a0, mid: 0xd9a77a, dark: 0x8d5a3b };
const KID_SKIN: Skin = { skin: SK.light, hair: 0x6b3a1e, top: 0xc8302a, top2: 0x9a2018, tee: 0xf2c14e, bottom: 0x4a3426, shoes: 0x2a1c14, beret: 0xb8c0c8, cheeks: 0xe89a80 };
const GUARD_SKIN: Skin = { skin: SK.mid, hair: 0x3a2618, top: 0x9aa2aa, top2: 0x6e767e, tee: 0xc8302a, bottom: 0x5a6068, shoes: 0x2a2a2e, beret: 0xa8b0b8 };
const BAKER_SKIN: Skin = { skin: SK.light, hair: 0x7a4a2a, top: 0xf6f2ea, top2: 0xdcd4c4, bottom: 0xe8e2d4, shoes: 0x5a4030, beret: 0xffffff, cheeks: 0xe89a80, sleeves: 'short' };
const MAIL_SKIN: Skin = { skin: SK.mid, hair: 0x2a1a10, top: 0x2a5a9a, top2: 0x1a3a6a, tee: 0x8a5a2a, bottom: 0x3a3430, shoes: 0x2a1c14, beret: 0x2a5a9a };
const BRAM_SKIN: Skin = { skin: SK.light, hair: 0xe8e4dc, hair2: 0xc8c4bc, top: 0x7a5a3a, top2: 0x5a4028, bottom: 0x6a4a2e, shoes: 0x3a2a1a, skirt: true, scarf: 0xf2f0ea, beret: 0xd8b050, cheeks: 0xe8a088 };
const MOM_SKIN: Skin = { skin: SK.mid, hair: 0x4a2a14, top: 0x2a7a5a, bottom: 0x2a5a4a, shoes: 0x2a1c14, skirt: true, longHair: true };
const BABY_SKIN: Skin = { skin: SK.light, hair: 0xd8a860, top: 0xf2efe6, bottom: 0xf2efe6, shoes: 0xf2efe6, cheeks: 0xf0a090 };
const CROWD_SKINS: Skin[] = [
  { skin: SK.light, hair: 0x2e1c10, top: 0xc8302a, tee: 0xf2c14e, bottom: 0x4a3426, shoes: 0x2a1c14 },
  { skin: SK.mid, hair: 0xd8d0c8, top: 0x7a4a8a, bottom: 0x5a3a6a, shoes: 0x2a1c14, skirt: true, longHair: true },
  { skin: SK.light, hair: 0x8a5a2a, top: 0xf2efe6, bottom: 0xe8e2d4, shoes: 0x5a4030, beret: 0xffffff },
  { skin: SK.dark, hair: 0x1a1210, top: 0x3a3430, tee: 0x6a4a2a, bottom: 0x3a2a20, shoes: 0x1a1410, sleeves: 'short' },
  { skin: SK.light, hair: 0xe0b050, top: 0x3a7a3a, bottom: 0x6a4a2a, shoes: 0x3a2a1a, longHair: true },
  { skin: SK.mid, hair: 0x4a2a14, top: 0xf2c14e, top2: 0xc89a2a, bottom: 0x7a2018, shoes: 0x2a1c14 },
  { skin: SK.light, hair: 0x2a1a10, top: 0x9aa2aa, tee: 0xc8302a, bottom: 0x5a6068, shoes: 0x2a2a2e, beret: 0xa8b0b8 },
  { skin: SK.mid, hair: 0x9a3a1a, top: 0x2a5a9a, bottom: 0x4a3426, shoes: 0x2a1c14 },
];
const ARMY_SKINS: Skin[] = [
  { skin: 0x5a4a44, hair: 0x101014, top: 0x8a1414, top2: 0x2a2228, tee: 0x1a1418, bottom: 0x1e1c22, shoes: 0x101012, beret: 0x3a3640 },
  { skin: 0x6a564c, hair: 0x101014, top: 0x9e1a16, top2: 0x302a34, tee: 0xb8941c, bottom: 0x221e26, shoes: 0x101012, beret: 0x45404c },
  { skin: 0x4e3e38, hair: 0x101014, top: 0x7a1010, top2: 0x221e26, tee: 0x1a1418, bottom: 0x18161a, shoes: 0x0c0c0e, beret: 0x33303a },
];

// ---------------------------------------------------------------- instanced weapons (spear / pitchfork / broom along -y; army spear / banner along +y)
interface Mem { at: (t: number) => { pl: Placement; pose: Pose; visible?: boolean } }
type WDef = [number, THREE.BufferGeometry, number, number?];
const bx = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const TOWN_W: WDef[] = [
  [0, bx(0.09, 3.2, 0.09, 0, -0.9, 0), 0x7a5232], [0, bx(0.2, 0.45, 0.06, 0, -2.7, 0), 0xdfe6ea, 0.2],
  [1, bx(0.09, 2.8, 0.09, 0, -0.75, 0), 0x8a6a42], [1, bx(0.42, 0.07, 0.07, 0, -2.15, 0), 0x9aa2aa], [1, bx(0.06, 0.4, 0.06, -0.18, -2.38, 0), 0x9aa2aa], [1, bx(0.06, 0.4, 0.06, 0, -2.38, 0), 0x9aa2aa], [1, bx(0.06, 0.4, 0.06, 0.18, -2.38, 0), 0x9aa2aa],
  [2, bx(0.08, 2.4, 0.08, 0, -0.6, 0), 0x8a6a42], [2, bx(0.36, 0.5, 0.2, 0, -2.0, 0), 0xd8b050],
];
const ARMY_W: WDef[] = [
  [0, bx(0.09, 3.6, 0.09, 0, 0.6, 0.22), 0x2a2018], [0, bx(0.2, 0.5, 0.06, 0, 2.6, 0.22), 0xb8c0c8, 0.15],
  [1, bx(0.1, 5.8, 0.1, 0, 1.5, 0.22), 0x2a2018], [1, bx(0.06, 1.5, 1.2, 0, 3.5, 0.88), 0xb81c18, 0.15], [1, bx(0.07, 0.3, 1.22, 0, 4.2, 0.88), 0x16141a], [1, bx(0.075, 0.12, 0.5, 0, 3.4, 0.88), 0xe8c050, 0.2],
];
class Weapons {
  group = new THREE.Group(); private parts: { mesh: THREE.InstancedMesh; idx: number[] }[] = [];
  constructor(private mem: Mem[], kinds: number[], defs: WDef[], private drop: (i: number) => { t: number; y: number } | null = () => null) {
    for (const [kind, g, c, e] of defs) {
      const idx = kinds.map((k, i) => (k === kind ? i : -1)).filter((i) => i >= 0); if (!idx.length) continue;
      const m = new THREE.InstancedMesh(g, mat(c, e ?? 0), idx.length); m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.group.add(m); this.parts.push({ mesh: m, idx });
    }
  }
  private handMat(i: number, t: number) { const s = this.mem[i]!.at(t); if (s.visible === false) return null; const M = new THREE.Matrix4(); poseMatrix(partPoses(s.pl, s.pose).armR, M.elements); return M.multiply(new THREE.Matrix4().makeTranslation(0, -11, -1)).multiply(new THREE.Matrix4().makeScale(16, 16, 16)); }
  update(t: number) {
    const Z = new THREE.Matrix4().makeScale(0, 0, 0);
    const mats = this.mem.map((_, i) => {
      const d = this.drop(i);
      if (!d || t < d.t) return this.handMat(i, t) ?? Z;
      // dropped: fall from the hand pose at d.t, tip over flat onto the floor at y = d.y
      const M0 = this.handMat(i, d.t) ?? Z, p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); M0.decompose(p, q, s);
      const dt = t - d.t, fallT = Math.sqrt(Math.max(0.01, (p.y - d.y - 0.1) * 2 / 22)), u = clamp(dt / fallT);
      const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, (hash3(i, 3, 3) - 0.5) * 2, 0)); const q2 = q.clone().slerp(flat, easeOutCubic(u));
      const bounce = u >= 1 ? Math.abs(Math.sin((dt - fallT) * 14)) * Math.exp(-(dt - fallT) * 9) * 0.25 : 0;
      p.y = u < 1 ? p.y - 11 * dt * dt : d.y + 0.1 + bounce; p.x += (hash3(i, 1, 4) - 0.5) * 0.6 * u; return new THREE.Matrix4().compose(p, q2, s);
    });
    for (const p of this.parts) { p.idx.forEach((i, k) => p.mesh.setMatrixAt(k, mats[i]!)); p.mesh.instanceMatrix.needsUpdate = true; }
  }
}

// ---------------------------------------------------------------- instanced sheep herd
interface SheepState { p: V3; yaw: number; pitch?: number; visible?: boolean }
class Herd {
  group = new THREE.Group(); private w: THREE.InstancedMesh; private s: THREE.InstancedMesh; private h: THREE.InstancedMesh | null = null;
  constructor(public n: number, private at: (i: number, wt: number) => SheepState, o: { helmets?: boolean; headDown?: number } = {}) {
    const G0 = sheepGeos(o.headDown ?? 0.15), M = sheepMats();
    this.w = new THREE.InstancedMesh(G0.wool, M.wool, n); this.s = new THREE.InstancedMesh(G0.skin, M.skin, n);
    for (const m of [this.w, this.s]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(m); }
    if (o.helmets) { this.h = new THREE.InstancedMesh(sheepHelmetGeo(), mat(0xb8c0c8, 0.12), n); this.h.castShadow = true; this.h.frustumCulled = false; this.group.add(this.h); }
  }
  update(wt: number) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), Z = new THREE.Matrix4().makeScale(0, 0, 0), v = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) {
      const st = this.at(i, wt);
      if (st.visible === false) { this.w.setMatrixAt(i, Z); this.s.setMatrixAt(i, Z); this.h?.setMatrixAt(i, Z); continue; }
      e.set(st.pitch ?? 0, st.yaw, 0, 'YXZ'); q.setFromEuler(e); M.compose(v.set(...st.p), q, one);
      this.w.setMatrixAt(i, M); this.s.setMatrixAt(i, M); this.h?.setMatrixAt(i, M);
    }
    this.w.instanceMatrix.needsUpdate = true; this.s.instanceMatrix.needsUpdate = true; if (this.h) this.h.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- pose programs (pure)
const pulse = (t: number, t0: number, up = 0.06, hold = 0.07, down = 0.16) => smooth(t0 - up, t0, t) * (1 - smooth(t0 + hold, t0 + hold + down, t));
const thrust = (t: number) => { const k = Math.floor((t + 1) / 0.35); let m = 0; for (const j of [k - 1, k, k + 1]) { const t0 = THRUSTS[j]; if (t0 !== undefined) m = Math.max(m, pulse(t, t0)); } return m; };
const raise = (t: number) => smooth(EV.WAR! - 0.07, EV.WAR! + 0.03, t) * (1 - smooth(S.D!.t0 + 0.3, S.D!.t0 + 0.8, t));

function kidPose(t: number): { pose: Pose; face: 'open' | 'surprise' | 'smile'; lift: number } {
  const p = POSES.stand(t), H1 = EV.HIT1!, H2 = EV.HIT2!;
  if (t < 1.0) {
    const chop = smooth(-0.12, H1, t), rec = smooth(H1, H1 + 0.06, t) * (1 - smooth(H1 + 0.06, H1 + 0.12, t)), wind = smooth(H1 + 0.06, H2 - 0.08, t), slash = smooth(H2 - 0.08, H2 + 0.03, t);
    p.armR = [lerp(lerp(-2.95, -0.5, chop) - 0.2 * rec, -1.55, wind), wind > 0 ? lerp(lerp(0, 1.05, wind), -1.15, slash) : 0, 0.1 + 0.25 * wind * (1 - slash)];
    p.armL = [lerp(-0.4, -0.9, chop), 0, lerp(0.6, 0.3, chop)];
    p.body = [lerp(-0.12, 0.28, chop) - 0.1 * wind, lerp(0.45, -0.1, chop) + lerp(0.5, -0.55, slash) * wind, 0]; p.head = [lerp(-0.1, 0.12, chop), -p.body[1] * 0.6, 0];
    p.legR = [-0.45, 0, 0.05]; p.legL = [0.4, 0, 0.05]; p.hip = -0.12;
    return { pose: p, face: Math.abs(t - H1) < 0.16 || Math.abs(t - H2) < 0.14 ? 'surprise' : 'open', lift: 0 };
  }
  const k = raise(t), jump = Math.sin(clamp((t - EV.WAR!) / 0.42) * Math.PI) * 0.35;
  const q = lerpPose(POSES.stand(t), POSES.cheer(t, 0.4), k); q.armR = [lerp(-0.5, -3.0, k), 0, 0.2]; q.armL = [lerp(-0.3, -2.6, k), 0, 0.45];
  return { pose: q, face: k > 0.5 ? 'surprise' : 'open', lift: jump * (k > 0 ? 1 : 0) };
}
function drillPose(i: number, t: number, scale = 1) {
  const lag = (hash3(i, 5, 2) - 0.5) * 0.05, th = thrust(t + lag), p = POSES.stand(t + i);
  p.armR = [lerp(-0.75, -1.55, th), 0.05, 0.08]; p.armL = [lerp(-0.85, -1.2, th), -0.3, 0.25];
  p.body = [0.04 + 0.2 * th, 0.12 * th, 0]; p.legR = [-0.55 * th, 0, 0.04]; p.legL = [0.35 * th, 0, 0.04]; p.hip = -0.1 * th; p.head = [0.05 * th, 0, 0];
  void scale; return { p, th, lag };
}
function crowdAt(i: number, t: number) {
  const c = i % CROWD.cols, r = Math.floor(i / CROWD.cols), small = hash3(i, 2, 9) < 0.18;
  const x = CROWD.x0 + c * CROWD.dx + (hash3(i, 1, 1) - 0.5) * 0.5, z = CROWD.z0 + r * CROWD.dz + (hash3(i, 3, 1) - 0.5) * 0.4;
  const { p, lag } = drillPose(i, t), k = raise(t + lag * 0.6), jump = Math.sin(clamp((t + lag - EV.WAR!) / 0.4) * Math.PI) * 0.4 * (0.6 + hash3(i, 8, 8) * 0.6);
  if (k > 0) { const q = lerpPose(p, POSES.cheer(t + i, 0.6), k); q.armR = [lerp(p.armR[0], -2.95 + (hash3(i, 4, 4) - 0.5) * 0.3, k), 0, 0.15]; Object.assign(p, q); }
  const lg = smooth(S.O!.t0 - 0.25, S.O!.t0 + 0.05, t) * (1 - smooth(S.P!.t0 - 0.2, S.P!.t0, t)); let hop = 0;
  if (lg > 0) { const b = Math.abs(Math.sin(t * 12 + i * 1.7)), q = POSES.stand(t); q.armR = i % 3 === 0 ? [-1.5, 0.2, 0.1] : [-0.25, 0, 0.55]; q.armL = i % 3 === 1 ? [-0.6 - b * 0.4, 0, 0.7] : [-0.2, 0, 0.5]; q.body = [-0.15 + b * 0.25, 0, (hash3(i, 9, 2) - 0.5) * 0.2]; q.head = [-0.35 + b * 0.25, 0, 0]; Object.assign(p, lerpPose(p, q, lg)); hop = b * 0.06 * lg; }
  return { pl: { p: [x, G + 1 + (jump > 0 ? jump * k : 0) + hop, z] as V3, yaw: Math.PI + (hash3(i, 6, 3) - 0.5) * 0.12, scale: small ? 0.72 : 1 } as Placement, pose: p };
}
/** people on the wall: watch, laugh at Bram (O), weapons ready (S), freeze and drop everything (T) */
const KID_SLOT = 5;
function wallAt(i: number, t: number) {
  const x = WALLFOLK.x0 + i * WALLFOLK.dx, p = POSES.idle(t, i);
  const laugh = smooth(EV.LAUGH! - 0.3, EV.LAUGH! - 0.1, t) * (1 - smooth(S.P!.t0, S.P!.t0 + 0.2, t)), ready = smooth(S.Q!.t0, S.S!.t0, t), frozen = t >= EV.FREEZE!;
  if (laugh > 0) { const b = Math.abs(Math.sin(t * 13 + i)); p.armR = i % 2 ? [-1.25, 0.35, 0.1] : [-0.3, 0, 0.5]; p.armL = [-0.4 - b * 0.3, 0, 0.6]; p.body = [0.2 + b * 0.12, 0, 0]; p.head = [-0.15 + b * 0.25, 0, 0]; p.hip = -b * 0.05; }
  else if (ready > 0) { p.armR = [lerp(-0.3, -1.35, ready), 0.05, 0.08]; p.armL = [lerp(-0.2, -1.0, ready), -0.3, 0.25]; p.body = [0.08 * ready, 0, 0]; p.head = [0.1, 0, 0]; }
  if (frozen) { const f = POSES.stand(EV.FREEZE!); f.armR = [-1.35, 0.05, 0.08]; f.armL = [-1.0, -0.3, 0.25]; f.body = [-0.06, 0, 0]; f.head = [-0.12, 0, 0]; const drop = smooth(EV.FREEZE! + 0.3, EV.FREEZE! + 0.45, t); f.armR = [lerp(-1.35, -0.1, drop), 0, 0.1]; f.armL = [lerp(-1.0, -0.1, drop), 0, 0.1]; Object.assign(p, f); }
  return { pl: { p: [x, WTOP + 1, WALLFOLK.z] as V3, yaw: Math.PI + (hash3(i, 2, 2) - 0.5) * 0.2 }, pose: p, visible: i !== KID_SLOT };
}
/** the army: marches over the crest, holds, gets hit by the wave and flies */
function soldierBase(i: number) { const c = i % ARMY.cols, r = Math.floor(i / ARMY.cols); const x = ARMY.x0 + c * ARMY.dx + (r % 2) * 1.0 + (hash3(i, 1, 7) - 0.5) * 1.2, z = ARMY.z0 + r * ARMY.dz + (hash3(i, 2, 7) - 0.5) * 1.3 + Math.sin(c * 0.37) * 0.8; return { x, z, r, c }; }
const hitT = (x: number, i: number) => EV.CRASH! + Math.max(0, 49 - Math.abs(x)) / 15 + hash3(i, 9, 1) * 0.12;
function soldierAt(i: number, t: number) {
  const { x, z } = soldierBase(i), march = smooth(EV.RIDGE! - 0.4, EV.RIDGE! + 1.7, t), zz = z - 16 * (1 - march), y0 = height(x, zz) + 1;
  const vis = t > EV.RIDGE! - 0.6, th = hitT(x, i);
  if (t < th) { const p = march < 1 ? POSES.walk((t - EV.RIDGE!) * 1.8 + i * 0.13, 0.9) : POSES.idle(t, i); p.armR = [-0.3, 0, 0.1]; return { pl: { p: [x, y0, zz] as V3, yaw: (hash3(i, 5, 5) - 0.5) * 0.25 }, pose: p, visible: vis }; }
  const dt = t - th, sgn = Math.sign(x) || 1, vx = -sgn * (5 + hash3(i, 3, 3) * 6), vy = 8 + hash3(i, 4, 4) * 7, vz = (hash3(i, 6, 6) - 0.6) * 5, T = (vy + Math.sqrt(vy * vy + 2 * 18 * 0.01)) / 18;
  const u = Math.min(dt, T), px = x + vx * u, pz = zz + vz * u, gy = height(px, pz) + 1, py = y0 + vy * u - 9 * u * u;
  if (dt < T) { const p = POSES.fall(dt * 3 + i); p.tilt = [dt * (6 + hash3(i, 7, 7) * 6), dt * 4 * sgn]; return { pl: { p: [px, Math.max(gy, py), pz] as V3, yaw: dt * 5 * sgn }, pose: p, visible: true }; }
  return { pl: { p: [px, gy + 0.02, pz] as V3, yaw: hash3(i, 8, 8) * 6.28 }, pose: POSES.lie(0), visible: true };
}
/** the herd: grazes on the side hills (they WERE the hills), charges on MOVE, hits the flanks at CRASH, then grazes among the fallen */
const HERD_N = 2400;
function herdAt(i: number, t: number): SheepState {
  const side = i < HERD_N / 2 ? -1 : 1, h = (k: number) => hash3(i, k, 31);
  const xs = side * (96 + h(1) * 54), zs = -118 - h(2) * 62, back = (Math.abs(xs) - 96) / 54;
  const t0 = EV.MOVE! + h(3) * 0.5 + back * 0.6, tA = EV.CRASH! + back * 3.4 + h(4) * 0.35;
  const xf = side * (50 - h(5) * 4), zf = -175 + h(6) * 16, xe = side * (3 + h(7) * 44), ze = zf - 2 + (h(8) - 0.5) * 14, tE = tA + 2.2 + h(9);
  let x: number, z: number, yaw: number, run = 0;
  let graze = 0;
  if (t < t0) { x = xs; z = zs; yaw = h(10) * 6.28 + Math.sin(t * 0.3 + i) * 0.2; graze = (0.16 + 0.06 * Math.sin(t * 2.3 + i)) * (1 - smooth(EV.MOVE! - 0.7 - h(12) * 0.4, EV.MOVE! - 0.2, t)) - 0.12 * smooth(EV.MOVE! - 0.7, EV.MOVE! - 0.2, t); }
  else if (t < tA) { const u = (t - t0) / (tA - t0), e = u * u * (1.6 - 0.6 * u); x = lerp(xs, xf, e); z = lerp(zs, zf, e); yaw = Math.atan2(xf - xs, zf - zs); run = 1; }
  else if (t < tE) { const u = (t - tA) / (tE - tA), e = 1 - (1 - u) * (1 - u); x = lerp(xf, xe, e); z = lerp(zf, ze, e); yaw = Math.atan2(xe - xf, ze - zf); run = 1 - u; }
  else { x = xe; z = ze; yaw = h(11) * 6.28; }
  const ph = t * 9 + i, y = height(x, z) + 1 + Math.abs(Math.sin(ph)) * 0.22 * run;
  return { p: [x, y, z], yaw, pitch: Math.sin(ph * 2) * 0.08 * run + graze };
}
/** helmeted sheep of the new normal: two front rows in the square (AD), one in every crenel of the wall (AE) */
const PARADE_SQ = 20, CRENELS: number[] = []; for (let x = -59; x <= 59; x++) if (((x % 3) + 3) % 3 === 2 && Math.abs(x) > 15 && x !== 20 && x !== 23) CRENELS.push(x);
function paradeAt(i: number, t: number, shot: string): SheepState {
  if (i < PARADE_SQ) { if (shot !== 'AD') return { p: [0, -999, 0], yaw: 0, visible: false }; const c = i % 10, r = Math.floor(i / 10), th = thrust(t + hash3(i, 1, 2) * 0.04); return { p: [CROWD.x0 + c * CROWD.dx, G + 1 + th * 0.18, CROWD.z0 - 2.6 - r * 1.8 - th * 0.35], yaw: Math.PI, pitch: -th * 0.12 }; }
  const k = i - PARADE_SQ; if (shot !== 'AE' || k >= 45) return { p: [0, -999, 0], yaw: 0, visible: false };
  // the new front line: three ranks of helmeted sheep in front of the gate, facing the meadow (and the camera)
  const row = Math.floor(k / 15), col = k % 15, x = -11.2 + col * 1.6 + (row % 2) * 0.8 + (hash3(k, 1, 5) - 0.5) * 0.3, z = WZ0 - 3.2 - row * 2.0 + (hash3(k, 2, 5) - 0.5) * 0.3;
  return { p: [x, height(x, z) + 1 + Math.abs(Math.sin(t * 6 + k)) * 0.04, z], yaw: Math.PI + (hash3(k, 3, 5) - 0.5) * 0.25, pitch: -0.05 };
}

export default class Film extends VoxelStage {
  private kid!: VoxelCharacter; private scratcher!: VoxelCharacter; private lookouts: VoxelCharacter[] = [];
  private baker!: VoxelCharacter; private mailman!: VoxelCharacter; private baby!: VoxelCharacter; private mom!: VoxelCharacter; private bram!: VoxelCharacter; private horner!: VoxelCharacter;
  private crowd!: VoxelCrowd; private crowdW!: Weapons; private wall!: VoxelCrowd; private wallW!: Weapons; private army!: VoxelCrowd; private armyW!: Weapons;
  private herd!: Herd; private parade!: Herd; private newMark!: THREE.Mesh; private bakerHammer!: THREE.Object3D; private bramBucket!: THREE.Object3D;
  private shotNow = 'A';

  override worldTime(t: number) { return shotAt(t).id === 'AC' ? t + AFTER_SKIP : storyTime(t, { ...S, FLIPS: { t0: S.Z2!.t0, t1: 0 } }, { ...EV, FLIP: S.Z2!.t0, UNFLIP: S.AC!.t0 }); }
  private ink = new InkPass();
  private fightK(t: number) { return t >= S.Z2!.t0 && t < S.AC!.t0 ? 1 : 0; }

  protected async build() {
    this.look = LK.front; this.defaultAperture = 0;
    const town = buildTown();
    this.addGrid(town, { light: { field: LightField.fromGrids([town], {}) } });
    // gate doors: open in the morning, shut at the horn, buckle on BOOM, the left leaf cracks ajar; Bram walks out through it
    for (const dir of [1, -1] as const) {
      const leaf = this.addPiece((wt) => {
        const shut = smooth(EV.HORN! + 0.2, EV.HORN! + 0.6, wt), boom = wt > EV.BOOM! ? Math.exp(-(wt - EV.BOOM!) * 6) * Math.sin((wt - EV.BOOM!) * 40) * 0.07 : 0;
        const ajar = dir > 0 ? smooth(EV.BOOM! + 0.05, EV.BOOM! + 0.25, wt) * 0.14 + smooth(EV.WALK! - 0.5, EV.WALK! + 0.3, wt) * 1.06 : 0;
        const a = lerp(1.45, 0, shut) + boom + ajar;
        return { p: [dir > 0 ? -3 : 4, G + 1, WZ0 + 1], q: qAxis([0, 1, 0], -dir * a), s: 1 };
      });
      const flip = new THREE.Group(); flip.scale.x = dir; leaf.group.add(flip); this.addGrid(buildDoor(dir), { constLight: [15, 0], parent: flip });
      const dmg = buildDamage(dir > 0 ? 4 : 3, dir > 0 ? 3 : 7, EV.BOOM!, EV.CRACKED!); flip.add(dmg.group); this.gateDamage.push(dmg);
    }
    // splinters flying into the courtyard
    for (let k = 0; k < 16; k++) { const L = 0.25 + hash3(k, 7, 1) * 0.4, ch = box(0.14, L, 0.12, 0, 0, 0, mat(k % 3 ? 0x8a6038 : 0x5a3a20)); const pc = this.addPiece((wt) => { const c = chunkPose(k, wt, EV.BOOM!, G + 1); return { p: c.p, q: qMul(qMul(qAxis([1, 0, 0], c.r[0]), qAxis([0, 1, 0], c.r[1])), qAxis([0, 0, 1], c.r[2])), s: 1 }; }, { visible: (wt) => wt >= EV.BOOM! }); pc.group.add(ch); }
    // training dummy
    const dummy = this.addPiece((wt) => { const H1 = EV.HIT1!, H2 = EV.HIT2!; const a = wt > H1 ? 0.42 * Math.exp(-(wt - H1) * 7) * Math.sin((wt - H1) * 26) : 0, b = wt > H2 ? 0.38 * Math.exp(-(wt - H2) * 7) * Math.sin((wt - H2) * 24) : 0; return { p: [DUMMY.x, G + 1, DUMMY.z], q: qMul(qAxis([1, 0, 1], -a), qAxis([1, 0, -1], b)), s: 1 }; });
    { const inner = new THREE.Group(); inner.position.set(-0.5, 0, -0.5); dummy.group.add(inner); this.addGrid(buildDummy(), { constLight: [15, 0], parent: inner }); }
    // siege towers (behind the crest until the army comes)
    for (const sp of SIEGE) { const pc = this.addPiece((wt) => { const roll = smooth(EV.RIDGE! - 0.3, EV.RIDGE! + 2.2, wt), z = sp.z - 18 * (1 - roll), a = toppleAngle(sp.x, wt, EV); return { p: [sp.x, height(sp.x, z) + 1 - a * 0.6, z], q: qMul(qAxis([0, 0, 1], (sp.x < 0 ? -1 : 1) * a), qAxis([1, 0, 0], Math.sin(wt * 3 + sp.x) * 0.008)), s: 1 }; }, { visible: (wt) => wt > EV.RIDGE! - 0.6 });
      const inner = new THREE.Group(); inner.position.set(-0.5, 0, -0.5); pc.group.add(inner); this.addGrid(buildSiege(), { constLight: [15, 0], parent: inner }); }
    // the lead ram, the flank soldier and his helmet
    { const R = buildRam(); const ram = this.addPiece((wt) => { const r = ramState(wt, EV); R.legs.forEach((g, i) => (g.rotation.x = r.run * Math.sin(r.phase + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.6 : 0)) * 0.9)); R.head.rotation.x = r.run ? -0.15 : 0; return { p: r.p, q: qMul(qAxis([0, 1, 0], r.yaw), qAxis([1, 0, 0], r.pitch)), s: 1.12 }; }); ram.group.add(R.root); ram.group.userData.duelHide = true; this.pathRam = ram.group; }
    this.flanker = new VoxelCharacter({ ...ARMY_SKINS[0]!, beret: undefined, hair: 0x101014 }, 21); this.flanker.hold(uprightSpear()); this.S.add(this.flanker.root);
    { const hm = this.addPiece((wt) => { const st = this.flankerPose(EV.CRASH! - 0.001), H0 = partPoses(st.pl, st.pose).head, head = poseApply(H0, [0, 8, 0]), hp = wt < EV.CRASH! ? (() => { const s2 = this.flankerPose(wt), Hh = partPoses(s2.pl, s2.pose).head; return poseApply(Hh, [0, 7.6, 0]); })() : helmetPose(wt, EV, head).p, spin = wt < EV.CRASH! ? 0 : helmetPose(wt, EV, head).spin; return { p: hp, q: qMul(qAxis([0, 1, 0], this.flankerPose(Math.min(wt, EV.CRASH!)).pl.yaw), qAxis([1, 0, 1], spin)), s: 1 }; }); hm.group.add(buildHelmet()); }
    // Bram's flock (detailed sheep; the first one is the hook's sheep that lifts its head on "never... come")
    FLOCK.forEach((f, k) => {
      const P = sheepParts(); const body = this.addPiece(() => ({ p: [f.x, G + 1, f.z], q: qAxis([0, 1, 0], f.yaw), s: 1 })); body.group.add(P.body);
      const head = this.addPiece((wt) => { const up = k === 0 ? smooth(EV.LIFT!, EV.LIFT! + 0.16, wt) * (1 - smooth(S.G!.t0 + 2, S.G!.t0 + 3, wt)) : smooth(EV.MOVE! - 0.3, EV.MOVE!, wt) * 0.8, chew = Math.sin(wt * 11 + k) * 0.05; const off = qAxis([0, 1, 0], f.yaw); return { p: poseApply({ p: [f.x, G + 1, f.z], q: off, s: 1 }, SHEEP_NECK), q: qMul(off, qAxis([1, 0, 0], lerp(1.05, -0.08, up) + chew * (1 - up * 0.7))), s: 1 }; });
      head.group.add(P.head);
    });
    // catapult: frame + throwing arm; the letter flies from the cup into a house wall
    { const fr = new THREE.Group(); fr.position.set(CATAPULT.x, G + 1, CATAPULT.z); const wd = mat(0x6a4a2a), dk = mat(0x4a3420); for (const z of [-0.9, 0.9]) { fr.add(box(2.6, 0.25, 0.25, 0, 0.12, z, dk), box(0.25, 1.9, 0.25, -0.3, 0.95, z, wd)); } fr.add(box(0.25, 0.25, 2.0, -0.3, 1.75, 0, wd), box(0.25, 0.25, 2.0, -1.05, 1.45, 0, dk)); this.S.add(fr);
      const arm = this.addPiece((wt) => { const k = easeOutBack(clamp((wt - EV.LAUNCH!) / 0.16), 1.2); return { p: [CATAPULT.x - 0.3, G + 2.65, CATAPULT.z], q: qAxis([0, 0, 1], lerp(-0.3, 1.95, wt < EV.LAUNCH! ? 0 : k)), s: 1 }; });
      arm.group.add(box(3.3, 0.2, 0.2, 1.05, 0, 0, wd), box(0.6, 0.18, 0.6, 2.5, 0.1, 0, dk), box(0.6, 0.3, 0.06, 2.5, 0.24, 0.28, dk), box(0.6, 0.3, 0.06, 2.5, 0.24, -0.28, dk));
      const lt = this.addPiece((wt) => this.letterPose(wt)); lt.group.add(letter()); }
    // dough on the bakery counter: squashes flat on the smash
    { const dough = this.addPiece(() => ({ p: [BAKER.x, G + 1.5, COUNTER.z + 0.5], q: [0, 0, 0, 1], s: 1 })); this.dough = box(0.7, 0.32, 0.5, 0, 0.16, 0, mat(0xf0e2c0)); dough.group.add(this.dough); }
    // the Warlord (leads the army over the crest, stands in front of it; the duel happens where he stands)
    this.warlord = new VoxelCharacter(WARLORD_SKIN, 31); this.wGear = buildWarlordGear(); this.warlord.hold(this.wGear.sword); this.S.add(this.warlord.root); this.warlord.u.uRim.value = 0.12;
    { const hp = this.addPiece((wt) => { const st = this.warlordNow(wt), H0 = partPoses(st.pl, st.pose).head; return { p: H0.p, q: H0.q, s: (st.pl.scale ?? 1) }; }, { visible: (wt) => this.warlordNow(wt).visible }); hp.group.add(this.wGear.helm); }
    { const cp = this.addPiece((wt) => { const st = this.warlordNow(wt), B0 = partPoses(st.pl, st.pose).body, sway = Math.sin(wt * 7) * 0.08 + (st.flying ? 0.9 : 0.12); return { p: poseApply(B0, [0, 11.6, -2.4]), q: qMul(B0.q, qAxis([1, 0, 0], sway)), s: (st.pl.scale ?? 1) }; }, { visible: (wt) => this.warlordNow(wt).visible }); cp.group.add(this.wGear.cape); }
    // the duel ram: Bram's ram again, powered up
    { const R = buildRam(), P = buildPowerUp(); this.pu = P; R.root.add(P.aura, P.spikes);
      const dr = this.addPiece((wt) => { const d = wt - 1000, r = duelRamState(d); R.legs.forEach((g, i) => (g.rotation.x = r.run * Math.sin(r.phase + (i % 2 ? Math.PI : 0)) * 0.9 + r.skid * (i < 2 ? -0.7 : 0.5)));
        const fl = 1 + Math.sin(d * 37) * 0.05 + Math.sin(d * 23) * 0.04; P.aura.visible = r.aura > 0.01; P.outer.scale.set(fl, fl * (1 + 0.06 * Math.sin(d * 41)), fl); P.inner.scale.setScalar(1 + Math.sin(d * 29) * 0.05);
        (P.outer.material as THREE.MeshBasicMaterial).opacity = 0.4 * r.aura; (P.inner.material as THREE.MeshBasicMaterial).opacity = 0.3 * r.aura; P.spikes.visible = r.spikes > 0.01; P.spikes.scale.set(1, Math.max(0.001, r.spikes), 1);
        return { p: r.p, q: qMul(qAxis([0, 1, 0], r.yaw), qAxis([1, 0, 0], r.pitch)), s: 1.12 }; }, { visible: (wt) => wt >= 1000 && wt < 1000 + 4.6 });
      dr.group.add(R.root);
      P.ghosts.forEach((g, k) => { const gp = this.addPiece((wt) => { const r = duelRamState(wt - 1000 - 0.035 * (k + 1)); return { p: r.p, q: qMul(qAxis([0, 1, 0], r.yaw), qAxis([1, 0, 0], r.pitch)), s: 1.12 }; }, { visible: (wt) => { const d = wt - 1000; return (d > DT.dash && d < DT.clash) || (d > DT.swing - 0.12 && d < DT.swing + 0.35) || (d > DT.d7 && d < DT.upper + 0.05); } }); gp.group.add(g); }); }
    for (let k = 0; k < 5; k++) { const P = sheepParts(); const bp = this.addPiece((wt) => { const b = bowledSheep(k, wt - 1000); return { p: b.p, q: qMul(qAxis([0, 1, 0], b.yaw), qAxis([0, 0, 1], b.roll)), s: 1 }; }, { visible: (wt) => wt >= 1000 && wt < 1000 + DT.d2 }); bp.group.add(P.body); P.head.position.set(...SHEEP_NECK); bp.group.add(P.head); }
    // characters
    this.kid = new VoxelCharacter(KID_SKIN, 3); this.kid.hold(sword()); this.S.add(this.kid.root); this.kid.u.uRim.value = 0.08;
    this.scratcher = new VoxelCharacter({ ...GUARD_SKIN, top: 0xc8302a, top2: 0x9a2018, tee: 0xf2c14e, beret: 0xb8c0c8, cheeks: 0xe0907a }, 5); this.scratcher.hold(dagger()); this.S.add(this.scratcher.root);
    LOOKOUTS.forEach((_, i) => { const c = new VoxelCharacter(i ? GUARD_SKIN : { ...GUARD_SKIN, top: 0xc8302a, top2: 0x9a2018 }, 7 + i); c.hold(uprightSpear()); this.S.add(c.root); this.lookouts.push(c); });
    this.baker = new VoxelCharacter(BAKER_SKIN, 11); this.bakerHammer = warHammer(); this.baker.hold(this.bakerHammer); this.S.add(this.baker.root); this.baker.u.uRim.value = 0.06;
    { const fh = this.addPiece((wt) => this.fallenHammer(wt), { visible: (wt) => wt > EV.DROP! && shotAt(wt).id === 'U' }); fh.group.add(warHammer()); }
    this.mailman = new VoxelCharacter(MAIL_SKIN, 12); this.S.add(this.mailman.root);
    this.baby = new VoxelCharacter(BABY_SKIN, 13); this.baby.hold(sword()); this.S.add(this.baby.root); this.baby.u.uRim.value = 0.1;
    this.mom = new VoxelCharacter(MOM_SKIN, 14); this.S.add(this.mom.root);
    this.bram = new VoxelCharacter(BRAM_SKIN, 15); this.bramBucket = bucket(); this.bram.hold(this.bramBucket); this.S.add(this.bram.root); this.bram.u.uRim.value = 0.06;
    this.horner = new VoxelCharacter(GUARD_SKIN, 16); this.horner.hold(horn()); this.S.add(this.horner.root);
    // chickens in helmets
    for (let k = 0; k < CHICKENS.n; k++) this.chicken(k);
    // crowds
    const drillM: Mem[] = Array.from({ length: CROWD.cols * CROWD.rows }, (_, i) => ({ at: (t: number) => crowdAt(i, t) }));
    this.crowd = new VoxelCrowd(drillM.map((m, i) => ({ at: m.at, skin: Math.floor(hash3(i, 7, 7) * CROWD_SKINS.length), sky: 1 })) as CrowdMember[], CROWD_SKINS); this.crowd.u.uRim.value = 0.06; this.S.add(this.crowd.group);
    const drillKinds = drillM.map((_, i) => { const s = Math.floor(hash3(i, 7, 7) * CROWD_SKINS.length); return s === 1 ? 2 : s === 4 ? 1 : 0; });
    this.crowdW = new Weapons(drillM, drillKinds, TOWN_W); this.S.add(this.crowdW.group);
    const wallM: Mem[] = Array.from({ length: WALLFOLK.n }, (_, i) => ({ at: (t: number) => wallAt(i, t) }));
    this.wall = new VoxelCrowd(wallM.map((m, i) => ({ at: m.at, skin: (i * 3) % CROWD_SKINS.length, sky: 1 })) as CrowdMember[], CROWD_SKINS); this.S.add(this.wall.group);
    this.wallW = new Weapons(wallM, wallM.map((_, i) => (i === KID_SLOT ? -1 : i % 4 === 1 ? 1 : 0)), TOWN_W, (i) => ({ t: EV.FREEZE! + 0.3 + hash3(i, 1, 9) * 0.12, y: WTOP + 1 })); this.S.add(this.wallW.group);
    const armyM: Mem[] = Array.from({ length: ARMY.cols * ARMY.rows }, (_, i) => ({ at: (t: number) => soldierAt(i, t) }));
    this.army = new VoxelCrowd(armyM.map((m, i) => ({ at: m.at, skin: i % ARMY_SKINS.length, sky: 1 })) as CrowdMember[], ARMY_SKINS); this.S.add(this.army.group);
    this.armyW = new Weapons(armyM, armyM.map((_, i) => (i % 4 === 1 ? 1 : 0)), ARMY_W); this.S.add(this.armyW.group);
    this.herd = new Herd(HERD_N, (i, wt) => { const st = herdAt(i, wt); if (this.shotNow === 'C1') { const h = RAM_HIT_POINT(); if (Math.hypot(st.p[0] - h[0], st.p[2] - h[2]) < 5.5) st.visible = false; } return st; }); this.S.add(this.herd.group);
    this.parade = new Herd(PARADE_SQ + 45, (i, wt) => paradeAt(i, wt, this.shotNow), { helmets: true, headDown: -0.1 }); this.S.add(this.parade.group);
    this.parade.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (m && (o as THREE.Mesh).isMesh && m.map) m.emissive = new THREE.Color(0.16, 0.15, 0.13); });
    // tally wall + newest mark
    this.S.add(this.tallyPlane());
    this.newMark = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.42, 0.02).translate(0, -0.21, 0), new THREE.MeshLambertMaterial({ color: 0x1e1814 })); this.newMark.position.set(HX, G + 2.62, TALLY.z + 0.004); this.S.add(this.newMark);
    this.particles();
    this.doodlesSetup();
  }
  private dough!: THREE.Mesh; private gateDamage: { update: (wt: number) => void }[] = []; private flanker!: VoxelCharacter; private warlord!: VoxelCharacter; private wGear!: ReturnType<typeof buildWarlordGear>; private pu!: ReturnType<typeof buildPowerUp>;
  private pathRam!: THREE.Object3D;
  private inDuel(t: number) { return t >= S.D1!.t0 && t < S.C3!.t0; }
  private warlordNow(wt: number) { const st = warlordState(wt, wt >= 1000 ? wt - 1000 : null, EV.RIDGE!); return { ...st, visible: st.visible && !(wt >= 1000 + DT.ping + 0.2) && !(wt < 1000 && wt > EV.CRASH! + 1.0 && this.shotNow !== 'C1' && this.shotNow !== 'C2' && this.shotNow.startsWith('C')) && this.shotNow !== 'AC' }; }
  private flankerPose(wt: number) { const f = flankerState(wt, EV); let p: Pose; if (!f.flying && wt < EV.CRASH!) { p = POSES.stand(wt); p.armR = [lerp(-0.3, -1.3, f.look), 0, 0.1]; p.armL = [lerp(-0.2, -1.0, f.look), -0.3, 0.2]; p.body = [0.15 * f.look, 0, 0]; p.legR = [-0.5 * f.look, 0, 0.05]; p.legL = [0.35 * f.look, 0, 0.05]; p.hip = -0.12 * f.look; p.head = [0, 0.4 * (1 - f.look), 0]; } else if (f.flying) { p = POSES.fall(f.dt * 3); p.tilt = [f.dt * 9, f.dt * 3]; } else { p = POSES.lie(0); } return { pl: { p: f.p, yaw: f.yaw }, pose: p, face: (wt > EV.CRASH! - 2.1 ? 'surprise' : 'open') as 'surprise' | 'open' }; }

  // ---------------------------------------------------------------- props over time
  private letterPose(wt: number): { p: V3; q: [number, number, number, number]; s: number } {
    const rel = EV.LAUNCH! + 0.11, cup = (a: number): V3 => [CATAPULT.x - 0.3 + Math.cos(a) * 2.5, G + 2.65 + Math.sin(a) * 2.5 + 0.3, CATAPULT.z];
    if (wt < rel) { const k = easeOutBack(clamp((wt - EV.LAUNCH!) / 0.16), 1.2), a = lerp(-0.3, 1.95, wt < EV.LAUNCH! ? 0 : k); return { p: cup(a), q: qAxis([1, 0, 0], -Math.PI / 2), s: 1 }; }
    const p0 = cup(1.95 * 0.86), p1: V3 = [LETTER_AT.x, LETTER_AT.y, LETTER_AT.z], T = EV.LETTER_HIT! - rel, u = clamp((wt - rel) / T);
    if (u < 1) { const apex = 7; return { p: [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) + apex * 4 * u * (1 - u), lerp(p0[2], p1[2], u)], q: qMul(qAxis([0, 1, 0], Math.PI / 2), qAxis([0, 0, 1], (wt - rel) * 26)), s: 1 }; }
    const w = Math.exp(-(wt - EV.LETTER_HIT!) * 9) * Math.sin((wt - EV.LETTER_HIT!) * 50) * 0.25;
    return { p: [p1[0] + 0.02, p1[1], p1[2]], q: qMul(qAxis([0, 1, 0], Math.PI / 2), qAxis([1, 0, 0], w)), s: 1 };
  }
  private fallenHammer(wt: number) {
    const st = this.bakerState(EV.DROP!), A = partPoses(st.pl, st.pose).armR, p0 = poseApply(A, [0, -11, 0]), dt = wt - EV.DROP!, fallT = 0.3, u = clamp(dt / fallT);
    const foot: V3 = [BAKER.x - 0.12, G + 1.12, BAKER.z - 0.3], p: V3 = [lerp(p0[0], foot[0], u), lerp(p0[1], foot[1], u * u), lerp(p0[2], foot[2], u)];
    return { p, q: qMul(qAxis([0, 1, 0], Math.PI), qAxis([1, 0, 0], lerp(0, 1.45, u))), s: 1 };
  }
  private chicken(k: number) {
    const P = chickenParts(), at = (wt: number) => {
      const march = clamp(wt - (S.J!.t0 - 0.6), 0, 2.4) * 0.9, x0 = CHICKENS.x0 - k * CHICKENS.dx - march, z0 = CHICKENS.z, panic = wt > EV.HELMETS! + 0.08 ? Math.min(1.1, wt - EV.HELMETS! - 0.08) : 0;
      const dir = hash3(k, 4, 4) * 6.28, x = x0 + Math.cos(dir) * panic * 3, z = z0 + Math.sin(dir) * panic * 3 * 0.6;
      return { x, z, yaw: panic > 0 ? Math.atan2(Math.cos(dir), Math.sin(dir) * 0.6) : -Math.PI / 2, step: march * 4 + panic * 9 + k, panic };
    };
    const body = this.addPiece((wt) => { const s = at(wt); return { p: [s.x, G + 1 + Math.abs(Math.sin(s.step * 3)) * 0.06, s.z], q: qAxis([0, 1, 0], s.yaw), s: 1 }; });
    body.group.add(P.body, P.head);
    this.addPiece((wt) => { const s = at(wt); P.legL.rotation.x = Math.sin(s.step * 6) * 0.6; P.legR.rotation.x = -Math.sin(s.step * 6) * 0.6; P.head.position.z = 0.22 + Math.max(0, Math.sin(s.step * 6)) * 0.06; return { p: [0, -999, 0], q: [0, 0, 0, 1], s: 1 }; });
    const hel = this.addPiece((wt) => {
      const s = at(wt), off = qAxis([0, 1, 0], s.yaw), headW = poseApply({ p: [s.x, G + 1, s.z], q: off, s: 1 }, [0, 0.89, 0.22]);
      if (wt < EV.HELMETS!) return { p: headW, q: off, s: 1 };
      const dt = wt - EV.HELMETS!, h0 = poseApply({ p: [at(EV.HELMETS!).x, G + 1, at(EV.HELMETS!).z], q: qAxis([0, 1, 0], -Math.PI / 2), s: 1 }, [0, 0.89, 0.22]), vy = 4.5 + hash3(k, 1, 1) * 2, T = (vy + Math.sqrt(vy * vy + 2 * 20 * (h0[1] - G - 1.06))) / 20, u = Math.min(dt, T);
      return { p: [h0[0] + (hash3(k, 2, 2) - 0.5) * 2 * u, Math.max(G + 1.06, h0[1] + vy * u - 10 * u * u), h0[2] + (hash3(k, 3, 3) - 0.5) * 2 * u] as V3, q: qMul(off, qAxis([1, 0, 0], u * 12 * (dt < T ? 1 : 0) + (dt >= T ? Math.PI : 0))), s: 1 };
    });
    hel.group.add(P.helmet);
  }
  private tallyPlane() {
    const wB = TALLY.x1 - TALLY.x0, hB = TALLY.y1 - TALLY.y0, px = 32, cv = document.createElement('canvas'); cv.width = wB * px; cv.height = Math.round(hB * px);
    const c = cv.getContext('2d')!, T = 2, gw = 13 * T, rh = 9 * T, sx = (HX - TALLY.x0) * px, sy = cv.height - (G + 2.62 - TALLY.y0) * px;
    for (let y = 2 * T, row = 0; y + 7 * T < cv.height; y += rh, row++) for (let x = T * 2, col = 0; x + gw < cv.width; x += gw, col++) {
      if (y > sy - 4 * T && x > sx - gw * 0.4) continue;
      const j = (a: number, b: number) => (hash3(row, col, a) - 0.5) * b, age = y / cv.height;
      c.fillStyle = `rgba(${28 + age * 10},${24 + age * 8},${22 + age * 6},${0.78 + hash3(row, col, 9) * 0.18})`;
      for (let k = 0; k < 4; k++) c.fillRect(Math.round(x + k * 3 * T + j(k, 2)), Math.round(y + j(k + 5, 3)), T, Math.round(6 * T + j(k + 9, 3)));
      c.save(); c.translate(x - T, y + 5 * T); c.rotate(-0.42 + j(20, 0.12)); c.fillRect(0, 0, 12.5 * T, T); c.restore();
    }
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wB, hB), new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.35 })); m.position.set((TALLY.x0 + TALLY.x1) / 2, (TALLY.y0 + TALLY.y1) / 2, TALLY.z); m.receiveShadow = true; return m;
  }
  private particles() {
    const fx = this.fx, E = EV;
    for (const [t, dir] of [[E.HIT1!, [0.4, 0.5, -0.6]], [E.HIT2!, [-0.7, 0.4, -0.3]]] as const) { fx.burst([DUMMY.x, G + 3.0, DUMMY.z], t, 140, PK.BIT, { speed: 7, dir: dir as any, spread: 0.6, life: 0.9, size: 0.09, col: [0.95, 0.78, 0.3], gain: 1.2 }); fx.burst([DUMMY.x, G + 3.0, DUMMY.z], t, 40, PK.SPARK, { speed: 9, dir: dir as any, spread: 0.5, life: 0.25, size: 0.07, col: [1, 0.9, 0.6], gain: 5 }); }
    for (let k = 0; k < 7; k++) fx.burst([HX, G + 2.6 - k * 0.06, TALLY.z + 0.05], E.SCRATCH! + k * 0.035, 14, PK.SPARK, { speed: 3.5, dir: [0.3, 0.2, 1], spread: 0.7, life: 0.3, size: 0.05, col: [1, 0.8, 0.45], gain: 6 });
    fx.burst([BAKER.x, G + 1.75, COUNTER.z + 0.3], E.SMASH!, 110, PK.PUFF, { speed: 2.6, dir: [0, 0.5, -0.5], spread: 0.9, life: 0.9, size: 0.2, col: [1, 0.98, 0.94], gain: 1.1 });
    fx.burst([LETTER_AT.x + 0.1, LETTER_AT.y, LETTER_AT.z], E.LETTER_HIT!, 60, PK.PUFF, { speed: 2.5, dir: [1, 0.3, 0], spread: 0.7, life: 0.6, size: 0.16, col: [0.9, 0.85, 0.75], gain: 0.9 });
    for (let k = 0; k < 10; k++) fx.burst([BRAM.x + 0.1, G + 1.9 - k * 0.05, BRAM.z + 0.55], E.POUR! + k * 0.06, 12, PK.BIT, { speed: 0.6, dir: [0, -1, 0.3], spread: 0.3, life: 0.7, size: 0.07, col: [0.95, 0.8, 0.35], gain: 1.2 });
    fx.burst([0, G + 4, WZ0 - 0.5], E.BOOM!, 260, PK.PUFF, { speed: 5, dir: [0, 0.3, 1], spread: 0.8, life: 1.2, size: 0.45, col: [0.85, 0.78, 0.65], gain: 0.9 });
    fx.burst([0, G + 4, WZ0 + 1.2], E.BOOM!, 120, PK.BIT, { speed: 8, dir: [0, 0.4, 1], spread: 0.6, life: 0.9, size: 0.09, col: [0.5, 0.36, 0.22], gain: 1.1 });
    for (let k = 0; k < 6; k++) fx.burst([0, G + 2.0, -100.6], E.SHAKE! + k * 0.05, 10, PK.BIT, { speed: 1.4, dir: [0, 1, 0], spread: 0.4, life: 0.5, size: 0.06, col: [0.95, 0.8, 0.35], gain: 1.3 });
    // stampede dust along both waves + the crash
    for (let k = 0; k < 26; k++) for (const sd of [-1, 1]) { const u = k / 25, t = E.MOVE! + 0.8 + u * (E.CRASH! - E.MOVE! - 0.8), x = sd * lerp(140, 50, u); fx.burst([x, height(x, -160) + 1, -150 - (k % 4) * 8], t, 40, PK.PUFF, { speed: 2.2, dir: [0, 0.5, 0], spread: 0.9, life: 1.8, size: 1.1, col: [0.86, 0.8, 0.66], gain: 0.75 }); }
    for (const sd of [-1, 1]) { fx.burst([sd * 46, height(sd * 46, -169) + 2, -169], E.CRASH! + 0.16, 700, PK.PUFF, { speed: 9, dir: [0, 0.6, 0], spread: 0.9, life: 2.2, size: 1.3, col: [0.9, 0.86, 0.76], gain: 0.85 }); fx.burst([sd * 47, height(sd * 47, -167) + 2, -167], E.CRASH! + 0.02, 300, PK.BIT, { speed: 14, dir: [0, 0.8, 0], spread: 0.7, life: 1.6, size: 0.12, col: [0.96, 0.95, 0.92], gain: 1.2 }); }
    fx.field(PK.DUST, 1400, [80, 34, 80], [1, 0.9, 0.7], 1.4, 0.05);
    for (let k = 0; k < 14; k++) fx.burst([DC[0] - 3.0, height(DC[0], DC[2]) + 1.2, DC[2]], 1000 + DT.d4 + 0.1 + k * 0.04, 24, PK.SPARK, { speed: 4.5, dir: [0, 1, 0], spread: 0.55, life: 0.55, size: 0.08, col: [1, 0.85, 0.35], gain: 6 });
    fx.burst([WARLORD[0], height(WARLORD[0], WARLORD[2]) + 1.2, WARLORD[2]], 1000 + DT.slam, 260, PK.PUFF, { speed: 6, dir: [0, 0.25, 0], spread: 1, life: 0.9, size: 0.5, col: [0.95, 0.75, 0.55], gain: 0.9 });
    fx.burst([DC[0] + 1, height(DC[0], DC[2]) + 2.2, DC[2]], 1000 + DT.clash, 160, PK.SPARK, { speed: 11, dir: [0, 0.3, 0], spread: 1, life: 0.4, size: 0.09, col: [1, 0.9, 0.6], gain: 7 });
    fx.burst([DC[0] + 1.6, height(DC[0], DC[2]) + 2.0, DC[2]], 1000 + DT.upper, 200, PK.SPARK, { speed: 12, dir: [0.3, 1, 0], spread: 0.7, life: 0.5, size: 0.1, col: [1, 0.85, 0.4], gain: 7 });
  }

  // ---------------------------------------------------------------- 2D layer
  private kidState(t: number) {
    const sh = shotAt(t).id, wallX = WALLFOLK.x0 + KID_SLOT * WALLFOLK.dx;
    if (sh === 'O') { const b = Math.abs(Math.sin(t * 12)), q = POSES.stand(t); q.armR = [-1.45, 0.2, 0.1]; q.armL = [-0.3, 0, 0.6]; q.body = [-0.1 + b * 0.25, 0, 0]; q.head = [-0.3 + b * 0.25, 0, 0]; return { pl: { p: [CROWD.x0 + 4.5 * CROWD.dx, G + 1 + b * 0.05, CROWD.z0 - 0.9] as V3, yaw: Math.PI }, pose: q, face: 'smile' as const, sword: true, lift: 0 }; }
    if (t >= S.P!.t0 && t < S.U!.t0) { // on the wall: laughing, ready, frozen
      const w = wallAt(KID_SLOT, t), face = t >= EV.FREEZE! ? 'surprise' : t < S.P!.t0 ? 'smile' : 'open';
      if (t >= S.Q!.t0 && t < EV.FREEZE!) w.pose.armR = [-1.4, 0.05, 0.1];
      if (t >= EV.FREEZE!) { w.pose.armR = [lerp(-1.4, -0.15, smooth(EV.FREEZE! + 0.3, EV.FREEZE! + 0.45, t)), 0, 0.1]; }
      return { pl: { p: [wallX, WTOP + 1, WALLFOLK.z] as V3, yaw: Math.PI }, pose: w.pose, face: face as any, sword: t < EV.FREEZE! + 0.32, lift: 0 };
    }
    if (sh === 'AD') { const { p } = drillPose(7, t); p.armR = [lerp(-0.75, -1.6, thrust(t)), 0.05, 0.08]; return { pl: { p: [CROWD.x0 + 4.5 * CROWD.dx, G + 1, CROWD.z0 - 0.4] as V3, yaw: Math.PI }, pose: p, face: 'smile' as const, sword: true, lift: 0 }; }
    if (sh === 'AE') { const p = POSES.cheer(t, 0.5); p.armR = [-2.9, 0, 0.2]; return { pl: { p: [-2.75, WTOP + 1, WZ0 + 1.5] as V3, yaw: Math.PI - 0.15 }, pose: p, face: 'smile' as const, sword: true, lift: 0 }; }
    const k = kidPose(t); return { pl: { p: [KID.x, G + 1 + k.lift, KID.z] as V3, yaw: KYAW }, pose: k.pose, face: k.face, sword: true, lift: k.lift };
  }
  private bladePts(t: number): [V3, V3] { const s = this.kidState(t), A = partPoses(s.pl, s.pose).armR; return [poseApply(A, [0, -11 - 0.25 * 16, 0]), poseApply(A, [0, -11 - 1.68 * 16, 0])]; }
  private bakerState(t: number) {
    const p = POSES.stand(t), sm = EV.SMASH!, up = smooth(sm - 0.42, sm - 0.12, t), down = smooth(sm - 0.1, sm, t), rec = smooth(sm + 0.05, sm + 0.5, t);
    const knead = Math.sin(t * 9) * 0.15 * (1 - up);
    p.armR = [lerp(lerp(-0.75 + knead, -3.05, up), -0.55, down) + rec * 0.1, 0, 0.12]; p.armL = [lerp(-0.75 - knead, -0.5, up), 0, 0.2]; p.body = [lerp(0.15, -0.15, up) + down * 0.35, 0, 0]; p.head = [lerp(0.25, -0.2, up) + down * 0.3, 0, 0];
    let face: 'open' | 'surprise' | 'smile' = Math.abs(t - sm) < 0.25 ? 'surprise' : 'smile', lift = 0;
    if (t >= S.U!.t0 - 0.5) { // U: holds it up proudly, drops it on his own foot, hops
      const dr = EV.DROP!, hop = t > dr + 0.3 ? Math.abs(Math.sin((t - dr - 0.3) * 11)) * Math.exp(-(t - dr - 0.3) * 1.5) : 0;
      p.armR = t < dr ? [-2.7, 0.1, 0.2] : [lerp(-2.7, -0.2, smooth(dr, dr + 0.1, t)), 0, 0.3]; p.armL = [-0.3, 0, 0.3]; p.body = [0, 0, 0]; p.head = [t > dr + 0.3 ? 0.35 : -0.2, 0, 0];
      p.legL = [-1.2 * (t > dr + 0.3 ? 1 : 0), 0, 0.2]; lift = hop * 0.35; face = t > dr + 0.25 ? 'surprise' : 'smile';
    }
    return { pl: { p: [BAKER.x, G + 1 + lift, BAKER.z] as V3, yaw: Math.PI }, pose: p, face };
  }
  private bramState(t: number) {
    const sh = shotAt(t).id;
    const inX = t >= S.X!.t0 - 0.21 && t < S.X!.t1;
    if (t < S.X!.t0 - 0.21) { // feeding: pours the bucket for the flock, facing the town
      const p = POSES.stand(t), pour = smooth(EV.POUR! - 0.25, EV.POUR! + 0.15, t) * (1 - smooth(S.N!.t0 - 0.35, S.N!.t0 - 0.05, t)); p.armR = [lerp(-0.35, -1.45, pour), 0, lerp(0.1, 0.35, pour)]; p.armL = [-0.2, 0, 0.1]; p.body = [0.12 + 0.12 * pour, 0, 0]; p.head = [0.35, 0, 0];
      return { pl: { p: [BRAM.x, G + 1, BRAM.z] as V3, yaw: 0.35 }, pose: p, face: 'smile' as const };
    }
    if (inX) { const u = clamp((t - S.X!.t0 + 0.21) / (S.X!.t1 - S.X!.t0 + 0.21)), z = lerp(-56.0, -63.6, u), p = POSES.walk(u * 5.2, 0.7); p.armR = [-0.35 + Math.sin(u * 5.2 * Math.PI * 2) * 0.1, 0, 0.1]; p.body = [0.18, 0, 0]; return { pl: { p: [-0.15, G + 1, z] as V3, yaw: Math.PI }, pose: p, face: 'open' as const }; }
    if (sh === 'AE') { const p = POSES.stand(t); p.armR = [-0.4, 0, 0.1]; p.head = [-0.1, 0, 0]; return { pl: { p: [2.95, WTOP + 1, WZ0 + 1.5] as V3, yaw: Math.PI + 0.2 }, pose: p, face: 'smile' as const }; }
    const p = POSES.stand(t), shake = t > EV.SHAKE! - 0.05 && t < EV.SHAKE! + 0.35 ? Math.sin((t - EV.SHAKE!) * 60) * 0.25 * Math.exp(-(t - EV.SHAKE!) * 5) : 0;
    p.armR = [-1.05 + shake, 0, 0.12 + shake * 0.4]; p.head = [0.1, 0, 0];
    return { pl: { p: [0, G + 1, -100] as V3, yaw: Math.PI }, pose: p, face: 'open' as const };
  }
  private doodlesSetup() {
    const D = this.doodles, E = EV, push = (t0: number, t1: number, draw: (c: CanvasRenderingContext2D, t: number, P: (a: any, t: number) => [number, number, number] | null, k: number) => void, tail = 0) => (D.items as any[]).push({ t0, t1, tail, draw });
    for (const [a, b] of [[-0.12, E.HIT1! + 0.05], [E.HIT2! - 0.09, E.HIT2! + 0.06]] as const) push(a, b, (c, t, P) => {
      const N = 9, hilt: [number, number][] = [], tip: [number, number][] = [];
      for (let i = 0; i < N; i++) { const tt = Math.max(a, t - 0.07 * (i / (N - 1))); const [h, p] = this.bladePts(tt); const ph = P(h, t), pp = P(p, t); if (!ph || !pp) return; hilt.push([ph[0], ph[1]]); tip.push([pp[0], pp[1]]); }
      const fade = 1 - smooth(b - 0.05, b, t);
      for (let i = 0; i < N - 1; i++) { c.globalAlpha = fade * Math.pow(1 - i / (N - 1), 1.6) * 0.62; c.fillStyle = i < 2 ? '#ffffff' : '#fff3c8'; c.beginPath(); c.moveTo(...tip[i]!); c.lineTo(...tip[i + 1]!); c.lineTo(...hilt[i + 1]!); c.lineTo(...hilt[i]!); c.closePath(); c.fill(); }
      c.globalAlpha = fade * 0.9; c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); tip.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke();
    });
    for (const t0 of [E.HIT1!, E.HIT2!]) D.halftoneRing([DUMMY.x, G + 3, DUMMY.z], t0, 0.28, 260, { color: '#fff4d0' });
    // WAR
    D.impact(E.WAR!, 0.1, [0.5, 0.52]); D.halftoneRing([0, G + 2.5, CROWD.z0 + 6], E.WAR! + 0.06, 0.45, 900, { color: '#ffe8a0' }); D.speedLines(E.WAR! + 0.08, S.D!.t0, [0.5, 0.5], { n: 80, inner: 0.42 });
    D.speedLines(E.CLIMB! + 0.05, E.COUNT_LAND! - 0.1, [0.5, 0.02], { n: 70, inner: 0.5, alpha: 0.8 });
    push(E.CLIMB! + 0.05, S.E!.t0, (c, t, _P, k) => {
      const u = easeOutCubic(clamp((t - E.CLIMB! - 0.05) / (E.COUNT_LAND! - E.CLIMB! - 0.05))), n = Math.max(1, Math.round(109573 * u * u)), land = t - E.COUNT_LAND!, pop = land > 0 ? 1 + 0.35 * Math.exp(-land * 10) * Math.cos(land * 34) : 1;
      const s = (W / 1080) * 104 * pop; c.save(); c.translate(W / 2, H * 0.205); c.globalAlpha = k; c.font = `900 ${s * 0.42}px "Arial Black", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = s * 0.11; c.strokeStyle = '#140c0c'; c.strokeText('DAY', 0, -s * 0.62); c.fillStyle = '#ffffff'; c.fillText('DAY', 0, -s * 0.62);
      c.font = `900 ${s}px "Arial Black", Impact, sans-serif`; c.lineWidth = s * 0.16; c.strokeText(n.toLocaleString('en-US'), 0, 0); c.fillStyle = '#ffd23f'; c.shadowColor = '#ffb020'; c.shadowBlur = 16; c.fillText(n.toLocaleString('en-US'), 0, 0); c.restore();
    });
    // gags: hammer smash ring, letter thwack, baby sparkles, horn rings, Bram circled from up high
    D.halftoneRing([BAKER.x, G + 1.7, COUNTER.z + 0.5], E.SMASH!, 0.32, 420, { color: '#fff8e8' });
    D.halftoneRing([LETTER_AT.x, LETTER_AT.y, LETTER_AT.z], E.LETTER_HIT!, 0.3, 300, { color: '#fff4d0' });
    D.sparkle([CRADLE.x - 0.6, G + 3.0, CRADLE.z], 30, E.BABY_SWING! + 0.05, S.J!.t0, { color: '#fff6c0' }); D.sparkle([CRADLE.x, G + 2.6, CRADLE.z - 0.3], 22, E.BABY_SWING! + 0.15, S.J!.t0, { color: '#ffffff' });
    D.circle([BRAM.x, G + 1.9, BRAM.z], 95, S.L!.t0 + 0.12, S.M!.t0 - 0.3, { color: '#ffd23f', width: 8, boil: 3 }, true);
    const bell = (): V3 => { const s = this.hornerState(E.HORN!), A = partPoses(s.pl, s.pose).armR; return poseApply(A, [0, -11, -1 + 1.16 * 16]); };
    for (let k = 0; k < 4; k++) D.halftoneRing(bell(), E.HORN! + k * 0.16, 0.6, 360, { color: '#ffffff' });
    // BOOM + crack lines on the doors
    D.impact(E.BOOM!, 0.1, [0.5, 0.45], { paper: '#fff0e0' }); D.halftoneRing([0, G + 4.5, WZ0 + 1.2], E.BOOM! + 0.04, 0.45, 800, { color: '#ffe0b0' });
    // the shake + once: a little sparkle on the bucket
    D.sparkle([0.25, G + 2.0, -100.65], 34, E.ONCE! + 0.05, E.ONCE! + 0.5, { color: '#fff6c0' });
    // stampede + crash
    // ---- THE FIGHT: cinemascope bars slam in, impact frames, manga lettering, speed lines everywhere
    const F0 = S.Z2!.t0, F1 = S.AC!.t0;
    push(F0, F1, (c, t) => { const k = easeOutBack(clamp((t - F0) / 0.12), 2.2), h = H * 0.085 * k; c.globalAlpha = 1; c.fillStyle = '#050307'; c.fillRect(0, 0, W, h); c.fillRect(0, H - h, W, h); });
    D.impact(F0, 0.1, [0.5, 0.5], { paper: '#fff2d8' }); D.impact(S.C1!.t0, 0.12, [0.5, 0.46], { paper: '#ffe9c8' });
    D.speedLines(F0 + 0.08, S.C1!.t0, [0.5, 0.5], { n: 70, inner: 0.42, alpha: 0.75 });
    D.speedLines(S.C1!.t0, S.C2!.t0, [0.5, 0.46], { n: 110, inner: 0.3, alpha: 0.9 });
    D.speedLines(S.C2!.t0, F1, [0.5, 0.5], { n: 90, inner: 0.38, alpha: 0.85 });
    D.halftoneRing(RAM_HIT_POINT(), S.C1!.t0 + 0.02, 0.9, 1100, { color: '#ffffff' });
    D.sparkle({ screen: [0.42, 0.47] } as any, 70, S.AA2!.t0 + 0.02, S.AA3!.t0, { color: '#fff2a0' }); D.sparkle({ screen: [0.6, 0.47] } as any, 60, S.AA2!.t0 + 0.04, S.AA3!.t0, { color: '#fff2a0' });
    push(F0, F1, (c, t) => {
      const sp = this.screenOfDir(this.sky.u.uSunDir.value); if (!sp) return;
      const x = sp[0] * W, y = (1 - sp[1]) * H, on = Math.max(0, 1 - Math.max(Math.abs(sp[0] - 0.5) * 1.6, Math.abs(sp[1] - 0.5) * 1.2)); if (on <= 0) return;
      c.save(); c.globalCompositeOperation = 'lighter'; const fl = 0.85 + 0.15 * Math.sin(t * 23);
      const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(60,140,255,0)'); g.addColorStop(Math.max(0.01, Math.min(0.99, x / W)), `rgba(150,200,255,${0.55 * on * fl})`); g.addColorStop(1, 'rgba(60,140,255,0)');
      c.fillStyle = g; c.fillRect(0, y - 3, W, 6); c.globalAlpha = 0.35 * on; c.fillRect(0, y - 12, W, 24);
      const rg = c.createRadialGradient(x, y, 0, x, y, 220); rg.addColorStop(0, `rgba(255,230,180,${0.5 * on})`); rg.addColorStop(1, 'rgba(255,140,60,0)'); c.globalAlpha = 1; c.fillStyle = rg; c.fillRect(x - 220, y - 220, 440, 440);
      const cx = W / 2, cy = H / 2; for (const [k, r, col] of [[-0.4, 60, '120,180,255'], [-0.85, 34, '255,170,90'], [-1.3, 90, '90,140,255'], [0.45, 24, '255,220,150']] as const) {
        const gx = cx + (x - cx) * k, gy = cy + (y - cy) * k, gg = c.createRadialGradient(gx, gy, r * 0.6, gx, gy, r); gg.addColorStop(0, `rgba(${col},0)`); gg.addColorStop(0.85, `rgba(${col},${0.18 * on})`); gg.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gg; c.beginPath(); c.arc(gx, gy, r, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    });
    const kw = (txt: string, at: [number, number], t0: number, t1: number, size: number, rot: number, color: string) => D.word(txt, { screen: at }, t0, t1, { size: (W / 1080) * size, rot, color, glow: 26 });
    // ---- FULL ANIME DUEL
    const d0 = S.D1!.t0, at = (x: number) => d0 + x;
    const blade = (d: number): [V3, V3] => { const st = this.warlordNow(1000 + d), A = partPoses(st.pl, st.pose).armR; return [poseApply(A, [0, -11 - 0.3 * 16, -1]), poseApply(A, [0, -11 - 3.1 * 16, -1])]; };
    for (const [a0, a1, col] of [[DT.slam - 0.1, DT.slam + 0.05, '#ff6a4a'], [DT.swing - 0.14, DT.swing + 0.1, '#ffffff']] as const) push(at(a0), at(a1), (c, t, P) => {
      const N = 10, H1: [number, number][] = [], T1: [number, number][] = [];
      for (let i = 0; i < N; i++) { const dd = Math.max(a0, t - d0 - 0.09 * (i / (N - 1))); const [h, p] = blade(dd); const ph = P(h, t), pp = P(p, t); if (!ph || !pp) return; H1.push([ph[0], ph[1]]); T1.push([pp[0], pp[1]]); }
      const fade = 1 - smooth(a1 - 0.04, a1, t - d0);
      for (let i = 0; i < N - 1; i++) { c.globalAlpha = fade * Math.pow(1 - i / (N - 1), 1.4) * 0.75; c.fillStyle = i < 2 ? '#ffffff' : col; c.beginPath(); c.moveTo(...T1[i]!); c.lineTo(...T1[i + 1]!); c.lineTo(...H1[i + 1]!); c.lineTo(...H1[i]!); c.closePath(); c.fill(); }
    });
    const wl = (): V3 => [WARLORD[0], height(WARLORD[0], WARLORD[2]) + 1.2, WARLORD[2]];
    D.halftoneRing(wl(), at(DT.slam), 0.5, 900, { color: '#fff1d0' }); D.halftoneRing([DC[0] + 1, height(DC[0], DC[2]) + 2.2, DC[2]], at(DT.clash), 0.6, 1100, { color: '#ffffff' }); D.halftoneRing([DC[0] + 1, height(DC[0], DC[2]) + 2.2, DC[2]], at(DT.sep), 0.5, 900, { color: '#ffe6a0' });
    D.speedLines(at(DT.d2), at(DT.d3a), [0.62, 0.5], { n: 80, inner: 0.35, alpha: 0.85 }); D.speedLines(at(DT.d4), at(DT.d5), [0.5, 0.52], { n: 120, inner: 0.25, alpha: 0.9 });
    D.speedLines(at(DT.dash), at(DT.d6), [0.5, 0.5], { n: 110, inner: 0.3, alpha: 0.9 }); D.speedLines(at(DT.d7), at(DUEL_END), [0.5, 0.3], { n: 110, inner: 0.25, alpha: 0.9 });
    D.sparkle({ screen: [0.42, 0.5] } as any, 120, at(DT.d3a + 0.08), at(DT.d3b), { color: '#ff4030' }); D.sparkle({ screen: [0.6, 0.5] } as any, 110, at(DT.d3a + 0.12), at(DT.d3b), { color: '#ff4030' });
    D.sparkle({ screen: [0.4, 0.5] } as any, 120, at(DT.d3b + 0.06), at(DT.d4), { color: '#fff2a0' }); D.sparkle({ screen: [0.58, 0.5] } as any, 110, at(DT.d3b + 0.1), at(DT.d4), { color: '#fff2a0' });
    kw('KRAKOOM', [0.5, 0.26], at(DT.slam + 0.02), at(DT.d2 - 0.02), 118, -0.1, '#ff5a2a');
    kw('CLANG!!', [0.5, 0.25], at(DT.clash + 0.02), at(DT.sep), 140, 0.08, '#ffffff');
    kw('BAAAAA!!!', [0.5, 0.25], at(DT.upper + 0.02), at(DT.ping - 0.05), 112, -0.12, '#ffd23f');
    D.sparkle({ screen: [0.5, 0.12] } as any, 90, at(DT.ping), at(DUEL_END), { color: '#ffffff' });
    kw('BAAA!!', [0.66, 0.74], S.C1!.t0 + 0.06, S.C2!.t0 - 0.32, 170, -0.18, '#ffffff');
    kw('DOOOM', [0.62, 0.33], S.C2!.t0 + 0.04, S.D1!.t0 - 0.42, 190, 0.12, '#ff4a2a');
    // captions: one word at a time, bold white with a thick dark outline at ~62% of the height; keywords gold
    const words = TL.words;
    // caption windows: every word on screen >= 0.1 s, never two at once, and switches snapped half-way between frames
    // (so a frame's shutter samples never catch two words: no ghosted double captions)
    const snap = (x: number) => (Math.round(x * 30 - 0.5) + 0.5) / 30, CW: [number, number][] = []; let prevEnd = 0;
    words.forEach((wd, i) => { const a = snap(Math.max(wd.t - 0.02, prevEnd)), nxt = i + 1 < words.length ? words[i + 1]!.t - 0.02 : END, b = snap(Math.max(a + 0.1, Math.min(nxt, wd.e + 0.5))); CW.push([a, i + 1 < words.length ? b : END]); prevEnd = b; });
    words.forEach((wd, i) => {
      const [t0, t1] = CW[i]!; const txt = wd.w.endsWith('!') ? wd.w.replace(/[.,:;?]/g, '') : wd.w.replace(/[.,!:;?]/g, '');
      const key = KEY.has(wd.w.replace(/[.,:;?]/g, '')) || KEY.has(txt);
      push(t0, t1, (c, t) => {
        const age = t - t0, pop = 1 + 0.28 * Math.exp(-age * 22), base = (W / 1080) * (key ? 132 : 108), s = base * pop * (txt.length > 8 ? 0.86 : 1), shake = ['WAR', 'BOOM!'].includes(txt) ? Math.exp(-age * 6) * 9 : 0;
        c.save(); c.translate(W / 2 + (hash3(Math.floor(t * 30), 1, 1) - 0.5) * shake, H * 0.62 + (hash3(Math.floor(t * 30), 2, 1) - 0.5) * shake);
        c.font = `900 ${s}px "Arial Black", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.lineWidth = s * 0.2; c.strokeStyle = '#120a08'; c.strokeText(txt, 0, 0); c.fillStyle = key ? '#ffd23f' : '#ffffff'; c.fillText(txt, 0, 0); c.restore();
      });
    });
  }
  /** impact-frame post: inverted for a few frames, then flash + punch-in decaying */
  private hit(t: number, t0: number, dur: number): PostOverrides { const d = t - t0; return d < 0 ? {} : d < dur ? { invert: 1, zoom: 1.06, ca: 6 } : { flash: Math.max(0, 0.5 - (d - dur) * 2.5), zoom: 1 + Math.max(0, 0.05 - (d - dur) * 0.2) }; }
  private hornerState(t: number) { const p = POSES.stand(t), blow = smooth(EV.HORN! - 0.35, EV.HORN! - 0.1, t) * (1 - smooth(EV.HORN_END! + 0.2, EV.HORN_END! + 0.5, t)); p.armR = [lerp(-0.3, -1.95, blow), lerp(0, 0.55, blow), 0.1]; p.head = [lerp(0, -0.35, blow), 0, 0]; p.body = [lerp(0, -0.18, blow), 0, 0]; return { pl: { p: [HORNER.x, WTOP + 1, HORNER.z] as V3, yaw: Math.PI }, pose: p }; }

  protected override lookAt(t: number): Look {
    const sm = this.seamAt(t), lk = (id: string) => LK[SHOT_LOOK[id] ?? 'front'];
    if (!sm) return lk(shotAt(t).id);
    const [c, a, b, k] = sm; return c.kind === 'bridge' ? blendLook(lk(a), lk(b), k * k * (3 - 2 * k)) : lk(k < 0.5 ? a : b);
  }

  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const r = this.ctx.renderer, t = f.t, wt = this.worldTime(t);
    const L = this.lookAt(t); this.look = L; this.setState(t, wt, L); this.update(t, wt);
    const s = this.shot(t, wt); this.lastShot = s; this.placeCamera(s, this.cam, W / H);
    this.S.updateMatrixWorld(); this.sky.update(t, this.cam); this.fx.u.uWrapC.value.copy(this.cam.position);
    this.fitShadow(s.shadowAt ?? s.l, s.shadowExt ?? 80, new THREE.Vector3(...L.lightDir).normalize()); this.preRender(t, wt);
    r.setRenderTarget(out); r.setClearColor(0x000000, 1); r.clear(true, true, true); r.render(this.S, this.cam); r.resetState();
    const k = this.fightK(t);
    if (k > 0) { if (this.inDuel(t)) { const sh = shotAt(t).id, dm = duelMode(sh, t - S.D1!.t0), pal: Record<string, [V3, V3]> = { D3a: [[0.6, 0.04, 0.03], [0.06, 0.0, 0.02]], D4: [[0.42, 0.05, 0.06], [0.04, 0.0, 0.02]], D3b: [[0.7, 0.5, 0.12], [0.45, 0.16, 0.03]] }, [ba, bb] = pal[sh] ?? [[0.72, 0.28, 0.1], [0.22, 0.03, 0.08]];
      this.ink.run(r, this.ctx.comp, out, this.cam, 1, { bg: 1, bgDepth: dm.bgDepth, impact: dm.impact, ink: 1.45, bgA: ba, bgB: bb, clamp: 0.84 }); } else this.ink.run(r, this.ctx.comp, out, this.cam, k); }
    const tex = this.doodles.draw(t, this.cam); if (tex) this.ctx.comp.draw(r, tex, out, { mode: 'normal', premult: true });
    const post: PostOverrides = { ...L.post, ...(s.post ?? {}) };
    const sp = this.screenOfDir(this.sky.u.uSunDir.value);
    const raysK = L.rays * this.rays * (sp ? Math.max(0, 1 - Math.max(Math.abs(sp[0] - 0.5), Math.abs(sp[1] - 0.5)) * 1.1) : 0);
    if (this.inDuel(t)) { post.bloom = 0.22; post.halation = 0.08; post.volumetric = 0; }
    if (raysK > 0.001 && sp && !this.inDuel(t)) { post.volumetric = raysK; post.volumetricLightPos = sp; post.volumetricSteps = post.volumetricSteps ?? 24; }
    const ap = s.aperture ?? this.defaultAperture;
    if (ap > 0) { const focus = s.focus ?? Math.hypot(s.l[0] - s.p[0], s.l[1] - s.p[1], s.l[2] - s.p[2]); post.depthDof = { enabled: true, focusDistance: focus, aperture: ap, maxRadius: 14, blades: 6, near: this.cam.near, far: this.cam.far, samples: 32 }; }
    return post;
  }

  protected override update(t: number, wt: number) {
    this.shotNow = shotAt(t).id;
    const k = this.kidState(wt); this.kid.set(k.pl, k.pose); this.kid.setFace(k.face); if (this.kid.held) this.kid.held.visible = k.sword;
    const dr = smooth(EV.SCRATCH! - 0.04, EV.SCRATCH! + 0.24, wt), sp = POSES.stand(wt);
    sp.armR = [lerp(-1.62, -1.28, dr), 0.08, 0.05]; sp.armL = [-0.2, 0, 0.12]; sp.body = [0.12, 0.08, 0]; sp.head = [lerp(0.2, -0.55, smooth(EV.CLIMB! + 0.07, EV.CLIMB! + 0.3, wt)), 0.1, 0];
    this.scratcher.set({ p: [SCRATCHER.x, G + 1, SCRATCHER.z], yaw: Math.PI }, sp); this.newMark.scale.y = Math.max(0.001, dr);
    LOOKOUTS.forEach((L, i) => { const p = POSES.stand(wt + i * 2); p.armR = [-0.32, 0, 0.08]; const sh = this.shotNow; p.head = [i ? 0.08 : 0, sh === 'E' ? (i ? 0.32 * smooth(4.0, 4.4, wt) : -0.22 * smooth(4.05, 4.45, wt)) : 0, 0]; if (sh === 'AE') { const c = POSES.cheer(wt + i, 0.4); c.armR = [-2.9, 0, 0.2]; Object.assign(p, c); } this.lookouts[i]!.set({ p: [L.x, WTOP + 1, L.z], yaw: Math.PI + (i ? -0.08 : 0.1) }, p); if (sh === 'AE') this.lookouts[i]!.setFace('smile'); });
    const b = this.bakerState(wt); this.baker.set(b.pl, b.pose); this.baker.setFace(b.face); this.bakerHammer.visible = !(wt > EV.DROP! && this.shotNow === 'U');
    const sq = wt > EV.SMASH! ? 1 - 0.65 * (1 - Math.exp(-(wt - EV.SMASH!) * 40)) : 1; this.dough.scale.set(1 + (1 - sq) * 0.9, sq, 1 + (1 - sq) * 0.7);
    { const p = POSES.stand(wt), pull = smooth(EV.LAUNCH! - 0.12, EV.LAUNCH!, wt); p.armR = [lerp(-1.1, 0.25, pull), 0, 0.1]; p.armL = [lerp(-1.0, -0.2, pull), 0, 0.1]; p.body = [lerp(0.2, -0.1, pull), 0, 0]; p.head = [-0.25 * pull, -0.6 * pull, 0]; this.mailman.set({ p: [CATAPULT.x + 1.9, G + 1, CATAPULT.z + 1.3], yaw: -2.2 }, p); this.mailman.setFace(pull > 0.5 ? 'surprise' : 'open'); }
    { const p = POSES.sit(wt), sw = Math.sin(clamp((wt - EV.BABY_SWING! + 0.2) / 0.5) * Math.PI); p.armR = [lerp(-1.0, -2.9, sw) + Math.sin(wt * 14) * 0.1, Math.sin(wt * 7) * 0.5 * sw, 0.2]; p.armL = [-1.3 - sw * 0.6, 0, 0.4]; p.head = [-0.2 * sw, 0, 0]; this.baby.set({ p: [CRADLE.x - 0.5, G + 1.42, CRADLE.z], yaw: Math.PI + 0.25, scale: 0.46 }, p); this.baby.setFace(sw > 0.3 ? 'surprise' : 'smile'); }
    { const p = POSES.stand(wt); p.armR = [-0.2, 0, 0.6]; p.armL = [-1.3, 0.4, 0.1]; p.head = [0.35, -0.4, 0]; this.mom.set({ p: [CRADLE.x + 1.2, G + 1, CRADLE.z + 1.3], yaw: Math.PI + 0.9 }, p); this.mom.setFace('smile'); }
    const br = this.bramState(wt); this.bram.set(br.pl, br.pose); this.bram.setFace(br.face);
    const hs = this.hornerState(wt); this.horner.set(hs.pl, hs.pose); this.horner.setFace(wt > EV.HORN! - 0.3 && wt < EV.HORN_END! + 0.3 ? 'surprise' : 'open');
    this.crowd.update(wt, wt); this.crowdW.update(wt); this.wall.update(wt, wt); this.wallW.update(wt); this.army.update(wt, wt); this.armyW.update(wt);
    this.herd.update(wt); this.parade.update(wt); for (const g of this.gateDamage) g.update(wt);
    { const f = this.flankerPose(wt); this.flanker.set(f.pl, f.pose); this.flanker.setFace(f.face); }
    { const w = this.warlordNow(wt); this.warlord.set(w.pl, w.pose); this.warlord.root.visible = w.visible; }
    const duel = this.inDuel(t); this.pathRam.visible = !duel; for (const g of [this.herd.group, this.army.group, this.armyW.group, this.flanker.root, this.crowd.group, this.wall.group]) g.visible = !duel; if (this.shotNow === 'AE') { this.wall.group.visible = false; this.wallW.group.visible = false; } else this.wallW.group.visible = !duel;
  }

  /** the seam window around shot boundaries: returns [cut, outgoing id, incoming id, k] or null */
  private seamAt(t: number): [typeof CUTS[string], string, string, number] | null {
    for (let i = 1; i < SHOTS.length; i++) {
      const s = SHOTS[i]!, c = CUTS[s.id]; if (!c || c.kind === 'cut' || !c.dur) continue;
      const a = s.t0 - c.dur / 2, b = s.t0 + c.dur / 2; if (t >= a && t < b) return [c, SHOTS[i - 1]!.id, s.id, (t - a) / c.dur];
    }
    return null;
  }
  protected shot(t: number, wt: number): Shot {
    const sm = this.seamAt(t);
    if (sm) { const [c, a, b, k] = sm; return seam(c, this.shotOf(a, t, wt), this.shotOf(b, t, wt), k); }
    return this.shotOf(shotAt(t).id, t, wt);
  }
  private shotOf(id: string, t: number, wt: number): Shot {
    const sh = S[id]!, u = clamp((t - sh.t0) / (sh.t1 - sh.t0)), e = 1 - (1 - u) * (1 - u), ln = (a: V3, b: V3) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)] as V3;
    const shake = (amp: number, t0: number) => (t > t0 ? Math.exp(-(t - t0) * 9) * amp : 0);
    const sj = (p: V3, amp: number): V3 => [p[0] + Math.sin(t * 97) * amp, p[1] + Math.cos(t * 83) * amp, p[2] + Math.sin(t * 71) * amp * 0.5];
    const base = (p: V3, l: V3, fov: number, o: Partial<Shot> = {}): Shot => ({ p, l, fov, aperture: 0, shadowAt: l, shadowExt: 40, ...o });
    switch (sh.id) {
      case 'A': { const f: V3 = [Math.sin(KYAW), 0, Math.cos(KYAW)], sd: V3 = [f[2], 0, -f[0]], at = (a: number, b: number, h: number): V3 => [KID.x + f[0] * a + sd[0] * b, G + h, KID.z + f[2] * a + sd[2] * b];
        const k = camTrack([{ t: 0, p: at(1.05, 3.3, 1.3), l: at(0.72, 0, 2.15), fov: 50, roll: -0.06 }, { t: sh.t1, p: at(1.0, 2.9, 1.35), l: at(0.72, 0, 2.2), fov: 48, roll: 0.02 }], t);
        return { ...k, p: sj(k.p, shake(0.05, EV.HIT1!) + shake(0.05, EV.HIT2!)), aperture: 2.2, focus: 3, shadowAt: [KID.x, G + 2, KID.z], shadowExt: 30 }; }
      case 'B': { const k = camTrack([{ t: sh.t0, p: [9.0, G + 2.25, CROWD.z0 - 3.0], l: [3.0, G + 2.1, CROWD.z0 + 2.2], fov: 48 }, { t: sh.t1, p: [4.4, G + 2.35, CROWD.z0 - 2.7], l: [-1.6, G + 2.1, CROWD.z0 + 2.4], fov: 46 }], t); return { ...k, aperture: 1.6, focus: 4.6, shadowAt: [3, G, CROWD.z0 + 5], shadowExt: 34 }; }
      case 'C': { const punch = smooth(EV.WAR!, EV.WAR! + 0.1, t), over = t > EV.WAR! + 0.1 ? Math.exp(-(t - EV.WAR! - 0.1) * 10) * Math.sin((t - EV.WAR! - 0.1) * 30) : 0, s2 = shake(0.35, EV.WAR!);
        return base(sj([lerp(0.6, 0.2, u), G + 13, CROWD.z0 - 9 + u * 0.7], s2), [0, G + 2.2, CROWD.z0 + 5.5], lerp(58, 46, punch) + over * 2.5, { roll: Math.sin(t * 63) * s2 * 0.05, shadowAt: [0, G, CROWD.z0 + 6] }); }
      case 'D': { const x = SCRATCHER.x, c = smooth(EV.CLIMB!, EV.CLIMB! + 0.5, t), r = smooth(EV.CLIMB! + 0.4, sh.t1, t), hold = clamp((t - sh.t0) / Math.max(0.01, EV.CLIMB! - sh.t0));
        const p0: V3 = [HX + 1.75 - 0.15 * hold, G + 2.85, TALLY.z + 1.95 - 0.12 * hold], l0: V3 = [HX - 0.35, G + 2.55, TALLY.z + 0.25], p1: V3 = [x + 3, G + 16, TALLY.z + 7], l1: V3 = [x + 1, G + 19, TALLY.z], p2: V3 = [x + 3, G + 20, TALLY.z + 15], l2: V3 = [x + 6, G + 18, TALLY.z];
        return base(lerp3(lerp3(p0, p1, c * c), p2, r), lerp3(lerp3(l0, l1, c), l2, r), lerp(lerp(38, 50, c), 58, r), { aperture: c < 0.05 ? 1.0 : 0, focus: 1.4, post: { exposure: 1.18 } as any, shadowAt: [x + 8, G + 14, TALLY.z], shadowExt: 50 }); }
      case 'E': return base(ln([0.25, WTOP + 3.3, WZ1 + 3.4], [0.2, WTOP + 3.15, WZ1 + 2.2]), ln([2.2, G + 21, SHEEP.z], [3.4, G + 21, SHEEP.z]), lerp(56, 50, e), { aperture: 0.6, focus: 40, shadowAt: [0, WTOP, WZ0] });
      case 'F': { const fw: V3 = [Math.sin(1.15), 0, Math.cos(1.15)], hd: V3 = [SHEEP.x + fw[0] * 0.75, G + 2.0, SHEEP.z + fw[2] * 0.75], d = lerp(2.5, 2.05, e); return base([hd[0] + fw[0] * d + fw[2] * 0.45, G + 1.75, hd[2] + fw[2] * d - fw[0] * 0.45], [hd[0], hd[1] - 0.15, hd[2]], 40, { aperture: 2.4, focus: d, shadowExt: 12 }); }
      case 'G': return base(sj(ln([BAKER.x - 1.4, G + 2.6, BAKER.z - 3.9], [BAKER.x - 1.1, G + 2.55, BAKER.z - 3.4]), shake(0.07, EV.SMASH!)), [BAKER.x + 0.05, G + 2.1, BAKER.z - 0.4], 52, { aperture: 1.8, focus: 3.2, shadowExt: 16 });
      case 'H1': return base(ln([CATAPULT.x + 1.2, G + 0.9, CATAPULT.z + 3.0], [CATAPULT.x + 1.0, G + 1.0, CATAPULT.z + 2.7]), [CATAPULT.x - 1.2, G + 5.2, CATAPULT.z - 0.6], 60, { roll: 0.08, aperture: 0.8, focus: 4.0, shadowExt: 20 });
      case 'H2': return base(sj(ln([LETTER_AT.x + 4.2, LETTER_AT.y + 0.5, LETTER_AT.z + 2.2], [LETTER_AT.x + 3.4, LETTER_AT.y + 0.3, LETTER_AT.z + 1.6]), shake(0.06, EV.LETTER_HIT!)), [LETTER_AT.x, LETTER_AT.y, LETTER_AT.z], 42, { aperture: 1.4, focus: 4, shadowExt: 16 });
      case 'I': return base(ln([CRADLE.x - 1.35, G + 1.85, CRADLE.z - 1.55], [CRADLE.x - 1.15, G + 1.82, CRADLE.z - 1.35]), [CRADLE.x - 0.45, G + 1.8, CRADLE.z], 46, { aperture: 2, focus: 2.6, shadowExt: 12 });
      case 'J': return base(ln([CHICKENS.x0 - 10.5, G + 1.75, CHICKENS.z + 1.8], [CHICKENS.x0 - 9.8, G + 1.7, CHICKENS.z + 1.6]), [CHICKENS.x0 - 5.0, G + 1.25, CHICKENS.z], 38, { aperture: 1.8, focus: 4.5, shadowAt: [CHICKENS.x0 - 4, G, CHICKENS.z], shadowExt: 14 });
      case 'K': return base(ln([24, G + 18, -9], [18, G + 25, -13]), [0, G + 2, -32], 55, { shadowAt: [0, G, -32], shadowExt: 60 });
      case 'L': return base(ln([21, WTOP + 3.6, WZ0 - 0.6], [21, WTOP + 3.3, WZ0 - 1.4]), [BRAM.x - 0.5, G + 1.4, BRAM.z - 0.5], lerp(17, 14, e), { shadowAt: [BRAM.x, G, BRAM.z], shadowExt: 30 });
      case 'M': return base(ln([BRAM.x - 0.6, G + 2.6, BRAM.z + 9.4], [BRAM.x - 0.5, G + 2.5, BRAM.z + 8.6]), [BRAM.x - 0.1, G + 1.55, BRAM.z], 30, { aperture: 0.8, focus: 9, shadowExt: 18 });
      case 'N': { const s = this.bramState(t), A = partPoses(s.pl, s.pose).armR, hnd = poseApply(A, [0, -11 - 7, 0]); return base([hnd[0] + 0.55, hnd[1] + 1.05, hnd[2] + 0.95], [hnd[0], hnd[1] - 0.25, hnd[2]], 40, { aperture: 3, focus: 1.4, shadowExt: 8 }); }
      case 'O': { const k = camTrack([{ t: sh.t0, p: [5.2, G + 2.3, CROWD.z0 - 5.4], l: [1.2, G + 2.25, CROWD.z0 + 2.5], fov: 46 }, { t: sh.t1, p: [3.8, G + 2.35, CROWD.z0 - 4.9], l: [-0.2, G + 2.25, CROWD.z0 + 2.6], fov: 44 }], t); return { ...k, aperture: 1.0, focus: 5, shadowAt: [0, G, CROWD.z0 + 4], shadowExt: 30 }; }
      case 'P': return base(ln([HORNER.x + 0.35, WTOP + 2.75, WZ0 - 2.7], [HORNER.x + 0.3, WTOP + 2.65, WZ0 - 2.3]), [HORNER.x - 0.1, WTOP + 2.85, WZ0 + 1.5], 48, { shadowAt: [HORNER.x, WTOP, WZ0], shadowExt: 20 });
      case 'Q': { const z = smooth(0.28, 0.8, u); return base(ln([0.3, WTOP + 3.4, WZ0 + 2.2], [0.3, WTOP + 3.5, WZ0 + 2.0]), lerp3([-4, G + 7, -168], [WARLORD[0], height(WARLORD[0], WARLORD[2]) + 2.6, WARLORD[2]], z * z * (3 - 2 * z)) as V3, lerp(17, 5.0, z), { shadowAt: [0, G + 8, -170], shadowExt: 70 }); }
      case 'R': { const tz = SIEGE[1]!.z; return base(ln([8, height(8, -150) + 1.6, -150], [7.2, height(7, -152) + 1.5, -152]), [2, height(2, tz) + 22, tz], 52, { shadowAt: [2, G + 10, -172], shadowExt: 60 }); }
      case 'S': { const kx = WALLFOLK.x0 + KID_SLOT * WALLFOLK.dx; return base(ln([kx + 0.7, WTOP + 2.9, WZ0 - 4.6], [kx + 0.4, WTOP + 2.8, WZ0 - 3.2]), [kx + 0.05, WTOP + 2.3, WZ0 + 1.5], 46, { aperture: 1.2, focus: 4, shadowAt: [kx, WTOP, WZ0], shadowExt: 20 }); }
      case 'T': { const kx = WALLFOLK.x0 + KID_SLOT * WALLFOLK.dx; return base([kx + 0.3, WTOP + 3.0, WZ0 - 6.0], [kx + 0.2, WTOP + 2.1, WZ0 + 1.5], 50, { shadowAt: [kx, WTOP, WZ0], shadowExt: 20 }); }
      case 'U': return base(ln([BAKER.x - 1.2, G + 2.3, BAKER.z - 4.3], [BAKER.x - 1.0, G + 2.25, BAKER.z - 3.9]), [BAKER.x + 0.05, G + 1.8, BAKER.z - 0.2], 54, { aperture: 1.4, focus: 3.6, shadowExt: 16 });
      case 'V': return base([CHICKENS.x0 - 9.0, G + 1.25, CHICKENS.z + 1.2], [CHICKENS.x0 - 4.3, G + 1.3, CHICKENS.z], 44, { aperture: 1.4, focus: 4.5, shadowAt: [CHICKENS.x0 - 4, G, CHICKENS.z], shadowExt: 14 });
      case 'W': return base(sj(ln([0.4, G + 2.4, WZ1 + 9.5], [0.3, G + 2.6, WZ1 + 8.2]), shake(0.25, EV.BOOM!)), [0, G + 4.4, WZ0], 50, { shadowAt: [0, G + 4, WZ0], shadowExt: 24 });
      case 'X': return base(ln([0.35, G + 2.1, WZ1 + 5.4], [0.3, G + 2.2, WZ1 + 4.4]), [-0.1, G + 3.0, WZ0 - 20], 50, { shadowAt: [-1, G, WZ0], shadowExt: 30 });
      case 'Y': return base(ln([1.0, G + 2.35, -102.6], [0.9, G + 2.3, -102.3]), [0.0, G + 2.05, -100.35], 38, { aperture: 2.2, focus: 2.4, shadowAt: [0, G, -100], shadowExt: 10 });
      case 'Z': return base(ln([-70, height(-70, -128) + 6, -128], [-71, height(-71, -128) + 6.2, -128.5]), [-110, height(-110, -150) + 1.6, -150], lerp(19, 15.5, e), { aperture: 0.5, focus: 46, shadowAt: [-110, G, -150], shadowExt: 50 });
      case 'Z2': return base(ln([-80, height(-80, -134) + 3, -134], [-87, height(-87, -137) + 3.6, -137]), [-112, height(-112, -150) + 8, -150], lerp(64, 54, e), { roll: lerp(0.34, 0.16, e), post: this.hit(t, sh.t0, 0.07), shadowAt: [-105, G, -148], shadowExt: 60 });
      case 'AA1': { const r = ramState(wt, EV), f: V3 = [Math.sin(r.yaw), 0, Math.cos(r.yaw)], sd: V3 = [f[2], 0, -f[0]]; return base([r.p[0] + f[0] * 3.0 + sd[0] * 0.7, r.p[1] + 2.35, r.p[2] + f[2] * 3.0 + sd[2] * 0.7], [r.p[0] + f[0] * 0.9, r.p[1] + 1.2, r.p[2] + f[2] * 0.9], 50, { roll: 0.12, aperture: 1.4, focus: 3.4, shadowAt: r.p, shadowExt: 24 }); }
      case 'AA2': { const r = ramState(wt, EV), f: V3 = [Math.sin(r.yaw), 0, Math.cos(r.yaw)], eye: V3 = [r.p[0] + f[0] * 1.45, r.p[1] + 1.48, r.p[2] + f[2] * 1.45]; return base([eye[0] + f[0] * 1.15, eye[1] + 0.05, eye[2] + f[2] * 1.15], eye, 40, { roll: -0.22, post: { zoom: 1.04 }, shadowAt: r.p, shadowExt: 12 }); }
      case 'AA3': return base(ln([-66, G + 30, -134], [-64, G + 31, -135]), [-74, G + 3, -158], 56, { roll: 0.45, shadowAt: [-74, G, -158], shadowExt: 60 });
      case 'AA4': { const fp = flankerState(wt, EV).p; return base(sj([fp[0] + 3.4, fp[1] + 2.7, fp[2] + 1.6], 0.03), [fp[0] - 22, fp[1] + 0.6, fp[2] - 2], 56, { aperture: 0.6, focus: 16, shadowAt: fp, shadowExt: 30 }); }
      case 'AB': return base(ln([-37, height(-37, -156.5) + 1.1, -156.5], [-38, height(-38, -156.8) + 1.05, -156.8]), [-43, height(-43, -162) + 2.6, -162], 56, { roll: -0.14, shadowAt: [-40, G, -166], shadowExt: 40 });
      case 'AB2': return base(sj(ln([-45.5, height(-45.5, -157.5) + 4.2, -156.5], [-46.4, height(-46.4, -157.6) + 3.8, -156.8]), 0.05 + 0.1 * e), [-70, height(-70, -162) + 1.2, -163], lerp(58, 66, e), { roll: 0.12, post: { exposure: 1.15 } as any, shadowAt: [-60, G, -160], shadowExt: 40 });
      case 'C1': { const P = RAM_HIT_POINT(), a = lerp(Math.PI / 2 - 0.5, Math.PI / 2 + 0.45, u * u * (3 - 2 * u)), R = lerp(6.2, 5.0, u); return base([P[0] + 0.2 + Math.cos(a) * R, P[1] + lerp(0.4, 0.9, u), P[2] + Math.sin(a) * R], [P[0] - 0.2, P[1] + 0.25, P[2]], 46, { post: this.hit(t, sh.t0, 0.1), aperture: 1.0, focus: R, shadowAt: P, shadowExt: 16 }); }
      case 'C2': return base(sj(ln([-31, G + 13, -150], [-33, G + 15, -151]), 0.35 * Math.exp(-(t - sh.t0) * 2)), [-44, G + 9, -168], 62, { roll: 0.08, shadowAt: [-44, G, -168], shadowExt: 60 });
      case 'D1': { const d = t - S.D1!.t0, w = this.warlordNow(1000 + d).pl.p; return base(sj(ln([w[0] - 4.6, w[1] + 0.5, w[2] + 2.6], [w[0] - 4.0, w[1] + 0.45, w[2] + 2.2]), shake(0.25, sh.t0 + DT.slam)), [w[0], w[1] + 2.5, w[2]], 44, { roll: 0.05, post: { zoom: 1 + 0.05 * Math.exp(-Math.max(0, d - DT.slam) * 8) * (d > DT.slam ? 1 : 0) }, shadowAt: w, shadowExt: 18 }); }
      case 'D2': { const d = t - S.D1!.t0, r = duelRamState(d).p; return base([r[0] - 1.2, r[1] + 0.55, r[2] + 3.4], [r[0] + 0.6, r[1] + 0.8, r[2]], 50, { roll: -0.08, shadowAt: r, shadowExt: 14 }); }
      case 'D3a': { const d = t - S.D1!.t0, st = this.warlordNow(1000 + d), H0 = partPoses(st.pl, st.pose).head, eye = poseApply(H0, [0, 4.8, 4]); return base(ln([eye[0] - 2.3, eye[1] + 0.12, eye[2] + 0.1], [eye[0] - 1.9, eye[1] + 0.1, eye[2] + 0.08]), [eye[0], eye[1] + 0.12, eye[2]], 30, { shadowAt: eye, shadowExt: 6 }); }
      case 'D3b': { const d = t - S.D1!.t0, r = duelRamState(d), eye: V3 = [r.p[0] + 1.55, r.p[1] + 1.48, r.p[2]]; return base(ln([eye[0] + 1.15, eye[1] + 0.03, eye[2] - 0.1], [eye[0] + 0.95, eye[1] + 0.03, eye[2] - 0.08]), eye, 30, { shadowAt: eye, shadowExt: 6 }); }
      case 'D4': { const d = t - S.D1!.t0, r = duelRamState(d).p, a = lerp(-1.05, 0.55, u * u * (3 - 2 * u)); return base(sj([r[0] + Math.cos(a) * 3.6, r[1] + lerp(0.35, 1.0, u), r[2] + Math.sin(a) * 3.6], 0.02 + 0.05 * u), [r[0] + 0.3, r[1] + 1.35, r[2]], 50, { shadowAt: r, shadowExt: 12 }); }
      case 'D5': { const d = t - S.D1!.t0, C = CLASH_PT, hit = d > DT.clash ? Math.exp(-(d - DT.clash) * 7) : 0, push = smooth(DT.clash, DT.sep, d); return base(sj([C[0] - lerp(3.6, 3.0, push), C[1] + lerp(0.2, 0.05, push), C[2] + lerp(4.8, 4.0, push)], 0.2 * hit), [C[0] + 0.9, C[1] + 0.25, C[2] - 0.2], lerp(52, 46, push), { roll: 0.08 * hit - 0.06, post: { zoom: 1 + 0.08 * hit }, shadowAt: C, shadowExt: 16 }); }
      case 'D6': { const d = t - S.D1!.t0, r = duelRamState(d).p, w = this.warlordNow(1000 + d).pl.p; return base([r[0] - 2.6, height(r[0], r[2]) + 1.9, r[2] + 1.9], [w[0], w[1] + 2.3, w[2]], 50, { roll: -0.1, shadowAt: w, shadowExt: 16 }); }
      case 'D7': { const d = t - S.D1!.t0, C = CHIN_PT, fly = smooth(DT.upper, DT.ping, d), w = this.warlordNow(1000 + Math.min(d, DT.ping)).pl.p, gyc = height(C[0], C[2]) + 1; return base(sj([C[0] - 1.1, gyc + 0.25, C[2] + 4.9], 0.2 * (d > DT.upper ? Math.exp(-(d - DT.upper) * 6) : 0)), lerp3([C[0] - 0.6, C[1] - 0.2, C[2]], [w[0], w[1] + 1.5, w[2]], fly) as V3, lerp(54, 62, fly), { roll: 0.06, shadowAt: C, shadowExt: 14 }); }
      case 'C3': case 'C4': { const a = S.C3!.t0, b = S.C4!.t1, q = clamp((t - a) / (b - a)), e2 = q * (2 - q), fl = smooth(b - 0.2, b, t);
        return base([lerp(-10, -6, e2), G + lerp(20, 27, e2), lerp(-131, -124, e2)], [lerp(-14, -10, e2), G + 3, -168], lerp(52, 58, e2), { post: { flash: fl * 1.2 }, shadowAt: [-12, G, -168], shadowExt: 90 }); }
      case 'AC': return base(ln([-27, height(-27, -153) + 6.5, -153], [-27.5, height(-27, -154) + 6.0, -154.2]), [-31, height(-31, -166) + 0.6, -166], 46, { shadowAt: [-31, G, -166], shadowExt: 30 });
      case 'AD': { const k = camTrack([{ t: sh.t0, p: [8.5, G + 4.4, CROWD.z0 - 10.0], l: [1.5, G + 1.6, CROWD.z0 + 1.0], fov: 48 }, { t: sh.t1, p: [5.5, G + 4.0, CROWD.z0 - 9.0], l: [-1.0, G + 1.6, CROWD.z0 + 1.2], fov: 46 }], t); return { ...k, aperture: 0.6, focus: 9, shadowAt: [2, G, CROWD.z0], shadowExt: 34 }; }
      case 'AE': { const q = u * u * (3 - 2 * u); return base([0.4, lerp(G + 1.5, G + 3.4, q), lerp(WZ0 - 10.5, WZ0 - 19, q)], [0.1, lerp(G + 3.4, G + 8.6, q), WZ0 - 3], lerp(50, 54, q), { aperture: lerp(0.8, 0, q), focus: 8, shadowAt: [0, G, WZ0 - 6], shadowExt: 40 }); }
    }
    void wt; return base([0, G + 30, 0], [0, G, -30], 50);
  }
}

// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
