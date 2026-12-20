// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Nesting dolls (3D, Beat 3 "the system underneath"): four lacquered dolls labelled IMMUNE, HORMONES,
// AUTONOMIC around the smallest one: YOU. The shells lift off one by one from outside (the camera's side);
// the tiny innermost doll can't open anything from within. Warm studio light on a linen table.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { kelvin, tau, seg, easeOut, aim, enableShadows, panelEnv, canvasTex, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';

const DESIGN = 8.0;
const NAMES = ['IMMUNE', 'HORMONES', 'AUTONOMIC', 'YOU'];
const COLS = ['#a8241e', '#1f4f8f', '#2f7a4a', '#d9a22b'];

function dollProfile(h: number): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const y = u * h;
    const body = 0.42 * h * Math.sin(Math.min(1, u / 0.62) * Math.PI * 0.5 + 0.0) * (u < 0.62 ? 1 : 0);
    const head = u >= 0.55 ? 0.3 * h * Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.78) / 0.23, 2))) : 0;
    const r = Math.max(u < 0.62 ? 0.36 * h * (0.75 + 0.25 * Math.sin(u / 0.62 * Math.PI)) : 0, head, u < 0.02 ? 0.3 * h : 0);
    void body;
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  pts[pts.length - 1]!.x = 0.001;
  return pts;
}

function paint(name: string, col: string): THREE.Texture {
  return canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f6ecd8'; c.beginPath(); c.ellipse(w * 0.5, h * 0.27, w * 0.09, h * 0.12, 0, 0, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(w * 0.47, h * 0.25, 7, 0, 7); c.arc(w * 0.53, h * 0.25, 7, 0, 7); c.fill();
    c.strokeStyle = '#7a2a20'; c.lineWidth = 4; c.beginPath();
    if (name === 'YOU') c.arc(w * 0.5, h * 0.33, 14, Math.PI * 1.15, Math.PI * 1.85); else c.arc(w * 0.5, h * 0.3, 12, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
    c.fillStyle = '#f2d27a';
    for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(w * (0.38 + i * 0.035), h * 0.62, 10, 0, 7); c.fill(); }
    c.fillStyle = '#f6ecd8'; c.font = fontCss('Archivo-1125-900', 54); c.textAlign = 'center'; c.fillText(name, w * 0.5, h * 0.84);
  });
}

const ST = new WeakMap<SceneContext, { tops: THREE.Group[]; bottoms: THREE.Mesh[] }>();

export default defineScene({
  id: 'nesting_dolls',
  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.01; cam.far = 20;
    s.background = new THREE.Color(0.06, 0.045, 0.035);
    s.environment = panelEnv(r, [{ pos: [-1.5, 1.6, 1.2], size: [1.2, 1.2], color: kelvin(3400), intensity: 2.2 }, { pos: [1.6, 1.0, -0.8], size: [0.5, 1.4], color: kelvin(6000), intensity: 1.0 }], new THREE.Color(0.05, 0.045, 0.04), new THREE.Color(0.06, 0.04, 0.03));
    const table = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: 0xcfc2a8, roughness: 0.95 }));
    table.rotation.x = -Math.PI / 2; table.receiveShadow = true; s.add(table);
    const tops: THREE.Group[] = [];
    const bottoms: THREE.Mesh[] = [];
    NAMES.forEach((nm, i) => {
      const h = 0.5 * Math.pow(0.72, i);
      const mat = new THREE.MeshPhysicalMaterial({ map: paint(nm, COLS[i]!), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
      const geo = new THREE.LatheGeometry(dollProfile(h), 96);
      // split at the waist: bottom half stays, top half (head) lifts
      const cut = h * 0.5;
      const bottom = new THREE.Mesh(geo, mat.clone());
      bottom.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), cut)];
      bottom.castShadow = true; bottom.receiveShadow = true;
      bottom.rotation.y = Math.PI;
      s.add(bottom);
      bottoms.push(bottom);
      const top = new THREE.Group();
      const tm = new THREE.Mesh(geo, mat);
      tm.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -cut)];
      tm.castShadow = true;
      tm.rotation.y = Math.PI;
      top.add(tm);
      s.add(top);
      tops.push(top);
    });
    r.localClippingEnabled = true;
    const key = new THREE.SpotLight(kelvin(3300), 10, 6, 0.6, 0.6, 1.5);
    key.position.set(-1.0, 1.4, 1.0); key.target.position.set(0, 0.2, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003;
    s.add(key, key.target);
    s.add(new THREE.HemisphereLight(new THREE.Color(0.7, 0.75, 0.9), new THREE.Color(0.3, 0.22, 0.15), 0.35));
    ST.set(ctx, { tops, bottoms });
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    // shell j opens (top lifts off), then doll j+1 climbs out of it and steps right; the last is YOU
    const lift = [0, 1, 2].map((j) => easeOut(t, 0.6 + j * 1.6, 1.4 + j * 1.6, 2.2));
    const em = [0, 1, 2, 3].map((i) => (i === 0 ? 0 : easeOut(t, 1.3 + (i - 1) * 1.6, 2.1 + (i - 1) * 1.6, 2.0)));
    let xs = 0, ys = 0;
    const pos: [number, number][] = [];
    for (let j = 0; j < 4; j++) {
      xs += 0.27 * Math.pow(0.8, j) * em[j]!;
      ys = 0.2 * Math.sin(Math.PI * em[j]!);
      pos.push([xs, ys]);
      st.bottoms[j]!.position.set(xs, ys, 0);
      const l = j < 3 ? lift[j]! : 0;
      const shake = j === 3 ? 0.003 * Math.max(0, Math.sin(t * 9)) * seg(t, 6.2, 6.6) : 0;
      st.tops[j]!.position.set(xs - 0.28 * l * Math.pow(0.8, j), ys + 0.3 * l * (1 - 0.65 * l) + shake, -0.12 * l);
      st.tops[j]!.rotation.z = 0.55 * l;
    }
    const k = seg(t, 0, DESIGN);
    const fx = pos[3]![0];
    const p: V3 = [0.25 + 0.6 * fx * k, 0.4 - 0.22 * easeOut(t, 0, DESIGN, 1.6), 1.5 - 0.7 * easeOut(t, 0, DESIGN, 1.6)];
    const g: V3 = [fx * k * 0.9, 0.2 - 0.12 * k, 0];
    aim(ctx, f, p, g, 45 + 15 * k);
    ctx.flush(out, true);
    const fd = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(g[0], 0.08, 0));
    return beatPost(ctx, f, { bloom: 0.15, bloomThreshold: 1.0, halation: 0.2, grain: 0.03, vignette: 0.4, ca: 0.15, toneMap: 'agx', exposure: 1.05, depthFocusDist: fd, depthAperture: 8, depthDof: { enabled: true, near: 0.01, far: 20, maxRadius: 14, blades: 7 } });
  },
});
