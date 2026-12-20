---
name: fx-footage-edits
description: Planning and building music-driven edits of EXISTING footage in f(x) Studio (anime edits, velocity/fan edits, AMVs, hype trailers, vertical shorts). Song + accent maps, shot harvesting, mattes, action-peak sync, compositing transitions that travel between clips, 3D set pieces, 9:16 shorts. Includes the failure modes of the first Spider-Verse attempts and what fixed them.
---
# Footage Edits (anime / velocity / fan edits) in f(x) Studio

Use this when the job is "cut existing clips to a song and make it feel like a top human editor made it": over-the-top anime
edits, Spider-Verse-style velocity edits, AMVs, trailer remixes, TikTok/Shorts versions.

Worked examples (read the code before building a new one):
- `app/src/scenes/prime_noah/edit.ts`: over-the-top anime edit, 3 clips, one effects shader, kanji/text slams, cut-outs.
- `app/src/scenes/spiderverse/sv4.ts` (+ `PLAN_v6.md`, `PLAN_v4_gemini.md`): the final Spider-Verse edit; portal dives, panel
  break, pop-up comic book, screen wall, mosaic, parallax holds, matte text. `sv4_short.ts`: the 9:16 short.
- Engine pieces: `app/src/engine/footage.ts` (`FootageSource`), `scripts/footage.ts frames`, `scripts/footage_matte.py`,
  `scripts/footage_matte_refine.py`, `scripts/footage_shots.py`, `scripts/footage_analyze.py`, `docs/cli/footage-compositing.md` §6.

---

## 1. What went wrong before, and what fixed it

The first three Spider-Verse versions were rated "awful", "a slideshow with transitions", "random cuts". The Prime Noah edit and
Spider-Verse v4–v7 landed. The difference was never polish; it was these decisions:

| Failure (v1–v3) | Why it failed | What worked (v4–v7, Noah) |
|---|---|---|
| Comic captions, "THWIP/VRRRM" lettering, squiggle rings, dot backgrounds on top of the footage | Decoration instead of editing. Clip-art over the best-looking animation there is | Match the genre: **footage-first** for velocity edits (flash comes from camera work + compositing); heavy graphics only when the brief IS over-the-top (anime edit). Text only as rotoscoped title moments behind the subject |
| One clip at a time with whips/zooms between them | That is a slideshow with transitions | **Travel between clips**: the next clip lives inside the current one (portal dives through pupils, holes, silhouettes), panels slam together, characters leap across panel gutters, a screen wall collapses, a page turns into the next shot |
| Cuts on the beat grid | Trap/half-time songs don't hit every beat; grid cuts land on nothing and feel random | **Accent map**: cut only on detected heavy hits (tier 1), micro events on lighter ones (tier 2), snap grid times to the nearest real hit within 80 ms |
| Effects that start on the hit | Everything reads 100+ ms late | **Peak at the hit**: anticipation (whip-out, zoom-in, ramp) starts 6–8 frames before; the cut, peak velocity and flash land on the hit; only decay after |
| Clips placed by boundaries | The punch lands 15 frames after the snare | **Action-peak anchoring**: measure each clip's motion-energy peak and place it on its hit with a V-curve speed ramp |
| 4-bar set pieces (screen wall, split panels) | Lingering; viewers scroll away | **1-bar cap** per trick (2 for a climax). Slam in 6–10 frames on a hit, release within a beat, propel into the next clip |
| 10 s quiet intro, 2-beat shots | Dead | Start 2–4 bars before the drop (or on the most impressive bar for shorts); an idea every 1–2 bars, something happening every half beat |
| Slow-mo of 12 fps animation | Freezes | Interpolate hero shots (`minterpolate` to 72 fps) or keep slow-mo short; ramps race in then glide |
| Watermarks and letterbox bars left in frame | Instantly amateur | Detect letterbox per clip; base zoom ≥ 1/(1−2·bar) (+0.03); crop channel logos (zoom ≥ 1.2–1.24, `uCrop` on 3D quads) |
| ISNet mattes with holes (mask lenses, black suits) | Text shows through the hero; "badly rotoed" | Two models (ISNet general + isnet-anime) ∪ a luminance key near the subject, fill holes, drop specks, guided-filter refine at full res; **look at the matte** before using it; if roto can't work, change the design (Hobie on a torn-paper zine card instead of a cut-out) |
| A neon ring drawn around an eye as the "portal" | Fake; doesn't belong to the image | Use the image's real structure: the pupil is the portal (dark key that grows), the Spot's hole, a glowing core, a silhouette |
| 2.5D parallax on a crowded shot | See-through ghosts of other characters | Parallax only on one clean subject; full mode + text behind for group shots |
| Loud SFX layer of whooshes and booms | "Way too loud and in the way" | Fan edits: **music only** unless asked; at most one subtle sub hit |
| Audio splice to shorten a short | Cut a vocal mid-phrase; obvious | Keep the audio **continuous**; jump the visuals by whole bars so the grid lines up |
| Judging by intention | You cannot hear the song | Measure: cut audit against the accent map, stills of every system, 4 fps strips; ask the user for timestamps |

The single biggest lesson: plan the edit as **one continuous journey with a signature idea per bar or two**, then build the systems
that make those ideas reusable. Patching a weak plan with more effects never worked.

---

## 2. Workflow

### 2.1 Brief → genre rules (ask if unclear)
- **Over-the-top anime edit** (Prime Noah): constant effects are the point: impact frames (white / invert / ink / silhouette),
  speed lines, text slams and kanji, cut-outs over generated bursts, echo trails, auras, an SFX layer is fine.
- **Velocity / fan edit** (Spider-Verse): footage is the star. Flash = speed ramps, beat zoom bounces, motion-blurred shakes,
  eased whip/zoom/spin transitions, flicker frames, glow, colour. Compositing ideas between clips. Text only as roto titles.
- Format: 16:9 long + 9:16 short is the usual pair (ask once; vertical needs re-framing, see §2.8).

### 2.2 Song
- Pick for the edit, not the fandom: dense, varied accents (808 hits, claps, rolls), a clear dead-stop before the drop, 110–130 BPM
  suits 60 fps 3D moments (a beat ≈ 30 frames). `python -m yt_dlp -x --audio-format mp3 "ytsearch1:<song> official audio"`.
- `python ../scripts/analyze_song.py --audio <mp3> --out <json>` (run from `app/`).
- **Measure the drop yourself** from the RMS envelope (the analyzer's downbeat phase can be off by a beat or more; Superhero's drop
  transient was 8.30 s, the analyzer's downbeat 9.05 s). Fit the beat period from the heavy hits (`np.polyfit`).
- Build `accents.json` in edit time: tier 1 = strongest RMS rises / kicks (min spacing 6 f), tier 2 = strong snares/hats (≥70th
  percentile, ≥0.09 s from tier 1). Note the dead-stop window.
- Edit window = an integer number of bars. Edit 0 = song offset (`project.json` `audioOffset`).

### 2.3 Footage harvesting
- Download trailers **and full official scenes** (5–10 min scene uploads give far better shots than trailers). Note which channels
  watermark where.
- Shot detection + labelled contact sheets: `python scripts/footage_shots.py <video.mp4> [...] --out scratch/shots` (cut list +
  one thumbnail per shot labelled start–end). Pick 40–60 shots by action, motion direction and character.
- Extract **each shot as its own source** (two textures from one source can't show two times at once):
  `bun scripts/footage.ts frames <clip.mp4> --id <id> --project <p> --from a --to b --fps 24 --q 2`.
- For video walls make 640 px copies (`<id>_s`) and update them at 8 fps; 24 full-HD sources at once crashes the page.
- **Restart Vite after writing frames or mattes** (it 404s new files as `index.html`).

### 2.4 Per-shot analysis
- `python scripts/footage_analyze.py --project <p>` writes `anchors.json` (motion-energy action peaks + pan vectors in/out),
  `letterbox.json` (dark bars → base zoom) and `track.json` (matte centroids for 9:16 re-framing) into `app/src/scenes/<p>/`.
  Run it again after mattes exist to get the tracks.
- Mattes: `python scripts/footage_matte.py --dir app/public/footage/<p>/<id> --model scratch/models/isnet-general-use.onnx
  [--model2 scratch/models/isnet-anime.onnx --dark 0.22 --fill-holes --min-area 0.006]` then
  `python scripts/footage_matte_refine.py --dir ...`. Always make a frame | matte sheet and look at it.
- Portals: pick centre/size **by eye on a 10 % grid sheet**; automatic detection picks letterbox bars and edges.

### 2.5 Plan (write `PLAN.md` before code, then run the grounding gate)
- A bar-by-bar map: what is on screen, which hit each action lands on, the move, the transition.
- 4–6 signature systems reused across the edit. Ones that worked: portal dive chain, screen wall + dead stop + burst through glass,
  frame-break panel, panels 2→4→smash, panel break with a leaping roto sprite, silhouette stencil, claw slash split, mosaic slams,
  pop-up comic book with page curl, clone echoes, 4-frame ink impact + lens shatter, roto text, dimension-hop glitch.
- Every set piece ≤ 1 bar, entered and left on hits; the intro is a hook, not a wait.

### 2.6 Build (architecture of `sv4.ts`)
- One scene: a **shot list** (`t0, t1, layers a–d with source-time maps, mode, zoom, slam, tin/tout, fx`) + a fullscreen
  compositor shader + 3D overlays drawn on top (`renderOrder -10` background quad).
- Source time maps: `vcurve()` (slam in 4.5× → valley → whip out, anchor lands on the hit), linear, freeze, ramps.
- Camera system per frame: zoom slam on the cut (`1 + slam·e^(−lt/0.07)`), damped 18 Hz shake, tier-2 pops, drift; transitions
  accelerate over the last 6 frames and decelerate over the first 6; render with `--samples 4–5 --shutter 0.75` so whips smear.
- Shared layers in dive chains so the clip inside a portal IS the next shot's clip at the same source time.
- `FootageSource.prefetch()` from the scene's `prepare(ctx, a, b)` for every layer, matte and overlay in use.
- Text behind the subject: draw to an offscreen canvas, composite in the shader as background → text → matted subject.
  After `clearRect` draw one near-invisible pixel or Chrome re-uploads a stale canvas.

### 2.7 QA (every iteration)
- Stills at every system, then a 4 fps strip of the full render.
- Cut audit: detect hard cuts in the render and compare with the accent map (target: median ≤ 2 frames off a hit).
- Check letterbox, watermarks, matte edges, text legibility, washed-out flash frames.
- Music only, loudnorm to about −10 LUFS for fan edits. Ask the user for timestamps of anything that feels off-beat.

### 2.8 Vertical 9:16 short
- Wrapper scene (`sv4_short.ts`): time remap of the long edit; **audio stays continuous**, visuals jump by whole bars
  (`SHIFT = n·BAR`) so the grid matches. Start on the most impressive bar (the portal chain) so the hook is frame 0.
- The compositor must be resolution-aware: `uRes` from the render target, `uFAR` footage aspect for cover-fit, subject tracking for
  `cx`, panels stacked vertically, sprite paths top→bottom, text measured to fit and placed above heads, portrait cameras for 3D
  set pieces (aim at the active page; top-down dive fills the frame height).

---

## 3. Pre-delivery checklist
- [ ] Every cut sits on a heavy hit; every set piece ≤ 1 bar; nothing static for more than a beat.
- [ ] Action peaks land on hits; effects peak on the hit, not after it.
- [ ] No letterbox bars, no watermarks, no see-through mattes, no ghosts.
- [ ] Transitions travel between clips; at least one "how did an AI do that" moment per 4 bars.
- [ ] Music continuous and clean; no SFX unless requested.
- [ ] Stills + strip + cut audit inspected; honest report of what is still rough.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
