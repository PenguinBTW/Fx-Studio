// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// World 8 (106.88 → 140.4 s), the final chorus: a snowy summit under a huge aurora. Every earlier world orbits the
// peak as a little diorama (village, hourglass, clock tower, blossom island, lantern ring). Ice letters rise out of
// the snowfield, the title returns in gold at the apex (132), and the camera ends by pushing into the tiny hourglass —
// the portal to the last scene.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../lib/voxel';
import { T } from '../lib/atlas';
import { BlockChar, WREN, KIT } from '../lib/chars';
import { BlockWord } from '../lib/words';
import { Sky, Particles, fireworks, type SkyLook } from '../lib/env';
import { island, tree, cottage, fbm, hash2 } from '../lib/build';
import { type World, type Env, type CamState, smooth, lerp, pulse, portalMaterial, facingPose, downbeat, VIEW } from '../lib/core';

const SKY: SkyLook = { top: '#03051a', mid: '#0c1a4a', horizon: '#1d3a78', sun: '#ffffff', sunDir: new THREE.Vector3(0, 0.6, -1), sunSize: 0.0, stars: 1 };
const T0 = 106.88, APEX = 131.69, T1 = 140.4;
const SUM = new THREE.Vector3(0.5, 41, 0.5); // summit standing point

export function buildAurora(): World {
  const scene = new THREE.Scene();
  const sky = new Sky(1600); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0x1d3a78, 120, 700);

  // ---------- the mountain ----------
  const W = new VoxelWorld();
  for (let x = -90; x <= 90; x++) for (let z = -90; z <= 90; z++) {
    const d = Math.hypot(x, z);
    let h = 40 - d * 0.55 + fbm(x * 0.05, z * 0.05, 81) * 10 - 5 + Math.max(0, 14 - d) * 0.0;
    if (d < 4) h = 40;
    // a wide snowfield shelf on the +z side for the ice letters
    if (z > 18 && z < 62 && Math.abs(x) < 40) h = Math.max(h, 14 + fbm(x * 0.1, z * 0.1, 82) * 1.2);
    h = Math.round(h); if (h < -2) continue;
    for (let y = Math.max(-2, h - 4); y <= h; y++) W.set(x, y, z, y === h ? (hash2(x, z, 83) > 0.985 ? B.ice! : B.snow!) : y > h - 2 ? B.snowBlock! : B.stone!);
  }
  for (let i = 0; i < 60; i++) { const a = hash2(i, 1, 84) * 6.28, r = 30 + hash2(i, 2, 84) * 50; const x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r); let y = 50; while (y > -3 && !W.has(x, y, z)) y--; if (y > 0 && !(z > 16 && z < 64 && Math.abs(x) < 42)) tree(W, x, y + 1, z, i, B.snowBlock!, B.log!); }
  scene.add(W.build());

  // ---------- callback dioramas orbiting ----------
  type Dio = { g: THREE.Group; r: number; y: number; a0: number; sp: number; bob: number };
  const dios: Dio[] = [];
  const mk = (fill: (w: VoxelWorld) => void, r: number, y: number, a0: number, sp: number, s = 1) => { const w = new VoxelWorld(); fill(w); const g = new THREE.Group(); g.add(w.build()); g.scale.setScalar(s); scene.add(g); dios.push({ g, r, y, a0, sp, bob: hash2(r, y) * 6 }); return g; };
  mk((w) => { island(w, 0, 0, 0, 8, 91); cottage(w, -4, 2, -3, 5, 4, 3, { door: 2, windows: [[1, 0, 'z']] }); cottage(w, 2, 2, 1, 4, 4, 3, { door: 2 }); tree(w, -5, 3, 4, 3, B.blossom!); }, 52, 46, 0.0, 0.05, 0.7);
  mk((w) => { island(w, 0, 0, 0, 7, 92); tree(w, 0, 3, 0, 7, B.blossom!); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28; w.set(Math.round(Math.cos(a) * 6), 4 + Math.round(Math.sin(a * 2)), Math.round(Math.sin(a) * 6), B.rail!); } }, 60, 58, 1.3, 0.05, 0.7);
  const clockG = mk((w) => { island(w, 0, 0, 0, 6, 93); for (let y = 2; y <= 16; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) === 2 || Math.abs(z) === 2) w.set(x, y, z, y === 13 ? B.clock! : B.brick!); for (let y = 17; y <= 19; y++) w.set(0, y, 0, B.copperGreen!); }, 56, 36, 2.5, 0.05, 0.7);
  // mini hourglass (smooth glass + gold disks) — the portal at the end
  const hgU = { uOp: { value: 1 } };
  const hgMat = new THREE.ShaderMaterial({ uniforms: hgU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uOp; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.5); gl_FragColor = vec4(vec3(0.8, 0.9, 1.0) * (0.08 + f) * uOp, 1.0); }' });
  const prof: THREE.Vector2[] = []; for (let y = 0; y <= 12; y++) { const k = Math.abs(y - 6) / 6; prof.push(new THREE.Vector2(0.5 + 2.6 * Math.sin(k * Math.PI / 2 + 0.0) * (k > 0.08 ? 1 : 0.2), y)); }
  const hgGroup = mk((w) => { island(w, 0, -1, 0, 5, 94); for (const yy of [1, 14]) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) < 3.6) w.set(x, yy, z, B.gold!); for (let y = 2; y <= 6; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (Math.hypot(x, z) < 1.6 - (y - 2) * 0.3) w.set(x, y, z, B.sand!); }, 46, 50, 3.9, 0.05, 0.8);
  const hgGlass = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), hgMat); hgGlass.position.set(0.5, 2, 0.5); hgGroup.add(hgGlass);
  const hgPortal = portalMaterial(new THREE.Color('#fff0c8'));
  const hgDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), hgPortal.mat); hgDisc.position.set(0.5, 8, 0.5); hgGroup.add(hgDisc);
  mk((w) => { island(w, 0, 0, 0, 6, 95, B.snow!); tree(w, 0, 3, 0, 9, B.leaves!); }, 64, 30, 5.1, 0.05, 0.7);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0x9fb8ff, 0x405070, 0.7));
  const moon = new THREE.DirectionalLight(0xc8d8ff, 1.5); moon.position.set(-80, 140, 60); moon.castShadow = true; moon.shadow.mapSize.set(4096, 4096); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.05;
  const mc = moon.shadow.camera; mc.left = -110; mc.right = 110; mc.top = 110; mc.bottom = -110; mc.far = 500; scene.add(moon);
  const aurLight = new THREE.DirectionalLight(0x60ffc0, 0.9); aurLight.position.set(0, 120, -200); scene.add(aurLight);
  const sumLight = new THREE.PointLight(0xffc070, 10, 14, 1.5); sumLight.position.copy(SUM).add(new THREE.Vector3(0, 3, 2)); scene.add(sumLight);

  // ---------- aurora curtains (3 layers) ----------
  const curtains: { m: THREE.Mesh; u: { uT: { value: number }; uA: { value: number } } }[] = [];
  for (let i = 0; i < 3; i++) {
    const u = { uT: { value: 0 }, uA: { value: 1 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 260, 300, 1), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: `uniform float uT; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.z += sin(p.x * 0.006 + uT * 0.25 + ${i}.0) * 120.0 + sin(p.x * 0.019 - uT * 0.2) * 35.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uT, uA; varying vec2 vUv; void main(){ float band = smoothstep(0.0, 0.18, vUv.y) * pow(1.0 - vUv.y, 1.5); float rays = 0.55 + 0.45 * sin(vUv.x * 520.0 + uT * 1.2 + ${i * 2}.0) * sin(vUv.x * 77.0 - uT * 0.7); vec3 c = mix(vec3(0.15, 1.0, 0.6), vec3(0.7, 0.35, 1.0), smoothstep(0.2, 0.9, vUv.y)); if (${i} == 1) c = c.gbr * 0.8 + vec3(0.0, 0.2, 0.1); gl_FragColor = vec4(c * band * rays * uA * 0.9, 1.0); }` }));
    m.position.set(0, 150 + i * 30, -220 - i * 90); m.rotation.y = (i - 1) * 0.35; scene.add(m); curtains.push({ m, u });
  }

  // ---------- characters ----------
  const wren = new BlockChar(WREN), kit = new BlockChar(KIT);
  wren.root.position.set(SUM.x - 0.45, SUM.y, SUM.z); kit.root.position.set(SUM.x + 0.45, SUM.y, SUM.z);
  wren.root.rotation.y = 0.35; kit.root.rotation.y = -0.35; scene.add(wren.root, kit.root);

  const swarm = new BlockSwarm(12000); scene.add(swarm.mesh);
  const snow = new Particles(4000, 'square'); scene.add(snow.points);
  const glints = new Particles(2000, 'square'); scene.add(glints.points);
  const lanterns = Array.from({ length: 70 }, (_, i) => ({ a: i / 70 * 6.28, r: 34 + hash2(i, 1, 96) * 6, y: 44 + hash2(i, 2, 96) * 10 }));
  const bursts = [43, 44, 45, 46, 47].flatMap((n, i) => [
    { t: downbeat(n) + (n === 47 ? 0 : 0.0), p: new THREE.Vector3(-40 + i * 20, 90 + (i % 2) * 14, -60), tile: [T.gold, T.woolPink, T.woolTeal, T.woolLilac, T.gold][i]!, n: 110, r: 16 },
    { t: downbeat(n) + 0.69, p: new THREE.Vector3(40 - i * 20, 80 + (i % 2) * 10, -40), tile: [T.woolTeal, T.gold, T.woolPink, T.gold, T.woolRed][i]!, n: 90, r: 13 },
  ]);

  const dioPos = (d: Dio, t: number, o = new THREE.Vector3()) => { const a = d.a0 + (t - T0) * d.sp; return o.set(Math.cos(a) * d.r, d.y + Math.sin(t * 0.5 + d.bob) * 1.5, Math.sin(a) * d.r); };
  const hgDio = dios[3]!;
  const words: BlockWord[] = [];
  const world: World = {
    name: 'aurora', scene, t0: T0, t1: T1, cam: [],
    camAt(t: number, s: CamState) {
      const shots: [number, (o: CamState) => void][] = [
        [-1, (o) => { const k = smooth(T0, 109.64, t); o.p.set(lerp(1.5, 2.6, k), SUM.y + lerp(0.9, 2.2, k), SUM.z + lerp(4.4, 8, k)); o.l.set(SUM.x, SUM.y + lerp(2.4, 6, k), SUM.z - 10); o.fov = lerp(52, 58, k); o.roll = 0; }],
        [109.64, (o) => { const k = smooth(109.64, 112.4, t); const a = 0.6 + k * 1.4; o.p.set(Math.cos(a) * lerp(14, 26, k), SUM.y + lerp(4, 14, k), Math.sin(a) * lerp(14, 26, k)); o.l.set(SUM.x, SUM.y + 1.5, SUM.z); o.fov = 50; o.roll = 0; }],
        [112.4, (o) => { const k = smooth(112.4, 117.91, t); const hv = VIEW.vertical ? 1.55 : 1; o.p.set(lerp(-6, 6, k), 14 + lerp(56, 44, k) * hv, lerp(32, 42, k)); o.l.set(lerp(-2, 2, k), 14, lerp(38, 40, k)); o.fov = 52; o.roll = lerp(-0.1, 0.1, k); }],
        [117.91, (o) => { const d = dios[0]!; const p = dioPos(d, t); const k = smooth(117.91, 123.42, t); const fw = p.clone().setY(0).normalize(); o.p.copy(p).addScaledVector(fw, lerp(18, 10, k)).add(new THREE.Vector3(0, lerp(6, 3, k), 0)); o.l.copy(p).lerp(SUM, lerp(0.2, 0.8, k)); o.fov = 48; o.roll = 0; }],
        [123.42, (o) => { const k = smooth(123.42, 128.93, t); const a = 2.0 + k * 2.2; o.p.set(Math.cos(a) * 50, lerp(44, 54, k), Math.sin(a) * 50); o.l.set(Math.cos(a + 0.6) * 50, lerp(46, 50, k), Math.sin(a + 0.6) * 50); o.fov = 56; o.roll = -0.12; }],
        [128.93, (o) => { const k = smooth(128.93, APEX, t); const e = k * k; o.p.set(lerp(6, 10, e), SUM.y + lerp(3, 40, e), SUM.z + lerp(10, 120, e)); o.l.set(SUM.x, SUM.y + lerp(3, 30, e), SUM.z - lerp(5, 30, e)); o.fov = lerp(48, 58, e); o.roll = 0; }],
        [APEX + 2.6, (o) => { const k = smooth(APEX + 2.6, 137.6, t); o.p.set(lerp(10, 3.0, k), SUM.y + lerp(40, 2.2, k), SUM.z + lerp(120, 5.5, k)); o.l.set(SUM.x, SUM.y + lerp(30, 1.4, k), SUM.z); o.fov = lerp(58, 40, k); o.roll = 0; }],
        [137.6, (o) => { const hp = dioPos(hgDio, t).add(new THREE.Vector3(0.5 * 0.8, 8 * 0.8, 0.5 * 0.8)); const k = smooth(137.6, T1, t); const e = k * k * k; const start = new THREE.Vector3(3.0, SUM.y + 2.2, SUM.z + 5.5); o.p.copy(start).lerp(hp.clone().add(new THREE.Vector3(0, 2, 0)), e); o.p.y = lerp(start.y, hp.y + 0.6, e); o.l.copy(new THREE.Vector3(SUM.x, SUM.y + 1.4, SUM.z)).lerp(hp, smooth(137.6, 138.8, t)); o.fov = lerp(40, 60, e); o.roll = 0; }],
      ];
      let i = 0; while (i < shots.length - 1 && t >= shots[i + 1]![0]) i++;
      const A = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 50, roll: 0 }; shots[i]![1](A);
      const soft = [APEX + 2.6, 137.6];
      if (soft.includes(shots[i]![0])) { const k = smooth(shots[i]![0], shots[i]![0] + 0.8, t); if (k < 1) { const P = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 50, roll: 0 }; shots[i - 1]![1](P); A.p.lerp(P.p, 1 - k); A.l.lerp(P.l, 1 - k); A.fov = lerp(P.fov, A.fov, k); } }
      s.p.copy(A.p); s.l.copy(A.l); s.fov = A.fov; s.roll = A.roll; return s;
    },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      sky.set(SKY, t); sky.follow(camera);
      for (const c of curtains) { c.u.uT.value = t; c.u.uA.value = 1 + pulse(t, APEX, 1.2) * 1.2; }
      for (const d of dios) { dioPos(d, t, d.g.position); d.g.rotation.y = t * 0.1 + d.a0; }
      hgGlass.rotation.y = t * 0.2;
      const hug = smooth(134.5, 136.5, t);
      wren.pose({ headYaw: 0.3 + Math.sin(t * 0.4) * 0.1, headPitch: -0.35, armsUp: pulse(t, APEX, 1.5), hug: hug * 0.5 });
      kit.pose({ headYaw: -0.3 + Math.sin(t * 0.5) * 0.1, headPitch: -0.35, armsUp: pulse(t, APEX, 1.5) * 0.9, hug: hug * 0.5 });
      wren.root.position.x = SUM.x - lerp(0.45, 0.3, hug); kit.root.position.x = SUM.x + lerp(0.45, 0.3, hug);
      // the hourglass disc becomes the portal into the outro
      const pk = smooth(138.4, T1, t); hgDisc.visible = pk > 0;
      hgDisc.lookAt(camera.position); hgDisc.scale.setScalar(lerp(0.5, 3.2, pk));
      if (hgDisc.visible) { hgPortal.u.tPortal.value = env.tex(world, t); hgPortal.u.uRes.value.set(env.W, env.H); hgPortal.u.uEdgeAmt.value = 1.4 * (1 - pk); }
      swarm.begin();
      for (const w of words) w.emit(swarm, t, 0.05);
      for (const L of lanterns) { const a = L.a + t * 0.08; swarm.push([Math.cos(a) * L.r, L.y + Math.sin(t + L.a * 5) * 0.8, Math.sin(a) * L.r], T.lantern, 0.6, new THREE.Euler(0, a, 0), 2.6); }
      fireworks(t, bursts, (p, tile, sc) => swarm.push(p, tile, sc * 1.6, undefined, 3));
      swarm.end();
      snow.set({ t, c: camera.position, box: [80, 40, 80], vel: [0.6, -1.4, 0.3], a: '#ffffff', b: '#cfe0ff', size: 0.5, opacity: 0.85, glow: 1.0, px: env.H, normal: true });
      glints.set({ t, c: new THREE.Vector3(0, 60, 0), box: [300, 120, 300], vel: [0, 0.4, 0], a: '#9fffd8', b: '#d8b8ff', size: 1.4, opacity: 0.6 + pulse(t, APEX, 1) * 0.4, glow: 2, px: env.H });
    },
    post(t: number) {
      const hits = [39, 40, 41, 42, 43, 44, 45, 46, 47, 48].reduce((a, k) => a + pulse(t, downbeat(k), 7), 0);
      return { exposure: 1.15, bloom: 0.8, bloomThreshold: 0.7, halation: 0.2, vignette: 0.3, grain: 0.03, zoom: 1 + hits * 0.012, flash: pulse(t, T0, 6) * 0.5 + pulse(t, APEX, 3) * 0.45 };
    },
  };
  // ice letters in the snowfield (seen from the top-down shot)
  const flat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
  words.push(new BlockWord('ONE MORE\nTIME', { pos: new THREE.Vector3(0, 18, 45), quat: flat, scale: 1.0 }, T.gold, { in: 112.4 - 0.1, dur: 1.6, mode: 'rise', glow: 0.9, depth: 3, edgeTile: T.woolAmber, out: 123.0, outDur: 1.4 }));
  const place = (text: string, tIn: number, tile: number, edge: number, dist: number, scale: number, out: number, up = 0, right = 0, mode: 'drop' | 'pop' | 'swirl' | 'rise' = 'pop') => {
    const p = facingPose(world, tIn + 0.7, dist, right, up);
    words.push(new BlockWord(text, { pos: p.pos, quat: p.quat, scale }, tile, { in: tIn - 0.05, dur: 0.9, out, outDur: 1.0, mode, glow: 0.9, depth: 2, edgeTile: edge }));
  };
  place('STAY', 107.28, T.glow, T.gold, 16, 0.24, 109.5, 3.6, 0, 'drop');
  place('HOLD ON', 120.66, T.woolPink, T.woolRed, 20, 0.22, 123.2, 2.5, 0, 'swirl');
  place('AGAIN', 126.18, T.aurora, T.woolTeal, 22, 0.3, 128.7, 2, 0, 'pop');
  words.push(new BlockWord('YOU GOT ME', { pos: new THREE.Vector3(SUM.x, SUM.y + 44, SUM.z - 26), scale: 1.7 }, T.gold, { in: APEX - 0.25, dur: 0.9, mode: 'swirl', glow: 1.0, depth: 3, edgeTile: T.woolAmber, out: 136.8, outDur: 1.6 }));
  place('ALWAYS', 137.2, T.glow, T.gold, 7, 0.07, 139.4, 1.1, -0.2, 'rise');
  return world;
}
