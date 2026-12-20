// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// mcgh10 stage — segment A (STORYBOARD shots 1-3): her bedroom at night, the needle drop, up to the corkboard, into the polaroid
// (a live parallax window onto the coast, cut-free crossing at CROSS), out over the sunset coast toward the convertible while a
// biplane unrolls the "two lovers" banner. Two worlds in one scene (room at O_ROOM, coast at O_COAST); the room is drawn in the
// main pass until the crossing, the coast is drawn into the polaroid's render target from the mapped camera, then becomes the
// main world. Song time s = t + S0.
import * as THREE from 'three';
import { VoxelStage, type Shot } from '../../engine/voxel/render/stage';
import { LOOKS, lerpLook, type Look } from '../../engine/voxel/render/looks';
import { VoxelCharacter } from '../../engine/voxel/render/character';
import { Flock } from '../../engine/voxel/render/life';
import { LightField } from '../../engine/voxel/core/light';
import { Grid } from '../../engine/voxel/core/grid';
import { B } from '../../engine/voxel/core/blocks';
import { hash3, smooth, type V3 } from '../../engine/voxel/core/math';
import { POSES } from '../../engine/voxel/core/rig';
import { loadFont, voxelText } from '../icefairy/lib/vfont';
import { textEnv } from '../icefairy/lib/text3d';
import { kaiSkin, junoSkin, applySkin } from '../mcgoldenhour/lib/skins';
import { buildCar, CAR_K } from '../mcgoldenhour/sets/props';
import { buildCoast, ROAD_Y, zr } from '../mcgoldenhour/sets/coast';
import { LOOK_A } from '../mcgoldenhour/acts/coast';
import { S0, W, BEATS, NEEDLE, CROSS, CROSS2, O_COAST, O_CAS, toCoast, QYAW, mapRoom, mapDeck, carPose, heartPt, fallLocal, toCas, FALL0, FALL1, HEART, LAND, LAND_L, SWAP1, SWAP2, RISE, GIANT, GIANT_O } from './timeline';
import { buildBedroom, RECORD, LAMP_AT, FINE, FINE_O, ROOM, WINDOW } from './sets/bedroom';
import { RecordPlayer } from './fx/recordplayer';
import { Corkboard } from './fx/corkboard';
import { FairyLights } from './fx/fairylights';
import { BannerPlane, biplaneGrid } from './fx/biplane';
import { camera, type Cam } from './cams';
import { buildStreet, PENNANTS } from './sets/street';
import { Pennants } from './fx/pennants';
import { Stereo } from './fx/stereo';
import { LiveWindow } from './fx/window';
import { TapeRibbon } from './fx/tape';
import { buildCassette, REELS } from './sets/cassette';
import { buildMeadow } from './sets/meadow';
import { PK } from '../../engine/voxel/render/particles';
import { PATH, randAxis, type Flight } from '../../engine/voxel/core/choreo';
import { kai, juno } from './chars';

const look = (base: Look, o: Partial<Look> & { postO?: any }): Look => { const { postO, ...rest } = o; return { ...base, ...rest, post: { ...base.post, ...(postO ?? {}) } }; };
/** the room at night: moonlight through the window, warm practicals (lamp + fairy lights), deep plum shadows */
const ROOM_LOOK = look(LOOKS.nightSnow!, {
  zenith: [0.01, 0.014, 0.06], mid: [0.03, 0.04, 0.13], horizon: [0.1, 0.09, 0.22], glow: [0.08, 0.06, 0.14], ground: [0.02, 0.02, 0.04],
  moonDir: [0.25, 0.32, -0.92], moonDisc: [6.5, 6.6, 7.0], moonSize: 0.05, moon: 1, stars: 1.3,
  light: [0.32, 0.42, 0.85], lightDir: [0.22, 0.5, -0.84], hemiSky: [0.35, 0.3, 0.5], hemiGround: [0.16, 0.1, 0.12], hemi: 0.32,
  fog: [0.02, 0.02, 0.04], fogDensity: 0.0, emisGain: 2.4, minLight: 0.06, clouds: 0, rays: 0, blockLight: [1.0, 0.62, 0.32],
  postO: { bloom: 0.8, bloomThreshold: 0.92, halation: 0.3, vignette: 0.5, grade: { lift: [0.004, -0.004, 0.012], gamma: [0.98, 0.98, 1.0], gain: [1.06, 1.0, 0.98], saturation: 1.25 } },
});
const COAST_LOOK = LOOK_A;
/** the pink/orange sky the giant cassette floats in */
const SKY_LOOK = look(LOOKS.goldenHour!, { sunDir: [0.3, 0.12, -0.95], lightDir: [0.35, 0.5, -0.8], light: [4.0, 2.6, 1.8], sunDisc: [12, 6, 3], sunSize: 0.05, halo: [1.2, 0.5, 0.3],
  zenith: [0.5, 0.3, 0.62], mid: [1.15, 0.55, 0.62], horizon: [1.8, 0.78, 0.45], glow: [1.7, 0.75, 0.35], ground: [1.3, 0.62, 0.55], hemi: 1.3, hemiSky: [0.95, 0.66, 0.8], hemiGround: [0.8, 0.5, 0.5],
  fog: [1.1, 0.62, 0.6], fogDensity: 0.0012, clouds: 0.2, cloudCover: 0.35, rays: 0.25, minLight: 0.2,
  postO: { bloom: 0.75, bloomThreshold: 1.0, halation: 0.22, vignette: 0.4, grade: { lift: [0.0, -0.01, 0.01], gamma: [0.98, 0.98, 1.0], gain: [1.06, 0.98, 0.96], saturation: 1.4 } } });

export default class Flow extends VoxelStage {
  private roomG = new THREE.Group(); private coastG = new THREE.Group();
  private player!: RecordPlayer; private cork!: Corkboard; private lights!: FairyLights;
  private kai!: VoxelCharacter; private juno!: VoxelCharacter; private carG = new THREE.Group();
  private banner!: BannerPlane; private gulls!: Flock; private snapped = false; private mapCam = new THREE.PerspectiveCamera(50, 16 / 9, 0.05, 9000);
  private lamp = new THREE.PointLight(0xffa860, 6, 9, 1.4); private giantG = new THREE.Group(); private giantPlayer!: RecordPlayer; private giantLights!: FairyLights; private casParts: THREE.Object3D[] = []; private meadowG!: THREE.Group; private giantCork!: Corkboard; private pennants!: Pennants; private stereo!: Stereo; private casG = new THREE.Group(); private deckWin = new LiveWindow(); private deckCam = new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 9000); private tapes: TapeRibbon[] = []; private hearts: THREE.Sprite[] = []; private fallWords: { tx: any; t0: number; t1: number; off: V3 }[] = [];

  protected async build() {
    this.look = ROOM_LOOK; await textEnv(this.ctx.renderer);
    const [round, georgia, script] = await Promise.all(['mcpack/fonts/ARLRDBD.TTF', 'mcpack/fonts/georgiab.ttf', 'mcpack/fonts/SCRIPTBL.TTF'].map(loadFont));
    this.S.add(this.roomG, this.coastG);
    // ---------------------------------------------------------------- the room
    const R = buildBedroom();
    this.addGrid(R.room, { constLight: [15, 0], parent: this.roomG });
    this.addGrid(R.outside, { constLight: [15, 0], parent: this.roomG, emisWindow: (_x, _y, _z, id) => (id === B.window_warm ? [-1e9, 1e9] : null) });
    const fineG = new THREE.Group(); fineG.position.set(...FINE_O); fineG.scale.setScalar(FINE); this.roomG.add(fineG); this.addGrid(R.fine, { constLight: [15, 0], parent: fineG });
    this.player = new RecordPlayer(RECORD); this.roomG.add(this.player.group);
    this.cork = new Corkboard(); this.roomG.add(this.cork.group);
    this.cork.write({ text: 'It', t0: W.it - 0.02, t1: W.it + 0.16, x: 58, y: 538, size: 70 });
    this.cork.write({ text: 'was', t0: W.was - 0.07, t1: W.was + 0.03, x: 170, y: 538, size: 70 });
    this.cork.write({ text: '♡', t0: W.was - 0.02, t1: W.was + 0.03, x: 410, y: 526, size: 56 });
    this.lights = new FairyLights(R.bulbs, BEATS); this.roomG.add(this.lights.group);
    // the giant copy of the room (x GIANT) that the toy box turns out to be standing in (scale reveal at the end)
    this.giantG.position.set(...GIANT_O); this.giantG.scale.setScalar(GIANT); this.S.add(this.giantG);
    this.addGrid(R.room, { constLight: [15, 0], parent: this.giantG }); this.addGrid(R.outside, { constLight: [15, 0], parent: this.giantG, emisWindow: (_x, _y, _z, id) => (id === B.window_warm ? [-1e9, 1e9] : null) });
    { const fg = new THREE.Group(); fg.position.set(...FINE_O); fg.scale.setScalar(FINE); this.giantG.add(fg); this.addGrid(R.fine, { constLight: [15, 0], parent: fg }); }
    this.giantPlayer = new RecordPlayer(RECORD); this.giantG.add(this.giantPlayer.group); this.giantCork = new Corkboard(); this.giantG.add(this.giantCork.group);
    this.giantLights = new FairyLights(R.bulbs, BEATS); this.giantG.add(this.giantLights.group); this.giantG.traverse((o) => { const L = o as THREE.PointLight; if (L.isPointLight) { L.distance *= GIANT; } });
    { const gl = new THREE.PointLight(0xffa860, 6 * Math.pow(GIANT, 1.4) * 0.35, 9 * GIANT, 1.4); gl.position.set(LAMP_AT[0], LAMP_AT[1] - 0.2, LAMP_AT[2]); this.giantG.add(gl); }
    this.lamp.position.set(...LAMP_AT); this.lamp.position.y -= 0.2; this.roomG.add(this.lamp);
    const moon = new THREE.SpotLight(0x9ab4ff, 9, 22, 0.5, 0.7, 1.2); moon.position.set((WINDOW.x0 + WINDOW.x1) / 2, (WINDOW.y0 + WINDOW.y1) / 2 + 1, ROOM.z0 - 4); moon.target.position.set(0, 1, 2); this.roomG.add(moon, moon.target);
    // the orange sleeve leaning on the wall behind the player + two posters
    const tex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.03), new THREE.MeshStandardMaterial({ map: tex(256, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#ffb04a'); g.addColorStop(1, '#ee6a2a'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(255,245,225,0.92)'; c.font = 'italic bold 30px Georgia'; c.fillText('golden hour', 22, 226); }), roughness: 0.6 }));
    sleeve.position.set(RECORD[0] + 0.9, RECORD[1] + 0.27, -5.75); sleeve.rotation.x = -0.12; this.roomG.add(sleeve);
    const poster = (x: number, y: number, z: number, ry: number, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(256, Math.round(256 * h / w), draw), roughness: 0.8 })); m.position.set(x, y, z); m.rotation.y = ry; this.roomG.add(m); };
    poster(ROOM.x0 - 0.48, 5.0, -2.2, Math.PI / 2, 2.0, 2.6, (c) => { const g = c.createLinearGradient(0, 0, 0, 333); g.addColorStop(0, '#2a1f5a'); g.addColorStop(0.55, '#f0748a'); g.addColorStop(1, '#ffb45a'); c.fillStyle = g; c.fillRect(0, 0, 256, 333); c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(128, 200, 44, 0, Math.PI * 2); c.fill(); c.fillStyle = '#1a1030'; for (let i = 0; i < 9; i++) c.fillRect(i * 30, 250 - (i % 3) * 18, 26, 90); });
    poster(ROOM.x0 - 0.48, 4.8, 2.4, Math.PI / 2, 1.6, 2.1, (c) => { c.fillStyle = '#f6efe2'; c.fillRect(0, 0, 256, 336); c.strokeStyle = '#d23a44'; c.lineWidth = 10; c.beginPath(); c.moveTo(128, 280); c.bezierCurveTo(20, 190, 40, 70, 128, 120); c.bezierCurveTo(216, 70, 236, 190, 128, 280); c.stroke(); });
    // ---------------------------------------------------------------- words of the fall: "Fallin'" pink glossy script tumbling with them, "for each other" gold + two pixel hearts that merge
    { const [scriptW] = await Promise.all(['mcpack/fonts/SCRIPTBL.TTF'].map(loadFont)); const { word } = await import('../mcgoldenhour/lib/act');
      const fw = word("Fallin'", scriptW!, 3.3, 'pink', { emissive: 0.5, depth: 0.55 }); this.S.add(fw.group); this.fallWords.push({ tx: fw, t0: W.fallin - 0.03, t1: FALL1 + 0.2, off: [-1.2, 2.9, 0] });
      const fe = word('for each other', scriptW!, 1.75, 'gold', { emissive: 0.45, depth: 0.3 }); this.S.add(fe.group); this.fallWords.push({ tx: fe, t0: W.for1 - 0.03, t1: FALL1 + 0.2, off: [0.9, -2.3, 0] });
      const hc = document.createElement('canvas'); hc.width = hc.height = 16; { const c = hc.getContext('2d')!, H = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; c.fillStyle = '#ff4d7d'; H.forEach((r, y) => [...r].forEach((b2, x) => { if (b2 === '1') c.fillRect(x + 4, y + 5, 1, 1); })); c.fillStyle = '#ffd0dc'; c.fillRect(5, 6, 1, 1); }
      const ht = new THREE.CanvasTexture(hc); ht.magFilter = ht.minFilter = THREE.NearestFilter; for (let k = 0; k < 3; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ht, transparent: true, color: new THREE.Color(1.6, 1.4, 1.4) })); this.S.add(sp); this.hearts.push(sp); } }
    // ---------------------------------------------------------------- the coast (the world inside the polaroid)
    this.coastG.position.set(...O_COAST);
    const C = buildCoast({ sign: georgia! });
    const lf = LightField.fromGrids([C.land, C.town, C.lamp], { coveredSky: 11 });
    this.addGrid(C.land, { light: { field: lf }, parent: this.coastG, floorY: -3 });
    this.addGrid(C.town, { light: { field: lf }, parent: this.coastG, emisWindow: (x, y, z) => (C.windows.has(`${x},${y},${z}`) ? [-1e9, 1e9] : null) });
    this.addGrid(C.lamp, { light: { field: lf }, parent: this.coastG });
    this.addGrid(C.water, { constLight: [15, 0], parent: this.coastG, centres: true });
    // "just" painted on the road as the camera swoops over it (paint sweeps on along the word)
    { const vt = voxelText(round!, 'just', 9, { letterSpacing: 0.08, bold: 0.3 }), paint = new Grid('road_paint'), cx = 58, at = new Map<string, number>();
      for (const [x, y] of vt.cells) { const X = cx - Math.round(vt.width / 2) + x, Z = Math.round(zr(X)) - 3 + y; paint.set(X, ROAD_Y + 1, Z, B.white_carpet!); at.set(`${X},${Z}`, W.just - 0.06 + (x / vt.width) * 0.2); }
      this.addGrid(paint, { constLight: [15, 0], parent: this.coastG, span: (x, _y, z) => [at.get(`${x},${z}`) ?? 1e9, 1e9] }); }
    // the festa street: arch with bougainvillea + lamp posts, pennant strings across the road
    this.addGrid(buildStreet(), { constLight: [15, 0], parent: this.coastG });
    this.pennants = new Pennants(PENNANTS); this.coastG.add(this.pennants.group);
    // sailboats on the sea
    { const boats = new Grid('boats'); for (let k = 0; k < 7; k++) { const bx = -60 + k * 34 + Math.round(hash3(k, 1, 1) * 10), bz = -20 - Math.round(hash3(k, 2, 1) * 60); for (let x = -3; x <= 3; x++) boats.set(bx + x, 1, bz, B.white_wool!); for (let x = -2; x <= 2; x++) boats.set(bx + x, 1, bz + 1, B.spruce_planks!); for (let y = 2; y <= 6; y++) { boats.set(bx, y, bz, B.oak_fence ?? B.spruce_planks!); for (let x = 1; x <= 6 - y + 1; x++) boats.set(bx + x, y, bz, B.white_wool!); } }
      this.addGrid(boats, { constLight: [15, 0], parent: this.coastG }); }
    // the car + couple
    const cm = new THREE.Group(); cm.scale.setScalar(CAR_K); this.carG.add(cm); const car = buildCar(), open = new Grid('car_open'); car.each((x, y, z, id) => { if ((id === B.gh_tire && z === 4 && y >= 5) || id === B.gh_mirror || id === B.fx_neon_orange || (id === B.gh_chrome && z === 3 && y >= 6)) return; open.set(x, y, z, id); }); this.addGrid(open, { constLight: [15, 0], parent: cm }); this.S.add(this.carG);
    this.stereo = new Stereo([0, 1.27, 0.5], { bubble: W.listening, blonde: W.blonde, insert: 21.12 }); this.carG.add(this.stereo.group); this.stereo.windowPlane.material = this.deckWin.material;
    // ---------------------------------------------------------------- the giant cassette floating in the pink sky
    this.S.add(this.casG); this.casG.position.set(...O_CAS);
    { const CS = buildCassette({ script: script! }); this.addGrid(CS.shell, { constLight: [15, 0], parent: this.casG }); this.addGrid(CS.rollers, { constLight: [15, 0], parent: this.casG });
      // the two tape strands that pour out of the head opening and trace a heart (cassette-local points)
      for (const side of [1, -1] as const) { const pts: V3[] = [[0, -46, -9], [0, -48, -16]]; for (let k = 0; k <= 64; k++) pts.push(heartPt((k / 64) * Math.PI, side)); const tr = new TapeRibbon(pts, 5.5, { twist: 0.5 }); this.casG.add(tr.mesh); this.tapes.push(tr); }
      // clouds around and below the cassette (shell puffs, pink / peach / white)
      { const cg = new Grid('cas_clouds'), puff = (cx: number, cy: number, cz: number, r: number, id: number) => { for (let dx = -r; dx <= r; dx++) for (let dy = -Math.ceil(r * 0.6); dy <= Math.ceil(r * 0.6); dy++) for (let dz = -r; dz <= r; dz++) { const d = Math.hypot(dx, dy * 1.6, dz) + hash3(cx + dx, cy + dy, cz + dz) * 2.2; if (d < r && d > r - 2) cg.set(Math.round(cx + dx), Math.round(cy + dy), Math.round(cz + dz), id); } };
        for (let k = 0; k < 70; k++) { const a = k * 2.399, rr = 90 + (k % 7) * 40, y = -200 + (k % 9) * 34; puff(Math.cos(a) * rr, y, Math.sin(a) * rr + 60, 10 + (k % 4) * 4, [B.gh_cloud_pink!, B.gh_cloud_white!, B.gh_cloud_peach!][k % 3]!); }
        for (let k = 0; k < 30; k++) { const a = k * 2.1; puff(Math.cos(a) * (40 + k * 6), -230 - (k % 5) * 6, Math.sin(a) * (40 + k * 6), 16 + (k % 3) * 5, [B.gh_cloud_peach!, B.gh_cloud_pink!, B.gh_cloud_white!][k % 3]!); }
        this.addGrid(cg, { constLight: [15, 0], parent: this.casG, castShadow: false }); }
      // the meadow far below the heart (+ its two swap variants), the block letters rising out of the grass, the landing burst
      { const [rnd] = await Promise.all(['mcpack/fonts/ARLRDBD.TTF'].map(loadFont)), M = buildMeadow({ round: rnd! }), mg = new THREE.Group(); mg.position.set(O_CAS[0] + LAND_L[0], O_CAS[1] + LAND_L[1], O_CAS[2] + LAND_L[2]); this.S.add(mg); this.meadowG = mg;
        this.addGrid(M.meadow, { constLight: [15, 0], parent: mg, span: () => [-1e9, SWAP1] });
        this.addGrid(M.pit, { constLight: [15, 0], parent: mg, span: () => [SWAP1, SWAP2] });
        this.addGrid(M.toys, { constLight: [15, 0], parent: mg, span: () => [SWAP2, 1e9] });
        this.addGrid(M.box, { constLight: [15, 0], parent: mg, span: (x, y, z) => { const t = M.stamp.get(`${x},${y}`); return z === M.BX + 1 && t !== undefined ? [t, 1e9] : [SWAP2, 1e9]; } });
        const lf: Flight[] = M.letters.map((c) => { const p1: V3 = [O_CAS[0] + LAND_L[0] + c.p[0] + 0.5, O_CAS[1] + LAND_L[1] + c.p[1] + 0.5, O_CAS[2] + LAND_L[2] + c.p[2] + 0.5]; return { id: c.id, p0: c.set ? [p1[0], p1[1] + 14, p1[2]] : [p1[0], p1[1] - 3, p1[2]], p1, t0: c.t - 0.02, t1: c.t + 0.22, t2: c.set ? 1e9 : SWAP1 + 0.02, path: c.set ? PATH.Drop : PATH.Pop, spin: 1, ax: randAxis(c.p[0] * 7 + c.p[2]), sky: 15 }; });
        this.addFlights(lf);
        const L0 = toCas(LAND_L); this.fx.burst([L0[0], L0[1] + 1.5, L0[2] + 1], LAND, 260, PK.SHARD, { speed: 9, dir: [0, 1, 0], spread: 1, life: 1.6, size: 0.1, col: [1, 0.72, 0.84], gain: 1.4 });
        this.fx.burst([L0[0], L0[1] + 1.2, L0[2] + 1], LAND, 160, PK.SHARD, { speed: 7, dir: [0, 1, 0], spread: 1, life: 1.5, size: 0.09, col: [1, 0.75, 0.4], gain: 1.4 });
        this.fx.burst([L0[0], L0[1] + 0.8, L0[2] + 1], SWAP1, 200, PK.SPARK, { speed: 8, dir: [0, 1, 0], spread: 1, life: 0.7, size: 0.07, col: [1, 0.9, 0.6], gain: 5 });
        this.fx.burst([L0[0], L0[1] + 0.8, L0[2] + 1], SWAP2, 200, PK.SPARK, { speed: 8, dir: [0, 1, 0], spread: 1, life: 0.7, size: 0.07, col: [0.7, 0.85, 1], gain: 5 }); }
      CS.reels.forEach((g, i) => { const R = REELS[i]!, pv = this.addPiece((wt) => { const a = -(wt - CROSS2) * (i ? 1.6 : 1.0); return { p: [O_CAS[0] + R.c[0], O_CAS[1] + R.c[1], O_CAS[2] + R.c[2]], q: [0, 0, Math.sin(a / 2), Math.cos(a / 2)], s: 1 }; }); this.addGrid(g, { constLight: [15, 0], parent: pv.group }); }); }
    this.kai = new VoxelCharacter({ skin: 0xd29a74, hair: 0x1e1612, top: 0x2f6a72, bottom: 0x283050, shoes: 0xf4f4f0 }, 5);
    this.juno = new VoxelCharacter({ skin: 0xf4d0b4, hair: 0xe8b860, top: 0xf8cfb4, bottom: 0xf8cfb4, shoes: 0xf0e4d0, longHair: true, skirt: true }, 6);
    applySkin(this.kai, (f) => kaiSkin(f)); applySkin(this.juno, (f) => junoSkin(f)); this.S.add(this.kai.root, this.juno.root);
    // the banner biplane over the town + gulls along the cliff
    { const c0 = camera(18.62), f = new THREE.Vector3(c0.l[0] - c0.p[0], 0, c0.l[2] - c0.p[2]).normalize(), rgt = new THREE.Vector3(-f.z, 0, f.x), Tx = c0.l[0] + 14, T = new THREE.Vector3(Tx, ROAD_Y + 7.2, zr(Tx - O_COAST[0]) - 7), yaw = Math.atan2(-rgt.x, -rgt.z);
      this.banner = new BannerPlane((s) => { const q = T.clone().addScaledVector(rgt, -(s - 18.62) * 17); return { p: [q.x, q.y + Math.sin(s * 0.8) * 0.8, q.z], yaw }; }, W.two, W.lovers); }
    this.addGrid(biplaneGrid(), { constLight: [15, 0], parent: this.banner.body }); this.S.add(this.banner.group);
    this.gulls = new Flock({ kind: 'bird', n: 46, centre: toCoast([70, ROAD_Y + 12, 10]), radius: [12, 70], height: [0, 26], speed: 0.6, size: 1.1, colors: [0xffffff, 0xf4f0e8, 0xe8e4dc] }); this.S.add(this.gulls.mesh);
  }

  override worldTime(t: number) { return t + S0; }
  protected override lookAt(t: number): Look { const s = t + S0; return s < CROSS ? ROOM_LOOK : s < CROSS2 ? COAST_LOOK : s < RISE + 0.1 ? SKY_LOOK : lerpLook(SKY_LOOK, ROOM_LOOK, smooth(RISE + 0.1, RISE + 0.7, s)); }

  /** render the coast into the polaroid from the room camera mapped through the window; also snapshot the memory photos once */
  protected override preRender(t: number) {
    const s = t + S0, r = this.ctx.renderer;
    if (s >= CROSS && s < CROSS2) { if (s < 20.95) return;
      // the deck window: render the giant cassette from the car camera mapped through the window
      const vis = [this.coastG.visible, this.carG.visible, this.kai.visible, this.juno.visible, this.banner.group.visible, this.gulls.mesh.visible];
      this.coastG.visible = this.carG.visible = this.kai.visible = this.juno.visible = this.banner.group.visible = this.gulls.mesh.visible = false; this.casG.visible = true; this.meadowG.visible = true; this.giantG.visible = false; this.applyLook(SKY_LOOK);
      const m = this.deckCam, c = carPose(s); m.position.set(...mapDeck(s, [this.cam.position.x, this.cam.position.y, this.cam.position.z])); m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -c.yaw).multiply(this.cam.quaternion); m.fov = this.cam.fov; m.aspect = this.cam.aspect; m.near = 0.5; m.far = 9000; m.updateProjectionMatrix(); m.updateMatrixWorld();
      this.sky.update(t, m); this.fitShadow([O_CAS[0], O_CAS[1], O_CAS[2]], 120, new THREE.Vector3(...SKY_LOOK.lightDir).normalize());
      r.setRenderTarget(this.deckWin.rt); r.setClearColor(0x000000, 1); r.clear(true, true, true); r.render(this.S, m); r.setRenderTarget(null); r.resetState();
      [this.coastG.visible, this.carG.visible, this.kai.visible, this.juno.visible, this.banner.group.visible, this.gulls.mesh.visible] = vis; this.casG.visible = false; this.meadowG.visible = false; this.applyLook(COAST_LOOK); this.sky.update(t, this.cam);
      const L = this.lastShot; if (L) this.fitShadow(L.shadowAt ?? L.l, L.shadowExt ?? 90, new THREE.Vector3(...COAST_LOOK.lightDir).normalize());
      return; }
    if (s >= CROSS) return;
    const swap = (inner: boolean) => { this.casG.visible = false; this.meadowG.visible = false; this.giantG.visible = false; this.roomG.visible = !inner; this.coastG.visible = inner; this.carG.visible = inner; this.kai.visible = inner; this.juno.visible = inner; this.banner.group.visible = inner; this.gulls.mesh.visible = inner; this.applyLook(inner ? COAST_LOOK : ROOM_LOOK); };
    const renderInto = (rt: THREE.WebGLRenderTarget, cam: THREE.PerspectiveCamera) => { this.sky.update(t, cam); this.fitShadow([cam.position.x, cam.position.y - 10, cam.position.z], 90, new THREE.Vector3(...COAST_LOOK.lightDir).normalize()); r.setRenderTarget(rt); r.setClearColor(0x000000, 1); r.clear(true, true, true); r.render(this.S, cam); r.setRenderTarget(null); r.resetState(); };
    swap(true);
    if (!this.snapped) { this.snapped = true; const views: [V3, V3][] = [[[40, 70, -60], [60, 34, 40]], [[-100, 40, -40], [-128, 50, -24]], [[120, 45, 0], [80, 38, 60]], [[0, 38, 10], [-40, 36, 40]], [[150, 90, -40], [60, 30, 30]], [[-60, 30, -5], [-30, 36, 30]], [[90, 50, -20], [120, 40, 60]], [[20, 60, -90], [20, 30, 40]]];
      this.cork.photos.forEach((ph, i) => { const [p, l] = views[i % views.length]!, rt = new THREE.WebGLRenderTarget(320, 300, { colorSpace: THREE.SRGBColorSpace } as any), cam = new THREE.PerspectiveCamera(48, ph.size[0] / ph.size[1], 0.1, 4000); cam.position.set(...toCoast(p)); cam.lookAt(...toCoast(l)); cam.updateMatrixWorld(); renderInto(rt, cam); (ph.mesh.material as THREE.MeshBasicMaterial).map = rt.texture; (ph.mesh.material as THREE.MeshBasicMaterial).color.setRGB(1.05, 1.0, 0.95); (ph.mesh.material as THREE.MeshBasicMaterial).needsUpdate = true; const gp = this.giantCork.photos[i]; if (gp) { (gp.mesh.material as THREE.MeshBasicMaterial).map = rt.texture; (gp.mesh.material as THREE.MeshBasicMaterial).color.setRGB(1.05, 1.0, 0.95); (gp.mesh.material as THREE.MeshBasicMaterial).needsUpdate = true; } }); }
    if (s > 16.9) { const m = this.mapCam; m.position.set(...mapRoom([this.cam.position.x, this.cam.position.y, this.cam.position.z])); m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), QYAW).multiply(this.cam.quaternion); m.fov = this.cam.fov; m.aspect = this.cam.aspect; m.near = 0.3; m.far = 9000; m.updateProjectionMatrix(); m.updateMatrixWorld(); renderInto(this.cork.rt, m); }
    swap(false); this.sky.update(t, this.cam);
    const L = this.lastShot; if (L) this.fitShadow(L.shadowAt ?? L.l, L.shadowExt ?? 14, new THREE.Vector3(...ROOM_LOOK.lightDir).normalize());
  }

  protected override update(t: number) {
    const s = t + S0, inRoom = s < CROSS, inCas = s >= CROSS2;
    this.roomG.visible = inRoom; this.coastG.visible = !inRoom && !inCas; this.casG.visible = inCas && s < RISE + 0.45; this.meadowG.visible = inCas; this.giantG.visible = inCas && s > RISE - 0.05;
    this.giantPlayer.update(s, NEEDLE); this.giantLights.update(s);
    this.player.update(s, NEEDLE); this.cork.update(s); this.lights.update(s); this.cork.glow(smooth(17.5, CROSS, s) * 0.22);
    this.lamp.intensity = 5 + Math.sin(s * 9) * 0.15;
    const c = carPose(s); this.carG.position.set(...c.p); this.carG.rotation.set(0, c.yaw, 0);
    const K = kai(s), J = juno(s); this.kai.set({ p: K.p, yaw: K.yaw }, K.pose, 1, 0); this.juno.set({ p: J.p, yaw: J.yaw }, J.pose, 1, 0); this.kai.setFace(K.face); this.juno.setFace(J.face);
    // the fall out of the cassette: holding hands, slow turn, falling poses; the tape strands unspool to the heart tip with them
    const fu = Math.max(0, Math.min(1, (s - FALL0) / (FALL1 - FALL0))); for (const tr of this.tapes) tr.reveal(s < FALL0 ? 0.02 : 0.03 + 0.97 * (1 - Math.pow(1 - fu, 1.5)));
    if (inCas && s >= LAND) { const L0 = toCas(LAND_L), u = s - LAND, kick = Math.sin(u * 9) * 0.35 * Math.min(1, u * 2), lie = { ...POSES.stand(s), armR: [-2.9, 0, 0.6] as [number, number, number], armL: [-0.3, 0, -0.5] as [number, number, number], legR: [kick, 0, 0.05] as [number, number, number], legL: [-kick, 0, 0.05] as [number, number, number], tilt: [-Math.PI / 2, 0] as [number, number] };
      const lieJ = { ...lie, armR: [-0.3, 0, 0.5] as [number, number, number], armL: [-2.9, 0, -0.6] as [number, number, number] }, bounce = Math.max(0, Math.sin(Math.min(1, u / 0.35) * Math.PI)) * 0.6 * Math.exp(-u * 3);
      this.kai.set({ p: [L0[0] - 0.75, L0[1] + 1.35 + bounce, L0[2] + 1.2], yaw: Math.PI }, lie as any, 1, 0); this.juno.set({ p: [L0[0] + 0.75, L0[1] + 1.35 + bounce, L0[2] + 1.2], yaw: Math.PI }, lieJ as any, 1, 0); this.kai.setFace('smile'); this.juno.setFace('smile'); this.kai.visible = this.juno.visible = true; }
    else if (inCas) { const P = toCas(fallLocal(s)), a = (s - FALL0) * 1.2 + 0.3, f = POSES.fall(s); f.armR = [-1.6, 0, 0.5]; const g = { ...POSES.fall(s + 0.4), armL: [-1.6, 0, -0.5] as [number, number, number] };
      this.kai.set({ p: [P[0] - Math.cos(a) * 0.62, P[1], P[2] + Math.sin(a) * 0.62], yaw: a + Math.PI / 2 }, f, 1, 0); this.juno.set({ p: [P[0] + Math.cos(a) * 0.62, P[1], P[2] - Math.sin(a) * 0.62], yaw: a - Math.PI / 2 }, g, 1, 0);
      this.kai.setFace('surprise'); this.juno.setFace('smile'); this.kai.visible = this.juno.visible = true; }
    { const c0 = camera(s), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...c0.p), new THREE.Vector3(...c0.l), new THREE.Vector3(0, 1, 0))), P = toCas(fallLocal(s));
      const fwd = new THREE.Vector3(c0.l[0] - c0.p[0], c0.l[1] - c0.p[1], c0.l[2] - c0.p[2]).normalize(), rt = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(rt, fwd);
      for (const w of this.fallWords) { const on = inCas && s >= w.t0 - 0.05 && s < w.t1; w.tx.group.visible = on; if (!on) continue; const bob = Math.sin(s * 3 + w.off[0]) * 0.25; w.tx.group.position.set(P[0] + rt.x * w.off[0] + up.x * (w.off[1] + bob), P[1] + rt.y * w.off[0] + up.y * (w.off[1] + bob), P[2] + rt.z * w.off[0] + up.z * (w.off[1] + bob)); w.tx.group.quaternion.copy(q); w.tx.animate(s, w.t0, w.t1, { build: 0.25, style: 'pop', stagger: 0.04 }); }
      this.hearts.forEach((h, k) => { const u = (s - (k === 2 ? W.other : k ? W.each : W.for1) + 0.02) / 0.3, on = inCas && u > 0 && s < FALL1 + 0.1; h.visible = on; if (!on) return; const merge = Math.min(1, Math.max(0, (s - W.other) / 0.2)), x = k === 2 ? 0 : (k ? 1.6 : -1.6) * (1 - merge), sc = (k === 2 ? 3.2 * merge : 1.8 * (1 - merge * 0.9)) * Math.min(1, u * 3); h.position.set(P[0] + x, P[1] + 2.6, P[2] - 1.2); h.scale.setScalar(Math.max(0.001, sc)); }); }
    const coastOn = !inRoom && !inCas; this.carG.visible = coastOn; this.kai.visible = coastOn || inCas; this.juno.visible = coastOn || inCas; this.banner.group.visible = coastOn; this.gulls.mesh.visible = coastOn;
    this.banner.update(s); this.gulls.update(s, s); this.pennants.update(s); this.stereo.update(s);
  }

  protected shot(t: number): Shot {
    const s = t + S0, c: Cam = camera(s), post: any = {};
    if (s > NEEDLE - 0.01 && s < NEEDLE + 0.2) post.flash = (1 - smooth(NEEDLE, NEEDLE + 0.2, s)) * 0.06;
    if (s > CROSS - 0.08 && s < CROSS + 0.18) post.flash = Math.max(post.flash ?? 0, (1 - Math.abs(s - CROSS) / 0.12) * 0.08);
    const room = c.world === 'room';
    return { p: c.p, l: c.l, fov: c.fov, roll: c.roll ?? 0, aperture: c.aperture ?? (room ? 2.2 : 1.2), focus: c.focus, near: room ? 0.02 : s > 20.95 && s < CROSS2 ? 0.004 : 0.1, shadowExt: room ? 14 : 90, shadowAt: room ? [0.5, 3, -4] : undefined, post };
  }
}
