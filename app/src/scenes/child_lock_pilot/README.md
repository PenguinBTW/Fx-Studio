# Your Body Has a Permanent Child Lock

Viopls / 60-second review master. The premiere render has scratch narration and burn-in subtitles, not final VO. The set is an apothecary and anatomical shadow theatre. All of the scenes, textures, copy, edit and sound cues belong to this project. One master scene owns the optics and the continuous subtitle clock across set changes.

## Review

- Delivery: `out/child_lock_pilot/Viopls_Child_Lock_Pilot_1080p60.mp4` from the Studio repo root.
- Key stills, 20 Hz motion sheets, 60 Hz diagnostics and decoded frame checks: `.fx/captures/child_lock_pilot/`.
- Set `SHOW_SYNC_CAPTIONS` in `config.ts` to `false` to export clean picture. Use a full rerender after changing it. The clean plate is independent of the diegetic printed labels, press and title.
- `assets/words.json` contains the 17 breath groups, all 164 words and their 42 caption groups. Start is inclusive and end exclusive. The highlight is sampled at the output frame's presentation timestamp, not at each motion-blur tap.
- The medical example, CCl4 printed prop and US emergency dial are illustrative choices, not verified medical guidance. Before a public cut, medically review the timing and physiology and change the line about inducing vomiting. It is retained here for script fidelity only.

## Rebuild

Run from `app/`. The tools use Python, Pillow, NumPy, SciPy, soundfile, Bun, ffmpeg and ffprobe. The master does not need a TTS install or a network connection. On a fresh checkout restore the ignored public data from the packaged read, then start Studio:

```sh
python src/scenes/child_lock_pilot/tools/publish_data.py
MOTION_NO_HMR=1 PDOOM_NO_HMR=1 node node_modules/vite/bin/vite.js --port 5397 --strictPort
```

Open `http://localhost:5397/?project=child_lock_pilot` or run in another shell:

```sh
python src/scenes/child_lock_pilot/tools/review.py 0 1 2 3 4 5 6 7 keys
python src/scenes/child_lock_pilot/tools/master.py
python src/scenes/child_lock_pilot/tools/check.py
```

The master uses six checked ProRes 422 HQ rolls with eight temporal samples per frame, then one Rec.709 H.264 / stereo AAC encode. `master.py 3` rebuilds only seconds 30-40 and reassembles all six if the other rolls are already present. `check.py` expects the captioned version.

## Edit notes

- `narration_guide.md` and `storyboard.md` map the measured take to camera poses and actions. A different performance needs new alignment and corresponding camera retiming, not just another WAV. Use `assets/voice.wav` as the isolated reference and `assets/mix.wav` as the timed scratch master.
- To regenerate the prototype, use Python 3.12 with kokoro-onnx supporting `create_timed`: `python src/scenes/child_lock_pilot/tools/read.py <kokoro-model-directory>`. Then run `tools/sound.py` and `tools/publish_data.py` from this project. The sound design is synthesized; there is no licensed song or shared soundtrack.
- `tools/cast.py` is an optional source rebuild (requires requests, fontTools and connectivity). It casts the anatomical reference credited in `assets/NOTICE.txt` and makes extrusion outlines from Studio's bundled Archivo font. `sets/cabinet.ts` lofts the liver and vessels procedurally. All other props and lettering are constructed in this project.
- Motion benchmark decisions are indexed by exact ID in `findings.json`. The subtitle track is intentionally smaller than music typography and shows words before their highlight. The diagnostic input is the project transcript, not song lyrics. First-use GPU compilation times are preview advisories, not waived or omitted from the raw report.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
