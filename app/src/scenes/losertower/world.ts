// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// losertower world (PURE: no DOM / WebGL, so voxqa can import it). Composes the whole 30 s set from the engine voxel
// subsystem: river-valley terrain to the horizon (+ coarse far ring), the city, the plaza, Kit's rooftop, the deco
// tower (built from the city's roofs by flights, fractured into rigid pieces that topple in slow motion and shatter
// into a heart-shaped rubble pile), the four lyric treatments, characters, crowds and the one-take camera.
import { Grid } from '../../engine/voxel/core/grid';
import { B, FLOWERS } from '../../engine/voxel/core/blocks';
import { LightField, type LightSrc } from '../../engine/voxel/core/light';
import { PATH, type Flight, randAxis, fracture, topplePose, solveImpact, samplePoints, rubbleFlights, heartMound, timeRemap, matchCells, type Debris, type Topple } from '../../engine/voxel/core/choreo';
import { type V3, type Pose, hash2, hash3, rng, clamp, smooth, qAxis, qSlerp, poseApply, norm, sub, add, scale, easeInOutCubic } from '../../engine/voxel/core/math';
import { POSES, lerpPose, type Pose as RigPose, type Placement } from '../../engine/voxel/core/rig';
import { layoutLine, letterFlights, windowWords, frameYaw, cellWorld, wordWindow, type LLine } from '../../engine/voxel/core/lyrics';
import { heightField, fillTerrain, scatter, coarseTerrain, biomeTint, riverDist, type Biome } from '../../engine/voxel/gen/terrain';
import { buildCity } from '../../engine/voxel/gen/city';
import { decoTower2 } from '../../engine/voxel/gen/skyscraper2';
import { tree } from '../../engine/voxel/gen/trees';
import { ravine } from '../../engine/voxel/gen/cave';
import { island } from '../../engine/voxel/gen/island';
import { stall } from '../../engine/voxel/gen/buildings';
import { pick, PALETTES } from '../../engine/voxel/gen/palette';
import { cine, spline, type Shot } from '../../engine/voxel/core/cine';
import { bookshelfWall, bed, rug, lamp, candles, plantPot } from '../../engine/voxel/gen/interior';
import { camTrack, type CamKey } from '../../engine/voxel/core/camera';
import type { CamSample, WordProbe } from '../../engine/voxel/core/qa';

// ---------------------------------------------------------------- measured song map (app/public/data/losertower)
export const T = { start: 57.33, hit: 58.77, bar: 2.8915, beat: 0.72289, rise0: 59.25, ride1: 70.3, dive: 73.25, snap: 82.07, slow1: 83.19, groove: 86.08, end: 87.69 };
export const L_IDX = { L6: 6, L7: 7, L8: 8, L9: 9 };
export const G = 40;
const RIVER: [number, number][] = [[-900, 150], [-420, 170], [-220, 175], [0, 168], [200, 180], [420, 165], [900, 190]];
export const PLAZA = { x0: -140, z0: -60, x1: 64, z1: 112 };
export const KITROOF = { x0: 108, z0: 46, x1: 136, z1: 76 };
export const TW = { cx: 0, cz: 0, half: 20, height: 170 };
export const RAV: [number, number][] = [[56, 92], [26, 96], [-8, 90], [-46, 95], [-112, 90]];
export const HEART = { c: [-78, 6] as [number, number], r: 46, h: 16 };
export const worldTime = timeRemap([{ t0: T.snap, t1: T.slow1, rate: 0.25 }]);
export const WT_SNAP = T.snap;

export interface Piece { grid: Grid; pose: (wt: number) => Pose; shatter: number; crown: boolean }
export interface World {
  terrain: Grid; far: Grid; city: Grid; plaza: Grid; stump: Grid; pieces: Piece[]; platform: Grid; deskToys: Grid;
  snow: Grid; cityLight: LightField; towerLight: LightField;
  roofSpan: Map<string, number>; towerSpan: Map<string, [number, number]>; litWin: Map<string, [number, number]>;
  flights: Flight[]; l6Flights: Flight[]; l8Flights: Flight[]; l6Group: (t: number) => V3; deskOrigin: V3;
  tint: (x: number, z: number) => [number, number, number];
  tower: ReturnType<typeof decoTower2>; globe: { c: V3; r: number; inner: V3; innerR: number };
  kit: (t: number) => { pl: Placement; pose: RigPose; grounded: boolean; visible: boolean };
  mira: (t: number) => { pl: Placement; pose: RigPose; grounded: boolean; visible: boolean };
  platformPose: (wt: number) => Pose; crownPose: (wt: number) => Pose;
  crowdA: { at: (t: number) => { pl: Placement; pose: RigPose }; skin: number }[];
  crowdB: { at: (t: number) => { pl: Placement; pose: RigPose }; skin: number; lantern: number }[];
  blueprint: { min: V3; max: V3; t0: number; out: number }[];
  impacts: { p: V3; t: number }[];
  cam: (t: number) => CamSample & { aperture?: number; focus?: number; shadowExt?: number };
  deckEnd: V3;
  cave: Grid; caveLights: LightSrc[]; l6WallFlights: Flight[]; sky: Grid; skyFlights: Flight[]; cuts: number[]; tCross: number;
  probes: WordProbe[];
  lanterns: V3[];
}

const KEYED = <K extends { t: number }>(keys: K[]) => keys;
/** hermite on arbitrary V3 keys */
function v3track(keys: { t: number; p: V3 }[], t: number): V3 { return camTrack(keys.map((k) => ({ t: k.t, p: k.p, l: [0, 0, 0] as V3, fov: 0 })), t).p; }

export function compose(lines: LLine[]): World {
  const r = rng(2026);
  // ================================================================ terrain + far ring
  const height = heightField({
    seed: 4, base: G, water: G - 1,
    hills: { amp: 7, scale: 90 },
    mountains: { c: [0, -40], r0: 300, r1: 760, amp: 170, scale: 110 },
    rivers: [{ path: RIVER, width: 11, depth: 4, bank: 7 }],
    flats: [{ rect: [-250, -250, 250, 150], h: G, blend: 18 }],
  });
  const biome = (x: number, z: number, h = Math.floor(height(x, z))): Biome => {
    const rd = riverDist(x, z, RIVER);
    if (rd < 19) return 'riverbank';
    if (h > G + 95) return 'snowy';
    if (h > G + 45) return 'taiga';
    if (z > 190) return hash2(Math.floor(x / 70), Math.floor(z / 70), 3) < 0.55 ? 'cherry' : 'flowers';
    if (Math.abs(x) < 250 && z > -250 && z < 150) return 'park';
    const n = hash2(Math.floor(x / 90), Math.floor(z / 90), 7);
    return n < 0.3 ? 'forest' : n < 0.55 ? 'birch' : n < 0.75 ? 'cherry' : 'meadow';
  };
  const terrain = new Grid('terrain');
  const R = 300;
  const inCity = (x: number, z: number) => x >= -250 && x <= 250 && z >= -250 && z <= 150;
  fillTerrain(terrain, { rect: [-R, -R, R, R], height, biome, water: G - 1, depth: 5, snowLine: G + 110, skip: (x, z) => inCity(x, z) });
  scatter(terrain, { rect: [-R, -R, R, R], height, biome, water: G - 1, seed: 9, skip: (x, z) => inCity(x, z), treeScale: 1.1 });
  const far = coarseTerrain({ rect: [-1500, -1500, 1500, 1500], scale: 4, height, biome: (x, z, h) => biome(x, z, h), hole: [-R + 8, -R + 8, R - 8, R - 8], water: G - 1, snowLine: G + 110, trees: 1.3 });
  // ================================================================ city + plaza + Kit's rooftop
  const city = new Grid('city');
  const toLot = (x: number, z: number) => Math.hypot(x, z);
  const cityOut = buildCity(city, {
    rect: [-250, -250, 250, 150], ground: G, seed: 31, lot: 24, road: 7,
    skip: (x, z) => (x >= PLAZA.x0 && x <= PLAZA.x1 && z >= PLAZA.z0 && z <= PLAZA.z1) || (x >= KITROOF.x0 && x <= KITROOF.x1 && z >= KITROOF.z0 && z <= KITROOF.z1),
    park: (x, z) => hash2(Math.floor(x / 31), Math.floor(z / 31), 5) < 0.1,
    floors: (x, z) => { const d = toLot(x, z), sl = Math.abs(x * 0.45 - z * 0.89) < 34 && x > 20 && z > 0; if (sl) return [1, 3]; return d < 120 ? [5, 15] : d < 190 ? [3, 8] : [2, 5]; },
    ignite: (x, z) => T.start + 0.1 + clamp((260 - toLot(x, z)) / 200) * 1.25,
    litChance: 0.42, style: 'medieval',
  });
  // plaza: paving rings, planters with cherry trees, lanterns
  const plaza = new Grid('plaza');
  for (let x = PLAZA.x0; x <= PLAZA.x1; x++) for (let z = PLAZA.z0; z <= PLAZA.z1; z++) {
    const d = Math.hypot(x, z), ring = Math.floor(d / 3) % 4;
    const id = d < 30 ? B.polished_andesite! : ring === 0 ? B.deco_gold! : ring === 2 ? B.stone_bricks! : B.smooth_stone!;
    plaza.set(x, G, z, d < 30 ? id : (x + z) % 9 === 0 ? B.polished_andesite! : id); plaza.set(x, G - 1, z, B.stone!); plaza.set(x, G - 2, z, B.stone!);
  }
  const plazaLights: LightSrc[] = [];
  for (let x = PLAZA.x0 + 4; x <= PLAZA.x1 - 4; x += 12) for (const z of [PLAZA.z0 + 3, PLAZA.z1 - 3]) {
    plaza.set(x, G + 1, z, B.grass!); for (let y = G + 1; y <= G + 4; y++) plaza.set(x, y, z, y === G + 4 ? B.lantern! : B.dark_iron_fence!);
    plazaLights.push({ x, y: G + 4, z, level: 15, t0: T.start + 1.3 });
  }
  for (let x = -44; x <= 44; x += 11) for (const z of [36, 63]) { for (let y = G + 1; y <= G + 4; y++) plaza.set(x, y, z, y === G + 4 ? B.lantern! : y === G + 1 ? B.polished_blackstone_wall! : B.dark_iron_fence!); plazaLights.push({ x, y: G + 4, z, level: 15 }); }
  for (const [px, pz] of [[-100, -40], [-100, 95], [40, 95], [40, -45], [-30, -48], [-120, 30], [30, 80], [-10, 74], [-40, 68], [-24, 68], [24, 68], [40, 68]] as const) { for (let x = px - 2; x <= px + 2; x++) for (let z = pz - 2; z <= pz + 2; z++) { plaza.set(x, G + 1, z, Math.abs(x - px) === 2 || Math.abs(z - pz) === 2 ? B.deco_stone! : B.grass!); if (Math.abs(x - px) < 2 && Math.abs(z - pz) < 2 && (x + z) % 2) plaza.set(x, G + 2, z, B.pink_petals!); } tree(plaza, 'cherry', px, G + 2, pz, { size: 1.25, seed: px * 7 + pz }); }
  // lantern market street on the east plaza (stalls, bunting, hanging lanterns); B shows it in snow at night
  const MK = { x0: 38, x1: 58, z0: -52, z1: 22 }, mr = rng(77), WOOLS = ['red', 'yellow', 'light_blue', 'lime', 'pink', 'orange', 'white', 'magenta'];
  for (let x = MK.x0 - 1; x <= MK.x1 + 1; x++) for (let z = MK.z0; z <= MK.z1; z++) { plaza.set(x, G, z, pick(PALETTES.medieval!, 'path', x, G, z, 21)); for (let y = G + 1; y <= G + 8; y++) plaza.set(x, y, z, 0); }
  for (let z = MK.z0 + 3; z <= MK.z1 - 3; z += 6) { stall(plaza, MK.x0 + 1, z, G + 1, 0, mr, WOOLS[Math.floor(mr() * 8)]!); stall(plaza, MK.x1 - 1, z, G + 1, 1, mr, WOOLS[Math.floor(mr() * 8)]!); }
  const marketLights: LightSrc[] = [];
  for (let z = MK.z0 + 6; z <= MK.z1 - 6; z += 9) {
    for (const x of [MK.x0 - 1, MK.x1 + 1]) for (let y = G + 1; y <= G + 6; y++) plaza.set(x, y, z, B.spruce_fence!);
    for (let x = MK.x0; x <= MK.x1; x++) plaza.set(x, G + 6, z, B[`${WOOLS[(x + z + 40) % 8]}_wool`]!);
    for (const x of [MK.x0 + 4, 48, MK.x1 - 4]) { plaza.set(x, G + 5, z, B.chain!); plaza.set(x, G + 4, z, B.lantern!, 1); marketLights.push({ x, y: G + 4, z, level: 15, t0: T.start + 1.1 }); }
  }
  // the lush ravine under the plaza: an enclosed world reached through a crack in the paving
  const cave = new Grid('cave');
  ravine(cave, { path: RAV, y0: G - 34, y1: G - 2, width: 9, mass: [-126, 70, 63, 114], seed: 6 });
  for (let x = -126; x <= 63; x++) for (let z = 70; z <= 114; z++) if (riverDist(x + 0.5, z + 0.5, RAV) < 7 && !cave.get(x, G - 3, z)) for (let y = G - 2; y <= G + 4; y++) { plaza.set(x, y, z, 0); city.set(x, y, z, 0); }
  const caveLights: LightSrc[] = [];
  cave.each((x, y, z, id) => { if (id === B.cave_vines_lit) caveLights.push({ x, y, z, level: 12 }); else if (id === B.lantern) caveLights.push({ x, y, z, level: 15 }); else if (id === B.glow_lichen) caveLights.push({ x, y, z, level: 7 }); });
  // Kit's rooftop: a 5-floor brick block with a roof garden
  const kr = KITROOF, roofY = G + 1 + 9 * 4;
  for (let x = kr.x0 + 2; x <= kr.x1 - 2; x++) for (let z = kr.z0 + 2; z <= kr.z1 - 2; z++) for (let y = G + 1; y <= roofY; y++) {
    const e = x === kr.x0 + 2 || x === kr.x1 - 2 || z === kr.z0 + 2 || z === kr.z1 - 2, ly = (y - G - 1) % 4;
    if (y === roofY) { city.set(x, y, z, e ? B.stone_bricks! : B.grass!); continue; }
    if (!e) continue;
    city.set(x, y, z, (ly === 1 || ly === 2) && (x + z) % 3 && !(Math.abs(x - (kr.x0 + 2)) < 1e-9 && Math.abs(z - (kr.z0 + 2)) < 1e-9) ? (hash3(x, y, z) < 0.5 ? B.window_warm! : B.window_dark!) : B.bricks!);
  }
  for (let x = kr.x0 + 2; x <= kr.x1 - 2; x++) for (let z = kr.z0 + 2; z <= kr.z1 - 2; z++) { const e = x === kr.x0 + 2 || x === kr.x1 - 2 || z === kr.z0 + 2 || z === kr.z1 - 2; if (e) city.set(x, roofY + 1, z, B.stone_bricks_wall!); else { const v = hash3(x, roofY, z); if (v < 0.35) city.set(x, roofY + 1, z, B.short_grass!); else if (v < 0.55) city.set(x, roofY + 1, z, B[FLOWERS[Math.floor(hash3(z, x, 3) * FLOWERS.length)]!]!); else if (v < 0.7) city.set(x, roofY + 1, z, B.pink_petals!); } }
  tree(city, 'cherry', kr.x1 - 7, roofY + 1, kr.z0 + 7, { size: 1.2, seed: 5 });
  for (const [lx, lz] of [[kr.x0 + 4, kr.z1 - 4], [kr.x1 - 4, kr.z1 - 4]] as const) { city.set(lx, roofY + 1, lz, B.dark_iron_fence!); city.set(lx, roofY + 2, lz, B.lantern!); }
  const KIT0: V3 = [kr.x0 + 6.5, roofY + 1, kr.z0 + 9.5];
  for (let x = Math.floor(KIT0[0]) - 1; x <= Math.floor(KIT0[0]) + 1; x++) for (let z = Math.floor(KIT0[2]) - 1; z <= Math.floor(KIT0[2]) + 1; z++) city.set(x, roofY + 1, z, 0);
  // ================================================================ the tower
  const towerFull = new Grid('tower');
  const tower = decoTower2(towerFull, { cx: TW.cx, cz: TW.cz, y0: G + 1, half: TW.half, height: TW.height, curtainFace: 2, apartment: { face: 0, at: 0.72, w: 7, d: 9, h: 6 }, seed: 7 });
  const apt = tower.apartment!;
  // open the balcony rail toward the east (Kit steps in) and furnish the room
  for (let z = -1; z <= 1; z++) towerFull.set(Math.floor(apt.balcony[0]) + 1, apt.y0 + 1, z, 0);
  bookshelfWall(towerFull, apt.x0 + 1, apt.z0 + 1, apt.x0 + 1, apt.z1 - 1, apt.y0 + 1, 4, 3);
  bed(towerFull, apt.x0 + 4, apt.y0 + 1, apt.z1 - 2, 0, 'pink');
  rug(towerFull, apt.x0 + 3, apt.z0 + 3, apt.x1 - 3, apt.z1 - 3, apt.y0 + 1, 'red', 'yellow');
  lamp(towerFull, apt.x0 + 2, apt.y0 + 1, apt.z1 - 1); plantPot(towerFull, apt.x1 - 1, apt.y0 + 1, apt.z1 - 1); plantPot(towerFull, apt.x1 - 1, apt.y0 + 1, apt.z0 + 1);
  const deskZ = apt.z0 + 1, deskY = apt.y0 + 1;
  for (let x = apt.x0 + 2; x <= apt.x0 + 7; x++) towerFull.set(x, deskY, deskZ, B.spruce_slab!, 1);
  candles(towerFull, apt.x0 + 2, deskY + 1, deskZ, 2, 4);
  const globe = { c: [apt.x0 + 5.5, deskY + 1 + 0.12 + 0.42, deskZ + 0.5] as V3, r: 0.42, inner: [0, G + 70, 0] as V3, innerR: 236 };
  const deskToys = new Grid('desk'); // globe base at 1/8 scale (wood + gold ring)
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= 18) { deskToys.set(x, 0, z, B.dark_oak_planks!); if (x * x + z * z >= 12) deskToys.set(x, 1, z, B.gold_block!); }
  const deskOrigin: V3 = [globe.c[0], deskY + 1, globe.c[2]];
  // ---- split: stump (static after build) + upper pieces (topple) + crown (rides to the pile summit)
  const breakY = G + 1 + 78;
  const jag = (x: number, z: number) => breakY + Math.floor(hash2(Math.floor(x / 3), Math.floor(z / 3), 9) * 5);
  const crownY0 = tower.crownY - 20;
  const stump = towerFull.extract((x, y, z) => y < jag(x, z));
  const crownG = towerFull.extract((_x, y) => y >= crownY0);
  const seeds: V3[] = [];
  for (let k = 0; k < 7; k++) for (const sx of [-12, 12]) seeds.push([sx, breakY + 8 + k * ((crownY0 - breakY - 8) / 6), (k % 2 ? 8 : -8)]);
  const upper = fracture(towerFull, seeds, [1, 0.55, 1]).filter((g) => g.count > 0);
  // ---- build times (arrival) per tower block: bottom -> top 59.25 .. ~67.4, crown + spire by 70.1
  const towerSpan = new Map<string, [number, number]>(); const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const yTop = tower.top, yMain = crownY0;
  const arrive = (x: number, y: number, z: number) => y < yMain ? T.rise0 + (y - G - 1) / 22 + hash3(x, y, z) * 0.18 : 67.45 + ((y - yMain) / (yTop - yMain)) * 2.6 + hash3(x, y, z) * 0.1;
  // ---- collapse (world time)
  const pieces: Piece[] = [];
  const groundAt = (x: number, z: number) => G + 1 + Math.max(0, heartMound(HEART.c, HEART.r, HEART.h)(x, z) * 0.35);
  const debris: Debris[] = [];
  const impacts: { p: V3; t: number }[] = [];
  upper.forEach((g, i) => {
    const cy = (g.min[1] + g.max[1]) / 2, k = (cy - breakY) / (crownY0 - breakY);
    const tp: Topple = { t0: T.snap + k * 0.1, pivot: [-TW.half - 1, breakY, 0], axis: [0, 0, 1], alpha: 3.3 - k * 1.1 + (i % 3) * 0.12, omega0: 0.12, dropDelay: 0.15 + k * 0.25, drift: [-(2 + k * 5), 0, (i % 2 ? 1 : -1) * (1 + k * 2)] };
    const ti = solveImpact(tp, samplePoints(g, 23), groundAt);
    const P = topplePose(tp, ti);
    g.each((x, y, z, id, st) => debris.push({ id, state: st, p: poseApply(P, [x + 0.5, y + 0.5, z + 0.5]), q: P.q, t: ti }));
    impacts.push({ p: poseApply(P, [(g.min[0] + g.max[0]) / 2, (g.min[1] + g.max[1]) / 2, (g.min[2] + g.max[2]) / 2]), t: ti });
    pieces.push({ grid: g, pose: (wt) => topplePose({ ...tp, tStop: ti }, wt), shatter: ti, crown: false });
  });
  // crown: toppled with the rest, then flown (rigidly) to the summit of the heart pile
  const summitY = G + 1 + HEART.h;
  const crownC: V3 = [0.5, crownY0, 0.5];
  const crownTp: Topple = { t0: T.snap + 0.1, pivot: [-TW.half - 1, breakY, 0], axis: [0, 0, 1], alpha: 2.0, omega0: 0.1, dropDelay: 0.45 };
  const tA = T.snap + 0.62, tL = T.snap + 1.55;
  const qEnd = qAxis([0, 1, 0], -0.35);
  const crownRest: Pose = { p: [HEART.c[0] - crownC[0], summitY - crownY0, HEART.c[1] - crownC[2]], q: qEnd, s: 1 };
  const crownPose = (wt: number): Pose => {
    if (wt <= tA) return topplePose(crownTp, wt);
    const A = topplePose(crownTp, tA), k = easeInOutCubic((wt - tA) / (tL - tA));
    if (wt >= tL) return crownRest;
    // position: blend the crown centre from its toppled spot to the summit along an arc
    const ca = poseApply(A, crownC), cb: V3 = [HEART.c[0], summitY, HEART.c[1]];
    const arc = Math.sin(k * Math.PI) * 28;
    const q = qSlerp(A.q, qEnd, k); const c: V3 = [ca[0] + (cb[0] - ca[0]) * k, ca[1] + (cb[1] - ca[1]) * k + arc, ca[2] + (cb[2] - ca[2]) * k];
    const off = poseApply({ p: [0, 0, 0], q, s: 1 }, crownC);
    return { p: sub(c, off), q, s: 1 };
  };
  pieces.push({ grid: crownG, pose: crownPose, shatter: Infinity, crown: true });
  impacts.push({ p: [HEART.c[0], summitY, HEART.c[1]], t: tL });
  // spans: appear at arrival, vanish at shatter (stump + crown never vanish)
  const allTower = [stump, crownG, ...upper];
  const shatterOf = new Map<Grid, number>(); upper.forEach((g, i) => shatterOf.set(g, pieces[i]!.shatter));
  for (const g of allTower) { const s = shatterOf.get(g) ?? 1e9; g.each((x, y, z) => towerSpan.set(key(x, y, z), [arrive(x, y, z), s])); }
  // ================================================================ build flights: city roofs -> tower
  const roofs: { x: number; y: number; z: number; id: number; st: number }[] = [];
  for (const b of cityOut.buildings) {
    if (Math.hypot((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) > 235) continue;
    for (let x = b.x0 - 1; x <= b.x1 + 1; x++) for (let z = b.z0 - 1; z <= b.z1 + 1; z++) { for (let y = b.y1 + 2; y >= b.y0; y--) { const raw = city.raw(x, y, z), id = raw & 4095; if (!id) continue; if (id === B.dark_iron_fence || id === B.red_concrete || id === B.lantern) break; roofs.push({ x, y, z, id, st: raw >> 12 }); break; } }
  }
  const towerCells: { x: number; y: number; z: number; id: number; st: number; outer: boolean }[] = [];
  for (const g of allTower) g.each((x, y, z, id, st) => { const outer = Math.abs(x) >= TW.half - 9 || Math.abs(z) >= TW.half - 9 || y >= yMain; towerCells.push({ x, y, z, id, st, outer }); });
  const ang = (p: { x: number; z: number }) => Math.atan2(p.z, p.x);
  const outerCells = towerCells.filter((c) => c.outer), innerCells = towerCells.filter((c) => !c.outer);
  const pairs = matchCells(roofs, outerCells, (p) => ang(p) * 1000 + (p.y ?? 0) * 0.001);
  const used = new Set<string>(), roofSpan = new Map<string, number>();
  const flights: Flight[] = [];
  let fi = 0;
  for (const [src, dst] of pairs) {
    const t1 = arrive(dst.x, dst.y, dst.z), d = Math.hypot(src.x - dst.x, src.y - dst.y, src.z - dst.z);
    let t0 = t1 - clamp(0.9 + d / 70, 1.2, 4.2);
    const k = key(src.x, src.y, src.z), fresh = !used.has(k);
    if (t0 < T.hit) t0 = T.hit + hash3(src.x, src.y, src.z) * 0.35;
    if (t1 - t0 < 0.55) t0 = t1 - 0.55;
    if (fresh && t0 >= T.hit - 0.01) { used.add(k); roofSpan.set(k, t0); }
    flights.push({ id: dst.id, state: dst.st, p0: [src.x + 0.5, src.y + 0.5, src.z + 0.5], p1: [dst.x + 0.5, dst.y + 0.5, dst.z + 0.5], t0, t1, t2: t1, path: fresh ? PATH.Rattle : PATH.Arc, lift: 0.22 + hash3(dst.x, dst.z, 3) * 0.25, spin: 6, s0: fresh ? 1 : 0.4, glow: 0.12, ax: randAxis(fi++, 0.22) });
  }
  for (const c of innerCells) { const t1 = arrive(c.x, c.y, c.z); flights.push({ id: c.id, state: c.st, p0: [c.x + 0.5, c.y + 0.5, c.z + 0.5], p1: [c.x + 0.5, c.y + 0.5, c.z + 0.5], t0: t1 - 0.25, t1, t2: t1, path: PATH.Pop, glow: 0.4, ax: randAxis(fi++) }); }
  // spire: assembled from a glowing vortex
  for (const f of flights) if (f.p1[1] > tower.crownY + 0.5 && Math.abs(f.p1[0] - 0.5) < 2 && Math.abs(f.p1[2] - 0.5) < 2) { f.path = PATH.Vortex; f.p0 = [Math.cos(f.p1[1]) * 14, f.p1[1] - 26, Math.sin(f.p1[1]) * 14]; f.ax = [0.5, 0.5, 1.5, 0]; f.s0 = 0.3; f.glow = 2; f.t0 = f.t1 - 1.1; }
  // rubble
  const rubble = rubbleFlights(debris, { capacity: heartMound(HEART.c, HEART.r, HEART.h), ground: () => G + 1, natural: (d) => [HEART.c[0] + (d.p[0] - HEART.c[0]) * 0.55, HEART.c[1] + d.p[2] * 0.5], radius: 60, seed: 3, tilt: 0.3 });
  flights.push(...rubble);
  // ================================================================ lights
  const cityLight = LightField.fromGrids([terrain, city, plaza, cave], { lights: [...caveLights, ...marketLights, ...cityOut.lights, ...plazaLights, { x: kr.x0 + 4, y: roofY + 2, z: kr.z1 - 4, level: 15 }, { x: kr.x1 - 4, y: roofY + 2, z: kr.z1 - 4, level: 15 }] });
  const towerLight = LightField.fromGrids([stump, crownG, ...upper, towerFull], { region: [apt.x0 - 3, apt.y0 - 2, apt.z0 - 3, apt.x1 + 4, apt.y1 + 3, apt.z1 + 3] });
  // ================================================================ lit windows: living tower + L7 window typography
  const litWin = new Map<string, [number, number]>();
  for (const w of tower.windows) if (w.face !== 2 && hash3(w.x, w.y, w.z) < 0.3) { const t = arrive(w.x, w.y, w.z) + 0.4 + hash3(w.z, w.y, w.x) * 2; litWin.set(key(w.x, w.y, w.z), [t, T.snap - 0.6 + hash3(w.x, w.z, w.y) * 0.6]); }
  const L7 = lines[L_IDX.L7]!;
  const lay7 = layoutLine(L7.words.map((w) => w.text), { rows: L7.words.map((_, i) => [i]), px: 1, rowGap: 1 });
  const ww = windowWords(L7, lay7, tower.windows.filter((w) => w.face === 2), { u0: 20, v0: 70, tOff: T.snap - 0.3 });
  for (const [w, tw] of ww.lit) litWin.set(key(w.x, w.y, w.z), [tw[0], tw[1] + hash3(w.x, w.y, 2) * 0.4]);
  for (const g of allTower) g.each((x, y, z, id) => { if (id === B.deco_window && litWin.has(key(x, y, z))) g.set(x, y, z, B.deco_window_lit!); });
  const l7Letters: Flight[] = [];
  for (const [w, tw] of ww.lit) { const h = hash3(w.x, w.y, 7); l7Letters.push({ id: B.letter_gold!, p0: [w.x + 0.5, w.y + 0.5, w.z + 4.5], p1: [w.x + 0.5, w.y + 0.5, w.z + 1.5], t0: tw[0] - 0.05, t1: tw[0] + 0.16 + h * 0.06, t2: T.snap - 0.35 + h * 0.3, path: PATH.Drop, spin: 2.5, glow: 1.4, ax: randAxis(l7Letters.length + 5), sky: 15, blk: 15 }); }
  flights.push(...l7Letters);
  // ================================================================ platform (Kit rides the stream)
  const platform = new Grid('platform');
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) platform.set(x, -1, z, Math.abs(x) + Math.abs(z) === 2 ? B.gold_block! : B.oak_planks!);
  const balcony = apt.balcony;
  const PK: { t: number; p: V3 }[] = [
    { t: T.start, p: [KIT0[0], KIT0[1], KIT0[2]] }, { t: T.hit, p: [KIT0[0], KIT0[1], KIT0[2]] }, { t: 59.5, p: [KIT0[0] - 6, KIT0[1] + 6, KIT0[2] - 3] },
    { t: 60.3, p: [96, 96, 80] }, { t: 60.72, p: [52, G + 26, 93] }, { t: 60.95, p: [47, G + 6, 93] }, { t: 61.3, p: [44, G - 23, 93.6] }, { t: 62.0, p: [8, G - 24, 92.8] }, { t: 62.6, p: [-26, G - 23, 92.4] },
    { t: 63.05, p: [-40, G + 3, 93] }, { t: 63.6, p: [-36, 70, 74] }, { t: 64.4, p: [-14, 100, 46] }, { t: 65.8, p: [32, 128, 34] },
    { t: 67.4, p: [40, 150, -26] }, { t: 68.9, p: [34, 160, -6] }, { t: 70.3, p: [balcony[0] + 4.5, balcony[1] + 0.5, balcony[2]] }, { t: 90, p: [balcony[0] + 4.5, balcony[1] + 0.5, balcony[2]] },
  ];
  const platformPose = (wt: number): Pose => { const p = v3track(PK, wt), q = v3track(PK, wt + 0.05), yaw = Math.atan2(q[0] - p[0], q[2] - p[2] + 1e-6); return { p, q: qAxis([0, 1, 0], wt > T.hit && wt < T.ride1 ? yaw : -2.0), s: 1 }; };
  const surf = (t: number): RigPose => { const s = Math.sin(t * 4) * 0.08; return { ...POSES.stand(t), legR: [-0.12, 0, 0.1], legL: [0.12, 0, 0.1], armR: [-0.2, 0, 1.25 + s], armL: [-0.2, 0, 1.25 - s], body: [0.12, 0.3, 0], hip: 0 }; };
  const MIRA_A: V3 = [apt.opening[0] - 2.5, apt.y0 + 1, apt.opening[2] - 0.8];
  // B: Kit + Mira on the crown deck (crown-local), sitting on the pile at the end
  const deckY = tower.crownY + 1;
  const kitCrownLocal: V3 = [-1.45, deckY, 2.5], miraCrownLocal: V3 = [2.45, deckY, 2.5];
  const marketWalk = (t: number, side: number) => {
    const d = (t - 74.55) * 3.9, p = POSES.walk(d / 1.6); if (side > 0) p.armL = [-0.15, 0, 0.42]; else p.armR = [-0.15, 0, 0.42];
    return { pl: { p: [47.9 - side * 0.6, G + 1, -9 + d] as V3, yaw: 0 }, pose: p, grounded: true, visible: true };
  };
  const kit = (t: number) => {
    const wt = worldTime(t);
    if (t < T.dive) {
      if (t < T.hit) return { pl: { p: KIT0, yaw: -2.0 }, pose: lerpPose(POSES.lookUp(t), POSES.holdUp(t), smooth(57.9, 58.6, t)), grounded: true, visible: true };
      if (t < T.ride1 + 0.05) { const P = platformPose(t); return { pl: { p: P.p, yaw: Math.atan2(2 * P.q[1] * P.q[3], 1 - 2 * P.q[1] * P.q[1]) }, pose: t < T.hit + 0.35 ? POSES.leap(smooth(T.hit, T.hit + 0.3, t)) : surf(t), grounded: t > T.hit + 0.35, visible: true }; }
      const k = smooth(T.ride1, T.ride1 + 0.55, t), p0 = platformPose(T.ride1).p, hop = Math.sin(k * Math.PI) * 1.3;
      return { pl: { p: [p0[0] + (balcony[0] - p0[0]) * k, p0[1] + (balcony[1] - p0[1]) * k + hop, p0[2] + (balcony[2] - 0.6 - p0[2]) * k] as V3, yaw: -Math.PI / 2 }, pose: k < 1 ? POSES.leap(Math.sin(k * Math.PI)) : POSES.holdHand(t, 1), grounded: k >= 1, visible: true };
    }
    if (t >= 74.55 && t < 76.15) return marketWalk(t, 1);
    const C = crownPose(wt), ending = t > T.groove;
    const pose = ending ? POSES.sitTogether(t, 1) : wt < T.snap ? POSES.holdHand(t, 1) : wt < tL ? surf(t) : POSES.sit(t);
    const local: V3 = ending || wt >= tL ? [kitCrownLocal[0] + 0.2, deckY + 0.04, 2.45] : wt > T.snap ? [kitCrownLocal[0], deckY + 0.12, kitCrownLocal[2]] : kitCrownLocal;
    return { pl: { p: poseApply(C, local), yaw: Math.atan2(2 * C.q[1] * C.q[3], 1 - 2 * C.q[1] * C.q[1]) }, pose, grounded: !(wt > T.snap && wt < tL), visible: true };
  };
  const mira = (t: number) => {
    const wt = worldTime(t);
    if (t < T.dive) return { pl: { p: MIRA_A, yaw: Math.PI / 2 }, pose: t < T.ride1 + 0.4 ? POSES.wave(t) : POSES.hug(t), grounded: true, visible: t > 69.0 };
    if (t >= 74.55 && t < 76.15) return marketWalk(t, -1);
    const C = crownPose(wt), ending = t > T.groove;
    const pose = ending ? POSES.sitTogether(t, -1) : wt < T.snap ? POSES.holdHand(t, -1) : wt < tL ? surf(t) : POSES.sit(t);
    const local: V3 = ending || wt >= tL ? [miraCrownLocal[0] - 0.2, deckY + 0.04, 2.45] : wt > T.snap ? [miraCrownLocal[0], deckY + 0.12, miraCrownLocal[2]] : miraCrownLocal;
    return { pl: { p: poseApply(C, local), yaw: Math.atan2(2 * C.q[1] * C.q[3], 1 - 2 * C.q[1] * C.q[1]) }, pose, grounded: !(wt > T.snap && wt < tL), visible: true };
  };
  // ================================================================ L6: floating letters built from the stream, then mounted on the east face
  const L6 = lines[L_IDX.L6]!;
  const lay6 = layoutLine(L6.words.map((w) => w.text), { rows: [[0, 1], [2]], px: 1, accent: [2], accentPx: 1, rowGap: 1 });
  const lay6w = layoutLine(L6.words.map((w) => w.text), { rows: [[3], [4]], px: 1, rowGap: 1 });
  const l6Off: V3 = [-4, 7, -7];
  const l6Group = (t: number): V3 => add(platformPose(Math.min(t, 60.9)).p, l6Off);
  const camAt61 = l6Group(61.2);
  const F6 = frameYaw([0, 0, 0], Math.atan2(0.62, 0.74), -0.26);
  void camAt61;
  const l6 = letterFlights(L6, lay6, F6, { face: B.letter!, edge: B.dark_oak_planks!, accentFace: B.letter_gold!, accentEdge: B.gold_block!, depth: 2, path: 'stream', glow: 1.2 }, {
    exit: 60.9, sky: 15, blk: 11, seed: 6,
    src: (_i, k) => { const rf = roofs[(k * 7919) % roofs.length]!; return sub([rf.x + 0.5, rf.y + 0.5, rf.z + 0.5], l6Group(61)); },
  });
  const l6Flights = l6.flights;
  const F6w = frameYaw([-20, G - 12, 84.2], 0.12, 0);
  const l6w = letterFlights(L6, lay6w, F6w, { face: B.letter_gold!, edge: B.gold_block!, depth: 1, path: 'rise', glow: 2.2 }, { exit: 63.15, sky: 4, blk: 15, seed: 9 });
  const l6WallFlights = l6w.flights;
  // re-mount on the east face as architecture (px 1, flush in front of the piers)
  const lay6m = layoutLine(L6.words.map((w) => w.text), { rows: [[0, 1], [2], [3, 4]], px: 1, rowGap: 1 });
  const wallSet = new Set(l6WallFlights);
  const F6m = frameYaw([TW.half + 2, breakY - 8, 0.5], Math.PI / 2, 0);
  const mountCells: V3[] = []; for (const w of lay6m.words) for (const [cx, cy] of w.cells) mountCells.push(cellWorld(F6m, cx, cy, 0));
  const fromCells = [...l6Flights.filter((f) => f.id === B.letter || f.id === B.letter_gold), ...l6WallFlights.filter((f) => f.id === B.letter_gold)];
  const mpairs = matchCells(fromCells.map((f) => ({ x: f.p1[0], y: f.p1[1], z: f.p1[2], f })), mountCells.map((p) => ({ x: p[0], y: p[1], z: p[2] })), (p) => -p.y * 100 + p.x + p.z);
  mpairs.forEach(([a, b], i) => {
    const wall = wallSet.has(a.f), p0 = wall ? a.f.p1 : add(a.f.p1, l6Group(60.9)), t0 = (wall ? 63.15 : 60.9) + hash3(i, 3, 1) * 0.3;
    flights.push({ id: a.f.id === B.letter_gold ? B.letter_gold! : B.letter_cream!, p0, p1: [b.x, b.y, b.z], t0, t1: t0 + (wall ? 1.35 : 1.9), t2: T.snap, path: PATH.Arc, lift: 0.15, spin: 5, s0: 1, glow: 1.4, ax: randAxis(i + 99), sky: 15, blk: 8 });
  });
  // ================================================================ L8: toy letters on the desk (1/8 scale, group-local)
  const L8 = lines[L_IDX.L8]!;
  const lay8 = layoutLine(L8.words.map((w) => w.text), { rows: [[0, 1], [2]], px: 1, rowGap: 1 });
  const F8 = frameYaw([-15, 12, 6], 0, 0);
  const l8 = letterFlights(L8, lay8, F8, { face: B.letter_cream!, edge: B.letter_red!, depth: 2, path: 'drop', glow: 0.8 }, { exit: T.dive + 0.6, sky: 12, blk: 13, seed: 8 });
  const l8Flights = l8.flights;
  // ================================================================ blueprint lines ahead of the build
  const blueprint: World['blueprint'] = [];
  for (let y = G + 1 + 12; y < yMain; y += 8) { const ins = y >= tower.setbackY[1]! ? 8 : y >= tower.setbackY[0]! ? 4 : 0, h = TW.half - ins; const ta = arrive(0, y, 0); blueprint.push({ min: [-h - 0.05, y, -h - 0.05], max: [h + 1.05, y + 8, h + 1.05], t0: ta - 1.1, out: ta + 0.25 }); }
  // ================================================================ crowds
  const crowdA: World['crowdA'] = [];
  for (let i = 0; i < 170; i++) {
    const a = r() * Math.PI * 2, d = 34 + r() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (x < PLAZA.x0 + 3 || x > PLAZA.x1 - 3 || z < PLAZA.z0 + 3 || z > PLAZA.z1 - 3) continue;
    if (x > MK.x0 - 3 && x < MK.x1 + 3 && z > MK.z0 - 3 && z < MK.z1 + 3) continue;
    const yaw = Math.atan2(-x, -z), ph = r() * 10, mode = r();
    crowdA.push({ skin: i, at: (t) => ({ pl: { p: [x, G + 1, z], yaw }, pose: t < T.hit ? POSES.idle(t, ph) : mode < 0.6 ? POSES.cheer(t + ph, 1) : mode < 0.85 ? POSES.lookUp(t + ph) : POSES.point(t) }) });
  }
  const L9 = lines[L_IDX.L9]!;
  const lay9 = layoutLine(L9.words.map((w) => w.text), { rows: [[0, 1, 2]], px: 1, rowGap: 2 });
  const lay9s = layoutLine(L9.words.map((w) => w.text), { rows: [[3], [4], [5]], px: 2, rowGap: 1 });
  const crowdB: World['crowdB'] = []; const CS9 = 1.25, C9: [number, number] = [0, 44];
  const l9Probe: WordProbe[] = [];
  for (const w of lay9.words) {
    const W9 = L9.words[w.i]!, [t0] = wordWindow(W9), pts: V3[] = [];
    for (const [cx, cy] of w.cells) {
      const x = C9[0] + cx * CS9, z = C9[1] - cy * CS9, ig = t0 + ((cx - w.x0) / Math.max(1, w.w)) * 0.12, ph = hash3(cx, cy, 5) * 6;
      const a0 = hash3(cx, cy, 11) * Math.PI * 2, rr = 14 + hash3(cy, cx, 12) * 26, sx = C9[0] + Math.cos(a0) * rr * 2.2, sz = C9[1] + 8 + Math.sin(a0) * 5;
      crowdB.push({ skin: crowdB.length, lantern: ig, at: (t) => { const k = smooth(ig - 0.75, ig - 0.04, t), px = sx + (x - sx) * k, pz = sz + (z - sz) * k, run = k > 0 && k < 1; return { pl: { p: [px, G + 1, pz] as V3, yaw: run ? Math.atan2(x - sx, z - sz) : Math.PI }, pose: run ? POSES.run(t * 2.2 + ph) : k <= 0 ? POSES.idle(t, ph) : POSES.holdUp(t + ph) }; } });
      if ((cx + cy) % 2 === 0) pts.push([x, G + 3.3, z]);
    }
    l9Probe.push({ line: L_IDX.L9, word: w.i, text: w.text, tIn: t0 + 0.3, tOut: 78.4, pts: () => pts });
  }
  for (let i = 0; i < 40; i++) { const x = MK.x0 + 3 + mr() * (MK.x1 - MK.x0 - 6), z = MK.z0 + 4 + mr() * (MK.z1 - MK.z0 - 8), ph = mr() * 6, yaw = mr() * 6.28, up = mr() < 0.5; if (Math.abs(x - 47.6) < 2.2 && z > -12 && z < 0) continue; crowdB.push({ skin: crowdB.length + 7, lantern: 73.4 + mr() * 0.8, at: (t) => ({ pl: { p: [x, G + 1, z] as V3, yaw }, pose: up ? POSES.holdUp(t + ph) : POSES.idle(t, ph) }) }); }
  // sky islands around the crown + lantern words written in the sky
  const sky = new Grid('sky');
  island(sky, { c: [30, 166, 62], r: 9, shape: 'heart', seed: 3, tree: 'cherry' });
  island(sky, { c: [-64, 204, -46], r: 8, shape: 'blob', seed: 5, tree: 'oak', waterfall: true });
  island(sky, { c: [46, 204, -4], r: 6, shape: 'blob', seed: 8, tree: 'birch' });
  island(sky, { c: [-58, 166, 58], r: 7, shape: 'blob', seed: 11, tree: 'cherry' });
  island(sky, { c: [4, 232, -34], r: 10, shape: 'blob', seed: 13, tree: 'fancy_oak', waterfall: true });
  island(sky, { c: [62, 182, 40], r: 5, shape: 'blob', seed: 17, tree: 'azalea' });
  const SKY9: V3 = [0, 186, 44], S9 = 1.0, F9 = frameYaw(SKY9, 0.15, -0.42);
  const F9s = { ...F9, right: scale(F9.right, S9), up: scale(F9.up, S9) };
  const skyFlights: Flight[] = [], skyProbe: WordProbe[] = [];
  const lanternSrc = crowdB.slice(0, Math.max(1, crowdB.length - 40));
  let si = 0;
  for (const w of lay9s.words) {
    const W9 = L9.words[w.i]!, [ta] = wordWindow(W9), pts: V3[] = [];
    for (const [cx, cy] of w.cells) {
      const p1 = cellWorld(F9s, cx, cy, 0), src = lanternSrc[(si * 7919) % lanternSrc.length]!.at(78).pl.p, h = hash3(cx, cy, 31);
      const t1 = ta + ((cx - w.x0) / Math.max(1, w.w)) * 0.12 + 0.22, t0 = Math.min(78.6 + h * 0.5, t1 - 1.2);
      skyFlights.push({ id: B.ochre_froglight ?? B.shroomlight!, p0: [src[0], G + 3, src[2]], p1, t0, t1, t2: T.snap + h * 0.2, path: PATH.Arc, lift: 0.06, spin: 2, s0: 0.5, glow: 1.2, size: 1.0, ax: randAxis(si++), sky: 15, blk: 15 });
      if ((cx + cy) % 2 === 0) pts.push(p1);
    }
    skyProbe.push({ line: L_IDX.L9, word: w.i, text: w.text, tIn: ta + 0.4, tOut: 81.4, pts: () => pts });
  }
  // ================================================================ snow cover (B variant)
  const snow = new Grid('snow');
  for (let x = -260; x <= 260; x++) for (let z = -260; z <= 260; z++) {
    let top = -1e9, id = 0;
    for (const g of [terrain, city, plaza, cave]) { const y = g.top(x, z); if (y > top) { top = y; id = g.get(x, y, z); } }
    if (riverDist(x + 0.5, z + 0.5, RAV) < 7 && z > 70 && z < 114 && x > -126 && x < 63) continue;
    if (top < -1e8 || !id || id === B.water || id === B.dark_iron_fence || id === B.lantern) continue;
    if (!city.get(x, top + 1, z) && !plaza.get(x, top + 1, z) && !terrain.get(x, top + 1, z)) snow.set(x, top + 1, z, B.snow_cover!);
  }
  // ================================================================ camera: composed shots, ONE eased move each, cuts on beats
  const dK = norm(sub([0, KIT0[1], 0], KIT0)), sideK: V3 = [-dK[2], 0, dK[0]], kitHead = add(KIT0, [0, 1.55, 0]);
  const platC = (t: number) => platformPose(t).p;
  const deckC = (t: number): V3 => poseApply(crownPose(worldTime(t)), [0.5, deckY + 1, 2.5]);
  const sumC: V3 = [HEART.c[0], summitY + 1, HEART.c[1] + 2.5], MKT: V3 = [47.6, G + 1, -7];
  const A: Shot[] = [
    { t0: T.start, t1: 58.05, move: { kind: 'line', p0: add(add(KIT0, scale(dK, -3.2)), add(scale(sideK, 1.25), [0, 1.85, 0])), p1: add(add(KIT0, scale(dK, -2.6)), add(scale(sideK, 1.05), [0, 1.8, 0])), l0: add(KIT0, [dK[0] * 60, 3, dK[2] * 60]), fov0: 48 }, aperture: 3.5, shadowExt: 50 },
    { t0: 58.05, t1: T.hit, move: { kind: 'line', p0: add(add(kitHead, scale(dK, 2.3)), scale(sideK, 0.5)), p1: add(add(kitHead, scale(dK, 2.1)), scale(sideK, -0.35)), l0: kitHead, fov0: 36 }, aperture: 6, shadowExt: 30 },
    { t0: T.hit, t1: 61.6, move: { kind: 'follow', target: platC, offset: (u) => spline([[62, 46, 100], [16, 12, 30], [8, 6, 16], [6, 10, 5], [8, 2.6, 0]], u), look: (u) => spline([[-60, -20, -50], [-8, 4, -8], [-5, 5, -5], [-6, -1, -2], [-6, 0, -0.5]], u), smooth: 0.3, fov: 60 }, shadowExt: 120, near: 0.05 },
    { t0: 61.6, t1: 63.2, move: { kind: 'line', p0: [30, G - 14, 97], p1: [-19, G - 15, 95], l0: [-12, G - 17, 88], l1: [-21, G - 14, 84], fov0: 62, fov1: 66, ease: 'drift' }, shadowExt: 60, near: 0.05 },
    { t0: 63.2, t1: 65.56, move: { kind: 'orbit', c: [0, 100, 0], r0: 120, r1: 80, h0: -50, h1: 18, a0: 2.05, a1: 0.05, look: [8, 108, 0], fov: 56, ease: 'inOut' }, shadowExt: 140 },
    { t0: 65.56, t1: 67.73, move: { kind: 'line', p0: [-34, 88, 126], p1: [-4, 95, 118], l0: [0, 92, 20], l1: [0, 94, 20], fov0: 50, fov1: 48, ease: 'linear' }, shadowExt: 120 },
    { t0: 67.73, t1: 70.23, move: { kind: 'line', p0: [20, G + 9, 96], p1: [13, G + 11, 88], l0: [0, 96, 20], l1: [0, 93, 20], fov0: 58, fov1: 55, ease: 'linear' }, aperture: 2.5, focus: 60, shadowExt: 120 },
    { t0: 70.23, t1: 70.75, move: { kind: 'line', p0: add(MIRA_A, [-1.3, 1.9, 2.1]), p1: add(MIRA_A, [-1.0, 1.85, 1.9]), l0: add(apt.opening, [6, 0.6, -0.6]), fov0: 50 }, aperture: 4, focus: (u) => 3 + u * 6, shadowExt: 30, near: 0.03 },
    { t0: 70.75, t1: T.dive + 0.3, move: { kind: 'path', p: [add(balcony, [4.4, 1.3, 2.2]), add(apt.opening, [0.9, 0.7, 0.3]), [globe.c[0] + 1.0, deskY + 2.2, deskZ + 4.9], [globe.c[0] - 0.8, globe.c[1] + 0.8, globe.c[2] + 3.6], [globe.c[0] - 0.6, globe.c[1] + 0.6, globe.c[2] + 2.8], [globe.c[0] - 0.15, globe.c[1] + 0.25, globe.c[2] + 1.1], [globe.c[0] + 0.03, globe.c[1] + 0.04, globe.c[2] + 0.12]],
      l: [add(balcony, [-0.5, 1.1, -0.3]), [apt.x0 + 4, apt.y0 + 2, apt.z0 + 2], add(deskOrigin, [-1.9, 1.0, 0.7]), add(deskOrigin, [-1.4, 0.95, 0.7]), add(deskOrigin, [-1.1, 0.9, 0.6]), globe.c, add(globe.c, [-0.1, -0.15, -1])], fov: [50, 54, 58, 58, 54, 48, 48] }, aperture: 3.5, shadowExt: 24, near: 0.01 },
  ];
  const camA = cine(A);
  let tCross = T.dive; for (let t = 72.6; t < T.dive + 0.3; t += 1 / 240) { const c = camA.cam(t); if (Math.hypot(...sub(c.p, globe.c)) <= globe.r) { tCross = t; break; } }
  const kN = globe.innerR / globe.r, mapP = (p: V3): V3 => add(globe.inner, scale(sub(p, globe.c), kN));
  const cA = camA.cam(tCross);
  const Bs: Shot[] = [
    { t0: tCross, t1: 76.1, move: { kind: 'path', p: [mapP(cA.p), add(mapP(cA.p), scale(norm(sub(mapP(cA.l), mapP(cA.p))), 60)), [60, 70, 70], add(MKT, [-1.6, 3.2, 18]), add(MKT, [-1.6, 1.9, 8]), add(MKT, [-0.4, 1.9, 11.4])], l: [mapP(cA.l), [20, 60, 30], add(MKT, [0, 2, -10]), add(MKT, [0, 1.5, 0]), add(MKT, [0.2, 1.5, 2.4]), add(MKT, [0.2, 1.5, 5.8])], fov: [cA.fov, 52, 50, 48, 48, 48] }, aperture: 2.5, shadowExt: 120 },
    { t0: 76.1, t1: 81.4, move: { kind: 'path', p: [[-34, 82, C9[1] + 46], [-6, 88, C9[1] + 44], [12, 94, C9[1] + 46], [8, 128, 134], [6, 146, 132], [12, 150, 124]], l: [[-2, G + 1, C9[1] - 6], [0, G + 1, C9[1] - 6], [2, G + 30, C9[1] - 14], add(SKY9, [0, -6, 0]), add(SKY9, [0, -6, 0]), add(SKY9, [2, -6, 0])], fov: [54, 54, 54, 58, 58, 58] }, shadowExt: 160 },
    { t0: 81.4, t1: T.snap, move: { kind: 'line', p0: [4.1, deckY + 1.6, 7.5], p1: [3.5, deckY + 1.45, 6.7], l0: [0.5, deckY + 1.0, 2.5], fov0: 46 }, aperture: 3, shadowExt: 40 },
    { t0: T.snap, t1: T.slow1, move: { kind: 'line', p0: [74, 118, 118], p1: [66, 124, 106], l0: [-14, 150, 0], l1: [-20, 146, 0], fov0: 58 }, shadowExt: 200 },
    { t0: T.slow1, t1: 84.6, move: { kind: 'follow', target: deckC, offset: (u) => lerp3([10, 5, 19], [8, 3, 13], u), look: [0, 0, 0], smooth: 0.35, fov: 54 }, aperture: 2.5, shadowExt: 80 },
    { t0: 84.6, t1: T.groove, move: { kind: 'line', p0: [-28, 86, 74], p1: [-48, 62, 54], l0: [HEART.c[0], G + 14, HEART.c[1]], l1: [HEART.c[0], G + 16, HEART.c[1]], fov0: 52, fov1: 48 }, shadowExt: 110 },
    { t0: T.groove, t1: T.end + 0.1, move: { kind: 'line', p0: add(deckC(T.groove), [3.2, 1.6, 7.2]), p1: [HEART.c[0] + 1, 128, HEART.c[1] + 84], l0: add(deckC(T.groove), [0, 0.2, 0]), l1: [HEART.c[0], G + 10, HEART.c[1]], fov0: 44, fov1: 50, ease: 'inOut' }, aperture: 3, shadowExt: 90 },
  ];
  const camAll = cine([...A.map((x) => (x.t1 > tCross ? { ...x, t1: tCross } : x)), ...Bs]);
  const cam = (t: number) => camAll.cam(t);
  const cuts = camAll.cuts.filter((c) => Math.abs(c - tCross) > 1e-3);
  void KEYED;
  // ================================================================ lyric probes (QA)
  const probes: WordProbe[] = [];
  for (const p of l6.probes) probes.push({ line: L_IDX.L6, word: p.word, text: L6.words[p.word]!.text, tIn: p.tIn + 0.2, tOut: p.tOut, pts: (t) => p.pts.map((q) => add(q, l6Group(t))) });
  for (const p of l6w.probes) probes.push({ line: L_IDX.L6, word: p.word, text: L6.words[p.word]!.text, tIn: p.tIn + 0.2, tOut: p.tOut, pts: () => p.pts });
  for (const p of ww.probes) probes.push({ line: L_IDX.L7, word: p.word, text: L7.words[p.word]!.text, tIn: p.tIn, tOut: L7.end + 0.3, pts: () => p.wins.filter((_, i) => i % 2 === 0).map((w) => [w.x + 0.5, w.y + 0.5, w.z + 1.05] as V3) });
  for (const p of l8.probes) probes.push({ line: L_IDX.L8, word: p.word, text: L8.words[p.word]!.text, tIn: p.tIn + 0.1, tOut: Math.min(p.tOut, 73.0), pts: () => p.pts.map((q) => add(deskOrigin, scale(q, 1 / 8))) });
  probes.push(...l9Probe, ...skyProbe);
  return {
    deckEnd: poseApply(crownPose(worldTime(T.end)), [0.5, deckY + 1, 2.5]), cave, caveLights, l6WallFlights, sky, skyFlights, cuts, tCross, terrain, far, city, plaza, stump, pieces, platform, deskToys, snow, cityLight, towerLight, roofSpan, towerSpan, litWin, flights, l6Flights, l8Flights, l6Group, deskOrigin,
    tint: (x, z) => biomeTint((a, b) => biome(a, b), x, z), tower, globe, kit, mira, platformPose, crownPose, crowdA, crowdB, blueprint, impacts, cam: (t) => cam(t) as any, probes, lanterns: cityOut.lanterns,
  };
}
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const TCROSS_EST = T.dive;
