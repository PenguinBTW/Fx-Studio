# Viopls | The four opening minutes

`empire_pilot`, `rupert_pilot`, `borders_pilot` and `island_pilot` are independent Studio projects. This folder holds their common camera, caption, screening and finishing tools. It is not a fifth Studio timeline.

## Watch

Open `out/Viopls_Openings/index.html` from the Studio root. The selectable shot plans seek into each one-minute MP4. The four-minute file has one chapter per pilot, using the same video frames and a single stereo encode from the four original PCM mixes.

## Changes

- Start with each project's `visual_plan.md`, `storyboard.md` and `PLAN.md`. The shooting board is the source of the camera edit. Keep its rows in shot order: the set code uses the shot index.
- Use `narration_guide.md` for the recording session. Replacing the read means retiming the shots, world actions, Foley and word map, not simply swapping a WAV. `voice.wav` is the dry Kokoro stem and `mix.wav` is the finished scratch mix.
- Set `SHOW_SYNC_CAPTIONS` in the project's `opening.ts` to `false` for clean picture. It leaves the physical lettering intact. Re-render all six rolls. The decoded highlight test is intentionally specific to the captioned review version.
- The map outlines in `borders_pilot/assets/map.json` are shared with the satellite shot. Source: Natural Earth, public-domain Admin 0 countries, 1:110m. The glass stress colours are illustrative. Do not present the animation as footage or a mechanical simulation.

## Rebuild

Run from `app/` using Bun, Node, FFmpeg, ffprobe and the Studio Python environment with NumPy, SciPy, SoundFile, Pillow and the audio-analysis dependencies. With the included voice stems and timings there is no need to run TTS. `tools/read.py` is only for regenerating the scratch reads using the workspace's `scratch/warhook_audio/.venv` and local Kokoro model.

```sh
tools=src/scenes/viopls_reel/tools
python "$tools/boards.py"
python "$tools/sound.py"
MOTION_NO_HMR=1 PDOOM_NO_HMR=1 node node_modules/vite/bin/vite.js --port 5391 --strictPort
```

In a second shell in `app/`, use `STUDIO_URL` to specify a different running Vite server. Inspect the stills, seams and telemetry in `.fx/captures/<project>/` before printing. The tools default to all four; pass `empire`, `rupert`, `borders` or `island` after the command to select a pilot.

```sh
tools=src/scenes/viopls_reel/tools
python "$tools/print_reel.py" keys,seams,stills,motion
python "$tools/print_reel.py" print
python "$tools/verify.py"
python "$tools/screening.py" --reel
bun "$tools/play.mjs"
```

`ROLLS=23` prints only rolls 2 and 3 (20-40 s) and requires the others to exist. Use `mux` instead of `print` after audio-only changes. Recheck the output and rebuild the reel after each revision. `check.json` records decoded caption, frame, timestamp, loudness, peak and drift checks. `delivery.jpg` samples one frame per second from the actual MP4.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
