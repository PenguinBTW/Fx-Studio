---
name: fx-long-form
description: Planning, building, rendering and finishing LONG-FORM videos (2–15 min) in f(x) Studio — music videos / animated MVs, narrated video essays, behind-the-scenes videos — and designing them from day one so a 9:16 short can be cut out of the same scenes. Covers structure and energy arcs, scene-by-scene builds, continuous-camera journeys, voice/music mixing, chunked rendering, QA, and the long→short conversion.
---
# Long-form videos in f(x) Studio

Use for anything longer than ~90 s that has to hold attention start to finish: animated music videos, narrated essays,
behind-the-scenes / devlog videos. Read together with `design-around-audio`, `fx-scenes`, `fx-transitions`,
`fx-kinetic-typography`, `video-assembly-and-finishing`, `shorts-retention-design` and (for clips of existing footage)
`fx-footage-edits`.

Worked examples:
- `app/src/scenes/longform/` — 6-minute narrated behind-the-scenes video (word-timed captions, blurred plays behind the VO,
  window/graphics system, cue list from word timings, chunked render).
- `app/src/scenes/lfshort/lfs.ts` — the 9:16 teaser cut from it.
- `app/src/scenes/mcmv/` — voxel animated music video built as one camera journey (long form + 9:16 short from the same scenes).

## 1. Plan before code (write `PLAN.md` in the scene folder)
1. **Measure the audio first.** Songs: `python scripts/analyze_song.py --audio <file> --out <json> --verify` → BPM, downbeats,
   sections, drops, dead stops. Voice: word-level transcription (timings only). Every section boundary in the plan is a measured
   time, never a guess.
2. **Energy arc.** Write the section table: time range, musical/narrative role (intro · build · drop · breakdown · bridge ·
   final chorus · outro), energy 1–5, the ONE idea of the section, camera language, palette. A long video needs contrast:
   quiet holds before loud sections, a mid-video reset, a final escalation. Never run at one density for more than ~45 s.
3. **One world per section, one journey per video.** Each section is a distinct place/look, but sections connect through
   the camera (fly into a screen / book / portal / window and come out in the next world). Hard cuts are punctuation, used on
   heavy hits only.
4. **Shot list per section** (camera path, subject action, text events, transition in/out, the hit each lands on).
5. **Short-conversion columns in the same table** (see §6): which 15–40 s stretch becomes the short, and whether each shot
   survives a 9:16 centre crop.
6. Re-read `grounding-yourself` after the plan.

## 2. Build
- One TypeScript module per section/world (`worlds/<name>.ts`) exporting `build(scene)` + `update(t)`; one master scene
  that owns the camera spline, the clock remap and the transitions. Keeps files small enough to edit safely.
- Shared helpers (materials, particles, text-in-world, camera spline) in one `lib.ts`.
- Camera: author as keyed splines (position + target + fov + roll) with easing that respects the music — accelerate INTO
  hits, hold/drift through sustained notes. Constant-speed camera = dead video.
- Render tests per section at 540p `--samples 1` (stills + sheet) before integrating. Fix a section until it passes the wall test.
- Keep the Vite server running; restart it after new project folders / assets / footage.

## 3. Text in long form
- Diegetic first: words as physical objects in the world (extruded, block-built, signs, carved, projected) lit by the scene.
- Each word appears ON its sung/spoken moment (measured onset), with anticipation (starts 2–4 frames before) and a settle.
- Captions for narration: word-by-word, 1–3 words, inside the 90 % safe area; big slams step captions aside.
- Never type copyrighted lyrics yourself; lyric text comes from a file the user supplies (timing from onsets/transcription).
- Check every frame with text for edge overflow (auto-size to the safe area) — the long-form v1 had slams leaving the frame.

## 4. Audio
- Music videos: the song plays untouched end to end; visuals follow it.
- Narrated: VO cleaned minimally (low-cut, isolated clicks only — click detectors eat word onsets after a noise gate),
  −16 LUFS for YouTube; music ducked ~13–20 dB under speech with fast attack / slow release; plays of edits at full level for
  ≥20 s with their own audio. Open with a cold open, never with silence.
- Build mixes by writing samples directly (numpy/soundfile). An ffmpeg pad/mix step once injected a constant noise floor under
  a whole track — measure the noise floor of the final MP4 between words (should be ≈ −70 dBFS or lower).
- Mux once at the end: `-c:a aac -b:a 320k -ar 48000`, compare the decoded MP4 audio against the mix.

## 5. Rendering long timelines
- Chromium dies on very long single runs (~3,600+ frames with heavy footage). Render in chunks of ≤45 s
  (`--from/--to` or separate projects), each in a fresh browser, then concat with ffmpeg (same codec params).
- Limit footage prefetch when one clip is used twice at once (background + window) — "Failed to fetch" = too many frames.
- Order: 540p sheet per section → 1080p stills at key frames → full 1080p60 `--samples 4`.

## 6. Designing for the short from day one
- Pick the short's stretch in the plan: usually the hook line + the biggest drop/chorus, 15–40 s, starting on motion.
- Compose key subjects inside the **central 9:16 column** (x ∈ [0.34, 0.66] of the 16:9 frame) for shots the short reuses, or
  render the short as its own camera pass: same worlds, same clock, a `aspect` param that swaps fov/camera offsets and
  re-lays text vertically (stacked words, larger). Never just centre-crop a wide shot with text in it.
- Text in the short: 1–3 words, centre 60 % core, clear of top 12 %, bottom 20 %, right 15 % (platform UI).
- Audio in the short: one continuous stretch of the song if at all possible; if it must jump, jump on a bar line into the same
  section type, with a visual transition that carries motion (no freeze frames — the lfshort 0:14 freeze was a too-short clip
  extract; always extract sources longer than the slot).
- Long form carries the extra information (full song, every world, story, credits); the short carries the single best idea.

## 7. QA before delivery
- Strip/sheet of the whole video at 1 fps; stills at every section boundary and every hit.
- Audit cuts and text events against the measured accents (list them, check offsets ≤ 1 frame).
- Check: no frozen frames (frame-diff scan for runs of identical frames), no text off-frame, no letterbox/watermarks, loudness
  (−14 LUFS music videos/shorts, −16 narrated), true peak ≤ −1 dBFS, duration and fps.
- Say plainly what was measured vs actually watched/listened to.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
