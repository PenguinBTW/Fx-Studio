// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// warhook: the first ~6 s of "In this town, we prepare for war." built to the measured hook rules (STORYBOARD.md):
// frame 0 mid-swing with an anime smear, the rule on every body, bright morning light (sun cheated per shot so faces
// and the tally wall are lit), a cut every 0.7-1.8 s, ONE impact frame on "WAR", a counting number, word-by-word
// captions, and the open question over an empty meadow. World state is a pure f(t).
import * as THREE from 'three';
import { VoxelStage, camTrack, type Shot } from '../../engine/voxel/render/stage';
import { LOOKS, type Look } from '../../engine/voxel/render/looks';
import { VoxelCharacter, VoxelCrowd, type Look as Skin, type CrowdMember } from '../../engine/voxel/render/character';
import { LightField } from '../../engine/voxel/core/light';
import { POSES, partPoses, lerpPose, type Pose, type Placement } from '../../engine/voxel/core/rig';
import { poseApply, poseMatrix, qAxis, qMul, smooth, clamp, lerp, hash3, easeOutCubic, type V3 } from '../../engine/voxel/core/math';
import { PK } from '../../engine/voxel/render/particles';
import { W, H } from '../../engine/gl';
import { buildTown, buildDummy, G, WTOP, WZ0, WZ1, TALLY, CROWD, KID, DUMMY, SCRATCHER, LOOKOUTS, SHEEP } from './town';

// ---------------------------------------------------------------- timing (narration ~270 wpm, no gaps)
export const WORDS: [number, string, boolean?][] = [
  [0.0, 'IN'], [0.17, 'THIS'], [0.34, 'TOWN,'], [0.72, 'WE'], [0.88, 'PREPARE'], [1.28, 'FOR'], [1.52, 'WAR.', true],
  [2.16, 'EVERY'], [2.46, 'DAY.'], [2.84, 'FOR'], [3.0, 'THREE', true], [3.24, 'HUNDRED', true], [3.54, 'YEARS.', true],
  [4.04, 'THE'], [4.17, 'ENEMY...'], [4.86, 'HAS'], [5.02, 'NEVER', true], [5.3, 'COME.'],
];
const END = 6.2;
const SH = { B: 0.72, C: 1.5, D: 2.16, E: 4.02, F: 5.18 };
/** the scratcher's right hand (facing north, so his right arm is on +x) */
const HX = SCRATCHER.x + 0.375;
const KYAW = Math.atan2(DUMMY.x - KID.x, DUMMY.z - KID.z), A_SIDE = 1, SHEEP_YAW = 1.15;
/** tiny nearest-filtered pixel texture */
function pixTex(n: number, f: (x: number, y: number) => [number, number, number]) { const cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d')!; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [r, g, b] = f(x, y); c.fillStyle = `rgb(${r},${g},${b})`; c.fillRect(x, y, 1, 1); } const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; }
const HIT1 = 0.1, HIT2 = 0.5, WAR = 1.52, SCRATCH = 2.2, CLIMB = 2.55, LIFT = 5.24;
const THRUSTS = [-0.75, -0.4, -0.05, 0.3, 0.6, 0.95, 1.3];

// ---------------------------------------------------------------- looks: bright morning, warm sun, saturated; sun cheated per shot
const MORNING: Look = {
  ...LOOKS.day!,
  zenith: [0.14, 0.32, 0.86], mid: [0.45, 0.62, 1.0], horizon: [1.25, 1.05, 0.85], glow: [0.9, 0.6, 0.3],
  sunDisc: [26, 20, 12], halo: [1.8, 1.3, 0.8], light: [4.4, 3.6, 2.6], hemiSky: [0.7, 0.8, 1.0], hemiGround: [0.5, 0.4, 0.28], hemi: 1.35,
  fog: [0.8, 0.84, 0.95], fogDensity: 0.0016, minLight: 0.14, rays: 0.35, clouds: 0.7, cloudCover: 0.5,
  post: { ...LOOKS.day!.post, bloom: 0.55, bloomThreshold: 1.0, halation: 0.18, vignette: 0.28, grade: { lift: [0.0, 0.0, 0.01], gamma: [0.94, 0.94, 0.96], gain: [1.12, 1.06, 0.98], saturation: 1.6 } as any },
};
const sunLook = (d: V3, extra: Partial<Look> = {}): Look => ({ ...MORNING, sunDir: d, lightDir: [d[0], Math.max(0.25, d[1]), d[2]], ...extra });
const LOOK_FRONT = sunLook([0.42, 0.5, -0.76]);     // A-C: sun in the north, behind the camera -> faces lit
const LOOK_WALL = sunLook([0.5, 0.55, 0.67]);       // D: sun in the south -> the inner wall face is lit
const LOOK_MEADOW = sunLook([0.55, 0.26, -0.8], { rays: 0.55, fogDensity: 0.0007 }); // E: low sun ahead-right -> god rays over the meadow

// ---------------------------------------------------------------- skins (red / gold town)
const SK = { light: 0xf0c8a0, mid: 0xd9a77a, dark: 0x8d5a3b };
const KID_SKIN: Skin = { skin: SK.light, hair: 0x6b3a1e, top: 0xc8302a, top2: 0x9a2018, tee: 0xf2c14e, bottom: 0x4a3426, shoes: 0x2a1c14, beret: 0xb8c0c8, cheeks: 0xe89a80 };
const GUARD_SKIN: Skin = { skin: SK.mid, hair: 0x3a2618, top: 0x9aa2aa, top2: 0x6e767e, tee: 0xc8302a, bottom: 0x5a6068, shoes: 0x2a2a2e, beret: 0xa8b0b8 };
const CROWD_SKINS: Skin[] = [
  { skin: SK.light, hair: 0x2e1c10, top: 0xc8302a, tee: 0xf2c14e, bottom: 0x4a3426, shoes: 0x2a1c14 },                 // red tunic
  { skin: SK.mid, hair: 0xd8d0c8, top: 0x7a4a8a, bottom: 0x5a3a6a, shoes: 0x2a1c14, skirt: true, longHair: true },  // grandma
  { skin: SK.light, hair: 0x8a5a2a, top: 0xf2efe6, bottom: 0xe8e2d4, shoes: 0x5a4030, beret: 0xffffff },           // baker
  { skin: SK.dark, hair: 0x1a1210, top: 0x3a3430, tee: 0x6a4a2a, bottom: 0x3a2a20, shoes: 0x1a1410, sleeves: 'short' }, // smith
  { skin: SK.light, hair: 0xe0b050, top: 0x3a7a3a, bottom: 0x6a4a2a, shoes: 0x3a2a1a, longHair: true },           // farmer girl
  { skin: SK.mid, hair: 0x4a2a14, top: 0xf2c14e, top2: 0xc89a2a, bottom: 0x7a2018, shoes: 0x2a1c14 },              // gold tunic
  { skin: SK.light, hair: 0x2a1a10, top: 0x9aa2aa, tee: 0xc8302a, bottom: 0x5a6068, shoes: 0x2a2a2e, beret: 0xa8b0b8 }, // militia
  { skin: SK.mid, hair: 0x9a3a1a, top: 0x2a5a9a, bottom: 0x4a3426, shoes: 0x2a1c14 },                              // blue kid
];

// ---------------------------------------------------------------- held props (block units, origin at the fist, blade/shaft along -y = along the arm)
const mat = (c: number, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(e) });
function box(w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; return b; }
function sword() { const g = new THREE.Group(); g.add(box(0.13, 1.45, 0.07, 0, -0.95, 0.06, mat(0xe6edf2, 0.25)), box(0.06, 1.45, 0.075, 0.035, -0.95, 0.06, mat(0xffffff, 0.4)), box(0.5, 0.11, 0.13, 0, -0.2, 0.06, mat(0xe8b830, 0.2)), box(0.09, 0.32, 0.09, 0, 0.0, 0.06, mat(0x5a3a22))); return g; }
function uprightSpear() { const g = new THREE.Group(); g.add(box(0.09, 3.4, 0.09, 0, 0.5, 0.22, mat(0x7a5232)), box(0.2, 0.42, 0.06, 0, 2.35, 0.22, mat(0xdfe6ea, 0.2))); return g; }
function dagger() { const g = new THREE.Group(); g.add(box(0.08, 0.5, 0.05, 0, -0.42, 0.05, mat(0xe6edf2, 0.3)), box(0.24, 0.07, 0.08, 0, -0.14, 0.05, mat(0x8a6a3a))); return g; }

/** Instanced weapons for the crowd: spear / pitchfork / broom, along -y from the fist. */
class CrowdWeapons {
  group = new THREE.Group(); private parts: { mesh: THREE.InstancedMesh; idx: number[] }[] = [];
  constructor(private crowd: CrowdMember[], kinds: number[]) {
    const defs: [number, THREE.BufferGeometry, number][] = [];
    const geo = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    defs.push([0, geo(0.09, 3.2, 0.09, 0, -0.9, 0), 0x7a5232], [0, geo(0.2, 0.45, 0.06, 0, -2.7, 0), 0xdfe6ea]);
    defs.push([1, geo(0.09, 2.8, 0.09, 0, -0.75, 0), 0x8a6a42], [1, geo(0.42, 0.07, 0.07, 0, -2.15, 0), 0x9aa2aa], [1, geo(0.06, 0.4, 0.06, -0.18, -2.38, 0), 0x9aa2aa], [1, geo(0.06, 0.4, 0.06, 0, -2.38, 0), 0x9aa2aa], [1, geo(0.06, 0.4, 0.06, 0.18, -2.38, 0), 0x9aa2aa]);
    defs.push([2, geo(0.08, 2.4, 0.08, 0, -0.6, 0), 0x8a6a42], [2, geo(0.36, 0.5, 0.2, 0, -2.0, 0), 0xd8b050]);
    for (const [kind, g, c] of defs) {
      const idx = kinds.map((k, i) => (k === kind ? i : -1)).filter((i) => i >= 0);
      const m = new THREE.InstancedMesh(g, mat(c, c === 0xdfe6ea ? 0.2 : 0), Math.max(1, idx.length)); m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.group.add(m); this.parts.push({ mesh: m, idx });
    }
  }
  update(t: number) {
    const M = new THREE.Matrix4(), T = new THREE.Matrix4().makeTranslation(0, -11, -1).multiply(new THREE.Matrix4().makeScale(16, 16, 16));
    const mats = this.crowd.map((m) => { const s = m.at(t); const P = partPoses(s.pl, s.pose); poseMatrix(P.armR, M.elements); return M.clone().multiply(T); });
    for (const p of this.parts) { p.idx.forEach((i, k) => p.mesh.setMatrixAt(k, mats[i]!)); p.mesh.instanceMatrix.needsUpdate = true; }
  }
}

// ---------------------------------------------------------------- pose programs
const pulse = (t: number, t0: number, up = 0.06, hold = 0.07, down = 0.16) => smooth(t0 - up, t0, t) * (1 - smooth(t0 + hold, t0 + hold + down, t));
const thrust = (t: number) => Math.max(0, ...THRUSTS.map((t0) => pulse(t, t0)));
const raise = (t: number) => smooth(WAR - 0.07, WAR + 0.03, t);

function kidPose(t: number): { pose: Pose; face: 'open' | 'surprise' | 'smile'; lift: number } {
  const p = POSES.stand(t);
  if (t < 1.4) {
    // overhead chop landing at HIT1 (frame 0 is already mid-swing), recoil, wind right, backhand slash landing at HIT2
    const chop = smooth(-0.12, HIT1, t), rec = smooth(HIT1, HIT1 + 0.12, t) * (1 - smooth(0.28, 0.4, t));
    const wind = smooth(0.26, 0.4, t), slash = smooth(0.4, HIT2 + 0.03, t);
    const pitch = lerp(lerp(-2.95, -0.5, chop) - 0.2 * rec, -1.55, wind);
    const yaw = wind > 0 ? lerp(lerp(0, 1.05, wind), -1.15, slash) : 0;
    p.armR = [pitch, yaw, 0.1 + 0.25 * wind * (1 - slash)];
    p.armL = [lerp(-0.4, -0.9, chop), 0, lerp(0.6, 0.3, chop)];
    p.body = [lerp(-0.12, 0.28, chop) - 0.1 * wind, lerp(0.45, -0.1, chop) + lerp(0.5, -0.55, slash) * wind, 0];
    p.head = [lerp(-0.1, 0.12, chop), -p.body[1] * 0.6, 0];
    p.legR = [-0.45, 0, 0.05]; p.legL = [0.4, 0, 0.05]; p.hip = -0.12;
    return { pose: p, face: Math.abs(t - HIT1) < 0.16 || Math.abs(t - HIT2) < 0.14 ? 'surprise' : 'open', lift: 0 };
  }
  const k = raise(t), jump = Math.sin(clamp((t - WAR) / 0.42) * Math.PI) * 0.35;
  const q = lerpPose(POSES.stand(t), POSES.cheer(t, 0.4), k); q.armR = [lerp(-0.5, -3.0, k), 0, 0.2]; q.armL = [lerp(-0.3, -2.6, k), 0, 0.45];
  return { pose: q, face: k > 0.5 ? 'surprise' : 'open', lift: jump };
}

function crowdAt(i: number, t: number) {
  const c = i % CROWD.cols, r = Math.floor(i / CROWD.cols), small = hash3(i, 2, 9) < 0.18;
  const x = CROWD.x0 + c * CROWD.dx + (hash3(i, 1, 1) - 0.5) * 0.5, z = CROWD.z0 + r * CROWD.dz + (hash3(i, 3, 1) - 0.5) * 0.4;
  const lag = (hash3(i, 5, 2) - 0.5) * 0.05, th = thrust(t + lag), k = raise(t + lag * 0.6), jump = Math.sin(clamp((t + lag - WAR) / 0.4) * Math.PI) * 0.4 * (0.6 + hash3(i, 8, 8) * 0.6);
  const p = POSES.stand(t + i);
  p.armR = [lerp(-0.75, -1.55, th), 0.05, 0.08]; p.armL = [lerp(-0.85, -1.2, th), -0.3, 0.25];
  p.body = [0.04 + 0.2 * th, 0.12 * th, 0]; p.legR = [-0.55 * th, 0, 0.04]; p.legL = [0.35 * th, 0, 0.04]; p.hip = -0.1 * th;
  p.head = [0.05 * th, 0, 0];
  if (k > 0) { const q = lerpPose(p, POSES.cheer(t + i, 0.6), k); q.armR = [lerp(p.armR[0], -2.95 + (hash3(i, 4, 4) - 0.5) * 0.3, k), 0, 0.15]; Object.assign(p, q); }
  return { pl: { p: [x, G + 1 + jump * k, z] as V3, yaw: Math.PI + (hash3(i, 6, 3) - 0.5) * 0.12, scale: small ? 0.72 : 1 } as Placement, pose: p };
}

export default class Hook extends VoxelStage {
  private kid!: VoxelCharacter; private scratcher!: VoxelCharacter; private lookouts: VoxelCharacter[] = [];
  private crowd!: VoxelCrowd; private weapons!: CrowdWeapons; private members: CrowdMember[] = [];
  private newMark!: THREE.Mesh;

  protected async build() {
    this.look = LOOK_FRONT; this.defaultAperture = 0;
    const town = buildTown();
    this.addGrid(town, { light: { field: LightField.fromGrids([town], {}) } });
    // training dummy (wobbles on hits)
    const dummy = this.addPiece((wt) => {
      const a = 0.42 * Math.exp(-Math.max(0, wt - HIT1) * 7) * Math.sin(Math.max(0, wt - HIT1) * 26) * (wt > HIT1 ? 1 : 0), b = 0.38 * Math.exp(-Math.max(0, wt - HIT2) * 7) * Math.sin(Math.max(0, wt - HIT2) * 24) * (wt > HIT2 ? 1 : 0);
      return { p: [DUMMY.x, G + 1, DUMMY.z], q: qMul(qAxis([1, 0, 1], -a), qAxis([1, 0, -1], b)), s: 1 };
    });
    { const inner = new THREE.Group(); inner.position.set(-0.5, 0, -0.5); dummy.group.add(inner); this.addGrid(buildDummy(), { constLight: [15, 0], parent: inner }); }
    // the sheep (MC scale: ~1.3 blocks tall, built from boxes): grazes, lifts its head and stares at the lens on "never... come."
    const wool = pixTex(8, (x, y) => { const v = 232 + Math.round((hash3(x, y, 3) - 0.5) * 30); return [v, v, v - 6]; });
    const face = pixTex(8, (x, y) => (y <= 1 ? [236, 234, 228] : y === 3 && (x === 1 || x === 6) ? [255, 255, 255] : y === 3 && (x === 2 || x === 5) ? [24, 18, 16] : y === 6 && x >= 3 && x <= 4 ? [196, 140, 136] : [200, 188, 172]));
    const wm = new THREE.MeshLambertMaterial({ map: wool }), skinM = new THREE.MeshLambertMaterial({ color: 0xc8bcaa }), fm = new THREE.MeshLambertMaterial({ map: face });
    const sheep = this.addPiece((wt) => ({ p: [SHEEP.x, G + 1, SHEEP.z], q: qAxis([0, 1, 0], SHEEP_YAW), s: 1 }));
    sheep.group.add(box(0.95, 0.85, 1.35, 0, 0.98, 0, wm));
    for (const [x, z] of [[-0.3, 0.45], [0.3, 0.45], [-0.3, -0.45], [0.3, -0.45]] as const) sheep.group.add(box(0.26, 0.6, 0.26, x, 0.3, z, skinM));
    const head = this.addPiece((wt) => { const up = smooth(LIFT, LIFT + 0.16, wt), chew = Math.sin(wt * 11) * 0.05; const off = qAxis([0, 1, 0], SHEEP_YAW); const neck = poseApply({ p: [SHEEP.x, G + 1, SHEEP.z], q: off, s: 1 }, [0, 1.2, 0.62]); return { p: neck, q: qMul(off, qAxis([1, 0, 0], lerp(1.05, -0.08, up) + chew * (1 - up) + chew * 0.3 * up)), s: 1 }; });
    { const hb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.55), [skinM, skinM, skinM, skinM, fm, skinM]); hb.position.set(0, 0.05, 0.3); hb.castShadow = true; head.group.add(hb, box(0.6, 0.24, 0.5, 0, 0.32, 0.22, wm), box(0.58, 0.42, 0.22, 0, 0.1, 0.0, wm), box(0.12, 0.08, 0.2, -0.3, 0.12, 0.2, skinM), box(0.12, 0.08, 0.2, 0.3, 0.12, 0.2, skinM)); }
    // characters
    this.kid = new VoxelCharacter(KID_SKIN, 3); this.kid.hold(sword()); this.S.add(this.kid.root); this.kid.u.uRim.value = 0.08;
    this.scratcher = new VoxelCharacter(GUARD_SKIN, 5); this.scratcher.hold(dagger()); this.S.add(this.scratcher.root);
    LOOKOUTS.forEach((_, i) => { const c = new VoxelCharacter(i ? GUARD_SKIN : { ...GUARD_SKIN, top: 0xc8302a, top2: 0x9a2018 }, 7 + i); c.hold(uprightSpear()); this.S.add(c.root); this.lookouts.push(c); });
    // the drilling square
    const n = CROWD.cols * CROWD.rows;
    for (let i = 0; i < n; i++) this.members.push({ at: (t) => crowdAt(i, t), skin: Math.floor(hash3(i, 7, 7) * CROWD_SKINS.length), sky: 1 });
    this.crowd = new VoxelCrowd(this.members, CROWD_SKINS); this.crowd.u.uRim.value = 0.06; this.S.add(this.crowd.group);
    const kinds = this.members.map((m) => (m.skin === 1 ? 2 : m.skin === 4 ? 1 : 0));
    this.weapons = new CrowdWeapons(this.members, kinds); this.S.add(this.weapons.group);
    // ~17,000 tallies scratched into the inner face of the wall (1 MC texel = 2 px), plus the newest one drawn live
    this.S.add(this.tallyPlane());
    this.newMark = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.42, 0.02).translate(0, -0.21, 0), new THREE.MeshLambertMaterial({ color: 0x1e1814 }));
    this.newMark.position.set(HX, G + 2.62, TALLY.z + 0.004); this.S.add(this.newMark);
    // particles: hay on both hits, drill dust, scratch sparks, morning dust motes
    for (const [t, dir] of [[HIT1, [0.4, 0.5, -0.6]], [HIT2, [-0.7, 0.4, -0.3]]] as const) {
      this.fx.burst([DUMMY.x, G + 3.0, DUMMY.z], t, 140, PK.BIT, { speed: 7, dir: dir as any, spread: 0.6, life: 0.9, size: 0.09, col: [0.95, 0.78, 0.3], gain: 1.2 });
      this.fx.burst([DUMMY.x, G + 3.0, DUMMY.z], t, 40, PK.SPARK, { speed: 9, dir: dir as any, spread: 0.5, life: 0.25, size: 0.07, col: [1, 0.9, 0.6], gain: 5 });
    }
    for (const t0 of THRUSTS) for (let c = 0; c < CROWD.cols; c += 2) this.fx.burst([CROWD.x0 + c * CROWD.dx, G + 1.1, CROWD.z0 - 0.4], t0 + 0.02, 6, PK.PUFF, { speed: 1.2, dir: [0, 0.4, -1], spread: 0.6, life: 0.6, size: 0.35, col: [0.85, 0.75, 0.6], gain: 0.7 });
    for (let k = 0; k < 7; k++) this.fx.burst([HX, G + 2.6 - k * 0.06, TALLY.z + 0.05], SCRATCH + k * 0.035, 14, PK.SPARK, { speed: 3.5, dir: [0.3, 0.2, 1], spread: 0.7, life: 0.3, size: 0.05, col: [1, 0.8, 0.45], gain: 6 });
    this.fx.field(PK.DUST, 900, [70, 30, 70], [1, 0.9, 0.7], 1.4, 0.05);
    this.doodlesSetup();
  }

  private tallyPlane() {
    const wB = TALLY.x1 - TALLY.x0, hB = TALLY.y1 - TALLY.y0, px = 32, cv = document.createElement('canvas'); cv.width = wB * px; cv.height = Math.round(hB * px);
    const c = cv.getContext('2d')!, T = 2, gw = 13 * T, rh = 9 * T;
    const sx = (HX - TALLY.x0) * px, sy = cv.height - (G + 2.62 - TALLY.y0) * px; // keep the newest row's end clear for the live mark
    for (let y = 2 * T, row = 0; y + 7 * T < cv.height; y += rh, row++) for (let x = T * 2, col = 0; x + gw < cv.width; x += gw, col++) {
      if (y > sy - 4 * T && x > sx - gw * 0.4) continue;
      const j = (a: number, b: number) => (hash3(row, col, a) - 0.5) * b, age = y / cv.height;
      c.fillStyle = `rgba(${28 + age * 10},${24 + age * 8},${22 + age * 6},${0.78 + hash3(row, col, 9) * 0.18})`;
      for (let k = 0; k < 4; k++) c.fillRect(Math.round(x + k * 3 * T + j(k, 2)), Math.round(y + j(k + 5, 3)), T, Math.round(6 * T + j(k + 9, 3)));
      c.save(); c.translate(x - T, y + 5 * T); c.rotate(-0.42 + j(20, 0.12)); c.fillRect(0, 0, 12.5 * T, T); c.restore();
    }
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wB, hB), new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.35 }));
    m.position.set((TALLY.x0 + TALLY.x1) / 2, (TALLY.y0 + TALLY.y1) / 2, TALLY.z); m.receiveShadow = true; return m;
  }

  // ---------------------------------------------------------------- 2D layer: smears, impact, captions, counter
  private kidState(t: number) { const k = kidPose(t), yaw = KYAW; return { pl: { p: [KID.x, G + 1 + k.lift, KID.z] as V3, yaw }, ...k }; }
  private bladePts(t: number): [V3, V3] { const s = this.kidState(t), A = partPoses(s.pl, s.pose).armR; return [poseApply(A, [0, -11 - 0.25 * 16, 0]), poseApply(A, [0, -11 - 1.68 * 16, 0])]; }
  private doodlesSetup() {
    const D = this.doodles, push = (t0: number, t1: number, draw: (c: CanvasRenderingContext2D, t: number, P: (a: any, t: number) => [number, number, number] | null, k: number) => void, tail = 0) => (D.items as any[]).push({ t0, t1, tail, draw });
    // anime smear behind the blade: a tapered white ribbon from the last ~0.09 s of hilt / tip positions
    for (const [a, b] of [[-0.12, HIT1 + 0.05], [0.4, HIT2 + 0.06]] as const) push(a, b, (c, t, P) => {
      const N = 9, hilt: [number, number][] = [], tip: [number, number][] = [];
      for (let i = 0; i < N; i++) { const tt = Math.max(a, t - 0.07 * (i / (N - 1))); const [h, p] = this.bladePts(tt); const ph = P(h, t), pp = P(p, t); if (!ph || !pp) return; hilt.push([ph[0], ph[1]]); tip.push([pp[0], pp[1]]); }
      const fade = 1 - smooth(b - 0.05, b, t);
      for (let i = 0; i < N - 1; i++) { c.globalAlpha = fade * Math.pow(1 - i / (N - 1), 1.6) * 0.62; c.fillStyle = i < 2 ? '#ffffff' : '#fff3c8'; c.beginPath(); c.moveTo(...tip[i]!); c.lineTo(...tip[i + 1]!); c.lineTo(...hilt[i + 1]!); c.lineTo(...hilt[i]!); c.closePath(); c.fill(); }
      c.globalAlpha = fade * 0.9; c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); tip.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke();
    });
    // hit sparks: ink star bursts at the contacts
    for (const t0 of [HIT1, HIT2]) D.halftoneRing([DUMMY.x, G + 3, DUMMY.z], t0, 0.28, 260, { color: '#fff4d0' });
    // WAR: impact frame, shock ring from the square, speed lines
    D.impact(WAR, 0.1, [0.5, 0.52]);
    D.halftoneRing([0, G + 2.5, CROWD.z0 + 6], WAR + 0.06, 0.5, 900, { color: '#ffe8a0' });
    D.speedLines(WAR + 0.08, 1.98, [0.5, 0.5], { n: 80, inner: 0.42, color: '#ffffff' });
    D.speedLines(CLIMB + 0.05, 3.35, [0.5, 0.02], { n: 70, inner: 0.5, color: '#ffffff', alpha: 0.8 });
    // the counter: DAY 1 -> DAY 109,573 while the camera climbs
    push(CLIMB + 0.05, SH.E, (c, t, _P, k) => {
      const u = easeOutCubic(clamp((t - CLIMB - 0.05) / 1.05)), n = Math.max(1, Math.round(109573 * u * u)), land = t - (CLIMB + 1.1), pop = land > 0 ? 1 + 0.35 * Math.exp(-land * 10) * Math.cos(land * 34) : 1;
      const s = (W / 1080) * 104 * pop; c.save(); c.translate(W / 2, H * 0.205); c.globalAlpha = k;
      c.font = `900 ${s * 0.42}px "Arial Black", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = s * 0.11; c.strokeStyle = '#140c0c'; c.strokeText('DAY', 0, -s * 0.62); c.fillStyle = '#ffffff'; c.fillText('DAY', 0, -s * 0.62);
      c.font = `900 ${s}px "Arial Black", Impact, sans-serif`; c.lineWidth = s * 0.16; c.strokeText(n.toLocaleString('en-US'), 0, 0); c.fillStyle = '#ffd23f'; c.shadowColor = '#ffb020'; c.shadowBlur = 16; c.fillText(n.toLocaleString('en-US'), 0, 0); c.restore();
    });
    // captions: one word at a time, lower middle, bold white with a thick dark outline; keywords gold and bigger
    WORDS.forEach(([t0, w, key], i) => {
      const t1 = i + 1 < WORDS.length ? WORDS[i + 1]![0] : END;
      push(t0, t1, (c, t) => {
        const age = t - t0, pop = 1 + 0.28 * Math.exp(-age * 22), base = (W / 1080) * (key ? 132 : 108), s = base * pop, shake = key && w === 'WAR.' ? Math.exp(-age * 6) * 9 : 0;
        c.save(); c.translate(W / 2 + (hash3(Math.floor(t * 30), 1, 1) - 0.5) * shake, H * 0.62 + (hash3(Math.floor(t * 30), 2, 1) - 0.5) * shake);
        c.font = `900 ${s}px "Arial Black", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.lineWidth = s * 0.2; c.strokeStyle = '#120a08'; c.strokeText(w, 0, 0); c.fillStyle = key ? '#ffd23f' : '#ffffff'; c.fillText(w, 0, 0); c.restore();
      });
    });
  }

  protected override lookAt(t: number): Look { return t < SH.D ? LOOK_FRONT : t < SH.E ? LOOK_WALL : LOOK_MEADOW; }

  protected override update(t: number) {
    const k = this.kidState(t); this.kid.set(k.pl, k.pose); this.kid.setFace(k.face);
    // the scratcher: draws one more mark down the wall (SCRATCH .. +0.25), then looks up at the wall
    const dr = smooth(SCRATCH - 0.04, SCRATCH + 0.24, t), sp = POSES.stand(t);
    sp.armR = [lerp(-1.62, -1.28, dr), 0.08, 0.05]; sp.armL = [-0.2, 0, 0.12]; sp.body = [0.12, 0.08, 0]; sp.head = [lerp(0.2, -0.55, smooth(2.62, 2.85, t)), 0.1, 0];
    this.scratcher.set({ p: [SCRATCHER.x, G + 1, SCRATCHER.z], yaw: Math.PI }, sp);
    this.newMark.scale.y = Math.max(0.001, dr);
    LOOKOUTS.forEach((L, i) => { const p = POSES.stand(t + i * 2); p.armR = [-0.32, 0, 0.08]; p.head = [i ? 0.08 : 0, i ? 0.32 * smooth(5.0, 5.25, t) : -0.22 * smooth(5.05, 5.3, t), 0]; this.lookouts[i]!.set({ p: [L.x, WTOP + 1, L.z], yaw: Math.PI + (i ? -0.08 : 0.1) }, p); });
    this.crowd.update(t, t); this.weapons.update(t);
  }

  protected shot(t: number): Shot {
    const kp: V3 = [KID.x, G + 2.2, KID.z];
    if (t < SH.B) { // A: low close-up of the kid mid-swing at the dummy, pushing in
      const u = t / SH.B, f: V3 = [Math.sin(KYAW), 0, Math.cos(KYAW)], sd: V3 = [f[2], 0, -f[0]], at = (a: number, b: number, h: number): V3 => [KID.x + f[0] * a + sd[0] * b, G + h, KID.z + f[2] * a + sd[2] * b];
      const k = camTrack([{ t: 0, p: at(1.05, A_SIDE * 3.3, 1.3), l: at(0.72, 0, 2.15), fov: 50, roll: -0.06 }, { t: SH.B, p: at(1.0, A_SIDE * 2.9, 1.35), l: at(0.72, 0, 2.2), fov: 48, roll: 0.02 }], t);
      const shake = Math.exp(-Math.max(0, t - HIT1) * 12) * (t > HIT1 ? 0.05 : 0) + Math.exp(-Math.max(0, t - HIT2) * 12) * (t > HIT2 ? 0.05 : 0);
      void u; return { ...k, p: [k.p[0] + Math.sin(t * 97) * shake, k.p[1] + Math.cos(t * 83) * shake, k.p[2]], aperture: 2.2, focus: Math.hypot(k.p[0] - kp[0], k.p[2] - kp[2]), shadowAt: kp, shadowExt: 30 };
    }
    if (t < SH.C) { // B: low dolly along the front row as they thrust
      const k = camTrack([{ t: SH.B, p: [9.0, G + 2.25, CROWD.z0 - 3.0], l: [3.0, G + 2.1, CROWD.z0 + 2.2], fov: 48 }, { t: SH.C, p: [4.4, G + 2.35, CROWD.z0 - 2.7], l: [-1.6, G + 2.1, CROWD.z0 + 2.4], fov: 46 }], t);
      const bump = Math.max(...[0.95, 1.3].map((t0) => pulse(t, t0, 0.04, 0.03, 0.12))) * 0.25;
      return { ...k, p: [k.p[0], k.p[1], k.p[2] + bump], aperture: 1.6, focus: 4.6, shadowAt: [3, G, CROWD.z0 + 5], shadowExt: 34 };
    }
    if (t < SH.D) { // C: high from above the gate: everyone raises weapons on WAR (FOV punch + shake)
      const punch = smooth(WAR, WAR + 0.1, t), over = Math.exp(-Math.max(0, t - WAR - 0.1) * 10) * Math.sin(Math.max(0, t - WAR - 0.1) * 30) * (t > WAR + 0.1 ? 1 : 0);
      const fov = lerp(58, 46, punch) + over * 2.5, sh = (t > WAR ? Math.exp(-(t - WAR) * 7) : 0) * 0.35;
      const p: V3 = [lerp(0.6, 0.2, (t - SH.C) / 0.66) + Math.sin(t * 91) * sh, G + 13 + Math.cos(t * 77) * sh, CROWD.z0 - 9 + (t - SH.C) * 1.5];
      return { p, l: [0, G + 2.2, CROWD.z0 + 5.5], fov, roll: Math.sin(t * 63) * sh * 0.05, aperture: 0, shadowAt: [0, G, CROWD.z0 + 6], shadowExt: 40 };
    }
    if (t < SH.E) { // D: the newest tally, then rocket up the wall of tallies
      const x = SCRATCHER.x, k = camTrack([
        { t: SH.D, p: [HX + 2.3, G + 2.95, TALLY.z + 1.75], l: [HX - 0.1, G + 2.35, TALLY.z], fov: 34 },
        { t: CLIMB, p: [HX + 2.15, G + 3.05, TALLY.z + 1.95], l: [HX - 0.1, G + 2.45, TALLY.z], fov: 36 },
        { t: CLIMB + 0.6, p: [x + 3, G + 16, TALLY.z + 7], l: [x + 1, G + 19, TALLY.z], fov: 50 },
        { t: SH.E, p: [x + 3, G + 20, TALLY.z + 15], l: [x + 6, G + 18, TALLY.z], fov: 58 },
      ], t);
      return { ...k, aperture: t < CLIMB ? 1.2 : 0, focus: 2.4, shadowAt: [x + 8, G + 14, TALLY.z], shadowExt: 50 };
    }
    // E: over the lookouts' shoulders toward the empty meadow; slow push
    if (t >= SH.F) { // F: the sheep, close and low in the grass; it lifts its head and stares at the lens on "never... come."
      const u = (t - SH.F) / (END - SH.F), e = 1 - Math.pow(1 - u, 2), fw: V3 = [Math.sin(SHEEP_YAW), 0, Math.cos(SHEEP_YAW)], hd: V3 = [SHEEP.x + fw[0] * 0.75, G + 2.0, SHEEP.z + fw[2] * 0.75];
      const d = lerp(2.5, 2.05, e), side = 0.45;
      return { p: [hd[0] + fw[0] * d + fw[2] * side, G + 1.75, hd[2] + fw[2] * d - fw[0] * side], l: [hd[0], hd[1] - 0.15, hd[2]], fov: 40, aperture: 2.4, focus: d, shadowAt: hd, shadowExt: 12 };
    }
    const u = (t - SH.E) / (SH.F - SH.E), e = 1 - Math.pow(1 - u, 2);
    return { p: [lerp(0.25, 0.2, e), WTOP + lerp(4.1, 3.9, e), lerp(WZ0 + 3.6, WZ0 + 2.9, e)], l: [lerp(2.4, 3.2, e), G + 15, -130], fov: lerp(56, 50, e), aperture: 0.6, focus: Math.abs(SHEEP.z - WZ1), shadowAt: [0, WTOP, WZ0], shadowExt: 40 };
  }
}
void WZ0;

// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
