// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Jumpscare hits on the image: a jolt of frame shake, a punch-in and chromatic tearing, decaying
// in ~0.5 s. Each zone lists its hits (story time, strength) and merges punch() into its post overrides.
import type { PostOverrides } from '../../../engine/scene';

export function punch(t: number, hits: [number, number][]): PostOverrides {
  let best: PostOverrides = {}, bestE = 0;
  for (const [t0, k] of hits) {
    const d = t - t0; if (d < 0 || d > 0.7) continue;
    const e = Math.exp(-d * 8) * k;
    if (e > bestE) { bestE = e; best = { shake: [16 * e * Math.sin(d * 95), 11 * e * Math.cos(d * 81)], zoom: 1 + 0.07 * e, ca: 2 + 7 * e }; }
  }
  return best;
}
