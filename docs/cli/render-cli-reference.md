# Headless Render CLI Reference (`bun scripts/render.ts`)

The master offline rendering utility in **f(x) Studio** is invoked via `bun scripts/render.ts` from `app/`. For a guided render, run the interactive wizard at the repo root: `./render` (bash) or `render.bat` / `render.ps1` (Windows). It lists projects and asks for options; any arguments are passed straight to `render.ts video`.

It controls a headless Playwright Chrome session in deterministic export mode (`?export=1`), driving frame evaluation, image analysis, visual diagnostics, and video encoding.

---

## 1. Prerequisites & Environment Setup

Before executing headless rendering or automated telemetry audits, verify the following dependencies:

1. **Playwright Chromium Browser**:
   The headless capture harness requires Chromium binaries downloaded by Playwright:
   ```bash
   cd app && bun x playwright install chromium
   ```
2. **FFmpeg in System PATH**:
   Video export (`scripts/render.ts video`) streams raw pixel buffers directly to `ffmpeg` via `Bun.spawn`. FFmpeg must be executable from your terminal:
   ```bash
   ffmpeg -version
   ```
   *For `--gpu` hardware offload, ensure your FFmpeg build includes `h264_amf` (AMD) or `h264_nvenc` (NVIDIA).*
3. **Python Audio Dependencies (Optional)**:
   Extracting beat grids and transient features via `scripts/analyze_song.py` requires:
   ```bash
   pip install numpy scipy librosa
   ```

---

## 2. Quick Command Summary

```bash
# Capture still frames at specific timestamps
bun scripts/render.ts stills --t 1.5,12.0,33.55 --out out/stills/

# Generate a multi-frame contact sheet
bun scripts/render.ts sheet --from 0 --to 30 --n 24 --cols 6 --out out/sheet.png

# Export high-fidelity video with audio & AMD AMF hardware encoding
bun scripts/render.ts video --from 0 --to 125 --fps 60 --gpu --samples 8 --out out/final.mp4

# Export audio only (sample-exact mixdown & mastering without rendering video frames)
bun scripts/render.ts audio --from 0 --to 125 --out out/master.wav --mp3

# Benchmark render turnaround and GPU memory
bun scripts/render.ts perf --from 10 --to 20 --samples 1

# Run 60fps motion telemetry and kinematic verification
bun scripts/render.ts motion --from 0 --to 30 --out out/telemetry/

# Generate visual diagnostic instruments
bun scripts/render.ts godview --scene demo --from 0 --to 20
bun scripts/render.ts onion --scene demo --t 12.0 --frames 12
bun scripts/render.ts stitch --from-scene act1 --to-scene act2 --t 18.81
bun scripts/render.ts compare --active-scene act2 --ref-scene benchmark
```

---

## 3. Global Flags (Supported Across All Modes)

| Flag | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `--project <name>` | string | Active pointer (`active.json`) | Target project directory in `app/src/scenes/` (e.g. `--project brand_campaign` or `--project product_reveal`). Overrides `active.json` without modifying disk. |
| `--size <WxH>` | string | project.json `size`, else `1920x1080` | Logical canvas, e.g. `1080x1920` for vertical. |
| `--720p` / `--1080p` / `--4k` | flag | None | Resolution presets that keep the project orientation. `--4k` is `--scale 2` on whatever canvas is selected (3840x2160 only from a 1920x1080 canvas). Same as `--res 720p`. |
| `--vertical` (`--shorts`, `--portrait`) / `--horizontal` (`--landscape`) | flag | None | Force 9:16 or 16:9 when the project is the other way round. |
| `--scale <n>` | `0.5` or integer ($1 \dots 4$) | `1` | Multiplies the logical canvas: `--scale 2` on 1920x1080 = $3840 \times 2160$ (4K UHD). `--scale 0.5` renders a half-resolution draft (960x540) with the same layout. |
| `--draft` | flag | None | Fast preview for checking motion and timing: `--scale 0.5`, x264 `--preset veryfast`, one sample per frame. Any of those can still be overridden (e.g. `--draft --samples 4`). Not for delivery. |
| `--samples <n\|auto>` | integer / `auto` | Mode dependent | Number of sub-frames averaged per output frame over the shutter window. Defaults to `1` for `motion`, `1` or `8` for `video`. `--samples auto` enables adaptive supersampling ($4 \dots 324$ spp). |
| `--shutter <ratio>` | float ($0.0 \dots 1.0$) | Mode dependent | Shutter angle fraction of frame duration. Defaults to `0` (sharp) for `motion`; `0.5` ($180^\circ$ cinema shutter) for `video` and `stills`. |
| `--only <ids>` | string | None | Comma-separated scene IDs to isolate. All other entries are skipped. |
| `--headed` | flag | `false` | Runs Chromium with a visible graphical window instead of headless mode (invaluable for interactive visual debugging). |
| `--audio <path>` | file path | Auto-detected | Explicit custom audio file path (overrides project manifest audio). |
| `--noaudio` | flag | `false` | Disables audio track multiplexing during video export. |
| `--lyrics <path>` | file path | Auto-detected | Explicit lyrics JSON path for typography alignment analysis. |
| `--palette <spec>` | string | Engine tokens | Overrides expected project palette tokens for chromatic compliance checks (e.g. `ink=#0A0A0B,bone=#EEE9DF,signal=#FF4D12`). |
| `--calibration <path>`| file path | Auto-detected | Benchmark calibration JSON file path for empirical kinematic threshold gating. |
| `--url <address>` | string | `http://localhost:5173` | Address of Vite server. If unreachable, the CLI automatically launches an ephemeral background instance. |

---

## 4. Subcommand Specifications

### 3.1 `stills` (High-Resolution Frame Capture)
Captures uncompressed PNG stills at specific timestamps or across a time range.

```bash
bun scripts/render.ts stills --t 1.5,23.0,40.2 [--out <dir>]
bun scripts/render.ts stills --from 10.0 --to 20.0 --step 0.5 [--out <dir>]
```

| Flag | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `--t <times>` | comma-separated floats | None | Specific timeline timestamps in seconds. |
| `--from <seconds>` | float | `0.0` | Start of range. |
| `--to <seconds>` | float | Scene end | End of range. |
| `--step <seconds>` | float | `1.0` | Sampling interval in seconds. |
| `--out <dir>` | path | `../out/stills` | Destination folder for saved PNGs. |
| `--alpha` | flag | off | Read the engine's pixel buffer instead of a page screenshot, so PNGs keep the alpha of scenes that return `transparent: true` (premultiplied RGBA). Used by `scripts/footage.ts stills`; see [footage-compositing.md](footage-compositing.md). |

---

### 3.2 `sheet` (Multi-Frame Contact Sheet)
Assembles a tiled contact sheet grid across a temporal window, essential for visual overview audits.

```bash
bun scripts/render.ts sheet --from 0 --to 120 --n 24 --cols 6 --out out/overview_24.png
```

| Flag | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `--from <seconds>` | float | `0.0` | Start of time window. |
| `--to <seconds>` | float | Scene end | End of time window. |
| `--n <count>` | integer | `12` | Total number of frames to capture. |
| `--cols <count>` | integer | `4` | Number of columns in the composite grid. |
| `--cuts` | flag | `false` | When passed, samples frames exactly at detected scene cuts. |
| `--out <path>` | file path | `../out/sheet.png` | Destination image file. |

---

### 3.3 `video` (Offline Video Encoding)
Drives deterministic headless frame evaluation and pipes raw pixel buffers to FFmpeg via `Bun.spawn`.

```bash
bun scripts/render.ts video --from 0 --to 125 --fps 60 --crf 16 --gpu --out out/render.mp4
```

| Flag | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `--from <seconds>` | float | `0.0` | Start of video timeline. |
| `--to <seconds>` | float | Duration | End of video timeline. |
| `--fps <n>` | integer | `60` | Frame rate. |
| `--crf <n>` | integer | `16` | Constant Rate Factor (lower = higher quality; $14\text{–}18$ recommended). |
| `--gpu` | flag | `false` | Enables GPU hardware encoding (AMD AMF, NVENC). |
| `--preset <name>` | string | `slow` (`veryfast` with `--draft`) | x264 preset for software encoding. `slow` is for delivery; `veryfast` or `ultrafast` encode several times faster when the encoder is the bottleneck. |
| `--gpu-encoder <enc>`| string | `h264_amf` | Specific GPU encoder (`h264_amf`, `hevc_amf`, `h264_nvenc`). |
| `--alpha` | flag | `false` | Exports transparent video (ProRes 4444 or WebM VP9). |
| `--noaudio` | flag | `false` | Suppresses audio track muxing. |
| `--out <path>` | file path | `../out/motion.mp4` | Destination video file. |

---

### 3.4 `audio` (Master Mixdown & Soundtrack Audio Export)
Renders the complete mastered audio track without rendering or encoding video frames. Resolves project timeline and scene-local events, processes multi-stem NLE soundtracks (`defineMix`), executes 3D object-bound spatial audio from visual telemetry streams (`events.jsonl`), applies split-band ducking and vocal sanctuary dynamic EQ via `mixdown.ts`, and outputs an EBU R128 mastered WAV file (and optional 320 kbps MP3).

```bash
# Render master audio mix from TypeScript mix manifest:
bun scripts/render.ts audio --project spacecraft_docking --mix scenes/spacecraft_docking/audio/mix.ts --from 0 --to 45 --out out/audio.wav --mp3

# Render with explicit telemetry stream and secondary foley guide output:
bun scripts/render.ts audio --mix mix.ts --events out/events.jsonl --from 0 --to 125 --out out/audio.wav --foley-out out/foley_guide.wav
```

| Flag | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `--mix <path>` | file path | Auto-detected | Multi-stem mix manifest (`mix.ts` or `mix.json`). |
| `--from <seconds>` | float | `0.0` | Start of audio timeline. |
| `--to <seconds>` | float | Duration | End of audio timeline. |
| `--out <path>` | file path | project.json `audio`, else `../out/audio.wav` | Master destination (`.mp3` is encoded from the mixdown WAV). |
| `--foley-out <path>`| file path | None | Auxiliary foley guide stem destination. |
| `--events-out <path>`| file path | Auto-detected | Destination for resolved event timestamp table or `events.jsonl`. |
| `--mp3` | flag | `false` | Also encodes a 320 kbps MP3 alongside the master WAV. |

---

### 3.5 `perf` (Turnaround & Memory Profiling)
Measures per-frame render turnaround time, GPU synchronization latency, and memory stability.

```bash
bun scripts/render.ts perf --from 0 --to 10 --samples 1
```

*Outputs average ms per frame, 95th percentile turnaround, and memory deltas.*

---

### 3.6 `motion` (Visual Telemetry & Kinematics)
Runs the full 60fps telemetry suite, evaluating rules F01–F16 and generating `report.md`, `findings.json`, and timeseries plots.

```bash
bun scripts/render.ts motion --from 0 --to 30 --out out/motion_audit/
```

*See [Motion Telemetry Report Specification](../telemetry/report-spec.md) for full parameter and output details.*

---

### 3.7 Diagnostic Visual Instruments (`godview`, `onion`, `stitch`, `compare`)
- `godview`: Orthographic 3D camera flight blueprint.
- `onion`: Multi-exposure chromatic motion trail composite.
- `stitch`: Transition boundary false-color overlay & filmstrip.
- `compare`: 50/50 diagonal split-wipe benchmark anchor.

*See [Visual Diagnostics Overview](../diagnostics/overview.md) for full instrument specifications.*

---

## Render Speed & Running Renders in Parallel

- **Where the time goes.** At 1080p the default software encode (`--preset slow`) is often the bottleneck: on a desktop
  GPU, `fx_promo` renders at ~12 fps with `slow` and ~16 fps with `--preset ultrafast` or `--gpu`. Use `--gpu` (or a faster
  preset) when you don't need x264 `slow` quality, and `--draft` when you only need to watch motion and timing.
- **Overlapped readback.** Video export reads frame *n* back from the GPU while frame *n + 1* renders (two pixel buffers),
  so scene work on the CPU and rendering on the GPU overlap instead of taking turns.
- **Parallel renders.** Each render the CLI starts gets its own Vite server on a random port **and its own dependency
  cache** (`node_modules/.vite-render/<port>`, removed when the render ends), so a second render starting up can't
  invalidate the modules a running render is serving. The CLI waits up to 60 s for a server on a busy machine and, if
  Vite does fail, prints why (its exit code and error output) instead of a generic "port busy". Parallel renders still
  share one GPU, so each runs slower than it would alone.
