// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// fallen_intro: the CClipz Fallen Survival montage (PLAN.md = opening, PLAN_FULL.md = whole edit). Timeline data: timeline.ts.
// One scene: a shot list over a fullscreen footage compositor (zoom slams, whips, scope-portal dives, blood reveals, log-wall wipes,
// killfeed lenses), a Discord card whose screenshot becomes the live clip, a 3D Combat Arena field whose arenas carry his clips as
// live screens (zoom out of one, dive into another), log receipts synced to the real gunshots, and an outro where the server goes dark
// and only CCLIPZ stays lit.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import { buildWorld, START, TARGET, NEIGHBOURS, HOP_A, HOP_B, FOV0, D0, SCREEN_Y, C as COL, KIT, CELLS, poseAvatar, hash, type World, type Cell } from './lib/world';
import * as UI from './lib/ui';
import {
  K, F, G, T1, T2, BEAT, L, PRE, CUBE, KILLNAMES, TR, LETTERS, FEEDS, REPLAY, FK, S, SRC, shotAt, nextOf, logT, TUFF6_END, KF_SRC, CHATS, WALL, WALL_T0, DISCORD2, CLUTCH_ROWS, BOXES2, STAMP2, OUTRO, clutchE, H8,
  type Id, type Shot, type Tr,
} from './timeline';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sm = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smoother = (x: number) => { const t = clamp01(x); return t * t * t * (t * (6 * t - 15) + 10); };
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeIn = (x: number) => Math.pow(clamp01(x), 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const imp = (list: number[], e: number, tau: number) => { let v = 0; for (const t of list) { if (t > e + 1e-4) break; v = Math.max(v, Math.exp(-(e - t) / tau)); } return v; };

// ------------------------------------------------------------------ intro receipt data
const LOG: UI.LogLine[] = [
  { t: logT(0.828), ts: '13.210', dist: '312.4', hp: '57' },
  { t: logT(0.946), ts: '13.328', dist: '312.237', hp: '19.5' },
  { t: logT(1.062), ts: '13.444', dist: '312.279', hp: '0', killed: true },
];
const BOXES: { t: number; r: [number, number, number, number]; col?: string }[] = [
  { t: K.h7 + 0.02, r: [1376, 912, 1508, 934] }, { t: K.h7 + 0.02, r: [1508, 912, 1710, 934], col: '#ffd23f' },
  { t: K.h8, r: [1376, 943, 1508, 965] }, { t: K.h8, r: [1508, 943, 1750, 965], col: '#ffd23f' },
  { t: K.h8b, r: [1376, 974, 1508, 996] }, { t: K.h8b, r: [1508, 974, 1750, 996], col: '#ffd23f' },
  { t: K.h9, r: [150, 989, 272, 1006] },
];
/** Which real screenshot (and crop) each accusation uses; scale is for the standalone pop. */
const ACC_IMG: Record<string, { k: string; s: number; crops?: UI.Crop[] }> = {
  alvinhasaura67: { k: '5th', s: 3.6 },
  ghfghf: { k: '3b', s: 3.6, crops: [[0, 42, 231, 66]] },
  iscot4: { k: '9b', s: 3.6 },
  LebronRaymoneJames: { k: '7th', s: 3.2, crops: [[0, 70, 342, 92]] },
  panchito: { k: '8th', s: 4.2 },
  Waz1_XD: { k: '2a', s: 2.6 },
  X_SayanTheGreat: { k: '1b', s: 2.2, crops: [[0, 20, 830, 60], [830, 20, 810, 60]] },
};
const clampCam = (cx: number, cy: number, z: number) => ({ cx: Math.min(1920 - 960 / z, Math.max(960 / z, cx)), cy: Math.min(1080 - 540 / z, Math.max(540 / z, cy)) });
function consoleCam(e: number): { cx: number; cy: number; z: number; blur: number } {
  const A_ = { cx: 1450, cy: 945, z: 2.05 }, B_ = { cx: 430, cy: 975, z: 2.3 }, C_ = { cx: 960, cy: 880, z: 1.25 };
  const inA = easeOut((e - K.h7) / (8 * F));
  let cx = lerp(960, A_.cx, inA), cy = lerp(540, A_.cy, inA), z = lerp(1.0, A_.z, inA) * (1 + 0.02 * (e - K.h7)), blur = 0;
  const w0 = K.h9 - 6 * F, wk = e < K.h9 ? easeIn((e - w0) / (6 * F)) : 1;
  if (e > w0) { cx = lerp(cx, B_.cx, wk); cy = lerp(cy, B_.cy, wk); z = lerp(z, B_.z, wk); blur = e < K.h9 ? wk : 1 - easeOut((e - K.h9) / (8 * F)); }
  if (e > K.h10) { const k = easeOut((e - K.h10) / (10 * F)); cx = lerp(cx, C_.cx, k); cy = lerp(cy, C_.cy, k); z = lerp(z, C_.z, k) * (1 + 0.015 * (e - K.h10)); }
  return { ...clampCam(cx, cy, z), z, blur };
}
/** heh(9) console: start of the rows (HIT YOU -> 17.4, then 0 KILLED), then wide for the stamp. */
function console2Cam(e: number): { cx: number; cy: number; z: number; blur: number } {
  const t0 = G(27), inA = easeOut((e - t0) / (8 * F));
  let z = lerp(1.0, 1.9, inA) * (1 + 0.02 * (e - t0)), cx = lerp(960, 505, inA), cy = lerp(540, 820, inA);
  if (e > STAMP2.t0) { const k = easeOut((e - STAMP2.t0) / (10 * F)); z = lerp(z, 1.25, k); cx = lerp(cx, 760, k); cy = lerp(cy, 700, k); }
  return { ...clampCam(cx, cy, z), z, blur: 0 };
}

// ------------------------------------------------------------------ compositor
const FRAG = /* glsl */ `
precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB, uWood, uM; uniform float uPass; uniform float uMode, uZoom, uRot, uZB, uRGB, uFlash, uDim, uBlur, uBlack, uDesat, uRed, uTrans, uTK, uTime, uLensK, uHop, uLines, uContrast, uSlice;
uniform vec2 uC0, uShake, uDB, uRes; uniform vec4 uRect, uWin, uLensR, uLensS, uEll; uniform vec3 uRM; uniform float uTrack;
vec2 mir(vec2 q) { return abs(mod(q + 1.0, 2.0) - 1.0); }
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
vec2 xf(vec2 uv) { float ar = uRes.x / uRes.y; vec2 p = (uv - 0.5) * vec2(ar, 1.0); float cs = cos(uRot), sn = sin(uRot); p = mat2(cs, -sn, sn, cs) * p / uZoom; p.x /= ar; return p + uC0 + uShake; }
vec3 samp(sampler2D t, vec2 uv) {
  vec2 dir = uv - uC0; vec3 col = vec3(0.0); float N = 1.0 + floor(clamp(uZB + length(uDB) * 10.0, 0.0, 1.0) * 12.0);
  for (int i = 0; i < 13; i++) { if (float(i) >= N) break; float k = float(i) / max(1.0, N - 1.0) - 0.5; vec2 q = uv - dir * uZB * 0.3 * (k + 0.5) - uDB * k; vec2 m = dir * uRGB + vec2(uRGB * 0.3, 0.0);
    col += vec3(texture2D(t, mir(q + m)).r, texture2D(t, mir(q)).g, texture2D(t, mir(q - m)).b); }
  return col / N;
}
void main() {
  vec2 uv = vUv;
  if (uHop > 0.0) { float tq = floor(uTime * 30.0); vec2 blk = floor(uv * vec2(10.0, 16.0)); float g = step(0.6, h1(blk + tq));
    uv.x += g * (h1(vec2(tq, blk.y)) - 0.5) * 0.18 * uHop; }
  if (uTrack > 0.0) { float band = floor(uv.y * 36.0 + uTime * 14.0); uv.x += (h1(vec2(band, floor(uTime * 24.0))) - 0.5) * 0.05 * uTrack; uv.y += 0.02 * uTrack * sin(uTime * 40.0); }
  vec2 fu = xf(uv);
  vec3 col;
  if (uBlur > 0.0) { vec3 s = vec3(0.0); for (int i = -3; i <= 3; i++) for (int j = -3; j <= 3; j++) s += texture2D(uA, mir(fu + vec2(float(i), float(j)) * uBlur / uRes)).rgb; col = s / 49.0; }
  else col = samp(uA, fu);
  // transitions into the next clip (uB): 1 scope portal, 2 blood reveal, 3 log-wall wipe
  if (uTrans > 0.5 && uTrans < 1.5) {
    float k = uTK; vec2 cA = uWin.xy; float zt = exp(mix(log(uZoom), log(1.0 / uWin.z), k * k));
    vec2 cen = mix(uC0 + uShake, cA, smoothstep(0.0, 1.0, min(1.0, k * 1.6)));
    vec2 uvA = cen + (uv - 0.5) / zt;
    vec2 q = abs(uvA - cA) - vec2(uWin.z, uWin.z) * 0.5; float m = 1.0 - smoothstep(-0.003, 0.003, max(q.x, q.y) + 0.004);
    vec3 a = texture2D(uA, mir(uvA)).rgb; vec3 b = texture2D(uB, mir(0.5 + (uvA - cA) / uWin.z)).rgb;
    float edge = smoothstep(0.02, 0.0, abs(max(q.x, q.y))) * (1.0 - k);
    col = mix(a, b * mix(0.75, 1.0, k), max(m, step(0.985, k))) + vec3(1.0, 0.25, 0.2) * edge * 0.6;
  } else if (uTrans > 1.5 && uTrans < 2.5) {
    float k = uTK; vec3 a = col; float red = clamp((a.r - max(a.g, a.b)) * 2.8, 0.0, 1.0);
    float n = vnoise(uv * vec2(12.0, 7.0) + 3.1) * 0.6 + vnoise(uv * vec2(40.0, 22.0)) * 0.4;
    float v = red * 0.65 + n * 0.45 + k * 1.25 - 0.9;
    float m = smoothstep(0.0, 0.08, v);
    vec3 b = texture2D(uB, uv).rgb;
    float rim = smoothstep(0.0, 0.05, v) * (1.0 - smoothstep(0.05, 0.14, v));
    col = mix(a, b, m); col = mix(col, vec3(0.55, 0.0, 0.02), rim * 0.85);
  } else if (uTrans > 2.5 && uTrans < 3.5) {
    float k = uTK; float ar = uRes.x / uRes.y; float edge = mix(-0.35, 1.35, k);
    float lx = uv.x * ar / 0.075; float lid = floor(lx); float tipJ = 0.02 * h1(vec2(lid, 3.0));
    float band = 0.24;
    vec3 b = texture2D(uB, uv).rgb;
    if (uv.x < edge - band) col = b;
    else if (uv.x < edge + tipJ) {
      float fx = fract(lx); vec3 w = texture2D(uWood, vec2(fx, uv.y * 2.0 + h1(vec2(lid, 1.0)))).rgb;
      float shade = 0.55 + 0.45 * sin(fx * 3.14159); float gap = smoothstep(0.0, 0.06, fx) * smoothstep(1.0, 0.94, fx);
      col = w * shade * mix(0.25, 1.0, gap) * 1.15;
    }
  } else if (uTrans > 3.5 && uTrans < 4.5) {
    // gun stays, world changes: the next clip opens behind his weapon (matte) from the sight outward
    float k = uTK; vec3 b = texture2D(uB, uv).rgb; float gm = smoothstep(0.3, 0.7, texture2D(uM, mir(fu)).r);
    vec2 p = (uv - vec2(0.5, 0.52)) * vec2(uRes.x / uRes.y, 1.0); float r = length(p), R = k * 1.25;
    float rev = 1.0 - smoothstep(R - 0.04, R, r);
    vec3 world = mix(col, b, rev); float ring = smoothstep(0.025, 0.0, abs(r - R)) * (1.0 - gm) * (1.0 - k);
    col = mix(world, col, gm) + vec3(1.0, 0.85, 0.3) * ring;
  } else if (uTrans > 4.5) {
    // tracer slice: the frame splits along a tracer line, the halves slide apart, the next clip is underneath
    float k = uTK; float ar = uRes.x / uRes.y; vec2 p = (uv - 0.5) * vec2(ar, 1.0);
    vec2 n = vec2(-sin(uSlice), cos(uSlice)); float sd = dot(p, n), side = sd >= 0.0 ? 1.0 : -1.0, off = k * k * 0.95;
    vec2 q = p - n * side * off; vec2 uvq = q / vec2(ar, 1.0) + 0.5;
    col = abs(sd) > off ? texture2D(uA, mir(xf(uvq))).rgb : texture2D(uB, uv).rgb;
    col += vec3(3.0, 2.6, 0.4) * smoothstep(0.01, 0.0, abs(abs(sd) - off)) * (1.0 - 0.6 * k);
  }
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col, vec3(l), uDesat);
  col *= uDim;
  if (uMode > 0.5 && vUv.x >= uRect.x && vUv.x <= uRect.z && vUv.y >= uRect.y && vUv.y <= uRect.w) col = texture2D(uB, mir(0.5 + (vUv - uRM.xy) / uRM.z)).rgb;
  if (uEll.z > 0.0) { vec2 d = (vUv - uEll.xy) / uEll.zw; if (dot(d, d) < 1.0) col = texture2D(uB, vUv).rgb; }
  if (uTrack > 0.0) { float ln = smoothstep(0.012, 0.0, abs(fract(vUv.y * 1.0 - uTime * 1.7) - 0.5)); col = mix(col, vec3(0.9), ln * 0.6 * uTrack); col.rb *= 1.0 + 0.15 * uTrack; }
  // killfeed lens: the real killfeed of this frame, magnified
  if (uLensK > 0.0) {
    vec2 r0 = uLensR.xy, r1 = uLensR.zw; vec2 c = (r0 + r1) * 0.5, hs = (r1 - r0) * 0.5 * (0.85 + 0.15 * uLensK);
    if (abs(vUv.x - c.x) < hs.x && abs(vUv.y - c.y) < hs.y) { vec2 t = (vUv - (c - hs)) / (2.0 * hs); vec3 lc = texture2D(uA, mix(uLensS.xy, uLensS.zw, t)).rgb;
      col = mix(col, lc * 1.08, smoothstep(0.0, 0.4, uLensK)); }
  }
  // kill impact frame: hard contrast + radial speed lines
  if (uContrast > 0.0) col = mix(col, smoothstep(vec3(0.06), vec3(0.94), col), uContrast);
  float la = 0.0;
  if (uLines > 0.0) { vec2 sp = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0); float ang = atan(sp.y, sp.x); float a6 = (ang / 6.2832 + 0.5) * 120.0; float bb = floor(a6), fb = fract(a6);
    la = uLines * smoothstep(0.3, 0.5, fb) * smoothstep(0.7, 0.5, fb) * step(0.82, h1(vec2(bb, floor(uTime * 30.0)))) * smoothstep(0.32, 0.9, length(sp)); col = mix(col, vec3(1.0), la); }
  if (uPass > 0.5) { gl_FragColor = vec4(vec3(la), la); return; }
  // low-HP pressure: red edges
  if (uRed > 0.0) { vec2 p = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0); float v = smoothstep(0.35, 1.0, length(p) * 1.15); col = mix(col, vec3(0.6, 0.0, 0.02), v * uRed); }
  col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 1.0));
  col *= 1.0 - uBlack;
  gl_FragColor = vec4(col, 1.0);
}`;
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

interface St {
  bricks: THREE.InstancedMesh; brickMat: THREE.ShaderMaterial;
  src: Record<Id, FootageSource>; mat: THREE.ShaderMaterial; quad: THREE.Mesh; W: World; shot1: HTMLImageElement; shot2: HTMLImageElement;
  geo: UI.DiscordGeo | null; acc: Record<string, HTMLImageElement>; tmp: { m4: THREE.Matrix4; q: THREE.Quaternion }; col: THREE.Color;
}
const ST = new WeakMap<SceneContext, St>();

async function loadFonts() {
  const defs: [string, string, string][] = [['FX-Montserrat', 'fonts/src/Montserrat%5Bwght%5D.ttf', '100 900'], ['FX-OpenSans', 'fonts/src/OpenSans%5Bwdth,wght%5D.ttf', '300 800']];
  for (const [fam, url, w] of defs) { const ff = new FontFace(fam, `url(${url})`, { weight: w }); await ff.load(); document.fonts.add(ff); }
  await document.fonts.ready;
}

// ------------------------------------------------------------------ Discord card #1 transform
function cardT(G_: UI.DiscordGeo, e: number): UI.CardT {
  const lt = e - K.clap1, s0 = (1500 / G_.w) * (1 + 0.012 * lt);
  const T: UI.CardT = { x: 960, y: 610, s: s0 * (1 + 0.2 * Math.exp(-lt / 0.055)), ax: G_.w / 2, ay: G_.h / 2, rot: -0.035 * Math.exp(-lt / 0.07) };
  const k = clamp01((e - K.tongue) / (K.clap2 - K.tongue));
  if (k > 0) {
    const kk = Math.pow(k, 1.7), S1 = 1080 / (G_.hole[3] - G_.hole[1]);
    T.s = Math.exp(lerp(Math.log(T.s), Math.log(S1), kk));
    const hx = (G_.hole[0] + G_.hole[2]) / 2, hy = (G_.hole[1] + G_.hole[3]) / 2, ka = smoother(Math.min(1, k * 1.25));
    T.ax = lerp(T.ax, hx, ka); T.ay = lerp(T.ay, hy, ka); T.y = lerp(T.y, 540, ka);
  }
  return T;
}
const holeScreen = (G_: UI.DiscordGeo, T: UI.CardT): [number, number, number, number] => {
  const [x0, y0] = UI.cardToScreen(T, G_.hole[0], G_.hole[1]), [x1, y1] = UI.cardToScreen(T, G_.hole[2], G_.hole[3]);
  return [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
};

// ------------------------------------------------------------------ 3D: cameras (pure functions of edit time) and screen contents
const HAPEX = 3950;
interface Cam { pos: THREE.Vector3; hr: number; pitch: number; roll: number }
/** Intro: out of Small Arena #8's screen, climb until CCLIPZ reads, dive into Small Arena #4's screen on the drop. */
function camIntro(e: number): Cam {
  let x = START.x, z = START.z, hr = D0, pitch = -Math.PI / 2, roll = 0;
  const H1 = 700;
  if (e < 6.7) { /* hit-stop */ }
  else if (e < K.clap3) { const s = clamp01((e - 6.7) / (K.clap3 - 6.7)); hr = D0 * Math.exp(Math.log(H1 / D0) * (1 - Math.pow(1 - s, 2.4))); }
  else if (e < K.clap4) {
    const s = clamp01((e - K.clap3) / ((K.clap4 - K.clap3) * 0.9)), u = smoother(s);
    hr = Math.exp(lerp(Math.log(H1), Math.log(HAPEX), u));
    const w = sm(Math.log(900), Math.log(HAPEX * 0.85), Math.log(hr));
    x = lerp(START.x, 0, w); z = lerp(START.z, 0, w);
    pitch = -Math.PI / 2 + 0.3 * Math.sin(Math.PI * u); roll = 0.06 * Math.sin(Math.PI * u);
  } else if (e < K.hang0) {
    const s = (e - K.clap4) / (K.hang0 - K.clap4), m = smoother(Math.min(1, s * 1.15));
    hr = Math.exp(lerp(Math.log(HAPEX), Math.log(2.4 * D0), Math.pow(s, 1.5)));
    x = lerp(0, TARGET.x, m); z = lerp(0, TARGET.z, m); roll = 0.35 * Math.sin(Math.PI * smoother(s));
  } else if (e < K.hang1) { x = TARGET.x; z = TARGET.z; hr = lerp(2.4 * D0, 2.15 * D0, easeOut((e - K.hang0) / (K.hang1 - K.hang0))); }
  else { x = TARGET.x; z = TARGET.z; hr = lerp(2.15 * D0, D0, easeIn((e - K.hang1) / (K.drop - K.hang1))); }
  return { pos: new THREE.Vector3(x, SCREEN_Y + hr, z), hr, pitch, roll };
}
/** Echo (1 bar): out of HOP_A's screen, across, into HOP_B's screen exactly on the next bar. */
function camHop(e: number, t0: number, t1: number): Cam {
  const s = clamp01((e - t0) / (t1 - t0)), hMax = 1150;
  const up = 1 - Math.pow(1 - clamp01((s - 0.03) / 0.45), 2.4), down = easeIn((s - 0.55) / 0.45);
  const hr = Math.exp(lerp(lerp(Math.log(D0), Math.log(hMax), up), Math.log(D0), down));
  const m = smoother((s - 0.12) / 0.75);
  return { pos: new THREE.Vector3(lerp(HOP_A.x, HOP_B.x, m), SCREEN_Y + hr, lerp(HOP_A.z, HOP_B.z, m)), hr, pitch: -Math.PI / 2 + 0.28 * Math.sin(Math.PI * m), roll: 0.1 * Math.sin(Math.PI * m) };
}
/** Outro: the intro's zoom-out and climb (re-timed), then a slow settle over the lit name. */
function camOutro(e: number): Cam {
  const ei = Math.min(K.clap4 - 0.001, 6.6142 + (e - OUTRO.t0));
  const c = camIntro(ei);
  if (e - OUTRO.t0 > K.clap4 - 6.6142) { const k = smoother((e - OUTRO.t0 - (K.clap4 - 6.6142)) / 4); c.hr = lerp(HAPEX, HAPEX * 0.97, k); c.pos.y = SCREEN_Y + c.hr; c.pitch = -Math.PI / 2; c.roll = 0; }
  return c;
}
const LOOP: [Cell, Id, number][] = [[NEIGHBOURS[0]!, 'tuff20', 0.3], [NEIGHBOURS[1]!, 'heh7', 0.4], [NEIGHBOURS[2]!, 'tuff9', 0.4], [NEIGHBOURS[3]!, 'heh4', 0.3], [NEIGHBOURS[4]!, 'tuff2', 0.1], [NEIGHBOURS[5]!, 'tuff6', 0.3]];
const loopSrc = (st: St, id: Id, a0: number, e: number) => { const span = Math.max(0.3, st.src[id].duration - a0 - 0.05); return a0 + ((((e - 6.6) * 0.9 + hash(id.length * 3.7) * span) % span) + span) % span; };
/** Which clip plays on which arena screen at edit time e (3D shots only). */
function screensAt(st: St, s: Shot, e: number): [Cell, Id, number][] {
  const out: [Cell, Id, number][] = [];
  if (s.cam === 'intro') {
    out.push([START, 'heh11', e < 6.7 ? 1.35 : Math.min(st.src.heh11.duration - 0.05, 1.35 + (e - 6.7) * 0.6)]);
    out.push([TARGET, 'heh8k', Math.max(0, L('heh8k', H8.a0) - (K.drop - e))]);
    for (const [c, id, a0] of LOOP) out.push([c, id, loopSrc(st, id, a0, e)]);
  } else if (s.cam === 'hop') {
    const nx = nextOf(s)!;
    out.push([HOP_A, s.id, s.src(e) + Math.max(0, e - s.t0) * 0.0]);
    out.push([HOP_B, nx.id, Math.max(0, nx.src(nx.t0) - (nx.t0 - e))]);
  } else if (s.cam === 'outro') {
    out.push([START, s.id, s.src(e)]);
    for (const [c, id, a0] of LOOP) out.push([c, id, loopSrc(st, 'tuff20' === id ? id : id, a0, e)]);
  }
  return out;
}

function render3D(ctx: SceneContext, st: St, s: Shot, e: number) {
  const W = st.W, cam = ctx.threeCam as THREE.PerspectiveCamera;
  const c = s.cam === 'hop' ? camHop(e, s.t0, s.t1) : s.cam === 'outro' ? camOutro(e) : camIntro(e), h = c.hr;
  cam.position.copy(c.pos); cam.rotation.set(c.pitch, Math.PI, c.roll, 'YXZ');
  cam.fov = FOV0; cam.aspect = 16 / 9; cam.near = Math.max(0.5, h * 0.01); cam.far = 30000; cam.updateProjectionMatrix();

  // screens
  const live = screensAt(st, s, e);
  for (const sc of W.screens.values()) { sc.mesh.visible = sc.bezel.visible = false; }
  for (const [cell, id, t] of live) {
    const sc = W.screens.get(cell)!;
    let a = 1 - sm(1300, 2300, h);
    if (s.cam === 'intro' && cell === TARGET && e > K.clap4) a = Math.max(a, sm(K.clap4, K.clap4 + 0.4, e));
    sc.mesh.visible = sc.bezel.visible = a > 0.005;
    if (!sc.mesh.visible) continue;
    sc.mat.map = st.src[id].frame(t); sc.mat.opacity = a; (sc.bezel.material as THREE.MeshBasicMaterial).opacity = a;
    if (sc.mat.map !== sc.lastMap) { sc.mat.needsUpdate = true; sc.lastMap = sc.mat.map; }
  }

  // outro: dusk falls over the server, the letters light up one by one
  const outro = s.cam === 'outro';
  const dusk = outro ? sm(OUTRO.t0 + 1.2, OUTRO.letters0 + 0.6, e) : 0;
  W.sun.intensity = 2.3 * (1 - 0.85 * dusk); W.hemi.intensity = 1.9 * (1 - 0.75 * dusk);
  st.col.copy(COL.sky).lerp(new THREE.Color().setRGB(0.01, 0.02, 0.05), dusk); ctx.scene3D.background = st.col;
  W.glow.visible = outro;
  CELLS.forEach((k, i) => {
    const g = outro ? lerp(1, 0.35, dusk) : 1;
    W.floors.setColorAt(i, new THREE.Color(g, g, g));
    if (outro) { const lt = e - (OUTRO.letters0 + k.letter * BEAT / 2); const v = (lt > 0 ? (0.9 + 1.6 * Math.exp(-lt / 0.1)) * easeOut(lt / 0.06) : 0) * (1 + 0.7 * imp(T1.filter((x) => x > OUTRO.letters0), e, 0.12)); W.glow.setColorAt(i, new THREE.Color(v, v, v)); }
  });
  if (W.floors.instanceColor) W.floors.instanceColor.needsUpdate = true;
  if (W.glow.instanceColor) W.glow.instanceColor.needsUpdate = true;

  // fighters
  const tr: { a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  const tri = (x: number) => { const f = x - Math.floor(x); return f < 0.5 ? f * 4 - 1 : 3 - f * 4; };
  W.fighters.forEach((f) => {
    const dead = (e % 20 - f.deathT) / 0.35;
    const dx = dead > 0 ? f.amp * tri((f.deathT + f.phase) / f.period) : f.amp * tri((e + f.phase) / f.period);
    f.av.g.position.set(f.base.x + dx, 0, f.base.z); f.av.g.rotation.set(0, f.face, 0);
    poseAvatar(f.av, e, dead > 0 ? 0 : f.amp / f.period * 4, dead);
    const ph = (e + f.burst) / 1.3, on = ph - Math.floor(ph) < 0.32 && dead < 0;
    const shot = on && ((e + f.burst) / 0.11) % 1 < 0.35;
    f.av.flash.visible = shot;
    if (shot && f.foe >= 0) { const g = W.fighters[f.foe]!; f.av.g.updateMatrixWorld(true);
      tr.push({ a: f.av.flash.getWorldPosition(new THREE.Vector3()), b: new THREE.Vector3(g.base.x, 3.5, g.base.z) }); }
  });
  if (h > 260 && !(outro && dusk > 0.5)) for (const k of CELLS) {
    if (W.screens.has(k)) continue;
    for (let j = 0; j < 2; j++) {
      const sd = k.i * 13 + j * 7, ph = (e * (0.7 + hash(sd) * 0.6) + hash(sd * 3)) % 1;
      if (ph > 0.42 || ((e + hash(sd * 5)) / 0.11) % 1 > 0.4) continue;
      const ax = k.x + (hash(sd * 7) - 0.5) * 140, az = k.z - 55 + hash(sd * 11) * 20, bx = k.x + (hash(sd * 13) - 0.5) * 140, bz = k.z + 40 + hash(sd * 17) * 20;
      tr.push(j % 2 ? { a: new THREE.Vector3(ax, 4, az), b: new THREE.Vector3(bx, 4, bz) } : { a: new THREE.Vector3(bx, 4, bz), b: new THREE.Vector3(ax, 4, az) });
    }
  }
  const m4 = st.tmp.m4, q = st.tmp.q, up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < W.tracers.count; i++) {
    const t = tr[i];
    if (!t) { m4.makeScale(0, 0, 0); W.tracers.setMatrixAt(i, m4); continue; }
    const d = t.b.clone().sub(t.a), Ln = d.length(); d.normalize(); q.setFromUnitVectors(up, d);
    const seg = Math.min(Ln, Math.max(26, h * 0.035)), start = t.a.clone().addScaledVector(d, (Ln - seg) * (((e * 7.3 + i * 0.37) % 1)));
    const thick = Math.max(0.3, cam.position.distanceTo(start) * 0.0035);
    m4.compose(start, q, new THREE.Vector3(thick, thick, seg)); W.tracers.setMatrixAt(i, m4);
  }
  W.tracers.instanceMatrix.needsUpdate = true;

  // labels + bubbles
  W.labels.forEach((l) => {
    const isT = s.cam === 'intro' && l.cell === TARGET, d = cam.position.distanceTo(l.spr.position);
    const mine = s.cam === 'hop' ? (l.cell === HOP_A || l.cell === HOP_B) : s.cam === 'intro' ? (l.cell !== HOP_A && l.cell !== HOP_B) : l.cell === START;
    let a = mine ? (1 - sm(1100, 1600, h)) * sm(140, 260, h) : 0;
    if (isT && e > K.clap4) a = 1 - sm(K.hang1, K.drop - 2 * F, e);
    l.spr.visible = a > 0.01; (l.spr.material as THREE.SpriteMaterial).opacity = a;
    const k = isT && e > K.clap4 ? 0.62 * (1 + 0.15 * Math.exp(-(e - K.clap4) / 0.08)) : 0.5;
    l.spr.scale.set(d * k, d * k * (l.h / l.w), 1);
  });
  W.bubbles.forEach((b, j) => {
    const t0 = 7.6 + j * 0.1654, f = W.fighters[b.fighter]!;
    const t1 = Math.min(10.05, t0 + 0.95), vis = s.cam === 'intro' && e >= t0 && e < t1; b.spr.visible = vis; if (!vis) return;
    b.spr.position.set(f.av.g.position.x, 30, f.av.g.position.z);
    const d = cam.position.distanceTo(b.spr.position), lt = e - t0, pop = lt < 0.12 ? 1.25 - 0.25 * easeOut(lt / 0.12) : 1;
    b.spr.scale.set(d * 0.7 * pop, d * 0.7 * pop * (b.h / b.w), 1);
    (b.spr.material as THREE.SpriteMaterial).opacity = 1 - sm(t1 - 0.12, t1, e);
  });
  const hl = s.cam === 'intro' && e > K.clap4 ? (0.6 + 0.4 * imp(T2.filter((t) => t > K.clap4), e, 0.08)) * (1 - sm(K.hang1, K.drop, e)) : 0;
  W.targetWalls.emissive.setRGB(0.5 * hl, 0.46 * hl, 0.3 * hl);
  const fp = new THREE.Vector3(c.pos.x, 0, c.pos.z);
  const R = Math.max(200, Math.min(5600, h * 1.3)), scm = W.sun.shadow.camera;
  if (scm.right !== R) { scm.left = scm.bottom = -R; scm.right = scm.top = R; scm.near = 10; scm.far = 3000 + R; scm.updateProjectionMatrix(); }
  W.sun.shadow.bias = -0.0006 * (1 + R / 400);
  W.sun.position.copy(fp).add(new THREE.Vector3(900, 1000, -520)); W.sun.target.position.copy(fp); W.sun.target.updateMatrixWorld();
}

// ------------------------------------------------------------------ Roblox brick shatter of the previous frame (tin: 'bricks')
function renderBricks(ctx: SceneContext, st: St, s: Shot, e: number) {
  const pv = S[S.indexOf(s) - 1], lt = e - s.t0;
  if (s.tin !== 'bricks' || !pv || lt > 0.62) return;
  const cam = ctx.threeCam as THREE.PerspectiveCamera;
  cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); cam.fov = 50; cam.aspect = 16 / 9; cam.near = 0.1; cam.far = 100; cam.updateProjectionMatrix();
  st.brickMat.uniforms.uT!.value = st.src[pv.id].frame(pv.src(pv.t1 - 0.001)); st.brickMat.uniforms.uZ!.value = (pv.zoom ?? 1.05) * 1.03;
  const NX = 32, NY = 18, BH = 2 * 10 * Math.tan((25 * Math.PI) / 180), BW = BH * 16 / 9, m4 = st.tmp.m4, q = st.tmp.q, eu = new THREE.Euler();
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, cx = (i + 0.5) / NX - 0.5, cy = (j + 0.5) / NY - 0.5;
    const dist = Math.hypot(cx * 1.6, cy), delay = 0.22 * dist + 0.04 * hash(k * 1.7);
    const t = Math.max(0, lt - delay), hx = hash(k * 3.1) - 0.5, hy = hash(k * 5.3) - 0.5;
    const p = new THREE.Vector3(cx * BW + (cx * 6 + hx * 3) * t, cy * BH + (cy * 4 + hy * 2 + 1.5) * t - 9 * t * t, -10 + (2 + 6 * hash(k * 7.7)) * t);
    eu.set(hy * 14 * t, hx * 14 * t, (hash(k * 9.1) - 0.5) * 10 * t); q.setFromEuler(eu);
    const sc = t > 0.5 ? 0 : 1 - 0.4 * t;
    m4.compose(p, q, new THREE.Vector3(sc, sc, sc)); st.bricks.setMatrixAt(k, m4);
  }
  st.bricks.instanceMatrix.needsUpdate = true; st.bricks.visible = true;
}

// ------------------------------------------------------------------ SET PIECES (v3): cube, bullet ride, killfeed-letter dive, death fake-out
interface SP {
  cube: THREE.Group; faces: THREE.Mesh[]; target: THREE.Mesh;
  bullet: THREE.Group; plate: THREE.Mesh; gun: THREE.Mesh; blood: THREE.Mesh; slug: THREE.Mesh;
}
const SPS = new WeakMap<SceneContext, SP>();
async function buildSetPieces(ctx: SceneContext): Promise<SP> {
  const sc = ctx.scene3D;
  // cube room: 6 screens around the camera (square-cropped clips), the front one carries heh(2) as a full 16:9 frame
  const cube = new THREE.Group(); cube.visible = false; sc.add(cube);
  const R = 9, faces: THREE.Mesh[] = [];
  const crop = (g: THREE.PlaneGeometry) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, 0.21875 + uv.getX(i) * 0.5625); uv.needsUpdate = true; return g; };
  const place: [number, number, number, number, number][] = [[0, 0, -R, 0, 0], [R, 0, 0, 0, -Math.PI / 2], [0, 0, R, 0, Math.PI], [-R, 0, 0, 0, Math.PI / 2], [0, R, 0, Math.PI / 2, 0], [0, -R, 0, -Math.PI / 2, 0]];
  place.forEach(([x, y, z, rx, ry], i) => {
    const bez = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R), new THREE.MeshBasicMaterial({ color: 0x06080c }));
    const m = new THREE.Mesh(crop(new THREE.PlaneGeometry(2 * R - 0.35, 2 * R - 0.35)), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    for (const o of [bez, m]) { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.lookAt(0, 0, 0); cube.add(o); }
    m.position.multiplyScalar(0.995); if (i > 0) faces.push(m); else { m.visible = false; }
  });
  const target = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 8.1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); target.position.set(0, 0, -R + 0.02); cube.add(target);
  // bullet ride: the intro freeze frame split into layers (world plate far, blood, gun near) + the slug
  const bullet = new THREE.Group(); bullet.visible = false; sc.add(bullet);
  const tex = async (f: string) => { const t = await new THREE.TextureLoader().loadAsync(`${KIT}/${f}`); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const fr = (d: number) => { const h = 2 * d * Math.tan((70 * Math.PI) / 360); return [h * 16 / 9, h] as const; };
  const [pw_, ph_] = fr(20), [gw, gh] = fr(1.0), [bw, bh] = fr(0.7);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(pw_, ph_), new THREE.MeshBasicMaterial({ map: await tex('freeze_plate.jpg'), toneMapped: false })); plate.position.z = -20; bullet.add(plate);
  const blood = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: await tex('freeze_blood.png'), transparent: true, depthWrite: false, toneMapped: false })); blood.position.z = -0.7; blood.renderOrder = 6; bullet.add(blood);
  const gun = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshBasicMaterial({ map: await tex('freeze_gun.png'), transparent: true, depthWrite: false, toneMapped: false })); gun.position.z = -1.0; gun.renderOrder = 7; bullet.add(gun);
  const slug = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 0.5, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.2, 1.2), toneMapped: false })); slug.rotation.x = Math.PI / 2; slug.renderOrder = 8; bullet.add(slug);
  const sp = { cube, faces, target, bullet, plate, gun, blood, slug }; SPS.set(ctx, sp); return sp;
}
const BULLET_T = { x: (950 / 1920 - 0.5) * 2 * 20 * Math.tan((35 * Math.PI) / 180) * 16 / 9, y: (0.5 - 536 / 1080) * 2 * 20 * Math.tan((35 * Math.PI) / 180) };
function renderBullet(ctx: SceneContext, st: St, s: Shot, e: number) {
  const sp = SPS.get(ctx)!; sp.bullet.visible = true;
  const k = clamp01((e - s.t0) / (s.t1 - s.t0 - 0.02)), m = Math.pow(easeIn(k), 1.15);
  const cam = ctx.threeCam as THREE.PerspectiveCamera;
  const sw = 0.25 * Math.sin(k * Math.PI) ;
  cam.position.set(lerp(0, BULLET_T.x, m) + sw * 0.3, lerp(0, BULLET_T.y, m) + sw * 0.12, lerp(0, -19.2, m));
  cam.lookAt(BULLET_T.x, BULLET_T.y, -20); cam.rotateZ(0.25 * Math.sin(k * Math.PI * 0.9));
  cam.fov = lerp(70, 52, m); cam.aspect = 16 / 9; cam.near = 0.05; cam.far = 100; cam.updateProjectionMatrix();
  const ahead = new THREE.Vector3(BULLET_T.x, BULLET_T.y, -20).sub(cam.position).normalize();
  sp.slug.position.copy(cam.position).addScaledVector(ahead, 1.4 + 0.3 * Math.sin(k * 9)); sp.slug.lookAt(cam.position); sp.slug.rotateX(Math.PI / 2);
  sp.slug.visible = k > 0.04;
  (sp.blood.material as THREE.MeshBasicMaterial).opacity = 1 - sm(0.05, 0.25, k);
  ctx.scene3D.background = new THREE.Color(0x000000);
  // desaturate-by-proxy: dim the plate a touch while flying so the slug and streaks pop
  (sp.plate.material as THREE.MeshBasicMaterial).color.setScalar(1 - 0.35 * sm(0.0, 0.3, k));
}
function renderCube(ctx: SceneContext, st: St, s: Shot, e: number) {
  const sp = SPS.get(ctx)!; sp.cube.visible = true; ctx.scene3D.background = new THREE.Color(0x000000);
  CUBE.faces.slice(0, 5).forEach(([id, a0], i) => { const src = st.src[id], t = Math.min(src.duration - 0.05, Math.max(0, L(id, a0)) + ((e - CUBE.t0) % Math.max(0.3, src.duration - L(id, a0) - 0.1)));
    const mat = sp.faces[i]!.material as THREE.MeshBasicMaterial; const tx = src.frame(t); if (mat.map !== tx) { mat.map = tx; mat.needsUpdate = true; }
    mat.color.setScalar(1 + 0.6 * imp(T1.filter((x) => x > CUBE.t0 && x < CUBE.t1), e, 0.08) * ((i + Math.floor((e - CUBE.t0) / BEAT)) % 3 === 0 ? 1 : 0)); });
  { const mat = sp.target.material as THREE.MeshBasicMaterial, tx = st.src[CUBE.targetId].frame(Math.max(0, L(CUBE.targetId, CUBE.target) - (CUBE.t1 - e))); if (mat.map !== tx) { mat.map = tx; mat.needsUpdate = true; } }
  // camera: snaps between walls on the heavy hits, wobbles in pitch, then squares up and dollies into the heh(2) screen
  const hits = T1.filter((x) => x > CUBE.t0 + 0.05 && x < CUBE.t1 - 0.75).filter((_, i) => i % 2 === 0);
  // one look left, one look right, then square up
  const dur = CUBE.t1 - CUBE.t0, yaw = (Math.PI / 2.4) * (smoother((e - CUBE.t0 - 0.12 * dur) / (0.22 * dur)) - 2 * smoother((e - CUBE.t0 - 0.4 * dur) / (0.25 * dur)) + smoother((e - CUBE.t0 - 0.72 * dur) / (0.2 * dur)));
  const fin = smoother((e - (CUBE.t1 - 0.62)) / 0.6), lt = e - CUBE.t0;
  const yawEnd = 0;
  const pitch = (0.2 * Math.sin(lt * 1.4) + 0.06 * Math.sin(lt * 3.1)) * (1 - fin), roll = 0.05 * Math.sin(lt * 1.9) * (1 - fin);
  const cam = ctx.threeCam as THREE.PerspectiveCamera;
  cam.position.set(0.8 * Math.sin(lt * 1.1) * (1 - fin), 0.4 * Math.cos(lt * 0.9) * (1 - fin), lerp(0, -9 + 0.02 + 4.05 / Math.tan((35 * Math.PI) / 180), fin));
  cam.rotation.set(pitch, lerp(yaw, yawEnd, fin), roll, 'YXZ');
  cam.fov = lerp(84 + 3 * imp(hits, e, 0.12), 70, fin); cam.aspect = 16 / 9; cam.near = 0.05; cam.far = 100; cam.updateProjectionMatrix();
  sp.cube.rotation.set(0, 0, 0);
}
/** Killfeed line extruded large; returns the D-counter portal (screen px) once the dive starts. */
function drawLetters(c2: CanvasRenderingContext2D, s: Shot, e: number): [number, number, number, number] | null {
  const L_ = LETTERS[s.letter ?? 0]!, k = clamp01((e - s.t0) / (s.t1 - s.t0));
  const pre = `SYSTEM: CClipz KILLED ${L_.name} (${L_.studs} STUDS, HIT HEA`, D = 'D', post = ' USING SALVAGED AK47)';
  const fs = 64; c2.save(); c2.font = `800 ${fs}px ${UI.HUD_FONT}`;
  const wPre = c2.measureText(pre).width, wD = c2.measureText(D).width, wAll = wPre + wD + c2.measureText(post).width;
  // phases: lift (0-0.18), rail (0.18-0.5), dive (0.5-1)
  const lift = easeOut(k / 0.18), rail = smoother((k - 0.18) / 0.32), dive = clamp01((k - 0.5) / 0.5);
  const dX = wPre + wD * 0.5, startX = 960 - wAll * 0.15;
  const ax = lerp(startX, dX, rail);                 // the point of the line the camera looks at
  const sc = lerp(0.35, 1.0, lift) * Math.exp(Math.log(60) * Math.pow(dive, 2.2));
  const skew = (1 - rail) * 0.35 * lift, tilt = -0.06 * (1 - dive);
  const ox = 960, oy = lerp(860, 540, lift);
  c2.translate(ox, oy); c2.rotate(tilt); c2.transform(1, 0, -skew, 1, 0, 0); c2.scale(sc, sc); c2.translate(-ax, fs * 0.36);
  // extrusion: stacked darker copies, then the face in killfeed colours
  const segs: [string, string][] = [['SYSTEM: ', '#ff3b30'], ['CClipz', '#ff3b30'], [' KILLED ', '#ffffff'], [L_.name, '#3d7bff'], [` (${L_.studs} STUDS, HIT HEAD USING SALVAGED AK47)`, '#ffffff']];
  for (let d = 10; d >= 0; d -= 2) {
    let x = 0;
    for (const [t, col] of segs) { c2.fillStyle = d > 0 ? `rgba(10,10,14,${0.55 + d * 0.03})` : col; c2.fillText(t, x + d * 0.8, d); if (d === 0) { c2.lineWidth = 3; c2.strokeStyle = 'rgba(0,0,0,0.9)'; c2.strokeText(t, x, 0); c2.fillText(t, x, 0); } x += c2.measureText(t).width; }
  }
  c2.restore();
  if (dive <= 0) return null;
  // the counter of the D in screen space (same transform; skew and tilt are ~0 during the dive)
  const cx = ox + (dX - ax + 0.02 * wD) * sc, cy = oy + (fs * 0.36 - fs * 0.36) * sc;
  return [cx, cy, 0.2 * wD * sc, 0.27 * fs * sc];
}

// ------------------------------------------------------------------ footage shots
export const PASS = { v: 'full' as 'full' | 'plate' | 'gfx' };
/** True while the current frame is plain gameplay (no two-clip transition / lens / rewind tracking): an AE raw-clip frame. */
let RAW = false;
const TDUR: Partial<Record<Tr, number>> = { portal: 0.36, blood: 0.3, logs: 0.33, gun: 0.4, slice: 0.3 };
const TCODE: Partial<Record<Tr, number>> = { portal: 1, blood: 2, logs: 3, gun: 4, slice: 5 };
function renderFull(st: St, e: number, s: Shot) {
  const u = st.mat.uniforms; const set = (k: string, v: number) => { u[k]!.value = v; };
  const lt = e - s.t0, d = s.t1 - s.t0;
  RAW = true;
  u.uA!.value = st.src[s.id].frame(s.src(e));
  const slam = s.slam ?? 0, h1 = Math.exp(-lt / 0.07);
  const t2 = imp(T2.filter((t) => t > s.t0 + 0.06 && t < s.t1 - 0.03), e, 0.06);
  const held = Math.abs(s.src(s.t0) - s.src(s.t1 - 0.001)) < 1e-6;
  const kd = (s.kills ?? []).filter((t) => e >= t - 1e-4), kl = kd.length ? e - kd[kd.length - 1]! : 9;
  let zoom = (s.zoom ?? 1.05) * (1 + 0.1 * Math.exp(-kl / 0.07)) * (1 + slam * h1) * (1 + 0.03 * t2) * (1 + (held ? 0.1 : 0.03) * lt / Math.max(0.4, d));
  const shA = slam * 0.05 * h1 + 0.007 * t2, w = 2 * Math.PI * 18;
  let shx = shA * Math.sin(w * lt) * Math.exp(-lt / 0.09), shy = shA * 0.8 * Math.cos(w * 0.9 * lt) * Math.exp(-lt / 0.09), rot = shA * 0.5 * Math.sin(w * 0.7 * lt);
  let zb = 0, dbx = 0, dby = 0;
  const W6 = 6 * F, o = easeIn(sm(d - W6, d, lt)), i = 1 - easeOut(lt / W6);
  const tr = (t: Tr | undefined, k: number, out: boolean) => {
    if (!t || k <= 0) return; const sg = out ? 1 : -1;
    if (t === 'zoom') { zoom *= 1 + (out ? 1.6 : 1.1) * k; zb += 0.8 * k; }
    else if (t === 'whipL' || t === 'whipR') { const dir = t === 'whipL' ? -1 : 1; shx += dir * sg * 0.45 * k; dbx += dir * 0.07 * k; }
    else if (t === 'whipU') { shy += sg * 0.4 * k; dby += 0.07 * k; }
  };
  const nx = nextOf(s);
  const special = s.tout && TCODE[s.tout] !== undefined;
  if (!special) tr(s.tout, o, true);
  tr(s.tin, i, false);
  if (nx && nx.tin && nx.tin !== 'zoom' && !special) tr(nx.tin, o, true);
  set('uMode', 0); set('uZoom', zoom); set('uRot', rot); set('uZB', zb); set('uBlur', s.fx?.blur ?? 0); set('uDim', s.fx?.dim ?? 1); set('uBlack', 0); set('uDesat', s.fx?.desat ?? 0);
  // low-HP pressure breathes with the hits instead of sitting on the frame
  set('uRed', (s.fx?.red ?? 0) * (0.25 + 0.6 * imp(T1.filter((t) => t >= s.t0 - 0.01 && t < s.t1), e, s.fx?.redPulse ? 0.2 : 0.12)));
  (u.uC0!.value as THREE.Vector2).set(s.c ? s.c[0] : 0.5, s.c ? s.c[1] : 0.5); (u.uShake!.value as THREE.Vector2).set(shx, shy); (u.uDB!.value as THREE.Vector2).set(dbx, dby);
  set('uTrack', 0);
  if (s.fake && e > FK.hit2 && e < FK.r1 + 0.1) {
    // he "dies": the view tilts and drops like a ragdoll, colour drains; then the tape rewinds
    const fall = easeIn((e - FK.hit2) / (FK.f1 - FK.hit2)), back = smoother((e - FK.h1) / (FK.r1 - FK.h1));
    const f = fall * (1 - back);
    set('uRot', rot - 1.25 * f); set('uZoom', zoom * (1 + 0.28 * f)); (u.uC0!.value as THREE.Vector2).set(0.5 - 0.05 * f, 0.5 + 0.13 * f);
    set('uDesat', Math.max(s.fx?.desat ?? 0, 0.85 * f)); set('uDim', 1 - 0.25 * f);
    if (e > FK.h1 && e < FK.r1) { set('uTrack', 1); set('uRGB', 0.02); RAW = false; }
  }
  set('uRGB', 0.009 * slam * h1 / 0.3 * Math.exp(-lt / 0.13) + 0.003 * t2 + 0.01 * zb);
  set('uFlash', (s.flash ?? 0) * Math.exp(-lt / 0.03) + 0.025 * t2);
  set('uHop', slam >= 0.3 && lt < 3 * F ? 1 : 0);
  if (kl < 0.45) {
    set('uFlash', (u.uFlash!.value as number) + (kl < F ? 0.14 : 0)); set('uContrast', kl < 4 * F ? 0.3 : 0.3 * Math.max(0, 1 - (kl - 4 * F) / 0.2));
    set('uLines', kl < 0.25 ? 0.55 * (1 - kl / 0.25) : 0); set('uRGB', (u.uRGB!.value as number) + 0.018 * Math.exp(-kl / 0.08));
  }
  // special transitions into the next shot
  set('uTrans', 0); set('uTK', 0);
  if (special && nx) {
    const TD = TDUR[s.tout!]!, k = clamp01((lt - (d - TD)) / TD);
    if (k > 0) {
      RAW = false;
      set('uTrans', TCODE[s.tout!]!); set('uTK', s.tout === 'portal' ? k : smoother(k));
      u.uB!.value = st.src[nx.id].frame(Math.max(0, nx.src(nx.t0) - (s.t1 - e)));
      const wv = s.win ?? [0.5, 0.505, 0.115, 0.29]; (u.uWin!.value as THREE.Vector4).set(wv[0], wv[1], wv[2], wv[3]);
      if (s.tout === 'gun') u.uM!.value = st.src[s.id].matte(s.src(e));
      set('uSlice', -0.36);
    }
  }
  // killfeed lens
  set('uLensK', 0);
  if (s.lens && e >= s.lens.t0 && e < s.lens.t1) {
    const k = easeOut((e - s.lens.t0) / (6 * F)) * (1 - sm(s.lens.t1 - 0.08, s.lens.t1, e));
    set('uLensK', k); RAW = false;
    // source rect in uv (y up); screen rect: 1.9x magnified, lifted to the lower-left third
    const [x0, y0, x1, y1] = KF_SRC; (u.uLensS!.value as THREE.Vector4).set(x0 / 1920, 1 - y1 / 1080, x1 / 1920, 1 - y0 / 1080);
    const R = LENS_RECT; (u.uLensR!.value as THREE.Vector4).set(R[0] / 1920, 1 - R[3] / 1080, R[2] / 1920, 1 - R[1] / 1080);
  }
  // consoles
  if (s.mode === 'console' || s.mode === 'console2') {
    const cc = s.mode === 'console' ? consoleCam(e) : console2Cam(e);
    const z = cc.z * (1 + 0.25 * h1 * (lt < 0.2 ? 1 : 0));
    set('uZoom', z); (u.uC0!.value as THREE.Vector2).set(cc.cx / 1920, 1 - cc.cy / 1080); (u.uShake!.value as THREE.Vector2).set(0, 0); set('uRot', 0);
    (u.uDB!.value as THREE.Vector2).set(-0.06 * cc.blur, 0); set('uZB', 0); set('uRGB', 0.006 * cc.blur); set('uHop', 0);
    const stampT = s.mode === 'console' ? K.h10 : STAMP2.t0;
    set('uDim', e > stampT ? 1 - 0.45 * easeOut((e - stampT) / (8 * F)) : 1);
    set('uFlash', 0.3 * Math.exp(-lt / 0.03));
  }
}
const LENS_RECT: [number, number, number, number] = [60, 470, 60 + 620 * 2.4, 470 + 110 * 2.4];

export const DEF: Parameters<typeof defineScene>[0] = {
  id: 'fallen_intro',
  async setup(ctx: SceneContext) {
    await loadFonts();
    const src = {} as Record<Id, FootageSource>;
    for (const id of Object.keys(SRC) as Id[]) src[id] = await FootageSource.load(`footage/fallen_intro/${id}`, 8);
    const u: Record<string, THREE.IUniform> = {};
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    for (const k of ['uA', 'uB']) u[k] = { value: blank };
    const wood = new THREE.TextureLoader().load(`${KIT}/tex_wood.jpg`); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.colorSpace = THREE.SRGBColorSpace; u.uWood = { value: wood };
    for (const k of ['uPass', 'uMode', 'uZoom', 'uRot', 'uZB', 'uRGB', 'uFlash', 'uDim', 'uBlur', 'uBlack', 'uDesat', 'uRed', 'uTrans', 'uTK', 'uTime', 'uLensK', 'uHop', 'uLines', 'uContrast', 'uSlice']) u[k] = { value: 0 };
    u.uM = { value: blank };
    for (const k of ['uC0', 'uShake', 'uDB']) u[k] = { value: new THREE.Vector2() };
    for (const k of ['uRect', 'uWin', 'uLensR', 'uLensS', 'uEll']) u[k] = { value: new THREE.Vector4() };
    u.uTrack = { value: 0 };
    u.uRes = { value: new THREE.Vector2(1920, 1080) }; u.uRM = { value: new THREE.Vector3(0.5, 0.5, 1) };
    const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; quad.renderOrder = -10; ctx.scene3D.add(quad);
    ctx.renderer.shadowMap.enabled = true; ctx.renderer.shadowMap.type = THREE.PCFShadowMap;
    const W = await buildWorld(ctx.scene3D);
    await buildSetPieces(ctx);
    const shot1 = new Image(); shot1.src = `${KIT}/01_discord_silent_aim_Waz1.png`; await shot1.decode();
    const shot2 = new Image(); shot2.src = `${KIT}/02_discord_no_recoil_SayanTheGreat.png`; await shot2.decode();
    const acc: Record<string, HTMLImageElement> = {};
    for (const k of ['1b', '2a', '3b', '5th', '7th', '8th', '9b', 'gremlin']) { const im = new Image(); im.src = `${KIT}/acc_${k}.png`; await im.decode(); acc[k] = im; }
    const NX = 32, NY = 18, BH = 2 * 10 * Math.tan((25 * Math.PI) / 180), BW = BH * 16 / 9;
    const bg = new THREE.BoxGeometry(BW / NX, BH / NY, 0.35);
    const aUv = new Float32Array(NX * NY * 2);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { aUv[(j * NX + i) * 2] = i / NX; aUv[(j * NX + i) * 2 + 1] = j / NY; }
    bg.setAttribute('aCell', new THREE.InstancedBufferAttribute(aUv, 2));
    const brickMat = new THREE.ShaderMaterial({ uniforms: { uT: { value: blank }, uZ: { value: 1 } },
      vertexShader: 'attribute vec2 aCell; varying vec2 vUv; varying vec2 vCell; varying vec3 vN; void main(){ vUv = uv; vCell = aCell; vN = normalMatrix * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'precision highp float; uniform sampler2D uT; uniform float uZ; varying vec2 vUv; varying vec2 vCell; varying vec3 vN; void main(){ vec2 cuv = vCell + vUv * vec2(1.0/32.0, 1.0/18.0); vec3 c = texture2D(uT, 0.5 + (cuv - 0.5) / uZ).rgb; float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)); c *= mix(0.78, 1.0, smoothstep(0.0, 0.1, edge)); float stud = 1.0 - smoothstep(0.17, 0.2, length(vUv - 0.5)); c += 0.08 * stud * (vUv.y - 0.4); c *= 0.85 + 0.15 * max(0.0, normalize(vN).z); gl_FragColor = vec4(c, 1.0); }' });
    const bricks = new THREE.InstancedMesh(bg, brickMat, NX * NY); bricks.frustumCulled = false; bricks.visible = false; bricks.renderOrder = 5; ctx.scene3D.add(bricks);
    ST.set(ctx, { bricks, brickMat, src, mat, quad, W, shot1, shot2, geo: null, acc, tmp: { m4: new THREE.Matrix4(), q: new THREE.Quaternion() }, col: new THREE.Color() });
  },

  async prepare(ctx: SceneContext, a0: number, b0: number) {
    const st = ST.get(ctx); if (!st) return;
    const a = a0 - PRE, b = b0 - PRE;
    const need = new Map<Id, [number, number]>();
    const want = (id: Id, t: number) => { const o = need.get(id); need.set(id, o ? [Math.min(o[0], t), Math.max(o[1], t)] : [t, t]); };
    const exact: Promise<void>[] = [];
    for (const e of [a, (a + b) / 2, b]) {
      const s = shotAt(e);
      if (s.mode === '3d') { for (const [, id, t] of screensAt(st, s, e)) exact.push(st.src[id].prefetch(t, t)); continue; }
      if (s.mode === 'bullet') continue;
      if (s.mode === 'cube') { CUBE.faces.forEach(([id, a0]) => { const src = st.src[id], t = Math.min(src.duration - 0.05, Math.max(0, L(id, a0)) + ((e - CUBE.t0) % Math.max(0.3, src.duration - L(id, a0) - 0.1))); exact.push(src.prefetch(t, t)); }); { const tt = Math.max(0, L(CUBE.targetId, CUBE.target) - (CUBE.t1 - e)); exact.push(st.src[CUBE.targetId].prefetch(tt, tt)); } continue; }
      if (s.mode === 'letters') { const nx = nextOf(s)!; want(nx.id, nx.src(nx.t0)); }
      want(s.id, s.src(e));
      const nx = nextOf(s);
      if (nx && s.tout && TCODE[s.tout] !== undefined && e > s.t1 - 0.45) want(nx.id, Math.max(0, nx.src(nx.t0) - (s.t1 - e)));
      if (s.tout === 'gun' && e > s.t1 - 0.45) await st.src[s.id].prefetch(s.src(e), s.src(e), { matte: true });
      const pv = S[S.indexOf(s) - 1]; if (s.tin === 'bricks' && pv && e < s.t0 + 0.6) want(pv.id, pv.src(pv.t1 - 0.001));
      if (s.mode === 'discord' || s.mode === 'expand') { want('tuff11', L('tuff11', 12.85)); want('heh11', Math.max(0, 0.03 - (K.clap2 - e))); }
    }
    await Promise.all(exact);
    await Promise.all([...need].map(([id, [t0, t1]]) => st.src[id].prefetch(t0, t1)));
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const st = ST.get(ctx)!;
    const e = f.lt - PRE, s = shotAt(e), u = st.mat.uniforms;
    RAW = false; u.uPass!.value = 0;
    (u.uRes!.value as THREE.Vector2).set(out.width, out.height); u.uTime!.value = e;
    const c2 = ctx.layer2d.ctx; c2.save(); c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, 100000, 100000); c2.restore();
    c2.save(); const lk = ctx.layer2d.w / 1920; c2.scale(lk, lk);
    if (!st.geo) st.geo = UI.imageGeo(st.shot1);
    const G_ = st.geo;
    const is3D = s.mode === '3d' || s.mode === 'bullet' || s.mode === 'cube';
    st.quad.visible = !is3D; st.W.root.visible = s.mode === '3d';
    ctx.scene3D.background = is3D ? COL.sky : null;
    for (const k of ['uTrans', 'uLensK', 'uDesat', 'uRed', 'uHop', 'uLines', 'uContrast']) u[k]!.value = 0;
    st.bricks.visible = false; { const sp = SPS.get(ctx)!; sp.cube.visible = sp.bullet.visible = false; } (u.uEll!.value as THREE.Vector4).set(0, 0, 0, 0);
    if (s.mode === 'bullet') renderBullet(ctx, st, s, e);
    else if (s.mode === 'cube') renderCube(ctx, st, s, e);
    else if (is3D) render3D(ctx, st, s, e);
    else if (s.mode === 'discord' || s.mode === 'expand') {
      const dk = s.mode === 'discord';
      u.uA!.value = st.src.tuff11.frame(L('tuff11', 12.85));
      const T = cardT(G_, dk ? e : K.clap2 - 1e-3);
      let r = holeScreen(G_, T);
      if (!dk) { const k = easeOut((e - K.clap2) / (9 * F)); r = [lerp(r[0], 0, k), lerp(r[1], 0, k), lerp(r[2], 1920, k), lerp(r[3], 1080, k)]; }
      const rcx = (r[0] + r[2]) / 2, rcy = (r[1] + r[3]) / 2, rh = r[3] - r[1];
      u.uB!.value = st.src.heh11.frame(dk ? Math.max(0, 0.03 - (K.clap2 - e)) : s.src(e));
      (u.uRect!.value as THREE.Vector4).set(r[0] / 1920, 1 - r[3] / 1080, r[2] / 1920, 1 - r[1] / 1080);
      (u.uRM!.value as THREE.Vector3).set(rcx / 1920, 1 - rcy / 1080, rh / 1080);
      u.uMode!.value = 1; u.uZoom!.value = 1.04; u.uRot!.value = 0; u.uZB!.value = 0; u.uRGB!.value = 0; u.uBlack!.value = 0;
      (u.uC0!.value as THREE.Vector2).set(0.5, 0.5); (u.uShake!.value as THREE.Vector2).set(0, 0); (u.uDB!.value as THREE.Vector2).set(0, 0);
      u.uBlur!.value = 3.2 * sm(K.clap1, K.clap1 + 0.12, e) + (dk ? 0 : 3.2); u.uDim!.value = dk ? 1 - 0.62 * sm(K.clap1, K.clap1 + 0.1, e) : 0.38;
      u.uFlash!.value = dk ? 0.25 * Math.exp(-(e - K.clap1) / 0.03) : 0.3 * Math.exp(-(e - K.clap2) / 0.03);
      if (!dk && e > K.clap2 + 9 * F) renderFull(st, e, s);
      else UI.drawImageCard(c2, G_, T, st.shot1, { shotAlpha: dk ? 1 - sm(4.95, 5.22, e) : 0, typing: dk && e >= K.hands && e < K.tongue ? sm(K.hands, K.hands + 0.05, e) : 0, time: e, clear: r });
    } else if (s.mode === 'letters') {
      renderFull(st, e, s); u.uDim!.value = 0.42; u.uBlur!.value = 2.4; u.uDesat!.value = 0.5;
      const nx = nextOf(s)!; u.uB!.value = st.src[nx.id].frame(nx.src(nx.t0));
      const ell = drawLetters(c2, s, e);
      if (ell) (u.uEll!.value as THREE.Vector4).set(ell[0] / 1920, 1 - ell[1] / 1080, ell[2] / 1920, ell[3] / 1080);
    } else { renderFull(st, e, s); renderBricks(ctx, st, s, e); }

    if (s.mode !== 'full') RAW = false;
    if (PASS.v === 'gfx') {
      // overlay pass: no footage / 3D, only the speed lines of raw gameplay frames under the 2D layer
      st.W.root.visible = false; st.bricks.visible = false; { const sp = SPS.get(ctx)!; sp.cube.visible = sp.bullet.visible = false; }
      ctx.scene3D.background = null; st.quad.visible = true; u.uPass!.value = 1; if (!RAW) u.uLines!.value = 0;
      ctx.renderer.setClearColor(0x000000, 0);
    }
    // ---------------------------------------------------------------- 2D layer
    for (const ch of CHATS) { const a = ACC_IMG[ch.name]; if (!a || (ch.name === 'LebronRaymoneJames' && ch.msg !== ';c')) continue; UI.drawAcc(c2, st.acc[a.k]!, e, ch.t0, ch.t1, ch.x, ch.y, a.s, a.crops); }
    UI.drawLogLines(c2, e, LOG, K.h7);
    // Gremlin's real "Why there no recoil?" message: a quick pop as the camera pulls out of the clip, top-left, clear of the screens
    UI.drawAcc(c2, st.acc.gremlin!, e, K.bar2 + 0.05, K.bar2 + 0.8, 60, 64, 2.6, [[6, 17, 232, 36]]);
    if (s.mode === 'console' || s.mode === 'console2') {
      const cc = s.mode === 'console' ? consoleCam(e) : console2Cam(e), z = u.uZoom!.value as number;
      UI.drawBoxes(c2, e, s.mode === 'console' ? BOXES : BOXES2, (x, y) => [960 + (x - cc.cx) * z, 540 + (y - cc.cy) * z]);
    }
    UI.drawFeedRows(c2, e, K.h10, G(3.5) - 0.02, [['+3', 'Headshots'], ['+312', 'Studs'], ['+1', 'Kill  ·  Rook']], 1.7);
    if (s.lens && e >= s.lens.t0 && e < s.lens.t1) UI.drawLensFrame(c2, LENS_RECT, easeOut((e - s.lens.t0) / (6 * F)) * (1 - sm(s.lens.t1 - 0.08, s.lens.t1, e)), s.lens.tag);
    UI.drawAcc(c2, st.acc['1b']!, e, DISCORD2.t0, DISCORD2.t1, 47, 400, 2.2, ACC_IMG.X_SayanTheGreat!.crops);
    for (const fd of FEEDS) UI.drawFeedRows(c2, e, fd.t0, fd.t1, fd.rows, fd.s, fd.x, fd.y);
    UI.drawFeedRows(c2, e, REPLAY.t0 + 0.02, REPLAY.t1 - 0.02, [['x0.3', 'Replay']], 1.2, 70, 90);
    if (s.mode === 'bullet') {
      const k = clamp01((e - s.t0) / (s.t1 - s.t0 - 0.02));
      UI.drawFeedRows(c2, e, s.t0, s.t1, [[String(Math.round(106 * Math.pow(easeIn(k), 1.15))), 'Studs']], 1.5, 80, 820);
      c2.save(); c2.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 70; i++) { const a = hash(i * 3.3) * Math.PI * 2, r0 = 260 + hash(i * 7.1) * 500, len = (80 + 300 * hash(i * 1.9)) * (0.3 + k);
        const ph = (e * (2 + hash(i)) * 3 + hash(i * 5)) % 1; const r = r0 + ph * 600; c2.strokeStyle = `rgba(255,240,200,${0.25 * k})`; c2.lineWidth = 2 + 2 * hash(i * 9);
        c2.beginPath(); c2.moveTo(960 + Math.cos(a) * r, 540 + Math.sin(a) * r * 0.6); c2.lineTo(960 + Math.cos(a) * (r + len), 540 + Math.sin(a) * (r + len) * 0.6); c2.stroke(); }
      c2.restore();
      if (e > s.t1 - 0.035) { c2.fillStyle = 'rgba(255,255,255,0.85)'; c2.fillRect(0, 0, 1920, 1080); }
    }
    if (s.fake && e > FK.f1 - 0.05 && e < FK.r1) {
      // the killfeed starts announcing his death... and backspaces
      const full = 'SYSTEM: dontrage KILLED CClipz', typed = e < FK.h1 ? Math.floor(clamp01((e - FK.f1 + 0.05) / 0.4) * 27) : Math.floor(27 * (1 - clamp01((e - FK.h1) / (FK.r1 - FK.h1))));
      const txt = full.slice(0, typed), cur = Math.floor(e * 6) % 2 === 0 ? '|' : '';
      c2.save(); c2.font = `700 50px ${UI.HUD_FONT}`; c2.textBaseline = 'middle'; let x = 90; const y = 780;
      const parts: [string, string][] = [['SYSTEM: ', '#ff3b30'], ['dontrage', '#ff3b30'], [' KILLED ', '#ffffff'], ['CClipz', '#3d7bff']];
      let left = txt.length;
      for (const [t, col] of parts) { if (left <= 0) break; const sub = t.slice(0, left); left -= t.length; c2.lineWidth = 7; c2.strokeStyle = 'rgba(0,0,0,0.9)'; c2.strokeText(sub, x, y); c2.fillStyle = col; c2.fillText(sub, x, y); x += c2.measureText(sub).width; }
      c2.fillStyle = '#ffffff'; c2.fillText(cur, x + 4, y); c2.restore();
    }
    // accusation wall
    if (e >= WALL_T0 && e < G(24) + 0.25) {
      const blow = easeIn((e - G(24)) / 0.22);
      WALL.forEach((w, j) => {
        const t0 = WALL_T0 + j * BEAT / 2; if (e < t0) return;
        c2.save(); const dx = (w.x - 700) * blow * 1.5, dy = (w.y - 540) * blow * 1.5; c2.translate(dx, dy); c2.rotate(w.r * (1 + 6 * blow)); c2.globalAlpha = 1 - blow;
        const a = ACC_IMG[w.name]; if (a) UI.drawAcc(c2, st.acc[a.k]!, e, t0, G(24) + 0.3, w.x, w.y, a.s * 0.62 * (1 + 0.4 * blow), a.crops); c2.restore();
      });
    }
    // climax log rows (each typed on its real event in the clutch shot)
    UI.drawRows(c2, e, CLUTCH_ROWS.map((r) => ({ t: clutchE(r.abs), bad: r.who === 'them',
      parts: r.who === 'you'
        ? [[`[23:19:${r.ts}] `, '#9aa3ad'], ['YOU HIT ', '#ffffff'], ['dontrage ', '#ffffff'], ['(LIMB: Head) ', '#ffd23f'], [`(DISTANCE: ${r.dist}) `, '#ffffff'], [`(NEW HEALTH: ${r.hp})`, r.hl ? '#ff3b30' : '#ffffff']]
        : [[`[23:19:${r.ts}] `, '#9aa3ad'], ['dontrage ', '#ff8a80'], ['HIT YOU ', '#ff3b30'], ['(LIMB: Head) ', '#ffd23f'], [`(YOUR HEALTH: ${r.hp})`, r.hl ? '#ff3b30' : '#ff8a80']],
    })), G(27), 120, 34);
    UI.drawHealthStamp(c2, e, STAMP2.t0, STAMP2.t1);
    // outro
    if (s.cam === 'outro') {
      UI.drawCredit(c2, e, OUTRO.credit);
      u.uBlack!.value = 0;
    }
    c2.restore();
    if (PASS.v === 'plate') { c2.save(); c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, 100000, 100000); c2.restore(); }
    ctx.flush(out, true);
    const black = sm(OUTRO.fade0, K.end - 0.05, e);
    if (PASS.v === 'gfx') return { toneMap: 'legacy', exposure: 1, bloom: 0, halation: 0, grain: 0, vignette: 0, ca: 0, transparent: true };
    if (PASS.v === 'plate') return { toneMap: 'legacy', exposure: 1, bloom: s.cam === 'outro' ? 0.45 : 0.2, bloomThreshold: s.cam === 'outro' ? 0.85 : 0.92, halation: 0, grain: 0, vignette: 0, ca: 0 };
    return { toneMap: 'legacy', exposure: 1.0 - black, bloom: s.cam === 'outro' ? 0.45 : 0.2, bloomThreshold: s.cam === 'outro' ? 0.85 : 0.92, halation: 0.06, grain: 0.015, vignette: 0.1, ca: 0 };
  },
};
export default defineScene(DEF);
