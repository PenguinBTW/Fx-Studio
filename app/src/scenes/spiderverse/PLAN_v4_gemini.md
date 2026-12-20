# Spider-Verse v4 blueprint (from the user's Gemini brainstorm, condensed; adapt to our footage)

## Song
Pick: Metro Boomin & Future "Superhero (Heroes & Villains)", 117 BPM (beat 0.513 s = 31 f @60, half-beat 15 f, bar 2.05 s = 123 f).
Section ~0:08–0:41 (16 bars, 32.8 s): 4 bars choir/brass tension, a dead-stop vocal cue, then 12 bars of drop (Drop = bar 5.1).
Alternatives: Annihilate 0:30–1:03 (146 BPM), Travis Scott "MY EYES" second half 2:42–3:13 (154 BPM).
Lock the timeline to the detected drop downbeat (streaming intros vary 0.5–1.5 s).

## Core rules (build these into the engine/planner)
1. Two-tier accents from stems/onsets: TIER 1 (kick+808 downbeats, hard snares/claps, brass stabs) = scene cuts, whips, 3D changes,
   signature payoffs. TIER 2 (hat rolls, off-beat 808 bounces, ghost snares, vocal chops) = STAY on the shot + micro events
   (+6–10% zoom pop, 2-frame ink/halftone flicker, 12–16 px snap shake, 15 px RGB, behind-subject graphic pop).
   Dead stops: velocity 3–10%, desaturate/ink, hold 15–45 f, detonate on the return.
2. PEAK at the hit, never start at it: anticipation starts 6–8 f BEFORE t_hit; the cut, peak velocity, flash peak and the clip's
   ACTION PEAK land on t_hit (or t_hit − 1 f). Only decel/shake decay after.
3. Action-peak anchoring: tag every clip's anchor frame (punch connects, web fires, feet plant, eyes lock); lock it to a tier-1 hit;
   V-curve speed ramps warp time before/after the anchor.
4. Motion-vector chaining: classify last/first 10 f of each clip (pan L→R, R→L, tilt up/down, Z push/pull, roll); default
   OutVector(A) == InVector(B). Reversal only on tier-1 hits, bridged by a 1-frame flash + shake.
5. Frame budgets @60 fps (front-loaded ease-out cubic-bezier(0.08,0.96,0.18,1.0), never linear):
   slam-in ramp 8–10 f (450%→25%, 270–360° shutter) · slow-mo valley 18–35 f (20–35%, never static: 3–5% Z drift, ±3 px float) ·
   whip-out 6–8 f (25%→450–600%, ease-in) · zoom slam 1.00→1.30 at f7 → 1.14 by f14 · whip transition 10–12 f (cut at peak velocity) ·
   shake 10–14 f damped sinusoid amp 32–45 px·exp(−0.28f) at 16–20 Hz ±2.5° roll · flash 6–8 f (+1.5–1.8 EV, exp(−0.45f)) ·
   RGB 7–9 f peak 16–22 px · ink/sakuga frames 2–4 f (>5 f looks like a filter).
6. Cut every 2 beats in drops, 1 or ½ beat on risers and bar 4/8/12 turnarounds. Hold max 1 bar, only for signature moments or an
   iconic face/pose, and always with a tier-2 micro hit on beat 2 or 3. HARD 1-BAR CAP on every 3D/compositing trick (2 for climax);
   each must slam in on a hit (6–8 f) and propel straight into the next clip on the next barline.

## Bar map (16 bars, 60 fps frames)
- Bars 1–2: Miles mask off, slow-mo 35%, push-in, roto text behind him; 1.3 eyes lock + zoom pop + 2 f spider-sense behind head;
  1.3&–1.4& mask down, ramp 30→280%, tilt-down whip → 2.1 Miguel drops from above (down vector continues), crimson flash, shake;
  2.3 eyes ignite snap-zoom + 2 f ink frame; 2.3&–2.4& lunge Z-forward, ramp to 450%, radial blur, Z-push smash cut.
- Bar 3 (riser): one hero per half beat: Gwen spin kick (roll matched), Pavitr web whip L→R, Hobie guitar R→L (12 fps stepped roto,
  60 fps camera), Spot portal Z-push iris, Miles lens extreme close-up rips backward.
- Bar 4 = SIGNATURE 1 "screen-wall collapse": pull out of Miles' eye into a void of 24 screens at 200% speed, screens flare per half
  beat; 4.3 all screens magnet-slam to centre and go B&W halftone; 4.3&–4.4& DEAD STOP (3% creep, 2 px jitter); f-4 negative flash;
  5.1 DROP: roto Miles bursts THROUGH the centre screen (Voronoi glass shatter, shards past lens with DOF) → full-bleed chase.
- Bars 5–8: velocity chase with tier-2 pops on snares, motion-chained cuts (up→up), hat-triplet 5 f face flashes; 6.1 Miles hits
  Spot (anchor on hit); SIGNATURE 2 "silhouette portal swing" 6.3–7.1: Miles' matte becomes a stencil window showing Pavitr on the
  same diagonal, silhouette scales 1→9× into full-frame Pavitr; 7.3 leap-of-faith upside-down, 7.4 roll whip; 8.1 2-panel split
  slams in 7 f (swings crossing centre on the same frame), 8.2 fractures to 4 panels, 8.3 panels SMASH together into Hobie's stomp.
- Bars 9–12: SIGNATURE 3 "Spider-Punk 3D zine": footage on a glossy 3D page, Hobie roto off the page at 12 fps while camera orbits
  at 60, 3D text "NO" / "RULES" slams BEHIND him with contact shadow, his guitar shatters the letters (rigid debris), page tears
  diagonally → Gwen (one graceful bar, don't over-cut) → Gwen backward through a hex portal → crimson tear → SIGNATURE 4 "Miguel's
  claw slash": footage in a 3D HUD viewport, claws in front, on the snare the plane splits along the 45° slash into two halves with
  red plasma edges, they hinge open like barn doors, camera dives through into the 1000-Spider-Men chase (L→R chained cuts).
- Bars 13–16: SIGNATURE 5 "3D clone tunnel": Miles roto + 6 time-delayed halftone echo sprites in Z, 180° orbit, foreground
  Spider-Men sprites whipping past; 14.1 Miguel slams Miles; 14.4 4-frame B&W sakuga impact frame on the punch, then colour
  explodes and the lens shatters outward; 15.1–15.2& half-bar breather (10–15% drift, no shake); 15.3–15.4& four 15-frame Z-forward
  hero flashes; 16.1 final mega slam, hero shot with "MILES"/"SPIDER-VERSE" behind him; 16.4 whip into black for a seamless loop.

## Mapping to OUR footage (scratch/sv): chase clip (c_*), Spot fight (clip_GayoTKHKo2E), Spider-Punk (clip_5Yh7DRu0yQE),
## Pavitr (clip_d3hkYO3VoBc), trailers. Need: Superhero song download + analysis; shot anchors (motion-energy peaks) per shot.

## OUR master (src/scenes/spiderverse/audio/music/superhero.mp3, analysis audio/analysis/superhero.json)
117.17 BPM, 182.8 s. Downbeats 0.85, 2.90, 4.95, 7.00, 9.05, ... (bar 2.048 s). Quiet choir intro 0.85–9.05 (4 bars), energy jumps
at ~8–9 s: DROP = 9.05 (check the onset detail). Edit window: song 0.85 → 33.63 (16 bars), edit 0 = song 0.85.

## Measured on OUR master (corrects the Gemini timestamps)
- Analyzer beat grid: beats 8.021, 8.533, 9.045, ... (0.5121 s); kicks fit this phase best (21/80 on-beat vs 15 for others).
- Dead stop (vacuum) 8.00–8.27 s (rms 0.01–0.03); THE DROP TRANSIENT = 8.30 s (rms 0.21 → 0.99 by 8.40). It sits on the "&"
  before beat 8.533, i.e. a pickup hit. Anchor the drop payoff to 8.30 (−1 frame), not to the grid.
- Intro (choir) = song 0.13–8.0 ≈ 4 bars. Edit window: song 0.13 → 0.13 + 16 bars (32.78 s) = 32.91. Edit 0 = song 0.13.
- Snare onsets are noisy (92 in 25 s): build tiers by STRENGTH: tier 1 = strongest kick/808 onsets (+ rms rises) per half bar,
  tier 2 = next strongest snare/hat onsets; ignore weak ones. Keep output 16:9 (footage + earlier edits are 16:9; offer 9:16 later).

## v4 build order
1. accents.json: tier-1 / tier-2 hit lists in edit time (strength-ranked, min spacing 6 f tier 1, 4 f tier 2) + dead stop window.
2. Footage: pick shots from Spot (clip_GayoTKHKo2E), Spider-Punk (clip_5Yh7DRu0yQE), Pavitr (clip_d3hkYO3VoBc) sheets + chase c_*;
   for every shot compute an ANCHOR frame (motion-energy peak via frame differences) + in/out motion vector (mean optical flow sign).
3. sv4.ts: a shot planner that places each shot's anchor on its assigned tier-1 hit with V-curve speed ramps (slam-in 8–10 f,
   valley, whip-out 6–8 f), peaks at t_hit, transitions chosen from motion vectors; tier-2 micro events only on hits.
4. Signature moments (each ≤1 bar, 3D + roto): screen-wall collapse into the drop with Miles bursting through glass (bar 4→5.1);
   silhouette stencil portal swing (bar 6.3→7.1); 3D page with Hobie roto + text behind + page tear (bar 9); Miguel claw slash
   splitting the frame into two 3D halves that hinge open (bar 11); clone-echo tunnel + 4-frame sakuga impact + lens shatter (13–14).
5. Render with --samples 5 --shutter 0.75; music only.
- v4 shot extraction list: scratch/sv/shots_v4.txt (37 shots: c_/s_/p_/v_ prefixes = chase/Spot/compilation/Pavitr clips)
- v4 mattes running: scratch/sv/matte_v4_log.txt (13 ids). Shot content check sheet: scratch/sv/v4_shots_check.jpg. Watermarks bottom-left on p_/v_ shots: zoom >= 1.15.

## STATUS v4
- Scene app/src/scenes/spiderverse/sv4.ts, project app/src/scenes/spiderverse_v4 (audio superhero.mp3, offset 0.13, 32.8 s).
- accents_v4.json (tier1/tier2 in edit time, fitted beat 0.51269, drop 8.20), anchors_v4.json (per-shot peaks/vectors).
- First stills pass OK (v1 captures). Fixed: watermark crop (zoom >= 1.16 / 1.22 for p_/v_, uCrop on 3D quads), zine camera closer,
  final text smaller, wall screens hidden after the drop + roto Miles (v_rainbow matte) bursting through the centre screen.
- Next: full render, strip review + timing audit (cut times vs tier1), then iterate.
- v4 rendered: out/spiderverse/SPIDERVERSE_v4_superhero.mp4 (cut-accent audit: 12/32 drop cuts within 2 f, 17 within 4 f of detected accents)

## USER REVIEW v4: better; still a bit safe. Hobie zine moment doesn't lock onto Hobie (a badly rotoed Miles head is in the p_hobie
## matte). Wants more flow, cooler transitions/cuts, more parts, movement, ambition, uniqueness.
v5 TODO:
 a. Hobie: crop the sprite to Hobie only (uCrop x≈0.38–0.98 of p_hobie; scale plane to match) + Hobie pops toward camera on hits,
    stronger page orbit/tilt, letters slam with shadows.
 b. Bar 12 reprise: 3x3 3D screen wall of chase clips slams into a mosaic on each tier-1 hit, camera pushes into the centre on 13.1.
 c. 'pip' frame-break transition in bars 5–8 on tier-1 hits: outgoing frame shrinks into a tilted white-bordered comic panel that
    flies off while the next clip slams in behind (FULL shader mode).
 d. More constant motion between hits (drift/roll), fewer static holds; consider interpolating hero shots (minterpolate 72 fps).
- v5 rendered: out/spiderverse/SPIDERVERSE_v5_superhero.mp4 (Hobie crop, pip frame-break at 5.4, bar-12 3x3 mosaic slams, tighter watermark crop)
