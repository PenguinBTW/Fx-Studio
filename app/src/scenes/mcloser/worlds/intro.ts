// W0 (0 → 12.8 s), the distinctive intro: a dark stage where a giant voxel boombox builds itself, one burst of blocks per
// riff note; its speakers pump on the kicks; Lou walks in and slumps against it; the camera dives into the cassette window
// (portal into the rain city).
import * as THREE from 'three';
import { VoxelWorld, B, BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { Sky, Particles } from '../../mcmv/lib/env';
import { type Env, type CamState, smooth, lerp, pulse, portalMaterial } from '../../mcmv/lib/core';
import { McChar, LOU } from '../lib/chars2';
import { type FxWorld } from '../mv';
import { solidOf, db } from './shared';

const NOTES = [0.86, 2.02, 2.09, 2.23, 2.39, 3.78, 4.92, 5.11, 5.29, 5.5, 5.87, 6.62, 6.8, 7.57, 7.83, 7.89, 8.03, 9.54, 9.68, 10.7, 10.91, 11.05, 11.31, 11.61, 11.77, 11.98];
const KICKS = [0.88, 3.86, 6.65, 9.61, 11.04, 11.41, 11.79, 12.51];
const T1 = 12.8;

export function buildIntro(): FxWorld {
  const scene = new THREE.Scene();
  const sky = new Sky(1400); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0x140c24, 40, 160);
  // floor: dark checker stage
  const F = new VoxelWorld();
  for (let x = -30; x <= 30; x++) for (let z = -30; z <= 30; z++) F.set(x, -1, z, (x + z) & 1 ? B.darkStone! : B.woolNavy!);
  scene.add(F.build());
  // the boombox (built in 26 groups, one per riff note, outward from the centre)
  const BB = new VoxelWorld();
  const W2 = 13, H2 = 9, D2 = 4;
  for (let x = -W2; x <= W2; x++) for (let y = 0; y <= H2 * 2; y++) for (let z = -D2; z <= D2; z++) {
    const shell = Math.abs(x) === W2 || y === 0 || y === H2 * 2 || Math.abs(z) === D2;
    if (!shell) continue;
    let b = B.woolNavy!;
    if (z === D2) {
      for (const cx of [-7.5, 7.5]) { const d = Math.hypot(x - cx, y - 8); if (d < 5.5) b = d < 1.6 ? B.gold! : d < 3.0 ? B.darkStone! : d < 4.2 ? B.stone! : B.darkStone!; }
      if (Math.abs(x) <= 2 && y >= 4 && y <= 11) b = B.glass!;                 // cassette window
      if (y >= 14 && y <= 16 && Math.abs(x) <= 10) b = (x & 1) ? B.woolPink! : B.woolLilac!; // equaliser strip
    }
    if (y === H2 * 2 && Math.abs(x) <= 9 && z === 0) b = B.stone!;
    BB.set(x, y, z, b);
  }
  for (let x = -10; x <= 10; x++) BB.set(x, 21, 0, B.stone!); // handle
  for (const x of [-10, 10]) for (let y = 19; y <= 21; y++) BB.set(x, y, 0, B.stone!);
  BB.U.uBO.value.set(0, 9, 4); BB.U.uBS.value = 3.2; BB.U.uBH.value = 20; BB.U.uBJ.value = 0.25; BB.U.uBD.value = 0.35;
  const box = BB.build(new THREE.Vector3(), false); box.position.set(0, 0, -6); scene.add(box);
  // speaker cones pump on kicks
  const coneMat = new THREE.MeshStandardMaterial({ color: 0x2a2a33, roughness: 0.6, emissive: 0xff3d7a, emissiveIntensity: 0 });
  const cones = [-7, 8].map((cx) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.2, 0.6, 24), coneMat); m.rotation.x = Math.PI / 2; m.position.set(cx + 0.5, 8.5, -6 + D2 + 1.0); scene.add(m); return m; });
  const portal = portalMaterial(new THREE.Color('#ff9ad0'));
  const win = new THREE.Mesh(new THREE.PlaneGeometry(5, 8), portal.mat); win.position.set(0.5, 8.0, -6 + D2 + 1.02); win.visible = false; scene.add(win);
  // lights
  scene.add(new THREE.HemisphereLight(0x8a7ad8, 0x20142e, 0.7));
  const key = new THREE.SpotLight(0xffc6e0, 0, 80, 0.55, 0.5, 1.2); key.position.set(10, 30, 26); key.target.position.set(0, 6, -4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const rim = new THREE.PointLight(0x5ad8ff, 12, 50, 1.6); rim.position.set(-14, 12, -16); scene.add(rim);
  const lou = new McChar(LOU); scene.add(lou.root);
  const swarm = new BlockSwarm(3000); scene.add(swarm.mesh);
  const dust = new Particles(1500, 'square'); scene.add(dust.points);
  const noteBursts = NOTES.map((t, i) => ({ t, x: ((i * 37) % 25) - 12, y: 2 + ((i * 13) % 15), tile: [T.woolPink, T.woolLilac, T.gold, T.woolTeal][i % 4]! }));

  const world: FxWorld = {
    name: 'intro', scene, t0: -1, t1: T1, cam: [],
    solid: solidOf(F),
    camAt(t: number, s: CamState) {
      if (t < 5.0) { const k = smooth(0, 5.0, t); const a = lerp(-0.9, -0.25, k); s.p.set(Math.sin(a) * lerp(46, 30, k), lerp(5, 11, k), Math.cos(a) * lerp(46, 30, k)); s.l.set(0, lerp(4, 9, k), -6); s.fov = 42; s.roll = 0; return s; }
      if (t < 9.61) { const k = smooth(5.0, 9.61, t); const a = lerp(-0.25, 0.35, k); s.p.set(Math.sin(a) * lerp(30, 18, k), lerp(11, 6, k), Math.cos(a) * lerp(30, 18, k)); s.l.set(lerp(0, 3, k), lerp(9, 4, k), -2); s.fov = 44; s.roll = 0; return s; }
      const k = smooth(9.61, T1, t), e = k * k * k;
      s.p.set(lerp(Math.sin(0.35) * 18, 0.5, e), lerp(6, 8.0, e), lerp(Math.cos(0.35) * 18, -0.6, e)); s.l.set(0.5, lerp(4, 8.0, e), -6); s.fov = lerp(44, 56, e); s.roll = Math.sin(k * 3) * 0.05 * (1 - k);
      return s;
    },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      sky.set({ top: '#07040f', mid: '#140c24', horizon: '#2a1840', sun: '#ffffff', sunDir: new THREE.Vector3(0.2, 0.6, -1), sunSize: 0, stars: 0.6 }, t); sky.follow(camera);
      // build: each riff note pushes the build front outward
      let n = 0; for (const nt of NOTES) if (t >= nt) n++;
      const last = NOTES[Math.max(0, n - 1)]!, frac = n ? Math.min(1, (t - last) / 0.18) : 0;
      BB.U.uBT.value = n === 0 ? -1 : (n - 1 + frac) * 0.7 + 0.2;
      if (t > 9.5) BB.U.uBT.value = Math.max(BB.U.uBT.value, 18 + (t - 9.5) * 4);
      key.intensity = 55 * smooth(0.6, 2.0, t);
      const kick = KICKS.reduce((a, k) => a + pulse(t, k, 9), 0);
      cones.forEach((c) => { c.scale.set(1, 1 + kick * 0.9, 1); c.position.z = -6 + D2 + 1.0 + kick * 0.35; });
      coneMat.emissiveIntensity = kick * 0.8;
      // Lou walks in from the left at 5.0, slumps against the boombox on 9.61
      const wk = smooth(4.6, 9.4, t);
      lou.root.position.set(lerp(-20, 0.5 + 4.2, wk), 0, lerp(3, 0.8, wk)); lou.root.rotation.y = lerp(Math.PI / 2, Math.PI * 0.05, smooth(9.0, 9.8, t));
      lou.pose({ walk: t * 7, walkAmt: t > 4.6 && t < 9.4 ? 1 : 0, slouch: 1, headPitch: t > 9.6 ? 0.25 : 0.1, headYaw: t > 10.5 ? -0.4 : 0 });
      lou.root.visible = t > 4.4;
      // portal window opens as the camera dives in
      win.visible = t > 10.6;
      if (win.visible) { portal.u.tPortal.value = env.tex(world, t); portal.u.uRes.value.set(env.W, env.H); portal.u.uEdgeAmt.value = 1.2; }
      swarm.begin();
      for (const b of noteBursts) { const dt = t - b.t; if (dt < 0 || dt > 1.0) continue; const e = 1 - Math.exp(-dt * 6); for (let i = 0; i < 10; i++) { const a = i * 0.628 + b.t; swarm.push([b.x + Math.cos(a) * e * 3, b.y + Math.sin(a) * e * 3, -6 + D2 + 2 + e * 2], b.tile, 0.35 * (1 - dt), undefined, 2.2); } }
      swarm.end();
      dust.set({ t, c: V0, box: [60, 30, 60], vel: [0.2, 0.4, 0], a: '#ff9ad0', b: '#9ad8ff', size: 0.4, opacity: 0.7, glow: 1.5, px: env.H });
    },
    fx(t: number) { const k = KICKS.reduce((a, q) => a + pulse(t, q, 14), 0); return { outline: 0.6 * smooth(4.6, 5.4, t), outlineCol: '#ff7ac0', impact: t > db(3) - 0.02 && t < db(3) + 0.09 ? 1 : 0, impactBg: '#1a0b2e', tint: Math.min(0.25, k * 0.2), tintCol: '#ff4f9a' }; },
    post(t: number) { const k = KICKS.reduce((a, q) => a + pulse(t, q, 8), 0); return { exposure: 1.12, bloom: 0.75, bloomThreshold: 0.7, vignette: 0.35, zoom: 1 + k * 0.025, ca: k * 1.5, fade: 1 - smooth(0.0, 0.85, t) }; },
  };
  return world;
}
const V0 = new THREE.Vector3(0, 10, 0);
