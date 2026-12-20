// CHORUS 1 (58.78 → 81.92): a wool stage assembles in a flower field on the drop and the first chorus line slams in word by
// word; Lou dances while the backdrop swaps every half bar (stage → snowy peak → reef → desert → cherry); a giant pixel heart in
// the sunset sky rips apart and its blocks rain down (camera rises through them); the third line writes itself in sparkle around
// him in a black void; silhouette against a giant square moon; Lou and Dee pass on crossing minecarts (Pip waves from her cart).
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles, fireworks } from '../../mcmv/lib/env';
import { hash2 } from '../../mcmv/lib/build';
import { type Env, lerp, pulse } from '../../mcmv/lib/core';
import { McChar, LOU, DEE } from '../lib/chars2';
import { Pip, Flock, townsfolk } from '../lib/life';
import { SparkleLine } from '../lib/fx2d';
import { LyricLine, type LLine } from '../lib/lyricline';
import { GiantLine } from '../lib/giant';
import { section, patch, BIOMES, smoothK, type SetDef, type Biome } from '../lib/sets';
import { db, beatsIn } from './shared';

const HEART = ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'];
export function buildChorus1(aspect: number, lines: LLine[]) {
  const scene = new THREE.Scene(); const sky = new Sky(1400); scene.add(sky.mesh); scene.fog = new THREE.Fog(0xffb080, 60, 240);
  const hemi = new THREE.HemisphereLight(0xd8d4ff, 0x8a6060, 1.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc89a, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  const sc = sun.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.far = 300; scene.add(sun, sun.target);
  const pinkL = new THREE.PointLight(0xff4fa8, 0, 26, 1.6), cyanL = new THREE.PointLight(0x4fd8ff, 0, 26, 1.6); scene.add(pinkL, cyanL);
  const lou = new McChar(LOU), dee = new McChar(DEE), pip = new Pip(); scene.add(lou.root, dee.root, pip.root);
  const swarm = new BlockSwarm(12000); scene.add(swarm.mesh);
  const confetti = new Particles(2600, 'square'); scene.add(confetti.points);
  const petals = new Particles(1800, 'petal'); scene.add(petals.points);
  const spark = new SparkleLine(420, '#fff0c0'); scene.add(spark.points);
  const beats = beatsIn(58.6, 82.0), DBS = [20, 21, 22, 23, 24, 25, 26, 27].map(db);

  // ---- STAGE + half-bar backdrop swaps (bars 20–21)
  const stageW = new VoxelWorld();
  for (let x = -6; x <= 6; x++) for (let z = -4; z <= 4; z++) stageW.set(x, 0, z, (x + z) & 1 ? B.woolPink! : B.woolWhite!);
  for (const x of [-6, 6]) for (let y = 1; y <= 7; y++) stageW.set(x, y, -4, y % 2 ? B.woolLilac! : B.lantern!);
  for (let x = -6; x <= 6; x++) stageW.set(x, 8, -4, x % 2 ? B.woolYellow! : B.woolPink!);
  stageW.U.uBO.value.set(0, 0, 0); stageW.U.uBS.value = 10; stageW.U.uBD.value = 0.5; stageW.U.uBJ.value = 0.5; stageW.U.uBMode.value = 1; stageW.U.uBGlow.value = 1.4; stageW.U.uBSrc.value.set(0, 45, -30);
  const stageMesh = stageW.build(new THREE.Vector3(), false);
  const swapB: Biome[] = ['meadow', 'taiga', 'reef', 'desert', 'cherry', 'mushroom'];
  const backs = swapB.map((b, i) => { const p = patch(b, -40, -40, 80, 70, 90 + i, { base: 0, amp: 3, flat: (x, z) => (Math.abs(x) <= 12 && z >= -6 && z <= 22 ? 0 : null) }); const g = new THREE.Group(); g.add(p.w.build(), p.plants.mesh); return { g, b, p }; });
  const gS = new THREE.Group(); gS.add(stageMesh); backs.forEach((b) => gS.add(b.g));
  const crowd = [0, 1, 2, 3, 4, 5].map((i) => townsfolk(i)); crowd.forEach((c) => gS.add(c.c.root));
  const gl6 = new GiantLine(lines[6]!, { origin: new THREE.Vector3(0, 0, -26), px: 1, maxRow: 10, depth: 3, block: B.woolPink!, accent: B.gold!, edge: B.woolNavy!, src: new THREE.Vector3(0, 55, -70), lead: 0.9, hold: 0.8 });
  const halfBar = 2.892 / 2, swap0 = db(20) + halfBar;
  gS.add(gl6.group);
  const STAGE: SetDef = {
    t0: 58.6, t1: db(22), name: 'stage', group: gS, sky: BIOMES.meadow.sky, fog: [BIOMES.meadow.fog, 80, 260],
    cam(t, s) { const k = smoothK(db(20), db(20) + 1.2, t); s.p.set(Math.sin(t * 0.3) * 2, lerp(5, 3.2, k), lerp(16, 11, k) - (t - db(20)) * 0.25); s.l.set(0, 3.0, 0); s.fov = lerp(60, 50, k); },
    update(t) {
      stageW.U.uBT.value = (t - db(20) + 0.35) * 2.2;
      const k = t < swap0 ? 0 : Math.min(backs.length - 1, 1 + Math.floor((t - swap0) / halfBar));
      gl6.update(t);
      backs.forEach((b, i) => { b.g.visible = i === k; b.p.plants.u.uT.value = t; const st = i === 0 ? db(20) : swap0 + (i - 1) * halfBar; b.p.w.U.uBMode.value = 3; b.p.w.U.uBO.value.set(0, 0, 0); b.p.w.U.uBS.value = 22; b.p.w.U.uBH.value = 0.9; b.p.w.U.uBT.value = Math.max(0, t - st); });
      const bb = BIOMES[backs[k]!.b]; sky.set(bb.sky, t); (scene.fog as THREE.Fog).color.setHex(bb.fog);
      crowd.forEach((c, i) => { c.update(t, new THREE.Vector3(-7 + i * 2.8, 0, 8 + (i % 2) * 1.5), 1, 0); c.c.root.rotation.y = Math.PI; });
      const bp = beats.reduce((a, q) => a + pulse(t, q, 8), 0); pinkL.intensity = 30 + bp * 60; cyanL.intensity = 30 + bp * 60; pinkL.position.set(-5, 6, 4); cyanL.position.set(5, 6, 4);
    },
    fx(t) { const ph = t > swap0 ? ((t - swap0) % halfBar) / halfBar : 1; return { outline: 0.8, outlineCol: '#7ae0ff', impact: t > db(20) - 0.02 && t < db(20) + 0.08 ? 1 : 0, impactBg: '#ff3d7a', wipe: ph < 0.14 ? ph / 0.14 : -1, wipeCol: '#ffe0f4' }; },
    post(t) { const b = beats.reduce((a, q) => a + pulse(t, q, 9), 0); return { exposure: 1.12, bloom: 0.8, bloomThreshold: 0.72, vignette: 0.28, zoom: 1 + b * 0.02, ca: b * 1.2, flash: pulse(t, db(20), 7) * 0.5 }; },
  };

  // ---- GIANT HEART rips (bar 22) + rise through the block rain (bar 23)
  const hp = patch('meadow', -50, -50, 100, 100, 131, { base: 0, amp: 2, flat: (x, z) => (Math.abs(x) < 14 && z > -24 && z < 14 ? 0 : null) });
  const gH = new THREE.Group(); gH.add(hp.w.build(), hp.plants.mesh);
  const tower = new VoxelWorld(); for (let y = 0; y < 22; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (Math.abs(x) === 1 || Math.abs(z) === 1) tower.set(x + 30, y, z - 30, B.stone!); gH.add(tower.build());
  const cells: { x: number; y: number }[] = []; HEART.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) cells.push({ x: (c - 4) * 3 + dx, y: (7 - r) * 3 + dy }); }));
  const rip = db(22) + 1.0;
  const HRT: SetDef = {
    t0: db(22), t1: db(24), name: 'heart', group: gH, sky: { top: '#3a3aa8', mid: '#ff8a60', horizon: '#ffc070', sun: '#ffe0a0', sunDir: new THREE.Vector3(-0.3, 0.1, -1), sunSize: 0.07, stars: 0 }, fog: [0xffb070, 60, 260],
    cam(t, s) { if (t < db(23)) { s.p.set(3, 1.6, 9); s.l.set(0, lerp(4, 14, smoothK(db(22), rip, t)), -12); s.fov = 56; return; } const k = smoothK(db(23), db(24), t); const a = k * 4; s.p.set(Math.cos(a) * 5, lerp(4, 30, k), Math.sin(a) * 5 - 12); s.l.set(0, lerp(14, 6, k), -12); s.fov = 62; s.roll = k * 0.6; },
    update(t) { hp.plants.u.uT.value = t; dee.root.visible = true; dee.root.position.set(30, 22, -30); dee.root.rotation.y = -0.8; dee.pose({ hands: smoothK(rip + 0.6, rip + 1.2, t) }); },
    fx(t) { return { outline: 0.6, outlineCol: '#ffffff', burst: pulse(t, rip, 2.5), impact: t > rip - 0.01 && t < rip + 0.08 ? 1 : 0, impactBg: '#ff2050', tint: pulse(t, rip, 2) * 0.45, tintCol: '#ff2050' }; },
    post(t) { return { exposure: 1.1, bloom: 0.8, bloomThreshold: 0.75, vignette: 0.3, shake: [Math.sin(t * 90) * pulse(t, rip, 4) * 10, Math.cos(t * 70) * pulse(t, rip, 4) * 8], zoom: 1 + pulse(t, rip, 4) * 0.08 }; },
  };

  // ---- SPARKLE VOID (bar 24) + MOON SILHOUETTE (bar 25)
  const gV = new THREE.Group(); const moonMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3.2), fog: false })); moonMesh.position.set(0, 7, -30); gV.add(moonMesh);
  const floorV = new VoxelWorld(); for (let x = -12; x <= 12; x++) for (let z = -12; z <= 6; z++) floorV.set(x, -1, z, (x + z) & 1 ? B.darkStone! : B.woolNavy!); gV.add(floorV.build());
  const l8 = new LyricLine(lines[8]!, { camAt: (t: number, s: any) => { s.p.set(0, 2.4, 7.5); s.l.set(0, 2.6, 0); s.fov = 48; return s; }, cam: [] } as any, aspect, { style: 'sparkle', dist: 6.5, up: 0.22, fill: 0.75 });
  const VOID: SetDef = {
    t0: db(24), t1: db(26), name: 'void', group: gV, sky: { top: '#000000', mid: '#05030c', horizon: '#0a0618', sun: '#ffffff', sunDir: new THREE.Vector3(0.2, 0.5, -1), sunSize: 0, stars: 0.7 }, fog: [0x05030c, 30, 120],
    cam(t, s) { if (t < db(25)) { const a = (t - db(24)) * 0.8; s.p.set(Math.sin(a) * 7.5, 2.4 + Math.sin(a * 2) * 0.8, Math.cos(a) * 7.5); s.l.set(0, 2.2, 0); s.fov = 48; return; } s.p.set(Math.sin((t - db(25)) * 0.9) * 4, 1.2, 16 - (t - db(25)) * 3.2); s.l.set(0, 4, -30); s.fov = 46; },
    update(t) { moonMesh.visible = t > db(25); spark.set(t, 'ring', new THREE.Vector3(0, 1.4, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), 2.6, smoothK(db(24), db(24) + 1.3, t), 1 - smoothK(db(25) - 0.2, db(25), t)); },
    fx(t) { return t > db(25) ? { outline: 0, sil: 1 } : { outline: 0.7, outlineCol: '#fff0c0' }; },
    post() { return { exposure: 1.1, bloom: 0.9, bloomThreshold: 0.6, vignette: 0.4 }; },
  };

  // ---- CROSSING CARTS (bars 26–27)
  const CW = new VoxelWorld(); for (let x = -60; x <= 60; x++) for (let z = -40; z <= 40; z++) { const d = Math.abs(z); if (d < 12) { CW.set(x, -20, z, B.water!); continue; } const h = Math.round(4 + hash2(x, z, 9) * 2); for (let y = -20; y <= h; y++) CW.set(x, y, z, y === h ? B.grass! : B.stone!); }
  for (let x = -60; x <= 60; x++) { CW.set(x, 1, -1, B.rail!); CW.set(x, 3, 2, B.rail!); }
  for (let x = -60; x <= 60; x += 8) { for (let y = -20; y <= 0; y++) CW.set(x, y, -1, B.log!); for (let y = -20; y <= 2; y++) CW.set(x + 4, y, 2, B.log!); }
  const gC = new THREE.Group(); gC.add(CW.build());
  const cartMat = new THREE.MeshStandardMaterial({ color: 0x8a5a32 }); const cartA = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 1.2), cartMat), cartB = cartA.clone(); gC.add(cartA, cartB);
  const bats = new Flock(14, 'bat', '#1a1420'); gC.add(bats.mesh);
  const louC = (t: number) => -30 + (t - db(26)) * 7, deeC = (t: number) => 30 - (t - db(26)) * 7;
  const brk = db(27) + 1.6;
  const CART: SetDef = {
    t0: db(26), t1: 81.92, name: 'carts', group: gC, sky: { top: '#0a0828', mid: '#24206a', horizon: '#5a3a8a', sun: '#ffffff', sunDir: new THREE.Vector3(-0.3, 0.5, -1), sunSize: 0.03, stars: 1, moon: true }, fog: [0x24206a, 40, 200],
    cam(t, s) { const mid = (louC(t) + deeC(t)) / 2; const half = Math.floor((t - db(26)) / (2.892 / 2)); const sideL = half % 2 === 0; const x = sideL ? louC(t) : deeC(t); s.p.set(x + (sideL ? -3.5 : 3.5), 4.6, 8.5); s.l.set(x + (sideL ? 1.5 : -1.5), 2.6, 0.5); s.fov = 46; void mid; if (t > brk) { s.p.set(louC(t) - 5, 4, 5); s.l.set(louC(t), 0, 0); } },
    update(t) { cartA.position.set(louC(t), 1.6 - Math.max(0, t - brk) ** 2 * 6, -1); cartB.position.set(deeC(t), 3.6, 2); bats.update(t, new THREE.Vector3(0, 12, -6), 20, 4, 1); dee.root.visible = true; dee.root.position.set(deeC(t), 3.4, 2); dee.root.rotation.y = -Math.PI / 2; dee.pose({ wave: smoothK(db(27) - 0.5, db(27), t) * (1 - smoothK(brk, brk + 0.4, t)), t }); },
    fx(t) { return { outline: 0.6, outlineCol: '#ffe27a', burst: pulse(t, brk, 3) * 0.8 }; },
    post() { return { exposure: 1.12, bloom: 0.8, bloomThreshold: 0.72, vignette: 0.3 }; },
  };

  const bursts = DBS.map((t, i) => ({ t, p: new THREE.Vector3(-18 + (i % 4) * 12, 22 + (i % 3) * 5, -26), tile: [T.woolPink, T.woolTeal, T.gold, T.woolLilac][i % 4]!, n: 100, r: 10 }));
  const sets = [STAGE, HRT, VOID, CART];
  return section('chorus1', 58.78, 81.92, sets, (t, camera, env, set) => {
    dee.root.visible = dee.root.visible && (set === HRT || set === CART);
    if (set === STAGE) { lou.root.position.set(0, 1, 0.5); lou.root.rotation.y = 0; const bt = (t - db(20)) * (83 / 60) * Math.PI; lou.pose({ armsUp: Math.abs(Math.sin(bt)) * 0.9, bob: Math.abs(Math.sin(bt)) * 0.15, headYaw: Math.sin(bt * 0.5) * 0.4, t }); pip.root.position.set(2.2, 1, 1.2); pip.pose(t, { hopping: 1, mood: 1, spin: Math.sin(bt) * 0.6 }); }
    if (set === HRT) { lou.root.position.set(0, 0, 2); lou.root.rotation.y = Math.PI; lou.pose({ reach: t < rip ? 1 : 0, hands: pulse(t, rip, 1.5), headPitch: -0.7 }); pip.root.position.set(1.2, 0, 2.6); pip.root.rotation.y = Math.PI; pip.pose(t, { mood: t > rip ? -1 : 1, hopping: t > rip ? 1 : 0 }); }
    if (set === VOID) { lou.root.position.set(0, 0, 0); lou.root.rotation.y = 0; lou.pose({ slouch: 0.5, headPitch: 0.2, armsUp: t > db(25) ? 0 : 0.2 }); pip.root.position.set(1.4, 0, 0.6); pip.pose(t, { mood: 0.3 }); }
    if (set === CART) { const fall = Math.max(0, t - brk); lou.root.position.set(louC(t), 1.5 - fall * fall * 6, -1); lou.root.rotation.y = Math.PI / 2; lou.pose({ headYaw: t < db(27) ? -0.6 : 0, fall: fall > 0 ? 1 : 0, t }); pip.root.position.set(deeC(t) - 0.8, 3.5, 2); pip.root.rotation.y = -Math.PI / 2; pip.pose(t, { mood: 1, hopping: 0.6 }); }
    sun.position.copy(lou.root.position).add(new THREE.Vector3(-30, 30, -40)); sun.target.position.copy(lou.root.position);
    sun.intensity = set === VOID || set === CART ? 0.3 : 2.4;
    swarm.begin();
    l8.emit(swarm, t);
    if (set === HRT) cells.forEach((c, i) => { const h = hash2(c.x, c.y, 5); const dt = t - rip - h * 0.25; const v = new THREE.Vector3(c.x * 0.9, 12 + c.y * 0.9, -12); if (dt > 0) { v.x += (c.x < 0 ? -1 : 1) * (dt * 6 + h * 4) * (0.5 + h); v.y += dt * 4 - dt * dt * 10; v.z += (h - 0.5) * dt * 12; } else v.y += Math.abs(Math.sin((t - db(22)) * Math.PI * 83 / 60)) * 0.3; if (v.y > -3) swarm.push(v, T.woolRed, 0.88, new THREE.Euler(Math.max(0, dt) * 3 * h, Math.max(0, dt) * 4, 0), dt > 0 ? 0.3 : 0.8); });
    if (set === HRT && t > db(23)) for (let i = 0; i < 220; i++) { const h = hash2(i, 9, 3); const yy = 34 - ((t - db(23)) * (8 + h * 6) + h * 30) % 34; swarm.push([Math.cos(i * 2.4) * (3 + h * 9), yy, -12 + Math.sin(i * 2.4) * (3 + h * 9)], T.woolRed, 0.8, new THREE.Euler(t * h * 3, t * 2, i), 0.3); }
    if (set === STAGE || set === HRT) fireworks(t, bursts, (p, tile, s2) => swarm.push(p, tile, s2 * 1.4, undefined, 2.6));
    swarm.end();
    confetti.set({ t, c: new THREE.Vector3(0, 8, 0), box: [30, 18, 24], vel: [0, -2.4, 0], a: '#ff6fae', b: '#7ae0ff', size: 0.45, opacity: set === STAGE ? 0.9 : 0, glow: 1.6, px: env.H, swirl: 1.4 });
    petals.set({ t, c: camera.position, box: [40, 20, 40], vel: [1.4, -0.8, 0.3], a: set === VOID ? '#ffffff' : '#ffc0d8', b: '#ffffff', size: 0.8, opacity: set === CART ? 0 : 0.7, normal: true, px: env.H, swirl: 1.6 });
  }, scene, sky);
}
