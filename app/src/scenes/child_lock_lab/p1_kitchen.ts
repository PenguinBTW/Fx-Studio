// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// P1 "2 A.M." (night macro realism): an empty tumbler on a stone counter, lit only by an open fridge.
// The dolly drifts right and racks focus to the bottle beside it: BLEACH. The push-in ends on the
// child-resistant cap ("PUSH DOWN & TURN"). The bottle had a child lock. So do you. Design 10.8 s.
// All geometry is parametric (lathe/superellipse) so the label and cap UVs are exact.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { clamp } from '../../engine/util';
import { kelvin, tau, seg, easeOut, easeIn, handheld, aim, path3, enableShadows, panelEnv, surface, canvasTex, fontCss, makeNoise, dataTex, type V3, beatPost } from './lib/kit';

const DESIGN = 10.8;
const GLASS: V3 = [0, 0, 0.06];
const BOTTLE: V3 = [0.37, 0, -0.03];
const BH = 0.255; // bottle body+neck height (cap above)

/** Bottle radii (half-width x, half-depth z) and superellipse exponent at height y. */
function bottleProfile(y: number): [number, number, number] {
  const v = y / BH;
  const base = 0.006;
  if (y < base) {
    const k = Math.sqrt(Math.max(0, 1 - Math.pow(1 - y / base, 2)));
    return [0.055 * (0.86 + 0.14 * k), 0.038 * (0.86 + 0.14 * k), 3.2];
  }
  if (v < 0.72) return [0.055 - 0.002 * Math.sin(v * 4.2), 0.038, 3.2];
  if (v < 0.92) {
    const k = (v - 0.72) / 0.2;
    const e = k * k * (3 - 2 * k);
    return [0.055 + (0.0175 - 0.055) * e, 0.038 + (0.0175 - 0.038) * e, 3.2 + (2 - 3.2) * e];
  }
  return [0.0175, 0.0175, 2];
}

function superPoint(a: number, b: number, n: number, th: number): [number, number, number, number] {
  const c = Math.cos(th), s = Math.sin(th);
  const x = a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
  const z = b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
  return [x, z, c, s];
}

/** Parametric bottle surface; `u0..u1` (0..1 around, 0.25 = front +Z) and `y0..y1` select a patch (label). */
function bottleGeometry(u0 = 0, u1 = 1, y0 = 0, y1 = BH, offset = 0, nu = 160, nv = 120, flipU = false): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) {
    const y = y0 + (y1 - y0) * (j / nv);
    const [a, b, n] = bottleProfile(y);
    // sample densely, then place vertices at equal arc length so textures don't stretch
    const M = nu * 8;
    const dense: [number, number][] = [];
    const cum: number[] = [0];
    for (let i = 0; i <= M; i++) {
      const th = (u0 + (u1 - u0) * (i / M)) * Math.PI * 2;
      const [x, z] = superPoint(a + offset, b + offset, n, th);
      if (i > 0) cum.push(cum[i - 1]! + Math.hypot(x - dense[i - 1]![0], z - dense[i - 1]![1]));
      dense.push([x, z]);
    }
    const L = cum[M]!;
    let q = 0;
    for (let i = 0; i <= nu; i++) {
      const sTarget = (i / nu) * L;
      while (q < M - 1 && cum[q + 1]! < sTarget) q++;
      const k = (sTarget - cum[q]!) / Math.max(1e-9, cum[q + 1]! - cum[q]!);
      const x = dense[q]![0] + (dense[q + 1]![0] - dense[q]![0]) * k;
      const z = dense[q]![1] + (dense[q + 1]![1] - dense[q]![1]) * k;
      pos.push(x, y, z);
      uv.push(flipU ? 1 - i / nu : i / nu, j / nv);
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function labelTexture(): THREE.CanvasTexture {
  return canvasTex(2048, 1024, (c, w, h) => {
    c.fillStyle = '#f2f0ea';
    c.fillRect(0, 0, w, h);
    // brand band
    c.fillStyle = '#1d4fa8';
    c.fillRect(0, 0, w, h * 0.2);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = fontCss('Archivo-1125-700', 92);
    c.fillText('HOUSEHOLD  ·  THICK', w / 2, h * 0.1);
    c.fillStyle = '#121212';
    c.font = fontCss('Archivo-1125-900', 300);
    c.fillText('BLEACH', w / 2, h * 0.43);
    // GHS-style corrosive diamond (simplified: border + bar)
    const dx = w * 0.27, dy = h * 0.74, R = 120;
    c.save();
    c.translate(dx, dy);
    c.rotate(Math.PI / 4);
    c.fillStyle = '#ffffff';
    c.fillRect(-R / 1.42, -R / 1.42, R * 1.41, R * 1.41);
    c.lineWidth = 20;
    c.strokeStyle = '#d11b12';
    c.strokeRect(-R / 1.42, -R / 1.42, R * 1.41, R * 1.41);
    c.restore();
    c.fillStyle = '#121212';
    c.fillRect(dx - 52, dy + 2, 104, 18);
    c.beginPath();
    c.moveTo(dx - 40, dy - 50); c.lineTo(dx - 20, dy - 14); c.lineTo(dx - 60, dy - 14); c.closePath();
    c.moveTo(dx + 40, dy - 50); c.lineTo(dx + 60, dy - 14); c.lineTo(dx + 20, dy - 14); c.closePath();
    c.fill();
    c.textAlign = 'left';
    c.fillStyle = '#d11b12';
    c.font = fontCss('Archivo-1125-900', 110);
    c.fillText('DANGER', w * 0.36, h * 0.68);
    c.fillStyle = '#121212';
    c.font = fontCss('Archivo-1125-700', 50);
    c.fillText('KEEP OUT OF REACH OF CHILDREN', w * 0.36, h * 0.79);
    c.font = fontCss('Archivo-1125-500', 38);
    c.fillText('Causes severe burns. Do not swallow.', w * 0.36, h * 0.87);
    c.fillStyle = '#1d4fa8';
    c.fillRect(0, h * 0.95, w, h * 0.05);
  });
}

function capTopTexture(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const draw = (bump: boolean) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = bump ? '#000' : '#ece9e1';
    c.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    c.fillStyle = bump ? '#fff' : '#9c988c';
    c.strokeStyle = c.fillStyle;
    // text around the rim
    const txt = 'PUSH DOWN & TURN  ·  PUSH DOWN & TURN  ·  ';
    c.font = fontCss('Archivo-1125-900', 54);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const R = w * 0.38;
    const step = (Math.PI * 2) / txt.length;
    for (let i = 0; i < txt.length; i++) {
      const a = -Math.PI / 2 + i * step;
      c.save();
      c.translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      c.rotate(a + Math.PI / 2);
      c.fillText(txt[i]!, 0, 0);
      c.restore();
    }
    // two curved arrows
    c.lineWidth = 20;
    for (const a0 of [0.3, Math.PI + 0.3]) {
      c.beginPath();
      c.arc(cx, cy, w * 0.22, a0, a0 + 1.9);
      c.stroke();
      const ea = a0 + 1.9;
      const ex = cx + Math.cos(ea) * w * 0.22, ey = cy + Math.sin(ea) * w * 0.22;
      c.beginPath();
      c.moveTo(ex + Math.cos(ea + Math.PI / 2) * 40, ey + Math.sin(ea + Math.PI / 2) * 40);
      c.lineTo(ex + Math.cos(ea) * 32, ey + Math.sin(ea) * 32);
      c.lineTo(ex - Math.cos(ea) * 32, ey - Math.sin(ea) * 32);
      c.closePath();
      c.fill();
    }
    c.beginPath();
    c.arc(cx, cy, w * 0.08, 0, Math.PI * 2);
    c.fill();
  };
  const map = canvasTex(1024, 1024, draw(false));
  const bump = canvasTex(1024, 1024, draw(true), false);
  return { map, bump };
}

function tumbler(): THREE.Group {
  const g = new THREE.Group();
  const outer: THREE.Vector2[] = [];
  const pts: [number, number][] = [
    [0, 0], [0.033, 0], [0.0352, 0.0012], [0.0362, 0.004], [0.0405, 0.1], [0.0392, 0.1015], [0.038, 0.1],
    [0.0343, 0.012], [0.032, 0.0095], [0, 0.0092],
  ];
  for (const [r, y] of pts) outer.push(new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(outer, 96);
  const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.96, 0.99, 0.98), roughness: 0.015, metalness: 0, transmission: 1, thickness: 0.006, ior: 1.52, envMapIntensity: 3.5, specularIntensity: 1, attenuationColor: new THREE.Color(0.85, 0.97, 0.94), attenuationDistance: 0.12 });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  m.name = 'tumbler';
  m.userData.fx_entity = 'p1.tumbler';
  g.add(m);
  // last few mm of liquid in the bottom
  const liq = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0338, 0.0333, 0.005, 72),
    new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.97, 1.0, 0.92), roughness: 0.0, transmission: 1, thickness: 0.004, ior: 1.36, envMapIntensity: 1.2 }),
  );
  liq.position.y = 0.0092 + 0.0025;
  g.add(liq);
  return g;
}

const ST = new WeakMap<SceneContext, { drop: THREE.Mesh; fridge: THREE.SpotLight; fridgeBase: number; bottle: THREE.Group }>();

export default defineScene({
  id: 'p1_kitchen',

  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.01;
    cam.far = 30;
    s.background = new THREE.Color(0.002, 0.0025, 0.003);
    // reflections: the open fridge door to the right, the warm under-cabinet strip behind, a dim window left
    s.environment = panelEnv(r, [
      { pos: [2.2, 0.6, 0.5], size: [0.9, 1.6], color: kelvin(6200), intensity: 2.6 },
      { pos: [0.0, 0.7, -1.2], size: [2.6, 0.06], color: kelvin(2700), intensity: 4.0 },
      { pos: [-2.4, 1.2, 0.2], size: [0.8, 1.2], color: kelvin(11000), intensity: 0.12 },
      { pos: [-0.5, 0.5, -2.5], size: [1.0, 0.9], color: kelvin(9000), intensity: 1.4 },
    ], new THREE.Color(0.001, 0.0012, 0.0015), new THREE.Color(0.003, 0.003, 0.003));
    s.environmentIntensity = 0.6;

    // ---- counter: dark speckled granite, polished
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.04, 0.7),
      surface(new THREE.MeshPhysicalMaterial({ color: 0x16171a, roughness: 0.18, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.08 }), {
        key: 'p1granite',
        body: `
          float a = clh(floor(P * 900.0));
          float b = clh(floor(P * 340.0) + 7.0);
          float cl = clfbm(P * 18.0);
          vec3 fleck = mix(vec3(1.0), vec3(3.2, 3.0, 2.8), step(0.93, a)) * mix(vec3(1.0), vec3(0.35), step(0.8, b));
          tint = fleck * mix(0.8, 1.25, cl);
          rough = (cl - 0.5) * 0.12 + step(0.93, a) * -0.05;`,
      }),
    );
    counter.position.set(0.2, -0.02, 0.0);
    counter.receiveShadow = true;
    s.add(counter);
    // backsplash tiles (out of focus, but they need grout and gloss to sell the room)
    const tiles = canvasTex(2048, 1024, (c, w, h) => {
      c.fillStyle = '#20262a';
      c.fillRect(0, 0, w, h);
      const tw = w / 8, th = h / 8;
      for (let j = 0; j < 8; j++) {
        for (let i = -1; i < 9; i++) {
          const x = i * tw + (j % 2 ? tw / 2 : 0);
          const g = 62 + ((i * 7 + j * 13) % 9) * 2;
          c.fillStyle = `rgb(${g - 8},${g + 4},${g + 8})`;
          c.fillRect(x + 4, j * th + 4, tw - 8, th - 8);
        }
      }
    });
    tiles.repeat.set(2, 1);
    const splash = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshPhysicalMaterial({ map: tiles, roughness: 0.12, clearcoat: 0.7, clearcoatRoughness: 0.05 }));
    splash.position.set(0.2, 0.4, -0.34);
    splash.receiveShadow = true;
    s.add(splash);
    // under-cabinet LED strip (warm practical) and a microwave clock reading 2:04 far back left
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.008, 0.02), new THREE.MeshBasicMaterial({ color: kelvin(2700).multiplyScalar(6) }));
    strip.position.set(0.1, 0.78, -0.3);
    s.add(strip);
    const warm = new THREE.SpotLight(kelvin(2700), 0.35, 3, 1.3, 1.0, 2);
    warm.position.set(0.1, 0.76, -0.28);
    warm.target.position.set(0.1, 0, 0.1);
    s.add(warm, warm.target);
    const clock = canvasTex(512, 160, (c, w, h) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#5dff9a';
      c.font = fontCss('Plex-600', 120);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('2:04', w / 2, h / 2 + 6);
    });
    const mw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.35), new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.4, metalness: 0.6 }));
    mw.position.set(-0.75, 0.15, -0.16);
    s.add(mw);
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.028), new THREE.MeshBasicMaterial({ map: clock, color: new THREE.Color(2.2, 2.2, 2.2) }));
    disp.position.set(-0.58, 0.22, 0.0151);
    s.add(disp);

    // ---- the glass, a small spill, a drop running down
    const tg = tumbler();
    tg.position.set(...GLASS);
    s.add(tg);
    const nz = makeNoise(3);
    const spillShape = new THREE.Shape();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const rr = 0.03 * (0.75 + 0.5 * nz.fbm(Math.cos(a) * 1.5 + 3, Math.sin(a) * 1.5 + 3, 3));
      const x = Math.cos(a) * rr * 1.5, y = Math.sin(a) * rr;
      i === 0 ? spillShape.moveTo(x, y) : spillShape.lineTo(x, y);
    }
    const spill = new THREE.Mesh(new THREE.ShapeGeometry(spillShape, 2), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.0, metalness: 0, transparent: true, opacity: 0.35, clearcoat: 1, clearcoatRoughness: 0 }));
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(GLASS[0] + 0.06, 0.0004, GLASS[2] + 0.035);
    s.add(spill);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transmission: 1, thickness: 0.003, ior: 1.34 }));
    drop.scale.set(0.0022, 0.0036, 0.0018);
    s.add(drop);

    // ---- the bottle
    const bottle = new THREE.Group();
    bottle.position.set(...BOTTLE);
    bottle.rotation.y = -0.38;
    const hdpe = surface(new THREE.MeshPhysicalMaterial({ color: 0xe9e8e2, roughness: 0.42, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.35, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(0.9, 0.9, 0.95) }), {
      key: 'p1hdpe', space: 'object',
      body: `float n = clfbm(P * 400.0); float mold = clfbm(vec3(P.x * 30.0, P.y * 300.0, P.z * 30.0)); tint = vec3(0.97 + 0.04 * n); rough = (mold - 0.5) * 0.12;`,
    });
    const body = new THREE.Mesh(bottleGeometry(), hdpe);
    body.castShadow = true;
    body.receiveShadow = true;
    body.name = 'bleach_bottle';
    body.userData.fx_entity = 'p1.bleach_bottle';
    bottle.add(body);
    const label = new THREE.Mesh(bottleGeometry(0.115, 0.385, 0.05, 0.172, 0.0006, 120, 40, true), new THREE.MeshPhysicalMaterial({ map: labelTexture(), roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.2 }));
    label.receiveShadow = true;
    label.name = 'bleach_label';
    label.userData.fx_entity = 'p1.bleach_label';
    bottle.add(label);
    // child-resistant cap: knurled skirt + embossed top
    const capR = 0.0235, capH = 0.034;
    const skirt = new THREE.CylinderGeometry(capR, capR, capH, 180, 1, true);
    const sp = skirt.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i), z = sp.getZ(i);
      const a = Math.atan2(z, x);
      const k = 1 + 0.035 * Math.max(0, Math.cos(a * 60)) ** 0.6;
      sp.setX(i, x * k);
      sp.setZ(i, z * k);
    }
    skirt.computeVertexNormals();
    const capMat = new THREE.MeshPhysicalMaterial({ color: 0xecebe4, roughness: 0.48, clearcoat: 0.15 });
    const cap = new THREE.Mesh(skirt, capMat);
    cap.position.y = BH + capH / 2 - 0.004;
    cap.castShadow = true;
    const { map, bump } = capTopTexture();
    const top = new THREE.Mesh(new THREE.CircleGeometry(capR * 1.02, 96), new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 2.5, roughness: 0.5, clearcoat: 0.1 }));
    top.rotation.x = -Math.PI / 2;
    top.position.y = BH + capH - 0.004;
    top.name = 'bleach_cap';
    top.userData.fx_entity = 'p1.bleach_cap';
    const rim = new THREE.Mesh(new THREE.TorusGeometry(capR * 1.01, 0.0016, 12, 96), capMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = BH + capH - 0.0045;
    bottle.add(cap, top, rim);
    s.add(bottle);

    // ---- the fridge (cool, from the right, soft) is the only real light
    const fridge = new THREE.SpotLight(kelvin(6200), 2.2, 6, 0.55, 0.9, 2);
    fridge.position.set(1.25, 0.26, 0.42);
    fridge.target.position.set(-0.15, 0.0, 0.0);
    fridge.castShadow = true;
    fridge.shadow.mapSize.set(2048, 2048);
    fridge.shadow.camera.near = 0.3;
    fridge.shadow.camera.far = 4;
    fridge.shadow.bias = -0.00005;
    fridge.shadow.radius = 6;
    s.add(fridge, fridge.target);
    s.add(new THREE.HemisphereLight(new THREE.Color(0.02, 0.025, 0.035), new THREE.Color(0.0, 0.0, 0.0), 0.12));
    // moonlight through a window behind the counter: rims the glass so it reads against the dark
    const moon = new THREE.SpotLight(kelvin(9000), 1.1, 5, 0.35, 0.8, 2);
    moon.position.set(-0.4, 0.55, -1.4);
    moon.target.position.set(GLASS[0], 0.04, GLASS[2]);
    s.add(moon, moon.target);
    ST.set(ctx, { drop, fridge, fridgeBase: 2.2, bottle });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;

    // a single drop runs down the outside of the glass and joins the spill
    const k = clamp((t - 0.2) / 2.6, 0, 1);
    const run = k < 0.8 ? easeIn(k, 0, 0.8, 1.6) * 0.8 : 0.8 + (k - 0.8);
    const y = 0.098 - run * 0.096;
    const ang = 0.9;
    const rr = 0.0362 + (0.0405 - 0.0362) * (y / 0.1) + 0.0016;
    st.drop.position.set(GLASS[0] + Math.sin(ang) * rr, Math.max(0.002, y), GLASS[2] + Math.cos(ang) * rr);
    st.drop.visible = k < 1;

    // the fridge compressor kicks in: one small flicker
    const flick = t > 8.2 && t < 8.5 ? 0.78 + 0.22 * Math.abs(Math.sin(t * 90)) : 1;
    st.fridge.intensity = st.fridgeBase * flick;

    // camera: counter-level dolly right from the glass to the label, then tilt up and push into the cap
    const k1 = seg(t, 0.0, 6.6);
    const k2 = seg(t, 5.7, 8.6);
    const posA = path3([
      [-0.2, 0.06, 0.42],
      [-0.03, 0.075, 0.45],
      [0.13, 0.11, 0.42],
    ], k1);
    const tgtA = path3([
      [GLASS[0] + 0.03, 0.045, GLASS[2]],
      [0.15, 0.09, 0.02],
      [BOTTLE[0] - 0.005, 0.12, BOTTLE[2] + 0.02],
    ], k1);
    const capP: V3 = [BOTTLE[0] + 0.0, BH + 0.028, BOTTLE[2] + 0.0];
    const posB: V3 = [BOTTLE[0] + 0.06, BH + 0.19, BOTTLE[2] + 0.17];
    const kk = k2 * k2 * (3 - 2 * k2);
    const hh = handheld(t, 0.0018, 0.5);
    const p: V3 = [posA[0] + (posB[0] - posA[0]) * kk + hh[0], posA[1] + (posB[1] - posA[1]) * kk + hh[1], posA[2] + (posB[2] - posA[2]) * kk + hh[2]];
    const g: V3 = [tgtA[0] + (capP[0] - tgtA[0]) * kk, tgtA[1] + (capP[1] - tgtA[1]) * kk, tgtA[2] + (capP[2] - tgtA[2]) * kk];
    // creep in during the hold
    const creep = easeOut(t, 8.0, DESIGN, 1.5) * 0.2;
    const pc: V3 = [p[0] + (g[0] - p[0]) * creep, p[1] + (g[1] - p[1]) * creep, p[2] + (g[2] - p[2]) * creep];
    const lens = 50 + 15 * k1 + 20 * kk;
    aim(ctx, f, pc, g, lens, -0.012 + 0.01 * kk);

    ctx.flush(out, true);

    // focus pulls: glass rim -> label -> cap
    const fGlass = new THREE.Vector3(GLASS[0], 0.05, GLASS[2] + 0.04);
    const fLabel = new THREE.Vector3(BOTTLE[0] + 0.0, 0.11, BOTTLE[2] + 0.04);
    const fCap = new THREE.Vector3(...capP);
    const rack = seg(t, 2.6, 4.2);
    const fp = fGlass.clone().lerp(fLabel, rack).lerp(fCap, seg(t, 6.2, 8.2));
    const fd = new THREE.Vector3(...pc).distanceTo(fp);
    return beatPost(ctx, f, {
      bloom: 0.25,
      bloomThreshold: 1.1,
      halation: 0.3,
      vignette: 0.5,
      grain: 0.06,
      ca: 0.9,
      toneMap: 'agx',
      exposure: 0.95,
      depthFocusDist: fd,
      depthAperture: 22,
      depthDof: { enabled: true, near: 0.01, far: 30, maxRadius: 26, blades: 9 },
      grade: { lift: [0.0, 0.002, 0.004], gamma: 0.98, gain: [0.98, 1.0, 1.04], saturation: 0.9 },
    });
  },
});
