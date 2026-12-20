// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Core of the music video: worlds (own THREE.Scene each), keyed camera splines on song time, and portal
// transitions (the next world is rendered into a texture seen THROUGH an object in the current world).
import * as THREE from 'three';

export type V3 = [number, number, number];
export interface CamKey { t: number; p: V3; l: V3; fov?: number; roll?: number; ease?: 'lin' | 'io' | 'in' | 'out' }
export interface CamState { p: THREE.Vector3; l: THREE.Vector3; fov: number; roll: number }

const easeF = { lin: (u: number) => u, io: (u: number) => u * u * (3 - 2 * u), in: (u: number) => u * u * u, out: (u: number) => 1 - Math.pow(1 - u, 3) };
function cr(p0: number, p1: number, p2: number, p3: number, u: number) {
  const u2 = u * u, u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}
/** Catmull-Rom through keyed positions/targets; per-segment easing on time. */
export function evalCam(keys: CamKey[], t: number, out?: CamState): CamState {
  const o = out ?? { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 45, roll: 0 };
  if (t <= keys[0]!.t) { const k = keys[0]!; o.p.set(...k.p); o.l.set(...k.l); o.fov = k.fov ?? 45; o.roll = k.roll ?? 0; return o; }
  const n = keys.length;
  if (t >= keys[n - 1]!.t) { const k = keys[n - 1]!; o.p.set(...k.p); o.l.set(...k.l); o.fov = k.fov ?? 45; o.roll = k.roll ?? 0; return o; }
  let i = 0; while (i < n - 2 && t >= keys[i + 1]!.t) i++;
  const k0 = keys[Math.max(0, i - 1)]!, k1 = keys[i]!, k2 = keys[i + 1]!, k3 = keys[Math.min(n - 1, i + 2)]!;
  const u = easeF[k1.ease ?? 'lin']((t - k1.t) / (k2.t - k1.t));
  for (let a = 0; a < 3; a++) {
    o.p.setComponent(a, cr(k0.p[a]!, k1.p[a]!, k2.p[a]!, k3.p[a]!, u));
    o.l.setComponent(a, cr(k0.l[a]!, k1.l[a]!, k2.l[a]!, k3.l[a]!, u));
  }
  const f = (k: CamKey) => k.fov ?? 45, r = (k: CamKey) => k.roll ?? 0;
  o.fov = cr(f(k0), f(k1), f(k2), f(k3), u); o.roll = cr(r(k0), r(k1), r(k2), r(k3), u);
  return o;
}
export function applyCam(cam: THREE.PerspectiveCamera, s: CamState, aspect: number, vertical = false) {
  cam.position.copy(s.p); cam.up.set(0, 1, 0); cam.lookAt(s.l);
  if (s.roll) cam.rotateZ(s.roll);
  // 9:16: keep the same HORIZONTAL coverage of the central column → fov stays the authored vertical fov × 1.25
  cam.fov = vertical ? Math.min(100, s.fov * 1.32) : s.fov;
  cam.aspect = aspect; cam.updateProjectionMatrix();
}

export interface Portal { t0: number; t1: number; mesh: THREE.Mesh; to: World }
export interface World {
  name: string;
  scene: THREE.Scene;
  t0: number; t1: number;
  cam: CamKey[];
  /** per-frame update; cam is already placed. */
  update(t: number, cam: THREE.PerspectiveCamera, env: Env): void;
  post?(t: number): Record<string, any>;
  portals?: Portal[];
  /** optional: override camera (closed form) instead of keys */
  camAt?(t: number, s: CamState): CamState;
}
export interface Env { W: number; H: number; vertical: boolean; renderer: THREE.WebGLRenderer; tex: (w: World, t: number) => THREE.Texture }

/** Material that shows a texture in SCREEN space (a window into another world), with optional edge glow. */
export function portalMaterial(edge = new THREE.Color('#ffe7a8')) {
  const u = { tPortal: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(1920, 1080) }, uEdge: { value: edge }, uEdgeAmt: { value: 0.0 }, uOpacity: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, transparent: true,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tPortal; uniform vec2 uRes; uniform vec3 uEdge; uniform float uEdgeAmt, uOpacity; varying vec2 vUv;
      void main(){ vec2 s = gl_FragCoord.xy / uRes; vec4 c = texture2D(tPortal, s);
        float e = 1.0 - smoothstep(0.0, 0.06, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
        gl_FragColor = vec4(c.rgb + uEdge * e * uEdgeAmt, uOpacity); }`,
  });
  return { mat, u };
}

export const smooth = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** decaying pulse after time h (0 before) */
export const pulse = (t: number, h: number, decay = 6) => (t < h ? 0 : Math.exp(-(t - h) * decay));

/** The song grid (measured). */
export const BPM = 87.07, BEAT = 60 / BPM, BAR = BEAT * 4, DB0 = 2.14;
export const downbeat = (n: number) => DB0 + n * 2.7565;

/** A pose that faces the camera of world `w` at time t: `dist` ahead, offset right/up in camera space. */
export function facingPose(w: World, t: number, dist: number, right = 0, up = 0) {
  const s = w.camAt ? w.camAt(t, { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 45, roll: 0 }) : evalCam(w.cam, t);
  const fwd = s.l.clone().sub(s.p).normalize();
  const r = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const u = new THREE.Vector3().crossVectors(r, fwd);
  const pos = s.p.clone().addScaledVector(fwd, dist).addScaledVector(r, right).addScaledVector(u, up);
  const m = new THREE.Matrix4().lookAt(pos, s.p, new THREE.Vector3(0, 1, 0));
  const quat = new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
  return { pos, quat };
}

/** Set by the master scene each frame: true when rendering 9:16. */
export const VIEW = { vertical: false };
