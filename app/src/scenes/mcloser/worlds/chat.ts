// W2 (35.2 → 59.77 s): inside the phone — a pastel void of giant voxel chat bubbles. A new bubble builds ahead of Lou on
// every downbeat and he leaps onto it, landing on the beat. Key words stand up on the bubbles. On the last line the
// bubbles crack and fall apart, and so does he (hard cut into the arcade on the chorus).
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles } from '../../mcmv/lib/env';
import { type Env, type CamState, smooth, lerp, pulse } from '../../mcmv/lib/core';
import { McChar, LOU } from '../lib/chars2';
import type { KeyWord } from '../lib/lyr';
import { type FxWorld } from '../mv';
import { followWords, db, keyWords, beatsIn } from './shared';

const T0 = 35.2, T1 = 59.77, WRECK = 56.5;
const LAND = Array.from({ length: 9 }, (_, i) => db(12 + i)); // 35.62 … 58.75
const bubbleAt = (i: number) => new THREE.Vector3(i * 8, Math.sin(i * 1.3) * 2.2 + i * 0.6, (i % 3 - 1) * 3.2);

export function buildChat(kws: KeyWord[]): FxWorld {
  const scene = new THREE.Scene();
  const sky = new Sky(1400); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0xf3c6e6, 60, 200);
  const bubbles = LAND.map((tl, i) => {
    const w = new VoxelWorld(), mine = i % 2 === 0, body = mine ? B.woolLilac! : B.woolWhite!, rim = mine ? B.woolPink! : B.woolTeal!;
    for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) for (let y = -2; y <= 0; y++) {
      if ((Math.abs(x) === 3 && Math.abs(z) === 2)) continue;
      w.set(x, y, z, y === 0 ? body : Math.abs(x) === 3 || Math.abs(z) === 2 ? rim : body);
    }
    for (let k = 0; k < 3; k++) w.set(mine ? 3 + k : -3 - k, -2 - k, 2, rim); // the bubble tail
    for (const dx of [-1.5, 0, 1.5]) w.set(Math.round(dx), 1, -2, rim);       // "typing" dots
    w.U.uBO.value.set(0, 0, 0); w.U.uBS.value = 6; w.U.uBH.value = mine ? 10 : -10; w.U.uBJ.value = 0.3; w.U.uBD.value = 0.35;
    const g = w.build(new THREE.Vector3(), false); const p = bubbleAt(i); g.position.copy(p); scene.add(g);
    return { w, g, p, t: tl - 1.6, crack: WRECK + i * 0.18 };
  });
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe0a8d8, 1.2));
  const sun = new THREE.DirectionalLight(0xfff0f8, 2.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004;
  const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; scene.add(sun, sun.target);
  const lou = new McChar(LOU); scene.add(lou.root);
  const swarm = new BlockSwarm(3000); scene.add(swarm.mesh);
  const hearts = new Particles(1200, 'petal'); scene.add(hearts.points);
  const beats = beatsIn(T0, T1);
  // Lou's position: stands on bubble i, jumps to i+1 in the 0.55 s before its downbeat
  const louAt = (t: number, o = new THREE.Vector3()) => {
    let i = 0; while (i < LAND.length - 1 && t >= LAND[i + 1]! - 0.55) i++;
    const a = bubbleAt(i), b = bubbleAt(Math.min(i + 1, LAND.length - 1));
    const tj = LAND[i + 1] !== undefined ? LAND[i + 1]! - 0.55 : 1e9;
    const k = Math.min(1, Math.max(0, (t - tj) / 0.55));
    o.copy(a).lerp(b, k); o.y += 1 + Math.sin(k * Math.PI) * 3.2;
    if (t > WRECK + 1.4) { const f = t - (WRECK + 1.4); o.y -= f * f * 9; }
    return o;
  };
  const tmp = new THREE.Vector3();
  const world: FxWorld = {
    name: 'chat', scene, t0: T0, t1: T1, cam: [],
    camAt(t: number, s: CamState) {
      const p = louAt(Math.max(t, T0), tmp);
      const seg = Math.floor((t - db(12)) / (2 * (db(13) - db(12))));
      const v = [
        [-6, 2.5, 7, 3, 1.4, 0, 48], [5, 1.2, 5.5, 2, 1.6, 0, 42], [-2, 7, 10, 5, 0, 0, 54], [7, 3, -6, 0, 1.4, 0, 46], [-8, 1.5, -3, 4, 1.8, 0, 50],
      ][((seg % 5) + 5) % 5]!;
      s.p.set(p.x + v[0]!, Math.max(p.y + v[1]!, -4), p.z + v[2]!); s.l.set(p.x + v[3]!, p.y + v[4]! - 0.4, p.z + v[5]!); s.fov = v[6]!; s.roll = 0;
      if (t < T0 + 0.9) { const k = smooth(T0 - 1.0, T0 + 0.9, t); s.p.lerp(new THREE.Vector3(p.x, p.y + 30, p.z + 0.5), 1 - k); }
      if (t > WRECK + 1.4) { s.l.y -= 2; s.fov = 58; }
      return s;
    },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      sky.set({ top: '#b48cf2', mid: '#f6b8de', horizon: '#ffe4f2', sun: '#ffffff', sunDir: new THREE.Vector3(0.4, 0.5, -1), sunSize: 0.03, stars: 0.2 }, t); sky.follow(camera);
      for (const b of bubbles) {
        b.w.U.uBT.value = t < b.crack ? (t - b.t) * 1.8 : Math.max(-1, 3 - (t - b.crack) * 2.4);
        b.g.position.copy(b.p).add(new THREE.Vector3(0, Math.sin(t * 1.4 + b.p.x) * 0.15, 0));
      }
      const p = louAt(t); lou.root.position.copy(p).add(new THREE.Vector3(0, -1, 0));
      lou.root.rotation.y = Math.PI / 2 - 0.15;
      const air = p.y - 1 - Math.floor(p.y - 1) > 0.05;
      lou.pose({ armsUp: air ? 0.5 : 0, slouch: air ? 0 : 0.6, headPitch: 0.05, fall: t > WRECK + 1.4 ? 1 : 0, t, jump: 0 });
      sun.position.copy(p).add(new THREE.Vector3(-20, 30, 20)); sun.target.position.copy(p);
      swarm.begin(); followWords(words, camera, 8, 0.09); for (const w of words) w.emit(swarm, t, 0.03); swarm.end();
      hearts.set({ t, c: p, box: [50, 30, 40], vel: [0.3, 1.2, 0], a: '#ff6fae', b: '#ffffff', size: 0.9, opacity: 0.85, normal: true, px: env.H, swirl: 1.2 });
    },
    fx(t: number) {
      const land = LAND.reduce((a, q) => a + (t > q - 0.02 && t < q + 0.06 ? 1 : 0), 0);
      return { outline: 0.7, outlineCol: '#ffffff', impact: land * 0.85, impactBg: '#ff6fae', invert: t > WRECK + 1.4 && t < WRECK + 1.5 ? 1 : 0 };
    },
    post(t: number) { const b = beats.reduce((a, q) => a + pulse(t, q, 10), 0); return { exposure: 1.05, bloom: 0.5, bloomThreshold: 0.85, vignette: 0.22, zoom: 1 + b * 0.015, flash: pulse(t, T0, 6) * 0.3 }; },
  };
  const words = keyWords(world, kws, T0 - 0.4, T1, (k) => ({ tile: k.line % 2 ? T.woolTeal : T.woolPink, edge: T.woolNavy, mode: 'drop', glow: 0.4, scale: 0.08, dist: 8, up: 1.6, spread: 1.8 }));
  return world;
}
