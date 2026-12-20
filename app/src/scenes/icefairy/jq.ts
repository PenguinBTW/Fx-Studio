// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// icefairy sections J-Q (20.3-40.7 s) render side: portal tunnel + stage + pixel moon, checker path through the void
// with neon pixel words, the floating forest island + heart maze, the puffy heart rising into the sky (day -> night),
// the underwater reef with fish schools and the hooked rose heart, the night pond and the POV ending.
import * as THREE from 'three';
import type { VoxelStage } from '../../engine/voxel/render/stage';
import { LOOKS, type Look } from '../../engine/voxel/render/looks';
import { Grid } from '../../engine/voxel/core/grid';
import { B } from '../../engine/voxel/core/blocks';
import { wordCells, type FontName } from '../../engine/voxel/core/font';
import { qYaw, smooth, hash3, type V3 } from '../../engine/voxel/core/math';
import { PK } from '../../engine/voxel/render/particles';
import { LightField } from '../../engine/voxel/core/light';
import { Text3D } from './lib/text3d';
import { PATH, randAxis } from '../../engine/voxel/core/choreo';
import { voxelText } from './lib/vfont';
import { buildStage, puffyHeart, STG } from './sets/stage';
import { buildSea } from './sets/sea';
import type { Fonts } from './sets/cave';
import { S, W, O_STAGE, O_REEF, O_POND, heartPose, hookHeart, MAZE_C, ISLE } from './timeline';

const look = (base: Look, o: Partial<Look> & { postO?: any }): Look => { const { postO, ...rest } = o; return { ...base, ...rest, post: { ...base.post, ...(postO ?? {}) } }; };
const G0 = LOOKS.goldenHour!, D0 = LOOKS.day!, N0 = LOOKS.nightSnow!;
export const LOOK_PORTAL = look(G0, { zenith: [0.2, 0.04, 0.35], mid: [0.25, 0.05, 0.4], horizon: [0.35, 0.08, 0.5], glow: [0.4, 0.1, 0.6], ground: [0.1, 0.02, 0.2], sunDisc: [0, 0, 0], sunSize: 0, halo: [0, 0, 0], light: [1.6, 1.2, 2.2], lightDir: [0.2, 0.9, 0.3], hemiSky: [0.6, 0.34, 0.9], hemiGround: [0.3, 0.15, 0.45], hemi: 0.75, fog: [0.22, 0.06, 0.36], fogDensity: 0.016, clouds: 0, rays: 0, emisGain: 2.6, postO: { bloom: 1.0, bloomThreshold: 0.85, vignette: 0.45, grade: { saturation: 1.3, gain: [0.85, 0.85, 0.9] } } });
export const LOOK_MOONOUT = 1;
export const LOOK_STAGE = look(G0, { zenith: [0, 0, 0], mid: [0.005, 0.002, 0.01], horizon: [0.02, 0.01, 0.03], glow: [0, 0, 0], ground: [0, 0, 0], sunDisc: [0, 0, 0], sunSize: 0, halo: [0, 0, 0], stars: 1.4, light: [0.7, 0.66, 0.78], lightDir: [0.45, 0.8, 0.35], hemiSky: [0.45, 0.4, 0.62], hemiGround: [0.16, 0.12, 0.24], hemi: 0.42, fog: [0.02, 0.01, 0.04], fogDensity: 0.003, clouds: 0, rays: 0, emisGain: 2.4, postO: { halation: 0.08, bloom: 0.7, bloomThreshold: 1.1, vignette: 0.5, grade: { saturation: 1.2, gain: [0.82, 0.82, 0.86] } } });
export const LOOK_SKY = look(D0, { zenith: [0.12, 0.38, 0.95], mid: [0.35, 0.6, 1.0], horizon: [0.75, 0.88, 1.0], ground: [0.3, 0.55, 1.0], sunDir: [0.3, 0.8, 0.5], light: [3.6, 3.4, 3.0], lightDir: [0.3, 0.85, 0.4], hemi: 1.1, fog: [0.55, 0.72, 0.98], fogDensity: 0.0016, clouds: 1, cloudCover: 0.55, postO: { bloom: 0.55, bloomThreshold: 1.0, vignette: 0.36, grade: { saturation: 1.3, gain: [0.86, 0.88, 0.95] } } });
export const LOOK_NIGHT = look(N0, { zenith: [0.01, 0.02, 0.1], mid: [0.05, 0.05, 0.2], horizon: [0.25, 0.1, 0.35], ground: [0.2, 0.08, 0.3], glow: [0.3, 0.1, 0.4], stars: 1.6, moon: 0, light: [0.8, 0.8, 1.4], hemi: 0.6, fog: [0.05, 0.04, 0.12], fogDensity: 0.001, clouds: 0.3 });
export const LOOK_REEF = look(D0, { zenith: [0.1, 0.5, 0.75], mid: [0.08, 0.4, 0.62], horizon: [0.05, 0.3, 0.5], ground: [0.02, 0.15, 0.25], sunDir: [0.1, 0.95, 0.2], light: [2.2, 2.9, 3.0], lightDir: [0.1, 0.95, 0.2], hemiSky: [0.5, 0.85, 1.0], hemiGround: [0.3, 0.5, 0.55], hemi: 1.2, fog: [0.08, 0.42, 0.6], fogDensity: 0.03, clouds: 0, rays: 0.5, postO: { bloom: 0.8, bloomThreshold: 0.85, vignette: 0.4, grade: { saturation: 1.3, gain: [0.95, 1.05, 1.1] } } });
export const LOOK_POND = look(N0, { zenith: [0.01, 0.02, 0.04], mid: [0.02, 0.03, 0.05], horizon: [0.03, 0.04, 0.06], stars: 0, moon: 0, light: [1.0, 1.15, 1.5], lightDir: [-0.3, 0.8, 0.4], hemiSky: [0.45, 0.55, 0.62], hemiGround: [0.18, 0.2, 0.18], hemi: 0.85, fog: [0.02, 0.04, 0.05], fogDensity: 0.012, emisGain: 3.2, blockLight: [1.0, 0.62, 0.3], minLight: 0.05, postO: { bloom: 1.1, bloomThreshold: 0.7, vignette: 0.48, grade: { saturation: 1.2 } } });

interface W3 { tx: Text3D; t0: number; t1: number; build?: number; stagger?: number; on: (t: number) => boolean }
/** voxel word from the engine pixel fonts (cells on the xy plane, depth along -z) */
function pixelWord(text: string, font: FontName, id: number, depth = 1) {
  const g = new Grid('pix'), w = wordCells(text, font), ox = -Math.round(w.width / 2);
  for (const [x, y] of w.cells) for (let d = 0; d < depth; d++) g.set(ox + x, y, -d, id);
  return g;
}

export class JQ {
  stage = new THREE.Group(); reef = new THREE.Group(); pond = new THREE.Group();
  words: W3[] = []; pix: { g: THREE.Group; t0: number; t1: number; base: V3 }[] = [];
  heartG = new THREE.Group(); hookG = new THREE.Group(); line!: THREE.Mesh; rod!: THREE.Mesh;
  spot = new THREE.SpotLight(0xfff2dd, 0, 90, 0.42, 0.55, 1.0); beam!: THREE.Mesh; tunnelLight = new THREE.PointLight(0xc060ff, 0, 80, 1.1);
  tunnelG!: THREE.Object3D; pondLight = new THREE.PointLight(0xffc8e8, 0, 18, 1.4); ring!: THREE.InstancedMesh;
  fish!: THREE.InstancedMesh; fishSeeds: number[][] = [];
  endG = new THREE.Group(); endWords: { g: THREE.Group; t: number }[] = [];
  constructor(private st: VoxelStage, private F: Fonts) {}
  build() {
    const st = this.st, F = this.F;
    this.stage.position.set(...O_STAGE); this.reef.position.set(...O_REEF); this.pond.position.set(...O_POND); st.S.add(this.stage, this.reef, this.pond);
    const SG = buildStage();
    const add = (g: Grid, parent: THREE.Object3D, o: any = {}) => st.addGrid(g, { parent, ...o });
    this.tunnelG = add(SG.tunnel, this.stage, { constLight: [12, 6] }); add(SG.stage, this.stage, { constLight: [12, 2] }); add(SG.moon, this.stage, { constLight: [15, 15], castShadow: false });
    for (let k = 0; k < 3; k++) { const halo = new THREE.Mesh(new THREE.CircleGeometry(STG.moonR * (1.08 + k * 0.12), 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.55, 0.7), transparent: true, opacity: 0.16 - k * 0.04, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(STG.moon[0], STG.moon[1], STG.moon[2] - 0.6); this.stage.add(halo); }
    add(SG.path, this.stage, { constLight: [13, 2] }); add(SG.islets, this.stage, { constLight: [13, 2] });
    const ilf = LightField.fromGrids([SG.island, SG.heartMaze], { coveredSky: 9 });
    add(SG.island, this.stage, { light: { field: ilf }, centres: true });
    // the red heart border lifts off the maze and streams into the inflating puffy heart (29.9-30.35)
    const border = new Map<string, number>(), mazeF: any[] = [], tgt: V3[] = [];
    SG.puffy.each((x, y, z) => { if (hash3(x, y, z) < 0.3) tgt.push([MAZE_C[0] + x * 0.42, MAZE_C[1] + 0.5 + y * 0.42, MAZE_C[2] + z * 0.42]); });
    let bi = 0; SG.heartMaze.each((x, y, z, id) => { if (id !== B.red_concrete && id !== B.red_wool && id !== B.pink_concrete) return; const d = Math.hypot(x - MAZE_C[0], z - MAZE_C[2]), t0 = 29.86 + (d / 30) * 0.18 + hash3(x, y, z) * 0.06; border.set(`${x},${y},${z}`, t0); const T = tgt[bi++ % Math.max(1, tgt.length)]!;
      mazeF.push({ id, p0: [x + 0.5, y + 0.5, z + 0.5], p1: T, t0, t1: t0 + 0.32 + hash3(z, y, x) * 0.1, t2: t0 + 0.42, path: PATH.Arc, lift: 0.5, spin: 5, s0: 1, glow: 1.2, ax: randAxis(x * 13 + z), sky: 15 }); });
    add(SG.heartMaze, this.stage, { light: { field: ilf }, span: (x: number, y: number, z: number) => { const v = border.get(`${x},${y},${z}`); return v === undefined ? null : [-1e9, v]; } });
    st.addFlights(mazeF, { parent: this.stage, castShadow: false });
    for (let k = 0; k < 30; k++) { const a = hash3(k, 1, 9) * Math.PI * 2, r = 6 + hash3(k, 2, 9) * 14; st.fx.burst([O_STAGE[0] + MAZE_C[0] + Math.cos(a) * r, MAZE_C[1] + 4 + hash3(k, 3, 9) * 10, O_STAGE[2] + MAZE_C[2] + Math.sin(a) * r], 30.3 + hash3(k, 4, 9) * 0.25, 2, PK.CLOUD, { speed: 6, dir: [Math.cos(a), 0.4, Math.sin(a)], spread: 0.4, life: 1.6, size: 7, col: [1, 1, 1], gain: 0.7 }); }
    // the puffy heart (rigid piece in stage space) + its words
    this.heartG.matrixAutoUpdate = true; this.stage.add(this.heartG);
    const hg = new THREE.Group(); hg.scale.setScalar(0.42); this.heartG.add(hg); add(SG.puffy, hg, { constLight: [15, 4] });
    hg.position.set(0, 0, 0);
    const onHeart = (txt: string, font: any, size: number, mat: any, t0: number, t1: number, at: V3, rotY = 0) => { const tx = new Text3D(txt, { font, size, mat, depth: size * 0.12, emissive: 0.35 }); tx.group.position.set(...at); tx.group.rotation.y = rotY; this.heartG.add(tx.group); this.words.push({ tx, t0, t1, on: (t) => t >= S.L && t < S.O }); };
    onHeart('TOOK', F.sans, 2.6, 'blue', W.took - 0.05, 31.25, [0, 4.2, 2.3]);
    onHeart('she', F.harlow, 2.2, 'white', W.she3 - 0.05, 31.25, [-1.2, 6.0, 2.3]);
    onHeart('had', F.harlow, 2.0, 'blue', W.had2 - 0.05, 32.0, [-1.5, 4.8, 2.3]); onHeart('me', F.harlow, 2.0, 'blue', W.me2 - 0.05, 32.0, [1.8, 3.2, 2.3]);
    // stage words
    const sw = (txt: string, font: any, size: number, mat: any, t0: number, t1: number, at: V3, parent: THREE.Object3D, rot: [number, number, number] = [0, 0, 0], on = (t: number) => t >= S.J && t < S.M, build = 0.18) => { const tx = new Text3D(txt, { font, size, mat, depth: size * 0.14, emissive: mat === 'ink' ? 0 : 0.3 }); tx.group.position.set(...at); tx.group.rotation.set(...rot); parent.add(tx.group); this.words.push({ tx, t0, t1, on, build }); };
    sw('I', F.serifB, 4.2, 'cream', W.I2 - 0.05, 23.0, [3, 2.3, -6.6], this.stage); sw('WAS', F.serifB, 4.2, 'cream', W.was3 - 0.05, 23.0, [9, 2.3, -6.6], this.stage); sw('A', F.serifB, 4.2, 'cream', W.a3 - 0.05, 23.0, [15, 2.3, -6.6], this.stage);
    sw('DARING', F.serifB, 7, 'ink', W.daring - 0.05, 23.75, [14, 13, -49.2], this.stage);
    sw('DARING', F.serifB, 7, 'ink', 23.7, 24.9, [390, 14, -35.2], this.stage, [0, 0, 0], (t) => t >= S.K && t < S.L, 0.01);
    // neon pixel words floating along the path (K)
    const neon = (txt: string, id: number, t0: number, at: V3, rotY: number) => { const g = new THREE.Group(); g.position.set(...at); g.rotation.y = rotY; g.scale.setScalar(0.42); this.stage.add(g); add(pixelWord(txt, 'block', id, 2), g, { constLight: [15, 15], castShadow: false }); this.pix.push({ g, t0, t1: 27.4, base: at }); };
    neon('HEART', B.fx_neon_red!, W.heart - 0.05, [431, 7, -40], -0.35); neon('LOOKING', B.fx_neon_red!, W.looking - 0.05, [416, 4, -56], 0.35);
    neon('FOR', B.fx_neon_pink!, W.for - 0.05, [431, 9, -68], -0.35); neon('LOVE', B.fx_neon_purple!, W.love2 - 0.05, [418, 9, -76], 0.3); neon('TO', B.fx_neon_blue!, W.to - 0.05, [429, 5, -84], -0.25);
    // CARRY: chunky colourful letters lying across the path
    { const v = voxelText(F.sans, 'CARRY', 9, { letterSpacing: 0.06 }), g = new Grid('carry'), cols = [B.purple_concrete!, B.orange_concrete!, B.pink_concrete!, B.magenta_concrete!, B.yellow_concrete!], ox = -Math.round(v.width / 2);
      for (const [x, y, gi] of v.cells) { g.set(STG.pathX + ox + x, 6, -166 - y, cols[gi % 5]!); g.set(STG.pathX + ox + x, 7, -166 - y, cols[gi % 5]!); }
      const grp = new THREE.Group(); this.stage.add(grp); add(g, grp, { constLight: [15, 6] }); this.pix.push({ g: grp, t0: W.carry - 0.05, t1: 28.5, base: [0, 0, 0] }); }
    // island path words (L): flat, pink/white serif, laid ahead of the hero
    const pw = (txt: string, mat: any, t0: number, z: number) => sw(txt, F.serifB, 4.2, mat, t0, 30.6, [STG.pathX, ISLE.top + 1.15, z], this.stage, [-Math.PI / 2, 0, 0], (t) => t >= S.L - 0.4 && t < S.M + 0.3, 0.14);
    pw('one', 'pink', W.one - 0.05, -224); pw('look', 'white', W.look - 0.05, -232); pw('was', 'pink', W.was4 - 0.05, -240); pw('all', 'white', W.all - 0.05, -248); pw('that', 'pink', W.that - 0.05, -256); pw('it', 'white', W.it - 0.05, -263);
    // spotlight + visible beam over the stage, purple light in the tunnel
    this.spot.position.set(26, 34, 14); this.spot.target.position.set(9, 0, -3); this.stage.add(this.spot, this.spot.target);
    const bg = new THREE.ConeGeometry(9, 40, 32, 1, true); bg.translate(0, -20, 0); bg.rotateX(Math.PI); bg.translate(0, 0, 0);
    this.beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xfff0d8, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.position.set(9, 0, -3); this.beam.lookAt(new THREE.Vector3(26, 34, 14).add(this.stage.position)); this.beam.rotateX(Math.PI / 2); this.stage.add(this.beam);
    this.tunnelLight.position.set(0, 4, -20); this.stage.add(this.tunnelLight);
    // golden ring around the rising heart (M) and pearl spiral (N): instanced small cubes
    { const n = 140; this.ring = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.6) }), n); this.ring.frustumCulled = false; this.heartG.add(this.ring); }
    for (let k = 0; k < 8; k++) st.fx.burst([O_STAGE[0] + MAZE_C[0], MAZE_C[1] + 16 + k * 2.5, O_STAGE[2] + MAZE_C[2]], 30.35 + k * 0.05, 90, PK.SHARD, { speed: 14, life: 1.4, size: 0.22, col: [1, 1, 1], gain: 2.2, spread: 1 });
    for (let k = 0; k < 70; k++) { const z = O_STAGE[2] - 14 - k * 2.2, side = k % 2 ? 1 : -1, x = O_STAGE[0] + STG.pathX + side * (3 + hash3(k, 1, 7) * 6), y = 1.5 + hash3(k, 2, 7) * 6; st.fx.burst([x, y, z], 23.7 + k * 0.034 + hash3(k, 3, 7) * 0.3, 8, PK.SHARD, { speed: 5, life: 1.3, size: 0.28, col: [[1, 0.4, 0.5], [0.5, 0.9, 1], [1, 0.85, 0.3], [0.7, 1, 0.5]][k % 4] as [number, number, number], gain: 2.4, spread: 1 }); }
    st.doodles.speedLines(26.3, 27.65, [0.5, 0.42], { n: 110, color: '#ffffff', alpha: 0.75 });
    // particles: portal sparks, path streaks (the dash), white block burst behind the heart, star sparkles
    for (let k = 0; k < 30; k++) st.fx.burst([O_STAGE[0] + (hash3(k, 1, 1) - 0.5) * 16, 3 + (hash3(k, 2, 1) - 0.5) * 10, O_STAGE[2] - 40 + k * 1.2], 20.3 + k * 0.035, 10, PK.SPARK, { speed: 2, life: 1.2, size: 0.08, col: [0.85, 0.5, 1], gain: 5, spread: 1 });
    for (let k = 0; k < 60; k++) { const z = O_STAGE[2] - 60 - k * 2.6, x = O_STAGE[0] + STG.pathX + (hash3(k, 3, 3) - 0.5) * 40, y = 4 + hash3(k, 4, 3) * 18; st.fx.burst([x, y, z], 26.25 + hash3(k, 5, 3) * 0.9, 6, PK.TRAIL, { speed: 30, dir: [0, -0.35, 1], spread: 0.05, life: 0.35, size: 0.18, col: [1, 0.7, 0.35], gain: 6 }); }
    // ---- reef + pond
    const SE = buildSea(F.sans);
    add(SE.reef, this.reef, { constLight: [13, 0], centres: true }); add(SE.surface, this.reef, { constLight: [15, 0], castShadow: false });
    const plf = LightField.fromGrids([SE.pond, SE.thrill], { coveredSky: 4 });
    add(SE.pond, this.pond, { light: { field: plf }, centres: true }); add(SE.thrill, this.pond, { light: { field: plf } });
    // the hooked rose heart (one grid, posed in reef or pond)
    const rose = new Grid('roseHeart'); puffyHeart(rose, [0, 0, 0], 16, (x, y, z, surf) => (surf && x < -3 && y > 3 && y < 7 ? B.fx_heart_hi! : surf ? B.fx_rose_pink! : B.pink_wool!));
    const rim = new Set<string>(); rose.each((x, y, z) => { if (z === 0) rim.add(x + ',' + y); });
    const wreath: [number, number, number, number][] = [];
    rose.each((x, y, z) => { if (z !== 0) return; let edge = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!rim.has(x + dx! + ',' + (y + dy!))) edge = true; if (edge) for (const zz of [-1, 0, 1]) { const v = hash3(x, y, zz); wreath.push([x + Math.sign(x), y, zz, v < 0.35 ? B.pink_wool! : v < 0.6 ? B.white_wool! : v < 0.8 ? B.red_terracotta! : B.flowering_azalea_leaves!]); } });
    for (const [x, y, z, id] of wreath) rose.put(x, y, z, id);
    const rg = new THREE.Group(); rg.scale.setScalar(0.4); this.hookG.add(rg); add(rose, rg, { constLight: [15, 12] });
    const hw = (txt: string, font: any, size: number, t0: number, at: V3) => { const tx = new Text3D(txt, { font, size, mat: 'blue', depth: size * 0.12, emissive: 0.4 }); tx.group.position.set(...at); this.hookG.add(tx.group); this.words.push({ tx, t0, t1: 36.2, on: (t) => t >= S.O && t < 36.4 }); };
    hw('hooked', F.harlow, 1.9, 31.9, [0, 3.8, 2.2]); hw('on a thrill', F.harlow, 1.4, W.on - 0.05, [0.3, 1.8, 2.2]);
    this.line = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), new THREE.MeshBasicMaterial({ color: 0xffa040 })); this.line.geometry.translate(0, 0.5, 0);
    st.S.add(this.hookG, this.line);
    this.pondLight.position.set(3.5, 4, 2.5); this.pond.add(this.pondLight);
    this.rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1, 6), new THREE.MeshLambertMaterial({ color: 0x8a5a2a })); this.rod.geometry.translate(0, 0.5, 0); this.pond.add(this.rod);
    // fish schools (reef): instanced boxes, colours per fish, orbiting groups (pure f(t))
    const fishCols = [0xff8a20, 0xffffff, 0x3a7aff, 0xffd030, 0xff5aa0, 0x40e0d0];
    const N = 900; this.fish = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.3, 0.1), new THREE.MeshLambertMaterial({ color: 0xffffff }), N); this.fish.frustumCulled = false;
    for (let i = 0; i < N; i++) { this.fish.setColorAt(i, new THREE.Color(fishCols[i % fishCols.length]!)); this.fishSeeds.push([hash3(i, 1, 2), hash3(i, 2, 2), hash3(i, 3, 2), Math.floor(hash3(i, 4, 2) * 6)]); }
    this.reef.add(this.fish);
    st.fx.burst([O_REEF[0], 2, O_REEF[2]], 32.0, 1, PK.DUST, { speed: 0, life: 0.1, size: 0.01, col: [0, 0, 0], gain: 0 });
    for (let k = 0; k < 40; k++) st.fx.burst([O_REEF[0] + (hash3(k, 7, 1) - 0.5) * 30, 1, O_REEF[2] + (hash3(k, 8, 1) - 0.5) * 30], 32.0 + hash3(k, 9, 1) * 1.8, 4, PK.SPARK, { speed: 1.5, dir: [0, 1, 0], spread: 0.2, life: 2.5, size: 0.12, col: [0.8, 0.95, 1], gain: 1.2 });
    st.fx.burst([O_REEF[0], 33, O_REEF[2]], 32.15, 260, PK.SHARD, { speed: 7, dir: [0, -1, 0], spread: 0.7, life: 1.2, size: 0.12, col: [0.85, 0.95, 1], gain: 1.4 });
    for (let k = 0; k < 20; k++) st.fx.burst([O_REEF[0] + (hash3(k, 1, 5) - 0.5) * 4, 30 - k * 0.8, O_REEF[2] + (hash3(k, 2, 5) - 0.5) * 4], 32.15 + k * 0.02, 10, PK.SPARK, { speed: 1.2, dir: [0, 1, 0], spread: 0.5, life: 1.4, size: 0.1, col: [0.85, 0.95, 1], gain: 1.6 });
    // pond splash when the heart breaks the surface + drips
    st.fx.burst([O_POND[0] - 1.5, 0.8, O_POND[2] - 3], S.P + 0.02, 160, PK.SHARD, { speed: 6, dir: [0, 1, 0], spread: 0.6, life: 1.4, size: 0.14, col: [0.7, 0.85, 1], gain: 1.6 });
    for (let k = 0; k < 14; k++) st.fx.burst([O_POND[0] - 1.5 + (hash3(k, 1, 4) - 0.5) * 4, 4 + k * 0.2, O_POND[2] - 3], S.P + 0.3 + k * 0.09, 3, PK.SHARD, { speed: 0.5, dir: [0, -1, 0], spread: 0.1, life: 1.0, size: 0.09, col: [0.7, 0.85, 1], gain: 1.4 });
    // the fairy dissolving into sparkles (Q)
    for (let k = 0; k < 24; k++) st.fx.burst([O_POND[0] + 4.5, 2 + hash3(k, 2, 6) * 2, O_POND[2] - 0.5], 35.6 + k * 0.03, 14, PK.SPARK, { speed: 1.4, life: 1.6, size: 0.06, col: [1, 1, 1], gain: 6, spread: 1 });
    // ending words: white glowing pixel font where the fairy stood, facing the POV camera
    this.endG.position.set(O_POND[0] + 4.5, 1.0, O_POND[2] - 0.5); this.endG.rotation.y = Math.atan2(-8, 8.4); st.S.add(this.endG);
    [['but', W.but], ['she', W.she4], ["wasn't", W.wasnt], ['real', W.real]].forEach(([txt, t], i) => { const g = new THREE.Group(); g.scale.setScalar(0.14); g.position.set(0, 3.6 - i * 1.2, 0); this.endG.add(g); add(pixelWord(txt as string, 'chunky', B.fx_glow_white!, 1), g, { constLight: [15, 15], castShadow: false }); this.endWords.push({ g, t: (t as number) - 0.05 }); });
    { const g = new THREE.Group(); g.scale.setScalar(0.05); g.position.set(0, -1.6, 0); this.endG.add(g); add(pixelWord('recreated in f(x) studio', 'chunky', B.fx_glow_white!, 1), g, { constLight: [15, 15], castShadow: false }); this.endWords.push({ g, t: 37.9 }); }
  }
  look(t: number): Look | null {
    if (t < S.J || t >= S.END) return null;
    if (t < 21.05) return LOOK_PORTAL;
    if (t < S.L) return t < 21.4 ? lerp(LOOK_PORTAL, LOOK_STAGE, smooth(21.05, 21.4, t)) : LOOK_STAGE;
    if (t < S.N) return lerp(LOOK_STAGE, LOOK_SKY, smooth(27.0, 27.45, t));
    if (t < S.O) return lerp(LOOK_SKY, LOOK_NIGHT, smooth(31.15, 31.45, t));
    if (t < S.P) return LOOK_REEF;
    return LOOK_POND;
  }
  update(t: number) {
    const inStage = t >= S.J && t < S.O, inReef = t >= S.O && t < S.P, inPond = t >= S.P;
    this.stage.visible = inStage; this.reef.visible = inReef; this.pond.visible = inPond;
    for (const w of this.words) { if (!w.on(t)) { w.tx.group.visible = false; continue; } w.tx.animate(t, w.t0, w.t1, { build: w.build ?? 0.18, stagger: w.stagger }); }
    for (const p of this.pix) { const u = smooth(p.t0, p.t0 + 0.18, t), v = 1 - smooth(p.t1 - 0.2, p.t1, t), k = u * v; p.g.visible = inStage && k > 0.01; if (p.g.visible) p.g.scale.setScalar((p.base[0] === 0 ? 1 : 0.42) * Math.max(0.01, k * (1 + 0.18 * Math.sin(Math.min(1, (t - p.t0) / 0.18) * Math.PI)))); if (p.base[0] !== 0) p.g.position.y = p.base[1] + Math.sin(t * 1.6 + p.base[2]) * 0.4; }
    // stage light
    this.tunnelG.visible = t < 21.25;
    this.spot.intensity = t > 21.2 && t < 24.0 ? 300 : 0; this.beam.visible = t > 21.2 && t < 24.0; this.tunnelLight.intensity = t < 21.4 ? 60 : 0;
    // the puffy heart
    if (this.ring.parent) { const M = new THREE.Matrix4(); for (let i = 0; i < 140; i++) { const u = i / 140, a = u * Math.PI * 2 + t * 1.4, night = t > 31.2; const r = 6.5, y = night ? 3.75 + (u - 0.5) * 9 : 3.75 + Math.sin(a * 2) * 0.4, ang = night ? u * Math.PI * 6 + t * 2 : a; M.makeTranslation(Math.cos(ang) * r, y, Math.sin(ang) * r * (night ? 1 : 0.35)); this.ring.setMatrixAt(i, M); } this.ring.instanceMatrix.needsUpdate = true; this.ring.visible = t > 30.4; (this.ring.material as THREE.MeshBasicMaterial).color.setRGB(t > 31.2 ? 2 : 2.2, t > 31.2 ? 1.9 : 1.6, t > 31.2 ? 2.1 : 0.6); }
    const H = heartPose(t); this.heartG.visible = H.visible && (inStage || t < S.O); this.heartG.position.set(...H.p); this.heartG.rotation.set(0, H.yaw, 0); this.heartG.scale.set(H.s, H.s * H.sy, H.s);
    // hooked heart + line + rod
    const K = hookHeart(t); this.hookG.visible = K.visible; this.hookG.position.set(...K.p); this.hookG.rotation.set(0, K.yaw, 0); this.line.visible = K.visible;
    if (K.visible) { const top = K.frame === 'reef' ? 60 : 11, base = new THREE.Vector3(K.p[0], K.p[1] + 6.8, K.p[2]); this.line.position.copy(base); this.line.scale.set(1, top - base.y + (K.frame === 'pond' ? O_POND[1] : 0), 1); }
    this.pondLight.intensity = inPond && t < 36.3 ? 30 : 0;
    this.rod.visible = inPond && t < 36.3; if (this.rod.visible) { this.rod.position.set(3.9, 2.4, -0.4); this.rod.rotation.set(0.25, 0, 0.62); this.rod.scale.set(1, 7.5, 1); }
    // fish
    if (inReef) { const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sx = new THREE.Vector3(1, 1, 1); this.fishSeeds.forEach((s, i) => { const grp = s[3]!, tight = i % 3 === 0, a = t * (tight ? 1.6 : 0.9 + grp * 0.12) * (grp % 2 ? 1 : -1) + s[0]! * (tight ? 6.28 : 0.8) + grp * 1.1, R = tight ? 3.0 + s[1]! * 1.8 : 5 + grp * 0.7 + s[1]! * 2.0, y = tight ? 8 + s[2]! * 6 + Math.sin(t * 1.3 + i) * 0.4 : 3 + grp * 1.6 + s[2]! * 3 + Math.sin(t * 2 + i) * 0.2; const x = Math.cos(a) * R, z = Math.sin(a) * R * 0.85; Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a); M.compose(new THREE.Vector3(x, y, z), Q, Sx); this.fish.setMatrixAt(i, M); }); this.fish.instanceMatrix.needsUpdate = true; }
    // ending words
    for (const e of this.endWords) { const k = smooth(e.t, e.t + 0.14, t); e.g.visible = inPond && k > 0.01; e.g.scale.setScalar((e.t > 37.8 ? 0.05 : 0.14) * Math.max(0.01, k)); }
  }
}
const lerp = (a: Look, b: Look, k: number) => { if (k <= 0) return a; if (k >= 1) return b; const o: any = {}; for (const key of Object.keys(a) as (keyof Look)[]) { const x: any = a[key], y: any = b[key]; if (key === 'post') { const p: any = { ...x }; for (const pk of Object.keys(y)) { const u = x[pk], v = y[pk]; p[pk] = typeof u === 'number' && typeof v === 'number' ? u + (v - u) * k : k < 0.5 ? (u ?? v) : v; } o.post = p; } else if (Array.isArray(x)) o[key] = x.map((xx: number, i: number) => xx + (y[i] - xx) * k); else if (typeof x === 'number') o[key] = x + (y - x) * k; else o[key] = k < 0.5 ? x : y; } return o as Look; };
void qYaw; void MAZE_C;
