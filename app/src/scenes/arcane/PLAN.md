# ARCANE edit: plan (fx-footage-edits skill)

Brief: an Arcane edit even flashier and crazier than the Spider-Verse one, mind-blowing, with Arcane's 2D hand-drawn FX flair
(Fortiche style) layered on the footage. Long 16:9 + 9:16 short.

## 1. Song (measured, src/scenes/arcane/audio/analysis/*.json)
| Song | BPM | Drop | Dead stop | Strong kicks/snares per min | Verdict |
|---|---|---|---|---|---|
| **Dynasties and Dystopia** (Denzel Curry, Gizzle, Bren Joy), Arcane S1 | 154 (half-time 77) | **25 s, biggest jump of all (+0.49)** after a 12 s rising build | yes, right before the drop | **80 / 137 (densest)** | **PICK**: the Zaun fight anthem, hardest drop, most accents to cut to |
| Heavy Is The Crown (Linkin Park) | 128 | 45 s and 64 s | yes, 61–63 s | 71 / 93 | backup: 128 BPM is ideal for 3D moments, but it's a Worlds song, less Arcane |
| Paint the Town Blue (Ashnikko), Arcane S2 | 83 (165) | 32 s after a quiet section | no | 47 / 86 | great for a Jinx-only edit; fewer hits |
| Enemy (Imagine Dragons x JID) | 154 | weak, lots of dips | several | 34 / 71 | iconic but too sparse for a velocity edit |
| Ma Meilleure Ennemie (Stromae, Pomme), S2 | 118 | mild (44 s) | no | 70 / 50 | an emotional edit, not this one |

Window: about 4 bars of build → the drop (≈25 s in the song) → ~20 bars of the body, ending on the breakdown dead stop
(≈62–63 s). Roughly 40–45 s long. Exact drop transient, beat fit and tier-1/2 accent map measured before building (skill §2.2).

## 2. Footage
Arcane S1 + S2 official trailers and full scene uploads (Netflix / League of Legends channels): Vi vs Sevika (S1), Jinx vs the
council / rocket (S1 finale), Ekko vs Jinx on the bridge, Jayce's hammer, Caitlyn's rifle, Viktor, Silco, the monkey bomb, S2 Vi vs
Jinx, Jinx's Paint the Town Blue sequence, Warwick, Viktor's glory. Shot detection + sheets, 50–60 shots, mattes on every hero
shot (Arcane's clean 3D silhouettes should matte well), letterbox/watermark crops, interpolated slow-mo on hero shots.

## 3. The look: footage + Fortiche's hand-drawn layer
Arcane is painted 3D with 2D hand-drawn FX on top. We add a procedural hand-drawn FX system so it reads as drawn, not CG:
- **Hand-drawn strokes**: tapered, pressure-varying lines drawn ON over a few frames, then **boiling** (re-jittered on twos, 12 fps)
  with a chalk/crayon texture. Colours: Jinx pink, electric blue, chem purple, hextech cyan, Piltover gold.
- **Jinx's doodles**: the scribbles from her POV and hallucinations: monkey faces, clouds, X-eyes, arrows, stars, shark teeth,
  bullet cracks, "BOOM", "PEW PEW", "GET JINXED" in a handwriting face (Windows "Ink Free"), stuck to characters by their mattes.
- **Chalk ghosts**: a character's matte contour traced as boiling chalk lines and trailed in time (like Mylo and Claggor in
  her head).
- **2D explosions and sparks** on the tier-1 hits: cel smoke puffs with ink outlines, spark lines, hextech arcs.
- **Paint transitions**: painterly brush strokes sweeping across with the next clip inside the paint; Jinx's spray-paint tag
  sprayed on and the next clip revealed through it; paint splatter.
- **Two palettes**: Piltover warm gold/cream, Zaun teal-green-purple, with neon Jinx accents and painterly grain.

## 4. Signature moments (each ≤ 1 bar, half-time bars for the 3D ones), one continuous journey
1. **Cold open in Jinx's head**: tight on her eye, doodles scribbling themselves around her face on the hi-hats, then a portal dive
   through her pink pupil into a chain: hextech core → Piltover → Zaun (the Spider-Verse dive system, Arcane portals).
2. **Dead stop**: the frame drains into chalk line art on black (the footage redrawn as chalk), doodles freeze and boil.
3. **The drop**: Jinx's rocket/monkey bomb detonates as a hand-drawn 2D explosion filling the screen; Vi's fight is revealed inside
   the smoke. Velocity section: Vi's punches, Jayce's hammer, Caitlyn's shot, Ekko's board, all with their action peaks on the hits
   and hand-drawn spark bursts on each.
4. **WANTED wall (3D)**: a wall of Piltover wanted posters with clips inside them slams into a mosaic on the hits; Jinx's graffiti
   is SPRAYED live across it ("JINX WAS HERE", a giant X), then the camera dives into her poster.
5. **Two cities**: the frame splits into Piltover over Zaun; Vi and Jinx mirrored on either side; roto characters leap across the
   divide; it collapses on a hit.
6. **Hexgate (3D)**: a rotating hexgate ring with runes and blue energy; the camera flies through it into the next clip. A hextech
   crystal refracts different clips in its facets before we dive into its core.
7. **Hallucination run**: Jinx running with chalk-ghost trails and brush-stroke wipes between shots.
8. **Climax and ending**: 4-frame ink impact + hand-drawn shatter on the biggest hit, then a slow-mo hero of Jinx with the title
   behind her (roto), doodles writing themselves on around her, and a final spray-painted X across the screen into black on the
   breakdown's dead stop.

## 5. Build
Reuse the sv4 architecture (shot list + compositor shader + 3D overlays + prepare/prefetch) and add:
- `handdrawn.ts`: stroke library (polyline shapes, taper, write-on, boil on twos, chalk texture) drawn to a canvas layer, anchored
  to screen or to matte tracks; doodle set; chalk contour tracer; 2D explosion/spark generator.
- Shader modes: paint-stroke wipe, spray-stencil reveal, chalk line-art frame, two-city split.
- 3D: wanted-poster wall with live spray paint, hexgate ring, hextech crystal.
- QA per the skill: stills of every system, strips, cut audit vs the accent map, matte sheets, music only.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL

## STATUS
- User approved the plan + Dynasties and Dystopia. Footage rule: prefer sources WITHOUT watermarks; if a source has one, crop it out
  (letterbox/watermark zoom or uCrop). Pacing: engaging, on the beat (accent map, action peaks on hits).
- Song file: src/scenes/arcane/audio/candidates/dynasties.mp3 (analysis audio/analysis/dynasties.json). Next: measure drop transient,
  fit beat, build accents_arcane.json; harvest footage (official League of Legends / Netflix uploads; check watermarks per channel).
- Measured: drop transient song 25.20 s (analyzer downbeat 25.22 agrees), beat 0.3895 s, bar 1.558 s. Window song 18.99 -> 62.63 (28 bars, 43.64 s), edit 0 = song 18.99, drop at edit 6.21. accents.json written.
- Footage downloaded to scratch/arc/: t2 (Netflix S2 trailer), t1 (Netflix S1 trailer), sevika (Nerd Clips HD, Vi vs Sevika), council
  (Arcane Frames, rocket scene, has LYRICS burned in?), bridge (Nerd Clips HD, Ekko vs Jinx), vijinx (Marvel Ackerman, S2 Vi vs Jinx &
  Caitlyn vs Sevika), paint (river, Paint the Town Blue 4K60), jayce (Movie edits, Mel/Jayce vs Viktor). Check watermarks per file.
- Watermarks: t2 NETFLIX top-right, t1 NETFLIX bottom-right, vijinx tiny corner tag bottom-right: all inside the letterbox/watermark crop (zoom >= 1.2, letterbox 1.33). sevika/council/bridge/paint/jayce clean. Shot sheets: scratch/arc/shots/*_shots.jpg
- Shot pick 1 (t1/t2/vijinx): scratch/arc/shots_pick1.txt (ids a_/b_/c_). Still to review: sevika, council, bridge, paint, jayce sheets.
- Shot pick 2: scratch/arc/shots_pick2.txt (d_ sevika, e_ bridge, f_ paint (real Fortiche blue graffiti!), g_ jayce, h_ council). Extraction -> public/footage/arcane/<id>.

## Bar map (edit s; bar m starts at 6.216 + (m-5)*1.5603; beat 0.39007; 28 bars = 43.66 s)
1 0–1.56 cold open: a_jinx_eyes, hand-drawn doodles write on around her face on the hats
2 1.56–3.12 dive through her pupil → b_hex_glow (hextech core) → dive → a_piltover
3 3.12–4.68 two-cities chain: a_piltover → f_graffiti (Zaun, real blue graffiti)
4 4.68–6.22 dead stop: c_jinx_angry redrawn as chalk line art + boiling doodles; bomb fuse; DROP at 6.216
5 6.22 DROP: hand-drawn 2D explosion (+a_boom1) reveals d_vi_punch; velocity
6 b_vi_punch, e_ekko_kick, b_jinx_gun with 2D spark bursts on tier-1
7 WANTED wall (3D) slams + live spray paint "JINX", dive into b_wanted
8 paint-stroke wipe → f_x / f_blue_word → f_jinx_blue
9 two-cities split (gold a_piltover/g_mel over Zaun f_jinx_blue/e_jinx_run), roto leap across
10 bridge fight: e_fight, e_jinx_swing, e_board, real ink frames e_ink1/e_ink2
11 hexgate ring (3D) fly-through → b_beam → c_lightning
12 hextech crystal facets (g_viktor, g_gold, g_hand, b_hex_blue) → dive into core → g_burst
13 hallucination run: e_jinx_run with chalk ghosts + brush wipes → c_jinx_close
14 S2 Vi vs Jinx: c_laser, c_vi_blue, c_orange_boom, c_green_boom + panels slam
15 Paint the Town Blue: f_wall, f_lines, f_fill, f_tag intercut with f_scream; our doodles match theirs
16 h_rocket → h_rocket_boom: biggest impact + 2D smoke
17–18 character name scrawls (VI, JINX, EKKO, JAYCE, VIKTOR) half a bar each, text behind + doodles
19–20 quarter-bar montage of the fights with impact frames
21–22 climax c_vi_jinx / c_jinx_angry: chalk ghosts, parallax, 4-frame ink impact + lens shatter
23–24 breather/build: b_jinx_scream slow, doodles boil
25–26 final portal chain through the explosions (b_explode, c_boom3, d_blue_boom, b_lightning, h_white)
27–28 final hero b_jinx_gold / c_jinx_light, ARCANE behind (roto), doodles write on, spray X to black at the dead stop
- handdrawn.ts written (strokes w/ write-on + boil on twos + chalk dabs, doodle library, Ink Free scrawls, matte contour tracer (marching squares), cel 2D explosion, brush sweep mask). Next: test sheet of handdrawn FX, then arc.ts (copy of sv4 architecture + overlay canvas uFront + mask uMask + new modes + 3D wanted wall/hexgate/crystal).
- FX test (arcane_fxtest project, .fx/captures/arcane_fxtest/v1): doodles, scrawls ("GET JINXED" Ink Free neon), sparkle, teeth read as
  hand-drawn and boil. TODO polish: chalk contour needs better mattes (step 1, 2-model) + smoothing + less jitter (follows blobs now);
  explosion too flat/cartoony: add painterly gradients, inner shading crescents, darker smoke, ink-stroke outlines, additive glow.
- All 88 shots extracted (public/footage/arcane). Next: mattes for hero shots (2-model + refine), footage_analyze.py --project arcane,
  portals by eye, then arc.ts = sv4 architecture + uFront overlay canvas (handdrawn) + uMask (brush/spray wipes) + new modes
  (chalk line-art, brush wipe, spray reveal, two-city split) + 3D (wanted wall + live spray, hexgate ring, hextech crystal).
- mattes running in background: scratch/arc/matte_log.txt (37 hero ids, 2-model + fill + refine, step 2). footage_analyze done for anchors/letterbox (rerun after mattes for tracks).
- BUILD APPROACH: arc.ts = copy of spiderverse/sv4.ts, retargeted: imports (arcane accents/anchors/letterbox/track/portals JSON),
  DROP 6.216 / END 43.66 / BEAT+BAR from accents.json, every hard-coded spiderverse id replaced (WALL list → arcane _s copies,
  MOSAIC, wall burst (p_lens/v_rainbow) → a_jinx_eyes / e_jinx_run, lens shatter (v_kick) → c_boom3, book → WANTED-wall or removed),
  + hand-drawn overlay canvas uFront drawn each frame from a per-shot `draw(c, e, lt, d)` hook using handdrawn.ts,
  + uMask canvas for brush/spray wipes, + chalk line-art mode, two-city split mode, + 3D hexgate ring + hextech crystal.
  Project folder app/src/scenes/arcane_edit (audio ../arcane/audio/candidates/dynasties.mp3, audioOffset 18.99, end 43.66).
- arc.ts retargeted (scratch/arc/retarget.py): arcane JSON imports, DROP 6.216/END 43.66, footage/arcane, WALL/MOSAIC arcane ids, echo source e_jinx_run#k, wall pull-out from a_jinx_eyes with d_vi_punch bursting through, lens shatter c_boom3, book disabled (BOOK_ON=false). Shot list placeholder '// @@SHOTS@@' to fill next; portals.json empty placeholder. WALL/MOSAIC need _s 640px copies.

## NEXT STEPS (resume here)
1. Wait: scratch/arc/matte_log.txt ends with "done"; scratch/arc/s_done.txt exists (640px _s copies for WALL+MOSAIC ids).
2. Rerun `python scripts/footage_analyze.py --project arcane` (tracks need mattes).
3. Portals by eye (grid sheet like scratch/sv/portal_grid.jpg) → src/scenes/arcane/portals.json: a_jinx_eyes pupil (dark), b_hex_glow core
   (bright), a_piltover?, f_graffiti?, c_boom3/b_explode cores (bright), hexgate/crystal are 3D.
4. Write the Arcane shot list into arc.ts at '// @@SHOTS@@' following the bar map above (bar m = 6.216 + (m-5)*1.5603; G()/H() snap).
   Reduce tier-1 density for cuts (accents.json has 85 tier1: use the strongest per 2 beats for cuts, rest as micro hits).
5. Add to arc.ts: uFront overlay canvas drawn per shot via `draw?: (c, e, lt, d, st) => void` using handdrawn.ts (doodles/scrawls/
   chalk contours/explosions/sparks on tier-1), uMask wipe canvas (brushSweep, spray tag), modes: chalk (line art on dark),
   brush (B inside mask), split2 (Piltover over Zaun), 3D hexgate ring + hextech crystal + WANTED wall spray.
6. Project app/src/scenes/arcane_edit/project.json: scene "arcane/arc", audio "../arcane/audio/candidates/dynasties.mp3", audioOffset 18.99,
   end 43.66, size 1920x1080; public/data/arcane_edit stubs. Restart Vite. Stills of every system → fix → full render → strip + cut audit.
7. Then the 9:16 short (wrapper like spiderverse/sv4_short.ts, continuous audio).
- portals.json set by eye (a_jinx_eyes pupil from t=1.2 (clip starts on young Vi+Powder!), hex core, explosion cores, h_white). NETFLIX logo sits INSIDE the picture on a_/b_ clips (t1 bottom-right, t2 top-right): lbZoom min 1.5 for a_/b_ ids. Also wall screens a_/b_ need uCrop tighter (0.17..0.83).
- Arcane shot list written: scratch/arc/shots_arc.ts.txt (insert at '// @@SHOTS@@' in arc.ts). Needs in arc.ts: Shot.draw?: (c, e, lt, d, h) => void with helper h.chalk(id, col, on) (matte contour → boiling chalk lines via handdrawn.contourOf, mapped through the shot's zoom/center), a front overlay canvas uFront composited after the grade, imports from ./handdrawn (doodle, scrawl, explosion, stroke, contourOf, boilFrame, PINK, BLUE, PURPLE, CYAN, GOLD, CHALK). Also auto sparks on tier-1 hits in the drop.
- integrate.py applied (shots inserted, draw hook + DrawHelp.chalk, uFront overlay, auto sparks on slammed cuts after the drop). Next: fix tsc errors, project arcane_edit, stills.
- project app/src/scenes/arcane_edit created.
- portal added for e_jinx_run (matte). Error 'reading 0' was a dive shot whose A clip had no portal entry: every dive A (and B when C is nested) needs portals.json.
- v1 stills (.fx/captures/arcane_edit/v1): eyes+doodles, hex dive, ZAUN scrawl, PEW, mosaic, VI/EKKO name cards, final ARCANE all render. BUG: bar 4 WANTED wall (5.2–6.4) renders flat dark red: debug wallFx (wall _s sources? camera? crimson grade?). Mattes still running (scratch/arc/matte_log.txt).
- FIXED: wall (bar 4) error = accents.json lacked deadStop (added [5.95, 6.18]); wall now pulls out, slams to B&W with Jinx's eyes centre, Vi punch on the drop. BUG: hand-drawn overlay (uFront in the FULL shader) is hidden under the 3D overlays (wall/mosaic). FIX NEXT: composite the front canvas through ctx.layer2d (drawn after 3D) instead of the shader uniform.
- overlay now composited via ctx.layer2d after 3D (shader uFront mix removed).
- Overlay over 3D works: 'JINX WAS HERE' + blue X sprayed across the slammed B&W wall (5.7–6.1). Mattes 10/37 done. NEXT: wait for mattes, restart Vite, rerun footage_analyze (tracks), full-edit stills pass (all bars), polish (chalk contours, explosion painterly look), full render, strip + cut audit, then the 9:16 short.
- Explosion v2: gradient-shaded puffs + dark smoke rim + additive core + boiling ink outlines + glowing spark lines (reads more painterly; still small in the fx test). Continue: wait mattes, full stills pass, polish, render.
- mattes 25/37 done at this point (log scratch/arc/matte_log.txt).
- mattes finished (37). Next: restart Vite, footage_analyze tracks, full stills pass.
- v2 stills: .fx/captures/arcane_edit/v2 (full pass after mattes)
- v2 full stills review: WORKS: ZAUN scrawl, chalk/pink contour on Jinx (4.2), drop explosion (6.4), wall, mosaic (17.6), Paint the Town
  Blue section with real graffiti (22.6), lightning/beam, cast cards, final ARCANE behind Jinx + spray X (41.5–43.3).
  FIX LIST: (1) final 'ARCANE' text mostly hidden behind Jinx — move text up/left (y 0.2) or smaller; (2) 4.2 chalk contour reads as
  noisy scribble on a busy frame — reduce to 1–2 longest contours, thicker, lower jitter; (3) several bridge shots (8.5, 12.6, 13.5, 29.0)
  look washed/pink-white: the bridge 'Our Own World' footage is high-key — add contrast/grade per clip (e_ prefix: contrast 1.25, expo 0.9);
  (4) 39.5 frame pure white (h_white dive) — too long a white-out; shorten/darken; (5) explosion puffs still read 'cartoon cotton' — fine for
  Jinx's style but make them bigger and fewer in front of faces.
- applied fixes (1)(2); full render v1 -> out/arcane/arcane_v1_raw.mp4
- v1 delivered candidate: out/arcane/ARCANE_v1.mp4 (needs strip review + cut audit)
- v1 cut audit: see scratch/arc/cuts_v1.txt

## USER REVIEW v1: "ok i guess", doodles meh (description sounded cooler than the result), missing "something", pacing and feel a let-down.
Diagnosis to act on: (1) doodles are small generic clip-art pinned to screen positions; Arcane's own 2D work is BIG, full-frame,
interacts with the characters (follows their motion, explodes off hits, drips/spray texture). (2) Pacing is monotone: a cut + sparks on
almost every half beat, no contrast between holds and bursts, not phrased to Denzel's vocal lines. (3) No story: random shots instead of
an arc (e.g. Vi & Jinx). (4) Shots picked from thumbnails; several washed-out/blurry (1.5x crops on the Netflix trailers).
Next: ask the user for 1–3 reference edits they love; rebuild around a story + vocal phrasing + fewer, bigger hand-drawn moments that
react to the footage.

## USER REFERENCES (pacing + storytelling; effects not crazy, we can be more ambitious)
1. https://www.youtube.com/shorts/ae-02YSlobE  (pacing example that did really well)
2. https://www.youtube.com/watch?v=pzEIZvx7Roo  (did really well)
3. https://www.youtube.com/watch?v=o-xFqjEm0-k  (pacing example)
User may send an effects reference later. NEXT: download all three (scratch/arc/ref/), detect cuts, measure shot-length distribution over
time vs the music (beat grid + energy), find holds vs bursts, story structure; contact sheets per reference; write the pacing rules
we learn into PLAN.md before rebuilding the Arcane edit (story: Vi & Jinx; vocal phrasing; fewer bigger interactive hand-drawn moments).
- References downloaded: scratch/arc/ref/r1.mp4 (skyw 'Jinx Edit V1', Timeless - The Weeknd & Playboi Carti, 23 s, 5.0M views), r2.mp4 (Grievous 'Jinx | MARINA - Bubblegum B*tch', 152 s, 5.7M), r3.mp4 (Klaus Jackson 'Jinx || Are You Insane Like Me?', 187 s, 10.9M). All three are JINX-centric character edits. Next: cut detection + pacing analysis + sheets.
- PACING MEASURED from the references (scratch/arc/ref/*_cuts.txt):
  r1 (23 s short, 104 BPM): 27 cuts; quiet build 0–16 s has only 6 cuts (long holds up to 5 s), then 15 cuts in 4 s on the drop
     (median shot 0.28 s, p90 2.3 s). Pattern: LONG HOLDS → one explosive burst.
  r2 (152 s, 158 BPM): steady 0.71 cuts/s, median shot 1.4 s (≈3.5 beats), very few sub-0.5 s shots. Pattern: shots LIVE for a phrase.
  r3 (187 s, 120 BPM, 10.9M views): 0.43 cuts/s, median 0.83 s but p90 7.6 s, holds up to 17 s; whole stretches with 0 cuts in 8–12 s,
     bursts of 4–6 cuts in 4 s at energy peaks. Pattern: storytelling holds + rare bursts.
  Only 12–22 % of their cuts sit on a beat: they cut on PHRASES/vocals/actions, not the grid. Our v1: 84 cuts in 37 s (2.3/s, every
  half beat) = 3–5x their density → monotone. RULES for the rebuild: median shot ~1–1.5 s in verses, holds of 2–5 s on faces/emotion,
  bursts (0.1–0.3 s cuts) ONLY at 2–3 peak moments, cut on vocal phrase starts and big actions, story arc (Jinx-centric like all refs).
- VISUAL learnings from the reference sheets: r1 = one unified desaturated teal grade, small lyric captions, 5 emotional Jinx close-ups held
  2–5 s through the build, then the drop as a burst of very short shots separated by WHITE FLASH FRAMES (1–3 f) and a red-tinted eye
  insert. r3 = story of Jinx's breakdown (S1 ep9 / S2), holds up to 17 s, bursts with flash frames at energy peaks, emotional scenes
  (Silco, Vi, the tea party, crying) carry it.
## REBUILD PLAN v2 (pending user go)
- STORY (Jinx-centric like all refs): Powder & Vi → "you're a jinx" → Silco → hallucinations → snap (rocket) → Vi vs Jinx → Jinx alone.
  Need more footage: "You're a Jinx" (S1 ep3), Jinx/Silco, tea party, hallucination scene (Mylo/Claggor), Jinx crying, S2 Vi vs Jinx.
- PACING: build = 4–5 long holds (2–4 s) with slow push + subtle hand-drawn boil; DROP = one 2–3 s burst (0.1–0.3 s shots, white flash
  frames between); body = shots living for a vocal phrase (~1–1.5 s), cut on phrase starts/actions; 2 more bursts max; a breathing hold
  before the last burst; target ~40–50 cuts in 43.7 s (not 86).
- LOOK: one unified grade across clips (teal/pink Zaun grade, consistent contrast), small lyric captions on key lines.
- HAND-DRAWN: 4–5 big hero moments built for specific shots: scribbles taking over the frame as Jinx snaps, chalk ghosts (Mylo/Claggor)
  chasing her, paint exploding off Vi's punch, graffiti dripping across the screen on the drop; nothing pinned/static.

## USER (after the pacing plan): yes to the reference style, BUT a few scenes at the build / emotional bit where the edit GOES CRAZY.
Their example of the ambition level: "on the hex explosion, the hand-drawn cracks of the explosion pull out from the 2D frame into the
3D void where young Jinx is running along them before it shatters, you fall down onto the current Jinx shooting someone."
=> 2D→3D world breaks: drawn elements leave the frame, become 3D geometry, characters (roto) move through that space, the world
shatters/falls into the next shot. Plan 3–4 such set pieces (see below), the rest in the reference pacing style.
### CRAZY SET PIECES (proposal)
A. HEX CRACKS (user's idea, at the drop): frame = plane in 3D; hand-drawn glowing cracks spread across it on the build, then EXTRUDE
   out of the plane as 3D ribbons into a black void as the camera pulls back; Powder (roto, running clip) runs along a crack ribbon;
   the frame plane shatters into shards; camera falls through the gap down onto a frame of Jinx firing (plane below) = the drop.
B. CHALK MEMORIES (emotional bit): Jinx crying frame turns to chalk line art; chalk ghosts of Mylo & Claggor (contours / roto) step out
   of the frame into 3D and circle her as the camera orbits; her scribbles grow into a 3D cage of doodles; the frame burns away
   (hand-drawn fire) into the next shot.
C. MEMORY STACK (build into the second drop): her memories as floating frames in a 3D column; a hand-drawn monkey bomb bounces out of
   the current frame, the camera follows it down through the stack (frames flying past), it detonates as a cel explosion = next shot.
D. SISTERS SPLIT (climax): Vi and Jinx frames side by side become two 3D panels that crash together; on impact the painted surface
   splatters into 3D paint droplets that hang in the air (slow-mo) then reform into the final frame.
Needed footage: Powder running (S1 ep1–3), Jinx crying / hallucination (S1 ep7–9), Mylo & Claggor, Silco, "you're a jinx".
- USER APPROVED: all four crazy set pieces (A hex cracks at the drop, B chalk memories at the emotional bit, C memory stack into the
  second drop, D sisters split climax) + the reference pacing/story lessons (Jinx story, holds 2–5 s in builds, bursts with white flash
  frames, phrase-based cuts ~1–1.5 s, one unified Zaun grade, few lyric captions, 40–50 cuts total).
- STEP 1 NOW: download story footage (Powder running, "you're a jinx", Jinx crying/hallucination with Mylo & Claggor, Silco, tea party,
  S2 Vi vs Jinx) into scratch/arc/story/, check watermarks, shot sheets.
- Story footage in scratch/arc/story/: jinx_born (Likzy 'Because You're A Jinx'), hallu (Kiui 'Jinx's schizophrenia scenes', 354 s), silco (Jinx kills Silco), tea (tea party 2/4), powder_run (CineBits 'Powder leaps from rooftop' ep1), crying (Arcane Frames, Jinx grieving Silco S2E2). Next: watermark check + shot sheets.
- Story picks (powder_run + hallu) in scratch/arc/shots_story.txt (ids s_*). hallu has burned-in SUBTITLES on 252–300 s: avoided. Still to review: jinx_born, silco, tea, crying sheets.
- Story picks 2 (jinx_born fire/crying Powder, silco pink eyes, tea party) in scratch/arc/shots_story2.txt. crying.mp4 is one long shot (S2E2 grieving) for set piece B.

## v2 BAR MAP (story + reference pacing + 4 set pieces). Bar m = 6.216 + (m-5)*1.5603. ~45 cuts total.
- 1–4 BUILD (0–6.22): one long hold per bar, slow push, unified grade: s_powder_small (crying in the fire) → s_powder_face2 → s_vi_leave
  → bar 4 = SET PIECE A part 1: the hex explosion frame (s_blue_boom2/b_hex_glow) with hand-drawn cyan cracks spreading on the hats;
  the frame becomes a 3D plane, camera pulls back, cracks extrude as 3D ribbons into the void, Powder (s_powder_run1 roto) runs a ribbon.
- 5 DROP 6.22: the plane SHATTERS on the hit, camera falls through onto Jinx firing (b_jinx_gun), then the BURST: ~8 shots of 0.15–0.3 s
  with 2-frame white flash frames between (b_pink_laser, c_laser, e_gun, h_jinx_elec, c_orange_boom, s_jinx_scream2, s_monster, b_explode).
- 7–10 VERSE (9.34–15.58): phrase shots ~1.5 s: s_jinx_purple, s_mylo_ghost, s_jinx_eyes_blue, s_neon_eyes, s_jinx_pinkeyes, s_vi_red2
  (hallucinations), small integrated hand-drawn touches only.
- 11–12 SET PIECE B (15.58–18.70) CHALK MEMORIES on s_crying: chalk line art, Mylo/Claggor chalk ghosts step out into 3D and circle her,
  doodle cage grows, frame burns away (hand-drawn fire). 13–14 (18.70–21.82): tea party holds s_vi_tea / s_jinx_tea / s_vi_jinx_tea.
- 15–16 SET PIECE C MEMORY STACK (21.82–24.94): frames column (powder fire/face, a_powder, s_vi_leave, tea), monkey bomb bounces out,
  camera chases it down, detonates on 17.1 → 17–18 SECOND BURST (24.94–28.06): Vi vs Jinx action with flash frames.
- 19–24 BODY (28.06–37.42): phrase shots: fight story + Paint the Town Blue (f_ graffiti) + hold on s_jinx_pink.
- 25–26 SET PIECE D SISTERS SPLIT (37.42–40.54): Vi and Jinx 3D panels crash, paint droplets hang in slow-mo, reform.
- 27–28 END (40.54–43.66): Jinx alone hold (c_jinx_light / s_gold_ghost), fade on the breakdown.
- GRADE: one Zaun grade on everything (teal shadows, pink highlights, −15% sat, contrast 1.15). No lyric captions (no lyric timing).
- SET PIECE A module written: src/scenes/arcane/crackworld.ts (buildCrackWorld(scene) + updateCrackWorld(w, cam, e, {t0,tPull,tDrop,tEnd}, hex, powder, floor)). Not yet wired into arc.ts. Powder sprite needs matte for s_powder_run1.
- story mattes running: scratch/arc/matte_story_log.txt (s_powder_run1/2, s_crying, tea, s_jinx_purple, powder faces, s_jinx_pink).
- STORY SHOT CHECK (scratch/arc/story_check.jpg): s_powder_fire1/2/3 + s_powder_face2 are VI in the fire (not Powder); s_powder_small =
  Powder crying ✓; s_vi_leave = Vi & Powder in fire ✓; s_powder_run2 = Powder running reaching out ✓ (use for the crack-ribbon sprite;
  s_powder_run1 is tiny from behind); s_powder_face = Powder looking up ✓; s_powder_jump = Ekko jumping; s_jinx_cry = Jinx crying with
  glowing eyes ✓✓; s_jinx_pinkeyes/s_jinx_eyes2/s_pink_eyes = pink-eyes close-up ✓; s_crying = S2 grieving ✓ (set piece B);
  s_mylo_ghost/s_ghost2/s_monster/s_monster2/s_neon_eyes = the show's own hallucination art ✓✓; s_jinx_purple has an internal cut
  (fire → Jinx & Vi): use only src > 1.6 s; tea party shots ✓.
- v2 shot list + crack world wired into arc.ts (backup of v1: scratch/arc/arc_v1_backup.ts). mosaic/lens shatter/book off via flags. Next: stills of set piece A (4.7–6.7) + whole v2 pass.
- SET PIECE A first stills (.fx/captures/arcane_edit/crack1): structure works (frame → pull back → shatter → fall onto the Jinx frame →
  cut to her firing). FIX: (1) drawn cracks invisible on the bright blue frame: dim the frame to ~55% as cracks spread + thicker dark-ink
  cracks with a white-hot core; (2) ribbons too thin/few: radius 0.02–0.03, all visible as soon as the pull starts, extend toward the
  camera (z up to +3) so the camera flies AMONG them; (3) void must be black (FULL void shows purple bands): add a crack-world void flag;
  (4) Powder sprite invisible: s_powder_run2 matte not done yet (scratch/arc/matte_story_log.txt).
- crack world v2 tweaks applied (dimmed frame, ink+hot-core cracks, thick ribbons toward camera, black void).
- crack2 stills: cracks burst out of the frame as glowing ribbons into black, shatter, fall onto Jinx — reads well. Fixes applied: floor frame crop (Netflix logo showed), Powder sprite 1.8x bigger on the ribbon that comes closest to camera, mid-path.
- crackworld.ts tail restored after a botched edit (backup now in scratch/arc/crackworld_backup.ts). Powder placed by projecting ribbon points through the camera.
- crack7: Powder now visible on her runway ribbon (small; s_powder_run2 matte is a jumble at some frames — verify/choose cleaner frames later). Rendering full v2 to judge pacing: out/arcane/arcane_v2_raw.mp4
- v2 RAW rendered: out/arcane/arcane_v2_raw.mp4 (strip scratch/arc/v2s/sheet.jpg). Story flows (Powder → fire → pink eyes → CRACK WORLD →
  Jinx firing → flash-frame burst → hallucinations → s_crying chalk → tea party → Powder looks up (C placeholder, 3 s hold) → 2nd burst →
  Paint the Town Blue → swing → panels2 sisters (D placeholder) → final Jinx). NEXT: build set pieces B (chalkworld: chalk ghosts step
  out into 3D + doodle cage + burn), C (stackworld: memory column + monkey bomb chase), D (splitworld: 3D panels crash + paint droplets),
  each as its own module like crackworld.ts, then render v3 and deliver with the short.
- worlds.ts written (B buildChalk/updateChalk, C buildStack/updateStack, D buildSplit/updateSplit); backup scratch/arc/worlds_backup.ts. Next: wire into arc.ts (bars 11–12 B, 15–16 C, 25–26 D; FULL bg void+black there), stills.
- worlds wired (patch_worlds.py; pre-patch backup scratch/arc/arc_v2_backup.ts).
- worlds fixes: stack frames crop (Netflix logo), split panels start on screen, chalk darker. B/C/D all render (worlds1 stills). Next: full render v3 + deliver + short.
- v3 delivered candidate: out/arcane/ARCANE_v3.mp4 (strip scratch/arc/v3s/sheet.jpg)
