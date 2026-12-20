# mcloser — voxel music video #2 (Tame Impala, "Loser"), long form 0 → 145.5 s + 9:16 short

Timing: 83.0 BPM, bar 2.892 s, downbeats 0.94 + n·2.892. Lyric words come from the user's `lyrics.txt`, aligned to the
measured vocal (scratch/loser/align_lyrics.py + fix_lyrics.py → `public/data/mcloser/lyrics.json`, QA plot
scratch/loser/song/words_qa.png). The final one-word line is never displayed. Lines 0–18 fall inside the segment.

## Characters (original, standard MC height = 2 blocks)
- **Lou** — lanky, oversized faded-purple hoodie, headphones round his neck, messy dark hair, slight slouch.
- **Dee** — yellow raincoat, red boots, short black bob. Always just out of reach until the end.

## Sections (measured)
| # | time | music | world | key build / change | transition out |
|---|------|-------|-------|--------------------|----------------|
| 0 | 0–12.8 | the distinctive intro | VOID STAGE: a giant boombox builds block-by-block, a block per note; speakers pump on beats | camera into the cassette window |
| 1 | 12.8–35.2 | verse lines 0–1 + gap | RAIN CITY at night: buildings rise on downbeats, neon signs switch on, puddles; Lou walks; words on neon signs | Lou's phone screen → camera dives in |
| 2 | 35.2–59.8 | verse lines 2–5 | CHAT WORLD: giant chat-bubble platforms build ahead of Lou as he jumps; each line = a bubble of block words; last line wrecks the bubbles | collapse → falls into the arcade |
| 3 | 59.8–81.9 | chorus 1 | NEON ARCADE: giant cabinet, marquee in wool blocks, a giant pixel heart that tears apart on the hit, fireworks, tile floor flashing per beat, impact frames through the character mask | heart pieces fall, camera follows one down |
| 4 | 81.9–87.9 | break | FALL into night water; blocks splash; quiet | through the surface |
| 5 | 87.9–123.4 | verse 2 lines 10–14 | FALLING TOWER: Lou falls through a shaft; a new room builds around him on each line (bedroom, kitchen, stairwell, rooftop garden) and collapses upward | lands on the rooftop |
| 6 | 123.4–145.5 | chorus 2 | ROOFTOP FINALE: the city reconfigures into a stage; building-sized words; Dee finally appears on the next roof; fireworks; final hit = title flash | cut to black on 145.54 |

## Edit layer (traditional edit feel)
Characters render on their own layer → mask texture → white/colour silhouette impact frames on hits, outline glow, words
behind characters, chromatic split + zoom punches on downbeats, speed ramps into drops.

## Camera rules
Guard every camera position against the voxel world (push out of solids); dense QA sheets every 0.5 s; text clipping check
(words fully inside the frame and not intersecting geometry) in 16:9 and 9:16.

## Short (9:16)
Chorus 1 (≈56.0–84.0, starts on the last verse line building into the hit) — final choice after the long form is reviewed.
