// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// CITY + SANCTUARY act: D (27.30-31.00) neon night: metro roof ride, MISSED CALL window pixels, LED ticker, chat-bubble
// steps, the searchlight and "got no alibi" on the cloud base; E (31.00-36.00) the grey moonlit sanctuary flooded gold
// block by block from Juno's footstep, fireflies gathering into "love of my life"; G (36.00-38.35) she rises in a vortex
// of gold + amethyst blocks torn from the colonnade, "glitter" snaps together from her glitter, the vortex collapses
// into one point of light.
import * as THREE from 'three';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { LOOKS, lerpLook, type Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { LightField } from '../../../engine/voxel/core/light';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, randAxis, type Flight } from '../../../engine/voxel/core/choreo';
import { hash3, smooth, clamp, easeOutBack, type V3 } from '../../../engine/voxel/core/math';
import { buildCity, O_CITY, CALL_X, CLOUD_BASE, SANC, SANC_R, POOL_R, BUBBLES, LAMP_ROOF, ARCH_AT, type CityOut } from '../sets/city';
import { voxelText } from '../../icefairy/lib/vfont';
import { W, ACT, metroW, BUB_T, LAND, EMBRACE, RISE0, LEAP0, cityPair, camera } from '../timeline';
import { type Act, type Fonts, type Word, word, animWords } from '../lib/act';

const look = (base: Look, o: Partial<Look> & { postO?: any }): Look => { const { postO, ...rest } = o; return { ...base, ...rest, post: { ...base.post, ...(postO ?? {}) } }; };
export const LOOK_D = look(LOOKS.nightSnow!, {
  zenith: [0.01, 0.01, 0.05], mid: [0.05, 0.03, 0.12], horizon: [0.3, 0.12, 0.3], glow: [0.4, 0.15, 0.35], ground: [0.05, 0.02, 0.06],
  moon: 0.6, stars: 0.6, light: [0.35, 0.4, 0.8], hemiSky: [0.3, 0.25, 0.6], hemiGround: [0.25, 0.12, 0.25], hemi: 0.5,
  fog: [0.12, 0.05, 0.16], fogDensity: 0.004, emisGain: 3.6, minLight: 0.06, clouds: 0,
  postO: { bloom: 1.05, bloomThreshold: 0.75, halation: 0.4, vignette: 0.4, grade: { lift: [0.01, 0.0, 0.02], gamma: [0.95, 0.95, 1.0], gain: [1.05, 1.0, 1.08], saturation: 1.35 } },
});
export const LOOK_E0 = look(LOOKS.nightSnow!, {
  zenith: [0.06, 0.07, 0.12], mid: [0.16, 0.17, 0.22], horizon: [0.42, 0.43, 0.48], glow: [0.2, 0.2, 0.22], ground: [0.3, 0.3, 0.32],
  moonDir: [-0.35, 0.55, -0.75], moonDisc: [6, 6, 6.2], moonSize: 0.07, moon: 1, stars: 0.5, light: [1.1, 1.15, 1.3], lightDir: [-0.35, 0.65, -0.65],
  hemiSky: [0.55, 0.56, 0.62], hemiGround: [0.4, 0.4, 0.42], hemi: 0.8, fog: [0.35, 0.36, 0.4], fogDensity: 0.003, clouds: 0, emisGain: 1.0, minLight: 0.1,
  postO: { bloom: 0.6, bloomThreshold: 0.95, halation: 0.2, vignette: 0.42, grade: { gamma: [1.0, 1.0, 1.0], gain: [1.0, 1.0, 1.02], saturation: 0.35 } },
});
export const LOOK_E1 = look(LOOKS.goldenHour!, {
  sunDir: [0.8, 0.13, -0.58], lightDir: [0.75, 0.42, -0.5], light: [4.8, 3.0, 1.7], zenith: [0.2, 0.18, 0.45], mid: [0.95, 0.5, 0.55], horizon: [1.9, 0.8, 0.38], glow: [2.2, 0.9, 0.35],
  hemi: 1.15, hemiSky: [0.8, 0.62, 0.8], hemiGround: [0.6, 0.42, 0.3], fog: [1.0, 0.62, 0.5], fogDensity: 0.0022, clouds: 0, rays: 0.55, minLight: 0.12,
  postO: { bloom: 0.9, bloomThreshold: 0.88, halation: 0.35, vignette: 0.36, grade: { gamma: [0.95, 0.95, 0.97], gain: [1.1, 1.02, 0.94], saturation: 1.35 } },
});
export const LOOK_G = look(LOOKS.nightSnow!, {
  zenith: [0.02, 0.01, 0.07], mid: [0.08, 0.04, 0.18], horizon: [0.3, 0.14, 0.32], glow: [0.4, 0.2, 0.3], stars: 1.8, moon: 0, light: [0.6, 0.5, 0.9], hemi: 0.6,
  hemiSky: [0.4, 0.3, 0.7], fog: [0.06, 0.03, 0.12], fogDensity: 0.002, emisGain: 1.8, minLight: 0.08, clouds: 0,
  postO: { bloom: 0.85, bloomThreshold: 0.9, halation: 0.32, vignette: 0.42, grade: { gamma: [0.95, 0.95, 1.0], gain: [1.06, 1.0, 1.06], saturation: 1.3 } },
});

interface Movable { g: THREE.Group; face?: boolean; at: (s: number) => { p?: V3; r?: [number, number, number]; s?: number | V3; v?: boolean } }
const OC = (p: V3): V3 => [p[0] + O_CITY[0], p[1] + O_CITY[1], p[2] + O_CITY[2]];

export class CityAct implements Act {
  name = 'city'; group = new THREE.Group();
  C!: CityOut;
  words: Word[] = [];
  mov: Movable[] = [];
  beam!: THREE.Mesh; spot!: THREE.Mesh; core!: THREE.Mesh;
  constructor(private st: VoxelStage, private F: Fonts) {}

  build() {
    const st = this.st, F = this.F, G = this.group; st.S.add(G); G.position.set(...O_CITY);
    const C = (this.C = buildCity({ call: F.round, pool: F.round }));
    const lf = LightField.fromGrids([C.city], { coveredSky: 10 });
    st.addGrid(C.city, { light: { field: lf }, parent: G, floorY: 0 });
    st.addGrid(C.call, { constLight: [8, 0], parent: G, emisWindow: (x, y, z) => { const t = C.callLit.get(`${x},${y},${z}`); return t !== undefined ? [t - 0.04, 1e9] : null; } });
    st.addGrid(C.clouds, { constLight: [15, 0], parent: G });
    // ---------------------------------------------------------------- sanctuary: grey -> colour wave from her footstep, colonnade torn into the vortex
    const step: V3 = [LAND[0] - 2.5 + (EMBRACE[0] - LAND[0] + 2.1) * 0.25, SANC[1], LAND[2] - 1.6];
    const wave = (x: number, z: number) => W.with + Math.hypot(x - step[0], z - step[2]) / 42 + hash3(x, z, 3) * 0.04;
    const lifted = new Map<string, number>(); const vf: Flight[] = [];
    const J = (s: number) => cityPair(s, 1).p;
    C.sancColour.each((x, y, z, id) => {
      if (y <= SANC[1]) return; const d = Math.hypot(x - SANC[0], z - SANC[2]);
      const col = d > SANC_R - 6, arch = Math.abs(z - ARCH_AT[2]) < 2 && y > SANC[1] + 1;
      if (!(col || arch) || hash3(x, y, z) > 0.13) return;
      const t0 = 36.1 + hash3(x, z, y) * 1.1 + (y - SANC[1]) * 0.012; lifted.set(`${x},${y},${z}`, t0);
      const jp = J(38.25), cx = jp[0] - O_CITY[0], cz = jp[2] - O_CITY[2];
      vf.push({ id: hash3(x, y, z) < 0.62 ? B.gh_gold! : B.gh_amethyst_glow!, p0: [x + 0.5, y + 0.5, z + 0.5], p1: [cx + (hash3(z, x, 1) - 0.5) * 1.2, jp[1] - O_CITY[1] + 1.3 + (hash3(y, z, 2) - 0.5) * 1.2, cz + (hash3(x, y, 4) - 0.5) * 1.2], t0, t1: 38.25, t2: 38.3, path: PATH.Vortex, ax: [cx, cz, 2 + Math.floor(hash3(x, z, 9) * 2), 0], spin: 6, s0: 1, sky: 15, glow: 0.15 });
    });
    st.addGrid(C.sancGrey, { constLight: [15, 0], parent: G, span: (x, _y, z) => [-1e9, wave(x, z)] });
    st.addGrid(C.sancColour, { constLight: [15, 2], parent: G, span: (x, y, z) => [wave(x, z), lifted.get(`${x},${y},${z}`) ?? 1e9] });
    st.addFlights(vf, { parent: G });
    for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI * 2, r = 4 + (k % 5) * 5; st.fx.burst(OC([step[0] + Math.cos(a) * r, SANC[1] + 1.5, step[2] + Math.sin(a) * r]), wave(step[0] + Math.cos(a) * r, step[2] + Math.sin(a) * r), 18, PK.SHARD, { speed: 4, dir: [0, 1, 0], spread: 0.9, life: 1.6, size: 0.12, col: [1, 0.72, 0.84], gain: 1.6 }); }
    st.fx.burst(OC([step[0], SANC[1] + 0.8, step[2]]), W.with, 260, PK.SPARK, { speed: 9, dir: [0, 0.3, 0], spread: 1, life: 0.9, size: 0.1, col: [1, 0.8, 0.4], gain: 5 });
    // ---------------------------------------------------------------- metro (3 silver cars)
    for (let k = 0; k < 3; k++) {
      const g = new Grid('metro'); for (let x = -6; x <= 5; x++) for (let z = -2; z <= 2; z++) for (let y = 0; y <= 3; y++) { const sh = y === 0 || y === 3 || Math.abs(z) === 2 || x === -6 || x === 5; if (!sh) continue; g.set(x, y, z, y === 1 && Math.abs(z) === 2 ? B.gh_neon_cyan! : y === 2 && Math.abs(z) === 2 && x % 3 !== 0 ? B.window_cool! : y === 0 ? B.dark_iron! : B.iron_block!); }
      if (k === 0) for (let z = -1; z <= 1; z++) g.set(6, 1, z, B.gh_headlight!);
      const gr = new THREE.Group(); G.add(gr); st.addGrid(g, { constLight: [12, 6], parent: gr });
      this.mov.push({ g: gr, at: (s) => { const w = metroW(s, k); return { p: [w[0] - O_CITY[0], w[1] - O_CITY[1], 0], v: s < 30.6 }; } });
    }
    for (let i = 0; i < 30; i++) { const s = 27.3 + i * 0.05, w = metroW(s, 0); st.fx.burst([w[0], w[1] - 0.2, w[2] + (i % 2 ? 2 : -2)], s, 6, PK.SPARK, { speed: 4, dir: [0, 0.4, 0], spread: 0.8, life: 0.4, size: 0.06, col: [0.6, 0.9, 1], gain: 6 }); }
    // ---------------------------------------------------------------- ticker "from my mother" (cyan LED words on the band, facing -x)
    { const cyan = new THREE.Color(0.5, 2.4, 2.8); const items: [string, number, number][] = [['from', W.from, -12], ['my', W.my1, -3], ['mother', W.mother, 9]];
      for (const [txt, t, z] of items) { const tx = word(txt, F.magneto, 4.2, 'blue', { basic: cyan, depth: 0.2 }); tx.group.position.set(CALL_X - 1.6, 65.6, z); tx.group.rotation.y = -Math.PI / 2; G.add(tx.group); this.words.push({ tx, t0: t - 0.04, t1: ACT.E, build: 0.1, style: 'none', stagger: 0.02 }); } }
    // ---------------------------------------------------------------- chat bubbles (inflate on their word, squash on landing)
    const BW = ['Like,', 'where', 'you', 'at', 'tonight?'];
    BUBBLES.forEach((b, i) => {
      const g = new Grid('bubble'); for (let x = -4; x <= 4; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) { const e = (x / 4.6) ** 2 + (y / 2.6) ** 2 + (z / 2.6) ** 2; if (e <= 1) g.set(x, y, z, e > 0.7 && y < 0 ? B.gh_toy_blue! : B.gh_toy_white!); }
      for (let k = 0; k < 3; k++) g.set(-3 - k, -2 - k, 0, B.gh_toy_white!);
      const outer = new THREE.Group(), inner = new THREE.Group(); outer.add(inner); G.add(outer); outer.position.set(...b); st.addGrid(g, { constLight: [15, 4], parent: inner });
      const tx = word(BW[i]!, F.round, 1.5, 'ink', { emissive: 0, depth: 0.15 }); tx.group.position.set(0, 0, 2.75); inner.add(tx.group); this.words.push({ tx, t0: BUB_T[i]! - 0.04, t1: 31.2, build: 0.12, style: 'none', stagger: 0.01 });
      const tx2 = word(BW[i]!, F.round, 1.5, 'ink', { emissive: 0, depth: 0.15 }); tx2.group.position.set(0, 0, -2.75); tx2.group.rotation.y = Math.PI; inner.add(tx2.group); this.words.push({ tx: tx2, t0: BUB_T[i]! - 0.04, t1: 31.2, build: 0.12, style: 'none', stagger: 0.01 });
      const landT = [29.25, 29.52, 29.78, 30.03, 30.3][i]!;
      this.mov.push({ g: inner, at: (s) => { const u = easeOutBack(clamp((s - BUB_T[i]! + 0.04) / 0.22), 2.0), q = s > landT && s < landT + 0.35 ? Math.sin(((s - landT) / 0.35) * Math.PI) * 0.22 * (1 - (s - landT) / 0.35) : 0; return { s: [Math.max(0.01, u) * (1 + q) * 1.4, Math.max(0.01, u) * (1 - q) * 1.4, Math.max(0.01, u) * (1 + q) * 1.4], r: [0, -0.35, 0], v: s >= BUB_T[i]! - 0.04 && s < 31.2 }; } });
      st.fx.burst(OC(b), BUB_T[i]!, 40, PK.SPARK, { speed: 4, life: 0.5, size: 0.08, col: [0.6, 0.9, 1], gain: 5, spread: 1 });
    });
    // ---------------------------------------------------------------- searchlight + "got no alibi" on the cloud base
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 0.6, 1, 24, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.45, 1.05), transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const gcv = document.createElement('canvas'); gcv.width = gcv.height = 128; { const c2 = gcv.getContext('2d')!, gr = c2.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,205,1)'); gr.addColorStop(0.45, 'rgba(255,215,160,0.55)'); gr.addColorStop(1, 'rgba(255,190,120,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 128, 128); }
    const gtex = new THREE.CanvasTexture(gcv); gtex.colorSpace = THREE.SRGBColorSpace;
    this.spot = new THREE.Mesh(new THREE.CircleGeometry(19, 40), new THREE.MeshBasicMaterial({ map: gtex, color: new THREE.Color(1.6, 1.45, 1.2), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    G.add(this.beam, this.spot);
    { const B5 = BUBBLES[4]!, at: V3 = [B5[0] + 5, CLOUD_BASE + 5.2, B5[2] - 7];
      const X = new THREE.Vector3(-6, 0, 19).normalize(), Y = new THREE.Vector3(-19, 0, -6).normalize(), Z = new THREE.Vector3().crossVectors(X, Y);
      const holder = new THREE.Group(); holder.position.set(...at); holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); G.add(holder);
      const items: [string, number, number][] = [['got', W.got1, 6.2], ['no', W.no2, 0], ['alibi', W.alibi, -6.6]];
      for (const [txt, t, y] of items) { const tx = word(txt, F.serifB, 5.6, 'white', { basic: new THREE.Color(2.2, 2.1, 1.8), depth: 0.1 }); tx.group.position.set(0, y, 0); holder.add(tx.group); this.words.push({ tx, t0: t - 0.04, t1: ACT.E, build: 0.1, style: 'none', stagger: 0.02 }); }
      this.spot.position.set(...at); this.spot.position.y -= 0.3; this.spot.rotation.x = Math.PI / 2; }
    // ---------------------------------------------------------------- sanctuary words: "with the" ivory over the water; fireflies -> "love / of my / life" in the rose arch
    { const tw = word('with the', F.serifB, 2.1, 'cream', { emissive: 0.5 }); const at = [EMBRACE[0], EMBRACE[1] + 4.6, EMBRACE[2] - 1.5] as V3; tw.group.position.set(...at); G.add(tw.group); this.words.push({ tx: tw, t0: W.with - 0.04, t1: 35.8, build: 0.22, style: 'rise', stagger: 0.04 }); this.mov.push({ g: tw.group, face: true, at: () => ({}) }); }
    const roseGold = new THREE.MeshPhysicalMaterial({ color: 0xffc09a, metalness: 0.85, roughness: 0.2, clearcoat: 0.8, emissive: 0xffa070, emissiveIntensity: 0.7, envMapIntensity: 1.6 });
    const ff: Flight[] = [];
    const arch = (txt: string, t: number, dy: number, size: number) => {
      const tx = word(txt, F.script, size, 'gold', { emissive: 0.35 }); for (const g of tx.glyphs) { g.mesh.material = roseGold; }
      tx.group.position.set(ARCH_AT[0], ARCH_AT[1] + 15 + dy, ARCH_AT[2] + 1.6); G.add(tx.group); this.words.push({ tx, t0: t, t1: 35.9, build: 0.3, style: 'pop', stagger: 0.05 });
      for (const g of tx.glyphs) for (let k = 0; k < 26; k++) { const a = hash3(k, g.i, t) * Math.PI * 2, r = 8 + hash3(g.i, k, 2) * 14, p1: V3 = [ARCH_AT[0] + g.c.x + (hash3(k, 1, g.i) - 0.5) * 1.6, ARCH_AT[1] + 15 + dy + g.c.y + (hash3(k, 2, g.i) - 0.5) * 1.2, ARCH_AT[2] + 1.8]; ff.push({ id: B.gh_glitter!, p0: [p1[0] + Math.cos(a) * r, p1[1] - 6 + hash3(k, 3, g.i) * 10, p1[2] + Math.sin(a) * r + 6], p1, t0: t - 0.7 + hash3(k, g.i, 5) * 0.2, t1: t + 0.02, t2: t + 0.08, path: PATH.Arc, lift: 0.25, ax: randAxis(k * 31 + g.i), size: 0.2, glow: 1.2, sky: 15 }); }
    };
    arch('love', W.love, 6.0, 6.4); arch('of my', W.of, 0.4, 4.2); arch('life', W.life, -5.6, 6.4);
    st.addFlights(ff, { parent: G });
    // ---------------------------------------------------------------- G: "She's got" / "glitter" (snaps from her glitter) / "for skin" coiling
    { // camera-space anchors (always inside the 9:16 core): x in +-2.2 at distance 9
      const cs = (s: number, d: number, x: number, y: number): V3 => { const c = camera(s), f = new THREE.Vector3(c.l[0] - c.p[0], c.l[1] - c.p[1], c.l[2] - c.p[2]).normalize(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f); return [c.p[0] + f.x * d + r.x * x + u.x * y - O_CITY[0], c.p[1] + f.y * d + r.y * x + u.y * y - O_CITY[1], c.p[2] + f.z * d + r.z * x + u.z * y - O_CITY[2]]; };
      const amber = new THREE.MeshPhysicalMaterial({ color: 0xffb648, metalness: 0.85, roughness: 0.22, clearcoat: 0.8, emissive: 0xff8a20, emissiveIntensity: 0.55, envMap: (word('x', F.serif, 1, 'gold').glyphs[0]!.mesh.material as any).envMap, envMapIntensity: 1.2 });
      const sg = word('She\'s got', F.serifB, 0.78, 'cream', { emissive: 0.75, depth: 0.1 }); G.add(sg.group); this.words.push({ tx: sg, t0: W.shes - 0.04, t1: 38.15, build: 0.22, style: 'rise', stagger: 0.04 });
      this.mov.push({ g: sg.group, face: true, at: (s) => ({ p: cs(s, 9, -0.6, 2.7) }) });
      const gl = word('glitter', F.cooper, 1.55, 'gold', { emissive: 0.5, depth: 0.32 }); for (const g of gl.glyphs) g.mesh.material = amber; G.add(gl.group); this.words.push({ tx: gl, t0: W.glitter + 0.02, t1: 38.15, build: 0.3, style: 'pop', stagger: 0.05 });
      this.mov.push({ g: gl.group, face: true, at: (s) => ({ p: cs(s, 9, 0.2, 1.55) }) });
      const fs = word('for skin', F.script, 1.25, 'cream', { emissive: 0.7, depth: 0.12 }); G.add(fs.group); this.words.push({ tx: fs, t0: W.for2 - 0.04, t1: 38.15, build: 0.25, style: 'pop', stagger: 0.04 });
      this.mov.push({ g: fs.group, face: true, at: (s) => ({ p: cs(s, 9, 0.9, 0.35) }) });
      // sparkles stream off her and converge on the "glitter" glyphs just before they pop (camera-space target at the onset)
      const sp: Flight[] = []; const tgt = cs(W.glitter + 0.02, 9, 0.2, 1.55), jp = J(W.glitter - 0.4);
      for (let k = 0; k < 160; k++) { const t1 = W.glitter + (k % 7) * 0.03, a = hash3(k, 1, 6) * Math.PI * 2; sp.push({ id: B.gh_glitter!, p0: [jp[0] - O_CITY[0] + Math.cos(a) * 0.6, jp[1] - O_CITY[1] + 1.2, jp[2] - O_CITY[2] + Math.sin(a) * 0.6], p1: [tgt[0] + (hash3(k, 2, 6) - 0.5) * 4.5, tgt[1] + (hash3(k, 3, 6) - 0.5) * 1.2, tgt[2] + (hash3(k, 4, 6) - 0.5) * 0.6], t0: t1 - 0.45, t1, t2: t1 + 0.08, path: PATH.Arc, lift: 0.35, ax: randAxis(k * 13), size: 0.14, glow: 1.4, sky: 15 }); }
      st.addFlights(sp, { parent: G });
      for (let i = 0; i < 18; i++) { const s = 35.7 + i * 0.13, jq = J(s); st.fx.burst([jq[0], jq[1] + 1.2, jq[2]], s, 5, PK.SPARK, { speed: 2, life: 1.0, size: 0.06, col: [1, 0.85, 0.45], gain: 5, spread: 1 }); }
      const jc = J(38.25); st.fx.burst([jc[0], jc[1] + 1.3, jc[2]], 38.25, 300, PK.SPARK, { speed: 12, life: 0.5, size: 0.08, col: [1, 0.9, 0.6], gain: 6, spread: 1 });
      void voxelText;
    }
    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.6, 1.6) })); G.add(this.core);
    void LEAP0; void RISE0; void POOL_R;
  }

  on(s: number) { return s >= ACT.D - 0.02 && s < ACT.N + 0.02; }
  look(s: number): Look | null {
    if (s < ACT.D || s >= ACT.N) return null;
    if (s < ACT.E) return LOOK_D;
    if (s < 35.6) return lerpLook(LOOK_E0, LOOK_E1, smooth(W.with, W.with + 0.9, s));
    return lerpLook(LOOK_E1, LOOK_G, smooth(35.6, 36.5, s));
  }

  update(s: number) {
    const c = camera(s), f = new THREE.Vector3(c.l[0] - c.p[0], c.l[1] - c.p[1], c.l[2] - c.p[2]).normalize(), up = Math.abs(f.y) > 0.995 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const camQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...c.p), new THREE.Vector3(...c.l), up));
    for (const m of this.mov) { const a = m.at(s); m.g.visible = a.v ?? true; if (!m.g.visible) continue; if (a.p) m.g.position.set(...a.p); if (a.r) m.g.rotation.set(...a.r); if (m.face) m.g.quaternion.copy(camQ); if (a.s !== undefined) { if (typeof a.s === 'number') m.g.scale.setScalar(a.s); else m.g.scale.set(...a.s); } }
    animWords(this.words, s);
    // searchlight: sweeps the sky, catches them on the top bubble at 30.10, follows them up into the clouds
    const on = s > 29.6 && s < 31.05; this.beam.visible = on; this.spot.visible = s > W.got1 - 0.05 && s < ACT.E;
    if (on) {
      const B5 = BUBBLES[4]!, k = smooth(29.6, W.got1, s), sweep: V3 = [B5[0] + 40 * Math.cos(s * 1.8), 150, B5[2] + 30 * Math.sin(s * 1.3)];
      const jp = cityPair(s, 1).p, tgt: V3 = s < LEAP0 ? [B5[0], B5[1] + 3, B5[2]] : [jp[0] - O_CITY[0], jp[1] - O_CITY[1], jp[2] - O_CITY[2]];
      const T: V3 = [sweep[0] + (tgt[0] - sweep[0]) * k, sweep[1] + (tgt[1] - sweep[1]) * k, sweep[2] + (tgt[2] - sweep[2]) * k];
      const from = new THREE.Vector3(...LAMP_ROOF), to = new THREE.Vector3(...T), d = to.clone().sub(from), L = d.length() * 1.6;
      this.beam.position.copy(from); this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); this.beam.scale.set(1 + L * 0.02, L, 1 + L * 0.02);
    }
    (this.spot.material as THREE.MeshBasicMaterial).opacity = 0.45 * smooth(W.got1 - 0.05, W.got1 + 0.1, s);
    // the collapse point of light (38.05-38.35)
    const jc = cityPair(38.25, 1).p, k = smooth(37.95, 38.25, s) * (1 - smooth(38.3, 38.36, s)); this.core.visible = k > 0.01;
    this.core.position.set(jc[0] - O_CITY[0], jc[1] - O_CITY[1] + 1.3, jc[2] - O_CITY[2]); this.core.scale.setScalar(0.2 + k * 1.6);
  }
}
