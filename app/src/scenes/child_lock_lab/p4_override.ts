// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// P4 "Manual Override" (industrial product macro): a machined control plate. RESPIRATION flips to
// MANUAL, the O2 needle sinks, the body overrides you and slams it back to AUTO. Then the camera slides
// to CARDIAC: sealed under a red guard with a lead wire seal. It rattles. It holds. Design length 10.2 s.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { clamp } from '../../engine/util';
import { kelvin, tau, seg, easeOut, spring, impulse, handheld, tremor, aim, enableShadows, panelEnv, surface, shadows, remap, canvasTex, fontCss, lerp3, type V3, beatPost } from './lib/kit';

const DESIGN = 10.2;
const RX = -0.17, CX = 0.19, GX = 0.012, GZ = 0.03;
const T_MANUAL = 1.6, T_OVERRIDE = 5.9;
const AUTO = -0.33, MANUAL = 0.33;

/** O2 value (percent) over time: steady, sinking while you hold your breath, recovering after the override. */
function o2(t: number): number {
  const sink = easeOut(t, T_MANUAL + 0.4, T_OVERRIDE, 1.4) * 16;
  const rec = (spring(t, T_OVERRIDE + 0.15, 1.6, 0.45)) * 15;
  return 98 - sink + rec + Math.sin(t * 2.1) * 0.2;
}
const dialAngle = (v: number) => (135 - ((clamp(v, 68, 102) - 70) / 30) * 270) * Math.PI / 180;

function gaugeFace(): THREE.Mesh {
  const tex = canvasTex(1024, 1024, (c, w, h) => {
    const cx = w / 2, cy = h / 2, R = w * 0.47;
    const g = c.createRadialGradient(cx, cy * 0.8, R * 0.1, cx, cy, R);
    g.addColorStop(0, '#f1ede2');
    g.addColorStop(1, '#d8d2c2');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.fill();
    const P = (v: number, r: number) => {
      const a = dialAngle(v);
      return [cx - Math.sin(a) * r, cy - Math.cos(a) * r] as const;
    };
    // red zone below 85
    c.lineWidth = R * 0.07;
    c.strokeStyle = '#b3261a';
    c.beginPath();
    for (let v = 70; v <= 85.01; v += 0.25) {
      const [x, y] = P(v, R * 0.83);
      v === 70 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.stroke();
    c.strokeStyle = '#151515';
    for (let v = 70; v <= 100.001; v += 1) {
      const major = Math.abs(v % 5) < 1e-6;
      const [x0, y0] = P(v, R * (major ? 0.72 : 0.78));
      const [x1, y1] = P(v, R * 0.9);
      c.lineWidth = major ? 7 : 3;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      if (major && v % 10 === 0) {
        const [tx, ty] = P(v, R * 0.58);
        c.fillStyle = '#151515';
        c.font = fontCss('Archivo-875-700', 76);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(v), tx, ty);
      }
    }
    c.fillStyle = '#151515';
    c.textAlign = 'center';
    c.font = fontCss('Archivo-1125-900', 64);
    c.fillText('O2 %', cx, cy + R * 0.42);
    c.font = fontCss('Plex-500', 26);
    c.fillStyle = '#3a3a3a';
    c.fillText('BLOOD OXYGEN  ·  AUTONOMIC', cx, cy + R * 0.6);
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.061, 96), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(GX, 0.01215, GZ);
  m.receiveShadow = true;
  m.name = 'gauge_face';
  m.userData.fx_entity = 'panel.gauge_face';
  return m;
}

const ST = new WeakMap<SceneContext, { amber: THREE.MeshStandardMaterial; red: THREE.MeshStandardMaterial; la: THREE.PointLight; lr: THREE.PointLight }>();

export default defineScene({
  id: 'p4_override',
  assets: { panel: { asset: 'child_lock_lab/panel', role: 'hero_subject' } },

  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.01;
    cam.far = 20;
    s.background = new THREE.Color(0.004, 0.0045, 0.005);
    s.environment = panelEnv(r, [
      { pos: [0, 1.6, -2.2], size: [4.0, 1.8], color: kelvin(5600), intensity: 1.6 },
      { pos: [-1.3, 2.0, 0.9], size: [2.0, 1.4], color: kelvin(5600), intensity: 3.0 },
      { pos: [1.9, 0.8, -0.4], size: [0.35, 2.6], color: kelvin(6500), intensity: 3.5 },
      { pos: [0.0, 3.0, 0.0], size: [2.5, 2.5], color: kelvin(5400), intensity: 0.7 },
      { pos: [0.3, 0.4, 2.6], size: [3.0, 0.6], color: kelvin(5200), intensity: 0.35 },
      { pos: [-2.4, 0.6, -0.4], size: [0.6, 1.8], color: kelvin(5000), intensity: 1.2 },
      { pos: [0.9, 1.1, 1.8], size: [0.8, 0.8], color: kelvin(5600), intensity: 1.0 },
    ], new THREE.Color(0.045, 0.045, 0.05), new THREE.Color(0.012, 0.012, 0.012));
    s.environmentIntensity = 1.0;

    const panel = ctx.asset('panel');
    const alu = surface(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.62, 0.63, 0.645), roughness: 0.24, metalness: 1 }), {
      key: 'p4alu',
      body: `
        float brush = cln(vec3(P.x * 6.0, 0.0, P.z * 1400.0)) * 0.6 + cln(vec3(P.x * 30.0, 1.0, P.z * 4200.0)) * 0.4;
        float smear = clfbm(P * 22.0);
        tint = vec3(0.97 + 0.045 * brush) * mix(0.98, 1.02, smear);
        rough = (brush - 0.5) * 0.12 + (smear - 0.5) * 0.06;`,
    });
    const crinkle = surface(new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.78, metalness: 0.25 }), {
      key: 'p4crinkle',
      body: `float n = clfbm(P * 260.0); tint = vec3(0.8 + 0.4 * n); rough = (n - 0.5) * 0.3;`,
    });
    const amber = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.55, 0.25, 0.03), roughness: 0.12, metalness: 0, emissive: kelvin(1900), emissiveIntensity: 0 });
    const red = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.5, 0.02, 0.01), roughness: 0.12, metalness: 0, emissive: new THREE.Color(1, 0.05, 0.02), emissiveIntensity: 0 });
    remap(panel.root, {
      Alu: alu,
      Chrome: new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.05, metalness: 1 }),
      Crinkle: crinkle,
      Infill: new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.55, metalness: 0 }),
      GuardRed: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.85, 0.05, 0.03), roughness: 0.1, metalness: 0, transmission: 0.9, thickness: 0.003, ior: 1.49, attenuationColor: new THREE.Color(0.95, 0.12, 0.06), attenuationDistance: 0.02, clearcoat: 0.6, clearcoatRoughness: 0.12 }),
      LampAmber: amber,
      LampRed: red,
      Lead: surface(new THREE.MeshStandardMaterial({ color: 0x77797c, roughness: 0.55, metalness: 0.9 }), { key: 'p4lead', body: `float n = clfbm(P * 900.0); tint = vec3(0.85 + 0.3 * n); rough = (n - 0.5) * 0.3;` }),
      Wire: new THREE.MeshStandardMaterial({ color: 0xb8b8b2, roughness: 0.3, metalness: 1 }),
      GaugeGlass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.12, envMapIntensity: 1.6, depthWrite: false }),
      GaugeBody: new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.4, metalness: 0.5 }),
      Needle: new THREE.MeshStandardMaterial({ color: new THREE.Color(0.85, 0.18, 0.03), roughness: 0.45, metalness: 0 }),
    });
    shadows(panel.root, true, true);
    s.add(gaugeFace());

    // studio key: large soft spot top-left; cool strip rim from the right-back
    const key = new THREE.SpotLight(kelvin(5600), 3.2, 6, 0.42, 0.85, 2);
    key.position.set(-0.9, 1.3, 0.75);
    key.target.position.set(-0.05, 0, 0.02);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.3;
    key.shadow.camera.far = 4;
    key.shadow.bias = -0.00008;
    key.shadow.radius = 4;
    s.add(key, key.target);
    const rim = new THREE.DirectionalLight(kelvin(7000), 0.7);
    rim.position.set(1.5, 0.6, -1.2);
    s.add(rim);
    const la = new THREE.PointLight(kelvin(1900), 0, 0.25, 2);
    la.position.set(-0.272, 0.012, 0.0);
    const lr = new THREE.PointLight(new THREE.Color(1, 0.06, 0.03), 0, 0.25, 2);
    lr.position.set(-0.272, 0.012, -0.08);
    s.add(la, lr);
    ST.set(ctx, { amber, red, la, lr });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const panel = ctx.asset('panel');
    const st = ST.get(ctx)!;

    // ---- RESPIRATION toggle: AUTO -> MANUAL (you take over) -> slammed back to AUTO (the body takes over)
    const toManual = spring(t, T_MANUAL, 7.5, 0.5);
    const toAuto = spring(t, T_OVERRIDE, 9.5, 0.4);
    const resp = AUTO + (MANUAL - AUTO) * toManual - (MANUAL - AUTO) * toAuto;
    panel.part('toggle_resp').rotation.x = resp;
    panel.part('toggle_card').rotation.x = AUTO;

    // ---- needle (with a nervous tremor while you hold your breath)
    const holding = seg(t, T_MANUAL + 0.3, T_MANUAL + 1.0) * (1 - seg(t, T_OVERRIDE, T_OVERRIDE + 0.4));
    const nd = panel.part('needle');
    nd.rotation.y = dialAngle(o2(t)) + tremor(t, 0.012 * holding)[0] + Math.sin(t * 31) * 0.004 * holding;
    nd.position.y = 0.011 + 0.0017;

    // ---- lamps
    const manualOn = toManual * (1 - clamp((t - T_OVERRIDE) * 12, 0, 1));
    const flick = 0.85 + 0.15 * Math.sin(t * 50);
    st.amber.emissiveIntensity = 5.5 * manualOn * flick;
    st.la.intensity = 0.08 * manualOn;
    const ov = t >= T_OVERRIDE ? (Math.sin((t - T_OVERRIDE) * Math.PI * 2 * 3.2) > -0.3 ? 1 : 0.1) * (1 - seg(t, T_OVERRIDE + 1.6, T_OVERRIDE + 2.4) * 0.85) : 0;
    st.red.emissiveIntensity = 7 * ov;
    st.lr.intensity = 0.12 * ov;

    // ---- CARDIAC guard: someone tries it twice; it lifts a hair against the seal wire and drops back
    const tries = [8.15, 8.85];
    let lift = 0;
    for (const h of tries) {
      const d = t - h;
      if (d > 0 && d < 0.5) lift = Math.max(lift, Math.sin(Math.min(1, d / 0.08) * Math.PI / 2) * Math.exp(-d * 9) * 0.075 + Math.sin(d * 60) * Math.exp(-d * 12) * 0.008);
    }
    panel.part('guard').rotation.x = -lift;

    // ---- camera: macro orbit on the toggle, slide to the gauge, wide on the override, push in on CARDIAC
    const tgToggle: V3 = [RX, 0.026, 0.0];
    const tgGauge: V3 = [GX, 0.012, GZ];
    const tgBoth: V3 = [-0.075, 0.016, 0.012];
    const tgGuard: V3 = [CX, 0.02, -0.03];
    let target: V3, radius: number, pitch: number, yaw: number, lens: number;
    const a1 = seg(t, 2.4, 4.6), a2 = seg(t, 5.2, 6.1), a3 = seg(t, 7.3, 9.4);
    target = lerp3(lerp3(lerp3(tgToggle, tgGauge, a1), tgBoth, a2), tgGuard, a3);
    radius = 0.5 - 0.04 * seg(t, 0, 2.4) + 0.06 * a1 + 0.14 * a2 - 0.2 * a3 - 0.04 * easeOut(t, 9.2, DESIGN, 2);
    pitch = 0.52 + 0.14 * a1 - 0.06 * a2 + 0.22 * a3;
    yaw = 0.62 - 0.12 * seg(t, 0, 2.4) - 0.28 * a1 + 0.22 * a2 - 0.3 * a3;
    lens = 85 - 10 * a2 + 5 * a3;
    // snap kicks
    const kick = impulse(t, T_MANUAL, 16) * 0.6 + impulse(t, T_OVERRIDE, 13) * 1.0;
    const hh = handheld(t, 0.0012, 0.4);
    const cp: V3 = [
      target[0] + radius * Math.sin(yaw) * Math.cos(pitch) + hh[0],
      target[1] + radius * Math.sin(pitch) + hh[1] - kick * 0.0025,
      target[2] + radius * Math.cos(yaw) * Math.cos(pitch) + hh[2],
    ];
    const tr = tremor(t, 0.0006 * kick);
    aim(ctx, f, [cp[0] + tr[0], cp[1] + tr[1], cp[2]], [target[0], target[1] - kick * 0.002, target[2]], lens);

    ctx.flush(out, true);

    const fd = new THREE.Vector3(...cp).distanceTo(new THREE.Vector3(...target));
    return beatPost(ctx, f, {
      bloom: 0.2,
      bloomThreshold: 1.4,
      halation: 0.15,
      vignette: 0.38,
      grain: 0.035,
      ca: 0.5,
      toneMap: 'agx',
      depthFocusDist: fd,
      depthAperture: 14,
      depthDof: { enabled: true, near: 0.01, far: 20, maxRadius: 22, blades: 9 },
      grade: { lift: [0.002, 0.002, 0.003], gamma: 1.0, gain: [1.0, 1.0, 1.02], saturation: 0.95 },
    });
  },
});
