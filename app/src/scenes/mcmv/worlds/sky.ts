// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// World 3–4 (30.12 → 61.4 s): out of the map into a golden-hour ring of floating islands. Wren and Kit ride a cart on a
// looping rail and ride THROUGH block words that assemble above the track; fireworks on the downbeats. In the quiet
// break the camera pulls back: the whole world sits inside a giant hourglass in a starry void. It flips, and the
// camera dives into the glowing neck (portal to the next world).
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../lib/voxel';
import { T } from '../lib/atlas';
import { BlockChar, WREN, KIT } from '../lib/chars';
import { BlockWord } from '../lib/words';
import { Sky, lerpLook, Particles, Clouds, fireworks, type SkyLook } from '../lib/env';
import { island, tree, hash2 } from '../lib/build';
import { type World, type Env, type CamState, smooth, clamp01, lerp, pulse, portalMaterial, downbeat } from '../lib/core';

const GOLD: SkyLook = { top: '#2f62c9', mid: '#ff9f6e', horizon: '#ffc985', sun: '#fff0c0', sunDir: new THREE.Vector3(-0.6, 0.12, -0.8), sunSize: 0.05, stars: 0 };
const NIGHT: SkyLook = { top: '#05071a', mid: '#141a46', horizon: '#3a2f6e', sun: '#dfe8ff', sunDir: new THREE.Vector3(0.4, 0.5, -0.8), sunSize: 0.03, stars: 1, moon: true };
const T0 = 30.12, PULL = 48.0, FLIP = 60.02, T1 = 61.4;

// rail loop
const railPos = (s: number, o = new THREE.Vector3()) => {
  const a = s * Math.PI * 2;
  const R = 40 + 9 * Math.sin(a * 3 + 0.6);
  return o.set(Math.cos(a) * R, 31 + 7 * Math.sin(a * 2) + 2.5 * Math.sin(a * 5), Math.sin(a) * R);
};
// cart progress: one loop + a bit, pushing on the downbeats
function cartS(t: number) {
  const u = (t - T0) / (PULL + 2 - T0);
  let s = u * 1.12;
  for (let n = 11; n <= 17; n++) s += 0.006 * smooth(downbeat(n) - 0.35, downbeat(n) + 0.25, t);
  return s;
}

export function buildSky(): World {
  const scene = new THREE.Scene();
  const sky = new Sky(1600); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0xffc985, 160, 650);
  const pivot = new THREE.Group(); pivot.position.y = 85; scene.add(pivot);
  const content = new THREE.Group(); content.position.y = -85; pivot.add(content);

  // ---------- islands ----------
  const W = new VoxelWorld();
  const isl: [number, number, number, number][] = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.3, R = i % 2 ? 62 : 22;
    isl.push([Math.round(Math.cos(a) * R), Math.round(22 + hash2(i, 3) * 16), Math.round(Math.sin(a) * R), 6 + Math.round(hash2(i, 5) * 6)]);
  }
  isl.push([0, 18, 0, 14]);
  isl.forEach(([x, y, z, r], i) => {
    const top = island(W, x, y, z, r, 70 + i);
    for (let k = 0; k < Math.floor(r / 3); k++) {
      const tx = x + Math.round((hash2(i, k, 1) - 0.5) * r * 1.1), tz = z + Math.round((hash2(i, k, 2) - 0.5) * r * 1.1);
      let ty = top + 3; while (ty > y - 3 && !W.has(tx, ty, tz)) ty--;
      if (ty > y - 3 && W.get(tx, ty, tz) !== B.water) tree(W, tx, ty + 1, tz, i * 10 + k, (i + k) % 3 === 0 ? B.blossom! : B.leaves!);
    }
    // waterfall off one edge
    if (i % 3 === 0) { const wx = x + r - 1; for (let yy = y - 12; yy <= y + 2; yy++) W.set(wx, yy, z, B.water!); }
  });
  // the central island's giant blossom tree
  for (let y = 20; y < 34; y++) for (let dx = 0; dx < 2; dx++) for (let dz = 0; dz < 2; dz++) W.set(dx, y, dz, B.log!);
  for (let x = -9; x <= 10; x++) for (let y = 30; y <= 40; y++) for (let z = -9; z <= 10; z++) {
    const d = Math.hypot(x - 0.5, (y - 35) * 1.4, z - 0.5);
    if (d < 9 - hash2(x, z, y) * 2.5 && !W.has(x, y, z)) W.set(x, y, z, B.blossom!);
  }
  // rail supports (pillars down from the track every so often)
  const tmp = new THREE.Vector3();
  for (let i = 0; i < 40; i++) { railPos(i / 40, tmp); const x = Math.round(tmp.x), z = Math.round(tmp.z); for (let y = Math.round(tmp.y) - 1; y > Math.round(tmp.y) - 7; y--) W.set(x, y, z, B.log!); }
  W.U.uBO.value.set(0, 30, 0);
  content.add(W.build());

  // ---------- rail (smooth instanced sleepers + two steel rails) ----------
  const NSEG = 900;
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.14, 0.32), new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.9 }), NSEG);
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 1.0), new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.8, roughness: 0.35 }), NSEG * 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3();
  const frameAt = (s: number) => {
    railPos(s, a); railPos(s + 0.0005, b);
    const fw = b.clone().sub(a).normalize(), rt = new THREE.Vector3().crossVectors(fw, up).normalize(), u2 = new THREE.Vector3().crossVectors(rt, fw);
    const bank = Math.sin(s * Math.PI * 6) * 0.25;
    rt.applyAxisAngle(fw, bank); u2.applyAxisAngle(fw, bank);
    return { p: a.clone(), fw, rt, up: u2 };
  };
  for (let i = 0; i < NSEG; i++) {
    const f = frameAt(i / NSEG);
    const basis = new THREE.Matrix4().makeBasis(f.rt, f.up, f.fw.clone().negate());
    q.setFromRotationMatrix(basis);
    m4.compose(f.p, q, new THREE.Vector3(1, 1, 1)); sleepers.setMatrixAt(i, m4);
    const segLen = (2 * Math.PI * 40) / NSEG * 1.15;
    for (let side = -1; side <= 1; side += 2) { m4.compose(f.p.clone().addScaledVector(f.rt, side * 0.55).addScaledVector(f.up, 0.12), q, new THREE.Vector3(1, 1, segLen)); rails.setMatrixAt(i * 2 + (side + 1) / 2, m4); }
  }
  sleepers.castShadow = rails.castShadow = true; sleepers.receiveShadow = true;
  content.add(sleepers, rails);

  // ---------- cart + riders ----------
  const cart = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.85 }), iron = new THREE.MeshStandardMaterial({ color: 0x5b6068, metalness: 0.6, roughness: 0.4 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.castShadow = true; cart.add(me); };
  box(1.6, 0.12, 2.4, 0, 0.35, 0, wood); box(0.12, 0.7, 2.4, -0.8, 0.7, 0, wood); box(0.12, 0.7, 2.4, 0.8, 0.7, 0, wood); box(1.6, 0.7, 0.12, 0, 0.7, 1.2, wood); box(1.6, 0.7, 0.12, 0, 0.7, -1.2, wood);
  for (const [x, z] of [[-0.75, 0.8], [0.75, 0.8], [-0.75, -0.8], [0.75, -0.8]]) box(0.14, 0.4, 0.4, x!, 0.22, z!, iron);
  const lanternC = new THREE.PointLight(0xffc070, 3, 9, 1.4); lanternC.position.set(0, 1.6, -1.3); cart.add(lanternC);
  const wren = new BlockChar(WREN), kit = new BlockChar(KIT);
  wren.root.position.set(-0.38, 0.42, 0.2); kit.root.position.set(0.38, 0.42, 0.2);
  wren.root.rotation.y = kit.root.rotation.y = Math.PI; // face forward (-z of cart = travel dir)
  cart.add(wren.root, kit.root);
  content.add(cart);

  // ---------- hourglass (built at 4× block scale around the island world) ----------
  const HG = new VoxelWorld();
  const shell = (cy: number, R: number, dir: 1 | -1) => {
    for (let y = 0; y <= 26; y++) {
      const k = y / 26, r = Math.round(R * Math.sin(Math.acos(1 - k * 2 * 0.98)) + 2);
      const yy = cy + dir * (y - 13);
      for (let i = 0; i < Math.max(24, r * 7); i++) { const ang = (i / Math.max(24, r * 7)) * Math.PI * 2; HG.set(Math.round(Math.cos(ang) * r), yy, Math.round(Math.sin(ang) * r), B.glass!); }
    }
  };
  void shell;
  for (const yy of [-10, 48]) for (let x = -30; x <= 30; x++) for (let z = -30; z <= 30; z++) if (Math.hypot(x, z) < 30) HG.set(x, yy, z, B.gold!);
  for (const [x, z] of [[-27, -9], [27, 9], [-9, 27], [9, -27]]) for (let y = -9; y <= 47; y++) HG.set(x!, y, z!, B.log!);
  // sand in the top bulb (gold blocks), shrinking as it runs down
  const sand = new VoxelWorld();
  for (let y = 22; y <= 34; y++) { const r = Math.round(Math.min(22, (y - 20) * 2.2)); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.hypot(x, z) <= r) sand.set(x, y, z, B.sand!); }
  HG.U.uBO.value.set(0, 19, 0); HG.U.uBS.value = 9; HG.U.uBH.value = -30; HG.U.uBJ.value = 1.2;
  sand.U.uBO.value.set(0, 34, 0); sand.U.uBS.value = 8; sand.U.uBH.value = 25; sand.U.uBJ.value = 1.0;
  const hourglass = new THREE.Group(); hourglass.add(HG.build(new THREE.Vector3(), false)); const sandMesh = sand.build(); hourglass.add(sandMesh);
  // smooth glass: stepped (voxel-silhouette) lathe with a fresnel rim shader
  const prof: THREE.Vector2[] = [];
  for (let y = -10; y <= 48; y += 1) { const bulb = (c: number) => { const k = Math.abs(y - c) / 13; return k > 1 ? 0 : 26 * Math.sqrt(1 - k * k); }; const r = Math.max(bulb(4), bulb(34), 2 + Math.max(0, 6 - Math.abs(y - 19)) * 0 + (Math.abs(y - 19) < 4 ? 2 + Math.abs(y - 19) : 0)); const rr = Math.max(2, Math.round(r)); prof.push(new THREE.Vector2(rr, y), new THREE.Vector2(rr, y + 1)); }
  const glassU = { uOp: { value: 0 }, uTint: { value: new THREE.Color('#cfe8ff') } };
  const glassMat = new THREE.ShaderMaterial({ uniforms: glassU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uOp; uniform vec3 uTint; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.5); gl_FragColor = vec4(uTint * (0.06 + f * 0.9) * uOp, 1.0); }' });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), glassMat); glass.renderOrder = 3; hourglass.add(glass);
  hourglass.scale.setScalar(4); hourglass.position.set(0, 9, 0); content.add(hourglass);
  const neck = portalMaterial(new THREE.Color('#ffe9b0'));
  const neckMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 40), neck.mat); neckMesh.position.set(0, 85, 0); content.add(neckMesh);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xd8e4ff, 0xb08a60, 1.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd29a, 3.0); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  const sc = sun.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 80; sc.bottom = -80; sc.far = 500; scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xffc0d0, 1.1); scene.add(fill, fill.target);

  // ---------- words ridden through, fireworks, particles ----------
  const swarm = new BlockSwarm(9000); content.add(swarm.mesh);
  const words: BlockWord[] = [];
  const arch = (text: string, tWord: number, tile: number, edge: number, scale = 0.42) => {
    // place above the track where the cart will be at tWord, facing the oncoming cart
    const s = cartS(tWord), f = frameAt(s);
    const basis = new THREE.Matrix4().makeBasis(f.rt.clone().negate(), f.up, f.fw.clone().negate());
    const quat = new THREE.Quaternion().setFromRotationMatrix(basis);
    const w = new BlockWord(text, { pos: f.p.clone().addScaledVector(f.up, 7.5), quat, scale: scale * 1.2 }, tile, { in: tWord - 3.3, dur: 1.0, out: tWord - 0.05, outDur: 1.0, mode: 'swirl', glow: 0.5, depth: 2, edgeTile: edge });
    words.push(w);
  };
  arch('ONE MORE\nTIME', 32.46, T.gold, T.woolAmber, 0.4);
  arch('HOLD ON', 37.97, T.woolPink, T.woolRed, 0.45);
  arch('AROUND', 41.2, T.woolTeal, T.woolNavy, 0.45);
  arch('AGAIN', 46.24, T.gold, T.woolAmber, 0.55);
  const turn = new BlockWord('TURN IT\nOVER', { pos: new THREE.Vector3(0, 172, 140), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0)), scale: 3.2 }, T.glow, { in: 53.0, dur: 1.6, out: FLIP - 0.1, outDur: 1.2, mode: 'drop', glow: 1.0, depth: 2, edgeTile: T.gold });
  const bursts = [11, 12, 13, 14, 15, 16].map((n, i) => ({ t: downbeat(n), p: railPos(cartS(downbeat(n)) + 0.06, new THREE.Vector3()).add(new THREE.Vector3((i % 2 ? 1 : -1) * 10, 18 + i * 2, 0)), tile: [T.woolPink, T.gold, T.woolTeal, T.woolLilac, T.gold, T.woolRed][i]!, n: 90, r: 10 }));
  const petals = new Particles(2200, 'petal'); scene.add(petals.points);
  const sparks = new Particles(2000, 'square'); scene.add(sparks.points);
  const clouds = new Clouds(140, 170, 8); content.add(clouds.mesh);

  const cartObj = { p: new THREE.Vector3() };
  const world: World = {
    name: 'sky', scene, t0: T0, t1: T1, cam: [],
    camAt(t: number, s: CamState) {
      const sc0 = cartS(Math.max(t, T0)), f = frameAt(sc0); cartObj.p.copy(f.p);
      if (t < T0 + 1.6) { // coming down out of the map, looking down, then levelling out behind the cart
        const k = smooth(T0 - 1.8, T0 + 1.6, t);
        const hi = f.p.clone().add(new THREE.Vector3(0, lerp(120, 9, Math.pow(k, 0.7)), 0)).addScaledVector(f.fw, -lerp(0.5, 7, k));
        s.p.copy(hi); s.l.copy(f.p).addScaledVector(f.fw, lerp(0, 6, k)); s.fov = lerp(55, 50, k); s.roll = lerp(0.6, 0, k); return s;
      }
      // shot list, blended
      const shots: [number, (o: CamState) => void][] = [
        [T0 + 1.6, (o) => { o.p.copy(f.p).addScaledVector(f.fw, -7).addScaledVector(f.up, 3.2).addScaledVector(f.rt, 1.2); o.l.copy(f.p).addScaledVector(f.fw, 8).addScaledVector(f.up, 2); o.fov = 52; o.roll = 0; }],
        [35.22, (o) => { o.p.copy(f.p).addScaledVector(f.fw, 4.2).addScaledVector(f.up, 1.6).addScaledVector(f.rt, -1.6); o.l.copy(f.p).addScaledVector(f.up, 1.2); o.fov = 42; o.roll = 0; }],
        [37.97 - 1.4, (o) => { o.p.copy(f.p).addScaledVector(f.fw, -6.5).addScaledVector(f.up, 2.6); o.l.copy(f.p).addScaledVector(f.fw, 12).addScaledVector(f.up, 4); o.fov = 56; o.roll = 0; }],
        [39.4, (o) => { const ang = (t - 39.4) * 0.25; o.p.set(Math.cos(ang + 2) * 95, 62, Math.sin(ang + 2) * 95); o.l.set(0, 28, 0); o.fov = 42; o.roll = 0; }],
        [41.2 - 1.2, (o) => { o.p.copy(f.p).addScaledVector(f.fw, -6).addScaledVector(f.up, 2.4).addScaledVector(f.rt, -1); o.l.copy(f.p).addScaledVector(f.fw, 12).addScaledVector(f.up, 4); o.fov = 58; o.roll = 0.04; }],
        [42.6, (o) => { o.p.copy(f.p).addScaledVector(f.rt, 7).addScaledVector(f.up, -2.5).addScaledVector(f.fw, 2); o.l.copy(f.p).addScaledVector(f.up, 1); o.fov = 46; o.roll = -0.08; }],
        [46.24 - 1.6, (o) => { o.p.copy(f.p).addScaledVector(f.fw, -6.5).addScaledVector(f.up, 2.8); o.l.copy(f.p).addScaledVector(f.fw, 12).addScaledVector(f.up, 4.5); o.fov = 56; o.roll = 0; }],
        [PULL - 0.6, (o) => { const k = smooth(PULL - 0.6, FLIP - 1.0, t); const e = 1 - Math.pow(1 - k, 2.2); o.p.set(lerp(f.p.x + 8, 40, e), lerp(f.p.y + 6, 60, e), lerp(f.p.z + 8, 520, e)); o.l.set(lerp(f.p.x, 0, e), lerp(f.p.y, 50, e), lerp(f.p.z, 0, e)); o.fov = lerp(50, 46, e); o.roll = 0; }],
        [FLIP - 0.4, (o) => { const k = smooth(FLIP + 0.2, T1, t); const e = k * k * k; o.p.set(lerp(40, 0, e), lerp(60, 85, e), lerp(520, 2.0, e)); o.l.set(0, lerp(50, 85, e), lerp(0, -10, e)); o.fov = lerp(46, 70, e); o.roll = 0; }],
      ];
      let i = 0; while (i < shots.length - 1 && t >= shots[i + 1]![0]) i++;
      const A = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 50, roll: 0 }; shots[i]![1](A);
      // short blend from previous shot (0.5 s) so shot changes feel like camera moves, except on hard downbeat cuts
      const hard = [35.22, 39.4, 42.6].includes(shots[i]![0]);
      if (i > 0 && !hard) { const k = smooth(shots[i]![0], shots[i]![0] + 0.7, t); if (k < 1) { const P = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 50, roll: 0 }; shots[i - 1]![1](P); A.p.lerp(P.p, 1 - k); A.l.lerp(P.l, 1 - k); A.fov = lerp(P.fov, A.fov, k); A.roll = lerp(P.roll, A.roll, k); } }
      s.p.copy(A.p); s.l.copy(A.l); s.fov = A.fov; s.roll = A.roll;
      return s;
    },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      const night = smooth(PULL, 54, t);
      const look = lerpLook(GOLD, NIGHT, night);
      sky.set(look, t); sky.follow(camera);
      const fog = scene.fog as THREE.Fog; fog.color.set(look.horizon); fog.near = lerp(160, 600, night); fog.far = lerp(650, 2400, night);
      sun.intensity = lerp(3.0, 0.9, night); sun.color.set(night > 0.5 ? 0xbcc8ff : 0xffd29a); hemi.intensity = lerp(1.0, 0.45, night);
      sun.position.copy(cartObj.p).add(tmp.set(-60, 50, -70)); sun.target.position.copy(cartObj.p);
      fill.position.copy(camera.position).add(tmp.set(6, 8, 10)); fill.target.position.copy(cartObj.p);
      // flip: the whole content group turns over around the neck
      const fk = smooth(FLIP - 0.3, FLIP + 1.0, t), fe = fk < 0.5 ? 4 * fk * fk * fk : 1 - Math.pow(-2 * fk + 2, 3) / 2;
      pivot.rotation.z = Math.PI * fe;
      glassU.uOp.value = smooth(PULL + 0.5, PULL + 4, t); glass.visible = glassU.uOp.value > 0.001;
      HG.U.uBT.value = (t - PULL - 0.3) * 1.4; sand.U.uBT.value = (t - PULL - 2.0) * 1.6; hourglass.children[0]!.visible = t > PULL; sandMesh.visible = t > PULL + 1.5;
      // cart
      const s = cartS(Math.max(t, T0)), f = frameAt(s);
      const basis = new THREE.Matrix4().makeBasis(f.rt, f.up, f.fw.clone().negate());
      cart.position.copy(f.p).addScaledVector(f.up, 0.15); cart.quaternion.setFromRotationMatrix(basis);
      const cheer = pulse(t, downbeat(12), 2) + pulse(t, downbeat(14), 2) + pulse(t, downbeat(16), 2);
      wren.pose({ sit: 1, armsUp: Math.min(1, cheer * 1.4), headYaw: Math.sin(t * 0.7) * 0.2, bob: Math.sin(t * 9) * 0.01 });
      kit.pose({ sit: 1, armsUp: Math.min(1, cheer * 1.2), headYaw: -0.25 + Math.sin(t * 0.6) * 0.15, bob: Math.sin(t * 9 + 1) * 0.01 });
      // neck portal opens during the dive
      neckMesh.visible = t > FLIP + 0.2;
      neckMesh.scale.setScalar(lerp(3, 60, Math.pow(smooth(FLIP + 0.2, T1, t), 2)));
      if (neckMesh.visible) { neck.u.tPortal.value = env.tex(world, t); neck.u.uRes.value.set(env.W, env.H); neck.u.uEdgeAmt.value = 0.8; }
      // blocks
      swarm.begin();
      for (const w of words) w.emit(swarm, t, 0.04);
      turn.emit(swarm, t);
      fireworks(t, bursts, (p, tile, sc2) => swarm.push(p, tile, sc2, undefined, 2.5));
      swarm.end();
      clouds.update(t, 1.5, new THREE.Color(look.horizon).lerp(new THREE.Color('#ffffff'), 0.6));
      petals.set({ t, c: cartObj.p, box: [50, 24, 50], vel: [2.4, -1.0, 0.8], a: '#f7b6cf', b: '#ffe2ec', size: 1.0, opacity: 1 - night, normal: true, px: env.H, swirl: 2 });
      sparks.set({ t, c: camera.position, box: [80, 50, 80], vel: [0, 0.5, 0], a: '#ffe7a8', b: '#ffffff', size: 0.5, opacity: 0.5 + night * 0.5, glow: 1.5, px: env.H });
      void clamp01;
    },
    post(t: number) {
      const hits = [11, 12, 13, 14, 15, 16].reduce((a2, n) => a2 + pulse(t, downbeat(n), 7), 0);
      return { exposure: 1.1, bloom: 0.6, bloomThreshold: 0.8, halation: 0.15, vignette: 0.28, grain: 0.025, zoom: 1 + hits * 0.015, flash: pulse(t, T0, 6) * 0.35 + pulse(t, FLIP, 5) * 0.15 };
    },
  };
  return world;
}
