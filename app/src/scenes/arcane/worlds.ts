// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SET PIECES B, C, D for the Arcane edit (A is crackworld.ts). Each takes frames out into 3D space:
//  B CHALK MEMORIES: her frame turns to chalk line art, the show's hallucination ghosts float out of it as chalk drawings in 3D and
//    circle her while the camera orbits, boiling doodles cage her, then the frame burns away into the next shot.
//  C MEMORY STACK: her memories hang as frames in a column; a hand-drawn monkey bomb bounces down them and the camera falls after it;
//    it detonates as a 2D explosion that fills the screen.
//  D SISTERS SPLIT: Vi and Jinx on two 3D panels crash together; the paint bursts into droplets that hang in slow-mo, then reform
//    into the final frame.
import * as THREE from 'three';
import type { FootageSource } from '../../engine/footage';
import { doodle, explosion, stroke, boilFrame, rnd, PINK, BLUE, CYAN, CHALK, type Pt } from './handdrawn';

const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const F = `precision highp float; varying vec2 vUv; uniform sampler2D uT; uniform vec4 uCrop; uniform float uChalk, uBurn, uAdd, uBright, uAlpha, uTime; uniform vec2 uPx;
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){
  vec2 q = uCrop.xy + vUv * uCrop.zw; vec3 c = texture2D(uT, q).rgb * uBright; float a = uAlpha;
  if (uChalk > 0.0) { // chalk line art: luminance edges as grainy chalk on near-black
    float gx = lum(texture2D(uT, q + vec2(uPx.x, 0.0)).rgb) - lum(texture2D(uT, q - vec2(uPx.x, 0.0)).rgb);
    float gy = lum(texture2D(uT, q + vec2(0.0, uPx.y)).rgb) - lum(texture2D(uT, q - vec2(0.0, uPx.y)).rgb);
    float ed = smoothstep(0.05, 0.22, length(vec2(gx, gy))) * (0.55 + 0.45 * h(floor(q * 900.0) + floor(uTime * 12.0)));
    vec3 ch = vec3(0.012, 0.01, 0.02) + vec3(0.96, 0.94, 0.9) * ed;
    c = mix(c, ch, uChalk); if (uAdd > 0.5) a *= ed;
  }
  if (uBurn > 0.0) { // dissolve with a glowing burnt edge
    float nz = n2(vUv * 7.0) * 0.7 + n2(vUv * 23.0) * 0.3; float th = uBurn * 1.15;
    if (nz < th - 0.06) discard;
    c = mix(c, vec3(1.6, 0.55, 0.15), smoothstep(th + 0.04, th - 0.03, nz));
  }
  if (a < 0.01) discard; gl_FragColor = vec4(c, a);
}`;
export const fmat = (o: { add?: boolean; crop?: [number, number, number, number] } = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, transparent: true, side: THREE.DoubleSide,
  depthWrite: !o.add, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
  uniforms: { uT: { value: null }, uCrop: { value: new THREE.Vector4(...(o.crop ?? [0.12, 0.14, 0.76, 0.72])) }, uChalk: { value: 0 }, uBurn: { value: 0 }, uAdd: { value: o.add ? 1 : 0 }, uBright: { value: 1 }, uAlpha: { value: 1 }, uTime: { value: 0 }, uPx: { value: new THREE.Vector2(1.5 / 1920, 1.5 / 1080) } } });
const PW = 3.2, PH = 1.8;
const fillDist = (fov = 50) => (PH / 2) / Math.tan(THREE.MathUtils.degToRad(fov / 2));
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A transparent canvas-textured plane for hand-drawn things living in 3D. */
function drawPlane(w: number, h: number, px = 512) {
  const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  return { m, cv, tex, ctx: cv.getContext('2d')! };
}

// ------------------------------------------------------------------ B: chalk memories
export interface ChalkWorld { g: THREE.Group; frame: THREE.Mesh; fm: THREE.ShaderMaterial; next: THREE.Mesh; nm: THREE.ShaderMaterial; ghosts: THREE.Mesh[]; gm: THREE.ShaderMaterial[]; cage: ReturnType<typeof drawPlane>[] }
export function buildChalk(scene: THREE.Scene): ChalkWorld {
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const fm = fmat(); const frame = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), fm); g.add(frame);
  const nm = fmat(); const next = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), nm); next.position.z = -0.6; g.add(next);
  const gm = [fmat({ add: true }), fmat({ add: true })];
  const ghosts = gm.map((m) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.84), m); g.add(q); return q; });
  const cage = Array.from({ length: 7 }, () => { const d = drawPlane(0.9, 0.9, 256); g.add(d.m); return d; });
  return { g, frame, fm, next, nm, ghosts, gm, cage };
}
export function updateChalk(w: ChalkWorld, cam: THREE.PerspectiveCamera, e: number, t0: number, t1: number,
  her: [FootageSource, number], ghostSrc: [FootageSource, number][], next: [FootageSource, number]) {
  w.g.visible = true; const d = t1 - t0, k = (e - t0) / d, bf = boilFrame(e);
  w.fm.uniforms.uT!.value = her[0].frame(her[1]); w.nm.uniforms.uT!.value = next[0].frame(next[1]);
  w.fm.uniforms.uChalk!.value = sm(0.05, 0.2, k); w.fm.uniforms.uTime!.value = e;
  w.fm.uniforms.uBurn!.value = sm(0.72, 0.97, k);
  // ghosts float out of the frame and circle her
  w.ghosts.forEach((q, i) => {
    const m = w.gm[i]!; m.uniforms.uT!.value = ghostSrc[i]![0].frame(ghostSrc[i]![1]); m.uniforms.uChalk!.value = 1; m.uniforms.uTime!.value = e;
    const out = sm(0.18, 0.45, k), a = (i ? Math.PI : 0) + k * 4.2;
    q.position.set(Math.cos(a) * 1.9 * out, 0.15 * Math.sin(a * 1.3) + (i ? -0.2 : 0.25), Math.sin(a) * 1.2 * out + 0.2);
    q.lookAt(cam.position); q.visible = k > 0.15 && k < 0.85; m.uniforms.uAlpha!.value = sm(0.15, 0.3, k) * (1 - sm(0.75, 0.85, k));
  });
  // the doodle cage: boiling scribbles hanging in a ring around her
  w.cage.forEach((p, i) => {
    const a = (i / w.cage.length) * 6.283 + k * 1.2; p.m.position.set(Math.cos(a) * 1.5, (rnd(i, 2) - 0.5) * 1.2, Math.sin(a) * 1.0 + 0.2); p.m.lookAt(cam.position);
    p.ctx.clearRect(0, 0, 256, 256); p.ctx.fillStyle = 'rgba(0,0,0,0.004)'; p.ctx.fillRect(0, 0, 1, 1);
    doodle(p.ctx, ['x', 'scribble', 'spiral', 'teeth', 'monkey', 'crack', 'star'][i]!, 128, 128, 90, { w: 9, col: i % 2 ? CHALK : PINK, boil: bf, on: (k - 0.3 - i * 0.03) * 4, glow: 1, seed: 300 + i, chalk: 0.7 });
    p.tex.needsUpdate = true; p.m.visible = k > 0.3 && k < 0.9;
  });
  // camera: starts filling the frame, orbits round as the ghosts come out, then pushes through the burnt hole into the next frame
  const orbit = sm(0.15, 0.7, k), push = sm(0.75, 1, k);
  const a = -0.9 * orbit + 0.5 * orbit * orbit;
  const r = fillDist() + 1.4 * orbit * (1 - push);
  cam.up.set(0, 1, 0);
  cam.position.set(Math.sin(a) * r, 0.25 * orbit * (1 - push), Math.cos(a) * r).lerp(new THREE.Vector3(0, 0, -0.6 + fillDist()), push);
  cam.lookAt(0, 0, -0.6 * push); cam.fov = 50; cam.updateProjectionMatrix();
}

// ------------------------------------------------------------------ C: memory stack + monkey bomb
export interface StackWorld { g: THREE.Group; frames: THREE.Mesh[]; fms: THREE.ShaderMaterial[]; bomb: ReturnType<typeof drawPlane>; boom: ReturnType<typeof drawPlane> }
const STEP = 2.4;
export function buildStack(scene: THREE.Scene, n: number): StackWorld {
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const fms = Array.from({ length: n }, () => fmat());
  const frames = fms.map((m, i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), m); q.rotation.x = -Math.PI / 2 + 0.25 * Math.sin(i * 1.7); q.rotation.z = 0.35 * Math.sin(i * 2.3); q.position.set(Math.sin(i * 1.9) * 0.9, -i * STEP, Math.cos(i * 1.3) * 0.5); g.add(q); return q; });
  const bomb = drawPlane(0.7, 0.7, 256); g.add(bomb.m);
  const boom = drawPlane(4.2, 4.2, 1024); g.add(boom.m);
  return { g, frames, fms, bomb, boom };
}
export function updateStack(w: StackWorld, cam: THREE.PerspectiveCamera, e: number, t0: number, t1: number, srcs: [FootageSource, number][]) {
  w.g.visible = true; const d = t1 - t0, k = Math.min(1, (e - t0) / d), bf = boilFrame(e);
  srcs.forEach(([s, t], i) => { const m = w.fms[i]; if (!m) return; m.uniforms.uT!.value = s.frame(t); (m.uniforms.uCrop!.value as THREE.Vector4).set(0.18, 0.16, 0.64, 0.68); });
  const n = w.frames.length, depth = (n - 1) * STEP;
  // the camera falls down the column with an accelerating ease; the bomb bounces from frame to frame just ahead of it
  const fall = Math.pow(k, 1.6) * depth;
  const camY = 1.6 - fall;
  cam.up.set(0, 0, -1); cam.position.set(Math.sin(k * 5) * 0.4, camY, 0.25); cam.lookAt(Math.sin(k * 5 + 0.4) * 0.3, camY - 3, 0); cam.fov = 68; cam.updateProjectionMatrix();
  const seg = (fall + 1.2) / STEP, j = Math.floor(seg), f = seg - j;
  const by = -j * STEP - f * STEP + Math.sin(f * Math.PI) * 0.8;
  w.bomb.m.position.set(Math.sin(j * 1.9) * 0.6, by + 0.3, 0.1); w.bomb.m.lookAt(cam.position); w.bomb.m.visible = k < 0.97;
  const bc = w.bomb.ctx; bc.clearRect(0, 0, 256, 256); bc.fillStyle = 'rgba(0,0,0,0.004)'; bc.fillRect(0, 0, 1, 1);
  doodle(bc, 'monkey', 128, 140, 70, { w: 10, col: PINK, boil: bf, glow: 1.2, seed: 401, chalk: 0.4 });
  stroke(bc, [[150, 70], [170, 40], [190, 30]] as Pt[], { w: 6, col: CHALK, boil: bf, seed: 402 });
  for (let i = 0; i < 5; i++) doodle(bc, 'sparkle', 192 + (rnd(bf, i) - 0.5) * 30, 28 + (rnd(i, bf) - 0.5) * 30, 10, { w: 3, col: '#ffd76a', boil: bf, glow: 1, seed: 410 + i });
  w.bomb.tex.needsUpdate = true;
  // detonation in the last beat: a hand-drawn explosion that fills the screen
  const bt = (k - 0.9) / 0.1 * d * 0.25;
  w.boom.m.visible = k > 0.9; w.boom.m.position.set(0, camY - 2.2, 0); w.boom.m.lookAt(cam.position);
  const xc = w.boom.ctx; xc.clearRect(0, 0, 1024, 1024); xc.fillStyle = 'rgba(0,0,0,0.004)'; xc.fillRect(0, 0, 1, 1);
  if (k > 0.9) explosion(xc, 512, 512, 380, bt, { seed: 33, fill: '#ff4fb8', core: '#fff3fb', sparks: '#7ff7ff' });
  w.boom.tex.needsUpdate = true; (w.boom.m.material as THREE.MeshBasicMaterial).blending = THREE.NormalBlending;
}

// ------------------------------------------------------------------ D: sisters split
export interface SplitWorld { g: THREE.Group; a: THREE.Mesh; b: THREE.Mesh; am: THREE.ShaderMaterial; bm: THREE.ShaderMaterial; drops: THREE.InstancedMesh; seeds: Float32Array; fin: THREE.Mesh; finm: THREE.ShaderMaterial }
export function buildSplit(scene: THREE.Scene): SplitWorld {
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const am = fmat(), bm = fmat(), finm = fmat();
  const a = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.62, PH), am); const b = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.62, PH), bm); g.add(a, b);
  const fin = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), finm); g.add(fin);
  const N = 900; const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), N); g.add(drops);
  const seeds = new Float32Array(N * 4); for (let i = 0; i < N; i++) { seeds[i * 4] = rnd(i, 1); seeds[i * 4 + 1] = rnd(i, 2); seeds[i * 4 + 2] = rnd(i, 3); seeds[i * 4 + 3] = rnd(i, 4); }
  for (let i = 0; i < N; i++) drops.setColorAt(i, new THREE.Color(i % 3 === 0 ? PINK : i % 3 === 1 ? BLUE : CYAN));
  return { g, a, b, am, bm, drops, seeds, fin, finm };
}
export function updateSplit(w: SplitWorld, cam: THREE.PerspectiveCamera, e: number, t0: number, tHit: number, t1: number, vi: [FootageSource, number], jinx: [FootageSource, number], fin: [FootageSource, number]) {
  w.g.visible = true; const bf = boilFrame(e); void bf;
  w.am.uniforms.uT!.value = vi[0].frame(vi[1]); w.bm.uniforms.uT!.value = jinx[0].frame(jinx[1]); w.finm.uniforms.uT!.value = fin[0].frame(fin[1]);
  (w.am.uniforms.uCrop!.value as THREE.Vector4).set(0.22, 0.14, 0.5, 0.72); (w.bm.uniforms.uCrop!.value as THREE.Vector4).set(0.28, 0.14, 0.5, 0.72);
  const pre = sm(t0, tHit, e); const ip = pre * pre * pre;
  // the panels swing in from either side, tilted toward each other, and smash at tHit
  w.a.position.set(-1.75 + 0.75 * ip, 0, 0); w.a.rotation.y = 0.55 * (1 - ip); w.b.position.set(1.75 - 0.75 * ip, 0, 0); w.b.rotation.y = -0.55 * (1 - ip);
  w.a.visible = w.b.visible = e < tHit;
  // droplets: burst at the hit, hang in slow-mo, then reform into the final frame
  const after = e - tHit, reform = sm(tHit + (t1 - tHit) * 0.55, t1, e);
  const m4 = new THREE.Matrix4(), N = w.drops.count;
  for (let i = 0; i < N; i++) {
    const s = w.seeds; const dir = new THREE.Vector3(s[i * 4]! - 0.5, s[i * 4 + 1]! - 0.5, s[i * 4 + 2]! - 0.3).normalize();
    const burst = 1 - Math.exp(-Math.max(0, after) * 9), slow = Math.max(0, after) * 0.15;
    const p = dir.multiplyScalar((burst * 2.4 + slow) * (0.4 + s[i * 4 + 3]!));
    const home = new THREE.Vector3((s[i * 4]! - 0.5) * PW, (s[i * 4 + 1]! - 0.5) * PH, 0);
    p.lerp(home, reform); const sc = e < tHit ? 0 : (0.6 + s[i * 4 + 3]! * 1.4) * (1 - reform * 0.8);
    m4.makeScale(sc, sc, sc).setPosition(p); w.drops.setMatrixAt(i, m4);
  }
  w.drops.instanceMatrix.needsUpdate = true; w.drops.visible = e >= tHit;
  w.fin.visible = reform > 0; w.finm.uniforms.uAlpha!.value = reform;
  const shake = e > tHit && after < 0.25 ? Math.sin(after * 90) * 0.08 * (1 - after / 0.25) : 0;
  cam.up.set(0, 1, 0); cam.position.set(shake, 0.1 * (1 - reform), fillDist() + 0.9 * (1 - reform) * (e > tHit ? 1 : 0.6)); cam.lookAt(0, 0, 0); cam.fov = 50; cam.updateProjectionMatrix();
}
