---
name: mc-voxel-animation
description: Making jaw-dropping, ICE-style Minecraft-look animated music videos in f(x) Studio — a continuous visual journey that is distinctly Minecraft yet goes beyond what Minecraft can do. Covers grand monumental architecture, creative choreographed block transitions, bespoke scenes-within-scenes transitions, floating and world-grounded block lyrics with mandatory measured audio/lyric sync, the First 3 Clipping Checks on every new scene, no artificial self-limiting, measured reference metrics, and the full mcmv/mcloser library.
---
# ICE-style Voxel Music Videos in f(x) Studio

## Core Creative North Star
1. **It must feel like a journey.** Every video is a continuous spatial and emotional voyage, not a slideshow of disconnected rooms. One place flows into the next — climbing, diving, flying through portals, book pages, paintings, windows, snow globes, and stained-glass tunnels — with persistent subjects carrying the thread across biome and world swaps.
2. **Distinctly Minecraft, yet beyond what Minecraft has.** Keep the unmistakable voxel soul: real 1-block grid scale, 16×16 pixel textures, vertex AO, MC-proportion characters (32 px = 2 blocks), lush biomes, ruins, cities, interiors, and floating dioramas. Then push **beyond** vanilla Minecraft with shader-grade cinematography (golden-hour god rays, bloom, DOF, soft shadows, water reflections, color grading), impossible gravity/architecture, worlds-within-worlds (`makeNest()`), fluid physics-defying block assembly, and 2D/3D mixed media (sparkle line art drawing hearts/rings/crowns, comic speed-line bursts, character-mask outlines, silhouette impact frames, magnetic tape ribbons, kaleidoscope tunnels).
3. **Buildings and structures lean big, impressive, and grand.** Default to monumental architecture: towering cathedrals, sprawling terraced sky-cities, giant clockwork arches, multi-story libraries with wrap-around balconies, grand suspension bridges, sunken temples, cavernous lantern-lit grottos, and massive floating islands with waterfalls pouring into starry voids. Build with real architectural depth — buttresses, recessed windows, overhangs, trim, banners, lantern garlands, and lush foliage — never flat boxes or sparse single-room huts. Frame characters small enough in wide shots that the scale hits hard.
4. **Never artificially limit what you build.** Do **not** cut scenes, thin out foliage/crowds/particles, shrink buildings, skip nested worlds, or simplify transitions because "it will take a while to render" or "it's a lot of work / a lot of sets." If an extra sub-scene, denser wildlife, grander skyline, or bespoke transition improves the feel, **put it in**. Optimize *how* you build (reusable set-piece generators, instancing, GPU vertex-shader animation, chunked rendering) — never compromise *what* you build.

## What "Incredible / Amazing" Means (The Masterpiece Bar)
When the user asks for something "incredible", "amazing", "insane", or "next level", do **not** stop at "decent" or "technically working." Hit every one of these:
- **Always something to look at, but it must breathe:** continuous camera flight and motion at foreground, midground and background depths (falling petals, birds/butterflies/fish, glowing debris, assembling blocks, swaying foliage, fireworks, sparkle trails), with the rhythm **move -> land -> read -> move**: fast doorways between lyric lines, then a held, readable moment for each line (see `ice-design` §2-3). A new place roughly every 1-2 bars, not every beat; never so fast that a lyric is on screen for under ~0.7 s.
- **Jaw-dropping "OMG" beauty in every frame:** any paused frame should look like a wallpaper — dramatic silhouettes, warm sun/god rays, rich lantern bloom, layered skylines, atmospheric fog, intentional color palettes.
- **Bespoke, custom transitions that make someone wonder how many hours just the transition took:** avoid lazy hard cuts (save rare hard cuts for massive musical hits) and never use generic fades. Engineer spatial transitions that travel *through* things:
  - dolly out of a living pop-up diorama to reveal a candle-lit desk and open book, then dive into the next page;
  - fly up a skyscraper with a barrel roll and dive straight into a spinning stained-glass tunnel;
  - push through a swarm of floating polaroids (`polaroid()` + `makeNest()`), each one rendering a different live moving world, then dive into one frame until it fills the screen;
  - dive into a snow globe, screen, mirror, painting, or a character's eye to emerge inside the next world;
  - tear down the current room in reverse-build stream mode so its own blocks swirl past the camera and assemble into the next cathedral ahead.
- **Intricate scenes within scenes & sub-parts of a broader world:** populate the broader world with distant landmarks from earlier/later in the journey, visible glowing interiors through windows, side alleys, bridges, floating sub-islands, townsfolk doing chores (`townsfolk`), companions (`Pip`), and wildlife (`Flock`, `School`).

## The Reference & The Standard (Hit These Numbers)
**The ONLY quality reference is the image set in `C:\Users\brosf\Documents\A vio projects\VioPls\refrences\mc animation\`**
(`sheet.jpg`, `sheet2.jpg`, `sheet3.jpg` contact sheets + `f_*.png` frames). Study them before storyboarding and again during
QA — dense glowing cities at night, vast flower meadows, pop-up book dioramas on candle-lit desks, portal rings, god rays,
underwater hearts, fireworks, and huge block lyrics physically built into the world. **Nothing else is good enough to imitate —
in particular the existing `mcmv` / `mcloser` outputs are nowhere near the required quality and must never be used as a visual
reference** (they exist only as library machinery + failure examples).

Motion/cadence targets measured on ICE-style animation (`python scratch/loser/refstudy/motion.py`):

| metric | target | mcmv (too slow) | mcloser v1 (failed) |
|---|---|---|---|
| motion = median mean-abs frame diff @12 fps, 160×90 grey | **14.7–20.6** | 7.9 | 4.1 |
| hard cuts / min | **6–26** | 13 | 52 |
| distinct setups | **one every 1–2 s** (~25 in 40 s) | one per ~16 s | one per ~20 s |
| seconds with near-still frames | **0–2 %** | 4 % | 6 % |

A video is not done until every section meets the motion median, cut rate, and setup cadence above — **and** holds up visually side-by-side against the reference images in `refrences/mc animation/`. **Visuals is much more important if you believe more would make a scene worse in feel and visuals you can bypass this rule**

## Creative Block Transitions (Blocks Must Never Just Appear)
Blocks must **always** enter, transform, and exit with intention — never pop in statically. Vary the transition method across consecutive shots so the viewer is constantly surprised:
- **GPU `VoxelWorld` build modes** (`U.uBMode`, `uBT`, `uBO`, `uBS`, `uBH`, `uBD`, `uBJ`, `uBDir`, `uBSrc`, `uBAxis`, `uBGlow`):
  - `0` **Drop / Rise** (`uBDir = +1` or `-1`): blocks rain from above or erupt from below with spin and overshoot bounce.
  - `1` **Stream** (`uBSrc`, `uBGlow > 0`): blocks spiral out of a focal source (portal, character's hand, sky rift, book spine) along curved Bezier arcs, glowing in flight before snapping into their slot.
  - `2` **Scan** (`uBAxis`): a sweeping plane pops blocks in with elastic overshoot along any axis (floor-to-ceiling, left-to-right, diagonal).
  - `3` **Shockwave**: already-built terrain/buildings ripple upward in an expanding ring on bass drops or landings.
- **Reverse / Rewind disassembly:** drive `uBT` backwards to tear down a set into a glowing block stream that feeds the next structure.
- **Architectural staging:** split a grand structure into multiple `VoxelWorld` layers (foundation → pillars/walls → arches/roof → glowing lanterns → foliage blooming) with staggered `uBT` and different modes so it constructs like a master timelapse.
- **Dynamic `BlockSwarm` choreography:** individual blocks forming stepping-stones right beneath a running character's feet, swirling into a vortex tunnel ahead of the camera, or exploding outward on impact hits.
- **Subject continuity, world swap:** keep characters doing one continuous action (climbing, running, flying, holding hands) while the world behind them swaps every 0.3–0.6 s via vertical light/glitch wipes (`fx.wipe`), portals, or sweeping `SCAN` waves.
- **Critical rule:** call `voxelWorld.build(offset, false)` (disable interior face culling) for any `VoxelWorld` that animates its build so blocks don't look hollow mid-flight.

## Sung Lyrics in Blocks (Floating + Grounded) & Mandatory Audio-Timing Rules
When animating to sung lyrics, put the lyrics in **voxel blocks** anchored in 3D space (real depth, scene lighting, parallax — **never** locked flat to the camera as a HUD overlay).

### Mix Floating AND World-Grounded Placements
Never make every lyric line float in mid-air. Deliberately alternate and combine:
- **Grounded to the world (required throughout the video):**
  - Colossal architectural block letters standing physically on terrain, rooftops, bridges, or plazas (`GiantLine` with `px >= 2`) that characters can stand beside, run past, climb, or stand on top of;
  - Giant block words laid flat/carved into a meadow, courtyard, or cliffside (`GiantLine` with `flat: true`) revealed by a soaring crane/overhead shot;
  - Lyrics mounted flush onto building facades, neon storefronts, billboards, arches, or ruin walls.
- **Floating in the world:**
  - Stacked phrase compositions assembling in ~3 frames per word from flying sparks/blocks with overshoot (`LyricLine` styles: `chunky`, `neon`, `sparkle`, `bubble`, `sky`), with the accent word bigger and recoloured;
  - Words weaving through a swarm of floating picture frames or hovering over floating islands;
  - Letters popping in at ~0.05 s/letter along a curve or drawing on along a `SparkleLine` trail.

### Mandatory Audio & Lyric Verification Rules (Double-Check Every Line & Timestamp)
**Measure, never guess; never type lyrics yourself.** Always follow and double-check every step:
1. **Source text:** lyrics come strictly from the file the user supplies. Pick the **KEY lines** (hooks, emotional/story beats — roughly one third of the lines in a segment) and show each selected line **in full**, word by word on the measured onsets. Cherry-picking 1–2 words from a line breaks the sync and feel — don't. Unselected lines get no text; the world carries the beat there.
2. **Song structure:** run `python scripts/analyze_song.py --audio <file> --out <json> --verify` for verified beats, bars, and sections.
3. **Vocal-stem alignment pipeline:**
   - Isolate vocals: `python -m demucs -n htdemucs --two-stems vocals`
   - Transcribe word timestamps on the vocal stem with `faster-whisper` (load audio with `librosa` at 16 kHz).
   - Align the user's words to the recognised words via DP on letter similarity (in memory only).
   - Snap word starts to the nearest vocal onset / steepest RMS rise (±0.12 s).
   - **Fix line-first words that land in silence or in the previous sustain:** if the gap to word 2 is `> 1 s` OR the vocal RMS at word 1's start is `< 0.1`, move word 1 to the steepest RMS rise just before word 2.
   - **Plot and visually inspect:** plot every word (index labels only) over the vocal RMS curve and inspect every selected line before building scenes. Worked reference scripts: `scratch/loser/align_lyrics.py`, `fix_lyrics.py`, `plot_words.py`.
4. **Word animation timing:** each word begins assembling **2–3 frames before** its measured onset and finishes in **≤ 0.25 s**; the full accumulated line holds until **0.3 s after** its last word, then bursts or streams out into the next setup.
5. **Final audio-sync double-check:** before final render, verify selected lyric lines against the RMS plot and a test mux with audio so no word is early, late, truncated, or missing.

## Characters
- Standard MC height: **32 px = 2 blocks** (head 8, body 12, legs 12, arms 4 or 3 wide).
- Original designs only (never Steve/Alex or Mojang mobs) with a strong silhouette feature and colours that pop against the environment (`mcloser/lib/chars2.ts`).
- Stage characters in medium/wide shots so the grand world reads; save close-ups for key emotional beats.
- Animate actions that read clearly at a distance (climb, run, jump, dance, hold hands, sit, throw, look up in awe); snap poses on musical hits.

## First 3 Mandatory Checks on Every New Scene (Non-Negotiable Gate)
Immediately after building any new scene or set — **before** polish, motion tuning, or moving on — run and pass these 3 checks on **every frame** of the shot:
1. **Player / Character Clipping Check:**
   - Do every character's (and companion's) feet sit **exactly** on the top surface (`blockY + 1`) of the supporting floor/stair/roof/letter?
   - Do **zero** body, limb, head, or accessory voxels overlap any placed solid block, wall, pillar, tree, prop, or floor?
   - Verify **both** programmatically (sampling character AABBs against `solid(x, y, z)` / `hAt(x, z)` across the shot's full time range) and visually on dense contact sheets. (In `mcloser v1`, Lou was waist-deep in a block for 25 s because this wasn't checked.)
2. **Camera Clipping Check:**
   - Does the camera path — **including** its near plane, FOV frustum corners, and any procedural camera-energy / handheld / orbit-drift / beat-push offset — stay completely clear of solid blocks, ceilings, walls, overhangs, foliage trunks, and props on every frame?
   - Never rely solely on a fallback camera guard to hide a bad path; fix the camera spline and verify visually that no block face slices across the lens or flashes dark.
3. **Lyric Clipping Check:**
   - Do block lyrics (`GiantLine`, `LyricLine`, `BlockWord`) stay completely clear of unintended intersections with terrain, buildings, trees, characters, and the camera frustum?
   - **Grounded lyrics:** must sit cleanly *on top of* (`y = surfaceY`) or *mounted flush against* their supporting structure — never half-buried in a slope, poking through a wall, or skewering a character.
   - **Floating lyrics:** must maintain clear 3D breathing room from walls, roofs, trees, and the camera path so letters are never sliced, occluded, or clipped by the viewport edge (check both 16:9 and 9:16).

## Text QA Tool (mandatory for every lyric shot — eyes alone miss it)
Visual checks repeatedly missed lyrics hidden behind buildings, rendered above/behind the camera, or cut by the frame edge. Every
voxel MV built on `losermc/lib/stage.ts` must pass the automated text QA before any final render:
- `cd app && bun scripts/lmc_textqa.ts --from <a> --to <b> --step 0.25 [--vertical]` renders 1-sample frames and reads
  `window.__lmcText` from `Stage.textQA(t)`: for every built, not-yet-exited word it reports the % of its front-face points inside the
  frame and the % hidden behind solid voxels (march from the camera through every registered occluder grid). Failure = inFrame < 95 %
  or hidden > 10 %. Aim for ~0 failures (exits/landings excepted) in 16:9 **and** 9:16.
- Register every occluder: `addWorld()` does it for static grids; moving worlds (floating islands, lifts) must push
  `this.occluders.push({ g, off: (t) => [x, y, z] })` with their per-time offset.
- Moving text (signs riding a plane, lines falling with the character, island-attached words) must use live centres (`wordFocus`
  transforms the stored local centre by the mesh's matrixWorld) — stale build-time centres steer the camera to empty sky.
- Fix patterns that worked: lines ride a group that moves with the subject and turns to face the camera; text sits **above roof lines**
  from the camera's actual height (compute the sightline), never inside balcony rings / lanes narrower than the row; narrow rows
  (2 words) in tight streets; `Stage.lyricGuard` eases the look toward the on-screen line and widens the lens to fit it.
- Anything that reads a world position inside `shot()` (camera follows, lyric focus) must call `obj.updateWorldMatrix(true, false)`
  first: parent matrices are only refreshed inside `renderer.render`, so stills/QA (non-sequential times) otherwise use the previous
  frame's positions and the camera points at empty sky.
- Long lines in narrow spaces (falling shafts, lanes): show them as sequential chunks of 1-3 words at one spot, each chunk exiting
  when the next is sung — compact, always in frame.
- Pair it with `scratch/losermc/tools/clipcheck.ts` (character / camera / lyric clipping) and still review sheets by eye.

## Workflow
1. **Measure the song & verify lyrics** (`analyze_song.py` for beats/bars/sections + full vocal-stem alignment, RMS snapping, line-first fix, and RMS plot inspection above).
2. **Storyboard first — show it to the user before building:** a shot per bar (or half-bar on choruses) specifying time range, grand setup / sub-world, subject action, continuous camera move, block-transition method, bespoke transition in/out, lyric line (floating vs. grounded + style), multi-depth effects, and energy level.
3. **Build a rich library of grand set pieces** (monumental buildings, biome patches, interiors, floating dioramas, nested worlds, swarms, sparkle trails, text styles) so 50–70 distinct setups are fast to compose and remix with fresh camera paths, times of day, and world swaps.
4. **Per section — First 3 Clipping Checks + Visual & Motion QA:**
   - Run the **First 3 Mandatory Checks** (character clipping, camera clipping, lyric clipping) and fix every failure.
   - Run the **Text QA Tool** (`bun scripts/lmc_textqa.ts`) over every lyric window and fix every hidden / out-of-frame word.
   - Render dense contact sheets (every 0.5 s), run `python scratch/loser/refstudy/motion.py` against the target table, and compare frames side-by-side with the reference images in `C:\Users\brosf\Documents\A vio projects\VioPls\refrences\mc animation\` (density, scale, lighting, colour, lyric treatment — if our frames look thinner or flatter, rebuild).
   - Rebuild any shot that feels thin, slow, or merely "decent" until it hits the masterpiece bar.
5. **Render & finish:** render 40 s chunks at `--samples 4`, concat, mux audio normalised to −13/−14 LUFS (true peak < −1 dB), verify lyric sync with audio, and produce the 9:16 vertical pass (`VIEW.vertical`).

## Engine voxel subsystem (`app/src/engine/voxel/`) — USE THIS for every new voxel project
Project-independent, deterministic f(t). Pure `core/` (bun-importable: QA runs headless) + three.js `render/` + `gen/`.
| module | use |
|---|---|
| `core/tiles.ts` `core/blocks.ts` | ~250 own-art 16x16 tiles (animated water/lava/portal/fire), ~320 blocks: cubes, slabs, stairs, fences, walls, panes, plants (cross), petals/carpets (flat), vines, torches, lanterns, chains, candles, water, glass; grass tint. `defineBlock()` / `TILES.add()` to extend. |
| `core/grid.ts` `core/light.ts` `core/mesh.ts` | 16-bit chunked grid (id + state: stair facing, slab half, log axis), flood sky + block light with timed lights (ignite / go dark), mesher with AO, shapes, **time-aware culling** (spans: blocks appear/vanish without hollow faces), emissive windows (`emisWindow`), per-block waves (`centres`). |
| `core/choreo.ts` | **Flights** = the one model for moving blocks (Ease/Arc/Ballistic/Pop/Drop/Vortex/Rattle; t0 depart, t1 arrive, t2 vanish/stay), orderings (distance/axis/height/flood/beat quantise), `timeRemap` (slow motion), `matchCells` (morphs), `fracture` + `topplePose` + `solveImpact`, `rubbleFlights` (designed rubble piles, e.g. `heartMound`). |
| `core/rig.ts` `render/character.ts` | MC-proportion rig + pose library (walk/run/sit/fly/fall/climb/cheer/hug/holdHand/holdUp/dance/...), `partPoses` (render + QA share matrices), `pathWalker` (feet glued, gait from distance); skins from a `Look`; `VoxelCrowd` (instanced, skin array, held lanterns). |
| `core/font.ts` `core/lyrics.ts` | chunky + block pixel fonts (heart glyph), `layoutLine`, measured timing (`wordWindow`: -2.7 frames, <= 0.25 s), `letterFlights` (stream/pop/drop/rise), `windowWords` (window typography on facades). |
| `core/qa.ts` + `scripts/voxqa.ts` | First 3 Checks at every frame, headless: `bun scripts/voxqa.ts --spec scripts/qa/<project>.ts --fps 30 [--vertical]`. |
| `gen/` | `terrain.ts` (height fields with rivers/lakes/mountain ring/flats, 12 biomes, dense ground cover, trees, coarse far ring to the horizon), `trees.ts`, `city.ts` (roads, lanterns, townhouses/shops/apartments/towers with relief), `skyscraper.ts` (deco tower, curtain face for window typography, apartment + balcony), `interior.ts`, `brush.ts`. |
| `render/stage.ts` | `VoxelStage` Scene base: sky, sun shadows fitted per shot, looks (`render/looks.ts`: goldenHour/day/nightSnow/dawn + `lerpLook`), engine post (AgX, bloom, volumetric rays at the projected sun, depth DoF), `addGrid/addFlights/addPiece`, `uWorldSat` selective colour. |
| `render/nest.ts` `render/overlay.ts` `render/life.ts` `render/particles.ts` | `GlobeNest` worlds-in-worlds + cut-free dive (camera mapping), `RevealLines` (blueprint wireframes, sparkle hearts), flocks with scatter, sky lanterns, stateless particles (petals, snow, dust walls, shards, fireworks). |
| `render/pack.ts` + `scripts/mc_textures.py` | **Real vanilla textures for personal renders**: `python scripts/mc_textures.py --jar <client.jar>` extracts 1,093 block textures from the user's own jar into `app/public/mcpack/` (gitignored, never commit / distribute). The atlas swaps them in at startup (animations, grass overlay, emissive maps); without the folder the procedural tiles are used. ICE renders real vanilla textures. |
| `core/vanilla.ts` | ~800 blocks under vanilla names (16 colours x wool/concrete/powder/terracotta/glazed/glass/pane/carpet/candle/shulker, 9 woods x planks/log/stripped/wood/stairs/slab/fence/gate/trapdoor/door_lower/door_upper/leaves/sapling, all stone families + walls, copper stages, ores, nether/end, workstations, crops, corals). Texture blocks in 5-8 related materials per surface. |
| `core/cine.ts` | **Camera grammar**: shot list, ONE eased move per shot (static / line / orbit / follow with windowed smoothing / dolly-zoom), hard cuts on beats. `checkSmooth` in voxqa flags turns > 90 deg/s and jerk (v2 had 296 failing frames; v3 3). Never blend hermite keys across shots or chase a raw moving target. |
| `render/doodle.ts` (`stage.doodles`) | Mixed-media 2D layer anchored to world points: chalk strokes that draw on and boil at 12 fps, hearts / stars / sparkles / circles / arrows, speed lines, halftone shock rings, 2-3 frame comic impact frames, kinetic words. |
| `gen/palette.ts` `gen/buildings.ts` `gen/skyscraper2.ts` `gen/cave.ts` `gen/island.ts` | Builder palettes (noise-clustered mixes), timber houses / round towers / church / bridge / stalls / fountain / well, art-deco tower v2 (3-depth relief, terraces, sunburst crown), lush ravine (glow vines, lichen, waterfalls, rope bridges), floating islands. City `style: 'medieval'`. |
ICE shot grammar used in losertower v3 (`STORYBOARD.md` "v3.1"): composed diorama per shot, characters medium/close with expressions (`VoxelCharacter.setFace`), one clean move, beat cuts or travel-through transitions (crack dive, window, globe, lantern lift), lyrics in the world, a doodle accent most shots.
Worked example (30 s stress test): `app/src/scenes/losertower/` (`world.ts` pure compose, `tower.ts` render, QA spec `app/scripts/qa/losertower.ts`). Lab: `voxlab/lab.ts`. Unit tests: `bun scripts/test_voxel.ts`.
Lessons from losertower: keep world composition pure so voxqa can check it; every timed window needs an *emissive* block (`deco_window_lit` + `emisWindow`); top-down text needs the camera slightly south of the look point (screen up = north); characters on moving pieces must stand clear of spires/rails (QA finds it); budget ~5 s compose for a 500x500 city + horizon ring.

Shot-for-shot recreation of a real ICE video (measure the reference, REF|OURS compare loop, TTF block letters, glossy 3D script, pop-up book, heart-hole shaft, pixel wings, B&W world, POV ending, pitfalls): see the `ice-recreation` skill (`.devin/skills/ice-recreation/SKILL.md`), worked example `app/src/scenes/icefairy/`.

## Legacy library (`app/src/scenes/mcmv/lib/` & `app/src/scenes/mcloser/lib/`, project-local, do not extend)
| file | use |
|---|---|
| `mcmv/lib/atlas.ts` | 48 procedural 16×16 tiles + emissive atlas (our own art). |
| `mcmv/lib/voxel.ts` | `VoxelWorld` (AO meshing, **integer coordinates only** — fractional coords corrupt keys), GPU build modes `0` drop/rise, `1` stream (`uBSrc`), `2` scan (`uBAxis`), `3` shockwave + flight glow (`uBGlow`); pass `build(offset, false)` while animating; `BlockSwarm`. |
| `mcmv/lib/build.ts` | Procedural terrain/architecture helpers (`fbm`, `hash2`, `tree`, `column`, etc.). |
| `mcmv/lib/words.ts` | 5×7 voxel font, `layoutText`, `BlockWord` (`drop`/`rise`/`fly`/`pop`/`swirl`, burst-out). |
| `mcmv/lib/env.ts` | `Sky` (**never** point `sunDir` straight up — NaN sky blows the frame white), clouds, particles, water, fireworks. |
| `mcmv/lib/core.ts` | `World`, camera splines (`evalCam`, `applyCam`), `portalMaterial`, `VIEW.vertical`. |
| `mcloser/mv.ts` | Master scene with camera guard, portals, character-mask compositor (outline, impact frames, tint, invert, silhouette, kaleidoscope, light/glitch wipe, comic speed-line burst, god rays, lens flare, grade). |
| `mcloser/lib/sets.ts` | Multi-set `section()` world (swaps sets on beats around continuous subjects), 10 `BIOMES` + `patch()` terrain generator, `makeNest()` for live worlds-within-worlds render targets (snow globes, polaroids, screens, eyes). |
| `mcloser/lib/giant.ts` | `GiantLine` — monumental world-grounded voxel lyrics (standable/flat/vertical) that stream in/out on measured word onsets. |
| `mcloser/lib/lyricline.ts` | `LyricLine` — full-line word-by-word floating/anchored block phrases (`chunky`, `neon`, `sparkle`, `bubble`, `sky`) fitted to frame width with accent word scaling. |
| `mcloser/lib/chars2.ts`, `lyr.ts` | MC-height original characters (`McChar`); aligned-lyrics loader. |
| `mcloser/lib/foliage.ts` | `Plants` & `PL` — instanced wind-swaying MC grass, flowers, ferns, mushrooms, kelp, coral scattered on top faces. |
| `mcloser/lib/life.ts` | `Pip` companion, `townsfolk()` doing chores/patrols/cheering, `Flock` (birds/bats/butterflies), `School` (fish). |
| `mcloser/lib/fx2d.ts` | Beyond-MC elements: `SparkleLine` (draws heart/ring/star/crown/scribble), `TapeRibbon`, `polaroid()` live-texture frames. |

## Failure Log (Do Not Repeat)
- **mcmv:** meh sets, but ~half of ICE's motion, one setup per ~16 s, chibi characters instead of MC scale, camera clipping into geometry, about 2-3/10 generous compared to ice.
- **mcloser:** effort went into tooling and 7 thin worlds written in one pass each; empty voids and neon instead of rich Minecraft places; "flashy" faked with screen effects instead of building events; close-ups against black; 52 hard cuts/min with almost no motion inside shots; 1–2 cherry-picked words per line broke lyric feel; camera-locked text read as a HUD overlay; character stuck waist-deep in a block; QA checked for crashes instead of clipping and reference density. Maybe 2/10 generous compared to ICE.
