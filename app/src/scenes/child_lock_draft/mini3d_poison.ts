// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Presentation test T1 (full 3D): the poison scene played by the wooden mannequin (YOU) in a real 3D night
// kitchen. Same VO beats as the theatre version (absolute times from vo_timing): drink, packets, recoil,
// fear, the clock, the walk to the padlocked door, the knock; THE BODY appears as a giant hand SHADOW cast
// across the kitchen wall by an unseen occluder in front of a spotlight (the theatre motif, physically real).
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { kelvin, seg, easeOut, easeIn, handheld, aim, enableShadows, woodMat, shadows, remap, canvasTex, fontCss, panelEnv, surface, type V3 } from '../child_lock_lab/lib/kit';
import { PATHS, svgGeo } from '../child_lock_parts/shadow_upgrade2';

// absolute VO times (s) for the beats
const B = { start: 42.52, drink: 47.67, packets: 54.78, tooMuch: 57.52, second: 59.56, fine: 71.2, stay: 75.88, listen: 79.47, pass: 85.91, nothing: 91.94, scream: 102.05, end: 106.0 };
const DOOR_X = 1.75;

interface S { glass: THREE.Group; packets: THREE.Group; secHand: THREE.Mesh; hasp: THREE.Group; door: THREE.Group; handOcc: THREE.Mesh; spot: THREE.SpotLight }
const ST = new WeakMap<SceneContext, S>();

function label(w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) {
  return new THREE.MeshStandardMaterial({ map: canvasTex(512, Math.round((512 * h) / w), draw), roughness: 0.55 });
}

export default defineScene({
  id: 'mini3d_poison',
  assets: { man: { asset: 'child_lock_lab/mannequin', role: 'hero_subject' } },
  setup(ctx: SceneContext) {
    const r = ctx.renderer; enableShadows(r);
    const s = ctx.scene3D;
    const cam = ctx.threeCam as THREE.PerspectiveCamera; cam.near = 0.02; cam.far = 40;
    s.background = new THREE.Color(0.01, 0.012, 0.018);
    s.environment = panelEnv(r, [{ pos: [-2, 2.2, -1.5], size: [1, 1], color: kelvin(8000), intensity: 0.6 }, { pos: [0, 1.2, -0.6], size: [2, 0.2], color: kelvin(2700), intensity: 1.2 }], new THREE.Color(0.02, 0.02, 0.03), new THREE.Color(0.02, 0.015, 0.01));
    s.environmentIntensity = 0.5;
    const plaster = surface(new THREE.MeshStandardMaterial({ color: 0x8d8478, roughness: 0.95 }), { key: 'm3wall', body: `tint = vec3(0.92 + 0.08 * clfbm(P * 3.0)); rough = 0.0;` });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), woodMat(new THREE.Color(0.32, 0.2, 0.12), 'm3floor')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), plaster); back.position.set(0, 2, -1.2); back.receiveShadow = true; s.add(back);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), plaster); side.position.set(-2.6, 2, 2); side.rotation.y = Math.PI / 2; side.receiveShadow = true; s.add(side);
    // counter + cabinets
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.62), new THREE.MeshStandardMaterial({ color: 0x2b2b2e, roughness: 0.25 })); top.position.set(-0.9, 0.92, -0.89); top.castShadow = top.receiveShadow = true; s.add(top);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 0.58), new THREE.MeshStandardMaterial({ color: 0x3d4a52, roughness: 0.7 })); cab.position.set(-0.9, 0.45, -0.9); cab.receiveShadow = true; s.add(cab);
    for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.015, 0.02), new THREE.MeshStandardMaterial({ color: 0x999999, metalness: 1, roughness: 0.3 })); k.position.set(-1.75 + i * 0.55, 0.78, -0.6); s.add(k); }
    // window with moonlight
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.35, 0.6) })); win.position.set(-1.0, 1.75, -1.19); s.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: 0xd8d2c4 })); frame.position.set(-1.0, 1.75, -1.17); s.add(frame);
    const frameV = frame.clone(); frameV.scale.set(0.045, 17.5, 1); s.add(frameV);
    // packets: paracetamol (white/red) + cold & flu (blue)
    const packets = new THREE.Group();
    const pA = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.035), [0, 0, 0, 0, 1, 0].map((i) => (i ? label(0.12, 0.07, (c, W, H) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, W, H); c.fillStyle = '#c8202a'; c.fillRect(0, 0, W, H * 0.22); c.fillStyle = '#222'; c.font = fontCss('Archivo-1125-900', 54); c.fillText('PARACETAMOL', 18, H * 0.6); c.font = fontCss('Archivo-1000-500', 34); c.fillText('500 mg tablets', 18, H * 0.85); }) : new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6 }))));
    pA.position.set(0, 0.035, 0); pA.rotation.y = 0.25; pA.castShadow = true; packets.add(pA);
    const pB = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.03), [0, 0, 0, 0, 1, 0].map((i) => (i ? label(0.11, 0.08, (c, W, H) => { c.fillStyle = '#1d4f9c'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = fontCss('Archivo-1125-900', 54); c.fillText('COLD & FLU', 20, H * 0.45); c.font = fontCss('Archivo-1000-500', 30); c.fillText('night relief · contains', 20, H * 0.68); c.fillText('paracetamol', 20, H * 0.85); }) : new THREE.MeshStandardMaterial({ color: 0x1d4f9c, roughness: 0.6 }))));
    pB.position.set(0.15, 0.04, 0.03); pB.rotation.y = -0.15; pB.castShadow = true; packets.add(pB);
    packets.position.set(-0.55, 0.945, -0.8); s.add(packets);
    // glass (in YOUR hand to start)
    const glass = new THREE.Group();
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.11, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transmission: 1, thickness: 0.004, side: THREE.DoubleSide }));
    const drink = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.029, 0.05, 32), new THREE.MeshPhysicalMaterial({ color: 0xe8c890, roughness: 0.1, transmission: 0.6, thickness: 0.03 }));
    drink.position.y = -0.025; glass.add(gl, drink); glass.castShadow = true;
    // wall clock
    const clock = new THREE.Group();
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 48), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (c, W, H) => { c.fillStyle = '#f2ede2'; c.fillRect(0, 0, W, H); c.strokeStyle = '#222'; c.lineWidth = 16; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 14, 0, 7); c.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.fillStyle = '#222'; c.fillRect(W / 2 + Math.sin(a) * 200 - 6, H / 2 - Math.cos(a) * 200 - 14, 12, 28); } }), roughness: 0.5 }));
    face.rotation.x = Math.PI / 2; clock.add(face);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.09, 0.005), new THREE.MeshStandardMaterial({ color: 0x111111 })); hr.geometry.translate(0, 0.045, 0); hr.position.z = 0.02; hr.rotation.z = -1.1; clock.add(hr);
    const sec = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.14, 0.004), new THREE.MeshStandardMaterial({ color: 0xb01010 })); sec.geometry.translate(0, 0.05, 0); sec.position.z = 0.025; clock.add(sec);
    clock.position.set(0.55, 2.0, -1.18); s.add(clock);
    // door with a hasp + padlock
    const door = new THREE.Group();
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.05, 0.05), woodMat(new THREE.Color(0.36, 0.22, 0.14), 'm3door')); leaf.position.set(0, 1.025, 0); leaf.castShadow = leaf.receiveShadow = true; door.add(leaf);
    for (const [y, h] of [[0.55, 0.6], [1.45, 0.75]] as number[][]) { const pn = new THREE.Mesh(new THREE.BoxGeometry(0.6, h!, 0.02), woodMat(new THREE.Color(0.3, 0.18, 0.11), 'm3panel')); pn.position.set(0, y!, 0.03); door.add(pn); }
    const hasp = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0x8c8c90, metalness: 1, roughness: 0.3 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.035), new THREE.MeshStandardMaterial({ color: 0xb08a3a, metalness: 1, roughness: 0.3 })); hasp.add(body);
    const shk = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 12, 32, Math.PI), steel); shk.position.y = 0.04; hasp.add(shk);
    hasp.position.set(-0.33, 1.05, 0.06); hasp.traverse((o) => (o.castShadow = true)); door.add(hasp);
    door.position.set(DOOR_X, 0, -1.16); s.add(door);
    // the body's hand: an occluder that only exists for the shadow map (layer 1), in front of a spot
    const handOcc = new THREE.Mesh(svgGeo(PATHS.bigHand + ' ' + PATHS.wrist), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }));
    handOcc.castShadow = true; s.add(handOcc);
    const spot = new THREE.SpotLight(kelvin(2600), 0, 12, 0.75, 0.5, 1.2);
    spot.position.set(0.7, 2.3, 6.2); spot.target.position.set(1.3, 1.3, -1.2); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.radius = 8; spot.shadow.camera.layers.enable(1);
    s.add(spot, spot.target);
    // lights: warm under-cabinet glow, moon through the window, faint fill
    const under = new THREE.SpotLight(kelvin(2600), 6, 4, 0.9, 0.7, 1.5); under.position.set(-0.7, 1.55, -0.85); under.target.position.set(-0.7, 0.9, -0.85); under.castShadow = true; under.shadow.mapSize.set(1024, 1024); s.add(under, under.target);
    const moon = new THREE.DirectionalLight(kelvin(9000), 0.55); moon.position.set(-1.5, 3, -3); moon.target.position.set(0.5, 0, 0.5); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); s.add(moon, moon.target);
    s.add(new THREE.HemisphereLight(new THREE.Color(0.25, 0.3, 0.45), new THREE.Color(0.08, 0.05, 0.03), 0.25));
    const man = ctx.asset('man');
    remap(man.root, { Wood: woodMat(new THREE.Color(0.68, 0.47, 0.28), 'm3wood'), Joint: woodMat(new THREE.Color(0.42, 0.27, 0.15), 'm3joint') });
    shadows(man.root, true, true);
    man.part('hand_R').add(glass); glass.position.set(0.0, -0.06, 0.04);
    ST.set(ctx, { glass, packets, secHand: sec, hasp, door, handOcc, spot });
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const T = f.t, st = ST.get(ctx)!;
    const man = ctx.asset('man');
    const P = (n: string) => man.part(n);
    const lift = seg(T, B.drink, B.drink + 1.4) * (1 - seg(T, B.drink + 3.2, B.drink + 4.2));
    const look = seg(T, B.packets, B.packets + 0.8);
    const recoil = easeOut(T, B.tooMuch, B.tooMuch + 0.5, 2.5) * (1 - easeIn(T, B.stay - 1, B.stay, 2));
    const walk = seg(T, B.listen, B.pass - 0.4);
    const knockA = [B.pass + 1.6, B.pass + 2.05, B.pass + 2.5].reduce((a, k) => a + Math.exp(-Math.pow((T - k) * 9, 2)), 0);
    const atDoor = seg(T, B.pass - 0.6, B.pass + 0.8) * (1 - seg(T, B.nothing + 0.5, B.nothing + 1.4));
    const lookUp = seg(T, B.nothing + 2.5, B.nothing + 4);
    // root: stands at the counter facing it (-Z), turns to walk +X, then faces the door (-Z)
    const x = -0.55 + (DOOR_X - 0.45 + 0.55) * walk - 0.18 * recoil;
    const turn = walk > 0 && walk < 1 ? Math.PI / 2 : 0;
    man.root.position.set(x, 0, -0.25 + 0.15 * recoil);
    // faces the counter, spins round to face us in the fear beat, faces +X to walk, faces the door at the end
    const face = easeOut(T, B.tooMuch, B.tooMuch + 0.45, 2.5) * (1 - easeIn(T, B.listen - 0.6, B.listen, 2));
    man.root.rotation.y = walk > 0 && walk < 1 ? Math.PI / 2 : Math.PI * (1 - face);
    void turn;
    const ph = walk * 22;
    const sw = walk > 0 && walk < 1 ? Math.sin(ph) : 0;
    P('thigh_L').rotation.x = 0.5 * sw; P('thigh_R').rotation.x = -0.5 * sw;
    P('shin_L').rotation.x = Math.max(0, -sw) * 0.7; P('shin_R').rotation.x = Math.max(0, sw) * 0.7;
    const trem = Math.sin(T * 31) * 0.015 * seg(T, B.second, B.fine) * (1 - seg(T, B.stay - 1, B.stay));
    P('torso').rotation.set(-0.12 * recoil + trem, 0, 0);
    P('head').rotation.set(0.35 * look * (1 - recoil) - 0.2 * lift - 0.45 * lookUp, 0.25 * Math.sin(T * 0.9) * recoil, 0);
    P('upperarm_R').rotation.set(-(1.5 * lift) - (1.45 + 0.45 * knockA) * atDoor - 1.8 * recoil * (1 - atDoor) + 0.4 * sw, 0, 0.1);
    P('forearm_R').rotation.set(-(1.1 * lift) - 0.5 * atDoor - 1.3 * recoil, 0, 0);
    P('upperarm_L').rotation.set(-0.9 * look * (1 - recoil) - 1.9 * recoil - 0.4 * sw, 0, -0.1);
    P('forearm_L').rotation.set(-0.6 * look - 1.3 * recoil, 0, 0);
    st.glass.visible = T < B.drink + 4.4;
    // clock: real seconds
    st.secHand.rotation.z = -Math.floor(T) * (Math.PI / 30);
    // knocks jolt the hasp
    const jolt = [B.pass + 1.6, B.pass + 2.05, B.pass + 2.5].reduce((a, k) => a + (T > k ? Math.exp(-(T - k) * 12) : 0), 0);
    st.hasp.rotation.z = Math.sin(T * 18) * jolt * 0.25;
    // the body's hand shadow: the spot comes up, the occluder drifts in close to the light (huge, soft)
    const sh = easeOut(T, B.nothing, B.nothing + 2.4, 2.2);
    st.spot.intensity = 26 * sh;
    const back = easeOut(T, B.nothing + 2.0, B.scream, 2);
    st.handOcc.visible = T > B.nothing - 0.2;
    st.handOcc.position.set(0.82 + 0.05 * Math.sin(T * 0.7), 2.25 - 0.2 * sh, 4.6 + 0.8 * back);
    st.handOcc.rotation.set(0, 0, Math.PI + 0.25);
    st.handOcc.scale.setScalar(1.6 - 0.4 * back);
    // cameras: hard cuts on the VO beats, each with its own move and focus
    const hh = handheld(T, 0.004, 0.35);
    let p: V3, t: V3, lens: number;
    if (T < B.packets) { const k = seg(T, B.start, B.packets); p = [1.05 - 0.25 * k, 1.5, 0.45 - 0.2 * k]; t = [-0.55, 1.35, -0.3]; lens = 34 + 6 * k; }
    else if (T < B.second) { p = [-0.35, 1.22, -0.3]; t = [-0.5, 0.97, -0.8]; lens = 50; }
    else if (T < B.fine) { const k = seg(T, B.second, B.fine); p = [-0.55, 1.55, 1.9 - 0.6 * k]; t = [man.root.position.x, 1.45, man.root.position.z]; lens = 40; }
    else if (T < B.stay) { p = [0.5, 1.95, -0.6]; t = [0.55, 2.0, -1.18]; lens = 55; }
    else if (T < B.pass) { const k = seg(T, B.stay, B.pass); p = [x + 0.2, 1.3, 1.6]; t = [x + 0.25, 1.0, -0.4]; lens = 34 + 0 * k; }
    else if (T < B.nothing) { p = [DOOR_X - 0.6, 1.25, -0.35]; t = [DOOR_X - 0.33, 1.05, -1.1]; lens = 40; }
    else { const k = seg(T, B.nothing, B.end); p = [0.2 - 0.2 * k, 1.5, 3.4 + 0.6 * k]; t = [1.1, 1.4, -1.0]; lens = 30; }
    aim(ctx, f, [p[0] + hh[0], p[1] + hh[1], p[2] + hh[2]], t, lens);
    ctx.flush(out, true);
    const fd = Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]);
    return { bloom: 0.25, bloomThreshold: 0.9, halation: 0.3, grain: 0.05, vignette: 0.45, ca: 0.2, toneMap: 'agx', exposure: 1.15, depthFocusDist: fd, depthAperture: 10, depthDof: { enabled: true, near: 0.02, far: 40, maxRadius: 16, blades: 7 }, grade: { lift: [0.005, 0.006, 0.012], gamma: 1.0, gain: [1.04, 1.0, 0.95], saturation: 0.95 } };
  },
});
