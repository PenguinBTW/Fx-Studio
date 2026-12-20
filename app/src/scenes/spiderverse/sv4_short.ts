// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Spider-Verse SHORT (9:16). The AUDIO is one continuous stretch of the song (long-edit bars 3–13, no splice: a splice cut
// Future mid-phrase and was audible). The VISUALS are long bars 3–10, then long bars 14–16 shifted back by exactly three
// bars so they land on audio bars 11–13; the bar grid (and its heavy hits on beats 1 and 4) lines up.
import { defineScene } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { DEF, G, END, DROP, BAR } from './sv4';

const A0 = G(3, 1);                 // short t = 0 (long bar 3.1)
const SPLIT = DROP + 6 * BAR - A0;  // the downbeat of long bar 11 (grid, not snapped)
const SHIFT = 3 * BAR;              // bars 14–16 play over bars 11–13
export const SHORT_DURATION = END - SHIFT - A0;
const map = (t: number) => (t < SPLIT ? A0 + t : A0 + t + SHIFT);

export default defineScene({
  ...DEF,
  id: 'spiderverse_short',
  async prepare(ctx, a, b) {
    if (b < SPLIT || a >= SPLIT) return DEF.prepare!(ctx, map(a), map(b));
    await DEF.prepare!(ctx, map(a), map(SPLIT - 1e-3));
    await DEF.prepare!(ctx, map(SPLIT), map(b));
  },
  render(ctx, f: Frame, out) {
    return DEF.render(ctx, { ...f, lt: map(f.lt), t: map(f.t) } as Frame, out);
  },
});
