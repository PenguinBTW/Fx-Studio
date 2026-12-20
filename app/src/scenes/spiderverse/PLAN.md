# Spider-Verse velocity edit

- Song: Blackway & Black Caviar "What's Up Danger" (temp, 95 BPM), song 10.18 s = edit 0 (audioOffset). Beat = 0.6316 s, beat k at -0.005 + 0.6316k.
  Build k0–k16 (0–10.1 s), DROP at k16 (10.1 s), edit ends k56 (35.36 s).
- Footage: two Across the Spider-Verse trailers (scratch/sv), 25 shots extracted per shot to public/footage/spiderverse/<id> (24 fps),
  ISNet mattes for the character shots. Shot list with source ranges: scratch/sv/shots.txt.
- Grammar: velocity speed ramps (fast into slow-mo on the beat), momentum-matched transitions (zoom-through, whip, spin: the outgoing
  shot accelerates into the cut and the incoming continues the motion; shader blur + engine sub-frame motion blur), beat zoom bounces,
  smooth decaying shakes. Spider-Verse print look: CMY misregistration, Ben-Day halftone, ink, dimension glitch, spider-sense squiggles,
  comic caption boxes, comic SFX lettering, text sandwiched behind cut-out characters.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL

## v2 REBUILD (user: v1 "awful, dead, motion graphics bad")
- Diagnosis: cheesy comic graphics (captions, SFX lettering, squiggles, ben-day bg), 10 s quiet intro, 2-beat shots, slow-mo stutter (animation on 2s),
  halftone/grain dulled the colour. Top edits = camera work on the footage: smooth interpolated slow-mo + hard speed ramps, zoom bounce every beat,
  motion-blurred shakes on snares, eased zoom/whip/spin transitions, 2-frame flicker inserts, flashes, glowing saturated grade. NO TEXT.
- v2: song 15.23 -> 45.54 (edit 0 = song 15.23, drop at e 5.05 = beat 8). Hero shots re-extracted with ffmpeg minterpolate to 72 fps as <id>_i.
  Render with --samples 5 --shutter 0.75 for heavy motion blur.
