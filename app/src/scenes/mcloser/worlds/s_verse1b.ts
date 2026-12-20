// VERSE 1b (35.64 → 58.78): Lou tumbles through a swarm of picture frames (each a past failure; one shows Dee watching) into
// a candle-lit library where books spiral off the shelves; he writes a letter, paper planes fold and fly; the world drains grey
// and floods back when he rips the letter (pieces blow out of the window); one continuous ladder climb while the biome swaps
// every half beat (Dee climbs a parallel ladder in one slice, Pip rides his head); on a sunset rooftop he places the last block
// of a giant heart, a doodle crown appears… and the heart crumbles in slow motion while Dee catches one block.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles } from '../../mcmv/lib/env';
import { hash2 } from '../../mcmv/lib/build';
import { type Env, lerp, pulse } from '../../mcmv/lib/core';
import { McChar, LOU, DEE } from '../lib/chars2';
import { Pip, Flock, townsfolk } from '../lib/life';
import { SparkleLine } from '../lib/fx2d';
import { section, patch, BIOMES, smoothK, makeNest, type SetDef, type Biome } from '../lib/sets';
import { db, beatsIn } from './shared';

const HEART = ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'];
function framePainting(i: number) {
  const c = document.createElement('canvas'); c.width = 24; c.height = 18; const g = c.getContext('2d')!;
  const skies = ['#9fd0ff', '#ffc090', '#2a1a40', '#bfe8ff', '#ffd0e0', '#1a1a2a'];
  g.fillStyle = skies[i % 6]!; g.fillRect(0, 0, 24, 18); g.fillStyle = i % 3 === 2 ? '#3a2a20' : '#5da83a'; g.fillRect(0, 13, 24, 5);
  if (i % 4 === 0) { g.fillStyle = '#ff7ac0'; for (let k = 0; k < 7; k++) g.fillRect(6 + Math.round(Math.cos((k / 6) * Math.PI) * 6) + 6, 12 - Math.round(Math.sin((k / 6) * Math.PI) * 7), 2, 2); }
  if (i % 4 === 1) { g.fillStyle = '#ff6a20'; g.fillRect(0, 14, 24, 4); g.fillStyle = '#ffd040'; g.fillRect(4, 15, 6, 2); }
  if (i % 4 === 2) { g.fillStyle = '#8a5a32'; g.fillRect(8, 9, 8, 4); }
  if (i % 4 === 3) { g.fillStyle = '#f6c932'; g.fillRect(15, 7, 3, 6); g.fillStyle = '#17141a'; g.fillRect(15, 4, 3, 3); }
  g.fillStyle = '#8a6fb5'; g.fillRect(10 + (i % 3) * 2, 8, 3, 5); g.fillStyle = '#e9bf98'; g.fillRect(10 + (i % 3) * 2, 5, 3, 3);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildVerse1b(aspect: number) {
  const scene = new THREE.Scene(); const sky = new Sky(1400); scene.add(sky.mesh); scene.fog = new THREE.Fog(0x2a1840, 40, 200);
  const hemi = new THREE.HemisphereLight(0xd8e4ff, 0xa08060, 1.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd29a, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  const sc = sun.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.far = 300; scene.add(sun, sun.target);
  const lou = new McChar(LOU), dee = new McChar(DEE), pip = new Pip(); scene.add(lou.root, dee.root, pip.root);
  const swarm = new BlockSwarm(7000); scene.add(swarm.mesh);
  const motes = new Particles(1800, 'square'); scene.add(motes.points);
  const petals = new Particles(1500, 'petal'); scene.add(petals.points);
  const spark = new SparkleLine(220, '#ffe680'); scene.add(spark.points);
  const beats = beatsIn(35.5, 58.9);
  const nest = makeNest();
  const liveMats = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.25, 1.25) }));

  // ---- FRAMES swarm (bar 12): Lou tumbles forward through 60 floating frames
  const gF = new THREE.Group();
  const frames = Array.from({ length: 60 }, (_, i) => { const fr = new THREE.Group(); const wood = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.0, 0.12), new THREE.MeshStandardMaterial({ color: [0xc89a5c, 0xf2c43c, 0xffffff, 0x8a5a32][i % 4]! })); const pic = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.7), i % 5 === 1 ? liveMats[(i / 5 | 0) % 3]! : new THREE.MeshBasicMaterial({ map: framePainting(i), color: new THREE.Color(1.3, 1.3, 1.3) })); pic.position.z = 0.07; fr.add(wood, pic); gF.add(fr); return { fr, x: (hash2(i, 1) - 0.5) * 14, y: (hash2(i, 2) - 0.5) * 9, z: -i * 2.2, ph: hash2(i, 3) * 6 }; });
  const FR: SetDef = {
    t0: 35.2, t1: db(13), name: 'frames', group: gF, sky: { top: '#140a30', mid: '#3a1a6a', horizon: '#8a4ab0', sun: '#ffffff', sunDir: new THREE.Vector3(0.2, 0.5, -1), sunSize: 0, stars: 1 }, fog: [0x3a1a6a, 20, 110],
    cam(t, s) { const z = -(t - 35.2) * 34; s.p.set(Math.sin(t * 0.7) * 1.2, 0.6, z + 6); s.l.set(0, 0, z - 10); s.fov = 58; s.roll = Math.sin(t * 0.9) * 0.15; },
    update(t) { liveMats[0]!.map = nest.peek(LIB, db(13) + 0.6 + (t - 35.2) * 0.5, 0.35); liveMats[1]!.map = nest.peek(CL, db(16) + 0.4 + (t - 35.2) * 0.5, 0.35); liveMats[2]!.map = nest.peek(RF, db(18) + 0.8 + (t - 35.2) * 0.5, 0.35); liveMats.forEach((m) => (m.needsUpdate = true)); frames.forEach((f) => { f.fr.position.set(f.x + Math.sin(t * 0.6 + f.ph) * 0.6, f.y + Math.cos(t * 0.5 + f.ph) * 0.4, f.z); f.fr.rotation.set(Math.sin(t + f.ph) * 0.2, Math.sin(t * 0.7 + f.ph) * 0.5, Math.sin(t * 0.4 + f.ph) * 0.3); }); },
    fx() { return { outline: 0.5, outlineCol: '#ffe0a0', leak: 0.35 }; },
    post(t) { return { exposure: 1.1, bloom: 0.8, bloomThreshold: 0.75, vignette: 0.3, flash: pulse(t, db(13) - 0.02, 14) * 0.7 }; },
  };

  // ---- LIBRARY (bar 13) + DESK (bar 14) + GREY→COLOUR (bar 15)
  const LB = new VoxelWorld();
  for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) { LB.set(x, -1, z, (x + z) & 1 ? B.planks! : B.woolRed!); for (let y = 0; y <= 8; y++) if (Math.abs(x) === 8 || Math.abs(z) === 8) LB.set(x, y, z, y % 2 === 0 ? B.planks! : [B.woolRed!, B.woolTeal!, B.woolYellow!, B.woolLilac!, B.woolNavy!][(x * 3 + z * 5 + y * 7 + 40) % 5]!); }
  for (let y = 2; y <= 4; y++) for (let x = -1; x <= 1; x++) LB.set(x, y, 8, B.glass!); // window
  LB.fill(-3, 0, -2, 3, 0, 0, B.planks!); LB.fill(-3, 1, -2, 3, 1, -2, B.log!); // desk
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) LB.set(x, 1, z, B.lantern!);
  LB.fill(4, 0, 3, 6, 1, 5, B.woolYellow!); // book pile
  const gL = new THREE.Group(); gL.add(LB.build()); const cand = new THREE.PointLight(0xffb060, 30, 22, 1.5); cand.position.set(0, 3, -1); gL.add(cand);
  const books = Array.from({ length: 70 }, (_, i) => ({ a: hash2(i, 1) * 6.28, r: 2 + hash2(i, 2) * 5, h: hash2(i, 3) * 6, tile: [T.woolRed, T.woolTeal, T.woolYellow, T.woolLilac, T.woolNavy][i % 5]! }));
  const planes = Array.from({ length: 14 }, (_, i) => ({ ph: i * 0.45, r: 1.5 + i * 0.25 }));
  const LIB: SetDef = {
    t0: db(13), t1: db(16), name: 'library', group: gL, sky: { top: '#140a20', mid: '#2a1430', horizon: '#3a2030', sun: '#ffffff', sunDir: new THREE.Vector3(0.2, 0.5, -1), sunSize: 0, stars: 0 }, fog: [0x2a1830, 30, 90],
    cam(t, s) {
      if (t < db(14)) { const a = 0.4 + (t - db(13)) * 0.35; s.p.set(Math.cos(a) * 6.5, 3.2, Math.sin(a) * 6.5); s.l.set(2, 1.5, 2); s.fov = 54; return; }
      if (t < db(15)) { const k = smoothK(db(14), db(15), t); s.p.set(lerp(-4, -1.6, k), lerp(3.4, 2.6, k), lerp(3.5, 1.6, k)); s.l.set(0, 1.4, -1); s.fov = 46; return; }
      const k = smoothK(db(15), db(16), t); s.p.set(lerp(-5, 5, k), 3, 5.5); s.l.set(0, 2, 0); s.fov = 52;
    },
    update(t) { cand.intensity = 30 + Math.sin(t * 13) * 3; },
    fx(t) { const rip = db(15) + 1.4; const g = t > db(15) - 0.05 ? (t < rip ? 1 : 1) : 0; return { outline: 0.4, outlineCol: '#ffd0a0', grey: g, greyFront: t < rip ? -0.2 : smoothK(rip, rip + 0.7, t) * 1.3, leak: 0.25 }; },
    post(t) { return { exposure: 1.1, bloom: 0.75, bloomThreshold: 0.72, vignette: 0.34, flash: pulse(t, db(15) + 1.4, 8) * 0.5 }; },
  };

  // ---- LADDER CLIMB (bars 16–17): biome slices swap every half beat around one ladder
  const climbB: Biome[] = ['desert', 'mushroom', 'redcave', 'purple', 'taiga', 'cherry', 'desert', 'mushroom', 'purple', 'redcave', 'cherry', 'forest'];
  const slices = climbB.map((b, i) => { const p = patch(b, -24, -24, 48, 30, 40 + i, { base: -2 + i * 0, amp: 3 }); const g = new THREE.Group(); g.add(p.w.build(), p.plants.mesh); return { g, b }; });
  const gC = new THREE.Group(); slices.forEach((s) => gC.add(s.g));
  const ladder = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: 0x9a6a3c }); for (const x of [-0.45, 0.45]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 60, 0.1), m); r.position.set(x, 30, 0); ladder.add(r); } for (let y = 0; y < 60; y += 0.5) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.08), m); r.position.set(0, y, 0); ladder.add(r); } }
  gC.add(ladder); const ladder2 = ladder.clone(); ladder2.position.set(-14, 0, -12); gC.add(ladder2);
  const climbY = (t: number) => 1 + (t - db(16)) * 2.1;
  const half = 0.723 / 2;
  const CL: SetDef = {
    t0: db(16), t1: db(18), name: 'climb', group: gC, sky: BIOMES.desert.sky, fog: [0xffe0a8, 60, 200],
    cam(t, s) { const y = climbY(t); s.p.set(3.4, y + 0.6, 4.2); s.l.set(0, y + 0.6, 0); s.fov = 50; s.roll = t > db(17) ? Math.sin(t * 3) * 0.05 : 0; },
    update(t) { const k = Math.min(slices.length - 1, Math.floor((t - db(16)) / half)); slices.forEach((s, i) => { s.g.visible = i === k; s.g.position.y = climbY(t) - 3.5; }); const bb = BIOMES[slices[k]!.b]; sky.set(bb.sky, t); (scene.fog as THREE.Fog).color.setHex(bb.fog); dee.root.visible = slices[k]!.b === 'cherry'; dee.root.position.set(-14, climbY(t) - 2.5, -11.6); dee.root.rotation.y = Math.PI; dee.pose({ reach: 0.5 + Math.sin(t * 9) * 0.5, t }); },
    fx(t) { const ph = ((t - db(16)) % half) / half; return { outline: 0.5, outlineCol: '#ffffff', wipe: ph < 0.16 ? ph / 0.16 : -1, wipeCol: '#ffe8ff' }; },
    post(t) { return { exposure: 1.1, bloom: 0.7, bloomThreshold: 0.8, vignette: 0.28, zoom: 1 + beats.reduce((a, q) => a + pulse(t, q, 10), 0) * 0.015 }; },
  };

  // ---- ROOFTOP HEART (bars 18–19)
  const RW = new VoxelWorld(); for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) for (let y = -12; y < 0; y++) if (Math.abs(x) === 7 || Math.abs(z) === 7) RW.set(x, y, z, y % 3 === 0 && (x + z) % 3 === 0 ? B.lantern! : B.brick!);
  for (let x = -7; x <= 7; x++) for (const z of [-7, 7]) RW.set(x, 1, z, B.brick!); for (let z = -7; z <= 7; z++) for (const x of [-7, 7]) RW.set(x, 1, z, B.brick!);
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) RW.set(x, 0, z, B.cobble!);
  for (let x = 15; x <= 27; x++) for (let z = -9; z <= 3; z++) { RW.set(x, 0, z, B.stone!); for (let y = -12; y < 0; y++) if (x === 15 || x === 27 || z === -9 || z === 3) RW.set(x, y, z, B.sandStone!); }
  const gR = new THREE.Group(); gR.add(RW.build());
  const city = patch('plains', -60, -60, 120, 40, 77, { base: -11, amp: 2 }); gR.add(city.w.build(), city.plants.mesh);
  const hcells: { x: number; y: number }[] = []; HEART.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') hcells.push({ x: c - 4, y: 7 - r }); }));
  const folkR = townsfolk(1); gR.add(folkR.c.root);
  const birdsR = new Flock(16, 'bird', '#2a2030'); gR.add(birdsR.mesh);
  const crumbleT = db(19), lastBlock = db(18) + 1.0;
  const RF: SetDef = {
    t0: db(18), t1: 58.78, name: 'roof', group: gR, sky: { top: '#3a3aa8', mid: '#ff8a60', horizon: '#ffc070', sun: '#ffe0a0', sunDir: new THREE.Vector3(0.6, 0.08, -1), sunSize: 0.07, stars: 0 }, fog: [0xffb070, 60, 240],
    cam(t, s) { if (t < crumbleT) { const a = -0.9 + (t - db(18)) * 0.5; s.p.set(Math.cos(a) * 10, 4.5, Math.sin(a) * 10 + 2); s.l.set(0, 4, -2); s.fov = 50; return; } const a = -0.2 + (t - crumbleT) * 0.4; s.p.set(Math.cos(a) * 12, lerp(4.5, 2.5, smoothK(crumbleT, 58.7, t)), Math.sin(a) * 12 + 2); s.l.set(0, lerp(4, 2, smoothK(crumbleT, 58.7, t)), -2); s.fov = 48; },
    update(t) { folkR.update(t, new THREE.Vector3(20, 1, -2), 0, pulse(t, crumbleT, 1.5)); birdsR.update(t, new THREE.Vector3(0, 16, -20), 22, 6, 0.7); city.plants.u.uT.value = t;
      dee.root.visible = true; dee.root.position.set(21, 1, -4); dee.root.rotation.y = -Math.PI / 2; dee.pose({ hands: smoothK(crumbleT + 0.8, crumbleT + 1.3, t), headPitch: -0.3 });
      spark.set(t, 'crown', new THREE.Vector3(lou.root.position.x, 3.0, lou.root.position.z), new THREE.Quaternion(), 0.55, smoothK(lastBlock, lastBlock + 0.5, t), 1 - smoothK(crumbleT - 0.2, crumbleT + 0.2, t)); },
    fx(t) { return { outline: 0.4, outlineCol: '#ffffff', burst: pulse(t, crumbleT, 2.5) * 0.9, impact: t > crumbleT - 0.01 && t < crumbleT + 0.07 ? 1 : 0, impactBg: '#ff7a5a' }; },
    post(t) { return { exposure: 1.1, bloom: 0.7, bloomThreshold: 0.8, vignette: 0.28, shake: [Math.sin(t * 70) * pulse(t, crumbleT, 3) * 8, 0] }; },
  };

  const sets = [FR, LIB, CL, RF];
  return section('verse1b', 35.64, 58.78, sets, (t, camera, env, set) => {
    pip.root.visible = true; dee.root.visible = dee.root.visible && (set === CL || set === RF);
    if (set === FR) { const z = -(t - 35.2) * 34 - 4; lou.root.position.set(Math.sin(t * 1.3) * 0.5, -0.8, z); lou.root.rotation.set(t * 1.5, 0, t * 0.7); lou.pose({ fall: 1, t }); pip.root.position.set(1.2, -0.4, z - 0.6); pip.root.rotation.set(t * 2, t, 0); pip.pose(t, { mood: 0.2 }); }
    else { lou.root.rotation.set(0, lou.root.rotation.y, 0); pip.root.rotation.set(0, pip.root.rotation.y, 0); }
    if (set === LIB) {
      if (t < db(14)) { const land = smoothK(db(13), db(13) + 0.6, t); lou.root.position.set(5, lerp(6, 1.9, land), 4); lou.root.rotation.y = -2.2; lou.pose({ fall: 1 - land, t, slouch: land }); pip.root.position.set(lerp(3, -3, smoothK(db(13), db(14), t)), 0, lerp(2, -3, smoothK(db(13), db(14), t))); pip.pose(t, { hopping: 1, mood: 1 }); }
      else { lou.root.position.set(0, 0, 0.6); lou.root.rotation.y = Math.PI; const rip = db(15) + 1.4; lou.pose({ hands: 0.8, headPitch: -0.35, armsUp: pulse(t, rip, 4) * 0.8 }); pip.root.position.set(1.5, 1.0, -1.2); pip.root.rotation.y = Math.PI; pip.pose(t, { hopping: 0.3, mood: t > rip ? -1 : 0.5 }); }
    }
    if (set === CL) { const y = climbY(t); lou.root.position.set(0, y - 1.8, 0.35); lou.root.rotation.y = Math.PI; const c = Math.sin(t * 9); lou.pose({}); lou.armL.rotation.x = -2.6 + c * 0.4; lou.armR.rotation.x = -2.6 - c * 0.4; lou.legL.rotation.x = -0.5 - c * 0.4; lou.legR.rotation.x = -0.5 + c * 0.4; pip.root.position.set(0, y + 0.25, 0.35); pip.root.rotation.y = Math.PI; pip.pose(t, { mood: 1 }); }
    if (set === RF) { lou.root.position.set(-2.4, 1, 1.5); lou.root.rotation.y = 0.4; lou.pose({ reach: t < lastBlock + 0.3 ? 1 : 0, armsUp: t > lastBlock + 0.3 && t < crumbleT ? 0.8 : 0, hands: pulse(t, crumbleT, 1.2), headPitch: -0.25 }); pip.root.position.set(-3.6, 1, 2.2); pip.pose(t, { hopping: t > crumbleT ? 0 : 1, mood: t > crumbleT ? -1 : 1 }); }
    sun.position.copy(lou.root.position).add(new THREE.Vector3(30, 30, -40)); sun.target.position.copy(lou.root.position);
    sun.intensity = set === RF || set === CL ? 2.4 : 0.3; hemi.intensity = set === FR ? 0.8 : 1.0;
    swarm.begin();
    if (set === LIB && t < db(14) + 0.5) books.forEach((b) => { const k = smoothK(db(13) - 0.2, db(13) + 1.5, t); const a = b.a + t * 1.4; swarm.push([Math.cos(a) * b.r * (0.5 + k), 1 + b.h * k, Math.sin(a) * b.r * (0.5 + k)], b.tile, 0.45, new THREE.Euler(t * 2 + b.a, t + b.h, 0), 0.2); });
    if (set === LIB && t > db(14)) planes.forEach((p, i) => { const tt = t - db(14) - i * 0.18; if (tt < 0) return; const a = p.ph + tt * 2; swarm.push([Math.cos(a) * p.r, 2 + tt * 0.6, Math.sin(a) * p.r - 1], T.paper, 0.25, new THREE.Euler(0.3, a, 0.4), 0.3); });
    if (set === LIB && t > db(15) + 1.4) for (let i = 0; i < 24; i++) { const tt = t - db(15) - 1.4 - i * 0.02; swarm.push([Math.sin(i * 7) * 0.4 + tt * 0.4, 1.6 + tt * 0.8 + Math.sin(tt * 6 + i) * 0.3, -0.5 + tt * 3.4], T.paper, 0.14, new THREE.Euler(tt * 5, i, tt * 3), 0.2); }
    if (set === RF) hcells.forEach((c, i) => { const placeT = db(18) - 1.2 + (i / hcells.length) * 2.2; if (t < placeT) return; const k = Math.min(1, (t - placeT) / 0.2); const v = new THREE.Vector3(c.x * 1.0, 1.5 + c.y * 1.0, -3).lerp(new THREE.Vector3(-2.4, 2.4, 1.5), 1 - k); const f = Math.max(0, (t - crumbleT - (hash2(c.x, c.y) * 1.5)) * 0.55); if (f > 0) { v.x += (hash2(i, 2) - 0.5) * f * 6; v.y -= f * f * 9; v.z += (hash2(i, 3) - 0.3) * f * 4; } if (i === 7 && t > crumbleT + 0.8) v.set(lerp(v.x, 20.7, smoothK(crumbleT + 0.8, crumbleT + 1.4, t)), lerp(v.y, 2.3, smoothK(crumbleT + 0.8, crumbleT + 1.4, t)), lerp(v.z, -3.6, smoothK(crumbleT + 0.8, crumbleT + 1.4, t))); if (v.y > -12) swarm.push(v, T.woolRed, 0.98, new THREE.Euler(f * 2, f * 3, 0), 0.25); });
    swarm.end();
    motes.set({ t, c: camera.position, box: [40, 20, 40], vel: [0.2, 0.3, 0], a: '#ffe8b0', b: '#ffffff', size: 0.35, opacity: 0.7, glow: 1.6, px: env.H });
    petals.set({ t, c: camera.position, box: [40, 20, 40], vel: [1.5, -0.7, 0.3], a: '#ffc0d8', b: '#ffffff', size: 0.8, opacity: set === RF ? 0.6 : set === CL ? 0.5 : 0, normal: true, px: env.H, swirl: 1.4 });
    void aspect;
  }, scene, sky, undefined, nest);
}
