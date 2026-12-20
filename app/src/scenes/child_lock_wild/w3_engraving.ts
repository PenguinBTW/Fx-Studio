// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// W3 "Specimen Plate" (antique copperplate engraving): YOU, the wooden mannequin, displayed as a museum
// specimen under a glass bell jar, printed as a plate from a 19th-century atlas. The whole frame is ink
// on foxed paper: cross-hatching driven by the real lighting, hand-wobbled lines that boil at 12 fps.
// The specimen slowly turns its head to the viewer and lays a palm on the glass. 8 s.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { kelvin, tau, seg, easeOut, handheld, enableShadows, woodMat, shadows, remap, canvasTex, fontCss, beatPost } from '../child_lock_lab/lib/kit';
import { StylePass } from '../child_lock_lab/lib/style';

const DESIGN = 8.0;

const LOOK = /* glsl */ `
uniform sampler2D uCap;
float lum(vec2 uv) { vec3 c = texture(src, uv).rgb; float y = dot(c, vec3(0.2126, 0.7152, 0.0722)); return clamp(pow(y * 1.35, 0.7), 0.0, 1.0); }
float dep(vec2 uv) { return texture(depth, uv).r; }
float lineCov(vec2 p, float ang, float period, float th, float wob) {
  vec2 dir = vec2(cos(ang), sin(ang));
  float s = dot(p, dir) / period + wob;
  float dist = abs(fract(s) - 0.5) * 2.0;           // 0 at a line centre
  float aa = 1.4 / period;
  return 1.0 - smoothstep(clamp(th, 0.0, 1.0) - aa, clamp(th, 0.0, 1.0) + aa, dist);
}
void main() {
  vec2 px = 1.0 / uRes;
  float boil = floor(uTime * 12.0);
  vec2 j = (hash22(vec2(boil, 3.0)) - 0.5) * px * 0.8;
  vec2 uv = vUv + j;
  float L = lum(uv);
  float d = 1.0 - L;
  // contours: luminance + depth edges, drawn as a slightly heavier burin line
  float e = 0.0;
  for (int k = 0; k < 4; k++) {
    vec2 o = k == 0 ? vec2(1, 0) : k == 1 ? vec2(0, 1) : k == 2 ? vec2(1, 1) : vec2(1, -1);
    e = max(e, abs(lum(uv + o * px * 1.5) - lum(uv - o * px * 1.5)) * 1.6);
    e = max(e, smoothstep(0.0004, 0.0016, abs(dep(uv + o * px * 1.5) - dep(uv - o * px * 1.5))));
  }
  e = smoothstep(0.25, 0.7, e);
  vec2 p = gl_FragCoord.xy;
  float wob = snoise(vUv * 7.0 + boil * 0.37) * 0.35 + snoise(vUv * 40.0) * 0.06;
  float ink = lineCov(p, 0.82, 6.5, d * 1.1 - 0.08, wob);
  ink = max(ink, lineCov(p, -0.55, 6.5, (d - 0.38) * 1.5, wob * 0.8));
  ink = max(ink, lineCov(p, 0.12, 5.5, (d - 0.66) * 2.2, wob * 0.6));
  ink = max(ink, smoothstep(0.92, 1.0, d));
  ink = max(ink, e * 0.95);
  // the plate: ruled double border and the printed caption
  vec2 q = vUv;
  float b1 = max(step(abs(q.x - 0.5), 0.462) * step(abs(q.y - 0.53), 0.43), 0.0);
  float frame = 0.0;
  frame += (1.0 - smoothstep(0.0, 1.2 * px.x, abs(abs(q.x - 0.5) - 0.462))) * step(abs(q.y - 0.53), 0.43 + px.y);
  frame += (1.0 - smoothstep(0.0, 1.2 * px.y, abs(abs(q.y - 0.53) - 0.43))) * step(abs(q.x - 0.5), 0.462 + px.x);
  frame += (1.0 - smoothstep(0.0, 2.4 * px.x, abs(abs(q.x - 0.5) - 0.472))) * step(abs(q.y - 0.53), 0.44 + px.y) * 1.0;
  frame += (1.0 - smoothstep(0.0, 2.4 * px.y, abs(abs(q.y - 0.53) - 0.44))) * step(abs(q.x - 0.5), 0.472 + px.x) * 1.0;
  ink = ink * b1 + min(1.0, frame);
  float cap = texture(uCap, vec2(q.x, (q.y - 0.0) / 0.1)).a * step(q.y, 0.1);
  ink = max(ink, cap);
  // paper: cream rag, fibres, foxing, plate-tone near the border
  float fib = snoise(vec2(vUv.x * 900.0, vUv.y * 90.0)) * 0.5 + snoise(vUv * 300.0) * 0.5;
  float fox = smoothstep(0.55, 0.85, snoise(vUv * 9.0 + 4.0) * 0.5 + 0.5) * 0.12 + smoothstep(0.7, 0.95, snoise(vUv * 40.0 + 2.0) * 0.5 + 0.5) * 0.08;
  vec3 paper = vec3(0.86, 0.8, 0.66) * (0.97 + 0.03 * fib) * (1.0 - fox * vec3(0.2, 0.45, 0.85));
  vec3 inkC = vec3(0.07, 0.055, 0.045);
  vec3 col = mix(paper, inkC, ink * (0.88 + 0.12 * fib));
  fragColor = vec4(col, 1.0);
}`;

const ST = new WeakMap<SceneContext, { look: StylePass }>();

export default defineScene({
  id: 'w3_engraving',
  assets: { man: { asset: 'child_lock_lab/mannequin', role: 'hero_subject' } },
  setup(ctx: SceneContext) {
    const r = ctx.renderer;
    enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    cam.near = 0.05;
    cam.far = 50;
    s.background = new THREE.Color(1.35, 1.35, 1.35);
    const man = ctx.asset('man');
    remap(man.root, { Wood: woodMat(new THREE.Color(0.6, 0.46, 0.32), 'w3wood'), Joint: woodMat(new THREE.Color(0.38, 0.28, 0.18), 'w3joint') });
    shadows(man.root, true, true);
    man.root.scale.setScalar(0.52);
    man.root.position.set(0, 0.2, 0);
    // turned plinth with mouldings
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.5 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.16, 96), wood);
    plinth.position.y = 0.08;
    const mould = new THREE.Mesh(new THREE.TorusGeometry(0.565, 0.025, 16, 96), wood);
    mould.rotation.x = Math.PI / 2;
    mould.position.y = 0.17;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.7, 0.06, 96), wood);
    foot.position.y = 0.03;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 96), wood);
    deck.position.y = 0.18;
    for (const m of [plinth, mould, foot, deck]) { m.castShadow = m.receiveShadow = true; s.add(m); }
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.01), new THREE.MeshStandardMaterial({ color: 0xb08a40, metalness: 1, roughness: 0.3 }));
    plaque.position.set(0, 0.085, 0.6);
    plaque.rotation.x = -0.12;
    s.add(plaque);
    // the bell jar
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * (Math.PI / 2);
      prof.push(new THREE.Vector2(0.44 * Math.cos(a) + 0.0, 0.85 + 0.38 * Math.sin(a)));
    }
    prof.unshift(new THREE.Vector2(0.45, 0.2));
    prof.push(new THREE.Vector2(0.06, 1.25), new THREE.Vector2(0.06, 1.3), new THREE.Vector2(0.0, 1.32));
    const jar = new THREE.Mesh(new THREE.LatheGeometry(prof, 128), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.18, envMapIntensity: 1, clearcoat: 1, side: THREE.DoubleSide }));
    jar.name = 'bell_jar';
    jar.userData.fx_entity = 'w3.bell_jar';
    s.add(jar);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.4 }));
    knob.position.y = 1.36;
    s.add(knob);
    // museum light: a single high key from the left, a soft fill, a dark shadow on the white ground
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.7 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    s.add(ground);
    const key = new THREE.DirectionalLight(kelvin(5200), 1.5);
    key.position.set(-2.2, 3.2, 1.6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera;
    sc.left = -1.5; sc.right = 1.5; sc.top = 1.5; sc.bottom = -1.5; sc.near = 0.5; sc.far = 10;
    key.shadow.radius = 3;
    key.shadow.bias = -0.0004;
    s.add(key);
    s.add(new THREE.HemisphereLight(new THREE.Color(1, 1, 1), new THREE.Color(0.35, 0.3, 0.25), 0.28));
    const cap = canvasTex(2048, 205, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#000';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = fontCss('Cormorant-600', 64);
      c.fillText('Fig. VII.', w / 2, h * 0.32);
      c.font = fontCss('CormorantItalic-400', 50);
      c.fillText('The Observer, confined. — Homo consciens, kept behind glass by its own body.', w / 2, h * 0.68);
    });
    ST.set(ctx, { look: new StylePass(LOOK, { uCap: { value: cap } }) });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const t = tau(f, DESIGN);
    const st = ST.get(ctx)!;
    const man = ctx.asset('man');
    const look = seg(t, 1.6, 3.6), reach = seg(t, 4.0, 6.0);
    man.part('head').rotation.set(-0.08 + 0.05 * Math.sin(t * 0.8), 0.75 * look, 0);
    man.part('neck').rotation.y = 0.2 * look;
    man.part('torso').rotation.set(0.03 * Math.sin(t * 1.1), 0.15 * look, 0);
    man.part('upperarm_R').rotation.set(-1.25 * reach, 0, 0.55 * reach);
    man.part('forearm_R').rotation.set(-0.45 * reach, 0, 0);
    man.part('hand_R').rotation.set(-1.2 * reach, 0, 0);
    man.part('upperarm_L').rotation.set(0.05, 0, -0.06);
    // the plate is "printed" but the viewer moves: a slow orbit + push, like turning the book in light
    const k = seg(t, 0, DESIGN);
    const a = 0.32 - 0.3 * k;
    const hh = handheld(t, 0.004, 0.3);
    const dist = 3.0 - 0.45 * easeOut(t, 0, DESIGN, 2);
    ctx.rig.position = [Math.sin(a) * dist + hh[0], 0.95 + hh[1], Math.cos(a) * dist];
    ctx.rig.target = [0, 0.66, 0];
    ctx.rig.roll = 0;
    ctx.rig.setLensMm(50);
    ctx.updateCamera(f.t, f.p);
    st.look.run(ctx, out, t, new THREE.Color(1.35, 1.35, 1.35));
    return beatPost(ctx, f, { bloom: 0, halation: 0, grain: 0.02, vignette: 0.15, ca: 0, toneMap: 'legacy' });
  },
});
