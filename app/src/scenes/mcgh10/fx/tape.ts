// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Magnetic tape ribbon (scene-only): a flat glossy brown ribbon swept along a curve, gently twisting, that unspools from its start
// over time (draw range grows with the head), with a soft rim sheen that slides along it. Used for the two strands that pour out of
// the giant cassette and trace a heart in the sky.
import * as THREE from 'three';
import type { V3 } from '../../../engine/voxel/core/math';
import { clamp } from '../../../engine/voxel/core/math';

export class TapeRibbon {
  mesh: THREE.Mesh; private n: number;
  constructor(pts: V3[], width = 5, o: { twist?: number; normal?: V3 } = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const N = (this.n = Math.max(64, pts.length * 12)), pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const ref = new THREE.Vector3(...(o.normal ?? [0, 0, 1])), tw = o.twist ?? 0.6;
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u), side = new THREE.Vector3().crossVectors(t, ref).normalize();
      const a = Math.sin(u * Math.PI * 6) * tw, s2 = side.clone().applyAxisAngle(t, a).multiplyScalar(width / 2);
      pos.push(p.x - s2.x, p.y - s2.y, p.z - s2.z, p.x + s2.x, p.y + s2.y, p.z + s2.z); uv.push(u, 0, u, 1);
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // tape: dark brown with a fine longitudinal grain + lighter edges
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 32; const c = cv.getContext('2d')!; c.fillStyle = '#4a2a18'; c.fillRect(0, 0, 512, 32); for (let y = 0; y < 32; y++) { c.fillStyle = `rgba(${120 + (y * 37) % 60},${70 + (y * 23) % 30},40,0.25)`; c.fillRect(0, y, 512, 1); } c.fillStyle = '#7a4a2a'; c.fillRect(0, 0, 512, 2); c.fillRect(0, 30, 512, 2);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(12, 1);
    this.mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.28, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.6, sheenColor: new THREE.Color(1, 0.7, 0.45) }));
    this.mesh.castShadow = true; this.mesh.frustumCulled = false;
  }
  /** unspool from the start: visible fraction 0..1 */
  reveal(u: number) { const k = clamp(u); this.mesh.visible = k > 0.002; this.mesh.geometry.setDrawRange(0, Math.floor(this.n * k) * 6); }
}
