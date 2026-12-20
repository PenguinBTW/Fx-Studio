---
name: fx-engine
description: Central router, architectural overview, and index for f(x) Studio. Use whenever f(x) Studio is mentioned, referenced, or used for procedural motion design, scene generation, 3D rendering, or video export to identify and route to specialized fx-* sub-skills.
---
# f(x) Studio: Engine Overview & Skill Router

The central architectural index and routing guide for **f(x) Studio**, a deterministic, procedural motion graphics and 3D animation engine built on Three.js, WebGL2, HTML5 Canvas2D, Bun, and Playwright.

## When to Use

- Whenever a prompt mentions, references, or involves **f(x) Studio**.
- Orienting an agent within the codebase layout (`app/src/`, `scripts/`, `project.json`).
- Routing to the correct specialized `fx-*` sub-skill based on the active task.
- Understanding core architectural invariants that apply across every file in the engine.

---

## 1. The `fx-*` Skill Ecosystem & Routing Table

f(x) Studio divides responsibilities into dedicated skills. **Do not load all skills simultaneously.** Inspect the user's intent and reference the specific skill required:

```
                                       [ fx-engine ]
                                  (Central Index & Router)
                                             │
        ┌───────────────────┬───────────────┼───────────────┬───────────────────┐
        ▼                   ▼               ▼               ▼                   ▼
  [ fx-scenes ]     [ fx-transitions ] [ fx-audio ]   [ fx-engine-dev ]   [ fx-diagnostics ]
 Scene Authoring    Bespoke Cuts       Multi-Stem NLE  Core Plumbing       Visual Audits
 & 3D Staging       & Seam Morphs      3D Spatializer  & GL Shaders        & Telemetry Rules
        │                                  │                │
  ┌─────┴──────────────────┐               │                │
  ▼                        ▼               ▼                ▼
[ fx-3d-assets ]    [ fx-procedural-modeling ] [ dsp.ts / telemetry ]  [ fx-telemetry-remediation ]
Blender / GLTF CAD  Code-Only Shaders          1-Pole Smoothing        Directorial Self-Correction
Models & Skinned    & Line Geometries          Vocal Sanctuary & Duck  & F01-F16 Fixes
  │
  ▼
[ fx-kinetic-typography ]
Staggers, Hershey Fonts
& Halo Badges
```

| Task / Intent | Required Skill | Description & Scope |
|---|---|---|
| **Authoring or editing scenes** in `app/src/scenes/` | **`fx-scenes`** | True 3D visual staging, physical optics (DoF, blackbody/spectral lighting), CameraRig analytical choreography (`solveDollyZoom`, `orbitPosition`), and deciding between Declarative DSL (`defineScene`) vs. Raw `Scene` subclasses for multi-pass depth pipelines. |
| **Connecting scenes or writing seams** in `app/src/transitions/` | **`fx-transitions`** | Scene-to-scene momentum continuity, carrier handoffs, `api.sampleScene(id, t)` speed ramps, and `overlayTextDuck` anti-collision text ducking. |
| **Authoring mixes, multi-stem NLE edits, spatial audio & DSP** in `app/src/engine/audio/` | **`fx-audio`** | Declarative mix manifests (`defineMix`), Float32 PCM multi-stem timeline assembly with master transient lock (`-2.38ms`), 3D object-bound spatial telemetry (`AudioTelemetryEmitter`), 1-pole parameter smoothing, Cytomic SVF air absorption, 2-pole Linkwitz-Riley split-band ducking @ 250Hz, dynamic Vocal Sanctuary notch @ 2.2kHz, True Peak lookahead mastering limiter, and headless CLI mixdown (`mixdown.ts`). |
| **Modifying engine source code** in `app/src/engine/` | **`fx-engine-dev`** | WebGL state cache restoration (`resetState()`), HalfFloat HDR render target allocation, custom GLSL fullscreen passes, and static GPU buffer memory rules. |
| **Visual QA, debugging, telemetry, or export** | **`fx-diagnostics`** | Running the 4 visual instruments (`godview`, `onion`, `stitch`, `compare`), evaluating Tier A/B/C telemetry rules (`F01–F16`), waiver logging, and CLI rendering. |
| **Human review notes & capture verdicts** (`.fx/notes`, `.fx/captures`) | **`fx-diagnostics`** §6.3 | Filing renders where the reviewer sees them, reading and fixing notes from [fx-feedback-gui](https://github.com/PenguinBTW/fx-feedback-gui) with `fx-notes`, and proving fixes by re-rendering. |
| **Blender / GLTF assets** in `app/src/scenes/<project>/assets/` | **`fx-3d-assets`** | Project asset folders + manifests, material libraries, named parts, `setTime`/`setClips` clip playback and blending, shape keys, `assets:check` preflight, normalization and screen bounds. |
| **Code-only procedural shaders & wireframe geometry** | **`fx-procedural-modeling`** | Minimalist-3D wireframes (`LineBatch`), anisotropic normal noise (brushed metals), procedural displacement, raymarched SDFs, and recursive zoom fractals. |
| **Kinetic typography, word staggers & Hershey fonts** | **`fx-kinetic-typography`** | Stagger reveals, numeric rollers, variable font axes, Hershey vector single-stroke plotter fonts (`stroke.ts`), and knockout understroke halos (`text.ts`). |
| **Remediating telemetry flags & auto-healing** | **`fx-telemetry-remediation`** | Actionable remediation patterns for `F01–F16` flags, resolving CI export blockers, and registering machine-actionable repair directives via `heal.ts`. |
| **Timeline assembly, audio muxing & final export** | **`video-assembly-and-finishing`** | Multi-scene `project.json` assembly, FFmpeg audio multiplexing (VO + music + foley), master optical post-processing, and multi-format delivery (16:9 & 9:16). |
| **Graphics over existing video / editing footage** | **`video-assembly-and-finishing`** (Preset 4) + `docs/cli/footage-compositing.md` | `project.json` `footage` block edited into a plate by `scripts/footage.ts`; overlay scenes render with alpha (`transparent: true`) and are composited over it, with footage + VO audio mixing. |
| **Music-driven edits of existing footage** (anime edits, velocity/fan edits, AMVs, 9:16 shorts) | **`fx-footage-edits`** (`.devin/skills/fx-footage-edits/`) | Accent maps instead of beat grids, action-peak anchoring, compositing transitions that travel between clips (portal dives, panel breaks, screen walls, pop-up book), mattes that hold up, letterbox/watermark crops, continuous-audio shorts. Lists the failure modes of the first Spider-Verse attempts. |
| **Long-form videos** (animated music videos, narrated essays, behind-the-scenes; 2–15 min) and cutting a 9:16 short out of them | **`fx-long-form`** (`.devin/skills/fx-long-form/`) | Measured section/energy arcs, one-world-per-section camera journeys, diegetic text, VO/music mixing pitfalls, chunked rendering, designing shots for the 9:16 conversion, QA (frozen frames, text overflow, loudness). |
| **Minecraft-look animated music videos** (ICE style: voxel worlds that build themselves, block-letter lyrics, camera through portals) | **`mc-voxel-animation`** (`.devin/skills/mc-voxel-animation/`) | Voxel library in `scenes/mcmv/lib/` (atlas, AO mesher, GPU build anim, block words, chars, sky/particles, portals), MC-height original characters, measured lyric timing, camera clipping guard, layer-mask edit effects, 9:16 pass. |

### Upstream Foundation Skills
f(x) Studio projects adhere to global Viopls production rules:
- **`video-design`**: Universal standards (Zero HUD, diegetic 3D text, continuous camera momentum, minimum stylized 2.5D, safe zones).
- **`design-around-audio`**: Stem deconstruction, beat-grid alignment, transient hits ($V_{\text{hit}}$), and frequency mapping.
- **`design-around-narration`**: Script staging, elastic visual buffers, and `narration_guide.md` generation.
- **`viopls-art-direction`**: Aesthetic cohesion, anti-slop blacklist, and typography guidance.
- **`visual-metaphors-and-abstraction`**: Mandatory pre-production conceptual planning gate (`visual_plan.md`).
- **`storyboarding-and-blocking`**: Shot-scale hierarchy, 180° spatial axis, and saccadic gaze anchoring (`storyboard.md`).
- **`sound-design-and-foley`**: Tactile sound effects, spectral budgeting (Vocal Sanctuary Rule), and `sound_design_guide.md`.
- **`shorts-retention-design`**: 9:16 vertical composition, mobile safe-zone clearances, zero-second hooks, and retention pacing.

---

## 2. Core Subsystems & Workspace Layout

f(x) Studio projects are isolated inside `app/src/scenes/<project_name>/`:

```
app/
├── src/
│   ├── engine/             # Core Engine Plumbing (Managed via fx-engine-dev)
│   │   ├── audio/          # Dedicated Engine Audio Subsystem (v0.8.0)
│   │   │   ├── manifest.ts    # defineMix() DSL, validation & types
│   │   │   ├── telemetry.ts   # emitAudioTelemetry, screen projection
│   │   │   ├── smoother.ts    # 1-pole de-zippering k-to-a rate bridge
│   │   │   ├── spatializer.ts # Vector pan, Cytomic SVF LPF & occlusion
│   │   │   ├── stem_nle.ts    # Multi-stem timeline, transientLock & spillover
│   │   │   ├── dsp.ts         # Vocal sanctuary notch, split-band ducking, limiter
│   │   │   └── index.ts       # Unified subsystem exports
│   │   ├── transitions/
│   │   │   └── registry.ts    # Two-tier transition cascade resolver
│   │   ├── dsl.ts          # Declarative scene authoring DSL (defineScene)
│   │   ├── rig.ts          # 6-DOF Camera Rig (solveDollyZoom, orbitPosition, focusDistance, Bishop splines)
│   │   ├── dof.ts          # Physical thin-lens Circle-of-Confusion DoF (bilateral gather, bokeh)
│   │   ├── spectrum.ts     # Spectral colour science (Planckian blackbody, CIE 1931, emission lines)
│   │   ├── refract.ts      # Cauchy dispersion, Fresnel reflection, Descartes caustics
│   │   ├── text_lighting.ts# In-world 3D PBR extruded typography & particle deflection
│   │   ├── particles_large.ts # 500k stateless GPU instanced particles with 3D curl noise
│   │   ├── ribbon.ts       # Twist-free dynamic ribbon geometry via Bishop parallel transport
│   │   ├── transform.ts    # TransformNode & responsive LayoutNode
│   │   ├── text.ts         # Kinetic typography engine with knockout halos
│   │   ├── sdf.ts          # Instanced GPU Signed Distance Fields (cards, rings)
│   │   ├── motion.ts       # Closed-form spring ODE solver & easing curves
│   │   ├── particles.ts    # Stateless GPU analytical particles
│   │   ├── graph.ts        # Scoped render graph & track mattes (alpha/luma)
│   │   ├── lines.ts        # GPU capsule line batcher
│   │   ├── post.ts         # HalfFloat HDR optical post (bloom, halation, CA)
│   │   └── gl.ts           # FSPass fullscreen quads & Layer2D canvas
│   │   ├── gltf.ts         # Module 13: Universal GLTF / GLB 3D Asset Engine
│   │   ├── stroke.ts       # Hershey vector single-stroke plotter fonts
│   │   ├── tokens.ts       # Central design tokens & color models
│   │   └── heal.ts         # Directorial self-correction repair directives
│   ├── scenes/             # Project Scenes (Managed via fx-scenes)
│   │   ├── active.json     # Active project pointer
│   │   └── <project_name>/
│   │       ├── project.json  # Timeline manifest (scenes, cuts, audio, BPM)
│   │       ├── transitions/  # Project-local bespoke transitions (Tier 1 Cascade)
│   │       ├── audio/        # Scoped mix manifests (mix.ts) & local SFX
│   │       └── *.ts          # Scene definitions
│   └── transitions/        # Global Seam Logic (Tier 2 Cascade)
│       └── *.ts            # Global platform transition classes
├── public/                 # Static Assets (audio, models, extracted data)
└── scripts/                # CLI & Diagnostic Tools (Managed via fx-diagnostics)
    ├── render.ts           # Offline export CLI (stills, sheets, video, telemetry)
    └── visual/             # Visual instruments (godview, onion, stitch, compare)
```

---

## 3. Universal Engine Invariants [RULE]

Regardless of which sub-skill is active, all work in f(x) Studio must strictly uphold these six core invariants:

### 3.1 Closed-Form Temporal Determinism: $\text{Frame} = f(t)$
- Visual state at time $t$ must be a pure, stateless mathematical function of song or timeline time:
  $$\text{State} = f(t)$$
- **Forbidden:** Never use mutable frame-by-frame accumulators (`position += velocity * dt`).
- **Why:** The engine scrubs bidirectionally and renders sub-frame motion blur up to 324 samples per frame. Mutable state breaks random-access scrubbing and causes simulation drift.

### 3.2 WebGL State Cache Restoration
- Three.js internally caches GPU state flags (blend modes, depth test, VAO bindings).
- Whenever a custom raw GL pass, `FSPass`, or batch renderer (`SDFBatch`, `LineBatch`) flushes, it must immediately call:
  ```typescript
  renderer.resetState();
  ```
- *Failure to call `resetState()` silently corrupts the subsequent scene's depth buffer, alpha blending, or textures.*

### 3.3 Target Ownership & Clearing
- All rendering executes in linear HalfFloat HDR render targets (`THREE.HalfFloatType`).
- Every `render(f, out)` method must fully overwrite or clear its target:
  ```typescript
  gl.setRenderTarget(out);
  gl.clear(true, true, true);
  ```

### 3.4 Elimination of PCIe Bandwidth Churn
- For high-sample offline export (up to 324 spp at 4K), streaming per-frame vertex buffers over PCIe destroys performance.
- Particle systems (`AnalyticalParticles`) must allocate static GPU attribute buffers once during initialization.
- 2D cards, reticles, and UI badges must be rendered via GPU fragment shaders (`SDFBatch`), never re-uploaded from CPU Canvas2D per sub-frame.

### 3.5 Strict Font Loading Gate
- To prevent Flash-Of-Unstyled-Text (FOUT) and zero-width typography bounds that trigger false layout collision errors in CI, the engine must await fonts before Frame 0:
  ```typescript
  await document.fonts.ready;
  ```

### 3.6 Resolution-Independent Canonical Layout
- All logical coordinate layouts are authored against a canonical frame:
  $$W = 1920, \quad H = 1080$$
- Scaling to 4K (`scale: 2`) or preview displays occurs automatically at the viewport/post level.

---

## 4. Developer CLI & Operational Workflows

### 4.1 Interactive Development Server
```bash
bun dev
```
- Launches the live WebGL preview player at `http://localhost:5173`.
- **Key Hotkeys:** `Space` (Play/Pause), `.` / `,` (Step $\pm 1$ frame), `ArrowRight` / `ArrowLeft` (Step $\pm 1.0\text{s}$), `[` / `]` (Previous/Next scene boundary), `l` (Loop scene), `h` (Toggle HUD).
- **URL Parameters:**
  - `?project=<name>`: Switch active project directory.
  - `?only=<scene_id>`: Isolate a single scene.
  - `?t=<seconds>`: Jump directly to a timeline offset.

### 4.2 Headless Rendering & Diagnostics
```bash
# Capture still frames at exact timestamps
bun scripts/render.ts stills --project <name> --t 1.5,8.0,14.2 --out out/stills/

# Assemble a multi-frame contact sheet grid
bun scripts/render.ts sheet --project <name> --from 0 --to 30 --n 24 --cols 6 --out out/sheet.png

# Headless offline video export (GPU-accelerated, 8 spp motion blur)
bun scripts/render.ts video --project <name> --from 0 --to 30 --fps 60 --gpu --samples 8 --out out/final.mp4

# Run 60 fps telemetry and rule verification (F01-F16)
bun scripts/render.ts motion --project <name> --from 0 --to 30 --out out/telemetry/

# Graphics over existing footage (project.json "footage" block; docs/cli/footage-compositing.md)
bun scripts/footage.ts stills --project <name> --t 1.5,6,12   # composites over the edited plate
bun scripts/footage.ts video  --project <name> --samples 2    # final composite with footage + project audio
```

---

## 5. Agent Triage & Execution Decision Tree

When handling any user prompt involving f(x) Studio, follow this sequential triage process:

```
                               [ INCOMING PROMPT ]
                                        │
             Is the user asking to modify engine core internals?
                                ├── YES ──► Load: fx-engine-dev
                                └── NO
                                        │
             Is the user connecting scenes or adjusting a transition cut?
                                ├── YES ──► Load: fx-transitions
                                └── NO
                                        │
             Is the user running QA, debugging visual bugs, or exporting?
                                ├── YES ──► Load: fx-diagnostics
                                └── NO
                                        │
             Default Creative Task: Creating or modifying a scene
                                └─────────► Load: fx-scenes
```