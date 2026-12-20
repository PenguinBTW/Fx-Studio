// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Snow globe (3D, Beat 3 "a passenger with a window"): the wooden mannequin (YOU) stands inside a glass snow
// globe on a dark shelf, palms on the glass. Something outside shakes it; the snow storms; you can see
// everything and change nothing. Then it settles. Closed-form snow, transmissive glass, warm practical light.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { kelvin, tau, seg, easeOut, aim, enableShadows, woodMat, shadows, remap, panelEnv, beatPost, type V3 } from '../child_lock_lab/lib/kit';

const DESIGN = 8.0;
const R = 0.16;
const N = 1400;

const ST = new WeakMap<SceneContext, { globe: THREE.Group; snow: THREE.InstancedMesh; seeds: Float32Array }>();

export default defineScene({
  id: 'snow_globe',
  assets: { man: { asset: 'child_lock_lab/mannequin', role: 'hero_subject' } },
  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.01; cam.far = 20;
    s.background = new THREE.Color(0.012, 0.01, 0.009);
    s.environment = panelEnv(r, [
      { pos: [-1.5, 1.2, 1.0], size: [0.8, 0.8], color: kelvin(2800), intensity: 3.0 },
      { pos: [1.8, 0.8, -0.5], size: [0.3, 1.2], color: kelvin(6500), intensity: 1.2 },
    ], new THREE.Color(0.02, 0.02, 0.025), new THREE.Color(0.03, 0.02, 0.015));
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(3, 0.04, 0.8), new THREE.MeshStandardMaterial({ color: 0x3a2516, roughness: 0.5 }));
    shelf.position.y = -0.02; shelf.receiveShadow = true; s.add(shelf);
    const globe = new THREE.Group(); s.add(globe);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.95, R * 1.08, 0.07, 64), new THREE.MeshStandardMaterial({ color: 0x5a1f14, roughness: 0.35, metalness: 0.2 }));
    base.position.y = 0.035; base.castShadow = true; globe.add(base);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.9, 0.006, 12, 64), new THREE.MeshStandardMaterial({ color: 0xc8a050, roughness: 0.25, metalness: 1 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.07; globe.add(rim);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 0.02, ior: 1.33, clearcoat: 1, envMapIntensity: 1.6 }));
    glass.position.y = 0.07 + R * 0.86; globe.add(glass);
    const groundIn = new THREE.Mesh(new THREE.CircleGeometry(R * 0.86, 48), new THREE.MeshStandardMaterial({ color: 0xf2f2f6, roughness: 0.9 }));
    groundIn.rotation.x = -Math.PI / 2; groundIn.position.y = 0.075; groundIn.receiveShadow = true; globe.add(groundIn);
    const man = ctx.asset('man');
    remap(man.root, { Wood: woodMat(new THREE.Color(0.68, 0.47, 0.28), 'sgwood'), Joint: woodMat(new THREE.Color(0.42, 0.27, 0.15), 'sgjoint') });
    shadows(man.root, true, true);
    man.root.scale.setScalar(0.085);
    man.root.position.set(0, 0.075, 0.02);
    man.part('upperarm_L').rotation.set(-1.45, 0, -0.25); man.part('upperarm_R').rotation.set(-1.45, 0, 0.25);
    man.part('forearm_L').rotation.set(-0.2, 0, 0); man.part('forearm_R').rotation.set(-0.2, 0, 0);
    man.part('head').rotation.x = -0.15;
    globe.add(man.root);
    const snow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0022, 6, 4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0x222222 }), N);
    const seeds = new Float32Array(N * 4);
    for (let i = 0; i < N * 4; i++) seeds[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    globe.add(snow);
    const lamp = new THREE.SpotLight(kelvin(2700), 6, 4, 0.6, 0.7, 1.6);
    lamp.position.set(-0.7, 0.8, 0.6); lamp.target.position.set(0, 0.15, 0); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0003;
    s.add(lamp, lamp.target);
    const rimL = new THREE.PointLight(kelvin(6800), 0.6, 2, 2); rimL.position.set(0.5, 0.4, -0.4); s.add(rimL);
    ST.set(ctx, { globe, snow, seeds });
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    // shaken from outside: a violent rock from 1.6 to 3.2 s, decaying
    const shake = t > 1.6 ? Math.exp(-(t - 1.6) * 1.4) * seg(t, 1.6, 1.7) : 0;
    st.globe.rotation.z = Math.sin(t * 22) * 0.16 * shake;
    st.globe.position.x = Math.sin(t * 22 + 1) * 0.02 * shake;
    // snow: settled on the floor before the shake; storms during; drifts down after (closed form per flake)
    const m4 = new THREE.Matrix4();
    const cy = 0.07 + R * 0.86;
    for (let i = 0; i < N; i++) {
      const a = st.seeds[i * 4]! * 6.283, b = Math.abs(st.seeds[i * 4 + 1]!), c = Math.abs(st.seeds[i * 4 + 2]!), d = Math.abs(st.seeds[i * 4 + 3]!);
      const rr = Math.sqrt(b) * R * 0.8;
      const fx = Math.cos(a) * rr, fz = Math.sin(a) * rr * 0.9;
      const since = Math.max(0, t - 1.7);
      const storm = t > 1.7 ? Math.min(1, since * 3) : 0;
      const fallT = Math.max(0, since - 0.3 - c * 0.8);
      const lift = storm * (R * 0.75 * d) * Math.exp(-fallT * (0.35 + 0.25 * c));
      const swirl = storm * Math.exp(-since * 0.4) * 0.6;
      const ang = a + swirl * (since * (1.5 + c));
      const x = Math.cos(ang) * rr * (1 - 0.3 * swirl), z = Math.sin(ang) * rr * 0.9 * (1 - 0.3 * swirl);
      const y = 0.078 + lift + Math.sin(t * 2 + i) * 0.002 * swirl;
      const inside = Math.hypot(x, y - cy, z) < R * 0.95;
      m4.makeTranslation(inside ? x : fx, inside ? y : 0.078, inside ? z : fz);
      st.snow.setMatrixAt(i, m4);
    }
    st.snow.instanceMatrix.needsUpdate = true;
    const k = seg(t, 0, DESIGN);
    const p: V3 = [0.16 - 0.2 * k, 0.2 + 0.02 * Math.sin(t * 0.5), 0.62 - 0.22 * easeOut(t, 0, DESIGN, 1.8)];
    const g: V3 = [0, 0.17, 0];
    aim(ctx, f, p, g, 55);
    ctx.flush(out, true);
    const fd = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(0, 0.15, 0.03));
    return beatPost(ctx, f, { bloom: 0.3, bloomThreshold: 0.9, halation: 0.3, grain: 0.04, vignette: 0.45, ca: 0.3, toneMap: 'agx', exposure: 1.1, depthFocusDist: fd, depthAperture: 10, depthDof: { enabled: true, near: 0.01, far: 20, maxRadius: 16, blades: 7 } });
  },
});
