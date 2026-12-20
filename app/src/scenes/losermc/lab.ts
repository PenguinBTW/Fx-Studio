// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Look-dev lab: validates the voxel pipeline (tiles, AO, sky/block light, shadows, build animation, sky) in the engine.
import * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '../../engine/scene';
import { W, H } from '../../engine/gl';
import { BID } from './lib/blocks';
import { Grid, LightField, meshGrid } from './lib/voxel';
import { VoxelKit } from './lib/vmat';
import { NightSky } from './lib/sky';
import { Character, POSES } from './lib/char';

export default class Lab extends Scene {
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(50, W / H, 0.1, 5000);
  private kit!: VoxelKit;
  private sky = new NightSky();
  private moon = new THREE.DirectionalLight(0x9fb4ff, 0.9);
  private kits: Character[] = [];
  override init() {
    const r = this.ctx.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.kit = new VoxelKit();
    const g = new Grid();
    for (let x = -20; x <= 20; x++) for (let z = -20; z <= 20; z++) { g.set(x, 0, z, BID.grass!); g.set(x, -1, z, BID.dirt!); }
    g.box(-8, 1, -6, 8, 9, -6, BID.stone_bricks!);
    g.box(-8, 1, -6, -8, 12, -6, BID.mossy_stone_bricks!);
    g.box(-3, 3, -6, 3, 6, -6, 0);
    g.box(-3, 3, -6, 3, 3, -6, BID.dark_oak_planks!);
    g.set(5, 1, -2, BID.glowstone!);
    for (let y = 1; y < 6; y++) g.set(-12, y, 4, BID.spruce_log!);
    for (let x = -15; x <= -9; x++) for (let y = 5; y <= 8; y++) for (let z = 1; z <= 7; z++) if (Math.abs(x + 12) + Math.abs(z - 4) + Math.abs(y - 6) < 6 && g.get(x, y, z) === 0) g.set(x, y, z, BID.cherry_leaves!);
    g.box(8, 1, 2, 12, 4, 6, BID.copper_block!); g.box(8, 5, 2, 12, 5, 6, BID.oxidized_cut_copper!);
    g.set(10, 2, 1, BID.window_warm!);
    const top = (x: number, z: number) => { for (let y = 20; y >= -2; y--) if (g.get(x, y, z)) return y; return -99; };
    const lf = new LightField((x, y, z) => { const id = g.get(x, y, z); return id !== 0 && id !== BID.cherry_leaves; }, [-22, -2, -22, 22, 20, 22], top);
    lf.addLights([{ x: 5, y: 2, z: -2, level: 15 }, { x: 0, y: 2, z: -4, level: 14, t: 0.5 }]);
    const opaque = new Grid(), cut = new Grid();
    g.each((x, y, z, id) => (id === BID.cherry_leaves ? cut : opaque).set(x, y, z, id));
    const geo = meshGrid(opaque, { occ: (x, y, z) => g.get(x, y, z), light: lf })!;
    this.scene.add(this.kit.mesh(geo));
    const geoL = meshGrid(cut, { occ: (x, y, z) => g.get(x, y, z), light: lf })!;
    this.scene.add(this.kit.mesh(geoL, { cutout: true }));
    // animated stream-built arch
    const arch = new Grid();
    for (let a = 0; a <= 20; a++) { const th = (a / 20) * Math.PI; arch.set(Math.round(Math.cos(th) * 7), Math.round(Math.sin(th) * 7) + 1, 6, BID.gold_block!); }
    const ag = meshGrid(arch, { cull: false, constLight: [15, 0], anim: (x, y) => ({ t0: 0.3 + (x + 7) * 0.05, dur: 0.8, mode: 2, src: [0, 20, 30] }) })!;
    this.scene.add(this.kit.mesh(ag, { anim: true }));
    this.scene.add(this.sky.group);
    this.moon.position.copy(this.sky.u.uMoonDir.value).multiplyScalar(60);
    this.moon.castShadow = true; this.moon.shadow.mapSize.set(2048, 2048);
    const sc = this.moon.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 150;
    this.moon.shadow.bias = -0.0005; this.moon.shadow.normalBias = 0.02;
    this.scene.add(this.moon, this.moon.target);
    this.scene.add(new THREE.HemisphereLight(0x4a5a9a, 0x1a1410, 0.6));
    this.scene.fog = new THREE.FogExp2(0x101428, 0.012);
    for (let i = 0; i < 3; i++) { const k = new Character(); k.addTo(this.scene); this.kits.push(k); }
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const r = this.ctx.renderer;
    this.kit.shared.uTime.value = f.t;
    const a = f.t * 0.15;
    this.cam.position.set(Math.sin(a) * 26, 9, Math.cos(a) * 26 + 4); this.cam.lookAt(0, 3, 0);
    if (f.t > 3) { const b = (f.t - 3) * 0.6; this.cam.position.set(2 + Math.sin(b) * 4.5, 2.2, 2 + Math.cos(b) * 4.5); this.cam.lookAt(2, 1.1, 0); this.cam.fov = 40; this.cam.updateProjectionMatrix(); }
    const ps = [POSES.stand(f.t), POSES.run(f.t * 1.6), POSES.readLetter(f.t)];
    this.kits.forEach((k, i) => { k.pose(ps[i]!); k.place(new THREE.Vector3(0.5 + i * 1.6, 1, 0.5), 0.4); k.setLight(1, i === 2 ? 0.6 : 0.2);
      const h = Array.from({ length: 11 }, (_, j) => new THREE.Vector3(0.5 + i * 1.6 - (i === 1 ? j * 0.2 : 0), 2.6, 0.5)); k.scarf(f.t, h, new THREE.Vector3(i === 1 ? -8 : 0, 0, 0)); });
    this.sky.update(f.t, this.cam);
    r.setRenderTarget(out); r.setClearColor(0x000000, 1); r.clear();
    r.render(this.scene, this.cam);
    r.resetState();
    return { hud: 0, frame: 0, metricReadout: 0, toneMap: 'agx', bloom: 0.6, bloomThreshold: 1.0, grain: 0.02, ca: 0.5, vignette: 0.3 };
  }
}
