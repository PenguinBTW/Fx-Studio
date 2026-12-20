// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Purpose-built shots for the child-lock draft, all inside the physical 3D shadow theatre: real card
// puppets between an oil lamp and a cloth, shadows projected from the jittered flame (see shadow_upgrade2).
// One module, many shots: project.json picks params.shot; f.lt is the shot's local time (synced to the VO).
// Includes a BACKSTAGE camera: the cloth seen from behind, the lamp, and YOU on rods worked by the body's hands.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { makeRT } from '../../engine/gl';
import { kelvin, seg, easeOut, easeIn, handheld, aim, type3D, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre } from '../child_lock_wild/w5_shadowplay';
import { SCR, LAMP, GY, MM, PATHS, piece, joint, figure, mul, CARD, SCREEN_FRAG, SCREEN_VERT, lookId, flatten, type Fig } from '../child_lock_parts/shadow_upgrade2';

const NS = 28;
const Q = {
  lid: 'M 5 -40 Q 11.5 -48 18 -40 Q 11.5 -35 5 -40 Z',
  pupil: 'M 12.4 -40.4 A 1.9 1.9 0 1 0 12.5 -40.4 Z',
  heartIn: 'M 0 -3 C -7 -9 -11 1 0 8 C 11 1 7 -9 0 -3 Z',
  bed: 'M -130 0 L -130 -95 L -120 -95 L -120 -42 L 120 -42 L 120 -70 L 130 -70 L 130 0 L 122 0 L 122 -30 L -122 -30 L -122 0 Z M -100 -46 L -60 -46 L -60 -60 L -100 -60 Z',
  pillow: 'M -112 -42 C -112 -60 -80 -60 -78 -42 Z',
  blanket: 'M -70 -42 L 112 -42 L 112 -62 C 60 -70 -20 -72 -70 -58 Z',
  bucket: 'M -14 0 L 14 0 L 18 -30 L -18 -30 Z M -16 -30 C -16 -48 16 -48 16 -30 L 13 -30 C 13 -44 -13 -44 -13 -30 Z',
  pour: 'M 0 0 C 20 -10 30 -30 34 -60 L 40 -60 C 36 -28 26 -6 4 4 Z',
  car: 'M -160 0 L -160 -40 C -158 -56 -140 -62 -110 -64 L -78 -104 L 58 -104 L 98 -64 L 150 -58 C 160 -54 162 -40 162 0 Z M -70 -96 L -14 -96 L -14 -68 L -100 -68 Z M -4 -96 L 52 -96 L 86 -68 L -4 -68 Z',
  wheel: 'M 0 -26 A 26 26 0 1 0 0.1 -26 Z M 0 -14 A 14 14 0 1 1 -0.1 -14 Z',
  spoke: 'M -2 -14 L 2 -14 L 2 14 L -2 14 Z',
  steer: 'M 0 -12 A 12 12 0 1 0 0.1 -12 Z M 0 -8.5 A 8.5 8.5 0 1 1 -0.1 -8.5 Z',
  road: 'M -30 0 L 30 0 L 30 4 L -30 4 Z',
  ring: 'M 0 -16 A 16 16 0 1 0 0.1 -16 Z M 0 -12 A 12 12 0 1 1 -0.1 -12 Z',
  chair: 'M -30 0 L -26 0 L -26 -40 L 26 -40 L 26 0 L 30 0 L 30 -46 L -22 -46 L -22 -110 L -30 -110 Z',
  bellows: 'M 0 -8 L 70 -24 L 76 -20 L 76 20 L 70 24 L 0 8 Z M 10 -6 L 66 -18 L 66 -16 L 10 -4 Z M 10 4 L 66 16 L 66 18 L 10 6 Z',
  cord: 'M -1 0 L 1 0 L 1 -400 L -1 -400 Z',
  wall: 'M -26 0 L -20 0 L -20 -96 L 20 -96 L 20 0 L 26 0 L 26 -103 L -26 -103 Z',
  sdoor: 'M 0 0 L 36 0 L 36 -90 L 0 -90 Z M 26 -46 A 3 3 0 1 0 26.1 -46 Z',
  gear: '',
  fence: 'M -150 0 L -146 0 L -146 -70 L -150 -70 Z M -60 0 L -56 0 L -56 -70 L -60 -70 Z M 30 0 L 34 0 L 34 -70 L 30 -70 Z M -150 -50 L 34 -50 L 34 -46 L -150 -46 Z M -150 -20 L 34 -20 L 34 -16 L -150 -16 Z',
  night: 'M -1000 -1000 L 1000 -1000 L 1000 0 L -1000 0 Z',
  flame: 'M 0 0 C -18 -10 -10 -40 0 -62 C 6 -40 22 -14 0 0 Z',
  logs: 'M -30 0 L 30 -10 L 32 -4 L -28 6 Z M -30 -10 L 30 0 L 28 6 L -32 -4 Z',
  spear: 'M -1.5 0 L 1.5 0 L 1.5 -150 L 6 -150 L 0 -170 L -6 -150 L -1.5 -150 Z',
  stairs: 'M -260 0 L -260 -26 L -200 -26 L -200 -52 L -140 -52 L -140 -78 L -80 -78 L -80 -104 L -20 -104 L -20 -130 L 40 -130 L 40 0 Z',
  ledge: 'M 90 -182 L 260 -182 L 260 0 L 90 0 Z M 150 -182 L 150 -260 L 200 -260 L 200 -182 Z',
  lintel: 'M 140 -182 L 140 -270 L 210 -270 L 210 -182 L 200 -182 L 200 -262 L 150 -262 L 150 -182 Z',
  pennant: 'M 0 0 L 3 0 L 3 -90 L 0 -90 Z M 3 -90 L 60 -78 L 3 -64 Z',
};

function gearPath(r: number, teeth: number): string {
  let d = '';
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r * 1.18;
    const a2 = a + Math.PI / (teeth * 2);
    d += `${i ? 'L' : 'M'} ${Math.cos(a) * rr} ${Math.sin(a) * rr} L ${Math.cos(a2) * rr} ${Math.sin(a2) * rr} `;
  }
  d += 'Z ';
  const hr = r * 0.28;
  d += `M ${hr} 0 A ${hr} ${hr} 0 1 1 ${hr - 0.1} 0 Z `;
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4, cx = Math.cos(a) * r * 0.62, cy = Math.sin(a) * r * 0.62, h = r * 0.14; d += `M ${cx + h} ${cy} A ${h} ${h} 0 1 1 ${cx + h - 0.1} ${cy} Z `; }
  return d;
}
function stars(n: number, seed: number): string {
  let d = ''; let s = seed;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < n; i++) { const x = -950 + r() * 1900, y = -980 + r() * 560, rr = 0.8 + r() * 1.8; d += `M ${x + rr} ${y} A ${rr} ${rr} 0 1 1 ${x + rr - 0.1} ${y} Z `; }
  return d;
}

type Cam = { p: V3; t: V3; lens: number; back?: boolean };
interface S {
  ps: THREE.Scene; cam: THREE.Camera; sample: THREE.WebGLRenderTarget; accum: THREE.WebGLRenderTarget; su: Record<string, THREE.IUniform>; light: THREE.SpotLight;
  F: Fig; F2: Fig; G: Record<string, THREE.Group>; heartIn: THREE.Group; lid: THREE.Mesh; rods: THREE.Mesh[];
  lamp3d: THREE.Group; lampLight: THREE.PointLight; screen: THREE.Mesh; swap: Map<THREE.Mesh, [THREE.Material, THREE.Material]>; intensity: number;
}
const ST = new WeakMap<SceneContext, S>();
const STAND = (F: Fig) => {
  F.root.rotation.set(0, 0, 0); F.torso.rotation.set(0, 0, 0); F.head.rotation.set(0, 0, 0);
  F.arm[0]!.rotation.z = 0.12; F.arm[1]!.rotation.z = -0.15; F.armB[0]!.rotation.z = -0.1; F.armB[1]!.rotation.z = -0.15;
  F.legs.forEach(([a, b]) => { a!.rotation.z = 0; b!.rotation.z = 0; }); F.glass.visible = false;
};
const walkPose = (F: Fig, ph: number, amt: number) => {
  F.legs.forEach(([th, sh], i) => { const p = Math.sin(ph + i * Math.PI) * amt; th!.rotation.z = 0.45 * p; sh!.rotation.z = -0.55 * Math.max(0, -p); });
  F.arm[0]!.rotation.z = 0.3 * Math.sin(ph) * amt; F.armB[0]!.rotation.z = -0.3 * Math.sin(ph) * amt;
};
const FIG_Y = (s: number) => GY + 116 * MM * s;
const near = (x: number, y: number, dist: number, lens: number, dx = 0, dy = 0): Cam => ({ p: [x + dx, y + dy, dist], t: [x, y, 0], lens });

// ------------------------------------------------------------------ shots
type ShotFn = (s: S, t: number, d: number) => Cam;
const SHOTS: Record<string, ShotFn> = {
  // s01 "try not to blink": your giant profile pressed to the cloth; the lid trembles; the hand closes it
  eye(s, t) {
    s.G.bighead!.visible = true;
    const twitch = seg(t, 5.5, 9.6) * Math.max(0, Math.sin(t * 19)) * 0.35 * seg(t, 7.0, 9.6);
    const press = easeOut(t, 9.6, 10.35, 2.4) * (1 - easeIn(t, 11.0, 11.6, 2));
    s.lid.position.y = (7 * (1 - Math.max(twitch, press))) * MM;
    s.G.ghand!.visible = t > 9.0;
    const k = (0.6 + 0.4 * (1 - press));
    s.G.ghand!.position.set(0.34 + 0.1 * k, 2.95 - 0.55 * easeOut(t, 9.0, 10.3, 2.2) + 0.4 * easeIn(t, 11.0, 12.2, 2), -0.22);
    s.G.ghand!.rotation.z = Math.PI - 0.1; s.G.ghand!.scale.setScalar(0.9);
    return near(0.25, 2.0, 2.7 - 0.5 * seg(t, 0, 12), 36, 0.03 * Math.sin(t * 0.3));
  },
  // s02 "speed up your heart... nothing": close on your chest; the heart keeps its own steady beat
  heart(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.bigheart!.visible = true;
    F.root.position.set(-0.55, FIG_Y(2.6), -0.1); F.root.scale.setScalar(2.6);
    const will = seg(t, 1.0, 5.5);
    F.arm[0]!.rotation.z = 1.5 + 0.12 * Math.sin(t * 9) * will; F.arm[1]!.rotation.z = 0.2; F.armB[0]!.rotation.z = 1.1 * will; F.armB[1]!.rotation.z = 0.4;
    F.head.rotation.z = 0.1 + 0.05 * Math.sin(t * 7) * will; F.torso.rotation.z = -0.06 * will;
    const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 1.1)), 8);
    s.G.bigheart!.scale.setScalar(2.4 * (1 + 0.1 * beat));
    return near(-0.05, 2.0, 2.7, 36, 0.02 * Math.sin(t * 0.4));
  },
  // "shrink your pupils. still nothing.": the eye again, the pupil stubbornly the same size
  pupil(s, t) {
    s.G.bighead!.visible = true; s.lid.position.y = 7 * MM;
    return near(0.31, 2.0, 1.1 - 0.1 * seg(t, 0, 3), 42);
  },
  // s03 / s13a "your breathing": you sit; a bellows breathes you, its cord runs up to the body's hand
  bellows(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.chair!.visible = true; s.G.cord!.visible = true; s.G.ghand!.visible = true;
    F.root.position.set(-0.2, FIG_Y(2.4) - 0.16, -0.1); F.root.scale.setScalar(2.4);
    F.legs.forEach(([th, sh]) => { th!.rotation.z = 1.45; sh!.rotation.z = -1.45; });
    const br = 0.5 + 0.5 * Math.sin(t * 1.7);
    F.torso.scale.set(1 + 0.05 * br, 1, 1);
    s.G.ghand!.position.set(-0.12, 2.82 + 0.05 * br, -0.2); s.G.ghand!.rotation.z = Math.PI; s.G.ghand!.scale.setScalar(0.8);
    s.G.cord!.position.set(-0.13, GY + 0.98 + 0.04 * br, -0.11); s.G.cord!.scale.set(1, 0.55, 1);
    const reveal = seg(t, 2.6, 5.2);
    return { p: [-0.25, 1.85 + 0.5 * reveal, 3.0 + 0.6 * reveal], t: [-0.25, 1.75 + 0.55 * reveal, 0], lens: 36 };
  },
  // s04a "this is my body, I'm in charge": you strut across with a pennant cut with MINE
  strut(s, t, d) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.pennant!.visible = true;
    const w = t / d;
    F.root.position.set(-1.0 + 1.5 * w, FIG_Y(2.5) + Math.abs(Math.sin(t * 5)) * 0.02, -0.1); F.root.scale.setScalar(2.5);
    walkPose(F, t * 5, 1); F.torso.rotation.z = 0.08; F.head.rotation.z = 0.2;
    F.arm[0]!.rotation.z = 2.6;
    const hp = new THREE.Vector3(); s.ps.updateMatrixWorld(true); F.hand.getWorldPosition(hp);
    s.G.pennant!.position.set(hp.x, hp.y - 0.02, -0.095);
    return { p: [-0.6 + 1.2 * w, 1.9, 3.6], t: [-0.6 + 1.25 * w, 1.85, 0], lens: 34 };
  },
  // s04b "except most of what keeps you alive doesn't take orders from you": BACKSTAGE reveal
  backstage(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.ghand!.visible = true; s.G.ghand2!.visible = true; s.G.organs!.visible = true;
    F.root.position.set(-0.1, FIG_Y(2.5), -0.12); F.root.scale.setScalar(2.5);
    F.arm[0]!.rotation.z = 0.5 + 0.2 * Math.sin(t * 2.2); F.head.rotation.z = 0.1 * Math.sin(t * 1.4);
    s.G.ghand!.position.set(0.05, 3.0, -0.75); s.G.ghand!.rotation.z = Math.PI - 0.1; s.G.ghand!.scale.setScalar(1.0);
    s.G.ghand2!.position.set(0.85, 2.85, -0.9); s.G.ghand2!.rotation.z = Math.PI + 0.3;
    s.G.organs!.position.y = 0.02 * Math.sin(t * 3.1);
    (s.G.organs!.children[0] as THREE.Object3D).scale.setScalar(1 + 0.12 * Math.pow(Math.max(0, Math.sin(t * 7.2)), 6));
    const k = easeOut(t, 0, 3.4, 2.2);
    return { back: true, p: [0.6 + 1.0 * k, 1.9 + 0.25 * k, 2.8 - 5.1 * k], t: [-0.05, 1.95 - 0.1 * k, -0.45 * k], lens: 30 - 4 * k };
  },
  // s09 "a passenger with a very good window": you in the back window; the body's hand at the wheel
  car(s, t) {
    s.G.car!.visible = true; s.G.road!.visible = true; s.G.ghand!.visible = true;
    const bump = Math.sin(t * 11) * 0.006;
    s.G.car!.position.set(0, GY + 0.08 + bump, -0.08);
    s.G.wheels!.children.forEach((w) => (w.rotation.z = -t * 9));
    s.G.road!.children.forEach((r, i) => (r.position.x = (((-t * 1.9 + i * 0.45) % 2.7) + 2.7) % 2.7 - 1.35));
    s.G.ghand!.position.set(0.24, 1.86 + bump, -0.14); s.G.ghand!.rotation.z = Math.PI - 0.15; s.G.ghand!.scale.setScalar(0.85);
    const shut = easeOut(t, 4.2, 4.8, 3);
    s.G.carlock!.visible = shut > 0.01; s.G.carlock!.position.y = GY + 0.5 + 0.25 * (1 - shut);
    return { p: [-0.1, 1.85, 3.4 - 0.4 * seg(t, 0, 7)], t: [-0.05, 1.7, 0], lens: 34 };
  },
  // s10a "imagine somebody handed you the keys": the hand lowers a ring of keys into your hands
  keys(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.keys!.visible = true; s.G.ghand!.visible = true;
    F.root.position.set(-0.15, FIG_Y(2.6), -0.1); F.root.scale.setScalar(2.6);
    const drop = easeOut(t, 2.4, 4.0, 2.4), hold = seg(t, 3.6, 4.2);
    F.arm[0]!.rotation.z = 1.2 * hold + 0.3; F.arm[1]!.rotation.z = 0.9 * hold; F.head.rotation.z = -0.25 * hold + 0.15 * seg(t, 4.4, 5.2);
    s.G.keys!.position.set(0.12, 3.0 - 1.25 * drop + 0.01 * Math.sin(t * 6) * (1 - hold), -0.09);
    s.G.ghand!.position.set(0.2, 3.5 - 0.7 * drop + 0.6 * easeIn(t, 4.4, 5.3, 2), -0.18); s.G.ghand!.rotation.z = Math.PI; s.G.ghand!.scale.setScalar(0.85);
    return near(0.0, 1.95, 3.2, 36);
  },
  // s10b "pulled into a good conversation, forget to renew your heartbeat, and hit the floor"
  chat(s, t, d) {
    const F = s.F, F2 = s.F2; STAND(F); STAND(F2); F.root.visible = true; F2.root.visible = true; s.G.crank!.visible = true;
    F.root.position.set(-0.45, FIG_Y(2.3), -0.1); F.root.scale.setScalar(2.3);
    F2.root.position.set(0.55, FIG_Y(2.3), -0.1); F2.root.scale.set(-2.3, 2.3, 2.3);
    const fall = easeIn(t, d - 1.6, d - 0.9, 2);
    const absorb = seg(t, 1.0, d - 2.2);
    const crankRate = 6 * (1 - absorb);
    s.G.crank!.children[0]!.rotation.z = -(t * 6 - absorb * absorb * t * 3) ;
    void crankRate;
    F.arm[0]!.rotation.z = 1.3 + 0.25 * Math.sin(t * 6) * (1 - absorb);
    F.armB[0]!.rotation.z = 0.6 + 0.5 * Math.sin(t * 3.1) * absorb;
    F.head.rotation.z = 0.1 * Math.sin(t * 4) * absorb;
    F2.arm[0]!.rotation.z = 0.9 + 0.4 * Math.sin(t * 2.7); F2.head.rotation.z = 0.08 * Math.sin(t * 3.3);
    F.root.rotation.z = 1.45 * fall; F.root.position.y -= 0.32 * fall;
    s.G.crank!.position.set(-0.18, GY + 0.62 + 0.0, -0.095);
    s.heartIn.scale.setScalar((0.42 + 0.18 * Math.pow(Math.max(0, Math.sin(t * 7.2)), 8)) * (1 - 0.6 * fall));
    return near(0.05, 1.9, 3.5, 34);
  },
  // s11a "a floorboard creaks at night, panic, dump six hours of adrenaline"
  night(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.bed!.visible = true; s.G.bucket!.visible = true; s.G.window!.visible = true;
    s.intensity = 0.55;
    const up = easeOut(t, 1.2, 1.6, 3), pour = seg(t, 2.6, 4.2), shake = seg(t, 3.6, 5.5);
    F.root.position.set(-0.05, GY + 0.42 + 0.06 * up, -0.1); F.root.scale.setScalar(2.2);
    F.root.rotation.z = (Math.PI / 2) * (1 - up) * 0.98 + 0.05 * Math.sin(t * 30) * shake;
    F.legs.forEach(([th, sh]) => { th!.rotation.z = 1.4 * up; sh!.rotation.z = -1.4 * up; });
    F.arm[0]!.rotation.z = 2.4 * seg(t, 2.2, 2.6); F.arm[1]!.rotation.z = 1.2 * seg(t, 2.2, 2.6);
    F.head.rotation.z = 0.35 * up + 0.4 * pour;
    s.G.bucket!.position.set(0.2, GY + 0.95 + 0.0, -0.09); s.G.bucket!.rotation.z = 2.2 * pour;
    (s.G.bucket!.children[1] as THREE.Object3D).visible = pour > 0.05 && pour < 0.98;
    s.G.board!.rotation.z = 0.04 * Math.sin(t * 40) * Math.exp(-Math.max(0, t - 0.8) * 3) * (t > 0.8 ? 1 : 0);
    return near(0.0, 1.75, 3.3, 34);
  },
  // s11b "the moment you drifted off to sleep, everything would quietly stop": the lamp goes out
  sleep(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.bed!.visible = true; s.G.window!.visible = true;
    F.root.position.set(-0.05, GY + 0.42, -0.1); F.root.scale.setScalar(2.2); F.root.rotation.z = (Math.PI / 2) * 0.98;
    F.head.rotation.z = -0.1 * seg(t, 0, 2);
    s.intensity = 0.55 * (1 - easeIn(t, 4.4, 5.6, 2));
    return near(0.0, 1.7, 3.0 - 0.4 * seg(t, 0, 6), 36);
  },
  // s12 "the lock isn't a flaw... what if the mind is unreliable?": the lamp relights; the hand locks the door
  lockgood(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.door!.visible = true; s.G.lock!.visible = true; s.G.ghand!.visible = true;
    s.intensity = 0.15 + 0.85 * easeOut(t, 0.0, 1.6, 2);
    F.root.position.set(-0.55, FIG_Y(2.5), -0.1); F.root.scale.setScalar(2.5); F.head.rotation.z = 0.15;
    const closeL = easeIn(t, 2.2, 2.7, 2);
    (s.G.lock!.children[1] as THREE.Object3D).position.y = 14 * MM * (1 - closeL);
    s.G.ghand!.position.set(0.62, 2.55 - 0.15 * seg(t, 1.0, 2.2) + 0.3 * easeIn(t, 3.4, 4.4, 2), -0.2); s.G.ghand!.rotation.z = Math.PI - 0.5; s.G.ghand!.scale.setScalar(0.8);
    return near(0.15, 1.85, 3.5, 34, -0.1);
  },
  // s13b "you can take over: hold it, slow it down": you grab the cord; the bellows stall; you strain
  takeover(s, t, d) {
    const r = SHOTS.bellows!(s, 0, 1);
    const F = s.F;
    const grab = seg(t, 0.4, 1.0);
    const br = 0.5 + 0.5 * Math.sin(Math.min(t, 1.0) * 1.7 + 0.3);
    F.torso.scale.set(1 + 0.05 * br * (1 - 0.8 * grab), 1, 1);
    F.arm[0]!.rotation.z = 2.75 * grab; F.arm[1]!.rotation.z = 0.25 * grab;
    const strain = seg(t, d * 0.45, d);
    F.root.position.x += 0.004 * Math.sin(t * 40) * strain;
    F.head.rotation.z = 0.25 * strain;
    s.G.cord!.position.y = GY + 0.98 - 0.03 * grab;
    return { ...r, p: [-0.15, 2.05, 2.9], t: [-0.15, 2.0, 0], lens: 38 };
  },
  // s13c "rising carbon dioxide trips a safety catch and hands control straight back": the hand yanks it
  snap(s, t) {
    const r = SHOTS.bellows!(s, 0, 1);
    const F = s.F;
    const yank = easeOut(t, 0.25, 0.45, 3);
    F.arm[0]!.rotation.z = 2.75 * (1 - yank) + 0.4 * yank; F.root.rotation.z = -0.08 * yank * Math.exp(-t * 2);
    const gasp = t > 0.45 ? 0.5 + 0.5 * Math.sin((t - 0.45) * 5.5) : 0.15;
    F.torso.scale.set(1 + 0.08 * gasp, 1, 1); F.head.rotation.z = 0.3 * yank * Math.exp(-(t - 0.45) * 1.5);
    s.G.ghand!.position.y = 2.82 + 0.14 * yank;
    s.G.cord!.position.y = GY + 0.98 + 0.12 * yank;
    return { ...r, p: [-0.2, 2.1, 3.2], t: [-0.2, 2.1, 0], lens: 34 };
  },
  // s13d "consciousness has a door, and the body keeps a spring behind it"
  springdoor(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.sdoor!.visible = true;
    F.root.position.set(-0.28, FIG_Y(2.2), -0.1); F.root.scale.setScalar(2.2);
    const push = seg(t, 0.4, 1.4) * (1 - easeIn(t, 1.8, 2.05, 3));
    F.arm[0]!.rotation.z = 1.4 * seg(t, 0.2, 0.6);
    (s.G.sdoor!.children[1] as THREE.Object3D).rotation.y = -1.15 * push;
    const sp = s.G.sdoor!.children[2] as THREE.Object3D;
    sp.scale.set(1 + 0.6 * push, 1, 1);
    return near(0.0, 1.62, 2.4, 38);
  },
  // s14a "keeping a jumpy, distractible mind away from machinery it would only break"
  machine(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.gears!.visible = true; s.G.ghand!.visible = true;
    F.root.position.set(-0.75 + 0.05 * Math.sin(t * 3.3), FIG_Y(2.3), -0.1); F.root.scale.setScalar(2.3);
    F.head.rotation.z = 0.2 * Math.sin(t * 4.1); F.arm[0]!.rotation.z = 1.2 + 0.5 * Math.sin(t * 5.2); F.armB[0]!.rotation.z = 0.4 * Math.sin(t * 3.7 + 1);
    s.G.gears!.children.forEach((g, i) => (g.rotation.z = (i % 2 ? 1 : -1) * t * (0.9 + i * 0.25)));
    s.G.ghand!.position.set(-0.05, 2.35 + 0.04 * Math.sin(t * 1.3), -0.22); s.G.ghand!.rotation.z = -Math.PI / 2 + 0.2; s.G.ghand!.scale.setScalar(0.75);
    return near(0.1, 1.85, 3.4 - 0.3 * seg(t, 0, 10), 34);
  },
  // s14b "or maybe it was just good enough for the world we came from": an ancestor at a fire, under stars
  ancestor(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; (F as unknown as { hair: THREE.Object3D }).hair.visible = true; s.G.fire!.visible = true; s.G.night!.visible = true; s.G.spear!.visible = true;
    s.intensity = 0.75;
    F.root.position.set(-0.45, FIG_Y(2.4) - 0.05, -0.1); F.root.scale.setScalar(2.4);
    F.torso.rotation.z = -0.35; F.head.rotation.z = -0.2; F.arm[0]!.rotation.z = 1.0; F.legs.forEach(([a, b], i) => { a!.rotation.z = 0.25 * (i ? 1 : -1); b!.rotation.z = -0.2; });
    const hp = new THREE.Vector3(); s.ps.updateMatrixWorld(true); F.hand.getWorldPosition(hp);
    s.G.spear!.position.set(hp.x, hp.y - 0.25, -0.095); s.G.spear!.rotation.z = -0.2;
    s.G.fire!.children.forEach((fl, i) => { const b = (fl.userData.base as number) ?? 1; const k = 0.85 + 0.2 * Math.sin(t * (9 + i * 3.1) + i) + 0.1 * Math.sin(t * 23 + i * 2); fl.scale.set(b, b * k, b); });
    return near(-0.1, 1.75, 3.3, 34);
  },
  // title / caption cards: cut-out card letters drop on strings onto the cloth and swing to rest
  words(s, t) {
    s.G.words!.visible = true;
    s.G.words!.children.forEach((lg, i) => {
      const t0 = 0.05 + i * 0.045;
      const drop = easeOut(t, t0, t0 + 0.38, 3);
      const sw = t < t0 + 0.3 ? 0.3 : 0.3 * Math.cos((t - t0 - 0.3) * 8) * Math.exp(-(t - t0 - 0.3) * 2.6);
      const u = lg.userData as { x: number; y: number; len: number };
      lg.position.set(u.x, u.y + u.len + (1 - drop) * 1.6, -0.05);
      lg.rotation.z = sw * (i % 2 ? 1 : -1) * 0.35;
    });
    return near(0.05, 2.05, 3.3 - 0.15 * seg(t, 0, 2.5), 34);
  },
  // s14c "did evolution just stop one step short?": shadow stairs, the last step missing below a lit door
  stairs(s, t) {
    const F = s.F; STAND(F); F.root.visible = true; s.G.stairs!.visible = true;
    F.root.position.set(-0.15 + 10 * MM * 2.2, GY + 130 * MM * 2.2 + 116 * MM * 2.0, -0.1); F.root.scale.setScalar(2.0);
    F.arm[0]!.rotation.z = 2.6 * seg(t, 1.4, 2.4); F.head.rotation.z = 0.45;
    return { p: [0.05, 2.0 + 0.12 * seg(t, 0, 5), 3.4 - 0.5 * seg(t, 0, 5)], t: [0.1, 1.95 + 0.1 * seg(t, 0, 5), 0], lens: 32 };
  },
};

export default defineScene({
  id: 'vo_shots',
  setup(ctx: SceneContext) {
    const th = buildTheatre(ctx);
    const ps = new THREE.Scene();
    const G: Record<string, THREE.Group> = {};
    const grp = (name: string, ...kids: THREE.Object3D[]) => { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); g.visible = false; ps.add(g); G[name] = g; return g; };
    const F = figure(); ps.add(F.root);
    const F2 = figure(); ps.add(F2.root); F2.root.visible = false;
    const hat = piece('M -26 -54 L 30 -54 L 30 -50 L -26 -50 Z M -16 -54 C -16 -76 18 -76 18 -54 Z'); F2.head.add(hat);
    const hair = piece('M -24 -48 L -34 -60 L -22 -58 L -26 -72 L -12 -62 L -8 -78 L 2 -62 L 10 -74 L 12 -58 Z M 6 -14 C 10 -2 22 -2 24 -16 Z', CARD, 0.0005); hair.visible = false; F.head.add(hair);
    (F as unknown as { hair: THREE.Object3D }).hair = hair;
    // pulsing heart island inside YOUR chest window
    const heartIn = joint(F.torso, 1, -78, 0.0008); heartIn.add(piece(Q.heartIn)); heartIn.scale.setScalar(0.5);
    // giant profile head with a lid and a pupil
    const bh = new THREE.Group(); bh.add(piece(PATHS.head)); const lid = piece(Q.lid, CARD, 0.001); bh.add(lid); bh.add(piece(Q.pupil, CARD, 0.0012));
    bh.scale.setScalar(10.5); bh.position.set(0.1 - 11.5 * MM * 10.5 + 0.21, GY + 0.1, -0.04);
    grp('bighead', bh);
    // the body's hands
    const mkHand = () => { const h = new THREE.Group(); h.add(piece(PATHS.bigHand)); h.add(piece(PATHS.wrist)); return h; };
    grp('ghand', mkHand()); grp('ghand2', mkHand());
    // props
    const chair = piece(Q.chair); chair.position.set(-0.22, GY, -0.12); chair.scale.setScalar(2.4); grp('chair', chair);
    const bel = piece(Q.bellows); bel.scale.setScalar(2.2); grp('bellows', bel);
    const cord = piece(Q.cord); cord.scale.set(1.2, 2.2, 1); grp('cord', cord);
    const pen = piece(Q.pennant); pen.scale.setScalar(2.5); const penHoles = piece('M 14 -86 L 18 -86 L 18 -76 L 14 -76 Z M 22 -84 L 24 -84 L 24 -76 L 22 -76 Z M 28 -83 L 32 -83 L 32 -77 L 28 -77 Z', mul(new THREE.Color(1, 0.85, 0.4)), 0.001); penHoles.scale.setScalar(2.5); grp('pennant', pen, penHoles);
    // organs on rods (for the backstage reveal)
    const heartP = piece('M 0 -10 C -18 -28 -36 2 0 24 C 36 2 18 -28 0 -10 Z', mul(new THREE.Color(1.0, 0.3, 0.2))); heartP.scale.setScalar(2.2);
    const hg = new THREE.Group(); hg.add(heartP); hg.position.set(0.5, 2.05, -0.5);
    const lungs = new THREE.Group(); [-1, 1].forEach((sd) => { const l = piece('M 0 0 C -24 -6 -30 -60 -6 -70 C 0 -50 2 -20 0 0 Z', mul(new THREE.Color(0.95, 0.75, 0.7))); l.scale.set(2 * sd, 2, 2); lungs.add(l); });
    lungs.position.set(-0.55, 2.3, -0.55);
    const orodA = piece(Q.cord); orodA.scale.setScalar(2.2); orodA.position.set(0.5, 2.0, -0.5);
    const orodB = piece(Q.cord); orodB.scale.setScalar(2.2); orodB.position.set(-0.55, 2.2, -0.55);
    grp('organs', hg, lungs, orodA, orodB);
    const bhG = grp('bigheart'); bhG.add(piece('M 0 -8 C -18 -26 -36 4 0 26 C 36 4 18 -26 0 -8 Z M 0 -2 C -12 -14 -24 4 0 18 C 24 4 12 -14 0 -2 Z')); bhG.add(piece('M 0 -2 C -12 -14 -24 4 0 18 C 24 4 12 -14 0 -2 Z', mul(new THREE.Color(1.0, 0.25, 0.15)), -0.001)); const hr = piece(Q.cord); hr.scale.set(1.2, 0.3, 1); hr.position.y = -0.02; bhG.add(hr); bhG.position.set(0.45, 2.15, -0.08);
    // car with wheels, steering wheel, a partition padlock
    const carG = grp('car'); carG.add(piece(Q.car)); carG.scale.setScalar(2.6);
    const wheels = new THREE.Group(); [-100, 100].forEach((x) => { const w = new THREE.Group(); w.add(piece(Q.wheel)); w.add(piece(Q.spoke)); const sp2 = piece(Q.spoke); sp2.rotation.z = Math.PI / 2; w.add(sp2); w.position.set(x * MM, 0, 0.001); wheels.add(w); });
    carG.add(wheels); G.wheels = wheels;
    const youHead = piece(PATHS.head); youHead.position.set(-46 * MM, 68 * MM, 0.001); youHead.scale.setScalar(0.62); carG.add(youHead);
    const road = grp('road'); for (let i = 0; i < 6; i++) { const r = piece(Q.road); r.scale.setScalar(2.6); r.position.set(0, GY - 0.03, -0.06); road.add(r); }
    const carlock = new THREE.Group(); carlock.add(piece(PATHS.lock)); carlock.add(piece(PATHS.shackle)); carlock.position.set(-0.04, GY + 0.5, -0.07); carlock.scale.setScalar(0.9); carlock.visible = false; ps.add(carlock); G.carlock = carlock;
    // keys on a ring
    const keysG = grp('keys'); keysG.add(piece(Q.ring)); [-0.5, 0, 0.5].forEach((a, i) => { const k = piece(PATHS.key); k.rotation.z = -Math.PI / 2 + a; k.position.set(Math.sin(a) * 14 * MM, -14 * MM - i * 0.002, 0.001); keysG.add(k); }); keysG.scale.setScalar(2.6);
    // heart crank held while chatting
    const crankG = grp('crank'); const arm = new THREE.Group(); arm.add(piece('M -2 0 L 2 0 L 2 -26 L -2 -26 Z')); arm.add(piece('M 0 -30 A 4 4 0 1 0 0.1 -30 Z')); crankG.add(arm);
    crankG.add(piece('M 0 -10 C -14 -24 -28 2 0 20 C 28 2 14 -24 0 -10 Z', mul(new THREE.Color(1.0, 0.3, 0.2)), -0.001)); crankG.scale.setScalar(2.3);
    // bedroom
    const bed = piece(Q.bed); bed.scale.setScalar(2.2); const pil = piece(Q.pillow); pil.scale.setScalar(2.2); const blank = piece(Q.blanket, CARD, 0.002); blank.scale.setScalar(2.2);
    const board = new THREE.Group(); board.add(piece('M -200 0 L 200 0 L 200 8 L -200 8 Z')); board.scale.setScalar(2.2); board.position.y = -0.005;
    const bedG = grp('bed', bed, pil, blank, board); bedG.position.set(0.0, GY, -0.09); G.board = board;
    const bkt = new THREE.Group(); bkt.add(piece(Q.bucket)); const pour = piece(Q.pour, mul(new THREE.Color(1.0, 0.25, 0.15))); pour.position.set(-18 * MM, -30 * MM, 0.001); bkt.add(pour); bkt.scale.setScalar(2.2); ps.add(bkt); bkt.visible = false; G.bucket = bkt;
    const win = new THREE.Group(); win.add(piece(PATHS.window)); win.add(piece(PATHS.panes, mul(new THREE.Color(0.45, 0.6, 1.0)), -0.0005)); win.add(piece(PATHS.moon, CARD, 0.0003)); win.position.set(-1.4, GY + 1.0, -0.03); win.scale.setScalar(1.5); ps.add(win); win.visible = false; G.window = win;
    // door + padlock
    const door = piece(PATHS.door); door.scale.setScalar(1.9); const doorG = grp('door', door); doorG.position.set(0.55, GY, -0.06);
    const lock = new THREE.Group(); lock.add(piece(PATHS.lock)); lock.add(piece(PATHS.shackle)); lock.position.set(0.6, GY + 0.36, -0.055); lock.scale.setScalar(2.0); ps.add(lock); lock.visible = false; G.lock = lock;
    // narrow door with a spring behind it
    const sd = new THREE.Group(); sd.add(piece(Q.wall)); const leafG = new THREE.Group(); leafG.add(piece('M 0 0 L 38 0 L 38 -94 L 0 -94 Z M 30 -48 A 3 3 0 1 0 30.1 -48 Z M 8 -84 L 30 -84 L 30 -56 L 8 -56 Z M 10 -82 L 28 -82 L 28 -58 L 10 -58 Z')); leafG.position.set(-19 * MM, 0, -0.01); sd.add(leafG);
    let coil = 'M 0 -5 '; for (let i = 0; i <= 10; i++) coil += `L ${i * 7.2} ${i % 2 ? -26 : 14} `; coil += 'L 72 -5 L 72 5 '; for (let i = 10; i >= 0; i--) coil += `L ${i * 7.2} ${i % 2 ? -14 : 26} `; coil += 'Z';
    const spring = new THREE.Group(); const cp = piece(coil); cp.position.set(-72 * MM, -48 * MM, 0); spring.add(cp); spring.position.set(26 * MM + 72 * MM, 0, -0.012); sd.add(spring);
    sd.scale.setScalar(2.4); sd.position.set(0.25, GY, -0.05); ps.add(sd); sd.visible = false; G.sdoor = sd;
    // machinery behind a fence
    const gears = grp('gears'); [[60, 14, 0.55, 1.95], [36, 9, 0.98, 2.32], [44, 11, 1.06, 1.68]].forEach(([r, n, x, y]) => { const g = new THREE.Group(); g.add(piece(gearPath(r!, n!))); g.position.set(x!, y!, -0.08); g.scale.setScalar(2.2); gears.add(g); });
    const fence = piece(Q.fence); fence.scale.setScalar(2.2); fence.position.set(0.4, GY, -0.06); gears.add(fence);
    // night sky with pierced stars, fire, spear
    grp('night', piece(Q.night + ' ' + stars(160, 9))).position.set(0, GY + 0.95, -0.02);
    const fire = grp('fire'); [[-12, 1.0], [10, 0.8], [0, 1.15]].forEach(([x, s2]) => { const fl = piece(Q.flame, mul(new THREE.Color(1.0, 0.55, 0.15))); fl.position.set(x! * MM * 2.4, 0, 0.001 * (x! + 13)); fl.scale.setScalar(s2! * 4.2); fl.userData.base = s2! * 4.2; fire.add(fl); });
    const logs = piece(Q.logs); logs.scale.setScalar(4.2); fire.add(logs); fire.position.set(0.3, GY + 0.02, -0.08);
    grp('spear', piece(Q.spear)).scale.setScalar(2.4);
    // stairs that stop one step short of a lit doorway
    const stairsG = grp('stairs'); const stp = piece(Q.stairs); const led = piece(Q.ledge); const lin = piece(Q.lintel); [stp, led, lin].forEach((m) => { m.scale.setScalar(2.2); stairsG.add(m); }); stairsG.position.set(-0.15, GY, -0.06);
    stairsG.add((() => { const g = piece('M 150 -182 L 200 -182 L 200 -260 L 150 -260 Z', mul(new THREE.Color(1.0, 0.85, 0.55)), 0.001); g.scale.setScalar(2.2); return g; })());
    // cut-out letters for the 'words' shot (params.text), two lines max, each on its own string
    const wordsG = grp('words');
    const txt = String(ctx.sceneCtx.params.text ?? '');
    if (txt) {
      const lines: string[] = [];
      if (txt.includes('|')) txt.split('|').forEach((l) => lines.push(l.trim()));
      else { const words = txt.split(' '); let cur = ''; for (const w of words) { const tryL = cur ? cur + ' ' + w : w; if (tryL.length > 15 && cur) { lines.push(cur); cur = w; } else cur = tryL; } if (cur) lines.push(cur); }
      const H = lines.length > 2 ? 0.16 : lines.length > 1 ? 0.2 : 0.26;
      lines.forEach((ln, li) => {
        const glyphs: { g: THREE.BufferGeometry | null; w: number }[] = [];
        for (const ch of ln) {
          if (ch === ' ') { glyphs.push({ g: null, w: H * 0.4 }); continue; }
          const g = type3D(ch, { family: 'Archivo-1125-900', height: H, depth: 0.004 }); g.computeBoundingBox();
          const bb = g.boundingBox!; g.translate(-bb.min.x - (bb.max.x - bb.min.x) / 2, -bb.max.y, 0);
          glyphs.push({ g, w: bb.max.x - bb.min.x + H * 0.1 });
        }
        const total = glyphs.reduce((a2, q) => a2 + q.w, 0);
        let x = 0.05 - total / 2;
        const baseY = 2.05 + ((lines.length - 1) / 2 - li) * H * 1.5 + H * 0.5;
        glyphs.forEach((q, k) => {
          if (q.g) {
            const lg = new THREE.Group(); const m = new THREE.Mesh(q.g, CARD); lg.add(m);
            const len = 0.06 + 0.012 * ((k * 7 + li * 3) % 3);
            const str = new THREE.Mesh(new THREE.PlaneGeometry(0.003, 2.2), CARD); str.position.y = 1.1; lg.add(str);
            m.position.y = -len; str.position.y = 1.1 - len + 0.0;
            lg.userData = { x: x + q.w / 2, y: baseY - len, len };
            wordsG.add(lg);
          }
          x += q.w;
        });
      });
    }
    // rods (neck + hand of YOU)
    const rods: THREE.Mesh[] = [];
    for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 6), CARD); ps.add(r); rods.push(r); }
    // projection targets + the lit cloth (double-sided so it reads from backstage too)
    const sample = makeRT(1920, 1080, { depthTexture: false }), accum = makeRT(1920, 1080, { depthTexture: false });
    const screen = ctx.scene3D.getObjectByName('shadow_screen') as THREE.Mesh;
    const su = { uShadow: { value: accum.texture }, uLamp: { value: kelvin(2250) }, uInt: { value: 2.3 }, uLampUV: { value: new THREE.Vector2(0.5 - LAMP[0] / SCR.w, (LAMP[1] - (SCR.cy - SCR.h / 2)) / SCR.h) }, uT: { value: 0 }, uGlow: { value: 0 }, uGlowC: { value: new THREE.Vector2(0.8, 0.3) }, uLook: { value: lookId(ctx) } };
    screen.material = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERT, fragmentShader: SCREEN_FRAG, uniforms: su, side: THREE.DoubleSide });
    flatten(ctx, screen);
    // the oil lamp itself (only seen backstage)
    const lamp3d = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({ color: 0xa07838, metalness: 1, roughness: 0.35 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.1, 32), brass); base.position.y = -0.22;
    const font = new THREE.Mesh(new THREE.SphereGeometry(0.09, 32, 16), brass); font.scale.y = 0.6; font.position.y = -0.14;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.22, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), new THREE.MeshBasicMaterial({ color: kelvin(2000).multiplyScalar(30) })); flame.scale.y = 2.2;
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, LAMP[1] - 0.27, 12), new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.6 })); stand.position.y = -0.27 - (LAMP[1] - 0.27) / 2;
    lamp3d.add(base, font, glass, flame, stand); lamp3d.position.set(LAMP[0], LAMP[1], LAMP[2]); lamp3d.visible = false; ctx.scene3D.add(lamp3d);
    const lampLight = new THREE.PointLight(kelvin(2200), 0, 6, 1.6); lampLight.position.set(LAMP[0], LAMP[1], LAMP[2]); ctx.scene3D.add(lampLight);
    const floorB = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ color: 0x1e140d, roughness: 0.9 })); floorB.rotation.x = -Math.PI / 2; floorB.position.set(0, 0.5, -2.5); ctx.scene3D.add(floorB);
    // backstage materials: dark card (lit by the lamp) and translucent gels
    const swap = new Map<THREE.Mesh, [THREE.Material, THREE.Material]>();
    const cardLit = new THREE.MeshStandardMaterial({ color: 0x3b2a1d, roughness: 0.92, side: THREE.DoubleSide });
    ps.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const orig = m.material as THREE.MeshBasicMaterial;
      const isGel = orig !== CARD && orig.color && orig.color.r + orig.color.g + orig.color.b > 0.5;
      swap.set(m, [orig, isGel ? new THREE.MeshStandardMaterial({ color: orig.color, roughness: 0.6, transparent: true, opacity: 0.7, side: THREE.DoubleSide, emissive: orig.color.clone().multiplyScalar(0.15) }) : cardLit]);
    });
    ST.set(ctx, { ps, cam: new THREE.Camera(), sample, accum, su, light: th.screenLight, F, F2, G, heartIn, lid, rods, lamp3d, lampLight, screen, swap, intensity: 1 });
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const st = ST.get(ctx)!;
    const r = ctx.renderer;
    const shot = String(ctx.sceneCtx.params.shot ?? 'eye');
    const t = f.lt, d = f.end - f.start;
    // reset
    Object.values(st.G).forEach((g) => (g.visible = false));
    st.F.root.visible = false; st.F2.root.visible = false; st.F.root.scale.setScalar(2.5); st.F.torso.scale.set(1, 1, 1);
    st.intensity = 1;
    STAND(st.F); (st.F as unknown as { hair: THREE.Object3D }).hair.visible = false;
    const cam = (SHOTS[shot] ?? SHOTS.eye!)(st, t, d);
    st.ps.updateMatrixWorld(true);
    // rods follow YOUR neck and hand
    const A = [new THREE.Vector3(), new THREE.Vector3()];
    st.F.head.getWorldPosition(A[0]!); st.F.hand.getWorldPosition(A[1]!);
    st.rods.forEach((rod, i) => {
      rod.visible = st.F.root.visible && shot !== 'night' && shot !== 'sleep';
      const a = A[i]!, b = new THREE.Vector3(a.x + (i ? 0.2 : -0.06), GY - 0.7, a.z - 0.01);
      if (cam.back) b.set(a.x + (i ? 0.25 : -0.1), 3.6, a.z - 0.55);
      rod.position.copy(a).add(b).multiplyScalar(0.5); rod.scale.set(1, a.distanceTo(b), 1);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
    });
    // lamp + projected flame-jittered shadows
    const flick = (0.92 + 0.045 * Math.sin(f.t * 9.3) + 0.03 * Math.sin(f.t * 23.1) + 0.02 * Math.sin(f.t * 41.0)) * st.intensity;
    const fadeIn = ctx.sceneCtx.params.fadeIn ? easeOut(t, 0, Number(ctx.sceneCtx.params.fadeIn), 2) : 1;
    st.su.uInt!.value = 2.35 * flick * fadeIn; st.su.uT!.value = f.t; st.light.intensity = 18 * flick * fadeIn;
    r.setRenderTarget(st.accum); r.setClearColor(0x000000, 1); r.clear(true, false, false);
    const pc = st.cam;
    for (let s = 0; s < NS; s++) {
      const a = s * 2.39996 + f.t * 0.9, rr = 0.045 * Math.sqrt((s + 0.5) / NS);
      const L = new THREE.Vector3(LAMP[0] + Math.cos(a) * rr + Math.sin(f.t * 3.1) * 0.004, LAMP[1] + Math.sin(a) * rr * 1.7 + Math.sin(f.t * 5.3) * 0.006, LAMP[2]);
      pc.position.copy(L); pc.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); pc.updateMatrixWorld(true);
      const dd = -L.z, n = 0.05, x0 = -SCR.w / 2, x1 = SCR.w / 2, y0 = SCR.cy - SCR.h / 2, y1 = SCR.cy + SCR.h / 2;
      pc.projectionMatrix.makePerspective((L.x - x1) * n / dd, (L.x - x0) * n / dd, (y1 - L.y) * n / dd, (y0 - L.y) * n / dd, n, 10);
      pc.projectionMatrixInverse.copy(pc.projectionMatrix).invert();
      r.setRenderTarget(st.sample); r.setClearColor(0xffffff, 1); r.clear(true, false, false);
      r.render(st.ps, pc);
      ctx.sceneCtx.comp.draw(r, st.sample.texture, st.accum, { mode: 'add', opacity: 1 / NS });
    }
    r.setClearColor(0x000000, 0); r.resetState();
    // camera
    const hh = handheld(f.t, cam.back ? 0.012 : 0.006, 0.3);
    aim(ctx, f, [cam.p[0] + hh[0], cam.p[1] + hh[1], cam.p[2] + hh[2]], cam.t, cam.lens);
    if (cam.back) {
      st.lamp3d.visible = true; st.lampLight.intensity = 2.2 * flick;
      st.swap.forEach(([, lit], m) => (m.material = lit));
      ctx.scene3D.add(st.ps);
      ctx.flush(out, true);
      ctx.scene3D.remove(st.ps);
      st.swap.forEach(([orig], m) => (m.material = orig));
      st.lamp3d.visible = false; st.lampLight.intensity = 0;
    } else ctx.flush(out, true);
    const focus = Math.hypot(cam.p[0] - cam.t[0], cam.p[1] - cam.t[1], cam.p[2] - cam.t[2]);
    return { bloom: 0.4, bloomThreshold: 0.85, halation: 0.45, grain: 0.05, vignette: 0.45, ca: 0.3, toneMap: 'agx', exposure: 1.0, depthFocusDist: focus, depthAperture: cam.back ? 10 : 16, depthDof: { enabled: true, near: 0.05, far: 60, maxRadius: 18, blades: 7 } };
  },
});
