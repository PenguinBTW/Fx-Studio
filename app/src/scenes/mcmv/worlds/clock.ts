// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// World 7 (84.83 → 106.88 s): the moon was a clock face. It splits open on the downbeat, the camera flies through
// turning voxel gears and out over a night clockwork town that rebuilds itself in waves on the downbeats. Wren and Kit
// run along the rooftops; block words in copper and gold. The camera climbs the tower into an aurora sky.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../lib/voxel';
import { T } from '../lib/atlas';
import { BlockChar, WREN, KIT } from '../lib/chars';
import { BlockWord } from '../lib/words';
import { Sky, Particles, type SkyLook } from '../lib/env';
import { cottage, hash2, lamp } from '../lib/build';
import { type World, type Env, type CamState, smooth, lerp, pulse, facingPose, downbeat } from '../lib/core';

const NIGHT: SkyLook = { top: '#060a24', mid: '#16245a', horizon: '#3b3a7a', sun: '#ffffff', sunDir: new THREE.Vector3(0, 0.6, -1), sunSize: 0.0, stars: 1 };
const T0 = 84.83, T1 = 106.88;
const FACE = new THREE.Vector3(0, 48, 6.6);
// rooftop run path (x along a street of roofs at z≈-24)
const runP = (t: number, o = new THREE.Vector3()) => { const u = Math.max(0, t - 94.5); return o.set(-34 + u * 3.1, 31, -24); };

function faceCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#fff1cf'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(160,120,60,${Math.random() * 0.12})`; g.fillRect(Math.floor(Math.random() * 64) * 2, Math.floor(Math.random() * 64) * 2, 2, 2); }
  g.fillStyle = '#6b4a2b'; g.fillRect(0, 0, 128, 6); g.fillRect(0, 122, 128, 6); g.fillRect(0, 0, 6, 128); g.fillRect(122, 0, 6, 128);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const x = 64 + Math.sin(a) * 50, y = 64 - Math.cos(a) * 50; g.fillStyle = '#3b2a1e'; const s = i % 3 === 0 ? 8 : 4; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function gear(R: number, teeth: number, tile: typeof B[string]) {
  const W = new VoxelWorld();
  for (let x = -R - 2; x <= R + 2; x++) for (let y = -R - 2; y <= R + 2; y++) {
    const d = Math.hypot(x, y), a = Math.atan2(y, x);
    const tooth = Math.cos(a * teeth) > 0.3 ? 2 : 0;
    const rim = d <= R + tooth && d >= R - 2;
    const hub = d <= 2.5;
    const spoke = d < R && (Math.abs(x) < 1 || Math.abs(y) < 1 || Math.abs(x - y) < 1 || Math.abs(x + y) < 1);
    if (rim || hub || spoke) for (let z = 0; z < 2; z++) W.set(x, y, z, tile);
  }
  const g = new THREE.Group(); const m = W.build(new THREE.Vector3(0, 0, -1)); g.add(m); return g;
}

export function buildClock(): World {
  const scene = new THREE.Scene();
  const sky = new Sky(1600); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0x3b3a7a, 80, 380);

  // ---------- tower ----------
  const TW = new VoxelWorld();
  for (let y = 0; y <= 58; y++) for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) {
    const edge = Math.abs(x) === 6 || Math.abs(z) === 6; if (!edge) continue;
    const corner = Math.abs(x) === 6 && Math.abs(z) === 6;
    const win = !corner && y % 8 >= 3 && y % 8 <= 5 && (Math.abs(x) === 2 || Math.abs(z) === 2) && y < 40;
    TW.set(x, y, z, corner ? B.copperGreen! : win ? B.lantern! : y % 8 === 0 ? B.copper! : B.brick!);
  }
  for (let y = 59; y <= 72; y++) { const r = Math.max(0, Math.round((72 - y) * 0.5)); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.abs(x) === r || Math.abs(z) === r) TW.set(x, y, z, B.copperGreen!); }
  for (let y = 41; y <= 55; y++) for (let x = -5; x <= 5; x++) { TW.set(x, y, 6, null); TW.set(x, y, -6, null); } // face opening + back opening
  TW.U.uBT.value = 1e6;
  scene.add(TW.build());
  // clock face: two halves that slide apart on the downbeat, plus hands
  const ftex = faceCanvas();
  const halfMat = (off: number) => { const t2 = ftex.clone(); t2.needsUpdate = true; t2.repeat.set(0.5, 1); t2.offset.set(off, 0); return new THREE.MeshStandardMaterial({ map: t2, emissive: 0xffe2a8, emissiveMap: t2, emissiveIntensity: 0.9, roughness: 0.7 }); };
  const faceL = new THREE.Mesh(new THREE.BoxGeometry(6.5, 13, 0.4), halfMat(0)); const faceR = new THREE.Mesh(new THREE.BoxGeometry(6.5, 13, 0.4), halfMat(0.5));
  const hingeL = new THREE.Group(), hingeR = new THREE.Group(); hingeL.position.set(-6.5, 48, FACE.z); hingeR.position.set(6.5, 48, FACE.z);
  faceL.position.set(3.25, 0, 0); faceR.position.set(-3.25, 0, 0); hingeL.add(faceL); hingeR.add(faceR); scene.add(hingeL, hingeR);
  const handMat = new THREE.MeshStandardMaterial({ color: 0x2a1e14, roughness: 0.6 });
  const hourH = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.6, 0.3), handMat); hourH.geometry.translate(0, 1.6, 0);
  const minH = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 0.3), handMat); minH.geometry.translate(0, 2.5, 0);
  scene.add(hourH, minH);
  // gears inside / behind the face
  const gears = [
    { g: gear(6, 9, B.gold!), p: new THREE.Vector3(-8.5, 50, 0), sp: 0.6 }, { g: gear(5, 8, B.copper!), p: new THREE.Vector3(8, 44, -2), sp: -0.9 },
    { g: gear(5, 8, B.gold!), p: new THREE.Vector3(0, 37, -3), sp: 1.1 }, { g: gear(5, 9, B.copper!), p: new THREE.Vector3(1, 60, -2), sp: -0.7 },
  ];
  for (const G of gears) { G.g.position.copy(G.p); scene.add(G.g); }
  // big exterior gears on the town's skyline
  const big = [{ g: gear(16, 18, B.copper!), p: new THREE.Vector3(-46, 30, -60), sp: 0.25 }, { g: gear(12, 14, B.gold!), p: new THREE.Vector3(52, 26, -48), sp: -0.32 }];
  for (const G of big) { G.g.position.copy(G.p); scene.add(G.g); }

  // ---------- town in 4 waves ----------
  const waves = [0, 1, 2, 3].map(() => new VoxelWorld());
  const ground = new VoxelWorld();
  for (let x = -90; x <= 90; x++) for (let z = -90; z <= 60; z++) ground.set(x, -1, z, (x + z) % 7 === 0 || Math.abs(x) % 14 < 3 || Math.abs(z) % 14 < 3 ? B.cobble! : B.path!);
  for (let x = -44; x <= 44; x++) for (let z = -25; z <= -23; z++) { ground.set(x, 30, z, B.planks!); if (z !== -24 && x % 6 === 0) { ground.set(x, 31, z, B.log!); ground.set(x, 32, z, B.lantern!); } }
  for (const x of [-42, -21, 0, 21, 42]) for (let y = 0; y < 30; y++) ground.set(x, y, -24, B.log!);
  scene.add(ground.build());
  let n = 0;
  for (let gx = -6; gx <= 6; gx++) for (let gz = -6; gz <= 3; gz++) {
    if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue;
    const x0 = gx * 14 - 5, z0 = gz * 14 - 5, h = 6 + Math.round(hash2(gx, gz, 61) * 10) + (gz === -2 ? 6 : 0);
    const W = waves[Math.min(3, Math.floor(Math.hypot(gx, gz) / 2.2))]!;
    cottage(W, x0, 0, z0, 9, 8, h, { wall: n % 3 === 0 ? B.brick! : n % 3 === 1 ? B.planks! : B.sandStone!, frame: B.copper!, roof: n % 2 ? B.copperGreen! : B.roof!, windows: [[1, 0, 'z'], [5, 0, 'z'], [2, 0, 'x'], [5, 0, 'X']] });
    for (let k = 0; k < 2; k++) W.set(x0 + 2 + k * 4, 3, z0 + 9, B.lantern!);
    if (n % 2 === 0) lamp(W, x0 - 2, 0, z0 + 10, 4);
    n++;
  }
  const waveMeshes = waves.map((W, i) => { W.U.uBO.value.set(0, 0, 0); W.U.uBS.value = 40; W.U.uBH.value = -30; W.U.uBD.value = 0.5; W.U.uBJ.value = 0.5; const m = W.build(new THREE.Vector3(), false); scene.add(m); void i; return m; });
  const WAVE_T = [downbeat(31), downbeat(32), downbeat(33), downbeat(34)];

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0x8090ff, 0x40304a, 0.55));
  const moon = new THREE.DirectionalLight(0xaebcff, 1.2); moon.position.set(-60, 120, 80); moon.castShadow = true; moon.shadow.mapSize.set(4096, 4096); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.05;
  const mc = moon.shadow.camera; mc.left = -100; mc.right = 100; mc.top = 100; mc.bottom = -100; mc.far = 400; scene.add(moon);
  const faceLight = new THREE.PointLight(0xffd090, 40, 40, 1.6); faceLight.position.set(0, 48, 10); scene.add(faceLight);
  const gearLight = new THREE.PointLight(0xffb060, 30, 24, 1.5); gearLight.position.set(0, 47, 0); scene.add(gearLight);
  const runLight = new THREE.PointLight(0xffc070, 8, 12, 1.5); scene.add(runLight);

  // ---------- characters ----------
  const wren = new BlockChar(WREN), kit = new BlockChar(KIT); scene.add(wren.root, kit.root);
  const swarm = new BlockSwarm(6000); scene.add(swarm.mesh);
  const aur = new Particles(3000, 'square'); scene.add(aur.points);
  const sparks = new Particles(1500, 'square'); scene.add(sparks.points);
  // aurora ribbons in the sky (curtains of glowing quads)
  const auroraU = { uT: { value: 0 }, uA: { value: 0 } };
  const aurora = new THREE.Mesh(new THREE.PlaneGeometry(900, 160, 200, 1), new THREE.ShaderMaterial({ uniforms: auroraU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'uniform float uT; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.z += sin(p.x * 0.012 + uT * 0.4) * 60.0 + sin(p.x * 0.031 - uT * 0.3) * 20.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform float uT, uA; varying vec2 vUv; void main(){ float band = smoothstep(0.0, 0.25, vUv.y) * (1.0 - vUv.y); float rays = 0.6 + 0.4 * sin(vUv.x * 380.0 + uT * 1.5) * sin(vUv.x * 91.0 - uT); vec3 c = mix(vec3(0.2, 1.0, 0.65), vec3(0.65, 0.4, 1.0), vUv.y); float px = step(0.5, fract(vUv.x * 300.0)); gl_FragColor = vec4(c * band * rays * uA * (0.85 + 0.15 * px), 1.0); }' }));
  aurora.position.set(0, 190, -260); scene.add(aurora);

  const words: BlockWord[] = [];
  const world: World = {
    name: 'clock', scene, t0: T0, t1: T1, cam: [],
    camAt(t: number, s: CamState) {
      const shots: [number, (o: CamState) => void][] = [
        // portal view → the face fills the frame, then the camera pushes through the opening face into the gears
        [-1, (o) => { const k = smooth(82.6, 87.4, t); const e = k * k * (3 - 2 * k); o.p.set(lerp(0, -1.5, e), lerp(48, 47, e), lerp(FACE.z + 11, FACE.z - 9, e)); o.l.set(0, 47.5, lerp(FACE.z, -20, e)); o.fov = lerp(40, 58, e); o.roll = Math.sin(t * 0.8) * 0.04 * e; }],
        [87.59, (o) => { const k = smooth(87.59, 95.86, t); const a = lerp(-0.4, 1.6, k); o.p.set(Math.cos(a) * lerp(30, 70, k), lerp(52, 38, k), Math.sin(a) * lerp(30, 70, k) + 10); o.l.set(lerp(0, -10, k), lerp(44, 14, k), lerp(0, -20, k)); o.fov = 48; o.roll = 0; }],
        [95.86, (o) => { const p = runP(t); o.p.set(p.x - 3.5, p.y + 1.6, p.z + 6.5); o.l.set(p.x + 2.0, p.y + 1.0, p.z); o.fov = 44; o.roll = 0; }],
        [98.61, (o) => { const p = runP(t); o.p.set(p.x + 6, p.y + 3.4, p.z + 5); o.l.set(p.x, p.y + 1.0, p.z); o.fov = 40; o.roll = 0; }],
        [101.37, (o) => { const k = smooth(101.37, T1, t); const a = 1.2 + k * 1.6; o.p.set(Math.cos(a) * lerp(40, 22, k), lerp(22, 80, k * k), Math.sin(a) * lerp(40, 22, k)); o.l.set(0, lerp(30, 120, k * k), lerp(0, -120, k * k)); o.fov = lerp(50, 60, k); o.roll = 0; }],
      ];
      let i = 0; while (i < shots.length - 1 && t >= shots[i + 1]![0]) i++;
      shots[i]![1](s); return s;
    },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      sky.set(NIGHT, t); sky.follow(camera);
      // face opens on the downbeat (84.83) — halves slide apart and swing
      const ok = smooth(T0 - 0.15, T0 + 0.9, t), oe = 1 - Math.pow(1 - ok, 3);
      hingeL.rotation.y = -oe * 1.75; hingeR.rotation.y = oe * 1.75;
      const minA = -(t - 70) * 0.9 - pulse(t, T0 - 0.02, 3) * 0.6, hourA = minA / 12;
      hourH.position.set(0, 48, FACE.z + 0.4); minH.position.set(0, 48, FACE.z + 0.5); hourH.rotation.z = hourA; minH.rotation.z = minA;
      hourH.visible = minH.visible = ok < 0.2;
      for (const G of gears) G.g.rotation.z = t * G.sp; for (const G of big) G.g.rotation.z = t * G.sp;
      // town waves
      waveMeshes.forEach((_, i) => { waves[i]!.U.uBT.value = (t - WAVE_T[i]! + 0.35) * 1.0; });
      // runners
      const p = runP(t);
      wren.root.position.set(p.x, p.y, p.z + 0.6); kit.root.position.set(p.x + 0.7, p.y, p.z - 0.4);
      wren.root.rotation.y = kit.root.rotation.y = Math.PI / 2;
      const ph = (t - 94.5) * 9;
      wren.pose({ walk: ph, walkAmt: t > 94.5 ? 1 : 0, lean: 0.12 }); kit.pose({ walk: ph + 0.6, walkAmt: t > 94.5 ? 1 : 0, lean: 0.12 });
      wren.root.visible = kit.root.visible = t > 94;
      runLight.position.set(p.x, p.y + 3, p.z + 2);
      // aurora rises in the last bars
      auroraU.uT.value = t; auroraU.uA.value = smooth(101.0, 106.0, t) * 1.4;
      swarm.begin();
      for (const w of words) w.emit(swarm, t, 0.03);
      swarm.end();
      sparks.set({ t, c: new THREE.Vector3(0, 47, 0), box: [24, 20, 16], vel: [0, 1.4, 0], a: '#ffd070', b: '#fff2c0', size: 0.35, opacity: smooth(T0 - 1, T0, t) * (1 - smooth(89, 91, t)), glow: 2, px: env.H });
      aur.set({ t, c: camera.position, box: [160, 100, 160], vel: [0, 0.3, 0], a: '#bfe8ff', b: '#ffffff', size: 0.7, opacity: 0.7, glow: 1.4, px: env.H });
    },
    post(t: number) {
      const hits = [31, 32, 33, 34, 35, 36, 37].reduce((a, k) => a + pulse(t, downbeat(k), 7), 0);
      return { exposure: 1.15, bloom: 0.75, bloomThreshold: 0.72, halation: 0.18, vignette: 0.3, grain: 0.03, zoom: 1 + hits * 0.018, flash: pulse(t, T0, 7) * 0.3 };
    },
  };
  const place = (text: string, tIn: number, tile: number, edge: number, dist: number, scale: number, out: number, up = 0, right = 0, mode: 'drop' | 'pop' | 'swirl' = 'pop') => {
    const p = facingPose(world, tIn + 0.6, dist, right, up);
    words.push(new BlockWord(text, { pos: p.pos, quat: p.quat, scale }, tile, { in: tIn - 0.05, dur: 0.7, out, outDur: 0.9, mode, glow: 0.7, depth: 2, edgeTile: edge }));
  };
  place('TICK', 85.6, T.gold, T.copper, 14, 0.16, 87.3, 2.2, -3.5);
  place('TOCK', 86.6, T.copper, T.gold, 14, 0.16, 87.5, -1.4, 3.5);
  place('DON\u2019T STOP', 90.34, T.gold, T.copper, 46, 0.45, 94.6, 9, 19, 'drop');
  place('ONE MORE\nTIME', 96.34, T.lantern, T.gold, 12, 0.11, 98.4, 2.4, 1.0, 'drop');
  place('AGAIN AND\nAGAIN', 101.37, T.glow, T.copperGreen, 40, 0.38, 106.0, 9, 17, 'swirl');
  return world;
}
