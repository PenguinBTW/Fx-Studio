// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Spider-Verse v3, "THE MULTIVERSE IN YOUR POCKET" (PLAN_v3.md). One scene, four render modes switched per act:
//   ROOM  3D bedroom, phone on the desk with a swipeable feed screen; dive into it; Miles (roto sprite) breaks out
//   WALL  dozens of floating 3D screens, each a different clip, slamming into a mosaic on the downbeats
//   PAGE  a 3D comic page whose panels play clips, page turns on the beat, splash panel finale
//   FULL  full-frame compositor: camera system, kaleidoscope, slamming split panels, matte wipes, roto text
// Song: "Annihilate" 146.31 BPM, edit 0 = song 23.39 s, drop at bar 10 (16.40 s).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import { kelvin, panelEnv, canvasTex, fontCss } from '../child_lock_lab/lib/kit';
import H from './hits_v3.json';

// ------------------------------------------------------------------ timing
const BEAT = 0.41008, BAR = BEAT * 4;
const B = (n: number) => -0.003 + BEAT * n;
const BR = (m: number) => B(m * 4);
const HITS = H as { kick: number[]; snare: number[] };
const envAt = (l: number[], e: number, d: number) => { let v = 0; for (const t of l) { if (t > e) break; v = Math.exp(-(e - t) * d); } return v; };
const kick = (e: number, d = 12) => envAt(HITS.kick, e, d);
const snare = (e: number, d = 12) => envAt(HITS.snare, e, d);
const bphase = (e: number) => (((e + 0.003) % BEAT) + BEAT) % BEAT;
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const e3 = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const ei3 = (x: number) => Math.pow(Math.min(1, Math.max(0, x)), 3);
const hit = (lt: number, at = 0, d = 10) => (lt >= at ? Math.exp(-(lt - at) * d) : 0);
const ACT = { room: BR(4), full1: BR(5), wall: BR(10), run: BR(14), breakout: BR(18), page: BR(22), outro: BR(25), end: 42.62 };

// durations (s) of each extracted shot
const DUR: Record<string, number> = {};
const IDS = ['train_run', 'c_fall', 'c_upside', 'c_crowd', 'c_lunge', 'c_eyes', 'c_orange', 'c_city', 'c_city2', 'c_gwen_swing', 'c_miguel_dive', 'c_bam', 'c_dive', 'c_crash', 'c_hex', 'c_boom', 'c_miles_orange', 'c_neon', 'c_neon2', 'c_yellow_run', 'c_yellow_dive', 'c_hyper', 'c_tunnel', 'c_train_side', 'c_train_top', 'c_face_slide', 'c_train_race', 'c_laser', 'c_glitch', 'c_gwen_pink', 'c_hit', 'c_spidey',
  'train_run_i', 'swing2_i', 'punk_bike_i', 'gwen_pop_i', 'crowd_i', 'miles_2099_i', 'fall_pink_i', 'glitch_green', 'portal_hex', 'miguel_mask', 'neon_lines', 'explosion', 'gwen_portal', 'hands_dark', 'swing_dark', 'jump_purple_i', 'miles_angry_i'];
const loop = (id: string, t: number) => { const d = DUR[id] ?? 1; return ((t % d) + d) % d; };

// ------------------------------------------------------------------ shot list for FULL mode (and what the other modes show)
interface Layer { id: string; t: (lt: number) => number; m?: boolean }
interface FullShot { t0: number; t1: number; a: Layer; b?: Layer; c?: Layer; mode?: number; fx?: (e: number, lt: number, d: number) => Record<string, number>; text?: (c: CanvasRenderingContext2D, e: number, lt: number) => void; tin?: string; tout?: string }
const L = (id: string, s0 = 0, sp = 1, m = false): Layer => ({ id, t: (lt) => s0 + lt * sp, m });
const V = (id: string, len: number, at = 0.25, fast = 0.6, m = false): Layer => ({ id, m, t: (lt) => { const D = (DUR[id] ?? 1) - 0.05, u = lt / len; return u < at ? D * fast * e3(u / at) : D * (fast + (0.97 - fast) * (u - at) / (1 - at)); } });
const FULL: FullShot[] = [];
const F = (s: FullShot) => FULL.push(s);
// act 2 tail: full frame after the dive
F({ t0: BR(5), t1: BR(6), a: L('c_train_top', 0.55, 0.9), tin: 'none', tout: 'zoom' });
// act 3 BUILD: per-beat cuts, ANNIHILATE behind Miles, kaleidoscope riser
const b1: [string, number][] = [['c_eyes', 0.2], ['c_city2', 0.4], ['c_neon2', 0.1], ['c_tunnel', 0.6]];
b1.forEach(([id, s0], i) => F({ t0: B(24 + i), t1: B(25 + i), a: L(id, s0, 1), tin: i ? 'whip' : 'zoom', tout: 'whip' }));
F({ t0: B(28), t1: B(36), a: V('c_lunge', BAR * 2, 0.3, 0.45, true), mode: 0, fx: (e, lt) => ({ textBehind: 1 }), tin: 'whip', tout: 'zoom',
  text: (c, e, lt) => { const word = 'ANNIHILATE'; const n = Math.min(word.length, 1 + Math.floor(lt / (BEAT * 0.75))); titleText(c, word.slice(0, n), 960, 560, 300, lt); } });
F({ t0: B(36), t1: B(40), a: L('c_hyper', 0.0, 0.9), mode: 1, fx: (e, lt, d) => ({ kal: 6 + 2 * Math.floor(lt / BEAT), kspin: lt * 1.8, zblur: 0.5 * ei3(lt / d), flashE: sm(d - 0.15, d, lt) }), tin: 'zoom', tout: 'none' });
// act 5 VELOCITY RUN (BR14-BR18): half-beat cuts, split panel slams on bars, matte wipes
const run: [string, number, boolean][] = [['c_yellow_run', 0.1, false], ['c_yellow_dive', 0.2, true], ['c_train_side', 0.3, false], ['c_train_race', 0.4, true], ['c_dive', 0.1, true], ['c_miguel_dive', 0.0, false], ['c_crash', 0.5, false], ['c_bam', 0.0, false]];
run.forEach(([id, s0, m], i) => F({ t0: BR(14) + i * BEAT, t1: BR(14) + (i + 1) * BEAT, a: L(id, s0, 1.1, m), tin: i ? (i % 2 ? 'spin' : 'whip') : 'none', tout: i % 2 ? 'whip' : 'spin' }));
F({ t0: BR(16), t1: BR(16) + BAR, a: L('c_train_top', 0.2, 1), b: L('c_gwen_swing', 0.6, 1), c: L('c_face_slide', 3.0, 1), mode: 2, tin: 'none', tout: 'none' });
F({ t0: BR(17), t1: BR(17) + BEAT * 2, a: L('c_spidey', 1.0, 1, true), b: L('c_orange', 3.0, 1), mode: 3, tin: 'none', tout: 'none' });
F({ t0: BR(17) + BEAT * 2, t1: BR(18), a: L('c_glitch', 0.6, 1.2), fx: (e) => ({ glitch: 0.5 }), tin: 'none', tout: 'none' });
// act 6 tail: after the breakout dive
// act 7 tail: none (page) ; outro none
const fullAt = (e: number) => FULL.find((s) => e >= s.t0 && e < s.t1);

// feed clips on the phone (act 1), wall screens (act 4), page panels (act 7)
const FEED = ['c_city', 'c_gwen_swing', 'c_neon', 'c_eyes', 'c_hex', 'c_laser', 'c_train_side', 'c_train_top'];
const SW = 2 * BEAT; // feed swipes every 2 beats
const WALL = ['c_boom', 'c_orange', 'c_hex', 'c_neon', 'c_laser', 'c_gwen_pink', 'c_hit', 'c_crowd', 'c_fall', 'c_city', 'train_run_i', 'swing2_i', 'punk_bike_i', 'gwen_pop_i', 'crowd_i', 'miles_2099_i', 'fall_pink_i', 'glitch_green', 'portal_hex', 'miguel_mask', 'neon_lines', 'explosion', 'gwen_portal', 'c_yellow_run'];
const PAGES = [['c_gwen_swing', 'c_train_race', 'c_hit'], ['c_crash', 'swing_dark', 'c_laser', 'c_miles_orange'], ['c_spidey']];

// ------------------------------------------------------------------ text
const HEAVY = '"Archivo-1125-900", "Impact", sans-serif';
function titleText(c: CanvasRenderingContext2D, txt: string, x: number, y: number, px: number, lt: number) {
  c.save(); c.translate(x, y); c.rotate(-0.04); c.transform(1, 0, -0.14, 1, 0, 0);
  const s = 1 + 0.08 * Math.exp(-bphase(lt) * 10); c.scale(s, s);
  c.font = `900 ${px}px ${HEAVY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; (c as unknown as { letterSpacing: string }).letterSpacing = '6px';
  c.fillStyle = '#ff1f6b'; c.fillText(txt, -9, 7); c.fillStyle = '#18e0ff'; c.fillText(txt, 9, -5);
  c.fillStyle = '#ffffff'; c.fillText(txt, 0, 0);
  c.restore();
}

// ------------------------------------------------------------------ shaders
const VFS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FULL_FRAG = /* glsl */ `
precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB, uC, uMA, uText; uniform float uHasM, uMode, uZoom, uRot, uZB, uRGB, uFlash, uGlitch, uKal, uKSpin, uWipe, uTextBehind, uTime, uSlideA, uSlideB, uSlideC;
uniform vec2 uCenter, uShake, uDB, uRes;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 mir(vec2 q) { return abs(mod(q + 1.0, 2.0) - 1.0); }
vec2 xf(vec2 uv, float zoom, float rot, vec2 c) { float ar = uRes.x / uRes.y; vec2 p = (uv - 0.5) * vec2(ar, 1.0); float cs = cos(rot), sn = sin(rot); p = mat2(cs, -sn, sn, cs) * p / zoom; p.x /= ar; return p + c; }
vec3 samp(sampler2D t, vec2 uv) {
  vec2 dir = uv - uCenter; vec3 col = vec3(0.0); float N = 1.0 + floor(clamp(uZB + length(uDB) * 10.0, 0.0, 1.0) * 12.0);
  for (int i = 0; i < 13; i++) { if (float(i) >= N) break; float k = float(i) / max(1.0, N - 1.0) - 0.5; vec2 q = uv - dir * uZB * 0.35 * (k + 0.5) - uDB * k; vec2 m = dir * uRGB;
    col += vec3(texture2D(t, mir(q + m)).r, texture2D(t, mir(q)).g, texture2D(t, mir(q - m)).b); }
  return col / N;
}
void main() {
  vec2 uv = vUv; float tq = floor(uTime * 24.0);
  uv.x += step(1.0 - 0.4 * uGlitch, h(vec2(floor(uv.y * 28.0), tq))) * (h(vec2(tq, floor(uv.y * 28.0))) - 0.5) * 0.15 * uGlitch;
  float ar = uRes.x / uRes.y; vec3 col;
  if (uMode > 0.5 && uMode < 1.5) {
    // kaleidoscope: mirror the frame around the centre into uKal wedges, spinning
    vec2 p = (uv - 0.5) * vec2(ar, 1.0); float a = atan(p.y, p.x) + uKSpin, r = length(p);
    float w = 6.28318 / uKal; a = mod(a, w); a = abs(a - w * 0.5);
    vec2 q = vec2(cos(a), sin(a)) * r; q.x /= ar; col = samp(uA, xf(q + 0.5, uZoom, 0.0, uCenter + uShake));
  } else if (uMode > 1.5 && uMode < 2.5) {
    // three slanted panels slamming in from alternating sides, white gutters
    float x = uv.x + (uv.y - 0.5) * 0.22; float slot = x < 0.34 ? 0.0 : (x < 0.67 ? 1.0 : 2.0);
    float sl = slot < 0.5 ? uSlideA : (slot < 1.5 ? uSlideB : uSlideC);
    vec2 q = vec2(uv.x + sl * (mod(slot, 2.0) > 0.5 ? -1.0 : 1.0), uv.y);
    vec2 pq = xf(q, uZoom * 1.1, uRot, vec2(0.5) + uShake);
    col = slot < 0.5 ? samp(uA, pq) : (slot < 1.5 ? samp(uB, pq) : samp(uC, pq));
    col *= step(abs(sl), 0.999);
    float gut = smoothstep(0.006, 0.0, min(abs(x - 0.34), abs(x - 0.67)));
    col = mix(col, vec3(1.0), gut);
  } else {
    vec2 fu = xf(uv, uZoom, uRot, uCenter + uShake);
    col = samp(uA, fu);
    float m = uHasM > 0.5 ? smoothstep(0.3, 0.7, texture2D(uMA, mir(fu)).r) : 0.0;
    if (uMode > 2.5) {
      // matte wipe: the next clip floods out from inside his silhouette
      float grow = 0.0; for (int i = 0; i < 8; i++) { float aa = float(i) * 0.785; grow = max(grow, smoothstep(0.3, 0.7, texture2D(uMA, mir(fu + vec2(cos(aa), sin(aa) * ar) * uWipe * 0.25)).r)); }
      vec3 nb = samp(uB, xf(uv, 1.08, 0.0, vec2(0.5) + uShake));
      col = mix(col, nb, max(grow, step(0.98, uWipe)));
      col += vec3(1.0, 0.25, 0.6) * clamp(grow - m, 0.0, 1.0) * 0.6 * (1.0 - uWipe);
    } else {
      vec4 tb = texture2D(uText, vUv);
      col = mix(col, mix(tb.rgb, col, m), tb.a * uTextBehind);
    }
  }
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l), col, 1.3); col = max(vec3(0.0), (col - 0.18) * 1.15 + 0.18) * 1.04;
  col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}`;
// footage on a quad (phone screen / wall screen / page panel): cover-fit, optional feed swipe and matte alpha
const QUAD_VERT = /* glsl */ `varying vec2 vUv; uniform float uCurl, uCurlX; void main(){ vUv = uv; vec3 p = position;
  if (uCurl > 0.0) { float d = max(0.0, p.x - uCurlX); float R = 0.25; float th = d / R * uCurl; p.x = uCurlX + sin(th) * R * (d > 0.0 ? 1.0 : 0.0) + (d > 0.0 ? 0.0 : 0.0) + min(0.0, p.x - uCurlX) * 0.0 + (d > 0.0 ? 0.0 : p.x - uCurlX); p.z += (1.0 - cos(th)) * R * step(0.0, d); }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const QUAD_FRAG = /* glsl */ `
precision highp float; varying vec2 vUv;
uniform sampler2D uT, uT2, uM, uUI; uniform float uAspect, uSrcAspect, uSwipe, uUseM, uBright, uBurst, uOff, uUIa, uLock; uniform vec2 uBurstP;
vec2 cover(vec2 uv) { vec2 s = vec2(1.0); if (uAspect < uSrcAspect) s.x = uAspect / uSrcAspect; else s.y = uSrcAspect / uAspect; return (uv - 0.5) * s + 0.5; }
void main() {
  vec2 uv = vUv; float y = uv.y + uSwipe;
  vec3 col = y < 1.0 ? texture2D(uT, cover(vec2(uv.x, y))).rgb : texture2D(uT2, cover(vec2(uv.x, y - 1.0))).rgb;
  float a = 1.0;
  if (uUseM > 0.5) a = smoothstep(0.3, 0.7, texture2D(uM, cover(uv)).r);
  col *= uBright;
  if (uBurst > 0.0) { float r = length((uv - uBurstP) * vec2(uAspect, 1.0)); col += vec3(1.0, 0.85, 1.0) * uBurst * (exp(-r * 6.0) * 2.0 + step(0.985, fract(atan(uv.y - uBurstP.y, uv.x - uBurstP.x) * 3.0)) * smoothstep(0.6, 0.05, r)); }
  vec4 ui = texture2D(uUI, uv); col = mix(col, ui.rgb, ui.a * uUIa);
  col = mix(col, vec3(0.0), uOff);
  if (uLock > 0.0) { col = mix(col, mix(vec3(0.02, 0.0, 0.05), vec3(0.9, 0.1, 0.35), smoothstep(0.9, 0.0, length(uv - vec2(0.5, 0.45)) )) * 0.6 + ui.rgb * ui.a, uLock); }
  gl_FragColor = vec4(col, a);
}`;

interface St {
  src: Record<string, FootageSource>; blank: THREE.Texture;
  full: THREE.Mesh; fullMat: THREE.ShaderMaterial; textCanvas: HTMLCanvasElement; textTex: THREE.CanvasTexture;
  room: THREE.Group; scrLight: THREE.PointLight; phone: THREE.Group; screen: THREE.Mesh; scrMat: THREE.ShaderMaterial; lamp: THREE.PointLight; sprite: THREE.Mesh; sprMat: THREE.ShaderMaterial; echoes: THREE.Mesh[];
  wall: THREE.Group; wallMats: THREE.ShaderMaterial[]; wallHome: THREE.Vector3[];
  page: THREE.Group; pageMats: THREE.ShaderMaterial[][]; pageGroups: THREE.Group[];
  path: THREE.CatmullRomCurve3;
}
const ST = new WeakMap<SceneContext, St>();
const quadMat = (blank: THREE.Texture, ui: THREE.Texture, aspect: number, transparent = false) => new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: QUAD_FRAG, transparent, side: THREE.DoubleSide,
  uniforms: { uT: { value: blank }, uT2: { value: blank }, uM: { value: blank }, uUI: { value: ui }, uAspect: { value: aspect }, uSrcAspect: { value: 16 / 9 }, uSwipe: { value: 0 }, uUseM: { value: transparent ? 1 : 0 }, uBright: { value: 1 }, uBurst: { value: 0 }, uBurstP: { value: new THREE.Vector2(0.5, 0.5) }, uOff: { value: 0 }, uUIa: { value: 0 }, uLock: { value: 0 }, uCurl: { value: 0 }, uCurlX: { value: 0 } } });

// phone UI overlay (feed chrome + lockscreen text)
function phoneUI() {
  return canvasTex(540, 1170, (c, W, Hh) => {
    c.clearRect(0, 0, W, Hh);
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.font = fontCss('Archivo-1125-700', 30); c.fillText('@miles.morales', 30, Hh - 150);
    c.font = fontCss('Archivo-1000-500', 24); c.fillText('anyone can wear the mask 🕷️', 30, Hh - 110);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(W - 52, Hh - 520 + i * 110, 26, 0, 7); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, Hh - 6, W, 6); c.fillStyle = '#ff2b6b'; c.fillRect(0, Hh - 6, W * 0.4, 6);
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.font = fontCss('Archivo-1125-700', 30); c.textAlign = 'center'; c.fillText('Following   |   For You', W / 2, 80);
  });
}

export default defineScene({
  id: 'spiderverse_v3',
  async setup(ctx: SceneContext) {
    const s = ctx.scene3D;
    const r = ctx.renderer;
    const src: Record<string, FootageSource> = {};
    for (const id of IDS) { src[id] = await FootageSource.load(`footage/spiderverse/${id}`, 3); DUR[id] = src[id]!.duration; }
    // the wall uses 640 px copies: 24 full-HD clips decoded at once exhausts the browser
    for (const id of WALL) { src[id + '_s'] = await FootageSource.load(`footage/spiderverse/${id}_s`, 3); DUR[id + '_s'] = src[id + '_s']!.duration; }
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    // FULL compositor quad (rendered alone)
    const textCanvas = document.createElement('canvas'); textCanvas.width = 1920; textCanvas.height = 1080;
    const textTex = new THREE.CanvasTexture(textCanvas); textTex.colorSpace = THREE.SRGBColorSpace;
    const fu: Record<string, THREE.IUniform> = { uA: { value: blank }, uB: { value: blank }, uC: { value: blank }, uMA: { value: blank }, uText: { value: textTex }, uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uShake: { value: new THREE.Vector2() }, uDB: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(1920, 1080) } };
    for (const k of ['uHasM', 'uMode', 'uZoom', 'uRot', 'uZB', 'uRGB', 'uFlash', 'uGlitch', 'uKal', 'uKSpin', 'uWipe', 'uTextBehind', 'uTime', 'uSlideA', 'uSlideB', 'uSlideC']) fu[k] = { value: 0 };
    const fullMat = new THREE.ShaderMaterial({ vertexShader: VFS, fragmentShader: FULL_FRAG, uniforms: fu, depthTest: false, depthWrite: false });
    const full = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fullMat); full.frustumCulled = false; full.renderOrder = 10; s.add(full);
    // ROOM
    s.environment = panelEnv(r, [{ pos: [-1.5, 2.2, 0.5], size: [0.6, 0.6], color: kelvin(2700), intensity: 2.2 }, { pos: [2.5, 1.5, -2], size: [2, 1], color: kelvin(9000), intensity: 0.5 }], new THREE.Color(0.02, 0.02, 0.04), new THREE.Color(0.02, 0.012, 0.01));
    const room = new THREE.Group(); s.add(room);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 1.4), new THREE.MeshPhysicalMaterial({ color: 0x22150f, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 })); desk.position.set(0, 0.75, 0); desk.receiveShadow = true; room.add(desk);
    const wallM = new THREE.MeshStandardMaterial({ color: 0x1c2333, roughness: 0.9 });
    const backW = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), wallM); backW.position.set(0, 2, -0.9); room.add(backW);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ color: 0x15100c, roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; room.add(floor);
    const posters: [string, number, number, string][] = [['SPIDER', -1.2, 1.9, '#d9143a'], ['MILES', 0.9, 2.0, '#1d6bff'], ['1610', 1.9, 1.6, '#ffd11a']];
    for (const [t, x, y, col] of posters) {
      const tex = canvasTex(400, 560, (c, W, Hh) => { c.fillStyle = '#0b0b12'; c.fillRect(0, 0, W, Hh); c.fillStyle = col; c.fillRect(20, 20, W - 40, Hh - 40); c.fillStyle = '#0b0b12'; c.font = fontCss('Archivo-1125-900', 110); c.textAlign = 'center'; c.save(); c.translate(W / 2, Hh / 2); c.rotate(-Math.PI / 2); c.fillText(t, 0, 36); c.restore(); });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); p.position.set(x, y, -0.89); p.rotation.z = (x % 0.3) - 0.1; room.add(p);
    }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshBasicMaterial({ map: canvasTex(512, 360, (c, W, Hh) => { const g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, '#0a0a2a'); g.addColorStop(1, '#3a1040'); c.fillStyle = g; c.fillRect(0, 0, W, Hh); for (let i = 0; i < 140; i++) { const x = Math.random() * W, y = Hh * 0.45 + Math.random() * Hh * 0.55; c.fillStyle = ['#ffcf6a', '#ff5fa0', '#6ad6ff'][i % 3]!; c.globalAlpha = 0.5 + Math.random() * 0.5; c.beginPath(); c.arc(x, y, 1 + Math.random() * 4, 0, 7); c.fill(); } }) }));
    win.position.set(-0.2, 2.1, -0.88); room.add(win);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: kelvin(2600).multiplyScalar(8) })); lampBulb.position.set(-1.5, 1.7, -0.6); room.add(lampBulb);
    const lamp = new THREE.PointLight(kelvin(2600), 6, 5, 1.6); lamp.position.copy(lampBulb.position); room.add(lamp);
    room.add(new THREE.HemisphereLight(new THREE.Color(0.3, 0.32, 0.55), new THREE.Color(0.08, 0.05, 0.03), 0.9));
    const key = new THREE.SpotLight(kelvin(4200), 14, 6, 0.6, 0.6, 1.4); key.position.set(0.8, 2.2, 1.6); key.target.position.set(0, 0.9, 0.2); room.add(key, key.target);
    const neon = new THREE.PointLight(new THREE.Color(1, 0.15, 0.5), 2.5, 4, 1.5); neon.position.set(1.6, 1.8, 0.2); room.add(neon);
    const scrLight = new THREE.PointLight(0xff3f8f, 1, 0.9, 1.6); scrLight.position.set(0.1, 0.84, 0.15); room.add(scrLight);
    // phone
    const phone = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.16, 0.008, 6, 0.008), new THREE.MeshPhysicalMaterial({ color: 0x0b0b0e, metalness: 0.6, roughness: 0.25, clearcoat: 1 }));
    phone.add(body);
    const ui = phoneUI();
    const scrMat = quadMat(blank, ui, 0.07 / 0.152);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.152), scrMat); screen.position.z = 0.0042; phone.add(screen);
    phone.position.set(0.1, 0.785, 0.15); phone.rotation.x = -Math.PI / 2; room.add(phone);
    // roto sprite (Miles breaking out) + echo trail
    const sprMat = quadMat(blank, blank, 16 / 9, true); sprMat.depthWrite = false;
    const sprite = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), sprMat); sprite.visible = false; room.add(sprite);
    const echoes = [0, 1, 2].map(() => { const m = sprMat.clone(); m.blending = THREE.AdditiveBlending; m.uniforms.uBright!.value = 0.6; const e = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), m); e.visible = false; room.add(e); return e; });
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0.1, 0.9, 0.18), new THREE.Vector3(0.05, 1.0, 0.55), new THREE.Vector3(-0.55, 1.15, 0.85), new THREE.Vector3(-0.75, 1.3, 0.25), new THREE.Vector3(-0.1, 1.4, -0.25), new THREE.Vector3(0.65, 1.2, 0.15), new THREE.Vector3(0.5, 1.0, 0.6), new THREE.Vector3(0.12, 0.9, 0.2)]);
    // WALL of screens
    const wall = new THREE.Group(); s.add(wall);
    const wallMats: THREE.ShaderMaterial[] = [], wallHome: THREE.Vector3[] = [];
    WALL.forEach((id, i) => {
      const m = quadMat(blank, blank, 16 / 9); const q = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), m);
      const col = i % 6, row = Math.floor(i / 6);
      const home = new THREE.Vector3((col - 2.5) * 1.9 + (row % 2) * 0.5, (row - 1.5) * 1.15, -Math.abs(col - 2.5) * 0.9 - (i % 3) * 0.6);
      q.position.copy(home); q.lookAt(0, 0, 8); wall.add(q); wallMats.push(m); wallHome.push(home);
      q.userData.id = id;
    });
    // PAGE: three stacked pages of panels
    const page = new THREE.Group(); s.add(page);
    const pageMats: THREE.ShaderMaterial[][] = [], pageGroups: THREE.Group[] = [];
    PAGES.forEach((ids, pi) => {
      const g = new THREE.Group(); g.position.z = -pi * 0.004;
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.0, 40, 1), new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: 'void main(){ gl_FragColor = vec4(0.97,0.95,0.9,1.0); }', uniforms: { uCurl: { value: 0 }, uCurlX: { value: 0 } }, side: THREE.DoubleSide }));
      g.add(paper);
      const mats: THREE.ShaderMaterial[] = [];
      const n = ids.length;
      ids.forEach((id, k) => {
        const hgt = (2.8 - 0.08 * (n - 1)) / n;
        const m = quadMat(blank, blank, 2.0 / hgt); const q = new THREE.Mesh(new THREE.PlaneGeometry(2.0, hgt, 40, 1), m);
        q.position.set(0, 1.4 - hgt / 2 - k * (hgt + 0.08), 0.002); q.userData.id = id; g.add(q); mats.push(m);
      });
      page.add(g); pageMats.push(mats); pageGroups.push(g);
    });
    const burst = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 584, (c, W, Hh) => { c.fillStyle = '#1b0630'; c.fillRect(0, 0, W, Hh); for (let i = 0; i < 48; i++) { c.fillStyle = ['#ff1f6b', '#18e0ff', '#ffd11a', '#7a2bff'][i % 4]!; c.beginPath(); c.moveTo(W / 2, Hh / 2); const a0 = (i / 48) * Math.PI * 2, a1 = a0 + 0.06; c.lineTo(W / 2 + Math.cos(a0) * 1400, Hh / 2 + Math.sin(a0) * 1400); c.lineTo(W / 2 + Math.cos(a1) * 1400, Hh / 2 + Math.sin(a1) * 1400); c.fill(); } for (let y = 0; y < Hh; y += 14) for (let x = (y / 14) % 2 ? 7 : 0; x < W; x += 14) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } }) }));
    burst.position.z = -1.2; page.add(burst);
    ST.set(ctx, { src, blank, full, fullMat, textCanvas, textTex, room, scrLight, phone, screen, scrMat, lamp, sprite, sprMat, echoes, wall, wallMats, wallHome, page, pageMats, pageGroups, path });
  },

  async prepare(ctx: SceneContext, a: number, b: number) {
    const st = ST.get(ctx); if (!st) return;
    const need = new Map<string, [number, number, boolean]>();
    const want = (id: string, t0: number, t1: number, m = false) => { const o = need.get(id); need.set(id, o ? [Math.min(o[0], t0), Math.max(o[1], t1), o[2] || m] : [t0, t1, m]); };
    for (const e of [a, (a + b) / 2, b]) for (const [id, t, m] of uses(e)) want(id, t, t, m);
    await Promise.all([...need].map(([id, [t0, t1, m]]) => st.src[id]!.prefetch(t0, t1, { matte: m })));
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const st = ST.get(ctx)!;
    const e = f.lt;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    st.room.visible = st.wall.visible = st.page.visible = st.full.visible = false;
    const mode = modeAt(e);
    if (mode === 'full') { const fs = fullAt(e); if (fs) renderFull(st, fs, e); else renderRoom(st, cam, e); }
    else if (mode === 'wall') renderWall(st, cam, e);
    else if (mode === 'page') renderPage(st, cam, e);
    else renderRoom(st, cam, e);
    ctx.flush(out, true);
    const wl = e - ACT.wall, slamFlash = mode === 'wall' && wl > BAR ? 0.45 * Math.exp(-((wl % BAR) / 0.07)) : 0;
    return { toneMap: 'legacy', exposure: mode === 'room' ? 1.5 : 1.0, bloom: 0.45, bloomThreshold: 0.78, halation: 0.2, grain: 0.02, vignette: 0.25, ca: 0, flash: slamFlash };
  },
});

// ------------------------------------------------------------------ which footage is shown at time e (for prefetch)
function modeAt(e: number): 'room' | 'full' | 'wall' | 'page' {
  if (e < ACT.full1) return 'room';
  if (e < ACT.wall) return 'full';
  if (e < ACT.run) return 'wall';
  if (e < ACT.breakout) return 'full';
  if (e < ACT.page) return 'room';
  if (e < ACT.outro) return 'page';
  return 'room';
}
function uses(e: number): [string, number, boolean][] {
  const fs = fullAt(e), mode = modeAt(e);
  if (mode === 'full' && fs) { const lt = e - fs.t0; return [fs.a, fs.b, fs.c].filter(Boolean).map((l) => [l!.id, Math.max(0, l!.t(lt)), !!l!.m || fs.mode === 3]); }
  if (e < ACT.full1) { const k = Math.min(FEED.length - 1, Math.floor(e / SW)); return [[FEED[k]!, loop(FEED[k]!, e - k * SW), false], [FEED[Math.min(FEED.length - 1, k + 1)]!, 0, false]]; }
  if (mode === 'wall') return WALL.map((id, i) => [id + '_s', loop(id + '_s', Math.floor((e + i * 0.13) * 8) / 8), false]);
  if (e >= ACT.breakout && e < ACT.page) return [['c_upside', loop('c_upside', e - ACT.breakout), false], ['train_run', loop('train_run', 0.3 + (e - ACT.breakout) * 0.45), true]];
  if (mode === 'page') return PAGES.flatMap((ids) => ids.map((id, k): [string, number, boolean] => [id, loop(id, e - ACT.page + k * 0.2), false]));
  return [['c_spidey', 1.0, false]];
}

function camLook(cam: THREE.PerspectiveCamera, p: THREE.Vector3, t: THREE.Vector3, fov: number) { cam.position.copy(p); cam.lookAt(t); cam.fov = fov; cam.updateProjectionMatrix(); }

// ------------------------------------------------------------------ FULL mode
function renderFull(st: St, s: FullShot, e: number) {
  st.full.visible = true;
  const u = st.fullMat.uniforms; const lt = e - s.t0, d = s.t1 - s.t0;
  const set = (k: string, v: number) => { u[k]!.value = v; };
  const tex = (l?: Layer) => (l ? st.src[l.id]!.frame(Math.max(0, l.t(lt))) : st.blank);
  u.uA!.value = tex(s.a); u.uB!.value = tex(s.b); u.uC!.value = tex(s.c);
  const wantM = !!s.a.m || s.mode === 3;
  u.uMA!.value = wantM && st.src[s.a.id]!.hasMatte ? st.src[s.a.id]!.matte(Math.max(0, s.a.t(lt))) : st.blank; set('uHasM', wantM && st.src[s.a.id]!.hasMatte ? 1 : 0);
  // camera system: beat bounce, snare shake, transitions
  const bz = 0.1 * Math.exp(-bphase(e) * 9), sn = snare(e, 11);
  let zoom = 1.07 * (1 + bz) * (1 + 0.05 * lt / d), rot = 0.035 * sn * Math.sin(e * 63), shx = 0.022 * sn * Math.sin(e * 88), shy = 0.018 * sn * Math.cos(e * 71), zb = 0, dbx = 0, flash = 0.12 * kick(e, 20);
  const W = 0.18, o = ei3(sm(d - W, d, lt)), i = 1 - e3(sm(0, W, lt));
  const tr = (t: string | undefined, k: number, out: boolean) => {
    if (!t || k <= 0) return;
    if (t === 'zoom') { zoom *= out ? 1 + 2.4 * k : 1 + 1.7 * k; zb += 0.9 * k; }
    else if (t === 'whip') { const dir = out ? 1 : -1; shx += dir * 0.6 * k; dbx += 0.07 * k; }
    else if (t === 'spin') { rot += (out ? 1.2 : -1.2) * k; zoom *= 1 + 0.5 * k; zb += 0.5 * k; }
  };
  tr(s.tout, o, true); tr(s.tin, i, false);
  const fx = s.fx ? s.fx(e, lt, d) : {};
  set('uMode', s.mode ?? 0); set('uZoom', zoom); set('uRot', rot); set('uZB', zb + (fx.zblur ?? 0)); set('uRGB', 0.012 * sn + 0.01 * zb);
  set('uFlash', Math.max(flash, fx.flashE ?? 0, s.mode === 2 ? 0.6 * hit(lt, 0, 12) : 0, s.mode === 3 ? 0.4 * hit(lt, 0, 10) : 0)); set('uGlitch', fx.glitch ?? 0); set('uTime', e);
  set('uKal', fx.kal ?? 6); set('uKSpin', fx.kspin ?? 0);
  set('uWipe', s.mode === 3 ? e3(lt / (d * 0.85)) : 0); set('uTextBehind', fx.textBehind ?? 0);
  // split panels: each slams in on its own beat
  if (s.mode === 2) { const sl = (k: number) => 1 - e3((lt - k * BEAT) / 0.16); set('uSlideA', Math.max(0, sl(0))); set('uSlideB', lt < BEAT ? 1 : Math.max(0, sl(1))); set('uSlideC', lt < 2 * BEAT ? 1 : Math.max(0, sl(2))); }
  (u.uCenter!.value as THREE.Vector2).set(0.5, 0.5); (u.uShake!.value as THREE.Vector2).set(shx, shy); (u.uDB!.value as THREE.Vector2).set(dbx, 0);
  const c = st.textCanvas.getContext('2d')!; c.clearRect(0, 0, 1920, 1080); c.fillStyle = 'rgba(0,0,0,0.004)'; c.fillRect(0, 0, 1, 1);
  if (s.text) s.text(c, e, lt);
  st.textTex.needsUpdate = true;
}

// ------------------------------------------------------------------ ROOM mode (acts 1, 2, 6, 8)
function renderRoom(st: St, cam: THREE.PerspectiveCamera, e: number) {
  st.room.visible = true;
  const su = st.scrMat.uniforms;
  st.lamp.intensity = 6 * (0.92 + 0.08 * Math.sin(e * 23) * Math.sin(e * 7));
  su.uUIa!.value = 0; su.uBurst!.value = 0; su.uOff!.value = 0; su.uLock!.value = 0; su.uSwipe!.value = 0;
  st.sprite.visible = false; st.echoes.forEach((m) => (m.visible = false));
  const scrW = new THREE.Vector3(); st.screen.getWorldPosition(scrW);
  if (e < ACT.full1) {
    // act 1: the feed, swiping on every bar; act 2: the dive into the screen
    const k = Math.min(FEED.length - 1, Math.floor(e / SW)), lt = e - k * SW;
    const sw = k < FEED.length - 1 ? e3(sm(SW - 0.16, SW, lt)) : 0;
    st.scrLight.intensity = 0.6 + 2.2 * Math.exp(-bphase(e) * 7); st.scrLight.color.set(k % 2 ? 0x30d8ff : 0xff3f8f);
    su.uT!.value = st.src[FEED[k]!]!.frame(loop(FEED[k]!, lt)); su.uT2!.value = st.src[FEED[Math.min(FEED.length - 1, k + 1)]!]!.frame(0);
    su.uSwipe!.value = sw; su.uUIa!.value = 1; su.uBright!.value = 1.15;
    if (e < ACT.room) {
      const u = e / ACT.room;
      const a = -0.9 + 1.3 * e3(u), rad = 0.34 - 0.08 * u, ht = 0.9 + 0.05 * Math.sin(e * 0.9);
      const bz = 0.012 * Math.exp(-bphase(e) * 8);
      camLook(cam, new THREE.Vector3(0.1 + Math.sin(a) * rad, ht - bz, 0.13 + Math.cos(a) * rad), new THREE.Vector3(0.1, 0.787, 0.13), 34 - 4 * u);
    } else {
      // dive: accelerate down onto the screen until it fills the frame (handoff to FULL at BR5)
      const u = ei3((e - ACT.room) / (ACT.full1 - ACT.room));
      const a0 = 0.4; const p = new THREE.Vector3(0.1 + Math.sin(a0) * 0.26, 0.92, 0.13 + Math.cos(a0) * 0.26).lerp(new THREE.Vector3(scrW.x, scrW.y + 0.115, scrW.z + 0.001), u);
      camLook(cam, p, new THREE.Vector3(scrW.x, scrW.y, scrW.z), 30 - 6 * u);
      su.uUIa!.value = 1 - u;
    }
  } else if (e >= ACT.breakout && e < ACT.page) {
    // act 6: phone propped up on the desk, Miles bursts out, swings around the room, dives back in
    const lt = e - ACT.breakout, D = ACT.page - ACT.breakout;
    st.phone.rotation.set(-0.22, 0, 0); st.phone.position.set(0.1, 0.86, 0.15);
    st.phone.updateMatrixWorld(true); st.screen.getWorldPosition(scrW);
    su.uT!.value = st.src.c_upside!.frame(loop('c_upside', lt)); su.uBright!.value = 1.3;
    st.scrLight.position.set(0.1, 0.88, 0.25); st.scrLight.intensity = 2.5 + 4 * hit(lt, 0.55, 4);
    const out = sm(0.5, 0.7, lt), back = sm(D - 0.9, D - 0.5, lt);
    su.uBurst!.value = 1.5 * hit(lt, 0.55, 5) + 1.2 * hit(lt, D - 0.55, 5);
    const u = sm(0.55, D - 0.55, lt);
    const pos = st.path.getPointAt(Math.min(0.999, u));
    const sp = st.src.train_run!; const tt = loop('train_run', 0.3 + lt * 0.45);
    const show = out > 0 && back < 1;
    st.sprite.visible = show;
    const sc = 0.1 + 0.55 * Math.sin(Math.PI * u);
    st.sprite.position.copy(pos); st.sprite.scale.setScalar(sc); st.sprite.lookAt(cam.position);
    const ahead = st.path.getPointAt(Math.min(0.999, u + 0.01)); st.sprite.rotateZ(Math.atan2(ahead.y - pos.y, Math.hypot(ahead.x - pos.x, ahead.z - pos.z)) * 0.6);
    const um = st.sprMat.uniforms; um.uT!.value = sp.frame(tt); um.uM!.value = sp.matte(tt); um.uBright!.value = 1.45;
    st.echoes.forEach((m, k) => { const p2 = st.path.getPointAt(Math.max(0, Math.min(0.999, u - (k + 1) * 0.025))); m.visible = show && u > 0.05; m.position.copy(p2); m.scale.setScalar(sc * 0.97); m.lookAt(cam.position); const mu = (m.material as THREE.ShaderMaterial).uniforms; mu.uT!.value = um.uT!.value; mu.uM!.value = um.uM!.value; mu.uBright!.value = 0.28 - k * 0.08; });
    // camera: wide on the room, tracking him, then diving after him into the screen
    const tight = new THREE.Vector3(scrW.x, scrW.y + 0.01, scrW.z + 0.24);
    const ang = Math.PI * 0.15 + u * Math.PI * 1.1;
    const orbit = new THREE.Vector3(Math.sin(ang) * 1.05, 1.15 + 0.1 * Math.sin(u * 6), 0.35 + Math.cos(ang) * 1.05);
    const follow = e3(sm(0.45, 1.0, lt)) * (1 - ei3(sm(D - 0.75, D - 0.35, lt)));
    const dive = ei3(sm(D - 0.45, D, lt));
    const p = tight.clone().lerp(orbit, follow).lerp(new THREE.Vector3(scrW.x, scrW.y + 0.01, scrW.z + 0.06), dive);
    const look = scrW.clone().lerp(pos, follow * 0.85);
    camLook(cam, p, look, 44 - 14 * dive);
  } else {
    // act 8 outro: pull back out of the phone, lockscreen, off
    const lt = e - ACT.outro, D = ACT.end - ACT.outro;
    st.phone.rotation.set(-0.35, 0, 0); st.phone.position.set(0.1, 0.84, 0.15); st.phone.updateMatrixWorld(true); st.screen.getWorldPosition(scrW);
    su.uT!.value = st.src.c_spidey!.frame(1.0); su.uLock!.value = sm(0.4, 0.7, lt); su.uOff!.value = sm(D - 0.25, D - 0.02, lt); su.uBright!.value = 1.1;
    const u = e3(lt / D);
    camLook(cam, new THREE.Vector3(scrW.x, scrW.y + 0.02, scrW.z + 0.09).lerp(new THREE.Vector3(0.38, 1.02, 0.75), u), scrW, 24 + 10 * u);
  }
}

// ------------------------------------------------------------------ WALL mode (act 4)
function renderWall(st: St, cam: THREE.PerspectiveCamera, e: number) {
  st.wall.visible = true;
  const lt = e - ACT.wall;
  const bar = Math.floor(lt / BAR), bl = lt - bar * BAR;
  const slam = bar >= 1 ? e3(sm(0, 0.12, bl)) * (1 - sm(BAR * 0.45, BAR * 0.95, bl)) : 0;
  st.wall.children.forEach((q, i) => {
    const m = st.wallMats[i]!; const id = q.userData.id as string;
    m.uniforms.uT!.value = st.src[id + '_s']!.frame(loop(id + '_s', Math.floor((e + i * 0.13) * 8) / 8)); m.uniforms.uBright!.value = 1.3 + 0.5 * Math.exp(-bphase(e) * 9) * ((i + bar) % 3 === 0 ? 1 : 0);
    const home = st.wallHome[i]!;
    const tight = new THREE.Vector3((i % 6 - 2.5) * 1.62, (Math.floor(i / 6) - 1.5) * 0.92, 0);
    const p = home.clone().lerp(tight, slam);
    p.z += 0.4 * Math.sin(e * 1.3 + i) * (1 - slam);
    q.position.copy(p);
    q.rotation.set(0.15 * Math.sin(e * 0.9 + i) * (1 - slam), (home.x * -0.12) * (1 - slam), 0.05 * Math.sin(e + i * 2) * (1 - slam));
  });
  // camera: the opening zoom-out (screen 23 fills the frame, then we fly back), orbit, then dive into a screen
  const q0 = st.wall.children[23]!; const q0p = q0.position.clone();
  const out = e3(sm(0, 0.9, lt));
  const dive = ei3(sm(BAR * 4 - 0.45, BAR * 4, lt));
  const orbit = new THREE.Vector3(Math.sin(lt * 0.55) * 1.8, 0.5 * Math.sin(lt * 0.7), 6.4 - 1.0 * Math.sin(lt * 0.4));
  const start = new THREE.Vector3(q0p.x, q0p.y, q0p.z + 1.25);
  const target = st.wall.children[12]!.position.clone();
  const p = start.clone().lerp(orbit, out).lerp(new THREE.Vector3(target.x, target.y, target.z + 1.2), dive);
  const look = q0p.clone().lerp(new THREE.Vector3(0, 0, 0), out).lerp(target, dive);
  p.x += 0.12 * Math.sin(e * 41) * snare(e, 10); p.y += 0.1 * Math.cos(e * 37) * snare(e, 10);
  camLook(cam, p, look, 46);
  cam.rotateZ(0.06 * Math.sin(lt * 0.8));
}

// ------------------------------------------------------------------ PAGE mode (act 7)
function renderPage(st: St, cam: THREE.PerspectiveCamera, e: number) {
  st.page.visible = true;
  const lt = e - ACT.page;
  st.pageGroups.forEach((g, pi) => {
    const turnAt = (pi + 1) * BAR;
    const turn = pi < 2 ? e3(sm(turnAt - 0.25, turnAt + 0.05, lt)) : 0;
    g.rotation.y = -Math.PI * turn; g.position.x = 0; g.visible = turn < 0.999;
    g.position.z = 0.01 * (2 - pi) + 0.02 * turn;
    st.pageMats[pi]!.forEach((m, k) => { const id = PAGES[pi]![k]!; m.uniforms.uT!.value = st.src[id]!.frame(loop(id, lt + k * 0.2)); m.uniforms.uBright!.value = 1.1 + 0.3 * Math.exp(-bphase(e) * 9); });
  });
  // pages hinge on their left edge
  st.pageGroups.forEach((g) => { g.children.forEach((c) => { c.position.x = (c.userData.base ??= c.position.x) + 1.1; }); g.position.x = -1.1; });
  const bz = 0.06 * Math.exp(-bphase(e) * 8);
  camLook(cam, new THREE.Vector3(0.2 * Math.sin(lt * 0.8), -0.05, 2.75 - 0.2 * lt / 4 - bz), new THREE.Vector3(0, 0, 0), 46);
  cam.rotateZ(-0.05 + 0.03 * Math.sin(lt));
}
