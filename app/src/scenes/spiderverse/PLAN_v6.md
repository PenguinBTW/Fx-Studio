# Spider-Verse v6: THE BIG JUMP (builds on sv4.ts / v5)

User on v5: better, but still plays safe; Hobie bit doesn't lock onto Hobie; wants more flow, cooler and more unique transitions,
more parts, more movement, more ambition. "Do the big jump properly, plan it out, blow me away."

## Diagnosis of v5 (from the strip + cut audit)
- About half the runtime is still "plain full-frame clip with a camera bounce". Every great moment is surrounded by ordinary cuts.
- The transitions are camera moves (whip/zoom/spin), not compositing ideas. Nothing travels BETWEEN worlds.
- 3D moments are islands (wall, zine, mosaic) instead of one continuous journey.

## The idea: one continuous camera through the multiverse
Replace ordinary cuts with ways of physically travelling from one clip INTO the next, so the edit feels like a single shot.
Five new systems, each built once and reused across the 16 bars:

A. PORTAL DIVE (infinite zoom). The next clip already lives INSIDE the current one: inside the Spot's black holes (dark key),
   inside a glowing core or lens (bright key), or inside a character's silhouette (roto matte). The camera accelerates into the
   portal (ease-in, peak velocity at the hit) and the next clip is full frame exactly on the hit. Nested: you can see the clip
   after that inside the next portal while you're still diving. Portal centre/size per clip measured from the masks (portals_v6.json).
B. POP-UP COMIC BOOK (3D). An open comic book; each page is clips in panel borders; characters stand UP off the page as roto
   pop-up cards (hinged at their feet, rising on the hits, casting shadows); NO / RULES pop up as letter cards; a page turns on the
   bar line; the camera finally dives into a panel. Replaces the flat zine page (and fixes "doesn't lock onto Hobie").
C. PANEL BREAK. Three comic panels slam in, and a roto Miles LEAPS ACROSS the gutters from panel to panel over the borders
   (white outline + shadow), then the stencil dive takes us to Mumbattan.
D. 2.5D PARALLAX HOLDS. On slow-mo holds the matte splits the frame into subject and background (background hole filled by a
   ring-sample inpaint); the camera moves with real parallax, text sits between the layers. Every hold becomes a "3D photo".
E. DIMENSION HOP. On cuts between universes: 3 frames of Across-the-Spider-Verse glitch (block displacement, channel swaps,
   offset copies) so the jump feels like crossing dimensions.
Kept from v5 (they work): screen wall + dead stop + burst through the screen, frame-break panel, panels 2→4→smash, Miguel slash,
mosaic slams, clone echoes, sakuga frame + lens shatter, final text behind Miles.

## Bar map (edit s; bar m = 8.20 + (m-5)·2.0507; tier-1 hits from accents_v4.json)
| Bars | Time | What happens |
|---|---|---|
| 1 | 0–2.05 | mask forms on black (v_mask) → dive into the white of the mask (bright portal) → white hyperspace core (p_hyper) |
| 1.4–2 | 1.54–4.10 | dive through the core onto Miguel dropping (c_miguel_dive, crimson slam on 2.1), eyes ignite (c_eyes) 2.3, dive into the eye glow |
| 3 | 4.10–6.15 | half-beat PORTAL CHAIN: Spot's holes (s_holes) → Gwen (inside the hole) → dive into Gwen's silhouette → Pavitr → into Pavitr → Miles' lens (p_lens). Continuous, no cuts |
| 4 | 6.15–8.20 | (kept) pull out of the lens into the 24-screen wall, slam to B&W mosaic on 4.3, dead stop creep, negative flash, Miles bursts through |
| 5 | 8.20–10.25 | (kept) yellow dive + shards; 5.4 frame-break panel → train race |
| 6 | 10.25–12.30 | PANEL BREAK: 3 panels slam in (s_kick, s_silh, v_miles_swing2), roto Miles leaps across all three gutters; 6.3 stencil dive into Mumbattan |
| 7 | 12.30–14.35 | PARALLAX hold on Mumbattan (v_swing) with MUMBATTAN behind him, golden rays; 7.4 dimension hop into the rainbow dive |
| 8 | 14.35–16.40 | (kept) 2 panels → 4 panels → smash into the kick burst |
| 9–10 | 16.40–20.51 | POP-UP BOOK: spread 1 Hobie pops up (9.1), NO (9.2), RULES (9.3) pop up, guitar shatters them (9.4) and the page turns; spread 2 Gwen pops up (10.1), Pavitr (10.2), camera dives into a panel (10.3) into the hex portal |
| 11 | 20.51–22.56 | (kept) Miguel's claw slash splits the frame, dive through the gap |
| 12 | 22.56–24.61 | (kept) nine chase screens slam into a mosaic on the hits, push into the centre |
| 13 | 24.61–26.66 | (kept) clone echo run; 13.4 portal dive into Miles' silhouette → Miguel |
| 14 | 26.66–28.71 | PARALLAX on Miguel slamming Miles (14.1); 14.3 wind-up; 14.4 sakuga frame + lens shatter |
| 15 | 28.71–30.76 | parallax breather (c_fall), then the four hero flashes become a 4-step PORTAL CHAIN (each one dived into from the last) |
| 16 | 30.76–32.81 | PARALLAX final hero with SPIDER-VERSE between the layers; whip into black for the loop |

## Build order
1. portals_v6.json: per portal clip, the mask type (matte / dark / bright), centre and size at the source time used (Python).
2. FULL shader: modes dive / parallax / panels3 + roto sprite overlay / dimension hop post effect.
3. bookFx (3D pop-up book) replacing zineFx; reuse shards for the letters.
4. New shot list (sv6 = sv4.ts edited in place; keep v5 render for comparison).
5. Stills of every new system → fix → full render (samples 4, shutter 0.75) → strip + cut audit → deliver. Music only.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
- v6 BUILT in sv4.ts (backup of v5: scratch/sv/sv4_v5_backup.ts): dive / parallax / break / hop shader modes, pop-up book (bookFx), new shot list (scratch/sv/shots_v6.ts.txt). Next: stills of every system, fix, full render.
- v6 delivered: out/spiderverse/SPIDERVERSE_v6.mp4 (cut audit: 30 hard cuts, intro 2; drop median 1.1 f off a hit, 16/28 within 2 f)

## v7 (user on v6: way better; flip book really cool, needs polish; eye dive = a drawn circle, not his real eye; final hero
## cut-out wrong; then a vertical 9:16 SHORT with a strong hook)
- Found: most clips are letterboxed (12% bars top+bottom, c_eyes 24%): base zoom must be >= 1/(1-2*bar) (letterbox_v6.json).
- Final hero: ISNet missed Miles' legs and lenses; parallax made see-through ghosts. New matte pipeline: footage_matte.py
  --model2 isnet-anime --dark 0.22 (luma key near the subject, never in bars) --fill-holes --min-area, then
  footage_matte_refine.py (guided filter, full res). Final shot goes back to full mode with text behind (no parallax).
- Eye: real pupil portal (dark key that grows with the dive), start framed on the eye (zoom 2.05 at 0.334,0.50), no neon rim.
- Book polish: page curl, card shadows, comic panel layout on pages, paper grain, better cards.
- Short: 9:16, bars 4–10 + 14–16 (audio spliced on downbeats), cover-fit compositor (uFAR), portrait cameras for 3D.
- v7 long: eye portal = real pupil (letterbox-aware zoom 1.96 framed on the eye), no neon rim; final hero back to full mode with new 2-model+luma+fill+guided mattes; book: page curl (QVB bend), panel overlays w/ captions, paper grain, card fold on turn, GWEN word pop-up, Gwen shadow. Next: render v7, then the vertical short (sv4_short.ts wrapper, bars 3–10 + 14–16).
- v7 long rendered: out/spiderverse/SPIDERVERSE_v7.mp4.
- SHORT (9:16) plan: project spiderverse_short 1080x1920, scene sv4_short.ts = sv4 DEF with time remap: long [G(3,1), G(11,1)] then
  [G(14,1), END] (~22.5 s, hook = the portal chain at 0 s, drop at ~4.1 s). Audio spliced on the same downbeats (song = long + 0.13).
  sv4 made resolution-aware: uRes from the render target, uFAR cover-fit, portrait panel slots (stacked), text canvas sized to output,
  subject tracking for cx (track_v7.json from matte centroids), portrait cameras for the wall and the book.
- SHORT delivered: out/spiderverse/SPIDERVERSE_SHORT_9x16.mp4 (1080x1920, 22.6 s; long bars 3–10 + 14–16; audio spliced at the two downbeats with a 12 ms crossfade; subject tracking from matte centroids, track_v7.json). Long v7: out/spiderverse/SPIDERVERSE_v7.mp4.
- SHORT v2: continuous audio (song bars 3–13), visuals of long bars 14–16 shifted exactly 3 bars onto audio bars 11–13 (sv4_short.ts). Verified corr 1.000 vs the song across the old splice.
