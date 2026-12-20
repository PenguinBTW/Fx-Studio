# Music experiments (style lab)

Tracks were pulled with `python -m yt_dlp -x --audio-format mp3` into `audio/music/` (gitignored, never committed). They are for temp-scoring only. Check each track's licence before using it in a published video.

| Tag | YouTube id | Track | Analysis (`scripts/analyze_song.py`) | Used how |
|---|---|---|---|---|
| A | `wxja_f0Ltzo` | cleanmindsounds: *Cinematic Ambient Piano (Suspense Documentary Mystery)* | 90.0 BPM, body from 18.75 s | Starts at 5.42 s (the second quiet downbeat), so the body swells in around P3 |
| B | `ZGICetZjQrw` | SÖNT Studio: *Dark Electronic Score for Tension & Drama (Lurking Beneath)* | 124.4 BPM, quiet to 20.35 s, body, build at 68.6 s | Starts at the 10.709 s downbeat. **Beat-synced cut** (`child_lock_lab_beat`) and an unsynced reference mux |
| C | `xIPbV4M3sfM` | Arjuna Audio: *Mischievous Mystery* | 125.0 BPM, steady body | Starts at 0.214 s (first downbeat). Tests a playful, comedic read of "child lock" |

## Beat-synced cut (`app/src/scenes/child_lock_lab_beat/`)
- Same scene modules, re-timed by a second manifest: each prototype is 5–6 bars of track B (1 bar = 1.929 s).
- Every hard cut lands on a downbeat (bars 10, 16, 21). The draft-over finishes exactly on bar 5, where the track's body section enters. The whip and light wipe sit on bars 26 and 31.
- The accordion clock (`tau`) re-fits each scene's choreography to its bar-length window (±15%).
- `app/public/data/child_lock_lab_beat/audio.json` is the track's analysis shifted by the 10.709 s offset, so `f.a` matches the picture. With `params.beat`, scenes pulse bloom and exposure, and punch zoom by 0.6% on kicks, with halation lifting on snares (`beatPost` in `lib/kit.ts`). The narration cut ignores this.

## Outputs (`out/child_lock_lab/`)
- `child_lock_lab_reel_1080p.mp4`: master, silent (for VO)
- `reel_music_A_piano_suspense.mp4`
- `reel_music_B_dark_electronic_unsynced.mp4`: compare with the synced cut below
- `reel_music_C_pizzicato_playful.mp4`
- `child_lock_lab_beat_1080p.mp4`: beat-synced cut with track B
- `review/`: smaller CRF 23 copies of all of the above

All mixes are loudness-normalised to about -16 LUFS integrated, -1.5 dBTP, which leaves headroom for a VO bed.

---

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
