// BREAK + VERSE 2 (81.92 → 122.40): slow-motion fall through sunset clouds with the track pieces and letter scraps (Pip clings
// to his hood) → splash → reef where the verse-2 opener rises as glowing bubble words → sunken village with fish schools → into a
// painting → night desert (Dee watches through a telescope on a dune) → pillar jump toward the moon, topples → running while the
// world swaps every half bar → the ground opens and he falls past furnished rooms (one has a polaroid of him pinned up) → lands in a
// night village plaza; lights switch on in a wave; Dee carries the last piece away.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles, Clouds } from '../../mcmv/lib/env';
import { cottage, lamp, hash2 } from '../../mcmv/lib/build';
import { type Env, lerp, pulse } from '../../mcmv/lib/core';
import { McChar, LOU, DEE } from '../lib/chars2';
import { Pip, Flock, School, townsfolk } from '../lib/life';
import { polaroid } from '../lib/fx2d';
import { LyricLine, type LLine } from '../lib/lyricline';
import { section, patch, BIOMES, smoothK, type SetDef, type Biome } from '../lib/sets';
import { db, beatsIn } from './shared';

export function buildVerse2(aspect: number, lines: LLine[]) {
  const scene = new THREE.Scene(); const sky = new Sky(1400); scene.add(sky.mesh); scene.fog = new THREE.Fog(0xffb080, 60, 240);
  const hemi = new THREE.HemisphereLight(0xd8e4ff, 0x8a7060, 1.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd29a, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  const sc = sun.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.far = 300; scene.add(sun, sun.target);
  const lou = new McChar(LOU), dee = new McChar(DEE), pip = new Pip(); scene.add(lou.root, dee.root, pip.root);
  const swarm = new BlockSwarm(8000); scene.add(swarm.mesh);
  const parts = new Particles(2500, 'round'); scene.add(parts.points);
  const petals = new Particles(1800, 'petal'); scene.add(petals.points);
  const beats = beatsIn(81.8, 122.5);

  // FALL (bar 28): clouds at sunset
  const gF = new THREE.Group(); const clouds = new Clouds(240, 260, 0); gF.add(clouds.mesh);
  const FALL: SetDef = { t0: 81.92, t1: db(29), name: 'fall', group: gF, sky: { top: '#3a3aa8', mid: '#ff8a60', horizon: '#ffc070', sun: '#ffe0a0', sunDir: new THREE.Vector3(0.5, 0.05, -1), sunSize: 0.07, stars: 0 }, fog: [0xffb070, 50, 220],
    cam(t, s) { const y = 30 - (t - 81.92) * 6; s.p.set(Math.cos(t * 1.3) * 4, y + 2.5, Math.sin(t * 1.3) * 4); s.l.set(0, y, 0); s.fov = 58; s.roll = Math.sin(t * 0.9) * 0.35; },
    update(t) { clouds.update(t, 3, new THREE.Color('#ffd0b0')); clouds.mesh.position.y = 30 - (t - 81.92) * 6 - 8; },
    fx() { return { outline: 0.4, outlineCol: '#ffe0c0', leak: 0.4 }; }, post() { return { exposure: 1.1, bloom: 0.7, bloomThreshold: 0.8, vignette: 0.32 }; } };

  // UNDERWATER (bars 29–31): reef + sunken village; bubble words
  const reef = patch('reef', -40, -40, 80, 80, 171, { base: -1, amp: 3, flat: (x, z) => (Math.abs(x) < 4 && Math.abs(z) < 4 ? -1 : null) });
  for (const [x, z] of [[14, -6], [22, 8], [10, 16]]) cottage(reef.w, x, -1, z, 6, 5, 3, { wall: B.mossStone!, roof: B.copperGreen!, door: 2, windows: [[1, 0, 'z']] });
  const gU = new THREE.Group(); gU.add(reef.w.build(), reef.plants.mesh);
  { const st = new VoxelWorld(); const S = 0.75, put = (x0: number, y0: number, z0: number, w: number, h: number, d: number, b: any) => { for (let x = 0; x < Math.round(w * S); x++) for (let y = 0; y < Math.round(h * S); y++) for (let z = 0; z < Math.round(d * S); z++) st.set(Math.round(x0 * S) + x, Math.round(y0 * S) + y, Math.round(z0 * S) + z, hash2(x, y, z) > 0.86 ? B.mossStone! : b); }; put(-4, 0, -2, 4, 4, 4, B.woolRed!); put(0, 0, -2, 4, 4, 4, B.woolRed!); put(-4, 4, -2, 4, 8, 4, B.woolNavy!); put(0, 4, -2, 4, 8, 4, B.woolNavy!); put(-4, 12, -2, 8, 12, 4, B.woolYellow!); put(-7, 13, -2, 3, 11, 4, B.woolYellow!); put(4, 13, -2, 3, 11, 4, B.woolYellow!); put(-4, 24, -4, 8, 8, 8, B.sandStone!); put(-4, 30, -4, 8, 2, 8, B.darkStone!); put(-5, 24, -4, 1, 7, 8, B.darkStone!); put(4, 24, -4, 1, 7, 8, B.darkStone!); const sm = st.build(); sm.scale.setScalar(2.2); sm.position.set(-26, -2, -30); sm.rotation.set(0.12, 0.5, -0.18); gU.add(sm); }
  const fish = new School(50); gU.add(fish.mesh); const fish2 = new School(30, ['#ffffff', '#ffd23a']); gU.add(fish2.mesh);
  const rays = new THREE.Mesh(new THREE.ConeGeometry(30, 60, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x9adfff, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); rays.position.set(0, 20, 0); gU.add(rays);
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.2, 1.0), map: (() => { const c = document.createElement('canvas'); c.width = 24; c.height = 16; const g = c.getContext('2d')!; g.fillStyle = '#1a1a4a'; g.fillRect(0, 0, 24, 16); g.fillStyle = '#e6c890'; g.fillRect(0, 10, 24, 6); g.fillStyle = '#ffffff'; g.fillRect(18, 2, 3, 3); g.fillStyle = '#4e9a3a'; g.fillRect(5, 6, 2, 5); g.fillStyle = '#17141a'; g.fillRect(22, 13, 1, 2); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; })() }));
  paint.position.set(17, 1.8, -0.9); gU.add(paint);
  const l10 = new LyricLine(lines[10]!, { camAt: (t: number, s: any) => { const a = 0.9 + (t - db(30)) * 0.2; s.p.set(Math.cos(a) * 7.8, 2.2, Math.sin(a) * 7.8); s.l.set(0, 2.2, 0); s.fov = 50; return s; }, cam: [] } as any, aspect, { style: 'bubble', dist: 6.5, up: 0.2, fill: 0.7 });
  const swimX = (t: number) => (t < db(31) ? 0 : (t - db(31)) * 3.2);
  const UNDER: SetDef = { t0: db(29), t1: db(32) + 0.5, name: 'under', group: gU, sky: BIOMES.reef.sky, fog: [0x1a6a9a, 2, 45],
    cam(t, s) {
      if (t < db(30)) { const k = smoothK(db(29), db(30), t); s.p.set(3, lerp(12, 3, k), 5); s.l.set(0, lerp(4, 1.5, k), 0); s.fov = 56; return; }
      if (t < db(31)) { const a = 0.9 + (t - db(30)) * 0.2; s.p.set(Math.cos(a) * 7.8, 2.2, Math.sin(a) * 7.8); s.l.set(0, 2.2, 0); s.fov = 50; return; }
      if (t < db(32)) { const x = swimX(t); s.p.set(x - 4, 3, 5); s.l.set(x + 3, 2, 0); s.fov = 52; return; }
      const k = smoothK(db(32), db(32) + 0.5, t); s.p.set(lerp(13, 16.9, k * k), 1.8, lerp(3, -0.6, k * k)); s.l.set(17, 1.8, -1); s.fov = lerp(50, 60, k);
    },
    update(t) { reef.plants.u.uT.value = t; fish.update(t, new THREE.Vector3(swimX(t) + 2, 3, 0), 7, db(31)); fish2.update(t * 1.2, new THREE.Vector3(swimX(t) + 6, 5, -4), 5); rays.rotation.y = t * 0.05; },
    fx() { return { outline: 0.4, outlineCol: '#9affff', tint: 0.45, tintCol: '#3ac8ff' }; },
    post(t) { return { exposure: 1.1, bloom: 0.7, bloomThreshold: 0.75, vignette: 0.36, flash: pulse(t, db(29) + 0.15, 6) * 0.4 }; } };

  // DESERT NIGHT (bars 32½–35): out of the painting, pillar jump, topple
  const des = patch('desert', -40, -40, 80, 80, 181, { base: 0, amp: 4, flat: (x, z) => (Math.abs(x) < 3 && Math.abs(z) < 3 ? 0 : null) });
  const gD = new THREE.Group(); gD.add(des.w.build(), des.plants.mesh);
  const PY = new VoxelWorld(); for (let y = 0; y < 16; y++) for (let x = -15 + y; x <= 15 - y; x++) for (let z = -15 + y; z <= 15 - y; z++) if (Math.abs(x) === 15 - y || Math.abs(z) === 15 - y || y === 15) PY.set(x, y, z, y === 15 ? B.gold! : y % 4 === 0 ? B.sandStone! : B.sand!); PY.U.uBMode.value = 1; PY.U.uBGlow.value = 1.1; PY.U.uBO.value.set(0, 0, 0); PY.U.uBS.value = 9; PY.U.uBD.value = 0.5; PY.U.uBSrc.value.set(40, 30, 60); const pyM = PY.build(new THREE.Vector3(), false); pyM.position.set(6, -1, -46); gD.add(pyM);
  const frameD = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.0, 0.2), new THREE.MeshStandardMaterial({ color: 0xc89a5c })); frameD.position.set(-3, 1.2, 0); frameD.rotation.y = Math.PI / 2; gD.add(frameD);
  const tele = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.2), new THREE.MeshStandardMaterial({ color: 0xc89a5c })); tele.rotation.z = -0.9; gD.add(tele);
  const pillarBeats = beatsIn(db(34), db(35)), topple = db(35);
  const pillarH = (t: number) => pillarBeats.filter((b) => t >= b).length;
  const DES: SetDef = { t0: db(32) + 0.5, t1: db(36), name: 'desert', group: gD, sky: { top: '#060818', mid: '#1a2050', horizon: '#3a3070', sun: '#fff4e0', sunDir: new THREE.Vector3(0.2, 0.5, -1), sunSize: 0.06, stars: 1, moon: true }, fog: [0x2a2a5a, 40, 180],
    cam(t, s) { if (t < db(34)) { const k = smoothK(db(32) + 0.5, db(34), t); s.p.set(lerp(-1, 6, k), lerp(1.8, 4, k), lerp(0, 8, k)); s.l.set(lerp(-6, 0, k), 1.6, 0); s.fov = lerp(60, 46, k); return; } if (t < topple) { const y = pillarH(t); const a = (t - db(34)) * 0.9; s.p.set(Math.cos(a) * 7, y + 1.5, Math.sin(a) * 7); s.l.set(0, y + 1.5, 0); s.fov = 50; return; } const k = smoothK(topple, db(36), t); s.p.set(lerp(5, 10, k), lerp(pillarH(t) + 1.5, 4, k), lerp(6, 10, k)); s.l.set(lerp(0, 6, k), lerp(pillarH(t), 1, k), 0); s.fov = 52; },
    update(t) { PY.U.uBT.value = (t - (db(32) + 1.0)) * 1.1; des.plants.u.uT.value = t; dee.root.visible = true; dee.root.position.set(-14, 3, -18); dee.root.rotation.y = 0.7; dee.pose({ hands: 0.8, headPitch: -0.3 }); tele.position.set(-13.5, 4.6, -17.4); },
    fx(t) { return { outline: 0.5, outlineCol: '#ffe8a0', burst: pulse(t, topple, 3) * 0.8 }; }, post() { return { exposure: 1.12, bloom: 0.8, bloomThreshold: 0.72, vignette: 0.32 }; } };

  // RUN (bars 36–37): half-bar biome swaps
  const runB: Biome[] = ['meadow', 'forest', 'mushroom', 'cherry', 'plains', 'taiga', 'cherry', 'meadow'];
  const runs = runB.map((b, i) => { const p = patch(b, -30, -30, 60, 44, 200 + i, { base: 0, amp: 2, flat: (x, z) => (Math.abs(z) <= 2 || z > 2 ? 0 : null) }); for (let x = -30; x < 30; x++) for (let z = -1; z <= 1; z++) p.w.set(x, 0, z, B.path!); p.w.U.uBMode.value = 2; p.w.U.uBAxis.value.set(1, 0, 0); p.w.U.uBO.value.set(-30, 0, 0); p.w.U.uBS.value = 30; p.w.U.uBD.value = 0.35; p.w.U.uBGlow.value = 1.0; const g = new THREE.Group(); g.add(p.w.build(new THREE.Vector3(), false), p.plants.mesh); return { g, b, p }; });
  const gR = new THREE.Group(); runs.forEach((r) => gR.add(r.g));
  const runX = (t: number) => -14 + (t - db(36)) * 4.2;
  const RUN: SetDef = { t0: db(36), t1: db(38), name: 'run', group: gR, sky: BIOMES.meadow.sky, fog: [BIOMES.meadow.fog, 80, 260],
    cam(t, s) { const x = runX(t); s.p.set(x - 2, 1.8, 6.5); s.l.set(x + 1.5, 1.8, 0); s.fov = 52; s.roll = t > db(37) ? Math.sin(t * 4) * 0.05 : 0; },
    update(t) { const k = Math.min(runs.length - 1, Math.floor((t - db(36)) / 1.446 * 2) % runs.length); runs.forEach((r, i) => { r.g.visible = i === k; r.p.plants.u.uT.value = t; r.g.position.x = Math.floor(runX(t) / 20) * 20; r.p.w.U.uBT.value = (runX(t) - r.g.position.x + 16 + 30) / 30; }); const bb = BIOMES[runs[k]!.b]; sky.set(bb.sky, t); (scene.fog as THREE.Fog).color.setHex(bb.fog); dee.root.visible = runs[k]!.b === 'cherry'; dee.root.position.set(runX(t) + 16, 0.5, -9); dee.root.rotation.y = 0.3; dee.pose({ wave: 0.6, t }); },
    fx(t) { const ph = ((t - db(36)) % 0.723) / 0.723; return { outline: 0.5, outlineCol: '#ffffff', wipe: ph < 0.16 ? ph / 0.16 : -1, wipeCol: '#fff0d8' }; }, post(t) { return { exposure: 1.1, bloom: 0.65, bloomThreshold: 0.82, vignette: 0.26, zoom: 1 + beats.reduce((a, q) => a + pulse(t, q, 10), 0) * 0.015 }; } };

  // ROOMS (bars 38–39): ground opens, fall past rooms
  const gM = new THREE.Group(); const cher = patch('cherry', -30, -30, 60, 60, 231, { base: 0, amp: 2, flat: (x, z) => (Math.abs(x) < 4 && Math.abs(z) < 4 ? 0 : null) }); for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) for (let y = -6; y <= 0; y++) cher.w.set(x, y, z, null); const cherG = new THREE.Group(); cherG.add(cher.w.build(), cher.plants.mesh); gM.add(cherG);
  const roomY = [-12, -24, -36];
  roomY.forEach((ry, i) => { const w = new VoxelWorld(); for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) for (let y = 0; y <= 6; y++) { const edge = Math.abs(x) === 5 || Math.abs(z) === 5; if (edge) w.set(x, y, z, [B.woolPink!, B.planks!, B.brick!][i]!); else if (y === 0 && (Math.abs(x) > 1 || Math.abs(z) > 1)) w.set(x, y, z, [B.woolLilac!, B.woolWhite!, B.cobble!][i]!); } if (i === 0) { w.fill(2, 1, -4, 4, 1, -2, B.woolTeal!); w.set(-4, 3, -4, B.lantern!); } if (i === 1) { w.fill(-4, 1, -4, 4, 2, -4, B.sandStone!); w.set(3, 3, -4, B.lantern!); } if (i === 2) { for (let x = -4; x <= 4; x++) for (let y = 1; y <= 4; y++) w.set(x, y, 4, y % 2 ? B.planks! : B.woolRed!); } const m = w.build(); m.position.y = ry; gM.add(m); });
  const pinned = polaroid(new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d')!; g.fillStyle = '#ffd0a0'; g.fillRect(0, 0, 24, 24); g.fillStyle = '#8a6fb5'; g.fillRect(9, 10, 6, 10); g.fillStyle = '#e9bf98'; g.fillRect(9, 4, 6, 6); return c; })())); pinned.position.set(0, -12 + 3.4, -4.8); gM.add(pinned);
  const open = db(38) + 1.2, fallY = (t: number) => (t < open ? 0 : -(Math.min(t - open, 0.6) ** 2) * 7.5 - Math.max(0, t - open - 0.6) * 9);
  const ROOMS: SetDef = { t0: db(38), t1: db(40), name: 'rooms', group: gM, sky: BIOMES.cherry.sky, fog: [0xffe0ec, 60, 220],
    cam(t, s) { if (t < open + 0.6) { s.p.set(4, 2.4, 6); s.l.set(0, 1.4, 0); s.fov = 50; return; } const y = fallY(t); const v = Math.floor((t - open) / 1.0) % 2; if (v === 0) { s.p.set(0.6, y - 4.5, 1.0); s.l.set(0, y + 1, 0); s.fov = 60; } else { s.p.set(2.8, y + 1.4, 3.2); s.l.set(0, y + 0.8, 0); s.fov = 50; } },
    update(t) { cher.plants.u.uT.value = t; const k = smoothK(open - 0.4, open + 0.3, t); cherG.visible = !(t > open + 0.3); cherG.position.y = 0; dee.root.visible = t < open; dee.root.position.set(-10, 0.5, -12); dee.root.rotation.y = 0.6; dee.pose({ wave: 0.5 + 0.5 * Math.sin(t * 6), t }); void k; },
    fx(t) { return { outline: 0.6, outlineCol: '#ff9ad0', impact: t > open - 0.01 && t < open + 0.07 ? 1 : 0, impactBg: '#ff7ac0' }; }, post() { return { exposure: 1.1, bloom: 0.7, bloomThreshold: 0.78, vignette: 0.3 }; } };

  // PLAZA (bars 40–41)
  const PW = new VoxelWorld(); for (let x = -30; x <= 30; x++) for (let z = -30; z <= 30; z++) PW.set(x, -1, z, (x * x + z * z) < 64 ? B.stone! : (x + z) % 5 === 0 ? B.mossStone! : B.cobble!);
  const ring: [number, number][] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ring.push([Math.round(Math.cos(a) * 18) - 3, Math.round(Math.sin(a) * 18) - 3]); }
  ring.forEach(([x, z], i) => { cottage(PW, x, 0, z, 6, 6, 4, { door: 3, roof: i % 2 ? B.roof! : B.woolNavy!, windows: [[1, 0, 'z'], [4, 0, 'z'], [1, 0, 'Z'], [4, 0, 'Z']] }); lamp(PW, Math.round(x * 0.7), 0, Math.round(z * 0.7), 3); });
  const gP = new THREE.Group(); gP.add(PW.build());
  const lights = ring.map(([x, z], i) => { const l = new THREE.PointLight(0xffc070, 0, 16, 1.6); l.position.set(x + 3, 3, z + 3); gP.add(l); return { l, d: Math.hypot(x, z), i }; });
  const folk = [0, 1, 2, 3, 4].map((i) => townsfolk(i)); folk.forEach((f) => gP.add(f.c.root));
  const cats = new Flock(10, 'bat', '#1a1420'); gP.add(cats.mesh);
  const PLAZA: SetDef = { t0: db(40), t1: 122.4, name: 'plaza', group: gP, sky: { top: '#060818', mid: '#1a1a48', horizon: '#3a2a6a', sun: '#f4f0ff', sunDir: new THREE.Vector3(-0.4, 0.45, -1), sunSize: 0.035, stars: 1, moon: true }, fog: [0x2a2050, 40, 160],
    cam(t, s) { if (t < db(41)) { s.p.set(4, 2.0, 7); s.l.set(0, 1.4, 0); s.fov = 50; return; } const k = smoothK(db(41), 122.4, t); s.p.set(lerp(4, 0, k), lerp(2, 18, k), lerp(7, 26, k)); s.l.set(0, lerp(1.4, 2, k), 0); s.fov = lerp(50, 56, k); },
    update(t) { lights.forEach((L) => { const on = t > db(41) + L.d * 0.04; L.l.intensity = on ? 22 : 0; }); folk.forEach((f, i) => f.update(t, new THREE.Vector3(Math.cos(i * 1.3) * 10, 0, Math.sin(i * 1.3) * 10), t > db(41) + 1.5 ? 0.6 : 0, 0)); cats.update(t, new THREE.Vector3(0, 14, 0), 16, 4, 0.8);
      dee.root.visible = true; dee.root.position.set(lerp(-6, -16, smoothK(db(40) + 1, db(41) + 1, t)), 0, -8); dee.root.rotation.y = -Math.PI / 2; dee.pose({ walk: t * 6, walkAmt: 1, hands: 0.9 }); },
    fx(t) { return { outline: 0.5, outlineCol: '#ffe27a', leak: smoothK(db(41), 122.4, t) * 0.4 }; }, post() { return { exposure: 1.12, bloom: 0.85, bloomThreshold: 0.7, vignette: 0.3 }; } };

  const sets = [FALL, UNDER, DES, RUN, ROOMS, PLAZA];
  return section('verse2', 81.92, 122.4, sets, (t, camera, env, set) => {
    dee.root.visible = dee.root.visible && (set === DES || set === RUN || set === ROOMS || set === PLAZA);
    lou.root.rotation.set(0, lou.root.rotation.y, 0);
    if (set === FALL) { const y = 30 - (t - 81.92) * 6; lou.root.position.set(0, y, 0); lou.root.rotation.set(0, t * 0.5, 0); lou.pose({ fall: 1, t }); pip.root.position.set(0.3, y + 1.9, -0.4); pip.pose(t, { mood: -0.5 }); }
    if (set === UNDER) { if (t < db(31)) { const sink = Math.max(-0.5, 6 - (t - db(29)) * 3); lou.root.position.set(0, sink, 0); lou.pose({ fall: 0.6, t, headPitch: 0.3 }); } else { const x = swimX(t); lou.root.position.set(x, 2 + Math.sin(t * 2) * 0.3, 0); lou.root.rotation.y = Math.PI / 2; lou.pose({ fall: 0.5, t, slouch: 0 }); lou.root.rotation.x = 0; } pip.root.position.copy(lou.root.position).add(new THREE.Vector3(-1.2, 0.6, 0.8)); pip.root.rotation.y = Math.PI / 2; pip.pose(t, { hopping: 0.6, mood: 1 }); }
    if (set === DES) { if (t < db(34)) { const k = smoothK(db(32) + 0.5, db(33) + 1, t); lou.root.position.set(lerp(-3, 1, k), 0.5, 0); lou.root.rotation.y = Math.PI / 2; lou.pose({ walk: t * 6, walkAmt: k < 1 ? 1 : 0 }); } else { const y = t < topple ? pillarH(t) : pillarH(t) - Math.max(0, t - topple) ** 2 * 5; lou.root.position.set(t < topple ? 0 : (t - topple) * 3, Math.max(0.5, y + 0.5), 0); lou.root.rotation.y = 0; lou.pose({ armsUp: t < topple ? 0.6 : 0, fall: t > topple ? 1 : 0, t, jump: pillarBeats.reduce((a, b) => a + pulse(t, b, 10), 0) * 0.3 }); } pip.root.position.set(lou.root.position.x - 1.2, 0.5, 1); pip.pose(t, { hopping: 1, mood: t > topple ? -1 : 1 }); }
    if (set === RUN) { lou.root.position.set(runX(t), 1, 0); lou.root.rotation.y = Math.PI / 2; lou.pose({ run: 1, walk: t * 10 }); pip.root.position.set(runX(t) + (Math.sin(t) > 0 ? 1.2 : -1.0), 1, 1); pip.root.rotation.y = Math.PI / 2; pip.pose(t, { hopping: 1, mood: 1, hop: t * 5 }); }
    if (set === ROOMS) { lou.root.position.set(0.5, fallY(t) + (t < open ? 0 : 0), 0.5); lou.root.rotation.y = t * 0.6; lou.pose({ fall: t > open ? 1 : 0, t, headPitch: t < open ? -0.2 : 0.3 }); pip.root.position.set(1.2, fallY(t - 0.2) + 0.4, 1); pip.pose(t, { mood: t > open ? -1 : 0.6 }); }
    if (set === PLAZA) { const land = smoothK(db(40), db(40) + 0.5, t); lou.root.position.set(0, lerp(10, 0, land), 0); lou.root.rotation.y = 0; lou.pose({ slouch: 1, headPitch: t > db(41) ? -0.3 : 0.2, fall: land < 1 ? 1 : 0, t }); pip.root.position.set(1.4, lerp(11, 0, land), 0.8); pip.pose(t, { mood: 1, hopping: t > db(41) ? 1 : 0 }); }
    sun.position.copy(lou.root.position).add(new THREE.Vector3(-30, 30, -40)); sun.target.position.copy(lou.root.position);
    sun.intensity = set === FALL || set === RUN || set === ROOMS ? 2.2 : 0.5; hemi.intensity = set === UNDER ? 0.9 : 1.0;
    swarm.begin();
    l10.emit(swarm, t);
    if (set === FALL) for (let i = 0; i < 40; i++) { const y = 30 - (t - 81.92) * 6 + Math.sin(i * 3) * 6; swarm.push([Math.cos(i * 2.4 + t * 0.3) * (3 + (i % 5)), y, Math.sin(i * 2.4 + t * 0.3) * (3 + (i % 5))], i % 3 ? T.rail : T.paper, i % 3 ? 0.6 : 0.2, new THREE.Euler(t + i, t * 0.7, i), 0.2); }
    if (set === ROOMS) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { const d = Math.max(0, t - open - hash2(x, z) * 0.3); swarm.push([x + 0.5, -0.5 - d * d * 6, z + 0.5], T.grassTop, 1, new THREE.Euler(d * 2, d * 3, 0), 0); }
    if (set === DES) for (let k = 0; k < pillarH(t); k++) { const tp = Math.max(0, t - topple); swarm.push([tp * (k * 0.6), k + 0.5 - tp * tp * (2 + k * 0.2), tp * k * 0.2], T.sandStone, 1, new THREE.Euler(0, 0, -tp * 0.8), 0); }
    swarm.end();
    parts.set({ t, c: camera.position, box: [40, 24, 40], vel: set === UNDER ? [0, 2.2, 0] : [0.2, 0.3, 0], a: set === UNDER ? '#bff4ff' : '#fff0c0', b: '#ffffff', size: set === UNDER ? 0.5 : 0.3, opacity: set === UNDER ? 0.8 : 0.6, glow: 1.4, px: env.H });
    petals.set({ t, c: camera.position, box: [40, 20, 40], vel: [1.6, -0.7, 0.3], a: '#ffc0d8', b: '#ffffff', size: 0.8, opacity: set === RUN || set === ROOMS ? 0.8 : 0, normal: true, px: env.H, swirl: 1.5 });
    void hash2;
  }, scene, sky);
}
