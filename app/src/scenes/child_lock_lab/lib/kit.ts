// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// child_lock_lab shared kit: motivated env maps, Archivo 3D type, canvas textures,
// procedural surface shading (world-space noise), camera helpers. Everything is f(t).
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import * as opentype from 'opentype.js';
import { blackbodyToLinearSRGB } from '../../../engine/spectrum';
import { textPathCommands, layout } from '../../../engine/type';
import { noise1, clamp } from '../../../engine/util';
import type { Frame } from '../../../engine/scene';
import type { SceneContext } from '../../../engine/dsl';

export type V3 = [number, number, number];

/** Blackbody colour normalised to peak 1 (multiply by intensity yourself). */
export function kelvin(K: number): THREE.Color {
  const [r, g, b] = blackbodyToLinearSRGB(K, 'peak');
  return new THREE.Color(r, g, b);
}

/** Accordion time: choreography authored for `design` seconds, stretched to the entry window. */
export function tau(f: Frame, design: number): number {
  const span = Math.max(1e-3, f.end - f.start);
  return f.lt * (design / span);
}

/** Smooth 0..1 between a and b with a cubic in/out. */
export function seg(t: number, a: number, b: number): number {
  const x = clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
export const easeOut = (t: number, a: number, b: number, p = 3) => 1 - Math.pow(1 - clamp((t - a) / Math.max(1e-6, b - a), 0, 1), p);
export const easeIn = (t: number, a: number, b: number, p = 3) => Math.pow(clamp((t - a) / Math.max(1e-6, b - a), 0, 1), p);

/** Damped spring response to a step at t0 (0 before, settles to 1). */
export function spring(t: number, t0: number, freq = 9, zeta = 0.35): number {
  if (t <= t0) return 0;
  const x = t - t0;
  const w = freq * Math.PI * 2;
  const wd = w * Math.sqrt(Math.max(1e-4, 1 - zeta * zeta));
  return 1 - Math.exp(-zeta * w * x) * (Math.cos(wd * x) + (zeta * w / wd) * Math.sin(wd * x));
}

/** Exponential-decay impulse (0 before t0). */
export const impulse = (t: number, t0: number, decay = 10) => (t < t0 ? 0 : Math.exp(-(t - t0) * decay));

/** Deterministic handheld drift: three smooth noise channels (metres). */
export function handheld(t: number, amp: number, speed = 0.6, seed = 0): V3 {
  return [noise1(t * speed, 11 + seed) * amp, noise1(t * speed * 1.13, 23 + seed) * amp * 0.7, noise1(t * speed * 0.91, 37 + seed) * amp * 0.5];
}

/** Frame tremor keyed to the frame index (constant across a shutter window). */
export function tremor(t: number, amp: number, seed = 0): V3 {
  const k = Math.round(t * 60);
  const h = (n: number) => {
    const s = Math.sin(k * 12.9898 + n * 78.233 + seed * 3.1) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  return [h(1) * amp, h(2) * amp, h(3) * amp];
}

/** Put the camera somewhere with a lens. */
export function aim(ctx: SceneContext, f: Frame, pos: V3, target: V3, lensMm: number, roll = 0) {
  ctx.rig.position = pos;
  ctx.rig.target = target;
  ctx.rig.roll = roll;
  ctx.rig.setLensMm(lensMm);
  ctx.updateCamera(f.t, f.p);
}

export function lerp3(a: V3, b: V3, k: number): V3 {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/** Catmull-Rom through keyed points; k in 0..1 over the whole list (uniform). */
export function path3(pts: V3[], k: number): V3 {
  const n = pts.length - 1;
  const x = clamp(k, 0, 1) * n;
  const i = Math.min(n - 1, Math.floor(x));
  const u = x - i;
  const p0 = pts[Math.max(0, i - 1)]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[Math.min(n, i + 2)]!;
  const c = (a: number, b: number, cc: number, d: number) =>
    0.5 * (2 * b + (-a + cc) * u + (2 * a - 5 * b + 4 * cc - d) * u * u + (-a + 3 * b - 3 * cc + d) * u * u * u);
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1]), c(p0[2], p1[2], p2[2], p3[2])];
}

export function enableShadows(renderer: THREE.WebGLRenderer) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
}

// ------------------------------------------------------------------ environment maps

export interface EnvPanel {
  pos: V3;
  size: [number, number];
  color: THREE.Color;
  intensity: number;
  lookAt?: V3;
}

/**
 * Motivated reflections: a PMREM env built from emissive panels standing where the scene's real
 * light sources are (fridge door, softboxes, windows), over a dim background colour.
 */
export function panelEnv(renderer: THREE.WebGLRenderer, panels: EnvPanel[], bg: THREE.Color, floor?: THREE.Color): THREE.Texture {
  const s = new THREE.Scene();
  s.background = bg;
  const geo = new THREE.PlaneGeometry(1, 1);
  for (const p of panels) {
    const m = new THREE.MeshBasicMaterial({ color: p.color.clone().multiplyScalar(p.intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(...p.pos);
    mesh.scale.set(p.size[0], p.size[1], 1);
    mesh.lookAt(...(p.lookAt ?? [0, 0, 0]));
    s.add(mesh);
  }
  if (floor) {
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: floor }));
    fm.rotation.x = -Math.PI / 2;
    fm.position.y = -1.5;
    s.add(fm);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.02);
  pm.dispose();
  s.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) (m.material as THREE.Material).dispose();
  });
  geo.dispose();
  renderer.setRenderTarget(null);
  renderer.resetState();
  return rt.texture;
}

// ------------------------------------------------------------------ canvas textures

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  draw(c, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/** Seeded value-noise fbm in 0..1 (CPU, for texture baking). */
export function makeNoise(seed = 1) {
  const perm = new Uint8Array(512);
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [p[i], p[j]] = [p[j]!, p[i]!];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]!;
  const val = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const h = (a: number, b: number) => perm[(perm[a & 255]! + (b & 255)) & 511]! / 255;
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x: number, y: number, oct = 4) => {
    let a = 0.5, f = 1, sum = 0, n = 0;
    for (let i = 0; i < oct; i++) {
      sum += a * val(x * f, y * f);
      n += a;
      a *= 0.5;
      f *= 2.03;
    }
    return sum / n;
  };
  return { val, fbm, rnd };
}

/** Grayscale data texture from a per-pixel function (0..1), tileable-ish via wrap. */
export function dataTex(w: number, h: number, fn: (x: number, y: number) => number | [number, number, number], srgb = false): THREE.CanvasTexture {
  return canvasTex(w, h, (c) => {
    const img = c.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v = fn(x / w, y / h);
        const i = (y * w + x) * 4;
        if (typeof v === 'number') {
          const b = Math.max(0, Math.min(255, v * 255));
          img.data[i] = img.data[i + 1] = img.data[i + 2] = b;
        } else {
          img.data[i] = Math.max(0, Math.min(255, v[0] * 255));
          img.data[i + 1] = Math.max(0, Math.min(255, v[1] * 255));
          img.data[i + 2] = Math.max(0, Math.min(255, v[2] * 255));
        }
        img.data[i + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  }, srgb);
}

// ------------------------------------------------------------------ Archivo 3D type

/** Real font outlines (Archivo/Plex/Cormorant via the engine's opentype registry) as THREE shapes, 1 unit = `size` px. */
export function textShapes(text: string, family: string, size = 100, tracking = 0): { shapes: THREE.Shape[]; width: number; ascent: number } {
  const cmds = textPathCommands(text, family, size, 0, 0, tracking);
  const p = new opentype.Path();
  p.commands = cmds;
  const d = p.toPathData(3);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><g transform="scale(1,-1)"><path d="${d}"/></g></svg>`;
  const data = new SVGLoader().parse(svg);
  const shapes: THREE.Shape[] = [];
  for (const sp of data.paths) shapes.push(...sp.toShapes());
  const lay = layout(text, family, size, tracking);
  return { shapes, width: lay.width, ascent: size * 0.72 };
}

export interface Type3DOpts {
  family?: string;
  /** Cap height-ish in world units. */
  height?: number;
  depth?: number;
  bevel?: number;
  tracking?: number;
  align?: 'left' | 'center' | 'right';
  curveSegments?: number;
}

/** Extruded type geometry lying in XY (reads +X right, +Y up), front face toward +Z, origin at baseline (aligned). */
export function type3D(text: string, o: Type3DOpts = {}): THREE.BufferGeometry {
  const family = o.family ?? 'Archivo-1000-900';
  const px = 200;
  const { shapes, width } = textShapes(text, family, px, o.tracking ?? 0);
  const s = (o.height ?? 1) / (px * 0.72);
  const depth = (o.depth ?? 0.1) / s;
  const bev = (o.bevel ?? 0) / s;
  const g = shapes.length
    ? new THREE.ExtrudeGeometry(shapes, {
      depth,
      bevelEnabled: bev > 0,
      bevelThickness: bev,
      bevelSize: bev * 0.6,
      bevelSegments: 3,
      curveSegments: o.curveSegments ?? 8,
    })
    : new THREE.BufferGeometry();
  g.scale(s, s, s);
  const ax = o.align === 'left' ? 0 : o.align === 'right' ? -width * s : (-width * s) / 2;
  g.translate(ax, 0, 0);
  g.computeVertexNormals();
  return g;
}

/** Draw text on a 2D canvas with the engine's registered families. */
export function fontCss(family: string, px: number) {
  return `${px}px "${family}"`;
}

// ------------------------------------------------------------------ procedural surface shading

const GLSL_NOISE = /* glsl */ `
float clh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cln(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(clh(i+vec3(0,0,0)),clh(i+vec3(1,0,0)),f.x), mix(clh(i+vec3(0,1,0)),clh(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(clh(i+vec3(0,0,1)),clh(i+vec3(1,0,1)),f.x), mix(clh(i+vec3(0,1,1)),clh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float clfbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*cln(p); p*=2.03; a*=0.5; } return s/0.97; }
`;

export interface SurfaceOpts {
  /** 'world' (default) or 'object' space coordinates for the noise. */
  space?: 'world' | 'object';
  /** GLSL body using vec3 P (noise coords) to set: vec3 tint (multiplies diffuse), float rough (added), float dark (0..1). */
  body: string;
  key: string;
}

/** Inject a procedural surface (colour/roughness variation) into a standard/physical material. */
export function surface<T extends THREE.MeshStandardMaterial>(mat: T, o: SurfaceOpts): T {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfP;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 sp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          sp = instanceMatrix * sp;
        #endif
        vSurfP = ${o.space === 'object' ? 'sp.xyz' : '(modelMatrix * sp).xyz'};`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vSurfP;\n${GLSL_NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 P = vSurfP; vec3 tint = vec3(1.0); float rough = 0.0; float dark = 0.0;
        { ${o.body} }
        diffuseColor.rgb *= tint * (1.0 - dark);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + rough, 0.02, 1.0);');
  };
  mat.customProgramCacheKey = () => 'surf:' + o.key;
  return mat;
}

/** Maple-ish wood for the mannequin: rings along the limb in object space. */
export function woodMat(color = new THREE.Color(0.62, 0.42, 0.25), key = 'wood'): THREE.MeshStandardMaterial {
  return surface(new THREE.MeshStandardMaterial({ color, roughness: 0.55 }), {
    space: 'object',
    key,
    body: `
      float n = clfbm(P * vec3(6.0, 6.0, 1.5));
      float rings = sin((length(P.xz) * 90.0 + n * 6.0 + P.y * 3.0)) * 0.5 + 0.5;
      float streak = clfbm(P * vec3(40.0, 2.0, 40.0));
      tint = mix(vec3(1.06, 1.03, 1.0), vec3(0.78, 0.68, 0.6), rings * 0.55 + streak * 0.25);
      rough = (streak - 0.5) * 0.2;`,
  });
}

/** Cast/receive shadows on every mesh under obj. */
export function shadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
}

/** Replace materials by Blender material name. */
export function remap(obj: THREE.Object3D, map: Record<string, THREE.Material | ((old: THREE.Material) => THREE.Material)>) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const swap = (old: THREE.Material) => {
      const name = old.name.replace(/\.\d+$/, '');
      const r = map[name];
      if (!r) return old;
      return typeof r === 'function' ? r(old) : r;
    };
    m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material);
  });
}

/** Name meshes for review picks (fx-feedback-gui) and telemetry. */
export function nameEntity(mesh: THREE.Object3D, id: string) {
  mesh.name = id;
  mesh.userData.fx_entity = id;
  return mesh;
}

// ------------------------------------------------------------------ beat-synced variant hook

/**
 * Music reaction for the beat-synced cut (entry params.beat): kick drums pulse bloom and exposure and
 * punch the frame by a hair; snares lift halation. Off (identity) for the narration-led cut.
 */
export function beatPost(ctx: SceneContext, f: Frame, post: import('../../../engine/scene').PostOverrides) {
  if (!ctx.sceneCtx.params.beat) return post;
  const k = f.a.kick, sn = f.a.snare;
  post.bloom = (post.bloom ?? 0.2) * (1 + 0.9 * k);
  post.exposure = (post.exposure ?? 1) * (1 + 0.07 * k);
  post.halation = (post.halation ?? 0.2) * (1 + 0.6 * sn);
  post.zoom = (post.zoom ?? 1) * (1 + 0.006 * k);
  return post;
}
