// W4–5 (81.9 → 123.41 s): the floor gives way and Lou falls — first through a dark void full of the torn heart's
// blocks, then (verse 2) down a shaft where a new room builds itself around him on every sung line (bedroom, kitchen,
// stairwell, library, greenhouse) and blows apart upward after he drops through it.
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles } from '../../mcmv/lib/env';
import { type Env, type CamState, smooth, lerp, pulse } from '../../mcmv/lib/core';
import { McChar, LOU } from '../lib/chars2';
import type { KeyWord } from '../lib/lyr';
import { type FxWorld } from '../mv';
import { followWords, db, keyWords, beatsIn } from './shared';

const T0 = 81.9, T1 = 123.41;
const LINES = [87.89, 99.32, 105.32, 110.92, 116.43];
const ROOM_Y = LINES.map((_, i) => -40 - i * 34);

function room(kind: number) {
  const w = new VoxelWorld(); const R = 7, H = 8;
  const wall = [B.woolLilac!, B.brick!, B.stone!, B.planks!, B.glass!][kind]!, floorB = [B.woolTeal!, B.woolWhite!, B.cobble!, B.planks!, B.grass!][kind]!;
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) for (let y = -H / 2; y <= H / 2; y++) {
    const edge = Math.abs(x) === R || Math.abs(z) === R;
    const hole = Math.abs(x) <= 2 && Math.abs(z) <= 2; // the shaft Lou falls through
    if (edge) w.set(x, y, z, (Math.abs(x) === R && Math.abs(z) === R) ? B.log! : (y === 0 && (x + z) % 4 === 0 && kind !== 4) ? B.lantern! : wall);
    else if (y === -H / 2 && !hole) w.set(x, y, z, floorB);
  }
  const fy = -H / 2 + 1;
  if (kind === 0) { w.fill(3, fy, -6, 6, fy, -4, B.woolRed!); w.fill(3, fy + 1, -6, 3, fy + 1, -4, B.woolWhite!); w.fill(-6, fy, 4, -4, fy + 2, 6, B.planks!); for (let x = -5; x <= -2; x++) w.set(x, 1, -R + 1, x & 1 ? B.woolPink! : B.woolYellow!); }
  if (kind === 1) { w.fill(-6, fy, -6, 6, fy + 1, -6, B.sandStone!); w.fill(-6, fy, -6, -6, fy + 1, 6, B.sandStone!); w.set(4, fy + 2, -6, B.lantern!); w.fill(4, fy, 3, 5, fy + 1, 5, B.woolWhite!); }
  if (kind === 2) { for (let i = 0; i < 28; i++) { const a = i * 0.45, r = 5; w.set(Math.round(Math.cos(a) * r), Math.round(-H / 2 + 1 + i * 0.3), Math.round(Math.sin(a) * r), B.planks!); } }
  if (kind === 3) { for (const z of [-6, 6]) for (let x = -6; x <= 6; x++) for (let y = fy; y <= fy + 4; y++) w.set(x, y, z, y % 2 ? B.planks! : [B.woolRed!, B.woolTeal!, B.woolYellow!, B.woolLilac!][(x + y + 8) % 4]!); }
  if (kind === 4) { for (let i = 0; i < 18; i++) { const x = ((i * 5) % 11) - 5, z = ((i * 7) % 11) - 5; if (Math.abs(x) > 2 || Math.abs(z) > 2) w.set(x, fy, z, i % 3 ? B.flowersR! : B.flowersY!); } w.fill(-6, fy, -6, -4, fy + 3, -4, B.leaves!); w.fill(4, fy, 4, 6, fy + 3, 6, B.blossom!); }
  w.U.uBO.value.set(0, 0, 0); w.U.uBS.value = 7; w.U.uBH.value = 22; w.U.uBJ.value = 0.5; w.U.uBD.value = 0.45;
  return w;
}

export function buildTower(kws: KeyWord[]): FxWorld {
  const scene = new THREE.Scene();
  const sky = new Sky(1400); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0x0b0718, 30, 140);
  const rooms = LINES.map((tl, i) => { const w = room(i); const g = w.build(new THREE.Vector3(), false); g.position.set(0, ROOM_Y[i]!, 0); scene.add(g); return { w, g, t: tl - 1.6, blow: (LINES[i + 1] ?? T1) - 0.3 }; });
  scene.add(new THREE.HemisphereLight(0x9a8ae8, 0x221535, 0.85));
  const key = new THREE.DirectionalLight(0xffd8f0, 1.4); key.position.set(10, 40, 18); scene.add(key, key.target);
  const lowL = new THREE.PointLight(0xff4f9a, 40, 28, 1.6), hiL = new THREE.PointLight(0x4fd8ff, 40, 28, 1.6); scene.add(lowL, hiL);
  const lou = new McChar(LOU); scene.add(lou.root);
  const swarm = new BlockSwarm(4000); scene.add(swarm.mesh);
  const streak = new Particles(3000, 'square'); scene.add(streak.points);
  const beats = beatsIn(T0, T1);
  // Lou's height: free fall in the void, then through each room centre on its line start
  const louY = (t: number) => {
    if (t < LINES[0]!) { const k = (t - T0) / (LINES[0]! - T0); return lerp(10, ROOM_Y[0]! + 3, k * k * 0.4 + k * 0.6); }
    for (let i = 0; i < LINES.length - 1; i++) if (t < LINES[i + 1]!) { const k = (t - LINES[i]!) / (LINES[i + 1]! - LINES[i]!); return lerp(ROOM_Y[i]! + 3, ROOM_Y[i + 1]! + 3, smooth(0.55, 1, k) * 0.85 + k * 0.15); }
    const k = (t - LINES[4]!) / (T1 - LINES[4]!); return lerp(ROOM_Y[4]! + 3, ROOM_Y[4]! - 2.5, Math.min(1, k * 1.2));
  };
  const heartBits = Array.from({ length: 120 }, (_, i) => ({ x: (Math.sin(i * 12.9) * 0.5) * 16, z: (Math.cos(i * 7.3) * 0.5) * 16, ph: i * 0.37, sp: 0.6 + (i % 7) * 0.12 }));
  const world: FxWorld = {
    name: 'tower', scene, t0: T0, t1: T1, cam: [],
    camAt(t: number, s: CamState) {
      const y = louY(t), bi = beats.filter((b) => b <= t).length;
      const v = Math.floor(bi / 4) % 4;
      if (v === 0) { s.p.set(0.6, y - 5.5, 1.2); s.l.set(0, y + 1, 0); s.fov = 56; }
      else if (v === 1) { s.p.set(3.2, y + 1.4, 3.4); s.l.set(0, y + 1, 0); s.fov = 44; }
      else if (v === 2) { s.p.set(0.4, y + 7, 0.8); s.l.set(0, y, 0); s.fov = 58; }
      else { const a = t * 0.6; s.p.set(Math.cos(a) * 1.9, y + 1.6, Math.sin(a) * 1.9); s.l.set(0, y + 1.2, 0); s.fov = 50; }
      s.roll = v === 3 ? 0.1 : 0;
      return s;
    },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      sky.set({ top: '#03020a', mid: '#0b0718', horizon: '#1d1236', sun: '#ffffff', sunDir: new THREE.Vector3(0.2, 0.6, -1), sunSize: 0, stars: 0.8 }, t); sky.follow(camera);
      for (const r of rooms) r.w.U.uBT.value = t < r.blow ? (t - r.t) * 2.0 : Math.max(-1, 4 - (t - r.blow) * 3.0);
      const y = louY(t); lou.root.position.set(0.5, y, 0.5); lou.root.rotation.y = t * 0.4;
      const landed = t > LINES[4]! + 3;
      lou.pose({ fall: landed ? 0 : 1, t, slouch: landed ? 1 : 0, headPitch: landed ? 0.3 : -0.4 });
      lowL.position.set(4, y - 4, 4); hiL.position.set(-4, y + 4, -4); key.target.position.set(0, y, 0); key.position.set(10, y + 40, 18);
      swarm.begin();
      if (t < LINES[0]! + 2) for (const h of heartBits) { const yy = y + 8 - ((t - T0) * 5 * h.sp + h.ph * 7) % 26; swarm.push([h.x * (0.5 + 0.5 * Math.sin(h.ph)), yy, h.z], T.woolRed, 0.55, new THREE.Euler(t * h.sp, t * 0.7, h.ph), 1.1); }
      followWords(words, camera, 6.5, 0.08); for (const w of words) w.emit(swarm, t, 0.02);
      swarm.end();
      streak.set({ t, c: new THREE.Vector3(0, y, 0), box: [30, 40, 30], vel: [0, 30, 0], a: '#ff9ad0', b: '#9ad8ff', size: 0.3, opacity: landed ? 0.1 : 0.8, glow: 1.6, px: env.H, swirl: 0.1 });
    },
    fx(t: number) {
      const ln = LINES.reduce((a, q) => a + (t > q - 0.02 && t < q + 0.08 ? 1 : 0), 0);
      return { outline: 0.8, outlineCol: '#ff9ad0', impact: ln, impactBg: '#0b0718', tint: pulse(t, T0, 2) * 0.4, tintCol: '#ff2050' };
    },
    post(t: number) { const b = beats.reduce((a, q) => a + pulse(t, q, 9), 0); return { exposure: 1.15, bloom: 0.75, bloomThreshold: 0.7, vignette: 0.34, zoom: 1 + b * 0.012, ca: b * 0.8, flash: pulse(t, T0, 6) * 0.3 }; },
  };
  const words = keyWords(world, kws, T0, T1, (k) => ({ tile: [T.woolPink, T.gold, T.woolTeal, T.glow, T.woolLilac][(k.line - 10 + 5) % 5]!, edge: T.woolNavy, mode: k.slot ? 'swirl' : 'pop', glow: 1.0, scale: 0.07, dist: 6.5, up: 1.0, spread: 1.5 }));
  void db;
  return world;
}
