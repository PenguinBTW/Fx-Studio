// Shared bits for the "Loser" worlds: key-word block words placed for a world, beat grid, solid-test helper.
import * as THREE from 'three';
import { BlockWord, type Placement } from '../../mcmv/lib/words';
import { type World, evalCam } from '../../mcmv/lib/core';
import type { KeyWord } from '../lib/lyr';
import type { VoxelWorld } from '../../mcmv/lib/voxel';

export const BPM = 83.0, BEAT = 60 / BPM, BAR = BEAT * 4, DB0 = 0.94;
export const db = (n: number) => DB0 + n * BAR;
export const beatsIn = (a: number, b: number) => { const out: number[] = []; for (let k = Math.ceil((a - DB0) / BEAT); DB0 + k * BEAT < b; k++) out.push(DB0 + k * BEAT); return out; };

export interface WordStyle { tile: number; edge: number; mode?: Placement; glow?: number; depth?: number; scale?: number; dist?: number; up?: number; spread?: number }
/** Block words for every key word whose onset is inside [t0, t1): placed facing the camera at their onset, alternating sides. */
export function keyWords(world: World, kws: KeyWord[], t0: number, t1: number, st: WordStyle | ((k: KeyWord, i: number) => WordStyle)) {
  const list: BlockWord[] = [];
  const mine = kws.filter((k) => k.t >= t0 && k.t < t1);
  mine.forEach((k, i) => {
    const s = typeof st === 'function' ? st(k, i) : st;
    const dist = s.dist ?? 9, side = (k.slot === 0 ? -1 : 1) * (s.spread ?? 0);
    const p = screenPose(world, k.t + 0.25, dist, side, s.up ?? 1.2);
    // hold until the next word of a later line (or line end + 0.6 s), then burst
    const next = mine.find((q) => q.line > k.line);
    const out = Math.min(next ? next.t - 0.08 : k.lineEnd + 0.8, k.lineEnd + 1.6, t1 - 0.05);
    const bw = new BlockWord(k.text, { pos: p.pos, quat: p.quat, scale: s.scale ?? 0.09 }, s.tile, { in: k.t - 0.05, dur: Math.min(0.35, Math.max(0.15, k.end - k.t)), out: Math.max(out, k.t + 0.5), outDur: 0.5, mode: s.mode ?? 'pop', glow: s.glow ?? 0.6, depth: s.depth ?? 2, edgeTile: s.edge });
    (bw as any).__slot = k.slot; list.push(bw);
  });
  return list;
}
export const solidOf = (...ws: VoxelWorld[]) => (x: number, y: number, z: number) => ws.some((w) => w.has(x, y, z));
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Pose in front of the world's camera at time t, aligned to the SCREEN (text reads upright for any camera pitch). */
export function screenPose(w: World, t: number, dist: number, right = 0, up = 0) {
  const s = w.camAt ? w.camAt(t, { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 45, roll: 0 }) : evalCam(w.cam, t);
  const fwd = s.l.clone().sub(s.p).normalize();
  let r = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0));
  if (r.lengthSq() < 1e-4) r = new THREE.Vector3(1, 0, 0); r.normalize();
  const u = new THREE.Vector3().crossVectors(r, fwd).normalize();
  const pos = s.p.clone().addScaledVector(fwd, dist).addScaledVector(r, right).addScaledVector(u, up);
  const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, fwd.clone().negate()));
  return { pos, quat };
}

/** Keep words readable through camera cuts: anchor each word in front of the CURRENT camera, facing it, auto-fit to the
 *  frame width (no clipping in 16:9 or 9:16). slot 0 sits higher, slot 1 lower. */
export function followWords(words: BlockWord[], cam: THREE.PerspectiveCamera, dist = 8, baseScale = 0.09) {
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  const visH = 2 * dist * Math.tan((cam.fov * Math.PI) / 360), visW = visH * cam.aspect;
  words.forEach((w) => {
    const slot = (w as any).__slot ?? 0;
    const fit = Math.min(baseScale, (visW * 0.72) / Math.max(1, w.L.width), (visH * 0.2) / Math.max(1, w.L.height));
    w.pose.scale = fit;
    w.pose.pos.copy(cam.position).addScaledVector(fwd, dist).addScaledVector(up, visH * (slot === 0 ? 0.26 : 0.1));
    w.pose.quat!.copy(cam.quaternion);
  });
}
