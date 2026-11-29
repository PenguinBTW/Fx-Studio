# SEEK — a Lull short (40.5 s, 1080×1920)

<!-- Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL -->

The Spare Room. Its keeper, the Seeker, counts to ten on the wall in tally marks — and it always finds you.
You are hiding in the wardrobe. Beat sheet and retention notes: `plan.md`.

| file | what |
|---|---|
| `film.ts` | cue times + the shot list (one continuous POV; `track`/`rel`/`ex` per shot) |
| `act.ts` | the Seeker's performance as a pure function of t (poses, walk, ceiling, lunge) |
| `room.ts` | the scene: lighting, tally walls, wardrobe/tunnel, carried torch, camera, grade |
| `lib/` | seeker rig + skin, procedural eye, tally-mark shader, wear materials |
| `assets/*/build.py` | headless Blender builders for `room` and `seeker` GLBs |

## Build

```bash
# assets (headless Blender 4.2)
blender -b -P src/scenes/seek/assets/room/build.py
blender -b -P src/scenes/seek/assets/seeker/build.py
bun run assets:check seek
# audio (procedural, deterministic; committed at app/public/audio/seek_mix.wav)
bun scripts/seek/sound.ts            # -> public/audio/seek_mix.wav
# stills / video
bun scripts/render.ts stills --project seek --t 0.8,16.6,36.4 --out out/seek
```
