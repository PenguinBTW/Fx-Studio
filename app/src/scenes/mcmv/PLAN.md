# mcmv — "One More Time": voxel animated music video (long form 16:9 + 9:16 short)

Song: Naveah — "You Got Me (One More Time)" (2026). 160.0 s, 87.07 BPM, bar 2.7565 s, downbeats 2.14 + n·2.7565.
Analysis: data/mcmv/audio.json (analyze_song), scratch/mc/song/vocal_timing.json (vocal word/phrase TIMES only).
Lyrics: never typed by us. Every text event is one of our own short phrases, timed to the measured vocal phrases. The phrases
live in the `place(...)` / `BlockWord(...)` calls at the bottom of each world file (worlds/*.ts); swap the strings there to change the words.

## Honouring the references (ICE MC animations) without copying scenes
Keep: one continuous camera journey; transitions where the camera flies THROUGH an object into the next world; every text
event is a physical object in the world (block letters assembling block-by-block, signs, lanterns); tiny characters in grand
dioramas; warm saturated light, bloom, depth of field, petals/sparkles; top-down "letters laid in the landscape" moments;
floating islands in starry voids. Change: our own story (a time loop — every chorus the world rebuilds "one more time"),
our own original characters (Wren: amber hood + satchel; Kit: teal scarf + lantern), our own worlds (below), our own
procedural 16×16 pixel textures. No Mojang assets, no Steve/Alex/mobs; creatures are our own (lantern moths, block jellies).

## Story
Kit sends Wren a folded paper plane every dawn. Each time it reaches her, time rewinds and the world rebuilds bigger,
stranger and more beautiful — "one more time". The last loop ends back at her window, where the plane finally stays.

## Section table (measured)
| # | time | music | energy | world | camera | transition out |
|---|------|-------|--------|-------|--------|----------------|
| 0 | 0.00–6.20 | intro, vocal ad-libs | 1 | VOID: one grass block falls through stars, lands, grass spreads to a tiny island; title blocks assemble | macro on pixel texture → pull out, slow | island grows into W1 terrain (no cut) |
| 1 | 6.20–17.25 | verse 1 | 2 | DAWN CLIFF VILLAGE by the sea: Kit folds a paper plane, launches it | crane over rooftops, follow the plane | follow plane through Wren's window |
| 2 | 17.25–30.12 | pre-chorus build | 3 | WREN'S ROOM → the map on her wall unfolds; paper terrain pops into voxel 3D | push into the map, accelerate into 30.12 | dive through map into W3 |
| 3 | 30.12–48.0 | chorus 1 | 4 | SKY ISLANDS at golden hour: minecart ride on a rail loop between islands; block words assemble on rail arcs; fireworks on downbeats | fast tracking, banked rolls | camera rises above clouds |
| 4 | 48.0–60.02 | dip + quiet break | 2 | NIGHT: pull out to reveal everything sits inside a giant hourglass on a starry void; sand = falling blocks | slow pull back, drift | 60.02: the hourglass FLIPS — world rewinds |
| 5 | 60.02–73.81 | verse 2 | 3 | REWIND: blocks fly back into place; LANTERN FESTIVAL river at dusk, sky lanterns carry words | float along river | follow one lantern up into clouds |
| 6 | 73.81–84.83 | pre 2 | 3 | REEF: under a glassy sea, block jellies glow, bubbles form letters | glide, rack focus | swim up through a whirlpool |
| 7 | 84.83–106.88 | chorus 2 | 4 | CLOCKWORK TOWN: giant clock tower, gears, town rebuilds on the beat; letters on gear teeth | orbit tower, fly through the clock face | through the gears into W8 |
| 8 | 106.88–140.4 | final chorus (peak ~132) | 5 | AURORA PEAK: snow summit, aurora ribbons, every earlier world orbits as islands (callbacks); biggest block words, top-down letters carved in snowfield | spiral climb, 132 = apex reveal | aurora folds into a page |
| 9 | 140.4–160.0 | outro | 2→1 | BACK AT THE WINDOW at dawn: the hourglass is a toy on Wren's sill, the plane rests beside it; last word | slow push, settle on still frame with gentle drift | fade on final chord |

## Text events (no lyrics typed)
Built by WordBlocks (5×7 pixel font of voxels, block-by-block placement with drop + bounce, start 3 frames before the
phrase onset). Default phrases (ours): 0 "YOU GOT ME" (title), 1 "DAWN", 2 "ONE MORE TIME" (title), 3 "AGAIN", 4 "TURN IT
OVER", 5 "REWIND", 7 "TICK TOCK", 8 "ONE MORE TIME", 9 "STAY". Material per world (grass, paper, gold, glass, lantern, snow).

## 9:16 short (designed in)
Short = 106.88–140.4 region trimmed to ~35 s (final chorus, peak at 132) with the 0–6 s title as a 2 s cold open? No — one
continuous stretch: 104.13 → 140.4 (36.3 s, starts on a downbeat during the clock dive). Scenes take `aspect` from the
render size; camera fov widens vertically and subjects stay in the central column; word blocks re-lay as stacked lines.
Every world keeps its hero subject inside x ∈ [0.34, 0.66] of the 16:9 frame during the short's range.

## Build order
lib.ts (atlas textures, voxel instancer, terrain, characters, word blocks, particles) → each world in worlds/*.ts →
master scene mv.ts (camera journey + clock) → per-world 540p sheets → full render chunks → short pass.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
