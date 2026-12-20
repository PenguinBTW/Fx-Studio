// Selected lyric lines shown IN FULL, word by word on the measured onsets (text from the user's aligned file).
// Each word assembles in ~0.18 s starting ~3 frames early; words accumulate into a stacked phrase anchored in the world
// (parallax, lit by the scene); the longest word is the accent (bigger, recoloured). Fits the frame width at reveal time.
import * as THREE from 'three';
import { BlockWord, type Placement } from '../../mcmv/lib/words';
import type { BlockSwarm } from '../../mcmv/lib/voxel';
import { T } from '../../mcmv/lib/atlas';
import { type World, evalCam } from '../../mcmv/lib/core';

export const FULL_LINES = [0, 6, 8, 10, 15, 17, 18];
export interface LWord { w: string; start: number; end: number }
export interface LLine { start: number; end: number; words: LWord[] }
let cache: LLine[] | null = null;
export async function loadLines(): Promise<LLine[]> {
  if (cache) return cache;
  const j = await fetch('data/mcloser/lyrics.json').then((r) => r.json()).catch(() => ({ lines: [] }));
  cache = (j.lines as any[]).map((l) => ({ start: l.start, end: l.end, words: (l.words as any[]).filter((w) => !w.adlib).map((w) => ({ w: String(w.w).replace(/[′’]/g, "'").replace(/[^A-Za-z']/g, '').toUpperCase(), start: w.start, end: w.end })).filter((w) => w.w.length) }));
  return cache;
}

export type LStyle = 'chunky' | 'neon' | 'sparkle' | 'bubble' | 'sky';
const STY: Record<LStyle, { tile: number; edge: number; accent: number; mode: Placement; glow: number; depth: number }> = {
  chunky: { tile: T.woolWhite, edge: T.woolNavy, accent: T.gold, mode: 'drop', glow: 0.25, depth: 3 },
  neon: { tile: T.woolPink, edge: T.darkStone, accent: T.glow, mode: 'pop', glow: 1.6, depth: 2 },
  sparkle: { tile: T.glow, edge: T.woolLilac, accent: T.woolPink, mode: 'swirl', glow: 1.4, depth: 1 },
  bubble: { tile: T.crystal, edge: T.woolTeal, accent: T.lantern, mode: 'rise', glow: 1.2, depth: 2 },
  sky: { tile: T.gold, edge: T.woolAmber, accent: T.woolPink, mode: 'swirl', glow: 0.9, depth: 3 },
};

export class LyricLine {
  readonly words: { bw: BlockWord; local: THREE.Vector3 }[] = [];
  readonly anchor = new THREE.Object3D();
  constructor(line: LLine, world: World, aspect: number, opts: { style: LStyle; dist?: number; up?: number; right?: number; at?: number; maxRow?: number; fill?: number; anchorPos?: THREE.Vector3; anchorQuat?: THREE.Quaternion }) {
    const st = STY[opts.style], dist = opts.dist ?? 10;
    // rows: wrap so each row has at most maxRow letters
    const maxRow = opts.maxRow ?? (aspect < 1 ? 9 : 16);
    const rows: LWord[][] = [[]]; let len = 0;
    for (const w of line.words) { if (len + w.w.length > maxRow && rows[rows.length - 1]!.length) { rows.push([]); len = 0; } rows[rows.length - 1]!.push(w); len += w.w.length + 1; }
    const accent = line.words.reduce((a, b) => (b.w.length > a.w.length ? b : a), line.words[0]!);
    const cell = 6, rowH = 9;
    const rowW = rows.map((r) => r.reduce((s, w) => s + (w.w.length * cell - 1) * (w === accent ? 1.35 : 1) + cell, -cell));
    const widest = Math.max(...rowW), totalH = rows.length * rowH * 1.1;
    // pose at reveal time: in front of that camera, fitted to `fill` of the visible width
    const t0 = opts.at ?? line.start;
    const s = world.camAt ? world.camAt(t0 + 0.3, { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 45, roll: 0 }) : evalCam(world.cam, t0 + 0.3);
    const fov = s.fov * (aspect < 1 ? 1.32 : 1);
    const visH = 2 * dist * Math.tan((fov * Math.PI) / 360), visW = visH * aspect;
    const scale = Math.min((visW * (opts.fill ?? 0.78)) / widest, (visH * 0.42) / totalH);
    if (opts.anchorPos) { this.anchor.position.copy(opts.anchorPos); this.anchor.quaternion.copy(opts.anchorQuat ?? new THREE.Quaternion()); }
    else {
      const fwd = s.l.clone().sub(s.p).normalize(); let r = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)); if (r.lengthSq() < 1e-4) r.set(1, 0, 0); r.normalize();
      const u = new THREE.Vector3().crossVectors(r, fwd).normalize();
      this.anchor.position.copy(s.p).addScaledVector(fwd, dist).addScaledVector(u, (opts.up ?? 0.18) * visH).addScaledVector(r, (opts.right ?? 0) * visW);
      this.anchor.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, fwd.clone().negate()));
    }
    this.anchor.scale.setScalar(scale); this.anchor.updateMatrixWorld(true);
    const out = line.end + 0.35;
    rows.forEach((row, ri) => {
      let x = -rowW[ri]! / 2;
      for (const w of row) {
        const k = w === accent ? 1.35 : 1, ww = (w.w.length * cell - 1) * k;
        const local = new THREE.Vector3(x + ww / 2, totalH / 2 - (ri + 0.5) * rowH * 1.1, 0);
        const bw = new BlockWord(w.w, { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: scale * k }, w === accent ? st.accent : st.tile,
          { in: w.start - 0.05, dur: 0.18, out, outDur: 0.6, mode: st.mode, glow: st.glow, depth: st.depth, edgeTile: st.edge });
        this.words.push({ bw, local }); x += ww + cell;
      }
    });
    this.place();
  }
  /** recompute world poses (call if the anchor moves, e.g. attached to a moving object) */
  place() {
    this.anchor.updateMatrixWorld(true);
    for (const { bw, local } of this.words) { bw.pose.pos.copy(local).applyMatrix4(this.anchor.matrixWorld); bw.pose.quat!.copy(this.anchor.quaternion); }
  }
  emit(sw: BlockSwarm, t: number, wob = 0.02) { for (const { bw } of this.words) bw.emit(sw, t, wob); }
}
