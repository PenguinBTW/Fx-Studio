// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// mcgoldenhour — JVKE "golden hour" (song 16.60-78.20) as an ICE-style voxel journey (STORYBOARD_V3.md). Scene time t
// maps to song time s = t + T0. Acts own their sets; this stage owns the fonts, the two characters, the camera, the
// look blend and the world clock (timeRemap freezes the world on "You slow down time" while the camera + couple move).
import * as THREE from 'three';
import { VoxelStage, type Shot } from '../../engine/voxel/render/stage';
import { lerpLook, type Look } from '../../engine/voxel/render/looks';
import { VoxelCharacter } from '../../engine/voxel/render/character';
import { timeRemap } from '../../engine/voxel/core/choreo';
import { smooth } from '../../engine/voxel/core/math';
import { loadFont } from '../icefairy/lib/vfont';
import { textEnv } from '../icefairy/lib/text3d';
import './sets/blocks';
import { kaiSkin, junoSkin, applySkin } from './lib/skins';
import type { Act, Fonts } from './lib/act';
import { CoastAct, LOOK_A } from './acts/coast';
import { SkyAct } from './acts/sky';
import { CityAct } from './acts/city';
import { CitadelAct } from './acts/citadel';
import { T0, W, ACT, camera, kai, juno, type CharState } from './timeline';

const FONT = (f: string) => `mcpack/fonts/${f}`;
export const WORLD = timeRemap([{ t0: W.you3 + 0.05, t1: W.you3 + 0.45, rate: 0.25 }, { t0: W.you3 + 0.45, t1: W.in3 - 0.3, rate: 0.02 }, { t0: W.in3 - 0.3, t1: W.in3, rate: 0.4 }]);

export default class GoldenHour extends VoxelStage {
  F!: Fonts;
  kai!: VoxelCharacter; juno!: VoxelCharacter;
  junoLight = new THREE.PointLight(0xffc870, 0, 16, 1.5);
  acts: Act[] = [];
  private prevLook: Look | null = null;

  protected async build() {
    this.look = LOOK_A;
    await textEnv(this.ctx.renderer);
    const names = ['Cormorant-600', 'timesbd', 'SCRIPTBL', 'KUNSTLER', 'BRUSHSCI', 'MAGNETOB', 'COOPBL', 'RAVIE', 'SHOWG', 'BROADW', 'georgiab', 'ARLRDBD', 'GILLUBCD', 'HARLOWSI'];
    const urls = names.map((n) => (n.startsWith('Cormorant') ? `fonts/${n}.ttf` : FONT(`${n}.${n === 'timesbd' || n === 'georgiab' ? 'ttf' : 'TTF'}`)));
    const f = await Promise.all(urls.map(loadFont));
    this.F = { serif: f[0]!, serifB: f[1]!, script: f[2]!, kunstler: f[3]!, brush: f[4]!, magneto: f[5]!, cooper: f[6]!, ravie: f[7]!, showg: f[8]!, broadway: f[9]!, sign: f[10]!, round: f[11]!, gill: f[12]!, harlow: f[13]! };
    // characters
    this.kai = new VoxelCharacter({ skin: 0xd29a74, hair: 0x1e1612, top: 0x2f6a72, bottom: 0x283050, shoes: 0xf4f4f0 }, 5);
    this.juno = new VoxelCharacter({ skin: 0xf4d0b4, hair: 0xe8b860, top: 0xf8cfb4, bottom: 0xf8cfb4, shoes: 0xf0e4d0, longHair: true, skirt: true }, 6);
    applySkin(this.kai, (fc) => kaiSkin(fc)); applySkin(this.juno, (fc) => junoSkin(fc));
    this.S.add(this.kai.root, this.juno.root, this.junoLight);
    // acts
    const coast = new CoastAct(this, this.F); coast.build(); this.acts.push(coast);
    const sky = new SkyAct(this, this.F); sky.build(); this.acts.push(sky);
    const city = new CityAct(this, this.F); city.build(); this.acts.push(city);
    const cit = new CitadelAct(this, this.F); cit.build(); this.acts.push(cit);
  }

  // the freeze lives in the golden city only: after the cut into the car the world clock is song time again
  override worldTime(t: number) { const s = t + T0; return s >= ACT.Z ? s : WORLD(s); }

  protected override lookAt(t: number): Look {
    const s = t + T0;
    for (const a of this.acts) { const L = a.look(s); if (L) return L; }
    return this.prevLook ?? LOOK_A;
  }

  private place(c: VoxelCharacter, st: CharState, rim: number) {
    c.visible = st.visible; if (!st.visible) return;
    c.set(st.pl, st.pose, 1, 0); c.u.uRim.value = rim; if (st.face) c.setFace(st.face);
  }

  protected override update(t: number, wt: number) {
    const s = t + T0;
    for (const a of this.acts) { const on = a.on(s); a.group.visible = on; if (on) a.update(s, wt); }
    const K = kai(s), J = juno(s);
    this.place(this.kai, K, 0.12); this.place(this.juno, J, 0.2 + (J.glow ?? 0) * 0.55);
    const g = J.glow ?? 0; (this.juno.mat as THREE.MeshLambertMaterial).emissive.setRGB(g * 0.12, g * 0.08, g * 0.03);
    this.junoLight.intensity = J.visible ? g * 22 : 0; this.junoLight.position.set(J.pl.p[0], J.pl.p[1] + 1.4, J.pl.p[2]);
    void lerpLook;
  }

  protected shot(t: number): Shot {
    const s = t + T0, c = camera(s), post: any = {};
    if (s > 21.5 && s < 21.75) post.flash = s < 21.58 ? smooth(21.5, 21.58, s) * 0.7 : (1 - smooth(21.58, 21.75, s)) * 0.7;
    if (s > 38.22 && s < 38.55) post.flash = s < 38.35 ? smooth(38.22, 38.35, s) * 0.3 : (1 - smooth(38.35, 38.55, s)) * 0.3;
    if (s > 48.36 && s < 48.9) { post.flash = Math.max(post.flash ?? 0, (1 - smooth(48.38, 48.9, s)) * 0.9); post.zoom = 1 + (1 - smooth(48.4, 48.8, s)) * 0.06; }
    if (s >= 48.4 && s < 48.9) { const k = Math.exp(-(s - 48.4) * 7) * 7; post.shake = [Math.sin(s * 91) * k, Math.cos(s * 77) * k]; }
    if (s > 67.2 && s < 67.75) post.flash = Math.max(post.flash ?? 0, s < 67.46 ? smooth(67.2, 67.46, s) * 0.2 : (1 - smooth(67.46, 67.75, s)) * 0.2);
    if (s > 77.35) post.fade = smooth(77.35, 78.15, s);
    if (s > 47.9 && s < 48.36) post.fade = Math.max(post.fade ?? 0, smooth(47.9, 48.0, s) * 0.55);
    if (s >= 24.51 && s < 24.8) { const k = Math.exp(-(s - 24.51) * 9) * 5; post.shake = [Math.sin(s * 83) * k, Math.cos(s * 71) * k]; }
    return { p: c.p, l: c.l, fov: c.fov, roll: c.roll, aperture: c.aperture ?? 1.2, focus: c.focus, shadowExt: c.shadowExt ?? 70, shadowAt: c.shadowAt, near: c.near ?? 0.08, post };
  }
}
