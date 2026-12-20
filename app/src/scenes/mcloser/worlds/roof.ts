// W6 (123.41 → 145.54 s), chorus 2 finale: a night rooftop. The skyline reconfigures on every downbeat (towers shoot up
// and sink), Dee appears on the next roof, a bridge of blocks builds toward her bar by bar, giant key words stand behind
// them, fireworks on the downbeats; the last hit flashes to black.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles, fireworks } from '../../mcmv/lib/env';
import { hash2 } from '../../mcmv/lib/build';
import { type Env, type CamState, smooth, lerp, pulse } from '../../mcmv/lib/core';
import { McChar, LOU, DEE } from '../lib/chars2';
import type { KeyWord } from '../lib/lyr';
import { type FxWorld } from '../mv';
import { followWords, db, keyWords, beatsIn, solidOf } from './shared';

const T0 = 123.41, T1 = 145.54;
const DBS = Array.from({ length: 8 }, (_, i) => db(43 + i)); // 125.3 … 145.5

export function buildRoof(kws: KeyWord[]): FxWorld {
  const scene = new THREE.Scene();
  const sky = new Sky(1400); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0x1a1040, 60, 260);
  // two rooftops with a gap
  const R = new VoxelWorld();
  for (let x = -10; x <= 6; x++) for (let z = -6; z <= 6; z++) { R.set(x, -1, z, (x + z) & 1 ? B.cobble! : B.stone!); if (Math.abs(z) === 6 || x === -10) R.set(x, 0, z, B.brick!); }
  for (let x = 14; x <= 28; x++) for (let z = -6; z <= 6; z++) { R.set(x, -1, z, (x + z) & 1 ? B.cobble! : B.stone!); if (Math.abs(z) === 6 || x === 28) R.set(x, 0, z, B.brick!); }
  for (const [x0, x1] of [[-10, 6], [14, 28]]) for (let x = x0!; x <= x1!; x++) for (let y = -40; y < -1; y++) for (const z of [-6, 6]) R.set(x, y, z, y % 4 === 0 ? B.lantern! : B.brick!);
  scene.add(R.build());
  // the bridge, one segment per downbeat
  const bridge = DBS.map((t, i) => ({ t, x: 7 + i }));
  // skyline: 24 towers that rise or sink on alternate downbeats
  const towers = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r = 46 + hash2(i, 1) * 30; return { x: 9 + Math.cos(a) * r, z: Math.sin(a) * r, h: 10 + hash2(i, 2) * 26, ph: i % 2, tile: [T.woolNavy, T.darkStone, T.woolLilac, T.brick][i % 4]! }; });
  scene.add(new THREE.HemisphereLight(0x8a7ae0, 0x2a1840, 0.8));
  const moon = new THREE.DirectionalLight(0xc8c0ff, 1.2); moon.position.set(-30, 60, 40); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  const mc = moon.shadow.camera; mc.left = -30; mc.right = 30; mc.top = 30; mc.bottom = -30; scene.add(moon);
  const pinkL = new THREE.PointLight(0xff4fa8, 30, 30, 1.6); pinkL.position.set(-2, 5, 5); const cyanL = new THREE.PointLight(0x4fd8ff, 30, 30, 1.6); cyanL.position.set(20, 5, -5); scene.add(pinkL, cyanL);
  const lou = new McChar(LOU), dee = new McChar(DEE); scene.add(lou.root, dee.root);
  const swarm = new BlockSwarm(12000); scene.add(swarm.mesh);
  const sparks = new Particles(2500, 'square'); scene.add(sparks.points);
  const bursts = DBS.map((t, i) => ({ t, p: new THREE.Vector3(-20 + (i % 4) * 16, 34 + (i % 3) * 6, -40), tile: [T.woolPink, T.woolTeal, T.gold, T.woolLilac][i % 4]!, n: 110, r: 13 }));
  const beats = beatsIn(T0, T1);
  const reach = smooth(140.7, 142.0, 0);
  void reach;
  const world: FxWorld = {
    name: 'roof', scene, t0: T0, t1: T1 + 1, cam: [],
    solid: solidOf(R),
    camAt(t: number, s: CamState) {
      const bi = beats.filter((b) => b <= t).length, v = Math.floor(bi / 2) % 5;
      const lx = lerp(-4, 5.5, smooth(129, 144, t));
      if (t < T0 + 2.6) { const k = smooth(T0, T0 + 2.6, t); s.p.set(lx - 1, lerp(0.4, 3.5, k), lerp(2.2, 7, k)); s.l.set(lx + 2, lerp(2.2, 2, k), 0); s.fov = lerp(60, 48, k); s.roll = 0; return s; }
      if (t > 141.5) { const k = smooth(141.5, T1, t); s.p.set(lerp(9, 10, k), lerp(4, 30, k * k), lerp(12, 34, k)); s.l.set(10, lerp(1.6, 4, k), 0); s.fov = lerp(48, 56, k); s.roll = 0; return s; }
      const views: [number, number, number, number, number, number, number][] = [[lx - 3, 1.2, 3.5, lx + 4, 2, 0, 46], [lx + 2, 0.5, -3, lx, 2, 0, 40], [lx - 8, 9, 14, lx + 8, 2, 0, 52], [21.5, 1.6, 3, 19, 1.8, 0, 42], [lx + 1, 14, 0.5, lx + 4, 0, 0, 58]];
      const q = views[v]!; s.p.set(q[0], q[1], q[2]); s.l.set(q[3], q[4], q[5]); s.fov = q[6]; s.roll = v === 1 ? 0.06 : 0; return s;
    },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      sky.set({ top: '#070418', mid: '#1a1040', horizon: '#4a2470', sun: '#fff4ff', sunDir: new THREE.Vector3(0.3, 0.4, -1), sunSize: 0.04, stars: 1, moon: true }, t); sky.follow(camera);
      const lx = lerp(-4, 5.5, smooth(129, 144, t));
      lou.root.position.set(lx, -0.0, 0.5); lou.root.rotation.y = Math.PI / 2;
      const walking = t > 129 && t < 144;
      lou.pose({ walk: t * 6, walkAmt: walking ? 1 : 0, slouch: t < 135 ? 1 : 0.2, headPitch: 0, reach: smooth(140.7, 141.8, t), armsUp: t < 126 ? pulse(t, T0, 2) : 0 });
      dee.root.position.set(lerp(22, 15.5, smooth(133, 140, t)), 0, 0.5); dee.root.rotation.y = -Math.PI / 2; dee.root.visible = t > 126.0;
      dee.pose({ walk: t * 6, walkAmt: t > 133 && t < 140 ? 1 : 0, wave: smooth(134.95, 135.5, t) * (1 - smooth(138, 139, t)), t, reach: smooth(141.0, 142.0, t) });
      swarm.begin();
      // skyline pumping: towers built from stacked blocks, height eased per downbeat
      let bi = 0; for (const q of DBS) if (t >= q - 0.1) bi++;
      for (const tw of towers) {
        const up = (bi + tw.ph) % 2 === 0, k = smooth(DBS[Math.max(0, bi - 1)]! - 0.1, DBS[Math.max(0, bi - 1)]! + 0.35, t);
        const h = Math.round(lerp(up ? tw.h * 0.4 : tw.h, up ? tw.h : tw.h * 0.4, k));
        for (let y = 0; y < h; y += 2) swarm.push([tw.x, -30 + y * 1.0, tw.z], y % 6 === 0 ? T.lantern : tw.tile, 2.0, undefined, y % 6 === 0 ? 1.6 : 0);
      }
      for (const b of bridge) { const k = Math.min(1, Math.max(0, (t - b.t + 0.25) / 0.35)); if (k <= 0) continue; for (let z = -1; z <= 1; z++) swarm.push([b.x + 0.5, -0.5 - (1 - k) * 6, z + 0.5], z === 0 ? T.gold : T.planks, k, undefined, z === 0 ? 0.8 : 0); }
      fireworks(t, bursts, (p, tile, s2) => swarm.push(p, tile, s2 * 1.5, undefined, 2.8));
      followWords(words, camera, 10, 0.13); for (const w of words) w.emit(swarm, t, 0.02);
      swarm.end();
      sparks.set({ t, c: new THREE.Vector3(9, 10, 0), box: [80, 40, 60], vel: [0, 1.2, 0], a: '#ff9ad0', b: '#9ad8ff', size: 0.6, opacity: 0.7, glow: 1.6, px: env.H });
    },
    fx(t: number) {
      const hit = DBS.reduce((a, q) => a + (t > q - 0.02 && t < q + 0.07 ? 1 : 0), 0) + (t > T0 - 0.01 && t < T0 + 0.1 ? 1 : 0);
      return { outline: 1.0, outlineCol: '#ffe27a', impact: Math.min(1, hit), impactBg: '#ff3d7a', tint: 0 };
    },
    post(t: number) { const b = beats.reduce((a, q) => a + pulse(t, q, 9), 0); return { exposure: 1.15, bloom: 0.9, bloomThreshold: 0.65, vignette: 0.3, zoom: 1 + b * 0.018, ca: b * 1.2, flash: pulse(t, T0, 6) * 0.6 + (t > T1 - 0.12 ? 1.2 : 0), fade: smooth(T1 - 0.05, T1 + 0.05, t) }; },
  };
  const words = keyWords(world, kws, T0 - 0.3, T1, (k) => ({ tile: [T.gold, T.woolPink, T.woolTeal, T.glow][k.line % 4]!, edge: T.woolAmber, mode: k.slot ? 'swirl' : 'drop', glow: 1.3, scale: 0.12, dist: 11, up: 2.0, spread: 2.6 }));
  return world;
}
