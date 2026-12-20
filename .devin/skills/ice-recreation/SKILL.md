---
name: ice-recreation
description: Recreating a specific reference Minecraft animation (ICE / MinecraftICE style) shot for shot in the f(x) Studio voxel engine, synced to the same song, and what the ICE style actually is when measured frame by frame. Covers picking the reference, measuring it (0.25 s sheets, cut + motion metrics, word timing on the vocal stem), the per-section coordinate-frame architecture, the REF|OURS comparison loop, the ICE visual grammar (scale, text materials, lighting, travel-through transitions), the techniques built for the "Fairy" recreation (TTF block letters, glossy 3D script, pop-up book with page flips and a heart-hole shaft, pixel wings, B&W world, puffy hearts, POV ending) and every pitfall hit on the way. Use with mc-voxel-animation (engine voxel subsystem) whenever the brief is "make it look like this video".
---
# Recreating an ICE Minecraft animation in f(x) Studio

> Design comes first: read `ice-design` + `docs/ICE_DESIGN_GUIDE.md`. The numbers below (motion, cuts, luma) are only diagnostics to find
> sections that look static or blown out; they are not targets. Judge by watching REF and OURS side by side in motion.
> Round-2 lessons from user review: rounded clean block letters lit from the camera side, an impact that moves the world, wings as ONE
> joined butterfly, text never behind debris, nothing popping in before its moment, and every leap/dive must change the place.

Worked example: `app/src/scenes/icefairy/` = ICE "Fairy - Minecraft Animation" (40.7 s, 124.92 BPM), built in one session.
Reference + analysis + tools: `VioPls/scratch/icerec/` (`REF_ANALYSIS.md`, `PROGRESS.md`, `tools/`, `cmp/`).
The three ICE references live in `scratch/mc/ref/m1.mp4` (Fairy), `m2.mp4` (falling in love), `m3.mp4` (Lover Girl, has a BTS tail);
contact sheets in `VioPls/refrences/mc animation/`. Read `mc-voxel-animation` first for the engine voxel API.

## 1. Pick and measure the reference (before any code)
1. Pick on visuals: lighting richness, set density, number of bespoke transitions. m1 wins (shader lighting, 4 cuts in 40 s, every
   transition travels through something); m2 is flatter/cuter, m3 has vanilla-flat light.
2. Sheets: `python tools/sheet.py <mp4> <out.jpg> --from a --to b --step 0.25 --cols 8 --w 320` for the timeline, then 2x2 quads at 960 px
   (`--times a,b,c,d --cols 2 --w 960`) of every set to read materials, scale and lighting. Write the shot table (t, set, subject, camera,
   text style + placement, fx) into `REF_ANALYSIS.md` immediately: image reads get dropped from context, the table survives.
3. Metrics: `python tools/motion.py <mp4> --cuts` (12 fps, 160x90 grey mean |dframe|; per-2 s windows + luma). ICE Fairy: median 16.65,
   p75 23.3, 0 % still seconds, 4 cuts (flash 6.73, heart 10.92/11.0, pond 33.83), mean luma 81, near-still ending (1-3) on purpose.
4. Audio: use the reference's own audio (`ffmpeg -vn`), `scripts/analyze_song.py --verify` (bar grid; Fairy's white-flash cut sits exactly
   on bar 4), demucs vocals, `tools/words.py` (faster-whisper word times snapped to onsets). The on-screen words in the reference are the
   lyric truth; whisper gives the times (it misheard "carry" as "full of decay": trust the frames for text, the stem for timing).

## 2. Architecture that worked
- `timeline.ts` (pure, bun-importable): word onsets `W`, section starts `S`, one keyed Catmull-Rom camera per section (`keyed()` with
  time-parameterised keys so keys can be placed on reference timestamps), character tracks per section, `BLENDS` windows where two camera
  programs meet (lerp the endpoints instead of a hard cut: ICE keeps one take).
- One THREE scene, **one coordinate frame per set** far apart (cave at 0, desk at x 3000, stage at 6000, reef 12000, pond 15000); a group per
  frame toggled by time; each section owns its `Look`. Scale nests are just scaled groups in the same frame: desk blocks x24, props x6, the
  pop-up village x1 standing on the page, so the "pull out of the pop-up onto the desk" is one continuous camera move, no render target.
- `sets/*.ts` pure grids (fast: every set composes in < 100 ms), `jq.ts`/`fairy.ts` render. Big edits go through python patch files written
  with the write tool (exec heredocs get truncated and mangle backslashes).
- Comparison loop after every change: render stills at the reference key times (`render.ts stills --t ...`), `tools/compare.py <dir> <out>`
  (REF left | OURS right, same t), look, fix, repeat. Every 4-5 rounds render a 720p30 s1 draft (40 s in ~40 s) and rerun `motion.py`.
- `tools/camcheck.ts` (bun, from app/): camera clearance + hero line-of-sight per 0.1 s. Write it before tuning a camera inside an enclosed
  set; it replaced a dozen blind render rounds in the ravine.

## 3. The ICE grammar, measured
- **Scale**: hero ~7-12 % of frame height in establishing shots; block letters only 3-5x hero height (6-10 blocks), never 15+; letters read
  frontally against a darker wall. Close-ups are rare (fairy reveal, POV ending).
- **Text = a different material every line**: TTF-shaped voxel letters in themed blocks (sandstone, glowing purpur, lime moss, oak, mossy
  stone, blackstone + cherry leaves, pink petals laid on grass), glossy extruded script (white chrome, pastel rainbow, gold), serif small caps
  (HER/WAS, SOMETHING, OUT OF), black ink script printed on book pages, neon pixel letters (HEART LOOKING LOVE FOR TO), chunky coloured block
  letters lying on the path (CARRY), words laid flat on the path ahead of the walker (one look was all that it), script on the heart
  (TOOK, had me, hooked), white Minecraft-font pixel glow (but she wasn't real). Each word appears on its sung onset.
- **Light**: shader-pack look = soft sun from above + bright ambient everywhere (no pitch-black MC sky-light falloff), warm bloom on every
  emitter (glow berries, lanterns, candles, glowing letters), strong DoF, saturated pinks/greens, haze in depth, god rays through canopies.
- **Camera**: continuous moves with motion blur; falls, dolly-backs that accelerate, crane to top-down, dives into holes/portals; cuts only on
  the 3-4 biggest hits, each hidden by a flash or a full-frame colour.
- **Transitions** (and how they were built here): white flash on bar 4 + world goes B&W (`U.uWorldSat` 0, characters keep colour); world
  dissolves into a starry void (per-block `span` vanish + 2,600 drifting block `Flight`s); heart fills the frame -> portal garden; dolly back
  out of a pop-up village and up through its canopy onto a candle-lit desk (scale nest); pages flip (curl-deformed strips) to a heart-shaped
  hole; dive down the rabbit-hole shaft into a horizontal nether portal; portal tunnel -> stage -> checker path through the void; speed-line
  dash onto a floating island, crane to top-down over a heart maze; the puffy heart lifts into the sky (white block burst), day -> night,
  underwater on a hook, hard cut to the pond, POV arm reaching while she dissolves into words.

## 4. Techniques built for the recreation (reuse them)
| need | where | how |
|---|---|---|
| letters in any typeface built from blocks | `lib/vfont.ts` `voxelText()` | opentype.js outlines, flattened, nonzero-winding raster at N cells per em; `bold` dilation; per-glyph index for staggered builds |
| glossy 3D script / serif words | `lib/text3d.ts` `Text3D` | per-glyph `ExtrudeGeometry` with bevel, MeshPhysical presets (white, chrome, gold, rainbow vertex colours, pink, ink, blue), PMREM RoomEnvironment (`textEnv`) so metals reflect; pure `animate(t, t0, t1)` pop / exit |
| Windows script fonts (Harlow, Script MT, Times, Georgia) | `app/public/mcpack/fonts/` (gitignored, personal use) | load with `loadFont('mcpack/fonts/HARLOWSI.TTF')` |
| storybook | `lib/book.ts` | extruded cover + page-block slabs with the heart hole cut as a Shape hole, canvas page textures (paragraphs, drop caps, medallions, numbers), flips = 32-segment strips bent around the spine each frame, back page canvas mirrored |
| heart hole -> shaft | `sets/desk.ts` + `book.ts` `HOLE` | one `heartMask()` drives the page alpha cut, the slab hole and the voxel shaft footprint (keep them identical) |
| pixel-art wings | `lib/wings.ts` | rotated-ellipse wing masks on a 64 px canvas, gradient + vein lattice + eye spots, nearest filter, labels as separate planes that pop on the sung word |
| hand-painted MC skins | `lib/skins.ts` `applySkin()` | 64x64 box-layout painter per part/face; swap `VoxelCharacter.faces` |
| puffy voxel hearts | `sets/stage.ts` `puffyHeart()` | thickness = sqrt(distance to the mask edge) * 1.6 |
| B&W world, colour subjects | `U.uWorldSat`, `fx.u.uSat` | characters and MeshBasic wings ignore it |
| POV arm | `heroPQ` + hide every part but `armR` | camera ~0.5 behind the head, arm pitch -1.3..-1.6 |

## 5. Pitfalls hit (do not repeat)
- Particle kinds DUST, SNOW, PETAL, FIREFLY are **camera-wrapping ambient fields** in the shader: a `burst()` of PETAL becomes a field in a
  tiny box around the camera (giant pink blobs). Bursts must use SPARK / SHARD / BIT / CLOUD / TRAIL / FW.
- With the vanilla pack, oak/spruce/birch/jungle/acacia/dark_oak/mangrove **leaves are greyscale**; core `blocks.ts` registers them untinted.
  Re-register with `tint: Tint.Foliage` (done in `sets/blocks.ts`).
- Extra blocks/tiles must register at module import (the atlas paints once in `init()`); give them vanilla names so the pack textures them,
  and paint emissive pixels in the fallback tile or the pack derives no glow.
- Never write into a grid while iterating it with `each()` (the rose-wreath pass grew forever): page init then times out at 120 s with an
  empty browser log. Collect, then write.
- `heartMask` row 0 must be the lobes; an upside-down mask reads as a dome.
- Camera keys inside rock: check clearance numerically (camcheck) before rendering; Catmull-Rom overshoots past the last key (the camera
  dropped under the portal and rendered empty sky) - add a key just before a surface.
- Extended fonts (Archivo w1000) make words 2x too wide; use condensed widths (w620) and size letters from the hero, not the set.
- A low camera looking at flat petal letters sees nothing: raise it to ~4 blocks and look down; keep the surrounding petals a different colour.
- Exposure: smooth quartz + spotlight + bloom blew out the stage; ICE luma averages ~80, our drafts started at ~99. Grade sections down.
- The sky dome's `ground` colour fills the frame when the camera looks down from a floating island; set it per look.
- Fast endpoint blends (0.4 s between very different poses) still register as cuts in `motion.py`; hide them under flashes, bursts or speed lines.

## 6. Result and remaining gap (Fairy, final)
Every section exists and lines up with the reference at the key timestamps (sheets `scratch/icerec/cmp/`, side-by-side video
`out/icefairy/ICEFAIRY_vs_ICE_side_by_side.mp4`). Final 1080p60 x4: motion median 14.3 (ICE 16.65), 10 cut-like frames (ICE 4; 3 are the one
white flash, the rest are blends faster than ICE's motion-blurred ones), luma 92 (ICE 81), render ~14.5 fps, compose < 1 s.
Closest: opening ravine composition, B&W wings + heart ribbon, the book desk, shaft + portal, island top-down, the POV ending. Furthest:
the heart garden/village (ICE is denser, brighter, more saturated), the stage spotlight look, reef density (ICE has hundreds of fish + rose
wreath), and ICE's camera energy (more lateral motion inside shots). Next pass: raise in-shot camera motion to the ICE median, darken
sections 20-24 and 30-32, denser reef/village dressing, slower blends.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
