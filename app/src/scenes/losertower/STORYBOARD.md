# losertower — "The Tower" (Loser, 57.33 → 87.69, 30.36 s) — engine stress test

One continuous journey through ONE complete world (a river-valley city to the horizon, never a void), built on the engine
voxel subsystem (`app/src/engine/voxel/`). Purpose: push every voxel system at once — massive world, flights of
tens of thousands of blocks, a skyscraper building itself out of the city and collapsing into rubble, worlds inside
worlds, four different lyric treatments, crowds, wildlife, 2D/3D layering — at the masterpiece bar of the ICE references.

## Measured song map (app/public/data/losertower/audio.json, copied from losermc; 83.0 BPM, bar 2.8915 s)
| time | music | measured |
|---|---|---|
| 57.33 | last half-bar of verse 1 | L5 tail (not shown) |
| 58.77 | **chorus 1 downbeat** (C1) | RMS 0.62 |
| 59.77–62.88 | L6 (5 words: 59.77 60.27 60.42 61.28 61.97) | |
| 61.66 / 64.56 / 67.45 / 70.34 / 73.23 / 76.12 / 79.01 | chorus bars C2…C8 | |
| 65.56–69.93 | L7 (7 words: 65.56 65.78 66.18 67.29 67.75 68.25 68.68) | |
| 71.31–73.15 | L8 (3 words: 71.31 71.79 71.99) | |
| 77.52–81.38 | L9 (6 words: 77.52 77.74 78.38 79.37 79.75 80.48) | |
| 80.06–82.07 | drum fill (kicks every ~0.18 s) | |
| 82.10–83.00 | **near silence** (RMS 0.13) | |
| 83.19–84.38 | fill returns | |
| 85.00–86.00 | second hole (RMS 0.15) | |
| 86.08 | groove back | |
| 87.69 | verse 2 downbeat (end) | |

## World
- **World A — Golden Hour City**: river valley, ~420×420 detailed blocks + coarse far ring (scale-4 voxels) to the
  horizon: snow-capped mountains, terraced farm hills, cherry + oak forest, a lake with a cliff waterfall, river with
  bridges, dense city (townhouses, shops, towers, lantern streets, plazas, park), central empty construction lot.
  Look: late golden hour (sun low, warm god rays, long shadows, bloom, depth DoF), windows already warm.
- **World B — Snow-Globe Night City**: the SAME city as a nest variant (same geometry, own clock + look): snow layer on
  every top face, deep blue night, moon, stars, lit windows, sky lanterns, fireworks, the tower complete and glowing.
  Seen live inside the snow globe on Mira's desk, then entered by diving through the glass (scale nest 1:≈1500).
- **The Tower**: art-deco skyscraper, 44×44 footprint, ~170 tall: setbacks, ribbed piers, deco crown band, spire.
  Built of fracture chunks (rigid parts) so it can topple later; every block arrives by an intentional program.

## Shots (one take, 3 hard cuts on the biggest hits)
| # | song t | setup | subject | camera | blocks / motion | lyric | layers (FG / MG / BG) |
|---|---|---|---|---|---|---|---|
| 0 | 57.33–58.77 | rooftop garden at the city edge, empty lot ahead | Kit (letter in hand) on the parapet | low push past cherry branches | lanterns ignite street by street toward the lot (living light, on hats); roof blocks rattle | — | petals / Kit + roofs rattling / city to the mountains |
| 1 | 58.77 HIT (cut) | the city gives | Kit leaps onto the first stepping stone | wide, then rides WITH the stream | thousands of roof blocks lift off every roof and stream on arcs into the lot; foundation slams; shockwave rings through the terrain | — | flying blocks past the lens / stream / roofs peeling to the horizon |
| 2 | 59.77–62.88 | over the streets | Kit runs on stones forming under each foot | chase, slight barrel | stream branches assemble L6 floating beside Kit | **L6**: chunky voxel letters assembled from the stream, accent word bigger + gold | stones / L6 + stream / tower floors rising |
| 3 | 62.88–64.56 | tower rising | Kit climbs the spiral of stones | crane up, orbiting | L6 flies to the crown band and becomes architecture (morph); floors scan up 4 per beat; white blueprint lines draw the next floors ahead of the blocks | L6 → facade | blueprint lines / floors popping / city + crowd in the plaza |
| 4 | 64.56–65.56 | facade in shadow | — | pull back | windows dark | — | birds circling / facade / sun flare |
| 5 | 65.56–69.93 | the dark face | Kit tiny on the spiral | slow pull back, the whole face in frame | **window typography**: windows light per letter cell on each word onset; spire assembles from a glowing block vortex (67.45–70.3) | **L7** in lit windows | vortex blocks / lit words / crowd + river |
| 6 | 69.93–71.31 | top balcony | Kit lands; Mira at her window | push in through the window | glass ripples | — | dust motes / Mira / city glow |
| 7 | 71.31–73.23 | Mira's room (candles, shelves, desk) | the snow globe | macro slide along the desk | toy-scale letters (1/8 block) pop up on the desk; inside the globe the night city lives (fireworks, crowd) | **L8** toy letters on the desk | candle flicker + motes / L8 / globe (live nest) |
| 8 | 73.23–76.12 | dive into the globe → night sky over the same city (cut-free scale nest) | — | falling, rolling | snow, sky lanterns rising, fireworks on snares | — | snow / lanterns / lit city + complete tower |
| 9 | 76.12–81.38 | snowy plaza from above | crowd holding lanterns | top-down crane | the crowd stands in letter shapes; lanterns ignite per word | **L9** lantern-crowd letters | sparks / crowd letters / snowy roofs |
| 10 | 79.01–82.07 | tower crack | Kit + Mira on the crown | whip up the tower on the fill | windows flicker out floor by floor, cracks glow, blocks rattle | — | falling grit / tower / fireworks |
| 11 | 82.07 SNAP (cut) – 83.19 | the topple, slow motion in the silence | Kit + Mira ride the crown chunk | falls beside the crown | world time 0.25×; chunks tumble, facade panels peel, glass shards hang in the air; world desaturates except the two of them | — | shards past the lens / chunks / crowd scattering |
| 12 | 83.19–84.80 | impacts | — | shaken, through the dust | time back to 1×; chunks hit, shatter into tens of thousands of rubble blocks that pile up; shockwave + dust | — | debris / dust walls / city ripple |
| 13 | 84.80–86.08 | dust settling in dawn rays | — | floats down | night → dawn; snow stops | — | dust in god rays / rubble / dawn sky |
| 14 | 86.08 (cut) – 87.69 | the heart of rubble | Kit + Mira sit on the crown that landed on top | crane up | rubble pile is a HEART seen from above; a white sparkle line draws a heart around them; birds return | — | sparkles / the two / heart of rubble + city |

## Engine systems this shot must exercise
terrain + biomes + water + far LOD · city/building/skyscraper/interior generators · ground cover + trees · flood light with
ignition windows · flights (roof → tower, stream → letters → facade, stepping stones) · scan/pop/vortex choreography ·
fracture into rigid parts + time remap + debris flights into a solved rubble pile (heart target) · nest variant (same
world, other clock + look) inside a snow globe + scale-nest dive · characters on moving parts and on flying stones ·
instanced crowds with pose programs · birds, butterflies, sky lanterns, fireworks, snow, petals, dust, shards ·
4 lyric treatments (floating voxel letters, window typography, toy letters, crowd/lantern letters) · blueprint lines
(3D lines) + sparkle heart (2D) + selective desaturation (mask) · engine post (AgX, bloom, volumetric rays, depth DoF).

## QA gates (engine `voxqa`)
1. characters: no body voxel inside a solid at any frame; feet on stones / crown / rubble when grounded.
2. camera: eye + near-plane corners clear of every solid (static, in-place animated blocks, rigid chunks).
3. lyrics: every built word ≥95 % in frame (16:9) and ≤10 % hidden, letters clear of geometry.
4. no block pops in without a program; no hollow animated faces; budgets reported.
5. stills every 0.5 s side by side with the ICE references; motion median 14.7–20.6.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL

## v2 JOURNEY (user feedback: "plain builds" + "just roaming one scene") — build this next
Rules: fast pace (new setup every 1-2 s), every transition travels THROUGH something so the next scene starts inside the
previous one, fully immersive (no voids: every set is enclosed by terrain/sky/walls), layered mixed media on top of MC
(2D hand-drawn doodles/scribbles, speed lines, halftone shock rings, chalk blueprint, impact frames, kinetic accents)
anchored to world points. Builds use engine gen/buildings + palettes (medieval town done).
| t | setup | transition out (travels through) |
|---|---|---|
| 57.33 | rooftop garden, medieval town, Kit; chalk doodle sketches the tower over the empty lot | push toward the lot, roofs rattle |
| 58.77 | HIT: roofs lift; macro ride on one flying roof tile among thousands | tile joins a stream that curls into a swirling portal ring |
| 59.77 | L6 letters assemble from the stream around Kit (platform) | dive through the ring -> |
| 61.0 | RAVINE under the city: lush cave, waterfall, vines, glow berries, lantern rope bridge; letters glow on mossy stone, Kit runs the bridge | rise up the waterfall shaft -> burst out of a crack in the plaza |
| 63.2 | plaza: tower rising, halftone shock rings on beats, speed lines, blueprint | crane up the facade |
| 65.56 | L7 window typography, orbit | spiral up with the spire vortex |
| 70.3 | balcony -> apartment -> desk L8 -> globe dive (keep) | through the glass |
| 73.25 | B night snow city descent, fireworks | down into a lantern market street |
| 74.7 | lantern market street (stalls, crowd, snow) | through a held lantern's glow -> |
| 76.12 | L9 lantern crowd (tilted) words 0-2 | lanterns lift off carrying the words |
| 78.6 | sky: lanterns rise past sky islands (heart island, waterfall islands) around the crown; words 3-5 written by lanterns | whip to crown |
| 82.07 | collapse slow-mo + desat + comic impact frames / ink outlines / speed lines | dust -> |
| 86.08 | heart rubble finale + 2D doodle hearts/stars sparkle around Kit & Mira | end |
Engine work needed: render/doodle.ts (2D overlay layer: world-anchored hand-drawn strokes, speed lines, halftone
rings, impact frames; drawn on the engine Layer2D or a screen-space mesh), gen/cave.ts (ravine carve + lush cave dressing),
gen/island.ts (floating islands with strata/drips/waterfalls), portal ring swirl, richer deco tower palette.

## v3 PLAN (user: skyscraper basic, camera jumpy, still not ICE, need far more blocks) — awaiting approval
Measured camera (v2): 104/1821 frames rotate > 120 deg/s; position jumps of 270-400 blocks/s at segment switches
(60.6, 81.7-82.0); chase cams inherit path wobble + roll. ICE: one clean eased move per 1-3 s shot, energy from cuts on
beats + subject motion, character-centric composed dioramas, dense props in fg/mg/bg, full vanilla palette.
Phases (each has a review gate):
P1 Blocks/tiles v2: ~750 blocks / ~520 tiles (all 16 colours x wool/concrete/terracotta/glazed/glass/pane/carpet/
   candle/bed/banner; all woods x planks/log/stripped/stairs/slab/fence/gate/door/trapdoor/sign/leaves; stone families
   granite/diorite/andesite/deepslate/tuff/blackstone/basalt/calcite/dripstone/mud/prismarine/quartz/purpur/end,
   copper 4 oxidation stages, ores, nether; props: bookshelf, lectern, crafting table, furnace, anvil, cauldron, barrel,
   beehive, hay, pumpkin/jack o'lantern, melon, flower pots, bell, soul lantern, campfire, scaffolding, iron bars,
   ladder, item frame, painting; crops, bamboo, cactus, sugar cane, coral, kelp, seagrass). New shapes: door, fence gate,
   sign/wall sign, ladder, bed, button, wall torch/lantern, snow layers 1-8, item frame. Texture pass toward
   MC-faithful shading ramps; optional resource-pack PNG importer (user-owned pack). Gate: palette sheet.
P2 Cinematic camera (core/cine.ts): shot primitives (static, push, pull, crane, orbit arc, truck/slide, follow with
   deterministic windowed smoothing, dolly-zoom, POV, macro slider), eased per shot, cuts only on beats, angular speed
   cap 60 deg/s; voxqa "camera-jerk" check. Gate: jerk metric clean.
P3 Facade grammar (gen/facade.ts) + skyscraper v2: bay modules (pilaster, recessed framed windows, spandrel panels,
   balconies, planters, signs, lit interiors w/ curtains), floor types (lobby, office, residential, mechanical, crown),
   3-depth relief, fins, setback terrace gardens, lit crown arches + spire + beacon, banners, mixed deco palette
   (quartz, polished deepslate, copper stages, gold, glass). Gate: stills.
P4 Composed dioramas per shot (sets built for their camera; dressing kits: market, garden, bedroom, workshop, harbor),
   density QA. P5 Characters: expressions (blink/smile/surprise), acting poses, bigger in frame, held items.
P6 Shot list v3 (~23 shots, 1.3 s avg, one clean move each):
 57.33 rooftop close, Kit 3/4 back, push-in, chalk tower sketch | 58.05 Kit face close, eyes widen, lanterns ignite |
 58.77 HIT wide, roofs lift, slow crane, impact frame | 59.77 Kit rising on platform, side truck, L6 w0-1 assemble |
 60.9 follow dive into crack (speed lines) | 61.6 ravine wide, lantern bridge + waterfall, slide, L6 w3 on moss |
 62.3 ravine close, w4 blooms, tilt up the waterfall shaft | 63.2 plaza low angle, burst out, tower rising crane |
 64.6 east face L6 mounts, slow orbit | 65.56 L7 windows symmetric push-in | 67.45 spire vortex spiral crane |
 69.0 Mira at window close, rack focus | 70.3 balcony two-shot, dolly through window | 71.3 desk macro slider L8 ->
 globe | 73.2 inside globe snowy town descent + fireworks | 74.7 lantern market street tracking, into a lantern glow |
 76.1 L9 w0-2 lantern crowd high tilt | 78.4 lanterns lift, write w3-5 in the sky among floating islands |
 81.4 two-shot on crown, hands | 82.07 snap slow-mo side, desat, impact | 83.2 impacts wide, heart forms |
 84.4 dust, dawn breaks, slow crane | 86.08 finale two-shot -> crane up reveals heart, doodle hearts.

## v3.1 ICE SHOT PLAN (vanilla textures from the user's own jar via scripts/mc_textures.py, gitignored)
ICE grammar to obey: every shot is a COMPOSED DIORAMA built for its camera (fg framing props / subject / bg depth),
characters medium or close in most shots, shallow DoF + warm backlight + particles, ONE eased camera move per shot
(push, pull, crane, slide, orbit arc <= 25 deg, follow with smoothing), cuts on beats or travel-through transitions,
lyrics physically in the world, a flat motion-graphics accent layered in most shots.
| # | t | set (diorama) | frame + move | subject / acting | lyric | mixed media | out |
|---|---|---|---|---|---|---|---|
| 1 | 57.33 | Kit's rooftop garden (flower beds, lanterns, chimneys, cherry tree, town below at golden hour) | OTS medium, slow push-in 2 m | Kit unrolls a blueprint scroll | - | chalk sketch of the tower draws over the empty lot | cut on beat |
| 2 | 58.05 | same, reverse | close on Kit's face, slow slide left | blink, eyes widen, smile | - | sparkle doodle in his eyes | match on lantern ignition |
| 3 | 58.77 | town from above (path streets, market, river) | wide high, slow crane down 6 m | every roof lifts at once | - | impact frame (3 f) + halftone ring | follow one tile |
| 4 | 59.77 | sky above roofs, block streams | side truck matched to Kit | Kit surfs a 3x3 platform, arms out | L6 w0-1 assemble around him (oak + gold block letters) | speed lines (light) | push toward crack |
| 5 | 60.9 | plaza crack | follow from behind, smooth fall | Kit dives | L6 w2 holds, peels off to the tower | radial speed lines | through the crack |
| 6 | 61.6 | lush ravine (moss, glow berries, lantern rope bridges, waterfalls, axolotl pool) | wide, slow lateral slide | Kit flies under the bridge | L6 w3 grows from moss + glow lichen on the wall | firefly glints | tilt up the waterfall |
| 7 | 62.4 | waterfall shaft | close then tilt up | Kit rides the waterfall up | L6 w4 blooms in gold | - | burst out of the crack |
| 8 | 63.2 | plaza, low angle | crane up with the build front | crowd looks up, Kit lands on the scaffold | - | halftone beat rings, blueprint lines | crane up the facade |
| 9 | 64.6 | tower east face (skyscraper v2) | slow orbit 20 deg | letters mount as architecture | L6 lands on the facade | - | cut on beat |
| 10 | 65.56 | south curtain face, city beyond | symmetric slow push-in | - | L7 window typography word by word | sparkle doodles on lit words | spiral up |
| 11 | 67.45 | crown + spire vortex | low angle spiral crane | Kit rides the last stream to the top | - | gold rays overlay | cut |
| 12 | 69.0 | apartment window (curtains, plants, warm lamp) | close on Mira, rack focus to Kit outside | Mira notices, hand to the glass | - | heart doodle on the glass | cut |
| 13 | 70.3 | balcony at sunset | medium two-shot, slow dolly in | Kit steps off, they meet, hold hands | - | soft halation | dolly through the window |
| 14 | 71.3 | desk diorama (books, candles, toy letters, snow globe) | macro slider | - | L8 toy block letters drop in | hand-drawn circle around the globe | push into the globe |
| 15 | 73.2 | inside globe: snowy night town | smooth descending crane | town alive: chimneys smoke, fireworks | - | snow + firework doodle bursts | down into the market |
| 16 | 74.7 | lantern market street (stalls, banners, crowd, snow) | tracking at walking speed | townsfolk light lanterns, Kit + Mira walk through | - | warm glow flares | into a lantern's glow |
| 17 | 76.1 | plaza from above | high tilt, slow rise | crowd runs into formation | L9 w0-2 written by lanterns | - | lanterns lift |
| 18 | 78.4 | sky islands around the crown (waterfalls, cherry trees, heart island) | rising crane with the lanterns | lanterns drift up | L9 w3-5 written in the sky by lanterns | twinkle doodles | cut to the crown |
| 19 | 81.4 | crown deck | medium two-shot | they sit, legs dangling, look at each other | - | - | snap |
| 20 | 82.07 | crown tipping | side, slow drift (slow-mo) | holding on | - | impact frame, desat, ink outlines | dust |
| 21 | 83.2 | plaza wide | static wide + small push | heart-shaped rubble forms | - | halftone rings on impacts | through dust |
| 22 | 84.4 | dust + dawn | slow crane through dust | sun breaks | - | light rays | cut on groove |
| 23 | 86.08 | crown on the heart pile | two-shot then slow crane up | they laugh, lean in | - | doodle hearts + sparkles | end |
Build order: P1 block library v2 on vanilla names (~750 blocks incl. doors, gates, signs, ladders, beds, carpets,
banners, pots, item frames) -> P2 cinematic camera + jerk QA -> P3 facade grammar + skyscraper v2 -> P4 dioramas per
shot (rooftop, ravine polish, apartment, desk, market street, sky islands) -> P5 character acting + faces -> P6
assemble 23 shots, QA, render, compare against the ICE sheets shot by shot.
