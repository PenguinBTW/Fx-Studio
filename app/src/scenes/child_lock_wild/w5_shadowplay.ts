// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// W5 "Shadow Play" (shadow-puppet theatre): the whole short told as a fable on a lamp-lit cloth screen,
// seen past the silhouettes of an audience. A cut-out figure drinks, sees the poison bottle, clutches its
// throat, runs to a door with a giant padlock and knocks. A huge, blurry real hand (close to the lamp)
// comes down over the lock: the body decides, not you. Shadows are drawn per frame with penumbra that
// grows with each puppet's distance from the screen. 9 s.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { clamp } from '../../engine/util';
import { kelvin, tau, seg, easeOut, easeIn, handheld, aim, canvasTex, makeNoise, beatPost, type V3 } from '../child_lock_lab/lib/kit';

const DESIGN = 9.0;
export const CW = 1280, CH = 720, GROUND = 585;

export function weave(): HTMLCanvasElement {
  const nz = makeNoise(4);
  const cv = document.createElement('canvas');
  cv.width = CW; cv.height = CH;
  const c = cv.getContext('2d')!;
  const img = c.createImageData(CW, CH);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const i = (y * CW + x) * 4;
    const w = 0.9 + 0.05 * Math.sin(x * 2.3) + 0.05 * Math.sin(y * 2.1) + 0.06 * (nz.fbm(x / 40, y / 40, 3) - 0.5);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, w * 255));
    img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  return cv;
}

export function limb(c: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, w: number) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.roundRect(-w / 2, -w / 2, w, len + w / 2, w / 2);
  c.fill();
  c.restore();
  return [x + Math.sin(-a) * len, y + Math.cos(a) * len] as const;
}

export function drawFigure(c: CanvasRenderingContext2D, x: number, t: number, pose: { lean: number; aU: number; aF: number; bU: number; bF: number; walk: number; head: number }) {
  const hip = [x, GROUND - 115] as const;
  // legs
  const sw = Math.sin(pose.walk) * 0.55;
  for (const s of [1, -1]) {
    const [kx, ky] = limb(c, hip[0], hip[1], sw * s, 60, 18);
    limb(c, kx, ky, sw * s * 0.4 - Math.max(0, -Math.sin(pose.walk) * s) * 0.5, 58, 15);
    c.beginPath();
    c.ellipse(kx + Math.sin(-(sw * s * 0.4)) * 58 + 10, Math.min(GROUND - 5, ky + 58), 16, 7, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.save();
  c.translate(hip[0], hip[1]);
  c.rotate(pose.lean);
  // torso
  c.beginPath();
  c.moveTo(-22, 0); c.lineTo(22, 0); c.lineTo(28, -88); c.quadraticCurveTo(0, -102, -26, -88); c.closePath();
  c.fill();
  // neck + head (profile, facing right, with a nose)
  c.fillRect(-7, -112, 14, 20);
  c.save();
  c.translate(2, -138);
  c.rotate(pose.head);
  c.beginPath();
  c.arc(0, 0, 30, 0, Math.PI * 2);
  c.moveTo(26, -6); c.lineTo(40, 6); c.lineTo(26, 10);
  c.fill();
  c.restore();
  // arms: back arm (b*) and front arm (a*); returns the front hand position in local coords
  const [bx, by] = limb(c, -6, -82, pose.bU, 52, 14);
  limb(c, bx, by, pose.bU + pose.bF, 48, 12);
  const [ax, ay] = limb(c, 8, -82, pose.aU, 52, 15);
  const [hx, hy] = limb(c, ax, ay, pose.aU + pose.aF, 48, 13);
  c.restore();
  const ca = Math.cos(pose.lean), sa = Math.sin(pose.lean);
  return [hip[0] + hx * ca - hy * sa, hip[1] + hx * sa + hy * ca] as const;
}


export interface Theatre { cv: HTMLCanvasElement; c: CanvasRenderingContext2D; tex: THREE.CanvasTexture; weave: HTMLCanvasElement; screenLight: THREE.SpotLight }

/** The shadow theatre: cloth screen (canvas texture), proscenium, velvet, audience silhouettes, screen glow. */
export function buildTheatre(ctx: SceneContext): Theatre {
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.05;
    cam.far = 60;
    s.background = new THREE.Color(0.004, 0.003, 0.003);
    const cv = document.createElement('canvas');
    cv.width = CW; cv.height = CH;
    const c = cv.getContext('2d')!;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.25), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.5, 1.5, 1.5) }));
    screen.position.set(0, 2.0, 0);
    screen.name = 'shadow_screen';
    screen.userData.fx_entity = 'w5.shadow_screen';
    s.add(screen);
    // proscenium: dark wood frame and red velvet curtains with folds
    const woodM = new THREE.MeshStandardMaterial({ color: 0x2a160c, roughness: 0.5 });
    for (const [w, h, x, y] of [[4.6, 0.3, 0, 3.28], [4.6, 0.5, 0, 0.62], [0.3, 3.0, -2.15, 2.0], [0.3, 3.0, 2.15, 2.0]] as number[][]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w!, h!, 0.2), woodM);
      b.position.set(x!, y!, 0.05);
      s.add(b);
    }
    const velvet = new THREE.MeshStandardMaterial({ color: 0x5a0a0c, roughness: 0.85, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const g = new THREE.PlaneGeometry(1.4, 3.6, 60, 1);
      const pa = g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 18) * 0.06);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, velvet);
      m.position.set(side * 2.75, 2.1, 0.25);
      s.add(m);
    }
    // the audience: dark heads and shoulders between us and the screen
    const crowd = new THREE.MeshStandardMaterial({ color: 0x0d0a09, roughness: 0.7 });
    const seats: [number, number, number][] = [[-1.6, 1.55, 3.0], [-0.55, 1.62, 3.3], [0.7, 1.5, 3.1], [1.75, 1.6, 3.4], [-1.1, 1.45, 4.6], [0.15, 1.5, 4.9], [1.3, 1.42, 4.7]];
    for (const [x, y, z] of seats) {
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), crowd);
      head.scale.set(1, 1.15, 1);
      head.position.set(x, y, z);
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), crowd);
      sh.scale.set(1, 0.55, 0.6);
      sh.position.set(x, y - 0.32, z);
      s.add(head, sh);
    }
    const screenLight = new THREE.SpotLight(kelvin(2600), 18, 12, 0.9, 0.8, 1.6);
    screenLight.position.set(0, 2.0, -0.1);
    screenLight.target.position.set(0, 1.5, 4);
    s.add(screenLight, screenLight.target);
    return { cv, c, tex, weave: weave(), screenLight };
}

/** Lamp-lit cloth: warm radial falloff that breathes with `flick`. */
export function paintLamp(c: CanvasRenderingContext2D, t: number, flick: number) {
  const lx = 640 + Math.sin(t * 1.3) * 6, ly = 300;
  const g = c.createRadialGradient(lx, ly, 20, lx, ly, 820);
  g.addColorStop(0, `rgb(${255 * flick},${222 * flick},${160 * flick})`);
  g.addColorStop(0.5, `rgb(${210 * flick},${130 * flick},${60 * flick})`);
  g.addColorStop(1, `rgb(${70 * flick},${28 * flick},${10 * flick})`);
  c.globalCompositeOperation = 'source-over';
  c.filter = 'none';
  c.globalAlpha = 1;
  c.fillStyle = g;
  c.fillRect(0, 0, CW, CH);
}

/** The body's hand: close to the lamp, so huge, soft and dark. */
export function giantHand(c: CanvasRenderingContext2D, x: number, y: number, rot: number, scale = 3.4) {
  c.save();
  c.filter = 'blur(16px)';
  c.globalAlpha = 0.9;
  c.translate(x, y);
  c.rotate(rot);
  c.scale(scale, scale);
  c.beginPath();
  c.roundRect(-55, -10, 110, 120, 40);
  for (let k = 0; k < 4; k++) c.roundRect(-52 + k * 28, 95, 22, 95 - Math.abs(k - 1.5) * 14, 11);
  c.roundRect(48, 30, 70, 22, 11);
  c.fill();
  c.restore();
}

const ST = new WeakMap<SceneContext, Theatre>();

export default defineScene({
  id: 'w5_shadowplay',
  setup(ctx: SceneContext) {
    ST.set(ctx, buildTheatre(ctx));
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    const c = st.c;
    // the oil lamp behind the screen breathes and gutters
    const flick = 0.9 + 0.06 * Math.sin(t * 9.1) + 0.04 * Math.sin(t * 23.7) - (t > 7.4 ? 0.25 * Math.abs(Math.sin(t * 31)) * seg(t, 7.4, 8.0) : 0);
    const lx = 640 + Math.sin(t * 1.3) * 6, ly = 300;
    const g = c.createRadialGradient(lx, ly, 20, lx, ly, 820);
    g.addColorStop(0, `rgb(${255 * flick},${222 * flick},${160 * flick})`);
    g.addColorStop(0.5, `rgb(${210 * flick},${130 * flick},${60 * flick})`);
    g.addColorStop(1, `rgb(${70 * flick},${28 * flick},${10 * flick})`);
    c.globalCompositeOperation = 'source-over';
    c.filter = 'none';
    c.fillStyle = g;
    c.fillRect(0, 0, CW, CH);
    const ink = 'rgba(24,12,6,0.93)';
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.filter = 'blur(1.2px)';
    // table + poison bottle
    c.fillRect(250, GROUND - 120, 230, 12);
    c.fillRect(268, GROUND - 110, 10, 110);
    c.fillRect(452, GROUND - 110, 10, 110);
    const bIn = easeOut(t, 2.35, 2.85, 3);
    const bx = 180 + 160 * bIn;
    if (t > 2.3) {
      c.beginPath();
      c.moveTo(bx - 30, GROUND - 120); c.lineTo(bx - 30, GROUND - 205); c.quadraticCurveTo(bx - 30, GROUND - 225, bx - 10, GROUND - 230);
      c.lineTo(bx - 10, GROUND - 255); c.lineTo(bx + 10, GROUND - 255); c.lineTo(bx + 10, GROUND - 230); c.quadraticCurveTo(bx + 30, GROUND - 225, bx + 30, GROUND - 205); c.lineTo(bx + 30, GROUND - 120);
      c.closePath();
      c.fill();
      // cut-out crossbones in the label let the lamp through
      c.save();
      c.globalCompositeOperation = 'destination-out';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(bx - 14, GROUND - 190); c.lineTo(bx + 14, GROUND - 150); c.moveTo(bx + 14, GROUND - 190); c.lineTo(bx - 14, GROUND - 150);
      c.stroke();
      c.beginPath(); c.arc(bx, GROUND - 205, 8, 0, Math.PI * 2); c.fill();
      c.restore();
      c.fillStyle = ink;
    }
    // the door with a giant padlock (the child lock); it jumps when knocked
    const KN = [5.75, 6.25, 6.75];
    let jolt = 0;
    for (const k of KN) jolt += t > k ? Math.exp(-(t - k) * 14) : 0;
    const dj = jolt * 3;
    c.beginPath();
    c.moveTo(990 + dj, GROUND); c.lineTo(990 + dj, GROUND - 260); c.quadraticCurveTo(1060 + dj, GROUND - 330, 1130 + dj, GROUND - 260); c.lineTo(1130 + dj, GROUND); c.closePath();
    c.fill();
    c.fillRect(960, GROUND - 4, 210, 8);
    const sway = Math.sin(t * 18) * jolt * 0.25;
    c.save();
    c.translate(1000 + dj, GROUND - 150);
    c.rotate(sway);
    c.lineWidth = 11;
    c.beginPath();
    c.arc(0, -8, 22, Math.PI, 0);
    c.stroke();
    c.fillRect(-32, -8, 64, 54);
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.arc(0, 12, 6, 0, Math.PI * 2); c.fill(); c.fillRect(-2.5, 14, 5, 16);
    c.restore();
    c.restore();
    c.fillStyle = ink;
    // the figure's story
    const lift = seg(t, 0.6, 1.9) * (1 - seg(t, 2.5, 2.8));
    const recoil = seg(t, 2.55, 3.0);
    const throat = seg(t, 2.9, 3.5) * (1 - seg(t, 4.2, 4.6));
    const run = seg(t, 4.2, 5.55);
    const x = 520 + 400 * run;
    const knockA = KN.reduce((acc, k) => acc + Math.exp(-Math.pow((t - k) * 9, 2)), 0);
    const atDoor = seg(t, 5.5, 5.7);
    const hand = drawFigure(c, x, t, {
      lean: -0.18 * recoil * (1 - run) + 0.12 * Math.sin(t * 6) * throat + 0.16 * (run > 0 && run < 1 ? 1 : 0) * Math.sin(run * Math.PI),
      aU: -(0.4 + 1.9 * lift) * (1 - throat) - 2.5 * throat * (1 - run) - (1.2 + 0.8 * knockA) * atDoor,
      aF: -(0.6 + 0.9 * lift) * (1 - throat) - 1.4 * throat - 0.6 * atDoor,
      bU: 0.2 - 2.3 * throat + 0.4 * Math.sin(run * 30) * (run > 0 && run < 1 ? 1 : 0),
      bF: -1.5 * throat - 0.3,
      walk: run > 0 && run < 1 ? run * 26 : 0,
      head: -0.35 * lift + 0.4 * recoil * (1 - run) - 0.3 * seg(t, 7.3, 8.0),
    });
    // the glass: in the hand, then dropped
    if (t < 2.6) {
      c.save();
      c.translate(hand[0] + 6, hand[1] - 8);
      c.rotate(-1.2 * lift);
      c.globalAlpha = 0.55;
      c.beginPath(); c.moveTo(-12, -40); c.lineTo(12, -40); c.lineTo(9, 0); c.lineTo(-9, 0); c.closePath(); c.fill();
      c.globalAlpha = 0.9;
      c.fillRect(-10, -14 + 12 * lift, 20, 14 - 12 * lift);
      c.restore();
    } else if (t < 3.3) {
      const d = t - 2.6;
      c.save();
      c.translate(hand[0] + 6 + d * 40, Math.min(GROUND - 6, hand[1] + 0.5 * 2400 * d * d));
      c.rotate(d * 9);
      c.globalAlpha = 0.6;
      c.beginPath(); c.moveTo(-12, -40); c.lineTo(12, -40); c.lineTo(9, 0); c.lineTo(-9, 0); c.closePath(); c.fill();
      c.restore();
    }
    // the giant hand: close to the lamp, so huge, soft and darker at the core
    const gh = easeOut(t, 7.2, 8.6, 2.4);
    if (gh > 0) {
      c.save();
      c.filter = 'blur(16px)';
      c.globalAlpha = 0.9;
      c.translate(1080, -520 + 640 * gh);
      c.rotate(0.25);
      c.scale(3.4, 3.4);
      c.beginPath();
      c.roundRect(-55, -10, 110, 120, 40);
      for (let k = 0; k < 4; k++) c.roundRect(-52 + k * 28, 95, 22, 95 - Math.abs(k - 1.5) * 14, 11);
      c.roundRect(48, 30, 70, 22, 11);
      c.fill();
      c.restore();
    }
    c.filter = 'none';
    // cloth weave and a little hot-spot bloom at the lamp
    c.globalCompositeOperation = 'multiply';
    c.drawImage(st.weave, 0, 0);
    c.globalCompositeOperation = 'source-over';
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 18 * flick;

    // camera: from the back row, a slow push toward the screen over the heads
    const k = seg(t, 0, DESIGN);
    const hh = handheld(t, 0.008, 0.3);
    const p: V3 = [0.35 - 0.3 * k + hh[0], 1.75 + 0.1 * k + hh[1], 7.2 - 2.4 * easeIn(t, 0, DESIGN, 1.3) + hh[2]];
    aim(ctx, f, p, [0.15 * (1 - k) + 0.25 * k, 2.0, 0], 32 + 10 * k);
    ctx.flush(out, true);
    return beatPost(ctx, f, {
      bloom: 0.35, bloomThreshold: 0.9, halation: 0.4, grain: 0.06, vignette: 0.45, ca: 0.4, toneMap: 'agx', exposure: 1.0,
      depthFocusDist: Math.abs(p[2]), depthAperture: 16, depthDof: { enabled: true, near: 0.05, far: 60, maxRadius: 18, blades: 7 },
    });
  },
});
