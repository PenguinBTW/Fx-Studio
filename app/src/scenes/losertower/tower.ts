// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// losertower — "The Tower" (Loser 57.33 -> 87.69): renders the pure world (world.ts) with the engine voxel stage.
// Variant A = golden-hour city; variant B = the same city inside the snow globe (night, snow, lanterns, fireworks),
// seen live in the globe on Mira's desk and entered by a cut-free scale-nest dive.
import * as THREE from 'three';
import { VoxelStage, type Shot } from '../../engine/voxel/render/stage';
import { LOOKS, lerpLook, type Look } from '../../engine/voxel/render/looks';
import { tintMap } from '../../engine/voxel/render/atlas';
import { VoxelCharacter, VoxelCrowd, type Look as SkinLook } from '../../engine/voxel/render/character';
import { Flock, SkyLanterns } from '../../engine/voxel/render/life';
import { VoxelParticles, PK } from '../../engine/voxel/render/particles';
import { RevealLines, boxEdges, curveSegs } from '../../engine/voxel/render/overlay';
import { GlobeNest } from '../../engine/voxel/render/nest';
import { linesFromJSON } from '../../engine/voxel/core/lyrics';
import { smooth, type V3 } from '../../engine/voxel/core/math';
import { compose, T, G, HEART, TW, worldTime, type World } from './world';

const KIT: SkinLook = { skin: 0xc98b64, hair: 0x5b3420, top: 0x2f5d3a, top2: 0x244a2e, tee: 0xe2a92b, bottom: 0x2b3a5c, shoes: 0xececec, scarf: 0xb3262e };
const MIRA: SkinLook = { skin: 0xe8b896, hair: 0x1d1a24, hair2: 0xb48ee0, top: 0xd9a032, tee: 0xf1ede4, bottom: 0xb3262e, bottom2: 0x5e1015, skirt: true, socks: 0xf2f2f2, shoes: 0x6b3e22, longHair: true, beret: 0xe86aa0, cheeks: 0xf0a0a0 };
const FOLK: SkinLook[] = [0x3f7fd8, 0xe8743a, 0x5fb36a, 0xb04ad0, 0xd8c070, 0xc84a4a, 0x40a0a0, 0xf0f0e8].map((top, i) => ({ skin: [0xe8b48c, 0xc88a5c, 0xf2d0b0, 0x8a5a3a][i % 4]!, hair: [0x6a3f22, 0x1a1410, 0xd8c070, 0x141010, 0xa04a20][i % 5]!, top, bottom: [0x4a3a2a, 0x2c3a4a, 0x6a4a2a, 0x2a2a3a][i % 4]!, shoes: 0x2a2018, longHair: i % 3 === 0, skirt: i % 4 === 1 }));

export default class Tower extends VoxelStage {
  W!: World;
  private kit!: VoxelCharacter; private mira!: VoxelCharacter;
  private crowdA!: VoxelCrowd; private crowdB!: VoxelCrowd;
  private aOnly: THREE.Object3D[] = []; private bOnly: THREE.Object3D[] = [];
  private fxB = new VoxelParticles();
  private nest!: GlobeNest; private tCross = T.dive;
  private birds!: Flock; private butterflies!: Flock; private lanternsB!: SkyLanterns;
  private blue!: RevealLines; private heartLine!: RevealLines;
  private l6Group = new THREE.Group(); private deskGroup = new THREE.Group();
  private variant: 'A' | 'B' = 'A';
  private heart3d!: THREE.Mesh; private flocks: Flock[] = [];

  protected async build() {
    const lines = linesFromJSON(await (await fetch('data/losertower/lyrics.json')).json());
    const W = (this.W = compose(lines));
    this.look = LOOKS.goldenHour!;
    const tm = tintMap(-300, -300, 600, 600, 4, W.tint); this.U.uTintMap.value = tm.tex; this.U.uTintRect.value.copy(tm.rect);
    const L = { field: W.cityLight }, LT = { field: W.towerLight };
    const span = (m: Map<string, [number, number]>) => (x: number, y: number, z: number) => m.get(`${x},${y},${z}`) ?? null;
    const lit = (x: number, y: number, z: number) => W.litWin.get(`${x},${y},${z}`) ?? null;
    // ---- static world
    this.addGrid(W.terrain, { light: L, centres: false, floorY: G - 6 });
    const farG = new THREE.Group(); farG.scale.setScalar(4); farG.updateMatrix(); this.S.add(farG);
    this.addGrid(W.far, { constLight: [15, 0], parent: farG, castShadow: false });
    this.addGrid(W.city, { light: L, centres: true, span: (x, y, z) => { const d = W.roofSpan.get(`${x},${y},${z}`); return d === undefined ? null : [-1e9, d]; } });
    this.addGrid(W.plaza, { light: L, centres: true });
    this.addGrid(W.cave, { light: L });
    this.addGrid(W.sky, { constLight: [15, 3] });
    this.addGrid(W.stump, { light: LT, span: span(W.towerSpan), emisWindow: lit });
    for (const p of W.pieces) { const pc = this.addPiece(p.pose, { visible: (wt) => wt < p.shatter }); this.addGrid(p.grid, { parent: pc.group, light: LT, span: span(W.towerSpan), emisWindow: lit }); }
    const plat = this.addPiece(W.platformPose, { visible: (wt) => wt < this.tCross }); this.addGrid(W.platform, { parent: plat.group, constLight: [15, 4] });
    const snow = this.addGrid(W.snow, { light: L, castShadow: false }); this.bOnly.push(snow);
    // ---- flights
    this.addFlights(W.flights);
    this.S.add(this.l6Group); this.addFlights(W.l6Flights, { parent: this.l6Group });
    this.addFlights(W.l6WallFlights);
    this.addFlights(W.skyFlights, { castShadow: false });
    this.deskGroup.position.set(...W.deskOrigin); this.deskGroup.scale.setScalar(1 / 8); this.S.add(this.deskGroup);
    this.addFlights(W.l8Flights, { parent: this.deskGroup, castShadow: false });
    this.addGrid(W.deskToys, { parent: this.deskGroup, constLight: [10, 12], castShadow: false });
    // ---- characters + crowds
    this.kit = new VoxelCharacter(KIT, 1); this.mira = new VoxelCharacter(MIRA, 2);
    this.S.add(this.kit.root, this.mira.root);
    this.crowdA = new VoxelCrowd(W.crowdA.map((m) => ({ ...m, sky: 1, blk: 0.2 })), FOLK); this.S.add(this.crowdA.group); this.aOnly.push(this.crowdA.group);
    this.crowdB = new VoxelCrowd(W.crowdB.map((m) => ({ ...m, sky: 0.8, blk: 0.5 })), FOLK, { lanterns: true }); this.S.add(this.crowdB.group); this.bOnly.push(this.crowdB.group);
    // ---- life
    this.birds = new Flock({ kind: 'bird', n: 140, centre: [0, 0, 0], radius: [38, 110], height: [70, 190], speed: 1.3, scatter: { at: [0, 140, 0], t: T.snap, speed: 22 }, size: 1.6 });
    this.butterflies = new Flock({ kind: 'butterfly', n: 70, centre: [122, G + 22, 61], radius: [2, 13], height: [0, 5], speed: 0.8, size: 1.1 });
    this.lanternsB = new SkyLanterns(460, { x0: -120, x1: 120, z0: -60, z1: 160, y0: G + 6, y1: G + 62 }, { t0: 70 });
    this.S.add(this.birds.mesh, this.butterflies.mesh, this.lanternsB.mesh);
    // mixed-media 3D (beyond MC, ICE-style): butterflies around the lovers, a glossy floating heart at the finale
    const bal = W.tower.apartment!.balcony, sum: V3 = [W.deckEnd[0], W.deckEnd[1] + 0.5, W.deckEnd[2] + 1];
    for (const [c, n] of [[[bal[0] + 1, bal[1] + 1, bal[2]], 26], [sum, 40], [[47.6, G + 3, -2], 24]] as [V3, number][]) { const f = new Flock({ kind: 'butterfly', n, centre: c, radius: [1.2, 5], height: [0, 3.5], speed: 0.7, size: 1.2, colors: [0xff9ad5, 0xfff09a, 0x9ad8ff, 0xffffff, 0xd6a2ff] }); this.flocks.push(f); this.S.add(f.mesh); }
    const hs = new THREE.Shape(); hs.moveTo(0, -1.0); hs.bezierCurveTo(-1.6, -0.1, -1.1, 1.0, 0, 0.45); hs.bezierCurveTo(1.1, 1.0, 1.6, -0.1, 0, -1.0);
    const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.18, bevelSegments: 6, curveSegments: 28 }); hg.center();
    this.heart3d = new THREE.Mesh(hg, new THREE.MeshPhysicalMaterial({ color: 0xff4f8b, emissive: 0xff2f6b, emissiveIntensity: 0.55, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.4 }));
    this.heart3d.position.set(sum[0], sum[1] + 5.2, sum[2]); this.heart3d.castShadow = false; this.S.add(this.heart3d); this.aOnly.push(this.butterflies.mesh); this.bOnly.push(this.lanternsB.mesh);
    // ---- particles: A petals + motes, B snow + fireworks + collapse dust / shards / sparks
    this.fx.field(PK.PETAL, 1400, [90, 50, 90], [0.98, 0.7, 0.82], 1, 0.11);
    this.fx.field(PK.DUST, 900, [70, 40, 70], [1, 0.82, 0.55], 2.4, 0.06);
    this.fx.field(PK.FIREFLY, 260, [40, 24, 40], [1.0, 0.75, 0.3], 3.5, 0.09);
    // ---- mixed media (2D hand-drawn layer anchored to the world)
    const D = this.doodles, chalk = { color: '#fff8e6', width: 4, glow: 10, boil: 3 }, gold = { color: '#ffd35a', width: 6, glow: 16, boil: 2.5 };
    const h = TW.half, y0 = G + 1, y1 = G + 175;
    for (const [a, b] of [[[-h, y0, h], [-h, y1, h]], [[h, y0, h], [h, y1, h]], [[h, y0, -h], [h, y1, -h]], [[-h, y1, h], [h, y1, h]], [[h, y1, h], [h, y1, -h]], [[0, y1, 0], [0, y1 + 30, 0]]] as [V3, V3][]) D.stroke([a, b], 57.55, 0.9, T.hit, chalk);
    for (let k = 0; k < 6; k++) D.stroke([[-h, y0 + k * 28, h], [h, y0 + k * 28, h], [h, y0 + k * 28, -h]], 57.8 + k * 0.1, 0.5, T.hit, { ...chalk, width: 3 });
    D.star([0, y1 + 34, 0], 26, 58.3, T.hit, gold);
    D.arrow((t) => { const p = W.kit(t).pl.p; return [p[0] - 3, p[1] + 3, p[2] - 2]; }, [12, y0 + 40, 12], 57.9, 0.5, T.hit, gold);
    D.impact(T.hit, 0.09, [0.5, 0.45]);
    D.halftoneRing([0, G + 2, 0], T.hit, 0.9, 520, { color: '#ffe2a8' });
    D.speedLines(60.88, 61.28, [0.48, 0.62], { n: 80 }); D.speedLines(62.82, 63.32, [0.5, 0.3], { n: 80 });
    for (let k = 0; k < 11; k++) { const t = 63.4 + k * T.beat; D.halftoneRing([0, G + 1 + (t - T.rise0) * 22, 0], t, 0.55, 260, { color: '#bfe8ff', glow: 14 }); }
    D.circle(W.globe.c, 0.9, 72.05, T.dive - 0.15, { ...gold, width: 5 }); D.sparkle([W.globe.c[0] + 0.5, W.globe.c[1] + 0.45, W.globe.c[2]], 22, 72.2, T.dive - 0.15, { color: '#fff' });
    D.impact(T.snap, 0.12, [0.5, 0.4], { paper: '#ffffff' }); D.speedLines(T.snap + 0.05, T.slow1, [0.5, 0.45], { n: 90, color: '#ffffff', alpha: 0.6 });
    for (const im of W.impacts.slice(0, 2)) D.halftoneRing(im.p, this.songTime(im.t), 0.45, 140, { color: '#fff3dc', alpha: 0.5 });
    const sc: V3 = [W.deckEnd[0], W.deckEnd[1] + 0.4, W.deckEnd[2] + 0.5];
    D.heart([sc[0] - 2.2, sc[1] + 1.4, sc[2]], 9, 86.4, 99, { color: '#ff7ab8', width: 5, glow: 16, fill: '#ff7ab8' });
    D.heart([sc[0] + 2.4, sc[1] + 1.9, sc[2]], 7, 86.65, 99, { color: '#ffd35a', width: 5, glow: 16 });
    for (let k = 0; k < 7; k++) D.sparkle([sc[0] + Math.cos(k * 0.9) * 2.6, sc[1] + 1 + Math.sin(k * 1.7) * 1.2, sc[2] + Math.sin(k * 0.9) * 1.4], 14, 86.3 + k * 0.12, 99, { color: k % 2 ? '#ffffff' : '#ffe9a0' });
    D.star([sc[0] + 3.2, sc[1] + 2.8, sc[2]], 10, 86.9, 99, gold);
    this.fx.burst([0, G + 2, 0], T.rise0, 80, PK.CLOUD, { speed: 16, life: 1.8, size: 3.5, col: [0.8, 0.7, 0.6], gain: 0.7, spread: 1 });
    this.fx.burst([0, G + 2, 0], T.rise0, 160, PK.SPARK, { speed: 24, life: 1.0, size: 0.16, col: [1, 0.8, 0.45], gain: 6 });
    for (let k = 0; k < 12; k++) this.fx.burst([0, G + 12 + k * 13, 0], T.rise0 + k * 0.58, 120, PK.SPARK, { speed: 22, life: 0.8, size: 0.16, col: [1, 0.85, 0.5], gain: 7, spread: 0.6, dir: [0, 1, 0] });
    const fb = this.fxB;
    fb.field(PK.SNOW, 2600, [110, 70, 110], [0.95, 0.97, 1], 1, 0.1);
    const fwCols: [number, number, number][] = [[1, 0.4, 0.6], [0.5, 0.8, 1], [1, 0.8, 0.4], [0.7, 1, 0.6], [1, 0.5, 0.9]];
    [74.0, 74.7, 75.4, 76.1, 76.85, 77.6, 78.3, 79.0, 79.7].forEach((t, i) => fb.firework([((i * 53) % 160) - 80, G + 4, ((i * 37) % 120) - 30], [((i * 53) % 160) - 80, G + 85 + (i % 3) * 18, ((i * 37) % 120) - 30], t, fwCols[i % 5]!, 180, 18));
    fb.burst([0, 205, 0], T.snap, 700, PK.SHARD, { speed: 16, life: 3.2, size: 0.32, col: [0.75, 0.88, 1.0], gain: 1.6, spread: 1 });
    for (const im of W.impacts) { fb.burst(im.p, im.t, 18, PK.CLOUD, { speed: 10, life: 2.0, size: 4, col: [0.62, 0.6, 0.64], gain: 0.6, spread: 1 }); fb.burst(im.p, im.t, 120, PK.BIT, { speed: 16, life: 1.6, size: 0.3, col: [0.8, 0.75, 0.7], gain: 1, spread: 0.8, dir: [0, 1, 0] }); fb.burst(im.p, im.t, 80, PK.SPARK, { speed: 20, life: 0.9, size: 0.18, col: [1, 0.7, 0.4], gain: 6 }); }
    fb.field(PK.DUST, 700, [90, 50, 90], [0.9, 0.85, 0.8], 1.6, 0.08);
    for (const m of fb.build()) { this.S.add(m); this.bOnly.push(m); }
    // ---- overlays: blueprint lines ahead of the build; sparkle heart at the end
    this.blue = new RevealLines(W.blueprint.flatMap((b) => boxEdges(b.min, b.max, b.t0, 0.45, b.out)), { color: [0.55, 0.85, 1.8], width: 0.09 });
    const hc: V3 = [HEART.c[0], G + 1 + HEART.h + 2.2, HEART.c[1] + 2.4], hp: V3[] = [];
    for (let i = 0; i <= 80; i++) { const a = (i / 80) * Math.PI * 2, x = 16 * Math.pow(Math.sin(a), 3), y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); hp.push([hc[0] + x * 0.21, hc[1] + y * 0.21, hc[2]]); }
    this.heartLine = new RevealLines(curveSegs(hp, 86.35, 0.9, 99), { color: [2.6, 1.8, 2.2], width: 0.045, sparkle: 0.8 });
    this.S.add(this.blue.mesh, this.heartLine.mesh); this.aOnly.push(this.blue.mesh);
    // ---- the globe nest (B city inside a 0.42-block snow globe on Mira's desk)
    this.nest = new GlobeNest({ center: W.globe.c, radius: W.globe.r, inner: W.globe.inner, innerR: W.globe.innerR, res: 0.6 });
    this.S.add(this.nest.glass);
    for (let t = 72.8; t < T.dive + 0.3; t += 1 / 240) { const c = W.cam(t); if (Math.hypot(c.p[0] - W.globe.c[0], c.p[1] - W.globe.c[1], c.p[2] - W.globe.c[2]) <= W.globe.r) { this.tCross = t; break; } }
  }
  override worldTime(t: number) { return worldTime(t); }
  protected override lookAt(t: number): Look {
    if (t < this.tCross) return LOOKS.goldenHour!;
    return t < 84.8 ? LOOKS.nightSnow! : lerpLook(LOOKS.nightSnow!, LOOKS.dawn!, smooth(84.8, 86.6, t));
  }
  private setVariant(v: 'A' | 'B') { this.variant = v; for (const o of this.aOnly) o.visible = v === 'A'; for (const o of this.bOnly) o.visible = v === 'B'; }
  protected override update(t: number, wt: number) {
    const W = this.W;
    this.setVariant(t < this.tCross ? 'A' : 'B');
    // shockwaves: the hit ripples the city; impacts ripple the plaza
    this.U.wave(0, [0, G, 0], T.hit + 0.05, 1.6, 34, 4, 0.006);
    this.U.wave(1, [HEART.c[0], G, HEART.c[1]], W.impacts[0]?.t ?? 1e6, 1.4, 30, 4, 0.01);
    this.U.wave(2, [HEART.c[0], G, HEART.c[1]], (W.impacts[Math.floor(W.impacts.length / 2)]?.t ?? 1e6), 1.1, 30, 4, 0.01);
    this.U.uWorldSat.value = 1 - 0.88 * smooth(T.snap, T.snap + 0.12, t) * (1 - smooth(T.slow1 - 0.05, T.slow1 + 0.25, t));
    this.sky.u.uSat.value = this.U.uWorldSat.value; this.fx.u.uSat.value = this.U.uWorldSat.value; this.fxB.u.uSat.value = this.U.uWorldSat.value;
    this.fxB.u.uTime.value = t; this.fxB.u.uWT.value = wt;
    // groups that ride
    const g6 = W.l6Group(t); this.l6Group.position.set(...g6); this.l6Group.updateMatrixWorld(true);
    // characters + crowds
    const pose = (c: VoxelCharacter, s: ReturnType<World['kit']>) => { c.visible = s.visible; const [x, y, z] = s.pl.p; const lf = t < this.tCross && x > 5 && x < 22 && Math.abs(z) < 12 && y > 160 ? W.towerLight : W.cityLight; c.set(s.pl, s.pose, Math.max(0.35, lf.skyAt(Math.floor(x), Math.floor(y + 1), Math.floor(z)) / 15), Math.max(0.15, lf.blkAt(Math.floor(x), Math.floor(y + 1), Math.floor(z)) / 15)); c.u.uRim.value = t > T.snap && t < T.slow1 + 0.2 ? 0.25 : 0; };
    pose(this.kit, W.kit(t)); pose(this.mira, W.mira(t));
    const blink = (ph: number) => ((t + ph) % 2.9) < 0.11;
    const kf = (t > 58.12 && t < T.hit) ? 'surprise' : (t > 70.6 && t < 71.3) || (t > 81.4 && t < T.snap) || t > T.groove ? 'smile' : blink(0) ? 'blink' : 'open';
    const mf = (t > 70.3 && t < 70.7) ? 'surprise' : (t > 70.7 && t < 71.3) || (t > 74.6 && t < 76.2) || (t > 81.4 && t < T.snap) || t > T.groove ? 'smile' : blink(1.3) ? 'blink' : 'open';
    this.kit.setFace(kf); this.mira.setFace(mf);
    if (this.variant === 'A') this.crowdA.update(t, wt); this.crowdB.update(t, wt);
    this.birds.update(t, wt); this.butterflies.update(t, wt); this.lanternsB.update(t);
    this.blue.update(t, wt); this.heartLine.update(t, wt);
    for (const f of this.flocks) f.update(t, wt);
    { const k = smooth(86.2, 86.65, t), pop = k <= 0 ? 0 : 0.6 * (1 + Math.sin(Math.min(1, (t - 86.2) / 0.45) * Math.PI * 2.5) * 0.18 * (1 - k)); this.heart3d.visible = t > 86.2; this.heart3d.scale.setScalar(Math.max(0.001, pop)); this.heart3d.rotation.set(0.15 * Math.sin(t * 1.3), t * 1.1, 0); this.heart3d.position.set(W.deckEnd[0], W.deckEnd[1] + 1.9 + Math.sin(t * 2.2) * 0.15, W.deckEnd[2] - 0.4); }
  }
  protected override preRender(t: number, wt: number) {
    const W = this.W, near = t > 70.6 && t < this.tCross;
    this.nest.glass.visible = t < this.tCross && t > 69.5;
    if (!near) return;
    const r = this.ctx.renderer;
    this.nest.gu.uTime.value = t;
    // grow the clip radius as the camera reaches the glass so the horizon opens up across the crossing
    const dep = this.nest.depth(this.cam.position), clipR = W.globe.innerR * (1 + 6 * (1 - smooth(0, 0.35, dep)));
    this.nest.render(r, this.S, this.cam, this.U, (cam) => {
      this.setVariant('B'); this.applyLook(LOOKS.nightSnow!);
      const fd = this.fog.density; this.fog.density = 0.0009;
      this.sky.update(t, cam); this.fx.u.uWrapC.value.copy(cam.position); this.fxB.u.uWrapC.value.copy(cam.position);
      const ld = new THREE.Vector3(...LOOKS.nightSnow!.lightDir).normalize(); this.fitShadow(W.globe.inner, 260, ld);
      this.nest.glass.visible = false;
      const kv = this.kit.root.visible, mv = this.mira.root.visible; this.kit.visible = false; this.mira.visible = false;
      this.crowdB.update(t, wt);
      return () => {
        this.fog.density = fd; this.setVariant('A'); this.applyLook(this.look); this.kit.visible = kv; this.mira.visible = mv; this.nest.glass.visible = true;
        this.sky.update(t, this.cam); this.fx.u.uWrapC.value.copy(this.cam.position); this.fxB.u.uWrapC.value.copy(this.cam.position);
        const s = this.lastShot!; this.fitShadow(s.shadowAt ?? s.l, s.shadowExt ?? 80, new THREE.Vector3(...this.look.lightDir).normalize());
      };
    }, clipR);
    this.nest.gu.uFade.value = 1 - smooth(-0.02, 0.0, -dep);
  }
  protected shot(t: number): Shot {
    const c = this.W.cam(t) as any;
    const post: any = {};
    // impact shake + flash (world impacts happen in world time; shake in song time)
    let shake = 0; for (const im of this.W.impacts) { const tt = this.songTimeOf(im.t); if (t > tt) shake += Math.exp(-(t - tt) * 5) * 7; }
    if (Math.abs(t - T.hit) < 0.6 && t >= T.hit) shake += Math.exp(-(t - T.hit) * 6) * 9;
    if (shake > 0.05) post.shake = [Math.sin(t * 71) * shake, Math.cos(t * 63) * shake];
    if (t >= T.hit && t < T.hit + 0.25) post.flash = (1 - (t - T.hit) / 0.25) * 0.35;
    if (t >= T.snap && t < T.snap + 0.2) post.flash = (1 - (t - T.snap) / 0.2) * 0.5;
    if (t > T.end - 0.25) post.fade = smooth(T.end - 0.25, T.end, t);
    if (t >= T.hit && t < 61.0) { post.bloom = 0.38; post.halation = 0.1; }
    return { p: c.p, l: c.l, fov: c.fov, roll: c.roll, aperture: c.aperture, focus: c.focus, shadowExt: c.shadowExt, near: c.near, post };
  }
  private songTime(wt: number) { return this.songTimeOf(wt); }
  /** Inverse of the world-time remap (impacts are authored in world time). */
  private songTimeOf(wt: number) { let lo = wt, hi = wt + 2; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (worldTime(m) < wt) lo = m; else hi = m; } return hi; }
}
