// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// W4 "SEM" (scanning electron microscopy, false colour): the stomach lining at 20,000x. A carpet of
// microvilli and a few receptor stalks, rendered with secondary-electron shading (edges bright,
// faces dark, greyscale). Toxin molecules drift down; the body cannot "see" them coming. Only when one
// physically docks does a receptor light up, in false colour, one by one. 8 s.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { mulberry32, clamp } from '../../engine/util';
import { tau, seg, easeOut, handheld, aim, beatPost, type V3 } from '../child_lock_lab/lib/kit';

const DESIGN = 8.0;

const VERT = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying vec3 vCol; varying float vY;
void main() {
  vec4 p = vec4(position, 1.0); vec3 n = normal;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vCol = vec3(1.0);
  #ifdef USE_INSTANCING_COLOR
    vCol = instanceColor;
  #endif
  vec4 wp = modelMatrix * p;
  vN = normalize(mat3(modelMatrix) * n);
  vV = normalize(cameraPosition - wp.xyz);
  vY = wp.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FRAG = /* glsl */ `
uniform vec3 uTint; uniform float uGlow;
varying vec3 vN; varying vec3 vV; varying vec3 vCol; varying float vY;
void main() {
  vec3 n = normalize(vN);
  float ndv = clamp(dot(n, normalize(vV)), 0.0, 1.0);
  float edge = pow(1.0 - ndv, 1.7);
  float top = 0.5 + 0.5 * n.y;
  float b = 0.06 + 0.95 * edge + 0.16 * top;
  b *= mix(0.55, 1.0, clamp(vY * 1.5 + 0.6, 0.0, 1.0));   // deeper = fewer electrons escape
  vec3 tint = uTint * vCol;
  float sat = clamp(length(tint - vec3(1.0)), 0.0, 1.0);
  vec3 c = b * mix(vec3(1.0), tint, sat) + tint * uGlow * sat * edge;
  gl_FragColor = vec4(c, 1.0);
}`;

const sem = (tint = new THREE.Color(1, 1, 1)) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTint: { value: tint }, uGlow: { value: 0 } } });

function height(x: number, z: number, bumps: [number, number, number][]): number {
  let h = 0.05 * Math.sin(x * 1.3 + 0.4) * Math.sin(z * 1.1) + 0.02 * Math.sin(x * 4.1 + z * 3.3);
  for (const [bx, bz, r] of bumps) h += 0.16 * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / r);
  return h;
}

interface Mol { g: THREE.Group; mat: THREE.ShaderMaterial; t0: number; t1: number; start: V3; end: V3; rec: number }
const ST = new WeakMap<SceneContext, { mols: Mol[]; caps: THREE.InstancedMesh; capBase: THREE.Color }>();

export default defineScene({
  id: 'w4_sem',
  setup(ctx: SceneContext) {
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.02;
    cam.far = 40;
    s.background = new THREE.Color(0, 0, 0);
    const rnd = mulberry32(77);
    const bumps: [number, number, number][] = [];
    for (let i = 0; i < 45; i++) bumps.push([(rnd() - 0.5) * 9, (rnd() - 0.5) * 9, 0.25 + rnd() * 0.5]);
    const g = new THREE.PlaneGeometry(9, 9, 240, 240);
    g.rotateX(-Math.PI / 2);
    const pa = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) pa.setY(i, height(pa.getX(i), pa.getZ(i), bumps));
    g.computeVertexNormals();
    s.add(new THREE.Mesh(g, sem()));
    // microvilli: a dense pile of fingers
    const NV = 5200;
    const vil = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.017, 0.2, 4, 10), sem(), NV);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
    for (let i = 0; i < NV; i++) {
      const x = (rnd() - 0.5) * 7, z = (rnd() - 0.5) * 7;
      const hs = 0.6 + rnd() * 0.9;
      e.set((rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5);
      q.setFromEuler(e);
      sc.set(1, hs, 1);
      ps.set(x, height(x, z, bumps) + 0.117 * hs - 0.01, z);
      m4.compose(ps, q, sc);
      vil.setMatrixAt(i, m4);
    }
    vil.name = 'microvilli';
    vil.userData.fx_entity = 'w4.microvilli';
    s.add(vil);
    // receptors: taller stalks with knobbed caps
    const NR = 26;
    const stalks = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.012, 0.36, 4, 8), sem(), NR);
    const caps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.055, 2), sem(), NR);
    const capBase = new THREE.Color(1, 1, 1);
    const recPos: V3[] = [];
    for (let i = 0; i < NR; i++) {
      const x = i < 6 ? [-0.35, 0.3, 0.05, -0.6, 0.65, 0.0][i]! : (rnd() - 0.5) * 5;
      const z = i < 6 ? [0.2, -0.1, 0.55, -0.35, 0.45, -0.6][i]! : (rnd() - 0.5) * 5;
      const y0 = height(x, z, bumps);
      m4.compose(new THREE.Vector3(x, y0 + 0.19, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
      stalks.setMatrixAt(i, m4);
      m4.compose(new THREE.Vector3(x, y0 + 0.4, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.8, 1));
      caps.setMatrixAt(i, m4);
      caps.setColorAt(i, capBase);
      recPos.push([x, y0 + 0.45, z]);
    }
    s.add(stalks, caps);
    // toxin molecules (small clusters), each assigned to a receptor and a docking time
    const mols: Mol[] = [];
    const DOCK = [2.4, 3.3, 4.0, 4.6, 5.2, 5.7];
    for (let k = 0; k < 6; k++) {
      const grp = new THREE.Group();
      const mat = sem(new THREE.Color(1.0, 0.55, 0.15));
      for (let j = 0; j < 5; j++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.03 + 0.012 * (j % 2), 20, 12), mat);
        b.position.set(Math.cos(j * 2.4) * 0.035, Math.sin(j * 1.7) * 0.03, Math.sin(j * 2.4) * 0.035);
        grp.add(b);
      }
      s.add(grp);
      const end = recPos[k]!;
      mols.push({ g: grp, mat, t0: DOCK[k]! - 2.6, t1: DOCK[k]!, start: [end[0] + (rnd() - 0.5) * 1.2, 2.2, end[2] + (rnd() - 0.5) * 1.2], end: [end[0], end[1] + 0.02, end[2]], rec: k });
    }
    ST.set(ctx, { mols, caps, capBase });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    for (const m of st.mols) {
      const k = clamp((t - m.t0) / (m.t1 - m.t0), 0, 1);
      const e = 1 - Math.pow(1 - k, 2.2);
      const wob = (1 - k) * 0.12;
      m.g.position.set(
        m.start[0] + (m.end[0] - m.start[0]) * e + Math.sin(t * 3.1 + m.rec) * wob,
        m.start[1] + (m.end[1] - m.start[1]) * e,
        m.start[2] + (m.end[2] - m.start[2]) * e + Math.cos(t * 2.7 + m.rec * 2) * wob,
      );
      m.g.rotation.set(t * 0.7 + m.rec, t * 0.5, 0);
      m.g.visible = t > m.t0 - 0.2;
      const docked = seg(t, m.t1, m.t1 + 0.35);
      m.mat.uniforms.uGlow!.value = 0.4 * docked;
      const c = st.capBase.clone().lerp(new THREE.Color(0.2, 0.95, 1.0), docked);
      st.caps.setColorAt(m.rec, c);
    }
    if (st.caps.instanceColor) st.caps.instanceColor.needsUpdate = true;
    // camera: a slow scanning drift low over the surface, settling on the docking cluster
    const k = seg(t, 0, DESIGN);
    const hh = handheld(t, 0.01, 0.25);
    const p: V3 = [1.9 - 1.0 * k + hh[0], 1.35 - 0.45 * easeOut(t, 0, DESIGN, 2) + hh[1], 2.5 - 0.9 * k + hh[2]];
    const g: V3 = [0.1 - 0.15 * k, 0.15, 0.0];
    aim(ctx, f, p, g, 42 + 10 * k);
    ctx.flush(out, true);
    const fd = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...g));
    return beatPost(ctx, f, {
      bloom: 0.25, bloomThreshold: 0.9, halation: 0.0, grain: 0.09, vignette: 0.35, ca: 0.0, toneMap: 'legacy', exposure: 1.1,
      depthFocusDist: fd, depthAperture: 10, depthDof: { enabled: true, near: 0.02, far: 40, maxRadius: 12, blades: 0 },
    });
  },
});
