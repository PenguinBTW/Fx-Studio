// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// P5 "Ten Thousand Tasks" (tactile kinetic typography): a plan card on an oak desk in window light.
// Printed task tiles (BLINK, SWALLOW, INSULIN +4%...) rain in faster and faster and bury the plan.
// A sweep clears the desk; a red rubber stamp is on the card: PLANNER, NOT PROCESSOR.
// Tiles stack on a precomputed heightfield; every pose is a closed-form f(t). Design 10.6 s.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { strokeText } from '../../engine/stroke';
import { clamp, mulberry32 } from '../../engine/util';
import { kelvin, tau, seg, easeOut, easeIn, impulse, handheld, tremor, aim, enableShadows, panelEnv, surface, canvasTex, fontCss, makeNoise, type V3, beatPost } from './lib/kit';

const DESIGN = 10.6;
const N = 150;
const SWEEP0 = 7.15, SWEEP1 = 7.85, STAMP = 8.25, WHIP = 9.75;
const TH = 0.011, TD = 0.034; // tile thickness and depth (m)

const WORDS: [string, number][] = [
  ['BLINK', 0], ['SWALLOW', 0], ['BREATHE IN', 0], ['HEART +2 BPM', 2], ['INSULIN +4%', 1], ['LEFT CALF 14%', 0], ['DIGEST', 2], ['SWEAT', 3],
  ['PUPIL 3MM', 3], ['BREATHE OUT', 0], ['CORTISOL', 1], ['BLINK', 0], ['KIDNEY FILTER', 2], ['TENSE CORE', 0], ['BALANCE', 0], ['IMMUNE PATROL', 3],
  ['STOMACH ACID', 2], ['TONGUE 2MM LEFT', 0], ['ADRENALINE', 1], ['BLOOD PH 7.4', 3], ['SHIFT WEIGHT', 0], ['YAWN', 3], ['LIVER DETOX', 2], ['T-CELLS', 3],
  ['PERISTALSIS', 2], ['ADH +2%', 1], ['RIGHT TOE 3%', 0], ['SHIVER', 3], ['MELATONIN', 1], ['CLOT', 3], ['NECK 4°', 0], ['BILE', 2],
  ['GOOSEBUMPS', 3], ['EYES TRACK', 0], ['LEPTIN', 1], ['HEAL CUT', 3], ['JAW RELAX', 0], ['THYROID T3', 1], ['COUGH', 3], ['POSTURE', 0], ['SPLEEN', 2], ['BLINK', 0],
];
const CAT = ['#c8321e', '#1f5fb4', '#2f8a4a', '#e0a516'];

interface Tile {
  w: number; word: number; t0: number;
  x: number; z: number; yaw: number; tiltX: number; tiltZ: number; rest: number;
  sx: number; spin: V3; sweepAt: number; sweepVy: number;
}

function planTiles(): Tile[] {
  const rnd = mulberry32(42);
  const G = 0.01, R = 0.5, n = Math.round((2 * R) / G);
  const hf = new Float32Array(n * n);
  const tiles: Tile[] = [];
  for (let i = 0; i < N; i++) {
    const word = i < WORDS.length ? i : Math.floor(rnd() * WORDS.length);
    const w = 0.034 + 0.0098 * WORDS[word]![0].length;
    const t0 = 1.55 + 5.45 * Math.pow(i / N, 0.55);
    // first few land readable around the card; later ones bury it
    const early = i < 7;
    const ang = rnd() * Math.PI * 2;
    const rad = early ? 0.13 + 0.06 * rnd() : Math.abs(gauss(rnd)) * (0.09 + 0.12 * (1 - i / N));
    const x = Math.cos(ang) * rad * 1.25, z = Math.sin(ang) * rad * 0.85 + 0.01;
    const yaw = early ? (rnd() - 0.5) * 0.5 : rnd() * Math.PI;
    // footprint on the heightfield (rotated rectangle): settle on a slope fitted to what's below
    const cx = Math.cos(yaw), sz = Math.sin(yaw);
    const cells: number[] = [];
    let sum = 0, cnt = 0, hL = 0, hR = 0, hF = 0, hB = 0, nL = 0, nR = 0, nF = 0, nB = 0;
    for (let u = -w / 2; u <= w / 2 + 1e-6; u += G * 0.7) {
      for (let v = -TD / 2; v <= TD / 2 + 1e-6; v += G * 0.7) {
        const px = x + u * cx - v * sz, pz = z + u * sz + v * cx;
        const ix = Math.floor((px + R) / G), iz = Math.floor((pz + R) / G);
        if (ix < 0 || iz < 0 || ix >= n || iz >= n) continue;
        const k = iz * n + ix;
        const h = hf[k]!;
        cells.push(k);
        sum += h; cnt++;
        if (u < 0) { hL += h; nL++; } else { hR += h; nR++; }
        if (v < 0) { hB += h; nB++; } else { hF += h; nF++; }
      }
    }
    const mean = cnt ? sum / cnt : 0;
    let mx = 0;
    for (const k of cells) mx = Math.max(mx, hf[k]!);
    const base = mean * 0.55 + mx * 0.45;
    const rest = base + TH / 2 + 0.0004;
    for (const k of cells) hf[k] = Math.max(hf[k]!, rest + TH / 2);
    const tz = clamp(Math.atan2((nR ? hR / nR : 0) - (nL ? hL / nL : 0), w), -0.35, 0.35);
    const tx = clamp(Math.atan2((nF ? hF / nF : 0) - (nB ? hB / nB : 0), TD), -0.35, 0.35);
    const onPile = base > 0.001;
    tiles.push({
      w, word, t0, x, z, yaw,
      tiltX: onPile ? -tx + (rnd() - 0.5) * 0.06 : 0, tiltZ: onPile ? tz + (rnd() - 0.5) * 0.06 : 0, rest,
      sx: (rnd() - 0.5) * 0.25, spin: [(rnd() - 0.5) * 9, (rnd() - 0.5) * 4, (rnd() - 0.5) * 9],
      sweepAt: SWEEP0 + (SWEEP1 - SWEEP0) * clamp((x + 0.35) / 0.7, 0, 1) + rnd() * 0.06, sweepVy: 0.4 + rnd() * 0.8,
    });
  }
  return tiles;
}
function gauss(rnd: () => number) {
  return Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
}

const ST = new WeakMap<SceneContext, { tiles: Tile[]; meshes: THREE.Mesh[]; stamp: THREE.Mesh; cardA: THREE.Mesh }>();

export default defineScene({
  id: 'p5_tasks',

  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.01;
    cam.far = 30;
    s.background = new THREE.Color(0.05, 0.04, 0.03);
    s.environment = panelEnv(r, [
      { pos: [-3, 2.2, -0.6], size: [1.6, 2.2], color: kelvin(5200), intensity: 2.2 },
      { pos: [0, 3, 0], size: [3, 3], color: kelvin(6000), intensity: 0.4 },
    ], new THREE.Color(0.06, 0.05, 0.04), new THREE.Color(0.08, 0.05, 0.03));
    s.environmentIntensity = 0.7;

    // ---- oak desk
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 1.6), surface(new THREE.MeshStandardMaterial({ color: 0x9a6a40, roughness: 0.5 }), {
      key: 'p5oak',
      body: `
        float n = clfbm(vec3(P.x * 3.0, 0.0, P.z * 40.0));
        float ring = sin(P.z * 260.0 + n * 9.0 + clfbm(P * 8.0) * 4.0) * 0.5 + 0.5;
        float pore = step(0.82, clh(floor(vec3(P.x * 900.0, 0.0, P.z * 6000.0))));
        tint = mix(vec3(1.08, 1.0, 0.92), vec3(0.72, 0.58, 0.46), ring * 0.6 + n * 0.3) * (1.0 - pore * 0.25);
        rough = (ring - 0.5) * 0.1 + pore * 0.15;`,
    }));
    desk.position.y = -0.02;
    desk.receiveShadow = true;
    s.add(desk);

    // ---- the plan card (pencil script) and a pencil
    const cardTex = canvasTex(1536, 1024, (c, w, h) => {
      c.fillStyle = '#f3ecdb';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(120,150,190,0.45)';
      c.lineWidth = 3;
      for (let y = 230; y < h; y += 110) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.strokeStyle = 'rgba(200,80,80,0.5)';
      c.beginPath(); c.moveTo(150, 0); c.lineTo(150, h); c.stroke();
      const pencil = (str: string, x: number, y: number, size: number) => {
        const st = strokeText(str, 'script', size);
        c.save();
        c.translate(x, y);
        c.strokeStyle = 'rgba(60,58,62,0.92)';
        c.lineWidth = size * 0.045;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        for (const stroke of st.strokes) {
          c.beginPath();
          stroke.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
          c.stroke();
        }
        c.restore();
      };
      pencil('Today:', 200, 200, 150);
      pencil('plan the day', 260, 420, 170);
      pencil('(that\'s it)', 300, 640, 120);
    });
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.0008, 0.1), [
      new THREE.MeshStandardMaterial({ color: 0xefe8d6, roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: 0xefe8d6, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.88 }), new THREE.MeshStandardMaterial({ color: 0xefe8d6, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: 0xefe8d6, roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: 0xefe8d6, roughness: 0.9 }),
    ]);
    card.position.set(0, 0.0004, 0.01);
    card.rotation.y = 0.06;
    card.receiveShadow = true;
    card.castShadow = true;
    card.name = 'plan_card';
    card.userData.fx_entity = 'p5.plan_card';
    s.add(card);
    // rubber stamp impression (red ink with grunge), on the card under the pile all along
    const nz = makeNoise(9);
    const stampTex = canvasTex(1536, 512, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.strokeStyle = '#b3201a';
      c.fillStyle = '#b3201a';
      c.lineWidth = 16;
      c.strokeRect(24, 24, w - 48, h - 48);
      c.lineWidth = 5;
      c.strokeRect(48, 48, w - 96, h - 96);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = fontCss('Archivo-1125-900', 150);
      c.fillText('PLANNER,', w / 2, h * 0.36);
      c.font = fontCss('Archivo-1000-900', 112);
      c.fillText('NOT PROCESSOR.', w / 2, h * 0.7);
      const img = c.getImageData(0, 0, w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4 + 3;
          const g = nz.fbm(x / 6, y / 6, 3) * 0.7 + nz.fbm(x / 60, y / 40, 2) * 0.5;
          img.data[i] = img.data[i]! * clamp((g - 0.22) * 3.0, 0, 1);
        }
      }
      c.putImageData(img, 0, 0);
    });
    stampTex.wrapS = stampTex.wrapT = THREE.ClampToEdgeWrapping;
    const stamp = new THREE.Mesh(new THREE.PlaneGeometry(0.135, 0.045), new THREE.MeshStandardMaterial({ map: stampTex, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    stamp.rotation.x = -Math.PI / 2;
    stamp.rotation.z = -0.08;
    stamp.position.set(0.004, 0.0009, 0.018);
    stamp.receiveShadow = true;
    stamp.name = 'stamp';
    stamp.userData.fx_entity = 'p5.stamp';
    s.add(stamp);
    const cardA = card;
    const pencil = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.15, 6), new THREE.MeshStandardMaterial({ color: 0xe2a91c, roughness: 0.45 }));
    const wood = new THREE.Mesh(new THREE.ConeGeometry(0.0036, 0.016, 6), new THREE.MeshStandardMaterial({ color: 0xd9b48a, roughness: 0.7 }));
    wood.position.y = 0.083;
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.0011, 0.005, 12), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.35, metalness: 0.5 }));
    lead.position.y = 0.0905;
    const fer = new THREE.Mesh(new THREE.CylinderGeometry(0.0039, 0.0039, 0.012, 24), new THREE.MeshStandardMaterial({ color: 0xb9b9b4, roughness: 0.3, metalness: 1 }));
    fer.position.y = -0.081;
    const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.0037, 0.0037, 0.008, 24), new THREE.MeshStandardMaterial({ color: 0xd9776f, roughness: 0.8 }));
    eraser.position.y = -0.091;
    pencil.add(body, wood, lead, fer, eraser);
    pencil.rotation.set(Math.PI / 2, 0, -1.2);
    pencil.position.set(0.12, 0.0036, 0.085);
    pencil.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    s.add(pencil);

    // ---- tiles: printed card blocks, the word on top, a category stripe
    const tiles = planTiles();
    const side = new THREE.MeshStandardMaterial({ color: 0xece6d8, roughness: 0.85 });
    const wordMats = WORDS.map(([txt, cat]) => {
      const w = 0.034 + 0.0098 * txt.length;
      const W = 768, H = Math.round((W * TD) / w);
      const tex = canvasTex(W, H, (c) => {
        c.fillStyle = '#f2ede2';
        c.fillRect(0, 0, W, H);
        c.fillStyle = CAT[cat]!;
        c.fillRect(0, 0, W * 0.035, H);
        c.fillStyle = '#121212';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        let px = H * 0.56;
        c.font = fontCss('Archivo-1000-900', px);
        while (c.measureText(txt).width > W * 0.84 && px > 10) { px -= 2; c.font = fontCss('Archivo-1000-900', px); }
        c.fillText(txt, W * 0.52, H * 0.54);
      });
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
    });
    const meshes = tiles.map((tl, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(tl.w, TH, TD), [side, side, wordMats[tl.word]!, side, side, side]);
      m.castShadow = true;
      m.receiveShadow = true;
      m.name = `tile_${i}`;
      m.userData.fx_entity = `p5.tile_${i}`;
      s.add(m);
      return m;
    });

    // ---- light: low warm window sun with mullion shadows, cool sky fill
    const sun = new THREE.DirectionalLight(kelvin(4600), 3.2);
    sun.position.set(-1.6, 1.4, -0.7);
    sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    const sc = sun.shadow.camera;
    sc.left = -0.7; sc.right = 0.7; sc.top = 0.7; sc.bottom = -0.7; sc.near = 0.2; sc.far = 5;
    sun.shadow.bias = -0.0002;
    sun.shadow.normalBias = 0.002;
    sun.shadow.radius = 3;
    s.add(sun, sun.target);
    const frame = new THREE.Group();
    const fm = new THREE.MeshBasicMaterial({ color: 0x000000 });
    for (const [w, h, x, y] of [[0.05, 1.6, 0, 0], [1.6, 0.05, 0, 0], [0.08, 1.6, -0.78, 0], [0.08, 1.6, 0.78, 0], [1.6, 0.08, 0, 0.78], [1.6, 0.08, 0, -0.78]] as number[][]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w!, h!, 0.04), fm);
      b.position.set(x!, y!, 0);
      b.castShadow = true;
      frame.add(b);
    }
    frame.position.set(-0.95, 0.85, -0.42);
    frame.lookAt(0, 0, 0);
    s.add(frame);
    s.add(new THREE.HemisphereLight(new THREE.Color(0.55, 0.62, 0.75), new THREE.Color(0.25, 0.17, 0.1), 0.55));
    ST.set(ctx, { tiles, meshes, stamp, cardA });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const { tiles, meshes, stamp } = ST.get(ctx)!;
    stamp.visible = t >= STAMP;
    const sk = t < STAMP ? 1 : 1 + 0.22 * Math.exp(-(t - STAMP) * 14) * Math.cos((t - STAMP) * 30);
    stamp.scale.set(sk, sk, 1);
    const g = 9.81;
    let pile = 0, thud = 0;
    tiles.forEach((tl, i) => {
      const m = meshes[i]!;
      const d = t - tl.t0;
      if (d < 0) { m.visible = false; return; }
      m.visible = true;
      const y0 = Math.max(0.55, tl.rest + 0.3);
      const fall = Math.sqrt((2 * (y0 - tl.rest)) / g);
      let x = tl.x, y: number, z = tl.z, rx = tl.tiltX, ry = tl.yaw, rz = tl.tiltZ;
      if (d < fall) {
        y = y0 - 0.5 * g * d * d;
        const k = 1 - d / fall;
        x += tl.sx * k * 0.3;
        rx += tl.spin[0] * k * k * 0.25;
        ry += tl.spin[1] * k * k * 0.25;
        rz += tl.spin[2] * k * k * 0.25;
      } else {
        const a = d - fall;
        y = tl.rest + Math.abs(Math.sin(a * 22)) * Math.exp(-a * 16) * 0.006;
        rx += Math.sin(a * 30) * Math.exp(-a * 14) * 0.05;
        thud += Math.exp(-a * 18) * (i < 12 ? 1 : 0.25);
        if (t < tl.sweepAt) pile = Math.max(pile, tl.rest);
      }
      // the sweep: everything leaves to +X, lifting and tumbling
      const sw = t - tl.sweepAt;
      if (sw > 0) {
        x += 0.5 * 9.0 * sw * sw + 0.6 * sw;
        y += tl.sweepVy * sw - 0.5 * g * 0.35 * sw * sw + 0.02 * sw;
        rz += -sw * 6;
        ry += sw * tl.spin[1] * 0.4;
        if (x > 1.3) m.visible = false;
      }
      m.position.set(x, Math.max(tl.rest - TH * 0.4, y), z);
      m.rotation.set(rx, ry, rz);
    });

    // ---- camera: 3/4 overhead; pedestal rises with the pile; sweep reveal; whip right into T2
    const stampHit = impulse(t, STAMP, 12);
    const whip = easeIn(t, WHIP, DESIGN, 2.4);
    const rise = Math.min(0.12, pile * 1.6) * (1 - seg(t, SWEEP0, SWEEP1 + 0.4));
    const push = seg(t, SWEEP1, 9.6) * 0.07;
    const hh = handheld(t, 0.003, 0.5);
    const tr = tremor(t, 0.0007 * Math.min(2, thud) + 0.002 * stampHit);
    const pos: V3 = [-0.04 + hh[0] + tr[0] + whip * 0.05, 0.42 + rise * 1.4 - push * 1.2 + hh[1] + tr[1], 0.36 + rise * 0.6 - push + hh[2]];
    const tgt: V3 = [0.0 + whip * 0.9, 0.0 + rise * 0.3, 0.015 - 0.012 * push];
    const lens = 35 + 10 * seg(t, SWEEP1, 9.6);
    aim(ctx, f, pos, tgt, lens, -0.03);

    ctx.flush(out, true);
    const fd = new THREE.Vector3(...pos).distanceTo(new THREE.Vector3(0.0, rise * 0.5, 0.015));
    return beatPost(ctx, f, {
      bloom: 0.15,
      bloomThreshold: 1.6,
      halation: 0.18,
      vignette: 0.35,
      grain: 0.04,
      ca: 0.5,
      toneMap: 'agx',
      exposure: 1.0,
      depthFocusDist: fd,
      depthAperture: 9,
      depthDof: { enabled: true, near: 0.01, far: 30, maxRadius: 16, blades: 7 },
      grade: { gain: [1.03, 1.0, 0.95], saturation: 1.02 },
    });
  },
});
