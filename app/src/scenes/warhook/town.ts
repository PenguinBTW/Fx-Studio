// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// warhook world (PURE): a walled medieval town that has trained for war for 300 years. North curtain wall (the enemy
// side) with a gatehouse, the training square inside it, timber houses in red/gold colours, banners, weapon racks,
// and outside the wall a sunny, empty meadow to the horizon. Feet stand at G + 1. Facing north = yaw PI.
import { Grid } from '../../engine/voxel/core/grid';
import { B } from '../../engine/voxel/core/blocks';
import '../../engine/voxel/core/vanilla';
import { rng, hash2, fbm2 } from '../../engine/voxel/core/math';
import { house, roundTower, church, stall, well } from '../../engine/voxel/gen/buildings';
import { PALETTES, resolver } from '../../engine/voxel/gen/palette';
import { fillTerrain, scatter } from '../../engine/voxel/gen/terrain';
import { tree } from '../../engine/voxel/gen/trees';

export const G = 10;
/** north wall: z in [WZ0, WZ1], top walkway surface y = WTOP (feet at WTOP + 1) */
export const WZ0 = -62, WZ1 = -59, WTOP = G + 30, WX = 70;
/** tally field on the inner face (z = WZ1 + 1 plane), world x / y ranges */
export const TALLY = { x0: 10, x1: 66, y0: G + 1.6, y1: G + 29.6, z: WZ1 + 1.002 };
/** training square */
export const SQ = { x0: -26, x1: 26, z0: -52, z1: -14 };
/** drill crowd: 10 columns x 6 rows facing north */
export const CROWD = { cols: 10, rows: 6, x0: -11.25, z0: -40, dx: 2.5, dz: 2.5 };
/** kid + training dummy (shot A) */
export const KID = { x: 17.5, z: -24.5 }, DUMMY = { x: 16.1, z: -25.9 };
/** guard scratching the newest tally (shot D) and the two lookouts on the battlements (shot E) */
export const SCRATCHER = { x: 24.5, z: WZ1 + 1.75 };
export const LOOKOUTS = [{ x: -0.95, z: WZ0 + 1.5 }, { x: 1.45, z: WZ0 + 1.5 }];
export const SHEEP = { x: 6, z: -104 };


/** terrain: flat inside the walls + the near meadow; outside, a ridge in the north (the enemy hill) and two long side
 *  hills (where the flock grazes), far rolling hills behind. Pure. */
export const height = (x: number, z: number) => {
  if (z > WZ0 - 2) return G;
  const k = Math.min(1, Math.max(0, (-z - 110) / 30)), ridge = 15 * Math.exp(-(((z + 192) / 24) ** 2)) * k;
  const side = 13 * Math.exp(-(((Math.abs(x) - 128) / 26) ** 2)) * Math.min(1, Math.max(0, (-z - 95) / 40));
  const far = Math.max(0, (-z - 215) / 120);
  return G + Math.round(ridge + side + (fbm2(x * 0.012, z * 0.012, 4) - 0.35) * 22 * far * far + Math.max(0, -z - 225) * 0.1);
};
/** gate opening (empty cells): |x| <= 3, y <= G + 8 - max(0, |x| - 1) */
export const gateOpen = (x: number, y: number) => Math.abs(x) <= 3 && y <= G + 8 - Math.max(0, Math.abs(x) - 1);
/** Bram feeds his flock in the meadow north of the gate */
export const BRAM = { x: 11.5, z: -97.5 };
export const FLOCK: { x: number; z: number; yaw: number }[] = [
  { x: SHEEP.x, z: SHEEP.z, yaw: 1.15 }, { x: 9.2, z: -95.0, yaw: 2.2 }, { x: 13.8, z: -94.6, yaw: -2.6 }, { x: 8.4, z: -99.6, yaw: 1.6 },
  { x: 14.6, z: -100.2, yaw: -1.4 }, { x: 11.0, z: -101.8, yaw: 3.0 }, { x: 4.0, z: -100.5, yaw: 0.6 }, { x: 16.8, z: -97.0, yaw: -2.0 }, { x: 7.0, z: -93.4, yaw: 2.6 },
];
/** the enemy army on the ridge slope (facing the town, yaw 0) and the siege towers behind the front rows */
export const ARMY = { cols: 50, rows: 8, x0: -49, z0: -174, dx: 2, dz: 2 };
export const SIEGE = [{ x: -30, z: -181 }, { x: 2, z: -183 }, { x: 33, z: -181 }];
/** the square's comic set: bakery counter, catapult, cradle, chickens, the people on the wall */
export const BAKER = { x: -10.5, z: -18.6 }, COUNTER = { x0: -12, x1: -9, z: -20 };
export const CATAPULT = { x: 12, z: -46 }, LETTER_AT = { x: -32.97, y: G + 2.6, z: -49.5 };
export const CRADLE = { x: 21, z: -19 };
export const CHICKENS = { x0: -1.5, z: -16.4, n: 6, dx: 1.05 };
/** people on the wall stand in the crenel gaps (cells with x mod 3 == 2) so they are visible from outside */
export const WALLFOLK = { x0: 16.0, dx: 1.5, n: 26, z: WZ0 + 1.5 };
export const HORNER = { x: -21.5, z: WZ0 + 1.5 };

export function buildTown() {
  const g = new Grid('town'), r = rng(11), C = resolver(PALETTES.castle!, 4), M = resolver(PALETTES.medieval!, 6);
  fillTerrain(g, { rect: [-150, -330, 150, 80], height, biome: (x, z) => (z < WZ0 - 4 ? ((hash2(x >> 3, z >> 3, 3) < 0.35) ? 'flowers' : 'meadow') : 'meadow'), depth: 4 });
  // ---------------------------------------------------------------- paving: square, gate road, main street, road out of the gate
  const pave = (x0: number, z0: number, x1: number, z1: number) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) g.set(x, G, z, M('path', x, G, z)); };
  pave(SQ.x0, SQ.z0, SQ.x1, SQ.z1); pave(-4, WZ1, 4, SQ.z0); pave(-4, SQ.z1, 4, 78);
  for (let z = WZ0 - 1; z >= WZ0 - 40; z--) for (let x = -2; x <= 2; x++) if (hash2(x, z, 7) < 0.85 - (WZ0 - z) * 0.018) g.set(x, G, z, B.coarse_dirt!);
  // ---------------------------------------------------------------- the north curtain wall + gatehouse
  for (let x = -WX; x <= WX; x++) for (let z = WZ0; z <= WZ1; z++) for (let y = G - 2; y <= WTOP; y++) {
    if (gateOpen(x, y)) continue;
    const band = (y - G) % 8 === 0;
    g.set(x, y, z, band ? C('trim', x, y, z) : C('wall', x, y, z, { y0: G, yBias: 1 }));
  }
  for (let x = -WX; x <= WX; x++) { // crenellations on the outer edge + a low inner lip
    if (Math.abs(x) <= 4) { g.set(x, WTOP + 1, WZ0, B.spruce_planks!); continue; } // open lookout platform over the gate
    if (((x % 3) + 3) % 3 !== 2) { g.set(x, WTOP + 1, WZ0, C('wall', x, WTOP + 1, WZ0)); g.set(x, WTOP + 2, WZ0, C('trim', x, WTOP + 2, WZ0)); }
    if (Math.abs(x) > 6) g.set(x, WTOP + 1, WZ1, B.stone_bricks_slab!);
  }
  for (let x = -3; x <= 3; x++) for (let y = G + 1; y <= G + 9; y++) if (y >= G + 7 && Math.abs(x) <= 3) g.set(x, y, WZ0, B.iron_bars!); // raised portcullis teeth
  for (const sx of [-1, 1]) { roundTower(g, sx * 9, WZ0 + 1.5, G, 5.5, 37, { seed: 7 + sx }); roundTower(g, sx * WX, WZ0 + 1.5, G, 6, 34, { seed: 3 + sx }); }
  for (const sx of [-1, 1]) for (let z = WZ0; z <= 60; z++) for (let y = G - 1; y <= G + 18; y++) for (let k = 0; k < 3; k++) g.set(sx * (WX + k), y, z, C('wall', sx * (WX + k), y, z, { y0: G, yBias: 1 }));
  // torches + big red/gold banners on the inner face of the wall west of the gate (east half carries the tallies)
  for (let x = -62; x <= -14; x += 8) {
    for (let y = WTOP - 2; y >= WTOP - 13; y--) for (const dx of [0, 1]) { const stripe = y === WTOP - 5 || y === WTOP - 9; g.set(x + dx, y, WZ1 + 1, stripe ? B.yellow_wool! : B.red_wool!); }
    g.set(x, WTOP - 14, WZ1 + 1, B.yellow_wool!); g.set(x + 1, WTOP - 15, WZ1 + 1, B.yellow_wool!);
  }
  for (let x = -66; x <= 66; x += 12) if (Math.abs(x) > 6) g.set(x, G + 5, WZ1 + 1, B.lantern!);
  // the scratcher's corner: a lantern beside the newest mark, red/gold banners framing the tally wall
  g.set(Math.floor(SCRATCHER.x) + 1, G + 3, WZ1 + 1, B.lantern!);
  for (const bx of [Math.round(SCRATCHER.x) - 4, Math.round(SCRATCHER.x) + 5]) { for (let y = G + 7; y >= G + 3; y--) g.set(bx, y, WZ1 + 1, y === G + 5 ? B.yellow_wool! : B.red_wool!); g.set(bx, G + 2, WZ1 + 1, B.yellow_wool!); }
  // ---------------------------------------------------------------- houses around the square and down the street (red / gold town)
  let i = 0;
  const lot = (x0: number, z0: number, w: number, d: number, door: 0 | 1 | 2 | 3, floors = 2) => house(g, { x0, z0, x1: x0 + w, z1: z0 + d, y0: G, floors, style: ['medieval', 'medieval', 'cherry', 'medieval', 'nordic'][i++ % 5], seed: 31 + i * 7, door, lit: 0.3 });
  for (let z = -52; z < -14; z += 13) { lot(-44, z, 10, 9, 0, 2 + (i % 2)); lot(33, z, 10, 9, 1, 2 + ((i + 1) % 2)); }
  for (let x = -40; x < 30; x += 13) if (Math.abs(x + 5) > 7) lot(x, -6, 10, 9, 3, 2 + (i % 2));
  for (let z = 6; z < 70; z += 14) { lot(-20, z, 11, 10, 0, 3); lot(9, z, 11, 10, 1, 2 + (i % 2)); }
  church(g, 34, 14, 26, 11, G, { seed: 4 });
  // banners on the house fronts facing the square
  for (let z = -50; z < -16; z += 6) { for (const [x, dir] of [[-33, 1], [32, -1]] as const) for (let y = G + 9; y >= G + 5; y--) g.set(x + dir, y, z, (y === G + 7) ? B.yellow_wool! : B.red_wool!); }
  // ---------------------------------------------------------------- training square dressing: weapon racks, hay targets, barrels, stalls, well
  const rack = (x: number, z: number, along: 'x' | 'z') => { for (let k = 0; k < 5; k++) { const X = along === 'x' ? x + k : x, Z = along === 'z' ? z + k : z; g.set(X, G + 1, Z, B.spruce_slab!); if (k % 2 === 0) { g.set(X, G + 2, Z, B.iron_bars!); g.set(X, G + 3, Z, B.iron_bars!); } } };
  rack(-24, -50, 'x'); rack(-18, -50, 'x'); rack(14, -50, 'x'); rack(20, -50, 'x'); rack(-25, -36, 'z'); rack(25, -44, 'z');
  for (const [x, z] of [[-22, -18], [-19, -18], [22, -40], [23, -32]] as const) { g.set(x, G + 1, z, B.hay_block!); g.set(x, G + 2, z, B.target ?? B.hay_block!); }
  for (const [x, z] of [[-25, -16], [-25, -15], [-24, -16], [25, -16], [24, -15], [12, -16], [20, -18]] as const) g.set(x, G + 1, z, B.barrel!);
  stall(g, -14, -15, G + 1, 3, r, 'red'); stall(g, -7, -15, G + 1, 3, r, 'yellow'); stall(g, 6, -15, G + 1, 3, r, 'red');
  well(g, -20, -27, G);
  for (const [x, z] of [[-8, -50], [8, -50]] as const) { g.set(x, G + 1, z, B.campfire!); }
  // bakery counter (bread loaves on it; the dough is a separate prop that squashes)
  for (let x = COUNTER.x0; x <= COUNTER.x1; x++) g.set(x, G + 1, COUNTER.z, B.spruce_slab!);
  for (const x of [COUNTER.x0 - 1, COUNTER.x1 + 1]) g.set(x, G + 1, COUNTER.z, B.barrel!);
  // cradle frame under the window (the baby is a character)
  for (let x = CRADLE.x - 1; x <= CRADLE.x; x++) { g.set(x, G + 1, CRADLE.z, B.oak_slab!); }
  g.set(CRADLE.x - 2, G + 1, CRADLE.z, B.oak_fence!); g.set(CRADLE.x + 1, G + 1, CRADLE.z, B.oak_fence!);
    // ---------------------------------------------------------------- outside: trees far away, flowers, no enemy anywhere
  scatter(g, { rect: [-150, -330, 150, WZ0 - 3], height, biome: (x, z) => (hash2(x >> 3, z >> 3, 3) < 0.35 ? 'flowers' : 'meadow'), seed: 5, treeScale: 0, avoid: (x, z) => (Math.abs(x) < 3 && z > WZ0 - 40) || Math.hypot(x - SHEEP.x, z - SHEEP.z) < 3.2 || Math.hypot(x - BRAM.x, z - BRAM.z) < 7 || (Math.abs(x) < 3 && z < WZ0 && z > -80) || (Math.abs(x) < 64 && z < -150 && z > -196) || (Math.abs(x + 2) < 18 && z < -138 && z > -164) });
  for (let k = 0; k < 60; k++) { const x = Math.round((r() - 0.5) * 280), z = Math.round(-208 - r() * 115); if (Math.abs(x) < 20 && z > -230) continue; tree(g, r() < 0.7 ? 'oak' : 'birch', x, height(x, z) + 1, z, { size: 1.1 + r() * 0.5 }); }
  for (let k = 0; k < 10; k++) { const x = Math.round((r() < 0.5 ? -1 : 1) * (28 + r() * 40)), z = Math.round(-108 - r() * 28); tree(g, 'oak', x, height(x, z) + 1, z, { size: 1.0 + r() * 0.3 }); }
  scatter(g, { rect: [-68, -56, 68, 76], height, biome: () => 'meadow', seed: 9, treeScale: 0, plantScale: 0.5, avoid: (x, z) => (x >= SQ.x0 - 1 && x <= SQ.x1 + 1 && z >= SQ.z0 - 1 && z <= SQ.z1 + 1) || Math.abs(x) <= 5 });
  return g;
}

/** The hay training dummy (its own grid so it can wobble when hit): post, two hay bales, pumpkin head, plank arms. Origin = base centre. */
export function buildDummy() {
  const g = new Grid('dummy');
  g.set(0, 0, 0, B.oak_fence!); g.set(0, 1, 0, B.hay_block!); g.set(0, 2, 0, B.hay_block!); g.set(0, 3, 0, B.carved_pumpkin!, 3);
  g.set(-1, 2, 0, B.oak_fence!); g.set(1, 2, 0, B.oak_fence!);
  return g;
}
/** Sheep body and head (separate grids; head pivots at its neck). */
export function buildSheep() {
  const body = new Grid('sheep'), head = new Grid('sheep_head');
  for (let x = -1; x <= 1; x++) for (let y = 1; y <= 2; y++) for (let z = -2; z <= 1; z++) body.set(x, y, z, B.white_wool!);
  for (const [x, z] of [[-1, -2], [1, -2], [-1, 1], [1, 1]] as const) body.set(x, 0, z, B.brown_wool!);
  head.set(0, 0, 0, B.white_wool!); head.set(0, 0, -1, B.brown_wool!);
  return { body, head };
}

// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL

/** One gate leaf (cells relative to its hinge column at x = 0, extending toward +x when `dir` = 1). */
export function buildDoor(dir: 1 | -1) {
  const g = new Grid('door'), cols = dir > 0 ? [0, 1, 2, 3] : [0, 1, 2];
  for (const c of cols) { const X = dir > 0 ? -3 + c : 3 - c, top = G + 8 - Math.max(0, Math.abs(X) - 1); for (let y = G + 1; y <= top; y++) g.set(c, y - G - 1, 0, (y - G) % 3 === 0 ? B.polished_blackstone_bricks! : B.spruce_planks!); }
  return g;
}
/** Siege tower (origin = base centre): plank frame 7 x 7, 32 tall, ladders, a drawbridge on the front, wheels. */
export function buildSiege() {
  const g = new Grid('siege'), H = 32;
  for (let y = 0; y <= H; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) {
    const edge = Math.abs(x) === 3 || Math.abs(z) === 3, corner = Math.abs(x) === 3 && Math.abs(z) === 3;
    if (!edge) continue;
    if (corner) g.set(x, y, z, B.dark_oak_log ?? B.spruce_log!);
    else if (y % 5 === 0) g.set(x, y, z, B.dark_oak_planks!);
    else if (z === 3 || (hash2(x, y, z) < 0.7)) g.set(x, y, z, z === 3 && y > H - 7 ? B.spruce_planks! : B.spruce_planks!);
  }
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.abs(x) === 4 || Math.abs(z) === 4) if ((x + z) % 2 === 0) g.set(x, H + 1, z, B.dark_oak_planks!);
  for (const sx of [-4, 4]) for (const z of [-2, 2]) { g.set(sx, 0, z, B.black_wool!); g.set(sx, 1, z, B.black_wool!); }
  for (let y = H - 6; y <= H; y++) g.set(0, y, 4, B.black_wool!);
  return g;
}
