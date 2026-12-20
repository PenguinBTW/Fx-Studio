// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SKY + TOY act: B (21.58-24.42) the fall through the pink and orange sky; C (24.42-27.30) the toy world: ball-pit splash,
// ABC blocks tumbling into "super childish", the crayon "feelin'", the jack-in-the-box glove, the toy train with a word
// per wagon that carries the couple into the tunnel.
import * as THREE from 'three';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { LOOKS, lerpLook, type Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Flock } from '../../../engine/voxel/render/life';
import { LightField } from '../../../engine/voxel/core/light';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, randAxis, type Flight } from '../../../engine/voxel/core/choreo';
import { hash3, smooth, clamp, easeOutBack, type V3 } from '../../../engine/voxel/core/math';
import { buildToy, O_TOY, PIT, TRACK, CLOUD_FLOOR, LAYER_Y, type ToyOut } from '../sets/toy';
import { W, ACT, EV, PUNCH, fallP, trainW, car, camera } from '../timeline';
import { buildCar, CAR_K } from '../sets/props';
import { type Act, type Fonts, type Word, word, animWords } from '../lib/act';

const look = (base: Look, o: Partial<Look> & { postO?: any }): Look => { const { postO, ...rest } = o; return { ...base, ...rest, post: { ...base.post, ...(postO ?? {}) } }; };
export const LOOK_B = look(LOOKS.goldenHour!, {
  zenith: [0.55, 0.3, 0.62], mid: [1.2, 0.55, 0.62], horizon: [1.9, 0.8, 0.45], glow: [2.0, 0.9, 0.4], ground: [1.4, 0.6, 0.5],
  sunDir: [-0.3, 0.32, -0.9], sunDisc: [22, 13, 7], sunSize: 0.05, halo: [2.2, 1.0, 0.6],
  light: [3.8, 2.6, 2.0], lightDir: [-0.3, 0.55, -0.78], hemiSky: [0.95, 0.62, 0.78], hemiGround: [0.9, 0.55, 0.45], hemi: 1.35,
  fog: [1.2, 0.66, 0.6], fogDensity: 0.0016, clouds: 0.0, rays: 0.3, minLight: 0.12,
  postO: { bloom: 0.7, bloomThreshold: 1.02, halation: 0.22, vignette: 0.32, grade: { gamma: [0.95, 0.95, 0.97], gain: [1.08, 1.0, 0.98], saturation: 1.32 } },
});
export const LOOK_C = look(LOOKS.goldenHour!, {
  zenith: [0.35, 0.42, 0.78], mid: [0.9, 0.62, 0.66], horizon: [1.6, 0.95, 0.6], glow: [1.6, 0.9, 0.45], ground: [0.8, 0.55, 0.4],
  sunDir: [0.55, 0.35, 0.76], sunDisc: [18, 12, 7], sunSize: 0.045, light: [4.4, 3.4, 2.4], lightDir: [0.5, 0.62, 0.6],
  hemiSky: [0.78, 0.8, 1.0], hemiGround: [0.62, 0.5, 0.36], hemi: 1.3, fog: [1.0, 0.72, 0.6], fogDensity: 0.0018, clouds: 0, rays: 0.15, minLight: 0.12,
  postO: { bloom: 0.6, bloomThreshold: 1.0, halation: 0.22, vignette: 0.3, grade: { gamma: [0.96, 0.96, 0.97], gain: [1.06, 1.02, 0.98], saturation: 1.3 } },
});

interface Movable { g: THREE.Group; face?: boolean; at: (s: number) => { p: V3; r?: [number, number, number]; s?: number; v?: boolean } }

export class SkyAct implements Act {
  name = 'sky'; group = new THREE.Group();
  T!: ToyOut;
  words: Word[] = [];
  mov: Movable[] = [];
  flocks: Flock[] = [];
  carG = new THREE.Group();
  constructor(private st: VoxelStage, private F: Fonts) {}

  build() {
    const st = this.st, F = this.F, G = this.group; st.S.add(G); G.position.set(...O_TOY);
    const T = (this.T = buildToy({ cloud: F.cooper }));
    const lf = LightField.fromGrids([T.floor, T.toys], { coveredSky: 12 });
    st.addGrid(T.floor, { light: { field: lf }, parent: G, floorY: 0 });
    st.addGrid(T.toys, { light: { field: lf }, parent: G });
    // balls: the centre ones fly out on the splash (24.51) and land around the pit
    const splashT = (x: number, z: number) => 24.51 + Math.hypot(x, z) * 0.012;
    const inner = new Set(T.ballCells.map((c) => `${c[0]},${c[1]},${c[2]}`));
    st.addGrid(T.balls, { constLight: [15, 0], parent: G, span: (x, y, z) => (inner.has(`${x},${y},${z}`) ? [-1e9, splashT(x, z)] : null) });
    const bf: Flight[] = T.ballCells.map(([x, y, z]) => { const a = Math.atan2(z + 0.01, x + 0.01) + (hash3(x, y, z) - 0.5) * 1.2, r = 9 + hash3(z, y, x) * 22, t0 = splashT(x, z); return { id: T.balls.get(x, y, z), p0: [x + 0.5, y + 0.5, z + 0.5], p1: [Math.cos(a) * r, 1.5, Math.sin(a) * r], t0, t1: t0 + 0.75 + hash3(x, z, y) * 0.5, t2: Infinity, path: PATH.Ballistic, spin: 8, ax: randAxis(x * 13 + z * 7 + y), sky: 15 }; });
    st.addFlights(bf, { parent: G, castShadow: true });
    st.fx.burst([O_TOY[0], 3, O_TOY[2]], 24.51, 260, PK.SPARK, { speed: 10, dir: [0, 1, 0], spread: 0.9, life: 0.8, size: 0.1, col: [1, 0.9, 0.5], gain: 4 });
    st.fx.burst([O_TOY[0], 2, O_TOY[2]], 24.51, 40, PK.CLOUD, { speed: 5, dir: [0, 0.3, 0], spread: 1, life: 1.0, size: 2.2, col: [1, 0.95, 0.9], gain: 0.5 });
    // ---------------------------------------------------------------- the sky
    const hole = (cx: number, cz: number, r: number, t: number) => (x: number, z: number) => Math.hypot(x - cx, z - cz) < r + hash3(x, z, 5) * 3 ? t + Math.hypot(x - cx, z - cz) * 0.008 : 1e9;
    const P0 = fallP(EV.reentry), P1 = fallP(PUNCH), layerHole = hole(P0[0] - O_TOY[0], P0[2] - O_TOY[2], 13, EV.reentry - 0.03), floorHole = hole(P1[0] - O_TOY[0], P1[2] - O_TOY[2], 16, PUNCH - 0.03);
    st.addGrid(T.layer, { constLight: [15, 0], parent: G, span: (x, _y, z) => [-1e9, layerHole(x, z)] });
    st.addGrid(T.sky, { constLight: [15, 0], parent: G, span: (x, y, z) => (Math.abs(y - CLOUD_FLOOR) < 12 ? [-1e9, floorHole(x, z)] : null) });
    const burstOut = (g: Grid, f: (x: number, z: number) => number, c: V3, yWin: [number, number], n: number, push: number) => { const fl: Flight[] = []; let k = 0; g.each((x, y, z, id) => { if (y < yWin[0] || y > yWin[1]) return; const t = f(x, z); if (t > 1e8 || hash3(x, y, z) > 0.5 || k++ > n) return; const a = Math.atan2(z - c[2], x - c[0]), m = push * (0.6 + hash3(x, z, 1)); fl.push({ id, p0: [x + 0.5, y + 0.5, z + 0.5], p1: [x + 0.5 + Math.cos(a) * m, y + (hash3(z, x, 2) - 0.6) * push * 0.5, z + 0.5 + Math.sin(a) * m], t0: t, t1: t + 0.9, t2: t + 0.85, path: PATH.Ease, spin: 4, ax: randAxis(x * 3 + z), sky: 15 }); }); return fl; };
    st.addFlights([...burstOut(T.layer, layerHole, [P0[0] - O_TOY[0], 0, P0[2] - O_TOY[2]], [LAYER_Y - 2, LAYER_Y + 6], 2400, 14), ...burstOut(T.sky, floorHole, [P1[0] - O_TOY[0], 0, P1[2] - O_TOY[2]], [CLOUD_FLOOR - 12, CLOUD_FLOOR + 10], 3200, 16)], { parent: G });
    // clouds gather into PINK / and / ORANGE / SKIES on the cloud floor
    const cf: Flight[] = [];
    for (const w of T.words) for (const c of w.cells) { const t1 = w.t + 0.04 + hash3(c[0], c[2], 1) * 0.06, a = hash3(c[0], c[2], 2) * Math.PI * 2, r = 10 + hash3(c[2], c[0], 3) * 24; cf.push({ id: w.id, p0: [c[0] + Math.cos(a) * r, c[1] + 6 + hash3(c[0], 1, c[2]) * 10, c[2] + Math.sin(a) * r], p1: [c[0] + 0.5, c[1] + 0.5, c[2] + 0.5], t0: t1 - 0.32, t1, t2: Math.min(floorHole(c[0], c[2]), 1e9), path: PATH.Ease, s0: 0.3, spin: 2, ax: randAxis(c[0] * 5 + c[2]), sky: 15 }); for (let dy = 1; dy <= 2; dy++) cf.push({ ...cf[cf.length - 1]!, p0: [cf[cf.length - 1]!.p0[0], cf[cf.length - 1]!.p0[1] + dy, cf[cf.length - 1]!.p0[2]], p1: [c[0] + 0.5, c[1] + 0.5 - dy, c[2] + 0.5] }); }
    st.addFlights(cf, { parent: G });
    // falling words beside the pair: "Fallin'" pink glossy script, "for each other" white ribbon script
    const fw = (txt: string, f: typeof F.brush, size: number, mat: any, t: number, out: number) => { const tx = word(txt, f, size, mat, { emissive: 0.35 }); this.group.add(tx.group); this.words.push({ tx, t0: t - 0.05, t1: out, build: 0.2, style: 'pop', stagger: 0.03 }); return tx; };
    const wFall = fw('Fallin\'', F.brush, 2.2, 'pink', W.fallin, 22.6), wFor = fw('for each other', F.script, 1.5, 'gold', W.for1, 22.75);
    const camSpace = (s: number, d: number, x: number, y: number): V3 => { const c = camera(s), f = new THREE.Vector3(c.l[0] - c.p[0], c.l[1] - c.p[1], c.l[2] - c.p[2]).normalize(), up0 = Math.abs(f.y) > 0.995 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0), r = new THREE.Vector3().crossVectors(f, up0).normalize(), u = new THREE.Vector3().crossVectors(r, f); return [c.p[0] + f.x * d + r.x * x + u.x * y - O_TOY[0], c.p[1] + f.y * d + r.y * x + u.y * y - O_TOY[1], c.p[2] + f.z * d + r.z * x + u.z * y - O_TOY[2]]; };
    this.mov.push({ g: wFall.group, face: true, at: (s) => ({ p: camSpace(Math.min(s, 22.6), 11, -3.4 + (s - W.fallin) * 0.8, 1.8 - (s - W.fallin) * 1.2) }) });
    this.mov.push({ g: wFor.group, face: true, at: (s) => ({ p: camSpace(Math.min(s, 22.75), 11, 2.6 - (s - W.for1) * 0.6, -2.0 - (s - W.for1) * 1.0) }) });
    // the tumbling convertible (falls away below them through the sky) — then lands in the toy world by the pit
    G.add(this.carG); const cm = new THREE.Group(); cm.scale.setScalar(CAR_K); this.carG.add(cm); st.addGrid(buildCar(), { constLight: [15, 0], parent: cm });
    this.mov.push({ g: this.carG, at: (s) => {
      if (s < 23.2) { const P = fallP(s), k = s - ACT.B; return { p: [P[0] - O_TOY[0] + 5 + k * 3, P[1] - O_TOY[1] + 3 + k * k * 9, P[2] - O_TOY[2] - 2 - k * 3], r: [k * 2.2, k * 1.4, k * 0.8] }; }
      if (s >= 24.54) { const u = clamp((s - 24.54) / 0.35); return { p: [-17, 1 + Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u) * 3, 14], r: [0, 0.9, 0], v: s < ACT.D }; }
      return { p: [0, -200, 0], v: false };
    } });
    st.fx.burst([O_TOY[0] - 17, 1, O_TOY[2] + 14], 24.56, 30, PK.CLOUD, { speed: 3, life: 0.9, size: 1.6, col: [1, 0.95, 0.85], gain: 0.5, spread: 1 });
    void car;
    // ---------------------------------------------------------------- C: crayon "feelin'" on the pit wall + ABC blocks
    { const tx = word('feelin\'', F.ravie, 3.4, 'pink', { emissive: 0.35, depth: 0.3 }); tx.group.position.set(3.5, 6.6, PIT.r + 1.2); G.add(tx.group); this.words.push({ tx, t0: W.feelin - 0.05, t1: ACT.D, build: 0.12, style: 'pop', stagger: 0.045 }); }
    const crate = new Grid('crate'); for (let x = 5; x <= 37; x++) for (let z = -1; z <= 5; z++) for (let y = 1; y <= 5; y++) { const e = x === 5 || x === 37 || z === -1 || z === 5 || y === 5; if (e) crate.set(x, y, z, (y === 5 || x % 7 === 2) ? B.spruce_planks! : B.oak_planks!); }
    st.addGrid(crate, { constLight: [15, 0], parent: G });
    const abc = (txt: string, t: number, x0: number, y0: number, z0: number) => {
      [...txt].forEach((ch, i) => {
        const g = new THREE.Group(), cube = new Grid('abc'), id = [B.gh_toy_red!, B.gh_toy_blue!, B.gh_toy_yellow!, B.gh_toy_green!, B.gh_toy_orange!, B.gh_toy_purple!, B.gh_toy_pink!, B.gh_toy_teal!][(i * 3 + txt.length) % 8]!;
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) { const e = [a, b, c].filter((v) => v === 0 || v === 3).length >= 2; cube.set(a - 2, b - 2, c - 2, e ? B.gh_toy_white! : id); }
        const inner = new THREE.Group(); g.add(inner); st.addGrid(cube, { constLight: [15, 0], parent: inner });
        const lt = word(ch.toUpperCase(), F.cooper, 2.8, 'ink', { emissive: 0, depth: 0.25 }); lt.group.position.set(0, 0, 2.05); inner.add(lt.group);
        G.add(g); const tL = t - 0.06 + i * 0.045, P: V3 = [x0 + i * 4.3, y0 + 2, z0], sp = hash3(i, t, 3) - 0.5;
        this.mov.push({ g, at: (s) => { const u = clamp((s - tL) / 0.3), e = easeOutBack(u, 1.4); return { p: [P[0] + sp * 6 * (1 - u), P[1] + (1 - e) * 16, P[2]], r: [(1 - u) * 2.2 * Math.sign(sp || 1), (1 - u) * sp * 3, (1 - u) * 1.4], v: s >= tL }; } });
      });
    };
    abc('super', W.super, 13, 6, 2);
    abc('childish', W.childish, 7, 1, 12);
    // ---------------------------------------------------------------- jack-in-the-box: lid flips, spring + clown head + wagging glove
    { const box: V3 = [-21, 7, -5];
      const lid = new Grid('lid'); for (let x = -3; x <= 3; x++) for (let z = 0; z <= 6; z++) lid.set(x, 0, z, (x + z) & 1 ? B.gh_toy_purple! : B.gh_toy_yellow!);
      const lidG = new THREE.Group(); G.add(lidG); st.addGrid(lid, { constLight: [15, 0], parent: lidG }); lidG.position.set(box[0] + 0.5, box[1] + 1, box[2] - 3);
      this.mov.push({ g: lidG, at: (s) => ({ p: [box[0] + 0.5, box[1] + 1, box[2] - 3], r: [-easeOutBack(clamp((s - W.no1 + 0.06) / 0.25)) * 2.0, 0, 0] }) });
      const jack = new Grid('jack'); for (let y = 0; y < 12; y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) jack.set(dx! - 1, y, dz! - 1, y % 2 ? B.gh_toy_red! : B.gh_toy_white!);
      for (let x = -3; x <= 2; x++) for (let y = 12; y <= 17; y++) for (let z = -3; z <= 2; z++) if (Math.hypot(x + 0.5, y - 14.5, z + 0.5) < 3.2) jack.set(x, y, z, y === 15 && (x === -2 || x === 1) && z === 2 ? B.black_concrete! : y === 13 && x >= -1 && x <= 0 && z === 2 ? B.red_concrete! : B.gh_toy_white!);
      for (let x = -4; x <= 3; x++) for (let z = -4; z <= 3; z++) jack.set(x, 18, z, (x + z) & 1 ? B.gh_toy_green! : B.gh_toy_orange!); jack.set(-1, 19, -1, B.gh_toy_green!); jack.set(-1, 20, -1, B.yellow_concrete!);
      const glove = new Grid('glove'); for (let x = -2; x <= 2; x++) for (let y = 0; y <= 4; y++) for (let z = 0; z <= 1; z++) glove.set(x, y, z, B.white_wool!);
      for (let y = 5; y <= 9; y++) for (let z = 0; z <= 1; z++) { glove.set(-1, y, z, B.white_wool!); glove.set(0, y, z, B.white_wool!); }
      for (let y = 1; y <= 2; y++) glove.set(3, y, 0, B.white_wool!); for (let x = -3; x <= 3; x++) for (let y = -2; y <= -1; y++) for (let z = -1; z <= 2; z++) glove.set(x, y, z, y === -1 && x % 2 === 0 ? B.black_wool! : B.white_wool!);
      for (const [x, y] of [[-1, 3], [0, 3], [1, 3]] as [number, number][]) glove.set(x, y, 2, B.black_wool!);
      const jg = new THREE.Group(), gg = new THREE.Group(); G.add(jg); jg.add(gg); st.addGrid(jack, { constLight: [15, 0], parent: jg }); st.addGrid(glove, { constLight: [15, 0], parent: gg }); gg.position.set(4.5, 13, 0); gg.scale.setScalar(0.8);
      this.mov.push({ g: jg, at: (s) => { const u = easeOutBack(clamp((s - W.no1) / 0.28), 2.2); return { p: [box[0], box[1] - 11 + u * 11, box[2]], s: 1, v: s >= W.no1 - 0.02 }; } });
      this.mov.push({ g: gg, at: (s) => ({ p: [4.5, 13, 0.5], r: [0, 0, Math.sin((s - W.no1) * 15) * 0.45 * smooth(W.no1 + 0.1, W.no1 + 0.25, s)], s: 0.8 }) });
      st.fx.burst([O_TOY[0] + box[0], box[1] + 2, O_TOY[2] + box[2]], W.no1, 120, PK.SPARK, { speed: 7, dir: [0, 1, 0], spread: 0.8, life: 0.8, size: 0.1, col: [1, 0.85, 0.4], gain: 5 });
    }
    // ---------------------------------------------------------------- the toy train: engine + 4 wagons, a word per wagon (1-3)
    const wagonCols = [B.gh_toy_blue!, B.gh_toy_yellow!, B.gh_toy_green!, B.gh_toy_orange!];
    for (let k = 0; k <= 4; k++) {
      const g = new Grid(`train${k}`), body = k === 0 ? B.gh_toy_red! : wagonCols[k - 1]!;
      for (let x = -3; x <= 2; x++) for (let z = -1; z <= 1; z++) for (let y = 0; y <= (k === 0 ? 2 : k === 4 ? 0 : 1); y++) { const wall = k === 0 || y === 0 || x === -3 || x === 2 || z === -1 || z === 1; if (k === 4 && y === 0 && !(x === -3 || x === 2 || z === -1 || z === 1)) { g.set(x, y, z, B.dark_oak_slab ?? B.dark_oak_planks!); continue; } if (wall) g.set(x, y, z, y === 0 ? B.dark_oak_planks! : body); }
      if (k === 0) { for (let x = -3; x <= -2; x++) for (let z = -1; z <= 1; z++) { g.set(x, 3, z, B.gh_toy_yellow!); g.set(x, 4, z, B.gh_toy_red!); } g.set(1, 3, 0, B.black_concrete!); g.set(1, 4, 0, B.black_concrete!); g.set(3, 0, 0, B.gh_toy_yellow!); g.set(2, 1, 0, B.gh_headlight!); }
      for (const x of [-2, 1]) for (const z of [-2, 2]) g.set(x, 0, z, B.gh_tire!);
      const gr = new THREE.Group(); G.add(gr); st.addGrid(g, { constLight: [15, 0], parent: gr });
      if (k >= 1 && k <= 3) { const txt = ['GLOVER', 'DONALD', 'NO'][k - 1]!, t = [W.glover, W.donald, W.no1][k - 1]!; const tx = word(txt, F.showg, k === 3 ? 2.6 : 1.45, 'cream', { emissive: 0.4, depth: 0.35 }); tx.group.position.set(0, 3.6, 0.6); gr.add(tx.group); this.words.push({ tx, t0: t - 0.05, t1: ACT.D, build: 0.14, style: 'pop', stagger: 0.025 }); }
      this.mov.push({ g: gr, at: (s) => { const w = trainW(s, k); return { p: [w[0] - O_TOY[0], w[1] - O_TOY[1], w[2] - O_TOY[2]], v: true }; } });
    }
    // steam puffs from the chimney
    for (let i = 0; i < 40; i++) { const s = 25.2 + i * 0.05, w = trainW(s, 0); st.fx.burst([w[0] + 1, w[1] + 5, w[2]], s, 2, PK.CLOUD, { speed: 1.5, dir: [-0.5, 1, 0], spread: 0.3, life: 0.8, size: 1.1, col: [1, 1, 1], gain: 0.55 }); }
    // paper planes around the towers
    const fk = new Flock({ kind: 'bird', n: 26, centre: [O_TOY[0], 26, O_TOY[2] - 40], radius: [20, 70], height: [0, 30], speed: 0.5, size: 2.2, colors: [0xffffff, 0xfff4e0, 0xe8f0ff] });
    this.flocks.push(fk); G.add(fk.mesh); fk.mesh.position.set(-O_TOY[0], 0, -O_TOY[2]);
    void TRACK;
  }

  on(s: number) { return s >= ACT.B - 0.02 && s < ACT.D + 0.02; }
  look(s: number): Look | null { if (s < ACT.B || s >= ACT.D) return null; return s < ACT.C ? LOOK_B : lerpLook(LOOK_B, LOOK_C, smooth(ACT.C, ACT.C + 0.05, s)); }

  update(s: number, wt: number) {
    const c = camera(s), f = new THREE.Vector3(c.l[0] - c.p[0], c.l[1] - c.p[1], c.l[2] - c.p[2]).normalize(), up = Math.abs(f.y) > 0.995 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const camQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...c.p), new THREE.Vector3(...c.l), up)); if (c.roll) camQ.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), c.roll));
    for (const m of this.mov) { const a = m.at(s); m.g.visible = a.v ?? true; if (!m.g.visible) continue; m.g.position.set(...a.p); if (a.r) m.g.rotation.set(...a.r); if (m.face) m.g.quaternion.copy(camQ); if (a.s) m.g.scale.setScalar(a.s); }
    animWords(this.words, s);
    for (const f of this.flocks) f.update(s, wt);
  }
}
