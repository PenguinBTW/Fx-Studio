// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Pop-up book (real 3D paper): a children's book opens on a lamp-lit desk; three die-cut card layers stand
// up from the gutter: the fork in the road with two doors (one padlocked), YOU at the split, grass in front.
// A paper pull-tab slides and the right-hand door swings open. Fits Beat 7 (the fork) and the title itself:
// a child lock, told as a children's book. 7.5 s.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { kelvin, tau, seg, easeOut, handheld, aim, enableShadows, canvasTex, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';

const DESIGN = 7.5;
const W = 1.0, D = 0.7; // page size (m): x across both pages, z depth of a page

type Layer = { pivot: THREE.Group; z: number };
const ST = new WeakMap<SceneContext, { cover: THREE.Group; layers: Layer[]; door: THREE.Group; tab: THREE.Mesh }>();

function card(draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) {
  const tex = canvasTex(1024, Math.round((1024 * h) / w), (c, cw, ch) => { c.clearRect(0, 0, cw, ch); draw(c, cw, ch); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export default defineScene({
  id: 'popup_book',
  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.02;
    cam.far = 30;
    s.background = new THREE.Color(0.02, 0.015, 0.01);
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.55 }));
    desk.rotation.x = -Math.PI / 2;
    desk.receiveShadow = true;
    s.add(desk);
    const board = new THREE.MeshStandardMaterial({ color: 0x7a1f1a, roughness: 0.6 });
    const paper = new THREE.MeshStandardMaterial({ color: 0xf1e9d8, roughness: 0.95 });
    const right = new THREE.Mesh(new THREE.BoxGeometry(W / 2, 0.012, D), [board, board, paper, board, board, board]);
    right.position.set(W / 4, 0.006, 0);
    right.receiveShadow = right.castShadow = true;
    s.add(right);
    const cover = new THREE.Group();
    const left = new THREE.Mesh(new THREE.BoxGeometry(W / 2, 0.012, D), [board, board, paper, board, board, board]);
    left.position.set(-W / 4, 0.006, 0);
    left.receiveShadow = left.castShadow = true;
    cover.add(left);
    s.add(cover);
    const ink = '#2b211a';
    // layers stand up from the gutter line x=0? no: pop-ups hinge on a line parallel to the gutter at depth z
    const layers: Layer[] = [];
    const mk = (z: number, w: number, h: number, draw: (c: CanvasRenderingContext2D, cw: number, ch: number) => void) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0.013, z);
      const m = card(draw, w, h);
      m.position.y = h / 2;
      pivot.add(m);
      s.add(pivot);
      layers.push({ pivot, z });
      return pivot;
    };
    // back: the fork with two doors (the right door is a separate hinged flap)
    mk(-0.22, 0.9, 0.42, (c, w, h) => {
      c.fillStyle = '#efe6d2'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.35); c.quadraticCurveTo(w * 0.25, h * 0.05, w * 0.5, h * 0.2); c.quadraticCurveTo(w * 0.75, h * 0.02, w, h * 0.3); c.lineTo(w, h); c.closePath(); c.fill();
      c.strokeStyle = ink; c.lineWidth = 6; c.stroke();
      c.fillStyle = 'rgba(120,150,190,0.35)'; c.fillRect(0, h * 0.4, w, h * 0.3);
      c.fillStyle = ink;
      c.fillRect(w * 0.16, h * 0.42, w * 0.14, h * 0.52);
      c.lineWidth = 10; c.beginPath(); c.arc(w * 0.23, h * 0.66, 22, Math.PI, 0); c.stroke(); c.fillRect(w * 0.23 - 28, h * 0.66, 56, 46);
      c.fillStyle = '#ffd98a'; c.fillRect(w * 0.7, h * 0.42, w * 0.14, h * 0.52);
      c.fillStyle = ink; c.font = fontCss('Cormorant-600', 54); c.textAlign = 'center'; c.fillText('which way?', w * 0.5, h * 0.3);
    });
    const door = new THREE.Group();
    door.position.set(0.9 * 0.7 - 0.45, 0.013 + 0.42 * 0.06 + 0.0, -0.215);
    const leaf = card((c, w, h) => { c.fillStyle = '#6b3d22'; c.fillRect(0, 0, w, h); c.strokeStyle = ink; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#d9b25a'; c.beginPath(); c.arc(w * 0.82, h * 0.5, 14, 0, 7); c.fill(); }, 0.9 * 0.14, 0.42 * 0.52);
    leaf.geometry.translate((0.9 * 0.14) / 2, (0.42 * 0.52) / 2, 0);
    door.add(leaf);
    s.add(door);
    // middle: YOU at the split
    mk(-0.05, 0.12, 0.2, (c, w, h) => {
      c.fillStyle = ink;
      c.beginPath(); c.arc(w * 0.5, h * 0.16, w * 0.16, 0, 7); c.fill();
      c.fillRect(w * 0.36, h * 0.27, w * 0.28, h * 0.38); c.fillRect(w * 0.38, h * 0.62, w * 0.09, h * 0.36); c.fillRect(w * 0.53, h * 0.62, w * 0.09, h * 0.36);
    });
    // front: grass and the two paths on the ground
    mk(0.12, 0.95, 0.09, (c, w, h) => {
      c.fillStyle = '#4f7a3a';
      for (let i = 0; i < 70; i++) { const x = (i / 70) * w; c.beginPath(); c.moveTo(x, h); c.lineTo(x + 6, h * (0.1 + 0.5 * ((i * 37) % 10) / 10)); c.lineTo(x + 14, h); c.fill(); }
    });
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, 0.08), new THREE.MeshStandardMaterial({ color: 0xd8c39a, roughness: 0.8 }));
    tab.position.set(0.36, 0.016, D / 2 + 0.02);
    tab.castShadow = true;
    s.add(tab);
    const lamp = new THREE.SpotLight(kelvin(2900), 14, 6, 0.7, 0.6, 1.5);
    lamp.position.set(-0.9, 1.3, 0.6);
    lamp.target.position.set(0, 0, -0.1);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(2048, 2048);
    lamp.shadow.bias = -0.0003;
    s.add(lamp, lamp.target);
    s.add(new THREE.HemisphereLight(new THREE.Color(0.5, 0.55, 0.7), new THREE.Color(0.2, 0.12, 0.08), 0.25));
    ST.set(ctx, { cover, layers, door, tab });
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    // the book opens: left board swings from closed (over the right page) to flat; the layers rise with it
    const open = easeOut(t, 0.2, 2.2, 2.4);
    st.cover.rotation.z = -Math.PI * (1 - open);
    st.layers.forEach((l, i) => { l.pivot.rotation.x = -Math.PI / 2 * (1 - seg(t, 0.8 + i * 0.15, 2.4 + i * 0.15)); });
    const rise = seg(t, 0.8, 2.4);
    st.door.visible = rise > 0.98;
    // the pull-tab slides out and swings the right door open
    const pull = easeOut(t, 3.6, 4.6, 2);
    st.tab.position.z = D / 2 + 0.02 + 0.07 * pull;
    st.door.rotation.y = -1.6 * pull;
    const k = seg(t, 0, DESIGN);
    const hh = handheld(t, 0.002, 0.3);
    const p: V3 = [0.12 - 0.1 * k + hh[0], 0.42 - 0.12 * easeOut(t, 0, DESIGN, 1.8) + hh[1], 0.95 - 0.25 * k + hh[2]];
    const g: V3 = [0.02, 0.12, -0.12];
    aim(ctx, f, p, g, 40 + 6 * k);
    ctx.flush(out, true);
    const fd = new THREE.Vector3(...p).distanceTo(new THREE.Vector3(0, 0.1, -0.05));
    return beatPost(ctx, f, { bloom: 0.2, bloomThreshold: 1.0, halation: 0.25, grain: 0.035, vignette: 0.4, ca: 0.2, toneMap: 'agx', exposure: 1.05, depthFocusDist: fd, depthAperture: 9, depthDof: { enabled: true, near: 0.02, far: 30, maxRadius: 14, blades: 7 } });
  },
});
