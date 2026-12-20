// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Section E (122.39 -> 145.54): sunrise. Kit drops out of the dream sky onto the clock tower's cornice ledge where
// Mira sits with her legs over the edge (the mirror of his opening on the beam). L15 builds in gold over the sunrise
// city, they stand and swap letters on the heart line (L16), the shattered rose window mends itself from streams of
// light rising out of the city (L17 sparkles), and the last line (L18) crosses the sky as the camera pulls back to
// reveal the tower, the city and the lanterns, fading out on the bar.
import * as THREE from 'three';
import { Stage, camTrack, drift, sm, type Shot, type V3, type CharState } from './lib/stage';
import { BID } from './lib/blocks';
import { Grid, type BlockAnim } from './lib/voxel';
import { Character, MIRA } from './lib/char';
import { Lanterns, SkyLanterns } from './lib/props';
import { KIND } from './lib/fx';
import { buildTower, dialShatter, handGrid } from './sets/tower';
import { buildCity } from './sets/city';
import { TOWER as T } from './sets/layout';

const B = BID;
const LEDGE = { y: T.top + 3, z: 17.2 };
const END = 145.54;

export default class Finale extends Stage {
  private hero!: Character; private mira!: Character;
  private lan!: Lanterns; private skyL!: SkyLanterns;

  protected async build() {
    this.sunset([0.12, 0.11, 0.99]);
    this.sky.u.uHorizon.value.setRGB(1.9, 0.75, 0.32); this.sky.u.uMid.value.setRGB(0.55, 0.32, 0.42);
    (this.S.fog as THREE.FogExp2).density = 0.0022;
    const Wd = new Grid(); const tw = buildTower(Wd); const city = buildCity(Wd);
    const lf = this.litField(Wd, city.lights); this.addWorld(Wd, lf);
    // the rose window: intact blocks static; the shattered ring streams back together from the city (mending)
    const keep = new Grid(), mend = new Grid();
    tw.dial.each((x, y, z, id) => (dialShatter(x, y) === null ? keep : mend).set(x, y, z, id));
    this.S.add(this.model(keep, { light: lf, emis: 0.9 }));
    const mendAnim = (x: number, y: number, z: number): BlockAnim => { const d = Math.hypot(x - T.hole.cx, y - T.hole.cy), h = ((x * 13 + y * 7 + z) % 11) / 11; return { t0: 133.95 + (7.6 - d) * 0.35 + h * 0.3, dur: 0.9 + h * 0.4, mode: 2, src: [x * 3 + (h - 0.5) * 60, -40 - h * 20, 120 + h * 80], seed: h + 0.01 }; };
    this.S.add(this.model(mend, { anim: mendAnim, light: lf, emis: 0.9, glow: 0.7 }));
    for (const [g, z] of [[handGrid(9, 1, B.dark_iron!, B.gold_block!), 18], [handGrid(6, 2, B.dark_iron!, B.gold_block!), 18.6]] as const) { const m = this.model(g, { light: lf }); m.position.set(T.dial.cx, T.dial.cy, z); this.S.add(m); }
    this.lan = new Lanterns(city.lanterns); this.S.add(this.lan.mesh);
    this.skyL = new SkyLanterns(800, { x0: -170, x1: 170, z0: -60, z1: 260, y0: -30, y1: 110 }); this.S.add(this.skyL.mesh);
    // ---- lyrics: L15 gold over the sunrise, L16 arcing in front of the ledge, L17 sparkles, L18 across the sky
    this.lyric(15, { rows: [{ words: [0, 1, 2], px: 2, style: 'stream', block: B.gold_block! }, { words: [3, 4], px: 2, style: 'stream', block: B.gold_block! }], origin: [10, 118, 92], yaw: Math.PI, src: [0, 20, 150], accent: [2], exit: { t: 128.9, burst: true } });
    this.lyric(16, { rows: [{ words: [0, 1, 2], px: 1, style: 'pop' }, { words: [3, 4], px: 1, style: 'pop' }, { words: [5, 6], px: 1, style: 'pop' }], origin: [1, LEDGE.y + 22, 20], yaw: 0, accent: [5], exit: { t: 133.6, burst: true } });
    this.lyric(17, { rows: [{ words: [0, 1], px: 1, style: 'pop' }, { words: [2], px: 1, style: 'pop' }], origin: [0, 70, 22], yaw: 0, accent: [2], exit: { t: 139.6, burst: true } });
    this.lyric(18, { rows: [{ words: [0, 1, 2], px: 2, style: 'stream' }, { words: [3, 4, 5], px: 2, style: 'stream' }], origin: [0, 116, 52], yaw: 0, src: [0, 40, 120], accent: [5] });
    // ---- characters
    this.hero = this.addChar(new Character(), (t) => this.kitPath(t));
    this.mira = this.addChar(new Character(MIRA, { letter: 'blue', beret: 0xe86a9a, scarf: false }), (t) => this.miraPath(t));
    // ---- fx: landing dust, petals + embers in the dawn air, heart-coloured fireworks, sparkle rings for the swap
    this.fx.burst([2.5, LEDGE.y + 0.2, 17], 123.0, 90, KIND.PUFF, { speed: 6, dir: [0, 0.3, 0], spread: 1, life: 1.4, size: 0.6, col: [0.8, 0.65, 0.55], gain: 0.6 });
    this.fx.dust(900, [-30, 60, 10, 34, 100, 80], [1, 0.75, 0.55], 0.6, 0.07);
    for (let i = 0; i < 160; i++) { const a = (i / 160) * Math.PI * 2, t0 = 131.0 + (i % 40) * 0.01; this.fx.add({ p: [1.2, LEDGE.y + 1.5, 17.6], v: [Math.cos(a) * 4, Math.sin(a) * 4 + 1, 0.6], t0, life: 1.3, size: 0.07, kind: KIND.SPARK, col: [1, 0.55, 0.7], gain: 3 }); }
    for (const [t0, x, y, z, c] of [[123.41, -40, 120, 150, [1, 0.4, 0.6]], [125.28, 50, 128, 170, [1, 0.85, 0.4]], [128.17, -70, 110, 130, [0.5, 0.8, 1]], [131.06, 60, 130, 160, [1, 0.3, 0.5]], [133.95, 0, 140, 200, [1, 0.95, 0.75]], [136.84, -50, 125, 180, [0.9, 0.5, 1]], [139.73, 70, 118, 150, [1, 0.4, 0.6]], [140.7, -20, 135, 190, [1, 0.8, 0.3]], [142.63, 30, 140, 210, [1, 0.5, 0.7]], [144.0, -60, 130, 180, [0.5, 0.9, 1]]] as [number, number, number, number, V3][])
      this.fx.firework([x, 4, z - 10], [x, y, z], t0, c, 200, 22);
    this.shadow.ext = 40; this.shadow.center.set(1, LEDGE.y, 17);
  }
  private kitPath(t: number): CharState {
    if (t < 123.0) { const u = sm(122.39, 123.0, t); return { x: 2.6, y: LEDGE.y + 26 * (1 - u) * (1 - u), z: 17.0, yaw: 0, pose: 'fall', k: 1, ph: t }; }
    if (t < 125.3) return { x: 2.6, y: LEDGE.y, z: 17.0, yaw: 0, pose: 'land', k: 1 - sm(123.0, 123.6, t), ph: 0 };
    if (t < 129.0) return { x: 2.6, y: LEDGE.y, z: 17.0, yaw: -1.2 * sm(125.3, 126.0, t), pose: 'lookUp', k: sm(125.3, 125.8, t), ph: 0 };
    if (t < 134.0) return { x: 2.4, y: LEDGE.y, z: 17.0, yaw: -1.4, pose: 'read', k: 1, ph: t };
    return { x: 2.4, y: LEDGE.y, z: 17.0, yaw: -1.4 + 1.4 * sm(137.5, 138.5, t), pose: t < 137.5 ? 'stand' : 'cheer', k: sm(137.5, 138.2, t), ph: t };
  }
  private miraPath(t: number): CharState {
    if (t < 125.6) return { x: -0.2, y: LEDGE.y, z: 18.2, yaw: 0, pose: 'sit', k: 1, ph: t };
    if (t < 126.2) return { x: -0.2, y: LEDGE.y, z: 17.6 - 0.5 * sm(125.6, 126.2, t), yaw: 1.4 * sm(125.6, 126.2, t), pose: 'stand', k: 1, ph: t };
    if (t < 137.5) return { x: -0.1, y: LEDGE.y, z: 17.0, yaw: 1.4, pose: t > 129 && t < 134 ? 'read' : 'stand', k: 1, ph: t };
    return { x: -0.1, y: LEDGE.y, z: 17.0, yaw: 1.4 - 1.4 * sm(137.5, 138.5, t), pose: 'wave', k: 1, ph: t };
  }
  protected override update(t: number) {
    this.lan.u.uTime.value = t; this.skyL.u.uTime.value = t;
    // the swap: each one's letter appears in the other's hand after the heart line's middle
    const swap = t > 131.2;
    this.hero.letterMat.color.set(swap ? 0x9ec0ff : 0xffffff); this.mira.letterMat.color.set(swap ? 0xffd0d0 : 0xffffff);
    this.hero.letterMat.emissiveIntensity = 1.6 * sm(130.8, 131.2, t) * (1 - sm(131.6, 132.6, t)) + 1.4 * sm(137.6, 138.2, t);
    this.mira.letterMat.emissiveIntensity = this.hero.letterMat.emissiveIntensity;
  }
  protected shot(t: number): Shot {
    const kh = new THREE.Vector3(1.2, LEDGE.y + 1.4, 17.2);
    const tr = camTrack([
      { t: 122.39, p: [8, LEDGE.y + 30, 26], l: [2.6, LEDGE.y + 8, 17], fov: 62 },
      { t: 123.2, p: [6.5, LEDGE.y + 4, 25], l: [1.5, LEDGE.y + 1.5, 17.5], fov: 56 },
      { t: 125.28, p: [-8.5, LEDGE.y + 2.6, 17.9], l: [6, 102, 88], fov: 64 },
      { t: 126.6, p: [-4, LEDGE.y + 9, 30], l: [1, LEDGE.y + 2, 17], fov: 58 },
      { t: 127.8, p: [10, LEDGE.y + 5, 34], l: [6, 104, 90], fov: 64 },
      { t: 129.14, p: [8, LEDGE.y + 7, 44], l: [1.2, LEDGE.y + 9, 17], fov: 58 },
      { t: 131.2, p: [5, LEDGE.y + 6, 40], l: [1.2, LEDGE.y + 9, 17], fov: 56 },
      { t: 132.6, p: [-6, LEDGE.y + 6, 40], l: [1.2, LEDGE.y + 9, 17], fov: 56 },
      { t: 133.95, p: [9, LEDGE.y + 7, 32], l: [1.2, LEDGE.y + 2, 18], fov: 56 },
      { t: 136.84, p: [26, 68, 48], l: [0, 54, 14], fov: 58 },
      { t: 139.73, p: [12, LEDGE.y + 6, 40], l: [1, LEDGE.y + 6, 17], fov: 58 },
      { t: 142.63, p: [6, 92, 96], l: [0, 96, 0], fov: 62 },
      { t: END, p: [0, 108, 118], l: [0, 104, -8], fov: 64 },
    ], t);
    const pos = new THREE.Vector3(...tr.p), look = new THREE.Vector3(...tr.l);
    // the last line: keep it in frame as it crosses the sky behind the tower on the final reveal
    const f18 = this.wordFocus(t, 18, 0.5, 1.0); if (f18 && t > 140.4) look.lerp(f18, 0.35 * sm(140.4, 141.4, t));
    pos.add(new THREE.Vector3(...drift(t, 0.12)));
    const fade = sm(END - 0.9, END, t);
    return { p: [pos.x, pos.y, pos.z], l: [look.x, look.y, look.z], fov: tr.fov, focus: pos.distanceTo(kh), aperture: t > 136 ? 2 : 5, post: { fade, flash: (1 - sm(122.39, 122.9, t)) * 1.3 } };
  }
}
