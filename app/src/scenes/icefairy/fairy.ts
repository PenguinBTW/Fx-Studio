// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// icefairy — recreation of ICE "Fairy - Minecraft Animation" (40.7 s) on the engine voxel stage. Sections own a
// group + look; the camera and characters come from the pure timeline (timeline.ts), sets from sets/*.ts.
import * as THREE from 'three';
import { VoxelStage, type Shot } from '../../engine/voxel/render/stage';
import { LOOKS, lerpLook, type Look } from '../../engine/voxel/render/looks';
import { VoxelCharacter } from '../../engine/voxel/render/character';
import { Flock } from '../../engine/voxel/render/life';
import { PK } from '../../engine/voxel/render/particles';
import { LightField } from '../../engine/voxel/core/light';
import { Grid } from '../../engine/voxel/core/grid';
import { B, BLOCKS } from '../../engine/voxel/core/blocks';
import { PATH, randAxis, type Flight } from '../../engine/voxel/core/choreo';
import { smooth, hash3, type V3 } from '../../engine/voxel/core/math';
import { loadFont } from './lib/vfont';
import { Text3D, textEnv } from './lib/text3d';
import { heroSkin, fairySkin, applySkin } from './lib/skins';
import { makeWings, poseWings, type WingSet } from './lib/wings';
import { buildCave, type Fonts, type CaveOut } from './sets/cave';
import { buildVillage } from './sets/village';
import { buildDesk, DESK } from './sets/desk';
import { Book } from './lib/book';
import { JQ } from './jq';
import { S, W, camera, hero, fairy, heroFI, fairyFI, heroJN, fairyJN, heroPQ, fairyPQ, O_DESK, sectionAt, type Section } from './timeline';

const FONT = (f: string) => `mcpack/fonts/${f}`;
const look = (base: Look, o: Partial<Look> & { postO?: any }): Look => { const { postO, ...rest } = o; return { ...base, ...rest, post: { ...base.post, ...(postO ?? {}) } }; };
const G0 = LOOKS.goldenHour!;
const LOOK_CAVE = look(G0, {
  zenith: [0.35, 0.5, 0.6], mid: [0.3, 0.4, 0.45], horizon: [0.25, 0.3, 0.3], glow: [0.4, 0.4, 0.3], ground: [0.05, 0.06, 0.05],
  sunDir: [0.25, 0.93, 0.27], sunDisc: [0, 0, 0], sunSize: 0, halo: [0, 0, 0], light: [2.6, 2.5, 2.2], lightDir: [0.22, 0.78, 0.58],
  hemiSky: [0.58, 0.68, 0.8], hemiGround: [0.26, 0.24, 0.22], hemi: 0.85, fog: [0.1, 0.13, 0.15], fogDensity: 0.006,
  blockLight: [1.0, 0.66, 0.34], minLight: 0.07, emisGain: 2.6, clouds: 0, rays: 0,
  postO: { bloom: 0.95, bloomThreshold: 0.8, halation: 0.3, vignette: 0.38, grade: { lift: [0.0, 0.004, 0.01], gamma: [0.97, 0.96, 0.95], gain: [1.02, 1.0, 0.98], saturation: 1.18 } },
});
const LOOK_GLADE = look(LOOK_CAVE, { light: [4.4, 4.2, 3.8], lightDir: [0.12, 0.97, 0.2], hemi: 1.35, hemiSky: [0.7, 0.8, 0.8], fog: [0.42, 0.5, 0.46], fogDensity: 0.012, postO: { bloom: 1.0, bloomThreshold: 0.78, halation: 0.36, vignette: 0.32, grade: { gamma: [0.94, 0.93, 0.95], gain: [1.08, 1.05, 1.0], saturation: 1.25 } } });
const LOOK_VOID = look(LOOK_CAVE, { zenith: [0, 0, 0], mid: [0, 0, 0], horizon: [0.01, 0.01, 0.015], glow: [0, 0, 0], ground: [0, 0, 0], stars: 1.6, moon: 0, light: [1.8, 1.8, 2.0], hemi: 0.7, hemiSky: [0.7, 0.7, 0.8], fog: [0, 0, 0], fogDensity: 0.0, postO: { bloom: 0.8, bloomThreshold: 0.95, vignette: 0.45 } });

const LOOK_VILLAGE = look(G0, {
  zenith: [0.03, 0.025, 0.02], mid: [0.04, 0.03, 0.025], horizon: [0.06, 0.045, 0.03], glow: [0.2, 0.15, 0.08], ground: [0.02, 0.02, 0.015],
  sunDir: [-0.32, 0.5, -0.8], sunDisc: [0, 0, 0], sunSize: 0, halo: [0, 0, 0], light: [4.2, 3.8, 3.0], lightDir: [-0.35, 0.75, -0.55],
  hemiSky: [0.75, 0.82, 0.66], hemiGround: [0.34, 0.36, 0.22], hemi: 1.3, fog: [0.6, 0.62, 0.46], fogDensity: 0.006, clouds: 0, rays: 0.42,
  blockLight: [1.0, 0.7, 0.36], minLight: 0.1, emisGain: 2.4,
  postO: { bloom: 0.95, bloomThreshold: 0.8, halation: 0.34, vignette: 0.32, grade: { lift: [0.0, 0.004, 0.0], gamma: [0.95, 0.94, 0.97], gain: [1.08, 1.05, 0.96], saturation: 1.25 } },
});
const LOOK_DESK = look(LOOK_VILLAGE, {
  sunDir: [-0.55, 0.6, 0.58], light: [1.5, 1.05, 0.7], lightDir: [-0.55, 0.6, 0.58], hemiSky: [0.5, 0.4, 0.3], hemiGround: [0.2, 0.14, 0.1], hemi: 0.45,
  fog: [0.05, 0.035, 0.025], fogDensity: 0.0012, rays: 0, emisGain: 3.0, minLight: 0.06,
  postO: { bloom: 1.05, bloomThreshold: 0.72, halation: 0.4, vignette: 0.46, grade: { lift: [0.004, 0.0, 0.0], gamma: [0.96, 0.95, 0.97], gain: [1.1, 1.02, 0.9], saturation: 1.2 } },
});
const LOOK_SHAFT = look(LOOK_DESK, {
  sunDir: [0.05, 0.99, 0.05], light: [2.2, 2.0, 1.8], lightDir: [0.05, 0.99, 0.05], hemiSky: [0.85, 0.82, 0.9], hemiGround: [0.6, 0.35, 0.7], hemi: 1.45, minLight: 0.14,
  fog: [0.08, 0.04, 0.12], fogDensity: 0.004, emisGain: 2.8,
  postO: { bloom: 1.0, bloomThreshold: 0.75, halation: 0.35, vignette: 0.42, grade: { gamma: [0.96, 0.96, 0.95], gain: [1.02, 1.0, 1.06], saturation: 1.2 } },
});

interface Word3 { tx: Text3D; t0: number; t1: number; style?: 'pop' | 'rise' | 'drop' | 'fade'; build?: number; stagger?: number; sec: Section[] }

export default class Fairy extends VoxelStage {
  private F!: Fonts;
  private C!: CaveOut;
  private hero!: VoxelCharacter; private fairy!: VoxelCharacter;
  private fairyLight = new THREE.PointLight(0xffd0f0, 0, 14, 1.6); private impactLight = new THREE.PointLight(0xff8ac0, 0, 12, 1.4); private fill = new THREE.DirectionalLight(0xeaf2ff, 0);
  private wings!: WingSet;
  private groups: Partial<Record<Section | 'cave' | 'desk', THREE.Group>> = {};
  private words: Word3[] = [];
  private heartCubes!: THREE.InstancedMesh; private heartPts: { p: V3; t: number }[] = [];
  private flocks: Flock[] = [];
  private jq!: JQ; private wingsS!: WingSet;
  private book!: Book; private village = new THREE.Group(); private flames: THREE.PointLight[] = []; private portalLight = new THREE.PointLight(0xb050ff, 0, 120, 1.2);

  private grp(k: Section | 'cave' | 'desk') { let g = this.groups[k]; if (!g) { g = new THREE.Group(); g.name = k; this.S.add(g); this.groups[k] = g; } return g; }

  protected async build() {
    this.look = LOOK_CAVE;
    await textEnv(this.ctx.renderer);
    const [serifB, sans, script, harlow, times, timesI, georgiaB, round] = await Promise.all([FONT('timesbd.ttf'), 'fonts/Archivo-w620-900.ttf', FONT('SCRIPTBL.TTF'), FONT('HARLOWSI.TTF'), FONT('times.ttf'), FONT('timesi.ttf'), FONT('georgiab.ttf'), FONT('ARLRDBD.TTF')].map(loadFont));
    const F = (this.F = { serifB: serifB!, sans: sans!, script: script!, harlow: harlow!, times: times!, timesI: timesI!, georgiaB: georgiaB!, round: round! });
    // ---------------------------------------------------------------- CAVE (A-E)
    const C = (this.C = buildCave(F));
    const letterGrid = new Grid('letters'), letterSpan = new Map<string, [number, number]>();
    for (const L of C.letters) for (const c of L.cells) {
      letterGrid.set(c.x, c.y, c.z, c.id, c.st ?? 0);
      const timed = L.name === 'she' || L.name === 'was' || L.name === 'a';
      const ap = timed ? L.t - 0.05 + c.g * 0.07 + (L.name === 'she' ? 0 : (c.y - 1) * 0.012) + hash3(c.x, c.y, c.z) * 0.06 : -1e9;
      letterSpan.set(`${c.x},${c.y},${c.z}`, [ap, C.vanish(c.x, c.y, c.z)]);
    }
    const lf = LightField.fromGrids([C.rock, C.walk, letterGrid], { coveredSky: 12 });
    const cave = this.grp('cave');
    const van = (x: number, y: number, z: number): [number, number] => [-1e9, C.vanish(x, y, z)];
    // landing impact (3.42): petals / flowers / grass around the spot are blown up and land further out (Ballistic flights),
    // the floor ripples (wave on centred grids), dust + shards + pink glow
    const LAND: V3 = [0.5, 1, 4.6], blown = new Map<string, number>(), impactF: Flight[] = [];
    C.glade.each((x, y, z, id) => { const d = Math.hypot(x + 0.5 - LAND[0], z + 0.5 - LAND[2]); if (d > 4.2 || y > 3) return; const t0 = 3.42 + d * 0.022; blown.set(`${x},${y},${z}`, t0);
      const a = Math.atan2(z + 0.5 - LAND[2], x + 0.5 - LAND[0]) * 0.6 + Math.atan2(-1, 0) * 0.4 * (z + 0.5 > LAND[2] ? 1 : 0), r = 0.8 + hash3(x, y, z) * 2.2;
      impactF.push({ id, p0: [x + 0.5, y + 0.5, z + 0.5], p1: [x + 0.5 + Math.cos(a) * r, y + 0.5, z + 0.5 + Math.sin(a) * r], t0, t1: t0 + 0.3 + hash3(z, y, x) * 0.35, t2: Infinity, path: PATH.Ballistic, spin: 6, ax: randAxis(x * 31 + z), sky: 14 }); });
    for (let k = 0; k < 160; k++) { const a = hash3(k, 1, 3) * Math.PI * 2, r = hash3(k, 2, 3) * 2.2; const id = [B.white_petals!, B.pink_petals!, B.short_grass!, B.moss_carpet!][k % 4]!; const t0 = 3.42 + hash3(k, 3, 3) * 0.05; impactF.push({ id, p0: [LAND[0] + Math.cos(a) * r * 0.4, 1.4, LAND[2] + Math.sin(a) * r * 0.4], p1: [LAND[0] + Math.cos(a) * (1.5 + r * 1.4), 1.5, LAND[2] + Math.sin(a) * (1.5 + r * 1.2) - 0.8], t0, t1: t0 + 0.45 + hash3(k, 4, 3) * 0.4, t2: Infinity, path: PATH.Ballistic, spin: 9, ax: randAxis(k), sky: 14 }); }
    this.addFlights(impactF, { parent: cave, castShadow: true });
    this.addGrid(C.rock, { light: { field: lf }, parent: cave, span: van, floorY: -6, centres: true });
    this.addGrid(C.glade, { light: { field: lf }, parent: cave, span: (x, y, z) => [-1e9, Math.min(blown.get(`${x},${y},${z}`) ?? 1e9, C.vanish(x, y, z))], centres: true });
    this.addGrid(C.walk, { light: { field: lf }, parent: cave, span: van });
    this.addGrid(letterGrid, { light: { field: lf }, parent: cave, span: (x, y, z) => letterSpan.get(`${x},${y},${z}`) ?? null });
    // checker floor of the void (E): appears under the pair as the glade dissolves
    const chk = new Grid('checker');
    for (let x = -14; x <= 14; x++) for (let z = -8; z <= 22; z++) if (Math.hypot(x, z - 4) < 15) chk.set(x, 0, z, (x + z) & 1 ? B.black_concrete! : B.gray_concrete!);
    this.addGrid(chk, { constLight: [12, 0], parent: cave, span: (x, y, z) => [8.75 + hash3(x, y, z) * 0.3, 9.7 + Math.hypot(x, z - 4) * 0.03 + hash3(x, z, 3) * 0.5] });
    // ---------------------------------------------------------------- characters
    this.hero = new VoxelCharacter({ skin: 0xc8956d, hair: 0x2e1f12, top: 0x14a3a8, bottom: 0x3b44a8, shoes: 0x56565c }, 3);
    this.fairy = new VoxelCharacter({ skin: 0xf6d2bf, hair: 0xe0904a, top: 0xf6a6c8, bottom: 0xf6a6c8, shoes: 0xf080b0, longHair: true, skirt: true }, 4);
    applySkin(this.hero, (f) => heroSkin(f)); applySkin(this.fairy, (f) => fairySkin(f));
    this.S.add(this.hero.root, this.fairy.root, this.fairyLight, this.impactLight); this.impactLight.position.set(0.5, 1.6, 4.6); this.S.add(this.fill, this.fill.target); this.fill.castShadow = false;
    this.wings = makeWings(4.2, ['fai', 'ry']); this.S.add(this.wings.root);
    // ---------------------------------------------------------------- E: heart ribbon + floating words
    const hp: { p: V3; t: number }[] = [], seen = new Set<string>(), hc: V3 = [0.1, 12.6, 3.4], q = 0.42;
    for (let i = 0; i <= 900; i++) {
      const u = i / 900, a = Math.PI + u * Math.PI * 2; // start at the bottom tip, go up the left lobe
      const x = 16 * Math.pow(Math.sin(a), 3), y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      const gx = Math.round((x * 0.31) / q), gy = Math.round((y * 0.31) / q), k = gx + ',' + gy; if (seen.has(k)) continue; seen.add(k);
      hp.push({ p: [hc[0] + gx * q, hc[1] + gy * q, hc[2] - 0.6], t: 9.0 + u * 1.5 });
    }
    this.heartPts = hp;
    const cv = document.createElement('canvas'); cv.width = cv.height = 16; const cx = cv.getContext('2d')!; cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, 16, 16); cx.fillStyle = '#0c0c14'; cx.fillRect(2, 2, 12, 12);
    const ot = new THREE.CanvasTexture(cv); ot.magFilter = ot.minFilter = THREE.NearestFilter; ot.colorSpace = THREE.SRGBColorSpace;
    this.heartCubes = new THREE.InstancedMesh(new THREE.BoxGeometry(q * 0.92, q * 0.92, q * 0.92), new THREE.MeshBasicMaterial({ map: ot, color: new THREE.Color(1.15, 1.15, 1.2) }), hp.length);
    this.heartCubes.frustumCulled = false; this.grp('E').add(this.heartCubes);
    const add = (w: Word3, at: V3, rotY = 0, parent: THREE.Object3D = this.grp(w.sec[0]!)) => { w.tx.group.position.set(...at); w.tx.group.rotation.y = rotY; parent.add(w.tx.group); this.words.push(w); };
    add({ tx: new Text3D('H E R', { font: F.times, size: 0.62, mat: 'white', depth: 0.05, emissive: 0.6 }), t0: W.her - 0.05, t1: 10.0, sec: ['E'] }, [-5.2, 10.4, 5.0], 0.25);
    add({ tx: new Text3D('love', { font: F.timesI, size: 2.0, mat: 'white', depth: 0.12, emissive: 0.6 }), t0: W.love - 0.05, t1: 10.0, sec: ['E'], build: 0.25 }, [-5.0, 9.0, 5.0], 0.25);
    add({ tx: new Text3D('W A S', { font: F.times, size: 0.62, mat: 'white', depth: 0.05, emissive: 0.6 }), t0: W.was2 - 0.05, t1: 10.0, sec: ['E'] }, [-4.6, 7.8, 5.0], 0.25);
    add({ tx: new Text3D('extraordinary', { font: F.harlow, size: 1.7, mat: 'chrome', depth: 0.3, emissive: 0.04 }), t0: W.extra - 0.05, t1: 11.2, sec: ['E'], build: 0.22, stagger: 0.075 }, [-0.4, 13.4, 5.0], 0.12);
    // ---------------------------------------------------------------- F-I: village pop-up on the book, desk, shaft
    const deskG = this.grp('desk'); deskG.position.set(...O_DESK);
    const V = buildVillage(), Dk = buildDesk();
    this.village.position.set(0, DESK.pageY, 0); deskG.add(this.village);
    const vlf = LightField.fromGrids([V.g, V.heart], { region: [-64, -2, -44, 64, 44, 44] });
    this.addGrid(V.g, { light: { field: vlf }, parent: this.village, centres: true });
    this.addGrid(V.heart, { constLight: [14, 6], parent: this.village });
    this.addGrid(V.heartGlow, { constLight: [12, 8], parent: this.village });
    const dg = new THREE.Group(); dg.scale.setScalar(DESK.K); deskG.add(dg); this.addGrid(Dk.desk, { constLight: [12, 2], parent: dg });
    const pg = new THREE.Group(); pg.scale.setScalar(DESK.P); deskG.add(pg); this.addGrid(Dk.props, { constLight: [12, 3], parent: pg });
    this.addGrid(Dk.shaft, { constLight: [11, 5], parent: deskG });
    this.book = new Book({ W: DESK.bookW, D: DESK.bookD, pageY: DESK.pageY }); deskG.add(this.book.root);
    this.book.addSpread(0, { seed: 1, num: 42, head: 'The Fairy Garden', drop: 'O' }, { seed: 2, num: 43, head: 'Chapter Three' });
    this.book.addSpread(15.55, { seed: 3, num: 44, head: 'The Fairy Garden', medallion: null }, { seed: 4, num: 45, medallion: 'house' });
    this.book.addSpread(15.95, { seed: 5, num: 46, head: 'The Fairy Garden', drop: 'T' }, { seed: 6, num: 47, medallion: 'moon' });
    this.book.addSpread(16.25, { seed: 7, num: 116, head: 'The Fairy of the Book', medallion: 'whale', hole: true }, { seed: 8, num: 117, head: 'Chapter Nine', hole: true });
    this.book.addFlip(15.12, 15.55, { seed: 2, num: 43 }, { seed: 3, num: 44 });
    this.book.addFlip(15.5, 15.95, { seed: 4, num: 45, medallion: 'house' }, { seed: 5, num: 46, drop: 'T' });
    this.book.addFlip(16.2, 16.7, { seed: 6, num: 47, medallion: 'moon' }, { seed: 7, num: 116, medallion: 'whale' });
    for (const f of Dk.flames) { const L = new THREE.PointLight(0xffa04a, 0, 260, 1.15); L.position.set(...f); deskG.add(L); this.flames.push(L); }
    this.portalLight.position.set(0, DESK.shaftBottom + 6, 2); deskG.add(this.portalLight);
    for (let k = 0; k < 12; k++) {
      const cv = document.createElement('canvas'); cv.width = 16; cv.height = 12; const c2 = cv.getContext('2d')!, hue = (k * 47) % 360;
      c2.fillStyle = `hsl(${hue},55%,62%)`; c2.fillRect(0, 0, 16, 12); c2.fillStyle = `hsl(${(hue + 120) % 360},45%,38%)`; c2.fillRect(0, 7, 16, 5);
      c2.fillStyle = '#fff3c0'; c2.fillRect(3 + (k % 5) * 2, 2, 3, 3); c2.fillStyle = '#3a2410'; c2.fillRect(0, 0, 16, 1); c2.fillRect(0, 11, 16, 1); c2.fillRect(0, 0, 1, 12); c2.fillRect(15, 0, 1, 12);
      const tx = new THREE.CanvasTexture(cv); tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace;
      const a = k * 2.4, y = -18 - k * 4.2, r = DESK.holeR - 0.9, m = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide }));
      m.position.set(Math.cos(a) * r, y, 2 + Math.sin(a) * r * 0.87); m.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); m.rotateZ((hash3(k, 1, 1) - 0.5) * 0.6); deskG.add(m);
    }
    const D3 = (x: number, y: number, z: number): V3 => [x, y, z];
    const flat = (w: Word3, at: V3, rotZ = 0) => { add(w, at, 0, deskG); w.tx.group.rotation.set(-Math.PI / 2, 0, rotZ); };
    const vw = (w: Word3, at: V3, rotX = 0) => { add(w, at, 0, deskG); w.tx.group.rotation.set(rotX, 0, 0); };
    vw({ tx: new Text3D('extraordinary', { font: F.harlow, size: 3.0, mat: 'rainbow', depth: 0.5, emissive: 0.3 }), t0: 10.95, t1: 12.25, sec: ['F'], build: 0.12, stagger: 0.02 }, D3(0, 20.5, -8.5));
    vw({ tx: new Text3D('S O M E T H I N G', { font: F.times, size: 1.1, mat: 'white', depth: 0.08, emissive: 0.5 }), t0: W.something - 0.05, t1: 13.65, sec: ['F'] }, D3(-4, 17.5, 2));
    vw({ tx: new Text3D('straight', { font: F.script, size: 2.6, mat: 'gold', depth: 0.3, emissive: 0.35 }), t0: W.straight2 - 0.05, t1: 13.65, sec: ['F'] }, D3(3.5, 15.5, 10));
    vw({ tx: new Text3D('O U T', { font: F.times, size: 4.5, mat: 'white', depth: 0.3, emissive: 0.5 }), t0: W.out - 0.05, t1: 14.95, sec: ['F', 'G'] }, D3(-9, 44, 24), -0.9);
    vw({ tx: new Text3D('O F', { font: F.times, size: 4.5, mat: 'white', depth: 0.3, emissive: 0.5 }), t0: W.of - 0.05, t1: 14.95, sec: ['F', 'G'] }, D3(9, 44, 24), -0.9);
    flat({ tx: new Text3D('a', { font: F.script, size: 11, mat: 'gold', depth: 0.9, emissive: 0.3 }), t0: W.a2 - 0.05, t1: 15.05, sec: ['G'] }, D3(-30, 9.6, 38));
    flat({ tx: new Text3D('book', { font: F.script, size: 11, mat: 'gold', depth: 0.9, emissive: 0.3 }), t0: W.book - 0.05, t1: 15.05, sec: ['G'] }, D3(-8, 9.6, 38));
    { const ink = (txt: string, size: number, t0: number, at: V3) => { const w: Word3 = { tx: new Text3D(txt, { font: F.harlow, size, mat: 'ink', depth: 0.25 }), t0, t1: 17.7, sec: ['H'] }; (w as any).ink = true; flat(w, at); };
      ink('she', 14, W.she2 - 0.05, D3(-34, 8.9, -2)); ink('had', 8, W.had - 0.05, D3(-46, 8.9, 26)); ink('me', 8, W.me - 0.05, D3(-26, 8.9, 26)); }
    flat({ tx: new Text3D('hooked', { font: F.harlow, size: 10, mat: 'ink', depth: 0.3 }), t0: W.hooked - 0.05, t1: 17.7, sec: ['H'] }, D3(38, 9.9, 34));
    vw({ tx: new Text3D('under', { font: F.script, size: 9, mat: 'gold', depth: 0.7, emissive: 0.4 }), t0: W.under - 0.05, t1: 18.5, sec: ['H', 'I'] }, D3(0, 18, -18), -0.8);
    flat({ tx: new Text3D('her', { font: F.harlow, size: 6, mat: 'pink', depth: 0.45, emissive: 0.5 }), t0: W.her2 - 0.05, t1: 19.3, sec: ['I'] }, D3(-3, -30, 2));
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2, w: Word3 = { tx: new Text3D('spell', { font: F.harlow, size: 4.2, mat: 'white', depth: 0.35, emissive: 0.6 }), t0: W.spell + k * 0.18, t1: 20.35, sec: ['I'] }; flat(w, D3(Math.cos(a) * 8, -58, 2 + Math.sin(a) * 8), -a + Math.PI / 2); (w as any).spin = { a, c: [0, -58, 2] }; }
    this.jq = new JQ(this, F); this.jq.build();
    this.wingsS = makeWings(1.5, null); this.S.add(this.wingsS.root);
    for (let k = 0; k < 46; k++) { const a = hash3(k, 1, 8) * Math.PI * 2, r = 8 + hash3(k, 2, 8) * 44; this.fx.burst([O_DESK[0] + Math.cos(a) * r, 22 + hash3(k, 3, 8) * 14, O_DESK[2] + Math.sin(a) * r * 0.7 - 4], 13.55 + hash3(k, 4, 8) * 0.5, 3, PK.CLOUD, { speed: 2, dir: [0, 1, 0], spread: 0.6, life: 1.6, size: 9, col: [0.95, 0.97, 0.95], gain: 0.42 }); }
    // ---------------------------------------------------------------- life + particles
    const bf = new Flock({ kind: 'butterfly', n: 40, centre: [0, 4, 4], radius: [1.5, 7], height: [0, 6], speed: 0.8, size: 0.7, colors: [0xffffff, 0xd8f0ff, 0xffe0f4, 0xe0e8ff] });
    this.flocks.push(bf); this.grp('D').add(bf.mesh);
    const bf2 = new Flock({ kind: 'butterfly', n: 50, centre: [0, 10, 4], radius: [2, 9], height: [-4, 6], speed: 0.9, size: 0.6, colors: [0xffffff, 0xcfe8ff, 0xffe0f4] });
    this.flocks.push(bf2); this.grp('E').add(bf2.mesh);
    { // E: the glade breaks into floating blocks drifting up into the void
      const fl: Flight[] = []; let n = 0;
      for (const g of [C.rock, C.glade]) g.each((x, y, z, id) => { if (n > 2600 || !id) return; const d = Math.hypot(x - 0.5, y - 2, z - 4); if (d > 26 || hash3(x, y, z) > 0.09) return; if (!BLOCKS[id]!.opaque && hash3(x, z, y) > 0.3) return; if (z > -2 && Math.abs(x) < 12) return; const t0 = C.vanish(x, y, z); n++;
        fl.push({ id, p0: [x + 0.5, y + 0.5, z + 0.5], p1: [x + 0.5 + Math.sign(x || 1) * hash3(x, 1, z) * 6, y + 6 + hash3(x, y, 2) * 14, z + 0.5 - hash3(z, 2, x) * 8], t0, t1: t0 + 2.4, t2: t0 + 2.2, path: PATH.Ease, spin: 3, s0: 1, ax: randAxis(x * 7 + z), sky: 12 }); });
      this.addFlights(fl, { parent: this.grp('cave'), castShadow: false });
    }
    this.fx.field(PK.DUST, 500, [60, 50, 60], [1, 0.9, 0.7], 2.2, 0.035);
    this.fx.field(PK.FIREFLY, 160, [60, 60, 60], [1.0, 0.75, 0.35], 3.0, 0.05);
    this.fx.field(PK.PETAL, 160, [60, 40, 60], [0.98, 0.72, 0.84], 1, 0.06);
    // landing burst (3.42) + fairy trail + pop (6.55)
    const land: V3 = [0.5, 1.4, 4.6];
    this.fx.burst(land, 3.42, 420, PK.SHARD, { speed: 9, life: 1.5, size: 0.12, col: [1, 0.92, 0.96], gain: 1.5, spread: 0.85, dir: [0, 1, 0] });
    this.fx.burst(land, 3.42, 200, PK.SPARK, { speed: 6, life: 0.7, size: 0.09, col: [1, 0.55, 0.75], gain: 6, spread: 1 });
    this.fx.burst([land[0], 1.1, land[2]], 3.44, 26, PK.CLOUD, { speed: 5, dir: [0, 0.2, 0], spread: 1, life: 1.6, size: 1.8, col: [0.92, 0.9, 0.92], gain: 0.55 });
    this.fx.burst(land, 3.42, 90, PK.BIT, { speed: 6, life: 1.0, size: 0.14, col: [0.45, 0.7, 0.3], gain: 1, spread: 0.9, dir: [0, 1, 0] });
    this.fx.burst(land, 3.42, 30, PK.CLOUD, { speed: 3, life: 1.2, size: 1.4, col: [0.8, 0.85, 0.8], gain: 0.5, spread: 1 });
    for (let k = 0; k < 60; k++) { const tt = 4.0 + k * 0.042; const f = fairy(tt).pl.p, a = tt * 9; this.fx.burst([f[0] + Math.cos(a) * 0.8, f[1] + 1.2 + Math.sin(tt * 4) * 0.4, f[2] + Math.sin(a) * 0.8], tt, 6, PK.SPARK, { speed: 0.6, life: 0.9, size: 0.06, col: [0.7, 0.9, 1], gain: 5, spread: 1 }); }
    this.fx.burst([-0.3, 3.2, 3.2], 6.5, 400, PK.SPARK, { speed: 5, life: 1.0, size: 0.09, col: [1, 0.6, 0.85], gain: 5, spread: 1 });
    this.fx.burst([-0.3, 3.2, 3.2], 6.5, 160, PK.SHARD, { speed: 4, life: 1.3, size: 0.1, col: [1, 0.75, 0.9], gain: 2, spread: 1 });
    for (let k = 0; k < 18; k++) this.fx.burst([0.3, 3.5, 4], 6.9 + k * 0.1, 14, PK.SPARK, { speed: 2.4, life: 1.2, size: 0.07, col: [1, 1, 1], gain: 6, spread: 1 });
  }

  protected override lookAt(t: number): Look {
    { const jl = this.jq.look(t); if (jl) return jl; }
    if (t < 3.0) return LOOK_CAVE;
    if (t < S.E) return lerpLook(LOOK_CAVE, LOOK_GLADE, smooth(3.0, 3.6, t));
    if (t < S.F) return lerpLook(LOOK_GLADE, LOOK_VOID, smooth(8.7, 9.8, t));
    if (t < S.H) return lerpLook(LOOK_VILLAGE, LOOK_DESK, smooth(13.55, 13.95, t));
    if (t < S.J) return lerpLook(LOOK_DESK, LOOK_SHAFT, smooth(17.7, 18.5, t));
    return LOOK_VOID;
  }

  protected override update(t: number, wt: number) {
    const sec = sectionAt(t);
    const caveOn = t < S.F;
    this.grp('cave').visible = caveOn;
    for (const k of Object.keys(this.groups) as (Section | 'cave' | 'desk')[]) if (k !== 'cave' && k !== 'desk') this.groups[k]!.visible = k === sec;
    const deskOn = t >= S.F && t < S.J; this.grp('desk').visible = deskOn;
    if (deskOn) {
      const fold = 1 - smooth(14.82, 15.12, t); this.village.visible = fold > 0.02; this.village.scale.set(1, Math.max(0.01, fold), 1); this.village.position.y = DESK.pageY - (1 - fold) * 4;
      this.book.update(t);
      const fl = smooth(13.3, 13.8, t) * (1 - smooth(17.8, 18.6, t)); this.flames.forEach((L, i) => (L.intensity = fl * 55 * (0.9 + 0.1 * Math.sin(t * 13 + i * 2.1))));
      this.portalLight.intensity = t > 17.8 ? 80 : 0;
      for (const w of this.words) { const sp = (w as any).spin; if (sp) { const a = sp.a + (t - 18.3) * 1.6; w.tx.group.position.set(sp.c[0] + Math.cos(a) * 8, sp.c[1] + Math.max(0, 20.1 - t) * 2, sp.c[2] + Math.sin(a) * 8); w.tx.group.rotation.set(-Math.PI / 2, 0, -a + Math.PI / 2); } }
    }
    this.U.wave(0, [0.5, 1, 4.6], 3.42, 0.55, 16, 2.2, 0.09);
    this.impactLight.intensity = t > 3.42 && t < 4.4 ? 60 * Math.exp(-(t - 3.42) * 5) : 0;
    // camera-side fill so the faces of the ravine letters read (ICE's shader light is frontal); off outside the cave
    { const on = t < S.D; this.fill.intensity = on ? (t < 3.3 ? 1.5 : 0.7) : 0; this.fill.position.set(this.cam.position.x - 8, this.cam.position.y + 14, this.cam.position.z + 30); this.fill.target.position.set(0, 30, -10); this.fill.target.updateMatrixWorld(); }
    // B&W world from the flash (characters + wings keep their colour)
    const bw = t >= S.D && t < S.F ? 1 : 0;
    this.U.uWorldSat.value = 1 - bw; this.sky.u.uSat.value = 1 - bw * 0.0; this.fx.u.uSat.value = 1 - bw;
    // characters
    const h = t < S.F ? hero(t) : t < S.J ? heroFI(t) : t < S.O ? heroJN(t) : heroPQ(t), f = t < S.F ? fairy(t) : t < S.J ? fairyFI(t) : t < S.O ? fairyJN(t) : fairyPQ(t);
    this.jq.update(t);
    for (const m of this.hero.meshes) m.mesh.visible = t < S.Q || m.part === 'armR';
    const L = (p: V3) => { const lf = 1; return lf; };
    this.hero.visible = h.visible; if (h.visible) this.hero.set(h.pl, h.pose, 1, 0.1 * L(h.pl.p));
    this.fairy.visible = f.visible; if (f.visible) this.fairy.set(f.pl, f.pose, 1, 0.2);
    this.fairy.u.uRim.value = (f.glow ?? 0) * (t < S.D ? 0.4 : 0.35);
    { const g = t < S.D ? (f.glow ?? 0) * (1.6 + Math.sin(t * 7) * 0.25) : t >= S.P ? (f.glow ?? 0) : 0; (this.fairy.mat as THREE.MeshLambertMaterial).emissive.setRGB(g, g * 0.96, g); }
    { const on = t >= S.L && t < S.M && f.visible; this.wingsS.root.visible = on; if (on) { this.wingsS.root.position.set(f.pl.p[0], f.pl.p[1] + 1.1, f.pl.p[2]); this.wingsS.root.rotation.set(-0.9, f.pl.yaw, 0); poseWings(this.wingsS, 1, Math.sin(t * 14) * 0.35); } }
    this.hero.u.uRim.value = t >= S.D && t < S.F ? 0.12 : t < 3.4 ? 0.22 : 0.06;
    this.fairyLight.position.set(f.pl.p[0], f.pl.p[1] + 1.2, f.pl.p[2] + 0.4); this.fairyLight.intensity = f.visible ? (t < S.D ? 9 : 4) : 0;
    this.hero.setFace(t > 6.0 && t < 6.7 ? 'surprise' : t >= S.D ? 'smile' : ((t + 0.7) % 3.1) < 0.12 ? 'blink' : 'open');
    this.fairy.setFace(t >= S.D ? 'smile' : 'open');
    // giant wings (D-E)
    const wOn = t >= S.D && t < S.F; this.wings.root.visible = wOn;
    if (wOn) {
      const open = smooth(S.D, S.D + 0.45, t), flap = Math.sin(t * 5.2) * 0.18;
      this.wings.root.position.set(f.pl.p[0], f.pl.p[1] + 1.25, f.pl.p[2] - 0.25); this.wings.root.rotation.set(0, f.pl.yaw, 0);
      poseWings(this.wings, open, flap);
      const lab = smooth(W.fairy - 0.06, W.fairy + 0.14, t); for (const m of this.wings.labels) { m.visible = lab > 0.01; m.scale.setScalar(Math.max(0.001, lab * (1 + 0.15 * Math.sin(Math.min(1, lab) * Math.PI)))); }
    }
    // heart ribbon (E)
    if (sec === 'E') {
      const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
      this.heartPts.forEach((h, i) => { const u = (t - h.t) / 0.12; if (u <= 0) { this.heartCubes.setMatrixAt(i, Z); return; } const s = Math.min(1, u) * (1 + 0.3 * Math.max(0, 1 - Math.abs(u - 1))); M.makeScale(s, s, s).setPosition(h.p[0], h.p[1] + Math.sin(t * 2 + i * 0.2) * 0.04, h.p[2]); this.heartCubes.setMatrixAt(i, M); });
      this.heartCubes.instanceMatrix.needsUpdate = true;
    }
    for (const w of this.words) { if (!w.sec.includes(sec)) { w.tx.group.visible = false; continue; } w.tx.animate(t, w.t0, w.t1, { build: w.build, style: w.style, stagger: w.stagger });
      if ((w as any).ink && w.tx.group.visible) { let k = 1; for (const f of this.book.flips) { const u = (t - f.t0) / (f.t1 - f.t0); if (u > 0.5 && u < 1.12) k = Math.min(k, Math.abs(u - 0.81) / 0.31); } w.tx.group.scale.setScalar(Math.max(0.001, Math.min(1, k))); } }
    for (const fl of this.flocks) fl.update(t, wt);
  }

  protected shot(t: number): Shot {
    const c = camera(t), post: any = {};
    if (t >= S.D && t < S.D + 0.22) post.flash = (1 - (t - S.D) / 0.22) * 0.95;
    if (t > 23.5 && t < 23.95) post.flash = t < 23.72 ? smooth(23.5, 23.72, t) * 0.95 : (1 - smooth(23.72, 23.95, t)) * 0.95;
    if (t > 30.3 && t < 30.6) post.flash = Math.max(post.flash ?? 0, (1 - Math.abs(t - 30.4) / 0.2) * 0.55);
    if (t >= S.D - 0.12 && t < S.D) post.flash = ((t - (S.D - 0.12)) / 0.12) * 0.9;
    if (t >= 3.42 && t < 3.75) { const k = Math.exp(-(t - 3.42) * 9) * 6; post.shake = [Math.sin(t * 83) * k, Math.cos(t * 71) * k]; }
    return { p: c.p, l: c.l, fov: c.fov, roll: c.roll, aperture: c.aperture, focus: c.focus, shadowExt: c.shadowExt, shadowAt: c.shadowAt, near: c.near ?? 0.08, post };
  }
}
