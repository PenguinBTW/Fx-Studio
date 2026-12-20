// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// warhook gate damage: everything lives in the door-leaf frame, so it moves with the leaves (bulge, crack ajar, Bram's exit).
// Leaf-local frame (before the right leaf's mirror): x = blocks from the hinge toward the seam, y = blocks above G + 1,
// z = 0 outer face (meadow), 1 inner face (town). The ram hits the seam at world (1, G + 4.5): local (4 | 3, 3.5).
// Cracks: jagged polylines of thin dark bars on BOTH faces, grown on BOOM (stage 1) and on "cracked" (stage 2).
// Splinters: planks torn inward around the impact; dark gaps where planks broke; flying chunks that land in the courtyard.
import * as THREE from 'three';
import { clamp, hash3, type V3 } from '../../engine/voxel/core/math';
import { mat } from './props';

interface Seg { mesh: THREE.Mesh; stage: 0 | 1; t0: number; t1: number; len: number }
export interface Damage { group: THREE.Group; update: (wt: number) => void }

/** damage for one leaf; `seamX` = local x of the leaf's free edge, `seed` varies the pattern per leaf */
export function buildDamage(seamX: number, seed: number, boom: number, cracked: number): Damage {
  const g = new THREE.Group(), segs: Seg[] = [], dark = mat(0x140c06), split = mat(0x8a6038), raw = mat(0xb08452);
  const hit: [number, number] = [seamX - 0.05, 3.5];
  const addCrack = (stage: 0 | 1, pts: [number, number][], w: number) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i]!, pts[i + 1]!], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      for (const z of [-0.012, 1.012]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1, w, 0.03).translate(0.5, 0, 0), dark); m.position.set(a[0], a[1], z); m.rotation.z = ang; m.scale.x = 0.0001; g.add(m);
        const n = pts.length - 1, base = stage === 0 ? boom : cracked, span = stage === 0 ? 0.09 : 0.22;
        segs.push({ mesh: m, stage, t0: base + (i / n) * span, t1: base + ((i + 1) / n) * span, len });
      }
    }
  };
  const jag = (k: number, ang: number, L: number, n: number, from: [number, number] = hit): [number, number][] => {
    const pts: [number, number][] = [from]; let [x, y] = from;
    for (let i = 1; i <= n; i++) { const a = ang + (hash3(seed, k, i) - 0.5) * 0.9, s = L / n; x += Math.cos(a) * s; y += Math.sin(a) * s; x = Math.min(seamX - 0.02, Math.max(0.05, x)); y = Math.max(0.05, Math.min(7.7, y)); pts.push([x, y]); }
    return pts;
  };
  // stage 1 (BOOM): a burst of 6 cracks from the seam, biased back into the leaf (toward the hinge = -x)
  for (let k = 0; k < 6; k++) { const ang = Math.PI + (k / 5 - 0.5) * 2.6 + (hash3(seed, k, 9) - 0.5) * 0.3; addCrack(0, jag(k, ang, 1.1 + hash3(seed, k, 3) * 0.9, 4), 0.07); }
  // stage 2 ("cracked"): the long cracks run on toward the hinge and the ground, with branches
  for (let k = 0; k < 4; k++) { const ang = Math.PI + (k / 3 - 0.5) * 1.8, main = jag(10 + k, ang, 2.4 + hash3(seed, k, 5) * 1.2, 6); addCrack(1, main, 0.08); const mid = main[3]!; addCrack(1, jag(20 + k, ang + (hash3(seed, k, 7) > 0.5 ? 0.8 : -0.8), 0.9, 3, mid), 0.05); }
  // broken plank gaps + torn splinters pointing into the town (z > 1) around the impact
  const torn: THREE.Object3D[] = [];
  for (let k = 0; k < 4; k++) { const x = hit[0] - 0.25 - hash3(seed, k, 11) * 0.9, y = hit[1] - 0.7 + hash3(seed, k, 12) * 1.4, gap = new THREE.Mesh(new THREE.BoxGeometry(0.22 + hash3(seed, k, 13) * 0.3, 0.12 + hash3(seed, k, 14) * 0.14, 1.04), dark); gap.position.set(x, y, 0.5); gap.visible = false; g.add(gap); torn.push(gap); }
  for (let k = 0; k < 7; k++) {
    const piv = new THREE.Group(), L = 0.35 + hash3(seed, k, 15) * 0.45, sp = new THREE.Mesh(new THREE.BoxGeometry(0.1, L, 0.09).translate(0, L / 2, 0), k % 2 ? raw : split);
    sp.castShadow = true; piv.add(sp); piv.position.set(hit[0] - 0.1 - hash3(seed, k, 16) * 0.7, hit[1] - 0.6 + hash3(seed, k, 17) * 1.2, 1.0);
    piv.rotation.set(1.1 + hash3(seed, k, 18) * 0.6, 0, (hash3(seed, k, 19) - 0.5) * 2.2); piv.scale.setScalar(0.0001); g.add(piv); torn.push(piv);
  }
  const update = (wt: number) => {
    for (const s of segs) { const k = clamp((wt - s.t0) / Math.max(0.001, s.t1 - s.t0)); s.mesh.scale.x = Math.max(0.0001, s.len * k); s.mesh.visible = k > 0; }
    torn.forEach((o, i) => { if (o instanceof THREE.Mesh) o.visible = wt >= boom + 0.02; else o.scale.setScalar(wt < boom ? 0.0001 : Math.min(1, (wt - boom) / 0.05) * (1 + (i % 3) * 0.1)); });
  };
  return { group: g, update };
}

/** flying wood chunks from the seam into the courtyard: ballistic, spinning, then resting on the ground */
export function chunkPose(k: number, wt: number, boom: number, ground: number): { p: V3; r: V3; visible: boolean } {
  const o: V3 = [1 + (hash3(k, 1, 1) - 0.5) * 0.8, ground + 3.5 + (hash3(k, 2, 1) - 0.5) * 1.6, -59.9];
  if (wt < boom) return { p: o, r: [0, 0, 0], visible: false };
  const v: V3 = [(hash3(k, 3, 1) - 0.5) * 9, 2 + hash3(k, 4, 1) * 5, 4 + hash3(k, 5, 1) * 9], dt = wt - boom, gR = 16;
  const T = (v[1] + Math.sqrt(v[1] * v[1] + 2 * gR * (o[1] - ground - 0.06))) / gR, u = Math.min(dt, T), slide = dt > T ? Math.min(0.4, (dt - T)) * 0.5 : 0;
  return { p: [o[0] + v[0] * (u + slide * 0.3), Math.max(ground + 0.06, o[1] + v[1] * u - 0.5 * gR * u * u), o[2] + v[2] * (u + slide * 0.3)], r: [u * 14 * (hash3(k, 6, 1) - 0.5), u * 9, dt > T ? Math.PI / 2 : u * 11], visible: true };
}

// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
