// VERSE 1a (12.51 → 35.64): cliff walk with the opening line in full while the world behind Lou swaps (plains → forest →
// taiga → cherry) on light wipes; meadow where he builds a flower arch block by block and it topples (Dee picks up a piece);
// canyon parkour after Dee's heart balloon (Pip rides the string); lava cave; out of the cave mouth a sparkle heart draws
// itself around Dee; Lou rides a cart off a broken track and Dee snaps a polaroid.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles } from '../../mcmv/lib/env';
import { island, hash2 } from '../../mcmv/lib/build';
import { type Env, lerp, pulse } from '../../mcmv/lib/core';
import { McChar, LOU, DEE } from '../lib/chars2';
import { Pip, Flock, townsfolk } from '../lib/life';
import { SparkleLine, polaroid } from '../lib/fx2d';
import { type LLine } from '../lib/lyricline';
import { GiantLine } from '../lib/giant';
import { section, patch, BIOMES, smoothK, type SetDef } from '../lib/sets';
import { db, beatsIn } from './shared';

export function buildVerse1a(aspect: number, lines: LLine[]) {
  const scene = new THREE.Scene(); const sky = new Sky(1400); scene.add(sky.mesh); scene.fog = new THREE.Fog(0xffd9a8, 60, 220);
  const hemi = new THREE.HemisphereLight(0xd8e4ff, 0xa08060, 1.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd29a, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.far = 300; scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xffc6d8, 0.9); scene.add(fill, fill.target);
  const lou = new McChar(LOU), dee = new McChar(DEE), pip = new Pip(); scene.add(lou.root, dee.root, pip.root);
  const swarm = new BlockSwarm(6000); scene.add(swarm.mesh);
  const petals = new Particles(2000, 'petal'); scene.add(petals.points);
  const motes = new Particles(1500, 'square'); scene.add(motes.points);
  const birds = new Flock(14, 'bird', '#2a2a33'); scene.add(birds.mesh);
  const flies = new Flock(18, 'butterfly', '#ffd23a'); scene.add(flies.mesh);
  const spark = new SparkleLine(360); scene.add(spark.points);
  const beats = beatsIn(12.4, 35.7);

  // ---- WALK (bars 4–5): a straight path along +x; four biome backdrops that swap; Lou walks continuously
  const walkX = (t: number) => -10 + (t - 12.51) * 1.45;
  const flat = (x: number, z: number) => (Math.abs(z) <= 2 || z > 2 ? (z > 2 ? 0 : 0) : null);
  const backs = (['plains', 'forest', 'taiga', 'cherry'] as const).map((b, i) => { const p = patch(b, -20, -30, 40, 42, 11 + i, { base: 0, amp: 3, flat }); for (let x = -20; x < 20; x++) for (let z = -2; z <= 2; z++) p.w.set(x, 0, z, z === 0 || Math.abs(z) === 1 ? B.path! : p.biome.top); p.w.U.uBMode.value = 2; p.w.U.uBAxis.value.set(1, 0, 0); p.w.U.uBO.value.set(-20, 0, 0); p.w.U.uBS.value = 70; p.w.U.uBD.value = 0.35; p.w.U.uBGlow.value = 0.6; const g = new THREE.Group(); g.add(p.w.build(new THREE.Vector3(), false), p.plants.mesh); return { g, p, b }; });
  const easel = new THREE.Group(); { const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32 }); const leg = (x: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), wood); m.position.set(x, 0.7, 0); m.rotation.z = x * 0.3; easel.add(m); }; leg(-0.3); leg(0.3); const cv = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.05), new THREE.MeshStandardMaterial({ color: 0xfdf6e8, emissive: 0x302820 })); cv.position.set(0, 1.25, 0.05); easel.add(cv); }
  const walkG = new THREE.Group(); backs.forEach((b) => walkG.add(b.g)); walkG.add(easel); easel.position.set(14, 2.5, -18); easel.rotation.y = 0.4;
  const swapT = [12.51, db(5), db(5) + 1.446, db(5) + 2.169];
  const gl0 = new GiantLine(lines[0]!, { origin: new THREE.Vector3(-2, -1, -48), px: 1, maxRow: 11, depth: 2, block: B.woolWhite!, accent: B.gold!, edge: B.woolNavy!, src: new THREE.Vector3(0, 46, -95), lead: 0.9, hold: 0.6 });
  walkG.add(gl0.group);
  const WALK: SetDef = {
    t0: 12.4, t1: db(6), name: 'walk', group: walkG, sky: BIOMES.plains.sky, fog: [BIOMES.plains.fog, 90, 320],
    cam(t, s) { const x = walkX(t); s.p.set(x - 6.5 + Math.sin(t * 0.4) * 0.6, 2.4, 7.5); s.l.set(x + 2, 2.2, 0); s.fov = 48; },
    update(t) {
      gl0.update(t);
      let k = 0; for (let i = 0; i < swapT.length; i++) if (t >= swapT[i]!) k = i;
      backs.forEach((b, i) => { b.g.visible = i === k; b.p.plants.u.uT.value = t; b.p.w.U.uBT.value = i === 0 ? 99 : t - swapT[i]! + 0.05; });
      const sk = BIOMES[backs[k]!.b]; sky.set(sk.sky, t); (scene.fog as THREE.Fog).color.setHex(sk.fog);
      dee.root.visible = k === 0; dee.root.position.set(13.4, 2.5, -18.6); dee.root.rotation.y = 0.4; dee.pose({ reach: 0.6 + Math.sin(t * 3) * 0.25, headPitch: 0.1 });
    },
    fx(t) { const w = swapT.slice(1).find((q) => t > q - 0.12 && t < q + 0.22); void w; return { outline: 0.35, outlineCol: '#ffffff', rays: 0.6 }; },
    post(t) { return { exposure: 1.1, bloom: 0.6, bloomThreshold: 0.82, vignette: 0.25, zoom: 1 + beats.reduce((a, q) => a + pulse(t, q, 10), 0) * 0.01 }; },
  };

  // ---- MEADOW (bars 6–7): arch built block by block on the beats, topples at 21.18; townsfolk; Dee on the hill picks a block
  const mp = patch('meadow', -30, -30, 60, 60, 21, { base: 0, amp: 2.5, flat: (x, z) => (Math.abs(x) < 6 && Math.abs(z) < 6 ? 0 : null) });
  const meadowG = new THREE.Group(); meadowG.add(mp.w.build(), mp.plants.mesh);
  const archCells: THREE.Vector3[] = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; archCells.push(new THREE.Vector3(Math.cos(a) * 3.2, 1 + Math.sin(a) * 3.6, -1)); }
  const archBeats = beatsIn(18.29, 21.18);
  const folk = [townsfolk(0), townsfolk(2)]; folk.forEach((f) => meadowG.add(f.c.root));
  const MEADOW: SetDef = {
    t0: db(6), t1: db(8), name: 'meadow', group: meadowG, sky: BIOMES.meadow.sky, fog: [BIOMES.meadow.fog, 60, 200],
    cam(t, s) { const a = 0.7 + (t - db(6)) * 0.12; s.p.set(Math.cos(a) * 6.5, 2.6 + (t > 21.18 ? (t - 21.18) * 0.6 : 0), Math.sin(a) * 9); s.l.set(0, 2.2, -0.5); s.fov = 50; },
    update(t) { mp.plants.u.uT.value = t; folk[0]!.update(t, new THREE.Vector3(-9, 0, -7), 0, pulse(t, 21.18, 2)); folk[1]!.update(t, new THREE.Vector3(10, 0, 5), 0, pulse(t, 21.18, 2));
      dee.root.visible = true; dee.root.position.set(lerp(-14, -16, smoothK(22, 24, t)), 1.5, -20); dee.root.rotation.y = 0.6; dee.pose({ headPitch: -0.2, reach: smoothK(21.6, 22.2, t) * (1 - smoothK(23, 23.6, t)), walk: t * 6, walkAmt: t > 22.3 ? 1 : 0 }); },
    fx(t) { return { outline: 0.35, outlineCol: '#ffffff', burst: pulse(t, 21.18, 3) * 0.9 }; },
    post(t) { return { exposure: 1.1, bloom: 0.6, bloomThreshold: 0.82, vignette: 0.25, shake: [Math.sin(t * 80) * pulse(t, 21.18, 4) * 10, Math.cos(t * 60) * pulse(t, 21.18, 4) * 8], zoom: 1 + pulse(t, 21.18, 5) * 0.06 }; },
  };

  // ---- CANYON (bar 8) + LAVA CAVE (bar 9)
  const CW = new VoxelWorld();
  for (let x = -50; x <= 50; x++) for (let z = -30; z <= 30; z++) { if (Math.abs(z) < 9) { CW.set(x, -24, z, B.water!); continue; } const h = Math.round(8 + hash2(x, z, 4) * 2 + (Math.abs(z) - 9) * 0.3); for (let y = -24; y <= h; y++) CW.set(x, y, z, y === h ? B.grass! : (y % 5 === 0 ? B.sandStone! : B.stone!)); }
  const hops: THREE.Vector3[] = []; for (let i = 0; i < 9; i++) { const p = new THREE.Vector3(-14 + i * 4.2, 4 + Math.sin(i * 1.1) * 1.6, Math.sin(i * 0.9) * 2.5); hops.push(p); }
  const canyonG = new THREE.Group(); canyonG.add(CW.build());
  const hopAt = (t: number, o = new THREE.Vector3()) => { const u = Math.max(0, (t - db(8)) / 0.723); const i = Math.min(hops.length - 2, Math.floor(u)), f = Math.min(1, u - i); o.copy(hops[i]!).lerp(hops[i + 1]!, f); o.y += Math.sin(f * Math.PI) * 1.8; return o; };
  const CANYON: SetDef = {
    t0: db(8), t1: db(9), name: 'canyon', group: canyonG, sky: BIOMES.plains.sky, fog: [0xffd0a0, 80, 260],
    cam(t, s) { const p = hopAt(t); s.p.set(p.x - 5, p.y + 2.2, p.z + 7); s.l.set(p.x + 2, p.y + 1, p.z); s.fov = 52; },
    fx() { return { outline: 0.4, outlineCol: '#ffffff' }; },
    post() { return { exposure: 1.1, bloom: 0.6, bloomThreshold: 0.82, vignette: 0.25 }; },
  };
  const LW = new VoxelWorld();
  for (let x = -30; x <= 30; x++) for (let z = -14; z <= 14; z++) for (let y = -4; y <= 14; y++) { const wall = Math.abs(z) > 10 + Math.sin(x * 0.3) * 1.5 || y > 11 + Math.sin(x * 0.2 + z) || y < -2; if (!wall) continue; const ore = hash2(x * 3, y, z) > 0.97; LW.set(x, y, z, ore ? (hash2(x, y, z) > 0.5 ? B.gold! : B.crystal!) : B.darkStone!); }
  for (let x = -30; x <= 30; x++) for (let z = -6; z <= 6; z++) if ((x + 30) % 9 < 4) LW.set(x, -2, z, B.glow!);
  for (const x of [-20, -4, 12]) for (let y = -2; y <= 11; y++) LW.set(x, y, -9, B.glow!);
  const caveG = new THREE.Group(); caveG.add(LW.build()); const lavaL = new THREE.PointLight(0xff7030, 60, 40, 1.4); lavaL.position.set(0, 2, 0); caveG.add(lavaL);
  const bats = new Flock(16, 'bat', '#1a1420'); caveG.add(bats.mesh);
  const caveX = (t: number) => -22 + (t - db(9)) * 9.5;
  const CAVE: SetDef = {
    t0: db(9), t1: db(10), name: 'cave', group: caveG, sky: { top: '#000000', mid: '#000000', horizon: '#200800', sun: '#ffffff', sunDir: new THREE.Vector3(0.2, 0.5, -1), sunSize: 0, stars: 0 }, fog: [0x401008, 20, 70],
    cam(t, s) { const x = caveX(t); s.p.set(x - 4, 1.6, 4.5); s.l.set(x + 3, 1.2, 0); s.fov = 56; },
    update(t) { bats.update(t, new THREE.Vector3(caveX(t), 8, 0), 10, 3, 1.4); lavaL.position.x = caveX(t) + 4; },
    fx(t) { return { outline: 0.6, outlineCol: '#ffb070', tint: beats.reduce((a, q) => a + pulse(t, q, 12), 0) * 0.15, tintCol: '#ff7030' }; },
    post() { return { exposure: 0.85, bloom: 0.7, bloomThreshold: 0.75, vignette: 0.38 }; },
  };

  // ---- CAVE EXIT + SPARKLE HEART (bar 10) and SKY CART (bar 11)
  const IW = new VoxelWorld(); island(IW, 0, 0, 0, 9, 301); island(IW, 14, 4, -12, 6, 302); island(IW, -24, -8, -36, 5, 303); island(IW, 40, -4, 10, 7, 304);
  for (let x = -12; x <= 2; x++) IW.set(x, 6, 4, B.rail!); // broken track
  const exitG = new THREE.Group(); exitG.add(IW.build());
  const photo = polaroid(new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!; g.fillStyle = '#9fd0ff'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#6a4fa0'; g.fillRect(12, 10, 6, 12); g.fillStyle = '#e9bf98'; g.fillRect(12, 4, 6, 6); return c; })())); exitG.add(photo);
  const cartM = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 2), new THREE.MeshStandardMaterial({ color: 0x8a5a32 })); exitG.add(cartM);
  const cartAt = (t: number, o = new THREE.Vector3()) => { const u = t - db(11); return o.set(-12 + u * 6, 6.4 + u * 3 - u * u * 1.2, 4); };
  const EXIT: SetDef = {
    t0: db(10), t1: 35.64, name: 'exit', group: exitG, sky: { ...BIOMES.forest.sky }, fog: [0xcfe6ff, 80, 300],
    cam(t, s) {
      if (t < db(11)) { const k = smoothK(db(10), db(11), t); s.p.set(lerp(-26, 4, k), lerp(5, 13, k), lerp(34, 8, k)); s.l.set(14, 7, -12); s.fov = lerp(60, 42, k); s.roll = (1 - k) * 0.5; return; }
      const c = cartAt(t); const a = (t - db(11)) * 1.6; s.p.set(c.x + Math.cos(a) * 5, c.y + 1.5, c.z + Math.sin(a) * 5); s.l.copy(c); s.fov = 52;
    },
    update(t) {
      dee.root.visible = true; dee.root.position.set(14, 6, -12); dee.root.rotation.y = -0.6;
      const snap = t > 33.6; dee.pose({ hands: snap ? 1 : 0, headPitch: snap ? -0.25 : 0 });
      photo.position.set(13.6, 7.6, -11.4); photo.rotation.set(0, -0.6, 0); photo.visible = t > 34.0; photo.scale.setScalar(smoothK(34.0, 34.3, t) * 1.5);
      cartM.visible = t > db(11) - 0.4; cartM.position.copy(cartAt(Math.max(t, db(11))));
      cartM.rotation.x = Math.max(0, t - db(11)) * 1.2;
      spark.set(t, 'heart', new THREE.Vector3(14, 8, -12), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.3, 0)), 4.0, smoothK(db(10) + 0.3, db(10) + 2.2, t), 1 - smoothK(db(11) + 0.5, db(11) + 1.2, t));
    },
    fx(t) { return { outline: 0.45, outlineCol: '#ffffff', burst: t > db(11) ? 0.55 : 0, impact: t > 33.95 && t < 34.05 ? 1 : 0, impactBg: '#ffffff' }; },
    post(t) { return { exposure: 1.1, bloom: 0.7, bloomThreshold: 0.8, vignette: 0.25, flash: pulse(t, 34.0, 10) * 0.8 }; },
  };

  const sets = [WALK, MEADOW, CANYON, CAVE, EXIT];
  return section('verse1a', 12.8, 35.64, sets, (t, camera, env, set) => {
    // Lou + Pip per set
    lou.root.visible = true; pip.root.visible = set !== EXIT || t < db(11);
    if (set === WALK) { lou.root.position.set(walkX(t), 1, 0); lou.root.rotation.y = Math.PI / 2; lou.pose({ walk: t * 6.4, walkAmt: 1, slouch: 0.8 }); pip.follow((q) => new THREE.Vector3(walkX(q), 1, 0), t, 0.5, 1.0); pip.pose(t, { hopping: 1, mood: 0.8 }); }
    if (set === MEADOW) {
      lou.root.position.set(1.0, 0, 2.2); lou.root.rotation.y = Math.PI; const placing = archBeats.some((b) => t > b - 0.1 && t < b + 0.15);
      lou.pose({ reach: placing ? 1 : 0.3, headPitch: -0.3, hands: pulse(t, 21.18, 2) }); pip.root.position.set(-1.2, 0, 2.6); pip.root.rotation.y = Math.PI; pip.pose(t, { hopping: t > 21.18 ? 1 : 0.3, mood: t > 21.18 ? -1 : 0.8 });
    }
    if (set === CANYON) { const p = hopAt(t); lou.root.position.copy(p); lou.root.rotation.y = Math.PI / 2; lou.pose({ run: 1, walk: t * 9, armsUp: 0.3 }); pip.root.position.copy(hopAt(t - 0.35)).add(new THREE.Vector3(0, 0.1, 0.8)); pip.pose(t, { hopping: 1, mood: 1 }); }
    if (set === CAVE) { lou.root.position.set(caveX(t), -1 + Math.abs(Math.sin(t * 5)) * 0.8, 0); lou.root.rotation.y = Math.PI / 2; lou.pose({ run: 1, walk: t * 10 }); pip.root.position.set(caveX(t) - 1.2, -1 + Math.abs(Math.sin(t * 5 + 1)) * 0.6, 0.8); pip.root.rotation.y = Math.PI / 2; pip.pose(t, { hopping: 1, mood: 0.6 }); }
    if (set === EXIT) { if (t < db(11)) { lou.root.position.set(-6, 6.0, 4); lou.root.rotation.y = -0.6; lou.pose({ headPitch: -0.2 }); pip.root.position.set(-5, 6, 4.8); pip.pose(t, { hopping: 0.4, mood: 1 }); } else { const c = cartAt(t); lou.root.position.copy(c).add(new THREE.Vector3(0, -0.3, 0)); lou.root.rotation.y = Math.PI / 2; lou.pose({ armsUp: 1, t, fall: 0.4 }); } }
    if (set !== WALK && set !== MEADOW && set !== EXIT) dee.root.visible = false;
    sun.position.copy(lou.root.position).add(new THREE.Vector3(-30, 40, -40)); sun.target.position.copy(lou.root.position);
    fill.position.copy(camera.position).add(new THREE.Vector3(5, 8, 8)); fill.target.position.copy(lou.root.position);
    sun.intensity = set === CAVE ? 0.15 : 2.6; hemi.intensity = set === CAVE ? 0.35 : 1.0;
    swarm.begin();
    if (set === MEADOW) archCells.forEach((c, i) => {
      const placed = archBeats[Math.min(archBeats.length - 1, Math.floor(i * archBeats.length / archCells.length))]!;
      if (t < placed - 0.05) return; const k = Math.min(1, (t - placed + 0.05) / 0.2);
      const v = c.clone().lerp(lou.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 1 - k);
      const fall = Math.max(0, t - 21.18 - i * 0.03); if (fall > 0) { v.x += (i - 6) * fall * 1.2; v.y += fall * 3 - fall * fall * 9; v.z += Math.sin(i * 3) * fall * 2; }
      if (v.y > -2) swarm.push(v, i % 3 === 0 ? T.woolPink : i % 3 === 1 ? T.woolWhite : T.woolYellow, 0.95, new THREE.Euler(fall * 3, fall * 2, 0), 0);
    });
    if (set === MEADOW && t > 21.0) for (let i = 0; i < 28; i++) { const a = -0.4 + i * 0.11, r = 4.5 + i * 0.85; const bx = Math.cos(a) * r, bz = Math.sin(a) * r - 1; const k = Math.min(1, Math.max(0, (t - 21.18 - i * 0.07) / 0.22)); const ang = k * k * 1.45; const dx = Math.cos(a), dz = Math.sin(a); for (let j = 0; j < 2; j++) { const h = 0.5 + j; swarm.push([bx + dx * Math.sin(ang) * h, Math.cos(ang) * h, bz + dz * Math.sin(ang) * h], j ? T.woolPink : T.woolWhite, 0.98, new THREE.Euler(dz * ang, 0, -dx * ang), 0.3); } }
    if (set === CANYON) hops.forEach((hp, i) => { const ta = db(8) + (i - 1) * 0.723 - 0.35, tl = db(8) + (i + 1) * 0.723 + 0.2; const k = Math.min(1, Math.max(0, (t - ta) / 0.35)); if (k <= 0) return; const f = Math.max(0, t - tl); for (let dx = -1; dx <= 0; dx++) for (let dz = -1; dz <= 0; dz++) { const e = 1 - Math.pow(1 - k, 3); swarm.push([hp.x + dx + 0.5, hp.y - 0.5 - (1 - e) * 7 - f * f * 9, hp.z + dz + 0.5], i % 2 ? T.woolTeal : T.mossStone, 1, new THREE.Euler((1 - e) * 5 + f * 3, (1 - e) * 4, 0), (1 - e) * 2); } });
    if (set === CANYON) { const b = hopAt(t + 0.9); swarm.push([b.x + 1, b.y + 3.2 + Math.sin(t * 3) * 0.3, b.z], T.woolRed, 0.7, new THREE.Euler(0, t, 0.3), 0.6); swarm.push([b.x + 1, b.y + 2.4, b.z], T.woolWhite, 0.08, undefined, 0); }
    swarm.end();
    const outside = set !== CAVE;
    petals.set({ t, c: camera.position, box: [50, 24, 50], vel: [1.6, -0.6, 0.4], a: set === WALK && t > swapT[3]! ? '#ffb6d0' : '#f7d6e0', b: '#ffffff', size: 0.9, opacity: outside ? 0.85 : 0, normal: true, px: env.H, swirl: 1.5 });
    motes.set({ t, c: camera.position, box: [40, 20, 40], vel: [0.3, set === CAVE ? 1.6 : 0.2, 0], a: set === CAVE ? '#ff9a40' : '#fff2c0', b: '#ffffff', size: 0.35, opacity: 0.8, glow: 1.6, px: env.H });
    birds.update(t, lou.root.position.clone().add(new THREE.Vector3(0, 12, -14)), 18, 5, 0.8); birds.mesh.visible = outside;
    flies.update(t, lou.root.position.clone().add(new THREE.Vector3(2, 2, -2)), 5, 2, 1.2); flies.mesh.visible = set === WALK || set === MEADOW;
    void aspect;
  }, scene, sky);
}
