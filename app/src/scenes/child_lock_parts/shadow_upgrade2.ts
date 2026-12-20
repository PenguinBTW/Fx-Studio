// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Shadow play v3: designed puppets (SVG-authored die-cut card, pierced detail, gels), a dressed room
// (moonlit window gel, ticking wall clock, turned-leg table, skull-pierced bottle, panelled door), and
// physical depth play: in fear YOU back away from the cloth and your shadow swells and blurs; you come
// back to the cloth (crisp) to reach the door. THE BODY's hand comes down crisp, then retreats toward the
// lamp, huge and soft, its fingers spread over the padlock. Shadows = lamp-projected, flame-jittered (32 spp).
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { makeRT } from '../../engine/gl';
import { kelvin, tau, seg, easeOut, easeIn, handheld, aim, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre } from '../child_lock_wild/w5_shadowplay';

const DESIGN = 11.0;
export const SCR = { w: 4.0, h: 2.25, cy: 2.0 };
export const LAMP: V3 = [0.15, 2.2, -1.7];
const NS = 32;
export const GY = 1.08; // stage floor on the cloth
export const MM = 0.0021; // svg unit → metres

export const PATHS = {
  head: 'M -7 0 L 7 0 L 8 -10 C 12 -11 15 -14 16 -17 L 18 -18 L 16 -20 L 19 -22 L 18 -25 L 24 -30 L 19 -33 C 20 -38 19 -42 17 -45 C 14 -54 4 -58 -6 -57 L -10 -63 L -11 -56 L -16 -61 L -16 -54 L -22 -56 L -19 -49 C -25 -42 -24 -28 -18 -20 C -14 -16 -9 -14 -7 -10 Z M 8 -40 Q 12 -43 15 -40 Q 12 -38 8 -40 Z M -6 -34 C -1 -36 -1 -27 -6 -27 C -3 -29 -3 -32 -6 -34 Z',
  torso: 'M -22 0 L -27 12 L 29 12 L 24 0 L 26 -60 C 27 -80 22 -92 10 -97 L -8 -97 C -22 -92 -28 -80 -27 -60 Z M 14 -28 A 2.4 2.4 0 1 0 14.1 -28 Z M 14 -44 A 2.4 2.4 0 1 0 14.1 -44 Z M 1 -82 C -6 -88 -10 -78 1 -70 C 12 -78 8 -88 1 -82 Z M -4 -97 L 6 -97 L 1 -89 Z M -24 4 L 26 4 L 26 6 L -24 6 Z',
  upper: 'M -9 0 C -10 -4 10 -4 9 0 L 7 50 L -7 50 Z',
  fore: 'M -7 0 L 7 0 L 6 44 L -6 44 Z M -5 37 L 5 37 L 5 39.5 L -5 39.5 Z',
  hand: 'M -6 0 L 6 0 C 10 6 10 15 4 19 C -2 21 -8 17 -7 10 Z',
  thumb: 'M 4 3 L 11 0 C 13 1 13 4 11 5 L 6 8 Z',
  thigh: 'M -12 0 L 12 0 L 10 52 L -10 52 Z',
  shin: 'M -10 0 L 10 0 L 9 44 L 11 50 L -11 50 L -9 44 Z',
  foot: 'M -9 0 L 18 1 C 26 2 27 9 20 10 L -10 10 Z',
  table: 'M -95 0 L 95 0 L 95 9 L 82 9 L 82 13 L 86 19 L 82 25 L 84 86 L 77 86 L 75 25 L 71 19 L 75 13 L 75 9 L -75 9 L -75 13 L -71 19 L -75 25 L -77 86 L -84 86 L -82 25 L -86 19 L -82 13 L -82 9 L -95 9 Z',
  bottle: 'M -16 0 L 16 0 L 16 -50 C 16 -60 8 -62 6 -64 L 6 -78 L 8 -80 L 8 -86 L -8 -86 L -8 -80 L -6 -78 L -6 -64 C -8 -62 -16 -60 -16 -50 Z M -8 -36 C -8 -47 8 -47 8 -36 C 8 -31 4 -30 4 -27 L -4 -27 C -4 -30 -8 -31 -8 -36 Z M -4 -38 A 2 2.4 0 1 0 -3.9 -38 Z M 4 -38 A 2 2.4 0 1 0 4.1 -38 Z M -12 -20 L 12 -20 L 12 -8 L -12 -8 Z',
  label: 'M -12 -20 L 12 -20 L 12 -8 L -12 -8 Z',
  glass: 'M -9 0 L 9 0 L 11 -28 L -11 -28 Z',
  door: 'M 0 0 L 0 -150 C 0 -195 110 -195 110 -150 L 110 0 Z M 14 -18 L 48 -18 L 48 -70 L 14 -70 Z M 17 -21 L 45 -21 L 45 -67 L 17 -67 Z M 62 -18 L 96 -18 L 96 -70 L 62 -70 Z M 65 -21 L 93 -21 L 93 -67 L 65 -67 Z M 14 -84 L 48 -84 L 48 -140 L 14 -140 Z M 17 -87 L 45 -87 L 45 -137 L 17 -137 Z M 62 -84 L 96 -84 L 96 -140 L 62 -140 Z M 65 -87 L 93 -87 L 93 -137 L 65 -137 Z M 90 -78 A 4 4 0 1 0 90.1 -78 Z',
  lock: 'M -26 0 L 26 0 L 26 -40 L -26 -40 Z M 0 -24 A 5 5 0 1 0 0.1 -24 Z M -2.5 -22 L 2.5 -22 L 2.5 -10 L -2.5 -10 Z',
  shackle: 'M -18 -40 L -18 -56 C -18 -78 18 -78 18 -56 L 18 -40 L 11 -40 L 11 -56 C 11 -69 -11 -69 -11 -56 L -11 -40 Z',
  window: 'M 0 0 L 130 0 L 130 -150 L 0 -150 Z M 10 -10 L 60 -10 L 60 -70 L 10 -70 Z M 70 -10 L 120 -10 L 120 -70 L 70 -70 Z M 10 -80 L 60 -80 L 60 -140 L 10 -140 Z M 70 -80 L 120 -80 L 120 -140 L 70 -140 Z',
  panes: 'M 10 -10 L 120 -10 L 120 -140 L 10 -140 Z',
  moon: 'M 95 -120 C 80 -120 80 -96 95 -96 C 87 -100 87 -116 95 -120 Z',
  clock: 'M 0 -34 A 34 34 0 1 0 0.1 -34 Z M 0 -27 A 27 27 0 1 1 -0.1 -27 Z',
  handHr: 'M -2 0 L 2 0 L 1 -15 L -1 -15 Z',
  handSec: 'M -1 3 L 1 3 L 0.5 -23 L -0.5 -23 Z',
  bigHand: 'M -40 60 C -42 30 -48 10 -62 -10 C -70 -22 -60 -30 -50 -22 L -36 -6 L -38 -60 C -38 -70 -26 -70 -26 -60 L -24 -20 L -20 -80 C -20 -90 -8 -90 -8 -80 L -6 -22 L -2 -76 C -2 -86 10 -86 10 -76 L 10 -20 L 16 -60 C 17 -70 28 -68 27 -58 L 22 -10 C 24 10 26 30 24 60 Z',
  wrist: 'M -38 56 L 24 56 L 22 104 L -36 104 Z',
  packet: 'M -26 0 L 26 0 L 26 -62 L -26 -62 Z M -5 -48 L 5 -48 L 5 -40 L 13 -40 L 13 -30 L 5 -30 L 5 -22 L -5 -22 L -5 -30 L -13 -30 L -13 -40 L -5 -40 Z M -20 -14 L 20 -14 L 20 -8 L -20 -8 Z',
  packet2: 'M -22 0 L 22 0 L 22 -50 L -22 -50 Z M -16 -36 L 16 -36 L 16 -16 L -16 -16 Z',
  blister: 'M -34 0 L 34 0 L 34 -7 L -34 -7 Z M -27 -3.5 A 3 2.4 0 1 0 -26.9 -3.5 Z M -15 -3.5 A 3 2.4 0 1 0 -14.9 -3.5 Z M -3 -3.5 A 3 2.4 0 1 0 -2.9 -3.5 Z M 9 -3.5 A 3 2.4 0 1 0 9.1 -3.5 Z',
  key: 'M -16 -9 C -24 -9 -24 9 -16 9 C -12 9 -10 6 -9 3 L 22 3 L 22 9 L 26 9 L 26 3 L 30 3 L 30 7 L 33 7 L 33 -3 L -9 -3 C -10 -6 -12 -9 -16 -9 Z M -19 -3 A 2.2 2.6 0 1 0 -18.9 -3 Z M -13 -3 A 2.2 2.6 0 1 0 -12.9 -3 Z M -17 4 L -16 4 L -16 6 L -17 6 Z M -14.5 4 L -13.5 4 L -13.5 6 L -14.5 6 Z',
};

const loader = new SVGLoader();
export function svgGeo(d: string): THREE.BufferGeometry {
  const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`);
  const shapes: THREE.Shape[] = [];
  for (const p of data.paths) shapes.push(...SVGLoader.createShapes(p));
  const g = new THREE.ShapeGeometry(shapes, 16);
  g.scale(MM, -MM, 1);
  return g;
}
export const mul = (c: THREE.ColorRepresentation) => new THREE.MeshBasicMaterial({ color: c, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
export const CARD = mul(new THREE.Color(0.03, 0.022, 0.018));
export function piece(d: string, m: THREE.Material = CARD, z = 0) { const me = new THREE.Mesh(svgGeo(d), m); me.position.z = z; return me; }
export function joint(parent: THREE.Object3D, x: number, y: number, z = 0) { const g = new THREE.Group(); g.position.set(x * MM, -y * MM, z); parent.add(g); return g; }

export interface Fig { root: THREE.Group; torso: THREE.Group; head: THREE.Group; arm: THREE.Group[]; armB: THREE.Group[]; legs: THREE.Group[][]; hand: THREE.Group; glass: THREE.Group }
export function figure(): Fig {
  const root = new THREE.Group();
  const torso = joint(root, 0, 0); torso.add(piece(PATHS.torso));
  torso.add(piece('M 1 -82 C -6 -88 -10 -78 1 -70 C 12 -78 8 -88 1 -82 Z', mul(new THREE.Color(1.0, 0.22, 0.1)), 0.0005));
  const head = joint(torso, 1, -97); head.add(piece(PATHS.head)); head.scale.setScalar(1.22);
  const mkArm = (z: number) => {
    const up = joint(torso, 2, -88, z); up.add(piece(PATHS.upper));
    const lo = joint(up, 0, 50); lo.add(piece(PATHS.fore));
    const hd = joint(lo, 0, 44); hd.add(piece(PATHS.hand)); hd.add(piece(PATHS.thumb));
    return [up, lo, hd];
  };
  const armB = mkArm(-0.003);
  const arm = mkArm(0.003);
  const legs: THREE.Group[][] = [];
  for (const z of [-0.002, 0.002]) {
    const th = joint(root, 0, 4, z); th.add(piece(PATHS.thigh));
    const sh = joint(th, 0, 52); sh.add(piece(PATHS.shin));
    const ft = joint(sh, 0, 50); ft.add(piece(PATHS.foot));
    legs.push([th, sh]);
  }
  const glass = joint(arm[2]!, 6, 12, 0.001);
  glass.add(piece(PATHS.glass, mul(new THREE.Color(0.82, 0.9, 0.96))));
  glass.add(piece('M -9 0 L 9 0 L 10 -12 L -10 -12 Z', mul(new THREE.Color(0.62, 0.74, 0.8)), 0.0003));
  return { root, torso, head, arm, armB, legs, hand: arm[2]!, glass };
}

export const SCREEN_FRAG = /* glsl */ `
uniform sampler2D uShadow; uniform vec3 uLamp; uniform float uInt; uniform vec2 uLampUV; uniform float uT; uniform float uGlow; uniform vec2 uGlowC; uniform float uLook;
varying vec2 vUv;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 tr = texture2D(uShadow, vec2(1.0 - vUv.x, vUv.y)).rgb;
  vec2 d = (vUv - uLampUV) * vec2(16.0 / 9.0, 1.0);
  float fall = 1.0 / (1.0 + 2.2 * dot(d, d));
  float weave = 0.92 + 0.045 * sin(vUv.x * 2600.0) * sin(vUv.y * 1460.0) + 0.04 * (h(floor(vUv * vec2(900.0, 500.0))) - 0.5);
  float slub = 0.97 + 0.03 * sin(vUv.y * 90.0 + sin(vUv.x * 40.0) * 2.0);
  // a breath of heat shimmer from the flame, strongest above the lamp
  float shimmer = 1.0 + 0.015 * sin(vUv.y * 60.0 - uT * 7.0 + sin(vUv.x * 30.0)) * exp(-pow((vUv.x - uLampUV.x) * 4.0, 2.0));
  vec3 lamp = mix(uLamp, uLamp * vec3(1.06, 0.98, 0.86), smoothstep(0.0, 0.8, length(d)));
  // a second, warmer lamp behind the doorway (theatre cue): rises as the door opens
  vec2 gd = (vUv - uGlowC) * vec2(16.0 / 9.0 / 0.1, 1.0 / 0.22);
  float glow = uGlow * exp(-dot(gd, gd) * 1.4);
  vec3 col = (lamp * uInt * fall + vec3(1.0, 0.72, 0.42) * 3.2 * glow) * tr * weave * slub * shimmer;
  // alternate looks (uLook): 1 riso print, 2 cyanotype, 3 neon outline; 0 = lamp-lit cloth
  if (uLook > 0.5) {
    float sh = 1.0 - dot(tr, vec3(0.333));
    vec2 px = vec2(1.0 / 1920.0, 1.0 / 1080.0);
    vec2 suv = vec2(1.0 - vUv.x, vUv.y);
    float g = h(floor(vUv * vec2(1400.0, 790.0)));
    if (uLook < 1.5) {
      vec2 p = gl_FragCoord.xy;
      vec2 q = mat2(0.966, -0.259, 0.259, 0.966) * p / 9.0; vec2 fq = fract(q) - 0.5;
      float dotA = 1.0 - smoothstep(0.62 * sqrt(sh) - 0.08, 0.62 * sqrt(sh) + 0.08, length(fq));
      float shB = 1.0 - dot(texture2D(uShadow, suv + px * vec2(3.0, -2.0)).rgb, vec3(0.333));
      vec2 q2 = mat2(0.259, -0.966, 0.966, 0.259) * p / 9.0; vec2 fq2 = fract(q2) - 0.5;
      float dotB = 1.0 - smoothstep(0.5 * sqrt(shB) - 0.08, 0.5 * sqrt(shB) + 0.08, length(fq2));
      vec3 paper = vec3(0.86, 0.82, 0.74) * (0.97 + 0.03 * g);
      col = paper * mix(vec3(1.0), vec3(0.95, 0.16, 0.42), max(dotA, smoothstep(0.85, 0.97, sh)) * 0.95) * mix(vec3(1.0), vec3(0.0, 0.32, 0.62), dotB * 0.55);
      vec3 gel = tr / max(1e-3, max(tr.r, max(tr.g, tr.b)));
      col *= mix(vec3(1.0), gel, 0.6 * (1.0 - sh));
    } else if (uLook < 2.5) {
      vec3 blue = vec3(0.02, 0.12, 0.32) * (0.9 + 0.1 * g);
      col = mix(blue, vec3(0.85, 0.9, 0.95), smoothstep(0.15, 0.9, sh));
      col += vec3(0.04, 0.08, 0.12) * (1.0 - smoothstep(0.0, 0.02, abs(fract(vUv.x * 32.0) - 0.5) - 0.48)) * 0.5;
      col += vec3(0.04, 0.08, 0.12) * (1.0 - smoothstep(0.0, 0.02, abs(fract(vUv.y * 18.0) - 0.5) - 0.48)) * 0.5;
    } else {
      float e = 0.0;
      for (int k = 0; k < 4; k++) {
        vec2 o = k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(0.0, 1.0) : k == 2 ? vec2(0.7, 0.7) : vec2(0.7, -0.7);
        e += abs(dot(texture2D(uShadow, suv + o * px * 2.0).rgb - texture2D(uShadow, suv - o * px * 2.0).rgb, vec3(0.333)));
      }
      e = smoothstep(0.08, 0.5, e);
      vec3 gel = tr / max(1e-3, max(tr.r, max(tr.g, tr.b)));
      vec3 ink = mix(vec3(0.3, 0.95, 1.0), gel * vec3(1.0, 0.8, 0.9), step(0.3, length(gel - vec3(1.0))));
      col = vec3(0.012, 0.014, 0.02) + ink * e * 2.6 + vec3(0.05, 0.12, 0.16) * sh * 0.25;
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;
export const SCREEN_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

interface S { pscene: THREE.Scene; cam: THREE.Camera; sample: THREE.WebGLRenderTarget; accum: THREE.WebGLRenderTarget; su: Record<string, THREE.IUniform>; F: Fig; bottle: THREE.Group; lock: THREE.Group; door: THREE.Group; big: THREE.Group; rods: THREE.Mesh[]; fallen: THREE.Group; clockH: THREE.Mesh; clockS: THREE.Mesh; light: THREE.SpotLight }
const ST = new WeakMap<SceneContext, S>();
const F_KEY = new WeakMap<SceneContext, { key: THREE.Group; shk: THREE.Mesh }>();

export default defineScene({
  id: 'shadow_upgrade2',
  setup(ctx: SceneContext) {
    const th = buildTheatre(ctx);
    const ps = new THREE.Scene();
    const at = (o: THREE.Object3D, x: number, y: number, z: number, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); ps.add(o); return o; };
    // room dressing, pressed against the cloth (crisp)
    const win = new THREE.Group(); win.add(piece(PATHS.window)); win.add(piece(PATHS.panes, mul(new THREE.Color(0.55, 0.7, 1.0)), -0.0005)); win.add(piece(PATHS.moon, CARD, 0.0003));
    at(win, -1.45, GY + 1.05, -0.03, 1.5);
    const clock = new THREE.Group(); clock.add(piece(PATHS.clock));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const dot = piece(`M ${Math.sin(a) * 21} ${-Math.cos(a) * 21} A 1.8 1.8 0 1 0 ${Math.sin(a) * 21 + 0.1} ${-Math.cos(a) * 21} Z`); clock.add(dot); }
    const clockH = piece(PATHS.handHr); clockH.rotation.z = -1.1; clock.add(clockH);
    const clockS = piece(PATHS.handSec); clock.add(clockS);
    at(clock, 0.02, GY + 1.32, -0.03, 1.6);
    const table = piece(PATHS.table); at(table, -0.7, GY + 86 * MM * 1.8, -0.07, 1.8);
    const bottle = new THREE.Group();
    if (ctx.sceneCtx.params.packets) {
      // two medicine packets (cold remedy with a blue gel window, paracetamol with a pierced cross) and a blister strip
      const p1 = piece(PATHS.packet); p1.position.x = -14 * MM; bottle.add(p1);
      const p2 = new THREE.Group(); p2.add(piece(PATHS.packet2)); p2.add(piece('M -16 -36 L 16 -36 L 16 -16 L -16 -16 Z', mul(new THREE.Color(0.45, 0.7, 1.0)), -0.0005)); p2.position.x = 34 * MM; p2.rotation.z = -0.12; bottle.add(p2);
      const bl = piece(PATHS.blister); bl.position.set(-62 * MM, 0, 0.0005); bottle.add(bl);
    } else { bottle.add(piece(PATHS.bottle)); bottle.add(piece(PATHS.label, mul(new THREE.Color(0.3, 0.95, 0.35)), -0.0005)); }
    at(bottle, -2.5, GY + 86 * MM * 1.8, -0.08, 2.0);
    const door = new THREE.Group(); const dp = piece(PATHS.door); dp.position.x = -110 * MM; door.add(dp); at(door, 1.0 + 110 * MM * 1.9, GY, -0.06, 1.9);
    const lock = new THREE.Group(); lock.add(piece(PATHS.lock)); const shk = piece(PATHS.shackle); lock.add(shk); at(lock, 1.04, GY + 0.36, -0.055, 2.0);
    const key = new THREE.Group(); key.add(piece(PATHS.key)); key.visible = false; F_KEY.set(ctx, { key, shk });
    const floor = piece('M -1000 0 L 1000 0 L 1000 200 L -1000 200 Z'); at(floor, 0, GY, -0.04, 1);
    // YOU
    const F = figure(); at(F.root, -0.3, GY + 116 * MM * 2.5, -0.1, 2.5);
    const kk = F_KEY.get(ctx)!; kk.key.position.set(10 * MM, -14 * MM, 0.002); F.hand.add(kk.key);
    // the fallen glass
    const fallen = new THREE.Group(); fallen.add(piece(PATHS.glass, mul(new THREE.Color(0.82, 0.9, 0.96)))); fallen.visible = false; at(fallen, 0, GY, -0.1, 2.5);
    // THE BODY's hand
    const big = new THREE.Group(); big.add(piece(PATHS.bigHand)); big.add(piece(PATHS.wrist)); big.visible = false; at(big, 1, 3, -0.3, 1);
    const rods: THREE.Mesh[] = [];
    for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 6), CARD); ps.add(r); rods.push(r); }
    const sample = makeRT(1920, 1080, { depthTexture: false });
    const accum = makeRT(1920, 1080, { depthTexture: false });
    const screen = ctx.scene3D.getObjectByName('shadow_screen') as THREE.Mesh;
    const su = { uShadow: { value: accum.texture }, uLamp: { value: kelvin(2250) }, uInt: { value: 2.3 }, uLampUV: { value: new THREE.Vector2(0.5 - LAMP[0] / SCR.w, (LAMP[1] - (SCR.cy - SCR.h / 2)) / SCR.h) }, uT: { value: 0 }, uGlow: { value: 0 }, uGlowC: { value: new THREE.Vector2(0.81, 0.3) }, uLook: { value: lookId(ctx) } };
    flatten(ctx, screen);
    screen.material = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERT, fragmentShader: SCREEN_FRAG, uniforms: su });
    ST.set(ctx, { pscene: ps, cam: new THREE.Camera(), sample, accum, su, F, bottle, lock, door, big, rods, fallen, clockH, clockS, light: th.screenLight });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const warp = ctx.sceneCtx.params.warp as [number, number][] | undefined;
    const t = warp ? warpT(f.lt + ((ctx.sceneCtx.params.warpOffset as number) ?? 0), warp) : tau(f, DESIGN);
    const st = ST.get(ctx)!;
    const r = ctx.renderer;
    const F = st.F;
    // ---- story beats
    const lift = seg(t, 0.5, 1.6) * (1 - seg(t, 2.1, 2.4));
    const bottleIn = easeOut(t, 2.0, 2.6, 3);
    const look = seg(t, 2.5, 2.9) * (1 - seg(t, 4.6, 5.0));
    const fear = easeOut(t, 3.0, 3.6, 2.5) * (1 - easeIn(t, 4.3, 5.0, 2));
    const walk = seg(t, 4.8, 6.6);
    const KN = [6.9, 7.35, 7.8];
    const knock = KN.reduce((a, k) => a + Math.exp(-Math.pow((t - k) * 10, 2)), 0);
    const atDoor = seg(t, 6.5, 6.8) * (1 - seg(t, 8.2, 8.6));
    const lookUp = seg(t, 8.4, 9.0);
    const replay = ctx.sceneCtx.params.mode === 'replay';
    if (replay) return renderReplay(ctx, f, out, t, st);
    const step = walk > 0 && walk < 1 ? walk * 18 : 0;
    const bob = walk > 0 && walk < 1 ? Math.abs(Math.sin(step)) * 0.02 : 0;
    // depth play: fear pulls you off the cloth towards the lamp (shadow swells, softens)
    const z = -0.1 - 0.42 * fear;
    F.root.position.set(-0.3 - 0.12 * fear + 0.95 * walk, GY + 116 * MM * 2.5 + bob + Math.sin(t * 1.6) * 0.003, z);
    // puppeteer's flip: the card turns to face the bottle, then back towards the door
    const facing = t > 2.75 && t < 4.75 ? -1 : 1;
    F.root.scale.set(2.5 * facing, 2.5, 2.5);
    F.torso.rotation.z = 0.22 * fear + 0.05 * Math.sin(t * 13) * fear + 0.12 * knock - 0.06 * (walk > 0 && walk < 1 ? 1 : 0);
    F.head.rotation.z = 0.32 * lift - 0.2 * look * (1 - fear) + 0.18 * fear + 0.45 * lookUp;
    const swing = walk > 0 && walk < 1 ? Math.sin(step) : 0;
    F.arm[0]!.rotation.z = 1.85 * lift + (1.4 + 0.3 * knock) * atDoor + 0.3 * swing + 2.3 * fear * 0;
    F.arm[1]!.rotation.z = 1.4 * lift + 0.45 * atDoor + 0.2 * fear;
    F.armB[0]!.rotation.z = 2.5 * fear - 0.3 * swing;
    F.armB[1]!.rotation.z = 1.9 * fear;
    F.arm[0]!.rotation.z += 2.2 * fear * (1 - lift);
    F.arm[1]!.rotation.z += 1.6 * fear * (1 - lift);
    F.legs.forEach(([th, sh], i) => { const ph = walk > 0 && walk < 1 ? Math.sin(step + i * Math.PI) : 0; th!.rotation.z = 0.45 * ph + 0.1 * fear * (i ? 1 : -1); sh!.rotation.z = -0.55 * Math.max(0, -ph); });
    F.glass.visible = t < 3.05;
    F.glass.rotation.z = -1.25 * lift;
    st.fallen.visible = t >= 3.05 && t < 5.0;
    if (st.fallen.visible) { const d = t - 3.05; st.fallen.position.set(-0.22 + 0.3 * d, Math.max(GY + 0.005, GY + 0.85 - 4.9 * d * d), -0.12); st.fallen.rotation.z = Math.min(1.57, d * 8); }
    st.bottle.position.x = -2.5 + 1.75 * bottleIn;
    st.bottle.position.y = GY + 86 * MM * 1.8 + 0.01 * Math.max(0, Math.sin(t * 22)) * seg(t, 2.55, 2.75);
    const jolt = KN.reduce((a, k) => a + (t > k ? Math.exp(-(t - k) * 12) : 0), 0);
    st.door.position.x = 1.0 + 110 * MM * 1.9 + 0.006 * jolt;
    st.lock.rotation.z = Math.sin(t * 17) * jolt * 0.22;
    // the clock ticks in real seconds (stays regular when the beats are time-warped to a voiceover)
    const clockT = warp ? f.lt + ((ctx.sceneCtx.params.clockOffset as number) ?? 0) : t;
    st.clockS.rotation.z = -Math.floor(clockT) * (Math.PI / 30);
    st.clockH.rotation.z = -1.1 - clockT * 0.002;
    // THE BODY: hand comes down crisp at the cloth, then retreats to the lamp, fingers spread over the lock
    const down = easeOut(t, 8.0, 8.9, 2.4), back = easeOut(t, 8.8, 10.8, 2.2);
    st.big.visible = t > 7.9;
    const hz = -0.2 - 0.45 * back;
    // keep the shadow centred on the lock: P = L + (S - L) * (P.z - L.z) / (0 - L.z)
    const S: V3 = [1.2, GY + 0.45 + 0.7 * (1 - down), 0];
    const kz = (hz - LAMP[2]) / (0 - LAMP[2]);
    st.big.position.set(LAMP[0] + (S[0] + 0.12 - LAMP[0]) * kz, LAMP[1] + (S[1] + 0.3 - LAMP[1]) * kz, hz);
    st.big.rotation.z = Math.PI + 0.55 - 0.2 * back;
    st.big.scale.setScalar(1.9);
    return finish(ctx, f, out, t, st, 7.6);
  },
});

function finish(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget, t: number, st: S, leanAt: number) {
  const r = ctx.renderer;
  const F = st.F;
    // rods
  st.pscene.updateMatrixWorld(true);
  const A = [new THREE.Vector3(), new THREE.Vector3()];
  F.head.getWorldPosition(A[0]!); F.hand.getWorldPosition(A[1]!);
  st.rods.forEach((rod, i) => {
    const a = A[i]!, b = new THREE.Vector3(a.x + (i ? 0.2 : -0.06), GY - 0.7, a.z - 0.01);
    rod.position.copy(a).add(b).multiplyScalar(0.5); rod.scale.set(1, a.distanceTo(b), 1);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
  });
  // ---- lamp flicker + projected, flame-jittered shadows
  const flick = 0.92 + 0.045 * Math.sin(t * 9.3) + 0.03 * Math.sin(t * 23.1) + 0.02 * Math.sin(t * 41.0) - 0.05 * Math.max(0, Math.sin(t * 3.7)) * Math.max(0, Math.sin(t * 11));
  const dim = ctx.sceneCtx.params.dim as [number, number] | undefined;
  const dimK = dim ? 1 - easeIn(f.lt, dim[0], dim[1], 1.6) : 1;
  st.su.uInt!.value = 2.35 * flick * dimK;
  st.su.uT!.value = t;
  st.light.intensity = 18 * flick * dimK;
  r.setRenderTarget(st.accum); r.setClearColor(0x000000, 1); r.clear(true, false, false);
  const cam = st.cam;
  for (let s = 0; s < NS; s++) {
    const a = s * 2.39996 + t * 0.9, rr = 0.045 * Math.sqrt((s + 0.5) / NS);
    const L = new THREE.Vector3(LAMP[0] + Math.cos(a) * rr + Math.sin(t * 3.1) * 0.004, LAMP[1] + Math.sin(a) * rr * 1.7 + Math.sin(t * 5.3) * 0.006, LAMP[2]);
    cam.position.copy(L);
    cam.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    cam.updateMatrixWorld(true);
    const d = -L.z, n = 0.05;
    const x0 = -SCR.w / 2, x1 = SCR.w / 2, y0 = SCR.cy - SCR.h / 2, y1 = SCR.cy + SCR.h / 2;
    cam.projectionMatrix.makePerspective((L.x - x1) * n / d, (L.x - x0) * n / d, (y1 - L.y) * n / d, (y0 - L.y) * n / d, n, 10);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    r.setRenderTarget(st.sample); r.setClearColor(0xffffff, 1); r.clear(true, false, false);
    r.render(st.pscene, cam);
    ctx.sceneCtx.comp.draw(r, st.sample.texture, st.accum, { mode: 'add', opacity: 1 / NS });
  }
  r.setClearColor(0x000000, 0);
  r.resetState();
  // ---- audience camera: slow push; leans in for the hand
  const k = seg(t, 0, DESIGN);
  const lean = easeOut(t, leanAt, leanAt + 2.9, 2);
  const hh = handheld(t, 0.008, 0.3);
  const p: V3 = [0.05 + 0.35 * lean + hh[0], 1.72 + 0.04 * lean + hh[1], 4.5 - 0.6 * easeOut(t, 0, 7, 1.6) - 0.6 * lean + hh[2]];
  const camOv = ctx.sceneCtx.params.cam as { p: V3; t: V3; lens: number; dp?: V3 } | undefined;
  if (camOv) { const u = Math.min(1, f.lt / Math.max(0.5, f.end - f.start)); const dp = camOv.dp ?? [0, 0, 0]; aim(ctx, f, [camOv.p[0] + dp[0] * u + hh[0], camOv.p[1] + dp[1] * u + hh[1], camOv.p[2] + dp[2] * u + hh[2]], camOv.t, camOv.lens); }
  else aim(ctx, f, p, [-0.05 + 0.5 * lean, 1.78 + 0.06 * lean, 0], 31 + 4 * k);
  ctx.flush(out, true);
  return beatPost(ctx, f, { bloom: 0.4, bloomThreshold: 0.85, halation: 0.45, grain: 0.05, vignette: 0.45, ca: 0.3, toneMap: 'agx', exposure: 1.0, depthFocusDist: Math.abs(p[2]), depthAperture: 16, depthDof: { enabled: true, near: 0.05, far: 60, maxRadius: 18, blades: 7 } });
}

/** The "what if" replay: same room, same mistake, but you hold the one key the lock accepts. */
function renderReplay(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget, t: number, st: S) {
  const F = st.F;
  const kk = F_KEY.get(ctx)!;
  const lift = seg(t, 0.5, 1.6) * (1 - seg(t, 2.1, 2.4));
  const bottleIn = easeOut(t, 2.0, 2.6, 3);
  const walk = seg(t, 3.4, 5.0);
  const reach = seg(t, 5.0, 5.5) * (1 - seg(t, 7.0, 7.5));
  const turn = seg(t, 5.7, 6.0);
  const pop = easeOut(t, 6.0, 6.15, 3);
  const drop = easeIn(t, 6.3, 6.6, 2);
  const open = easeOut(t, 6.7, 8.0, 2.2);
  const relief = seg(t, 8.0, 8.6);
  const step = walk > 0 && walk < 1 ? walk * 16 : 0;
  const bob = walk > 0 && walk < 1 ? Math.abs(Math.sin(step)) * 0.02 : 0;
  F.root.position.set(-0.3 + 0.95 * walk, GY + 116 * MM * 2.5 + bob + Math.sin(t * 1.6) * 0.003, -0.1);
  const facing = t > 2.75 && t < 3.3 ? -1 : 1;
  F.root.scale.set(2.5 * facing, 2.5, 2.5);
  const swing = walk > 0 && walk < 1 ? Math.sin(step) : 0;
  F.torso.rotation.z = -0.05 * (walk > 0 && walk < 1 ? 1 : 0) - 0.06 * relief;
  F.head.rotation.z = 0.32 * lift - 0.15 * seg(t, 2.6, 2.9) * (1 - seg(t, 3.2, 3.4)) + 0.25 * relief * (1 - seg(t, 9.6, 10.4));
  F.arm[0]!.rotation.z = 1.85 * lift + 1.3 * reach + 0.3 * swing;
  F.arm[1]!.rotation.z = 1.4 * lift + 0.2 * reach;
  F.armB[0]!.rotation.z = -0.3 * swing;
  F.armB[1]!.rotation.z = 0.2;
  F.legs.forEach(([th, sh], i) => { const ph = walk > 0 && walk < 1 ? Math.sin(step + i * Math.PI) : 0; th!.rotation.z = 0.45 * ph; sh!.rotation.z = -0.55 * Math.max(0, -ph); });
  F.glass.visible = t < 2.4;
  F.glass.rotation.z = -1.25 * lift;
  st.fallen.visible = t >= 2.4 && t < 2.6 ? false : false;
  kk.key.visible = t > 3.25 && t < 7.2;
  kk.key.rotation.z = -0.3 + 0.3 * reach + (Math.PI / 2) * turn;
  st.bottle.position.x = -2.5 + 1.75 * bottleIn;
  st.bottle.position.y = GY + 86 * MM * 1.8 + 0.01 * Math.max(0, Math.sin(t * 22)) * seg(t, 2.55, 2.75);
  kk.shk.position.y = 14 * MM * pop;
  st.lock.position.set(1.04 + 0.05 * drop, GY + 0.36 - 0.33 * drop, -0.055);
  st.lock.rotation.z = 1.3 * drop;
  st.door.position.x = 1.0 + 110 * MM * 1.9;
  st.door.rotation.y = -1.25 * open;
  st.su.uGlow!.value = 0.6 * easeOut(t, 6.9, 8.4, 2);
  st.clockS.rotation.z = -Math.floor(t) * (Math.PI / 30);
  // THE BODY: calm, close to the cloth (human-sized, crisp); two pats on the back
  const come = easeOut(t, 8.3, 9.2, 2.2), leave = easeIn(t, 10.2, 11.0, 2);
  const pat = Math.max(0, Math.sin((t - 9.3) * Math.PI * 2.4)) * seg(t, 9.3, 9.4) * (1 - seg(t, 10.0, 10.1));
  st.big.visible = t > 8.2;
  const hz = -0.18;
  const S: V3 = [0.42 - 0.45 * (1 - come) - 0.5 * leave + 0.02 * pat, GY + 1.07 + 0.85 * (1 - come) + 0.7 * leave - 0.035 * pat, 0];
  const kz = (hz - LAMP[2]) / (0 - LAMP[2]);
  st.big.position.set(LAMP[0] + (S[0] - LAMP[0]) * kz, LAMP[1] + (S[1] - LAMP[1]) * kz, hz);
  st.big.rotation.z = Math.PI + 0.75;
  st.big.scale.setScalar(0.95);
  return finish(ctx, f, out, t, st, 6.2);
}

/** Piecewise-linear remap of local (voiceover) time to the scene's design time: [[lt, designT], ...]. */
export function warpT(lt: number, pts: [number, number][]): number {
  if (lt <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [a, va] = pts[i - 1]!, [b, vb] = pts[i]!;
    if (lt <= b) { const u = (lt - a) / Math.max(1e-6, b - a); const e = u * u * (3 - 2 * u); return va + (vb - va) * (0.35 * u + 0.65 * e); }
  }
  return pts[pts.length - 1]![1];
}

/** Look id for the cloth shader from params.look ('theatre' | 'riso' | 'cyan' | 'neon'). */
export function lookId(ctx: SceneContext): number {
  return ({ riso: 1, cyan: 2, neon: 3 } as Record<string, number>)[String(ctx.sceneCtx.params.look ?? '')] ?? 0;
}
/** For the flat looks: hide the proscenium/curtains/audience so the styled cloth is the whole world. */
export function flatten(ctx: SceneContext, screen: THREE.Object3D) {
  const id = lookId(ctx);
  if (!id) return;
  const keep = new Set<THREE.Object3D>([screen]);
  ctx.scene3D.children.slice().forEach((o) => { if (!keep.has(o) && (o as THREE.Mesh).isMesh) o.visible = false; });
  const c = (id === 1 ? [0.86, 0.82, 0.74] : id === 2 ? [0.02, 0.12, 0.32] : [0.012, 0.014, 0.02]) as [number, number, number];
  ctx.scene3D.background = new THREE.Color(...c);
  // paper beyond the cloth edges, in the look's base colour (the image itself stays 1:1 on the cloth)
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) }));
  bg.position.set(0, 2.0, -0.01); ctx.scene3D.add(bg);
}
