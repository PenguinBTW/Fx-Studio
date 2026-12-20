// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// P7 "One Step Short" (surreal monumental): a sandstone staircase rises through fog toward a lit door.
// The risers carry the controls evolution did give us (REFLEX, BREATH, BLADDER). The last step is
// missing: a sheer wall twice a riser high stands between YOU (the P2 mannequin) and the doorway.
// Design 10.8 s.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { clamp } from '../../engine/util';
import { kelvin, tau, seg, easeOut, handheld, aim, path3, enableShadows, panelEnv, surface, woodMat, shadows, remap, canvasTex, fontCss, type V3, beatPost } from './lib/kit';

const DESIGN = 10.8;
const RISE = 0.9, RUN = 1.5, NSTEP = 8, WIDTH = 7.0;
const TOP = RISE * NSTEP; // 7.2
const ZTOP = -RUN * NSTEP; // -12
const LAND = TOP + 2 * RISE; // the landing is one whole step too high
const DOOR_Z = ZTOP - 2.6;

const ST = new WeakMap<SceneContext, { dust: THREE.Points; dustBase: Float32Array; doorLight: THREE.SpotLight }>();

function sandstone(key: string, tone = 1): THREE.MeshStandardMaterial {
  return surface(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.62 * tone, 0.52 * tone, 0.42 * tone), roughness: 0.92 }), {
    key,
    body: `
      float strata = sin(P.y * 7.0 + clfbm(P * 0.6) * 5.0) * 0.5 + 0.5;
      float n = clfbm(P * 2.2);
      float pit = smoothstep(0.62, 0.72, clfbm(P * 14.0));
      float grime = smoothstep(0.4, 0.9, clfbm(vec3(P.x * 0.8, P.y * 3.0, P.z * 0.8)));
      tint = mix(vec3(1.08, 1.02, 0.95), vec3(0.78, 0.72, 0.66), strata * 0.5 + n * 0.35) * (1.0 - pit * 0.3) * (1.0 - grime * 0.18);
      rough = pit * 0.05;`,
  });
}

function carving(word: string, w: number, h: number): THREE.Mesh {
  const map = canvasTex(1024, 256, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    c.fillStyle = 'rgba(40,30,22,0.78)';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = fontCss('Cormorant-600', 190);
    (c as any).letterSpacing = '22px';
    c.fillText(word, cw / 2, ch / 2 + 10);
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.name = 'carving_' + word.toLowerCase();
  m.userData.fx_entity = 'p7.carving_' + word.toLowerCase();
  return m;
}

export default defineScene({
  id: 'p7_stairs',
  assets: { man: { asset: 'child_lock_lab/mannequin', role: 'hero_subject' } },

  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.05;
    cam.far = 300;
    const fogC = new THREE.Color(0.2, 0.21, 0.24);
    s.background = fogC;
    s.fog = new THREE.FogExp2(fogC, 0.022);
    s.environment = panelEnv(r, [
      { pos: [0, 12, -40], size: [20, 10], color: kelvin(3600), intensity: 1.4 },
      { pos: [0, 30, 0], size: [40, 40], color: kelvin(7000), intensity: 0.5 },
    ], new THREE.Color(0.32, 0.31, 0.3), new THREE.Color(0.3, 0.26, 0.22));
    s.environmentIntensity = 0.6;

    // ---- ground: a wide dusty plain fading into fog
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), surface(new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 1 }), {
      key: 'p7ground',
      body: `float n = clfbm(P * 0.15); float f = clfbm(P * 2.5); tint = vec3(mix(0.8, 1.1, n) * mix(0.9, 1.05, f)); rough = 0.0;`,
    }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    s.add(ground);

    // ---- the staircase (worn sandstone blocks) and the too-high landing
    const stoneA = sandstone('p7stoneA', 1.0), stoneB = sandstone('p7stoneB', 0.93);
    for (let i = 0; i < NSTEP; i++) {
      const h = RISE * (i + 1);
      const g = new RoundedBoxGeometry(WIDTH, h, RUN + 0.02, 3, 0.06);
      const m = new THREE.Mesh(g, i % 2 ? stoneA : stoneB);
      m.position.set(0, h / 2, -RUN * i - RUN / 2);
      m.castShadow = m.receiveShadow = true;
      m.name = `step_${i}`;
      m.userData.fx_entity = `p7.step_${i}`;
      s.add(m);
    }
    const landing = new THREE.Mesh(new RoundedBoxGeometry(WIDTH + 1.0, LAND, 7.0, 3, 0.08), stoneA);
    landing.position.set(0, LAND / 2, ZTOP - 3.5);
    landing.castShadow = landing.receiveShadow = true;
    landing.name = 'landing';
    landing.userData.fx_entity = 'p7.landing';
    s.add(landing);
    // carvings on the last three risers: the controls we did get
    const words = ['REFLEX', 'BREATH', 'BLADDER'];
    words.forEach((w, k) => {
      const i = NSTEP - 3 + k;
      const c = carving(w, 3.2, 0.8);
      c.position.set(0, RISE * i + RISE / 2, -RUN * i + 0.012);
      s.add(c);
    });

    // ---- the door: a freestanding stone frame on the landing, leaf ajar, warm light behind
    const wallMat = sandstone('p7wall', 0.88);
    const DW = 1.7, DH = 3.4, WW = 6.4, WH = 6.2, WT = 0.9;
    const yb = LAND;
    for (const [w, h, x, y] of [[(WW - DW) / 2, WH, -(WW + DW) / 4, WH / 2], [(WW - DW) / 2, WH, (WW + DW) / 4, WH / 2], [DW, WH - DH, 0, DH + (WH - DH) / 2]] as number[][]) {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w!, h!, WT, 3, 0.05), wallMat);
      m.position.set(x!, yb + y!, DOOR_Z);
      m.castShadow = m.receiveShadow = true;
      s.add(m);
    }
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DW * 0.98, DH * 0.99, 0.1), new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.7 }));
    leaf.geometry.translate(DW / 2, 0, 0);
    leaf.position.set(-DW / 2, yb + DH / 2, DOOR_Z - WT / 2 + 0.05);
    leaf.rotation.y = -0.75;
    leaf.castShadow = true;
    s.add(leaf);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(DW * 1.6, DH * 1.4), new THREE.MeshBasicMaterial({ color: kelvin(3200).multiplyScalar(9), fog: false }));
    glow.position.set(0, yb + DH / 2, DOOR_Z - WT / 2 - 0.8);
    s.add(glow);
    const doorLight = new THREE.SpotLight(kelvin(3200), 1600, 60, 0.42, 0.55, 2);
    doorLight.position.set(0, yb + DH * 0.55, DOOR_Z - 2.5);
    doorLight.target.position.set(0, TOP - 1.0, ZTOP + 6);
    doorLight.castShadow = true;
    doorLight.shadow.mapSize.set(2048, 2048);
    doorLight.shadow.bias = -0.0004;
    s.add(doorLight, doorLight.target);

    // ---- low sun from behind-left (long step shadows toward camera), cool sky fill
    const sun = new THREE.DirectionalLight(kelvin(3300), 2.2);
    sun.position.set(-40, 14, -18);
    sun.target.position.set(0, 4, -8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    const sc = sun.shadow.camera;
    sc.left = -25; sc.right = 25; sc.top = 25; sc.bottom = -25; sc.near = 1; sc.far = 120;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    s.add(sun, sun.target);
    s.add(new THREE.HemisphereLight(new THREE.Color(0.35, 0.42, 0.55), new THREE.Color(0.2, 0.16, 0.12), 0.55));

    // ---- YOU, on the top step, looking up at the wall
    const man = ctx.asset('man');
    remap(man.root, { Wood: woodMat(new THREE.Color(0.66, 0.45, 0.27), 'p7wood'), Joint: woodMat(new THREE.Color(0.4, 0.25, 0.14), 'p7joint') });
    shadows(man.root, true, true);
    man.root.position.set(0.6, TOP, ZTOP + 0.45);
    man.root.rotation.y = Math.PI;
    man.part('head').rotation.x = -0.45;
    man.part('neck').rotation.x = -0.15;
    man.part('upperarm_L').rotation.set(-0.08, 0, -0.06);
    man.part('upperarm_R').rotation.set(-2.6, 0, 0.12);
    man.part('forearm_R').rotation.set(-0.25, 0, 0);
    man.part('hand_R').rotation.set(-0.2, 0, 0);

    // ---- dust in the light (closed-form drift)
    const NDUST = 900;
    const base = new Float32Array(NDUST * 3);
    let seed = 7;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < NDUST; i++) {
      base[i * 3] = (rnd() - 0.5) * 6;
      base[i * 3 + 1] = TOP - 2 + rnd() * 7;
      base[i * 3 + 2] = ZTOP + 4 - rnd() * 8;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.Float32BufferAttribute(base.slice(), 3));
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: kelvin(3400).multiplyScalar(1.6), size: 0.025, sizeAttenuation: true, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.add(dust);
    ST.set(ctx, { dust, dustBase: base, doorLight });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    const man = ctx.asset('man');
    // tiny idle: breathing sway, the reaching hand drifting along the wall
    man.part('torso').rotation.x = -0.05 + Math.sin(t * 1.3) * 0.012;
    man.part('upperarm_R').rotation.x = -2.6 + Math.sin(t * 0.7) * 0.05;
    const pa = st.dust.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const bx = st.dustBase[i * 3]!, by = st.dustBase[i * 3 + 1]!, bz = st.dustBase[i * 3 + 2]!;
      pa.setXYZ(i, bx + Math.sin(t * 0.3 + i) * 0.15, by + Math.sin(t * 0.21 + i * 1.7) * 0.2 + t * 0.03, bz + Math.cos(t * 0.27 + i * 0.6) * 0.15);
    }
    pa.needsUpdate = true;

    // camera: low at the base looking up, crane up the flight, then swing to 3/4 profile to show the gap
    const k1 = seg(t, 0, 5.0), k2 = seg(t, 4.0, 9.2);
    const p1 = path3([[1.6, 1.0, 7.0], [2.2, 3.2, 2.0], [3.0, 5.6, -3.5]], k1);
    const p2 = path3([[3.0, 5.6, -3.5], [6.0, 7.6, -4.6], [7.2, 8.7, -4.4]], k2);
    const pos: V3 = k2 > 0 ? p2 : p1;
    const g1 = path3([[0, 5.0, -8], [0, 7.2, -11], [0.2, 8.3, -13]], k1);
    const g2 = path3([[0.2, 8.3, -13], [0.5, 8.5, -12.6], [0.5, 8.6, -12.4]], k2);
    const tgt: V3 = k2 > 0 ? g2 : g1;
    const creep = easeOut(t, 9.0, DESIGN, 1.6) * 0.06;
    const hh = handheld(t, 0.03, 0.35);
    const pc: V3 = [pos[0] + (tgt[0] - pos[0]) * creep + hh[0], pos[1] + (tgt[1] - pos[1]) * creep + hh[1], pos[2] + (tgt[2] - pos[2]) * creep + hh[2]];
    const lens = 24 + 10 * k2;
    aim(ctx, f, pc, tgt, lens, 0.0);

    ctx.flush(out, true);
    const door = new THREE.Vector3(0, LAND + 1.7, DOOR_Z).project(ctx.threeCam);
    const fd = new THREE.Vector3(...pc).distanceTo(new THREE.Vector3(0.6, TOP + 1.0, ZTOP + 0.45));
    // open bright (the light-wipe seam lands here) and settle
    const open = 1 - easeOut(t, 0, 1.4, 2);
    return beatPost(ctx, f, {
      exposure: 1.0 + 0.8 * open,
      bloom: 0.3 + 0.5 * open,
      bloomThreshold: 1.2,
      halation: 0.25,
      vignette: 0.35,
      grain: 0.045,
      ca: 0.6,
      toneMap: 'agx',
      depthFocusDist: fd,
      depthAperture: 6 + 6 * k2,
      depthDof: { enabled: true, near: 0.05, far: 300, maxRadius: 14, blades: 7 },
      volumetric: 0.4,
      volumetricLightPos: [clamp(door.x * 0.5 + 0.5, -0.5, 1.5), clamp(door.y * 0.5 + 0.5, -0.5, 1.5)],
      volumetricSteps: 24,
      volumetricDecay: 0.95,
      grade: { lift: [0.006, 0.006, 0.01], gamma: 0.96, gain: [1.04, 1.0, 0.95], saturation: 0.95 },
    });
  },
});
