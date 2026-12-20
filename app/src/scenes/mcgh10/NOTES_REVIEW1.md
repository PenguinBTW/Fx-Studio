# mcgh10 — review 1 notes (user: "really cool, much better flow/feel/ideas, but too quick: can't read the lyrics, half don't render right")

## What I did differently this time (keep doing it)
1. **Studied the references first.** m1/m2/m3 frame by frame (0.1-0.5 s sheets) before designing; wrote the mechanics down in
   `scratch/icestudy/ICE_TRANSITIONS.md` and designed only from those rules.
2. **Every place is entered through an object of the previous place**, with no cut: record -> corkboard polaroid (live window, dive
   through it) -> the coast; the car's tape deck window -> the giant cassette in the sky; the tape heart -> the meadow; the toy floor ->
   the toy box on her desk (back in the opening room). Built as live render-target windows + mapped cameras (cut-free crossings).
3. **Scale reveals and match-swaps** carry the surprises (cassette x400, toy box x110 = loop to the opening; ground swaps on beats with
   the camera, heart and couple locked).
4. **Text lives on things**: marker on the photo, sewn cloth banner, festa pennants, cassette label + LED, block letters growing out of
   the grass, toy blocks, print on the toy box.
5. **Dense, dressed places with life**: bedroom props + fairy lights, Amalfi coast + biplane + gulls + boats, arch + bougainvillea,
   pink sky with clouds. Mixed media (pixel bubble, notes, hearts, glossy script).
6. **Many focused files** (sets/, fx/, cams.ts, chars.ts, timeline.ts) and **fine frame sheets at every doorway** before moving on.

## What must be fixed in these 10 s before anything else
### A. Pacing: lyrics must be readable (the main problem)
- Rule for every word/line: fully on screen, large enough (cap height >= ~6 % of frame height in 16:9 AND 9:16), sharp (no motion blur
  smear, not behind DoF), and held for **>= 0.7-1.0 s** after it appears. The camera slows/holds on a line; the big moves and doorways
  happen **between** lines, not on top of them.
- If the song gives too little time, **spread the ideas**: these 10 s carry ~9 places; keep the ideas but give each line its moment
  (some places can share a line, or the sequence can run longer into the song). Never trade readability for more ideas.
- Per line:
  - "It was": the marker writing is tiny and on screen ~0.3 s -> much bigger on the polaroid, camera lingers on it; cross after "was".
  - "just" (road paint): effectively never seen during the swoop -> re-stage where the camera actually looks, big, held.
  - "two lovers" banner: half out of the top of frame and drifting -> frame it fully, slower plane, hold ~1 s.
  - "Sittin' / in the / car,": pennant letters flick past overhead for ~0.3 s each -> bigger flags, slower car, keep all three strings
    in view together (read as one line), camera holds.
  - "listening to" (pixel bubble) is small; "Blonde" on the cassette label is barely seen; the LED "BLONDE" is often half typed ->
    show the label to camera, then the LED fully, each held.
  - "Fallin'" / "for each other": readable in 16:9 but cut in 9:16 -> keep inside the centre core.
  - "PINK and ORANGE SKIES": glyphs render wrong at small sizes ("and" is a blob, ORANGE/SKIES break, SKIES cut off) -> bigger em,
    a bolder font that survives voxelisation, check every glyph, frame the whole stack.
  - "feelin' super childish": broken glyphs (thin strokes vanish, letters merge) and tiny from the high camera -> bigger, bolder,
    outlined, camera lower; hold.
  - "No Donald Glover": readable on the box but small and moving -> hold a framed beat on it.
### B. Text rendering quality
- Voxel letters (`voxelText`) break below ~8-9 cells per em for thin fonts: check minimum em per font; prefer chunky fonts (Cooper
  Black, Showcard, Arial Rounded Bold with bold >= 0.6) and add a contrasting outline ring; never use thin script as voxels.
- Add a **text QA pass**: for every word render stills at onset+0.3 s and onset+0.8 s in 16:9 and 9:16; it must be readable in both.
### C. Other fixes in these 10 s
- Inside the giant cassette (song ~21.5-21.7) the camera makes a cluttered close pass: frame the reels + label, then the drop.
- The 90-degree whip round the car to Juno's door and the coast swoop are fast: smooth them (or spend that time on lyrics).
- The giant room at the end is darker than the opening bedroom (only the lamp lights it): relight it so the loop is obvious.
- 9:16: re-check every text frame for side cropping.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
