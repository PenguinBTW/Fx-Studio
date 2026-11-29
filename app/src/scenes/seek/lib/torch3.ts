// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEK (from LULL) torch (three.js side): a hand-held incandescent torch as a SpotLight with a measured cookie
// (hot-spot, reflector rings, filament smudge, lens dust, wide dim spill), real shadows, colour
// temperature from the battery, and the physical torch object for the frame-0 / final-shot roll.
import * as THREE from 'three';
import { blackbodyToLinearSRGB } from '../../../engine/spectrum';
import { hash } from './math';
export type V3 = [number, number, number];
export interface TorchPose { pos: V3; yaw: number; pitch: number }

let cookieTex: THREE.CanvasTexture | null = null;
/** Procedural beam cookie (generated once, deterministic). */
export function torchCookie(): THREE.CanvasTexture {
  if (cookieTex) return cookieTex;
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d')!, img = g.createImageData(N, N), d = img.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N * 2 - 1, v = (y + 0.5) / N * 2 - 1;
    const r = Math.hypot(u, v), a = Math.atan2(v, u);
    // reflector imperfection: the beam is never a perfect circle
    const wob = 1 + 0.05 * Math.sin(a * 3 + 0.7) + 0.03 * Math.sin(a * 7 + 2.1);
    const rr = r * wob;
    // broad hot-spot with a slightly elongated filament image just off-centre
    const hs = Math.exp(-Math.pow(rr / 0.2, 2));
    const fil = 0.18 * Math.exp(-Math.pow((u - 0.03) / 0.07, 2) - Math.pow((v + 0.015) / 0.035, 2));
    // corona: a faint bright ring and a darker one, then the wide dim spill with a soft edge
    const corona = 0.05 * Math.exp(-Math.pow((rr - 0.33) / 0.05, 2)) - 0.045 * Math.exp(-Math.pow((rr - 0.43) / 0.05, 2));
    const spill = 0.16 * (1 - smooth01((rr - 0.45) / 0.5)) * (0.9 + 0.1 * Math.cos(a * 5 + 1.3));
    const mid = 0.22 * Math.exp(-Math.pow(rr / 0.42, 2));
    let val = 0.72 * hs + fil + corona + spill + mid;
    for (let k = 0; k < 10; k++) {
      const cx = (hash(k, 3) * 2 - 1) * 0.6, cy = (hash(k, 4) * 2 - 1) * 0.6, rd = 0.015 + 0.035 * hash(k, 5);
      val *= 1 - 0.18 * Math.exp(-Math.pow(Math.hypot(u - cx, v - cy) / rd, 2));
    }
    val *= 1 - smooth01((r - 0.86) / 0.13);
    val = Math.max(0, val);
    const warm = Math.min(1, r * 1.3);
    const i = (y * N + x) * 4;
    d[i] = Math.min(255, 255 * val);
    d[i + 1] = Math.min(255, 255 * val * (0.97 - 0.07 * warm));
    d[i + 2] = Math.min(255, 255 * val * (0.92 - 0.16 * warm));
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  cookieTex = new THREE.CanvasTexture(cv);
  cookieTex.colorSpace = THREE.SRGBColorSpace;
  return cookieTex;
}
const smooth01 = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export class Torch {
  readonly light: THREE.SpotLight;
  readonly target = new THREE.Object3D();
  readonly object: THREE.Group;
  /** candela at full battery, at the zone's working exposure (calibrated per project) */
  peak = 1.6;
  constructor(scene: THREE.Scene, shadowSize = 1024) {
    this.light = new THREE.SpotLight(0xffffff, 1, 0, 30 * Math.PI / 180, 0.35, 2);
    this.light.castShadow = true;
    this.light.shadow.mapSize.set(shadowSize, shadowSize);
    this.light.shadow.camera.near = 0.04;
    this.light.shadow.camera.far = 60;
    this.light.shadow.bias = -0.0003;
    this.light.shadow.normalBias = 0.02;
    this.light.shadow.radius = 3;
    this.light.map = torchCookie();
    this.light.target = this.target;
    scene.add(this.light, this.target);
    this.object = makeTorchObject();
    this.object.visible = false;
    scene.add(this.object);
  }
  /** Place the beam from a hand pose (or from the torch object when it lies on the floor). */
  update(level: number, kelvin: number, hand: TorchPose, obj: { pos: V3; yaw: number; roll: number; held: number } | null) {
    let pos = hand.pos, yaw = hand.yaw, pitch = hand.pitch;
    this.object.visible = !!obj && obj.held < 0.999;
    if (obj) {
      // torch lying on the floor: beam from its lens, pointing along its axis (rolls in an arc → the beam sweeps)
      this.object.position.set(obj.pos[0], obj.pos[1], obj.pos[2]);
      this.object.rotation.set(0, obj.yaw, 0, 'YXZ');
      this.object.children[0]!.rotation.z = obj.roll;
      const lens: V3 = [obj.pos[0] - Math.sin(obj.yaw) * 0.11, obj.pos[1] + 0.006, obj.pos[2] - Math.cos(obj.yaw) * 0.11];
      const k = obj.held;
      pos = [lens[0] + (hand.pos[0] - lens[0]) * k, lens[1] + (hand.pos[1] - lens[1]) * k, lens[2] + (hand.pos[2] - lens[2]) * k];
      yaw = obj.yaw + (hand.yaw - obj.yaw) * k; pitch = 0.01 + (hand.pitch - 0.01) * k;
      // the object follows toward the hand as it is picked up, then leaves frame
      this.object.position.lerp(new THREE.Vector3(...hand.pos), k);
    }
    this.light.position.set(pos[0], pos[1], pos[2]);
    const dir = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    this.target.position.set(pos[0] + dir.x, pos[1] + dir.y, pos[2] + dir.z);
    const [r, g, b] = blackbodyToLinearSRGB(kelvin);
    this.light.color.setRGB(r, g, b);
    this.light.intensity = this.peak * level;
    this.light.visible = level > 0.0005;
    const lensMat = (this.object.userData.lens as THREE.MeshStandardMaterial);
    lensMat.emissive.setRGB(r, g, b);
    lensMat.emissiveIntensity = 3 * level;
  }
}

/** The torch as an object: dented aluminium tube, flared head, lens, yellow star sticker. Axis along -z. */
export function makeTorchObject(plastic?: number): THREE.Group {
  const g = new THREE.Group(), spin = new THREE.Group();
  g.add(spin);
  // a child's torch is coloured plastic; only the carried one is the dented aluminium kind
  const metal = plastic === undefined ? new THREE.MeshStandardMaterial({ color: 0x8c8f94, metalness: 0.85, roughness: 0.38 }) : new THREE.MeshStandardMaterial({ color: plastic, metalness: 0, roughness: 0.42 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.17, 24), metal);
  body.rotation.x = Math.PI / 2; body.position.z = 0.03; spin.add(body);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.0175, 0.05, 24), metal);
  head.rotation.x = Math.PI / 2; head.position.z = -0.08; spin.add(head);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0172, 0.0172, 0.06, 24), rubber);
  grip.rotation.x = Math.PI / 2; grip.position.z = 0.07; spin.add(grip);
  const lens = new THREE.MeshStandardMaterial({ color: plastic === undefined ? 0x222222 : 0xb8c2c8, metalness: plastic === undefined ? 0 : 0.6, roughness: 0.15, emissive: 0xffe0b0, emissiveIntensity: 0 });
  if (plastic !== undefined) { const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0035, 8, 24), new THREE.MeshStandardMaterial({ color: 0xd8dde0, metalness: 1, roughness: 0.2 })); rim.position.z = -0.105; spin.add(rim); }
  const lm = new THREE.Mesh(new THREE.CircleGeometry(0.023, 24), lens);
  lm.position.z = -0.1051; lm.rotation.y = Math.PI; spin.add(lm);
  const star = new THREE.Mesh(starShape(0.016, 0.0072), new THREE.MeshStandardMaterial({ color: 0xffc81e, roughness: 0.45 }));
  star.position.set(0, 0.0168, 0.0); star.rotation.x = -Math.PI / 2; spin.add(star);
  g.userData.lens = lens;
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
export function starShape(R: number, r: number): THREE.ShapeGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r : R;
    if (i === 0) s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  s.closePath();
  return new THREE.ShapeGeometry(s);
}
