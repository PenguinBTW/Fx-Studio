# Footage Compositing: f(x) Graphics Over Existing Video

`bun scripts/footage.ts` edits existing video files (camera footage, screen recordings, B-roll, earlier renders) into a **plate**, then puts f(x) Studio graphics over it. Use it for lower thirds, callouts, titles, annotations, or full 3D elements over real footage.

The engine never decodes video. It renders the graphics with a transparent background (ProRes 4444, premultiplied alpha), and FFmpeg composites them over the plate. Frame-seeking a browser `<video>` element is not frame-accurate, so this split is what keeps every render deterministic and repeatable.

```
project.json "footage"  ──>  plate.mp4 + plate.wav          (FFmpeg: trims, placement, speed, fit, audio)
project.json "entries"  ──>  overlay.mov (alpha)            (render.ts video --format prores-4444)
project.json "audio"/"mix" (optional)  ──>  project_audio.wav  (render.ts audio)
                                 └──>  <project>_composite.mp4   (FFmpeg overlay + audio mix)
```

All intermediates go to `out/<project>/footage/`.

---

## 1. Quick start

1. Put the clips anywhere. The convention is `app/src/scenes/<project>/footage/`, which is gitignored.
2. Add a `footage` block to the project's `project.json` and write overlay scenes (§3).
3. Run these from `app/`:

```bash
bun scripts/footage.ts probe src/scenes/my_proj/footage/interview.mp4    # duration, fps, size, audio?
bun scripts/footage.ts plate  --project my_proj                            # build the edited plate, print the edit
bun scripts/footage.ts stills --project my_proj --t 1.5,4,9.2 --url http://localhost:5391
bun scripts/footage.ts video  --project my_proj --url http://localhost:5391 --samples 2 --loudnorm -16
```

The working example is the `footage_demo` project (`app/src/scenes/footage_demo/`). It has three clips (one vertical and letterboxed, one sped up 1.5×) with a 2D lower third, a callout and a 3D extruded title.

---

## 2. The `footage` block (project.json)

```json
"footage": {
  "clips": [
    { "src": "footage/museum.mp4", "in": 8.0, "out": 16.0 },
    { "src": "footage/vertical_test.mp4", "in": 0, "out": 3.0, "fit": "contain" },
    { "src": "footage/museum.mp4", "in": 35.0, "out": 41.0, "speed": 1.5, "volume": -3, "at": 11.0 }
  ],
  "fit": "cover",
  "background": "black",
  "fps": 30,
  "audio": "keep",
  "gain": 0,
  "duck": false,
  "duckRatio": 6
}
```

| Field | Default | Meaning |
|---|---|---|
| `clips[].src` | (required) | Video file. Relative paths resolve from the project folder, then `app/`, then the repo root. |
| `clips[].in` / `out` | `0` / file end | Source trim in seconds. |
| `clips[].at` | end of previous clip | Where the clip starts on the plate timeline. Leaving `at` out gives a straight cut sequence. Later clips draw on top where clips overlap. |
| `clips[].speed` | `1` | 0.25–4. Video is retimed and audio is tempo-shifted with `atempo` (pitch preserved). |
| `clips[].volume` | `0` | Clip audio gain in dB. |
| `clips[].fit` | block `fit` | `cover`: scale and crop to fill. `contain`: letterbox or pillarbox on `background`. `stretch`: no aspect preservation. |
| `fit` | `cover` | Default fit for every clip. |
| `background` | `black` | FFmpeg colour for gaps between clips and for `contain` bars. |
| `fps` | `30` | Plate and overlay frame rate. `--fps` overrides it. |
| `audio` | `keep` | `keep` mixes the clips' own audio into the result. `mute` drops it. |
| `gain` | `0` | dB applied to the whole footage audio bus in the final mix. |
| `duck` | `false` | Sidechain-compress the footage audio under the project audio (VO or music). `duckRatio` sets the strength. |

The plate size is the project `size` (default 1920×1080), or `--size WxH`.

**Time 0 of the f(x) timeline is time 0 of the plate.** Place `entries` in plate seconds; `bun scripts/footage.ts plate` prints where each clip lands.

The plate is cached against a hash of the block, the size, the fps and each file's size and mtime. `plate` always rebuilds; `--force` rebuilds in the other modes.

### Audio

- Footage audio comes from the clips (`audio: "keep"`), placed and trimmed with the edit.
- **Project audio** is included only when `project.json` declares `"audio"` or `"mix"`, rendered with `render.ts audio` over the same window. The shared fallback song is never used.
- With both present, they are summed, with optional ducking. `--loudnorm -16` applies EBU R128 loudness normalisation to the final mix.

---

## 3. Writing overlay scenes (transparent graphics)

An overlay scene must leave everything except its graphics at alpha 0.

1. **No background.** Leave `ctx.scene3D.background = null`, and clear `out` to alpha 0 yourself: `clearRT(ctx.renderer, out, [0,0,0], 0)`. Also zero the renderer clear alpha around `ctx.flush(out, false)`.
2. **Return `transparent: true`** from `render()`. The post pass then outputs alpha, and grain, vignette and bloom are gated by it.
3. **No full-frame effects.** Use `vignette: 0`, no fades to black and no full-screen fills. Anything opaque hides the footage.
4. **Tone mapping.** Flat 2D graphics should use `toneMap: 'legacy'`, which is identity below the shoulder, so brand colours land exactly. `agx` and `aces` desaturate and compress light colours (for example, cream `#f2ebdd` came out as grey `#c6c3be`). They're fine for lit 3D elements.
5. **2D and 3D both work.** `ctx.layer2d.ctx` is a 1920×1080 logical Canvas2D (clear it every frame). 3D meshes in `scene3D` keep their alpha. See `app/src/scenes/footage_demo/overlay.ts` for a lower third, an animated callout and a 3D title.

**Timeline gaps.** Projects with a `footage` block, or `"transparent": true`, render frames with no active entry as transparent instead of the engine's usual black. You don't need a filler entry to keep the footage visible between graphics.

---

## 4. Commands

| Mode | What it does |
|---|---|
| `probe <file>` | Prints `{ duration, fps, width, height, hasAudio }`. Phone footage rotated 90° reports its displayed size. |
| `plate [--project p] [--fps n] [--size WxH]` | Builds `out/<p>/footage/plate.mp4` (CRF 12) and `plate.wav`, and prints the edit decision list. |
| `stills --t a,b,c [--project p] [--url u] [--samples n] [--out dir] [--cols n]` | Renders the graphics at those times with alpha (`render.ts stills --alpha`) and composites them over the plate frames. Writes `c_000.png …`, `index.txt`, `sheet.jpg` and the raw alpha PNGs in `overlay/`. **Use this to judge graphics against the footage.** |
| `video [--project p] [--from s] [--to s] [--fps n] [--samples n] [--shutter s] [--url u] [--out file] [--reuse-overlay] [--loudnorm L] [--crf n]` | Renders `overlay.mov` (ProRes 4444), renders the project audio if declared, composites, mixes and encodes H.264 + AAC. Output defaults to `out/<p>/<p>_composite.mp4`. `--reuse-overlay` skips the graphics render when only the edit or audio changed. |

`--url` points at a running Vite server (see `AGENTS.md`), and `--samples`/`--shutter` behave as in `render.ts`. Restart Vite after adding a new project folder, as with any project.

---

## 5. Using the alpha renders elsewhere (Premiere, Resolve, After Effects)

`out/<p>/footage/overlay.mov`, or any `render.ts video --format prores-4444` render, can go straight into an NLE as a graphics track.

**The alpha is premultiplied.** Interpret the footage as *premultiplied* (Premiere: Interpret Footage → Alpha → Premultiplied; Resolve: Alpha mode → Premultiplied). Otherwise anti-aliased edges and soft shadows go dark.

FFmpeg users: `overlay=format=rgb:alpha=premultiplied`. In YUV mode with the 10-bit ProRes input, the premultiplied overlay produced a magenta-tinted frame during testing, so `footage.ts` composites in RGB.

`render.ts stills --alpha` writes the same premultiplied RGBA as PNGs.

---

## 6. Footage inside scenes (frames, mattes, effects shaders)

For edits where the footage itself must be manipulated (zoom punches, speed ramps, freeze frames, invert or ink impact frames, subject cut-outs, text behind the subject), use the footage as a texture inside a scene instead of a plate under it.

1. **Extract frames:** `bun scripts/footage.ts frames <file> --id clip1 --project <p> [--fps 60] [--q 2]` writes `app/public/footage/<p>/clip1/f_00000.jpg …` and `meta.json` (gitignored).
2. **Subject mattes (optional):** `python scripts/footage_matte.py --dir app/public/footage/<p>/clip1 --model isnet-general-use.onnx [--from i --to j --step 2]` writes `m_00000.png …` and lists them in `meta.json`. It uses ISNet salient-object segmentation on onnxruntime and runs at about 0.75 s per frame on CPU. Frames without a matte use the nearest one.
3. **Load in a scene:** `const src = await FootageSource.load('footage/<p>/clip1')` (`app/src/engine/footage.ts`) in `setup`. `src.frame(sec)` and `src.matte(sec)` return textures for a source time.
4. **Decode ahead of render:** `render()` is synchronous, so declare `prepare(ctx, fromLt, toLt)` in `defineScene` and `await src.prefetch(srcFrom, srcTo, { matte: true })` there. `Engine.prepare()` awaits every overlapping scene's hook before each exported frame and each still. The live preview doesn't await it and shows the nearest decoded frame instead.
5. **Restart Vite after writing new frames or mattes.** The dev server doesn't serve files added after it started; it answers with `index.html`, and `FootageSource` reports it as `missing … (200 text/html)`.

For planning and building whole music-driven edits on top of these pieces, see the `fx-footage-edits` skill. The worked example is `app/src/scenes/prime_noah/edit.ts`. It's an anime-style edit: an internal shot list (source-time maps, freeze frames, ramps) drives one fullscreen effects shader, with text drawn to a second canvas and sandwiched between the background and the matted subject.

## 7. Limits

- **Preview:** the Vite preview player doesn't show the footage under the graphics. Use `footage.ts stills` (or `video` on a short `--from/--to` range) to see composites.
- **Tracking:** there is no motion tracking. Graphics don't follow objects in the footage on their own; animate positions by hand (e.g. the callout's `x`/`y` params), or keep callouts on static shots.
- **Overlay scenes don't see the footage:** scenes rendered as an overlay don't sample the plate. To react to footage pixels, use the in-engine path in §6 instead.
- **Colour:** the composite is encoded with FFmpeg's default colour conversion, the same as every other `render.ts` mp4.
