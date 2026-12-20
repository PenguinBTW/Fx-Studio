// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// GOLDEN CITY act: F (48.32-67.46). The slam: they burst out of the cloud sea, a radial shockwave blows the clouds away,
// SHINE flies out of the sun; "It's your" drifts in the sunbeams while they glide up the piano-key bridge (keys light
// under their steps); "golden" in liquid-gold script across the sky; the crane reveals the clock ring crowned by "hour";
// birds lift off; on "You" the clock stops and the world freezes (waterfalls of gold, spray, birds, petals hang in the
// air: everything here runs on world time wt); the camera pushes into one frozen droplet holding "time".
import * as THREE from 'three';
import type { VoxelStage } from '../../../engine/voxel/render/stage';
import { LOOKS, type Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Flock } from '../../../engine/voxel/render/life';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, randAxis, type Flight } from '../../../engine/voxel/core/choreo';
import { hash3, clamp, type V3 } from '../../../engine/voxel/core/math';
import { voxelText } from '../../icefairy/lib/vfont';
import { textMaterial } from '../../icefairy/lib/text3d';
import { buildCitadel, O_CIT, CLOCK, CLOCK_R, BRIDGE, LANDING, MAIN, bridgeY, type CitadelOut } from '../sets/citadel';
import { W, ACT, EV, GLIDE0, GLIDE1, FREEZE, BURST, DROPLET, citPair, camera } from '../timeline';
import { type Act, type Fonts, type Word, word, animWords } from '../lib/act';

const look = (base: Look, o: Partial<Look> & { postO?: any }): Look => { const { postO, ...rest } = o; return { ...base, ...rest, post: { ...base.post, ...(postO ?? {}) } }; };
export const LOOK_F = look(LOOKS.goldenHour!, {
  sunDir: [0.78, 0.11, -0.62], lightDir: [0.72, 0.4, -0.57], light: [5.0, 3.1, 1.5], sunDisc: [4, 2.2, 0.9], sunSize: 0.035, halo: [0.45, 0.25, 0.1],
  zenith: [0.16, 0.16, 0.42], mid: [0.75, 0.42, 0.42], horizon: [1.55, 0.72, 0.3], glow: [1.7, 0.75, 0.22], ground: [0.9, 0.5, 0.3],
  hemi: 1.0, hemiSky: [0.8, 0.66, 0.66], hemiGround: [0.7, 0.45, 0.25], fog: [0.95, 0.58, 0.36], fogDensity: 0.0006, clouds: 0, rays: 0.12, minLight: 0.12, emisGain: 1.4,
  postO: { bloom: 0.75, bloomThreshold: 1.0, halation: 0.26, vignette: 0.38, grade: { lift: [0.0, -0.004, -0.01], gamma: [0.97, 0.97, 1.0], gain: [1.06, 1.0, 0.9], saturation: 1.35 } },
});
const OF = (p: V3): V3 => [p[0] + O_CIT[0], p[1] + O_CIT[1], p[2] + O_CIT[2]];
interface Movable { g: THREE.Object3D; face?: boolean; at: (s: number, wt: number) => { p?: V3; r?: [number, number, number]; v?: boolean } }

export class CitadelAct implements Act {
  name = 'citadel'; group = new THREE.Group();
  C!: CitadelOut;
  words: Word[] = [];
  mov: Movable[] = [];
  flocks: Flock[] = [];
  constructor(private st: VoxelStage, private F: Fonts) {}

  build() {
    const st = this.st, F = this.F, G = this.group; st.S.add(G); G.position.set(...O_CIT);
    const C = (this.C = buildCitadel());
    st.addGrid(C.world, { constLight: [15, 0], parent: G });
    // piano keys light under their steps
    const stepT = (z: number) => GLIDE0 + (LANDING[2] - 2 - z) / (LANDING[2] - 2 - BRIDGE.z1 - 2) * (GLIDE1 - GLIDE0);
    st.addGrid(C.keys, { constLight: [15, 0], parent: G, emisWindow: (_x, _y, z, id) => (id === B.gh_key_lit ? [stepT(z) - 0.12, stepT(z) + 0.55] : null) });
    // the cloud sea: blown open around the burst point on the slam
    const blastT = (x: number, z: number) => { const d = Math.hypot(x - BURST[0], z - BURST[2]); return d < 30 ? EV.slam + d * 0.012 : 1e9; };
    st.addGrid(C.clouds, { constLight: [15, 0], parent: G, span: (x, _y, z) => [-1e9, blastT(x, z)] });
    const bl: Flight[] = []; C.clouds.each((x, y, z, id) => { const t = blastT(x, z); if (t > 1e8 || hash3(x, y, z) > 0.6) return; const a = Math.atan2(z - BURST[2], x - BURST[0]), m = 18 + hash3(x, z, 1) * 22; bl.push({ id, p0: [x + 0.5, y + 0.5, z + 0.5], p1: [x + Math.cos(a) * m, y + 3 + hash3(z, x, 2) * 10, z + Math.sin(a) * m], t0: t, t1: t + 1.1, t2: t + 1.05, path: PATH.Ease, spin: 3, ax: randAxis(x * 5 + z), sky: 15 }); });
    st.addFlights(bl, { parent: G });
    st.fx.burst(OF([BURST[0], 9, BURST[2]]), EV.slam, 600, PK.SPARK, { speed: 22, dir: [0, 0.35, 0], spread: 1, life: 1.0, size: 0.14, col: [1, 0.85, 0.45], gain: 7 });
    { const c0 = camera(48.5).p; for (let k = 0; k < 6; k++) st.fx.burst([c0[0] + (k - 3) * 2, c0[1] + 1, c0[2] - 4], EV.slam + k * 0.03, 120, PK.SHARD, { speed: 16, dir: [0, 0.2, 1], spread: 0.7, life: 1.2, size: 0.14, col: k % 2 ? [1, 0.7, 0.82] : [1, 0.85, 0.45], gain: 2.2 }); }
    st.fx.burst(OF([BURST[0], 9, BURST[2]]), EV.slam, 140, PK.CLOUD, { speed: 14, dir: [0, 0.2, 0], spread: 1, life: 1.4, size: 3.4, col: [1, 0.9, 0.7], gain: 0.7 });
    // SHINE: giant gold letters fly out of the sun into the sky over the city (face the camera of the wide)
    { const vt = voxelText(F.round, 'SHINE', 26, { letterSpacing: 0.06, bold: 0.4 }), cx = MAIN[0], cy = MAIN[1] + 58, cz = MAIN[2] - 30;
      const S = new Set(vt.cells.map((c) => `${c[0]},${c[1]}`));
      const fl: Flight[] = vt.cells.map(([x, y, gi]) => { const p1: V3 = [cx - vt.width / 2 + x + 0.5, cy + y + 0.5, cz + 0.5], edge = !S.has(`${x + 1},${y}`) || !S.has(`${x - 1},${y}`) || !S.has(`${x},${y + 1}`) || !S.has(`${x},${y - 1}`), t0 = W.shine + gi * 0.035 + hash3(x, y, 1) * 0.08;
        return { id: edge ? B.gh_gold_dark! : B.gh_gold!, p0: [p1[0] * 0.2 + 30, 120 + hash3(y, x, 2) * 20, -420], p1, t0, t1: t0 + 0.55, t2: 53.55 + hash3(x, y, 7) * 0.35, path: PATH.Arc, lift: 0.05, spin: 5, ax: randAxis(x * 3 + y), sky: 15, glow: 1.0 }; });
      st.fx.burst(OF([cx, cy + 8, cz]), 53.6, 500, PK.SPARK, { speed: 9, life: 1.0, size: 0.12, col: [1, 0.85, 0.45], gain: 6, spread: 1 });
      for (const f of [...fl]) fl.push({ ...f, p1: [f.p1[0], f.p1[1], f.p1[2] - 1], id: B.gh_gold_dark! });
      st.addFlights(fl, { parent: G }); }
    // waterfalls of liquid gold off the island rims (world time: they freeze)
    const wf: Flight[] = [];
    for (const [i, r] of C.rims.entries()) for (let k = 0; k < 46; k++) { const t0 = ACT.F - 1.2 + k * 0.27 + hash3(i, k, 1) * 0.2, drop = r[1] - 8, sx = (hash3(k, i, 2) - 0.5) * 1.2; wf.push({ id: k % 3 ? B.gh_gold! : B.gh_cloud_gold!, p0: [r[0] + sx, r[1], r[2]], p1: [r[0] + sx * 3, 8, r[2] + (hash3(i, k, 3) - 0.5) * 3], t0, t1: t0 + Math.sqrt(drop) * 0.26, t2: t0 + Math.sqrt(drop) * 0.26, path: PATH.Ease, s0: 0.9, size: 1.0, sky: 15, glow: 0.35 }); }
    st.addFlights(wf, { parent: G });
    // the fountain spray beside them that freezes mid-air (droplets + petals)
    { const top = citPair(FREEZE, 1).pl.p, f0: V3 = [top[0] - O_CIT[0] + 4.5, top[1] - O_CIT[1] - 1, top[2] - O_CIT[2] + 1.5], sp: Flight[] = [];
      for (let k = 0; k < 520; k++) { const t0 = 59.9 + hash3(k, 1, 4) * 1.05, a = hash3(k, 2, 4) * Math.PI * 2, r = 3 + hash3(k, 3, 4) * 8; sp.push({ id: k % 4 ? B.gh_gold! : B.pink_wool!, p0: f0, p1: [f0[0] + Math.cos(a) * r - 3, f0[1] - 2 + hash3(k, 5, 4) * 2, f0[2] + Math.sin(a) * r], t0, t1: t0 + 1.4, t2: Infinity, path: PATH.Ballistic, spin: 4, ax: randAxis(k), size: k % 4 ? 0.34 : 0.3, sky: 15, glow: 0.25 }); }
      st.addFlights(sp, { parent: G });
      st.fx.burst(OF(f0), 60.5, 160, PK.SHARD, { speed: 6, dir: [0, 1, 0], spread: 1, life: 2.2, size: 0.055, col: [1, 0.72, 0.84], gain: 1.2 });
      st.fx.burst(OF(f0), 60.6, 200, PK.SPARK, { speed: 5, dir: [0, 1, 0], spread: 1, life: 2.0, size: 0.08, col: [1, 0.85, 0.4], gain: 6 }); }
    // birds round the towers; they lift off on "(oh)" (world time: they hang in the freeze)
    const fk = new Flock({ kind: 'bird', n: 90, centre: OF([MAIN[0], MAIN[1] + 30, MAIN[2] + 10]), radius: [18, 70], height: [0, 30], speed: 0.7, size: 1.1, colors: [0xffffff, 0xfff0d0, 0xf0e0c0], scatter: { at: OF([MAIN[0], MAIN[1] + 20, MAIN[2]]), t: W.oh1, speed: 22 } });
    this.flocks.push(fk); G.add(fk.mesh); fk.mesh.position.set(-O_CIT[0], -O_CIT[1], -O_CIT[2]);
    // the clock hands (world time: they stop on "You")
    for (const [len, w, rate, ph] of [[CLOCK_R - 14, 3, -0.9, 0.3], [CLOCK_R - 30, 4, -0.075, 2.0]] as [number, number, number, number][]) {
      const g = new Grid('hand'); for (let y = -4; y <= len; y++) for (let x = -Math.floor(w / 2); x <= Math.floor(w / 2); x++) g.set(x, y, 0, y > len - 6 && Math.abs(x) > (len - y) / 3 ? B.air! : B.gh_gold!);
      const pv = new THREE.Group(), inner = new THREE.Group(); pv.add(inner); G.add(pv); pv.position.set(CLOCK[0], CLOCK[1], CLOCK[2] + 3.2); st.addGrid(g, { constLight: [15, 0], parent: inner });
      this.mov.push({ g: pv, at: (_s, wt) => ({ r: [0, 0, ph + (wt - ACT.F) * rate] }) });
    }
    // ---------------------------------------------------------------- words
    const its = word('It\'s your', F.serif, 2.0, 'cream', { emissive: 0.5 }); G.add(its.group); this.words.push({ tx: its, t0: W.its - 0.04, t1: W.hour1, build: 0.25, style: 'rise', stagger: 0.04 });
    this.mov.push({ g: its.group, face: true, at: (s) => { const J = citPair(s, 1).pl.p; return { p: [J[0] - O_CIT[0] - 3.5, J[1] - O_CIT[1] + 4.2, J[2] - O_CIT[2] - 4] }; } });
    { const gold = word('golden', F.script, 10, 'gold', { emissive: 0.28, depth: 1.0 }), cs = camera(54.8), at: V3 = [BRIDGE.x - 5, MAIN[1] + 15, MAIN[2] + 33], f = new THREE.Vector3(cs.p[0] - O_CIT[0] - at[0], 0, cs.p[2] - O_CIT[2] - at[2]).normalize();
      const amber = new THREE.MeshPhysicalMaterial({ color: 0xe8962c, metalness: 0.9, roughness: 0.3, clearcoat: 0.4, emissive: 0x8a4a10, emissiveIntensity: 0.35, envMap: (textMaterial('gold') as any).envMap, envMapIntensity: 0.7 }); for (const g of gold.glyphs) g.mesh.material = amber;
      gold.group.position.set(...at); gold.group.rotation.y = Math.atan2(f.x, f.z); G.add(gold.group); this.words.push({ tx: gold, t0: W.golden1 - 0.04, t1: W.oh1 + 0.6, build: 0.45, style: 'pop', stagger: 0.07 }); }
    { const hr = word('hour', F.script, 30, 'gold', { emissive: 0.25, depth: 3 }); const am2 = new THREE.MeshPhysicalMaterial({ color: 0xe8962c, metalness: 0.9, roughness: 0.3, emissive: 0x8a4a10, emissiveIntensity: 0.4, envMap: (textMaterial('gold') as any).envMap, envMapIntensity: 0.7 }); for (const g of hr.glyphs) g.mesh.material = am2; hr.group.position.set(CLOCK[0], CLOCK[1] + CLOCK_R + 18, CLOCK[2] + 4); G.add(hr.group); this.words.push({ tx: hr, t0: W.hour1 - 0.04, t1: ACT.Z, build: 0.45, style: 'pop', stagger: 0.07 }); }
    const frozen: [string, number, V3][] = [['You', W.you3, [-1.8, 3.6, 1.8]], ['slow', W.slow, [1.6, 3.1, 1.4]], ['down', W.down, [-0.4, 1.9, 2.6]]];
    for (const [txt, t, o] of frozen) { const tx = word(txt, F.serifB, 1.05, txt === 'slow' ? 'gold' : 'cream', { emissive: txt === 'slow' ? 0.25 : 0.6 }); G.add(tx.group); this.words.push({ tx, t0: t - 0.04, t1: ACT.Z, build: 0.4, style: 'rise', stagger: 0.05 }); const top = citPair(FREEZE, -1).pl.p; this.mov.push({ g: tx.group, face: true, at: () => ({ p: [top[0] - O_CIT[0] + 0.85 + o[0], top[1] - O_CIT[1] + o[1], top[2] - O_CIT[2] + o[2]] }) }); }
    // the big frozen droplet holding "time"
    { const dropG = new Grid('droplet'); for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(x, y * 1.1, z); if (d <= 3.1 && d > 1.6) dropG.set(x, y, z, d > 2.6 ? B.orange_stained_glass! : (x + y + z) % 3 === 0 ? B.white_stained_glass! : B.yellow_stained_glass!); }
      const drop = new THREE.Group(); const dScale = new THREE.Group(); dScale.scale.setScalar(0.42); dScale.position.set(-0.21, -0.21, -0.21); drop.add(dScale); st.addGrid(dropG, { constLight: [15, 8], parent: dScale });
      const dropOld = new THREE.Mesh(new THREE.SphereGeometry(1.25, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0xffd27a, metalness: 0.1, roughness: 0.04, transmission: 0.55, thickness: 1.2, ior: 1.33, clearcoat: 1, emissive: 0xff9a30, emissiveIntensity: 0.25, envMap: (textMaterial('gold') as any).envMap, envMapIntensity: 1.6, transparent: true, opacity: 0.92 }));
      const dg = new THREE.Group(); dg.position.set(DROPLET[0] - O_CIT[0], DROPLET[1] - O_CIT[1], DROPLET[2] - O_CIT[2]); dg.add(drop); G.add(dg); void dropOld;
      const tm = word('time', F.script, 0.9, 'gold', { emissive: 0.9, depth: 0.12 }); dg.add(tm.group); this.words.push({ tx: tm, t0: W.time - 0.04, t1: ACT.Z, build: 0.4, style: 'pop', stagger: 0.06 });
      this.mov.push({ g: dg, at: (s, wt) => ({ v: s > 58.5, r: [0, (wt - 60) * 0.4, 0] }) });
      this.mov.push({ g: tm.group, face: true, at: () => ({}) }); }
    void bridgeY;
  }

  on(s: number) { return s >= ACT.F - 0.02 && s < ACT.Z + 0.02; }
  look(s: number): Look | null { return s >= ACT.F && s < ACT.Z ? LOOK_F : null; }

  update(s: number, wt: number) {
    const c = camera(s), f = new THREE.Vector3(c.l[0] - c.p[0], c.l[1] - c.p[1], c.l[2] - c.p[2]).normalize(), up = Math.abs(f.y) > 0.995 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const camQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...c.p), new THREE.Vector3(...c.l), up));
    const pq = new THREE.Quaternion();
    for (const m of this.mov) { const a = m.at(s, wt); m.g.visible = a.v ?? true; if (!m.g.visible) continue; if (a.p) m.g.position.set(...a.p); if (a.r) m.g.rotation.set(...a.r); if (m.face) { const par = m.g.parent; if (par && par !== this.group) { par.getWorldQuaternion(pq); m.g.quaternion.copy(pq.invert().multiply(camQ)); } else m.g.quaternion.copy(camQ); } }
    animWords(this.words, s);
    for (const fl of this.flocks) fl.update(s, wt);
    void clamp;
  }
}
