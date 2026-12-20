// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Section A3 (35.64 -> 47.21): through the oculus into a library far bigger inside than out — ringed balconies of
// bookshelves, chandeliers, a moon shaft, books orbiting the hall. L2 assembles in a ring out of streams from the
// shelves. The plane spirals down to a giant open book on the desk; a pop-up sunset meadow unfolds out of its pages
// (hills, a big cherry tree, a little house, a pond); L3 rises from the pages as paper letters, then crumples; the
// camera dives into the pop-up house's lit window.
import * as THREE from 'three';
import { Stage, camTrack, drift, sm, type Shot, type CamKey, type V3, type CharState } from './lib/stage';
import { BID } from './lib/blocks';
import { Grid, type BlockAnim, type LightSrc } from './lib/voxel';
import { Character } from './lib/char';
import { Lanterns, Chains } from './lib/props';
import { KIND } from './lib/fx';
import { tree } from './sets/city';

const B = BID;
const HALL = { r: 34, top: 64 };
const DESK = { y: 10, x0: -14, x1: 14, z0: -9, z1: 9 };
const PAGE_Y = DESK.y + 2; // page surface
/** Plane descent: spiral down from the oculus to the book. */
const PK: { t: number; p: V3 }[] = [
  { t: 35.64, p: [0, 96, 0] }, { t: 36.4, p: [10, 84, 14] }, { t: 37.2, p: [22, 70, 0] }, { t: 38.0, p: [8, 58, -22] },
  { t: 38.8, p: [-18, 44, -10] }, { t: 39.5, p: [-14, 30, 12] }, { t: 40.2, p: [-2, 20, 10] }, { t: 40.9, p: [-7, PAGE_Y + 1.2, 2] }, { t: 41.5, p: [-7.5, PAGE_Y + 0.9, 0.5] },
];
const pathAt = (t: number): V3 => camTrack(PK.map((k) => ({ t: k.t, p: k.p, l: k.p, fov: 0 })), Math.min(t, 41.5)).p;

export default class Library extends Stage {
  private plane = new THREE.Group();
  private hero!: Character;
  private books!: THREE.InstancedMesh;
  private bu = { uTime: { value: 0 } };
  private lan!: Lanterns;
  private house = new THREE.Vector3(7.5, PAGE_Y + 3, -2.5);

  protected async build() {
    this.night([0.05, 1, 0.1]);
    this.hemi.intensity = 0.35; (this.S.fog as THREE.FogExp2).density = 0.006; (this.S.fog as THREE.FogExp2).color.setRGB(0.05, 0.035, 0.03);
    this.kit.shared.uBlockCol.value.setRGB(1.0, 0.62, 0.3).multiplyScalar(2.0);
    const Wd = new Grid(), lights: LightSrc[] = [], lan: { x: number; y: number; z: number; t: number }[] = [], chains: { x: number; y0: number; y1: number; z: number }[] = [];
    const R = HALL.r;
    // floor: dark oak with a red carpet ring and a gold compass rose
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const d = Math.hypot(x, z); if (d > R) continue; Wd.set(x, 0, z, d > 18 && d < 21 ? B.red_wool! : (Math.abs(Math.atan2(z, x) * 8 / Math.PI % 1) < 0.08 && d < 16 ? B.gold_block! : (x + z) % 2 ? B.dark_oak_planks! : B.spruce_planks!)); }
    // wall ring: bookshelves between quartz pilasters, moonlit arched windows high up
    for (let y = 1; y <= HALL.top; y++) for (let x = -R - 2; x <= R + 2; x++) for (let z = -R - 2; z <= R + 2; z++) {
      const d = Math.hypot(x, z); if (d < R - 0.5 || d > R + 1.5) continue;
      const a = Math.atan2(z, x), seg = ((a / (2 * Math.PI)) * 32 % 1 + 1) % 1;
      let id = B.bookshelf!;
      if (seg < 0.12) id = B.quartz_pillar!;
      if (y % 12 === 0) id = B.chiseled_stone!;
      if (y > 52 && y < 62 && seg > 0.3 && seg < 0.7) id = B.window_cool!;
      if (d > R + 0.5) id = B.stone_bricks!;
      Wd.set(x, y, z, id);
    }
    // balconies every 12: plank ring, railing posts with lanterns, inner bookshelf stacks
    for (const by of [12, 24, 36, 48]) for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
      const d = Math.hypot(x, z); if (d < 27.5 || d > R) continue;
      Wd.set(x, by, z, d < 28.5 ? B.dark_oak_log! : B.spruce_planks!);
      const a = Math.atan2(z, x);
      if (d < 28.5 && Math.abs(((a / (2 * Math.PI)) * 24 % 1 + 1) % 1 - 0.5) > 0.46) { Wd.set(x, by + 1, z, B.dark_oak_log!); lan.push({ x, y: by + 2, z, t: -1 }); lights.push({ x, y: by + 2, z, level: 14 }); }
    }
    // dome ceiling with gold stars and the oculus
    for (let x = -R - 1; x <= R + 1; x++) for (let z = -R - 1; z <= R + 1; z++) for (let k = 0; k <= R; k++) {
      const d = Math.hypot(x, k, z); if (d > R + 1 || d < R - 0.5) continue; if (Math.hypot(x, z) < 5) continue;
      Wd.set(x, HALL.top + k, z, ((x * 7 + z * 13 + k * 3) % 23 === 0) ? B.glowstone! : (Math.hypot(x, z) < 6.5 ? B.gold_block! : B.deepslate_tiles!));
    }
    // the desk + giant open book (red leather covers, page blocks, a gold spine and ribbon)
    for (let x = DESK.x0 - 2; x <= DESK.x1 + 2; x++) for (let z = DESK.z0 - 2; z <= DESK.z1 + 2; z++) { Wd.set(x, DESK.y, z, B.dark_oak_planks!); if ((Math.abs(x) === 14 || Math.abs(x) === 15) && Math.abs(z) >= 9) for (let y = 1; y < DESK.y; y++) Wd.set(x, y, z, B.dark_oak_log!); }
    for (let x = DESK.x0; x <= DESK.x1; x++) for (let z = DESK.z0; z <= DESK.z1; z++) { Wd.set(x, DESK.y + 1, z, Math.abs(z) === 9 || Math.abs(x) === 14 ? B.red_wool! : x === 0 ? B.gold_block! : B.paper!); }
    for (let y = DESK.y - 6; y <= DESK.y + 1; y++) Wd.set(1, y, 10, B.red_wool!);
    // candles around the desk + chandeliers on chains
    for (const [cx, cz, h] of [[-17, -11, 4], [-17, 11, 6], [17, -11, 5], [17, 11, 3], [-19, 0, 7], [19, 2, 5]] as const) { for (let y = 1; y <= DESK.y + h; y++) Wd.set(cx, y, cz, y > DESK.y + h - 1 ? B.candle! : B.white_wool!); lights.push({ x: cx, y: DESK.y + h + 1, z: cz, level: 15 }); }
    for (const [cx, cz] of [[-20, -16], [20, 16], [-16, 20], [16, -20], [0, -24], [0, 24]] as const) { chains.push({ x: cx, y0: 44, y1: 96, z: cz }); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; lan.push({ x: cx + Math.round(Math.cos(a) * 3), y: 43, z: cz + Math.round(Math.sin(a) * 3), t: -1 }); } lights.push({ x: cx, y: 42, z: cz, level: 15 }); }
    const lf = this.litField(Wd, lights, [-R - 2, 0, -R - 2, R + 2, HALL.top + R + 2, R + 2]);
    this.addWorld(Wd, lf, 24);
    this.lan = new Lanterns(lan); this.S.add(this.lan.mesh); this.S.add(new Chains(chains).mesh);
    // ---- pop-up sunset meadow on the pages: hills, pond, a cherry tree, a little house — unfolding like paper on bars 14/15
    const pop = new Grid();
    for (let x = -13; x <= 13; x++) for (let z = -8; z <= 8; z++) { if (x === 0) continue; const hgt = Math.max(0, Math.round(2.2 * Math.sin(x * 0.35 + 1) * Math.cos(z * 0.3) + 1.2 - Math.hypot(x - 6, z + 3) * 0.08)); const pond = Math.hypot(x + 7, z - 3) < 2.6; for (let y = 0; y <= hgt; y++) pop.set(x, y, z, pond ? B.sea_lantern! : y === hgt ? B.grass! : B.dirt!); }
    tree(pop, -6, 3, -3, 1);
    const hx = 6, hz = -3; for (let y = 2; y <= 6; y++) for (let x = hx - 2; x <= hx + 2; x++) for (let z = hz - 2; z <= hz + 2; z++) if (Math.abs(x - hx) === 2 || Math.abs(z - hz) === 2) pop.set(x, y, z, y === 4 && x === hx && z === hz + 2 ? B.window_warm! : B.birch_planks!);
    for (let k = 0; k <= 3; k++) for (let x = hx - 3 + k; x <= hx + 3 - k; x++) for (let z = hz - 3; z <= hz + 3; z++) pop.set(x, 7 + k, z, B.terracotta_red!);
    const popAnim = (x: number, y: number, z: number): BlockAnim => { const side = x < 0 ? 0 : 1, d = Math.abs(x) / 14; return { t0: 41.42 + side * 0.18 + d * 0.5 + y * 0.03, dur: 0.38, mode: 1, src: [0, -y - 1, 0], seed: ((x * 7 + z * 3) % 11) / 11 + 0.01 }; };
    const pm = this.model(pop, { anim: popAnim, light: lf, lightOffset: [0, PAGE_Y, 0], emis: 1.0, glow: 0.15 });
    pm.position.set(0, PAGE_Y, 0); this.S.add(pm);
    this.house.set(hx + 0.5, PAGE_Y + 4.5, hz + 2.6);
    // warm 'sunset' key light on the pop-up (a lamp-lit diorama)
    const key = new THREE.SpotLight(0xffa860, 900, 60, 0.6, 0.5, 1.4); key.position.set(-14, 34, 18); key.target.position.set(0, PAGE_Y, 0); this.S.add(key, key.target);
    // ---- floating books orbiting the hall (instanced, closed-form)
    const n = 220, g = new THREE.BoxGeometry(1.4, 0.35, 1.0), seeds = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) seeds.set([(i * 0.618) % 1, ((i * 0.37) % 1), ((i * 0.13) % 1), ((i * 0.71) % 1)], i * 4);
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(seeds, 4));
    const bm = new THREE.MeshLambertMaterial({ color: 0xffffff });
    bm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, this.bu); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS; uniform float uTime; varying vec3 vBC;').replace('#include <begin_vertex>', `
      float r = 10.0 + aS.x * 16.0, h = 18.0 + aS.y * 40.0, sp = (0.15 + aS.z * 0.2) * (aS.w > 0.5 ? 1.0 : -1.0), a = aS.w * 6.283 + uTime * sp;
      vec3 c = vec3(cos(a) * r, h + sin(uTime * 0.7 + aS.x * 9.0) * 1.2, sin(a) * r);
      float fl = sin(uTime * 6.0 + aS.y * 20.0) * 0.5 * step(0.0, position.y) * sign(position.x);
      vec3 transformed = vec3(position.x, position.y + fl * abs(position.x), position.z);
      float rot = -a; transformed.xz = mat2(cos(rot), -sin(rot), sin(rot), cos(rot)) * transformed.xz; transformed += c;
      vBC = vec3(0.5 + 0.5 * sin(aS.x * 40.0), 0.3 + 0.3 * sin(aS.y * 33.0), 0.25 + 0.3 * sin(aS.z * 21.0));`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBC;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vBC;'); };
    bm.customProgramCacheKey = () => 'lmc-books';
    this.books = new THREE.InstancedMesh(g, bm, n); const I = new THREE.Matrix4(); for (let i = 0; i < n; i++) this.books.setMatrixAt(i, I); this.books.frustumCulled = false; this.S.add(this.books);
    // ---- moon shaft down from the oculus
    const cards: THREE.BufferGeometry[] = []; for (let i = 0; i < 3; i++) { const p = new THREE.PlaneGeometry(8, 90); p.rotateY((i * Math.PI) / 3); p.translate(0, 55, 0); cards.push(p); }
    for (const c of cards) { const m = new THREE.Mesh(c, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'varying vec2 vU; void main(){ float e = pow(1.0 - abs(vU.x * 2.0 - 1.0), 1.8); gl_FragColor = vec4(vec3(0.35, 0.45, 0.9) * e * (0.3 + 0.7 * vU.y) * 0.06, 1.0); }' })); this.S.add(m); }
    // ---- L2: a ring of words around the moon shaft, streamed out of the shelves
    const cam38 = new THREE.Vector3(0, 44, 30), o2 = new THREE.Vector3(0, 58, 0);
    this.lyric(2, { rows: [{ words: [0, 1, 2], px: 1, style: 'stream' }, { words: [3, 4], px: 1, style: 'stream' }, { words: [5, 6, 7], px: 1, style: 'stream' }], origin: [o2.x, o2.y, o2.z], yaw: Math.atan2(cam38.x - o2.x, cam38.z - o2.z), src: [0, 30, 0], accent: [7], exit: { t: 41.2, burst: true } });
    // ---- L3: paper pop-up letters standing on the left page, crumpling at the end of the line
    this.lyric(3, { rows: [{ words: [0, 1, 2], px: 1, depth: 1, style: 'rise', block: B.paper! }, { words: [3, 4, 5], px: 1, depth: 1, style: 'rise', block: B.paper! }, { words: [6, 7, 8], px: 1, depth: 1, style: 'rise', block: B.paper! }], origin: [0, PAGE_Y + 40, -12], yaw: 0, rowGap: 1.5, accent: [8], exit: { t: 46.95, burst: true } });
    // ---- particles: dust in the shaft, page sparkles, petals over the pop-up
    this.fx.dust(900, [-26, 4, -26, 26, 90, 26], [1, 0.85, 0.6], 0.8, 0.05);
    this.fx.dust(300, [-13, PAGE_Y, -8, 13, PAGE_Y + 10, 8], [1, 0.6, 0.75], 0.6, 0.08);
    this.fx.burst([0, PAGE_Y + 0.5, 0], 41.42, 120, KIND.SPARK, { speed: 9, dir: [0, 1, 0], spread: 0.7, life: 1.2, size: 0.1, col: [1, 0.8, 0.45], gain: 8 });
    // ---- plane + Kit
    const pg = new Grid(); for (let z = 0; z < 15; z++) { const half = Math.floor((15 - z) * 0.43); for (let x = -half; x <= half; x++) { const ax = Math.abs(x); pg.set(x, ax > 5 ? 2 : ax > 3 ? 1 : 0, z, ax <= 1 ? B.white_concrete! : B.paper!); } }
    for (let z = 0; z < 13; z++) { pg.set(0, -1, z, B.white_concrete!); if (z < 10) pg.set(0, -2, z, B.white_wool!); }
    const pmesh = this.model(pg, { constLight: [12, 11], emis: 0.5 }); pmesh.scale.setScalar(0.62); pmesh.position.set(-0.31, -0.31, -4.65); this.plane.add(pmesh); this.S.add(this.plane);
    this.hero = this.addChar(new Character(), (t) => this.kitPath(t));
    this.shadow.ext = 45; this.shadow.center.set(0, 20, 0); this.shadow.dir.set(0.25, 1, 0.3).normalize(); this.sun.intensity = 1.2;
  }
  private frame(t: number) {
    const p = new THREE.Vector3(...pathAt(t)), f = new THREE.Vector3(...pathAt(t + 0.05)).sub(p);
    if (f.lengthSq() < 1e-6) f.set(1, 0, 0); f.normalize();
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), f, new THREE.Vector3(0, 1, 0));
    const q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.35 * (1 - sm(39.8, 40.9, t)))).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
    return { p, f, q };
  }
  private kitPath(t: number): CharState {
    if (t < 41.3) { const { p, q } = this.frame(t); const s = new THREE.Vector3(0, 0.36, 0.6).applyQuaternion(q).add(p); return { x: s.x, y: s.y, z: s.z, yaw: new THREE.Euler().setFromQuaternion(q, 'YXZ').y, pose: 'ride', k: 0.3, ph: t }; }
    // hops off onto the page gutter and watches the meadow unfold, then runs toward the house
    const u = sm(41.3, 41.7, t), run = sm(44.4, 46.6, t);
    const x = -7.5 + u * 2.5 + run * 9.5, z = 0.5 + run * -0.5;
    return { x, y: PAGE_Y + Math.sin(Math.PI * u) * 1.2, z, yaw: Math.PI / 2, pose: run > 0.01 && run < 0.99 ? 'run' : u < 1 ? 'leap' : 'lookUp', k: run > 0.01 ? 1 : 1, ph: (t - 44.4) * 2.6 };
  }
  protected override update(t: number) {
    const { p, q } = this.frame(t);
    this.plane.position.copy(p); this.plane.quaternion.copy(q);
    this.plane.visible = t < 41.6;
    this.bu.uTime.value = t; this.lan.u.uTime.value = t;
  }
  protected shot(t: number): Shot {
    const { p, f } = this.frame(t);
    const k = this.kitPath(t);
    // descent: chase behind/above the plane, swinging out to show the hall and the ring of words
    const chase = p.clone().addScaledVector(f, -12).add(new THREE.Vector3(0, 4.5, 0));
    const wf = this.wordFocus(t, 2);
    const look = p.clone().addScaledVector(f, 10).lerp(wf ?? p, wf ? 0.35 * (1 - sm(39.2, 40.0, t)) : 0);
    // keep the chase inside the open hall (balcony rings start at r 27.5)
    { const r = Math.hypot(chase.x, chase.z); if (r > 23) chase.multiply(new THREE.Vector3(23 / r, 1, 23 / r)); }
    let pos = chase.clone(), lk = look.clone();
    // L2: hold a slow crane in the open centre of the hall facing the line while the plane spirals through frame
    { const l2k = sm(35.9, 36.6, t) * (1 - sm(40.0, 40.8, t)); const cp = new THREE.Vector3(0, 46 - (t - 36) * 1.2, 30 + (t - 36) * 0.4); pos.lerp(cp, l2k); lk.lerp(new THREE.Vector3(0, 50, 0), l2k); }
    // the book: crane around Kit as the pop-up unfolds and the paper letters rise behind it
    const bk = sm(40.6, 41.6, t);
    const crane = camTrack([
      { t: 41.0, p: [-20, PAGE_Y + 9, 15], l: [-4, PAGE_Y + 3, 0], fov: 52 },
      { t: 42.6, p: [-12, PAGE_Y + 10, 24], l: [-1, PAGE_Y + 16, -14], fov: 62 },
      { t: 44.3, p: [-3, PAGE_Y + 12, 28], l: [0, PAGE_Y + 24, -20], fov: 64 },
      { t: 45.6, p: [-2, PAGE_Y + 7, 12], l: [this.house.x, this.house.y, this.house.z], fov: 50 },
      { t: 47.21, p: [this.house.x, this.house.y + 0.1, this.house.z + 0.9], l: [this.house.x, this.house.y, this.house.z - 2], fov: 64 },
    ], t);
    pos.lerp(new THREE.Vector3(...crane.p), bk); lk.lerp(new THREE.Vector3(...crane.l), bk);
    const w3 = this.wordFocus(t, 3, 0.4, 0.8); if (w3) lk.lerp(w3, 0.45 * sm(41.5, 42.2, t) * (1 - sm(45.0, 45.6, t)));
    const fov = 60 * (1 - bk) + crane.fov * bk;
    pos.add(new THREE.Vector3(...drift(t, 0.04)));
    const fade = sm(46.95, 47.21, t);
    return { p: [pos.x, pos.y, pos.z], l: [lk.x, lk.y, lk.z], fov, focus: t < 41 ? pos.distanceTo(p) : pos.distanceTo(new THREE.Vector3(k.x, k.y + 1, k.z)), aperture: t < 41 ? 3 : 7, post: { flash: fade * 0.9 } };
  }
}
