# Designing like ICE — a guide written after recreating "Fairy" shot for shot

This is what I understood about MinecraftICE's style by rebuilding one of his videos frame for frame in f(x) Studio
(`app/src/scenes/icefairy/`, reference `scratch/mc/ref/m1.mp4`). It is about design decisions, not numbers: pace, brightness and
cutting should follow the song and the vibe of each moment, so they are not targets here. Use it to plan a new ICE-style video, then
build it with the engine voxel subsystem (`mc-voxel-animation` skill) and the recreation toolkit (`ice-recreation` skill).

---

## 1. The idea in one sentence
An ICE video is **a storybook journey through dense, handcrafted places (cosy or colossal), where every sung line becomes an object in the world
and every place opens into the next one.** The song is the script; the characters are the thread; the places are the pages.

## 2. Story first, even in 40 seconds
- Two characters and one feeling. In Fairy: a boy falls into a fairy's world, she carries him through a story, the love is caught and
  lost ("but she wasn't real"). The arc is tiny but it is there: arrival -> wonder -> flight -> chase -> catch -> loss.
- Read the lyrics as stage directions. "I fell straight down" = he literally falls down a ravine past the words. "Something straight out
  of a book" = the world IS a pop-up book. "She had me hooked" = a heart on a fishing hook. "I was a daring heart" = he leaps into the
  moon. Take the literal image first, then make it magical.
- Give the ending a quieter emotional beat (POV, stillness, one glowing line of text). The contrast makes the journey land.

## 3. Places: dioramas, and sub-scenes inside them
- **ICE style is the flow and the feel, not the scale.** Grand places (a sky city, a cloud canyon, a neon skyline, a coast with a whole
  town) are fully in style, and "ideally better than ICE" usually needs them. What makes them ICE: they are dense, built for the camera,
  read in 1.5-4 s with one clear focal subject, and the journey leaves them quickly through a doorway. ICE never parks on a world.
- **Every place is built for its camera**, not a world to roam. Fairy's places were 40-120 blocks across, dense in the foreground,
  readable silhouettes in the mid-ground, a closed or atmospheric background (walls, fog, void, sky). Build only what the camera sees, but
  build it richly: vines, dripstone, flowers, lanterns, cobwebs, props, little stories (a sealed letter, a quill in ink).
- **Sub-scenes are the core trick.** A place contains the next place: the garden village stands on the page of a book on a desk; a
  heart-shaped hole in the page opens into a rabbit-hole shaft; the shaft ends in a portal; the portal opens on a stage; the stage has a
  moon you can jump into; the moon leads to a path through the void; the path ends on a floating island; the island holds a heart maze;
  the maze becomes a heart that flies into the sky; the sky drops it into the sea; the sea is a pond someone is fishing in. Plan these
  nestings on paper before building: each one is both a set and a transition.
- **Scale changes sell magic.** Pull out of a full-size village and it is a pop-up on a book; dive into a hole in a page and it is a deep
  shaft. Same camera move, new meaning. In the engine this is just groups at different scales in one frame (desk x24, props x6, village x1).
- **Vary the kind of place** every 2-3 s: enclosed (ravine, shaft, pond), interior (desk room), abstract (black void, purple portal, B&W
  world), open sky (island), underwater. Variety of enclosure and colour is what makes the journey feel long and rich in 40 s.
- **Keep Minecraft's soul**: real block scale, vanilla textures, MC-proportion characters, lush biomes, cherry petals, glow berries,
  amethyst, coral. Then go beyond: pixel-art butterfly wings, a glossy chrome script, a pop-up book, a pearl chain, a giant moon.

## 4. Flow: one take, doorways not cuts
- **Every scene ends in a doorway into the next.** Doorway types that worked:
  - *through an object*: a hole in a page, a portal, a heart frame, the moon (the hero leaps into it, the white fills the frame), water;
  - *scale*: pull out of a pop-up onto the desk; the island shrinks to a planet below the rising heart;
  - *fill*: a white flash on a big hit (Fairy turns the world black-and-white on the flash), a heart filling the frame red, white-out of the moon;
  - *matched action*: a fall continues into the next place, a run continues onto a new path, the heart drops from the sky into the sea and
    is pulled out of a pond in the next shot;
  - *transformation*: the world dissolves into floating blocks and stars; a hedge-maze outline streams into a 3D heart that lifts off.
- **A jump, a fall or a dive should change the world.** If a character leaps, leap them somewhere new. (First pass mistake: the leap only
  crossed a bridge; ICE's leap goes into the moon and the next place begins.)
- **Hard cuts are rare and earned**: only on the biggest musical hits, and hidden by a flash or a full-frame colour. Everything else is
  continuous camera motion: falls, dolly-backs that accelerate, cranes to top-down, dives, sweeping orbits.
- **Things must not appear from nowhere.** Every object enters with intent (builds from blocks, inflates from an outline, rises, flies in,
  is revealed by the camera, pops on a sung word). The heart in Fairy grows out of the maze border; the pop-up folds flat before the page
  turns; ink words re-print when a page lands on them. Watch the draft in motion and list every pop-in and every clip: they break the spell
  even when stills look good.

## 5. Camera and staging
- One clear move per moment, motivated by the subject: the camera falls with the faller, pulls back when the scale should be revealed,
  pushes in for intimacy, goes top-down for patterns (a heart maze, words laid on a path), goes POV for the ending.
- Hero small in big places (5-15 % of frame), close only for emotion (the fairy reveal, the reach at the end). Characters must read: give
  them a fill light, rim or glow so they separate from busy sets.
- Compose in layers: something in the foreground (dripstone, petals, flowers, letters), the subject in the mid-ground, depth behind (fog,
  glow, a moon). Use depth of field so the eye lands on the subject.
- Act with the body: falling spread-eagle, landing flat on his back, sitting up to reach, holding hands to fly, leaping, walking into the
  camera, reaching into frame. Poses snap on musical accents.

## 6. Lyrics as objects in the world
- **Every line gets its own material, shape and placement that belongs to the place.** Fairy's catalogue: rounded block letters built into
  the ravine (pale stone serif "Till", glowing purpur "I", lime moss "fell", oak "straight", mossy stone "down"), pink petals laid on the
  grass ("she"), blackstone + cherry leaves ("was" / "a"), pixel lettering on the wings ("fairy"), white serif small caps + italic
  ("HER love WAS"), glossy chrome / pastel-rainbow / gold script ("extraordinary", "straight", "a book", "under"), ink printed on book pages
  ("she had me hooked"), giant serif on a stage ("I WAS A"), black serif on the moon ("DARING"), neon pixel signs in the void ("HEART
  LOOKING FOR LOVE TO"), chunky coloured blocks lying on the path ("CARRY"), words laid on the path ahead of the walker ("one look was all
  that it"), script on the heart ("TOOK", "had me", "hooked"), glowing Minecraft-font pixels for the last line ("but she wasn't real").
- **Placement types**: built into walls / hanging / standing on the ground / laid flat (read from above) / printed on a surface (page, heart,
  wings) / floating stacked near the characters / replacing a character (the fairy dissolves into the final words).
- **Timing**: each word appears on its sung onset (measure it on the vocal stem); long words build letter by letter; the line holds while it
  is relevant, then leaves with the place.
- **Readability rules**: text must be visible (never behind a block, a wing or debris; keep a clear corridor between camera and words),
  lit on the side facing the camera, in a clean typeface (rounded or classic serif/script, not an extended grotesque), sized to the hero
  (block letters 3-5x hero height), with a darker outline ring or bevel so the shape reads.

## 7. Light, colour, atmosphere
- Shader-pack light: soft key from above, generous ambient, every emitter blooms (glow berries, lanterns, candles, glowing letters),
  haze in depth, god rays through canopies, strong DoF.
- Each place has its own palette and the palette changes with the story: lush green + pink (arrival), black-and-white with colour subjects
  (the fairy's magic), warm candle-light (the book), purple (the portal), black void with white and neon (the daring heart), blue sky
  (the chase), night (the catch), aqua (the hook), dark green-blue (the loss).
- Brightness and contrast follow the mood of the line, not a target.

## 8. Effects that are part of the world
- Impacts move the world: when the hero slams the glade, petals and grass are blown outward and land elsewhere, the ground ripples, dust
  rolls, a pink light flares. Do not stop at a particle puff.
- Transitions are built events: a world dissolving into blocks that drift into a starry void; a heart ribbon drawn block by block; a maze
  border streaming into a heart; mist rising off a pop-up; a splash as a heart hits the sea; sparkles as a character dissolves.
- Life everywhere: butterflies, fish schools, falling petals, fireflies, floating items, drifting dust.

## 9. Designing for long form (16:9) and the short (9:16) at the same time
- Keep subjects and text in the centre third horizontally; stack words vertically (one word per row) rather than long horizontal lines.
- Prefer vertical motion and vertical compositions where possible: falls, rises, top-down patterns, towers, shafts, a heart lifting.
- Put the hook (the most striking image and the first lyric) in the first second of the short; the long form can breathe longer.
- Check every key frame in both crops while storyboarding, not after rendering.

## 10. Process that worked
1. Listen and map the song: sections, bars, the big hits, every word onset (vocal stem + recogniser, snapped to onsets).
   - Get the real lyrics from the user and prompt the recogniser with them (`initial_prompt`); unprompted it mishears whole lines.
   - Recogniser times on held notes and after silences are unreliable (golden hour: "Shine" came back at 50.5, it is sung at 48.36).
     Check every held word on the vocal stem (pitch + RMS) by hand.
   - Find the big events on the full mix + instrumental stem (dropouts, silences, slams, lifts), never from word times or guesses about
     instrumentation. A slam after silence is the climax; a thinning of the backing is a weightless moment, not a hit.
   - End the window on a real phrase end (a held last word + the next vocal pickup), not mid-note.
2. Write the story spine and a **shot-by-shot storyboard** (`STORYBOARD.md` in the scene folder): one row per beat (1-3 s) with time + lyric
   onsets, set FG/MG/BG, action, camera, 9:16 framing, lyric object (material, placement, how it appears), life/fx, and the doorway out.
   A place-per-phrase table is not enough. **Show it to the user and get approval before building any set.**
3. Build each place for its camera (pure set modules), characters and words on the measured times.
4. Review stills at key times, then watch the draft in motion. Fix what a viewer would notice first: unreadable or hidden text, pop-ins,
   clipping, transitions that do not change the world, flat impacts, characters lost in busy sets.
5. Iterate the weakest moments first; render the final with motion blur; master the audio.

## 11. What I learned after three attempts at an original (golden hour)
**Flow is worlds turning into worlds.** The first original attempts visited places; the version that finally felt like ICE made every place
out of an object of the previous one: a record whose label becomes a sunset, a polaroid you dive into, a tape deck whose window opens onto
a giant cassette in the sky, a tape strand that draws a heart, a meadow that is the floor of a toy box standing on the desk of the room we
started in. The camera keeps the couple while the world changes around them; scale reveals carry the surprise; ground swaps on beats keep
the subject locked so the change reads. Text sat on things (a photo border, a banner, pennants, a label, the grass, a box).

**Then it went far too fast.** Nine places in ten seconds meant every lyric was on screen for a third of a second, moving and blurred:
nobody could read any of it. ICE looks fast because its *moves* are fast; its *moments* land and are held. The rhythm is
**move -> land -> read -> move**: the doorway is quick and lands on a beat, the new place settles, the line is read while the camera holds
or drifts, then the next move starts. Doorways go between lyric lines. If the song does not leave room, give the idea more song time or
merge places; never trade readability for one more idea.

## 12. Pacing and readability rules
- Budget first: list every line and its window; windows are "camera calm", moves live in the gaps (instrumental beats, the bar before a
  line). A place usually gets one or two bars; beat-level swaps only when subject, camera and composition are locked.
- The exception: a move ON a lyric when the lyric is the move. Key words get designed moments where the world changes with the word
  ("golden" -> the whole world turns gold; "fallin'" -> the floor gives way; "shine" -> the light erupts). The word is big, central and
  built as part of the change, so the transformation is the reading. Choose these words deliberately in the song map; never let an
  unrelated move run over a line.
- After a big move leave 0.4-1 s where nothing new arrives. One new idea at a time.
- Quiet passages: slower and closer. The drop / re-entry: the biggest move or reveal. Held notes: long reads and slow pull-backs.
- Every line fully on screen, sharp (in focus, not motion-smeared, not behind anything), cap height >= ~6 % of the frame, inside the 9:16
  centre core, held ~0.7-1.0 s where possible (longer lines ~0.3 s per word + 0.5 s), in 16:9 and 9:16; fast-sung lines: fewer words per object,
  bigger, central, building in one spot on their onsets instead of flying past.
- Contrast with the background (outline / backing / darker surround); emissive only enough to read.
- Voxel letters break when small: chunky fonts, >= ~9-10 cells per em, bold >= 0.5, an outline ring; thin scripts as glossy 3D text.
- QA every line with stills at onset+0.3 s and onset+0.8 s in both formats, and fine frame sheets across every doorway.

Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
