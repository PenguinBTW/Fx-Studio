# warhook: "In this town, we prepare for war." (hook study, first ~6 s, 9:16)

A demo of the hook rules measured on the channel (`fx-yt-analytics/reports/2026-12-03-channel-review.md`, the floating-island
report) and on 31 "In this town" Shorts (`fx-yt-analytics/reports/research/2026-12-11-in-this-town-study.md`). Not the final
Short: a reference for what the first seconds should do.

## Rules this hook follows (and the data behind each)
| rule | why |
|---|---|
| Frame 0 is mid-action: the kid is already mid-swing, smear on screen, hay flying at 0.10 s | the swipe decision happens in the first second (engaged/views 56% on the breakout vs 30-43%); hit heatmaps halve by 2 s |
| The rule is visible on bodies from frame 0: everyone is armed and training | hits show the rule on a person in every shot (H1's step counter); flops show it as a scene |
| Bright morning light, saturated red/gold town colours, faces lit (sun cheated per shot) | hits: brightness 0.51 in the first 3 s, 0% murky frames; our horror Shorts: 0.18 and 73% murky |
| Big centred subjects, inside the 9:16 safe core | flops used small figures in wide shots |
| A new shot every 0.7-1.8 s, clear poses between smears; ONE impact frame, on "WAR" | hits cut every 1.5-2 s; our particle/micro-cut stretches were the steepest drops (8.6-13 %/s) |
| Narration starts at 0.0 and never pauses (~270 wpm) | hits 217-281 wpm with 0-4 pauses; flops 140-177 wpm with 10-17 |
| One-word captions, bold white with a thick dark outline, at ~62% of the height; keywords in gold | hits: 12 of 15 one-word captions in the lower middle |
| A number on screen (DAY 109,573 counting up) | the rule needs a number or a clock (H1's counter) |
| The open question by ~5 s: "The enemy has never come." over an empty meadow with one sheep | a gap the viewer wants closed is what holds them past 8 s (93% at 8 s needs a second question) |

## Words (spoken; captions follow them word by word)
> In this town, we prepare for **WAR**. Every day. For **three hundred years**. The enemy... has **never** come.

| t (s) | word |
|---|---|
| 0.00 | In |
| 0.17 | this |
| 0.34 | town, |
| 0.72 | we |
| 0.88 | prepare |
| 1.28 | for |
| 1.52 | WAR. |
| 2.16 | Every |
| 2.46 | day. |
| 2.84 | For |
| 3.00 | three |
| 3.24 | hundred |
| 3.54 | years. |
| 4.04 | The |
| 4.17 | enemy... |
| 4.86 | has |
| 5.02 | never |
| 5.30 | come. |

## Shots
| shot | time | words | picture |
|---|---|---|---|
| A | 0.00-0.72 | In this town, | low close-up: a kid in an iron cap is mid-swing at a hay dummy (smear), hay bursts at 0.10, backhand slash at 0.50; drilling crowd soft behind |
| B | 0.72-1.50 | we prepare for | snap to the square: rows of townsfolk (bakers, grandmas, smiths, kids) thrust spears in unison at 0.95 and 1.30; low dolly along the front row |
| C | 1.50-2.16 | WAR. | high from the gate tower: the whole square raises weapons at 1.52; impact frame (3 frames), halftone ring, speed lines, FOV punch, shake |
| D | 2.16-4.02 | Every day. For three hundred years. | a guard scratches one more tally on the inner wall (sparks), then the camera rockets up a wall covered in ~20,000 tallies; counter DAY 109,573 rolls up |
| E | 4.02-6.20 | The enemy... has never come. | over the shoulders of two guards on the battlements: a sunny, empty meadow to the horizon. One sheep. On "never" it lifts its head. |

## Result (v2, `out/warhook/warhook_v2.mp4`, 1080x1920, 30 fps, 6.2 s, silent)
- Measured on the render: brightness 0.44 (0-3 s) / 0.52 (3-6 s), **0% dark or murky frames**, saturation 0.19 (hits 0.25; the Minecraft hit 0.13-0.18); cuts at 0.72, 1.5, 2.16, 4.02, 5.18 + the impact frame at 1.52.
- Build notes: shot F (sheep close-up, 5.18-6.2) was added after review; the 1-block voxel sheep read as horse-sized, so it is built from MC-scale boxes. The sun is cheated per shot (`lookAt`): north for A-C and E, south for the tally wall. Tally wall = 1 canvas texture (2 px per MC texel), the newest mark is a 3D strip drawn by the scratcher's right hand (+x when facing north).
- Not in this demo: voice, music, sound effects (impacts, whoosh, "baa"); bespoke stylised character rigs (uses the engine MC rig + pose programs); the full story.
- Commands (from `app/`): `bun scripts/render.ts video --project warhook --from 0 --to 6.2 --fps 30 --samples 4 --out out/warhook/warhook_vN.mp4 --url http://localhost:5391`; stills sheet: `python ../../scratch/warhook_sheet.py <dir>`.

## FULL VERSION (42.6 s): `out/warhook/In this town, we prepare for war.mp4`
Scene `film.ts` (35 shots), props `props.ts`, world `town.ts`; `hook.ts` is the original 6 s demo. Shots and events come from
`timeline.json`, generated from the measured narration by `scratch/warhook_audio/make_timeline.py`. Change the script, then rerun
vo.py -> align.py -> make_timeline.py -> audio.py and re-render; the picture follows automatically.

**Script** (Kokoro `af_heart`, 226 wpm overall, 159 words):
> In this town, we prepare for war. Every day. For three hundred years. The enemy... has never come. The baker kneads bread with a war
> hammer. The mailman delivers letters by catapult. Babies get a sword before they get a name. Even the chickens wear helmets.
> Everyone trains. Except old Bram. He just feeds the sheep. Every morning: one bucket of wheat. We all laughed at him. Then, one
> morning, the horn blew. On the hill: ten thousand soldiers. Siege towers taller than our wall. Three hundred years of training...
> and everybody froze. The baker dropped his hammer. The chickens took their helmets off. Boom! The gate cracked. Then old Bram
> walked out. Alone. With his bucket. He shook it. Once. And the hills... started to move. Three hundred years of feeding sheep.
> Every. Single. Morning. Ten thousand soldiers. Fifty thousand sheep. It wasn't even close. Now, we still prepare for war. Every
> day. But the sheep go first.

Structure follows the measured story shape: rule (0-3 s) -> life under it (gag list, 5-11 s) -> the outsider + planted detail
(Bram and the sheep, 11-16 s; the sheep is also planted in the hook at 4 s and the "hills" are white with sheep from frame 0) ->
trouble at ~38% (horn, 16 s) -> the low point (BOOM, 25 s) -> the idea at ~63% (Bram walks out, 27 s) -> twist at ~74% (the hills
move, 31 s) -> payoff (crash, 37 s) -> new normal + mirror line, cut on the last word.

**Audio** (`scratch/warhook_audio/`): narration = Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT) in a Python 3.12 venv; the score
and SFX are synthesised from scratch in numpy (`audio.py`: additive strings/brass, Karplus-Strong plucks, FM bells, flute, taiko,
cymbals, riser; six cues: open / trouble / drive / hold / lift / home) = nothing for Content ID to match. Crowd vocals ("hup",
war cry, laughter, yells, cheers, "baa", "bok") are layered Kokoro voices. Music ~14 dB under the voice with ducking; master
-13.7 LUFS, -1.6 dBTP. Whisper word error rate on the final mix: 2.5%.

**QA on the final file:** 1277 frames, 42.58 s, brightness 0.44 (0-3 s) / 0.47 overall, 0% dark or murky frames; cuts sit
half-way between frames so the 4-sample shutter never blends two shots.

## v2 (44.3 s): the format voice + a style-flipped fight
**Voice.** Measured on the study's hits: narrator pitch median 159-273 Hz (median ~197) at 4.4-5.9 words/s while speaking; most flops
113-141 Hz at 3.5-4.3 words/s. Creators and tutorials (Dec 2026) describe the trick: a deep male stock voice (ElevenLabs "Adam" is the
usual name given, never confirmed by the big channels) sped up ~1.3-1.4x in CapCut with "change pitch" ON, so it gets faster and higher.
Ours: Kokoro `am_fenrir`, generated slower and resampled 1.4x (pitch rises with speed) = 219 Hz, 5.3 words/s.

**Fight (from "started to move" to "It wasn't even close", plus a 3.4 s climax without narration).** `fight.ts`:
- InkPass (after the 3D render, before captions): depth-jump + depth-crease ink lines, 4 cel bands, saturation, a slight orange/navy duotone, screentone dots in the deepest shadows.
- Battle sky look (blood-orange horizon, low hard sun, rays), cinemascope bars that slam in, CA, speed lines on every shot.
- Animation on twos (story time stepped at 12 fps; the camera stays smooth), impact frames (inverted + paper burst) on the flip, the impact and the tower.
- The lead ram with burning eyes leading the charge (tracking shot + eye extreme close-up with glints).
- Bullet time (story at 0.13x) orbiting the ram headbutting the flank soldier, his helmet flying off; overcrank out (1.45x) into popcorn soldiers; siege towers topple as the tide reaches them; an aerial of the tide into a white flash; hard cut back to the cosy look for the punchline.
- Manga lettering in the climax (BAAA!!, DOOOM, CRAAACK); the score drops to a hanging braam + heartbeat + slowed "baa" in bullet time, then double-time drums.

## v3: real SFX, camera-momentum seams, a flowing fight
- **SFX** = real recordings only (`scratch/warhook_audio/sfx_real.py`, the cue list is the sound-design guide): Mixkit (Sound Effects
  Free License: commercial + YouTube, no attribution) and Freesound CC0, catalogued by `sfx_catalog.py` into `sfx_lib/`. One or two
  sounds per story beat, whooshes only on camera-move seams, impacts only on story hits, two quiet beds (birds, the square).
  Mix: vocal pocket (music + SFX lose 8 dB at 0.9-3.8 kHz while the narrator speaks, SFX -4 dB broadband), -14 LUFS.
- **Seams** (`cuts.ts`): whip / crash zoom (dollies over obstacles toward its target) / bridge (one continuous move, looks blended) /
  cut only on story hits + comedy beats. The fight is bridged into a near-continuous take (OTS -> the line -> the flank -> impact).
- **Cinematic**: anamorphic streak + ghosts on the battle sun, 6-sample shutter.
- **Voice**: `vo_eleven.py` (ElevenLabs Adam + the 1.3x pitched speed-up) is ready; key in `secrets/elevenlabs.key` or ELEVENLABS_API_KEY.

## v4 (48.9 s): the Warlord + the FULL ANIME duel
- **The army has a leader**: the Warlord (`duel.ts`: 1.55x rig, horned helm with a burning visor, red cape, giant black sword with a
  red edge) marches over the crest with his men and plants himself in front; the army-reveal shot creeps onto him (telephoto).
- **Second style flip** after the popcorn shot, 4.55 s with no narration (`vo.py` gap after "Fifty thousand sheep." = 7.95 s):
  D1 the Warlord stands in the tide, slams the ground (KRAKOOM silhouette frame, sheep bowled away) / D2 the ram skids to a stop /
  D3a-b eye cuts (red visor, gold ram eyes, glints) / D4 power-up (gold aura shells, spiked wool, rising sparks, orbit) / D5 dash,
  CLANG silhouette frames, locked struggle, shockwave / D6 sword swing smear vs afterimage dodge / D7 the uppercut (BAAAAA!!!),
  he flies to the stars (ping).
- Rendering: InkPass full-anime mode (flat painted gradient past the duellists, silhouette impact frames black/white on the hits,
  1.45x ink, clamp 0.84 + low bloom so the flats don't blow out); the battlefield is hidden and waits (duel clock = world 1000 + d).
- Score: slam stop, tremolo stare-down, eye stingers, power-up swell, vacuum + clash braam, fill, uppercut fanfare, ping;
  real SFX: stomp + metal explosion, skid swoosh + debris, sword "shing" x2, choir shine + sparkle whoosh, sword whoosh, heavy
  sword-on-metal clash + epic impact, chainmail grind, punch + trailer impact, falling scream, sparkle ping.

## v6: contact-true duel, 3D gate damage, the loop ending
- Duel contacts are computed from the rig, not eyeballed: `CLASH_PT` = 42% along the Warlord's blade in the lock pose, `CHIN_PT` =
  his chest-front at chin height; the ram is placed so its face lands exactly there (head-down charge, pitch 0.35).
  QA: `bun scratch/warhook_qa/duelqa.ts` (lock blade-to-face 0.002-0.09 blocks, 0 frames of the ram inside the Warlord).
- Gate damage is 3D in the door-leaf frame (`gate.ts`): jagged crack bars on both faces (stage 1 on BOOM, stage 2 on "cracked"),
  torn planks pointing inward, dark broken gaps, 16 wood chunks that land in the courtyard. The 2D strokes are gone.
- Ending: no victory brass. "It wasn't even close" plays almost silent (one plucked shrug), then the opening drill (same
  ostinato + taiko as frame 0) returns and lands one hit on "first", the same hit the Short opens with -> it loops.
- Review fixes: tally close-up on the lit carving hand; catapult against the sky; wider laughing/frozen wall shots; closer horn
  blower; no crash-zoom through the wall into the kid; the drill with sheep seen from above; the final wall pull-back.

## v12 = the picture-locked draft (ready for the one ElevenLabs generation)
- Tally shot: warm raking sun, a lit lantern + banners, the scratcher in a red tabard. "And the hills...": telephoto on the hillside
  so it is clearly thousands of grazing sheep that lift their heads before the charge. "We all laughed at him": the whole square
  laughs and points (the kid with them). "Everybody froze": the kid and neighbours in the crenels, weapons falling.
- Army: crimson tabards, red/gold banners on every 4th soldier, staggered ranks; the Warlord zoom on the hill.
- Seams: whips only where motivated (B, D, E, H2, K, R + the fight), cuts on the gag beats, crash zooms F/G/M/Q/Y, bridges N/X + fight.
- Ending: three ranks of helmeted sheep guard the gate ("the sheep go first"), camera rises from their faces to the gate.
- Score: composed piano (MuseScore, PIANO_SCORE.md) + Epical Drums 06 for the fight, ~-25 dB under speech; real SFX only.
- Approved timing saved to scratch/warhook_audio/lines_approved.json: the ElevenLabs lines are fitted into these slots.
- Measured: luma 0.42 (0-3 s) / 0.46 overall, 0% dark or murky frames; duel contact QA clean; Whisper WER on the mix 1.2%.

## FINAL: `out/warhook/In this town, we prepare for war (FINAL).mp4` (49.05 s, 1080x1920, 30 fps)
- Voice: ONE ElevenLabs generation (Adam, eleven_multilingual_v2, whole script with timestamps) saved in
  scratch/warhook_audio/eleven_once_raw.json. Raw Adam f0 124 Hz; PITCHUP 1.5 (-> 209 Hz, the hits sit 159-273) and each line fitted into
  its approved slot (atempo 0.85-1.6; max deviation 0.095 s), so the picture held. Re-tuning is free: edit PITCHUP/FIT and re-run
  `python vo_eleven_once.py` (no API call), then align.py -> make_timeline.py -> audio.py -> render.
- Captions: windows snapped half-way between frames and >= 0.1 s each, so no frame shows two words.
- Mix: -13.5 LUFS, -1.6 dBTP; Whisper WER on the final mix 1.9% (only "kneads" -> "needs").
- Kokoro takes kept as vo_kokoro_backup.wav / lines_kokoro_backup.json / words_kokoro_backup.json.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
