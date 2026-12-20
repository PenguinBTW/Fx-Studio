# mcgoldenhour — STORYBOARD V2 (Masterpiece Overhaul)
**Song:** JVKE — *"golden hour"* (`scratch/icenew/song/golden_hour.wav`)
**Master Window (16:9):** `16.60 → 67.50 s` (**50.9 s**) — *extended past V1's 57.60 cut so `"hour"` finishes sustaining (58.80) AND the iconic `"Oh... you slow down time"` coda (58.82–67.24) lands in full.*
**Flagship Short (9:16):** `36.00 → 67.50 s` (**31.5 s**, `--vertical` from the same scene) + optional full `16.60 → 67.50` vertical cut.
**Status:** STORYBOARD V2 FOR BUILD AGENT. Supersedes `STORYBOARD.md` (V1). Do **not** build until the user approves V2 and confirms the 5 flagged lyric strings below.

---

## 0. Handoff Brief for the Building Agent (Why V1 Was Gutted — Non-Negotiable Rules)

V1 (`STORYBOARD.md`) was reviewed and gutted because it played too safe (4.8/10 against the "blow me away" bar). Before writing a single line of scene code, internalize these **7 hard rules** so V2 is executed at full ambition without regressing to V1 habits:

1. **No barren space.** V1 parked 22 of 41 seconds on empty ocean, empty sky, or one lone cherry tree on a flat grass patch (the exact reason `icegold` v2 looked thin). Every single shot in V2 must pass the **Wall Test** against `refrences/mc animation/` (`sheet.jpg`, `sheet2.jpg`, `sheet3.jpg`): dense foreground framing, monumental architectural midground, layered atmospheric depth, and 5–8 textured vanilla block palettes (`core/vanilla.ts` + `gen/palette.ts`).
2. **No macro consumer props.** Do NOT scale a pocket watch, flip phone, car dashboard, or claw machine up 40× — smooth small gadgets look chunky and awkward in 16×16 voxels. Lean into **architectural scale** (terraced viaducts, cloud cathedrals, neon Tokyo skyscrapers, marble mirror conservatories, rotating brass astrolabes, gilded Venetian sky-citadels).
3. **No repetitive "zoom into a flat rectangle" transitions.** V1 used "zoom into dial/polaroid/screen until it fills the frame" 5 times. Every act handoff in V2 is a **bespoke 3D physical spatial transformation** (shattering viaduct, live-portal polaroid vortex, 90° Escher cube gravity flip, stained-glass rose-window threshold, footstep color shockwave, glitter-block dissolve, city-wide blackout + vertical cloud breakthrough, `0.02×` bullet-time freeze, rearview-mirror reflection pull-back).
4. **Visualize the actual music.** *"golden hour"* has three radically different sonic worlds — match them physically:
   - `16.60 – 31.00`: frantic, glittering Chopin-style 16th-note piano arpeggios → **living ivory-and-gold piano keys & cascading dominoes** rippling on the musical pulse.
   - `31.00 – 58.80`: soaring orchestral strings + choir → **monochrome-to-gold shockwave, city-wide blackout, vertical cloud ascension, solar supernova citadel**.
   - `58.80 – 67.50`: sudden drop into hushed, weightless half-time → **true 3D bullet-time freeze (`timeRemap`) + quiet full-circle sunset reveal**.
5. **Use the full firepower of `app/src/engine/voxel/` + `icefairy/lib/`.** Do NOT downgrade set pieces to "save time" (`mc-voxel-animation` rule #4). Use `Flights`, `timeRemap`, `GlobeNest`, `uWorldSat`, timed flood lights / `emisWindow`, `stage.doodles`, `vfont.ts`, and `text3d.ts` as specified below.
6. **Control luma & bloom.** Target ICE's rich contrast (~80–100 mean luma; never blow out sunrise/sunset shots into white haze like `icegold` v2, and never let dark shots drop below readable subject luma ≥ 0.30).
7. **Strict lyric verification policy.** Never invent or type unverified lyrics from memory into code. All timestamps below come from `scratch/icenew/song/words.json`. Lines where Whisper garbled the vocal stem are marked **`[CONFIRM]`** — get the user's exact text for those 5 lines before building their word meshes.

---

## 1. Song Map & Measured Onsets (`scratch/icenew/song/words.json`)

- **Tempo:** `125.53 BPM`, **1 bar = `1.912 s`**
- **Downbeats:** `b8` 16.74 · `b9` 18.65 · `b10` 20.56 · `b11` 22.47 · `b12` 24.39 · `b13` 26.30 · `b14` 28.21 · `b15` 30.12 · `b16` 32.03 · `b17` 33.95 · `b18` 35.86 · `b19` 37.77 · `b20` 39.68 · `b21` 41.59 · `b22` 43.51 · `b23` 45.42 · `b24` 47.33 · `b25` 49.24 · `b26` 51.15 · `b27` 53.06 · `b28` 54.98 · `b29` 56.89 · `b30` 58.80 · `b31` 60.71 · `b32` 62.63 · `b33` 64.54 · `b34` 66.45.
- **Big Musical Hits:**
  - `21.21` (`"Blonde"` — radio shatter / drop into freefall)
  - `32.34` (`"with"` — strings bloom / monochrome-to-gold color shockwave)
  - `42.79` (blackout tension begins)
  - **`50.50` (`"SHINE"` — the nuclear orchestral/solar detonation!)**
  - `58.82` (`"Oh"` — orchestra drops out into hushed bullet-time freeze)

### Five `[CONFIRM]` Lyric Windows (User Confirmation Required Before Coding Text)
1. **`23.69 – 24.36`** (Act 2, Shot 5 — Whisper heard *"thinking low in the skies"*)
2. **`25.64 – 26.38`** (Act 3, Shot 7 — Whisper heard *"no doubt no clever"*)
3. **`30.10 – 30.96`** (Act 4, Shot 9 — Whisper heard *"can't no alibi"*)
4. **`38.67 – 41.62`** (Act 6, Shot 13 — Whisper garbled Chorus 1; Chorus 2 in `words.json` @ 114.77–117.94 cleanly heard *"My radiant beam in the night"*)
5. **`42.79 – 45.18`** (Act 7, Shot 14 — Whisper heard *"I don't No lie"*; Chorus 2 in `words.json` @ 117.91–121.70 cleanly heard *"I don't need no light"*)

*(Also note `61.80` in `words.json`: Whisper transcribed `"saw"` between `"you"` 60.76 and `"down"` 62.68 `"time"` 63.78 — confirm `"slow"` with user.)*

---

## 2. Core Concept, Characters & Motifs

- **High Concept — "THE MIDAS MOMENT":**
  **She *is* the golden hour.** No fabricated pocket watch. Wherever Juno steps, spins, or looks, ordinary reality fractures into living golden architecture, rippling piano-key highways, and impossible Shinkai-meets-Inception skies — until the entire world erupts into a floating golden citadel and literally freezes mid-explosion in 3D bullet-time. In the final pull-back out of the convertible's rearview mirror, we discover the whole odyssey was the split-second feeling of looking at her in the sunset light.
- **Characters (original MC-proportion 32 px = 2-block skins, strong silhouettes + rim/fill lights so they ALWAYS pop):**
  - **Kai:** Deep teal-slate jacket over cream tee, dark cuffed jeans, messy dark hair, expressive eyes (`setFace`).
  - **Juno:** Long flowing honey-gold hair with glowing golden hair-ribbon/clip, warm peach-ivory knit dress, warm golden rim-aura that intensifies from Act 5 onward.
- **Two Organic Motifs Threaded Through Every Act:**
  1. **Living Piano Keys:** Ivory-and-gold voxel piano tiles ripple beneath the car in Act 1, become toppling dominoes in Act 3, form sky-bridges in Act 8, and freeze mid-wave in Act 9.
  2. **The Golden Touch:** Cool/muted/midnight worlds erupt into blazing gold light + blooming pink cherry petals wherever Juno moves (`uWorldSat` + timed flood-light waves + gilded `Flights`).
- **Palette Arc (maximum contrast between consecutive acts):**
  `1: Amalfi Terracotta & Sunset Amber` → `2: Electric Coral-Pink & Tangerine Sky` → `3: Ghibli Pastel Toybox Daylight` → `4: Deep Cobalt Neon Rain` → `5: Crisp Monochrome Silver → Explosive Rose-Gold` → `6: Starry Midnight Obsidian & Brass` → `7: Velvety Blackout + Solo Gold Glow → Eclipse Rim` → `8: Transcendent Sunlit Gold & Ivory Citadel` → `9: Suspended Molten Gold Mist → Soft Sunset Dusk`.

---

## 3. World Nesting & Spatial Flow (Zero Flat-Screen Zooms)

```
ACT 1: AMALFI SUNSET VIADUCT (convertible on coastal stone viaduct; road unfolds into piano keys)
  └─ radio halo erupts + viaduct & windshield SHATTER upward into 3,000 flying blocks (Flights)
ACT 2: INVERTED CLOUD CATHEDRAL (vertical freefall past upside-down waterfalls, cloud arches, vinyl islands)
  └─ mirror-horizon folds into swirling vortex of 20+ live GlobeNest Polaroid frames -> dive through center frame
ACT 3: ESCHER TOYBOX METROPOLIS (twisting coaster viaduct, cascading piano-dominoes, floating Rubik's cubes, origami cranes)
  └─ leap onto Rubik's cube -> entire world ROTATES 90° & flips inside-out into night rain
ACT 4: NEON RAIN ROOFTOPS (dense cyber-Tokyo skyscrapers, window-LED "MISSED CALL", bouncing hologram chat-bubble bridge)
  └─ sprint hand-in-hand through colossal circular stained-glass rose-window -> instant silence
ACT 5: MONOCHROME MIRROR SANCTUARY (sunken marble mirror-pool above clouds, B&W uWorldSat -> Juno's footstep triggers full-color golden flood)
  └─ Juno rises & spins -> double-helix glitter galaxy dissolves stone colonnades into gold/amethyst Flights
ACT 6: MIDNIGHT CRYSTAL OBSERVATORY (grand gothic spire + giant rotating brass astrolabe + assembling golden light-beam bridge over valley city)
  └─ city & astrolabe extinguish building-by-building in domino BLACKOUT -> only Juno glows
ACT 7: THE BLACKOUT & VERTICAL CLOUD-SPIRE ASCENSION (rocket straight up crumbling dark spire into eclipsed sun + 2-frame comic impact flash)
  └─ eclipse DETONATES on "SHINE" (50.50)
ACT 8: THE FLOATING GOLDEN HOUR CITADEL (tiered Venetian/Ghibli golden sky-city, liquid-gold waterfalls, mirror clouds, colossal Celestial Sundial Arch)
  └─ orchestra drops out on "Oh" (58.82) -> 0.02x TRUE 3D BULLET-TIME FREEZE of waterfalls, birds & petals
ACT 9: BULLET-TIME ORBIT -> REARVIEW MIRROR PULL-BACK (pull smoothly through golden glass pane -> back inside the Act 1 convertible at golden hour)
```

---

## 4. Shot-by-Shot Production Table (9 Acts · 20 Shots)

### ACT 1 — AMALFI SUNSET VIADUCT & PIANO HIGHWAY (`16.60 – 21.50 s`)

| # | Time / Bar | Measured Onsets (`words.json`) | Set Architecture (FG / MG / BG) | Character Action | Camera 16:9 | 9:16 Framing | Lyric Object (Material, Placement, Build) | Life + World FX | Doorway Out |
|---|---|---|---|---|---|---|---|---|---|
| **1** | `16.60–18.65` (pre b8–b8) | `It` 17.12 `was` 17.68 `just` 18.02 `two` 18.19 `lovers` 18.36 | **FG:** Hanging wisteria/cherry vines + glowing lanterns close to lens. **MG:** Curved terracotta/sandstone coastal viaduct arches with iron railings, mint-and-cream voxel convertible parked on the overlook. **BG:** Stacked cliffside Amalfi townhouses with lit windows, glittering turquoise-gold sea, layered sunset clouds (no whiteout glare). | Juno sits playfully on the convertible door swinging her legs; Kai leans on the fender smiling up at her. | Fast, fluid downward dive through the foreground lantern-blossom archway sweeping smoothly toward the convertible. | Vertical dive down the center blossom corridor directly onto couple + car (Frame-0 bright hook!). | `"It was just"` floating ivory serif drifting gracefully through the blossom archway; **`"two lovers"`** monumental gilded sandstone block letters (`vfont.ts`, 4× hero height, dark trim) standing *physically inside* the viaduct's stone arches. | Drifting cherry petals, gulls crossing sunbeams, warm lantern bloom, sea sparkles. | Camera sweeps past them over the trunk -> |
| **2** | `18.65–20.56` (b9) | `sitting` 19.05 `in` 19.92 `the` 20.23 `car` 20.44 | **FG:** Rearview mirror with tiny glowing crystal charm, leather headrests, warm blooming dashboard gauges. **MG:** Convertible hood & windshield looking forward down the curving viaduct road — **road surface unfolds upward into rippling ivory-and-gold voxel piano keys** on the 16th-note pulse! **BG:** Viaduct curving skyward into sunset clouds + distant silhouetted lighthouse headland. | Both now seated in the convertible; Juno leans toward Kai's shoulder, wind blowing hair & petals past the windshield. | Seamless over-the-shoulder push between them looking down the rippling piano-key highway. | Centered between their shoulders; piano-key road stretches vertically up-frame. | `"sitting in the car"` crisp cream-white road-marking block letters inlaid flat onto the rippling piano highway, rising subtly as each key pulses. | Piano-key `Flights` wave synced to 16th-note arpeggio, petals skimming windshield, warm lens bokeh. | She reaches forward to the glowing radio -> |
| **3** | `20.56–21.50` (b10) | `listening` 20.72 `to` 21.00 `Blonde` 21.21 | **FG:** Glowing amber retro stereo console + spinning holographic golden vinyl halo bursting *out* of the dash. **MG:** Windshield glass & stone viaduct arches cracking apart mid-shot. **BG:** Blazing pink-orange sky opening above. | Juno twists the glowing amber dial; on `"Blonde"` (21.21) both reach for each other's hands as the floor drops away. | Tight energetic push past her hand into the erupting vinyl halo, tilting UP as the viaduct explodes. | Vinyl halo & hands locked in centre third. | `"listening to"` warm amber nixie-tube voxel pixels on the stereo display; **`"Blonde"`** glossy liquid-orange 3D extruded script (`text3d.ts`) exploding *out* of the speaker halo. | **THE VIADUCT SHATTER:** `3,000+` glowing stone/glass blocks erupt upward in `Flights` (stream/vortex mode), golden music sparks streaming out. | Floor vanishes; blocks whip past lens into pure freefall -> **ACT 2** |

### ACT 2 — INVERTED CLOUD CATHEDRAL (`21.50 – 24.40 s`)

| # | Time / Bar | Measured Onsets | Set Architecture (FG / MG / BG) | Character Action | Camera 16:9 | 9:16 Framing | Lyric Object | Life + World FX | Doorway Out |
|---|---|---|---|---|---|---|---|---|---|
| **4** | `21.50–22.80` (b10–b11) | `falling` 21.54 `for` 21.80 `each` 22.00 `other` 22.33 | **FG:** Swirling golden cassette-tape ribbons & rose petals whipping upward past lens. **MG:** Colossal vertical canyon of sculpted pink/peach/ivory wool-and-calcite **cloud arches**, **upside-down waterfalls pouring UP into the sky**, and giant spinning crystal vinyl discs carrying miniature voxel cherry islands. **BG:** Infinite sunlit coral-pink zenith overhead. | Kai & Juno skydiving hand-in-hand, spinning joyously, hair/clothes streaming upward. | Exhilarating vertical barrel-roll fall tracking slightly below/beside them looking up at the zenith. | Pure vertical freefall — tailor-made for 9:16! | `"falling"` glossy pink 3D script they **physically slice through** (shattering into petals on contact); `"for"` curled along a cassette ribbon; `"each other"` two interlocking golden cloud-rings they dive straight through. | Upward wind streaks, sparkling note particles, cascading inverted water blocks, vinyl islands rotating. | Cloud arches open onto split mirror horizon -> |
| **5** | `22.80–24.40` (b11) | `[CONFIRM]` 23.69–24.36 *(pink & orange skies)* | **FG:** Swirling ring of **20+ floating framed Polaroids / stained-glass memory windows** (`GlobeNest` live mini-worlds rendering inside frames!). **MG:** Split horizon — magenta clouds above, blazing tangerine mirror-sea below folding upward into the vortex. **BG:** Golden contrail arcs painting the sky. | Juno spots the center glowing frame and pulls Kai into a streamlined headfirst dive straight toward it. | Accelerating dive weaving past live Polaroid portals straight into the center glowing frame. | Center glowing Polaroid fills centre third, vortex frames border top & bottom. | `[CONFIRM]` lyric painted across the sky by two luminous pink + orange contrail ribbons behind them (only build once user confirms text). | Live `GlobeNest` mini-dioramas inside Polaroid frames, golden sparkle trail, chromatic rim bloom. | Headfirst smash-dive through the center live Polaroid frame -> **ACT 3** |

### ACT 3 — THE ESCHER TOYBOX METROPOLIS (`24.40 – 27.30 s`)

| # | Time / Bar | Measured Onsets | Set Architecture (FG / MG / BG) | Character Action | Camera 16:9 | 9:16 Framing | Lyric Object | Life + World FX | Doorway Out |
|---|---|---|---|---|---|---|---|---|---|
| **6** | `24.40–26.20` (b12) | `feeling` 24.51 `super` 24.69 `childish` 25.02 | **FG:** Giant paper airplanes gliding past lens + `doodle.ts` boiling chalk stars & comic speed-lines. **MG:** Twisting wooden rollercoaster / toy-train sky-viaduct made of **cascading rainbow dominoes toppling on the piano pulse**. **BG:** Floating **Escher Rubik's-cube islands**, giant voxel origami cranes, pastel storybook castles, floating bubble lanterns. | They burst out of the frame onto the domino viaduct, sprinting and leaping joyfully as dominoes rise behind their heels. | Dynamic low-angle tracking glide sweeping alongside/ahead of them along the curving coaster viaduct. | Couple stays centre-third as vertical pastel spires & cranes tower above. | **`"feeling super childish"`** pops up *directly out of the toppling domino wave* as giant multi-colored pastel toy-castle voxel letters with glowing marquee rivets (staggered 0.05 s/letter). | Domino-wave `Flights` synced to piano arpeggio, `doodle.ts` chalk crowns/stars/speed-lines, floating bubbles. | Viaduct launches toward a giant floating Rubik's cube -> |
| **7** | `26.20–27.30` (b13) | `[CONFIRM]` 25.64–26.38 *(no Donald Glover)* | **FG:** Rotating pastel cube facets swinging past lens. **MG:** Giant floating 3×3×3 architectural Rubik's-cube island whose side face already holds dark cobalt rooftop bricks! **BG:** Pastel daylight sky twisting cleanly into electric indigo twilight. | They leap off the domino ramp and land cleanly on the Rubik's cube's face right as it locks and pivots. | **90° CAMERA ROLL + WORLD PIVOT:** horizon rotates 90° smoothly as the cube unfolds into a city skyline. | Vertical-to-horizontal roll keeps couple centered throughout the flip. | `[CONFIRM]` lyric stamped as bold comic-block voxel lettering on the rotating cube face (only after user confirmation). | Mechanical cube-section `Flights` rotation, burst of pastel confetti shifting into glowing rain droplets. | **90° GRAVITY FLIP:** cube unfolds inside-out into rain-slicked rooftops -> **ACT 4** |

### ACT 4 — NEON RAIN ROOFTOPS & HOLOGRAM RUNAWAY (`27.30 – 31.00 s`)

| # | Time / Bar | Measured Onsets | Set Architecture (FG / MG / BG) | Character Action | Camera 16:9 | 9:16 Framing | Lyric Object | Life + World FX | Doorway Out |
|---|---|---|---|---|---|---|---|---|---|
| **8** | `27.30–28.80` (b13–b14) | `missed` 27.38 `call` 27.38 `from` 27.56 `my` 27.70 `mother` 27.87 | **FG:** Wet rooftop vents, glowing vending machines, strung neon wires, rain streaking past lens. **MG:** Rain-slicked cyber-Tokyo rooftop ledges (`gen/buildings.ts` + `gen/skyscraper2.ts`) with puddle reflections. **BG:** Towering dark-glass skyscraper wall directly ahead with a **colossal pulsing red/white LED phone icon + window-pixel display**. | Kai & Juno sprint hand-in-hand across wet rooftop ledges, glancing back and laughing as they ignore the ringing city. | Energetic low tracking chase right behind/beside them with wet neon reflections streaking below. | Towering skyscraper billboard fills upper centre-third directly behind running couple. | **`"MISSED CALL"`** blazing in emissive skyscraper window pixels (`windowWords` + `emisWindow`, pulsing red/white); `"from my mother"` scrolling cleanly across a glowing cyan neon skybridge ticker below it. | Diagonal glowing rain streaks, puddle splash ripples, steam vents, neon rim-light on characters. | They reach the skyscraper chasm edge and jump -> |
| **9** | `28.80–31.00` (b14–b15) | `like` 28.87 `where` 29.13 `you` 29.38 `at` 29.62 `tonight` 29.73 · `[CONFIRM]` 30.10–30.96 *(got no alibi)* | **FG:** Glowing cyan hologram ripples + `doodle.ts` chalk arrows. **MG:** Mid-air canyon between neon skyscrapers — **glowing 3D rounded cyan-and-white chat bubbles materialize beneath their feet as bouncing stepping-stones**, leading straight to a **colossal floating circular stained-glass rose-window** hovering at the end of the chasm. **BG:** Deep layered neon city receding into rainy blue mist. | They hop athletically across each floating chat bubble (each bubble compresses & rebounds physically on impact!), then dive hand-in-hand through the rose-window. | Rising swooping arc tracking their mid-air hops directly into the luminous stained-glass rose-window. | Chat bubbles stacked diagonally-vertically right up the center axis into the circular window. | `"like"`, `"where"`, `"you"`, `"at"`, `"tonight?"` — each word IS its own glowing 3D holographic chat-bubble platform (crisp dark/glowing voxel text readable from camera angle); `[CONFIRM]` line in glowing neon marquee curving around the rose-window arch. | Typing-dot sparks, shock-ring ripple on every foot-bounce, `doodle.ts` kinetic arrows, stained-glass glow intensifying. | **STAINED-GLASS THRESHOLD:** crossing the rose-window instantaneously kills rain & neon -> **ACT 5** |

### ACT 5 — MONOCHROME MIRROR SANCTUARY → COLOR SHOCKWAVE (`31.00 – 35.90 s`)

| # | Time / Bar | Measured Onsets | Set Architecture (FG / MG / BG) | Character Action | Camera 16:9 | 9:16 Framing | Lyric Object | Life + World FX | Doorway Out |
|---|---|---|---|---|---|---|---|---|---|
| **10** | `31.00–32.30` (b15–b16) | `I` 31.10 `was` 31.20 `all` 31.39 `alone` 31.81 | **FG:** Pale silver cherry branches & ruined Gothic stone columns framing lens edges. **MG:** Vast, hushed **Floating Marble Conservatory & Sunken Shallow Mirror-Pool** suspended above clouds; **ENTIRE WORLD DRAINED TO CRISP SILVER MONOCHROME (`uWorldSat = 0.08`)**. **BG:** Towering silver ruined colonnade arches, frozen silver mist waterfalls, pale cloud sea. | Kai walks slowly into the center of the mirror-pool alone, looking out over the silent water. | Sweeping high top-down-to-medium crane descending smoothly over the silver mirror-pool toward Kai. | Kai centered in the mirror-pool with the circular colonnade framing him cleanly. | **`"I was all alone"`** inlaid in crisp pale-marble serif tiles *under* the shallow mirror-water around Kai's feet, reflected softly from above. | Gentle concentric water ripples around his boots, slow drifting silver petals, hushed volumetric mist. | Juno appears beneath the far cherry arch -> |
| **11** | `32.30–35.90` (b16–b17) | `with` 32.34 `the` 32.67 `love` 33.51 `of` 33.96 `my` 34.72 `life` 35.19 | **Same Sanctuary TRANSFORMED:** On **`"with"` (32.34)**, Juno's foot touches the water → **BLINDING COLOR & LIGHT SHOCKWAVE** expands radially across the entire conservatory! Silver trees explode into vivid pink cherry blossoms, **200 hanging paper lanterns ignite in a sweeping flood-light wave**, water turns to liquid rose-gold mirror, sunset warmth floods the sky! | Juno steps into the water; Kai turns in awe; she runs across the mirror-pool and leaps into his arms as blossoms erupt around them. | Majestic 180° sweeping low-to-high cinematic orbit around their embrace, lifting toward the grand ruined rose-arch behind them. | Vertical symmetry: embracing couple lower-center, giant rose-arch + glowing text upper-center. | `"with the"` luminous ivory serif floating low over the glowing water; **`"love of my life"`** assembles from **hundreds of swirling golden fireflies** into monumental glossy rose-gold 3D script (`text3d.ts`) framed cleanly inside the cathedral's giant ruined rose-arch! | Radial `uWorldSat` 0.08 → 1.15 color wave, timed 200-lantern flood ignition, swirling cherry petal vortex, golden fireflies, god rays through canopy. | Camera tightens smoothly onto Juno as she begins to glow -> **ACT 6** |

### ACT 6 — THE MIDAS SPIN & MIDNIGHT CRYSTAL OBSERVATORY (`35.90 – 42.50 s`)
*(**9:16 Flagship Short starts right here at `36.00` — instant Frame-0 glowing subject hook!**)*

| # | Time / Bar | Measured Onsets | Set Architecture (FG / MG / BG) | Character Action | Camera 16:9 | 9:16 Framing | Lyric Object | Life + World FX | Doorway Out |
|---|---|---|---|---|---|---|---|---|---|
| **12** | `35.90–38.40` (b18) | `she's` 36.00 `got` 36.56 `glitter` 36.90 `for` 37.39 `skin` 37.75 | **FG:** Swirling golden stardust & `doodle.ts` hand-drawn boiling gold celestial halo rings orbiting close to lens. **MG:** Juno levitating gracefully above the sanctuary as the stone colonnades **dissolve into two colossal swirling ribbons of gold and amethyst blocks (`Flights`)**. **BG:** Daylight sanctuary peeling away into a deep velvety obsidian-indigo starfield. | Juno lifts off the water, spinning slowly with arms open; her skin/silhouette radiates living golden glitter. | Heroic close-to-medium sweeping orbit spiraling smoothly upward around her spin. | **SHORT FRAME 0:** Bright, glowing Juno centered in frame surrounded by swirling gold halos + crisp word burst! | `"she's got"` glowing crisp ivory serif; **`"glitter"`** snaps into faceted gold-crystal voxel letters (`vfont.ts` with dark obsidian bevel so it pops against gold!); `"for skin"` coils around her in gleaming liquid-gold script. | Thousands of rising gold sparks, double-helix glitter ribbons, stone arches streaming into flying gold/amethyst blocks (`Flights`), `doodle.ts` halo arcs. | Swirling gold block-stream whips around camera, revealing midnight skyline -> |
| **13** | `38.40–42.50` (b19–b20) | `[CONFIRM]` 38.67–41.62 *(My radiant beam in the night)* | **FG:** Giant rotating gilded-brass **astrolabe rings** sweeping past foreground edges. **MG:** **COLOSSAL MIDNIGHT CRYSTAL OBSERVATORY** — gothic spires, stained-glass dome, and a towering central prism splitting a **monumental beam of golden light** across the starry abyss, assembling a shimmering bridge of solid golden light-blocks right ahead of their footsteps! **BG:** Sprawling lantern-lit sleeping valley city far below + starry midnight sky. | Kai & Juno sprint/glide hand-in-hand along the assembling golden light-bridge straight through the giant rotating brass astrolabe rings. | Exhilarating sweeping chase-cam tracking behind/beside them through the rotating rings (smooth `cine.ts` arc, never jarring). | Light-bridge recedes straight up the vertical center axis through nested circular astrolabe rings! | `[CONFIRM]` line built as towering **luminous stained-glass-and-gold architectural letters** suspended cleanly *inside* the rotating astrolabe rings (clear camera corridor, backlit glow). | Block-by-block assembling light-bridge (`Flights`), rotating brass astrolabe, shimmering prism rays, distant twinkling valley city windows, starlight motes. | Observatory spire & city lights begin flickering out -> **ACT 7** |

### ACT 7 — THE WORLD BLACKOUT & VERTICAL ASCENSION (`42.50 – 50.50 s`)

| # | Time / Bar | Measured Onsets | Set Architecture (FG / MG / BG) | Character Action | Camera 16:9 | 9:16 Framing | Lyric Object | Life + World FX | Doorway Out |
|---|---|---|---|---|---|---|---|---|---|
| **14** | `42.50–45.30` (b21–b22) | `[CONFIRM]` 42.79–45.18 *(I don't need no light)* | **FG:** Dark crystal floor tiles catching ONLY warm golden reflections. **MG:** The Observatory's grand dark-crystal bridge & towering dark spires. **BG:** The entire sleeping valley city & astrolabe below **EXTINGUISHING BUILDING-BY-BUILDING IN A DOMINO BLACKOUT (`emisWindow` timed shutoff)** into rich midnight indigo (never flat black — subtle starlight haze keeps silhouette & subject luma ≥ 0.35!). | Every external light dies; **ONLY JUNO GLOWS** like a living ember, casting warm golden light onto Kai's awe-struck face as she takes both his hands. | Intimate, tense slow dolly circling tightly around their glowing faces against the darkening world. | Couple glowing warm gold in centre-third against deep dark-blue void — insane visual contrast. | `[CONFIRM]` line in stark, razor-sharp ivory serif that **physically illuminates letter-by-letter only as Juno's golden aura sweeps across it.** | Domino city-wide light shutoff wave, warm dynamic point-light radiating solely from Juno, floating dark embers turning gold near her. | She squeezes his hands & bends knees — LAUNCH! -> |
| **15** | `45.30–50.50` (b23–b24) | `to` 45.30 `see` 46.33 `you` 47.46 *(hold crescendo to 50.45)* | **FG:** Dark basalt cloud-spire rings & swirling golden embers rushing downward past lens. **MG:** Colossal vertical Gothic spire shaft piercing upward through thick layered thunderclouds — **tens of thousands of dark spire blocks peel away and spiral upward with them (`Flights` vortex)**, catching golden fire as they break above the clouds! **BG:** Blazing **eclipsed golden sun-ring** dead ahead at the apex. | Holding both hands, Kai & Juno **rocket STRAIGHT UPWARD** faster and faster on each sustained syllable (`to` → `see` → `you`), bursting through the cloud ceiling into silhouetted flight! | Accelerating vertical chase-ascension looking UP past them toward the eclipsed sun; at `49.80` whips around to front-heroic silhouette against the eclipse. | **PURE VERTICAL ROCKET ASCENSION** — built natively for 9:16 & 16:9! | Three **MONUMENTAL stacked architectural word-gates** they fly straight through: **`"to"`** (45.30) carved in dark basalt arches catching gold rim-light, **`"see"`** (46.33) in floating glowing amber stained-glass monoliths, **`"you"`** (47.46) spanning a colossal golden cloud-gate at the summit! | Massive upward `Flights` block vortex catching fire with gold, volumetric eclipse corona rays, **`50.38–50.48`: 2-FRAME GOLD-ON-OBSIDIAN COMIC IMPACT FLASH (`doodle.ts`)!** | **SOLAR DETONATION on `50.50` -> ACT 8** |

### ACT 8 — THE FLOATING GOLDEN HOUR CITADEL (`50.50 – 58.80 s`)

| # | Time / Bar | Measured Onsets | Set Architecture (FG / MG / BG) | Character Action | Camera 16:9 | 9:16 Framing | Lyric Object | Life + World FX | Doorway Out |
|---|---|---|---|---|---|---|---|---|---|
| **16** | `50.50–52.20` (b25) | `shine` 50.50 | **FG:** Blazing 3D shockwave halo ring + cherry petals bursting past camera. **MG:** **THE FLOATING GOLDEN HOUR CITADEL** detonating into existence out of the eclipse — tiered Venetian/Ghibli ivory-and-gold palaces, arched crystal sky-bridges, **waterfalls of liquid gold pouring into glowing sunset clouds**, concentric rotating gilded sun-rings. **BG:** Warm rose-gold cathedral skies (graded rich & contrasty, NEVER blown white!). | Juno raises her hand as the eclipse erupts behind them; golden wind streams through their hair & clothes. | Powerful punch-out reveal pulling rapidly back from their silhouettes to unveil the jaw-dropping scale of the entire floating golden sky-city! | Citadel stacks vertically in layers; **`"SHINE"`** fills upper-centre sky cleanly. | **`"SHINE"`** blasts directly out of the sun's core as colossal faceted **3D gold-and-crystal monolithic block typography** (5× hero height, dark bronze bevel), with volumetric god rays streaming *between* every letter! | 50,000-particle radial petal + gold ember shockwave, golden fireworks blooming behind towers, liquid-gold waterfalls erupting. | Camera sweeps seamlessly into the heart of the citadel -> |
| **17** | `52.20–55.80` (b26–b27) | `It's` 52.19 `your` 54.11 `golden` 54.71 | **FG:** Blooming cherry-tree rooftops & golden lantern garlands gliding past edges. **MG:** Soaring central crystal-and-piano-key sky-bridge spanning the grand gilded plaza, flanked by warm stained-glass domes and arched marble towers. **BG:** **Mirror-ocean of clouds below reflecting the entire floating citadel upside down!** | Kai & Juno glide/dance across the soaring sky-bridge together, spinning joyfully amidst golden light. | Sweeping cinematic aerial dolly-orbit gliding through the sunlit palace arches alongside them. | Couple dancing centre-low on bridge; grand domes & giant `"golden"` script stacked centre-high. | `"It's your"` luminous ivory serif drifting cleanly through sunbeams; **`"golden"`** (54.71) sweeps majestically across the grand courtyard behind them in enormous **glossy liquid-gold 3D script (`text3d.ts`)**, casting real reflections onto the gilded floor! | Flocks of golden birds scattering across god rays, piano-key bridge tiles glowing under every step, warm glowing embers, upside-down mirror reflections. | Camera cranes dramatically higher & wider -> |
| **18** | `55.80–58.80` (b28–b29) | `hour` 56.29 *(sustains full bar to 58.80!)* | **FG:** Delicate `doodle.ts` golden constellation arcs framing upper sky. **MG:** The entire Floating Citadel revealed framed inside a **colossal sunlit brass-and-stained-glass Celestial Sundial Rose-Arch**, with golden waterfalls spilling off its marble rim into glowing pink-gold clouds! **BG:** Endless warm golden-hour cloud ocean glowing to the horizon. | Kai & Juno pause at the apex of the central bridge looking out together as the entire golden city gleams around them. | Grand majestic crane up and back revealing the Celestial Sundial Arch framing the entire citadel. | Circular Sundial Arch creates an unforgettable vertical poster frame! | **`"hour"`** gleams in monumental glossy liquid-gold 3D script crowning the arch's center, lit cleanly on camera side with subtle dark bronze halo for razor readability. | Cascading liquid-gold waterfalls, drifting cherry petals, rotating golden sun-rings, subtle `doodle.ts` constellation gleams. | **ORCHESTRA DROPS OUT on `58.82` -> TIME FREEZES -> ACT 9** |

### ACT 9 — TRUE 3D BULLET-TIME FREEZE & FULL-CIRCLE CODA (`58.80 – 67.50 s`)

| # | Time / Bar | Measured Onsets | Set Architecture (FG / MG / BG) | Character Action | Camera 16:9 | 9:16 Framing | Lyric Object | Life + World FX | Doorway Out |
|---|---|---|---|---|---|---|---|---|---|
| **19** | `58.80–63.80` (b30–b32) | `Oh` 58.82 `you` 60.76 `[slow]` 61.80 `down` 62.68 | **FG:** Frozen mid-air **golden water droplets, suspended cherry petals, hovering golden birds mid-flap, and motionless sparkling crystal blocks** inches from the lens! **MG:** The apex crystal bridge of the Golden Citadel suspended in shimmering crystalline stillness (`timeRemap` → **`0.02×` speed**!). **BG:** Frozen waterfalls hanging like molten gold icicles against a hushed rose-amber sky. | Everything in the universe freezes dead-still — **ONLY Kai & Juno move softly** at the center, turning slowly toward each other, foreheads nearly touching, gentle smiles. | Silky, hypnotic 120° **bullet-time dolly-orbit weaving physically BETWEEN frozen golden droplets & petals** (shallow DoF makes foreground droplets bloom like liquid bokeh!). | Couple tenderly centered; frozen golden droplets float vertically top-to-bottom in foreground depth. | `"Oh..."`, `"you"`, `"[slow]"`, `"down"` suspended quietly in delicate luminous warm-white serif nestled *between* the frozen droplets — each word revealed naturally as the camera orbits past it. | **TRUE 3D BULLET-TIME (`timeRemap = 0.02`):** every particle, bird, waterfall block & petal locked in 3D parallax while camera glides smoothly through them. | Camera glides gently backward through a thin shimmering pane of golden glass -> |
| **20** | `63.80–67.50` (b33–b34) | `time` 63.78 *(sustains to 67.24, soft decay to 67.50)* | **THE FULL-CIRCLE REVEAL:** Pulling back through the golden glass pane reveals it is the **convertible's rearview mirror / windshield reflection (`GlobeNest` seamless portal handoff!)** — we are back in the mint convertible on the **Act 1 Amalfi coastal sunset viaduct** at true golden hour! The sea glints quietly, lantern arches glow warm, soft breeze moves the cherry vines. | Juno's head rests peacefully on Kai's shoulder; they look out at the glowing sunset together; Kai smiles gently. | Smooth, unhurried pull-back out of the rearview mirror into a warm, tranquil two-shot over the convertible facing the sunset horizon. | Rearview mirror centered → pulls cleanly to couple lower-center + glowing sunset horizon & `"time"` upper-center. | One single luminous glowing gold serif word — **`"time"`** — resting quietly above the sunset horizon, gently holding as the song fades. | A single slow-motion cherry petal drifts peacefully across the sunset lens; gentle sea glints; soft fade/hold on the final piano note (`67.50`). | **END** |

---

## 5. Technical Architecture & Engine Feature Mapping (`app/src/scenes/mcgoldenhour/`)

Build strictly on `app/src/engine/voxel/` + reusable typography/skin utilities from `app/src/scenes/icefairy/lib/` (never `mcmv`/`mcloser`/`losermc` libs):

| Folder / File | Responsibility |
|---|---|
| `project.json` | Entries covering `16.60 → 67.50` (16:9) and a Short preset `36.00 → 67.50` (`--vertical`); `audioOffset` aligned so scene time === song time; own `app/public/data/mcgoldenhour/audio.json` (never fall back to shared audio.json!). |
| `timeline.ts` | **Pure (bun-importable)** single source of truth: exact `words.json` onsets, act/shot boundaries, `cine.ts` camera paths (separate 16:9 and 9:16 lens/offset guards if needed, zero turns > 90°/s), character track keyframes, `cuts` list for `voxqa --only smooth`. |
| `sets/` | **Pure grid builders** (one module per act/world, textured with `core/vanilla.ts` + `gen/palette.ts` 5–8 block mixes, real vanilla textures from `app/public/mcpack/`): `viaduct.ts` (Act 1 & Act 9 end), `cloudcathedral.ts` (Act 2), `toybox.ts` (Act 3), `neonroofs.ts` (Act 4), `sanctuary.ts` (Act 5), `observatory.ts` (Act 6 & 7), `citadel.ts` (Act 8 & 9 freeze). |
| `lib/` | `skins.ts` (Kai + Juno skins, rim glow helpers, facial expressions), `piano.ts` (16th-note piano-key & domino `Flights` wave generator), `lyrics.ts` (wraps `icefairy/lib/vfont.ts` + `text3d.ts` + `windowWords`, enforces per-line material variety & camera-side lighting), `looks.ts` (all 9 calibrated lighting/fog/bloom/grade palettes — luma 80–105, zero sun whiteouts). |
| `acts/` + `goldenhour.ts` | Modular per-act render controllers (`act1_3.ts`, `act4_6.ts`, `act7_9.ts`) mounted on `VoxelStage` in separate coordinate frames so compose stays fast (< 2 s) and only active acts (+ portal nests) render each frame. |
| `app/scripts/qa/mcgoldenhour.ts` | Headless `voxqa` spec checking **First 3 Mandatory Clipping Checks** (character, camera, lyric) + `smooth` camera check across every single frame in BOTH 16:9 and 9:16. |

### Mandatory Engine Subsystems to Use (Do Not Fake or Omit)
- **Act 1 Viaduct Shatter & Piano Wave:** `core/choreo.ts` `Flights` (3,000+ blocks, interior culling disabled via spans/non-culled build so blocks never look hollow mid-flight).
- **Act 2 Polaroid Vortex & Act 9 Rearview Mirror:** `render/nest.ts` `GlobeNest` (real live-rendered worlds inside floating frames / mirror glass — no flat static image cheats).
- **Act 4 `"MISSED CALL"` & Act 7 Domino Blackout:** `core/light.ts` timed lights + `core/mesh.ts` `emisWindow` + `core/lyrics.ts` `windowWords`.
- **Act 5 Monochrome → Gold Color Shockwave:** `render/stage.ts` `uWorldSat` sweep + timed 200-lantern flood ignition + swirling petal `Flights`.
- **Act 3 / Act 6 / Act 7→8 Mixed Media:** `render/doodle.ts` (`stage.doodles` boiling chalk stars/crowns/speed-lines, golden spin halos, 2-frame gold-on-obsidian impact flash at `50.38–50.48`).
- **Act 9 Bullet-Time Freeze:** `core/choreo.ts` `timeRemap` smoothly ramping world time velocity to `0.02×` at `58.82` while camera orbit & character subtle motion run at normal time.

---

## 6. Per-Act Review & QA Loop (Mandatory — Do Not Build All 9 Acts Blind)

Build and visually verify **in 3 batches** (Acts 1–3 → Acts 4–6 → Acts 7–9):
1. Run headless `bun scripts/voxqa.ts --spec scripts/qa/mcgoldenhour.ts --fps 30` AND `--vertical` — **0 character clips, 0 camera clips, 0 lyric clips, smooth check passing**.
2. Render dense keyframe contact sheets in **both 16:9 and 9:16** (`.fx/captures/mcgoldenhour/<batch>/`).
3. **Inspect every still visually** against `refrences/mc animation/` (`sheet.jpg`, `sheet2.jpg`, `sheet3.jpg`) and `grounding-yourself` Wall Test:
   - Is mean luma rich & contrasty (no blown-out glare, no unreadable black)?
   - Does every lyric word have a clear sightline, bevel/outline, and camera-side lighting?
   - Do Kai & Juno read immediately with rim/fill separation?
   - Does every set feel architecturally dense (no flat walls, no empty sky/water gaps)?
4. Render a 720p motion draft of each batch and inspect **in motion** for pop-ins, awkward transitions, or sluggish beats before moving to the next batch.
5. Final render: 1080p60 `--samples 4` in chunked segments, mux full `16.60 → 67.50` audio normalized to −14 LUFS, plus the 9:16 `--vertical` Short (`36.00 → 67.50`, and optional full `16.60 → 67.50`), then verify exact vocal-to-word sync with audio.

---

## 7. Open Items Before Starting Code
1. **User sign-off on Storyboard V2** (9 acts, 50.9 s window `16.60 → 67.50`, Midas Moment + Living Piano Keys + Rearview Mirror full-circle reveal, 31.5 s 9:16 Climax Short).
2. **User confirmation of the 5 `[CONFIRM]` lyric lines + `61.80` (`"slow"`):**
   - `23.69 – 24.36` (Act 2, Shot 5)
   - `25.64 – 26.38` (Act 3, Shot 7)
   - `30.10 – 30.96` (Act 4, Shot 9)
   - `38.67 – 41.62` (Act 6, Shot 13)
   - `42.79 – 45.18` (Act 7, Shot 14)
   - `61.80` (Act 9, Shot 19: confirm `"you slow down time"`)

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
