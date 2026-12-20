// Rare non-MC elements: sparkle line art that draws itself (heart, ring, star, crown, scribble), a cassette-tape ribbon
// that whips across the camera, and polaroid photos (white frame + a snapshot texture).
import * as THREE from 'three';

export type Shape = 'heart' | 'ring' | 'star' | 'crown' | 'scribble';
function shapePt(s: Shape, u: number): [number, number] {
  const a = u * Math.PI * 2;
  if (s === 'heart') return [16 * Math.pow(Math.sin(a), 3) / 16, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
  if (s === 'ring') return [Math.cos(a), Math.sin(a)];
  if (s === 'star') { const k = Math.floor(u * 10), f = u * 10 - k, r0 = k % 2 ? 0.45 : 1, r1 = k % 2 ? 1 : 0.45, a0 = (k / 10) * Math.PI * 2 + Math.PI / 2, a1 = ((k + 1) / 10) * Math.PI * 2 + Math.PI / 2; return [Math.cos(a0) * r0 * (1 - f) + Math.cos(a1) * r1 * f, Math.sin(a0) * r0 * (1 - f) + Math.sin(a1) * r1 * f]; }
  if (s === 'crown') { const x = u * 2 - 1; const zig = 1 - Math.abs(((u * 4) % 1) * 2 - 1); return u < 0.999 ? [x, 0.2 + zig * 0.6] : [x, 0.2]; }
  return [Math.sin(a * 3) * 0.8 + Math.sin(a * 7) * 0.2, Math.cos(a * 2) * 0.6];
}

export class SparkleLine {
  readonly points: THREE.Points; private pos: Float32Array; private size: Float32Array;
  constructor(readonly n = 320, color = '#fff2c0') {
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 3); this.size = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uCol: { value: new THREE.Color(color) }, uPx: { value: 1080 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aSize; uniform float uPx; varying float vS; void main(){ vS = aSize; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uPx * 0.05 / max(-mv.z, 0.1); }',
      fragmentShader: 'uniform vec3 uCol; varying float vS; void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p); float star = max(0.0, 1.0 - d * 2.0) + max(0.0, 1.0 - abs(p.x) * 14.0) * max(0.0, 1.0 - abs(p.y) * 2.2) + max(0.0, 1.0 - abs(p.y) * 14.0) * max(0.0, 1.0 - abs(p.x) * 2.2); if (star < 0.02 || vS <= 0.0) discard; gl_FragColor = vec4(uCol * star * 2.2, 1.0); }',
    });
    this.points = new THREE.Points(g, mat); this.points.frustumCulled = false;
  }
  /** draw `shape` centred at c (facing quat), radius r, progress 0..1 at time t; fade 0..1 */
  set(t: number, shape: Shape, c: THREE.Vector3, quat: THREE.Quaternion, r: number, progress: number, fade = 1, px = 1080) {
    (this.points.material as THREE.ShaderMaterial).uniforms.uPx!.value = px;
    const v = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) {
      const u = i / this.n, on = u <= progress;
      const [x, y] = shapePt(shape, u); v.set(x * r, y * r, 0).applyQuaternion(quat).add(c);
      const jit = Math.sin(i * 12.9 + t * 9) * 0.04 * r; v.x += jit; v.y += Math.cos(i * 7.1 + t * 7) * 0.04 * r;
      this.pos.set([v.x, v.y, v.z], i * 3);
      const head = on && progress - u < 0.04 ? 2.2 : 1;
      this.size[i] = on ? (0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 11 + i * 3.7))) * head * fade * r * 0.6 : 0;
    }
    this.points.geometry.getAttribute('position').needsUpdate = true; this.points.geometry.getAttribute('aSize').needsUpdate = true;
    this.points.visible = fade > 0.001 && progress > 0;
  }
}

/** Magnetic tape ribbon whipping through space along a sine path between a and b (k = 0..1 progress). */
export class TapeRibbon {
  readonly mesh: THREE.Mesh; private geo: THREE.PlaneGeometry;
  constructor(readonly seg = 120) {
    this.geo = new THREE.PlaneGeometry(1, 1, seg, 1);
    this.mesh = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ color: 0x3a2418, metalness: 0.6, roughness: 0.25, side: THREE.DoubleSide, emissive: 0x120806 }));
    this.mesh.frustumCulled = false; this.mesh.castShadow = true;
  }
  set(t: number, a: THREE.Vector3, b: THREE.Vector3, k: number, width = 0.35, amp = 1.5) {
    const pos = this.geo.getAttribute('position') as THREE.BufferAttribute;
    const dir = b.clone().sub(a), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= this.seg; i++) {
      const u = i / this.seg, uu = Math.min(1, u * 0.35 + k * 0.9), p = a.clone().addScaledVector(dir, uu);
      p.addScaledVector(up, Math.sin(uu * 12 + t * 6) * amp * (1 - uu * 0.5)).addScaledVector(side, Math.cos(uu * 9 + t * 4) * amp * 0.6);
      const tw = Math.sin(uu * 20 + t * 8) * width;
      for (let j = 0; j < 2; j++) { const idx = j * (this.seg + 1) + i; pos.setXYZ(idx, p.x + side.x * (j ? tw : -tw), p.y + (j ? width : -width) * 0.3, p.z + side.z * (j ? tw : -tw)); }
    }
    pos.needsUpdate = true; this.geo.computeVertexNormals(); this.mesh.visible = k > 0 && k < 1.2;
  }
}

/** Polaroid: white frame with a snapshot texture (e.g. a render target of another set). */
export function polaroid(tex: THREE.Texture) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.06, 0.02), new THREE.MeshStandardMaterial({ color: 0xf6f3ea, roughness: 0.7 })); frame.castShadow = true;
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), new THREE.MeshBasicMaterial({ map: tex })); photo.position.set(0, 0.08, 0.012);
  g.add(frame, photo); return g;
}
