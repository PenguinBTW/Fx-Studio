# Work log / queue (agent notes)
DONE (all in out/child_lock_lab/review/, labelled bottom-left):
- child_lock_brief_v2_labelled.mp4: 22-beat animatic built from the full brief (video_map_v2.md)
- child_lock_variations_labelled.mp4: 28 = 8 beats x looks (shadow/darkroom/chalk/neon/cyanotype/riso)
- child_lock_ALL_NEW_MEDIUMS_labelled.mp4: 25 new mediums (silent film, thermal, terminal, tarot, stained glass, x-ray,
  origami, pop-up book, clay, comic, 8-bit, noir, split-flap board, cross-stitch, pencil flipbook, Bauhaus, CCTV, watercolour,
  ukiyo-e, manuscript, flip-dot, 4 thumbnails, sand animation, oscilloscope, weather map, snow globe, nesting dolls,
  chain reaction, safety card, assembly manual)
NEXT ideas: vertical 9:16 Shorts versions (needs portrait-first staging: render with --size 1080x1920), sound pass
(lamp hiss / tick / padlock rattle via scripts/sfx/synth.ts), push the favourite looks to full chapters.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL

## Draft (voiced) status
- child_lock_draft = 3:27 VO draft (ElevenLabs "George", one generation; audio/vo_george.mp3 + vo_alignment.json). Shots: child_lock_draft/vo_shots.ts (params.shot) + shadow_upgrade2 (poison scene, warp/warpOffset/cam params) + card.ts.
- Looks: params.look = riso | cyan | neon on vo_shots/shadow_upgrade2 (cloth shader uLook + flatten()). Variant projects: child_lock_draft_riso / _cyan / _neon.
- Audio: scratch/foley_draft2.py -> out/child_lock_lab/draft2_mix.wav (VO + piano bed + foley). Mux + medical overlay command: see the v2 mux (drawtext scratch/med_card.txt, 62.5-70.5 s, loudnorm -16).

## Round 7 (user): favourite = shadow theatre (v3 A). Text looked bad -> replace black cards with cut-out letters on strings in the theatre
## (vo_shots shot 'words', params.text) + programme-style medical lower third (PIL PNG overlay). Then NEW presentation tests (not reskins):
## full 3D miniature (mannequin acts the poison scene in a real 3D kitchen) and 2.5D paper-parallax (hook), each on part of the same VO.
- Theatre v4 (new text: cut-out 'words' shot + programme lower third scratch/med_lower.png) rendering via scratch/render_theatre_v4.sh
  -> out/child_lock_lab/review/child_lock_DRAFT_v4_shadow_theatre_new_text.mp4
- NEXT presentation tests on the same VO (not reskins):
  T1 full 3D miniature poison scene (42.5-106 s): child_lock_draft/mini3d_poison.ts, mannequin acts in a real 3D night kitchen,
     packets/glass/clock/door+padlock, the body's hand as a huge hand SHADOW cast on the kitchen wall by a spotlight.
  T2 2.5D paper-parallax hook (0-42.5 s): child_lock_draft/paper25d.ts, layered paper cut-outs with depth + soft shadows.
  Output: cut the mix for each segment (draft2_mix.wav) and mux; label top-left "TEST".
- DONE: v4 theatre with cut-out letter cards (review/child_lock_DRAFT_v4_shadow_theatre_new_text.mp4; title line break fixed after render),
  T1 full 3D poison test (review/child_lock_TEST_full3D_poison_scene.mp4, scene child_lock_draft/mini3d_poison.ts, project child_lock_test3d).
- NOW (user): ANOTHER completely new presentation style that really fits Viopls; think hard (subagent brainstorm allowed), then build on a VO segment.
- CHOSEN new style (subagent brainstorm #3): "THE MUSEUM OF YOU, AFTER CLOSING" on VO 106-172 s (passenger/defence/breathing).
  child_lock_draft/museum.ts (one scene, shots by absolute VO time), project child_lock_museum. Exhibits along a night hall:
  THE KEYS (vitrine) / MANUAL HEART (crank) / ADRENALINE (flask drains) / THE LOCK (plaque: not a flaw...) / BREATHING (bellows,
  self-running) + PLEASE TRY lever with spring / STAFF ONLY - MACHINE ROOM door. Mannequin = the visitor (YOU). Brass plaques in Cormorant.
- DONE: T2 museum test -> review/child_lock_TEST_museum_of_you.mp4 (scene child_lock_draft/museum.ts, project child_lock_museum, foley inline script).
