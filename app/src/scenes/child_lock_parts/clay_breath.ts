// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Stop-motion clay (Beat 1/5: "who decides when you breathe?"): a plasticine figure holds its breath,
// cheeks puffing, face going purple, clock ticking on the wall, until the body wins and it gasps.
// Animated on twos (12 fps) with per-frame clay "boil" (surface re-sculpted each pose) like real stop motion.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { kelvin, tau, seg, easeOut, aim, enableShadows, beatPost, type V3 } from '../child_lock_lab/lib/kit';

const DESIGN = 7.5;
const boilU = { value: 0 };

function clay(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBoil = boilU;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uBoil;
float ch(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float vn3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(ch(i), ch(i + vec3(1,0,0)), f.x), mix(ch(i + vec3(0,1,0)), ch(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(ch(i + vec3(0,0,1)), ch(i + vec3(1,0,1)), f.x), mix(ch(i + vec3(0,1,1)), ch(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      float b = vn3(position * 9.0 + uBoil * 1.7) * 0.6 + vn3(position * 23.0 - uBoil * 2.3) * 0.4;
      transformed += normal * (b - 0.5) * 0.012;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (fract(sin(dot(floor(vViewPosition.xy * 900.0), vec2(12.9, 78.2))) * 43758.5) - 0.5) * 0.12, 0.3, 1.0);`);
  };
  m.customProgramCacheKey = () => 'clay';
  return m;
}

const ST = new WeakMap<SceneContext, { head: THREE.Mesh; cheekL: THREE.Mesh; cheekR: THREE.Mesh; chest: THREE.Mesh; skin: THREE.MeshStandardMaterial; hand: THREE.Mesh; puff: THREE.Mesh[]; armL: THREE.Group; armR: THREE.Group; root: THREE.Group }>();

export default defineScene({
  id: 'clay_breath',
  setup(ctx: SceneContext) {
    enableShadows(ctx.renderer);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.02; cam.far = 30;
    s.background = new THREE.Color(0.55, 0.72, 0.78);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), clay(0xd9c38f));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(6, 3, 60, 30), clay(0x8fc1c9));
    wall.position.set(0, 1.5, -1.2); wall.receiveShadow = true; s.add(wall);
    const skin = clay(0xf0b48c);
    const root = new THREE.Group(); s.add(root);
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.32, 8, 24), clay(0x3f6fb5));
    chest.position.y = 0.72; chest.castShadow = true; root.add(chest);
    for (const x of [-0.1, 0.1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.32, 6, 16), clay(0x2d3a4f)); leg.position.set(x, 0.24, 0); leg.castShadow = true; root.add(leg); }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 40, 30), skin);
    head.position.y = 1.18; head.castShadow = true; root.add(head);
    const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 16), skin), cheekR = cheekL.clone();
    cheekL.position.set(-0.11, 1.13, 0.12); cheekR.position.set(0.11, 1.13, 0.12); root.add(cheekL, cheekR);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), skin); nose.position.set(0, 1.19, 0.2); root.add(nose);
    for (const x of [-0.07, 0.07]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), clay(0x111111)); e.position.set(x, 1.26, 0.17); root.add(e); }
    const mkArm = (side: number) => { const g = new THREE.Group(); g.position.set(0.25 * side, 0.92, 0); const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.34, 6, 16), clay(0x3f6fb5)); a.position.y = -0.2; a.castShadow = true; g.add(a); root.add(g); return g; };
    const armL = mkArm(-1), armR = mkArm(1);
    // wall clock
    const clockF = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 40), clay(0xf4efe2)); clockF.rotation.x = Math.PI / 2; clockF.position.set(0.85, 1.75, -1.17); s.add(clockF);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.18, 0.02), clay(0x222222)); hand.geometry.translate(0, 0.09, 0); hand.position.set(0.85, 1.75, -1.13); s.add(hand);
    const puff: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.06 + i * 0.015, 20, 14), clay(0xffffff)); p.visible = false; s.add(p); puff.push(p); }
    const key = new THREE.DirectionalLight(kelvin(5200), 2.6); key.position.set(-1.6, 2.6, 2.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera; sc.left = -2; sc.right = 2; sc.top = 2; sc.bottom = -2; key.shadow.radius = 5; key.shadow.bias = -0.0005; s.add(key);
    s.add(new THREE.HemisphereLight(new THREE.Color(0.8, 0.9, 1.0), new THREE.Color(0.6, 0.5, 0.35), 0.8));
    ST.set(ctx, { head, cheekL, cheekR, chest, skin, hand, puff, armL, armR, root });
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const tc = tau(f, DESIGN);
    const t = Math.floor(tc * 12) / 12; // on twos
    boilU.value = Math.floor(tc * 12);
    const st = ST.get(ctx)!;
    const inhale = seg(t, 0.4, 1.2), hold = seg(t, 1.2, 1.5) * (1 - seg(t, 5.2, 5.4));
    const strain = seg(t, 2.0, 5.2) * hold;
    st.chest.scale.set(1 + 0.12 * inhale * (1 - seg(t, 5.2, 5.6)), 1, 1 + 0.12 * inhale * (1 - seg(t, 5.2, 5.6)));
    const cheek = 1 + 0.9 * hold * (0.6 + 0.4 * strain);
    st.cheekL.scale.setScalar(cheek); st.cheekR.scale.setScalar(cheek);
    st.skin.color.set(0xf0b48c).lerp(new THREE.Color(0xa0588f), strain * 0.85);
    const shake = strain * Math.sin(boilU.value * 2.1) * 0.012;
    st.root.position.x = shake;
    st.armL.rotation.z = -0.15 - 0.25 * strain; st.armR.rotation.z = 0.15 + 0.25 * strain;
    const gasp = seg(t, 5.2, 5.6);
    st.head.rotation.x = -0.25 * gasp * (1 - seg(t, 6.2, 7));
    st.hand.rotation.z = -Math.floor(t * 2) * (Math.PI / 30) * 2;
    st.puff.forEach((p, i) => { const k = seg(t, 5.25 + i * 0.06, 6.6 + i * 0.06); p.visible = k > 0 && k < 1; p.position.set(0.05 + k * 0.6 + i * 0.05, 1.12 + k * 0.25 + Math.sin(i) * 0.04, 0.25 + k * 0.2); p.scale.setScalar(0.5 + k * 1.4); });
    const k = seg(tc, 0, DESIGN);
    const p: V3 = [0.35 - 0.2 * k, 1.0, 3.4 - 0.6 * easeOut(tc, 0, DESIGN, 1.6)];
    aim(ctx, f, p, [0.1, 0.85, 0], 40);
    ctx.flush(out, true);
    return beatPost(ctx, f, { bloom: 0.1, halation: 0.1, grain: 0.03, vignette: 0.3, ca: 0.1, toneMap: 'agx', exposure: 1.0, depthFocusDist: Math.abs(p[2]), depthAperture: 6, depthDof: { enabled: true, near: 0.02, far: 30, maxRadius: 10, blades: 6 } });
  },
});
