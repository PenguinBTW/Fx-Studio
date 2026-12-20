// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Section D (87.69 -> 122.39): one continuous fall down a shaft of stacked dream worlds, each entered through the one
// above: a pink cloud sea (L10) -> splash into an underwater reef with a whale (quiet bars) -> through a sinkhole in the
// seabed into a golden sky of giant floating hourglasses (L11) -> into a snow globe with a winter village (L12) ->
// down the village well into a spinning stained-glass kaleidoscope tunnel where the words fall with him (L13) ->
// out into the sunrise sky above the clock tower (L14), falling toward the finale.
import * as THREE from 'three';
import { Stage, camTrack, drift, sm, type Shot, type V3, type CharState } from './lib/stage';
import { BID } from './lib/blocks';
import { Grid, type BlockAnim } from './lib/voxel';
import { Character } from './lib/char';
import { KIND } from './lib/fx';
import { tree } from './sets/city';

const B = BID;
const KY: { t: number; y: number }[] = [
  { t: 87.69, y: 0 }, { t: 93.47, y: -110 }, { t: 96.4, y: -150 }, { t: 99.25, y: -196 }, { t: 105.04, y: -300 },
  { t: 107.9, y: -352 }, { t: 110.82, y: -404 }, { t: 116.6, y: -560 }, { t: 122.39, y: -660 },
];
const kitY = (t: number) => camTrack(KY.map((k) => ({ t: k.t, p: [0, k.y, 0] as V3, l: [0, 0, 0] as V3, fov: 0 })), t).p[1];
const WATER = -112, SEABED = -192, DUNES = -312, GLOBE = { y: -372, r: 38 }, TUN = { y0: -430, y1: -566, r: 11 };
type World = 'cloud' | 'reef' | 'desert' | 'globe' | 'tunnel' | 'sunrise';
const worldAt = (y: number): World => (y > WATER ? 'cloud' : y > SEABED - 4 ? 'reef' : y > GLOBE.y + GLOBE.r ? 'desert' : y > TUN.y0 ? 'globe' : y > TUN.y1 ? 'tunnel' : 'sunrise');

export default class Dream extends Stage {
  private hero!: Character;
  private whale = new THREE.Group();
  private hourglasses: THREE.Group[] = [];
  private tunnel = new THREE.Group();
  private glass!: THREE.Mesh;
  private water!: THREE.Mesh;
  private cur: World | '' = '';
  private riders: { g: THREE.Group; t0: number; a0: number }[] = [];

  protected async build() {
    this.sunset([0.3, 0.2, 0.93]);
    const Wd = new Grid();
    const R = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    // ---- W1 cloud sea: big white/pink voxel cloud blobs around the shaft
    for (let k = 0; k < 46; k++) {
      const a = R(k) * 6.283, rr = 36 + R(k + 50) * 50, cy = -10 - R(k + 99) * 92, sx = Math.round(6 + R(k + 7) * 10), sy = Math.round(3 + R(k + 8) * 4);
      const cx = Math.round(Math.cos(a) * rr), cz = Math.round(Math.sin(a) * rr);
      for (let x = -sx; x <= sx; x++) for (let y = -sy; y <= sy; y++) for (let z = -sx; z <= sx; z++) { const d = Math.hypot(x / sx, y / sy, z / sx) + R(x * 3 + y * 7 + z + k) * 0.25; if (d < 1) Wd.set(cx + x, Math.round(cy) + y, cz + z, y > sy * 0.3 ? B.white_wool! : B.white_concrete!); }
    }
    // ---- W2 reef: sandy seabed with a sinkhole, coral, kelp forests, glowing anemones
    for (let x = -70; x <= 70; x++) for (let z = -70; z <= 70; z++) {
      const d = Math.hypot(x, z); if (d < 7 || d > 70) continue;
      const h = Math.round(Math.sin(x * 0.15) * Math.cos(z * 0.13) * 2 + (d < 12 ? -(12 - d) : 0));
      for (let y = SEABED - 4; y <= SEABED + h; y++) Wd.set(x, y, z, y === SEABED + h ? B.sand! : B.gravel!);
      const r = R(x * 31 + z * 17);
      if (r < 0.035 && d > 12) { const hh = 6 + Math.floor(R(x + z) * 16); for (let y = 1; y <= hh; y++) Wd.set(x, SEABED + h + y, z, (y + x) % 3 ? B.moss! : B.oak_leaves!); }
      else if (r < 0.06 && d > 10) { const col = [B.red_wool!, B.terracotta_orange!, B.yellow_wool!, B.letter_red!, B.terracotta_cyan!][Math.floor(R(x - z) * 5)]!; for (let y = 1; y <= 2 + Math.floor(R(z) * 3); y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1]] as const) if (R(x + y + dx * 9 + dz * 5) < 0.75) Wd.set(x + dx, SEABED + h + y, z + dz, col); }
      else if (r < 0.068 && d > 10) Wd.set(x, SEABED + h + 1, z, B.sea_lantern!);
    }
    // ---- W3 desert: dunes far below with a sinkhole (leading to the globe), giant floating hourglasses
    for (let x = -90; x <= 90; x++) for (let z = -90; z <= 90; z++) { const d = Math.hypot(x, z); if (d < 9 || d > 90) continue; const h = Math.round(Math.sin(x * 0.07 + z * 0.03) * 5 + Math.cos(z * 0.09) * 3); for (let y = DUNES - 2; y <= DUNES + h; y++) Wd.set(x, y, z, B.sand!); }
    // ---- W4 snow globe: base ring, snowy village floor with a well in the middle
    const gy = GLOBE.y - GLOBE.r + 10;
    for (let x = -GLOBE.r; x <= GLOBE.r; x++) for (let z = -GLOBE.r; z <= GLOBE.r; z++) {
      const d = Math.hypot(x, z); const rIn = Math.sqrt(Math.max(0, GLOBE.r * GLOBE.r - (gy - GLOBE.y) ** 2));
      if (d > rIn + 6) continue;
      if (d > rIn - 0.5) { for (let y = gy - 8; y <= gy; y++) Wd.set(x, y, z, y === gy ? B.gold_block! : B.dark_oak_planks!); continue; }
      if (d < 2.5) continue; // the well
      Wd.set(x, gy, z, B.white_concrete!); Wd.set(x, gy - 1, z, B.dirt!);
      if (d < 4) for (let y = 1; y <= 2; y++) Wd.set(x, gy + y, z, B.cobble!);
    }
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.4, rr = 13 + (k % 3) * 5, hx = Math.round(Math.cos(a) * rr), hz = Math.round(Math.sin(a) * rr); for (let y = 1; y <= 5; y++) for (let x = hx - 2; x <= hx + 2; x++) for (let z = hz - 2; z <= hz + 2; z++) if (Math.abs(x - hx) === 2 || Math.abs(z - hz) === 2) Wd.set(x, gy + y, z, y === 3 && (x === hx || z === hz) ? B.window_warm! : B.spruce_planks!); for (let s = 0; s < 3; s++) for (let x = hx - 3 + s; x <= hx + 3 - s; x++) for (let z = hz - 3; z <= hz + 3; z++) Wd.set(x, gy + 6 + s, z, B.white_wool!); }
    for (let k = 0; k < 14; k++) { const a = k * 2.1, rr = 8 + (k * 7) % 22; tree(Wd, Math.round(Math.cos(a) * rr), gy + 1, Math.round(Math.sin(a) * rr), 1, B.spruce_leaves!, B.spruce_log!); }
    // ---- W5 kaleidoscope tunnel (rotating): octagonal tube of stained glass with lead lines
    const tg = new Grid();
    for (let y = TUN.y1; y <= TUN.y0; y++) for (let x = -TUN.r - 1; x <= TUN.r + 1; x++) for (let z = -TUN.r - 1; z <= TUN.r + 1; z++) {
      const a = Math.atan2(z, x), oct = TUN.r / Math.cos(((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8), d = Math.hypot(x, z);
      if (Math.abs(d - oct) > 0.7) continue;
      const seg = Math.floor(((a + Math.PI) / (Math.PI / 4))) % 8, band = Math.floor((y - TUN.y1) / 6);
      const lead = (y - TUN.y1) % 6 === 0 || Math.abs(((a + Math.PI) / (Math.PI / 4)) % 1 - 0.5) > 0.45;
      tg.set(x, y - TUN.y1, z, lead ? B.dark_iron! : [B.dial_rose!, B.dial_amber!, B.dial_teal!, B.dial_glass!][(seg + band) % 4]!);
    }
    const tm = this.model(tg, { constLight: [15, 10], emis: 1.1 }); tm.position.set(-0.5, TUN.y1, -0.5); this.tunnel.add(tm); this.S.add(this.tunnel);
    const lf = this.litField(Wd, []);
    this.addWorld(Wd, lf);
    // ---- the whale: a big blue-grey voxel whale gliding in a circle above the reef
    const wg = new Grid();
    for (let z = -16; z <= 16; z++) { const rr = 5.5 * Math.sqrt(Math.max(0, 1 - (z / 17) ** 2)) * (z < -10 ? 0.6 : 1); for (let x = -8; x <= 8; x++) for (let y = -7; y <= 7; y++) { const d = Math.hypot(x, y * 1.2); if (d <= rr) wg.set(x, y, z, y < -1 ? B.white_concrete! : (x + z) % 7 === 0 ? B.terracotta_cyan! : B.deepslate_tiles!); } }
    for (let x = -9; x <= 9; x++) for (let z = -19; z <= -16; z++) if (Math.abs(x) > 2) wg.set(x, 0, z, B.deepslate_tiles!);
    for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) wg.set(sx * (5 + k), -2 - Math.floor(k / 2), 4 - k, B.deepslate_tiles!);
    wg.set(-3, 2, 12, B.black!); wg.set(3, 2, 12, B.black!);
    const wm = this.model(wg, { constLight: [15, 6], emis: 0 }); wm.position.set(-0.5, -0.5, -0.5); this.whale.add(wm); this.S.add(this.whale);
    // ---- hourglasses (frame + glass + sand), floating and slowly turning
    for (let k = 0; k < 6; k++) {
      const g = new Grid(), H2 = 9;
      for (let y = -H2; y <= H2; y++) { const w = Math.max(1, Math.round(5 * Math.abs(y) / H2)); for (let x = -w; x <= w; x++) for (let z = -w; z <= w; z++) { const edge = Math.abs(x) === w || Math.abs(z) === w; const sand = y < 0 ? Math.abs(y) > 3 : y > 6; if (edge) g.set(x, y, z, B.dial_glass!); else if (sand) g.set(x, y, z, B.sand!); } }
      for (const y of [-H2 - 1, H2 + 1]) for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) g.set(x, y, z, B.gold_block!);
      for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) for (let y = -H2; y <= H2; y++) g.set(x, y, z, B.dark_oak_log!);
      const m = this.model(g, { constLight: [15, 12], emis: 0.5 });
      const grp = new THREE.Group(); const a = k * 1.05, rr = 26 + (k % 2) * 16; grp.position.set(Math.cos(a) * rr, -220 - k * 12, Math.sin(a) * rr); grp.add(m); this.S.add(grp); this.hourglasses.push(grp);
      for (let i = 0; i < 40; i++) this.fx.add({ p: [grp.position.x, grp.position.y + 2, grp.position.z], v: [0, -3, 0], t0: 99 + i * 0.15, life: 1.2, size: 0.12, kind: KIND.SHARD, col: [1, 0.8, 0.45], gain: 2.2 });
    }
    // ---- snow-globe glass (fresnel shell) + water surface
    this.glass = new THREE.Mesh(new THREE.SphereGeometry(GLOBE.r, 64, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(vec3(0.6, 0.8, 1.0) * (0.04 + f * 0.9), 1.0); }' }));
    this.glass.position.set(0, GLOBE.y, 0); this.S.add(this.glass);
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float uTime; varying vec3 vW; void main(){ float n = sin(vW.x * 0.3 + uTime) * sin(vW.z * 0.27 - uTime * 0.8); vec3 c = mix(vec3(0.05, 0.35, 0.55), vec3(0.6, 0.9, 1.0), smoothstep(0.6, 1.0, n)); gl_FragColor = vec4(c, 0.55); }' }));
    this.water.position.y = WATER; this.S.add(this.water);
    // ---- lyrics: every verse line, placed in its world and facing the falling camera at its onset
    const place = (line: number, chunks: number[][], style: 'pop' | 'stream' | 'drop' | 'rise', accent: number[], dy: number) => {
      const W = this.lines[line]!;
      chunks.forEach((ch, ci) => {
        const t0 = W[ch[0]!]!.start, y = kitY(t0) + dy, c = this.camPos(t0), a = line === 13 ? Math.atan2(4.5, -4.5) : Math.atan2(c.x, c.z), rr = line === 13 ? 0 : -22;
        const next = chunks[ci + 1] ? W[chunks[ci + 1]![0]!]!.start - 0.05 : W.at(-1)!.end + 0.35;
        const o: V3 = [Math.sin(a) * rr, y, Math.cos(a) * rr];
        const ms = this.lyric(line, { rows: [{ words: ch, px: 1, style }], origin: o, yaw: a, pitch: line === 13 ? Math.PI / 2 : 0, accent, src: [0, y - 30, 0], exit: { t: next, burst: true } });
        const g = new THREE.Group(); this.S.add(g); for (const m of ms) g.attach(m); this.riders.push({ g, t0, a0: line === 13 ? NaN : a });
      });
    };
    place(10, [[0, 1, 2], [3, 4], [5], [6]], 'pop', [6], 6);
    place(11, [[0, 1, 2], [3], [4, 5], [6, 7]], 'pop', [7], 6);
    place(12, [[0], [1, 2], [3], [4], [5]], 'pop', [5], 6);
    place(13, [[0, 1], [2, 3], [4, 5], [6, 7]], 'pop', [2, 6], -9);
    place(14, [[0, 1, 2], [3, 4], [6, 7], [8, 9]], 'pop', [8], 6); // the profane word is sung, not shown
    // ---- fx: bubbles, snow, petals, falling sparkles, splash
    this.fx.dust(700, [-40, -100, -40, 40, -5, 40], [1, 0.75, 0.85], 0.6, 0.08);
    this.fx.dust(800, [-40, SEABED, -40, 40, WATER, 40], [0.6, 0.95, 1.0], 0.7, 0.07);
    for (let k = 0; k < 900; k++) { const a = k * 0.37, rr = 10 + (k % 23), y = SEABED + 8 + (k % 40) * 1.6; this.fx.add({ p: [Math.cos(a) * rr, y, Math.sin(a) * rr], v: [-Math.sin(a) * 9, 0, Math.cos(a) * 9], t0: 93.0 + (k % 60) * 0.1, life: 4.5, size: 0.16, kind: KIND.SHARD, col: k % 3 ? [1, 0.55, 0.2] : [0.4, 0.9, 1], gain: 1.6 }); }
    for (let k = 0; k < 500; k++) this.fx.add({ p: [Math.sin(k * 1.7) * 4, SEABED + (k % 20), Math.cos(k * 2.3) * 4], v: [0, 9, 0], t0: 93.3 + (k % 50) * 0.12, life: 3, size: 0.12, kind: KIND.PUFF, col: [0.8, 0.95, 1], gain: 0.4 });
    this.fx.dust(1000, [-GLOBE.r * 0.7, gy, -GLOBE.r * 0.7, GLOBE.r * 0.7, GLOBE.y + GLOBE.r * 0.7, GLOBE.r * 0.7], [1, 1, 1], 0.9, 0.1);
    this.fx.burst([0, WATER, 0], 93.47, 220, KIND.PUFF, { speed: 14, dir: [0, 1, 0], spread: 0.6, life: 1.6, size: 0.6, col: [0.7, 0.9, 1.0], gain: 0.8 });
    for (let i = 0; i < 300; i++) { const tt = 87.7 + i * 0.115; this.fx.add({ p: [Math.sin(i) * 1.5, kitY(tt) + 1, Math.cos(i * 1.7) * 1.5], v: [0, 3, 0], t0: tt, life: 1.6, size: 0.12, kind: KIND.EMBER, col: [1, 0.85, 0.6], gain: 4 }); }
    this.hero = this.addChar(new Character(), (t) => this.kitPath(t));
  }
  private kitPath(t: number): CharState { const y = kitY(t); return { x: Math.sin(t * 0.6) * 1.2, y, z: Math.cos(t * 0.5) * 1.2, yaw: t * 0.5, pose: 'fall', k: 1, ph: t }; }
  private camPos(t: number) {
    const y = kitY(t), a = t * 0.55 + 0.6, inT = y < TUN.y0 + 4 && y > TUN.y1 - 4, R = inT ? 7 : 10 + 2.5 * Math.sin(t * 0.33);
    return new THREE.Vector3(Math.sin(a) * R, y + 2.5 + Math.sin(t * 0.37) * 1.2, Math.cos(a) * R);
  }
  protected override update(t: number) {
    const y = kitY(t), w = worldAt(y + 2);
    if (w !== this.cur) {
      this.cur = w;
      if (w === 'cloud') { this.sunset([0.3, 0.2, 0.93]); this.sky.u.uHorizon.value.setRGB(1.4, 0.55, 0.7); }
      else if (w === 'reef') this.underwater();
      else if (w === 'desert') { this.day([0.4, 0.5, 0.75]); this.sky.u.uZenith.value.setRGB(0.5, 0.45, 0.35); this.sky.u.uHorizon.value.setRGB(1.6, 1.0, 0.5); (this.S.fog as THREE.FogExp2).color.setRGB(0.9, 0.7, 0.45); }
      else if (w === 'globe') { this.night([0.2, 0.6, 0.7]); this.sky.u.uMid.value.setRGB(0.05, 0.08, 0.2); this.hemi.intensity = 1.3; this.sun.intensity = 2.2; (this.S.fog as THREE.FogExp2).density = 0.003; this.kit.shared.uBlockCol.value.multiplyScalar(1.6); }
      else if (w === 'tunnel') { this.night(); (this.S.fog as THREE.FogExp2).density = 0.002; }
      else { this.sunset([-0.2, 0.18, 0.96]); }
    }
    this.tunnel.rotation.y = t * 0.9;
    // words fall with him and turn with the camera so the line stays behind him, facing us
    const ca = (() => { const c = this.camPos(t); return Math.atan2(c.x, c.z); })();
    for (const r of this.riders) { r.g.position.y = kitY(t) - kitY(r.t0); r.g.rotation.y = Number.isNaN(r.a0) ? 0 : ca - r.a0; }
    this.whale.position.set(Math.cos(t * 0.35) * 30, -165 + Math.sin(t * 0.5) * 3, Math.sin(t * 0.35) * 30); this.whale.rotation.y = -t * 0.35; this.whale.rotation.z = Math.sin(t * 0.8) * 0.08;
    this.hourglasses.forEach((h, i) => { h.rotation.y = t * 0.2 + i; h.rotation.z = Math.sin(t * 0.3 + i) * 0.2; });
    (this.water.material as THREE.ShaderMaterial).uniforms.uTime!.value = t;
    this.shadow.center.set(0, y, 0); this.shadow.ext = 50;
  }
  protected shot(t: number): Shot {
    const k = this.kitPath(t), kh = new THREE.Vector3(k.x, k.y + 1, k.z);
    let pos = this.camPos(t), look = kh.clone();
    // lean the look toward the words of the current line (eased centroid)
    look.y += 3.5; // Kit in the lower third, his line above-behind him
    // in the tunnel: look straight down the shaft past him
    const tu = sm(110.5, 111.3, kitY(0) > 0 ? t : t) * (1 - sm(116.2, 116.9, t));
    pos.lerp(new THREE.Vector3(k.x + 4.5, k.y + 5.5, k.z - 4.5), tu); look.lerp(new THREE.Vector3(k.x, k.y - 5, k.z + 1), tu);
    pos.add(new THREE.Vector3(...drift(t, 0.05)));
    const w = worldAt(k.y + 2);
    const flash = Math.exp(-Math.abs(t - 93.47) * 8) * 0.6 + Math.exp(-Math.abs(t - 99.25) * 8) * 0.4 + Math.exp(-Math.abs(t - 105.04) * 9) * 0.4 + Math.exp(-Math.abs(t - 110.82) * 9) * 0.5 + Math.exp(-Math.abs(t - 116.6) * 9) * 0.5 + (1 - sm(87.69, 88.3, t)) * 1.2 + sm(121.8, 122.39, t) * 1.5;
    return { p: [pos.x, pos.y, pos.z], l: [look.x, look.y, look.z], fov: w === 'tunnel' ? 76 : 64, roll: 0.05 * Math.sin(t * 0.4), focus: pos.distanceTo(kh), aperture: 3, tint: w === 'reef' ? [0.8, 1.0, 1.1] : [1, 1, 1], post: { flash } };
  }
}
