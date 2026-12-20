# mcgoldenhour — STORYBOARD V3 (build spec)

Song: JVKE "golden hour" · window **16.60 -> 78.20 s (61.6 s)** · 16:9 long form + **9:16 short 36.00 -> 78.20 (42.2 s)** from the same scene.
Supersedes V1 (`STORYBOARD.md`) and V2 (`STORYBOARD_V2.md`). Takes V2's spine and doorway variety, fixes its music map, keeps one evening's
story logic. Grand scenes are allowed and wanted; places change fast (ICE never parks on a world), and flow + sync come first.

## 0. Rules for this build
1. Every word appears on its measured onset (table §1). Nothing pops: it rises, assembles, ignites, is written, or flies in.
2. Every place ends in a doorway with a visible cause, and the next place is genuinely new (or the same place visibly transformed).
3. The camera never stops: each shot hands its motion to the next (direction, speed, or a matched shape).
4. Each lyric line has its own material and belongs to its place (no generic floating captions).
5. Grand sets, dense layers (FG / MG / BG), but read in 1.5-4 s: one clear focal subject per beat.
6. 16:9 and 9:16 framed together: subjects + words in the centre third, vertical moves preferred.
7. No brightness / cut-rate targets. Judge the frames and the motion.

## 1. Music + measured words (`app/public/data/mcgoldenhour/words.json`)
125.53 BPM, bar 1.912 s, downbeats b8 16.74 · b9 18.65 · b10 20.56 · b11 22.47 · b12 24.39 · b13 26.30 · b14 28.21 · b15 30.12 · b16 32.03 ·
b17 33.95 · b18 35.86 · b19 37.77 · b20 39.68 · b21 41.59 · b22 43.51 · b23 45.42 · b24 47.33 · b25 49.24 · b26 51.15 · b27 53.06 · b28 54.98 ·
b29 56.89 · b30 58.80 · b31 60.71 · b32 62.63 · b33 64.54 · b34 66.45 · b35 68.36 · b36 70.27 · b37 72.19 · b38 74.10 · b39 76.01 · b40 77.92.

Measured events (full mix + instrumental stem): **20.6-22.4 the backing thins (a gap)** under "listening to Blonde / fallin'"; **22.47 band
re-enters**; **32.04 lift** (drums + cymbals in); 33.9-45.4 sustained build; **45.42 big step**; **47.35 backing fades, 47.95-48.30 total
silence, 48.40 SLAM with "Shine"** (the climax); 48.4-77 the loudest stretch (the "slow down time" freeze is big, not hushed); vocal ends 77.0,
verse 2 pickup at 78.36 (fade out 77.4-78.2).

| line | onsets (s) |
|---|---|
| It was just two lovers | It 17.12 · was 17.68 · just 18.02 · two 18.19 · lovers 18.36 (to 19.12) |
| Sittin' in the car, listening to Blonde | Sittin' 19.60 · in 19.92 · the 20.23 · car 20.44 · listening 20.72 · to 21.00 · Blonde 21.16 |
| Fallin' for each other | Fallin' 21.54 · for 21.80 · each 22.00 · other 22.33 (to 23.2) |
| Pink and orange skies, feelin' super childish | Pink 23.55 · and 23.70 · orange 23.96 · skies 24.09 · feelin' 24.51 · super 24.69 · childish 25.02 |
| No Donald Glover | No 25.48 · Donald 25.64 · Glover 25.95 (to 26.9) |
| Missed call from my mother | Missed 27.38 · call 27.47 · from 27.56 · my 27.70 · mother 27.87 |
| Like, "Where you at tonight?" Got no alibi | Like 28.97 · Where 29.15 · you 29.32 · at 29.46 · tonight 29.65 · Got 30.10 · no 30.26 · alibi 30.41 |
| I was all alone with the love of my life | I 31.10 · was 31.20 · all 31.45 · alone 31.81 · with 32.34 · the 32.70 · love 33.45 · of 34.00 · my 34.60 · life 35.10 |
| She's got glitter for skin | She's 36.00 · got 36.56 · glitter 36.90 · for 37.39 · skin 37.75 |
| My radiant beam in the night | My 38.48 · radiant 38.79 · beam 39.60 · in 39.98 · the 40.30 · night 40.70 (to 41.7) |
| I don't need no light to see you | I 42.79 · don't 43.40 · need 43.80 · no 44.07 · light 44.39 · to 45.30 · see 46.33 · you 47.35 (to 47.9) |
| Shine | Shine 48.36 (held to 52.1) |
| It's your golden hour (oh) | It's 52.23 · your 53.19 · golden 54.10 · hour 55.75 (held to 58.9) · oh 59.10 |
| You slow down time | You 60.85 · slow 61.78 · down 62.70 · time 63.62 (held to 67.3) |
| In your golden hour (oh) | In 67.46 · your 68.50 · golden 69.35 · hour 70.75 (held to 74.2) · oh 74.46 (to 77.0) |

## 2. Story, characters, motifs
**"She is the golden hour."** One summer evening. Two lovers in a convertible on a sunset coast; the song carries them out of the car and
through the evening: a careless fall through candy skies, a toy world, sneaking out into a neon night, and then a moonlit place where she
turns the night back into golden hour with one step. She glows, the world's lights die and only she is left shining, and on "Shine" the sun
erupts into a city of gold. Then she stops time. The last pull-back shows the whole thing was the sunset in the car's rear-view mirror, the
two of them still parked on the cliff.

- **Kai**: dark messy hair, teal-slate jacket over cream tee, dark jeans, white sneakers. Steady, amazed, follows her.
- **Juno**: long honey-gold hair, peach-ivory knit dress, gold hair clip, freckles. Leads every jump. From act 5 on she carries a warm gold
  glow (emissive skin pass + point light) that grows to a full aura by act 7.
- Motifs: **her golden touch** (grey/cool worlds turn gold where she steps: acts 5, 8); **the convertible + coast** (opens, returns at night
  in acts 6-7, closes the film); **clock hands** (toy clock in act 3, the clock ring in act 8 that she stops in act 9).
- Palette arc: sunset amber -> candy pink/orange -> toy primaries in warm light -> cobalt/magenta neon night -> silver moon monochrome ->
  rose-gold -> indigo starfield -> black + one gold glow -> blazing gold -> frozen gold -> sunset amber.

## 3. Places and doorways
```
A COAST AT SUNSET (sea, cliff town, viaduct road, lighthouse)
 └ the viaduct ends mid-air: the car flies off in the music gap, the world flips, the sea below becomes sky
B PINK AND ORANGE SKY (cloud canyon, floating islands, waterfalls into the void, balloons)
 └ they fall through the cloud floor onto a toy world far below -> splash into a giant ball pit
C TOY WORLD (block towers, train viaduct, teddy mountain, ABC blocks, jack-in-the-box)
 └ they ride the toy train into the toy-mountain tunnel; it comes out FULL SIZE on an elevated rail (scale change)
D NEON CITY AT NIGHT (towers with window-pixel words, LED tickers, chat-bubble steps, searchlight)
 └ caught by a searchlight, they jump up through its projected words into the cloud base
E MOONLIT SANCTUARY ABOVE THE CLOUDS (grey) -> her footstep floods it gold (same place transformed)
 └ her glitter lifts the sanctuary into a vortex that collapses into one point of light = the lighthouse lamp (match)
A' THE COAST AT NIGHT (lighthouse gallery, beam over the sea, sleeping town)
 └ the lamp dies and the town blacks out street by street; only she glows; they rise into the dark clouds
F THE GOLDEN CITY (they burst through the cloud top as the sun erupts: palaces, gold waterfalls, piano-key bridge, clock ring)
 └ she stops the clock: everything freezes (same place transformed)
 └ the camera enters one frozen gold droplet and comes out of the car's rear-view mirror
A'' THE COAST AT SUNSET (parked at the overlook, feet on the dash) -> crane up, the car drives into the sunset, fade
```
Doorway types used once each: road-end flip, fall-through, scale change (tunnel), upward breakthrough, touch transformation, light match,
blackout, eruption, freeze, reflection.

## 4. Shots
Format: **time · lyric** / set FG·MG·BG / action / camera (16:9) / 9:16 / lyric object / life + fx / out.

### A — COAST AT SUNSET (16.60-21.54)
**S1 16.60-18.19 · "It was just"**
- Set: FG sea spray, gulls crossing lens. MG sea cliffs with a terraced pastel town (terracotta roofs, lit windows, bougainvillea), the
  stone viaduct road clinging to the cliff. BG sun on the horizon, layered amber clouds, lighthouse on the headland.
- Camera: frame 0 already flying fast and low over the sea toward the cliffs, then climbing the cliff face.
- 9:16: same path, the letters sit on the centre line of travel.
- Lyric: "It" / "was" / "just" are small ivory serif words that rise out of the sea on their onsets as the camera skims past, water
  pouring off them.
- Fx: sun glitter on the sea, spray, gulls. Out: the climb crests the cliff edge.

**S2 18.19-19.60 · "two lovers"**
- Set: crest of the cliff. FG cliff-top flowers and a stone wall. MG the viaduct with the mint-and-cream convertible driving right to left.
  BG town terraces, the bay, the sun.
- Action: Kai drives; Juno sits up on the back of her seat, arms up, hair blowing.
- Camera: crests the cliff and swings to track the car from the side.
- 9:16: the car is centre-low and the letters are centre-high.
- Lyric: "two lovers" as huge cream block letters with terracotta trim standing on the hillside above the town, like a landmark sign.
  "two" rises from behind the hill on 18.19 and "lovers" on 18.36. The car passes in front.
- Fx: petals blow off the bougainvillea behind the car. Out: the camera whips ahead of the car.

**S3 19.60-20.56 · "Sittin' in the car"**
- Set: on the viaduct road. FG the bonnet. MG the two of them through the windshield. BG the road receding behind, the sea, the town.
- Action: both seated; Juno leans on Kai's shoulder.
- Camera: car-mounted, ahead of the car looking back, with a slight sway.
- 9:16: the windshield two-shot is centred and the road runs vertically behind.
- Lyric: road-marking letters, white paint on the asphalt. Each word slides out from under the car on its onset (19.60, 19.92, 20.23, 20.44)
  and recedes behind it.
- Out: Juno reaches for the radio.

**S4 20.56-21.54 · "listening to Blonde" (the backing thins)**
- Set: dashboard with a glowing retro radio; past it, the road ahead stops mid-air at an unfinished viaduct end over the sea.
- Action: Juno turns the dial on "listening". The car hits the end of the road at 21.3 and sails off into the air.
- Camera: push past her hand into the radio, then pull out wide and high as the car leaves the road.
- 9:16: the radio is centred, then the airborne car is centred.
- Lyric: "listening to" in small orange neon tubes on the radio display; "Blonde" in a bright orange neon word flickers on at 21.16.
- Out (doorway 1): the car is airborne and the camera rolls 180°. The sea below turns out to be sky: an endless pink-orange cloudscape.

### B — PINK AND ORANGE SKY (21.54-24.51)
**S5 21.54-22.47 · "Fallin' for each other"**
- Set: open pink-orange sky; the convertible tumbles away below; cloud tops above.
- Action: they float out of the car, catch hands, and fall spinning slowly while laughing.
- Camera: falls with them, slightly below, looking up past them to the tumbling car and the sun.
- 9:16: a pure vertical fall.
- Lyric: "Fallin'" is pink glossy 3D script falling beside them. "for each other" is a white ribbon of script that curls around the pair.
- Out: on the 22.47 re-entry they punch through a cloud layer (cloud blocks burst outward).

**S6 22.47-24.51 · "Pink and orange skies"**
- Set: a vast canyon of pink, peach and white cumulus towers; floating islands with trees and waterfalls spilling into the void; hot-air
  balloons; birds. Far below, through the haze, a giant toy world.
- Action: they dive head-first, steering together.
- Camera: dives behind them with a barrel roll.
- 9:16: the dive axis is vertical and the cloud words stack on the centre line.
- Lyric: each word is a cloud formation they fly through. "PINK" in pink wool clouds (23.55), "and" in small white (23.70), "ORANGE" in
  orange clouds (23.96), "SKIES" in gold-white (24.09). Each puffs into shape on its onset.
- Out (doorway 2): the toy world rushes up and they splash into a giant ball pit on 24.51.

### C — TOY WORLD (24.51-27.38)
**S7 24.51-25.48 · "feelin' super childish"**
- Set: FG the ball-pit wall, with coloured balls bursting up. MG a playroom-scale metropolis: towers of building blocks, crayon spires,
  Rubik's cube buildings, a looping toy-train viaduct, paper planes. BG a giant teddy bear sitting like a mountain, and a toy clock tower.
- Action: they burst up out of the balls laughing, then climb onto the rim.
- Camera: low and close to the splash, then tracking along the rim.
- 9:16: the pair is centre and the word stack is above them.
- Lyric: ABC toy blocks tumble into place one letter at a time, each a different colour with an embossed letter: "super" on 24.69 and
  "childish" on 25.02. "feelin'" is written in crayon on the pit wall.
- Fx: a ball-burst wave (flights) and paper planes.

**S8 25.48-27.38 · "No Donald Glover"**
- Set: the toy-train viaduct in front of the teddy mountain, with a tunnel mouth in the mountain.
- Action: a jack-in-the-box springs open on "No" and a huge white cartoon glove wags its finger. The train rolls past; Kai and Juno jump onto
  the last carriage.
- Camera: tracks with the train toward the tunnel.
- 9:16: the carriages pass through the centre band.
- Lyric: one word painted on each carriage side ("NO" 25.48, "DONALD" 25.64, "GLOVER" 25.95), each sliding into frame on its onset.
- Out (doorway 3): the train enters the tunnel. The screen is dark except the headlight, then the train bursts out full size onto an
  elevated rail above a neon city at night (27.3).

### D — NEON CITY AT NIGHT (27.38-31.10)
**S9 27.38-28.97 · "Missed call from my mother"**
- Set: FG the train roof, overhead wires and signal lamps. MG an elevated rail through canyons of towers. BG a colossal tower ahead.
- Action: both ride on the train roof, crouched, hair whipping.
- Camera: tracks alongside the roof, then tilts up to the tower.
- 9:16: the tower face fills the upper centre.
- Lyric: "MISSED CALL" spelled in lit windows on the tower face, with a phone icon, pulsing red and white (lit on 27.38 and 27.47). "from
  my mother" scrolls on a cyan LED ticker wrapped around the next tower (27.56-27.87).
- Fx: neon reflections, sparks from the rail.

**S10 28.97-30.10 · "Like, where you at tonight?"**
- Set: glowing white and blue rounded chat bubbles floating between towers, rising like steps.
- Action: they leap from the train roof onto the bubbles and hop up them. Each bubble squashes and rebounds.
- Camera: a rising arc alongside them.
- 9:16: the bubbles climb the centre axis.
- Lyric: each word sits on its own bubble ("Like", "where", "you", "at", "tonight?"), and each bubble inflates on its onset.
- Fx: typing-dot sparks and a ring on each landing.

**S11 30.10-31.10 · "Got no alibi"**
- Set: the top bubble; above it, the low cloud base glows with city light.
- Action: a searchlight swings up and catches them (busted). Juno grins, grabs Kai and they jump straight up.
- Camera: looks up past them into the cloud base.
- 9:16: vertical.
- Lyric: the searchlight projects "got no alibi" onto the cloud base like a signal (30.10, 30.26, 30.41).
- Out (doorway 4): they jump up through the projected words into the cloud and emerge above a silver cloud sea.

### E — MOONLIT SANCTUARY (31.10-36.00)
**S12 31.10-32.34 · "I was all alone"**
- Set: a marble sanctuary floating on the moonlit cloud sea. A colonnade ring, a shallow mirror pool, a bare cherry tree, statues, unlit
  lanterns and a rose arch. Everything is desaturated to near grey.
- Action: they land at the pool's edge, the only two people in a vast empty place (alone together).
- Camera: a crane descending from overhead.
- 9:16: the pool and the pair are centred.
- Lyric: "I was all alone" in pale marble letters set under the shallow water, read from above (each tile row brightens on its onset).
- Fx: moon mist and slow ripples.

**S13 32.34-36.00 · "with the love of my life"**
- Action: on "with" (the 32.04 lift has just landed), Juno steps into the water and a gold colour shockwave expands from her foot. The
  water turns rose-gold, the cherry tree bursts into blossom, the lanterns ignite in a ring and the sky warms from moonlight to golden
  hour. Kai lifts and spins her.
- Camera: a 180° orbit from low to high.
- 9:16: the pair is low-centre and the script is high-centre inside the rose arch.
- Lyric: "with the" in ivory serif low over the water. "love" (33.45), "of my" (34.00, 34.60) and "life" (35.10) form from swirling fireflies
  into rose-gold glossy 3D script inside the rose arch.
- Fx: the saturation sweep by distance, petals and fireflies.
- Out: the camera tightens on Juno as glitter starts on her skin (35.6).

### A' — GLITTER -> COAST AT NIGHT (36.00-42.79) [SHORT STARTS 36.00]
**S14 36.00-38.48 · "She's got glitter for skin"**
- Set: the sanctuary dissolving.
- Action: Juno rises off the water, spinning slowly, and gold glitter streams off her skin. The colonnade breaks into gold and amethyst
  blocks spiralling round her (flight vortex), and the sky goes to a starfield.
- Camera: close-medium, spiralling upward around her.
- 9:16: short frame 0 is bright Juno, centred, with the word burst.
- Lyric: "She's got" in small ivory; "glitter" snaps together from glitter into faceted gold voxel letters with a dark outline (36.90); "for
  skin" is gold script coiling around her.
- Out (doorway 5): the vortex collapses into one point of light, which becomes the lighthouse lamp as the camera pulls back.

**S15 38.48-42.79 · "My radiant beam in the night"**
- Set: the coast at night. The pair stands on the lighthouse gallery; the town below has warm windows; stars, the moon and a dark sea.
- Action: the beam sweeps across the sea; Juno, glowing, points along it.
- Camera: orbits the lantern, then rides out along the beam.
- 9:16: the lighthouse is vertical and centred.
- Lyric: "radiant" and "beam" are giant glass-white block letters standing out at sea that ignite only as the beam sweeps over them (38.79,
  39.60). "my" is small at the lantern (38.48). "in the night" is drawn in star-constellation lines (doodle) above (39.98-40.70).
- Fx: moths at the lamp, sea sparkle in the beam.

### A' — BLACKOUT AND RISE (42.79-48.36)
**S16 42.79-45.30 · "I don't need no light"**
- Action: on "I" the lamp dies. The town goes dark street by street (43.40 -> 44.39) and cloud swallows the moon. Only Juno glows, lighting
  Kai's face.
- Camera: a tight, slow circle around their faces.
- 9:16: the faces are centred.
- Lyric: dark stone letters around them, readable only by the warm rim of her glow.
- Out: at the 45.42 step they lift off the gallery.

**S17 45.30-47.35 · "to see you"**
- Set: rising into dark clouds.
- Action: they rise straight up, faster on each word.
- Camera: below them, looking up.
- 9:16: vertical.
- Lyric: three dark stone ring-gates with the word on each ring catching her gold light ("to" 45.30, "see" 46.33, "you" 47.35); they fly
  through each.

**S18 47.35-48.36 · backing fade + silence 47.95-48.30**
- Action: they slow inside a dark cloud dome. A sliver of sun edge glints above, and Juno reaches up.
- Camera: rushes in on her hand. The frame is almost black during the silence, holding only her glow.

### F — SHINE / THE GOLDEN CITY (48.36-60.85)
**S19 48.36-52.23 · "SHINE" (slam 48.40)**
- Action: they burst through the cloud top as the sun erupts. A radial shockwave blasts the dark cloud blocks outward (flights) and reveals a
  colossal floating city in eternal golden hour: tiers of ivory and gold palaces, domes and towers, gold waterfalls pouring into the cloud
  sea, rotating sun rings.
- Camera: a punch-out from their silhouettes to the city scale.
- 9:16: the sun and "SHINE" are upper-centre; the pair is lower-centre.
- Lyric: "SHINE" in giant gold block letters, about 5× hero height, blasts out of the sun's core with god rays between the letters.

**S20 52.23-55.75 · "It's your golden"**
- Action: they glide and dance along a sky bridge of piano keys; the keys light under their steps.
- Camera: a sweeping orbit through palace arches.
- 9:16: the pair is low-centre and "golden" is high-centre.
- Lyric: "It's your" in ivory serif drifting in the sunbeams (52.23, 53.19); "golden" in enormous liquid-gold 3D script across the plaza behind
  them (54.10).

**S21 55.75-59.10 · "hour" (held)**
- Camera: a grand crane up and back. The whole city is framed inside a colossal clock ring floating behind it, with gold numerals and hands
  sweeping.
- Lyric: "hour" in gold script crowning the ring.

**S22 59.10-60.85 · "(oh)"**
- Action: birds lift off the towers in a wave, waterfalls pour, petals stream.
- Camera: dives back toward the pair on the bridge.

### F' — FREEZE (60.85-67.46)
**S23 60.85-63.62 · "You slow down time"**
- Action: on "You", Juno raises her hand and the clock hands stop with a tick. World time ramps to 0.02× (`timeRemap`): birds, petals,
  waterfall drops and gold spray freeze in the air. Only Kai and Juno move, turning to each other.
- Camera: an orbit between frozen droplets, with shallow focus.
- Lyric: "You", "slow" and "down" hang among the droplets in warm white serif, each revealed as the camera passes it.

**S24 63.62-67.46 · "time" (held)**
- Lyric: "time" in gold script inside one big frozen gold droplet in front of them.
- Camera: pushes into the droplet.
- Out (doorway 6): the droplet's curved surface becomes the curved glass of the car's rear-view mirror.

### A'' — IN YOUR GOLDEN HOUR (67.46-78.20)
**S25 67.46-70.75 · "In your golden"**
- Set: the car parked at the cliff overlook at sunset (place A). The rear-view mirror reflects the golden sky.
- Action: Juno's feet are up on the dash, her head on Kai's shoulder.
- Camera: pulls out of the mirror into the car.
- Lyric: "In your" in small ivory script in the windshield glare; "golden" as gold script on the glass.

**S26 70.75-74.46 · "hour" (held)**
- Camera: cranes up out of the car and back over the town and the bay.
- Lyric: the sun's glitter path on the sea gathers into the word "hour" (glints converge into the letters).

**S27 74.46-78.20 · "(oh)"**
- Action: the car pulls away along the viaduct toward the sun.
- Camera: keeps rising until the sun touches the horizon. Fade out 77.4-78.2.

## 5. Build plan
- `timeline.ts` (pure): words, shot table, cameras (`cine`), character tracks, act windows, cuts list for voxqa.
- `sets/` (pure grids, one coordinate frame each): `coast.ts` (A, A', A''), `sky.ts` (B + the cloud seas/domes of D-F), `toy.ts` (C),
  `city.ts` (D, using `gen/city` + `skyscraper2` with window words), `sanctuary.ts` (E), `citadel.ts` (F). Props: car, train, bubbles,
  jack-in-the-box, ring gates, clock ring.
- `lib/`: Kai + Juno skins, a lyric helper on top of `icefairy/lib/vfont` + `text3d`, the glow and saturation sweeps.
- Render modules per act group, mounted on `VoxelStage`. Only active sets are visible each frame.
- Review per batch (A-C, D-A', blackout-A''): stills in 16:9 and 9:16 at every shot key, then a motion draft, then fixes.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
