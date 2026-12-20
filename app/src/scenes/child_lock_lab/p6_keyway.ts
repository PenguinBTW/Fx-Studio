// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// P6 "The Keyway" (high-key lightbox cutaway): a clear-acrylic practice lock on a light table.
// The PANIC key goes in: the pins stop at the wrong heights, the plug jiggles, nothing. The TOXIN key
// goes in: every pin stack lands exactly on the shear line, the plug turns, the cam trips a red flag.
// One specific input, no false positives. Pin heights are read off the key's bitting in closed form.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { clamp } from '../../engine/util';
import { kelvin, tau, seg, easeOut, easeIn, spring, impulse, handheld, aim, panelEnv, enableShadows, canvasTex, fontCss, type3D, type V3, beatPost } from './lib/kit';

const DESIGN = 10.2;
const PLUG_Y = 0.02, PLUG_R = 0.0135;
const SHEAR = PLUG_Y + PLUG_R; // 0.0335
const PIN_X = [0.034, 0.017, 0.0, -0.017, -0.034];
const PIN_R = 0.0021;
const CH_TOP = 0.066;
const KEY_BOTTOM = 0.0095;
const TOXIN = [0.0185, 0.0235, 0.017, 0.0225, 0.0195];
const PANIC = [0.0225, 0.0175, 0.0235, 0.018, 0.0215];
const KEYPIN = TOXIN.map((h) => SHEAR - h);
const DRIVER = 0.0085;
const FACE_X = 0.058; // keyway entrance

/** Top edge of a key blade (key-local x, 0 = shoulder at the lock face, negative toward the tip). */
function keyTop(bits: number[], xl: number): number {
  if (xl > 0) return 0.0255;
  const tip = -0.105;
  if (xl < tip) return -1;
  let h = 0.0255;
  for (let i = 0; i < 5; i++) {
    const cx = PIN_X[i]! - FACE_X; // cut centre in key coords when fully inserted
    const d = Math.abs(xl - cx);
    const flat = 0.0015;
    const cut = bits[i]! + Math.max(0, d - flat) * 1.0; // 45-degree flanks
    h = Math.min(h, cut);
  }
  // tip ramp
  const tipRamp = KEY_BOTTOM + 0.004 + (xl - tip) * 0.6;
  return Math.min(h, Math.max(KEY_BOTTOM + 0.004, tipRamp));
}

function keyGeometry(bits: number[]): THREE.BufferGeometry {
  const sh = new THREE.Shape();
  const tip = -0.105;
  sh.moveTo(0.004, KEY_BOTTOM);
  sh.lineTo(tip + 0.003, KEY_BOTTOM);
  for (let i = 0; i <= 240; i++) {
    const x = tip + 0.003 + (i / 240) * (0.004 - tip - 0.003);
    sh.lineTo(x, keyTop(bits, x));
  }
  sh.lineTo(0.004, KEY_BOTTOM);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0026, bevelEnabled: true, bevelThickness: 0.0003, bevelSize: 0.0002, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -0.0013);
  return g;
}

function bowGeometry(): THREE.BufferGeometry {
  const sh = new THREE.Shape();
  const x0 = 0.004, x1 = 0.045, y0 = 0.004, y1 = 0.036, r = 0.008;
  sh.moveTo(x0, y0 + r);
  sh.lineTo(x0, y1 - r); sh.quadraticCurveTo(x0, y1, x0 + r, y1);
  sh.lineTo(x1 - r, y1); sh.quadraticCurveTo(x1, y1, x1, y1 - r);
  sh.lineTo(x1, y0 + r); sh.quadraticCurveTo(x1, y0, x1 - r, y0);
  sh.lineTo(x0 + r, y0); sh.quadraticCurveTo(x0, y0, x0, y0 + r);
  const hole = new THREE.Path();
  hole.absarc(x1 - 0.008, (y0 + y1) / 2, 0.0035, 0, Math.PI * 2, true);
  sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0034, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 3, curveSegments: 16 });
  g.translate(0, 0, -0.0017);
  return g;
}

function springGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const turns = 9, steps = 360;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * PIN_R * 0.85, i / steps, Math.sin(a) * PIN_R * 0.85));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 720, 0.00028, 6, false);
}

interface Rig {
  plug: THREE.Group; keyA: THREE.Group; keyB: THREE.Group;
  keypins: THREE.Mesh[]; drivers: THREE.Mesh[]; springs: THREE.Mesh[];
  cam: THREE.Mesh; flag: THREE.Group; table: THREE.MeshBasicMaterial;
}
const ST = new WeakMap<SceneContext, Rig>();

export default defineScene({
  id: 'p6_keyway',

  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.005;
    cam.far = 20;
    s.background = new THREE.Color(0.16, 0.17, 0.19);
    s.environment = panelEnv(r, [
      { pos: [0, 2.5, 0.2], size: [3, 3], color: kelvin(6000), intensity: 1.6 },
      { pos: [0, -1.0, 0], size: [4, 4], color: kelvin(6200), intensity: 1.8, lookAt: [0, 0, 0] },
      { pos: [2.2, 0.4, 1.2], size: [0.6, 1.8], color: kelvin(6500), intensity: 2.4 },
      { pos: [-2.2, 0.6, 1.0], size: [0.6, 1.8], color: kelvin(5600), intensity: 1.6 },
    ], new THREE.Color(0.38, 0.39, 0.41), new THREE.Color(0.9, 0.9, 0.9));
    s.environmentIntensity = 1.0;

    // ---- the light table: glowing opal surface, a seamless white sweep behind
    const tableMat = new THREE.MeshBasicMaterial({ color: kelvin(6200).multiplyScalar(1.0) });
    const table = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), tableMat);
    table.rotation.x = -Math.PI / 2;
    s.add(table);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.03, 1.06), new THREE.MeshStandardMaterial({ color: 0xe6e6e4, roughness: 0.4 }));
    frame.position.y = -0.0155;
    s.add(frame);
    const sweep = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.15, 0.16, 0.18) }));
    sweep.position.set(0, 1.0, -1.2);
    s.add(sweep);

    // ---- clear acrylic housing with drilled chambers and a printed shear line
    const acrylic = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transmission: 1, thickness: 0.035, ior: 1.49, clearcoat: 1, clearcoatRoughness: 0.03, attenuationColor: new THREE.Color(0.92, 0.97, 1.0), attenuationDistance: 0.4, envMapIntensity: 1.4 });
    const hw = 0.13, hh = 0.075, hd = 0.042;
    const body = new THREE.Mesh(roundedBox(hw, hh, hd, 0.006), acrylic);
    body.position.set(0, hh / 2, 0);
    body.name = 'acrylic_housing';
    body.userData.fx_entity = 'p6.acrylic_housing';
    s.add(body);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry, 35), new THREE.LineBasicMaterial({ color: new THREE.Color(0.16, 0.18, 0.2), transparent: true, opacity: 0.55 }));
    edges.position.copy(body.position);
    s.add(edges);
    const bore = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, transmission: 1, thickness: 0.002, ior: 1.3, transparent: true, opacity: 0.6 });
    for (const x of PIN_X) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(PIN_R * 1.15, PIN_R * 1.15, CH_TOP - SHEAR + 0.002, 24, 1, true), bore);
      c.position.set(x, (CH_TOP + SHEAR) / 2, 0);
      s.add(c);
    }
    const plugBore = new THREE.Mesh(new THREE.CylinderGeometry(PLUG_R * 1.03, PLUG_R * 1.03, hw - 0.004, 48, 1, true), bore);
    plugBore.rotation.z = Math.PI / 2;
    plugBore.position.set(0, PLUG_Y, 0);
    s.add(plugBore);
    const shear = canvasTex(2048, 64, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#d2261a';
      for (let x = 0; x < w; x += 44) c.fillRect(x, h / 2 - 7, 28, 14);
    });
    const shearDecal = new THREE.Mesh(new THREE.PlaneGeometry(hw - 0.006, 0.0052), new THREE.MeshBasicMaterial({ map: shear, transparent: true, depthWrite: false }));
    shearDecal.position.set(0, SHEAR, hd / 2 + 0.0004);
    s.add(shearDecal);

    // ---- brass plug, pins, springs
    const brass = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.66, 0.38, 0.1), roughness: 0.28, metalness: 1 });
    const steel = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.3, 0.32, 0.35), roughness: 0.3, metalness: 1 });
    const plug = new THREE.Group();
    plug.position.set(0, PLUG_Y, 0);
    s.add(plug);
    // plug: cylinder with a keyway slot read as a darker inner face; we see the key through the acrylic
    const plugMesh = new THREE.Mesh(new THREE.CylinderGeometry(PLUG_R, PLUG_R, hw - 0.006, 48), new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.86, 0.62, 0.3), roughness: 0.3, metalness: 1, transparent: true, opacity: 0.32, depthWrite: false }));
    plugMesh.rotation.z = Math.PI / 2;
    plug.add(plugMesh);
    const face = new THREE.Mesh(new THREE.CircleGeometry(PLUG_R, 48), brass);
    face.rotation.y = Math.PI / 2;
    face.position.x = hw / 2 - 0.0025;
    plug.add(face);
    const camLever = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.026, 0.006), brass);
    camLever.geometry.translate(0, 0.013, 0);
    camLever.position.set(-hw / 2 - 0.004, 0, 0);
    plug.add(camLever);
    const keypins: THREE.Mesh[] = [], drivers: THREE.Mesh[] = [], springs: THREE.Mesh[] = [];
    const springGeo = springGeometry();
    PIN_X.forEach((x, i) => {
      const kp = new THREE.Mesh(new THREE.CylinderGeometry(PIN_R, PIN_R, KEYPIN[i]!, 24), brass);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(PIN_R, 0.0018, 24), brass);
      nose.rotation.x = Math.PI;
      nose.position.y = -KEYPIN[i]! / 2 - 0.0009;
      kp.add(nose);
      kp.castShadow = true;
      plug.add(kp);
      keypins.push(kp);
      const dp = new THREE.Mesh(new THREE.CylinderGeometry(PIN_R, PIN_R, DRIVER, 24), steel);
      dp.castShadow = true;
      s.add(dp);
      drivers.push(dp);
      const sp = new THREE.Mesh(springGeo, steel);
      s.add(sp);
      springs.push(sp);
      void x;
    });

    // ---- the two keys: brass blades with bitting, stamped bows
    const mkKey = (bits: number[], word: string) => {
      const g = new THREE.Group();
      const blade = new THREE.Mesh(keyGeometry(bits), brass);
      const bow = new THREE.Mesh(bowGeometry(), brass);
      blade.castShadow = bow.castShadow = true;
      g.add(blade, bow);
      const txt = new THREE.Mesh(type3D(word, { family: 'Archivo-1125-900', height: 0.0058, depth: 0.0005, align: 'center' }), new THREE.MeshStandardMaterial({ color: new THREE.Color(0.05, 0.035, 0.02), roughness: 0.6, metalness: 0.3 }));
      txt.position.set(0.019, 0.0172, 0.0021);
      g.add(txt);
      g.name = 'key_' + word.toLowerCase();
      g.userData.fx_entity = 'p6.key_' + word.toLowerCase();
      return g;
    };
    const keyA = mkKey(PANIC, 'PANIC');
    const keyB = mkKey(TOXIN, 'TOXIN');
    // keys live in plug space (they turn with it); plug space y = world y - PLUG_Y
    keyA.position.y = keyB.position.y = -PLUG_Y;
    plug.add(keyA, keyB);

    // ---- red flag tripped by the cam at the back
    const flag = new THREE.Group();
    flag.position.set(-hw / 2 - 0.012, 0.01, -0.03);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.06, 0.003), steel);
    arm.position.y = 0.03;
    const flagTex = canvasTex(256, 160, (c, w, h) => {
      c.fillStyle = '#d0281c';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.font = fontCss('Archivo-1125-900', 104);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('ACT', w / 2, h / 2 + 6);
    });
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.0175, 0.0012), [
      new THREE.MeshStandardMaterial({ color: 0xd0281c, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0xd0281c, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0xd0281c, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0xd0281c, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0xd0281c, roughness: 0.4 }),
    ]);
    card.position.set(-0.014, 0.052, 0);
    flag.add(arm, card);
    flag.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    s.add(flag);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.012, 16), steel);
    post.position.set(flag.position.x, 0.006, flag.position.z);
    s.add(post);

    // ---- light: the table glows from below; a soft overhead key so brass reads
    const key = new THREE.DirectionalLight(kelvin(5800), 3.0);
    key.position.set(0.3, 1.2, 0.6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera;
    sc.left = -0.2; sc.right = 0.2; sc.top = 0.2; sc.bottom = -0.2; sc.near = 0.5; sc.far = 3;
    key.shadow.radius = 6;
    key.shadow.bias = -0.0002;
    s.add(key);
    s.add(new THREE.HemisphereLight(new THREE.Color(0.95, 0.96, 1.0), new THREE.Color(1.0, 1.0, 1.0), 0.5));
    ST.set(ctx, { plug, keyA, keyB, keypins, drivers, springs, cam: camLever, flag, table: tableMat });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const R = ST.get(ctx)!;

    // key travel: x of the shoulder relative to the lock face (0 = fully home)
    const inA = easeOut(t, 0.25, 1.55, 2.2) * (1 - easeIn(t, 2.55, 3.35, 2));
    const inB = easeOut(t, 3.6, 5.05, 2.4);
    const xA = FACE_X + (1 - inA) * 0.16 + (inA < 0.001 && t > 3 ? 1 : 0);
    const xB = FACE_X + (1 - inB) * 0.16 + (t < 3.5 ? 1 : 0);
    R.keyA.position.x = xA;
    R.keyB.position.x = xB;
    R.keyA.visible = t < 3.5;
    R.keyB.visible = t >= 3.5;
    const bits = t < 3.5 ? PANIC : TOXIN;
    const kx = t < 3.5 ? xA : xB;

    // plug rotation: blocked jiggle for PANIC, a clean quarter turn for TOXIN
    const jig = t > 1.7 && t < 2.5 ? Math.sin((t - 1.7) * 34) * 0.035 * Math.exp(-(t - 1.7) * 1.2) : 0;
    const turn = t > 5.45 ? spring(t, 5.45, 1.6, 0.6) * (Math.PI / 2) : 0;
    R.plug.rotation.x = jig + turn;

    PIN_X.forEach((x, i) => {
      // key-local x under this chamber
      const xl = x - kx;
      const top = keyTop(bits, xl);
      const restBottom = KEY_BOTTOM + 0.002;
      const bottom = Math.max(restBottom, top);
      const kpLen = KEYPIN[i]!;
      // the stack can't go below the shear-line plug edge once the plug turns; keypins ride with the plug
      const kp = R.keypins[i]!;
      kp.position.set(x, bottom - PLUG_Y + kpLen / 2, 0);
      const stackTop = bottom + kpLen;
      // driver sits on the key pin while aligned; after the turn it rests on the plug's outer surface
      const drvBottom = turn > 0.02 ? SHEAR : stackTop;
      const dp = R.drivers[i]!;
      dp.position.set(x, drvBottom + DRIVER / 2, 0);
      const sp = R.springs[i]!;
      const sBottom = drvBottom + DRIVER;
      sp.position.set(x, sBottom, 0);
      sp.scale.y = Math.max(0.002, CH_TOP - sBottom);
    });
    // the flag: the cam lever pushes it over once the plug is past ~45 degrees
    const flagUp = clamp((R.plug.rotation.x - 0.7) / 0.7, 0, 1);
    R.flag.rotation.z = (Math.PI / 2) * (1 - flagUp * flagUp * (3 - 2 * flagUp)) + Math.sin(t * 40) * Math.exp(-(t - 6.3) * 7) * 0.08 * (t > 6.3 ? 1 : 0);
    // the table brightens at the end (luminance carrier for the light-wipe seam)
    const glowUp = easeIn(t, 8.4, DESIGN, 2.2);
    R.table.color.copy(kelvin(6200)).multiplyScalar(1.15 + 2.4 * glowUp);

    // camera: low side-on along the keyway; carries a leftward drift from the whip; pulls back on the trip
    const k3 = seg(t, 6.2, 9.4);
    const drift = (1 - easeOut(t, 0, 1.2, 2)) * 0.05;
    const hh = handheld(t, 0.0012, 0.4);
    const pos: V3 = [0.03 + drift + 0.02 * Math.sin(t * 0.25) - 0.02 * k3 + hh[0], 0.052 + 0.07 * k3 + hh[1], 0.2 + 0.24 * k3 + hh[2]];
    const tgt: V3 = [0.008 - 0.03 * seg(t, 5.3, 6.6) + drift * 0.6, 0.036 + 0.004 * k3, 0];
    const kick = impulse(t, 5.45, 10) * 0.6 + impulse(t, 5.05, 14) * 0.3;
    aim(ctx, f, [pos[0], pos[1] - kick * 0.001, pos[2]], tgt, 55 - 17 * k3);

    ctx.flush(out, true);
    const fd = new THREE.Vector3(...pos).distanceTo(new THREE.Vector3(tgt[0], tgt[1], 0.01));
    return beatPost(ctx, f, {
      exposure: 0.95 + 0.7 * glowUp,
      bloom: 0.2 + 0.6 * glowUp,
      bloomThreshold: 1.3 - 0.6 * glowUp,
      halation: 0.05,
      vignette: 0.12,
      grain: 0.025,
      ca: 0.3,
      toneMap: 'agx',
      depthFocusDist: fd,
      depthAperture: 14,
      depthDof: { enabled: true, near: 0.005, far: 20, maxRadius: 18, blades: 9 },
      grade: { lift: 0.0, gamma: 0.95, saturation: 1.12 },
    });
  },
});

function roundedBox(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const sh = new THREE.Shape();
  const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
  sh.moveTo(x0 + r, y0);
  sh.lineTo(x1 - r, y0); sh.quadraticCurveTo(x1, y0, x1, y0 + r);
  sh.lineTo(x1, y1 - r); sh.quadraticCurveTo(x1, y1, x1 - r, y1);
  sh.lineTo(x0 + r, y1); sh.quadraticCurveTo(x0, y1, x0, y1 - r);
  sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d - 2 * r * 0.6, bevelEnabled: true, bevelThickness: r * 0.6, bevelSize: r * 0.5, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -(d - 2 * r * 0.6) / 2);
  return g;
}
