// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// warhook FIGHT: the style flip for the stampede. From "started to move" to "It wasn't even close" the film stops being a cosy
// voxel story and becomes a battle anime: an ink-line + cel-band + screentone + duotone pass (InkPass, before the 2D layer so
// captions stay clean), animation on twos (story time stepped at 12 fps while the camera moves smoothly), bullet time through the
// impact, a lead ram with burning eyes, a flank soldier who gets launched (his helmet goes its own way), toppling siege towers.
// Everything here is a pure function of story time.
import * as THREE from 'three';
import { FSPass, makeRT, W, H } from '../../engine/gl';
import { smooth, clamp, lerp, type V3 } from '../../engine/voxel/core/math';
import { box, mat } from './props';
import { height } from './town';

// ---------------------------------------------------------------- ink / cel / screentone / duotone pass
const INK_FRAG = /* glsl */ `
uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uRes; uniform float uNear, uFar, uK, uPx, uTone, uBg, uBgDepth, uImpact, uClamp; uniform vec3 uBgA, uBgB;
float whLin(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }
float whL(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main() {
  vec2 px = uPx / uRes;
  vec3 c = texture(tColor, vUv).rgb;
  float zc = whLin(texture(tDepth, vUv).x);
  vec3 tm = c / (1.0 + c); float lc = whL(tm);
  float zl = whLin(texture(tDepth, vUv - vec2(px.x, 0.0)).x), zr = whLin(texture(tDepth, vUv + vec2(px.x, 0.0)).x);
  float zd = whLin(texture(tDepth, vUv - vec2(0.0, px.y)).x), zu = whLin(texture(tDepth, vUv + vec2(0.0, px.y)).x);
  float jump = max(max(abs(zl - zc), abs(zr - zc)), max(abs(zu - zc), abs(zd - zc))) / max(zc, 0.001);
  float lap = (abs(zl + zr - 2.0 * zc) + abs(zu + zd - 2.0 * zc)) / max(zc, 0.001);
  float sky = step(uFar * 0.6, zc), near = 1.0 - smoothstep(140.0, 420.0, zc);
  float ink = max(smoothstep(0.02, 0.06, jump), smoothstep(0.0025, 0.01, lap) * near) * (1.0 - sky);
  float L = whL(tm), band = floor(L * 4.0 + 0.5) / 4.0, Lc = mix(L, band, 0.6);
  vec3 cel = tm * (Lc / max(L, 0.001));
  cel = mix(vec3(whL(cel)), cel, 1.3);
  vec3 lo = vec3(0.05, 0.12, 0.22), hi = vec3(1.0, 0.8, 0.45);
  cel = mix(cel, mix(lo, hi, whL(cel)), 0.16);
  vec2 sp = gl_FragCoord.xy / (uPx * 4.5); vec2 q = fract(mat2(0.707, -0.707, 0.707, 0.707) * sp) - 0.5;
  float lum = whL(cel), dotm = step(length(q), 0.4 * (1.0 - smoothstep(0.04, 0.2, lum)));
  cel *= 1.0 - uTone * 0.35 * dotm;
  // FULL ANIME: everything past the duellists becomes a flat painted gradient; impact frames are pure silhouettes
  float bgm = uBg * smoothstep(uBgDepth, uBgDepth * 1.04, zc);
  vec3 grad = mix(uBgB, uBgA, smoothstep(0.0, 1.0, vUv.y));
  cel = mix(cel, grad, bgm); ink *= 1.0 - bgm;
  cel = mix(cel, vec3(0.03, 0.03, 0.06), ink * 0.88);
  if (uImpact > 0.5) { float nearM = 1.0 - smoothstep(uBgDepth * 0.98, uBgDepth * 1.02, zc); vec3 dark = vec3(0.02, 0.0, 0.02), lite = vec3(1.0, 0.95, 0.9);
    cel = uImpact < 1.5 ? mix(lite, dark, max(nearM, ink)) : mix(dark, lite, max(nearM, ink)); }
  cel = clamp(cel, 0.0, uClamp);
  vec3 outc = cel / (1.0 - cel);
  fragColor = vec4(mix(c, outc, uK), 1.0);
}`;
export class InkPass {
  private pass: FSPass; private tmp: THREE.WebGLRenderTarget;
  constructor() { this.pass = new FSPass(INK_FRAG, { tColor: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(W, H) }, uNear: { value: 0.06 }, uFar: { value: 9000 }, uK: { value: 1 }, uPx: { value: 1.6 }, uTone: { value: 1 }, uBg: { value: 0 }, uBgDepth: { value: 12 }, uImpact: { value: 0 }, uClamp: { value: 0.97 }, uBgA: { value: new THREE.Vector3(0.95, 0.35, 0.12) }, uBgB: { value: new THREE.Vector3(0.25, 0.02, 0.08) } }); this.tmp = makeRT(W, H); }
  run(r: THREE.WebGLRenderer, comp: { draw: (...a: any[]) => void }, out: THREE.WebGLRenderTarget, cam: THREE.PerspectiveCamera, k: number, o: { bg?: number; bgDepth?: number; impact?: number; ink?: number; clamp?: number; bgA?: V3; bgB?: V3 } = {}) {
    if (!out.depthTexture) return;
    const u = this.pass.u; u.tColor!.value = out.texture; u.tDepth!.value = out.depthTexture; (u.uRes!.value as THREE.Vector2).set(out.width, out.height);
    u.uNear!.value = cam.near; u.uFar!.value = cam.far; u.uK!.value = k; u.uPx!.value = Math.max(1.6, out.height / 820) * (o.ink ?? 1); u.uBg!.value = o.bg ?? 0; u.uBgDepth!.value = o.bgDepth ?? 12; u.uImpact!.value = o.impact ?? 0; u.uClamp!.value = o.clamp ?? 0.97;
    if (o.bgA) (u.uBgA!.value as THREE.Vector3).set(...o.bgA); if (o.bgB) (u.uBgB!.value as THREE.Vector3).set(...o.bgB);
    this.pass.render(r, this.tmp); comp.draw(r, this.tmp.texture, out, { mode: 'replace' }); r.resetState();
  }
}

// ---------------------------------------------------------------- story time: twos, bullet time, overcrank
export function storyTime(t: number, S: Record<string, { t0: number; t1: number }>, EV: Record<string, number>) {
  if (t < EV.FLIP! || t >= EV.UNFLIP!) return t;
  const twos = (x: number) => Math.floor(x * 12) / 12, c1 = S.C1!.t0, c2 = S.C2!.t0;
  if (t < c1) return twos(t);
  const b0 = EV.CRASH! - 0.04;
  if (t < c2) return b0 + (t - c1) * 0.13;           // bullet time: the impact barely moves while the camera orbits it
  const sC2 = b0 + (c2 - c1) * 0.13, d1 = S.D1!.t0, c3 = S.C3!.t0, sD = sC2 + (d1 - c2) * 1.45;
  if (t < d1) return twos(sC2 + (t - c2) * 1.45);      // overcrank out of it, back on twos
  if (t < c3) return 1000 + (t - d1);                 // the duel runs on its own clock (world 1000 + d); the battlefield waits
  return twos(sD + (t - c3) * 1.45);
}

// ---------------------------------------------------------------- the lead ram (Bram's ram), with burning eyes and galloping legs
const RAM_START: V3 = [-104, 0, -150], RAM_LAUNCH: V3 = [-53.6, 0, -166.3], RAM_HIT: V3 = [-51.7, 0, -166.3];
export function ramState(s: number, EV: Record<string, number>) {
  const t0 = EV.MOVE! + 0.15, tL = EV.CRASH! - 0.42, tC = EV.CRASH!;
  let x: number, z: number, lift = 0, pitch = 0, run = 0;
  if (s < t0) { x = RAM_START[0]; z = RAM_START[2]; }
  else if (s < tL) { const u = (s - t0) / (tL - t0), e = u * u * (1.7 - 0.7 * u); x = lerp(RAM_START[0], RAM_LAUNCH[0], e); z = lerp(RAM_START[2], RAM_LAUNCH[2], e); run = 1; }
  else if (s < tC) { const u = (s - tL) / (tC - tL); x = lerp(RAM_LAUNCH[0], RAM_HIT[0], u); z = lerp(RAM_LAUNCH[2], RAM_HIT[2], u); lift = 2.1 * Math.sin(u * Math.PI * 0.62) + u * 0.4; pitch = lerp(-0.45, 0.25, u); }
  else { const u = clamp((s - tC) / 1.6); x = lerp(RAM_HIT[0], -36, 1 - (1 - u) * (1 - u)); z = RAM_HIT[2] + Math.sin(u * 3) * 0.6; const fall = clamp((s - tC) / 0.45); lift = (2.1 * Math.sin(0.62 * Math.PI) + 0.4) * (1 - fall * fall); pitch = lerp(0.25, 0, fall); run = u < 1 ? 1 : 0; }
  const y = height(x, z) + 1 + lift + (run ? Math.abs(Math.sin(s * 11)) * 0.18 : 0);
  return { p: [x, y, z] as V3, yaw: Math.atan2(RAM_LAUNCH[0] - RAM_START[0], RAM_LAUNCH[2] - RAM_START[2]), pitch, run, phase: s * 11 };
}
export const RAM_HIT_POINT = (): V3 => [RAM_HIT[0] + 0.6, height(RAM_HIT[0], RAM_HIT[2]) + 2.6, RAM_HIT[2]];
/** detailed ram: body + head + 4 legs with hip pivots + glowing eyes + small curled horns */
export function buildRam() {
  const wool = new THREE.MeshLambertMaterial({ color: 0xf2efe6 }), skin = new THREE.MeshLambertMaterial({ color: 0xc8bcaa }), horn = mat(0xb8a078), eye = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3.2, 0.6) });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.add(box(1.0, 0.9, 1.4, 0, 1.0, 0, wool), box(0.9, 0.3, 1.2, 0, 1.5, -0.05, wool));
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-0.3, 0.45], [0.3, 0.45], [-0.3, -0.45], [0.3, -0.45]] as const) { const g = new THREE.Group(); g.position.set(x, 0.62, z); g.add(box(0.26, 0.62, 0.26, 0, -0.31, 0, skin)); body.add(g); legs.push(g); }
  const head = new THREE.Group(); head.position.set(0, 1.25, 0.65); body.add(head);
  head.add(box(0.52, 0.52, 0.6, 0, 0.05, 0.32, skin), box(0.64, 0.26, 0.5, 0, 0.34, 0.2, wool), box(0.6, 0.46, 0.22, 0, 0.12, 0.0, wool));
  head.add(box(0.12, 0.07, 0.03, -0.14, 0.12, 0.63, eye), box(0.12, 0.07, 0.03, 0.14, 0.12, 0.63, eye));
  for (const sx of [-1, 1]) head.add(box(0.14, 0.32, 0.32, sx * 0.36, 0.22, 0.12, horn), box(0.14, 0.18, 0.18, sx * 0.4, 0.02, 0.28, horn));
  return { root, legs, head };
}

// ---------------------------------------------------------------- the flank soldier who meets the ram
export const FLANKER: V3 = [-51.0 + 1.2, 0, -166.3];
export function flankerState(s: number, EV: Record<string, number>) {
  const g = height(FLANKER[0], FLANKER[2]) + 1, tC = EV.CRASH!;
  if (s < tC) { const look = smooth(EV.CRASH! - 2.3, EV.CRASH! - 2.0, s); return { p: [FLANKER[0], g, FLANKER[2]] as V3, yaw: -Math.PI / 2 * look + 0 * (1 - look), flying: false, dt: 0, look }; }
  const dt = s - tC, T = 1.25, u = Math.min(dt, T), vy = 10.5;
  const y = Math.max(height(FLANKER[0] + 7.5 * u, FLANKER[2]) + 1, g + vy * u - 8.4 * u * u);
  return { p: [FLANKER[0] + 7.5 * u, y, FLANKER[2] + 0.8 * u] as V3, yaw: -Math.PI / 2 + dt * 3, flying: dt < T, dt, look: 1 };
}
export function helmetPose(s: number, EV: Record<string, number>, headAt: V3) {
  const tC = EV.CRASH!; if (s < tC) return { p: headAt, spin: 0 };
  const dt = s - tC, p0 = headAt, y = Math.max(height(p0[0], p0[2]) + 1.1, p0[1] + 12 * dt - 9 * dt * dt);
  return { p: [p0[0] + 2.5 * dt, y, p0[2] - 1.2 * dt] as V3, spin: dt * 14 };
}
export function buildHelmet() { const g = new THREE.Group(); g.add(box(0.62, 0.34, 0.62, 0, 0.17, 0, mat(0x2e2a32, 0.05)), box(0.68, 0.06, 0.68, 0, 0.02, 0, mat(0x1c1a20)), box(0.08, 0.3, 0.5, 0, 0.42, 0, mat(0x8a1414, 0.2))); return g; }

// ---------------------------------------------------------------- siege towers topple when the tide reaches them
export function toppleAngle(x: number, s: number, EV: Record<string, number>) {
  const th = EV.CRASH! + Math.max(0, 49 - Math.abs(x)) / 15 + 0.12, u = clamp((s - th) / 1.05);
  return 1.5 * u * u + (u >= 1 ? Math.sin((s - th - 1.05) * 18) * Math.exp(-(s - th - 1.05) * 7) * 0.05 : 0);
}

// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
