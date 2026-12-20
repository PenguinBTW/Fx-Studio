# The key / 52 s portrait

| Voice clock | Energy | Camera and action | Piano / light |
|---|---:|---|---|
| 0-5.48 | 4 | Sip already happening; ride bottle down, wait for paper to drop. | Opening 0.075 attack, warm blinds. |
| 5.48-12.78 | 5 | Plunge, count three seconds, feed the proof, ride the threat. | Answer 6.20; fast notes soften at 10.65. |
| 12.78-19.06 | 1 | Arrest motion midstream. Timer winds ten minutes; no warning. | Leave the hole after 12.78; reduce piano on both negatives. |
| 19.06-27.57 | 4 | Climb the anatomy case, dive through red, flare to a cry. | 19.345 pickup; 26.99 peak in the fanlight. |
| 27.57-34.57 | 3 | Horn, surrender of control, false stop, challenge. | Turning disc on 27.57; shutter on panic. |
| 34.57-44.26 | 4 | Lung bellows, spring return and second working valve. | 37.94 pickup and 40.385 answer, fresh green. |
| 44.26-52 | 2 | Lock plate to paired doors to denied key. | Final phrase softens 46.36. Second hinge 48.43; let metal answer the last word. |

Review test: do not let explanatory slips obscure the action or duplicate the label. The ending needs to demonstrate two working exceptions before withholding the next key, not repeat the pilot title. Use an unbroken piano performance with no guide vocal. Frame clock = 60 Hz; do not select shots per shutter tap.

## Rebuilding the cut

Run from the Studio `app` directory. Keep the `child_lock_pilot` set library and its cast asset alongside this project: the short reuses the physical props, not footage, the review captions, or the synthetic read.

1. `python src/scenes/child_lock_short/tools/voice.py` reads the original Downloads WAV and writes both voice versions into `out/child_lock_short`. An alternate source path can be passed as the sole argument for another copy of that same take.
2. `python src/scenes/child_lock_short/tools/mix.py` reads the 52 s edit and the Short piano bed. It generates the mixed WAV, music and foley stem, and local analysis. Beat times come from the isolated score; the dialogue waveform is from the edited voice.
3. Start Vite with `MOTION_NO_HMR=1 PDOOM_NO_HMR=1 node node_modules/vite/bin/vite.js --port 5391 --strictPort`. For manual review use `/?project=child_lock_short&size=1080x1920`. Switch paper captions in `config.ts`; keep the printed prop labels. `type.json` rows are start, end, copy, emphasis time, vertical center, and tilt/ink.
4. `python src/scenes/child_lock_short/tools/review.py 0 1 2 3 4 5 6 7 stills audit` generates the seam sheets, portrait stills, caption analysis track and 60 Hz motion review. The word map in `public/data/child_lock_short/words.json` is the separate, approximate recording transcript; neither captions nor picture depend on an external word service.
5. `python src/scenes/child_lock_short/tools/master.py` renders six silent rolls and muxes the master. Pass roll numbers (0-5) to rebuild just those rolls, or `mux` to reuse every verified roll after audio-only edits. `python src/scenes/child_lock_short/tools/verify.py` decodes the delivery and checks its timings and picture against the captioned review. `bun src/scenes/child_lock_short/tools/play.mjs` serves just the finished movie and review page on localhost:8794.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
