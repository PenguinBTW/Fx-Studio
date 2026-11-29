// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEK — the Spare Room (one scene, the whole short). You are hiding in the wardrobe. The Seeker counts to ten by
// gouging tallies in the wallpaper, then hunts: under the bed, your slats, the coats, the door, the ceiling.
// Lit only by a moon nightlight, cold window light and whatever leaks under the door. Pure function of t.
import * as THREE from 'three';
import { Scene, type Frame, type PostOverrides, type SceneCtx } from '../../engine/scene';
import type { GLTFInstance } from '../../engine/gltf';
import { CUE, FILM_END, camAt, shotAt, story, type CamPose } from './film';
import { clamp, sstep, hash, noise1, lerp } from './lib/math';
import { LIB, loadAsset, wear } from './lib/mats';
import { tally } from './lib/tally';
import { makeTorchObject } from './lib/torch3';
import { punch } from './lib/scare';
import { Seeker, type Rot } from './lib/seeker';
import { seekerAt, prepareAct } from './act';
import { box } from './lib/kit';

export default class SpareRoom extends Scene {
  readonly world = new THREE.Scene();
  readonly cam: THREE.PerspectiveCamera;
  private room!: GLTFInstance;
  private seeker = new Seeker();
  private holder = new THREE.Group();
  private tallies: { update(t: number): void }[] = [];
  private moon!: THREE.SpotLight; private night!: THREE.PointLight; private nightMat!: THREE.MeshStandardMaterial;
  private crack!: THREE.SpotLight; private crackMat!: THREE.MeshStandardMaterial;
  private thand = new THREE.Group(); private tfing: THREE.Group[] = [];
  private tunnel = new THREE.Group(); private torches: THREE.Group[] = []; private lostLens!: THREE.MeshStandardMaterial;
  private eyeLight!: THREE.PointLight; private rim!: THREE.PointLight; private doorKey!: THREE.PointLight; private tcoats: THREE.Object3D[] = []; private slitMat!: THREE.MeshStandardMaterial; private slitLight!: THREE.PointLight;

  constructor(ctx: SceneCtx) {
    super(ctx);
    this.cam = new THREE.PerspectiveCamera(44, ctx.W / ctx.H, 0.01, 60); this.buildHud();
    this.cam.rotation.order = 'YXZ';
  }

  override async init() {
    const r = this.ctx.renderer; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const w = this.world; w.add(this.cam);
    this.room = await loadAsset('room'); w.add(this.room.root);
    // the count wall (three z = -2.6): wallpaper + this round's tallies + old rounds
    const cw = tally(LIB.wallpaper!() as THREE.MeshStandardMaterial, { axis: 'xy', old: 0.32, strokes: true, seed: 1 });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.35, 1, 1), cw.mat); wall.position.set(0, 1.175, -2.6); wall.receiveShadow = true; w.add(wall);
    this.tallies.push(cw);
    // side walls and the back wall carry old rounds too (sparser); the door is solid with them
    for (const n of ['wall_l', 'wall_r', 'wall_b']) {
      const part = this.room.part(n); const tw = tally(LIB.wallpaper!() as THREE.MeshStandardMaterial, { axis: n === 'wall_b' ? 'xy' : 'zy', old: n === 'wall_b' ? 0.08 : 0.12, strokes: false, seed: n.length + 3 });
      part.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = tw.mat; });
    }
    // the inside of the wardrobe back: every hider before you counted too
    const wbk = this.room.part('wback'); wbk.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = tally(wear((m.material as THREE.MeshStandardMaterial).clone(), { scuff: 0.3, grime: 0.9, mottle: 0.1, scale: 3 }), { axis: 'xy', old: 1.0, strokes: false, seed: 23 }).mat; });
    const dt = tally(wear(new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 0.42, vertexColors: true }), { scuff: 0.35, grime: 0.85, mottle: 0.08, scale: 2.5 }), { axis: 'zy', old: 1.0, strokes: false, seed: 11, pale: false, cell: [0.17, 0.3] });
    this.room.part('door').traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.name !== 'knob' && !(m.parent && m.parent.name === 'knob')) m.material = dt.mat; });
    // light: cold moon through the window (left wall), the moon nightlight low on the right, warm hall light under the door
    this.moon = new THREE.SpotLight(0x8fa6d8, 70, 14, 0.55, 0.6, 1.2); this.moon.position.set(-4.6, 3.6, -0.3); this.moon.target.position.set(0.4, 0, -0.6);
    this.moon.castShadow = true; this.moon.shadow.mapSize.set(4096, 4096); this.moon.shadow.bias = -0.0004; this.moon.shadow.normalBias = 0.02; this.moon.shadow.radius = 3; w.add(this.moon, this.moon.target);
    this.night = new THREE.PointLight(0xffb060, 0.55, 0, 2); this.night.position.set(1.9, 0.33, 0.95); this.night.castShadow = true; this.night.shadow.mapSize.set(2048, 2048);
    this.night.shadow.bias = -0.0015; this.night.shadow.normalBias = 0.03; this.night.shadow.radius = 3; w.add(this.night);
    this.room.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.name.startsWith('nightlight')) this.nightMat = m.material as THREE.MeshStandardMaterial; });
    this.crack = new THREE.SpotLight(0xffc890, 2.0, 4, 1.3, 0.9, 2); this.crack.position.set(2.15, 0.012, -1.86); this.crack.target.position.set(0.5, 0, -1.86); w.add(this.crack, this.crack.target);
    this.crackMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc070, emissiveIntensity: 1.6 });
    box(w, [1.96, 0.0, -2.26], [1.99, 0.008, -1.46], this.crackMat);
    w.add(new THREE.HemisphereLight(0x405070, 0x0a0806, 0.12));
    // a heap of lost torches on the wardrobe floor (all the others who hid here); one still glows, almost dead
    for (let k = 0; k < 34; k++) {
      const g = makeTorchObject(k === 3 ? undefined : [0x5e3c34, 0x3a4652, 0x6e6248, 0x3e4a40, 0x77736a, 0x4c4250][Math.floor(hash(k, 7) * 6)]), ly = Math.floor(k / 11); g.position.set(k === 3 ? -0.12 : -0.52 + 1.04 * hash(k, 1), 0.098 + 0.03 * ly * hash(k, 6), k === 3 ? 1.78 : 1.48 + 0.66 * hash(k, 2)); g.rotation.set(0.3 * (hash(k, 5) - 0.5) * ly, hash(k, 3) * 6.28, Math.PI / 2 * Math.round(hash(k, 4)));
      w.add(g); this.torches.push(g);
    }
    this.lostLens = this.torches[3]!.userData.lens as THREE.MeshStandardMaterial;
    // the coat tunnel: behind the wardrobe back, the wardrobe keeps going (coats both sides, dark wood, a far warm slit)
    await this.buildTunnel();
    // the Seeker
    await this.seeker.load(); this.holder.add(this.seeker.root); w.add(this.holder); this.holder.scale.setScalar(0.92); prepareAct(this.seeker, this.holder);
    this.eyeLight = new THREE.PointLight(0xffc898, 0, 1.4, 2); w.add(this.eyeLight);
    // the one lost torch still on in the wardrobe: once the doors open it rims whatever stands there
    this.rim = new THREE.PointLight(0xffb070, 0, 3.5, 2); this.rim.position.set(-0.12, 0.35, 1.75); w.add(this.rim);
    this.doorKey = new THREE.PointLight(0xffa060, 0, 3, 2); this.doorKey.position.set(1.9, 0.25, -1.3); w.add(this.doorKey);
    // the one lost torch that still works: you pick it up and carry it into the back of the wardrobe
    this.beam = new THREE.SpotLight(0xffc890, 0, 7, 0.7, 0.8, 2); this.beam.castShadow = true; this.beam.shadow.mapSize.set(2048, 2048); this.beam.shadow.bias = -0.0005; this.beam.shadow.radius = 4; this.beam.shadow.camera.near = 0.35; w.add(this.beam, this.beam.target);
    w.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  }

  private async buildTunnel() {
    const T = this.tunnel, wood = LIB.wood_dark!(), w0 = 2.24, w1 = 10.5;
    box(T, [-0.62, -0.02, w0], [0.62, 0.08, w1], wood); box(T, [-0.66, 0, w0], [-0.62, 2.1, w1], wood); box(T, [0.62, 0, w0], [0.66, 2.1, w1], wood);
    box(T, [-0.66, 2.06, w0], [0.66, 2.12, w1], wood); box(T, [-0.62, 1.74, w0], [0.62, 1.76, w1], LIB.brass!());
    const src = [0, 1, 2, 3, 4].map((k) => this.room.part(`coat${k}`));
    for (let i = 0; i < 26; i++) {
      const c = src[(i * 3) % 5]!.clone(); const z = w0 + 0.25 + i * 0.31, side = i % 2 ? 1 : -1;
      c.position.set(side * (0.34 + 0.06 * hash(i, 5)), 0.06, z); c.rotation.set(0, Math.PI / 2 + (hash(i, 6) - 0.5) * 0.4, 0); T.add(c); this.tcoats.push(c);
    }
    // far end: a low warm slit (light under a bed, seen from underneath)
    const slit = this.slitMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa860, emissiveIntensity: 0.9 });
    box(T, [-0.5, 0.08, w1 - 0.05], [0.5, 0.3, w1], slit);
    const fl = this.slitLight = new THREE.PointLight(0xffa060, 0.5, 6, 2); fl.position.set(0, 0.3, w1 - 0.4); T.add(fl);
    // a long grey hand that slides out from between the coats into your beam, fingers feeling for you
    const wrapC = document.createElement('canvas'); wrapC.width = 8; wrapC.height = 128; { const g = wrapC.getContext('2d')!; let y = 0, k = 0; while (y < 128) { const h = 3 + ((k * 7919) % 6); g.fillStyle = k % 2 ? '#2a231d' : '#4e4438'; g.fillRect(0, y, 8, h); y += h; k++; } }   // the Seeker's own wrappings
    const wrapT = new THREE.CanvasTexture(wrapC); wrapT.wrapS = wrapT.wrapT = THREE.RepeatWrapping; wrapT.repeat.set(1, 3); wrapT.colorSpace = THREE.SRGBColorSpace;
    const skin = new THREE.MeshStandardMaterial({ map: wrapT, color: 0x3a332b, roughness: 0.9 }), nailM = new THREE.MeshStandardMaterial({ color: 0x2e2618, roughness: 0.35 }), H = this.thand;
    skin.fog = false;
    skin.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight = 0.3 * outgoingLight / (1.0 + 60.0 * outgoingLight); outgoingLight += vec3(0.32, 0.27, 0.21) * 0.012 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 8.0);
#include <opaque_fragment>`); };   // a near-silhouette in the beam, rim only
    const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.07, 8, 20), skin); palm.scale.set(1, 1, 0.42); palm.rotation.z = Math.PI / 2; H.add(palm);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.9, 18), skin); arm.rotation.z = Math.PI / 2; arm.position.x = 0.5; H.add(arm);   // back into the coats
        for (let k = 0; k < 4; k++) {
      const base = new THREE.Group(); base.position.set(-0.075, 0, (k - 1.5) * 0.024); H.add(base); this.tfing.push(base); base.scale.x = [1, 1.12, 1.04, 0.84][k]!;
      let par: THREE.Object3D = base;
      for (const [q, [len, rad]] of ([[0.13, 0.0105], [0.1, 0.0085], [0.075, 0.0065]] as [number, number][]).entries()) {
        const seg = new THREE.Mesh(new THREE.CapsuleGeometry(rad * 0.85, len, 6, 14), skin); seg.scale.set(1, 1, 0.8); seg.rotation.z = Math.PI / 2; seg.position.x = -len / 2;
                const j = new THREE.Group(); j.add(seg); par.add(j); if (par !== base) j.position.x = -(par.userData.len as number); j.userData.len = len; par = j;
        if (q === 2) { const nl = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.9, 0.03, 6), nailM); nl.rotation.z = Math.PI / 2; nl.position.x = -len - 0.012; j.add(nl); }
      }
    }
    H.visible = false; T.add(H);
    T.visible = false; this.world.add(T);
  }

  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const P = this.ctx.params ?? {};
    const ft = clamp(P.at !== undefined ? P.at + f.lt : f.t, 0, FILM_END - 1e-4), t = story(ft), s = shotAt(t);
    const c: CamPose = P.cam ? { pos: P.cam.pos, look: P.cam.look, fov: P.cam.fov, roll: 0 } : camAt(t);
    this.update(t);
    if (!P.cam && s.track) {
      // the frame follows the part of it you cannot stop looking at (a pure function of t: the pose is)
      const o = this.seeker.root.getObjectByName(s.track[0]);
      if (o && this.holder.visible) {
        const q = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), u = clamp((t - s.t0) / (s.t1 - s.t0));
        const w = lerp(s.track[1], s.track[2], sstep(0, 1, u));
        c.look = [lerp(c.look[0], q.x, w), lerp(c.look[1], q.y, w), lerp(c.look[2], q.z, w)];
      }
    }
    if (!P.cam && s.rel && this.holder.visible) {
      const o = this.seeker.root.getObjectByName(s.rel[0]);
      if (o) {
        // along your line of sight to it: the shot starts where you stand and the face closes the distance
        // rel[4]: the camera holds where the hold left it (pose at t0) and the thing comes at the lens
        if (s.rel[4]) this.update(s.t0);
        const q = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), fz = s.rel[1] < 0 ? new THREE.Vector3(...s.pos[0]).sub(q) : new THREE.Vector3().setFromMatrixColumn(o.matrixWorld, 2), d0 = s.rel[1] < 0 ? fz.length() : s.rel[1]; fz.normalize();
        const [e0, e1] = s.ease ?? [0, 1], d = lerp(d0, s.rel[2], sstep(e0, e1, clamp((t - s.t0) / (s.t1 - s.t0))) ** 1.6);
        const j = new THREE.Vector3(c.pos[0] - s.pos[0][0], c.pos[1] - s.pos[0][1], c.pos[2] - s.pos[0][2]).multiplyScalar(0.25);
        // rel[3]: drop below its axis so you look up at it and the ceiling reads as 'above you'
        c.pos = [q.x + fz.x * d + j.x, q.y + fz.y * d + j.y - (s.rel[3] ?? 0), q.z + fz.z * d + j.z]; c.look = [q.x, q.y, q.z];
        if (s.rel[4]) { this.update(t); const q2 = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); c.look = [lerp(q.x, q2.x, 0.6), lerp(q.y, q2.y, 0.6), lerp(q.z, q2.z, 0.6)]; }
        this.eyeLight.position.copy(q).addScaledVector(fz, 0.45).add(new THREE.Vector3(0.12, 0.08, 0)); this.eyeLight.intensity = 0.1;
      }
    }
    this.cam.position.set(...c.pos); this.cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); this.cam.lookAt(...c.look);
    if (Math.abs(this.cam.fov - c.fov) > 1e-4) { this.cam.fov = c.fov; this.cam.updateProjectionMatrix(); }
    // the torch rides just under your eye line and points where you look; it sputters right before the coats part
    const held = t >= CUE.torches + 0.2 && t < CUE.loop, lit = t >= CUE.torches + 0.3 && t < CUE.underBedPov - 0.15;
    const sput = t > CUE.gap - 0.55 && t < CUE.gap - 0.04 ? (hash(Math.floor(t * 14), 9) > 0.45 ? 0.08 : 0.6) : 1;
    this.torches[3]!.visible = !held;
    const fwd = new THREE.Vector3(...c.look).sub(this.cam.position).normalize(), right = new THREE.Vector3().crossVectors(fwd, this.cam.up).normalize();
    this.beam.position.copy(this.cam.position).addScaledVector(right, 0.12).add(new THREE.Vector3(0, -0.16, 0));
    this.beam.target.position.copy(this.cam.position).addScaledVector(fwd, 3); this.beam.target.updateMatrixWorld();
    this.beam.intensity = lit ? 4.5 * sput * (0.94 + 0.06 * noise1(t * 5, 11)) : 0;
    for (const n of (P.hide ?? []) as string[]) this.room.part(n).visible = false;
    for (const k of this.tallies) k.update(t);
    const r = this.ctx.renderer;
    r.setRenderTarget(out); r.setClearColor(0x000000, 1); r.clear(true, true, true);
    if (s.id !== 's18_black') r.render(this.world, this.cam);
    const capA = (1 - sstep(1.0, 1.15, ft)) + sstep(FILM_END - 0.75, FILM_END - 0.45, ft), capB = sstep(1.0, 1.15, ft) * (1 - sstep(3.25, 3.6, ft));
    if (capA + capB > 0.001) { this.hudMats[0]!.opacity = Math.min(1, capA); this.hudMats[1]!.opacity = capB; const ac = r.autoClear; r.autoClear = false; r.render(this.hud, this.hudCam); r.autoClear = ac; }
    r.resetState();
    return this.post(t, s.id);
  }

  private update(t: number) {
    // no slat shadows striping it when it is at the slats (reads as a broken mesh on a phone)
    const noSh = (t >= CUE.fingers - 0.3 && t < CUE.lookDown) || t >= CUE.ceiling; this.seeker.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.receiveShadow = !noSh; });
    const rp = (n: string) => this.room.part(n);
    // wardrobe doors: shut, except when it opens them (27.8) until the loop
    const open = t >= CUE.doorsOpen && t < CUE.loop ? sstep(CUE.doorsOpen, CUE.doorsOpen + 0.9, t) : 0;
    rp('wdoorL').rotation.y = 1.75 * open + 0.004 * noise1(t * 3, 1); rp('wdoorR').rotation.y = -1.6 * open - 0.004 * noise1(t * 3, 2);
    // fingers in the slats push the doors a breath inward
    const press = sstep(CUE.fingers, CUE.fingers + 0.4, t) * (1 - sstep(CUE.away - 0.2, CUE.away + 0.2, t));
    rp('wdoorL').rotation.y -= 0.012 * press; rp('wdoorR').rotation.y += 0.012 * press;
    const back = t >= CUE.backOpen && t < CUE.underBedPov ? sstep(CUE.backOpen, CUE.backOpen + 0.8, t) : 0;
    rp('wback').rotation.y = -1.35 * back;
    const inTunnel = t >= CUE.turnBack && t < CUE.underBedPov;
    rp('wall_b').visible = !inTunnel; this.tunnel.visible = inTunnel;
    // something passes across the light at the far end of the coats
    const blk = t > 23.1 && t < 25.62 ? 0.0 : 1; this.slitMat.emissiveIntensity = 0.9 * blk; this.slitLight.intensity = 0.5 * blk;
    // ...and comes down the corridor at you: the coats swing as it passes, far to near
    { const u = sstep(24.2, 24.45, t) * (1 - sstep(26.3, 26.55, t)), H = this.thand; H.visible = inTunnel && u > 0.001;
      const g = sstep(25.25, 25.5, t);   // it feels along the beam, then snatches at the lens
      const cp = H.parent ? H.parent.worldToLocal(new THREE.Vector3(...camAt(t).pos)) : new THREE.Vector3(0, 0.7, 3), g2 = sstep(25.62, 25.74, t);
      H.position.set(lerp(lerp(0.8, 0.04, u), cp.x + 0.03, g), lerp(0.72 - 0.04 * Math.sin(t * 7), cp.y - 0.04, g), lerp(Math.max(4.5 + 0.9 * sstep(24.4, 25.9, t), cp.z + 0.7), cp.z + 0.4, g)); H.scale.setScalar(1 + 0.7 * g);   // keeps ahead of you down the corridor, then snatches
      H.rotation.set(0.25, lerp(0.6, 0.15, u), -0.15);
      if (g > 0) { const qa = H.quaternion.clone(); H.lookAt(new THREE.Vector3(...camAt(t).pos)); H.rotateY(Math.PI / 2); H.rotateZ(-0.35); H.quaternion.slerpQuaternions(qa, H.quaternion.clone(), 0.78 * g); }   // turns its fingers on you
      this.tfing.forEach((b, k) => { const c = lerp(lerp(0.3 + 0.25 * Math.sin(t * 9 + k * 1.3), 0.05, g), 1.25 + 0.08 * k, g2); b.rotation.y = (k - 1.5) * 0.22 * u; b.children.forEach(function bend(j) { (j as THREE.Object3D).rotation.z = -c * u; j.children.forEach((q) => { if (!(q as THREE.Mesh).isMesh) bend(q); }); }); }); }
    for (const c of this.tcoats) { const dt = t - (25.35 + (10.5 - c.position.z) / 6.5), sw = inTunnel && dt > 0 ? 0.35 * Math.sin(dt * 11) * Math.exp(-dt * 3) : 0; const d1 = t - (23.2 + (10.5 - c.position.z) / 9), sw1 = inTunnel && d1 > 0 && c.position.z > 5.5 ? 0.3 * Math.sin(d1 * 10) * Math.exp(-d1 * 2.5) : 0; c.rotation.x = 0.5 * (sw + sw1); c.rotation.z = sw + sw1; }
    this.rim.position.set(-0.12, 0.35, 1.75); this.rim.intensity = t >= CUE.underBedPov && t < CUE.doorTally ? 1.6 : 0; this.doorKey.intensity = t >= CUE.doorTally && t < CUE.ceiling ? 0.6 * (1 - 0.6 * sstep(CUE.lookUp, CUE.ceiling, t)) : 0;
    // the door knob turns by itself (someone on the other side), then stops
    const rk = t > CUE.reach && t < CUE.creak ? Math.sin((t - CUE.reach) * 26) * 0.35 * Math.exp(-(t - CUE.reach) * 1.5) : 0;
    rp('knob').rotation.x = rk;
    rp('curtain_a').rotation.z = 0.01 * noise1(t * 0.4, 3); rp('curtain_b').rotation.z = 0.01 * noise1(t * 0.4, 4);
    // lights: the nightlight hums; the hall light under the door goes out when it leaves the room
    const hum = 0.92 + 0.08 * noise1(t * 7, 5);
    const nl = t > CUE.black + 0.38 && t < CUE.loop ? 0 : 1;
    this.night.intensity = 2.5 * hum * nl * (t >= CUE.underBedPov && t < CUE.crawlOut ? 1.15 : 1); this.nightMat.emissiveIntensity = 2.2 * hum * nl;
    const hall = t < CUE.black + 0.38 || t >= CUE.loop ? 1 : 0.0;
    this.crack.intensity = 6.0 * hall; this.crackMat.emissiveIntensity = 1.6 * hall;
    const dying = hash(Math.floor(t * 9), 7) > 0.8 ? 0.2 : 1; this.lostLens.emissive.setRGB(1, 0.75, 0.45); this.lostLens.emissiveIntensity = 0.35 * dying;
    // the Seeker
    const T = this.ctx.params?.test as { pos: [number, number, number]; yaw: number; flip?: boolean; rots: Rot[] } | undefined;
    const a = T ? { visible: true, pos: T.pos, yaw: T.yaw, flip: !!T.flip, rots: T.rots, eye: 1 } : seekerAt(t);
    this.holder.visible = a.visible;
    if (a.visible) {
      this.holder.position.set(...a.pos); this.holder.rotation.set(a.flip ? Math.PI / 2 : 0, a.yaw, 0, 'YXZ');
      this.seeker.pose(a.rots); this.seeker.eye.scale.set(1, Math.max(0.03, a.eye), 1);   // the lid: shut is a slit
      const pu = this.seeker.eyeMat.userData.pupil as { value: number } | undefined; if (pu) pu.value = t >= CUE.ceiling && t < CUE.black + 0.38 ? (t >= CUE.black ? lerp(1.2, 0.34, sstep(CUE.black, CUE.black + 0.05, t)) : lerp(0.32, 1.2, sstep(CUE.lunge, CUE.lunge + 0.08, t))) : t >= CUE.eyeOpen && t < CUE.close ? lerp(0.4, 1.15, sstep(CUE.eyeOpen + 0.5, CUE.eyeOpen + 0.58, t)) : 1;   // pinned, then it sees you
      this.seeker.eyeMat.emissive.setRGB(0.35, 0.12, 0.05); this.seeker.eyeMat.emissiveIntensity = 0.02 * a.eye;
      this.holder.updateMatrixWorld(true);
      this.eye.setFromMatrixPosition(this.seeker.eye.matrixWorld);
      // a breath of nightlight caught on its knuckles when it is close to you
      const near = sstep(CUE.fingers - 0.3, CUE.fingers + 0.3, t) * (1 - sstep(CUE.close, CUE.away + 0.3, t)) + sstep(CUE.doorsOpen, CUE.doorsOpen + 0.5, t) * (1 - sstep(CUE.crawlOut - 0.3, CUE.crawlOut, t)) + sstep(CUE.lookUp, CUE.lunge, t) * (t < CUE.black ? 1 : 0) + sstep(CUE.gap - 0.1, CUE.gap + 0.1, t) * (t < CUE.underBedPov ? 1 : 0);
      this.eyeLight.position.copy(this.eye).add(new THREE.Vector3(0.25, -0.2, 0.3)); this.eyeLight.intensity = 0.1 * near;
      if (t >= CUE.ceiling && t < CUE.black + 0.38) { this.eyeLight.position.copy(this.eye).add(new THREE.Vector3(0.08, -0.24, 0)); this.eyeLight.intensity = 0.9 + 0.5 * sstep(CUE.lunge, CUE.lunge + 0.2, t) + 0.6 * sstep(CUE.black - 0.06, CUE.black, t); this.eyeLight.color.setHex(t >= CUE.black - 0.06 ? 0xff9050 : 0xffc898); this.rim.position.copy(this.eye).add(new THREE.Vector3(0.4, 0.3, 0.15)); this.rim.intensity = 5; }   // and a cold edge off the plaster behind it
      this.eyeLight.distance = t >= CUE.ceiling && t < CUE.black + 0.38 ? 0.55 : 1.4;
      this.rim.color.setHex(t >= CUE.ceiling && t < CUE.black + 0.38 ? 0x9ab0e0 : 0xffb070);   // lit from below in the hold
    }
  }
  private eye = new THREE.Vector3(); private beam!: THREE.SpotLight;
  // the premise, on screen from frame 0 (no narration): one line in the safe core, back again for the loop's last beat
  private hud = new THREE.Scene(); private hudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private hudMats: THREE.MeshBasicMaterial[] = [];
  private buildHud() {
    // the premise, then the threat, in a bold serif (readable on a phone before the first scratch lands)
    for (const [i, line] of ['it counts to ten.', 'then it finds you.'].entries()) {
      const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 300; const g = cv.getContext('2d')!;
      g.font = 'bold 132px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 22; g.fillStyle = i ? '#f1d9c4' : '#ece3cf'; g.fillText(line, 700, 150); g.fillText(line, 700, 150);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }); this.hudMats.push(mat);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8 * 540 * 300 / 1400 / 960), mat); m.position.set(0, 0.52, -0.5); this.hud.add(m);
    }
  }

  private post(t: number, id: string): PostOverrides {
    const p = punch(t, [[CUE.headTurn, 0.35], [CUE.eyeOpen, 0.9], [CUE.gap, 0.6], [CUE.lunge, 1.5], [CUE.loop, 0.3]]);
    const scared = sstep(CUE.fingers, CUE.eyeOpen, t) * (1 - sstep(CUE.away, CUE.lookDown, t)) + sstep(CUE.lookUp, CUE.lunge, t);
    return {
      exposure: ((this.ctx.params?.exposure as number | undefined) ?? 4.0) * (shotAt(t).ex ?? 1) * (t >= CUE.black && t < CUE.black + 0.04 ? 1.5 : 1), grain: 0.07 + 0.03 * scared, ca: 1.3 + 1.5 * scared, vignette: t >= CUE.lunge && t < CUE.black + 0.38 ? 1.15 : 0.55 + 0.1 * scared,
      bloom: t >= CUE.lunge && t < CUE.black + 0.38 ? 0.12 : 0.3, bloomThreshold: 1.0, bloomKnee: 0.6, bloomRadius: 0.7, halation: t >= CUE.lunge && t < CUE.black + 0.38 ? 0 : 0.15, toneMap: 'agx', toneMapHue: 0.35,
      hud: 0, frame: 0, metricReadout: 0, fade: id === 's18_black' ? 1 : 0, ...p,
    } as PostOverrides;
  }

  override dispose() {
    const free = (x: THREE.Material) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); };
    for (const sc of [this.world, this.hud]) sc.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mt = m.material as THREE.Material | THREE.Material[] | undefined; if (Array.isArray(mt)) mt.forEach(free); else if (mt) free(mt); (o as THREE.Light & { shadow?: THREE.LightShadow }).shadow?.dispose(); });
  }
}
