// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Chain reaction (3D tabletop Rube Goldberg, foresight vs latency): YOU (mannequin) stand behind a glass
// pane, reaching for the first domino; you can't touch it. Only when the marble (the toxin) rolls down
// its ramp and physically hits the first domino does the whole response cascade, ending at a bell.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { clamp } from '../../engine/util';
import { kelvin, tau, seg, easeIn, aim, enableShadows, woodMat, shadows, remap, panelEnv, beatPost, type V3 } from '../child_lock_lab/lib/kit';

const DESIGN = 9.0;
const ND = 22;
const T_HIT = 4.2, GAP = 0.11;

const ST = new WeakMap<SceneContext, { dominos: THREE.Mesh[]; marble: THREE.Mesh; bell: THREE.Group }>();

function dominoX(i: number) { return -0.4 + i * 0.045; }

export default defineScene({
  id: 'chain_reaction',
  assets: { man: { asset: 'child_lock_lab/mannequin', role: 'hero_subject' } },
  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.01; cam.far = 20;
    s.background = new THREE.Color(0.03, 0.028, 0.03);
    s.environment = panelEnv(r, [{ pos: [-1, 1.5, 1], size: [1.2, 1.2], color: kelvin(4200), intensity: 2.0 }, { pos: [1.5, 0.8, -1], size: [0.4, 1.2], color: kelvin(7000), intensity: 1.0 }], new THREE.Color(0.03, 0.03, 0.035), new THREE.Color(0.04, 0.03, 0.02));
    const table = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshStandardMaterial({ color: 0x2f4a3c, roughness: 0.85 }));
    table.rotation.x = -Math.PI / 2; table.receiveShadow = true; s.add(table);
    const ivory = new THREE.MeshPhysicalMaterial({ color: 0xf1ead8, roughness: 0.3, clearcoat: 0.6 });
    const dominos: THREE.Mesh[] = [];
    for (let i = 0; i < ND; i++) {
      const g = new THREE.BoxGeometry(0.008, 0.05, 0.025); g.translate(0.004, 0.025, 0);
      const d = new THREE.Mesh(g, ivory); d.position.set(dominoX(i), 0, 0); d.castShadow = d.receiveShadow = true; s.add(d); dominos.push(d);
    }
    // ramp + marble on the left, coming in from the "outside world"
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.01, 0.04), new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.5 }));
    ramp.position.set(-0.68, 0.11, 0); ramp.rotation.z = -0.42; ramp.castShadow = true; s.add(ramp);
    const marble = new THREE.Mesh(new THREE.SphereGeometry(0.014, 32, 20), new THREE.MeshPhysicalMaterial({ color: 0x4a9a5a, roughness: 0.05, transmission: 0.6, thickness: 0.02, clearcoat: 1 }));
    marble.castShadow = true; s.add(marble);
    // the bell at the end of the line
    const bell = new THREE.Group(); bell.position.set(dominoX(ND) + 0.05, 0.16, 0);
    const bm = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), new THREE.Vector2(0.02, -0.005), new THREE.Vector2(0.03, -0.04), new THREE.Vector2(0.04, -0.07), new THREE.Vector2(0.001, -0.07)], 48), new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 1, roughness: 0.25 }));
    bm.castShadow = true; bell.add(bm); s.add(bell);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.17, 0.006), new THREE.MeshStandardMaterial({ color: 0x333333 })); post.position.set(bell.position.x, 0.085, -0.03); s.add(post);
    // YOU behind a glass pane, reaching for the first domino
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 0.004, ior: 1.5 }));
    glass.position.set(-0.32, 0.175, -0.07); s.add(glass);
    const man = ctx.asset('man');
    remap(man.root, { Wood: woodMat(new THREE.Color(0.66, 0.45, 0.27), 'crwood'), Joint: woodMat(new THREE.Color(0.4, 0.25, 0.14), 'crjoint') });
    shadows(man.root, true, true);
    man.root.scale.setScalar(0.17); man.root.position.set(-0.32, 0, -0.2); man.root.rotation.y = 0;
    s.add(man.root);
    const key = new THREE.SpotLight(kelvin(3600), 8, 5, 0.6, 0.6, 1.5); key.position.set(-0.6, 1.1, 0.7); key.target.position.set(0, 0.03, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; s.add(key, key.target);
    s.add(new THREE.HemisphereLight(new THREE.Color(0.6, 0.7, 0.9), new THREE.Color(0.2, 0.16, 0.12), 0.3));
    ST.set(ctx, { dominos, marble, bell });
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    const man = ctx.asset('man');
    const reach = seg(t, 0.4, 1.4) * (1 - seg(t, 3.6, 4.2));
    const tap = Math.max(0, Math.sin(t * 7)) * seg(t, 1.4, 1.7) * (1 - seg(t, 3.3, 3.6));
    man.part('upperarm_R').rotation.set(-1.3 * reach - 0.1 * tap, 0, 0.1);
    man.part('forearm_R').rotation.set(-0.2 - 0.2 * tap, 0, 0);
    man.part('head').rotation.set(0.25 * reach, 0.4 * seg(t, 4.0, 4.6), 0);
    // the marble rolls down the ramp (accelerating) and hits domino 0 at T_HIT
    const r0: V3 = [-0.9, 0.215, 0], r1: V3 = [dominoX(0) - 0.016, 0.014, 0];
    const k = easeIn(t, 2.4, T_HIT, 2);
    const mx = t < T_HIT ? r0[0] + (r1[0] - r0[0]) * k : r1[0] - 0.01 * Math.min(1, (t - T_HIT) * 4);
    const my = t < T_HIT ? (k < 0.82 ? r0[1] + (0.014 - r0[1]) * (k / 0.82) : 0.014) : 0.014;
    st.marble.position.set(mx, my, 0);
    st.marble.rotation.z = -mx * 60;
    st.dominos.forEach((d, i) => {
      const ti = T_HIT + i * GAP;
      const u = clamp((t - ti) / 0.16, 0, 1);
      d.rotation.z = -(i === ND - 1 ? 1.45 : 1.18) * u * u;
    });
    const ring = t > T_HIT + ND * GAP ? Math.sin((t - T_HIT - ND * GAP) * 30) * Math.exp(-(t - T_HIT - ND * GAP) * 1.8) : 0;
    st.bell.rotation.z = 0.4 * ring;
    // camera: starts on YOU at the glass, then tracks the cascade left→right to the bell
    const c1 = seg(t, 3.8, 7.8);
    const p: V3 = [-0.4 + 0.7 * c1, 0.3 - 0.1 * c1 + 0.01 * Math.sin(t * 0.5), 0.78 - 0.18 * c1];
    const g: V3 = [-0.33 + 0.72 * c1, 0.13 - 0.08 * c1, -0.08 + 0.08 * c1];
    aim(ctx, f, p, g, 38 + 6 * c1);
    ctx.flush(out, true);
    const fd = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(g[0], 0.03, 0));
    return beatPost(ctx, f, { bloom: 0.2, bloomThreshold: 1.0, halation: 0.2, grain: 0.035, vignette: 0.4, ca: 0.2, toneMap: 'agx', exposure: 1.05, depthFocusDist: fd, depthAperture: 12, depthDof: { enabled: true, near: 0.01, far: 20, maxRadius: 16, blades: 7 } });
  },
});
