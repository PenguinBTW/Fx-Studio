// VoxelStage: engine Scene base for voxel worlds. Owns the shared voxel uniforms + materials, sky, sun / moon
// directional light (shadow frustum fitted per shot), hemisphere ambient, fog, particles, flights, rigid pieces,
// characters and nests. Renders straight into the engine's output target (with depth) and returns PostOverrides so the
// engine post does tone map, bloom, volumetric god rays (at the projected sun) and physical depth DoF.
// Subclasses implement build() (compose worlds) and shot(t) (camera + per-shot post); world state is a pure f(t).
import * as THREE from 'three';
import { Scene, type Frame, type PostOverrides } from '../../scene';
import { W, H } from '../../gl';
import { VoxelAtlas } from './atlas';
import { VoxelUniforms, VoxelMaterials } from './material';
import { VoxelChunks, type ChunkGroupOpts } from './chunks';
import { FlightBatch } from './flights';
import { VoxelSky } from './sky';
import { VoxelParticles } from './particles';
import { type Look, lerpLook } from './looks';
import { Doodles } from './doodle';
import { meshGrid, type MeshOpts } from '../core/mesh';
import type { Grid } from '../core/grid';
import type { Flight } from '../core/choreo';
import { type Pose, type V3 } from '../core/math';

export interface Shot {
  p: V3; l: V3; fov: number; roll?: number;
  /** focus distance (world units, default |l - p|) and aperture (px, 0 = no DoF) */
  focus?: number; aperture?: number;
  /** shadow frustum centre + half extent (default: look point, 80) */
  shadowAt?: V3; shadowExt?: number;
  post?: PostOverrides;
  near?: number; far?: number;
}
export interface Piece { group: THREE.Group; pose: (wt: number) => Pose; visible?: (wt: number) => boolean }

export abstract class VoxelStage extends Scene {
  /** Opt out of local texture overrides for films with an authored tile palette. */
  protected externalPack = true;
  S = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(50, W / H, 0.06, 9000);
  atlas!: VoxelAtlas; U!: VoxelUniforms; mats!: VoxelMaterials;
  sky = new VoxelSky();
  sun = new THREE.DirectionalLight(0xffffff, 3);
  hemi = new THREE.HemisphereLight(0xa8c8ff, 0x6a5a40, 1);
  fog = new THREE.FogExp2(0xffffff, 0.003);
  fx = new VoxelParticles();
  flights: FlightBatch[] = [];
  pieces: Piece[] = [];
  look!: Look;
  /** last shot (QA, overlays) */
  lastShot: Shot | null = null;
  /** volumetric ray strength multiplier for the current frame */
  rays = 1;
  /** depth-of-field aperture used when a shot doesn't set one (ICE look: soft backgrounds everywhere) */
  defaultAperture = 1.5;
  private _doodles: Doodles | null = null;
  /** Mixed-media 2D layer (hand-drawn strokes, speed lines, halftone rings, impact frames) composited over the frame. */
  get doodles() { return (this._doodles ??= new Doodles()); }
  protected abstract build(): Promise<void> | void;
  protected abstract shot(t: number, wt: number): Shot;
  /** Per-frame hook (after time + look, before the camera is placed). */
  protected update(_t: number, _wt: number): void {}
  /** Hook after the camera is placed, before the main render (nests, overlays). */
  protected preRender(_t: number, _wt: number): void {}
  /** Look for time t (override for blends). */
  protected lookAt(_t: number, _wt: number): Look { return this.look; }
  /** World / choreography clock (override for slow motion via core/choreo.timeRemap). */
  worldTime(t: number) { return t; }

  override async init() {
    const r = this.ctx.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.atlas = new VoxelAtlas(); this.U = new VoxelUniforms(this.atlas); this.mats = new VoxelMaterials(this.U);
    if (this.externalPack) {
      const pk = await this.atlas.usePack();
      if (pk.replaced) { this.U.uTintWater.value.setRGB(0.25, 0.45, 0.88); console.info(`[voxel] texture pack: ${pk.replaced}/${pk.total} tiles`); }
    }
    this.S.fog = this.fog;
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.035; this.sun.shadow.radius = 2;
    this.S.add(this.sky.group, this.sun, this.sun.target, this.hemi);
    await this.build();
    for (const m of this.fx.build()) this.S.add(m);
  }

  // ---------------------------------------------------------------- building blocks
  /** Mesh a grid and add it (to the scene or a parent group). */
  addGrid(g: Grid, o: MeshOpts & ChunkGroupOpts & { parent?: THREE.Object3D } = {}) {
    const ch = new VoxelChunks(meshGrid(g, o), this.mats, o);
    (o.parent ?? this.S).add(ch); return ch;
  }
  addFlights(f: Flight[], o: { parent?: THREE.Object3D; castShadow?: boolean } = {}) {
    const b = new FlightBatch(f, this.U, { castShadow: o.castShadow }); (o.parent ?? this.S).add(b); this.flights.push(b); return b;
  }
  /** Rigid piece: a group whose pose is a pure function of world time. */
  addPiece(pose: (wt: number) => Pose, o: { parent?: THREE.Object3D; visible?: (wt: number) => boolean } = {}) {
    const group = new THREE.Group(); group.matrixAutoUpdate = false; (o.parent ?? this.S).add(group);
    const p: Piece = { group, pose, visible: o.visible }; this.pieces.push(p); return p;
  }
  applyLook(L: Look) {
    const u = this.sky.u, c = (x: THREE.Color, v: number[]) => x.setRGB(v[0]!, v[1]!, v[2]!);
    c(u.uZenith.value, L.zenith); c(u.uMid.value, L.mid); c(u.uHorizon.value, L.horizon); c(u.uGlow.value, L.glow); c(u.uGround.value, L.ground);
    u.uSunDir.value.set(L.sunDir[0], Math.max(-0.95, Math.min(0.95, L.sunDir[1])), L.sunDir[2]).normalize(); c(u.uSunCol.value, L.sunDisc); u.uSunSize.value = L.sunSize; c(u.uHalo.value, L.halo); u.uRings.value = L.rings;
    u.uMoonDir.value.set(...L.moonDir).normalize(); c(u.uMoonCol.value, L.moonDisc); u.uMoonSize.value = L.moonSize; u.uMoonK.value = L.moon; u.uStars.value = L.stars;
    c(this.sky.cu.uCol.value, L.cloud); c(this.sky.cu.uShade.value, L.cloudShade); this.sky.cu.uAmt.value = L.clouds; this.sky.cu.uCover.value = L.cloudCover;
    const li = Math.hypot(...L.light); this.sun.intensity = li; this.sun.color.setRGB(L.light[0] / (li || 1), L.light[1] / (li || 1), L.light[2] / (li || 1));
    this.hemi.color.setRGB(...L.hemiSky); this.hemi.groundColor.setRGB(...L.hemiGround); this.hemi.intensity = L.hemi;
    this.fog.color.setRGB(...L.fog); this.fog.density = L.fogDensity;
    this.U.uBlockCol.value.setRGB(...L.blockLight).multiplyScalar(1.6); this.U.uMinLight.value = L.minLight; this.U.uEmisGain.value = L.emisGain; this.U.uFlatAmb.value.setRGB(...L.flatAmb);
    this.fx.u.uLight.value.setRGB(Math.min(1.4, 0.35 + L.hemi * 0.6), Math.min(1.4, 0.35 + L.hemi * 0.6), Math.min(1.4, 0.4 + L.hemi * 0.6));
  }
  blendLook(a: Look, b: Look, k: number) { return lerpLook(a, b, k); }

  /** Place the camera from a shot (portrait output keeps ~62% of the 16:9 horizontal coverage). */
  placeCamera(s: Shot, cam = this.cam, aspect = W / H) {
    cam.position.set(...s.p); const roll = s.roll ?? 0;
    const f = new THREE.Vector3(s.l[0] - s.p[0], s.l[1] - s.p[1], s.l[2] - s.p[2]).normalize();
    const upRef = Math.abs(f.y) > 0.995 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    cam.up.copy(upRef); cam.lookAt(...s.l);
    if (roll) cam.rotateZ(roll);
    let fov = s.fov;
    if (aspect < 1) { const h169 = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (16 / 9)), hv = h169 * 0.62; fov = (2 * Math.atan(Math.tan(hv / 2) / aspect) * 180) / Math.PI; }
    cam.aspect = aspect; cam.fov = fov; cam.near = s.near ?? 0.06; cam.far = s.far ?? 9000;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  /** Fit the directional shadow frustum around a point (pure per frame). */
  fitShadow(at: V3, ext: number, dir: THREE.Vector3) {
    const sc = this.sun.shadow.camera;
    // snap the centre to shadow texels to avoid shimmering
    const texel = (ext * 2) / this.sun.shadow.mapSize.x, snap = (v: number) => Math.round(v / texel) * texel;
    const c = new THREE.Vector3(snap(at[0]), snap(at[1]), snap(at[2]));
    this.sun.target.position.copy(c); this.sun.position.copy(c).addScaledVector(dir, 600);
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 50; sc.far = 1400; sc.updateProjectionMatrix();
    this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld();
  }
  /** Set time-dependent state for a render pass at (t, wt) with look L. */
  protected setState(t: number, wt: number, L: Look) {
    this.U.uTime.value = t; this.U.uWT.value = wt; this.fx.u.uTime.value = t; this.fx.u.uWT.value = wt;
    this.applyLook(L);
    for (const f of this.flights) f.tick(wt);
    for (const p of this.pieces) {
      const vis = p.visible ? p.visible(wt) : true; p.group.visible = vis; if (!vis) continue;
      const P = p.pose(wt); p.group.position.set(...P.p); p.group.quaternion.set(...P.q); p.group.scale.setScalar(P.s); p.group.updateMatrix();
    }
  }
  /** Screen position (0..1, y up) of a world direction (sun), or null when behind the camera. */
  screenOfDir(dir: THREE.Vector3, cam = this.cam): [number, number] | null {
    const p = cam.position.clone().addScaledVector(dir, 1000).project(cam);
    if (p.z > 1 || p.z < -1) return null; return [p.x * 0.5 + 0.5, p.y * 0.5 + 0.5];
  }

  override render(f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const r = this.ctx.renderer, t = f.t, wt = this.worldTime(t);
    const L = this.lookAt(t, wt); this.look = L;
    this.setState(t, wt, L);
    this.update(t, wt);
    const s = this.shot(t, wt); this.lastShot = s;
    this.placeCamera(s, this.cam, W / H);
    this.S.updateMatrixWorld();
    this.sky.update(t, this.cam);
    this.fx.u.uWrapC.value.copy(this.cam.position);
    const ld = new THREE.Vector3(...L.lightDir).normalize();
    this.fitShadow(s.shadowAt ?? s.l, s.shadowExt ?? 80, ld);
    this.preRender(t, wt);
    r.setRenderTarget(out); r.setClearColor(0x000000, 1); r.clear(true, true, true);
    r.render(this.S, this.cam);
    r.resetState();
    if (this._doodles) { const tex = this._doodles.draw(t, this.cam); if (tex) this.ctx.comp.draw(r, tex, out, { mode: 'normal', premult: true }); }
    const post: PostOverrides = { ...L.post, ...(s.post ?? {}) };
    const sp = this.screenOfDir(this.sky.u.uSunDir.value);
    const raysK = L.rays * this.rays * (sp ? Math.max(0, 1 - Math.max(Math.abs(sp[0] - 0.5), Math.abs(sp[1] - 0.5)) * 1.1) : 0);
    if (raysK > 0.001 && sp) { post.volumetric = raysK; post.volumetricLightPos = sp; post.volumetricSteps = post.volumetricSteps ?? 24; }
    const ap = s.aperture ?? this.defaultAperture;
    if (ap > 0) {
      const focus = s.focus ?? Math.hypot(s.l[0] - s.p[0], s.l[1] - s.p[1], s.l[2] - s.p[2]);
      post.depthDof = { enabled: true, focusDistance: focus, aperture: ap, maxRadius: 14, blades: 6, near: this.cam.near, far: this.cam.far, samples: 32 };
    }
    return post;
  }
  override dispose() {
    this.S.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry) m.geometry.dispose(); });
    this.mats?.dispose(); this.atlas?.dispose();
  }
}

export { camTrack, type CamKey } from '../core/camera';
