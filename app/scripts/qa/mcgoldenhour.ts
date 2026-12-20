// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// QA spec for `bun scripts/voxqa.ts --spec scripts/qa/mcgoldenhour.ts`: the pure sets of every act (each solid only while
// its act is on screen, placed at its frame origin), the camera, the cuts and the two characters. Times are song seconds.
import { readFileSync } from 'node:fs';
import { parseFont } from '../../src/scenes/icefairy/lib/vfont';
import { SolidQuery, type CharQA } from '../../src/engine/voxel/core/qa';
import { buildCoast } from '../../src/scenes/mcgoldenhour/sets/coast';
import { buildToy, O_TOY } from '../../src/scenes/mcgoldenhour/sets/toy';
import { buildCity, O_CITY } from '../../src/scenes/mcgoldenhour/sets/city';
import { buildCitadel, O_CIT } from '../../src/scenes/mcgoldenhour/sets/citadel';
import { T0, T1, ACT, CUTS, camera, kai, juno } from '../../src/scenes/mcgoldenhour/timeline';
import type { V3 } from '../../src/engine/voxel/core/math';

const font = (f: string) => parseFont(readFileSync(f).buffer as ArrayBuffer);
export function qaSpec() {
  const t0 = performance.now();
  const round = font('public/mcpack/fonts/ARLRDBD.TTF'), sign = font('public/mcpack/fonts/georgiab.ttf'), cooper = font('public/mcpack/fonts/COOPBL.TTF');
  const C = buildCoast({ sign }), T = buildToy({ cloud: cooper }), Y = buildCity({ call: round, pool: round }), K = buildCitadel();
  const ms = performance.now() - t0;
  const at = (o: V3, on: (s: number) => boolean) => (s: number) => (on(s) ? { p: o, q: [0, 0, 0, 1] as [number, number, number, number], s: 1 } : null);
  const coastOn = (s: number) => s < ACT.B || (s >= ACT.N && s < ACT.F) || s >= ACT.Z, toyOn = (s: number) => s >= ACT.B && s < ACT.D, cityOn = (s: number) => s >= ACT.D && s < ACT.N, citOn = (s: number) => s >= ACT.F && s < ACT.Z;
  const S = new SolidQuery();
  S.add({ name: 'coast', grid: C.land, pose: at([0, 0, 0], coastOn) }).add({ name: 'town', grid: C.town, pose: at([0, 0, 0], coastOn) });
  S.add({ name: 'toy', grid: T.toys, pose: at(O_TOY, toyOn) }).add({ name: 'floor', grid: T.floor, pose: at(O_TOY, toyOn) });
  S.add({ name: 'city', grid: Y.city, pose: at(O_CITY, cityOn) }).add({ name: 'call', grid: Y.call, pose: at(O_CITY, cityOn) }).add({ name: 'sanctuary', grid: Y.sancColour, pose: at(O_CITY, cityOn) });
  S.add({ name: 'citadel', grid: K.world, pose: at(O_CIT, citOn) });
  const wrap = (f: typeof kai) => (s: number) => { const c = f(s); return { pl: c.pl, pose: c.pose, grounded: false, visible: c.visible }; };
  const chars: CharQA[] = [{ name: 'kai', at: wrap(kai) }, { name: 'juno', at: wrap(juno) }];
  return { from: T0, to: T1, cam: (s: number) => camera(s), cuts: CUTS, chars, words: [], solid: S, stats: { composeMs: Math.round(ms) } };
}
