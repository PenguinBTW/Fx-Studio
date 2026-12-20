// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act plumbing: each act owns a group (its set + props + words), knows when it is on screen, supplies the look and
// updates its own time-dependent state (pure functions of song time s / world time wt).
import * as THREE from 'three';
import type { Look } from '../../../engine/voxel/render/looks';
import type { Font } from '../../icefairy/lib/vfont';
import { Text3D, type TextMat } from '../../icefairy/lib/text3d';
import { easeOutBack, clamp } from '../../../engine/voxel/core/math';

export interface Fonts { serif: Font; serifB: Font; script: Font; kunstler: Font; brush: Font; magneto: Font; cooper: Font; ravie: Font; showg: Font; broadway: Font; sign: Font; round: Font; gill: Font; harlow: Font }
export interface Act { name: string; group: THREE.Group; on(s: number): boolean; look(s: number): Look | null; update(s: number, wt: number): void }

export interface Word { tx: Text3D; t0: number; t1: number; style?: 'pop' | 'rise' | 'drop' | 'fade' | 'none'; build?: number; stagger?: number; out?: number }
/** Create a Text3D word, optionally overriding its material (neon / emissive basic). */
export function word(text: string, font: Font, size: number, mat: TextMat, o: { depth?: number; emissive?: number; ls?: number; basic?: THREE.Color; align?: 'left' | 'center' | 'right' } = {}) {
  const tx = new Text3D(text, { font, size, mat, depth: o.depth ?? size * 0.14, emissive: o.emissive ?? 0.3, ls: o.ls, align: o.align });
  if (o.basic) { const m = new THREE.MeshBasicMaterial({ color: o.basic, toneMapped: true }); for (const g of tx.glyphs) g.mesh.material = m; }
  return tx;
}
/** 0..1 overshoot build from t0 over d seconds */
export const build = (s: number, t0: number, d = 0.25) => easeOutBack(clamp((s - t0) / d));
export const k01 = (s: number, t0: number, d: number) => clamp((s - t0) / d);
export function animWords(ws: Word[], s: number) { for (const w of ws) w.tx.animate(s, w.t0, w.t1, { build: w.build, style: w.style, stagger: w.stagger, out: w.out }); }
