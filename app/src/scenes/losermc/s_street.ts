// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Section A4 + B + C (47.21 -> 87.69): her cherry-blossom lane at the edge of the night city. Kit runs up the lane
// (L4 banner across it), stops under her balcony (L5 over the roof, her window lights on bar 19, Mira appears).
// Chorus 1: the whole lane LIFTS into the sky as a floating island leaving its hole in the meadow (L6 giants at
// the lane gate), a colossal heart streams together from the city lights behind them (L7 around it) and tears in two
// (L8 neon between the halves), Mira leaps down to Kit, L9 tumbles around them, then the island crumbles and Kit falls.
import * as THREE from 'three';
import { Stage, camTrack, drift, sm, type Shot, type V3, type CharState } from './lib/stage';
import { BID } from './lib/blocks';
import { Grid, meshTiled, type BlockAnim, type LightSrc } from './lib/voxel';
import { Character, MIRA, folkLook } from './lib/char';
import { Lanterns, SkyLanterns } from './lib/props';
import { KIND } from './lib/fx';
import { buildCity, tree, townhouse } from './sets/city';
import { buildTower } from './sets/tower';

const B = BID;
const IC = { x: 230, z: 44, r: 32 }; // island centre (world) — the lane runs +z through it
const HOUSE = { z0: 64, z1: 76, x0: 223, x1: 237, balY: 9 };
const lift = (t: number) => (t < 58.77 ? 0 : 72 * (1 - Math.pow(1 - Math.min(1, (t - 58.77) / 5.2), 3)) + Math.max(0, t - 63.97) * 1.1 + Math.sin(Math.max(0, t - 63.97) * 1.3) * 0.6);
const HEART = { x: 230.5, y: 96, z: 112, r: 21 };

export default class Street extends Stage {
  private island = new THREE.Group();
  private halves: THREE.Group[] = [];
  private hero!: Character; private mira!: Character;
  private l4g!: THREE.Group;
  private lanS!: Lanterns; private lanI!: Lanterns; private skyL!: SkyLanterns;

  protected async build() {
    this.night([-0.55, 0.38, 0.75]);
    const Wd = new Grid(), IG = new Grid(), lightsW: LightSrc[] = [], lightsI: LightSrc[] = [];
    const city = buildCity(Wd); buildTower(Wd);
    const inIsland = (x: number, z: number) => Math.hypot(x - IC.x, (z - IC.z) * 0.8) < IC.r;
    // meadow east of the city with a hole where the island sits
    for (let x = 160; x <= 320; x++) for (let z = -40; z <= 150; z++) { if (inIsland(x, z)) continue; const h = Math.sin(x * 0.11) * Math.cos(z * 0.09) > 0.6 ? 1 : 0; Wd.set(x, 0, z, B.grass!); if (h) Wd.set(x, 1, z, B.grass!); }
    for (let k = 0; k < 40; k++) { const x = 170 + Math.floor(((k * 97) % 140)), z = -30 + Math.floor(((k * 53) % 170)); if (!inIsland(x, z) && Math.hypot(x - IC.x, z - IC.z) > IC.r + 6) tree(Wd, x, 1, z, 1, k % 3 ? B.cherry_leaves! : B.oak_leaves!, k % 3 ? B.cherry_log! : B.spruce_log!); }
    // ---- the island: lane, cottages, cherry trees, lamps, her house; rocky underside (hidden in the hole until it lifts)
    for (let x = IC.x - IC.r; x <= IC.x + IC.r; x++) for (let z = IC.z - 42; z <= IC.z + 42; z++) {
      const d = Math.hypot(x - IC.x, (z - IC.z) * 0.8); if (d >= IC.r) continue;
      const lane = Math.abs(x - IC.x) <= 3, curb = Math.abs(x - IC.x) === 4;
      IG.set(x, 0, z, lane ? ((x + z) % 3 ? B.path! : B.cobble!) : curb ? B.polished_andesite! : B.grass!);
      const depth = Math.floor((1 - d / IC.r) * 38 + Math.sin(x * 0.7 + z * 0.4) * 2);
      for (let y = -1; y > -depth; y--) IG.set(x, y, z, y > -3 ? B.dirt! : (x * 3 + y * 7 + z * 5) % 29 === 0 ? B.glowstone! : (x * 5 + y * 3 + z) % 31 === 0 ? B.sea_lantern! : (x * 3 + y * 7 + z) % 9 === 0 ? B.mossy_cobble! : B.stone!);
    }
    for (let k = 0; k < 4; k++) { const z0 = 18 + k * 11; townhouse(IG, IC.x - 16, z0, 10, 9, 2 + (k % 2), 900 + k, lightsI); townhouse(IG, IC.x + 6, z0, 10, 9, 2 + ((k + 1) % 2), 950 + k, lightsI); }
    for (let z = 20; z <= 60; z += 8) for (const sx of [-5, 5]) { IG.set(IC.x + sx * 1.0 + (sx > 0 ? 0 : 0), 1, z, B.dark_iron!); IG.set(IC.x + sx, 2, z, B.dark_iron!); IG.set(IC.x + sx, 3, z, B.lamp_warm!); lightsI.push({ x: IC.x + sx, y: 3, z, level: 14 }); }
    // her house: cream walls, pink roof, lit windows, balcony over the lane
    for (let y = 1; y <= 14; y++) for (let x = HOUSE.x0; x <= HOUSE.x1; x++) for (let z = HOUSE.z0; z <= HOUSE.z1; z++) {
      if (!(x === HOUSE.x0 || x === HOUSE.x1 || z === HOUSE.z0 || z === HOUSE.z1)) continue;
      let id = (y - 1) % 5 === 0 ? B.cherry_planks! : B.quartz_bricks!;
      if (z === HOUSE.z0 && y >= 2 && y <= 4 && Math.abs(x - IC.x) <= 1) id = 0;
      if (z === HOUSE.z0 && y >= 10 && y <= 12 && Math.abs(x - IC.x) <= 2) id = B.window_pink!;
      if (z === HOUSE.z0 && y >= 3 && y <= 5 && (Math.abs(x - IC.x) === 4 || Math.abs(x - IC.x) === 5)) id = B.window_warm!;
      if (id) IG.set(x, y, z, id);
    }
    for (let k = 0; k < 7; k++) for (let x = HOUSE.x0 - 1 + k; x <= HOUSE.x1 + 1 - k; x++) for (let z = HOUSE.z0 - 1; z <= HOUSE.z1 + 1; z++) IG.set(x, 15 + k, z, x === HOUSE.x0 - 1 + k || x === HOUSE.x1 + 1 - k ? B.cherry_planks! : B.terracotta_red!);
    for (let x = IC.x - 3; x <= IC.x + 3; x++) for (let z = HOUSE.z0 - 3; z < HOUSE.z0; z++) { IG.set(x, HOUSE.balY, z, B.cherry_planks!); if (z === HOUSE.z0 - 3 || Math.abs(x - IC.x) === 3) IG.set(x, HOUSE.balY + 1, z, B.dark_oak_log!); }
    lightsI.push({ x: IC.x, y: 11, z: HOUSE.z0 - 1, level: 15 });
    // ---- meshes: static world (city + meadow); island tiles with a crumble exit, parented to the lifting group
    const lfW = this.litField(Wd, [...city.lights, ...lightsW]); this.addWorld(Wd, lfW);
    const lfI = this.litField(IG, lightsI);
    this.occluders.push({ g: IG, off: (t) => [0, lift(t), 0] });
    const crumble = (x: number, y: number, z: number): BlockAnim => { const d = Math.hypot(x - IC.x, (z - IC.z) * 0.8) / IC.r, h = ((x * 13 + y * 7 + z * 3) % 17) / 17; return { t0: 0, dur: 0, mode: 0, tOut: 81.95 + (1 - d) * 3.4 + h * 0.5 - (y < -6 ? 0.8 : 0), outMode: 1, seed: h + 0.01 }; };
    for (const geo of meshTiled(IG, 24, { light: lfI, anim: crumble })) { const m = this.kit.mesh(geo, { anim: true, cutout: false }); m.userData.u.uBurstO.value.set(IC.x, 30, IC.z); m.userData.u.uBurstSpd.value = 4; m.userData.u.uBurstDrag.value = 0.6; m.userData.u.uBurstG.value = 26; m.userData.u.uGlowK.value = 0.05; this.island.add(m); }
    this.S.add(this.island);
    // lanterns: city (static) + lane (ride the island)
    this.lanS = new Lanterns(city.lanterns); this.S.add(this.lanS.mesh);
    this.lanI = new Lanterns(Array.from({ length: 14 }, (_, k) => ({ x: IC.x + (k % 2 ? 4 : -4), y: 6 + (k % 3) * 0.3, z: 22 + k * 3, t: 47.6 + k * 0.33 })));
    this.island.add(this.lanI.mesh);
    this.skyL = new SkyLanterns(600, { x0: 120, x1: 340, z0: -40, z1: 200, y0: -10, y1: 120 }); this.S.add(this.skyL.mesh);
    // ---- the colossal heart (two halves) streamed together from the city lights
    const heart = ['..#####.....#####..', '.#######...#######.', '#########.#########', '###################', '###################', '.#################.', '..###############..', '...#############...', '....###########....', '.....#########.....', '......#######......', '.......#####.......', '........###........', '.........#.........'];
    for (const side of [0, 1]) {
      const g = new Grid(), sc = 3;
      heart.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c] === '#' && (side === 0 ? c <= 9 : c >= 9)) for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) for (let d = 0; d < 2; d++) { const x = (c - 9) * sc + a, y = (6 - r) * sc + b; const edge = row[c - 1] !== '#' || row[c + 1] !== '#' || heart[r - 1]?.[c] !== '#' || heart[r + 1]?.[c] !== '#'; g.set(x, y, d, edge ? B.letter_red! : (c + r) % 5 === 0 ? B.red_wool! : B.letter_red!); } });
      const anim = (x: number, y: number, z: number): BlockAnim => { const h = ((x * 7 + y * 11 + z) % 13) / 13, ang = (Math.atan2(y, x) + Math.PI) / (2 * Math.PI); return { t0: 64.56 + ang * 1.4 + h * 0.3, dur: 0.7 + h * 0.3, mode: 2, src: [x * 2 + (h - 0.5) * 80, -HEART.y - 20 - h * 40, -60 - h * 60], seed: h + 0.01 }; };
      const m = this.model(g, { anim, constLight: [15, 12], emis: 1.4, glow: 0.7 });
      const grp = new THREE.Group(); grp.position.set(HEART.x, HEART.y, HEART.z); grp.rotation.y = Math.PI; grp.add(m); this.S.add(grp); this.halves.push(grp);
    }
    // ---- lyrics: L4 banner across the lane, L5 over her house, L6 giants at the lane gate, L7 around the heart, L8 between the halves, L9 tumbling
    const isl = (ms: THREE.Mesh[]) => { for (const m of ms) this.island.attach(m); };
    { const ms = this.lyric(4, { rows: [{ words: [0, 1], px: 1, style: 'pop' }, { words: [2, 3], px: 1, style: 'pop' }, { words: [4, 5], px: 1, style: 'pop' }, { words: [6, 7], px: 1, style: 'pop' }], rowGap: 1, origin: [0, 0, 0], yaw: 0, accent: [3], exit: { t: 53.0, burst: true } }); this.l4g = new THREE.Group(); this.S.add(this.l4g); for (const m of ms) this.l4g.attach(m); }
    isl(this.lyric(5, { rows: [{ words: [0, 1, 2], px: 1, style: 'stream' }, { words: [3, 4, 5], px: 1, style: 'stream' }, { words: [6, 7, 8, 9], px: 1, style: 'stream' }], origin: [IC.x, 52, 64], yaw: Math.PI, src: [IC.x, 2, 40], accent: [8], exit: { t: 58.9, burst: true } }));
    isl(this.lyric(6, { rows: [{ words: [0, 1, 2], px: 2, style: 'rise' }, { words: [3, 4], px: 2, style: 'rise' }], origin: [IC.x, 22, 6], yaw: Math.PI, accent: [2], exit: { t: 63.6, burst: true } }));
    this.lyric(7, { rows: [{ words: [0, 1, 2], px: 1, style: 'stream' }, { words: [3, 4, 5, 6], px: 1, style: 'stream' }], origin: [HEART.x, HEART.y + 38, HEART.z - 4], yaw: Math.PI, rowGap: 2, src: [HEART.x, HEART.y, HEART.z], accent: [5, 6], exit: { t: 70.2, burst: true } });
    this.lyric(8, { rows: [{ words: [0, 1, 2], px: 2, style: 'pop' }], origin: [HEART.x, HEART.y + 8, HEART.z - 8], yaw: Math.PI, accent: [2], exit: { t: 73.45, burst: true } });
    isl(this.lyric(9, { rows: [{ words: [0, 1], px: 1, style: 'drop' }, { words: [2, 3], px: 1, style: 'drop' }, { words: [4, 5], px: 1, style: 'drop' }], origin: [IC.x, 42, 60], yaw: Math.PI, accent: [5], exit: { t: 81.9, burst: true } }));
    // ---- characters: Kit, Mira, townsfolk on the lane (all ride the island)
    this.hero = this.addChar(new Character(), (t) => this.kitPath(t));
    this.mira = this.addChar(new Character(MIRA, { letter: 'blue', beret: 0xe86a9a, scarf: false }), (t) => this.miraPath(t));
    for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, z = 24 + i * 6; this.addChar(new Character(folkLook(i + 3), { letter: null, scarf: false, seed: i + 3 }), (t) => ({ x: IC.x + side * 5.6, y: 1 + lift(t), z, yaw: side > 0 ? -Math.PI / 2 : Math.PI / 2, pose: t > 58.77 && t < 81.5 ? 'dance' : t > 47.4 + i * 0.6 ? 'wave' : 'stand', k: 1, ph: t * 1.4 + i * 0.3 })); }
    // ---- fx: petals, fireworks on the chorus, shockwave dust at the lift, sparks at the heart tear, cloud puffs for the fall
    this.fx.dust(800, [IC.x - 30, 2, 0, IC.x + 30, 30, 90], [1, 0.6, 0.78], 0.55, 0.1);
    this.fx.burst([IC.x, 1, IC.z], 58.77, 260, KIND.PUFF, { speed: 16, dir: [0, 0.15, 0], spread: 1, life: 2.4, size: 1.2, col: [0.5, 0.45, 0.42], gain: 0.5 });
    for (let k = 0; k < 6; k++) this.fx.burst([HEART.x + (k - 2.5) * 2, HEART.y + 12 - k * 6, HEART.z - 2], 69.6 + k * 0.03, 50, KIND.SPARK, { speed: 14, spread: 1, life: 1.2, size: 0.18, col: [1, 0.5, 0.5], gain: 10 });
    for (const [t0, x, y, z, c] of [[58.77, 200, 150, 140, [1, 0.4, 0.7]], [58.9, 260, 160, 150, [1, 0.8, 0.3]], [61.66, 180, 140, 90, [0.4, 0.8, 1]], [64.56, 280, 170, 120, [1, 0.3, 0.4]], [67.45, 210, 175, 170, [0.8, 0.5, 1]], [70.34, 250, 150, 170, [1, 0.95, 0.7]], [73.23, 190, 160, 140, [1, 0.4, 0.7]], [76.12, 270, 168, 140, [0.4, 1, 0.8]], [79.01, 230, 180, 180, [1, 0.8, 0.3]]] as [number, number, number, number, V3][])
      this.fx.firework([x, 10, z - 20], [x, y, z], t0, c, 180, 22);
    this.shadow.ext = 70;
    // the fall: chunks of the island, cottages' tiles and petals tumble with him; clouds rush up past
    for (let i = 0; i < 70; i++) { const tt = 82.0 + i * 0.08; const k = this.kitPath(tt); this.fx.burst([k.x + Math.sin(i) * 6, k.y - 4, k.z + Math.cos(i * 1.3) * 6], tt, 10, KIND.SHARD, { speed: 6, spread: 1, life: 2.2, size: 0.5, col: [0.55, 0.42, 0.32], gain: 0.9 }); }
    for (let i = 0; i < 90; i++) { const tt = 83.0 + i * 0.05; const k = this.kitPath(tt + 0.6); this.fx.add({ p: [k.x + Math.sin(i * 2.1) * 9, k.y - 10, k.z + Math.cos(i * 1.7) * 9], v: [0, 30, 0], t0: tt, life: 1.4, size: 4.5, kind: KIND.PUFF, col: [0.9, 0.85, 0.95], gain: 0.5 }); }
    for (let i = 0; i < 260; i++) { const tt = 82.3 + i * 0.02; const k = this.kitPath(tt); this.fx.add({ p: [k.x, k.y + 1, k.z], v: [Math.sin(i) * 2, 4, Math.cos(i) * 2], t0: tt, life: 1.2, size: 0.12, kind: KIND.EMBER, col: [1, 0.6, 0.75], gain: 5 }); }
  }
  private kitPath(t: number): CharState {
    const L = lift(t);
    if (t < 47.55) { const u = sm(47.21, 47.55, t); return { x: IC.x, y: 1 + (1 - u) * 6, z: 14, yaw: 0, pose: 'land', k: u, ph: 0 }; }
    if (t < 53.2) { const u = (t - 47.75) / (53.2 - 47.75), z = 14 + Math.max(0, u) * 44; return { x: IC.x, y: 1, z, yaw: 0, pose: t < 47.75 ? 'land' : 'run', k: sm(47.75, 48.0, t) * (1 - sm(52.9, 53.2, t)), ph: (t - 47.75) * 2.7 }; }
    if (t < 73.0) return { x: IC.x - 0.5, y: 1 + L, z: 58, yaw: 0, pose: t < 58.77 ? 'lookUp' : t < 64.5 ? 'cheer' : 'lookUp', k: t < 58.77 ? sm(53.2, 53.6, t) : sm(58.77, 59.2, t), ph: t };
    if (t < 81.95) return { x: IC.x - 1.2, y: 1 + L, z: 58.5, yaw: 0.3, pose: 'dance', k: 1, ph: t * 1.38 };
    const f = t - 82.6, y0 = 1 + lift(82.6);
    return { x: IC.x - 1.2 + Math.max(0, f) * 0.8, y: f < 0 ? 1 + L : y0 - f * f * 7, z: 58.5 + Math.max(0, f) * 1.5, yaw: 0.3 + Math.max(0, f) * 1.2, pose: f < 0 ? 'lookUp' : 'fall', k: 1, ph: t };
  }
  private miraPath(t: number): CharState {
    const L = lift(t);
    if (t < 55.7) return { x: IC.x, y: -50, z: HOUSE.z0 - 1.5, yaw: Math.PI, pose: 'stand', k: 1, ph: 0 };
    if (t < 73.0) return { x: IC.x, y: HOUSE.balY + 1 + L, z: HOUSE.z0 - 1.6, yaw: Math.PI, pose: t < 59.8 ? 'read' : 'wave', k: 1, ph: t };
    if (t < 73.9) { const u = sm(73.0, 73.9, t); return { x: IC.x + 0.6 * u, y: HOUSE.balY + 1 + L - (HOUSE.balY) * u * u + Math.sin(Math.PI * u) * 2.4, z: HOUSE.z0 - 1.6 - u * 4.6, yaw: Math.PI, pose: 'leap', k: Math.sin(Math.PI * u), ph: 0 }; }
    if (t < 82.4) return { x: IC.x + 0.6, y: 1 + L, z: 59.8, yaw: Math.PI - 0.3, pose: 'dance', k: 1, ph: t * 1.38 + 0.5 };
    return { x: IC.x + 0.6, y: 1 + L, z: 59.8, yaw: Math.PI, pose: 'cheer', k: 1, ph: t };
  }
  protected override update(t: number) {
    const L = lift(t);
    this.island.position.y = L;
    this.island.rotation.z = 0;
    // L4: a floating sign that keeps pace ahead of the chase camera at eye height, facing it
    { const k = this.kitPath(t), camZ = Math.min(Math.max(4, k.z - 13), 24); this.l4g.position.set(IC.x, 69, 92); this.l4g.rotation.set(0, Math.PI, 0); this.l4g.visible = t < 55.5; void camZ; }
    this.lanS.u.uTime.value = t; this.lanI.u.uTime.value = t; this.skyL.u.uTime.value = t;
    // the heart tears on the end of the heart line: halves drift apart and twist
    const tear = sm(69.6, 71.0, t);
    this.halves[0]!.position.x = HEART.x + 11 * tear; this.halves[0]!.rotation.z = -0.25 * tear;
    this.halves[1]!.position.x = HEART.x - 11 * tear; this.halves[1]!.rotation.z = 0.25 * tear;
    for (const h of this.halves) h.position.y = HEART.y + Math.sin(t * 1.1) * 0.6 - tear * 3;
    const k = this.kitPath(t); this.shadow.center.set(k.x, k.y, k.z);
  }
  protected shot(t: number): Shot {
    const L = lift(t), k = this.kitPath(t);
    const kh = new THREE.Vector3(k.x, k.y + 1.2, k.z);
    let pos: THREE.Vector3, look: THREE.Vector3, fov = 58, ap = 4;
    if (t < 53.2) { // chase up the lane
      const u = sm(47.21, 47.9, t);
      pos = new THREE.Vector3(IC.x + 0.6, 7.5 + (1 - u) * 6, Math.min(Math.max(4, k.z - 13), 24)); look = new THREE.Vector3(IC.x, 40, 80);
      
    } else if (t < 58.77) { // under her balcony: swing round low, looking up past Kit to the window, L5 over the roof
      const tr = camTrack([{ t: 53.2, p: [IC.x + 0.6, 5.0, 49.2], l: [IC.x, 9, 70], fov: 58 }, { t: 55.9, p: [IC.x + 2.6, 2.4, 54], l: [IC.x, 11, 63], fov: 62 }, { t: 57.4, p: [IC.x - 1.8, 4.5, 50], l: [IC.x, 16, 66], fov: 64 }, { t: 58.77, p: [IC.x + 1.2, 3.2, 44], l: [IC.x, 24, 74], fov: 66 }], t);
      pos = new THREE.Vector3(...tr.p); look = new THREE.Vector3(...tr.l); fov = tr.fov;
      { const e = sm(53.2, 54.0, t); pos.lerp(new THREE.Vector3(IC.x + 0.8, 15, 22), e); look.lerp(new THREE.Vector3(IC.x, 38, 62), e); fov = fov * (1 - e) + 68 * e; }
    } else if (t < 64.56) { // the lift: hold at the meadow gate as the island rises past, L6 giants at the gate, then rise with it
      const tr = camTrack([{ t: 58.77, p: [IC.x + 1.2, 3.2, 47], l: [IC.x, 24, 74], fov: 66 }, { t: 59.6, p: [IC.x + 3, 5, -12], l: [IC.x, 22, 40], fov: 72 }, { t: 61.0, p: [IC.x + 26, 34, -34], l: [IC.x, 40, 24], fov: 68 }, { t: 62.9, p: [IC.x + 30, 62, -40], l: [IC.x, 70, 30], fov: 64 }, { t: 64.56, p: [IC.x, L + 30, 16], l: [IC.x, L + 10, 70], fov: 62 }], t);
      pos = new THREE.Vector3(...tr.p); look = new THREE.Vector3(...tr.l); fov = tr.fov;
      const wf = this.wordFocus(t, 6, 0.4, 0.8); if (wf) look.lerp(wf.clone().setY(wf.y + L), 0.55 * sm(59.5, 60.2, t) * (1 - sm(63.2, 64.2, t)));
    } else if (t < 73.2) { // the heart behind the house: over Kit's shoulder up the lane toward it
      const tr = camTrack([{ t: 64.56, p: [IC.x, L + 30, 16], l: [IC.x, L + 10, 70], fov: 62 }, { t: 66.5, p: [IC.x, L + 26, 22], l: [HEART.x, HEART.y - 2, HEART.z], fov: 66 }, { t: 69.6, p: [IC.x + 2, L + 34, 30], l: [HEART.x, HEART.y + 4, HEART.z], fov: 68 }, { t: 72.9, p: [IC.x + 1, L + 36, 28], l: [HEART.x, HEART.y + 8, HEART.z], fov: 68 }, { t: 73.6, p: [IC.x + 1.5, L + 8, 44], l: [IC.x, L + 6, 64], fov: 62 }], t);
      pos = new THREE.Vector3(...tr.p); look = new THREE.Vector3(...tr.l); fov = tr.fov;
    } else if (t < 81.95) { // Kit + Mira on the lane: slow orbit, L9 tumbling round them
      // frontal push down the lane axis (clear of every roof): the pair at the bottom, L9 above them, the house behind
      const u = sm(73.2, 81.95, t), e = sm(73.2, 74.0, t);
      const fr = new THREE.Vector3(IC.x + 0.8 * Math.sin(t * 0.5), L + 12 - 1.5 * u, 36 + 7 * u);
      pos = new THREE.Vector3(IC.x + 1.5, L + 8, 44).lerp(fr, e); look = new THREE.Vector3(IC.x, L + 22, 60); fov = 66;
      ap = 6;
    } else { // the fall: chase Kit down through the crumbling island into the clouds
      const fa = (t - 82) * 1.3; const fp = new THREE.Vector3(k.x + Math.sin(fa) * 7, k.y + 3.5, k.z + Math.cos(fa) * 7);
      pos = new THREE.Vector3(IC.x + 2.5 * Math.sin(t * 0.6), L + 6, 49).lerp(fp, sm(81.95, 82.9, t)); look = kh.clone();
      fov = 62 + 10 * sm(83, 85, t);
    }
    pos.add(new THREE.Vector3(...drift(t, 0.05)));
    const white = sm(86.6, 87.65, t);
    return { p: [pos.x, pos.y, pos.z], l: [look.x, look.y, look.z], fov, focus: pos.distanceTo(kh), aperture: ap, post: { flash: white * 1.4 + Math.exp(-Math.max(0, 47.6 - t) * 0) * 0 + (t < 47.5 ? (1 - sm(47.21, 47.5, t)) * 0.9 : 0) } };
  }
}
