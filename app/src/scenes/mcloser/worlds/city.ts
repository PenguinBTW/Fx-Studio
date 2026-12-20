// W1 (12.8 → 35.2 s): a rainy neon street at night that builds itself around Lou as he walks — a block of buildings rises
// on every downbeat, signs flicker on, puddles shimmer. Key words land as neon block words on their sung syllables.
// In the gap he pulls out his phone and the camera dives into the screen (portal into the chat world).
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles, waterMaterial } from '../../mcmv/lib/env';
import { hash2 } from '../../mcmv/lib/build';
import { type Env, type CamState, smooth, lerp, pulse, portalMaterial } from '../../mcmv/lib/core';
import { McChar, LOU } from '../lib/chars2';
import type { KeyWord } from '../lib/lyr';
import { type FxWorld } from '../mv';
import { solidOf, db, keyWords, beatsIn } from './shared';

const T0 = 12.8, T1 = 35.2, PHONE = 29.86;
const louX = (t: number) => -4 + Math.max(0, Math.min(t, PHONE) - 11.5) * 1.35;

export function buildCity(kws: KeyWord[]): FxWorld {
  const scene = new THREE.Scene();
  const sky = new Sky(1400); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0x241640, 30, 150);
  const ground = new VoxelWorld();
  for (let x = -40; x <= 90; x++) for (let z = -16; z <= 16; z++) {
    const road = Math.abs(z) <= 4, curb = Math.abs(z) === 5;
    ground.set(x, -1, z, road ? (z === 0 && x % 4 < 2 ? B.woolYellow! : B.darkStone!) : curb ? B.stone! : B.cobble!);
  }
  scene.add(ground.build());
  // 8 building groups, each rises on a downbeat
  const groups: { w: VoxelWorld; t: number; mesh?: THREE.Group }[] = [];
  const signs: { x: number; y: number; z: number; tile: number; on: number }[] = [];
  for (let gi = 0; gi < 8; gi++) {
    const w = new VoxelWorld(); const x0 = -24 + gi * 14;
    for (const side of [-1, 1]) {
      for (let bi = 0; bi < 2; bi++) {
        const bx = x0 + bi * 7, h = 8 + Math.round(hash2(gi, bi + side * 3, 5) * 18), z0 = side > 0 ? 7 : -13, wall = [B.brick!, B.darkStone!, B.woolNavy!, B.sandStone!][(gi + bi + (side > 0 ? 1 : 0)) % 4]!;
        for (let x = bx; x < bx + 6; x++) for (let z = z0; z < z0 + 6; z++) for (let y = 0; y < h; y++) {
          const edge = x === bx || x === bx + 5 || z === z0 || z === z0 + 5; if (!edge) continue;
          const face = side > 0 ? z === z0 : z === z0 + 5;
          const win = face && y % 3 === 1 && (x - bx) % 2 === 1 && y > 1;
          w.set(x, y, z, win ? (hash2(x, y, z) > 0.45 ? B.lantern! : B.glass!) : wall);
        }
        signs.push({ x: bx + 3, y: 3 + Math.round(hash2(gi, bi, 7) * 4), z: side > 0 ? z0 - 0.6 : z0 + 6.6, tile: [T.woolPink, T.woolTeal, T.gold, T.woolLilac][(gi + bi) % 4]!, on: db(4 + gi) + 0.1 + bi * 0.36 });
      }
    }
    w.U.uBO.value.set(x0 + 6, -4, side0(gi)); w.U.uBS.value = 9; w.U.uBH.value = -26; w.U.uBJ.value = 0.35; w.U.uBD.value = 0.45;
    groups.push({ w, t: db(3 + gi) + (gi < 2 ? -6 : 0) });
  }
  for (const g of groups) { g.mesh = g.w.build(new THREE.Vector3(), false); scene.add(g.mesh); }
  const water = waterMaterial(); water.u.uDeep.value.set('#160c2a'); water.u.uShallow.value.set('#3a2a6a'); water.u.uSky.value.set('#c04a90');
  for (let i = 0; i < 26; i++) { const pd = new THREE.Mesh(new THREE.PlaneGeometry(1.5 + hash2(i, 1) * 3, 1 + hash2(i, 2) * 2.2), water.mat); pd.rotation.x = -Math.PI / 2; pd.position.set(-20 + i * 4.3 + hash2(i, 3) * 2, 0.02, (hash2(i, 4) - 0.5) * 8); scene.add(pd); }
  // lights
  scene.add(new THREE.HemisphereLight(0x7a6ad8, 0x2a1840, 0.75));
  const moon = new THREE.DirectionalLight(0xa8b8ff, 0.8); moon.position.set(-40, 80, 30); moon.castShadow = true; moon.shadow.mapSize.set(4096, 4096); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.05;
  const mc = moon.shadow.camera; mc.left = -70; mc.right = 70; mc.top = 70; mc.bottom = -70; scene.add(moon, moon.target);
  const neonA = new THREE.PointLight(0xff4fa8, 30, 26, 1.6), neonB = new THREE.PointLight(0x4fd8ff, 30, 26, 1.6); scene.add(neonA, neonB);
  // Lou + phone
  const lou = new McChar(LOU); scene.add(lou.root);
  const pc = document.createElement('canvas'); pc.width = 18; pc.height = 32; const pg = pc.getContext('2d')!; pg.fillStyle = '#1b1530'; pg.fillRect(0, 0, 18, 32); pg.fillStyle = '#ff7ac0'; pg.fillRect(2, 4, 10, 4); pg.fillStyle = '#7ad8ff'; pg.fillRect(6, 11, 10, 4); pg.fillStyle = '#ff7ac0'; pg.fillRect(2, 18, 8, 4);
  const ptex = new THREE.CanvasTexture(pc); ptex.magFilter = THREE.NearestFilter; ptex.colorSpace = THREE.SRGBColorSpace;
  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.52, 0.04), [0, 0, 0, 0, new THREE.MeshBasicMaterial({ map: ptex, color: new THREE.Color(2, 2, 2) }), 0].map((m) => m || new THREE.MeshStandardMaterial({ color: 0x222228 })) as THREE.Material[]);
  scene.add(phone);
  const portal = portalMaterial(new THREE.Color('#ff9ad0'));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.48), portal.mat); scene.add(screen);
  const swarm = new BlockSwarm(4000); scene.add(swarm.mesh);
  const rain = new Particles(6000, 'square'); scene.add(rain.points);
  const splash = new Particles(1500, 'square'); scene.add(splash.points);
  const beats = beatsIn(T0, T1);
  const tmp = new THREE.Vector3();
  const handPos = () => { lou.root.updateMatrixWorld(true); return lou.armR.localToWorld(tmp.set(0, -0.72, 0.14)); };

  const world: FxWorld = {
    name: 'city', scene, t0: T0, t1: T1, cam: [],
    solid: solidOf(ground, ...groups.map((g) => g.w)),
    camAt(t: number, s: CamState) {
      const x = louX(t);
      const shots: [number, (o: CamState) => void][] = [
        [-99, (o) => { o.p.set(x + 4.5 - (t - 12) * 0.2, 1.4, 3.2); o.l.set(x, 1.5, 0.4); o.fov = 46; }],
        [db(5), (o) => { const k = smooth(db(5), db(7), t); o.p.set(x - 7 + k * 2, lerp(2.5, 9, k), lerp(4.6, 3.8, k)); o.l.set(x + 4, lerp(2, 5, k), 0); o.fov = 52; }],
        [db(7), (o) => { o.p.set(x + 6, 0.6, -2.6); o.l.set(x, 1.8, 0.2); o.fov = 40; }],
        [db(8), (o) => { const k = smooth(db(8), db(10), t); o.p.set(x - 3.5, lerp(2.2, 14, k), lerp(-3.8, 0, k)); o.l.set(x + lerp(4, 10, k), lerp(2, 6, k), 0); o.fov = 54; }],
        [PHONE - 0.4, (o) => { const h = handPos().clone(); const k = smooth(PHONE + 1.2, T1, t); const e = k * k * k; const th = lerp(Math.PI / 2, Math.PI * 0.18, smooth(PHONE, PHONE + 0.8, t)); const fw = new THREE.Vector3(Math.sin(th), 0, Math.cos(th)); const sp = h.clone().addScaledVector(fw, lerp(1.35, 0.03, e)).add(new THREE.Vector3(0.0, lerp(0.18, 0.0, e), 0)); o.p.copy(sp); o.l.copy(h); o.fov = lerp(42, 60, e); }],
      ];
      let i = 0; while (i < shots.length - 1 && t >= shots[i + 1]![0]) i++;
      s.roll = 0; shots[i]![1](s); return s;
    },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      sky.set({ top: '#0a0620', mid: '#2a1450', horizon: '#6a2a70', sun: '#ffe8ff', sunDir: new THREE.Vector3(-0.3, 0.35, -1), sunSize: 0.03, stars: 0.5, moon: true }, t); sky.follow(camera);
      for (const g of groups) g.w.U.uBT.value = (t - g.t) * 1.6;
      water.u.uT.value = t;
      const x = louX(t);
      neonA.position.set(x + 6, 5, 6); neonB.position.set(x - 4, 6, -7);
      moon.target.position.set(x, 0, 0); moon.position.set(x - 40, 80, 30);
      lou.root.position.set(x, 0, 0.6); lou.root.rotation.y = Math.PI / 2;
      const walking = t < PHONE;
      const look = smooth(PHONE - 0.6, PHONE + 0.3, t);
      lou.pose({ walk: (t - 11.5) * 6.2, walkAmt: walking ? 1 : 0, slouch: 1, headPitch: 0.1 + look * 0.45, reach: look * 0.75 });
      if (!walking) lou.root.rotation.y = lerp(Math.PI / 2, Math.PI * 0.18, smooth(PHONE, PHONE + 0.8, t));
      const h = handPos(); phone.position.copy(h); phone.visible = t > PHONE - 0.6;
      lou.root.getWorldQuaternion(phone.quaternion); phone.rotateX(-0.25);
      screen.position.copy(phone.position); screen.quaternion.copy(phone.quaternion); screen.translateZ(0.025);
      screen.visible = t > PHONE + 1.0;
      if (screen.visible) { portal.u.tPortal.value = env.tex(world, t); portal.u.uRes.value.set(env.W, env.H); portal.u.uEdgeAmt.value = 0.6; }
      swarm.begin();
      for (const sg of signs) { if (t < sg.on - 0.05) continue; const fl = t - sg.on < 0.3 ? (Math.sin((t - sg.on) * 60) > 0 ? 1 : 0.2) : 1; for (let i = -1; i <= 1; i++) swarm.push([sg.x + i * 0.5, sg.y, sg.z], sg.tile, 0.5, undefined, 2.5 * fl); }
      for (const w of words) w.emit(swarm, t, 0.02);
      swarm.end();
      rain.set({ t, c: camera.position, box: [40, 24, 40], vel: [0.6, -22, 0.2], a: '#b8c8ff', b: '#ffffff', size: 0.25, opacity: 0.55, glow: 1.2, px: env.H, swirl: 0.05 });
      splash.set({ t, c: new THREE.Vector3(x, 0.1, 0), box: [30, 0.3, 10], vel: [0, 0.2, 0], a: '#ff9ad0', b: '#9ad8ff', size: 0.2, opacity: 0.6, glow: 1.5, px: env.H });
    },
    fx(t: number) {
      const b = beats.reduce((a, q) => a + pulse(t, q, 16), 0);
      const bar = [5, 7, 8, 9].reduce((a, n) => a + (t > db(n) - 0.02 && t < db(n) + 0.07 ? 1 : 0), 0);
      return { outline: 0.5, outlineCol: '#ff7ac0', impact: bar, impactBg: '#1b0d33', tint: Math.min(0.2, b * 0.12), tintCol: '#ff4f9a' };
    },
    post(t: number) { const b = beats.reduce((a, q) => a + pulse(t, q, 10), 0); return { exposure: 1.15, bloom: 0.8, bloomThreshold: 0.7, vignette: 0.32, zoom: 1 + b * 0.012, ca: b * 0.8 }; },
  };
  const words = keyWords(world, kws, T0 - 0.5, PHONE, (k) => ({ tile: [T.woolPink, T.woolTeal, T.gold][k.line % 3]!, edge: T.glow, mode: k.slot ? 'swirl' : 'pop', glow: 1.2, scale: 0.075, dist: 7, up: 1.0, spread: 1.6 }));
  return world;
}
function side0(gi: number) { return gi % 2 ? 9 : -9; }
