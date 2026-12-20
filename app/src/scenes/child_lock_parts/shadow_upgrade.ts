// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Shadow play, upgraded: real 3D shadow puppets between an oil lamp and a cloth screen.
// - Puppets are flat die-cut card in 3D, jointed at shoulder/elbow/hip/knee, held on rods from below,
//   with pierced decoration and coloured translucent gels (a red heart window, a green poison label).
// - The cloth is lit by projecting the puppets from the lamp onto the screen plane (off-axis frustum),
//   averaged over jittered points on the flame: penumbra is physical (card at the cloth = crisp, the giant
//   hand near the lamp = huge and soft). Gels multiply, so overlapping colours mix like the real thing.
// Story (10 s): drink → the green-labelled bottle slides in → recoil → walk to the padlocked door → knock →
// the hand (THE BODY) looms in from the lamp side and settles over the lock.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { clamp } from '../../engine/util';
import { makeRT } from '../../engine/gl';
import { kelvin, tau, seg, easeOut, easeIn, handheld, aim, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre } from '../child_lock_wild/w5_shadowplay';

const DESIGN = 10.0;
const SCR = { w: 4.0, h: 2.25, cy: 2.0 };
const LAMP: V3 = [0.1, 2.15, -1.6];
const NS = 32;
const GROUND_Y = 1.1;

type Mats = { card: THREE.MeshBasicMaterial; gel: (c: THREE.ColorRepresentation) => THREE.MeshBasicMaterial };
function mats(): Mats {
  const base = (c: THREE.ColorRepresentation) => new THREE.MeshBasicMaterial({ color: c, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  return { card: base(new THREE.Color(0.035, 0.025, 0.02)), gel: base };
}
function shapeMesh(sh: THREE.Shape, m: THREE.Material, z = 0) {
  const me = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), m);
  me.position.z = z;
  return me;
}
function holeCircle(sh: THREE.Shape, x: number, y: number, r: number) { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); sh.holes.push(p); }
function limbShape(len: number, w0: number, w1: number) {
  const s = new THREE.Shape();
  s.moveTo(-w0 / 2, 0.01); s.quadraticCurveTo(0, w0 * 0.7, w0 / 2, 0.01); s.lineTo(w1 / 2, -len); s.quadraticCurveTo(0, -len - w1 * 0.7, -w1 / 2, -len); s.closePath();
  holeCircle(s, 0, -len * 0.5, Math.min(w0, w1) * 0.18);
  return s;
}

interface Puppet { root: THREE.Group; torso: THREE.Group; head: THREE.Group; arm: [THREE.Group, THREE.Group]; armB: [THREE.Group, THREE.Group]; legs: [THREE.Group, THREE.Group][]; hand: THREE.Object3D; glass: THREE.Group }
function buildFigure(M: Mats): Puppet {
  const root = new THREE.Group();
  const torso = new THREE.Group(); root.add(torso);
  const ts = new THREE.Shape();
  ts.moveTo(-0.045, 0); ts.lineTo(0.045, 0); ts.lineTo(0.06, 0.15); ts.quadraticCurveTo(0.065, 0.2, 0.03, 0.215); ts.lineTo(-0.035, 0.215); ts.quadraticCurveTo(-0.07, 0.2, -0.06, 0.15); ts.closePath();
  const heart = new THREE.Shape();
  heart.moveTo(0.012, 0.115); heart.bezierCurveTo(-0.02, 0.14, -0.012, 0.165, 0.012, 0.152); heart.bezierCurveTo(0.036, 0.165, 0.044, 0.14, 0.012, 0.115);
  ts.holes.push(new THREE.Path(heart.getPoints(24).reverse()));
  for (let i = 0; i < 3; i++) holeCircle(ts, -0.02 + i * 0.02, 0.05, 0.006);
  torso.add(shapeMesh(ts, M.card));
  torso.add(shapeMesh(heart, M.gel(new THREE.Color(1.0, 0.25, 0.12)), 0.001));
  const head = new THREE.Group(); head.position.set(0.0, 0.215, 0); torso.add(head);
  const hs = new THREE.Shape();
  hs.moveTo(-0.012, 0); hs.lineTo(0.014, 0); hs.lineTo(0.016, 0.02); hs.bezierCurveTo(0.07, 0.02, 0.06, 0.1, 0.02, 0.1); hs.bezierCurveTo(-0.04, 0.105, -0.05, 0.04, -0.015, 0.02); hs.closePath();
  // nose and lips on the profile (facing +x on screen = towards the door)
  const nose = new THREE.Shape(); nose.moveTo(0.05, 0.065); nose.lineTo(0.072, 0.05); nose.lineTo(0.05, 0.043); nose.closePath();
  holeCircle(hs, 0.03, 0.068, 0.006);
  head.add(shapeMesh(hs, M.card)); head.add(shapeMesh(nose, M.card));
  const mkArm = (z: number): [THREE.Group, THREE.Group] => {
    const up = new THREE.Group(); up.position.set(0.005, 0.195, z); torso.add(up);
    up.add(shapeMesh(limbShape(0.1, 0.026, 0.02), M.card));
    const lo = new THREE.Group(); lo.position.y = -0.1; up.add(lo);
    lo.add(shapeMesh(limbShape(0.09, 0.02, 0.018), M.card));
    const mitt = new THREE.Shape(); mitt.absellipse(0.004, -0.098, 0.016, 0.02, 0, Math.PI * 2, false, 0); lo.add(shapeMesh(mitt, M.card));
    return [up, lo];
  };
  const armB = mkArm(-0.004);
  const arm = mkArm(0.004);
  const hand = new THREE.Object3D(); hand.position.set(0.004, -0.1, 0); arm[1].add(hand);
  const legs: [THREE.Group, THREE.Group][] = [];
  for (const z of [-0.003, 0.003]) {
    const th = new THREE.Group(); th.position.set(0, 0.005, z); root.add(th);
    th.add(shapeMesh(limbShape(0.13, 0.034, 0.024), M.card));
    const sh = new THREE.Group(); sh.position.y = -0.13; th.add(sh);
    sh.add(shapeMesh(limbShape(0.125, 0.024, 0.018), M.card));
    const foot = new THREE.Shape(); foot.moveTo(-0.01, -0.12); foot.lineTo(0.04, -0.125); foot.quadraticCurveTo(0.045, -0.14, 0.03, -0.14); foot.lineTo(-0.012, -0.14); foot.closePath(); sh.add(shapeMesh(foot, M.card));
    legs.push([th, sh]);
  }
  // a glass in the hand: clear gel with a darker liquid band
  const glass = new THREE.Group(); hand.add(glass);
  const gs = new THREE.Shape(); gs.moveTo(-0.016, -0.05); gs.lineTo(0.016, -0.05); gs.lineTo(0.02, 0.02); gs.lineTo(-0.02, 0.02); gs.closePath();
  glass.add(shapeMesh(gs, M.gel(new THREE.Color(0.8, 0.88, 0.95))));
  const liq = new THREE.Shape(); liq.moveTo(-0.016, -0.05); liq.lineTo(0.016, -0.05); liq.lineTo(0.018, -0.015); liq.lineTo(-0.018, -0.015); liq.closePath();
  glass.add(shapeMesh(liq, M.gel(new THREE.Color(0.55, 0.7, 0.75)), 0.001));
  glass.position.set(0.02, 0.01, 0.002);
  return { root, torso, head, arm, armB, legs, hand, glass };
}

const SCREEN_FRAG = /* glsl */ `
uniform sampler2D uShadow; uniform vec3 uLamp; uniform float uInt; uniform vec2 uLampUV;
varying vec2 vUv;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 tr = texture2D(uShadow, vec2(1.0 - vUv.x, vUv.y)).rgb;
  vec2 d = (vUv - uLampUV) * vec2(16.0 / 9.0, 1.0);
  float fall = 1.0 / (1.0 + 2.6 * dot(d, d));
  float weave = 0.9 + 0.05 * sin(vUv.x * 2600.0) * sin(vUv.y * 1460.0) + 0.05 * (h(floor(vUv * vec2(900.0, 500.0))) - 0.5);
  float slub = 0.97 + 0.03 * sin(vUv.y * 90.0 + sin(vUv.x * 40.0) * 2.0);
  gl_FragColor = vec4(uLamp * uInt * fall * tr * weave * slub, 1.0);
}`;
const SCREEN_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

interface S { pscene: THREE.Scene; lampCam: THREE.Camera; sample: THREE.WebGLRenderTarget; accum: THREE.WebGLRenderTarget; screenU: Record<string, THREE.IUniform>; fig: Puppet; bottle: THREE.Group; lock: THREE.Group; door: THREE.Group; ghand: THREE.Group; rods: THREE.Mesh[]; fallen: THREE.Group; light: THREE.SpotLight }
const ST = new WeakMap<SceneContext, S>();

export default defineScene({
  id: 'shadow_upgrade',
  setup(ctx: SceneContext) {
    const th = buildTheatre(ctx);
    const M = mats();
    const pscene = new THREE.Scene();
    pscene.background = null;
    const fig = buildFigure(M);
    fig.root.position.set(-0.15, GROUND_Y + 0.47, -0.12);
    fig.root.scale.setScalar(1.7);
    pscene.add(fig.root);
    // table
    const tb = new THREE.Shape(); tb.moveTo(-0.9, GROUND_Y + 0.25); tb.lineTo(-0.45, GROUND_Y + 0.25); tb.lineTo(-0.45, GROUND_Y + 0.23); tb.lineTo(-0.47, GROUND_Y + 0.23); tb.lineTo(-0.47, GROUND_Y); tb.lineTo(-0.49, GROUND_Y); tb.lineTo(-0.49, GROUND_Y + 0.23); tb.lineTo(-0.86, GROUND_Y + 0.23); tb.lineTo(-0.86, GROUND_Y); tb.lineTo(-0.88, GROUND_Y); tb.lineTo(-0.88, GROUND_Y + 0.23); tb.lineTo(-0.9, GROUND_Y + 0.23); tb.closePath();
    const tableG = new THREE.Group(); tableG.position.set(-0.67, GROUND_Y, 0); tableG.scale.setScalar(1.5);
    const tm = shapeMesh(tb, M.card, -0.15); tm.position.set(0.67, -GROUND_Y, -0.15); tableG.add(tm); pscene.add(tableG);
    // poison bottle: card with a pierced skull, a green gel over the label window
    const bottle = new THREE.Group();
    const bs = new THREE.Shape(); bs.moveTo(-0.04, 0); bs.lineTo(0.04, 0); bs.lineTo(0.04, 0.12); bs.quadraticCurveTo(0.04, 0.15, 0.012, 0.155); bs.lineTo(0.012, 0.19); bs.lineTo(-0.012, 0.19); bs.lineTo(-0.012, 0.155); bs.quadraticCurveTo(-0.04, 0.15, -0.04, 0.12); bs.closePath();
    holeCircle(bs, 0, 0.075, 0.022);
    const sl = new THREE.Path(); sl.moveTo(-0.02, 0.035); sl.lineTo(0.02, 0.035); sl.lineTo(0.02, 0.043); sl.lineTo(-0.02, 0.043); sl.closePath(); bs.holes.push(sl);
    bottle.add(shapeMesh(bs, M.card));
    const label = new THREE.Shape(); label.moveTo(-0.03, 0.03); label.lineTo(0.03, 0.03); label.lineTo(0.03, 0.1); label.lineTo(-0.03, 0.1); label.closePath();
    bottle.add(shapeMesh(label, M.gel(new THREE.Color(0.35, 0.95, 0.4)), 0.001));
    bottle.position.set(-1.6, GROUND_Y + 0.375, -0.16); bottle.scale.setScalar(1.5);
    pscene.add(bottle);
    // door with arch + a big padlock (the child lock), pierced keyhole
    const door = new THREE.Group();
    const ds = new THREE.Shape(); ds.moveTo(0, 0); ds.lineTo(0.3, 0); ds.lineTo(0.3, 0.5); ds.quadraticCurveTo(0.15, 0.68, 0, 0.5); ds.closePath();
    for (let i = 0; i < 4; i++) holeCircle(ds, 0.15, 0.1 + i * 0.1, 0.008);
    door.add(shapeMesh(ds, M.card));
    door.position.set(0.9, GROUND_Y, -0.1); door.scale.setScalar(1.4);
    pscene.add(door);
    const lock = new THREE.Group();
    const ls = new THREE.Shape(); ls.moveTo(-0.05, -0.05); ls.lineTo(0.05, -0.05); ls.lineTo(0.05, 0.03); ls.lineTo(-0.05, 0.03); ls.closePath();
    const kh = new THREE.Path(); kh.absarc(0, -0.005, 0.009, 0, Math.PI * 2, true); ls.holes.push(kh);
    const kh2 = new THREE.Path(); kh2.moveTo(-0.004, -0.01); kh2.lineTo(0.004, -0.01); kh2.lineTo(0.004, -0.035); kh2.lineTo(-0.004, -0.035); kh2.closePath(); ls.holes.push(kh2);
    lock.add(shapeMesh(ls, M.card));
    const shk = new THREE.Shape(); shk.absarc(0, 0.03, 0.04, 0, Math.PI, false); shk.lineTo(-0.028, 0.03); shk.absarc(0, 0.03, 0.028, Math.PI, 0, true); shk.closePath();
    lock.add(shapeMesh(shk, M.card));
    lock.position.set(0.93, GROUND_Y + 0.37, -0.095); lock.scale.setScalar(1.5);
    pscene.add(lock);
    // floor rail
    const rail = new THREE.Shape(); rail.moveTo(-2, GROUND_Y - 0.02); rail.lineTo(2, GROUND_Y - 0.02); rail.lineTo(2, GROUND_Y - 0.4); rail.lineTo(-2, GROUND_Y - 0.4); rail.closePath();
    pscene.add(shapeMesh(rail, M.card, -0.05));
    // the body's hand: a big card hand that starts near the cloth and travels towards the lamp
    const ghand = new THREE.Group();
    // a spread hand: rounded palm, four fingers with knuckle notches, an angled thumb, a short wrist
    const palm = new THREE.Shape();
    palm.moveTo(-0.1, -0.09); palm.quadraticCurveTo(-0.11, 0.05, -0.085, 0.07); palm.lineTo(0.085, 0.07); palm.quadraticCurveTo(0.11, 0.05, 0.1, -0.09);
    palm.lineTo(0.06, -0.2); palm.lineTo(-0.06, -0.2); palm.closePath();
    ghand.add(shapeMesh(palm, M.card));
    [[-0.07, 0.15, 0.12], [-0.025, 0.19, 0.04], [0.022, 0.185, -0.03], [0.065, 0.14, -0.12]].forEach(([x, len, ang]) => {
      const fg = new THREE.Group(); fg.position.set(x!, 0.06, 0); fg.rotation.z = ang!;
      const fs = new THREE.Shape(); fs.moveTo(-0.016, 0); fs.lineTo(-0.014, len! * 0.55); fs.lineTo(-0.017, len! * 0.6); fs.lineTo(-0.013, len!); fs.quadraticCurveTo(0, len! + 0.02, 0.013, len!); fs.lineTo(0.017, len! * 0.6); fs.lineTo(0.014, len! * 0.55); fs.lineTo(0.016, 0); fs.closePath();
      fg.add(shapeMesh(fs, M.card)); ghand.add(fg);
    });
    const thumb = new THREE.Group(); thumb.position.set(-0.095, -0.03, 0); thumb.rotation.z = 0.95;
    const tsh = new THREE.Shape(); tsh.moveTo(-0.02, 0); tsh.lineTo(-0.017, 0.11); tsh.quadraticCurveTo(0, 0.13, 0.017, 0.11); tsh.lineTo(0.022, 0); tsh.closePath();
    thumb.add(shapeMesh(tsh, M.card)); ghand.add(thumb);
    ghand.rotation.z = Math.PI;
    pscene.add(ghand);
    // puppeteer rods (thin dark sticks into the figure's neck and hand, out through the bottom)
    const rods: THREE.Mesh[] = [];
    for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 1, 6), M.card); pscene.add(r); rods.push(r); }
    // the dropped glass
    const fallen = new THREE.Group();
    const fg = new THREE.Shape(); fg.moveTo(-0.02, -0.035); fg.lineTo(0.02, -0.035); fg.lineTo(0.025, 0.035); fg.lineTo(-0.025, 0.035); fg.closePath();
    fallen.add(shapeMesh(fg, M.gel(new THREE.Color(0.8, 0.88, 0.95)))); fallen.visible = false; fallen.scale.setScalar(1.7); pscene.add(fallen);
    // lamp "camera" + render targets
    const lampCam = new THREE.Camera();
    const sample = makeRT(1600, 900, { depthTexture: false });
    const accum = makeRT(1600, 900, { depthTexture: false });
    // swap the theatre's canvas screen for the physically lit cloth
    const screen = ctx.scene3D.getObjectByName('shadow_screen') as THREE.Mesh;
    const screenU = { uShadow: { value: accum.texture }, uLamp: { value: kelvin(2300) }, uInt: { value: 2.2 }, uLampUV: { value: new THREE.Vector2(0.5 - LAMP[0] / SCR.w, (LAMP[1] - (SCR.cy - SCR.h / 2)) / SCR.h) } };
    screen.material = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERT, fragmentShader: SCREEN_FRAG, uniforms: screenU });
    ST.set(ctx, { pscene, lampCam, sample, accum, screenU, fig, bottle, lock, door, ghand, rods, fallen, light: th.screenLight });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    const r = ctx.renderer;
    const F = st.fig;
    // ---- choreography (rod puppetry: slightly floaty, with little overshoots)
    const lift = seg(t, 0.5, 1.7) * (1 - seg(t, 2.4, 2.7));
    const see = seg(t, 2.5, 2.9);
    const recoil = seg(t, 2.8, 3.3) * (1 - seg(t, 4.0, 4.4));
    const walk = seg(t, 4.2, 6.0);
    const knockT = [6.3, 6.8, 7.3];
    const knock = knockT.reduce((a, k) => a + Math.exp(-Math.pow((t - k) * 10, 2)), 0);
    const atDoor = seg(t, 5.9, 6.2) * (1 - seg(t, 7.8, 8.3));
    const bob = walk > 0 && walk < 1 ? Math.abs(Math.sin(walk * 14)) * 0.018 : 0;
    F.root.position.set(-0.15 + 0.65 * walk, GROUND_Y + 0.47 + bob + Math.sin(t * 1.7) * 0.003, -0.12);
    F.torso.rotation.z = 0.25 * recoil + 0.06 * Math.sin(t * 2) * see * (1 - walk) + 0.1 * knock;
    F.head.rotation.z = 0.35 * lift - 0.3 * see * (1 - walk) + 0.25 * seg(t, 7.8, 8.6);
    F.arm[0].rotation.z = 1.9 * lift + 1.4 * recoil * 0 + (1.35 + 0.35 * knock) * atDoor + 0.25 * Math.sin(walk * 14) * (walk > 0 && walk < 1 ? 1 : 0);
    F.arm[1].rotation.z = 1.2 * lift + 0.5 * atDoor;
    F.armB[0].rotation.z = 2.4 * recoil - 0.25 * Math.sin(walk * 14) * (walk > 0 && walk < 1 ? 1 : 0);
    F.armB[1].rotation.z = 1.6 * recoil;
    F.legs.forEach(([th, sh], i) => {
      const ph = walk > 0 && walk < 1 ? Math.sin(walk * 14 + i * Math.PI) : 0;
      th.rotation.z = 0.5 * ph - 0.12 * recoil * (i ? 1 : -1);
      sh.rotation.z = -0.5 * Math.max(0, -ph);
    });
    F.glass.visible = t < 2.75;
    F.glass.rotation.z = -1.3 * lift;
    st.fallen.visible = t >= 2.75 && t < 4.5;
    if (st.fallen.visible) { const d = t - 2.75; const hp = new THREE.Vector3(); F.hand.getWorldPosition(hp); st.fallen.position.set(-0.05 + 0.15 * d, Math.max(GROUND_Y + 0.06, GROUND_Y + 0.55 - 4.9 * d * d), -0.13); st.fallen.rotation.z = Math.min(1.57, d * 9); }
    st.bottle.position.x = -1.6 + 0.8 * easeOut(t, 2.3, 2.9, 3);
    const jolt = knockT.reduce((a, k) => a + (t > k ? Math.exp(-(t - k) * 12) : 0), 0);
    st.door.position.x = 0.9 + 0.005 * jolt;
    st.lock.rotation.z = Math.sin(t * 18) * jolt * 0.2;
    // the hand: enters close to the cloth, then travels back towards the lamp: it grows and softens
    const gh = easeIn(t, 7.6, 8.4, 2) * (1 - 0) ;
    const back = easeOut(t, 8.2, 9.8, 2.4);
    // path chosen so its shadow stays centred on the padlock while it retreats towards the lamp (grows + softens)
    st.ghand.position.set(1.0 - 0.535 * back, 2.75 - 0.25 * gh - 0.65 * back, -0.3 - 0.65 * back);
    st.ghand.rotation.z = Math.PI + 0.2 - 0.12 * back;
    st.ghand.scale.setScalar(1.55);
    st.ghand.visible = t > 7.5;
    // rods: neck and hand to below the stage
    st.pscene.updateMatrixWorld(true);
    const anchors = [new THREE.Vector3(), new THREE.Vector3()];
    F.head.getWorldPosition(anchors[0]!); F.hand.getWorldPosition(anchors[1]!);
    st.rods.forEach((rod, i) => {
      const a = anchors[i]!, b = new THREE.Vector3(a.x + (i ? 0.25 : -0.05), GROUND_Y - 0.6, a.z - 0.01);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      rod.position.copy(mid);
      rod.scale.set(1, a.distanceTo(b), 1);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
    });
    // ---- lamp: flickering flame; jittered samples over the flame disc
    const flick = 0.92 + 0.05 * Math.sin(t * 9.3) + 0.03 * Math.sin(t * 23.1) + 0.02 * Math.sin(t * 41.0);
    st.screenU.uInt!.value = 2.3 * flick;
    st.light.intensity = 18 * flick;
    r.setRenderTarget(st.accum); r.setClearColor(0x000000, 1); r.clear(true, false, false);
    const cam = st.lampCam;
    for (let s = 0; s < NS; s++) {
      const a = (s / NS) * Math.PI * 2 * 2.39996 + t * 0.7, rr = 0.05 * Math.sqrt((s + 0.5) / NS);
      const L = new THREE.Vector3(LAMP[0] + Math.cos(a) * rr + Math.sin(t * 3.1) * 0.004, LAMP[1] + Math.sin(a) * rr * 1.6 + Math.sin(t * 5.3) * 0.006, LAMP[2]);
      cam.position.copy(L);
      cam.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
      cam.updateMatrixWorld(true);
      const d = -L.z, n = 0.05, fz = 10;
      const x0 = -SCR.w / 2, x1 = SCR.w / 2, y0 = SCR.cy - SCR.h / 2, y1 = SCR.cy + SCR.h / 2;
      (cam as THREE.Camera).projectionMatrix.makePerspective((L.x - x1) * n / d, (L.x - x0) * n / d, (y1 - L.y) * n / d, (y0 - L.y) * n / d, n, fz);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      r.setRenderTarget(st.sample); r.setClearColor(0xffffff, 1); r.clear(true, false, false);
      r.render(st.pscene, cam);
      ctx.sceneCtx.comp.draw(r, st.sample.texture, st.accum, { mode: 'add', opacity: 1 / NS });
    }
    r.setClearColor(0x000000, 0);
    r.resetState();
    // ---- audience camera
    const k = seg(t, 0, DESIGN);
    const hh = handheld(t, 0.008, 0.3);
    const p: V3 = [0.2 - 0.3 * k + hh[0], 1.75 + hh[1], 5.0 - 1.2 * easeOut(t, 0, DESIGN, 1.6) + hh[2]];
    aim(ctx, f, p, [0.05 + 0.25 * k, 1.85, 0], 32 + 6 * k);
    ctx.flush(out, true);
    void clamp;
    return beatPost(ctx, f, { bloom: 0.4, bloomThreshold: 0.85, halation: 0.45, grain: 0.055, vignette: 0.45, ca: 0.35, toneMap: 'agx', exposure: 1.0, depthFocusDist: Math.abs(p[2]), depthAperture: 16, depthDof: { enabled: true, near: 0.05, far: 60, maxRadius: 18, blades: 7 } });
  },
});
