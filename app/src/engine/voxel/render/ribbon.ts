// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// LightRibbon: a glowing tube that grows along a spline over time (tail-light trails, contrails, sound rings, light writing).
// Pure in time: reveal(t) sets the draw range from the curve start to the head position; colour fades head -> tail.
import * as THREE from 'three';
import type { V3 } from '../core/math';

export interface RibbonOpts { radius?: number; segments?: number; color?: THREE.ColorRepresentation; tail?: THREE.ColorRepresentation; gain?: number; radial?: number }
export class LightRibbon {
  mesh: THREE.Mesh; private count: number; private segs: number; private radial: number;
  constructor(points: V3[], o: RibbonOpts = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    this.segs = o.segments ?? Math.max(32, points.length * 24); this.radial = o.radial ?? 8;
    const geo = new THREE.TubeGeometry(curve, this.segs, o.radius ?? 0.12, this.radial, false);
    const n = geo.attributes.position!.count, col = new Float32Array(n * 3), a = new THREE.Color(o.color ?? 0xffd080), b = new THREE.Color(o.tail ?? o.color ?? 0xff8040), g = o.gain ?? 3;
    for (let i = 0; i < n; i++) { const u = Math.floor(i / (this.radial + 1)) / this.segs, c = b.clone().lerp(a, u); col[i * 3] = c.r * g; col[i * 3 + 1] = c.g * g; col[i * 3 + 2] = c.b * g; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.count = geo.index!.count;
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }));
    this.mesh.frustumCulled = false;
  }
  /** Reveal the ribbon from its start to fraction u (0..1); hidden at 0. */
  reveal(u: number) { const k = Math.max(0, Math.min(1, u)); this.mesh.visible = k > 0.001; this.mesh.geometry.setDrawRange(0, Math.floor((this.count / 6) * k) * 6); }
  /** Pure helper: reveal between t0 and t1 with an ease-out. */
  grow(t: number, t0: number, t1: number) { const u = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))); this.reveal(1 - Math.pow(1 - u, 2)); }
}
