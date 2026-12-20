# icefairy (ICE "Fairy" recreation) vs losertower — style, feel, complexity

Both are ICE-style Minecraft music videos built on the engine voxel subsystem (`app/src/engine/voxel/`). losertower (Loser 57.33-87.69,
30.4 s) was built as an engine stress test aiming at "the ICE masterpiece bar"; icefairy is a shot-for-shot recreation of a real ICE video
(Fairy, 40.7 s) compared against the reference frame by frame. Side-by-side sheet: `three_way.jpg` next to this file (copy of `VioPls/scratch/icerec/cmp/three_way.jpg`)
(row 1 ICE, row 2 icefairy at the same times, row 3 losertower).

## Numbers (same tool: `scratch/icerec/tools/motion.py`, 12 fps, 160x90 grey)
| | ICE Fairy (reference) | icefairy (ours) | losertower v4 |
|---|---|---|---|
| length | 40.7 s | 40.7 s | 30.4 s |
| motion median / p75 | **16.65** / 23.3 | 14.3 / 19.2 | 18.0 / 25.3 |
| still seconds | 0 % (ending near-still on purpose, ~3) | 8 % (the POV ending is stiller, ~1) | 0 % |
| detected cuts | 4 (5.9/min) | 10 (14.7/min; 3 frames are the one white flash, the rest fast travel-through blends) | 12 (23.7/min) |
| mean luma | 81 | 92 | 116 |
| distinct sets | 17 (one per 2.4 s) | 17 (matched) | 1 world + snow-globe variant, ~23 shots |
| characters | 2 leads | 2 leads | 2 leads + crowds of townsfolk |
| lyric treatments | ~12 materials / styles | ~12 (matched) | 4 (floating voxel letters, window typography, toy letters, lantern-crowd letters) |
| scene code | — | 227 KB, 14 files (7 coordinate frames) | 62 KB, 2 files (on top of the same engine) |
| compose time | — | < 1 s for every set together | ~4-5 s (500x500 city + horizon ring) |
| render 1080p60 x4 samples | — | ~14.5 fps | ~11-12 fps (per AGENTS notes) |

## Style
- **ICE Fairy is a storybook of small, dense dioramas.** Each set is 50-120 blocks across, dressed to its camera, lit like a shader pack, and
  left after 2-3 s through a bespoke transition (flash to B&W, dissolve to a starry void, heart portal, pop-up book pull-out, page flip,
  heart-hole dive, portal, speed-line dash, sky lift, hook pulled from water). The world changes constantly; the couple and the heart are the
  thread. icefairy copies this structure exactly.
- **losertower is one complete world that transforms.** A river-valley city to the horizon at golden hour, a skyscraper building itself out of
  the city's roofs, a snow-globe night variant of the same city, a topple into a rubble heart. Its spectacle is scale and simulation
  (tens of thousands of block flights, fracture, ignition), not a chain of places.
- **Typography is ICE's main instrument.** In Fairy almost every line has its own material: block letters themed to the set (sandstone,
  glowing purpur, moss, oak, mossy stone, blackstone + cherry leaves, petals on grass), glossy chrome / rainbow / gold script, serif small caps,
  ink printed on book pages, neon pixels, chunky coloured blocks lying on the path, words laid on the path ahead of the walker, script on the
  heart, a white Minecraft-font ending. losertower used four treatments, mostly warm voxel letters and lit windows: readable and impressive,
  but one material voice for the whole video.
- **Light and palette.** ICE: darker overall (luma 81), moody contrast, soft top light, saturated pinks/greens, every emitter blooms, B&W and
  night sections for contrast. losertower: bright golden hour (luma 116) then a blue night; beautiful but more uniform, less contrast between
  sections. icefairy sits in between (92) and still needs grading down in the stage and sky sections.
- **Camera.** ICE keeps one take: continuous falls, dolly-backs, top-down cranes and dives, motion-blurred, and only 4 cuts, all on big hits
  behind a flash or a full-frame colour. losertower's v3 grammar is a beat-cut shot list (one eased move per shot, 24 cuts/min): more energy,
  but it reads as an edit, not a journey. icefairy matches ICE's take structure; its in-shot motion (14.3) is still below ICE (16.65), while
  losertower's (18.0) is above it because of the cutting and the dense flights.

## Feel
- ICE Fairy is **intimate and emotional**: a boy falls into a fairy's garden, she carries him through a storybook, the heart is caught and
  lost, and the ending is a quiet POV with "but she wasn't real" glowing where she stood. Scale is small, the story is legible, and the music
  drives every reveal (the B&W flash on bar 4, every word on its onset).
- losertower is **epic and kinetic**: a city in motion, a tower that rises and falls, crowds, fireworks. It impresses more as a technical
  showcase, but the emotional thread (two characters on top of the tower) is carried by the world rather than by the camera staying with them.
- icefairy inherits ICE's feel because it copies ICE's beats; where it falls short it is density (fewer fish, thinner village dressing) and
  camera energy, not structure.

## Complexity
- **Where the work goes.** losertower's complexity is in systems: city + skyscraper generators, flood light with timed ignition, fracture +
  topple + rubble solver, crowds, nests, ~5 s of compose. icefairy's complexity is breadth: 17 hand-authored sets in 7 coordinate frames
  (including a 3-scale nest: desk x24, props x6, pop-up village x1 on the page), ~45 word objects in ~12 materials, and four new
  subsystems (TTF voxel letters, glossy extruded script with an environment map, a book with flipping pages and a heart-shaped hole through
  cover, page block and desk into a voxel shaft, pixel-art wings). Per frame it is cheap (one set visible); per minute of video it is far more
  authoring.
- **Production effort.** losertower needed several redesigns (v1-v4) to approach ICE because it started from a world and searched for shots.
  icefairy started from shots (the reference table) and built only what each camera sees; the REF|OURS comparison loop made every iteration
  concrete. That is the main lesson: ICE quality comes from per-shot art direction, not from a bigger world.

## What to carry forward
1. Start from a shot table measured on a reference (or a storyboard as concrete as one), build the set for each camera, compare stills at
   the same times after every change.
2. Give every lyric line its own material and placement; reuse `lib/vfont.ts` and `lib/text3d.ts`.
3. Keep one take with travel-through transitions; cut only on the 3-4 biggest hits, behind a flash.
4. Use losertower's systems inside icefairy's structure: the flights / fracture / crowds make great set pieces (the E dissolve already uses
   2,600 flights) once they serve a 2-3 s diorama instead of a whole video.
5. Grade toward ICE's darker, contrasty luma (~80) and raise in-shot camera motion to the ICE median.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
