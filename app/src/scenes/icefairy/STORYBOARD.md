# icefairy — recreation of ICE "Fairy - Minecraft Animation" (40.73 s) in the f(x) voxel engine

Goal: look as close as possible to the reference (`scratch/mc/ref/m1.mp4`), frame for frame, synced to the same song
(the reference's own audio, `audio/song.mp3`). Reference analysis: `VioPls/scratch/icerec/REF_ANALYSIS.md`.
Song: 124.92 BPM, bar 1.9213 s, downbeats 0.970 + n*bar. Words measured on the demucs vocal stem (whisper + onset snap).

## Coordinate frames (one THREE scene, sections toggle visibility; each section owns its look)
| frame | where | scale | sections |
|---|---|---|---|
| CAVE | origin, ravine x -34..34, z -26..46, floor y 0, top y 96 | 1 block = 1 | A ravine fall, B landing, C glade, D wings (B&W), E void (the glade breaks into a starry void) |
| DESK | x 3000, desk top y 0 | desk blocks x16 (group scale 16) | G book pull-out, H page flips |
| VILLAGE | on the left/right page of the open book, under a pop-up canopy | 1 (village block = 1/16 desk block) | F heart garden + village (camera flies back under the canopy, rises out through it) |
| SHAFT | below the heart hole in the right page, down 160 | 1 | I dive (rabbit hole) to the nether portal |
| STAGE | x 6000 | 1 | J purple portal void + white walkway + stage + moon, K checker path through the void |
| ISLAND | x 6000, at the end of the checker path, 300 down the path | 1 | L floating forest island + heart hedge maze, M heart lifts off |
| SKY | x 9000 | 1 | M/N heart in the sky (day -> night) |
| REEF | x 12000 | 1 | O underwater reef, the hook pulls the heart up |
| POND | x 15000 | 1 | P night pond (the fairy fishes the heart out), Q POV ending |

## Sections (song time)
| id | t | key frames to match (ref t) | technique |
|---|---|---|---|
| A | 0.00-3.30 | 0.0 / 1.2 / 2.2 / 2.6 / 3.2 | lush ravine (engine ravine + custom walls: deepslate/tuff/dripstone spikes, moss, azalea, glow-berry vines, amethyst geodes, thin waterfalls), oak-fence rope walkway with lanterns crossing diagonally. Letters rasterized from TTF into voxels: "Till" (sandstone, back wall), "I" (purpur + emissive amethyst serif I), "fell" (lime/moss), "straight" (oak planks, hangs under the walkway), "down" (mossy stone bricks, stands at the bottom). Hero falls head first; camera falls with him (path move), rotating around the walkway. |
| B | 3.30-3.70 | 3.6 | landing on moss/grass/petals: petal + block-bit burst, camera skims the floor |
| C | 3.70-6.73 | 4.6 / 5.6 / 6.4 | glade: grass + pink petals, "she" in pink petals on the grass, "was" (blackstone + moss tops) + "a" (cherry leaves), cherry trees, flower terraces, waterfalls behind. Fairy (glowing) floats down, spiral sparkle trail; hero sits up, reaches; she bursts into pink sparkles. |
| D | 6.73-8.60 | 7.0 / 8.2 | white flash; uWorldSat -> 0 (B&W world, colour characters/wings); pixel-art butterfly wings (canvas texture, emissive) unfold; "fai ry" pixel letters on the wings |
| E | 8.60-10.92 | 9.0 / 9.8 / 10.5 | blocks of the glade drift away into a starry black void (flights), dark checker floor; the pair rise; a ribbon of white outlined cubes draws a heart around them; "HER love WAS" serif, "extraordinary" glossy white script |
| F | 10.92-13.75 | 11.0 / 11.6 / 12.4 / 13.0 / 13.5 | red heart fill cut; heart garden: mossy stone-brick path, flower beds, big glowing voxel heart (portal still showing the void + pair), cave-vine canopy, god rays; camera dollies back (accelerating) through the village (tower houses, mushroom houses, awnings, lantern posts); "extraordinary" pastel-rainbow script, "SOMETHING", "straight" gold |
| G | 13.75-15.00 | 13.9 / 14.5 | camera rises through the canopy: the village is a pop-up on an open book on a candle-lit desk (bookshelves, candles, lantern, quill + ink, letter with heart seal, stacked books); "OUT OF", "a book" gold on the page |
| H | 15.00-17.20 | 15.3 / 16.0 / 16.7 | pop-up folds flat, pages flip (curl deformation), printed script words "she", "had me", "hooked" on the pages, medallions |
| I | 17.20-20.30 | 17.3 / 18.0 / 18.8 / 19.5 / 20.2 | spread with a heart-shaped hole (torn edge) above a stone-brick shaft; dive straight down past floating paintings/books/lanterns; "under" gold, "her" pink, "spell" x3 ring around the falling hero above the portal |
| J | 20.30-23.70 | 20.8 / 21.7 / 22.4 / 23.5 | purple portal void + white walkway; stage with spotlight; "I WAS A" giant white serif; pixel moon (white disc + pale craters) with "DARING" black serif; hero jumps across |
| K | 23.70-27.30 | 24.3 / 25.0 / 25.8 / 26.5 / 27.0 | checker path through the void, floating mini islands (cherry tree, mushroom, obelisks), floating items; "HEART" red, "LOOKING", "LOVE", "FOR", "TO" pixel neon letters; speed streaks; "CARRY" chunky letters on the path |
| L | 27.30-30.40 | 27.6 / 28.6 / 29.6 / 30.2 | the path runs onto a floating forest island (roses), heart hedge maze; crane to top-down; words laid on the path ahead of the hero ("one look was all that it"), 3D puffy heart rises with "TOOK" |
| M/N | 30.40-32.00 | 30.8 / 31.5 | heart lifts into the sky, white block burst, golden chain ring; sky to night, pearl chain spiral, "had me" |
| O | 32.00-33.83 | 32.2 / 32.6 / 33.3 | underwater reef: sand, coral, kelp, sea pickles, schools of tropical fish; heart with a rose wreath on a hook, "hooked"; pulled up to the surface |
| P | 33.83-35.40 | 34.1 / 35.2 | hard cut: night pond in a lush cave, the fairy pulls the heart out with a fishing rod (drips), "on a thrill", "thrill" mossy letters on the bank |
| Q | 35.40-40.73 | 36.4 / 37.0 / 38.0 / 40.0 | POV: hero's arm reaches; the fairy glows white and becomes "but she wasn't real" (white glowing pixel font); credit; fade |

## QA
- side-by-side stills vs the reference at the key frames above (`scratch/icerec/tools/compare.py`)
- motion metrics vs the reference (`scratch/icerec/tools/motion.py`): median 16.65, cuts 4, 0 % still seconds
- engine voxqa First 3 Checks (`app/scripts/qa/icefairy.ts`)

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
