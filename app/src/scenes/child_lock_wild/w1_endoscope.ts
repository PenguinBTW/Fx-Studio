// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// W1 "Endoscope" (medical imaging): POV of the bleach travelling down the oesophagus, filmed like an
// endoscopy: ring light on the lens, wet mucosa, fisheye, circular field stop. A peristaltic squeeze
// chases the camera (that's how the body moves it: it doesn't know what it is carrying). The tunnel
// bursts into the stomach and the walls convulse: only now, on arrival, does the body react. 8 s.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { kelvin, tau, seg, easeOut, easeIn, impulse, surface, type V3 } from '../child_lock_lab/lib/kit';
import { StylePass } from '../child_lock_lab/lib/style';

const DESIGN = 8.0;
const T_ARRIVE = 6.0;

const LOOK = /* glsl */ `
uniform float uShake;
void main() {
  vec2 c = vUv - 0.5;
  c.x *= uRes.x / uRes.y;
  float r = length(c);
  // fisheye barrel + chromatic fringe toward the field stop
  float k = 0.42;
  vec2 d = c * (1.0 + k * r * r);
  d.x /= uRes.x / uRes.y;
  vec2 dir = normalize(c + 1e-6) * 0.0035 * r;
  vec3 col;
  col.r = texture(src, 0.5 + d * 0.92 + dir).r;
  col.g = texture(src, 0.5 + d * 0.92).g;
  col.b = texture(src, 0.5 + d * 0.92 - dir).b;
  // circular field stop (the scope's eyepiece), soft edge, slight octagonal iris
  float a = atan(c.y, c.x);
  float iris = 0.47 + 0.004 * cos(a * 8.0);
  float mask = 1.0 - smoothstep(iris - 0.012, iris + 0.004, r);
  float vig = 1.0 - 0.65 * smoothstep(0.1, iris, r);
  col *= mask * vig;
  // sensor noise
  col += (hash12(gl_FragCoord.xy + fract(uTime * 37.0) * 91.0) - 0.5) * 0.012 * mask;
  fragColor = vec4(col, 1.0);
}`;

function gutCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 4), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.35, -0.6, -3), new THREE.Vector3(-0.45, -1.5, -6.2),
    new THREE.Vector3(0.25, -2.4, -9.4), new THREE.Vector3(-0.1, -3.1, -12.5), new THREE.Vector3(0.4, -3.4, -15.2),
  ], false, 'centripetal');
}

function mucosa(key: string, wave: { value: number }, conv: { value: number }): THREE.MeshPhysicalMaterial {
  const m = surface(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.62, 0.09, 0.07), roughness: 0.38, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0.35, sheenColor: new THREE.Color(1, 0.45, 0.4), side: THREE.BackSide }), {
    key,
    space: 'world',
    body: `
      float n = clfbm(P * 1.8);
      float vein = 1.0 - smoothstep(0.0, 0.035, abs(clfbm(P * 3.2 + 4.0) - 0.5));
      float fine = 1.0 - smoothstep(0.0, 0.05, abs(clfbm(P * 9.0 + 9.0) - 0.5));
      float pale = smoothstep(0.55, 0.75, clfbm(P * 0.9 + 2.0));
      tint = mix(vec3(1.0), vec3(1.25, 1.05, 0.95), pale) * mix(1.0, 0.55, vein * 0.8) * mix(1.0, 0.8, fine * 0.5) * mix(0.85, 1.1, n);
      rough = -pale * 0.1 + vein * 0.1;`,
  });
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.uniforms.uWave = wave;
    sh.uniforms.uConv = conv;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWave; uniform float uConv; attribute vec2 aUV;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        // peristaltic squeeze travelling along the tube (uv.x = along), stomach convulsion (uConv)
        float sq = exp(-pow((aUV.x - uWave) * 22.0, 2.0)) * 0.42;
        float conv = uConv * (0.5 + 0.5 * sin(aUV.x * 30.0 + aUV.y * 20.0));
        transformed -= normal * (sq * 0.55 + conv);`,
      );
  };
  m.customProgramCacheKey = () => 'surf:' + key + ':gut';
  return m;
}

const ST = new WeakMap<SceneContext, { look: StylePass; curve: THREE.CatmullRomCurve3; wave: { value: number }; conv: { value: number }; convS: { value: number }; light: THREE.PointLight; bubbles: THREE.Mesh[] }>();

export default defineScene({
  id: 'w1_endoscope',
  setup(ctx: SceneContext) {
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.01;
    cam.far = 60;
    s.background = new THREE.Color(0, 0, 0);
    const curve = gutCurve();
    // folded tube: rugae rings + longitudinal folds, displaced along the outward normal
    const tube = new THREE.TubeGeometry(curve, 700, 0.62, 72, false);
    const pos = tube.getAttribute('position') as THREE.BufferAttribute;
    const nor = tube.getAttribute('normal') as THREE.BufferAttribute;
    const uv = tube.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      const a = v * Math.PI * 2;
      const fold = 0.11 * Math.pow(Math.abs(Math.sin(a * 4 + Math.sin(u * 40) * 0.6)), 3) + 0.025 * Math.sin(u * 260 + a * 2) + 0.03 * Math.sin(a * 11 + u * 90) + 0.04 * Math.sin(a * 3 + u * 17);
      const d = -fold;
      pos.setXYZ(i, pos.getX(i) + nor.getX(i) * d, pos.getY(i) + nor.getY(i) * d, pos.getZ(i) + nor.getZ(i) * d);
    }
    tube.computeVertexNormals();
    tube.setAttribute('aUV', uv.clone());
    const wave = { value: -1 }, conv = { value: 0 }, convS = { value: 0 };
    const gut = new THREE.Mesh(tube, mucosa('w1gut', wave, conv));
    gut.name = 'oesophagus';
    gut.userData.fx_entity = 'w1.oesophagus';
    s.add(gut);
    // the stomach: a folded cavity at the end of the tube
    const st = new THREE.SphereGeometry(3.2, 160, 120);
    const sp = st.getAttribute('position') as THREE.BufferAttribute;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < sp.count; i++) {
      tmp.fromBufferAttribute(sp, i);
      const n = tmp.clone().normalize();
      const rug = 0.25 * Math.pow(Math.abs(Math.sin(n.x * 9 + n.y * 4 + Math.sin(n.z * 7) * 1.5)), 4) + 0.12 * Math.sin(n.y * 23 + n.x * 5);
      tmp.addScaledVector(n, -rug);
      sp.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    st.computeVertexNormals();
    st.setAttribute('aUV', (st.getAttribute('uv') as THREE.BufferAttribute).clone());
    const stomach = new THREE.Mesh(st, mucosa('w1stomach', { value: -1 }, convS));
    const end = curve.getPoint(1);
    stomach.position.set(end.x + 0.4, end.y - 0.6, end.z - 2.7);
    stomach.name = 'stomach';
    stomach.userData.fx_entity = 'w1.stomach';
    s.add(stomach);
    // liquid droplets travelling with us (we ARE the liquid)
    const bubbles: THREE.Mesh[] = [];
    const bm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.1, clearcoat: 1 });
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.012 + 0.016 * ((i * 0.37) % 1), 24, 16), bm);
      s.add(b);
      bubbles.push(b);
    }
    // the ring light on the scope head
    const light = new THREE.PointLight(kelvin(5600), 1.6, 0, 2.2);
    s.add(light);
    s.add(new THREE.AmbientLight(new THREE.Color(0.6, 0.15, 0.12), 0.015));
    ST.set(ctx, { look: new StylePass(LOOK, { uShake: { value: 0 } }), curve, wave, conv, convS, light, bubbles });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    // travel: accelerating down the gut, then out into the stomach cavity
    const k = 0.04 + 0.95 * easeIn(t, 0, T_ARRIVE, 1.35);
    const kk = Math.min(0.995, k);
    const p = st.curve.getPointAt(kk);
    const ahead = st.curve.getPointAt(Math.min(1, kk + 0.03));
    const burst = easeOut(t, T_ARRIVE - 0.2, DESIGN, 2.2);
    const stomachC = new THREE.Vector3(p.x, p.y, p.z);
    const end = st.curve.getPoint(1);
    const into = new THREE.Vector3(end.x + 0.4, end.y - 0.6, end.z - 1.4);
    const camP = t < T_ARRIVE - 0.2 ? p : stomachC.lerp(into, burst);
    const lookAt = t < T_ARRIVE - 0.2 ? ahead : ahead.clone().lerp(new THREE.Vector3(end.x + 0.9, end.y - 1.2, end.z - 4.5), burst);
    // the peristaltic squeeze sits right behind us: the body pushes without knowing what it moves
    st.wave.value = kk - 0.035 + 0.01 * Math.sin(t * 3);
    const conv = t > T_ARRIVE + 0.4 ? 0.18 * Math.abs(Math.sin((t - T_ARRIVE - 0.4) * 5.5)) * Math.min(1, (t - T_ARRIVE - 0.4) * 1.5) : 0;
    st.convS.value = conv;
    st.light.position.copy(camP);
    st.light.intensity = (1.6 + 22 * burst) * (t > T_ARRIVE + 0.4 ? 0.85 + 0.15 * Math.sin(t * 40) : 1);
    st.bubbles.forEach((b, i) => {
      const off = ((i * 0.618) % 1) * 0.06;
      const q = st.curve.getPointAt(Math.min(0.999, kk + 0.012 + off));
      const ang = i * 2.39 + t * (0.4 + (i % 3) * 0.2);
      b.position.set(q.x + Math.cos(ang) * 0.32, q.y + Math.sin(ang) * 0.28 - 0.1, q.z);
      b.visible = t < T_ARRIVE + 0.3;
    });
    const roll = t * 0.22 + Math.sin(t * 0.7) * 0.15;
    const shake = impulse(t, T_ARRIVE + 0.5, 3) * 0.02 * Math.sin(t * 60);
    ctx.rig.position = [camP.x + shake, camP.y, camP.z];
    ctx.rig.target = [lookAt.x, lookAt.y, lookAt.z];
    ctx.rig.roll = roll;
    ctx.rig.setLensMm(14 + 4 * burst);
    ctx.updateCamera(f.t, f.p);
    st.look.run(ctx, out, t);
    return { bloom: 0.35, bloomThreshold: 0.9, halation: 0.35, grain: 0.05, vignette: 0.0, ca: 0, toneMap: 'agx', exposure: 1.2, grade: { gain: [1.05, 0.98, 0.95], saturation: 1.05 } };
  },
});
