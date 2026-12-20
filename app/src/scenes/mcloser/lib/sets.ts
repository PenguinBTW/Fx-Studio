// Set builders + the multi-set Section world: one THREE.Scene holding many small sets (each its own group, camera path and
// update) that switch on beats while persistent subjects (Lou, Dee, Pip, swarms, text) carry across — the ICE "world swaps
// around a continuous subject" structure.
import * as THREE from 'three';
import { VoxelWorld, B, type BlockDef } from '../../mcmv/lib/voxel';
import { fbm, hash2, tree, column } from '../../mcmv/lib/build';
import { Sky, type SkyLook } from '../../mcmv/lib/env';
import { type Env, type CamState, applyCam } from '../../mcmv/lib/core';
import { Plants, PL } from './foliage';
import type { FxWorld, Fx } from '../mv';

export type Biome = 'plains' | 'forest' | 'taiga' | 'cherry' | 'desert' | 'mushroom' | 'redcave' | 'purple' | 'reef' | 'meadow';
interface BiomeDef { top: BlockDef; fill: BlockDef; plants: [number, number][]; density: number; tree?: BlockDef; treeP: number; sky: SkyLook; fog: number }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const BIOMES: Record<Biome, BiomeDef> = {
  plains: { top: B.grass!, fill: B.dirt!, plants: [[PL.grass, 6], [PL.tall, 2], [PL.poppy, 1], [PL.dandelion, 1]], density: 0.55, tree: B.leaves!, treeP: 0.006, sky: { top: '#3b6fd0', mid: '#ffb48a', horizon: '#ffd9a8', sun: '#fff2c8', sunDir: V(-0.5, 0.18, -1), sunSize: 0.05, stars: 0 }, fog: 0xffd9a8 },
  forest: { top: B.grass!, fill: B.dirt!, plants: [[PL.grass, 5], [PL.fern, 3], [PL.berry, 1], [PL.mushroomR, 0.3]], density: 0.6, tree: B.leaves!, treeP: 0.03, sky: { top: '#2f5fb8', mid: '#9fd0ff', horizon: '#e8f4ff', sun: '#fff8e0', sunDir: V(0.4, 0.5, -1), sunSize: 0.04, stars: 0 }, fog: 0xcfe6ff },
  taiga: { top: B.snow!, fill: B.dirt!, plants: [[PL.fern, 2], [PL.berry, 1]], density: 0.12, tree: B.snowBlock!, treeP: 0.02, sky: { top: '#4a6aa8', mid: '#c8d8f0', horizon: '#f0f4ff', sun: '#ffffff', sunDir: V(0.3, 0.3, -1), sunSize: 0.04, stars: 0 }, fog: 0xe8eef8 },
  cherry: { top: B.grass!, fill: B.dirt!, plants: [[PL.grass, 4], [PL.pinkFlower, 3], [PL.tulip, 2]], density: 0.6, tree: B.blossom!, treeP: 0.02, sky: { top: '#6a78d8', mid: '#ffc0d8', horizon: '#ffe4ee', sun: '#fff0f6', sunDir: V(-0.3, 0.25, -1), sunSize: 0.05, stars: 0 }, fog: 0xffe0ec },
  desert: { top: B.sand!, fill: B.sandStone!, plants: [[PL.deadBush, 2], [PL.cactusFlower, 1]], density: 0.05, treeP: 0, sky: { top: '#3a5ab0', mid: '#ffb070', horizon: '#ffe0a0', sun: '#fff0c0', sunDir: V(0.6, 0.2, -1), sunSize: 0.06, stars: 0 }, fog: 0xffe0a8 },
  mushroom: { top: B.coralPink!, fill: B.dirt!, plants: [[PL.mushroomR, 3], [PL.mushroomB, 3], [PL.grass, 1]], density: 0.35, treeP: 0, sky: { top: '#5a3aa8', mid: '#d888c8', horizon: '#ffd0e8', sun: '#ffe8ff', sunDir: V(0.2, 0.3, -1), sunSize: 0.05, stars: 0.2 }, fog: 0xf0c0e0 },
  redcave: { top: B.woolRed!, fill: B.darkStone!, plants: [[PL.mushroomR, 2], [PL.deadBush, 1]], density: 0.12, treeP: 0, sky: { top: '#1a0606', mid: '#6a1a12', horizon: '#c84a20', sun: '#ffb070', sunDir: V(0.2, 0.3, -1), sunSize: 0.0, stars: 0 }, fog: 0x8a2a14 },
  purple: { top: B.crystal!, fill: B.darkStone!, plants: [[PL.lily, 1]], density: 0.04, treeP: 0, sky: { top: '#05020f', mid: '#2a0a4a', horizon: '#6a2aa0', sun: '#ffffff', sunDir: V(0.2, 0.4, -1), sunSize: 0.0, stars: 1 }, fog: 0x3a1460 },
  reef: { top: B.sand!, fill: B.sandStone!, plants: [[PL.kelp, 4], [PL.coral, 3]], density: 0.4, treeP: 0, sky: { top: '#0a2a5a', mid: '#1a5a9a', horizon: '#2a8ac8', sun: '#c8f0ff', sunDir: V(0, 1, 0.3), sunSize: 0.0, stars: 0 }, fog: 0x1a5a8a },
  meadow: { top: B.grass!, fill: B.dirt!, plants: [[PL.grass, 4], [PL.tall, 2], [PL.lily, 1], [PL.blue, 1], [PL.poppy, 1], [PL.dandelion, 1]], density: 0.7, tree: B.leaves!, treeP: 0.004, sky: { top: '#3a70d8', mid: '#ffaa80', horizon: '#ffd4a0', sun: '#fff0c0', sunDir: V(-0.6, 0.12, -1), sunSize: 0.055, stars: 0 }, fog: 0xffd0a0 },
};

/** A terrain patch of a biome: rolling ground, trees, dense plants. Returns world, plants, height function. */
export function patch(biome: Biome, x0: number, z0: number, sx: number, sz: number, seed: number, opts: { base?: number; amp?: number; flat?: (x: number, z: number) => number | null; edge?: boolean } = {}) {
  const D = BIOMES[biome], w = new VoxelWorld(), base = opts.base ?? 0, amp = opts.amp ?? 4;
  const hAt = (x: number, z: number) => { const f = opts.flat?.(x, z); if (f !== null && f !== undefined) return f; return Math.round(base + (fbm(x * 0.05, z * 0.05, seed) - 0.5) * amp * 2); };
  for (let x = x0; x < x0 + sx; x++) for (let z = z0; z < z0 + sz; z++) { const h = hAt(x, z); column(w, x, z, h, D.top, D.fill, 3, h - 5); }
  if (D.tree) for (let i = 0; i < sx * sz * D.treeP; i++) { const x = x0 + 2 + Math.floor(hash2(i, seed, 1) * (sx - 4)), z = z0 + 2 + Math.floor(hash2(i, seed, 2) * (sz - 4)); if (opts.flat?.(x, z) !== null && opts.flat?.(x, z) !== undefined) continue; tree(w, x, hAt(x, z) + 1, z, i + seed, D.tree, biome === 'taiga' ? B.log! : B.log!); }
  const plants = new Plants(Math.max(2000, Math.round(sx * sz * D.density * 1.1)));
  plants.scatter(w, [x0, base - 12, z0, x0 + sx - 1, base + 30, z0 + sz - 1], (b) => b === D.top, D.density, D.plants, seed, (x, z) => { const f = opts.flat?.(x, z); return f !== null && f !== undefined; });
  return { w, plants, hAt, biome: D };
}

// ---------------------------------------------------------------------------------------------------------------------
export interface SetDef {
  t0: number; t1: number; name: string;
  group: THREE.Group;
  sky?: SkyLook; fog?: [number, number, number];
  cam(t: number, s: CamState): void;
  update?(t: number, cam: THREE.PerspectiveCamera, env: Env): void;
  fx?(t: number): Fx;
  post?(t: number): Record<string, any>;
  solid?(x: number, y: number, z: number): boolean;
}
/** Worlds within worlds: render another set of the same section into a texture (for snow globes, screens, frames, eyes). */
export interface Nest { peek(set: SetDef, t: number, scale?: number): THREE.Texture | null; bind(sets: SetDef[], scene: THREE.Scene, sky: Sky): void; env: Env | null }
export function makeNest(): Nest {
  const rts = new Map<SetDef, THREE.WebGLRenderTarget>(); let all: SetDef[] = []; let sc: THREE.Scene | null = null; let sk: Sky | null = null;
  const n: Nest = {
    env: null,
    bind(sets, scene, sky) { all = sets; sc = scene; sk = sky; },
    peek(set, t, scale = 0.5) {
      const e = n.env; if (!e || !sc) return null;
      let rt = rts.get(set);
      if (!rt) { rt = new THREE.WebGLRenderTarget(Math.round(e.W * scale), Math.round(e.H * scale), { type: THREE.HalfFloatType, samples: 2 }); rt.texture.colorSpace = THREE.LinearSRGBColorSpace; rts.set(set, rt); }
      const cam = new THREE.PerspectiveCamera(50, e.W / e.H, 0.05, 2400);
      const st: CamState = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 50, roll: 0 }; set.cam(t, st); applyCam(cam, st, e.W / e.H, e.vertical);
      const vis = all.map((s) => s.group.visible); all.forEach((s) => (s.group.visible = s === set));
      const fog = sc.fog as THREE.Fog | null; const fc = fog ? [fog.color.getHex(), fog.near, fog.far] : null;
      if (set.fog && fog) { fog.color.setHex(set.fog[0]); fog.near = set.fog[1]; fog.far = set.fog[2]; }
      if (set.sky && sk) sk.set(set.sky, t); sk?.follow(cam);
      set.update?.(t, cam, e);
      const r = e.renderer, prev = r.getRenderTarget(); r.setRenderTarget(rt); r.clear(true, true, true); r.render(sc, cam); r.setRenderTarget(prev);
      all.forEach((s, i) => (s.group.visible = vis[i]!)); if (fog && fc) { fog.color.setHex(fc[0]!); fog.near = fc[1]!; fog.far = fc[2]!; }
      return rt.texture;
    },
  };
  return n;
}
/** A section world made of many sets; `always` runs every frame (subjects, swarms, text). */
export function section(name: string, t0: number, t1: number, sets: SetDef[], always: (t: number, cam: THREE.PerspectiveCamera, env: Env, set: SetDef) => void, scene: THREE.Scene, sky: Sky, baseFx?: (t: number) => Fx, nest?: Nest): FxWorld {
  for (const s of sets) scene.add(s.group);
  nest?.bind(sets, scene, sky);
  const active = (t: number) => sets.find((s) => t >= s.t0 && t < s.t1) ?? (t < sets[0]!.t0 ? sets[0]! : sets[sets.length - 1]!);
  const fog = scene.fog as THREE.Fog;
  return {
    name, scene, t0, t1, cam: [],
    camAt(t: number, s: CamState) { s.roll = 0; s.fov = 50; active(t).cam(t, s); return s; },
    solid(x, y, z) { return false; },
    update(t: number, camera: THREE.PerspectiveCamera, env: Env) {
      if (nest) nest.env = env;
      const a = active(t);
      for (const s of sets) s.group.visible = s === a;
      if (a.sky) sky.set(a.sky, t); sky.follow(camera);
      if (a.fog) { fog.color.setHex(a.fog[0]); fog.near = a.fog[1]; fog.far = a.fog[2]; }
      a.update?.(t, camera, env);
      always(t, camera, env, a);
    },
    fx(t: number) { const a = active(t); return { ...(baseFx?.(t) ?? {}), ...(a.fx?.(t) ?? {}) }; },
    post(t: number) { return active(t).post?.(t) ?? {}; },
  };
}
export const smoothK = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export const lerpV = (a: THREE.Vector3, b: THREE.Vector3, k: number) => a.clone().lerp(b, k);
