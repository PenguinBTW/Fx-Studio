// The engine: owns the renderer, loads scenes for the timeline, renders any song time
// deterministically (with preroll for stateful scenes), composites transitions, HUD, post.
import * as THREE from 'three';
import { AudioData } from './audio';
import { Lyrics } from './lyrics';
import { type TimelineDriver, ClockDriver, AudioDriver } from './driver';
import { Compositor, FSPass, W, H, PW, PH, SCALE, SS_TAP, makeRT, clearRT } from './gl';
import { DEFAULT_POST, Post, SHOULDER_GLSL, type PostParams } from './post';
import { Hud, MetricReadout, PDoom, type Caption } from './hud';
import { LineBatch } from './lines';
import type { Frame, Scene, SceneClass, SceneCtx, PostOverrides } from './scene';
import { resolveTransitionAt, transitionProgress, type Transition, type TransitionAPI, type TransitionEntry } from './transition';
import { loadFonts } from './type';
import { loadStrokeFonts } from './stroke';

export interface TimelineEntry {
  id: string;
  file?: string;
  /** Lazy module loader; the module's default export is the Scene class. */
  load: () => Promise<{ default: SceneClass }>;
  start: number;
  end: number;
  /** Plate caption shown bottom-right at the start of this entry. */
  caption?: { fig: string; text: string; dur?: number; delay?: number };
  /** Default post overrides for this entry (the scene's own overrides win). */
  post?: PostOverrides;
  /** Free-form params handed to the scene as ctx.params. */
  params?: Record<string, any>;
  /** Cap on adaptive motion-blur sub-frames while this entry is on screen (for noise that converges slowly). */
  maxSamples?: number;
}

interface Loaded { entry: TimelineEntry; scene: Scene | null; error?: string; lastT: number }

/**
 * Per-frame adaptive motion-blur sampling (see Engine.render): the sub-frame count steps through
 * 4, 12, 36, 108, 324 … from `min` up to at most `max` (both rounded to that series) until the frame's
 * estimated remaining sampling error is below `tol` 8-bit levels everywhere (worst 2x2-logical-px block).
 */
export interface AdaptiveSampling { min: number; max: number; tol: number }

/**
 * Shutter offsets (-0.5..0.5) of an adaptive run's sub-frames in rendering order: 4 evenly spread, then
 * each step splits every interval in three, adding a sub-frame either side of each old one. Every
 * prefix of 4·3^l is then evenly spread and centred on the frame's time, and so is each step's new set:
 * comparing the new set's average with the old one's measures sampling error, not a shift in time
 * (with doublings the new half sits half a step later, and any motion at all would read as error).
 */
function ternaryOffsets(steps: number) {
  const u = [0, 1, 2, 3].map((i) => (i + 0.5) / 4 - 0.5);
  for (let l = 0, n = 4; l < steps; l++, n *= 3)
    for (let m = 0; m < n; m++) u.push((3 * m + 0.5) / (3 * n) - 0.5, (3 * m + 2.5) / (3 * n) - 0.5);
  return u;
}

export class Engine {
  renderer: THREE.WebGLRenderer;
  ctx!: SceneCtx;
  audio!: AudioData;
  lyrics!: Lyrics;
  hud!: Hud;
  post!: Post;
  comp = new Compositor();
  loaded = new Map<string, Loaded>();
  private rts = [
    makeRT(W, H, { depthTexture: true }),
    makeRT(W, H, { depthTexture: true }),
    makeRT(W, H, { depthTexture: true }),
  ];
  get sceneRT(): THREE.WebGLRenderTarget {
    return this.rts[0]!;
  }
  private mixRTs = [makeRT(W, H, { depthBuffer: false }), makeRT(W, H, { depthBuffer: false })];
  private mixIdx = 0;
  get mixRT() {
    return this.mixRTs[this.mixIdx % this.mixRTs.length]!;
  }
  /** Standalone transition windows (assigned by boot from makeTransitions). */
  transitions: TransitionEntry[] = [];
  private transRTs = [
    makeRT(W, H, { depthTexture: true }),
    makeRT(W, H, { depthTexture: true }),
  ];
  private transScratch: THREE.WebGLRenderTarget[] = [];
  private transDepthRT = makeRT(W, H, { depthBuffer: false, type: THREE.HalfFloatType });
  private transDepthPass: FSPass;
  private transScratchIdx = 0;
  private transLoaded = new Map<string, { entry: TransitionEntry; trans: Transition | null; error?: string }>();
  // motion-blur sub-frame sums (float: up to hundreds of sub-frames), their average, and the error estimate
  private sumRT = makeRT(W, H, { depthBuffer: false, type: THREE.FloatType });
  private newRT = makeRT(W, H, { depthBuffer: false, type: THREE.FloatType });
  private avgRT = makeRT(W, H, { depthBuffer: false });
  private errRT: THREE.WebGLRenderTarget;
  private maxRT: THREE.WebGLRenderTarget;
  private errPass: FSPass;
  private maxPass: FSPass;
  private errBuf: Float32Array;
  /** Sub-frames used for the last rendered frame, and its estimated sampling error after each step. */
  lastSamples = 1;
  lastErrors: number[] = [];
  private finalRT = new THREE.WebGLRenderTarget(PW, PH, { type: THREE.UnsignedByteType, depthBuffer: false });
  private blit: FSPass;
  private xfade: FSPass;
  private accum: FSPass;
  private lastT = -1;
  lastPost: PostParams = { ...DEFAULT_POST };
  errors: string[] = [];
  lastSegs = 0;
  lastSceneProbe: Record<string, number> | null = null;
  /** Suppress the HUD (captions, crop marks) — used when rendering plate thumbnails. */
  hudOff = false;

  timeline: TimelineEntry[] = [];
  driver!: TimelineDriver;

  constructor(public canvas: HTMLCanvasElement, private makeTimeline?: ((lyrics?: Lyrics | null, audio?: AudioData | null, driver?: TimelineDriver) => TimelineEntry[]) | null) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(PW, PH, false);
    this.renderer.autoClear = false;
    this.transDepthPass = new FSPass(`uniform sampler2D depthA; uniform sampler2D depthB; uniform float u;
      void main(){ float da = texture(depthA, vUv).r; float db = texture(depthB, vUv).r; fragColor = vec4(vec3(mix(da, db, u)), 1.0); }`, { depthA: { value: null }, depthB: { value: null }, u: { value: 0.5 } });
    this.blit = new FSPass(`uniform sampler2D src; void main(){ fragColor = texture(src, vUv); }`, { src: { value: null } });
    this.xfade = new FSPass(`uniform sampler2D a; uniform sampler2D b; uniform float k;
      void main(){ fragColor = mix(texture(a, vUv), texture(b, vUv), k); }`, { a: { value: null }, b: { value: null }, k: { value: 0 } });
    // adds a sub-frame to a sum; a non-finite pixel (a stray NaN from some shader in one sub-frame out of
    // hundreds) is dropped, or it would poison the average and bloom into a disc
    this.accum = new FSPass(`uniform sampler2D src;
      void main() {
        vec4 c = texture(src, vUv);
        bool ok = abs(c.r) <= 6e4 && abs(c.g) <= 6e4 && abs(c.b) <= 6e4 && abs(c.a) <= 6e4;
        fragColor = ok ? c : vec4(0.0);
      }`, { src: { value: null } }, { blending: THREE.CustomBlending, transparent: true });
    const am = this.accum.mat;
    am.blendEquation = THREE.AddEquation;
    am.blendSrc = THREE.OneFactor; am.blendDst = THREE.OneFactor;
    am.blendSrcAlpha = THREE.OneFactor; am.blendDstAlpha = THREE.OneFactor;
    // sampling error: per block of B x B physical px (2x2 logical), how far the displayed average moves when a
    // step's new sub-frames (2n, summed in b) are merged with the n before them (summed in a): 2/3 of the gap
    const B = 2 * SCALE, ew = Math.ceil(PW / B), eh = Math.ceil(PH / B), R = 16;
    const small = { depthBuffer: false, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, pxScale: 1 } as const;
    this.errRT = makeRT(ew, eh, small);
    this.maxRT = makeRT(Math.ceil(ew / R), Math.ceil(eh / R), small);
    this.errBuf = new Float32Array(this.maxRT.width * this.maxRT.height * 4);
    this.errPass = new FSPass(/* glsl */ `
      uniform sampler2D a; uniform sampler2D b; uniform float invA, invB;
      ${SHOULDER_GLSL}
      vec3 disp(vec3 x) { return toSRGB(sat(shoulder(max(x, 0.0)))); }
      void main() {
        ivec2 p0 = ivec2(gl_FragCoord.xy) * ${B}, lim = ivec2(${PW - 1}, ${PH - 1});
        vec3 sa = vec3(0.0), sb = vec3(0.0);
        for (int y = 0; y < ${B}; y++) for (int x = 0; x < ${B}; x++) {
          ivec2 p = min(p0 + ivec2(x, y), lim);
          sa += texelFetch(a, p, 0).rgb; sb += texelFetch(b, p, 0).rgb;
        }
        vec3 e = abs(disp(sa * (invA / ${B * B}.0)) - disp(sb * (invB / ${B * B}.0)));
        fragColor = vec4(170.0 * max(e.r, max(e.g, e.b)), 0.0, 0.0, 1.0);
      }`, { a: { value: null }, b: { value: null }, invA: { value: 1 }, invB: { value: 1 } });
    this.maxPass = new FSPass(/* glsl */ `
      uniform sampler2D e;
      void main() {
        ivec2 p0 = ivec2(gl_FragCoord.xy) * ${R};
        float m = 0.0;
        for (int y = 0; y < ${R}; y++) for (int x = 0; x < ${R}; x++) {
          ivec2 p = p0 + ivec2(x, y);
          if (p.x < ${ew} && p.y < ${eh}) m = max(m, texelFetch(e, p, 0).r);
        }
        fragColor = vec4(m, 0.0, 0.0, 1.0);
      }`, { e: { value: null } });
  }

  /** Active project name; selects per-project audio/lyrics under `data/<project>/`. */
  project: string | null = null;

  async init(only?: (e: TimelineEntry) => boolean, driver?: TimelineDriver) {
    if (typeof document !== 'undefined' && (document as any).fonts?.ready) {
      try {
        await (document as any).fonts.ready;
      } catch {}
    }
    await Promise.allSettled([loadFonts(), loadStrokeFonts()]);

    try {
      this.audio = await AudioData.load(this.project);
    } catch {
      this.audio = AudioData.createDummy();
    }

    try {
      this.lyrics = await Lyrics.load(this.project);
    } catch {
      this.lyrics = Lyrics.createEmpty();
    }

    if (this.driver) {
      // already assigned
    } else if (driver) {
      this.driver = driver;
    } else if (this.audio && !this.audio.isDummy && this.audio.duration > 0) {
      this.driver = new AudioDriver(this.audio);
    } else {
      this.driver = new ClockDriver(5.0);
    }

    this.timeline = this.makeTimeline ? this.makeTimeline(this.lyrics, this.audio, this.driver) : [];
    this.ctx = { renderer: this.renderer, audio: this.audio, lyrics: this.lyrics, driver: this.driver, comp: this.comp, W, H, id: '', params: {}, start: 0, end: 0, project: this.project ?? undefined };
    this.post = new Post();
    const captions: Caption[] = this.timeline.filter((e) => e.caption).map((e) => {
      const d = e.caption!.delay ?? 0.3;
      return { start: e.start + d, end: e.start + d + (e.caption!.dur ?? 4.5), fig: e.caption!.fig, text: e.caption!.text };
    });
    const readout = (this.lyrics && this.lyrics.words && this.lyrics.words.length > 0) ? new PDoom(this.lyrics) : new MetricReadout([{ t: -1, v: 0.0 }], 'METRIC');
    this.hud = new Hud(readout, captions);
    const entries = only ? this.timeline.filter(only) : this.timeline;
    await Promise.all(entries.map((e) => this.loadEntry(e)));
    await Promise.all(this.transitions.map((t) => this.loadTransition(t)));
  }

  private async loadEntry(e: TimelineEntry) {
    const rec: Loaded = { entry: e, scene: null, lastT: -1 };
    this.loaded.set(e.id, rec);
    try {
      const mod = await e.load();
      const s = new mod.default({ ...this.ctx, id: e.id, params: e.params ?? {}, start: e.start, end: e.end });
      await s.init();
      rec.scene = s;
    } catch (err) {
      rec.error = String((err as Error)?.stack ?? err);
      this.errors.push(`[${e.id}] ${rec.error}`);
      console.error(`scene ${e.id} failed`, err);
    }
  }

  private async loadTransition(t: TransitionEntry) {
    const rec = { entry: t, trans: null as Transition | null, error: undefined as string | undefined };
    this.transLoaded.set(t.id, rec);
    try {
      const mod = await t.load();
      rec.trans = new mod.default({ renderer: this.renderer, comp: this.comp, W, H });
    } catch (err) {
      rec.error = String((err as Error)?.stack ?? err);
      this.errors.push(`[transition ${t.id}] ${rec.error}`);
      console.error(`transition ${t.id} failed`, err);
    }
  }

  /** Re-render an entry scene at time t into an engine-managed scratch target. */
  private sampleScene(id: string, t: number, dt: number, tin = 1, tout = 0): THREE.Texture {
    const entry = this.timeline.find((e) => e.id === id || e.file === id);
    const rec = entry && this.loaded.get(entry.id);
    if (this.transScratchIdx >= this.transScratch.length) {
      if (this.transScratch.length >= 64) {
        throw new Error(
          `Transition scratch buffer limit exceeded: requested sample ${this.transScratchIdx + 1} in a single frame (max 64). Overwriting bound targets violates shader texture invariants.`
        );
      }
      this.transScratch.push(makeRT());
    }
    const rt = this.transScratch[this.transScratchIdx]!;
    this.transScratchIdx++;
    if (!entry || !rec?.scene) {
      clearRT(this.renderer, rt, [0.25, 0.0, 0.0]);
      return rt.texture;
    }
    if (rec.scene.stateful) {
      throw new Error(`sampleScene('${entry.id}') failed: scene is stateful (transitions cannot drive integrated state)`);
    }
    const fObj = this.frameFor(entry, t, dt, false, false, null, tin, tout);
    try {
      rec.scene.render(fObj, rt);
      const s = rec.scene as unknown as { probe?: (f: Frame) => unknown };
      if (typeof s.probe === 'function') {
        const pr = s.probe(fObj);
        if (pr && typeof pr === 'object') this.lastSceneProbe = { ...(this.lastSceneProbe || {}), ...(pr as Record<string, number>) };
      }
    } catch (err) {
      console.error(`scene ${entry.id} render error (sampled)`, err);
      clearRT(this.renderer, rt, [0.25, 0.0, 0.0]);
    }
    return rt.texture;
  }

  /** Hot-swap a scene module (used by Vite HMR in preview). */
  async reload(id: string) {
    const e = this.timeline.find((x) => x.id === id);
    if (!e) return;
    this.loaded.get(id)?.scene?.dispose();
    await this.loadEntry(e);
    this.lastT = -1;
  }

  /** when set, duration is the timeline end even if the audio driver runs longer */
  trimToTimeline = false;
  /** Gaps with no active entry render transparent (alpha 0) instead of black: overlay projects composited over footage. */
  transparentGaps = false;

  get duration() {
    const tlEnd = this.timeline.reduce((m, e) => Math.max(m, e.end), 0);
    if (this.trimToTimeline && tlEnd > 0) return tlEnd;
    const drDur = this.driver?.duration ?? 0;
    return Math.max(tlEnd, drDur) || 5.0;
  }

  private frameFor(e: TimelineEntry, t: number, dt: number, seeked: boolean, preroll: boolean, under: THREE.Texture | null, tin: number, tout: number): Frame {
    const beat = this.audio.beatAt(t), bar = this.audio.barAt(t);
    return {
      t, dt, lt: t - e.start, p: e.end > e.start ? Math.min(1, Math.max(0, (t - e.start) / (e.end - e.start))) : 0, start: e.start, end: e.end, seeked, preroll,
      beat, bar, beatPhase: beat - Math.floor(beat), barPhase: bar - Math.floor(bar),
      a: this.audio.sample(t), under, tin, tout,
    };
  }

  /**
   * Render song time t. `dt` is the nominal frame step (1/fps). A non-sequential t counts as a
   * seek: stateful scenes are reset and fast-forwarded.
   *
   * Motion blur (offline export; the preview uses 1 sample): `samples` > 1 renders that many sub-frames
   * spread evenly over `shutter` x dt around t and averages them before post-processing, which gives real
   * motion blur plus temporal anti-aliasing. With an AdaptiveSampling the count is chosen per frame:
   * sub-frames are added in nested steps (4, 12, 36 … each set evenly spread over the shutter, see
   * ternaryOffsets) until the estimated remaining error is below `tol` levels. Stepped copies of a moving
   * edge shrink as 1/count, so when a step changes the frame by e, what is left is about e/2
   * (e·(1/3 + 1/9 + …)). A still frame stops at 3 x min; a whip pan goes on until its streaks are
   * continuous instead of stepped copies.
   * Returns the number of sub-frames used.
   */
  render(t: number, dt = 1 / 60, toScreen = true, samples: number | AdaptiveSampling = 1, shutter = 0.5): number {
    const r = this.renderer;
    LineBatch.frameSegs = 0;
    const bridgeRef = (window as any).__motion || (window as any).__pdoom;
    if (bridgeRef) bridgeRef.recordText = true;
    const seeked = this.lastT < 0 || t < this.lastT - 1e-6 || t - this.lastT > Math.max(0.25, dt * 4);
    this.lastT = t;
    let outTex: THREE.Texture;
    let depthTex: THREE.Texture | null = null;
    let post: PostParams = { ...DEFAULT_POST };
    let n = 1;
    if (samples === 1) {
      SS_TAP.value = -1;
      const res = this.composite(t, dt, seeked);
      outTex = res.outTex;
      depthTex = res.depthTex;
      post = res.post;
    } else {
      const adaptive = typeof samples !== 'number';
      let maxAdaptive = adaptive ? samples.max : 0;
      if (adaptive) {
        // sub-frames are rendered out of time order: fine for pure functions of t, not for scenes that integrate state
        const w = dt * shutter;
        const on = this.timeline.filter((e) => t + w / 2 >= e.start && t - w / 2 < e.end);
        const st = on.find((e) => this.loaded.get(e.id)?.scene?.stateful);
        if (st) throw new Error(`adaptive sampling needs stateless scenes; '${st.id}' is stateful (use a fixed --samples)`);
        for (const e of on) if (e.maxSamples) maxAdaptive = Math.min(maxAdaptive, e.maxSamples);
      }
      // shaders that supersample share their 4 taps across the sub-frames when every set holds a multiple
      // of 4 (rotated by k/4 so a tap doesn't always land in the same part of the shutter)
      const cycle = adaptive || samples % 4 === 0;
      // post parameters (shake, flash, zoom, fades, the HUD's paper mode) are read at one point of the shutter,
      // 1/8 of it after t: where the video was tuned (4 sub-frames, the third) and a point every adaptive set
      // includes. (A flash that starts between t and there shows at its peak on this frame, not one frame on.)
      const POST_U = 0.125;
      let nearest = Infinity;
      // sub-frame k at shutter offset u (-0.5..0.5), summed into `into`; `step` = the sub-frame spacing
      const sub = (k: number, u: number, into: THREE.WebGLRenderTarget, step: number) => {
        const subBridge = (window as any).__motion || (window as any).__pdoom;
        if (subBridge) subBridge.recordText = (k === 0);
        SS_TAP.value = cycle ? (k + (k >> 2)) % 4 : -1;
        // (clamped at 0: before the song no scene is active, and frame 0 would come out half black)
        const res = this.composite(Math.max(0, t + dt * shutter * u), step, seeked && k === 0);
        this.accum.u.src!.value = res.outTex;
        this.accum.render(r, into);
        const d = Math.abs(u - POST_U);
        if (d < nearest - 1e-9 || (d < nearest + 1e-9 && u > POST_U)) {
          nearest = d;
          post = res.post;
          depthTex = res.depthTex;
        }
      };
      clearRT(r, this.sumRT, [0, 0, 0], 0);
      if (!adaptive) {
        n = samples;
        for (let k = 0; k < n; k++) sub(k, (k + 0.5) / n - 0.5, this.sumRT, dt / n);
      } else {
        const lg3 = (x: number) => Math.log(Math.max(1, x) / 4) / Math.log(3);
        const cappedMax = Math.max(4, Math.min(maxAdaptive, 972));
        const lo = Math.max(0, Math.round(lg3(Math.max(4, samples.min)))), hi = Math.max(lo, Math.floor(lg3(cappedMax) + 1e-9));
        const u = ternaryOffsets(hi);
        n = 4 * 3 ** lo;
        this.lastErrors = [];
        for (let k = 0; k < n; k++) sub(k, u[k]!, this.sumRT, dt / n);
        for (let l = lo; l < hi; l++) {
          clearRT(r, this.newRT, [0, 0, 0], 0);
          for (let k = n; k < 3 * n; k++) sub(k, u[k]!, this.newRT, dt / (3 * n));
          const err = this.sampleError(n) / 2;
          this.lastErrors.push(err);
          this.accum.u.src!.value = this.newRT.texture;
          this.accum.render(r, this.sumRT);
          n *= 3;
          if (err < samples.tol) break;
        }
      }
      SS_TAP.value = -1;
      this.comp.draw(r, this.sumRT.texture, this.avgRT, { mode: 'replace', opacity: 1 / n, premult: false });
      outTex = this.avgRT.texture;
    }
    this.lastSamples = n;
    this.lastSegs = LineBatch.frameSegs;
    const postBridge = (window as any).__motion || (window as any).__pdoom;
    if (postBridge) postBridge.recordText = true;
    const hudTex = this.hud.draw(t, {
      opacity: this.hudOff ? 0 : post.hud,
      frame: post.frame,
      readout: post.metricReadout ?? post.pdoom,
      paper: post.paper,
      metricOverride: post.metricText,
      pdoomOverride: post.metricText ?? post.pdoomText,
      corruption: post.hudCorruption,
    });
    this.post.render(r, outTex, hudTex, this.finalRT, post, t, depthTex);
    this.lastPost = post;
    if (toScreen) {
      this.blit.u.src!.value = this.finalRT.texture;
      this.blit.render(r, null);
    }
    return n;
  }

  /**
   * How far the displayed frame (8-bit levels, worst block) moves when the 2n sub-frames summed in newRT
   * are merged with the n summed in sumRT. Stepped copies of a fast edge differ between the two
   * interleaved sets; a converged streak does not.
   */
  private sampleError(n: number) {
    const r = this.renderer;
    this.errPass.u.a!.value = this.sumRT.texture;
    this.errPass.u.b!.value = this.newRT.texture;
    this.errPass.u.invA!.value = 1 / n;
    this.errPass.u.invB!.value = 1 / (2 * n);
    this.errPass.render(r, this.errRT);
    this.maxPass.u.e!.value = this.errRT.texture;
    this.maxPass.render(r, this.maxRT);
    r.readRenderTargetPixels(this.maxRT, 0, 0, this.maxRT.width, this.maxRT.height, this.errBuf);
    let m = 0;
    for (let i = 0; i < this.errBuf.length; i += 4) m = Math.max(m, this.errBuf[i]!);
    return m;
  }

  /**
   * Render and composite all scenes active at t into an HDR texture (no post). `dt` is the step handed to
   * scenes (the frame step, or the sub-frame spacing); `seeked` says time jumped before this call.
   */
  /**
   * Render a standalone transition window: both participants into scratch
   * targets, then the transition block owns the seam. Returns null when a
   * participant or the transition itself failed to load (caller falls back
   * to the default crossfade path). Throws loudly on stateful
   * participants — transitions cannot drive integrated state.
   */
  private renderTransition(tr: TransitionEntry, t: number, dt: number, seeked: boolean): { outTex: THREE.Texture; depthTex: THREE.Texture | null; post: PostParams; probe: Record<string, number> | null } | null {
    this.transScratchIdx = 0;
    const trec = this.transLoaded.get(tr.id);
    const aE = this.timeline.find((e) => e.id === tr.from || e.file === tr.from);
    const bE = this.timeline.find((e) => e.id === tr.to || e.file === tr.to);
    const aR = aE ? this.loaded.get(aE.id) : undefined;
    const bR = bE ? this.loaded.get(bE.id) : undefined;
    const aS = aR?.scene;
    const bS = bR?.scene;
    if (!trec?.trans || !aE || !bE || !aR || !bR || !aS || !bS) return null;
    if (aS.stateful || bS.stateful) {
      const bad = aS.stateful ? aE.id : bE.id;
      throw new Error(`transition '${tr.id}' needs stateless scenes; '${bad}' is stateful (transitions cannot drive integrated state)`);
    }
    let probe: Record<string, number> | null = null;
    const u0 = transitionProgress(tr, t);
    // Truthful overlap signals so overlay text ducks (DSL wrapper applies
    // overlayTextDuck): the outgoing side exits across the window, the
    // incoming side enters across it. Scenes stay pure — 3D is untouched.
    const renderSide = (entry: TimelineEntry, scene: Scene, rec: { lastT: number }, rt: THREE.WebGLRenderTarget, tin: number, tout: number): PostOverrides | void => {
      const sideSeeked = seeked || rec.lastT < 0 || Math.abs(t - rec.lastT) > 0.25;
      const fObj = this.frameFor(entry, t, sideSeeked ? 0 : dt, sideSeeked, false, null, tin, tout);
      let ov: PostOverrides | void = undefined;
      try {
        ov = scene.render(fObj, rt);
      } catch (err) {
        console.error(`scene ${entry.id} render error (transition '${tr.id}')`, err);
        clearRT(this.renderer, rt, [0.25, 0.0, 0.0]);
      }
      try {
        const s = scene as unknown as { probe?: (f: Frame) => unknown };
        if (typeof s.probe === 'function') {
          const pr = s.probe(fObj);
          if (pr && typeof pr === 'object') probe = { ...(probe || {}), ...(pr as Record<string, number>) };
        }
      } catch (err) {
        console.error(`scene ${entry.id} probe error`, err);
      }
      rec.lastT = t;
      return ov;
    };
    let post: PostParams = { ...DEFAULT_POST };
    const ovA = renderSide(aE, aS, aR, this.transRTs[0]!, 1, u0);
    const ovB = renderSide(bE, bS, bR, this.transRTs[1]!, u0, 0);
    post = { ...post, ...(aE.post ?? {}), ...(bE.post ?? {}), ...(ovA ?? {}), ...(ovB ?? {}) };
    const u = u0;
    // Off-path samples inherit their side's signals so re-driven scenes duck
    // the same way as their window render (chase samples the incoming side).
    const api: TransitionAPI = { u, from: tr.from, to: tr.to, sampleScene: (id, tt) => this.sampleScene(id, tt, seeked ? 0 : dt, (id === tr.to || id === bE.file) ? u : 1, (id === tr.from || id === aE.file) ? u : 0) };
    const fTrans = this.frameFor(bE, t, seeked ? 0 : dt, seeked, false, null, 1, 0);
    const targetMix = this.mixRTs[this.mixIdx % 2]!;
    this.mixIdx++;
    let ovT: ReturnType<typeof trec.trans.render>;
    try {
      ovT = trec.trans.render(fTrans, targetMix, this.transRTs[0]!.texture, this.transRTs[1]!.texture, api);
    } catch (err) {
      console.error(`transition '${tr.id}' render error; falling back to default compositing`, err);
      return null;
    }
    post = { ...post, ...(ovT ?? {}) };
    let depthTex: THREE.Texture | null = null;
    const depthA = this.transRTs[0]?.depthTexture;
    const depthB = this.transRTs[1]?.depthTexture;
    if (depthA && depthB && u0 > 0.001 && u0 < 0.999) {
      this.transDepthPass.u.depthA!.value = depthA;
      this.transDepthPass.u.depthB!.value = depthB;
      this.transDepthPass.u.u!.value = u0;
      this.transDepthPass.render(this.renderer, this.transDepthRT);
      depthTex = this.transDepthRT.texture;
    } else {
      depthTex = (u0 >= 0.5 ? depthB : depthA) ?? depthB ?? depthA ?? null;
    }
    return { outTex: targetMix.texture, depthTex, post, probe };
  }

  private composite(t: number, dt: number, seeked: boolean): { outTex: THREE.Texture; post: PostParams; depthTex: THREE.Texture | null } {
    const r = this.renderer;

    const active = this.timeline.filter((e) => t >= e.start && t < e.end).sort((a, b) => a.start - b.start);
    let post: PostParams = { ...DEFAULT_POST };
    let under: THREE.Texture | null = null;
    let outTex: THREE.Texture | null = null;
    let depthTex: THREE.Texture | null = null;

    let sceneProbeData: Record<string, number> | null = null;

    // Standalone transition window: a dedicated block owns the seam so scenes stay pure.
    const activeTransition = resolveTransitionAt(this.transitions, t);
    if (activeTransition) {
      const rendered = this.renderTransition(activeTransition, t, dt, seeked);
      if (rendered) {
        this.lastSceneProbe = rendered.probe;
        return { outTex: rendered.outTex, post: rendered.post, depthTex: rendered.depthTex };
      }
      // Missing/broken participant or loader: fall through to the default path.
    }
    active.forEach((e, idx) => {
      const rec = this.loaded.get(e.id);
      const rt = this.rts[idx % this.rts.length]!;
      const prev = active[idx - 1], next = active[idx + 1];
      const tin = prev ? Math.min(1, (t - e.start) / Math.max(1e-3, prev.end - e.start)) : 1;
      const tout = next ? Math.max(0, (t - next.start) / Math.max(1e-3, e.end - next.start)) : 0;
      if (!rec?.scene) {
        clearRT(r, rt, [0.25, 0.0, 0.0]);
        under = rt.texture; outTex = rt.texture; depthTex = rt.depthTexture;
        return;
      }
      const s = rec.scene;
      // (sub-frames of one frame may step back within its shutter: not a seek)
      const sceneSeeked = seeked || rec.lastT < 0 || Math.abs(t - rec.lastT) > 0.25;
      if (s.stateful && sceneSeeked) {
        s.reset();
        const from = Math.max(e.start, t - s.prerollMax);
        const step = 1 / 60;
        let first = true;
        for (let pt = from; pt < t - step * 0.5; pt += step) {
          s.render(this.frameFor(e, pt, first ? 0 : step, first, true, null, 1, 0), rt);
          first = false;
        }
      }
      let ov: PostOverrides | void = undefined;
      const fObj = this.frameFor(e, t, sceneSeeked ? 0 : dt, sceneSeeked && !s.stateful, false, idx > 0 ? under : null, tin, tout);
      try {
        ov = s.render(fObj, rt);
        if (typeof (s as any).probe === 'function') {
          const pr = (s as any).probe(fObj);
          if (pr && typeof pr === 'object') sceneProbeData = { ...(sceneProbeData || {}), ...pr };
        }
      } catch (err) {
        console.error(`scene ${e.id} render error`, err);
        clearRT(r, rt, [0.25, 0.0, 0.0]);
      }
      rec.lastT = t;
      post = { ...post, ...(e.post ?? {}), ...(ov ?? {}) };
      if (idx > 0 && !s.handlesTransition && under) {
        // default: crossfade from the previous scene over the overlap
        const targetMix = this.mixRTs[this.mixIdx % 2]!;
        this.mixIdx++;
        this.xfade.u.a!.value = under;
        this.xfade.u.b!.value = rt.texture;
        this.xfade.u.k!.value = tin;
        this.xfade.render(r, targetMix);
        outTex = targetMix.texture;
        if (depthTex && rt.depthTexture && tin > 0.001 && tin < 0.999) {
          this.transDepthPass.u.depthA!.value = depthTex;
          this.transDepthPass.u.depthB!.value = rt.depthTexture;
          this.transDepthPass.u.u!.value = tin;
          this.transDepthPass.render(r, this.transDepthRT);
          depthTex = this.transDepthRT.texture;
        } else {
          depthTex = (tin >= 0.5 ? rt.depthTexture : depthTex) ?? rt.depthTexture;
        }
      } else {
        outTex = rt.texture;
        depthTex = rt.depthTexture;
      }
      under = outTex;
    });

    this.lastSceneProbe = sceneProbeData;
    if (!outTex) {
      clearRT(r, this.rts[0]!, [0, 0, 0], this.transparentGaps ? 0 : 1);
      if (this.transparentGaps) post = { ...post, transparent: true, vignette: 0, grain: 0 };
      outTex = this.rts[0]!.texture; depthTex = this.rts[0]!.depthTexture;
    }
    return { outTex, post, depthTex: depthTex ?? this.rts[0]?.depthTexture ?? null };
  }

  /**
   * Await every overlapping scene's prepare() for the global window [t0, t1] (footage frames etc.).
   * Called by the exporter/still bridge before render(); cheap no-op for scenes without a prepare hook.
   */
  async prepare(t0: number, t1: number): Promise<void> {
    const jobs: (Promise<void> | void)[] = [];
    for (const rec of this.loaded.values()) {
      const e = rec.entry;
      if (!rec.scene || t1 < e.start || t0 >= e.end) continue;
      jobs.push(rec.scene.prepare(Math.max(0, t0 - e.start), Math.min(e.end, t1) - e.start));
    }
    await Promise.all(jobs);
  }

  /** RGBA8 pixels of the last rendered frame (bottom-up rows), PW x PH. */
  readPixels(buf?: Uint8Array) {
    const out = buf ?? new Uint8Array(PW * PH * 4);
    this.renderer.readRenderTargetPixels(this.finalRT, 0, 0, PW, PH, out);
    return out;
  }

  /**
   * Same pixels as readPixels(), read through a pixel-pack buffer and a fence instead of a blocking
   * readPixels: several times faster in Chrome (~15 ms instead of ~40 ms at 1080p, ~150 ms at 4K).
   */
  async readPixelsAsync(buf?: Uint8Array) {
    const out = buf ?? new Uint8Array(PW * PH * 4);
    await this.renderer.readRenderTargetPixelsAsync(this.finalRT, 0, 0, PW, PH, out);
    return out;
  }

  dispose() {
    this.rts.forEach((rt) => rt.dispose());
    this.mixRTs.forEach((rt) => rt.dispose());
    this.transRTs.forEach((rt) => rt.dispose());
    this.transScratch.forEach((rt) => rt.dispose());
    this.transDepthRT.dispose();
    this.transDepthPass.dispose();
    this.sumRT.dispose();
    this.newRT.dispose();
    this.avgRT.dispose();
    this.errRT.dispose();
    this.maxRT.dispose();
    this.finalRT.dispose();
    this.blit.dispose();
    this.xfade.dispose();
    this.accum.dispose();
    this.errPass.dispose();
    this.maxPass.dispose();
    this.post?.dispose?.();
    for (const rec of this.loaded.values()) {
      rec.scene?.dispose?.();
    }
    for (const rec of this.transLoaded.values()) {
      rec.trans?.dispose?.();
    }
  }
}
