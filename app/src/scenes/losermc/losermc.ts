// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// losermc — "Loser" intro (0 -> 18.29 s): inside the Clock of Now-or-Never (mechanism streams together on the
// first stab, gears tick on the riff, stair flights pop on the notes, the dial wakes, live hour-windows open,
// midnight freezes time) -> Kit breaks out through the dial ring by ring on the drum fill -> lands on the
// sky-viaduct over the night city -> the opening line rises as a monument; the last word lifts him into the sky.
import * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '../../engine/scene';
import { W, H, makeRT, FSPass } from '../../engine/gl';
import { DepthDoFPass } from '../../engine/dof';
import { BID, BLOCKS, isOpaque } from './lib/blocks';
import { Grid, LightField, meshGrid, meshTiled, type BlockAnim } from './lib/voxel';
import { VoxelKit } from './lib/vmat';
import { NightSky } from './lib/sky';
import { Character, POSES, lerpPose, POSE0, type Pose } from './lib/char';
import { Lanterns, Chains, SkyLanterns, mergeBoxes as mergeGeos } from './lib/props';
import { Particles, KIND } from './lib/fx';
import { wordGrid, wordCells, letterSpans, SPACE } from './lib/font';
import { M, TOWER as T, worldTime, kitAt, MON, MON_CX, KIT_E, MOON_DIR, LIFT, VIADUCT, helixStep, FLIGHTS } from './sets/layout';
import { buildTower, gearAngle, pendulumAngle, handAngles, dialShatter, stairFlightTime, GEARS, GEAR_VOX } from './sets/tower';
import { buildCity } from './sets/city';
import { camAt, setWordAnchors, type V3 as CV3 } from './sets/camera';

interface Word { text: string; start: number; end: number }
const V3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const sm = (a: number, b: number, t: number) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

const GRADE_FRAG = /* glsl */ `
uniform sampler2D src; uniform float uSat, uKeepRed, uFront, uImpact, uExpo; uniform vec2 uFrontC; uniform vec2 uAsp;
uniform vec3 uLift, uGain;
void main() {
  vec4 c = texture(src, vUv);
  vec3 col = c.rgb * uExpo;
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  // keep reds (scarf, heart seal) during the freeze
  float mx = max(col.r, max(col.g, col.b)), mn = min(col.r, min(col.g, col.b));
  float redness = smoothstep(0.25, 0.6, (col.r - max(col.g, col.b)) / max(mx, 1e-4)) * step(1e-4, mx - mn);
  float sat = mix(uSat, 1.0, redness * uKeepRed);
  // radial colour front (colour returns outward from the heart seal)
  float d = length((vUv - uFrontC) * uAsp);
  sat = max(sat, smoothstep(uFront, uFront - 0.08, d));
  vec3 grey = vec3(l) * vec3(0.92, 0.97, 1.12);
  col = mix(grey, col, sat);
  col = col * uGain + uLift;
  // impact frame: hard silhouette (dark subjects on a blown-out field)
  float s = smoothstep(0.32, 0.42, l);
  col = mix(col, mix(vec3(0.02, 0.0, 0.03), vec3(7.0, 6.2, 5.0), s), uImpact);
  fragColor = vec4(col, c.a);
}`;

const WIN_FRAG = /* glsl */ `
uniform sampler2D map; uniform float uOpen, uGain; varying vec2 vUv2;
void main() {
  vec2 q = vUv2 * 2.0 - 1.0; float r = length(q);
  float rad = uOpen;
  if (r > rad + 0.14) discard;
  vec3 view = texture(map, vec2(0.5) + q * (0.5 - 0.06 * r * r)).rgb;
  float vig = 1.0 - smoothstep(rad * 0.55, rad, r) * 0.55;
  vec3 col = view * vig * uGain;
  float ring = smoothstep(rad - 0.02, rad + 0.03, r) * (1.0 - smoothstep(rad + 0.08, rad + 0.14, r));
  col = mix(col, vec3(4.2, 3.0, 1.2), ring);
  if (r > rad + 0.03 && ring < 0.5) discard;
  gl_FragColor = vec4(col, 1.0);
}`;

export default class LoserMC extends Scene {
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(50, W / H, 0.06, 6000);
  private kit!: VoxelKit;
  private sky = new NightSky();
  private moon = new THREE.DirectionalLight(0xa9b8ff, 1.0);
  private hemi = new THREE.HemisphereLight(0x3b4a86, 0x2a1810, 0.55);
  private flood: THREE.SpotLight[] = [];
  private keyL = new THREE.SpotLight(0xffd6a0, 0, 26, 0.5, 0.7, 1.4);
  private rimL = new THREE.SpotLight(0x7fa8ff, 0, 30, 0.6, 0.7, 1.4);
  private fwLights: THREE.PointLight[] = [];
  private hero = new Character();
  private gears: { mesh: THREE.Mesh; pivot: THREE.Group; idx: number }[] = [];
  private pendulum = new THREE.Group();
  private handsIn: THREE.Group[] = []; private handsOut: THREE.Group[] = [];
  private dialMesh!: THREE.Mesh; private stairMesh!: THREE.Mesh;
  private words: { mesh: THREE.Mesh; w: Word; idx: number; row: number }[] = [];
  private lanternsIn!: Lanterns; private lanternsOut!: Lanterns;
  private skyL!: SkyLanterns;
  private fx = new Particles();
  private fxMesh!: THREE.Mesh;
  private shaft!: THREE.Mesh;
  private light!: LightField;
  private wins: { mesh: THREE.Mesh; rt: THREE.WebGLRenderTarget; cam: THREE.PerspectiveCamera; t: number; u: Record<string, THREE.IUniform> }[] = [];
  private rtA = makeRT(W, H, { depthTexture: true });
  private rtB = makeRT(W, H, { depthTexture: true });
  private dof = new DepthDoFPass();
  private grade!: FSPass;
  private fireworks: { at: [number, number, number]; t: number; col: [number, number, number] }[] = [];
  private animated: THREE.Mesh[] = [];

  override async init() {
    const r = this.ctx.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.kit = new VoxelKit();
    const S = this.scene;
    S.fog = new THREE.FogExp2(0x0c1024, 0.0045);
    // ---------------- lyrics (measured, user's text): line L0
    const lj = await (await fetch('data/losermc/lyrics.json')).json();
    const L0: Word[] = lj.lines[0].words.map((w: any) => ({ text: String(w.w), start: +w.start, end: +w.end }));
    L0[0]!.start = Math.min(L0[0]!.start, 12.72); // line-first word: steepest vocal rise (qa/l0_words.png)
    // ---------------- world
    const Wd = new Grid();
    const tower = buildTower(Wd);
    const city = buildCity(Wd);
    // occupancy for light = world + dial + stairs (final state)
    const occGrid = new Grid(); tower.dial.stamp(occGrid); tower.stairs.stamp(occGrid);
    const occ = (x: number, y: number, z: number) => isOpaque(Wd.get(x, y, z)) || isOpaque(occGrid.get(x, y, z));
    const hmap = new Map<number, number>();
    const ck = (x: number, z: number) => (x + 4096) * 8192 + (z + 4096);
    Wd.each((x, y, z, id) => { if (!isOpaque(id)) return; const k = ck(x, z); const v = hmap.get(k); if (v === undefined || y > v) hmap.set(k, y); });
    this.light = new LightField(occ, [-17, T.floorY, -17, 17, T.top, 18], (x, z) => hmap.get(ck(x, z)) ?? -1);
    this.light.addLights([...tower.lights, ...city.lights]);
    // static world meshes (opaque + cutout), tiled for culling
    const opaque = (id: number) => !BLOCKS[id]!.cutout;
    for (const geo of meshTiled(Wd, 32, { light: this.light, filter: (_x, _y, _z, id) => opaque(id) })) S.add(this.kit.mesh(geo));
    for (const geo of meshTiled(Wd, 48, { light: this.light, filter: (_x, _y, _z, id) => !opaque(id) })) S.add(this.kit.mesh(geo, { cutout: true }));
    // gears (rotating; stream-built on the first stab except the main wheel)
    GEARS.forEach((g, idx) => {
      const grid = tower.gears[idx]!.grid;
      const anim = (x: number, y: number, z: number): BlockAnim | null => {
        if (g.built) return null;
        const h1 = Math.sin((x * 12.9898 + y * 78.233 + z * 37.719 + idx * 4.1)) * 43758.5453; const h = h1 - Math.floor(h1);
        const d = Math.hypot(x, y) / (g.r * 2 + 3);
        return { t0: M.stab[0]! - 0.02 + d * 0.3 + h * 0.16 + idx * 0.022, dur: 0.6 + h * 0.3, mode: 2, src: [x * 3.0 + (h - 0.5) * 26, y * 3.0 + (h - 0.5) * 18, 30 + h * 26], seed: h + 0.01 };
      };
      const geo = meshGrid(grid, { cull: g.built, light: this.light, lightOffset: [g.cx + 0.25, g.cy + 0.25, g.z], lightScale: GEAR_VOX, anim: g.built ? undefined : anim })!;
      const mesh = this.kit.mesh(geo, { anim: !g.built });
      mesh.scale.setScalar(GEAR_VOX); mesh.position.set(-0.25, -0.25, 0);
      mesh.userData.u.uGlowK.value = 0.6;
      const pivot = new THREE.Group(); pivot.position.set(g.cx + 0.5, g.cy + 0.5, g.z); pivot.add(mesh); S.add(pivot);
      this.gears.push({ mesh, pivot, idx }); if (!g.built) this.animated.push(mesh);
    });
    // pendulum
    { const geo = meshGrid(tower.pendulum, { light: this.light, lightOffset: [T.pendulum.px, T.pendulum.py, T.pendulum.pz] })!; const m = this.kit.mesh(geo); m.position.set(-0.5, -0.5, -0.5); this.pendulum.add(m); this.pendulum.position.set(T.pendulum.px + 0.5, T.pendulum.py + 0.5, T.pendulum.pz + 0.5); S.add(this.pendulum); }
    // hands (inner silhouettes at z = 12..13, outer at z = 18)
    const handMesh = (g: Grid, z: number, out: THREE.Group[], inner: boolean) => {
      const geo = meshGrid(g, { light: this.light, lightOffset: [T.dial.cx, T.dial.cy, z], anim: inner ? () => ({ t0: 0, dur: 0, mode: 0, tOut: M.fill[4]!, outMode: 1 }) : undefined })!;
      const m = this.kit.mesh(geo, { anim: inner }); m.position.set(-0.5, -0.5, -0.5);
      if (inner) { const u = m.userData.u; u.uBurstO.value.set(0, 0, -6); u.uBurstSpd.value = 9; this.animated.push(m); }
      const p = new THREE.Group(); p.position.set(T.dial.cx + 0.5, T.dial.cy + 0.5, z + 0.5); p.add(m); S.add(p); out.push(p);
    };
    handMesh(tower.hands.inner[0], 12, this.handsIn, true); handMesh(tower.hands.inner[1], 12.6, this.handsIn, true);
    handMesh(tower.hands.outer[0], 18, this.handsOut, false); handMesh(tower.hands.outer[1], 18.6, this.handsOut, false);
    // dial: shatters ring by ring on the fill hits
    {
      const geo = meshGrid(tower.dial, { cull: false, light: this.light, anim: (x, y) => { const s = dialShatter(x, y); return s === null ? null : { t0: 0, dur: 0, mode: 0, tOut: s, outMode: 1, seed: ((x * 31 + y * 17) % 97) / 97 + 0.01 }; } })!;
      this.dialMesh = this.kit.mesh(geo, { anim: true, emisGain: 0.9 });
      const u = this.dialMesh.userData.u; u.uBurstO.value.set(T.hole.cx + 0.5, T.hole.cy + 0.5, 6); u.uBurstSpd.value = 12; u.uGlowK.value = 0.1; u.uBurstDrag.value = 0.3; u.uBurstG.value = 16;
      S.add(this.dialMesh); this.animated.push(this.dialMesh);
    }
    // stairs: flights pop on run B
    {
      const geo = meshGrid(tower.stairs, { cull: false, light: this.light, anim: (x, y, z) => ({ t0: stairFlightTime(x, z, y) - 0.03 + ((x * 7 + z * 3) % 5) * 0.012, dur: 0.32, mode: 3 }) })!;
      this.stairMesh = this.kit.mesh(geo, { anim: true }); this.stairMesh.userData.u.uGlowK.value = 0.0; S.add(this.stairMesh); this.animated.push(this.stairMesh);
    }
    // ---------------- lyric monument: words rise / stream on their measured onsets (2-3 frames early)
    const rowWords = MON.rows.map((row) => row.words.map((i) => L0[i]!.text));
    MON.rows.forEach((row, ri) => {
      const widths = row.words.map((i) => wordCells(L0[i]!.text).width * row.px);
      const total = widths.reduce((a, b) => a + b, 0) + SPACE * row.px * (widths.length - 1);
      let ox = MON_CX + Math.floor(total / 2);
      row.words.forEach((wi, k) => {
        const w = L0[wi]!, accent = MON.accent.includes(wi);
        const { grid } = wordGrid(w.text, row.px, row.depth, accent ? BID.letter_accent! : BID.letter!);
        const lead = 0.045, build = Math.min(0.22, Math.max(0.12, (w.end - w.start) * 0.6));
        const style = ri === 3 ? 'rise' : ri === 2 ? 'pop' : 'stream';
        const width = widths[k]!;
        const anim = (x: number, y: number, z: number): BlockAnim => {
          const col = x / Math.max(1, width), h = ((x * 13 + y * 7 + z * 3) % 11) / 11;
          const tIn = w.start - lead + col * 0.06 + h * 0.02;
          const exit = ri === 3 ? 1e6 : M.end - 0.1 + h * 0.05 - (ri * 0.02);
          if (style === 'rise') { const li = letterAt(x); return { t0: w.start - lead + li * 0.035, dur: LIFT.dur, mode: 4, src: [0, -LIFT.drop, 0], tOut: exit, outMode: 2, seed: li * 1.7 + 0.01 }; }
          if (style === 'pop') return { t0: tIn + col * 0.05, dur: 0.24, mode: 3, tOut: exit, outMode: 2, seed: h + 0.01 };
          // light-streams rising out of the streets below the plaza (model space: y up, local -z = world +z)
          return { t0: tIn - 0.16 + col * 0.03, dur: build + 0.18, mode: 2, src: [x * 0.7 - 6 + h * 12, -row.base + 2 + h * 6, 14 + h * 30], tOut: exit, outMode: 2, seed: h + 0.01 };
        };
        const spans = letterSpans(w.text);
        const letterAt = (lx: number) => { const c = Math.floor(lx / row.px); let k2 = 0; spans.forEach((sp2, i) => { if (c >= sp2[0]) k2 = i; }); return k2; };
        if (ri === 3) { const e2 = [...w.text].map((ch, i) => (ch === 'e' ? i : -1)).filter((i) => i >= 0)[1] ?? 3; LIFT.t0 = w.start - lead + e2 * 0.035; }
        const geo = meshGrid(grid, { cull: false, light: null, constLight: [15, 13], anim })!;
        const m = this.kit.mesh(geo, { anim: true, emisGain: accent ? 1.5 : 1.25 });
        m.userData.u.uGlowK.value = style === 'stream' ? 0.8 : 0.35;
        m.rotation.y = Math.PI; m.position.set(ox, row.base, row.z + row.depth);
        m.userData.u.uOutT.value.set(ox - 1, 54.5 - row.base, row.z + row.depth - 47.5); // = paper-plane assembly point (1, 54.5, 47.5) in this word's local frame
        S.add(m); this.animated.push(m); this.words.push({ mesh: m, w, idx: wi, row: ri });
        // Kit stands on the 2nd 'e' of the last word: verify the font geometry puts it on KIT_E.x
        if (ri === 3) {
          const sp = letterSpans(w.text); const e2 = sp.filter((_s, i) => w.text[i] === 'e')[1];
          if (e2) { const cx = ox - (e2[0] + e2[1] / 2) * row.px; if (Math.abs(cx - KIT_E.x) > 0.6) console.warn('[losermc] KIT_E mismatch', cx, KIT_E.x); }
        }
        // dust bursts where each word lands
        const base: [number, number, number] = [ox - width / 2, row.base + 0.3, row.z - 0.5];
        this.fx.burst(base, w.start, 26, KIND.PUFF, { speed: 6, dir: [0, 0.4, -1], spread: 0.8, life: 1.2, size: 0.7, col: [0.55, 0.5, 0.48], gain: 0.5 });
        this.fx.burst([base[0], row.base + 4, row.z - 0.6], w.start + 0.02, 30, KIND.SPARK, { speed: 9, dir: [0, 0.6, -1], spread: 0.9, life: 0.8, size: 0.12, col: [1, 0.75, 0.4], gain: 9 });
        ox -= width + SPACE * row.px;
      });
    });
    void rowWords;
    setWordAnchors(this.words.map((wd) => { const b = new THREE.Box3().setFromObject(wd.mesh); const c = b.getCenter(new THREE.Vector3()); return { t: wd.w.start, p: [c.x, c.y, c.z] as CV3 }; }));
    // ---------------- props
    this.lanternsIn = new Lanterns(tower.lanterns); S.add(this.lanternsIn.mesh);
    this.lanternsOut = new Lanterns(city.lanterns); S.add(this.lanternsOut.mesh);
    S.add(new Chains(tower.chains).mesh);
    this.skyL = new SkyLanterns(520, { x0: -160, x1: 170, z0: 30, z1: 260, y0: -10, y1: 90 }); S.add(this.skyL.mesh);
    // ---------------- Kit
    this.hero.addTo(S);
    // ---------------- particles
    this.fx.dust(700, [-13, 17, -13, 13, 69, 13], [1.0, 0.86, 0.62], 0.9, 0.045);
    this.fx.dust(360, [-7, 44, -11, 7, 64, 14], [0.75, 0.85, 1.2], 1.6, 0.04);
    GEARS.forEach((g) => { for (const tk of [...g.ticks, ...M.stab.slice(0, 3)]) this.fx.burst([g.cx + 0.5 + g.r * 0.7, g.cy + 0.5 + g.r * 0.7, g.z + 2.2], tk, g.ticks.includes(tk) ? 34 : 12, KIND.SPARK, { speed: 7, dir: [0.3, 0.7, 1], spread: 0.6, life: 0.7, size: 0.09, col: [1, 0.7, 0.3], gain: 10 }); });
    FLIGHTS.forEach((fl, i) => { for (const k of fl) { const s = helixStep(k); this.fx.burst([s.x, s.top - 0.2, s.z], M.runB[i]!, 18, KIND.PUFF, { speed: 2.5, dir: [0, 1, 0], spread: 0.9, life: 0.9, size: 0.35, col: [0.75, 0.62, 0.45], gain: 0.45 }); this.fx.burst([s.x, s.top, s.z], M.runB[i]!, 10, KIND.SPARK, { speed: 4, spread: 1, life: 0.5, size: 0.06, col: [1, 0.8, 0.5], gain: 8 }); } });
    for (let z = -5; z <= 13; z += 1.5) this.fx.burst([0.5, T.gantry.y + 1.1, z], M.stab[2]! + (z + 1) * 0.035, 6, KIND.PUFF, { speed: 2, dir: [0, 1, 0], spread: 1, life: 0.8, size: 0.3, col: [0.6, 0.5, 0.4], gain: 0.4 });
    M.fill.forEach((ft, k) => { const rr = (k + 0.5) * T.hole.ring; for (let a = 0; a < 6; a++) { const th = a * 1.047 + k; this.fx.burst([T.hole.cx + 0.5 + Math.cos(th) * rr, T.hole.cy + 0.5 + Math.sin(th) * rr, 16.8], ft, 14, KIND.SHARD, { speed: 11, dir: [0, 0.2, 1], spread: 0.55, life: 1.6, size: 0.1, col: [1, 0.9, 0.7], gain: 1.6 }); } });
    this.fx.burst([0.5, VIADUCT.y + 1.2, 19.6], M.drop, 70, KIND.PUFF, { speed: 7, dir: [0, 0.3, 0], spread: 1, life: 1.4, size: 0.8, col: [0.55, 0.52, 0.5], gain: 0.55 });
    // fireworks over the city on the drop / bar 5 / the hook
    const FW: [number, number, number, number][] = [[M.drop, -40, 92, 150], [M.drop + 0.05, 55, 98, 170], [M.drop + 0.1, 10, 112, 210], [13.95, -70, 86, 190], [14.67, 80, 92, 160], [M.bar5, -10, 104, 180], [15.75, 60, 110, 150], [16.31, -30, 120, 170], [16.31, 40, 116, 175], [16.85, 0, 128, 200], [17.35, -75, 100, 150], [17.6, 85, 108, 190], [17.89, 20, 122, 160]];
    const COLS: [number, number, number][] = [[1, 0.35, 0.6], [1, 0.8, 0.3], [0.4, 0.8, 1], [1, 0.25, 0.25], [0.8, 0.5, 1], [1, 0.95, 0.75]];
    FW.forEach(([t0, x, y, z], i) => { const col = COLS[i % COLS.length]!; this.fx.firework([x * 0.8, 4, z - 10], [x, y, z], t0, col, 170, 18 + (i % 3) * 3); this.fireworks.push({ at: [x, y, z], t: t0, col }); });
    // cherry petals drifting over the plaza
    this.fx.dust(500, [-30, 40, 40, 52, 70, 84], [1.0, 0.55, 0.75], 0.5, 0.1);
    this.fxMesh = this.fx.build(); S.add(this.fxMesh);
    // ---------------- moonbeam shaft through the crack (additive volume with dust shimmer)
    {
      const md = V3(MOON_DIR).normalize(), len = 34;
      // three crossed light cards around the beam axis (local -z), additive, soft across and fading at the ends
      const cards: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 3; i++) { const p = new THREE.PlaneGeometry(4.2, len); p.rotateX(Math.PI / 2); p.rotateZ((i * Math.PI) / 3); p.translate(0, 0, -len / 2); cards.push(p); }
      const g = mergeGeos(cards);
      const mat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: `varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float uTime, uK; varying vec2 vU; varying vec3 vP;
          void main(){ float x = abs(vU.x * 2.0 - 1.0); float e = pow(1.0 - smoothstep(0.0, 1.0, x), 1.6); float along = 1.0 - vU.y;
            float n = 0.7 + 0.3 * sin(vP.z * 1.3 + uTime * 0.7) * sin(vP.x * 2.3 - uTime * 0.5 + vP.y * 1.7);
            gl_FragColor = vec4(vec3(0.42, 0.55, 1.0) * e * n * smoothstep(0.0, 0.08, along) * (1.0 - 0.55 * along) * 0.09 * uK, 1.0); }`,
      });
      this.shaft = new THREE.Mesh(g, mat);
      this.shaft.position.set(-5.5, 64.5, 17);
      this.shaft.lookAt(this.shaft.position.clone().add(md));
      this.fx.u.uBeamO.value.set(-5.5, 64.5, 17); this.fx.u.uBeamD.value.copy(md).multiplyScalar(-1);
      this.shaft.frustumCulled = false; S.add(this.shaft);
    }
    // ---------------- lights
    S.add(this.sky.group);
    this.sky.u.uMoonDir.value.copy(V3(MOON_DIR).normalize());
    this.moon.castShadow = true; this.moon.shadow.mapSize.set(4096, 4096); this.moon.shadow.bias = -0.0004; this.moon.shadow.normalBias = 0.03;
    S.add(this.moon, this.moon.target, this.hemi);
    for (const [x, z] of [[-14, 26], [14, 26], [0, 30]] as const) {
      const sp = new THREE.SpotLight(0xffc27a, 900, 90, 0.42, 0.6, 1.6); sp.position.set(x, 2, z); sp.target.position.set(x * 0.3, 70, 17); S.add(sp, sp.target); this.flood.push(sp);
    }
    for (let i = 0; i < 3; i++) { const pl = new THREE.PointLight(0xffffff, 0, 170, 1.4); S.add(pl); this.fwLights.push(pl); }
    S.add(this.keyL, this.keyL.target, this.rimL, this.rimL.target);
    // ---------------- live hour-windows (IX, X, XI, XII): other places in the city, rendered live
    const views: [number[], number[]][] = [[[54.5, 4.2, 12], [54.5, 6, 140]], [[70, 58, -30], [10, 22, 120]], [[2.5, 3.5, 28], [2.5, 26, 34]], [[-60, 70, -10], [-110, 80, 120]]];
    [9, 10, 11, 12].forEach((hr, i) => {
      const rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, depthBuffer: true });
      const cam = new THREE.PerspectiveCamera(58, 1, 0.2, 2000); cam.position.copy(V3(views[i]![0]!)); cam.lookAt(V3(views[i]![1]!));
      const u = { map: { value: rt.texture }, uOpen: { value: 0 }, uGain: { value: 1.6 } };
      const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `varying vec2 vUv2; void main(){ vUv2 = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`, fragmentShader: WIN_FRAG, side: THREE.DoubleSide });
      const a = (hr % 12) * Math.PI / 6, rr = 8.5;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), mat);
      mesh.position.set(T.dial.cx + 0.5 + Math.sin(a) * rr, T.dial.cy + 0.5 + Math.cos(a) * rr, 13.93);
      mesh.rotation.y = Math.PI; mesh.frustumCulled = false; S.add(mesh);
      this.wins.push({ mesh, rt, cam, t: M.runC[i]!, u });
    });
    this.grade = new FSPass(GRADE_FRAG, { src: { value: null }, uSat: { value: 1 }, uKeepRed: { value: 0 }, uFront: { value: 9 }, uFrontC: { value: new THREE.Vector2(0.5, 0.5) }, uAsp: { value: new THREE.Vector2(W / H, 1) }, uImpact: { value: 0 }, uExpo: { value: 1 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) } });
    (window as any).__losermc = { kitAt, camAt, words: this.words.map((w) => ({ idx: w.idx, start: w.w.start, row: w.row })) };
  }

  private poseKit(t: number) {
    const k = kitAt(t), w = worldTime(t);
    let p: Pose;
    switch (k.pose) {
      case 'sit': p = lerpPose(POSES.sit(w), { ...POSES.sit(w), head: [-0.55, 0.1, 0] }, k.k); break;
      case 'standUp': p = lerpPose(POSES.sit(w), POSES.stand(w), k.k); break;
      case 'climb': p = POSES.climb(k.ph); break;
      case 'run': p = lerpPose(POSES.stand(w), POSES.run(k.ph, 1), Math.max(0.0001, k.k)); break;
      case 'walk': p = lerpPose(POSES.lookUp(w), POSES.run(k.ph, 0.45), k.k); break;
      case 'lookUp': p = lerpPose(POSES.stand(w), POSES.lookUp(w), k.k); break;
      case 'hesitate': p = lerpPose(lerpPose(POSES.lookUp(w), { ...POSES.lookUp(w), body: [-0.15, 0, 0], armR: [-0.4, 0, 0.5], armL: [-0.4, 0, -0.5] }, k.k), POSES.readLetter(w), k.ph); break;
      case 'leap': p = POSES.leap(k.k); break;
      case 'land': p = POSES.crouchLand(k.k); break;
      case 'ride': p = lerpPose(POSES.run(15.9 * 2.75, 0.4), POSES.crouchLand(0.8), k.k); break;
      case 'cheer': p = lerpPose(POSES.crouchLand(0.8), POSES.cartCheer(t), k.k); break;
      default: p = POSE0();
    }
    this.hero.pose(p);
    this.hero.place(new THREE.Vector3(k.x, k.y, k.z), k.yaw);
    // scarf: neck history from the closed-form path
    const hist: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) { const kk = kitAt(t - i * 0.028); hist.push(new THREE.Vector3(kk.x, kk.y + 1.42, kk.z)); }
    const vel = hist[0]!.clone().sub(hist[3]!).multiplyScalar(1 / 0.084);
    const wind = vel.multiplyScalar(-1).add(new THREE.Vector3(0.6, 0.2, -0.4).multiplyScalar(t > 12.4 ? 3 : 0.4));
    const frozen = t > M.stop[0]! && t < M.stop[1]!;
    this.hero.scarf(w, hist, wind, frozen);
    // light at Kit
    const xi = Math.floor(k.x), yi = Math.floor(k.y + 1), zi = Math.floor(k.z);
    const sky = this.light.skyAt(xi, yi, zi) / 15;
    const [dl, dt] = this.light.dynAt(xi, yi, zi);
    const blk = Math.max(this.light.blkAt(xi, yi, zi), dl * sm(dt, dt + 0.12, t)) / 15;
    this.hero.setLight(Math.max(sky, t > M.drop ? 0.8 : 0.1), Math.max(blk, 0.25));
    this.hero.letterMat.emissiveIntensity = 2.2 * sm(16.85, 17.3, t) + 0.6 * Math.exp(-Math.max(0, t - M.stop[1]!) * 3) * (t > M.stop[1]! ? 1 : 0);
  }

  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const r = this.ctx.renderer, t = f.t, w = worldTime(t);
    this.kit.shared.uTime.value = t;
    // ---- camera
    const c = camAt(t);
    this.cam.position.set(...c.p); this.cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); this.cam.lookAt(...c.l);
    this.cam.fov = c.fov; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    // ---- clock mechanism (world time: freezes during the stop)
    this.kit.shared.uTime.value = t;
    for (const g of this.gears) g.pivot.rotation.z = gearAngle(GEARS[g.idx]!, w, g.idx);
    this.pendulum.rotation.z = pendulumAngle(w);
    const ha = handAngles(w);
    // inner hands seen from inside: clockwise-from-outside => rotate negatively around +z when viewed from -z
    this.handsIn[0]!.rotation.z = -ha.m; this.handsIn[1]!.rotation.z = -ha.h;
    this.handsOut[0]!.rotation.z = -ha.m; this.handsOut[1]!.rotation.z = -ha.h;
    // dial wakes on the first stab
    const dialOn = 0.05 + 0.95 * sm(M.stab[0]!, M.stab[0]! + 0.5, t);
    (this.dialMesh.userData.u.uEmisGain as { value: number }).value = 0.9 * dialOn * (1 + 0.5 * Math.exp(-Math.max(0, t - M.stab[2]!) * 4) * (t > M.stab[2]! ? 1 : 0));
    // shockwave through the gantry planks? (static mesh) -> stairs/dial carry their own; landing wave on the words is not needed
    // ---- props / fx clocks
    this.lanternsIn.u.uTime.value = w; this.lanternsOut.u.uTime.value = w;
    this.skyL.u.uTime.value = w; this.fx.u.uTime.value = w;
    (this.shaft.material as THREE.ShaderMaterial).uniforms.uTime!.value = w;
    (this.shaft.material as THREE.ShaderMaterial).uniforms.uK!.value = (2.2 - sm(1.2, 2.6, t) * 1.3) * (t < M.drop ? 1 : 0);
    this.sky.update(w, this.cam);
    // ---- Kit
    this.poseKit(t);
    // ---- lights: interior vs exterior; shadow box follows the shot
    const inside = t < 12.45;
    const md = V3(MOON_DIR).normalize();
    const focusC = inside ? new THREE.Vector3(0, 44, 0) : new THREE.Vector3(6, 45, 40);
    this.moon.target.position.copy(focusC); this.moon.position.copy(focusC).addScaledVector(md, 160);
    const sc = this.moon.shadow.camera, sext = inside ? 30 : 58;
    sc.left = -sext; sc.right = sext; sc.top = sext; sc.bottom = -sext; sc.near = 20; sc.far = 340; sc.updateProjectionMatrix();
    this.moon.intensity = inside ? 3.2 : 0.9;
    this.kit.shared.uBlockCol.value.setRGB(1.0, 0.62, 0.3).multiplyScalar(inside ? 2.2 : 1.45);
    this.fx.u.uBeamK.value = inside ? 1 - sm(1.2, 2.4, t) * 0.7 : 0;
    this.hemi.intensity = inside ? 0.05 + 0.08 * sm(0.86, 1.6, t) : 0.22;
    for (const s of this.flood) s.intensity = inside ? 0 : 900;
    // key + rim on Kit outside (stage light beyond MC: he must read against the glowing letters)
    { const k = kitAt(t), kp = new THREE.Vector3(k.x, k.y + 1.1, k.z), toCam = this.cam.position.clone().sub(kp).normalize();
      this.keyL.position.copy(kp).addScaledVector(toCam, 7).add(new THREE.Vector3(0, 4, 0)); this.keyL.target.position.copy(kp);
      this.rimL.position.copy(kp).addScaledVector(toCam, -6).add(new THREE.Vector3(0, 5, 0)); this.rimL.target.position.copy(kp);
      const on = sm(12.45, 12.8, t); this.keyL.intensity = 70 * on; this.rimL.intensity = 110 * on; this.keyL.updateMatrixWorld(); this.keyL.target.updateMatrixWorld(); this.rimL.target.updateMatrixWorld(); }
    // fireworks flash lights
    let li = 0;
    for (const fw of this.fireworks) { const d = w - fw.t; if (d > 0 && d < 1.6 && li < this.fwLights.length) { const pl = this.fwLights[li++]!; pl.position.set(...fw.at); pl.color.setRGB(...fw.col); pl.intensity = 7000 * Math.exp(-d * 2.6); } }
    for (; li < this.fwLights.length; li++) this.fwLights[li]!.intensity = 0;
    (this.scene.fog as THREE.FogExp2).density = inside ? 0.012 : 0.0042;
    (this.scene.fog as THREE.FogExp2).color.setRGB(inside ? 0.02 : 0.022, inside ? 0.018 : 0.026, inside ? 0.03 : 0.07);
    // ---- live hour-windows
    const winVis = t > 7.3 && t < 10.0;
    for (const wv of this.wins) {
      const open = sm(wv.t - 0.04, wv.t + 0.18, t); const ov = open + 0.12 * Math.sin(Math.min(1, Math.max(0, (t - wv.t) / 0.35)) * Math.PI) * open;
      wv.u.uOpen!.value = Math.min(0.92, ov * 0.85);
      wv.mesh.visible = winVis && open > 0.001 && t < M.fill[0]!;
      if (wv.mesh.visible) {
        for (const o of this.wins) o.mesh.visible = false;
        this.sky.update(w, wv.cam);
        const fog = this.scene.fog as THREE.FogExp2, fd = fog.density, hi = this.hemi.intensity, fc = fog.color.clone();
        fog.density = 0.0042; fog.color.setRGB(0.022, 0.026, 0.07); this.hemi.intensity = 0.22; for (const s2 of this.flood) s2.intensity = 900;
        r.setRenderTarget(wv.rt); r.setClearColor(0x000000, 1); r.clear(); r.render(this.scene, wv.cam);
        fog.density = fd; fog.color.copy(fc); this.hemi.intensity = hi; for (const s2 of this.flood) s2.intensity = 0;
        for (const o of this.wins) o.mesh.visible = winVis && sm(o.t - 0.04, o.t + 0.18, t) > 0.001;
        this.sky.update(w, this.cam);
      }
    }
    // ---- main render -> DOF -> grade -> out
    r.setRenderTarget(this.rtA); r.setClearColor(0x000000, 1); r.clear(true, true, true);
    r.render(this.scene, this.cam);
    const dofTex = this.dof.render(r, this.rtA.texture, this.rtA.depthTexture!, { enabled: true, focusDistance: c.focus, aperture: c.aperture, maxRadius: 14, blades: 6, near: this.cam.near, far: this.cam.far, samples: 32 }, this.rtB);
    const g = this.grade.u;
    g.src!.value = dofTex;
    const fz = sm(10.0, 10.05, t) * (1 - sm(M.stop[1]!, M.stop[1]! + 0.02, t));
    g.uSat!.value = 1 - 0.92 * fz;
    g.uKeepRed!.value = fz;
    // colour front from the heart seal at the re-entry
    const front = t > M.stop[1]! - 0.001 && t < M.stop[1]! + 0.4 ? (t - M.stop[1]!) * 4.5 : 9;
    if (t > 9.9 && t < M.stop[1]! + 0.45) { const sp = new THREE.Vector3(); this.hero.letter.getWorldPosition(sp); sp.project(this.cam); (g.uFrontC!.value as THREE.Vector2).set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5); }
    g.uFront!.value = t >= M.stop[1]! ? front : (t > 10.0 ? -1 : 9);
    if (t > 10.0 && t < M.stop[1]!) g.uSat!.value = 0.08;
    const imp = t > M.stab[3]! - 0.001 && t < M.stab[3]! + 2 / 30 ? 1 : 0;
    g.uImpact!.value = imp;
    // per-section grade: warm interior, teal-magenta night city
    const ext = sm(12.4, 12.7, t);
    (g.uGain!.value as THREE.Vector3).set(1.0 + 0.04 * ext, 1.0 - 0.02 * ext, 1.0 + 0.06 * ext);
    (g.uLift!.value as THREE.Vector3).set(0.002 * ext, 0.0, 0.006 * ext);
    g.uExpo!.value = inside ? 1.0 : 1.05;
    this.grade.render(r, out);
    r.resetState();
    // ---- post: god rays from the dial / moon, bloom, grain
    const post: PostOverrides = {
      hud: 0, frame: 0, metricReadout: 0, toneMap: 'agx', toneMapHue: 0.6, bloom: 0.55, bloomThreshold: 1.1, bloomRadius: 0.8, halation: 0.18, ca: 0.6, grain: 0.03, vignette: 0.34,
      fade: 1 - sm(0.0, 0.35, t), flash: Math.exp(-Math.max(0, t - M.stab[0]!) * 9) * (t > M.stab[0]! ? 0.25 : 0) + (t > M.drop ? Math.exp(-(t - M.drop) * 7) * 0.35 : 0) + (t > M.stab[2]! ? Math.exp(-(t - M.stab[2]!) * 8) * 0.15 : 0),
      volumetric: 0, volumetricSteps: 48, volumetricJitter: 1, volumetricDecay: 0.95,
    };
    if (imp) { post.bloom = 0.05; post.flash = 0; post.halation = 0; post.vignette = 0.1; }
    const rayFrom = inside && t > 6.6 ? new THREE.Vector3(0.5, 50.5, 15.5) : !inside ? new THREE.Vector3().copy(this.cam.position).addScaledVector(md, 500) : null;
    if (rayFrom) {
      const s = rayFrom.clone().project(this.cam);
      const front2 = rayFrom.clone().sub(this.cam.position).dot(this.cam.getWorldDirection(new THREE.Vector3())) > 0;
      if (front2 && Math.abs(s.x) < 1.4 && Math.abs(s.y) < 1.4) { post.volumetricLightPos = [s.x * 0.5 + 0.5, s.y * 0.5 + 0.5]; post.volumetric = inside ? 0.16 * sm(6.62, 7.0, t) * (1 - fz) * (1 - sm(9.6, 9.9, t) * 0.5) : 0.0; }
    }
    return post;
  }

  override dispose() {
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); });
    this.rtA.dispose(); this.rtB.dispose(); this.dof.dispose(); this.grade.dispose();
    for (const wv of this.wins) wv.rt.dispose();
    this.kit.atlas.dispose(); this.kit.emis.dispose();
  }
}
