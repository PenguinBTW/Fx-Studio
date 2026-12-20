// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Stage: shared base for every losermc section scene after the intro. Owns the voxel kit, sky, sun/moon + hemisphere,
// characters, particles, lyric word models, and the render pipeline (scene -> thin-lens DoF -> grade -> engine post).
// Sections implement build() (worlds, props, words, fx) and shot(t) (camera + post); world state is f(t).
import * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '../../../engine/scene';
import { W, H, makeRT, FSPass } from '../../../engine/gl';
import { DepthDoFPass } from '../../../engine/dof';
import { BID, BLOCKS } from './blocks';
import { Grid, LightField, meshGrid, meshTiled, type BlockAnim, type LightSrc } from './voxel';
import { VoxelKit } from './vmat';
import { NightSky } from './sky';
import { Character, POSES, lerpPose, POSE0, type Pose } from './char';
import { Particles, KIND } from './fx';
import { wordGrid, wordCells, letterSpans, SPACE } from './font';

export type V3 = [number, number, number];
export interface Word { text: string; start: number; end: number }
export interface Shot { p: V3; l: V3; fov: number; roll?: number; focus?: number; aperture?: number; post?: PostOverrides; sat?: number; impact?: number; expo?: number; tint?: V3 }
export interface CharState { x: number; y: number; z: number; yaw: number; pose: string; k: number; ph: number }
const sm = (a: number, b: number, t: number) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
export { sm };

const GRADE_FRAG = /* glsl */ `
uniform sampler2D src; uniform float uSat, uImpact, uExpo; uniform vec3 uTint;
void main() {
  vec3 col = texture(src, vUv).rgb * uExpo * uTint;
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uSat);
  float s = smoothstep(0.32, 0.42, l);
  col = mix(col, mix(vec3(0.02, 0.0, 0.03), vec3(7.0, 6.2, 5.0), s), uImpact);
  fragColor = vec4(col, 1.0);
}`;

export interface LyricRow { words: number[]; px: number; depth?: number; style?: 'rise' | 'stream' | 'pop' | 'drop' | 'solid'; block?: number }
export interface LyricOpts {
  rows: LyricRow[];
  /** centre of the first row's baseline, world */
  origin: V3;
  /** facing yaw: the text faces (sin yaw, 0, cos yaw) */
  yaw: number;
  rowGap?: number;
  accent?: number[];
  /** world point the streams come from (stream style) */
  src?: V3;
  /** exit: time + world target (stream out) or burst */
  exit?: { t: number; to?: V3; burst?: boolean };
  emis?: number;
  /** tilt the plane back (radians) so text faces a camera above */
  pitch?: number;
}

export abstract class Stage extends Scene {
  S = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(50, W / H, 0.06, 7000);
  kit!: VoxelKit;
  sky = new NightSky();
  sun = new THREE.DirectionalLight(0xa9b8ff, 1.0);
  hemi = new THREE.HemisphereLight(0x3b4a86, 0x2a1810, 0.3);
  fx = new Particles();
  fxMesh!: THREE.Mesh;
  lines: Word[][] = [];
  light: LightField | null = null;
  chars: { c: Character; path: (t: number) => CharState }[] = [];
  words: { mesh: THREE.Mesh; w: Word; idx: number; line: number; center: THREE.Vector3; pts: THREE.Vector3[]; exit: number; local: THREE.Vector3 }[] = [];
  /** Occluders for the text QA: grids + world offset at time t. */
  occluders: { g: Grid; off: (t: number) => V3 }[] = [];
  /** 0..1 strength of the automatic lyric framing (sections may lower it where they frame text themselves). */
  lyricGuard = 0.65;
  private rtA = makeRT(W, H, { depthTexture: true });
  private rtB = makeRT(W, H, { depthTexture: true });
  private dof = new DepthDoFPass();
  private grade!: FSPass;
  shadow = { center: new THREE.Vector3(), ext: 60, dir: new THREE.Vector3(-0.25, 0.42, 0.87).normalize() };
  protected abstract build(): Promise<void> | void;
  protected abstract shot(t: number): Shot;
  protected update(_t: number): void {}

  override async init() {
    const r = this.ctx.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.kit = new VoxelKit();
    this.S.fog = new THREE.FogExp2(0x0c1024, 0.004);
    const lj = await (await fetch('data/losermc/lyrics.json')).json();
    this.lines = lj.lines.map((l: any) => l.words.map((w: any) => ({ text: String(w.w), start: +w.start, end: +w.end })));
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
    this.S.add(this.sky.group, this.sun, this.sun.target, this.hemi);
    await this.build();
    this.fxMesh = this.fx.build(); this.S.add(this.fxMesh);
    for (const ch of this.chars) ch.c.addTo(this.S);
    this.grade = new FSPass(GRADE_FRAG, { src: { value: null }, uSat: { value: 1 }, uImpact: { value: 0 }, uExpo: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) } });
  }

  // ---------------------------------------------------------------- presets
  night(moonDir: V3 = [-0.25, 0.42, 0.87]) {
    const u = this.sky.u; u.uZenith.value.setRGB(0.006, 0.010, 0.040); u.uMid.value.setRGB(0.018, 0.024, 0.085); u.uHorizon.value.setRGB(0.075, 0.055, 0.11); u.uGlow.value.setRGB(0.2, 0.09, 0.05);
    u.uStars.value = 1; u.uDiscCol.value.setRGB(4.2, 4.3, 4.0); u.uHalo.value.setRGB(0.3, 0.34, 0.55); u.uMoonSize.value = 0.055; u.uMoonDir.value.set(...moonDir).normalize();
    this.sun.color.set(0xa9b8ff); this.sun.intensity = 0.9; this.hemi.color.set(0x3b4a86); this.hemi.groundColor.set(0x2a1810); this.hemi.intensity = 0.22;
    (this.S.fog as THREE.FogExp2).color.setRGB(0.022, 0.026, 0.07); (this.S.fog as THREE.FogExp2).density = 0.0042;
    this.kit.shared.uBlockCol.value.setRGB(1.0, 0.62, 0.3).multiplyScalar(1.45);
    this.shadow.dir.set(...moonDir).normalize();
  }
  sunset(sunDir: V3 = [0.2, 0.12, 0.97]) {
    const u = this.sky.u; u.uZenith.value.setRGB(0.05, 0.08, 0.22); u.uMid.value.setRGB(0.32, 0.22, 0.38); u.uHorizon.value.setRGB(1.6, 0.62, 0.3); u.uGlow.value.setRGB(0.9, 0.35, 0.12);
    u.uStars.value = 0.05; u.uDiscCol.value.setRGB(12, 8, 3.5); u.uHalo.value.setRGB(2.2, 0.9, 0.35); u.uMoonSize.value = 0.07; u.uMoonDir.value.set(...sunDir).normalize();
    this.sun.color.set(0xffb070); this.sun.intensity = 3.2; this.hemi.color.set(0x8a7aa8); this.hemi.groundColor.set(0x5a3020); this.hemi.intensity = 0.9;
    (this.S.fog as THREE.FogExp2).color.setRGB(0.55, 0.32, 0.25); (this.S.fog as THREE.FogExp2).density = 0.0055;
    this.kit.shared.uBlockCol.value.setRGB(1.0, 0.62, 0.3).multiplyScalar(0.9);
    this.shadow.dir.set(...sunDir).normalize();
  }
  day(sunDir: V3 = [0.35, 0.8, 0.45]) {
    const u = this.sky.u; u.uZenith.value.setRGB(0.18, 0.38, 0.9); u.uMid.value.setRGB(0.42, 0.62, 1.0); u.uHorizon.value.setRGB(0.85, 0.9, 1.0); u.uGlow.value.setRGB(0.2, 0.15, 0.1);
    u.uStars.value = 0; u.uDiscCol.value.setRGB(14, 13, 9); u.uHalo.value.setRGB(1.2, 1.1, 0.8); u.uMoonSize.value = 0.06; u.uMoonDir.value.set(...sunDir).normalize();
    this.sun.color.set(0xfff1dc); this.sun.intensity = 3.6; this.hemi.color.set(0xa8c8ff); this.hemi.groundColor.set(0x6a5a40); this.hemi.intensity = 1.3;
    (this.S.fog as THREE.FogExp2).color.setRGB(0.7, 0.8, 1.0); (this.S.fog as THREE.FogExp2).density = 0.003;
    this.kit.shared.uBlockCol.value.setRGB(1.0, 0.62, 0.3).multiplyScalar(0.6);
    this.shadow.dir.set(...sunDir).normalize();
  }
  underwater() {
    const u = this.sky.u; u.uZenith.value.setRGB(0.02, 0.25, 0.42); u.uMid.value.setRGB(0.02, 0.18, 0.32); u.uHorizon.value.setRGB(0.01, 0.1, 0.2); u.uGlow.value.setRGB(0, 0.05, 0.08);
    u.uStars.value = 0; u.uMoonK.value = 0.6; u.uDiscCol.value.setRGB(3, 4, 4); u.uHalo.value.setRGB(0.3, 0.8, 0.9); u.uMoonDir.value.set(0.1, 1, 0.2).normalize();
    this.sun.color.set(0x8fe0ff); this.sun.intensity = 2.0; this.hemi.color.set(0x4ac0e0); this.hemi.groundColor.set(0x0a2a3a); this.hemi.intensity = 1.0;
    (this.S.fog as THREE.FogExp2).color.setRGB(0.02, 0.16, 0.26); (this.S.fog as THREE.FogExp2).density = 0.022;
    this.kit.shared.uBlockCol.value.setRGB(0.6, 0.9, 1.0).multiplyScalar(1.2);
    this.shadow.dir.set(0.1, 1, 0.25).normalize();
  }

  // ---------------------------------------------------------------- worlds
  /** Static world: opaque + cutout meshes, tiled; returns the light field used. */
  addWorld(Wd: Grid, light: LightField | null, tile = 32) {
    this.occluders.push({ g: Wd, off: () => [0, 0, 0] });
    const opaque = (id: number) => !BLOCKS[id]!.cutout;
    for (const geo of meshTiled(Wd, tile, { light, constLight: light ? undefined : [15, 0], filter: (_x, _y, _z, id) => opaque(id) })) this.S.add(this.kit.mesh(geo));
    for (const geo of meshTiled(Wd, tile, { light, constLight: light ? undefined : [15, 0], filter: (_x, _y, _z, id) => !opaque(id) })) this.S.add(this.kit.mesh(geo, { cutout: true }));
  }
  /** Quick light field: sky by column, block light from sources; occupancy from the grid. */
  litField(Wd: Grid, lights: LightSrc[], region?: [number, number, number, number, number, number]) {
    const hm = new Map<number, number>(), ck = (x: number, z: number) => (x + 4096) * 8192 + (z + 4096);
    Wd.each((x, y, z, id) => { if (!BLOCKS[id]!.opaque) return; const k = ck(x, z), v = hm.get(k); if (v === undefined || y > v) hm.set(k, y); });
    const lf = new LightField((x, y, z) => { const id = Wd.get(x, y, z); return id !== 0 && BLOCKS[id]!.opaque; }, region ?? [0, 0, 0, 0, 0, 0], (x, z) => hm.get(ck(x, z)) ?? -1);
    lf.addLights(lights); this.light = lf;
    return lf;
  }
  /** Animated / moving model in its own local grid. */
  model(g: Grid, o: { anim?: (x: number, y: number, z: number, id: number) => BlockAnim | null; light?: LightField | null; lightOffset?: V3; constLight?: [number, number]; emis?: number; cull?: boolean; glow?: number } = {}) {
    const geo = meshGrid(g, { cull: o.cull ?? !o.anim, light: o.light ?? null, lightOffset: o.lightOffset, constLight: o.light ? undefined : (o.constLight ?? [15, 8]), anim: o.anim })!;
    const m = this.kit.mesh(geo, { anim: !!o.anim, emisGain: o.emis });
    if (o.glow !== undefined) m.userData.u.uGlowK.value = o.glow;
    return m;
  }

  // ---------------------------------------------------------------- characters
  addChar(c: Character, path: (t: number) => CharState) { this.chars.push({ c, path }); return c; }
  protected poseOf(st: CharState, t: number): Pose {
    switch (st.pose) {
      case 'sit': return POSES.sit(t);
      case 'stand': return POSES.stand(t);
      case 'run': return lerpPose(POSES.stand(t), POSES.run(st.ph, 1), Math.max(0.0001, st.k));
      case 'walk': return lerpPose(POSES.stand(t), POSES.run(st.ph, 0.45), Math.max(0.0001, st.k));
      case 'lookUp': return lerpPose(POSES.stand(t), POSES.lookUp(t), st.k);
      case 'read': return POSES.readLetter(t);
      case 'leap': return POSES.leap(st.k);
      case 'land': return POSES.crouchLand(st.k);
      case 'cheer': return lerpPose(POSES.stand(t), POSES.cartCheer(t), st.k);
      case 'ride': return lerpPose(POSES.cartSit(t), POSES.cartCheer(t), st.k);
      case 'fall': return { ...POSE0(), body: [0.2 * Math.sin(t * 3), 0, 0.3 * Math.sin(t * 2.2)], head: [-0.2, 0, 0], armR: [-2.6 + Math.sin(t * 7) * 0.3, 0, 0.9], armL: [-2.6 + Math.cos(t * 7) * 0.3, 0, -0.9], legR: [0.4 + Math.sin(t * 6) * 0.4, 0, 0.2], legL: [0.2 - Math.sin(t * 6) * 0.4, 0, -0.2], hip: 0 };
      case 'wave': { const p = POSES.stand(t); p.armR = [-2.8, 0, 0.3 + Math.sin(t * 9) * 0.35]; return p; }
      case 'dance': { const s = Math.sin(st.ph * Math.PI * 2); return { ...POSES.stand(t), body: [0.05, s * 0.25, s * 0.08], head: [-0.1, -s * 0.2, 0], armR: [-1.6 - s * 0.8, 0, 0.6], armL: [-1.6 + s * 0.8, 0, -0.6], legR: [s * 0.4, 0, 0], legL: [-s * 0.4, 0, 0], hip: -Math.abs(s) * 0.08 }; }
      default: return POSE0();
    }
  }
  protected poseChars(t: number) {
    for (const { c, path } of this.chars) {
      const st = path(t);
      c.pose(this.poseOf(st, t));
      c.place(new THREE.Vector3(st.x, st.y, st.z), st.yaw);
      if (c.scarfSegs.length) {
        const hist: THREE.Vector3[] = [];
        for (let i = 0; i <= 10; i++) { const k = path(t - i * 0.028); hist.push(new THREE.Vector3(k.x, k.y + 1.42, k.z)); }
        const vel = hist[0]!.clone().sub(hist[3]!).multiplyScalar(1 / 0.084);
        c.scarf(t, hist, vel.multiplyScalar(-1).add(new THREE.Vector3(0.6, 0.2, -0.4).multiplyScalar(2)));
      }
      const L = this.light;
      if (L) { const xi = Math.floor(st.x), yi = Math.floor(st.y + 1), zi = Math.floor(st.z); c.setLight(Math.max(0.5, L.skyAt(xi, yi, zi) / 15), Math.max(0.2, L.blkAt(xi, yi, zi) / 15)); }
      else c.setLight(1, 0.25);
    }
  }

  // ---------------------------------------------------------------- lyrics
  /** Build a full lyric line as voxel word models laid out in rows; words assemble on their measured onsets. */
  lyric(lineIdx: number, o: LyricOpts) {
    const L = this.lines[lineIdx]!; const yaw = o.yaw, R = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), N = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const Y = new THREE.Vector3(0, 1, 0);
    if (o.pitch) { const q = new THREE.Quaternion().setFromAxisAngle(R, -o.pitch); Y.applyQuaternion(q); N.applyQuaternion(q); }
    const basis = new THREE.Matrix4().makeBasis(R, Y, N);
    const quat = new THREE.Quaternion().setFromRotationMatrix(basis);
    let yOff = 0; const out: THREE.Mesh[] = [];
    o.rows.forEach((row, ri) => {
      const px = row.px, depth = row.depth ?? (px > 1 ? 3 : 2);
      const widths = row.words.map((i) => wordCells(L[i]!.text).width * px);
      const total = widths.reduce((a, b) => a + b, 0) + SPACE * px * (widths.length - 1);
      if (ri > 0) yOff -= (7 + (o.rowGap ?? 2)) * px;
      let x = -total / 2;
      row.words.forEach((wi, k) => {
        const w = L[wi]!, accent = o.accent?.includes(wi);
        const { grid } = wordGrid(w.text, px, depth, row.block ?? (accent ? BID.letter_accent! : BID.letter!));
        const width = widths[k]!, style = row.style ?? 'rise', lead = 0.045;
        const build = Math.min(0.22, Math.max(0.12, (w.end - w.start) * 0.6));
        const pos = new THREE.Vector3(...o.origin).addScaledVector(R, x).addScaledVector(Y, yOff).addScaledVector(N, -depth);
        const inv = new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(1, 1, 1)).invert();
        const srcL = o.src ? new THREE.Vector3(...o.src).applyMatrix4(inv) : null;
        const spans = letterSpans(w.text);
        const letterAt = (lx: number) => { const c = Math.floor(lx / px); let k2 = 0; spans.forEach((s, i) => { if (c >= s[0]) k2 = i; }); return k2; };
        const toL = o.exit?.to ? new THREE.Vector3(...o.exit.to).applyMatrix4(inv) : null;
        const anim = (lx: number, ly: number, lz: number): BlockAnim => {
          const col = lx / Math.max(1, width), h = ((lx * 13 + ly * 7 + lz * 3) % 11) / 11;
          const t0 = w.start - lead + col * 0.06 + h * 0.02;
          const ex = o.exit ? { tOut: o.exit.t + h * 0.08 + col * 0.05, outMode: o.exit.burst ? 1 : 2 } : {};
          if (style === 'stream' && srcL) return { t0: t0 - 0.16, dur: build + 0.18, mode: 2, src: [srcL.x + (h - 0.5) * 10, srcL.y + h * 6, srcL.z + (h - 0.5) * 10], seed: h + 0.01, ...ex };
          if (style === 'pop') return { t0: t0 + col * 0.04, dur: 0.24, mode: 3, seed: h + 0.01, ...ex };
          if (style === 'drop') return { t0: t0 - 0.05, dur: build + 0.06, mode: 1, src: [0, 9 + h * 4, 0], seed: h + 0.01, ...ex };
          if (style === 'solid') { const li = letterAt(lx); return { t0: w.start - lead + li * 0.035, dur: 0.3, mode: 4, src: [0, -7 * px, 0], seed: li * 1.7 + 0.01, ...ex }; }
          return { t0, dur: build + 0.08, mode: 1, src: [0, -6 - h * 3, 0], seed: h + 0.01, ...ex };
        };
        const m = this.model(grid, { anim, constLight: [15, 13], emis: accent ? 1.5 : 1.25, glow: style === 'stream' ? 0.8 : 0.35 });
        m.position.copy(pos); m.quaternion.copy(quat);
        if (toL) m.userData.u.uOutT.value.copy(toL);
        if (o.exit?.burst) { m.userData.u.uBurstO.value.set(width / 2, 3 * px, -6); m.userData.u.uBurstSpd.value = 9; }
        this.S.add(m); out.push(m);
        const center = pos.clone().addScaledVector(R, width / 2).addScaledVector(Y, 3.5 * px).addScaledVector(N, depth / 2);
        const pts: THREE.Vector3[] = []; let n = 0; grid.each((bx, by, bz) => { if (bz === depth - 1 && n++ % 3 === 0) pts.push(new THREE.Vector3(bx + 0.5, by + 0.5, bz + 1.02)); });
        const local = new THREE.Vector3(width / 2, 3.5 * px, depth / 2);
        this.words.push({ mesh: m, w, idx: wi, line: lineIdx, center, pts, exit: o.exit?.t ?? 1e9, local });
        // landing dust + sparks
        this.fx.burst([center.x, center.y - 3 * px, center.z], w.start, 14, KIND.SPARK, { speed: 7, spread: 1, life: 0.7, size: 0.1, col: [1, 0.8, 0.45], gain: 7 });
        x += width + SPACE * px;
      });
    });
    return out;
  }
  /** Camera look helper: eased centroid of the words already landing (no word-to-word jumps). */
  wordFocus(t: number, line: number, lead = 0.5, ease = 0.9): THREE.Vector3 | null {
    let wsum = 0; const c = new THREE.Vector3();
    for (const w of this.words) if (w.line === line) { const k = sm(w.w.start - lead, w.w.start - lead + ease, t); if (k > 0) { w.mesh.updateWorldMatrix(true, false); w.center.copy(w.local).applyMatrix4(w.mesh.matrixWorld); c.addScaledVector(w.center, k); wsum += k; } }
    return wsum > 0 ? c.multiplyScalar(1 / wsum) : null;
  }

  // ---------------------------------------------------------------- render
  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const r = this.ctx.renderer, t = f.t;
    this.kit.shared.uTime.value = t;
    this.fx.u.uTime.value = t;
    this.update(t);
    this.poseChars(t);
    const s = this.shot(t);
    // lyric guard: while a line is on screen, ease the look toward its words and open the lens so the whole line fits
    if (this.lyricGuard) {
      let best: number | null = null;
      for (const w of this.words) if (t > w.w.start - 0.3 && t < w.exit && w.mesh.visible) best = best === null ? w.line : Math.max(best, w.line);
      if (best !== null) {
        const f = this.wordFocus(t, best, 0.4, 0.8);
        if (f) {
          const k = this.lyricGuard;
          s.l = [s.l[0] + (f.x - s.l[0]) * k, s.l[1] + (f.y - s.l[1]) * k, s.l[2] + (f.z - s.l[2]) * k];
          let span = 0; for (const w of this.words) if (w.line === best) span = Math.max(span, w.center.distanceTo(f) + 6);
          const dist = Math.hypot(f.x - s.p[0], f.y - s.p[1], f.z - s.p[2]);
          const need = (2 * Math.atan(span / Math.max(1, dist)) * 180) / Math.PI / 1.5;
          s.fov = Math.min(84, Math.max(s.fov, need));
        }
      }
    }
    this.cam.position.set(...s.p); const roll = s.roll ?? 0; this.cam.up.set(Math.sin(roll), Math.cos(roll), 0); this.cam.lookAt(...s.l);
    let fov = s.fov;
    if (W / H < 1) { // vertical short: keep ~62% of the 16:9 horizontal coverage so lyrics and subjects stay in frame
      const h169 = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (16 / 9)), hv = h169 * 0.62;
      fov = (2 * Math.atan(Math.tan(hv / 2) / (W / H)) * 180) / Math.PI;
    }
    this.cam.aspect = W / H; this.cam.fov = fov; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    this.sky.update(t, this.cam);
    const c = this.shadow.center, e = this.shadow.ext;
    this.sun.target.position.copy(c); this.sun.position.copy(c).addScaledVector(this.shadow.dir, 200);
    const sc = this.sun.shadow.camera; sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 20; sc.far = 420; sc.updateProjectionMatrix();
    r.setRenderTarget(this.rtA); r.setClearColor(0x000000, 1); r.clear(true, true, true);
    r.render(this.S, this.cam);
    const dofTex = this.dof.render(r, this.rtA.texture, this.rtA.depthTexture!, { enabled: true, focusDistance: s.focus ?? 10, aperture: s.aperture ?? 4, maxRadius: 14, blades: 6, near: this.cam.near, far: this.cam.far, samples: 32 }, this.rtB);
    const g = this.grade.u;
    g.src!.value = dofTex; g.uSat!.value = s.sat ?? 1; g.uImpact!.value = s.impact ?? 0; g.uExpo!.value = s.expo ?? 1;
    (g.uTint!.value as THREE.Vector3).set(...(s.tint ?? [1, 1, 1]));
    this.grade.render(r, out);
    r.resetState();
    if ((globalThis as any).__lmcQA) (globalThis as any).__lmcText = this.textQA(t);
    return { hud: 0, frame: 0, metricReadout: 0, toneMap: 'agx', toneMapHue: 0.6, bloom: 0.55, bloomThreshold: 1.1, bloomRadius: 0.8, halation: 0.18, ca: 0.6, grain: 0.03, vignette: 0.34, ...(s.post ?? {}) };
  }
  /** Text QA: per visible word, fraction of its front-face points inside the frame and fraction hidden behind solid voxels. */
  textQA(t: number) {
    const res: { line: number; idx: number; text: string; inFrame: number; occluded: number }[] = [];
    const cp = this.cam.position, v = new THREE.Vector3(), d = new THREE.Vector3();
    for (const w of this.words) {
      if (t < w.w.start + 0.35 || t > w.exit - 0.05 || !w.mesh.visible) continue;
      let parentVis = true; w.mesh.traverseAncestors((a) => { if (!a.visible) parentVis = false; }); if (!parentVis) continue;
      w.mesh.updateMatrixWorld(true);
      let inF = 0, occ = 0;
      for (const p0 of w.pts) {
        v.copy(p0).applyMatrix4(w.mesh.matrixWorld);
        const q = v.clone().project(this.cam);
        if (q.z < 1 && Math.abs(q.x) <= 1 && Math.abs(q.y) <= 1) inF++;
        // DDA-ish march from the camera toward the point: any solid voxel of an occluder before the last 1.2 blocks = hidden
        d.copy(v).sub(cp); const L = d.length(); d.normalize();
        for (let s = 0.5; s < L - 1.2; s += 0.5) {
          const x = cp.x + d.x * s, y = cp.y + d.y * s, z = cp.z + d.z * s; let hit = false;
          for (const o of this.occluders) { const off = o.off(t); const id = o.g.get(Math.floor(x - off[0]), Math.floor(y - off[1]), Math.floor(z - off[2])); if (id && BLOCKS[id]!.opaque) { hit = true; break; } }
          if (hit) { occ++; break; }
        }
      }
      const cw = w.local.clone().applyMatrix4(w.mesh.matrixWorld);
      res.push({ line: w.line, idx: w.idx, text: w.w.text, inFrame: inF / Math.max(1, w.pts.length), occluded: occ / Math.max(1, w.pts.length), c: [+cw.x.toFixed(1), +cw.y.toFixed(1), +cw.z.toFixed(1)] } as any);
    }
    const ld = new THREE.Vector3(); this.cam.getWorldDirection(ld);
    return { t, cam: [cp.x, cp.y, cp.z], dir: [ld.x, ld.y, ld.z], chars: this.chars.map((c) => { const p = c.c.root.position; return [p.x, p.y, p.z]; }), words: res };
  }
  override dispose() {
    this.S.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); });
    this.rtA.dispose(); this.rtB.dispose(); this.dof.dispose(); this.grade?.dispose();
    this.kit.atlas.dispose(); this.kit.emis.dispose();
  }
}

/** Smooth camera key track (Hermite, velocity-continuous). */
export interface CamKey { t: number; p: V3; l: V3; fov: number; roll?: number }
export function camTrack(keys: CamKey[], t: number) {
  const n = keys.length;
  const ev = (get: (k: CamKey) => number) => {
    if (t <= keys[0]!.t) return get(keys[0]!);
    if (t >= keys[n - 1]!.t) return get(keys[n - 1]!);
    let i = 0; while (i < n - 2 && t > keys[i + 1]!.t) i++;
    const a = keys[i]!, b = keys[i + 1]!, h = b.t - a.t, u = (t - a.t) / h;
    const tan = (j: number) => { const p = keys[Math.max(0, j - 1)]!, q = keys[Math.min(n - 1, j + 1)]!; return (get(q) - get(p)) / Math.max(1e-6, q.t - p.t); };
    const m0 = (i === 0 ? 0 : tan(i)) * h, m1 = (i + 1 === n - 1 ? 0 : tan(i + 1)) * h;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * get(b) + (u3 - u2) * m1;
  };
  return { p: [ev((k) => k.p[0]), ev((k) => k.p[1]), ev((k) => k.p[2])] as V3, l: [ev((k) => k.l[0]), ev((k) => k.l[1]), ev((k) => k.l[2])] as V3, fov: ev((k) => k.fov), roll: ev((k) => k.roll ?? 0) };
}
/** Gentle handheld drift (low frequency only — smooth, never jerky). */
export function drift(t: number, amp = 0.04): V3 { return [Math.sin(t * 0.9 + 0.3) * amp, Math.sin(t * 0.7 + 1.1) * amp * 0.6, Math.sin(t * 0.8 + 2.3) * amp]; }
