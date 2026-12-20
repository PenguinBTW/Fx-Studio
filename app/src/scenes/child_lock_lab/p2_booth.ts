// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// P2 "The Booth" (miniature diorama): YOU, a wooden mannequin, pound on the glass of an observation
// booth high above the body's self-running machine hall. The camera pulls back to show how small the
// booth is and how indifferent the machines are. Design length 11 s (accordion-stretched to the entry).
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { clamp } from '../../engine/util';
import {
  kelvin, tau, seg, easeOut, easeIn, impulse, handheld, tremor, aim, path3, enableShadows, panelEnv, surface,
  woodMat, shadows, remap, makeNoise, dataTex, canvasTex, fontCss, type V3, beatPost,
} from './lib/kit';

const DESIGN = 11.0;
const DECK = 7.0;
const MAN_Z = 0.66;
const GLASS_Z = 1.19;
const L1 = 0.277, L2 = 0.242;
// Alternating fists: even = left, odd = right. Frantic, then slowing, then the slump.
const HITS = [0.0, 0.36, 0.7, 1.06, 1.44, 1.86, 2.36];
const SLUMP = 2.75;

// beam engine geometry (matches assets/hall/build.py)
const EX = -6.8, EZ = 7.0;
const PIV: [number, number] = [EX, 6.2];
const ARM = 3.75;
const FW: V3 = [EX + 3.9, 2.6, EZ + 1.05];
const CRANK = 1.3;
const CONROD = 3.55;

function beamAngle(phi: number): number {
  // solve |beamEnd(theta) - crankPin(phi)| = CONROD for theta in [-0.6, 0.6] by bisection (pure f(t))
  const px = FW[0] + CRANK * Math.cos(phi), py = FW[1] + CRANK * Math.sin(phi);
  const g = (th: number) => {
    const ex = PIV[0] + ARM * Math.cos(th), ey = PIV[1] + ARM * Math.sin(th);
    return Math.hypot(ex - px, ey - py) - CONROD;
  };
  let lo = -0.7, hi = 0.7;
  for (let i = 0; i < 32; i++) {
    const m = (lo + hi) / 2;
    if (g(lo) * g(m) <= 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}

/** 0 at contact, 1 at full wind-up, for one arm's hit list. */
function windup(t: number, hits: number[]): number {
  if (t < hits[0]!) return 0.6;
  let i = 0;
  while (i + 1 < hits.length && t >= hits[i + 1]!) i++;
  if (i === hits.length - 1) return clamp(easeOut(t, hits[i]!, hits[i]! + 0.3, 2) * 0.8, 0, 1);
  const a = hits[i]!, b = hits[i + 1]!;
  const s = (t - a) / (b - a);
  return s < 0.62 ? easeOut(s, 0, 0.62, 2) : 1 - easeIn(s, 0.62, 1, 2.2);
}

const ST = new WeakMap<SceneContext, { lampMats: THREE.MeshBasicMaterial[]; lampPhase: number[] }>();

/** Front booth pane, built in code for clean UVs: dust plus greasy fist smudges where YOU keeps hitting it. */
function frontGlass(): THREE.Mesh {
  const nz = makeNoise(7);
  const spots: [number, number, number][] = [[0.43, 0.33, 1], [0.57, 0.33, 1], [0.425, 0.36, 0.7], [0.575, 0.3, 0.7], [0.415, 0.3, 0.5], [0.585, 0.36, 0.5]];
  const dirt = (u: number, v: number) => {
    let a = 0.015 + 0.06 * Math.pow(nz.fbm(u * 14, v * 8, 4), 3) + 0.03 * (1 - v);
    for (const [cx, cy, k] of spots) {
      const d = Math.hypot((u - cx) * 3.13, (v - cy) * 1.73);
      a += k * Math.max(0, 1 - d / 0.11) * (0.25 + 0.45 * nz.fbm(u * 90, v * 60, 3));
    }
    return Math.min(1, a);
  };
  const alpha = dataTex(1024, 576, (u, v) => dirt(u, 1 - v));
  const rough = dataTex(512, 288, (u, v) => 0.05 + 0.7 * dirt(u, 1 - v));
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, roughnessMap: rough, metalness: 0, transparent: true, opacity: 0.7, alphaMap: alpha, envMapIntensity: 2.6, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.13, 1.73), mat);
  m.position.set(0, DECK + 0.9 + 0.035 + 1.73 / 2, GLASS_Z);
  m.name = 'booth_glass_front';
  m.userData.fx_entity = 'hall.booth_glass_front';
  return m;
}

/** Zoo-style stencil on the outside of the pane: PLEASE DO NOT TAP ON THE GLASS (while YOU pounds on it). */
function glassDecal(): THREE.Mesh {
  const tex = canvasTex(2048, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#f4f1ea';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let px = 130;
    c.font = fontCss('Archivo-1125-700', px);
    while (c.measureText('PLEASE DO NOT TAP ON THE GLASS').width > w * 0.94 && px > 20) { px -= 2; c.font = fontCss('Archivo-1125-700', px); }
    c.fillText('PLEASE DO NOT TAP ON THE GLASS', w / 2, h / 2 + 4);
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.11),
    new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0.22, 0.21, 0.2), transparent: true, roughness: 0.55, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
  m.position.set(0.3, DECK + 1.27, GLASS_Z + 0.003);
  m.name = 'glass_decal';
  m.userData.fx_entity = 'hall.glass_decal';
  return m;
}

const sideGlass = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.08, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide });

export default defineScene({
  id: 'p2_booth',
  assets: { hall: { asset: 'child_lock_lab/hall' }, man: { asset: 'child_lock_lab/mannequin', role: 'hero_subject' } },

  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.05;
    cam.far = 200;

    const fogC = new THREE.Color(0.05, 0.062, 0.078);
    s.fog = new THREE.FogExp2(fogC, 0.022);
    s.background = fogC;
    s.environment = panelEnv(r, [
      { pos: [0, 14, -40], size: [60, 14], color: kelvin(8500), intensity: 2.2 },
      { pos: [0, 9, -3], size: [3, 2], color: kelvin(2700), intensity: 3.0 },
      { pos: [-7, 12, 7], size: [1.5, 1.5], color: kelvin(2300), intensity: 1.5 },
      { pos: [7, 12, 6], size: [1.5, 1.5], color: kelvin(2300), intensity: 1.5 },
      { pos: [-6, 16, 40], size: [26, 5], color: kelvin(9000), intensity: 0.9 },
      { pos: [2, 13.5, 13], size: [1.2, 1.2], color: kelvin(2300), intensity: 7 },
    ], new THREE.Color(0.012, 0.014, 0.018), new THREE.Color(0.02, 0.02, 0.02));
    s.environmentIntensity = 0.55;

    // ---- materials: world-space grime so every painted surface has wear and roughness breakup
    const grime = (base: THREE.MeshStandardMaterial, key: string, amt = 1) =>
      surface(base, {
        key,
        body: `
          float n = clfbm(P * 1.7);
          float m = clfbm(P * 9.0 + 3.1);
          float drip = clfbm(vec3(P.x * 6.0, P.y * 0.6, P.z * 6.0));
          tint = vec3(mix(0.72, 1.08, n)) * mix(1.0, 0.8, smoothstep(0.55, 0.8, drip) * ${amt.toFixed(2)});
          rough = (m - 0.5) * 0.35 * ${amt.toFixed(2)};`,
      });
    const hall = ctx.asset('hall');
    const std = (c: THREE.ColorRepresentation, rough: number, metal: number) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
    remap(hall.root, {
      Steel: grime(std(0x5a5e62, 0.5, 0.85), 'p2steel'),
      PaintGreen: grime(std(0x2c4a40, 0.62, 0.1), 'p2paint'),
      PaintDark: grime(std(0x16181a, 0.6, 0.25), 'p2dark'),
      PaintRed: grime(std(0x8a1408, 0.45, 0.1), 'p2red', 0.5),
      Brass: grime(std(0xb08038, 0.32, 1.0), 'p2brass', 0.6),
      Concrete: grime(std(0x5d5c59, 0.92, 0.0), 'p2conc', 1.4),
      Leather: grime(std(0x3a2416, 0.7, 0.0), 'p2leather'),
      Plate: grime(std(0xc9c4b6, 0.38, 0.85), 'p2plate', 0.4),
      Ink: std(0x0b0b0b, 0.7, 0.0),
      Cable: std(0x0a0a0a, 0.5, 0.0),
      Glass: sideGlass(),
      Window: new THREE.MeshBasicMaterial({ color: kelvin(8500).multiplyScalar(0.95), fog: true }),
      LampWarm: new THREE.MeshBasicMaterial({ color: kelvin(2700).multiplyScalar(7) }),
    });
    const lampMats: THREE.MeshBasicMaterial[] = [];
    const lampPhase: number[] = [];
    ST.set(ctx, { lampMats, lampPhase });
    let li = 0;
    hall.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mn = (m.material as THREE.Material).name;
      if (/LampGreen|LampAmber/.test(mn)) {
        const col = /Green/.test(mn) ? new THREE.Color(0.25, 1.0, 0.4) : new THREE.Color(1.0, 0.5, 0.12);
        const mat = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(5) });
        mat.userData = { base: col };
        m.material = mat;
        lampMats.push(mat);
        lampPhase.push((li++ * 0.618) % 1);
      }
    });
    shadows(hall.root, true, true);
    hall.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && /glass|win/.test(m.name)) m.castShadow = false;
      if (m.isMesh && /^glass_f/.test(m.name)) m.visible = false;
    });
    s.add(frontGlass(), glassDecal());

    // ---- the mannequin
    const man = ctx.asset('man');
    remap(man.root, { Wood: woodMat(new THREE.Color(0.66, 0.45, 0.27), 'p2wood'), Joint: woodMat(new THREE.Color(0.4, 0.25, 0.14), 'p2joint') });
    shadows(man.root, true, true);
    man.root.position.set(0, DECK, MAN_Z);

    // ---- floor: poured concrete with wet patches that pick up the window light
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(56, 60),
      surface(new THREE.MeshStandardMaterial({ color: 0x333331, roughness: 0.85, metalness: 0 }), {
        key: 'p2floor',
        body: `
          float n = clfbm(P * 0.35);
          float fine = clfbm(P * 6.0);
          float wet = smoothstep(0.6, 0.7, clfbm(P * 0.3 + 7.0)) * 0.7;
          float seam = 1.0 - smoothstep(0.0, 0.03, abs(fract(P.x / 4.0) - 0.5) * 2.0 - 0.96) * 0.0;
          float joint = max(1.0 - smoothstep(0.0, 0.025, abs(fract(P.x / 6.0 + 0.5) - 0.5)), 1.0 - smoothstep(0.0, 0.025, abs(fract(P.z / 6.0 + 0.5) - 0.5)));
          tint = vec3(mix(0.75, 1.05, n) * mix(1.0, 0.9, fine)) * mix(1.0, 0.6, wet) * (1.0 - joint * 0.45) * seam;
          rough = -wet * 0.55 + (fine - 0.5) * 0.15;`,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 18);
    floor.receiveShadow = true;
    s.add(floor);

    // ---- hanging enamel lamps over the machines (motivated warm practicals)
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x2a3a33, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });
    const bulbMat = new THREE.MeshBasicMaterial({ color: kelvin(2300).multiplyScalar(14) });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 });
    for (const [x, y, z, k] of [[EX, 11.5, EZ + 0.4, 1], [6.9, 10.8, 6.6, 1], [0, 13.5, 13, 0.6], [-14, 12.5, 4, 0.5], [14, 12.5, 4, 0.5]] as [number, number, number, number][]) {
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.55, 40, 1, true), shadeMat);
      shade.position.set(x, y + 0.2, z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 10), bulbMat);
      bulb.position.set(x, y - 0.02, z);
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 23.2 - y, 6), cableMat);
      cable.position.set(x, (23.2 + y) / 2 + 0.25, z);
      s.add(shade, bulb, cable);
      const sp = new THREE.SpotLight(kelvin(2300), 190 * k, 30, 0.62, 0.7, 2);
      sp.position.set(x, y - 0.1, z);
      sp.target.position.set(x, 0, z);
      sp.castShadow = k >= 1;
      sp.shadow.mapSize.set(1024, 1024);
      sp.shadow.bias = -0.0004;
      s.add(sp, sp.target);
    }

    // ---- window light (cool, from behind) and booth practical (warm, inside)
    const sun = new THREE.DirectionalLight(kelvin(8000), 1.6);
    sun.position.set(-8, 30, -40);
    sun.target.position.set(2, 0, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    const sc = sun.shadow.camera;
    sc.left = -32; sc.right = 32; sc.top = 32; sc.bottom = -32; sc.near = 1; sc.far = 120;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.02;
    s.add(sun, sun.target);

    const booth = new THREE.SpotLight(kelvin(2700), 26, 9, 1.2, 0.8, 2);
    booth.position.set(0, DECK + 2.5, 0.1);
    booth.target.position.set(0, DECK, 0.4);
    booth.castShadow = true;
    booth.shadow.mapSize.set(1024, 1024);
    booth.shadow.bias = -0.0005;
    s.add(booth, booth.target);
    const boothFill = new THREE.PointLight(kelvin(2900), 3.2, 6, 2);
    boothFill.position.set(0.6, DECK + 1.6, 1.0);
    s.add(boothFill);
    s.add(new THREE.HemisphereLight(new THREE.Color(0.25, 0.3, 0.38), new THREE.Color(0.06, 0.05, 0.04), 0.35));
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const hall = ctx.asset('hall');
    const man = ctx.asset('man');

    // ---- the heart keeps beating (beam engine) and the lungs keep breathing (bellows), regardless
    const phi = t * 1.15 * Math.PI * 2 + 0.6;
    const th = beamAngle(phi);
    hall.part('flywheel').rotation.z = phi;
    hall.part('beam').rotation.z = th;
    const leftY = PIV[1] - ARM * Math.sin(th);
    hall.part('rod').position.y = leftY + 0.1;
    const pin = new THREE.Vector3(FW[0] + CRANK * Math.cos(phi), FW[1] + CRANK * Math.sin(phi), FW[2] - 0.45);
    const end = new THREE.Vector3(PIV[0] + ARM * Math.cos(th), PIV[1] + ARM * Math.sin(th), EZ + 0.1);
    const con = hall.part('conrod');
    con.position.copy(pin);
    const dir = end.clone().sub(pin);
    con.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    con.scale.set(1, dir.length() / 3.0, 1);
    const breath = 0.5 - 0.5 * Math.cos(t * 0.3 * Math.PI * 2);
    const sy = 0.78 + 0.36 * breath;
    hall.part('bellows').scale.y = sy;
    hall.part('bellows_top').position.y = 0.9 + 2.4 * sy - 0.0;
    const { lampMats, lampPhase } = ST.get(ctx)!;
    for (let i = 0; i < lampMats.length; i++) {
      const m = lampMats[i]!;
      const ph = lampPhase[i]!;
      const on = Math.sin((t * (0.6 + ph * 1.4) + ph) * Math.PI * 2) > -0.2 ? 1 : 0.15;
      m.color.copy(m.userData.base).multiplyScalar(2.2 * on);
    }

    // ---- YOU: pounding the glass, then slumping against it
    const L = HITS.filter((_, i) => i % 2 === 0);
    const R = HITS.filter((_, i) => i % 2 === 1);
    const slump = seg(t, SLUMP, SLUMP + 1.3);
    const lean = 0.08 + 0.05 * Math.sin(t * 9) * (1 - slump) + slump * 0.26;
    man.part('torso').rotation.x = lean;
    man.part('pelvis').rotation.x = 0.02;
    man.part('head').rotation.x = 0.12 + slump * 0.32 + 0.06 * Math.sin(t * 7.3) * (1 - slump);
    man.part('neck').rotation.x = 0.05 + slump * 0.15;
    man.root.updateMatrixWorld(true);
    const torso = man.part('torso');
    for (const [side, hits, sx] of [['L', L, 1], ['R', R, -1]] as [string, number[], number][]) {
      const w = windup(t, hits) * (1 - slump);
      // wrist path (world): palm flat on the glass (fingers up) <-> pulled back for the next slap
      const contact = new THREE.Vector3(sx * 0.22, DECK + 1.47, GLASS_Z - 0.03);
      const wind = new THREE.Vector3(sx * 0.25, DECK + 1.55, GLASS_Z - 0.2);
      const rest = new THREE.Vector3(sx * 0.27, DECK + 1.4, GLASS_Z - 0.03);
      const fist = contact.clone().lerp(wind, w);
      fist.z += Math.sin(w * Math.PI) * 0.03;
      fist.lerp(rest, slump);
      // analytic two-bone IK in the torso's sagittal plane
      const ua = man.part('upperarm_' + side);
      const loc = torso.worldToLocal(fist.clone()).sub(ua.position);
      const dy = loc.y, dz = loc.z;
      const r = Math.min(L1 + L2 - 1e-3, Math.max(0.08, Math.hypot(dy, dz)));
      const phi = Math.atan2(dz, -dy);
      const alpha = Math.acos(clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1));
      const e = Math.acos(clamp((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1));
      const aUp = -(phi - alpha), aFore = -(Math.PI - e);
      ua.rotation.set(aUp, 0, -sx * Math.atan2(loc.x, Math.max(0.05, r)) * 0.6);
      man.part('forearm_' + side).rotation.set(aFore, 0, 0);
      // palm flat to the glass: fingers straight up in the torso frame (total -PI), tilted back while winding up
      man.part('hand_' + side).rotation.set(-Math.PI - aUp - aFore + 0.5 * w - lean, sx * 0.1, 0);
    }
    man.part('thigh_L').rotation.x = 0.06;
    man.part('thigh_R').rotation.x = -0.12;
    man.part('shin_R').rotation.x = 0.16;

    // ---- camera: low CU looking up at the fists on the glass, then the pull-back crane that shows how
    // small the booth is, then the indifferent wide with a tilt-shift focus on the booth.
    let shake = 0;
    for (const h of HITS) shake += impulse(t, h, 14) * (t < SLUMP + 0.4 ? 1 : 0);
    const pull = seg(t, 3.1, 8.6);
    const pe = pull * pull * (1.35 - 0.35 * pull);
    const pos = path3([
      [1.0, DECK + 1.5, 2.55],
      [1.5, DECK + 1.35, 5.0],
      [0.9, DECK - 0.5, 10.5],
      [0.4, 3.2, 16.0],
      [-0.2, 2.9, 20.0],
    ], pe);
    const tgt = path3([
      [0.0, DECK + 1.45, 1.05],
      [0.0, DECK + 1.3, 0.6],
      [0.0, DECK + 0.4, 0.0],
      [0.0, DECK - 0.6, 0.0],
      [0.1, DECK - 1.0, 0.0],
    ], pe);
    const drift = easeOut(t, 8.4, DESIGN, 2);
    pos[0] += -0.9 * drift;
    pos[1] += -0.2 * drift;
    pos[2] += 1.0 * drift;
    pos[2] += 0.12 * easeOut(t, 0, 3.1, 2) - 0.12;
    const hh = handheld(t, 0.008 + 0.04 * pull, 0.55);
    const tr = tremor(t, 0.0035 * shake);
    const p: V3 = [pos[0] + hh[0] + tr[0], pos[1] + hh[1] + tr[1] - 0.005 * shake, pos[2] + hh[2]];
    const tg = tgt;
    const lens = 46 - 15 * easeOut(t, 3.4, 8.6, 2);
    const focusOn = new THREE.Vector3(0, DECK + 1.56, GLASS_Z - 0.05).lerp(new THREE.Vector3(0, DECK + 1.0, 0.3), seg(t, 3.2, 5.2));
    const aperture = 11 + 5 * easeOut(t, 6.0, 9.5, 2);
    const dbg = ctx.sceneCtx.params.debugCam as string | undefined;
    if (dbg === 'side') aim(ctx, f, [3.2, DECK + 1.4, 0.9], [0, DECK + 1.3, 0.9], 35);
    else if (dbg === 'front') aim(ctx, f, [0, DECK + 1.4, 4.0], [0, DECK + 1.3, 0.9], 35);
    else aim(ctx, f, p, tg, lens);

    ctx.flush(out, true);

    // focus: the fists on the glass, then the booth all the way back (tilt-shift miniature at the end)
    const fd = new THREE.Vector3(...p).distanceTo(focusOn);
    const winScreen = new THREE.Vector3(0, 16, -6.5).project(ctx.threeCam);
    return beatPost(ctx, f, {
      exposure: 1.0,
      bloom: 0.22,
      bloomThreshold: 1.2,
      halation: 0.25,
      vignette: 0.42,
      grain: 0.045,
      ca: 0.8,
      toneMap: 'agx',
      depthFocusDist: fd,
      depthAperture: aperture,
      depthDof: { enabled: true, near: 0.05, far: 200, maxRadius: 18, blades: 7 },
      volumetric: 0.03 + 0.05 * easeOut(t, 4.0, 9.0, 2),
      volumetricDecay: 0.9,
      volumetricLightPos: [clamp(winScreen.x * 0.5 + 0.5, -0.5, 1.5), clamp(winScreen.y * 0.5 + 0.5, -0.5, 1.5)],
      volumetricSteps: 24,
      grade: { lift: [0.004, 0.006, 0.01], gamma: 1.02, gain: [1.02, 1.0, 0.97], saturation: 0.92 },
    });
  },
});
