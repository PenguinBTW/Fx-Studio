---
name: ice-design
description: How to DESIGN an original ICE-style (MinecraftICE) Minecraft animation for a new song in f(x) Studio — "Minecraft with elements that go beyond Minecraft". Covers what actually makes it feel like ICE (worlds that become other worlds through objects, scale reveals, beat match-swaps, text living on things, dense dressed places with life, mixed media), and how to PACE it so it breathes (move -> land -> read -> move; doorways between lyric lines; every line readable and held; one idea at a time), plus text legibility rules, the storyboard gate with a timing budget, 16:9 + 9:16 together, and the review checks. Use before storyboarding any ICE-like video; build with mc-voxel-animation.
---
# ICE design: flow first, but let it breathe

ICE is **Minecraft with elements that go beyond Minecraft**: not the block style or the lighting alone, but how everything flows, how one
world turns into the next, and objects Minecraft could never have. The reasoning and examples live in `docs/ICE_DESIGN_GUIDE.md`;
this skill is the working checklist. Worked example of the flow done right (and the pacing done wrong): `app/src/scenes/mcgh10/`
(`STORYBOARD.md`, `NOTES_REVIEW1.md`).

## 1. What makes it feel like ICE (design)
1. **Worlds become other worlds.** No place is "entered": each is made from, or found inside, an object of the previous one — a photo on a
   corkboard you dive into, the window of a tape deck that opens onto a giant cassette, a room that turns out to be the face of a block,
   a meadow that is the floor of a toy box on a desk. Introduce the object, let it be read, then go through it.
2. **The camera stays with the subject while the world changes.** The couple / motif is the anchor; the place is what transforms
   (match-swaps on beats with the camera and subject locked, a dissolve of the world around them, a fall through their own world).
3. **Scale is the surprise.** Pull back to reveal what the world really was (the village is a pop-up on a desk; the city is a miniature on a
   clock; the floor is a toy box), or push into a detail that becomes a world. Close the loop when you can (end where you started, bigger).
4. **Text lives on things.** Marker on a photo, a sewn banner behind a plane, festival pennants, a cassette label and its LED, block letters
   growing out of the grass, print on a box, speech bubbles above heads, glossy script hanging in the space at the characters' depth.
   Never a HUD. A different material per line, chosen for the place.
5. **Dense, dressed places with life.** Foreground / midground / background in every frame, props at camera scale, practical lights,
   birds, boats, planes, petals, fireflies. Even "voids" are full (clouds, islands, starfields, floating objects). Grand is fine when it is
   dense and built for the camera.
6. **Beyond-Minecraft objects and media**: glossy vinyl, cloth banners, tape ribbons, live windows into other worlds, pixel bubbles, music
   notes, line-art hearts, colour-bar wipes, kaleidoscope tunnels. Keep the voxel soul (1-block scale, real textures, MC characters).
7. **Characters act at a readable size**: medium shots and faces for the emotional beats, gestures timed to accents; wide shots only for
   reveals. A fall, a landing, a hug must be framed so you can see who is doing it.

## 2. Pacing: let it breathe (the mistake to never repeat)
mcgh10 v1 had the right ideas and flow but put ~9 places into 10 s: every lyric was on screen for ~0.3 s, moving and blurred, so none of it
could be read. Speed is not energy; **readable, landed moments with fast moves between them** is energy.
- **The rhythm is move -> land -> read -> move.** A transition (the move) lands on a beat or bar, the new place settles, the lyric line is
  read while the camera holds or drifts slowly, then the next move starts. The fast part is the move, never the reading.
- **Doorways happen between lyric lines** (in the gaps, on instrumental beats, on the bar before the next line), not across a line.
  If a line must ride a moving shot, attach it to the moving subject so it stays framed and still on screen.
- **The exception: a move ON the lyric, when the lyric IS the move.** ICE does pace on a word when that word is the thing the moment is
  designed around: on "golden" the whole world turns gold with the word; on "fallin'" the floor gives way; on "shine" the light erupts;
  on "slow down time" the world freezes. Then the transformation is the reading: the word and the world change together, the word is
  big, central and built as part of the change, and the move is shaped by its meaning. Do it intentionally, for the key words of the
  song (usually a few per chorus) — pick them in the song map and design those moments first. Never let an unrelated move run over a line.
- **Budget the song before designing**: list every line with its time window, mark each window "text: camera calm", and put moves only in
  the gaps. If the windows leave no room for an idea, the idea gets more song time or shares a place; readability is never traded for
  one more idea. A place usually needs ~1.5-4 s (one or two bars); beat-level changes are only for match-swaps where the subject, camera
  and composition stay locked so the eye has a fixed anchor.
- **Breathing room after every big move**: 0.4-1 s where nothing new arrives (the world settles, the characters react) before the next
  line builds. One new idea at a time; never a new place, a new line and a new effect in the same half second.
- **Follow the music's energy**: quiet/thin passages get slower, held, intimate shots; the drop / band re-entry gets the biggest move or
  reveal; held vocal notes are where long reads and slow pull-backs go.

## 3. Lyrics must be readable (hard rules)
- **On screen, held**: fully built and fully in frame for ~0.7-1.0 s where possible (longer lines: ~0.3 s per word + 0.5 s), in 16:9 AND
  9:16. Fast-sung lines can't always get that: then make the line shorter on screen (one or two words per object, building on their
  onsets in one spot), bigger and more central, and keep it in place while the next words join, rather than letting it fly past.
- **Big enough**: cap height >= ~6 % of frame height; inside the 9:16 centre core (the middle ~55 % of the 16:9 width).
- **Sharp and still**: in the focus plane (no DoF blur), not smeared by camera motion (text should drift < ~10-15 % of frame width per second
  while it is read), never behind geometry, particles or the sun.
- **Contrast**: light letters on darker backgrounds or an outline / backing; emissive only enough to read, not bloom out.
- **One line building at a time**; the previous line exits (or is clearly behind) before the next builds.
- **Voxel letters break when small**: use chunky fonts (Cooper Black, Showcard, Arial Rounded Bold with bold >= 0.5-0.6), enough cells per
  em (>= ~9-10), an outline ring; thin scripts go as glossy 3D text (`text3d.ts`), never as voxels. Check every glyph renders.
- **Text QA every line**: stills at onset+0.3 s and onset+0.8 s in 16:9 and `--vertical`; every word must be readable in both.

## 4. Plan (gated, before code)
1. **Song map**: bars/beats, the 2-4 biggest hits, quiet/thin passages, every word onset (vocal stem + aligned user lyrics, hand-checked).
2. **Story spine**: two characters, one feeling, a tiny arc; read each lyric as a stage direction (literal image first, then make it magical).
3. **Pick the key words** (the ones the moments are designed around: title words, verbs that can move the world) and design those first.
4. **Storyboard** (`STORYBOARD.md`) = one row per beat of action with: time + onsets | place FG/MG/BG | action | camera (and whether it is
   a MOVE or a HOLD) | the lyric object (material, where, how it appears, how long it is readable) | life/effects | the doorway out and
   what object it goes through | 9:16 framing. Include the **timing budget** (text windows vs move gaps). Show it and get approval.
5. Check: every place comes out of an object of the previous one; every jump/fall/dive lands somewhere new; every line has a readable hold;
   palettes and enclosures alternate.

## 5. Build + review
- One coordinate frame per place; scale nests as scaled groups or live windows (render target + mapped camera) for cut-free dives; many
  focused files (sets/, fx/, cams, chars, timeline); world clock on song time.
- Nothing pops: everything builds, rises, flies in, unrolls, flips round or is revealed on its sung word.
- Build one segment at a time; render **fine frame sheets (1/30-1/15 s) across every doorway** and the text QA stills before moving on.
- Review the raw frames in motion: unreadable or rushed text first, then a doorway that does not read, a place that is empty, a character
  lost or merged with another, clipping, a landing that teleports, 9:16 crops. Fix structurally, not with tweaks.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
