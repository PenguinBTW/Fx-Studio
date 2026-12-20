// CHORUS 2 (122.40 → 145.54): the plaza transforms into a fairground built from everything Lou wrecked (pink/white/yellow arch
// blocks, red heart blocks, rails) and a ferris wheel assembles itself on the beats; Dee rides a cabin; the chorus line stands on
// giant billboards; backdrop sky swaps every half bar while Lou dances; he climbs the wheel; a sparkle heart around Dee at the top;
// neon letters light around the rim; a stained-glass kaleidoscope beat; the wheel breaks loose and rolls through town (townsfolk
// scatter, Pip clings on) and splashes into the lake, landing Lou and Dee on one cabin; the last line across the sky; the letter
// scraps reassemble beside them; pull back to the floating islands; flash → black on the final hit.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles, fireworks, waterMaterial } from '../../mcmv/lib/env';
import { cottage, lamp, island, tree, hash2 } from '../../mcmv/lib/build';
import { type Env, lerp, pulse } from '../../mcmv/lib/core';
import { McChar, LOU, DEE } from '../lib/chars2';
import { Pip, Flock, townsfolk } from '../lib/life';
import { SparkleLine } from '../lib/fx2d';
import { LyricLine, type LLine } from '../lib/lyricline';
import { GiantLine } from '../lib/giant';
import { section, smoothK, type SetDef } from '../lib/sets';
import { db, beatsIn } from './shared';

const END = 145.54;
const SKIES = [
  { top: '#060818', mid: '#1a1a48', horizon: '#3a2a6a', sun: '#f4f0ff', sunDir: new THREE.Vector3(-0.4, 0.45, -1), sunSize: 0.035, stars: 1, moon: true },
  { top: '#3a3aa8', mid: '#ff8a60', horizon: '#ffc070', sun: '#ffe0a0', sunDir: new THREE.Vector3(0.5, 0.08, -1), sunSize: 0.07, stars: 0 },
  { top: '#2a1a5a', mid: '#3a8a8a', horizon: '#7af0c8', sun: '#ffffff', sunDir: new THREE.Vector3(0.2, 0.5, -1), sunSize: 0.0, stars: 1 },
  { top: '#5a6aa8', mid: '#c8d8f0', horizon: '#f0f4ff', sun: '#ffffff', sunDir: new THREE.Vector3(0.3, 0.3, -1), sunSize: 0.04, stars: 0 },
];
export function buildChorus2(aspect: number, lines: LLine[]) {
  const scene = new THREE.Scene(); const sky = new Sky(1400); scene.add(sky.mesh); scene.fog = new THREE.Fog(0x2a2050, 60, 260);
  const hemi = new THREE.HemisphereLight(0xb8b8ff, 0x3a2a4a, 0.9); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffd8c0, 1.4); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.05;
  const kc = key.shadow.camera; kc.left = -50; kc.right = 50; kc.top = 50; kc.bottom = -50; kc.far = 300; key.position.set(-30, 50, 30); scene.add(key, key.target);
  const lou = new McChar(LOU), dee = new McChar(DEE), pip = new Pip(); scene.add(lou.root, dee.root, pip.root);
  const swarm = new BlockSwarm(16000); scene.add(swarm.mesh);
  const confetti = new Particles(3000, 'square'); scene.add(confetti.points);
  const sparks = new Particles(1500, 'round'); scene.add(sparks.points);
  const spark = new SparkleLine(420, '#ffe8a0'); scene.add(spark.points);
  const beats = beatsIn(122.3, END + 0.5), DBS = [42, 43, 44, 45, 46, 47, 48, 49].map(db);

  // ---- FAIRGROUND (plaza ring + rides that assemble from the wrecked pieces)
  const PW = new VoxelWorld(); for (let x = -40; x <= 40; x++) for (let z = -40; z <= 40; z++) PW.set(x, -1, z, (x * x + z * z) < 81 ? B.stone! : (x + z) % 5 === 0 ? B.mossStone! : B.cobble!);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3; const x = Math.round(Math.cos(a) * 26) - 3, z = Math.round(Math.sin(a) * 26) - 3; if (z < -10) continue; cottage(PW, x, 0, z, 6, 6, 4, { door: 3, roof: i % 2 ? B.roof! : B.woolNavy!, windows: [[1, 0, 'z'], [4, 0, 'z']] }); lamp(PW, Math.round(x * 0.75), 0, Math.round(z * 0.75), 3); }
  for (let i = 0; i < 14; i++) tree(PW, -38 + i * 6, 0, -34, i, i % 2 ? B.blossom! : B.leaves!);
  const gF = new THREE.Group(); gF.add(PW.build());
  // stalls + arches assembled from the wreck pieces (GPU build, staggered on downbeats)
  const stalls = [0, 1, 2, 3].map((k) => { const w = new VoxelWorld(); const cx = [-14, 14, -10, 10][k]!, cz = [4, 4, 14, 14][k]!; for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) w.set(cx + x, 0, cz + z, B.planks!); for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) for (let y = 1; y <= 3; y++) w.set(cx + dx!, y, cz + dz!, B.log!); for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) w.set(cx + x, 4, cz + z, (x + z) & 1 ? [B.woolPink!, B.woolRed!, B.woolYellow!, B.woolWhite!][k]! : B.woolWhite!); w.U.uBO.value.set(cx, 0, cz); w.U.uBS.value = 6; w.U.uBH.value = 18; w.U.uBJ.value = 0.4; w.U.uBMode.value = 1; w.U.uBGlow.value = 1.2; w.U.uBSrc.value.set(cx * 2, 40, cz - 50); const m = w.build(new THREE.Vector3(), false); gF.add(m); return { w, t: db(42) + k * 0.36 }; });
  // ferris wheel (voxel ring + spokes in XY, rotates about z), centre (0, 13, -14)
  const WH = new VoxelWorld(), R = 11;
  for (let a = 0; a < 360; a += 1.2) { const r = (a * Math.PI) / 180; for (let k = 0; k < 2; k++) WH.set(Math.round(Math.cos(r) * (R - k)), Math.round(Math.sin(r) * (R - k)), 0, (Math.floor(a / 15) % 3 === 0 ? B.woolRed! : Math.floor(a / 15) % 3 === 1 ? B.woolPink! : B.gold!)); }
  for (let s = 0; s < 8; s++) { const r = (s / 8) * Math.PI * 2; for (let d = 1; d < R - 1; d++) WH.set(Math.round(Math.cos(r) * d), Math.round(Math.sin(r) * d), 0, B.rail!); }
  WH.fill(-1, -1, 0, 1, 1, 0, B.gold!);
  WH.U.uBO.value.set(0, 0, 0); WH.U.uBS.value = 6; WH.U.uBJ.value = 0.5; WH.U.uBD.value = 0.45; WH.U.uBMode.value = 1; WH.U.uBGlow.value = 1.4; WH.U.uBSrc.value.set(0, 38, -45);
  const wheel = new THREE.Group(); const wheelMesh = WH.build(new THREE.Vector3(), false); wheel.add(wheelMesh);
  const stand = new VoxelWorld(); for (let y = 0; y <= 13; y++) for (const x of [-6 + Math.round(y * 0.45), 6 - Math.round(y * 0.45)]) { stand.set(x, y, -2, B.log!); stand.set(x, y, 2, B.log!); } const standMesh = stand.build(); standMesh.position.set(0, 0, -14); gF.add(standMesh);
  const wheelC = new THREE.Vector3(0, 13, -14); wheel.position.copy(wheelC); gF.add(wheel);
  const cabins = Array.from({ length: 8 }, (_, i) => { const c = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.6), new THREE.MeshStandardMaterial({ color: [0xf6c932, 0xff6fae, 0x4fd8ff, 0xffffff][i % 4]!, roughness: 0.6 })); c.castShadow = true; gF.add(c); return c; });
  const billboards = [-1, 1].map((sd) => { const w = new VoxelWorld(); for (let x = -6; x <= 6; x++) for (let y = 0; y <= 5; y++) w.set(x, y, 0, B.woolNavy!); for (const x of [-5, 5]) for (let y = -10; y < 0; y++) w.set(x, y, 0, B.log!); const m = w.build(); m.position.set(sd * 22, 11, -6); m.rotation.y = -sd * 0.5; gF.add(m); return m; });
  const folk = [0, 1, 2, 3, 4, 5, 6].map((i) => townsfolk(i)); folk.forEach((f) => gF.add(f.c.root));
  const balloons = new Flock(14, 'butterfly', '#ff6fae'); gF.add(balloons.mesh);
  const gl15 = new GiantLine(lines[15]!, { origin: new THREE.Vector3(0, 6, -52), px: 2, maxRow: 8, depth: 3, block: B.woolYellow!, accent: B.woolPink!, edge: B.woolNavy!, src: new THREE.Vector3(0, 60, -90), lead: 0.9, hold: 1.0 });
  const l17 = new LyricLine(lines[17]!, { camAt: (t: number, s: any) => { s.p.set(3, 13.5, 8); s.l.set(0, 15, -14); s.fov = 50; return s; }, cam: [] } as any, aspect, { style: 'neon', dist: 12, up: 0.22, fill: 0.8 });
  const climbT = db(44), topT = db(45), breakT = db(47), lakeT = db(48), pullT = db(49);
  const rollX = (t: number) => (t < breakT ? 0 : Math.pow(t - breakT, 1.6) * 9.5);
  gF.add(gl15.group);
  const FAIR: SetDef = {
    t0: 122.3, t1: lakeT, name: 'fair', group: gF, sky: SKIES[0], fog: [0x2a2050, 60, 260],
    cam(t, s) {
      if (t < db(43)) { const a = 0.2 + (t - db(42)) * 0.28; s.p.set(Math.sin(a) * 19, 10, Math.cos(a) * 19); s.l.set(0, 9, -6); s.fov = 54; return; }
      if (t < climbT) { s.p.set(-3.5, 2.2, 7.5); s.l.set(0, 2.6, 0); s.fov = 50; return; }
      if (t < topT) { const a = (t - climbT) * 0.35; s.p.set(Math.sin(a) * 14, 9, -14 + Math.cos(a) * 14 + 6); s.l.copy(wheelC); s.fov = 54; return; }
      if (t < db(46)) { const k = smoothK(topT, db(46), t); s.p.set(lerp(4, 10, k), lerp(24, 20, k), lerp(-8, 4, k)); s.l.set(0, 22, -14); s.fov = 48; return; }
      if (t < breakT) { s.p.set(3, 13.5, 8); s.l.set(0, 15, -14); s.fov = 50; return; }
      const x = rollX(t); s.p.set(x - 16, 8, 18); s.l.set(x, 9, -10); s.fov = 56;
    },
    update(t) {
      const swapK = t < db(43) ? Math.floor((t - db(42)) / 1.446) % SKIES.length : 0; sky.set(SKIES[swapK]!, t);
      gl15.update(t);
      for (const st of stalls) st.w.U.uBT.value = (t - st.t + 0.3) * 2;
      WH.U.uBT.value = (t - db(42) + 0.3) * 1.6;
      const spin = (t - 122.4) * 0.25 + (t > breakT ? -rollX(t) / R : 0);
      wheel.rotation.z = spin; wheel.position.set(wheelC.x + rollX(t), t < breakT ? wheelC.y : Math.max(R + 0.2, wheelC.y - (t - breakT) * 4) + Math.abs(Math.sin((t - breakT) * 5)) * 1.2 * Math.min(1, t - breakT), wheelC.z);
      cabins.forEach((c, i) => { const a = spin + (i / 8) * Math.PI * 2; c.position.set(wheel.position.x + Math.cos(a) * (R + 0.2), wheel.position.y + Math.sin(a) * (R + 0.2) - 1.0, wheelC.z + 0.0); c.visible = WH.U.uBT.value > 3; });
      standMesh.visible = true;
      folk.forEach((f, i) => { const home = new THREE.Vector3(-12 + i * 4, 0, 10 + (i % 2) * 3); if (t > breakT) home.x += (i % 2 ? 1 : -1) * Math.min(8, (t - breakT) * 6); f.update(t, home, t < breakT ? 1 : 0, t > breakT ? 1 : 0); });
      balloons.update(t, new THREE.Vector3(0, 18, -4), 22, 8, 0.5);
      const top = cabins[2]!; dee.root.visible = true; dee.root.position.copy(top.position).add(new THREE.Vector3(0, 0.6, 0)); dee.root.rotation.y = 0.3; dee.pose({ wave: t > db(43) && t < topT ? 0.7 : 0, t, reach: smoothK(topT, topT + 0.8, t) });
      spark.set(t, 'heart', top.position.clone().add(new THREE.Vector3(0, 1.8, 1.5)), new THREE.Quaternion(), 2.6, smoothK(topT + 0.2, topT + 1.6, t), 1 - smoothK(db(46) - 0.3, db(46), t));
    },
    fx(t) { const ph = t < db(43) ? ((t - db(42)) % 1.446) / 1.446 : 1; return { outline: 0.9, outlineCol: '#ffe27a', impact: t > db(42) - 0.02 && t < db(42) + 0.08 ? 1 : 0, impactBg: '#ff3d7a', wipe: ph < 0.12 ? ph / 0.12 : -1, wipeCol: '#ffe0f4', kal: t > db(46) + 1.2 && t < db(46) + 2.3 ? smoothK(db(46) + 1.2, db(46) + 1.4, t) * (1 - smoothK(db(46) + 2.0, db(46) + 2.3, t)) : 0, burst: pulse(t, breakT, 2) * 0.9 }; },
    post(t) { const b = beats.reduce((a, q) => a + pulse(t, q, 9), 0); return { exposure: 1.12, bloom: 0.9, bloomThreshold: 0.65, vignette: 0.28, zoom: 1 + b * 0.02, ca: b * 1.2, flash: pulse(t, db(42), 6) * 0.6, shake: [Math.sin(t * 80) * pulse(t, breakT, 3) * 10, 0] }; },
  };

  // ---- LAKE + PULL-BACK (bars 48–49)
  const gL = new THREE.Group(); const water = waterMaterial(); water.u.uDeep.value.set('#101848'); water.u.uShallow.value.set('#2a3a8a'); water.u.uSky.value.set('#ff9ad0');
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), water.mat); lake.rotation.x = -Math.PI / 2; lake.position.y = 0; gL.add(lake);
  const IW = new VoxelWorld(); island(IW, 0, -14, -40, 9, 501); island(IW, -40, -4, -20, 7, 502, B.sand!); island(IW, 44, 6, -26, 8, 503, B.snow!); island(IW, -26, 18, -70, 6, 504); island(IW, 30, -20, -60, 7, 505); for (let i = 0; i < 5; i++) tree(IW, -40 + i * 20, 10, -40 - i * 5, i, B.blossom!);
  gL.add(IW.build());
  const floatCab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 2.0), new THREE.MeshStandardMaterial({ color: 0xff6fae, roughness: 0.6 })); gL.add(floatCab);
  const gl18 = new GiantLine(lines[18]!, { origin: new THREE.Vector3(0, 1, -30), px: 1, maxRow: 11, depth: 3, block: B.gold!, accent: B.woolPink!, edge: B.woolAmber!, src: new THREE.Vector3(0, 70, -130), lead: 0.9, hold: 3.0 });
  gL.add(gl18.group);
  const LAKE: SetDef = {
    t0: lakeT, t1: END + 1, name: 'lake', group: gL, sky: { ...SKIES[0]!, stars: 1 }, fog: [0x1a1438, 60, 400],
    cam(t, s) { if (t < pullT) { const k = smoothK(lakeT, pullT, t); s.p.set(lerp(4, 5, k), lerp(4, 6, k), lerp(10, 12, k)); s.l.set(0, lerp(4, 3, k), 0); s.fov = 50; return; } const k = smoothK(pullT, END, t), e = k * k; s.p.set(lerp(5, 30, e), lerp(6, 90, e), lerp(12, 150, e)); s.l.set(0, lerp(3, 0, e), lerp(0, -20, e)); s.fov = lerp(50, 56, e); },
    update(t) { gl18.update(t); water.u.uT.value = t; floatCab.position.set(0, 0.2 + Math.sin(t * 1.4) * 0.08, 0); floatCab.rotation.z = Math.sin(t * 1.1) * 0.04; dee.root.visible = true; dee.root.position.set(0.5, 0.7, 0); dee.root.rotation.y = -0.4; dee.pose({ headYaw: 0.3, hands: 0.3 }); },
    fx(t) { return { outline: 0.7, outlineCol: '#ffe27a', impact: t > lakeT - 0.01 && t < lakeT + 0.08 ? 1 : 0, impactBg: '#4fd8ff' }; },
    post(t) { return { exposure: 1.12, bloom: 0.9, bloomThreshold: 0.65, vignette: 0.3, flash: pulse(t, lakeT, 5) * 0.6 + (t > END - 0.12 ? 1.2 : 0), fade: smoothK(END - 0.05, END + 0.05, t) }; },
  };

  const bursts = DBS.flatMap((t, i) => [{ t, p: new THREE.Vector3(-24 + (i % 4) * 16, 30 + (i % 3) * 6, -30), tile: [T.woolPink, T.woolTeal, T.gold, T.woolLilac][i % 4]!, n: 110, r: 12 }, { t: t + 0.72, p: new THREE.Vector3(20 - (i % 4) * 14, 26 + (i % 2) * 6, -24), tile: [T.gold, T.woolRed, T.woolTeal, T.woolPink][i % 4]!, n: 90, r: 10 }]);
  const sets = [FAIR, LAKE];
  return section('chorus2', 122.4, END + 1, sets, (t, camera, env, set) => {
    if (set === FAIR) {
      if (t < climbT) { lou.root.position.set(0, 0, 1); lou.root.rotation.y = 0; const bt = (t - db(42)) * (83 / 60) * Math.PI; lou.pose({ armsUp: Math.abs(Math.sin(bt)) * 0.9, bob: Math.abs(Math.sin(bt)) * 0.15, headYaw: Math.sin(bt * 0.5) * 0.4, t }); pip.root.position.set(1.6, 0, 1.6); pip.pose(t, { hopping: 1, mood: 1, spin: Math.sin(bt) }); }
      else if (t < breakT) { const k = smoothK(climbT, topT + 0.8, t); const a = -Math.PI / 2 + k * Math.PI * 0.85; const p = wheelC.clone().add(new THREE.Vector3(Math.cos(a) * (R + 0.6) * 0.92, Math.sin(a) * (R + 0.6), 1.4)); lou.root.position.copy(p); lou.root.rotation.y = Math.PI; const c = Math.sin(t * 9); lou.pose({}); lou.armL.rotation.x = -2.6 + c * 0.4; lou.armR.rotation.x = -2.6 - c * 0.4; pip.root.position.copy(p).add(new THREE.Vector3(0, 2.1, 0)); pip.pose(t, { mood: 1 }); }
      else { const c = cabins[5]!; lou.root.position.copy(c.position).add(new THREE.Vector3(0, 0.6, 0.6)); lou.root.rotation.y = 0; lou.pose({ hands: 1, fall: 0.5, t }); pip.root.position.copy(c.position).add(new THREE.Vector3(1.0, 0.7, 0.6)); pip.pose(t, { mood: -1 }); }
    } else { lou.root.position.set(-0.5, 0.7, 0); lou.root.rotation.y = 0.4; lou.pose({ headYaw: -0.3, hands: 0.3 }); pip.root.position.set(0, 0.7, 0.9); pip.pose(t, { mood: 0.8, squash: 0.5 }); }
    swarm.begin();
    l17.emit(swarm, t);
    fireworks(t, bursts, (p, tile, s2) => swarm.push(p, tile, s2 * 1.6, undefined, 2.8));
    if (set === FAIR && t < db(43) + 0.5) for (let i = 0; i < 60; i++) { const k = smoothK(db(42) + (i % 12) * 0.06, db(42) + 1.2 + (i % 12) * 0.06, t); const from = new THREE.Vector3(Math.cos(i) * 40, 30, Math.sin(i) * 40); const to = new THREE.Vector3(Math.cos(i * 0.52) * 11, 13 + Math.sin(i * 0.52) * 11, -14); if (k > 0 && k < 1) swarm.push(from.lerp(to, k), [T.woolPink, T.woolWhite, T.woolYellow, T.woolRed, T.rail][i % 5]!, 0.9, new THREE.Euler(k * 6, k * 4, 0), 0.4); }
    if (set === LAKE) for (let i = 0; i < 14; i++) { const k = smoothK(pullT + 0.2 + i * 0.05, pullT + 1.6 + i * 0.05, t); const a = i * 0.45; swarm.push([lerp(Math.cos(a) * 6, 1.6 + (i % 4) * 0.22, k), lerp(4 + Math.sin(a) * 3, 2.2 + Math.floor(i / 4) * 0.22, k), lerp(-3, 0.6, k)], T.paper, 0.2, new THREE.Euler((1 - k) * 6, (1 - k) * 4, 0), 0.6); }
    swarm.end();
    confetti.set({ t, c: new THREE.Vector3(0, 12, -4), box: [44, 26, 40], vel: [0, -2.4, 0], a: '#ff6fae', b: '#7ae0ff', size: 0.5, opacity: set === FAIR ? 0.9 : 0.3, glow: 1.6, px: env.H, swirl: 1.4 });
    sparks.set({ t, c: set === FAIR ? wheel.position : new THREE.Vector3(0, 2, 0), box: [30, 20, 30], vel: [0, 1.2, 0], a: '#ffe27a', b: '#ffffff', size: 0.4, opacity: 0.7, glow: 2, px: env.H });
    key.target.position.copy(lou.root.position); key.position.copy(lou.root.position).add(new THREE.Vector3(-30, 50, 30));
    void hash2;
  }, scene, sky);
}
