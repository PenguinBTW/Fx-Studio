# Spider-Verse v3: "THE MULTIVERSE IN YOUR POCKET" (complete rebuild)

User feedback on v1/v2: "a slideshow with transitions", SFX too loud and in the way, wants Noah-level ambition and more:
many clips on screen at once, zoom-outs revealing multiple clips, clips slammed together on the beat, a 3D phone/room with
Miles swinging OUT of the footage into the room and back in, text OK if it looks good and is properly rotoed (behind him).
"Omg how can an AI even do this." Music only (no SFX layer, or 1–2 subtle hits max).

## Song
Metro Boomin, Swae Lee, Lil Wayne, Offset: "Annihilate" (Across the Spider-Verse), 146.31 BPM, beat 0.410 s, bar 1.640 s.
Window: song 23.39 → 66.0 (edit 0 = song 23.39, length 42.6 s). Downbeats every 1.64 s (song 23.39, 25.03, …).
Build: edit 0–16.4 (song 23.39–39.79, 10 bars, energy rising, dip at song ~38). DROP at edit 16.40 (song 39.79), peak energy until edit 42.6.
Analysis: audio/analysis/annihilate.json (kicks/snares → hits_v3.json in edit time).

## The film (each act = its own 3D/compositing scene; full-frame footage only between them)
1. COLD OPEN, THE PHONE (edit 0–6.6): dark bedroom (3D, in-engine PBR: desk, lamp, posters, window city bokeh). A phone
   lies on the desk; its screen is a vertical feed that SWIPES to a new Spider-Verse clip on every bar (swipe-up animation
   with motion blur). Lamp flicker, rain/light on the wall. Camera slowly creeps toward the phone.
2. INTO THE SCREEN (6.6–9.8): on a downbeat the camera DIVES into the screen; the screen's clip scales to fill the frame
   (seamless handoff to full-frame footage of the same clip at the same source time).
3. BUILD (9.8–16.4): full-frame velocity shots with zoom bounces, eased transitions, glitch hits; ROTO TEXT: giant
   "ANNIHILATE" behind Miles (matte sandwich), letters slamming per beat; the last bar is a riser: picture breaks into a
   KALEIDOSCOPE / multiverse mirror (the frame tiled and spinning), then white.
4. DROP: THE MULTIVERSE WALL (16.4–23.0): smash cut on the drop to a ZOOM-OUT: the full-frame clip shrinks into one screen
   among dozens of floating 3D screens (Spider-Society HQ void), every screen a different clip, ALL cutting on the beat.
   On each downbeat the screens SLAM together (fly into a tight mosaic with a shockwave), then explode apart; camera
   flies THROUGH the wall into one screen → full frame.
5. VELOCITY RUN (23.0–29.6): full-frame velocity edit, half-beat cuts; SPLIT-PANEL SLAMS: 2–3 clips as diagonal panels
   that slam in from the sides on the snares (comic panel collisions), matte wipes (Miles' silhouette fills with the next clip).
6. BREAKOUT, MILES SWINGS INTO THE ROOM (29.6–36.2): back to the bedroom: the phone stands on the desk playing the swing
   shot; Miles (roto cut-out sprite, motion-blurred) BURSTS OUT of the screen (screen glass cracks / light burst), swings
   across the real 3D room (around the lamp, past the camera, with a light wake), and dives BACK INTO the screen;
   camera follows him in → full frame.
7. COMIC PAGE FINALE (36.2–41.0): a 3D comic page whose panels each play a clip, page turns on the beats (bending plane),
   last page is a single splash panel: Miles cut-out over a burst with roto title "SPIDER-MAN" behind him.
8. OUTRO (41.0–42.6): pull back out of the phone into the room; the screen locks (Miles silhouette lockscreen), off.

## Footage
Have: 2 ATSV trailers (scratch/sv, 25 shots + 12 interpolated *_i). Get more: official ATSV clips (Spider-Society chase,
Gwen opening, Miles vs Spot, Spider-Punk, Miguel) via yt-dlp; shot-detect; pick ~30 more. Vertical crops for the phone feed.
Mattes (ISNet) for every Miles/Gwen hero shot used in roto moments; interpolation (minterpolate 72 fps) for slow-mo heroes.

## Engine/scenes to build
- sv3_room.ts: 3D bedroom + RoundedBox phone, screen = ShaderMaterial (footage tex, feed swipe, crack/burst), camera dive,
  roto sprite flight (plane with footage+matte alpha, billboarded, path through the room, motion blur via samples).
- sv3_wall.ts: N floating screen planes with different FootageSources, slam/explode choreography on downbeats, fly-through.
- sv3_page.ts: comic page panels with footage, page-curl vertex shader.
- full-frame shots: reuse spiderverse/edit.ts (v2 camera system) + new: kaleidoscope, split-panel slams, matte wipes, roto text.
- Seams between scenes: match the screen/panel clip + source time at the cut (handoff), hard cut on the beat.

## Sound
Music only. Optional: one sub hit on the drop, -18 dB. No whooshes.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
- extra clips in scratch/sv: clip_5Yh7DRu0yQE, clip_GayoTKHKo2E, clip_d3hkYO3VoBc, clip_xuE9j7LevmM (1080p, 5-11 min each)
- Shot picks v3: scratch/sv/shots_v3.txt (31 shots from the 1000-Spider-Men chase clip; ids c_*). Also available: Spot fight
  (clip_GayoTKHKo2E), Spider-Punk (clip_5Yh7DRu0yQE), Pavitr (clip_d3hkYO3VoBc) with contact sheets scratch/sv/*_shots.jpg.
  Old v1/v2 shots + *_i interpolated still in public/footage/spiderverse.
- Next: extract c_* (24 fps) + mattes for heroes, then build sv3_room / sv3_wall / sv3_page / sv3_full scenes per the acts above.

## STATUS (v3 build in progress)
- Scene: app/src/scenes/spiderverse/sv3.ts (modes room/full/wall/page; modeAt(e) dispatch; ACT bars: room BR0-5, full BR5-10, wall BR10-14,
  full run BR14-18, breakout room BR18-22, page BR22-25, outro room BR25-end 42.62). Project: app/src/scenes/spiderverse_v3 (audio ../spiderverse/audio/music/annihilate.mp3, offset 23.39).
- First stills pass done (.fx/captures/spiderverse_v3/v1): structure works. Fixed after it: closer room cameras, glossy desk (wood rings artifact),
  smaller breakout path near camera, closer/tilted wall camera, page burst background + closer camera.
- Mattes v3 running (scratch/sv/matte_v3_log.txt, 14 ids). RESTART VITE after they finish, then stills check again, then full render:
  bun scripts/render.ts video --project spiderverse_v3 --url http://localhost:5391 --from 0 --to 42.62 --samples 4 --shutter 0.7 --crf 18 --out out/spiderverse/sv3_raw.mp4
  Music only (no SFX). Then review strip + report to the user honestly.
- Ideas still to add if time: echo/light trail on the breakout sprite, screen-glass crack on exit, wall shockwave flash on slams, roto text on the page splash.
- Wall render crashed ("Failed to fetch", page OOM with 24 full-HD sources): fixed with 640 px *_s copies for wall screens (sv3.ts loads WALL ids + '_s'),
  8 fps screen updates, footage.ts global fetch concurrency cap (8) + retry. Breakout sprite now c_dive (matte), lamp moved out of frame.
  If the wall chunk (16.4-23) renders, do the full render and review.

## REVIEW of first full render (out/spiderverse/sv3_raw.mp4) against the bar ("jaw drop")
- GOOD: ANNIHILATE roto text, kaleidoscope riser, wall of screens, split-panel slams, comic page with burst bg, run section.
- FAILS (fix next):
  1. Opening room 0-8 s: tiny static phone on a dark desk for 8 s = dead start. Make it dynamic: camera close (phone fills 60%+), moving
     (low orbit / push / rack focus), swipe every 2 beats, screen light spilling on the desk (point light above screen pulsing on beats),
     lamp flicker on kicks, room exposure up (render exposure 1.5 in room mode).
  2. Breakout 29.5-36 s: too dark, phone tiny, sprite barely visible. Re-stage: open tight on the upright phone (fills frame), burst,
     Miles cut-out flies OUT toward and past the camera (big), camera whips/orbits to follow him around the room, he dives back into
     the screen, camera follows. Brighter room, rim light on sprite (additive pink/blue edge), bigger scale (0.6-0.9 near camera).
  3. Wall: brighten (emissive screens + bloom), faster orbit + shockwave flash on each slam.
- Audio: music only, -7.8 LUFS raw (loudnorm to -10 at mux).
- v3 rendered: out/spiderverse/SPIDERVERSE_v3_multiverse_in_your_pocket.mp4 (breakout sprite now train_run matte; room exposure 1.5; feed swipes every 2 beats)

## USER REVIEW of v3 (better, still weak): feels like random cuts, not in sync like Prime Noah; split panels linger; wall must SLAM
## together and pull you straight back in; slow overall; clip choice and flow weak. Wants "one of the best Spider-Verse edits".
Diagnosis: (1) cuts on the beat GRID, not on the song's actual accents (Annihilate is half-time trap: 808s/snares not on every beat),
(2) each idea lasts 4 bars (6.5 s): should change every 1-2 bars with micro-events every half beat, (3) slams must happen in
~6-10 frames on a hit and release within one beat, (4) clip action peaks are not placed on hits; no motion-direction continuity.
Next (v4): build an accent map (808 / snare / hat-roll / stops from the analysis + listening-proxy energy), measure each shot's
motion-energy peaks (frame difference) and place peaks on accents automatically, compress acts to 1-2 bars, every act ends in a
slam on a downbeat. Brainstorm prompt for Gemini/Neon written: BRAINSTORM_PROMPT.md (user may bring back ideas).
