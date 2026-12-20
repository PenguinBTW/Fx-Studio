// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// COAST act: A (sunset opening, 16.60-21.58), later A' (night lighthouse + blackout) and A'' (sunset ending).
// Owns the coast set, the convertible, the sea words, the hillside letters, the festival banners and the radio neon.
import * as THREE from 'three';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { LOOKS, type Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { LightField } from '../../../engine/voxel/core/light';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, randAxis, type Flight } from '../../../engine/voxel/core/choreo';
import { hash3, smooth, easeOutCubic, easeOutBack, clamp, fbm2, type V3 } from '../../../engine/voxel/core/math';
const fbm2s = (x: number, z: number) => fbm2(x, z, 83);
import { buildCoast, roadAt, ROAD_LEN, LIGHTHOUSE, type CoastOut } from '../sets/coast';
import { voxelText } from '../../icefairy/lib/vfont';
import { buildRing } from '../sets/props';
import { lerpLook } from '../../../engine/voxel/render/looks';
import { buildCar, CAR_K, RADIO } from '../sets/props';
import { W, ACT, car, carWorld, CAR_V, LAUNCH, SPLASH, LAMP, GAL_Y, RINGS, DARK_Y, riseY, camera, parked } from '../timeline';
import { type Act, type Fonts, type Word, word, build, animWords } from '../lib/act';

const look = (base: Look, o: Partial<Look> & { postO?: any }): Look => { const { postO, ...rest } = o; return { ...base, ...rest, post: { ...base.post, ...(postO ?? {}) } }; };
export const LOOK_A = look(LOOKS.goldenHour!, {
  sunDir: [-0.18, 0.075, -0.98], lightDir: [-0.25, 0.32, -0.92], light: [4.6, 2.7, 1.4], sunSize: 0.06, sunDisc: [30, 16, 6],
  zenith: [0.1, 0.14, 0.4], mid: [0.55, 0.32, 0.45], horizon: [1.75, 0.66, 0.3], glow: [2.2, 0.78, 0.26],
  hemiSky: [0.6, 0.55, 0.78], hemiGround: [0.46, 0.3, 0.2], hemi: 1.0, fog: [0.92, 0.6, 0.45], fogDensity: 0.0008,
  clouds: 0.38, cloudCover: 0.42, rays: 0.32,
  postO: { bloom: 0.7, bloomThreshold: 1.02, halation: 0.2, vignette: 0.4, grade: { lift: [-0.006, -0.012, 0.004], gamma: [0.98, 0.98, 1.0], gain: [1.08, 0.99, 0.9], saturation: 1.42 } },
});

export const LOOK_N = look(LOOKS.nightSnow!, {
  zenith: [0.004, 0.01, 0.045], mid: [0.015, 0.03, 0.1], horizon: [0.06, 0.08, 0.18], glow: [0.05, 0.06, 0.12], ground: [0.01, 0.015, 0.04],
  moonDir: [0.55, 0.35, -0.76], moonDisc: [6, 6.2, 6.6], moonSize: 0.035, moon: 1, stars: 1.4,
  light: [0.45, 0.55, 0.95], lightDir: [0.3, 0.55, -0.78], hemiSky: [0.25, 0.32, 0.6], hemiGround: [0.1, 0.1, 0.16], hemi: 0.42,
  fog: [0.03, 0.045, 0.1], fogDensity: 0.0016, emisGain: 3.2, minLight: 0.05, clouds: 0,
  postO: { bloom: 1.0, bloomThreshold: 0.78, halation: 0.36, vignette: 0.42, grade: { lift: [0.0, 0.004, 0.014], gamma: [0.94, 0.95, 1.0], gain: [1.05, 1.0, 1.06], saturation: 1.25 } },
});
export const LOOK_K = look(LOOK_N, { moon: 0.25, stars: 0.9, light: [0.2, 0.26, 0.5], hemi: 0.28, hemiSky: [0.2, 0.26, 0.55], minLight: 0.035, fogDensity: 0.0025, fog: [0.02, 0.035, 0.09], zenith: [0.006, 0.012, 0.06], mid: [0.02, 0.04, 0.13], horizon: [0.05, 0.08, 0.2],
  postO: { bloom: 1.1, bloomThreshold: 0.7, halation: 0.42, vignette: 0.55, grade: { lift: [0.0, 0.0, 0.0], gamma: [0.95, 0.96, 1.0], gain: [1.08, 1.0, 0.95], saturation: 1.2 } } });

export const LOOK_Z = look(LOOK_A, { sunDisc: [14, 7, 2.6], sunSize: 0.05, halo: [1.4, 0.6, 0.25], glow: [1.6, 0.6, 0.2], horizon: [1.5, 0.58, 0.28], rays: 0.3, postO: { bloom: 0.7, bloomThreshold: 1.0, halation: 0.25, vignette: 0.4, grade: { lift: [0.0, -0.008, 0.01], gamma: [0.96, 0.96, 0.99], gain: [1.06, 0.98, 0.9], saturation: 1.35 } } });

export class CoastAct implements Act {
  name = 'coast'; group = new THREE.Group();
  C!: CoastOut;
  carG = new THREE.Group(); carMesh = new THREE.Group();
  words: Word[] = [];
  seaWords: { tx: Word; at: V3; t: number }[] = [];
  banners: { g: THREE.Group; panel: THREE.Group; t: number; bulbs: THREE.Mesh }[] = [];
  neon: { listening: THREE.Group; blonde: THREE.Group; blondeBig: THREE.Group } = {} as any;
  headL = new THREE.SpotLight(0xfff0d0, 0, 40, 0.5, 0.6, 1.4);
  beam!: THREE.Mesh; rings: { g: THREE.Group; t: number }[] = []; faceW: { g: THREE.Group; at: (s: number) => V3 }[] = []; beamYaw = (s: number) => s;
  constructor(private st: VoxelStage, private F: Fonts) {}

  build() {
    const st = this.st, F = this.F, G = this.group; st.S.add(G);
    const C = (this.C = buildCoast({ sign: F.sign }));
    const lf = LightField.fromGrids([C.land, C.town, C.lamp], { coveredSky: 11, timed: (x, y, z) => (C.windows.has(`${x},${y},${z}`) ? [-1e9, C.blackout(x, z)] : null) });
    st.addGrid(C.land, { light: { field: lf }, parent: G, floorY: -3 });
    st.addGrid(C.town, { light: { field: lf }, parent: G, emisWindow: (x, y, z) => (C.windows.has(`${x},${y},${z}`) ? [-1e9, C.blackout(x, z)] : null) });
    st.addGrid(C.lamp, { light: { field: lf }, parent: G, emisWindow: () => [-1e9, W.I2] });
    st.addGrid(C.water, { constLight: [15, 0], parent: G, centres: true });
    // hillside letters rise out of the hill on "two" / "lovers"
    const fl: Flight[] = C.sign.cells.map((c) => { const t0 = (c.word ? W.lovers : W.two) - 0.08 + c.k * 0.035 + hash3(c.p[0], c.p[1], c.p[2]) * 0.05; return { id: c.id, p0: [c.p[0] + 0.5, c.p[1] - 16, c.p[2] + 0.5], p1: [c.p[0] + 0.5, c.p[1] + 0.5, c.p[2] + 0.5], t0, t1: t0 + 0.42, t2: ACT.N - 0.3, path: PATH.Ease, spin: 0, sky: 15 }; });
    st.addFlights(fl, { parent: G, castShadow: true });
    // ---------------------------------------------------------------- the convertible
    G.add(this.carG); this.carG.add(this.carMesh); this.carMesh.scale.setScalar(CAR_K);
    st.addGrid(buildCar(), { constLight: [15, 0], parent: this.carMesh, emisWindow: (_x, _y, _z, id) => (id === B.gh_mirror ? [ACT.Z - 0.6, 1e9] : null) });
    this.carG.add(this.headL, this.headL.target); this.headL.position.set(0, 1.0, 2.8); this.headL.target.position.set(0, 0, 12);
    // radio neon on the dash (faces the seats) + the big "Blonde" that floats up out of the radio over the flying car
    const orange = new THREE.Color(2.6, 0.9, 0.25), pinkO = new THREE.Color(2.4, 0.7, 0.5);
    const mk = (txt: string, f: typeof F.magneto, size: number, col: THREE.Color) => { const g = new THREE.Group(), tx = word(txt, f, size, 'red', { basic: col, depth: size * 0.12 }); g.add(tx.group); g.userData.tx = tx; return g; };
    this.neon.listening = mk('listening to', F.magneto, 0.13, pinkO); this.neon.blonde = mk('Blonde', F.magneto, 0.24, orange); this.neon.blondeBig = mk('Blonde', F.magneto, 2.4, orange);
    for (const g of [this.neon.listening, this.neon.blonde]) this.carG.add(g);
    
    G.add(this.neon.blondeBig);
    // ---------------------------------------------------------------- sea words: rise out of the water on their onsets
    const sw: [string, number, V3][] = [['It', W.it, [-8, 0, -44]], ['was', W.was, [-18, 0, -47]], ['just', W.just, [-30, 0, -44]]];
    sw.forEach(([txt, t, at], i) => {
      const tx = word(txt, F.serifB, 6.2, 'cream', { emissive: 0.4 }); tx.group.position.set(...at); tx.group.rotation.y = Math.PI - 0.12 * (1 - i);
      G.add(tx.group); const w: Word = { tx, t0: t - 0.06, t1: ACT.B - 0.2, style: 'none', build: 0.01 }; this.seaWords.push({ tx: w, at, t });
      st.fx.burst([at[0], 0.6, at[2]], t, 140, PK.PUFF, { speed: 5, dir: [0, 1, 0], spread: 0.55, life: 0.9, size: 0.5, col: [1, 0.95, 0.9], gain: 1.2 });
      st.fx.burst([at[0], 0.6, at[2]], t, 90, PK.SPARK, { speed: 7, dir: [0, 1, 0], spread: 0.7, life: 0.7, size: 0.08, col: [1, 0.85, 0.6], gain: 4 });
    });
    // ---------------------------------------------------------------- festival banners across the viaduct (unfurl on each word)
    const posts = new Grid('banner_posts');
    const ban: [string, number][] = [['Sittin\'', W.sittin], ['in', W.in1], ['the', W.the1], ['car,', W.car]];
    ban.forEach(([txt, t], i) => {
      const d = Math.min(ROAD_LEN - 2.5, ROAD_LEN - (LAUNCH - (t + 0.3)) * CAR_V), R = roadAt(d);
      const g = new THREE.Group(); g.position.set(R.p[0], R.p[1] + 4.6, R.p[2]); g.rotation.y = R.yaw + Math.PI; G.add(g);
      const panel = new THREE.Group(); g.add(panel);
      const tx = word(txt, F.serifB, i % 2 ? 1.7 : 1.5, 'cream', { emissive: 0.45, depth: 0.16 }); tx.group.position.set(0, -0.4, 0); panel.add(tx.group);
      this.words.push({ tx, t0: t - 0.05, t1: ACT.B, style: 'none', build: 0.01 });
      const bulbs = new THREE.Mesh(); void posts;
      this.banners.push({ g, panel, t, bulbs: bulbs as unknown as THREE.Mesh });
    });
    void posts;
    // the splash: the car + camera fall into the sea's reflection (pink spray, cloud puffs)
    { const c = car(SPLASH); const at: V3 = [c.p[0], 0.8, c.p[2]];
      st.fx.burst(at, SPLASH, 420, PK.PUFF, { speed: 9, dir: [0, 1, 0], spread: 0.8, life: 1.1, size: 0.8, col: [1, 0.85, 0.9], gain: 1.4 });
      st.fx.burst(at, SPLASH, 160, PK.CLOUD, { speed: 6, dir: [0, 1, 0], spread: 1, life: 1.2, size: 2.6, col: [1, 0.7, 0.75], gain: 0.8 });
      st.fx.burst(at, SPLASH, 260, PK.SPARK, { speed: 12, dir: [0, 1, 0], spread: 0.9, life: 0.8, size: 0.1, col: [1, 0.8, 0.6], gain: 5 }); }
    for (let k = 0; k < 40; k++) { const c = car(LAUNCH + k * 0.02); st.fx.burst([c.p[0], c.p[1] + 0.2, c.p[2]], LAUNCH + k * 0.02, 4, PK.SPARK, { speed: 1, life: 0.5, size: 0.06, col: [1, 0.6, 0.3], gain: 6, spread: 1 }); }
    void randAxis;
    this.buildNight();
    this.buildEnd();
  }

  private zWords: { g: THREE.Group; tx: Word }[] = [];
  private buildEnd() {
    const st = this.st, F = this.F, G = this.group;
    // "In your" in the windshield glare (faces the seats), "golden" in gold script over the sea, "hour" gathered from sea glints
    const inY = word('In your', F.script, 0.32, 'cream', { emissive: 0.8, depth: 0.03 }); const g1 = new THREE.Group(); g1.add(inY.group); this.carG.add(g1); g1.position.set(0, 1.95, 1.08); g1.rotation.y = Math.PI;
    this.zWords.push({ g: g1, tx: { tx: inY, t0: W.in3 - 0.04, t1: 68.55, build: 0.35, style: 'rise', stagger: 0.05 } });
    const gd = word('golden', F.script, 5.2, 'gold', { emissive: 0.6, depth: 0.5 }); const P0 = parked(ACT.Z).p; gd.group.position.set(P0[0], P0[1] + 7.5, P0[2] + 15); gd.group.rotation.y = Math.PI; G.add(gd.group);
    this.zWords.push({ g: gd.group, tx: { tx: gd, t0: W.golden2 - 0.04, t1: 78.3, build: 0.5, style: 'pop', stagger: 0.07 } });
    const vt = voxelText(F.script, 'hour', 30, { letterSpacing: 0.05, bold: 0.6 }), hc: V3 = [P0[0] - 36, 12, P0[2] - 78];
    const fl: Flight[] = vt.cells.map(([x, y, gi]) => { const p1: V3 = [hc[0] - vt.width / 2 + x + 0.5, hc[1] + y + 0.5, hc[2]], t1 = W.hour2 + 0.1 + gi * 0.08 + hash3(x, y, 3) * 0.25; void 0; return { id: (x + y) % 3 ? B.gh_glitter! : B.gh_gold!, p0: [p1[0] + (hash3(x, y, 1) - 0.5) * 30, 0.5, p1[2] - 30 - hash3(y, x, 2) * 60], p1, t0: t1 - 0.7, t1, t2: Infinity, path: PATH.Arc, lift: 0.2, s0: 0.3, size: 0.9, sky: 15, glow: 0.9 }; });
    st.addFlights(fl, { parent: G, castShadow: false });
  }
  private zUpdate(s: number, c: { visible: boolean }) {
    for (const z of this.zWords) { z.g.visible = s >= ACT.Z && c.visible; if (z.g.visible) z.tx.tx.animate(s, z.tx.t0, z.tx.t1, { build: z.tx.build, style: z.tx.style, stagger: z.tx.stagger }); }
  }

  private buildNight() {
    const st = this.st, F = this.F, G = this.group, L0 = LIGHTHOUSE;
    // sea letters "radiant" (left, far) + "beam" (right, nearer): glass-white blocks, ignite as the beam sweeps them
    const sea = new Grid('sea_words'), lit = new Map<string, number>();
    const put = (txt: string, cx: number, cz: number, size: number, t: number, y0 = 1) => { const vt = voxelText(F.serifB, txt, size, { letterSpacing: 0.03, bold: 0.4 }), x0 = Math.round(cx + vt.width / 2); for (const [x, y] of vt.cells) for (let dz = 0; dz < 2; dz++) { const X = x0 - x, Y = y + y0, Z = cz + dz; sea.set(X, Y, Z, B.fx_glow_white!); lit.set(`${X},${Y},${Z}`, t + (x / vt.width) * 0.12); } return [cx, cz] as [number, number]; };
    const pr = put('radiant', L0[0] - 2, L0[2] + 74, 17, W.radiant, 96), pb = put('beam', L0[0] + 2, L0[2] + 70, 19, W.beam, 78);
    st.addGrid(sea, { constLight: [6, 0], parent: G, span: () => [ACT.N - 0.1, ACT.F], emisWindow: (x, y, z) => { const t = lit.get(`${x},${y},${z}`); return t !== undefined ? [t - 0.05, W.I2 + 0.15] : null; } });
    const az = (p: [number, number]) => Math.atan2(p[0] - LAMP[0], p[1] - LAMP[2]);
    const ar = az(pr); void pb;
    this.beamYaw = (s) => ar + Math.sin((s - W.radiant) * 2.4) * 1.1;
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 6, 1, 28, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.4, 1.05), transparent: true, opacity: 0.075, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.position.set(...LAMP); G.add(this.beam);
    for (const [p, t] of [[pr, W.radiant], [pb, W.beam]] as [[number, number], number][]) st.fx.burst([p[0], 3, p[1]], t, 160, PK.SPARK, { speed: 6, dir: [0, 1, 0], spread: 0.8, life: 0.9, size: 0.12, col: [1, 0.95, 0.8], gain: 6 });
    // "my" at the lantern
    { const tx = word('my', F.serifB, 1.7, 'cream', { emissive: 0.6 }); G.add(tx.group); this.words.push({ tx, t0: W.my3 - 0.04, t1: W.I2, build: 0.2, style: 'rise' }); this.faceW.push({ g: tx.group, at: () => [L0[0] - 3.2, GAL_Y + 4.2, L0[2] - 5.6] }); }
    // "in the night": star cells gather into a constellation over the sea, facing the camera at 40.3
    { const C: V3 = [L0[0], 112, L0[2] + 40], cam = camera(40.4), n = new THREE.Vector3(cam.p[0] - C[0], cam.p[1] - C[1], cam.p[2] - C[2]).normalize(), r = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), n).normalize(), u = new THREE.Vector3().crossVectors(n, r);
      const vt = voxelText(F.serifB, 'in the night', 12, { letterSpacing: 0.06 }), k = 1.0, wordOf = (gi: number) => (gi <= 1 ? W.in2 : gi <= 5 ? W.the3 : W.night);
      const fl: Flight[] = vt.cells.map(([x, y, gi]) => { const X = (x - vt.width / 2) * k, Y = y * k, p1: V3 = [C[0] + r.x * X + u.x * Y, C[1] + r.y * X + u.y * Y, C[2] + r.z * X + u.z * Y], t = wordOf(gi) + hash3(x, y, 2) * 0.12; return { id: B.gh_glitter!, p0: [p1[0] + (hash3(x, y, 3) - 0.5) * 6, p1[1] + (hash3(y, x, 4) - 0.5) * 6, p1[2]], p1, t0: t - 0.25, t1: t, t2: W.I2 + 0.3 + hash3(x, y, 5) * 0.4, path: PATH.Ease, s0: 0.2, size: 0.9, glow: 1.6, sky: 15 }; });
      st.addFlights(fl, { parent: G }); }
    // dark cloud ceiling over the headland (the rise ends inside it)
    const dc = new Grid('dark_clouds');
    for (let x = -90; x <= 90; x++) for (let z = -90; z <= 90; z++) { const d = Math.hypot(x, z), n = fbm2s(x * 0.05, z * 0.05); if (d > 90 || n < 0.32) continue; const t = Math.round((n - 0.32) * 18); for (const y of [DARK_Y - t, DARK_Y + 4 + Math.round(t * 0.5)]) dc.set(Math.round(L0[0] + x), y, Math.round(L0[2] - 3.9 + z), n > 0.6 ? B.gh_cloud_dark! : B.black_wool!); }
    st.addGrid(dc, { constLight: [4, 0], parent: G, span: () => [ACT.N - 0.1, ACT.F] });
    // K: "I don't need no light" in black glossy letters around them (seen only in her light)
    const kw: [string, number, number, number][] = [['I', W.I2, -1.4, 4.3], ['don\'t', W.dont, 0.55, 4.3], ['need', W.need, -1.0, 3.45], ['no', W.no3, 1.2, 3.45], ['light', W.light, 0, 2.55]];
    for (const [txt, t, xo, h] of kw) { const tx = word(txt, F.serifB, txt === 'light' ? 1.15 : 0.95, 'cream', { emissive: 0.55, depth: 0.16 }); G.add(tx.group); this.words.push({ tx, t0: t - 0.04, t1: W.to2 + 0.2, build: 0.22, style: 'rise', stagger: 0.03 }); const C: V3 = [L0[0], GAL_Y + h, L0[2] - 2.6]; this.faceW.push({ g: tx.group, at: (s) => { const c = camera(s), r = new THREE.Vector3(c.l[2] - c.p[2], 0, -(c.l[0] - c.p[0])).normalize(), tw = new THREE.Vector3(c.p[0] - C[0], 0, c.p[2] - C[2]).normalize(); return [C[0] - r.x * xo + tw.x * 0.9, C[1], C[2] - r.z * xo + tw.z * 0.9]; } }); }
    // the three ring gates + their words
    RINGS.forEach(([t, y, txt]) => {
      const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); G.add(g); g.position.set(L0[0], y, L0[2] - 3.9); inner.rotation.x = Math.PI / 2;
      const rg = buildRing(6, B.polished_blackstone!, B.gh_gold!), off = new THREE.Group(); off.position.set(0, 0, -1); inner.add(off); st.addGrid(rg, { constLight: [3, 0], parent: off });
      this.rings.push({ g, t });
      const tx = word(txt, F.serifB, 3.4, 'cream', { emissive: 0.7 }); G.add(tx.group); this.words.push({ tx, t0: t - 0.75, t1: ACT.F, build: 0.22, style: 'pop', stagger: 0.04 }); this.faceW.push({ g: tx.group, at: (s) => { const c = camera(s), C = new THREE.Vector3(L0[0], y + 2.2, L0[2] - 3.9), d = new THREE.Vector3(c.p[0], c.p[1], c.p[2]).sub(C).normalize(); return [C.x + d.x * 3.2, C.y + d.y * 3.2, C.z + d.z * 3.2]; } });
      st.fx.burst([L0[0], y, L0[2] - 3.9], t, 120, PK.SPARK, { speed: 7, life: 0.6, size: 0.09, col: [1, 0.8, 0.45], gain: 6, spread: 1 });
    });
    void riseY;
  }

  on(s: number) { return s < ACT.B + 0.02 || (s >= ACT.N - 0.02 && s < ACT.F + 0.02) || s >= ACT.Z - 0.02; }
  look(s: number): Look | null { if (s < ACT.B) return LOOK_A; if (s >= ACT.N && s < ACT.F) return s < W.I2 ? LOOK_N : lerpLook(LOOK_N, LOOK_K, smooth(W.I2, 43.6, s)); if (s >= ACT.Z) return LOOK_Z; return null; }

  update(s: number) {
    // night: beam sweep, billboard words, rings pop in
    const night = s >= ACT.N && s < ACT.F; this.beam.visible = night && s < W.I2;
    if (this.beam.visible) { const y = this.beamYaw(s), d = new THREE.Vector3(Math.sin(y), 0.16, Math.cos(y)).normalize(); this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); this.beam.scale.set(1, 160, 1); }
    { const c = camera(s), f = new THREE.Vector3(c.l[0] - c.p[0], c.l[1] - c.p[1], c.l[2] - c.p[2]).normalize(), up = Math.abs(f.y) > 0.995 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...c.p), new THREE.Vector3(...c.l), up));
      for (const w of this.faceW) { w.g.position.set(...w.at(s)); w.g.quaternion.copy(q); } }
    for (const r of this.rings) { const k = easeOutBack(clamp((s - r.t + 0.45) / 0.3), 1.6); r.g.visible = night && k > 0.01; r.g.scale.setScalar(Math.max(0.01, k)); r.g.rotation.y = s * 0.6; }
    const c = s >= ACT.Z ? parked(s) : car(s);
    this.carG.visible = c.visible;
    this.zUpdate(s, c);
    if (c.visible) {
      this.carG.position.set(...c.p); this.carG.rotation.set(0, 0, 0); this.carG.rotateY(c.yaw); this.carG.rotateX(-c.pitch); this.carG.rotateZ(c.roll);
      this.carMesh.position.set(0, 0, 0);
    }
    this.headL.intensity = c.visible ? 18 : 0;
    // sea words rise (pure)
    for (const w of this.seaWords) {
      const u = easeOutCubic(clamp((s - w.t + 0.06) / 0.32));
      w.tx.tx.group.position.y = -5 + 5.4 * u + (u >= 1 ? Math.sin(s * 2 + w.at[0]) * 0.08 : 0);
      w.tx.tx.group.visible = s >= w.t - 0.06 && s < ACT.B;
    }
    // wave rings on the sea (centred water grid) under each rising word
    this.seaWords.forEach((w, i) => this.st.U.wave(i, [w.at[0], 0, w.at[2]], w.t, 0.5, 14, 2.2, 0.06));
    this.st.U.wave(3, [car(SPLASH).p[0], 0, car(SPLASH).p[2]], SPLASH, 1.2, 20, 3, 0.04);
    for (const b of this.banners) { const k = build(s, b.t - 0.05, 0.24) * (1 - smooth(b.t + 0.42, b.t + 0.62, s)); b.panel.scale.set(1, Math.max(0.001, k), 1); b.panel.visible = s >= b.t - 0.05 && k > 0.01; }
    animWords(this.words, s);
    // radio neon: "listening to" on the display; "Blonde" lights on the display then floats up big over the flying car
    const lt = this.neon.listening.userData.tx, bt = this.neon.blonde.userData.tx, bb = this.neon.blondeBig.userData.tx;
    lt.animate(s, W.listening - 0.04, ACT.B, { build: 0.1, style: 'pop', stagger: 0.012 });
    { const u = smooth(W.listening - 0.04, W.listening + 0.3, s); this.neon.listening.position.set(RADIO[0] - 0.05, RADIO[1] + 0.25 + u * 0.75, RADIO[2] + 0.35 + u * 0.5); this.neon.listening.scale.setScalar(1 + u * 1.6); }
    { const u = smooth(W.blonde - 0.04, W.blonde + 0.2, s); this.neon.blonde.position.set(RADIO[0], RADIO[1] + 0.5 + u * 0.9, RADIO[2] + 0.4 + u * 0.5); this.neon.blonde.scale.setScalar(1 + u * 1.4); }
    bt.animate(s, W.blonde - 0.04, W.blonde + 0.2, { build: 0.06, style: 'none', stagger: 0.01 });
    const flick = 1;
    bb.animate(s, W.blonde + 0.08, ACT.B, { build: 0.22, style: 'pop', stagger: 0.025 });
    if (c.visible) { const up = smooth(W.blonde + 0.05, W.blonde + 0.4, s), P = carWorld({ ...c, pitch: c.pitch * 0.4 }, [RADIO[0] + 0.8, RADIO[1] + 0.8 + up * 1.6, RADIO[2] - 1.2]); this.neon.blondeBig.position.set(...P); this.neon.blondeBig.rotation.set(0, c.yaw + Math.PI + 0.25, 0); this.neon.blondeBig.scale.setScalar(Math.max(0.05, up) * flick); }
  }
}
