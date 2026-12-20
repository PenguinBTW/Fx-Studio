---
name: fallen-montage
description: Building Roblox FPS / Fallen Survival style kill montages (CClipz-style "they say I cheat" edits) in f(x) Studio from raw gameplay clips. Kill indexing from killfeed + audio, triple-headshot timing, real-speed cutting with synced game audio, the accusation screenshot system, Fallen HUD graphics, 3D Combat-Arena screen transitions, custom set pieces (bullet ride, killfeed letter dive, death fake-out, cube room), pacing, outro, QA, and every mistake made on the first CClipz build (v1-v8) so the next one is right first time.
---
# Fallen Survival / Roblox FPS kill montages

Reference build: `app/src/scenes/fallen_intro/` (timeline.ts = pure shot list + events, intro.ts = renderer + set pieces,
lib/ui.ts = 2D HUD kit, lib/world.ts = 3D arena field). Tools: `scratch/fallen_intro/tools/` (kill_index.py, triples.py,
audio_map.ts, mix_audio.py, montage.py). Read `fx-footage-edits` and `fx-long-form` too; this skill is the game-specific layer.

## 0. What the client actually wants (learned the hard way)
- **The kills are the content.** Every standalone gameplay shot must show the peek AND the full kill. A shot that ends before the
  enemy drops, or a shot where nothing happens (walking, reloading, jumping, a whiff), is the #1 complaint. No filler.
- **"Triple" means a triple HEADSHOT**: three headshots that kill one player (Fallen kills usually take 3 head hits in ~0.2-0.6 s).
  "Tripling someone" = killing them. A clip with "2 kills" is NOT a triple-kill; never invent a third kill.
- **Real speed.** Fight footage plays at 1x. Slow-mo is allowed on at most 1-2 featured moments (the log-synced receipt). Slowed
  game audio (deep, pitched-down headshots) is disliked; a slowed shot with 1x audio drifts out of sync. Both are wrong.
- **No reused footage.** The same moment must never appear twice (no replays, no "best-of" bursts, no cube faces showing a moment
  used elsewhere).
- **Text lands ON the kill and the beat.** Killfeed graphics, "+1 Kill" rows and letter dives appear on the kill frame, never
  before the kill, never after the shot has moved on, never over a frame where he's behind a wall.
- **Accusations = the client's actual screenshots**, background and all, scaled up. Not recreations. Pause the edit for them,
  but only AFTER the fight they interrupt has finished (accusation after the triple, never mid-fight).
- **Lead-in 1.5-2 s max** before the first headshot. Less feels cut off, more feels slow.
- Taste: "a little too much going on" is the failure direction. Keep a few flashy set pieces; the rest are clean real-speed kills
  with standard cuts (~60% standard / 40% custom transitions).

## 1. Footage intake (do this before ANY creative planning)
1. Contact sheets of every clip (1 fps) + read the docs, but do not trust any written footage analysis: verify by eye.
2. **Kill index (mandatory).** `tools/kill_index.py`: template-match the red "CClipz" word (his name in a "SYSTEM: CClipz KILLED x
   (N STUDS, HIT HEAD USING ...)" line) in the killfeed area of every frame at 10 fps. Use a clean reference frame (no blood: blood is
   red too). Killfeed text is tiny (~6 px tall red rows at 1080p): threshold `r - max(g,b) > 70 && r > 140`, bands 3-14 px.
   Rises in the match count = new kill lines. It is noisy: read the killfeed crops by eye to confirm each one is HIS kill.
3. **Triple timing (mandatory).** `tools/triples.py`: for every confirmed killfeed line, detect his gunshot burst in the clip audio
   just before it (librosa onsets, strong ones only, gaps < 0.25 s). Last shot = the kill. Validated against the F9 combat log on
   heh(7): audio 9.831/9.950/10.069 vs log 9.828/9.946/10.062 (< 7 ms). The killfeed line appears 0.1-0.5 s AFTER the kill:
   never anchor a cut or a freeze on the killfeed time.
4. Look at frames around each kill (0.05 s steps): is the enemy visible, is he still aimed at the moment you will freeze?
   If he has turned to a wall by the kill time, that frame is unusable for a freeze.
5. Clips are 13-15 s and usually END in the kill. Extract windows `[firstShot - 2.0, kill + 1.6]` at 60 fps
   (`bun scripts/footage.ts frames ... --fps 60`), never a 1-2 s guess from a contact sheet. Re-check that every planned shot's source
   range lies inside its extracted frames (bun script over `meta.json` count).
6. F9 combat logs (`/combatlog`) are gold: YOU HIT / LIMB: Head / DISTANCE / NEW HEALTH / KILLED with ms timestamps. Align log
   to clip by fitting YOU HIT times to gunshot onsets (one constant offset). Never invent log lines.

## 2. Music
- Download with `python -m yt_dlp`. Measure: low-band onsets on the Demucs no_vocals stem, fit a 16th-note grid over the WHOLE song
  (the first fit drifted ~90 ms by the end: refit globally, median error ~4 ms). Analyzer BPM can lock to hi-hat triplets (122 vs 90.7).
- `G(n)` = bar n after the drop snapped to the nearest real heavy hit (tier-1 accents). Cuts on tier-1 hits; kills near hits when free.
- Song sections dictate set pieces: dips/breaks = freezes (accusations, chat), drops = slams, outro = the logo.
- If the opener needs more time than the song's intro allows, add a pre-roll (`PRE`) and start the song earlier (audioOffset - PRE)
  rather than squeezing the opener. Render/audio time t maps to edit time e = t - PRE.

## 3. Cutting rules
- Build shot lists with a `chain(t0, t1, segs)` helper: each seg = {id, first headshot f, kills[], tail}. Start = f - 1.7 s,
  end = last kill + 0.6 s, inner cuts snap to the nearest hit (±0.15 s), the last seg fills to t1 by running longer AFTER the kill
  (then earlier only if out of frames). Speed stays exactly 1x, so audio stays locked.
- **No hit-stop freezes on kills** (they desync game audio). Mark kills with an impact frame instead: 1-frame flash (~0.28), contrast
  punch 0.45 decaying over 0.2 s, sparse radial speed lines, +10% zoom punch decaying 70 ms, RGB split.
- The opener is a full fight (peek + triple-kills), not a static character shot; no countdown overlays.
- Freezes only for: accusations, the "nice triple" chat moment, the death fake-out. Freeze on a frame where he is aimed at the kill.
- Every freeze/hold needs slow drift (zoom +10% over the hold) so nothing is truly static for more than a beat.
- Remove anything that is not a kill moment; if a section is short of kills, give each kill more context or shorten the section,
  never pad with walking/whiffs.

## 4. Audio
- Game audio follows the exact source-time map at 1 kHz (`audio_map.ts` imports the same `timeline.ts`), rendered by `mix_audio.py`:
  per-shot gain (default -9 dB, kills -5..-3), +18 dB make-up, soft limiter (`0.42*tanh(x/0.42)`), 2x 120 Hz high-pass, 4 ms declicks at
  every cut, music untouched underneath; loudnorm -14 LUFS / -1 dBTP (lands ~-13.3).
- Let a clip's audio ring ~0.6 s into a 3D zoom-out instead of cutting dead.
- Music fx only for story beats (death fake-out: 380 Hz low-pass while "dead", reversed through the rewind).
- Outro: fade the music first (smooth (1-x)^2.2 over ~2 bars), then fade the picture; ending earlier than the song is fine, but end on a beat.
- The renderer stops at the end of the project audio: pad the song (`apad`) if the edit runs past it.

## 5. Accusation screenshots
- Copy the client's images into `public/footage/<project>/kit/` and draw them as-is (`drawAcc`: crops stacked, pop-in backOut,
  fade, soft shadow, slight drift). Scale small chat crops 3-4x; very wide single-line Discord messages: split into two crops stacked.
- Do not use images with black-bar redactions; do not use lines about unrelated storylines (e.g. a ban) unless told to.
- Placement: intro (Discord card that zooms into its attached screenshot and becomes the live clip), dropouts after fights,
  "nice triple" right after the kill it refers to, an accusation wall on the pre-climax break (all lines slam in on 8ths, blown away on the bar).

## 6. Fallen HUD graphics kit (lib/ui.ts)
- Measured from the footage: item-feed rows (dark `rgba(36,36,40,0.84)` bar, grey count box `rgba(72,74,78,0.92)`, white Montserrat,
  green `rgb(78,154,19)` timer bar draining), red bottom health bar, killfeed colours (SYSTEM/killer red, victim blue, white text).
- Use them for every stamp: "+3 Headshots / +312 Studs / +1 Kill · Rook", the health-bar clutch stamp (100 -> 58.7 -> 17.4, BLEEDING ·
  IN COMBAT), "+1 Kill · name" popups. Generic boxed "3 HEADSHOTS" stamps were rejected as not-Fallen.
- Log rows over gameplay: top of frame, background ≤0.3 alpha, so they never cover the action.

## 7. 3D (what works and what doesn't)
- REJECTED: close-up 3D rebuilds of the game (masked/inpainted HUD, blocky avatars in front of the camera, projection of a frozen
  frame onto geometry) - "looks disjointed". Never show reconstructed Roblox characters/UI close to the lens.
- WORKS: the whole real frame, HUD and all, as a live **screen lying in a Combat Arena** (navy walls, grass, log palisades), the
  camera zooming straight out fast with motion blur, neighbouring arenas playing his other clips, climbing until the active arenas
  spell the channel name, then diving straight into another arena's screen which fills the frame exactly on the drop (camera height
  D0 above a screen = frame-exact match). Reuse once mid-video (screen-to-screen hop) and in the outro.
- Outro: zoom out of the last kill's screen, the server goes dark (sun/hemi down, navy sky), the name's floors light up one letter per
  8th via an additive glow InstancedMesh (instanceColor brightness, pulsing on hits), "EDIT BY LEGIT / VIO" credit, music fade then
  picture fade. No "cheating" line at the end, no long static grid hold.
- Shadows: `PCFShadowMap`, sun follows the camera's ground point, frustum grows with altitude. Labels/tracers only at distance.

## 8. Custom set pieces that landed (use each once)
- **Bullet ride (2.5D)**: frozen frame split into plate / blood / gun layers; camera rides a glowing slug into the target with speed
  lines + Fallen "N Studs" counter; white frame on the hit; cut into the REAL triple at 1x. It must lead into the full triple, not its tail.
- **Killfeed letter dive** (client favourite): freeze on the kill frame (enemy in the sight), the real killfeed line lifts off as big
  extruded killfeed-coloured text, the camera tracks along it, then dives through the counter of the D in "HEAD"; the next moment
  of the clip plays inside the D (compositor ellipse portal, uB = next shot's first frame) and fills the screen. One dive per kill,
  each on its own kill; the chat/feed payoff comes after the last one.
- **Death fake-out** (client favourite): after he's hit to low HP, the view tilts/drops like a ragdoll, colour drains, music muffles,
  the killfeed starts typing "SYSTEM: <enemy> KILLED CCl..." then backspaces while the tape rewinds (tracking lines), then the music
  crashes back for his log-synced triple and the health-bar stamp.
- **Cube room** (client idea): 6 big screens around the camera (room radius ~9) with UNUSED footage; one look left, one look right,
  square up, dolly into the 16:9 face that holds the next kill clip exactly. Keep it to ~1 bar; fast spinning reads as messy.
- Standard transitions that travel through game elements: sight/scope portal dive (portal window = 16:9 at the sight centre),
  blood-splatter reveal (redness mask + noise), log-palisade wipe (wood texture band), tracer slice, gun-stays-world-changes (gun matte),
  Roblox brick shatter of the previous frame, whips, zoom slams. Don't repeat one back-to-back; ≤2-3 uses each.
- Killfeed lens (magnified real killfeed): use sparingly (2x max); prefer "+1 Kill" rows.

## 9. Rendering + QA
- Render chunks ≤8-27 s around heavy multi-clip sections (cube, outro screens) - long chunks die with "Failed to fetch".
  Multi-clip set pieces must prefetch exact frame times (`src.prefetch(t, t)` per sample), never merged min/max ranges
  (looping faces wrap and request whole clips). Restart Vite after writing frames/mattes.
- Before every full render: (0) `bun ../../scratch/fallen_intro/tools/killguard.ts` (from app/): fails if any kill shot ends/freezes before
  his killfeed line is up or < 0.4 s after the kill (LINE table = killfeed times read by eye). Fixed song sections: any time added to a clip
  must come from the SAME section (slow-mo removed, a beat moved, dead tail after a kill) - never from lead-ins or kill footage elsewhere.
  (a) bun check that every shot's source range is inside its frames and every kill is inside its shot,
  (b) print lead-in/tail per kill shot (lead ≤ 2.0 s, tail ≥ 0.4 s), (c) a motion sheet (0.12-0.16 s steps) across every set piece,
  (d) stills at each change.
- After: frame count/duration, loudness/true peak, 1 fps strip, cut audit vs tier-1 hits, static-run scan.
- Report honestly: say what was checked by stills vs actually watched/listened; list unconfirmed kills.

## 10. Mistakes log (CClipz build) - do not repeat
| Mistake | Fix |
|---|---|
| Trusted noisy killfeed detection / killfeed time as kill time | audio burst = kill; line is 0.1-0.5 s later |
| Took 1-2 s windows from contact sheets, cut before kills | extract `[firstShot-2, kill+1.6]`, verify every kill |
| Said "used every kill" after scanning only short windows | scan whole recordings; most clips end in a kill |
| Hit-stop freezes + slowed shots -> deep or desynced game audio | real speed, impact frames instead of freezes |
| Accusation / letter dive interrupting a fight | after the fight; dives only frozen on the kill frame |
| Froze letter dive / chat on a frame facing a wall | check frames; freeze where he is aimed |
| Counted 3 kills in a 2-kill clip ("triple" = 3 headshots) | count kills from audio bursts + killfeed, ask if unsure |
| Recreated accusation messages | use the real screenshots |
| Generic stamps | Fallen HUD kit |
| Reused moments (replay, burst, cube faces) | one use per moment |
| Too-long build-up (2.2 s+) / too-quick opener | 1.5-2 s lead-in; opener is a real fight with its kills |
| Static outro grid while the music still drives | beat pulses, music fade first, picture fade, end on a beat |
| Close-up 3D reconstruction of the game | real frame as an arena screen, 3D only at distance |
| Counted another player's killfeed line as his kill (tuff19 "tyguhiyu KILLED", tuff12 "sharkth... KILLED") | read the KILLER name on every line at 2-3x zoom; only "SYSTEM: CClipz KILLED" counts |
| Kill index skipped 9 whole recordings (14 unused kills found later) | crop the killfeed at mid-clip AND the last frame of EVERY recording and read them; lines persist ~10 s |
| Took the first burst with blood as the kill (tuff4 hits at 11.2-11.6, kill at 12.3) | blood = hits; kill = the shot just before the line appears, then the body drops |
| Popups/dives frozen on the kill frame "interrupt" the clip for the client | play the fight through the death, then the killfeed dives + chat over his last AIMED frame (before he flicks away) |
| Slow-mo receipt (0.6x) with pitched audio | 1x; log rows follow the 1x source map (logT with SLOW = 1) |
| Opener game audio judged by its dB gain alone (song intro is ~16 dB quieter, so -5 dB game was LOUDER than the music) | measure game vs music per section from mix_raw/game_only; loudnorm is single-pass dynamic, so check the ratio, not the final level |
| Delayed the letter dive until the enemy was down (text no longer on the headshot) | text lifts ON the kill frame + beat (snap the kill to a T1 hit); the clip keeps running UNDER the rising text until the body is down, then holds |
| Recreated chat bubbles in 3D | real screenshot crops, brief pop (~0.75 s) in a corner clear of the screens |

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
