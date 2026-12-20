// QA spec for `bun scripts/voxqa.ts --spec scripts/qa/losertower.ts`: the pure world + its solid query, camera,
// characters and lyric probes (First 3 Checks at every frame).
import { readFileSync } from 'node:fs';
import { compose, T, worldTime } from '../../src/scenes/losertower/world';
import { linesFromJSON } from '../../src/engine/voxel/core/lyrics';
import { SolidQuery, type CharQA } from '../../src/engine/voxel/core/qa';

export function qaSpec() {
  const lines = linesFromJSON(JSON.parse(readFileSync('public/data/losertower/lyrics.json', 'utf8')));
  const t0 = performance.now();
  const W = compose(lines);
  const ms = performance.now() - t0;
  const S = new SolidQuery();
  const span = (m: Map<string, [number, number]>) => (x: number, y: number, z: number) => m.get(`${x},${y},${z}`) ?? null;
  S.add({ name: 'terrain', grid: W.terrain }).add({ name: 'plaza', grid: W.plaza });
  S.add({ name: 'cave', grid: W.cave }).add({ name: 'sky', grid: W.sky });
  S.add({ name: 'city', grid: W.city, span: (x, y, z) => { const d = W.roofSpan.get(`${x},${y},${z}`); return d === undefined ? null : [-1e9, d]; } });
  S.add({ name: 'stump', grid: W.stump, span: span(W.towerSpan) });
  W.pieces.forEach((p, i) => S.add({ name: p.crown ? 'crown' : `piece${i}`, grid: p.grid, pose: (t) => { const wt = worldTime(t); return wt < p.shatter ? p.pose(wt) : null; }, span: span(W.towerSpan) }));
  S.add({ name: 'platform', grid: W.platform, pose: (t) => (t < T.dive ? W.platformPose(worldTime(t)) : null) });
  const chars: CharQA[] = [{ name: 'kit', at: W.kit }, { name: 'mira', at: W.mira }];
  return { from: T.start, to: T.end, cam: W.cam, cuts: [...W.cuts, W.tCross], chars, words: W.probes, solid: S, stats: { composeMs: ms, flights: W.flights.length + W.l6Flights.length + W.l8Flights.length, terrain: W.terrain.count, city: W.city.count, far: W.far.count, snow: W.snow.count, pieces: W.pieces.length, crowdA: W.crowdA.length, crowdB: W.crowdB.length } };
}
