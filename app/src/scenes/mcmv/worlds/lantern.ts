// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// World 5 (61.4 → 84.83 s): out of the hourglass neck into a dusk river valley that REBUILDS in reverse (blocks rise
// back into place). Wren and Kit drift in a boat; paper lanterns are released and rise; the camera follows one up
// through the clouds into a night sky where the lanterns spell words. The big square moon becomes the portal into the
// clock face of the next world.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../lib/voxel';
import { T } from '../lib/atlas';
import { BlockChar, WREN, KIT } from '../lib/chars';
import { BlockWord } from '../lib/words';
import { Sky, lerpLook, Particles, Clouds, waterMaterial, type SkyLook } from '../lib/env';
import { column, tree, cottage, lamp, fbm, hash2 } from '../lib/build';
import { type World, type Env, type CamState, smooth, lerp, pulse, portalMaterial, facingPose } from '../lib/core';

const DUSK: SkyLook = { top: '#22306e', mid: '#c0608a', horizon: '#ff9a6a', sun: '#ffc78a', sunDir: new THREE.Vector3(0.1, 0.03, 1), sunSize: 0.05, stars: 0.25 };
const NIGHT: SkyLook = { top: '#040616', mid: '#0e1440', horizon: '#26306a', sun: '#f4f1ff', sunDir: new THREE.Vector3(0, 0.32, 1), sunSize: 0.0, stars: 1 };
const T0 = 61.4, RELEASE = 65.04, UP = 73.81, ABOVE = 76.56, T1 = 84.83;
const riverX = (z: number) => Math.sin(z * 0.035) * 9 + Math.sin(z * 0.011) * 6;
const boatZ = (t: number) => 6 + (t - 59) * 1.15;
const ground = (x: number, z: number) => { const d = Math.abs(x - riverX(z)); return d < 4.5 ? 0 : Math.min(26, (d - 4.5) * 0.42 + fbm(x * 0.06, z * 0.06, 21) * 8 + (d > 22 ? (d - 22) * 0.5 : 0)) + 1; };

export function buildLantern(): World {
  const scene = new THREE.Scene();
  const sky = new Sky(1600); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0xff9a6a, 50, 260);

  // ---------- valley ----------
  const W = new VoxelWorld();
  for (let z = -30; z <= 150; z++) for (let x = -56; x <= 56; x++) {
    const d = Math.abs(x - riverX(z));
    if (d < 4.5) { W.set(x, -1, z, B.sand!); continue; }
    const h = Math.round(Math.min(26, (d - 4.5) * 0.42 + fbm(x * 0.06, z * 0.06, 21) * 8 + (d > 22 ? (d - 22) * 0.5 : 0)));
    const top = h <= 0 ? B.sand! : hash2(x, z, 31) > 0.97 ? B.flowersR! : hash2(x, z, 32) > 0.97 ? B.flowersY! : B.grass!;
    column(W, x, z, h, top, B.dirt!, 3, Math.max(-1, h - 5));
  }
  // houses with lantern strings on both banks, trees
  for (let i = 0; i < 14; i++) {
    const z = -10 + i * 11, side = i % 2 ? 1 : -1, x = Math.round(riverX(z) + side * (9 + hash2(i, 7) * 6));
    let y = 30; while (y > -2 && !W.has(x + 2, y, z + 2)) y--;
    cottage(W, x, y, z, 6, 5, 3, { door: 3, roof: i % 3 ? B.roof! : B.woolNavy!, windows: [[1, 0, 'z'], [4, 0, 'z']] });
    lamp(W, x - side * 2, y + 1, z + 6, 3);
  }
  for (let i = 0; i < 90; i++) {
    const z = Math.round(-25 + hash2(i, 1, 41) * 170), x = Math.round((hash2(i, 2, 41) - 0.5) * 108);
    if (Math.abs(x - riverX(z)) < 8) continue;
    let y = 30; while (y > -2 && !W.has(x, y, z)) y--;
    if (W.get(x, y, z) === B.grass || W.get(x, y, z) === B.flowersR || W.get(x, y, z) === B.flowersY) tree(W, x, y + 1, z, i, i % 3 === 0 ? B.blossom! : B.leaves!);
  }
  W.U.uBO.value.set(riverX(10), -2, 10); W.U.uBS.value = 16; W.U.uBH.value = -22; W.U.uBJ.value = 0.8; W.U.uBD.value = 0.7;
  const valley = W.build(new THREE.Vector3(), false); scene.add(valley);
  const water = waterMaterial(); water.u.uDeep.value.set('#1b2f66'); water.u.uShallow.value.set('#3b5fa8');
  const river = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), water.mat); river.rotation.x = -Math.PI / 2; river.position.set(0, -0.15, 60); scene.add(river);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xa8b4ff, 0x6a4060, 0.75); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xff9c70, 1.8); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  const sc = sun.shadow.camera; sc.left = -50; sc.right = 50; sc.top = 50; sc.bottom = -50; sc.far = 400; scene.add(sun, sun.target);
  const boatGlow = new THREE.PointLight(0xffb060, 6, 14, 1.4); scene.add(boatGlow);

  // ---------- boat + riders ----------
  const boat = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.85 });
  const bx = (w: number, h: number, d: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.castShadow = true; boat.add(m); };
  bx(1.8, 0.15, 3.2, 0, 0.1, 0); bx(0.15, 0.5, 3.2, -0.9, 0.35, 0); bx(0.15, 0.5, 3.2, 0.9, 0.35, 0); bx(1.8, 0.5, 0.15, 0, 0.35, 1.6); bx(1.2, 0.5, 0.15, 0, 0.35, -1.75); bx(0.6, 0.5, 0.15, 0, 0.35, -2.0);
  const wren = new BlockChar(WREN), kit = new BlockChar(KIT);
  wren.root.position.set(-0.42, 0.18, 0.1); kit.root.position.set(0.42, 0.18, -0.1); wren.root.rotation.y = 0.25; kit.root.rotation.y = -0.25;
  boat.add(wren.root, kit.root); scene.add(boat);

  // ---------- lanterns ----------
  const N = 260;
  const lan = Array.from({ length: N }, (_, i) => {
    const z = boatZ(RELEASE) - 20 + hash2(i, 1, 51) * 70;
    return { x: riverX(z) + (hash2(i, 2, 51) - 0.5) * 7, z, rel: RELEASE + hash2(i, 3, 51) * 6, sp: 1.2 + hash2(i, 4, 51) * 1.4, ph: hash2(i, 5, 51) * 6.28 };
  });
  const hero = { x: riverX(boatZ(UP)) + 0.3, z: boatZ(UP) - 0.4 };
  const heroPos = (t: number, o = new THREE.Vector3()) => o.set(hero.x + Math.sin(t * 0.7) * 0.6, 1.4 + Math.max(0, t - (UP - 1.2)) * 6.5 + Math.pow(Math.max(0, t - UP), 2) * 0.6, hero.z + Math.cos(t * 0.6) * 0.5);
  const swarm = new BlockSwarm(6000); scene.add(swarm.mesh);
  const clouds = new Clouds(260, 500, 70); scene.add(clouds.mesh);
  const fire = new Particles(1500, 'round'); scene.add(fire.points);
  const stars = new Particles(1500, 'square'); scene.add(stars.points);

  // ---------- moon → clock-face portal ----------
  const moonC = document.createElement('canvas'); moonC.width = moonC.height = 16; const mg = moonC.getContext('2d')!;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = hash2(x, y, 77) > 0.8 ? '#d8d6ea' : '#f6f4ff'; mg.fillStyle = c; mg.fillRect(x, y, 1, 1); }
  const moonTex = new THREE.CanvasTexture(moonC); moonTex.magFilter = THREE.NearestFilter; moonTex.colorSpace = THREE.SRGBColorSpace;
  const portal = portalMaterial(new THREE.Color('#fff4d0'));
  const moonMat = new THREE.MeshBasicMaterial({ map: moonTex, color: new THREE.Color(2.2, 2.2, 2.4), fog: false });
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), moonMat); scene.add(moon);
  const moonP = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), portal.mat); scene.add(moonP);
  const MOON = new THREE.Vector3(hero.x, 230, hero.z + 420);

  const words: BlockWord[] = [];
  const world: World = {
    name: 'lantern', scene, t0: T0, t1: T1, cam: [],
    camAt(t: number, s: CamState) {
      const bz = boatZ(t), bxp = riverX(bz);
      const shots: [number, (o: CamState) => void][] = [
        [-1, (o) => { o.p.set(riverX(bz - 9) - 1.5, 3.2 + Math.max(0, T0 - t) * 3, bz - 9); o.l.set(bxp, 1.2, bz + 4); o.fov = 48; o.roll = 0; }],
        [RELEASE - 0.6, (o) => { const u = t - RELEASE; o.p.set(bxp + 1.6, 2.2 + u * 0.75, bz - 6.5 + u * 0.3); o.l.set(bxp, 2.6 + u * 1.25, bz + 6); o.fov = 52; o.roll = 0; }],
        [69.84, (o) => { o.p.set(bxp - 0.9, 1.75, bz + 3.6); o.l.set(bxp + 0.1, 1.35, bz); o.fov = 42; o.roll = 0; }],
        [UP - 1.2, (o) => { const h = heroPos(t); o.p.set(h.x + 3.2, h.y - 1.0 + Math.max(0, t - UP) * 0.2, h.z - 3.2); o.l.copy(h).add(new THREE.Vector3(0, 1.2, 0)); o.fov = 46; o.roll = 0; }],
        [ABOVE, (o) => { const h = heroPos(t); const k = smooth(ABOVE, 80.5, t); o.p.set(h.x + lerp(3.2, 0, k), h.y - lerp(1, 6, k), h.z - lerp(3.2, 26, k)); o.l.copy(h).lerp(MOON, k * 0.6); o.fov = lerp(46, 52, k); o.roll = 0; }],
        [82.0, (o) => { const h = heroPos(80.5); const k = smooth(82.0, T1, t); const e = k * k * k; const base = new THREE.Vector3(h.x, h.y - 6, h.z - 26); o.p.copy(base).lerp(MOON, e * 0.985); o.l.copy(MOON); o.fov = lerp(52, 40, e); o.roll = 0; }],
      ];
      let i = 0; while (i < shots.length - 1 && t >= shots[i + 1]![0]) i++;
      const A = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 50, roll: 0 }; shots[i]![1](A);
      const hard = [69.84].includes(shots[i]![0]);
      if (i > 0 && !hard) { const k = smooth(shots[i]![0], shots[i]![0] + 0.9, t); if (k < 1) { const P = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 50, roll: 0 }; shots[i - 1]![1](P); A.p.lerp(P.p, 1 - k); A.l.lerp(P.l, 1 - k); A.fov = lerp(P.fov, A.fov, k); } }
      if (t < UP) A.p.y = Math.max(A.p.y, ground(A.p.x, A.p.z) + 1.4);
      s.p.copy(A.p); s.l.copy(A.l); s.fov = A.fov; s.roll = A.roll; return s;
    },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      const night = smooth(UP - 1, ABOVE + 1.5, t);
      const look = lerpLook(DUSK, NIGHT, night);
      sky.set(look, t); sky.follow(camera);
      const fog = scene.fog as THREE.Fog; fog.color.set(look.horizon); fog.near = lerp(50, 300, night); fog.far = lerp(260, 1400, night);
      const bz = boatZ(t), bxp = riverX(bz);
      sun.position.set(bxp + 20, 30, bz + 80); sun.target.position.set(bxp, 0, bz); sun.intensity = lerp(1.8, 0.2, night); hemi.intensity = lerp(0.75, 0.4, night);
      water.u.uT.value = t; water.u.uSky.value.set(look.horizon); water.u.uSunDir.value.copy(look.sunDir);
      W.U.uBT.value = (t - (T0 - 1.6)) * 1.0;
      boat.position.set(bxp, 0.05 + Math.sin(t * 1.3) * 0.04, bz); boat.rotation.y = Math.atan2(riverX(bz + 1) - bxp, 1) + Math.sin(t * 0.9) * 0.04; boat.rotation.z = Math.sin(t * 1.1) * 0.03;
      boatGlow.position.set(bxp, 1.6, bz); boatGlow.intensity = 6 * (1 - night);
      const look2 = pulse(t, 69.84, 0.6);
      wren.pose({ sit: 1, headYaw: 0.4 * look2 + Math.sin(t * 0.5) * 0.1, headPitch: -0.2, reach: smooth(RELEASE - 0.4, RELEASE, t) * (1 - smooth(RELEASE + 0.6, RELEASE + 1.4, t)) });
      kit.pose({ sit: 1, headYaw: -0.3 + Math.sin(t * 0.4) * 0.1, headPitch: t > UP - 1.2 ? -0.6 : -0.1 });
      // lanterns: float on the water, then rise after their release time
      swarm.begin();
      const v = new THREE.Vector3(), e = new THREE.Euler();
      for (const L of lan) {
        const up = Math.max(0, t - L.rel);
        v.set(L.x + Math.sin(t * 0.6 + L.ph) * 0.4 + up * 0.15, 0.25 + up * L.sp + Math.pow(up, 1.6) * 0.15, L.z + Math.cos(t * 0.5 + L.ph) * 0.4 + up * 0.35);
        e.set(0, t * 0.3 + L.ph, Math.sin(t + L.ph) * 0.1);
        swarm.push(v, T.lantern, 0.5, e, 2.4);
      }
      if (t > UP - 3) swarm.push(heroPos(t), T.lantern, 0.6, new THREE.Euler(0, t * 0.4, 0), 3.0);
      for (const w of words) w.emit(swarm, t, 0.06);
      swarm.end();
      clouds.update(t, 1.2, new THREE.Color(look.mid).lerp(new THREE.Color(look.horizon), 0.5).multiplyScalar(lerp(1.1, 0.55, night)));
      fire.set({ t, c: new THREE.Vector3(bxp, 3, bz + 6), box: [30, 8, 40], vel: [0.2, 0.4, 0.2], a: '#ffcf70', b: '#ff9a50', size: 0.35, opacity: 0.9 * (1 - night), glow: 2, px: env.H });
      stars.set({ t, c: camera.position, box: [200, 120, 200], vel: [0, 0.2, 0], a: '#dfe6ff', b: '#ffffff', size: 0.9, opacity: night, glow: 1.6, px: env.H });
      // moon / portal
      const toMoon = MOON.clone().sub(camera.position).normalize();
      moon.position.copy(MOON); moon.lookAt(camera.position); moonP.position.copy(MOON).addScaledVector(toMoon, -0.5); moonP.lookAt(camera.position);
      const ms = 46; moon.scale.setScalar(ms); moonP.scale.setScalar(ms);
      moon.visible = night > 0.02; moonMat.color.setScalar(2.4 * night);
      const pk = smooth(82.6, 84.0, t);
      moonP.visible = pk > 0;
      if (moonP.visible) { portal.u.tPortal.value = env.tex(world, t); portal.u.uRes.value.set(env.W, env.H); portal.u.uOpacity.value = pk; portal.u.uEdgeAmt.value = 1.2 * (1 - pk * 0.6); }
    },
    post(t: number) { return { exposure: 1.12, bloom: 0.75, bloomThreshold: 0.7, halation: 0.2, vignette: 0.32, grain: 0.03, flash: pulse(t, T0, 6) * 0.25 }; },
  };
  // words: placed in front of the camera at their reveal moment
  const place = (text: string, tIn: number, tile: number, edge: number, dist: number, scale: number, out: number, up = 0, right = 0) => {
    const p = facingPose(world, tIn + 0.8, dist, right, up);
    words.push(new BlockWord(text, { pos: p.pos, quat: p.quat, scale }, tile, { in: tIn - 0.05, dur: 1.2, out, outDur: 1.1, mode: tile === T.lantern ? 'rise' : 'pop', glow: 1.2, depth: 2, edgeTile: edge }));
  };
  place('REWIND', T0 + 0.15, T.glow, T.gold, 16, 0.22, 64.6, 1.6);
  place('LIGHT IT\nUP', RELEASE, T.lantern, T.gold, 18, 0.2, 69.4, 3.2);
  place('MAKE A\nWISH', 71.92, T.glow, T.lantern, 10, 0.1, UP - 0.6, 1.6, 0);
  place('ONE MORE\nTIME', 77.2, T.lantern, T.glow, 30, 0.55, 81.6, 4);
  return world;
}
