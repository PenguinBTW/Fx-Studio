// INTRO v3 (0 → 12.8): a glowing snow globe on Lou's shelf holds a tiny rainy village — the camera dives INTO the glass and comes
// out inside it; houses stream down out of the clouds and lock together on the riff notes while lamps light one by one; through a lit
// window into Lou's room, which assembles itself around him from a stream of blocks (note blocks pop per riff note, Pip wakes); then the
// camera pulls back out through the window: the room is inside a colossal cassette floating over an equaliser archipelago whose island
// towers pump with the beat under a giant moon; a tape ribbon whips past and the camera dives for the first island.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles, waterMaterial } from '../../mcmv/lib/env';
import { cottage, lamp, island, tree, hash2 } from '../../mcmv/lib/build';
import { type Env, lerp, pulse, portalMaterial } from '../../mcmv/lib/core';
import { McChar, LOU } from '../lib/chars2';
import { Pip, Flock } from '../lib/life';
import { TapeRibbon } from '../lib/fx2d';
import { section, makeNest, smoothK, type SetDef } from '../lib/sets';
import { db, beatsIn } from './shared';

const NOTES = [0.86, 2.02, 2.09, 2.23, 2.39, 3.78, 4.92, 5.11, 5.29, 5.5, 5.87, 6.62, 6.8, 7.57, 7.83, 7.89, 8.03, 9.54, 9.68, 10.7, 10.91, 11.05, 11.31, 11.61, 11.77, 11.98];
const NIGHT = { top: '#04061a', mid: '#141a4a', horizon: '#3a2a70', sun: '#f4f0ff', sunDir: new THREE.Vector3(-0.3, 0.32, -1), sunSize: 0.05, stars: 1, moon: true };

function bedroom(w: VoxelWorld) {
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { w.set(x, -1, z, (x + z) & 1 ? B.planks! : B.woolLilac!); for (let y = 0; y <= 5; y++) if (Math.abs(x) === 5 || Math.abs(z) === 5) { const win = z === 5 && Math.abs(x) <= 1 && y >= 2 && y <= 3; const poster = x === -5 && y >= 2 && y <= 3 && Math.abs(z) <= 2; w.set(x, y, z, win ? B.glass! : poster ? (z & 1 ? B.woolPink! : B.woolYellow!) : y === 5 ? B.log! : B.planks!); } }
  w.fill(1, 0, -4, 4, 0, -2, B.woolTeal!); w.fill(1, 1, -4, 1, 1, -2, B.woolWhite!);   // bed
  w.fill(-4, 0, -4, -2, 0, -4, B.planks!); w.fill(-4, 2, -4, -2, 2, -4, B.planks!);    // shelf (globe sits on top at y 3)
  w.fill(-2, 0, 3, 0, 1, 3, B.woolNavy!); w.set(-1, 1, 3, B.gold!); w.set(4, 3, 4, B.lantern!);
}

export function buildIntro2(aspect: number) {
  const scene = new THREE.Scene(); const sky = new Sky(1400); scene.add(sky.mesh); scene.fog = new THREE.Fog(0x2a2050, 30, 160);
  scene.add(new THREE.HemisphereLight(0x9a8ae8, 0x2a1a3a, 0.8));
  const moon = new THREE.DirectionalLight(0xc8ccff, 1.0); moon.position.set(-30, 60, 30); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.05;
  const mc = moon.shadow.camera; mc.left = -40; mc.right = 40; mc.top = 40; mc.bottom = -40; scene.add(moon, moon.target);
  const nest = makeNest();
  const lou = new McChar(LOU), pip = new Pip(); scene.add(lou.root, pip.root);
  const swarm = new BlockSwarm(4000); scene.add(swarm.mesh);
  const rain = new Particles(6000, 'square'); scene.add(rain.points);
  const snow = new Particles(1500, 'square'); scene.add(snow.points);
  const flies = new Particles(1200, 'round'); scene.add(flies.points);
  const beats = beatsIn(0, 13);

  // ---------- VILLAGE (also what lives inside the globe) ----------
  const gV = new THREE.Group(), ground = new VoxelWorld();
  for (let x = -40; x <= 40; x++) for (let z = -40; z <= 40; z++) ground.set(x, -1, z, Math.abs(z) <= 2 ? B.cobble! : (x * 7 + z * 3) % 11 === 0 ? B.flowersR! : B.grass!);
  for (let i = 0; i < 16; i++) tree(ground, -38 + i * 5, 0, -30 + (i % 3) * 2, i, i % 4 ? B.leaves! : B.blossom!);
  gV.add(ground.build());
  const houses = [[-22, -12], [-12, -12], [-2, -12], [8, -12], [18, -12], [-18, 6], [-6, 6], [6, 6], [16, 6]].map(([x, z], i) => {
    const w = new VoxelWorld(); cottage(w, x!, 0, z!, 7, 5, 4, { door: 3, roof: i % 3 === 0 ? B.roof! : i % 3 === 1 ? B.woolNavy! : B.copperGreen!, windows: [[1, 0, z! < 0 ? 'z' : 'Z'], [4, 0, z! < 0 ? 'z' : 'Z']] });
    w.U.uBMode.value = 1; w.U.uBGlow.value = 1.4; w.U.uBO.value.set(x! + 3, 0, z! + 2); w.U.uBS.value = 10; w.U.uBD.value = 0.6; w.U.uBJ.value = 0.5; w.U.uBSrc.value.set(x! * 3, 34, -90);
    const m = w.build(new THREE.Vector3(), false); gV.add(m); return { w, t: NOTES[5 + i]! - 0.5 };
  });
  const lampsW = new VoxelWorld(); const lampXs = [-26, -18, -10, -2, 6, 14, 22]; lampXs.forEach((x) => lamp(lampsW, x, 0, 3, 3)); gV.add(lampsW.build());
  const lampLights = lampXs.map((x, i) => { const l = new THREE.PointLight(0xffb060, 0, 14, 1.6); l.position.set(x + 0.5, 3.5, 3.5); gV.add(l); return { l, t: NOTES[5 + i] ?? 6 }; });
  const water = waterMaterial(); water.u.uDeep.value.set('#1a1838'); water.u.uShallow.value.set('#3a3a7a'); water.u.uSky.value.set('#ffc070');
  for (let i = 0; i < 16; i++) { const pd = new THREE.Mesh(new THREE.PlaneGeometry(1.5 + hash2(i, 1) * 2.5, 1 + hash2(i, 2) * 1.5), water.mat); pd.rotation.x = -Math.PI / 2; pd.position.set(-30 + i * 4, 0.03, (hash2(i, 3) - 0.5) * 3); gV.add(pd); }
  const bats = new Flock(12, 'bat', '#1a1420'); gV.add(bats.mesh);
  const winGlow = new THREE.PointLight(0xffc070, 30, 16, 1.5); winGlow.position.set(-1.5, 3, -6); gV.add(winGlow);
  const VILL: SetDef = {
    t0: db(1) - 0.1, t1: db(2), name: 'village', group: gV, sky: NIGHT, fog: [0x2a2050, 30, 160],
    cam(t, s) { const k = smoothK(db(1) - 0.6, db(2), t), e = k * k * (3 - 2 * k); s.p.set(lerp(30, -1.5, e), lerp(26, 3.0, e), lerp(30, -4.2, e)); s.l.set(lerp(0, -1.5, e), lerp(0, 3.0, e), lerp(-4, -8, e)); s.fov = lerp(40, 52, e); s.roll = Math.sin(t * 0.7) * 0.06 * (1 - e); },
    update(t) { for (const h of houses) h.w.U.uBT.value = (t - h.t) * 1.6; for (const L of lampLights) L.l.intensity = t > L.t ? 24 + Math.sin(t * 9 + L.t) * 2 : 0; water.u.uT.value = t; bats.update(t, new THREE.Vector3(0, 16, -10), 18, 6, 0.8); },
    fx() { return { outline: 0.3, outlineCol: '#ffd0a0', rays: 0.4, flare: 0.3 }; },
    post(t) { return { exposure: 1.12, bloom: 0.85, bloomThreshold: 0.68, vignette: 0.32, zoom: 1 + NOTES.reduce((a, q) => a + pulse(t, q, 12), 0) * 0.012 }; },
  };

  // ---------- GLOBE on the shelf (bars 0–1) ----------
  const gG = new THREE.Group(); const roomA = new VoxelWorld(); bedroom(roomA); gG.add(roomA.build());
  const GLOBE = new THREE.Vector3(-2.5, 3.9, -3.5);
  const globePortal = portalMaterial(new THREE.Color('#bfe8ff'));
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.9, 48, 32), globePortal.mat); globe.position.copy(GLOBE); gG.add(globe);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.93, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.02, metalness: 0, clearcoat: 1, side: THREE.FrontSide, emissive: 0x223355, emissiveIntensity: 0.4 })); glass.position.copy(GLOBE); gG.add(glass);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.45, 24), new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.6 })); base.position.copy(GLOBE).add(new THREE.Vector3(0, -0.95, 0)); gG.add(base);
  const glowG = new THREE.PointLight(0x9ad8ff, 12, 6, 1.4); glowG.position.copy(GLOBE); gG.add(glowG);
  const lampRoom = new THREE.PointLight(0xffb070, 10, 16, 1.4); lampRoom.position.set(3.5, 4, 3.5); gG.add(lampRoom);
  const GLB: SetDef = {
    t0: -1, t1: db(1) - 0.1, name: 'globe', group: gG, sky: NIGHT, fog: [0x2a2050, 30, 160],
    cam(t, s) { const k = smoothK(0.1, db(1) - 0.1, t), e = Math.pow(k, 2.2); s.p.copy(GLOBE).add(new THREE.Vector3(lerp(4.0, 0.15, e), lerp(0.4, 0.05, e), lerp(5.5, 0.2, e))); s.l.copy(GLOBE); s.fov = lerp(42, 60, e); s.roll = Math.sin(t * 0.6) * 0.03; },
    update(t) { globePortal.u.tPortal.value = nest.peek(VILL, Math.min(t, db(1) - 0.2), 0.6); globePortal.u.uRes.value.set(nest.env!.W, nest.env!.H); globePortal.u.uEdgeAmt.value = 0.8; glowG.intensity = 12 + NOTES.reduce((a, q) => a + pulse(t, q, 8), 0) * 10; },
    fx() { return { outline: 0.3, outlineCol: '#bfe8ff', leak: 0.3 }; },
    post(t) { return { exposure: 1.1, bloom: 0.9, bloomThreshold: 0.65, vignette: 0.4, fade: 1 - smoothK(0, 0.6, t) }; },
  };

  // ---------- ROOM assembles around Lou (bar 2) ----------
  const gB = new THREE.Group(); const roomB = new VoxelWorld(); bedroom(roomB);
  roomB.U.uBMode.value = 1; roomB.U.uBGlow.value = 1.3; roomB.U.uBO.value.set(0, 0, 5); roomB.U.uBS.value = 6; roomB.U.uBD.value = 0.5; roomB.U.uBJ.value = 0.5; roomB.U.uBSrc.value.set(0, 3, 14);
  gB.add(roomB.build(new THREE.Vector3(), false)); const lampB = new THREE.PointLight(0xffb070, 14, 16, 1.4); lampB.position.set(3.5, 4, 3.5); gB.add(lampB);
  const noteBlocks = NOTES.filter((n) => n >= db(2) - 0.2 && n < db(3)).map((n, i) => ({ t: n, p: new THREE.Vector3(-3.5 + ((i * 3) % 8), 1.2 + ((i * 5) % 3), -3.5 + ((i * 7) % 8)), tile: [T.woolPink, T.woolTeal, T.gold, T.woolLilac, T.glow][i % 5]! }));
  const ROOM: SetDef = {
    t0: db(2), t1: db(3), name: 'room', group: gB, sky: NIGHT, fog: [0x2a2050, 40, 160],
    cam(t, s) { const a = 1.1 + (t - db(2)) * 0.45; s.p.set(Math.cos(a) * 4.6, 2.5, Math.sin(a) * 4.6); s.l.set(1.6, 1.2, -1.8); s.fov = 54; },
    update(t) { roomB.U.uBT.value = (t - db(2) + 0.4) * 2.2; },
    fx(t) { return { outline: 0.5, outlineCol: '#ffb0e0', tint: NOTES.reduce((a, q) => a + pulse(t, q, 14), 0) * 0.14, tintCol: '#ff7ac0' }; },
    post(t) { return { exposure: 1.12, bloom: 0.85, bloomThreshold: 0.7, vignette: 0.3, zoom: 1 + NOTES.reduce((a, q) => a + pulse(t, q, 12), 0) * 0.015 }; },
  };

  // ---------- CASSETTE over the equaliser archipelago (bar 3) ----------
  const gC = new THREE.Group(); const cas = new VoxelWorld();
  for (let x = -26; x <= 26; x++) for (let y = -16; y <= 16; y++) for (const z of [-6, 6]) { const reel = [-12, 12].some((cx) => Math.hypot(x - cx, y + 1) < 6.5 && Math.hypot(x - cx, y + 1) > 2.2); const win = Math.abs(x) <= 6 && y > -4 && y < 4 && z === 6; if (!win) cas.set(x, y, z, reel ? B.darkStone! : Math.abs(y) > 12 ? B.woolPink! : y < -10 ? B.woolYellow! : B.woolNavy!); }
  for (let x = -26; x <= 26; x++) for (let z = -6; z <= 6; z++) for (const y of [-16, 16]) cas.set(x, y, z, B.woolNavy!);
  const casM = cas.build(); gC.add(casM); casM.position.set(0, 40, 0);
  const roomC = new VoxelWorld(); bedroom(roomC); const roomCM = roomC.build(); roomCM.scale.setScalar(0.42); roomCM.position.set(0, 39.5, 0); gC.add(roomCM);
  const towers = Array.from({ length: 26 }, (_, i) => { const w = new VoxelWorld(); const top = island(w, 0, 0, 0, 4 + (i % 3), 600 + i, i % 5 === 0 ? B.snow! : i % 4 === 0 ? B.sand! : B.grass!); if (i % 2) tree(w, 0, top, 0, i, i % 3 ? B.leaves! : B.blossom!); for (let y = -24; y < -2; y++) for (let a = 0; a < 4; a++) w.set(Math.round(Math.cos(a * 1.57) * 1.5), y, Math.round(Math.sin(a * 1.57) * 1.5), y % 3 === 0 ? B.lantern! : B.stone!); const m = w.build(); m.position.set(-75 + i * 6, 0, -10 - Math.abs(i - 13) * 1.5); gC.add(m); return { m, i }; });
  const tape = new TapeRibbon(); gC.add(tape.mesh);
  const moonDisc = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 2.6), fog: false })); moonDisc.position.set(30, 70, -200); gC.add(moonDisc);
  const CAS: SetDef = {
    t0: db(3), t1: 12.8, name: 'cassette', group: gC, sky: NIGHT, fog: [0x1a1438, 80, 420],
    cam(t, s) { const k = smoothK(db(3), 11.9, t), e = 1 - Math.pow(1 - k, 2.4); if (t < 11.9) { s.p.set(lerp(0, 34, e), lerp(40, 52, e), lerp(7.6, 90, e)); s.l.set(lerp(0, -6, e), lerp(40, 30, e), lerp(0, -10, e)); s.fov = lerp(60, 50, e); s.roll = e * 0.08; return; } const k2 = smoothK(11.9, 12.8, t), e2 = k2 * k2 * k2; s.p.set(lerp(34, -75, e2), lerp(52, 4, e2), lerp(90, -18, e2)); s.l.set(lerp(-6, -75, e2), lerp(30, -4, e2), lerp(-10, -29.5, e2)); s.fov = lerp(50, 64, e2); s.roll = lerp(0.08, 0.5, e2); },
    update(t) { towers.forEach((tw) => { const b = beats.reduce((a, q) => a + pulse(t, q + (tw.i % 4) * 0.08, 5), 0); tw.m.position.y = -8 + Math.sin(tw.i * 0.7 + t * 2) * 2 + b * (3 + (tw.i % 5)); }); tape.set(t, new THREE.Vector3(-40, 50, 40), new THREE.Vector3(40, 30, -20), smoothK(db(3) + 0.4, 12.6, t) * 1.2, 0.8, 4); },
    fx(t) { return { outline: 0.4, outlineCol: '#9ad8ff', impact: t > 12.48 && t < 12.56 ? 1 : 0, impactBg: '#1a1438', rays: 0.7, flare: 0.5 }; },
    post(t) { return { exposure: 1.12, bloom: 0.9, bloomThreshold: 0.65, vignette: 0.3, ca: smoothK(11.9, 12.6, t) * 4 }; },
  };

  const sets = [GLB, VILL, ROOM, CAS];
  return section('intro', -1, 12.8, sets, (t, camera, env, set) => {
    const inRoom = set === GLB || set === ROOM;
    lou.root.visible = inRoom; pip.root.visible = inRoom;
    lou.root.position.set(2.6, 0, -2.0); lou.root.rotation.y = 0.15;
    lou.pose({ sit: 1, hands: 0.6, headPitch: set === GLB ? 0.2 : 0.35, t, slouch: 0.4 });
    lou.root.position.y = 1.62; // sitting on the bed top (y = 1) — hips lowered inside pose
    const woke = t > 3.78 || set === ROOM; pip.root.position.set(3.6, 1.0, -3.0); pip.root.rotation.y = -0.6; pip.pose(t, { hopping: woke ? 1 : 0, mood: woke ? 1 : -0.2, squash: woke ? 0 : 0.6 });
    moon.target.position.copy(camera.position); moon.position.copy(camera.position).add(new THREE.Vector3(-30, 60, 30));
    swarm.begin();
    if (set === ROOM) for (const nb of noteBlocks) { const dt = t - nb.t; if (dt < 0) continue; const e = Math.min(1, dt / 0.12); swarm.push(nb.p, nb.tile, 0.42 * e * (1 + Math.exp(-dt * 8) * 0.6), new THREE.Euler(dt, dt * 1.3, 0), 2.6); for (let i = 0; i < 8 && dt < 0.5; i++) { const a = i * 0.785 + nb.t; swarm.push([nb.p.x + Math.cos(a) * dt * 3, nb.p.y + Math.sin(a) * dt * 3, nb.p.z], nb.tile, 0.12 * (1 - dt * 2), undefined, 3); } }
    swarm.end();
    rain.set({ t, c: camera.position, box: [40, 24, 40], vel: [0.5, -20, 0.2], a: '#b8c8ff', b: '#ffffff', size: 0.3, opacity: set === VILL ? 0.85 : 0, glow: 1.2, px: env.H, swirl: 0.05 });
    snow.set({ t, c: GLOBE, box: [1.6, 1.6, 1.6], vel: [0, -0.4, 0], a: '#ffffff', b: '#cfe8ff', size: 0.06, opacity: set === GLB ? 1 : 0, glow: 1.5, px: env.H, swirl: 0.3 });
    flies.set({ t, c: set === CAS ? new THREE.Vector3(0, 30, 0) : camera.position, box: set === CAS ? [160, 80, 160] : [30, 12, 30], vel: [0.2, 0.3, 0], a: '#ffe08a', b: '#9affd0', size: set === CAS ? 1.0 : 0.5, opacity: set === VILL ? 0.3 : 0.8, glow: 2, px: env.H });
    void aspect;
  }, scene, sky, undefined, nest);
}
