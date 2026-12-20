// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Section A1-A2 (18.29 -> 35.64): the opening line streams off the monument into a giant paper airplane folded from
// the light of the letter; Kit jumps on and flies the night city: barrel roll past the clock tower's broken rose
// window, L1 written across the sky, a dive down the lantern-festival street (garlands light as he passes), a ferris
// wheel streaming together on bar 10, pull-up over the library dome and a dive into its oculus.
import * as THREE from 'three';
import { Stage, camTrack, drift, sm, type Shot, type CamKey, type V3, type CharState } from './lib/stage';
import { BID } from './lib/blocks';
import { Grid, type BlockAnim } from './lib/voxel';
import { Character } from './lib/char';
import { Lanterns, SkyLanterns } from './lib/props';
import { KIND } from './lib/fx';
import { buildTower, dialShatter } from './sets/tower';
import { buildCity, tree } from './sets/city';
import { MON, MON_CX, KIT_E, M, TOWER as T } from './sets/layout';
import { camAt as introCam } from './sets/camera';
import { wordCells, SPACE } from './lib/font';

const B = BID;
const T0 = 18.29;
/** Plane flight keys (world): launch from the monument, loop the city, street dive, dome oculus. */
const PK: { t: number; p: V3 }[] = [
  { t: 19.95, p: [1, 54.5, 47.5] }, { t: 21.2, p: [6, 66, 92] }, { t: 22.6, p: [40, 74, 132] }, { t: 24.0, p: [80, 70, 110] },
  { t: 25.2, p: [68, 62, 52] }, { t: 26.2, p: [52, 60, 6] }, { t: 27.1, p: [24, 56, -54] }, { t: 27.9, p: [-38, 52, -42] },
  { t: 28.6, p: [-50, 18, 18] }, { t: 29.4, p: [-50, 12.5, 50] }, { t: 31.0, p: [-50, 12.5, 106] }, { t: 32.6, p: [-50, 14, 160] },
  { t: 33.6, p: [-51, 34, 178] }, { t: 34.6, p: [-51, 60, 194] }, { t: 35.2, p: [-51, 63, 203] }, { t: 35.7, p: [-51, 50, 203] },
];
const PLANE_C: V3 = [1, 54.5, 47.5];
function planeAt(t: number): V3 {
  if (t <= PK[0]!.t) return PLANE_C;
  const keys: CamKey[] = PK.map((k) => ({ t: k.t, p: k.p, l: k.p, fov: 0 }));
  return camTrack(keys, t).p;
}
const DOME = { cx: -51, cz: 203, r: 20, h: 24 };
const WHEEL = { x: -34, y: 23, z: 115, r: 18 };

export default class Flight extends Stage {
  private plane = new THREE.Group();
  private planeMesh!: THREE.Mesh;
  private wheel = new THREE.Group();
  private wheelMesh!: THREE.Mesh;
  private hero!: Character;
  private garland!: Lanterns;
  private skyL!: SkyLanterns;
  private l1Center = new THREE.Vector3();
  private l1g!: THREE.Group;
  private lastCam: THREE.Vector3 | null = null;

  protected async build() {
    this.night();
    const Wd = new Grid();
    const tw = buildTower(Wd); const city = buildCity(Wd);
    // library dome at the end of the lantern street: quartz drum with lit arched windows, copper dome, gold ribs, glowing oculus
    for (let y = 1; y <= DOME.h; y++) for (let x = DOME.cx - DOME.r - 1; x <= DOME.cx + DOME.r + 1; x++) for (let z = DOME.cz - DOME.r - 1; z <= DOME.cz + DOME.r + 1; z++) {
      const d = Math.hypot(x - DOME.cx, z - DOME.cz); if (d > DOME.r + 0.5 || d < DOME.r - 1.0) continue;
      const a = Math.atan2(z - DOME.cz, x - DOME.cx), seg = ((a / (2 * Math.PI)) * 24 % 1 + 1) % 1;
      let id = y % 8 === 0 ? B.chiseled_stone! : B.quartz_bricks!;
      if (seg < 0.16 || seg > 0.84) id = B.quartz_pillar!;
      else if (y > 3 && y < DOME.h - 3 && y % 8 > 1 && seg > 0.3 && seg < 0.7) id = y % 8 === 2 ? B.gold_block! : B.window_warm!;
      Wd.set(x, y, z, id);
    }
    for (let x = DOME.cx - DOME.r; x <= DOME.cx + DOME.r; x++) for (let z = DOME.cz - DOME.r; z <= DOME.cz + DOME.r; z++) for (let k = 0; k <= DOME.r; k++) {
      const d = Math.hypot(x - DOME.cx, k * 1.05, z - DOME.cz); if (d > DOME.r + 0.4 || d < DOME.r - 1.2) continue;
      const rr = Math.hypot(x - DOME.cx, z - DOME.cz); if (rr < 4.2) continue;
      const a = Math.atan2(z - DOME.cz, x - DOME.cx), rib = Math.abs(((a / (2 * Math.PI)) * 12 % 1 + 1) % 1 - 0.5) > 0.44;
      Wd.set(x, DOME.h + 1 + k, z, rr < 5.5 ? B.gold_block! : rib ? B.gold_block! : B.oxidized_cut_copper!);
    }
    for (let x = DOME.cx - 4; x <= DOME.cx + 4; x++) for (let z = DOME.cz - 4; z <= DOME.cz + 4; z++) { const rr = Math.hypot(x - DOME.cx, z - DOME.cz); if (rr < 4.2) Wd.set(x, 4, z, B.sea_lantern!); }
    const lights = [...city.lights]; for (let k = 0; k < 8; k++) lights.push({ x: DOME.cx + Math.round(Math.cos(k) * 22), y: 10, z: DOME.cz + Math.round(Math.sin(k) * 22), level: 14 });
    // ferris-wheel plaza: grass, cherry trees, fairground lamps
    for (let x = -46; x <= -22; x++) for (let z = 94; z <= 136; z++) Wd.set(x, 0, z, (x + z) % 5 === 0 ? B.path! : B.grass!);
    for (const [tx, tz] of [[-44, 96], [-24, 98], [-44, 134], [-24, 132]] as const) tree(Wd, tx, 1, tz, 1);
    for (let z = 96; z <= 134; z += 6) { Wd.set(-23, 1, z, B.dark_iron!); Wd.set(-23, 2, z, B.lamp_warm!); lights.push({ x: -23, y: 2, z, level: 13 }); }
    for (let y = 1; y < WHEEL.y; y++) for (const dz of [-6 + Math.round(y * 0.25), 6 - Math.round(y * 0.25)]) Wd.set(WHEEL.x, y, WHEEL.z + dz, B.white_concrete!);
    const lf = this.litField(Wd, lights);
    this.addWorld(Wd, lf);
    // the clock dial as left by the break-out (shattered blocks removed), outer hands at XII
    const dial = new Grid(); tw.dial.each((x, y, z, id) => { if (dialShatter(x, y) === null) dial.set(x, y, z, id); });
    this.S.add(this.model(dial, { light: lf, emis: 0.9 }));
    // ---- L0 (the intro's monument) — rows 0-2 stream into the plane, the last word streams after Kit leaves it
    const L0 = this.lines[0]!;
    MON.rows.forEach((row, ri) => {
      const widths = row.words.map((i) => wordCells(L0[i]!.text).width * row.px);
      const total = widths.reduce((a, b) => a + b, 0) + SPACE * row.px * (widths.length - 1);
      const ox = MON_CX + Math.floor(total / 2) - total / 2;
      this.lyric(0, { rows: [{ words: row.words, px: row.px, depth: row.depth, style: ri === 3 ? 'solid' : 'stream' }], origin: [ox, row.base, row.z], yaw: Math.PI, accent: MON.accent, src: [0, 0, 0], exit: { t: ri === 3 ? 19.55 : M.end - 0.1, to: PLANE_C } });
    });
    // ---- paper airplane (local: nose +z), streamed from the dissolving words
    const pg = new Grid();
    // folded paper plane: delta wings with dihedral (tips raised), a deep keel, lined paper, a red pixel-heart seal on each wing
    for (let z = 0; z < 15; z++) { const half = Math.floor((15 - z) * 0.43); for (let x = -half; x <= half; x++) { const ax = Math.abs(x), y = ax > 5 ? 2 : ax > 3 ? 1 : 0; pg.set(x, y, z, ax === half ? B.white_concrete! : ax <= 1 ? B.white_concrete! : B.paper!); if (ax > 3 && ax <= 5) pg.set(x, y - 1, z, B.white_wool!); } }
    for (let z = 0; z < 13; z++) { pg.set(0, -1, z, B.white_concrete!); if (z < 10) pg.set(0, -2, z, B.white_wool!); if (z < 6) pg.set(0, -3, z, B.white_wool!); }
    const heart = ['.#.#.', '#####', '.###.', '..#..'];
    for (const sx of [-1, 1]) heart.forEach((row, r) => { for (let c = 0; c < 5; c++) if (row[c] === '#') pg.set(sx * (3 + c) , sx * (3 + c) > 5 || sx * (3 + c) < -5 ? 2 : 1, 5 - r + 1, B.letter_red!); });
    const planeAnim = (x: number, y: number, z: number): BlockAnim => { const h = ((x * 7 + z * 13 + y * 3) % 17) / 17; return { t0: M.end - 0.06 + z * 0.06 + h * 0.25, dur: 0.55 + h * 0.3, mode: 2, src: [(h - 0.5) * 50, 10 + h * 16, 18 + h * 10], seed: h + 0.01 }; };
    this.planeMesh = this.model(pg, { anim: planeAnim, constLight: [15, 11], emis: 0.6, glow: 0.6 });
    this.planeMesh.scale.setScalar(0.62); this.planeMesh.position.set(-0.31, -0.31, -4.65);
    this.plane.add(this.planeMesh); this.S.add(this.plane);
    // ---- ferris wheel (y-z plane), streams together on bar 10
    const wg = new Grid(), R = WHEEL.r;
    for (let y = -R - 1; y <= R + 1; y++) for (let z = -R - 1; z <= R + 1; z++) {
      const r = Math.hypot(y, z), a = Math.atan2(y, z);
      let id = 0;
      if (Math.abs(r - R) < 0.7) id = (Math.round(a * 8) % 2) ? B.lamp_warm! : B.white_concrete!;
      else if (Math.abs(r - R * 0.6) < 0.5) id = B.red_wool!;
      else if (r < R && Math.abs(Math.sin(a * 6)) * r < 0.6) id = B.white_concrete!;
      else if (r < 2) id = B.gold_block!;
      if (id) { wg.set(0, y, z, id); if (Math.abs(r - R) < 0.7) wg.set(1, y, z, id); }
    }
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, gy = Math.round(Math.sin(a) * (R + 1.5)), gz = Math.round(Math.cos(a) * (R + 1.5)); const col = [B.red_wool!, B.yellow_wool!, B.terracotta_cyan!, B.white_wool!][k % 4]!; for (let dx = -1; dx <= 2; dx++) for (let dy = -1; dy <= 0; dy++) wg.set(dx, gy + dy - 1, gz, col); wg.set(0, gy - 3, gz, B.lamp_warm!); }
    const wAnim = (x: number, y: number, z: number): BlockAnim => { const h = ((y * 7 + z * 11 + x) % 13) / 13, a = (Math.atan2(y, z) + Math.PI) / (2 * Math.PI); return { t0: 29.86 - 0.5 + a * 0.6 + h * 0.15, dur: 0.6, mode: 2, src: [-30 + h * 20, -WHEEL.y + 2, (h - 0.5) * 40], seed: h + 0.01 }; };
    this.wheelMesh = this.model(wg, { anim: wAnim, constLight: [15, 12], emis: 2.2, glow: 0.8 });
    this.wheelMesh.position.set(-0.5, -0.5, -0.5);
    this.wheel.position.set(WHEEL.x + 0.5, WHEEL.y + 0.5, WHEEL.z + 0.5); this.wheel.add(this.wheelMesh); this.S.add(this.wheel);
    // ---- lantern-festival garlands across the street (x -53..-47), igniting as the plane passes
    const gl: { x: number; y: number; z: number; t: number }[] = [];
    for (let z = 30; z <= 170; z += 7) { const tp = this.timeAtZ(z); for (let k = 0; k <= 6; k++) { const x = -53 + k, sag = 1.6 * Math.sin((k / 6) * Math.PI); gl.push({ x, y: 18.5 - sag, z, t: tp - 0.35 + k * 0.02 }); } }
    this.garland = new Lanterns(gl); this.S.add(this.garland.mesh);
    const lanOut = new Lanterns(city.lanterns); this.S.add(lanOut.mesh); this.garland.u.uSway.value = 2; (this as any)._lanOut = lanOut;
    this.skyL = new SkyLanterns(700, { x0: -170, x1: 170, z0: -100, z1: 260, y0: -10, y1: 100 }); this.S.add(this.skyL.mesh);
    // ---- L1 rides beside the plane (look-back): a floating sign that keeps pace and faces the camera, then bursts
    const l1 = this.lyric(1, { rows: [{ words: [0, 1], px: 1, style: 'pop' }, { words: [2, 3], px: 1, style: 'pop' }, { words: [4, 5, 6], px: 1, style: 'pop' }], origin: [0, 0, 0], yaw: 0, accent: [2], exit: { t: 28.0, burst: true } });
    this.l1g = new THREE.Group(); this.S.add(this.l1g); for (const m of l1) this.l1g.attach(m);
    // ---- particles: contrail sparkles, fireworks over the dome, petals in the garden
    for (let i = 0; i < 520; i++) { const tt = 19.95 + i * 0.03; const p = planeAt(tt); this.fx.add({ p: [p[0] + Math.sin(i) * 0.6, p[1] - 0.3, p[2] + Math.cos(i * 1.3) * 0.6], v: [0, -0.4, 0], t0: tt, life: 1.4, size: 0.18, kind: KIND.TRAIL, col: [1, 0.8, 0.55], gain: 5 }); }
    for (const [t0, x, y, z, c] of [[21.18, 20, 110, 200, [1, 0.4, 0.7]], [24.08, 90, 100, 160, [0.4, 0.8, 1]], [26.97, -60, 104, 80, [1, 0.8, 0.3]], [29.86, -10, 96, 150, [1, 0.3, 0.3]], [32.75, -70, 110, 230, [0.8, 0.5, 1]], [34.2, -30, 100, 220, [1, 0.95, 0.75]]] as [number, number, number, number, V3][])
      this.fx.firework([x * 0.8, 4, z - 10], [x, y, z], t0, c, 160, 19);
    this.fx.dust(400, [-46, 2, 94, -22, 26, 136], [1, 0.55, 0.75], 0.5, 0.1);
    this.fx.dust(300, [-56, 4, 30, -44, 22, 170], [1, 0.85, 0.6], 0.6, 0.06);
    // ---- Kit rides the plane
    this.hero = this.addChar(new Character(), (t) => this.kitPath(t));
    this.shadow.ext = 70;
    // warm uplights on every face of the clock tower (it stays a beacon when the flight passes it)
    for (const [x, z, tx, tz] of [[0, 30, 0, 17], [30, 0, 17, 0], [-30, 0, -17, 0], [0, -30, 0, -17]] as const) { const sp = new THREE.SpotLight(0xffc27a, 1400, 120, 0.5, 0.6, 1.5); sp.position.set(x, 2, z); sp.target.position.set(tx, 70, tz); this.S.add(sp, sp.target); }
    void T;
  }
  private timeAtZ(z: number) { for (let t = 28.6; t < 33.6; t += 0.01) if (planeAt(t)[2] >= z) return t; return 33.6; }
  private planeFrame(t: number) {
    const p = new THREE.Vector3(...planeAt(t)), q = new THREE.Vector3(...planeAt(t + 0.05)), f = q.clone().sub(p);
    if (f.lengthSq() < 1e-6) f.set(0, 0, 1); f.normalize();
    const pr = new THREE.Vector3(...planeAt(t - 0.15)), nx = new THREE.Vector3(...planeAt(t + 0.15));
    const turn = nx.clone().sub(p).normalize().cross(p.clone().sub(pr).normalize()).y;
    let bank = THREE.MathUtils.clamp(turn * 9, -0.8, 0.8);
    bank += Math.PI * 2 * sm(25.7, 26.6, t); // barrel roll past the tower
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), f, new THREE.Vector3(0, 1, 0));
    const quat = new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), bank)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
    return { p, f, quat };
  }
  private kitPath(t: number): CharState {
    if (t < 19.25) return { x: KIT_E.x, y: 50, z: KIT_E.z, yaw: Math.PI - sm(18.4, 19.0, t) * Math.PI, pose: t < 18.8 ? 'cheer' : 'land', k: t < 18.8 ? 1 : sm(18.8, 19.1, t), ph: t };
    if (t < 19.95) { const u = sm(19.25, 19.9, t); return { x: KIT_E.x, y: 50 + (55.2 - 50) * u + Math.sin(u * Math.PI) * 2.2, z: KIT_E.z + (PLANE_C[2] + 1 - KIT_E.z) * u, yaw: 0, pose: 'leap', k: Math.sin(Math.PI * u), ph: 0 }; }
    const { p, quat } = this.planeFrame(t);
    const seat = new THREE.Vector3(0, 0.36, 0.6).applyQuaternion(quat).add(p);
    const e = new THREE.Euler().setFromQuaternion(quat, 'YXZ');
    return { x: seat.x, y: seat.y, z: seat.z, yaw: e.y, pose: 'ride', k: 0.5 + 0.5 * Math.sin(t * 1.3), ph: t };
  }
  protected override update(t: number) {
    const { p, quat } = this.planeFrame(t);
    this.plane.position.copy(p); this.plane.quaternion.copy(quat);
    this.wheel.rotation.x = Math.max(0, t - 29.9) * 0.25;
    this.garland.u.uTime.value = t; (this as any)._lanOut.u.uTime.value = t; this.skyL.u.uTime.value = t;
    const k = this.kitPath(t); this.shadow.center.set(k.x, k.y, k.z);
    (this as any)._q = quat;
    // L1 sign: ahead-beside the plane, up a little, turned to face the chase/side camera
    { const { p: pp, f } = this.planeFrame(t), side = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(); const away = Math.sign(side.dot(pp.clone().setY(0))) || 1;
      const o = pp.clone().addScaledVector(f, 20).add(new THREE.Vector3(0, 13, 0)); void away; this.l1g.position.copy(o);
      const cam = this.lastCam ?? o.clone().addScaledVector(f, -30); this.l1g.rotation.set(0, Math.atan2(cam.x - o.x, cam.z - o.z), 0); this.l1g.visible = t > 23.8 && t < 30.6; }
  }
  protected shot(t: number): Shot {
    // the rider leans with the plane (after poseChars placed him)
    if (t > 19.95) { const e = new THREE.Euler().setFromQuaternion((this as any)._q, 'YXZ'); this.hero.root.rotation.set(e.x, e.y, e.z, 'YXZ'); this.hero.root.updateMatrixWorld(true); }
    // A1: continue the intro's end-card camera, push in as the plane assembles, follow the launch
    const ic = introCam(Math.min(t, T0));
    const { p, f } = this.planeFrame(t);
    const chase = p.clone().addScaledVector(f, -17).add(new THREE.Vector3(0, 5.6, 0));
    const chaseL = p.clone().addScaledVector(f, 18).add(new THREE.Vector3(0, 1.5, 0));
    // section-specific framing: side orbit for L1 + tower, low chase in the street, over the dome
    const sideK = sm(24.0, 24.8, t) * (1 - sm(27.2, 28.0, t));
    const side = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
    const away = Math.sign(side.dot(p.clone().setY(0))) || 1; // orbit on the side away from the tower
    const sideP = p.clone().addScaledVector(side, 12 * away).addScaledVector(f, -8).add(new THREE.Vector3(0, 3.5, 0));
    const sideL = t < 28.0 ? p.clone().lerp(this.l1g.position, 0.5) : chaseL;
    let pos = chase.clone().lerp(sideP, sideK), look = chaseL.clone().lerp(sideL, sideK);
    const a1 = 1 - sm(19.6, 21.0, t);
    pos.lerp(new THREE.Vector3(...ic.p).add(new THREE.Vector3(0, -(t - T0) * 0.6, (t - T0) * 1.6)), a1);
    look.lerp(new THREE.Vector3(...ic.l).lerp(new THREE.Vector3(1, 53, 47), sm(T0, 19.4, t)), a1);
    // the dive into the oculus: camera follows straight down behind
    const dive = sm(34.9, 35.5, t);
    pos.lerp(p.clone().add(new THREE.Vector3(0, 7, -2)), dive); look.lerp(p.clone().add(new THREE.Vector3(0, -6, 0.5)), dive);
    pos.add(new THREE.Vector3(...drift(t, 0.05)));
    // never inside the clock tower: push the camera out of its footprint (+ margin)
    if (pos.y < 130 && Math.abs(pos.x) < 26 && Math.abs(pos.z) < 26) { const r = Math.max(Math.abs(pos.x), Math.abs(pos.z)), k = 26 / Math.max(1e-3, r); pos.x *= k; pos.z *= k; }
    const fov = (60 + 8 * sm(28.4, 29.2, t) * (1 - sm(32.4, 33.2, t))) * (1 - a1) + ic.fov * a1;
    this.lastCam = pos.clone();
    return { p: [pos.x, pos.y, pos.z], l: [look.x, look.y, look.z], fov, roll: -0.08 * sideK, focus: pos.distanceTo(p), aperture: 3, post: { fade: 0, flash: Math.exp(-Math.max(0, t - 19.95) * 6) * (t > 19.95 ? 0.18 : 0) } };
  }
}
