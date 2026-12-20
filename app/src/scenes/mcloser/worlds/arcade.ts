// W3 (59.77 → 81.9 s), chorus 1: a neon arcade hall. The tile floor flashes with the beat, a giant arcade cabinet builds
// behind Lou, a huge pixel heart hangs above it and RIPS APART on the second chorus line; fireworks and impact frames on
// the downbeats; key words slam in as glowing marquee blocks.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles, fireworks } from '../../mcmv/lib/env';
import { type Env, type CamState, smooth, lerp, pulse } from '../../mcmv/lib/core';
import { McChar, LOU } from '../lib/chars2';
import type { KeyWord } from '../lib/lyr';
import { type FxWorld } from '../mv';
import { followWords, db, keyWords, beatsIn, solidOf } from './shared';

const T0 = 59.77, T1 = 81.9;
const HEART = ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'];

export function buildArcade(kws: KeyWord[]): FxWorld {
  const scene = new THREE.Scene();
  const sky = new Sky(1400); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0x12082a, 40, 160);
  const beats = beatsIn(T0 - 1, T1);
  const DBS = [21, 22, 23, 24, 25, 26, 27].map(db);
  const tear = (kws.find((k) => k.line === 7)?.t ?? 65.6);
  // floor tiles (instanced, colour per beat)
  const N = 41, tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.96, 0.2, 0.96), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1 }), N * N);
  const m4 = new THREE.Matrix4(); let ti = 0;
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) { m4.makeTranslation(x - 20, -0.1, z - 20); tiles.setMatrixAt(ti++, m4); }
  tiles.receiveShadow = true; scene.add(tiles);
  const tileCol = new THREE.Color();
  // cabinet
  const C = new VoxelWorld();
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 15; y++) for (let z = -14; z <= -10; z++) {
    const edge = Math.abs(x) === 5 || z === -14 || y === 0 || y === 15 || z === -10;
    if (!edge) continue;
    let b = B.woolNavy!;
    if (z === -10 && y >= 6 && y <= 11 && Math.abs(x) <= 3) b = B.darkStone!;
    if (z === -10 && y >= 13 && Math.abs(x) <= 4) b = B.glow!;
    if (z === -10 && y === 4 && Math.abs(x) <= 3) b = (x & 1) ? B.woolRed! : B.woolYellow!;
    if (Math.abs(x) === 5 && (y + z) % 3 === 0) b = B.woolPink!;
    C.set(x, y, z, b);
  }
  C.U.uBO.value.set(0, 0, -12); C.U.uBS.value = 10; C.U.uBH.value = -18; C.U.uBJ.value = 0.4;
  const cab = C.build(new THREE.Vector3(), false); scene.add(cab);
  // screen: a live pixel "game" (canvas)
  const sc = document.createElement('canvas'); sc.width = 56; sc.height = 48; const sg = sc.getContext('2d')!;
  const stex = new THREE.CanvasTexture(sc); stex.magFilter = THREE.NearestFilter; stex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), new THREE.MeshBasicMaterial({ map: stex, color: new THREE.Color(1.8, 1.8, 1.8) })); screen.position.set(0, 9, -9.45); scene.add(screen);
  // the heart (voxel cells, each torn away on its own path)
  const cells: { x: number; y: number }[] = [];
  HEART.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) cells.push({ x: (c - 4) * 2 + dx, y: (7 - r) * 2 + dy }); }));
  scene.add(new THREE.HemisphereLight(0x8a6ad8, 0x2a1040, 0.8));
  const key = new THREE.DirectionalLight(0xffc0e8, 1.6); key.position.set(12, 30, 20); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  const kc = key.shadow.camera; kc.left = -25; kc.right = 25; kc.top = 25; kc.bottom = -25; scene.add(key);
  const pinkL = new THREE.PointLight(0xff3d9a, 60, 30, 1.6); pinkL.position.set(-8, 6, 4); const cyanL = new THREE.PointLight(0x3dd8ff, 60, 30, 1.6); cyanL.position.set(8, 6, 4); scene.add(pinkL, cyanL);
  const heartL = new THREE.PointLight(0xff2050, 80, 40, 1.4); heartL.position.set(0, 24, -6); scene.add(heartL);
  const lou = new McChar(LOU); lou.root.position.set(0, 0, -3); scene.add(lou.root);
  const swarm = new BlockSwarm(9000); scene.add(swarm.mesh);
  const confetti = new Particles(2500, 'square'); scene.add(confetti.points);
  const bursts = DBS.flatMap((t, i) => [{ t, p: new THREE.Vector3(-16 + (i % 3) * 16, 26 + (i % 2) * 5, -24), tile: [T.woolPink, T.woolTeal, T.gold, T.woolLilac][i % 4]!, n: 90, r: 9 }]);
  const v = new THREE.Vector3(), eul = new THREE.Euler();
  const world: FxWorld = {
    name: 'arcade', scene, t0: T0, t1: T1, cam: [],
    solid: solidOf(C),
    camAt(t: number, s: CamState) {
      const seg = beats.filter((b) => b <= t).length;
      const sh = [
        () => { const a = t * 0.35; s.p.set(Math.sin(a) * 9, 2.2, -3 + Math.cos(a) * 9); s.l.set(0, 2.2, -4); s.fov = 50; },
        () => { s.p.set(-2.4, 1.0, 1.2); s.l.set(0, 1.9, -3); s.fov = 40; },
        () => { const k = (t * 0.1) % 1; s.p.set(lerp(-14, 14, k), 14, 16); s.l.set(0, 9, -8); s.fov = 52; },
        () => { s.p.set(3.5, 0.6, 3.5); s.l.set(0, 6, -8); s.fov = 58; },
        () => { s.p.set(0, 1.8, 6.5 - (t % 2.9) * 0.6); s.l.set(0, 9, -10); s.fov = 54; },
      ];
      const pick = t < tear - 0.4 ? [0, 1, 2, 3][Math.floor(seg / 2) % 4]! : t < tear + 2.4 ? 4 : [2, 0, 3, 1][Math.floor(seg / 2) % 4]!;
      sh[pick]!(); s.roll = pick === 3 ? -0.08 : 0;
      if (t < T0 + 0.25) s.fov += (T0 + 0.25 - t) * 40;
      return s;
    },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      sky.set({ top: '#05020f', mid: '#12082a', horizon: '#2a1050', sun: '#ffffff', sunDir: new THREE.Vector3(0.2, 0.6, -1), sunSize: 0, stars: 0.4 }, t); sky.follow(camera);
      const bi = beats.filter((b) => b <= t).length, bp = beats.length ? pulse(t, beats[Math.max(0, bi - 1)]!, 6) : 0;
      let k2 = 0;
      for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
        const d = Math.hypot(x - 20, z - 17), ring = Math.abs(((d - (t * 6)) % 8 + 8) % 8 - 4) < 0.8;
        const hue = ((x + z + bi * 3) % 4);
        tileCol.set(['#ff3d9a', '#3dd8ff', '#ffd23d', '#a46bff'][hue]!).multiplyScalar((ring ? 1.4 : 0.18) + bp * 0.9);
        tiles.setColorAt(k2++, tileCol);
      }
      tiles.instanceColor!.needsUpdate = true;
      C.U.uBT.value = (t - (T0 - 0.8)) * 2.4;
      // screen game: a pixel runner that keeps missing a heart
      sg.fillStyle = '#0c0820'; sg.fillRect(0, 0, 56, 48);
      for (let i = 0; i < 8; i++) { sg.fillStyle = i % 2 ? '#3dd8ff' : '#ff3d9a'; sg.fillRect(((i * 9 - t * 18) % 60 + 60) % 60 - 2, 40, 6, 2); }
      const hx = 40 + Math.sin(t * 3) * 4; sg.fillStyle = '#ff2050'; sg.fillRect(hx, 14, 5, 4); sg.fillRect(hx + 1, 18, 3, 1);
      const rx = 10 + ((t * 9) % 26); sg.fillStyle = '#a46bff'; sg.fillRect(rx, 30 - Math.abs(Math.sin(t * 6)) * 8, 4, 6);
      stex.needsUpdate = true;
      lou.pose({ armsUp: DBS.reduce((a, q) => a + pulse(t, q, 3), 0) * 0.9, slouch: t > tear ? 1 : 0.2, headPitch: t > tear && t < tear + 2.4 ? -0.5 : 0.0, bob: Math.abs(Math.sin((t - T0) * Math.PI / (60 / 83))) * 0.06, t });
      swarm.begin();
      for (const c of cells) {
        const h = Math.abs(Math.sin(c.x * 12.9 + c.y * 78.2) * 43758.5) % 1;
        const dt = t - tear - h * 0.25;
        v.set(c.x * 0.6 + 0.3, 18 + c.y * 0.6, -8);
        if (dt > 0) { const side = c.x < 0 ? -1 : 1; v.x += side * (dt * 7 + h * 3) * (0.6 + h); v.y += dt * 6 - dt * dt * 9; v.z += (h - 0.5) * dt * 10; eul.set(dt * 4 * h, dt * 5, dt * 3); }
        else { const beat = Math.abs(Math.sin((t - T0) * Math.PI * 83 / 60)); v.multiplyScalar(1); v.y += beat * 0.25; eul.set(0, 0, 0); }
        if (v.y > -5) swarm.push(v, T.woolRed, 0.6 * (dt > 0 ? Math.max(0.2, 1 - dt * 0.25) : 1 + 0.06 * bp), eul, 1.2);
      }
      fireworks(t, bursts, (p, tile, s2) => swarm.push(p, tile, s2, undefined, 2.6));
      followWords(words, camera, 7.5, 0.09); for (const w of words) w.emit(swarm, t, 0.02);
      swarm.end();
      heartL.intensity = t < tear ? 80 + bp * 120 : 40 * Math.max(0, 1 - (t - tear));
      confetti.set({ t, c: new THREE.Vector3(0, 10, -4), box: [40, 24, 30], vel: [0, -2.2, 0], a: '#ff6fae', b: '#7ae0ff', size: 0.5, opacity: smooth(tear, tear + 0.6, t) * 0.9, glow: 1.6, px: env.H, swirl: 1.4 });
    },
    fx(t: number) {
      const hit = DBS.reduce((a, q) => a + (t > q - 0.02 && t < q + 0.07 ? 1 : 0), 0) + (t > tear - 0.02 && t < tear + 0.12 ? 1 : 0);
      return { outline: 0.9, outlineCol: '#7ae0ff', impact: Math.min(1, hit), impactBg: t > tear ? '#ff2050' : '#2a0b4e', tint: pulse(t, tear, 3) * 0.5, tintCol: '#ff2050' };
    },
    post(t: number) { const b = beats.reduce((a, q) => a + pulse(t, q, 9), 0); return { exposure: 1.15, bloom: 0.9, bloomThreshold: 0.65, vignette: 0.3, zoom: 1 + b * 0.02 + pulse(t, tear, 4) * 0.08, ca: b * 1.5, shake: [Math.sin(t * 90) * pulse(t, tear, 5) * 8, Math.cos(t * 70) * pulse(t, tear, 5) * 6], flash: pulse(t, T0, 8) * 0.5 }; },
  };
  const words = keyWords(world, kws, T0 - 0.2, T1, (k) => ({ tile: [T.glow, T.woolPink, T.woolTeal, T.gold][k.line % 4]!, edge: T.woolNavy, mode: k.slot ? 'swirl' : 'drop', glow: 1.4, scale: 0.085, dist: 7.5, up: 1.3, spread: 2.0 }));
  return world;
}
