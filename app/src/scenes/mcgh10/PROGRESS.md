# mcgh10 build log

- Study: `scratch/icestudy/ICE_TRANSITIONS.md` (+ sheets). Storyboard: `STORYBOARD.md`. Purged: mcghkey, mcghflow (user request).
- Files: `timeline.ts` (words, beats, frames, polaroid window mapping `mapRoom`, car path), `cams.ts` (room cam -> mapped crossing at
  CROSS -> coast keys), `chars.ts`, `flow.ts` (stage: room + coast worlds, preRender renders the coast into the polaroid RT +
  snapshots the memory polaroids once), `sets/bedroom.ts`, `fx/recordplayer.ts`, `fx/corkboard.ts` (live window polaroid + marker
  writing), `fx/fairylights.ts`, `fx/biplane.ts` (voxel biplane + waving cloth banner).
- Segment A (16.6-19.7) DONE: needle macro, up to the corkboard, seamless dive through the polaroid (fine sheet out/mcgh10/cross_fine.jpg),
  swoop over the coast on the sea side, banner "two lovers" readable, open convertible medium shot.
- Lessons: room voxels need constLight sky 15 (direct lights are multiplied by sky light); world clock = song time
  (`worldTime(t) = t + S0`); the banner must fly perpendicular to the view and outside the town hillside; the camera's +x local
  (car right) is the inland/town side on this road.
- Shot 4 DONE: festa street (sets/street.ts arch + bougainvillea + lamp posts, fx/pennants.ts lyric flags flip in on the word,
  readable from the front camera; flag rotation y = yaw - flip*pi/2 or the letters mirror).
- Shot 5 DONE-ish: fx/stereo.ts (deck, LED "BLONDE", pixel bubble "LISTENING TO", notes, cassette in Juno's hand), camera swings
  round the sea side to her door then curves into the deck window; fx/window.ts LiveWindow; sets/cassette.ts giant cassette (x400)
  floating in the pink sky at O_CAS (reels are pieces that spin); mapDeck() + DECK_AIM; crossing CROSS2 = 21.54 works (needs near
  0.004 at the window or the plane clips; car must not pitch or the window drifts x400).
- Shot 6/7 DONE: fall out of the giant cassette (fallCam follow, fx/tape.ts strands trace the heart to its tip, Fallin'/for each other
  glossy words placed in CAMERA right/up at the couple's depth, pixel hearts merge), pull back 22.47-23.05 reveals the tape heart under
  the cassette (strong image).
- WAS NEXT (shot 6, 21.54-22.47): on "Fallin'" the tape spills out of the head opening and they fall out of the giant cassette with the
  tape ribbon unspooling around them (fx/tape.ts flat glossy ribbon along a descending curve), "Fallin'" pink script falling with them,
  "for each other" pixel hearts; camera dives down through the interior and falls with them below the cassette; 22.47 pull back:
  the ribbon traces a giant heart in the sky. Then shots 8-10 (meadow top-down + block letters, swaps, toy box reveal) <- NOW.
- Old notes: segment B (pennants + arch with "Sittin' / in the / car", dash close-up, cassette "Blonde", pixel bubble "listening to",
  window-dive into the giant cassette interior), then C.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL

## Review build (all 10 s) — out/mcgh10/MCGH10_16x9_1080p60.mp4 + MCGH10_9x16_1080x1920.mp4
- Shots 8-10 DONE: meadow far below the heart (sets/meadow.ts, swoop down, top-down landing in a flower heart, PINK/and/ORANGE/SKIES
  block letters rise), match-swaps on 24.42 (ball pit) and 24.90 (toy floor) with feelin'/super/childish toy blocks, the rise out of
  the toy box: the toy floor is a toy box on her desk (giant copy of the room x110, GIANT_O in timeline.ts), "NO DONALD GLOVER"
  stamped on the box, the corkboard + lamp behind (loop back to the opening room).
- Known: 9:16 crops "Fallin'" / "for each other" a little; inside-the-cassette moment (21.55-21.7) is a busy close pass; the giant room
  is lit only by the lamp (fairy lights in the giant copy are dim).
- REVIEW 1 (user): ideas/flow/feel much better; too quick, lyrics unreadable, half the letters render wrong. Notes + fix list: app/src/scenes/mcgh10/NOTES_REVIEW1.md (do these first).
