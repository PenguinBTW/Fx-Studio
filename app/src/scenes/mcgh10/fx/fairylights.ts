// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Fairy lights (scene-only): a thin dark wire with warm glass bulbs (instanced) and a few real point lights spread along it, so the
// back wall and the corkboard get warm pools of light; the bulbs breathe on the beat (each bulb a little behind the previous one).
import * as THREE from 'three';
import type { V3 } from '../../../engine/voxel/core/math';

export class FairyLights {
  group = new THREE.Group(); private bulbs: THREE.InstancedMesh; private lights: THREE.PointLight[] = []; private col = new THREE.Color();
  constructor(private pts: V3[], private beats: number[]) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1] + 0.06, p[2])));
    this.group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.006, 5), new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.6 })));
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: true }), pts.length);
    const m = new THREE.Matrix4(); pts.forEach((p, i) => { m.makeScale(1, 1.35, 1).setPosition(p[0], p[1], p[2]); this.bulbs.setMatrixAt(i, m); this.bulbs.setColorAt(i, new THREE.Color(2.6, 1.7, 0.8)); });
    this.group.add(this.bulbs);
    for (let k = 0; k < 4; k++) { const p = pts[Math.round((k + 0.5) / 4 * (pts.length - 1))]!, L = new THREE.PointLight(0xffb060, 3.2, 7, 1.6); L.position.set(p[0], p[1] - 0.15, p[2] + 0.35); this.group.add(L); this.lights.push(L); }
  }
  update(s: number, gain = 1) {
    let pulse = 0; for (const b of this.beats) { const d = s - b; if (d >= 0 && d < 0.45) pulse = Math.max(pulse, Math.exp(-d * 7)); }
    this.pts.forEach((_, i) => { const tw = 0.85 + 0.15 * Math.sin(s * 3 + i * 1.7), k = (1.6 + pulse * 1.3 * Math.max(0, 1 - Math.abs((i / this.pts.length) - ((s * 1.3) % 1)) * 3)) * tw * gain; this.bulbs.setColorAt(i, this.col.setRGB(1.9 * k, 1.15 * k, 0.5 * k)); });
    this.bulbs.instanceColor!.needsUpdate = true;
    for (const L of this.lights) L.intensity = (3.0 + pulse * 1.8) * gain;
  }
}
