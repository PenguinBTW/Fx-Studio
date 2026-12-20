// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// DESK frame (PURE): the candle-lit writing desk the pop-up book lies on (ICE 13.75-17.2 s) and the rabbit-hole shaft
// under the page's heart-shaped hole (17.2-20.3 s). Three scales in one local frame (book centre = origin, desk top
// y = 0, units = village blocks): desk + bookshelf wall at x24 (one desk block = 24 units), props at x6 (stacked books,
// pillar candles, ink bottle + quill, lantern, sealed letter), the shaft at x1 (stone-brick well, floating books /
// shelves / lanterns, obsidian-rimmed nether portal at the bottom).
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { hash3, type V3 } from '../../../engine/voxel/core/math';
import { heartMask } from './village';
import './blocks';

export const DESK = { K: 24, P: 6, pageY: 8, bookW: 66, bookD: 46, hole: [0, 2] as [number, number], holeR: 27, holeS: 1.0, shaftBottom: -70 };
export interface DeskOut { desk: Grid; props: Grid; shaft: Grid; flames: V3[]; holeCells: Set<string> }

export function buildDesk(): DeskOut {
  const desk = new Grid('desk'), props = new Grid('props'), shaft = new Grid('shaft');
  const flames: V3[] = [];
  // ---- desk (x24): spruce top, bookshelf wall behind, floor
  for (let X = -10; X <= 9; X++) for (let Z = -6; Z <= 5; Z++) desk.set(X, -1, Z, hash3(X, 0, Z) < 0.5 ? B.dark_oak_planks! : B.spruce_planks!);
  for (let X = -10; X <= 9; X++) for (let Z = -6; Z <= 5; Z += 11) desk.set(X, -2, Z, B.dark_oak_log!, 1);
  for (let X = -16; X <= 15; X++) for (let Y = -4; Y <= 7; Y++) for (const Z of [-9]) desk.set(X, Y, Z, Y === -4 || Y === 7 || X % 5 === 0 ? B.dark_oak_planks! : B.bookshelf!);
  for (let X = -16; X <= 15; X++) for (let Z = -9; Z <= 9; Z++) desk.set(X, -5, Z, B.dark_oak_planks!);
  // ---- props (x6 -> unit = 6): pillar candle, book stacks, ink bottle + quill, lantern, letter
  const P = (x: number) => Math.round(x / DESK.P);
  const candle = (cx: number, cz: number, y0: number, h: number, col: 'red' | 'white' = 'red') => {
    for (let y = y0; y < y0 + h; y++) for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) if (!(Math.abs(x - cx) === 1 && Math.abs(z - cz) === 1)) props.set(x, y, z, col === 'red' ? (y === y0 + h - 1 && hash3(x, y, z) < 0.5 ? B.red_wool! : B.red_terracotta!) : B.white_concrete!);
    props.set(cx, y0 + h, cz, B.black_wool!); props.set(cx, y0 + h + 1, cz, B.fx_neon_orange!);
    flames.push([cx * DESK.P + 3, (y0 + h + 1.5) * DESK.P, cz * DESK.P + 3]);
  };
  const book = (x0: number, z0: number, y: number, w: number, d: number, col: string) => {
    for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) { const edge = x === x0 + w - 1 || z === z0; props.set(x, y, z, edge && x !== x0 ? B.white_concrete! : B[`${col}_wool`]!); }
  };
  // left stack: three books + two candles
  const lx = P(-118), lz = P(-6);
  book(lx - 4, lz - 4, P(1), 9, 8, 'blue'); book(lx - 4, lz - 4, P(1) + 1, 9, 8, 'brown'); book(lx - 3, lz - 3, P(1) + 2, 8, 7, 'light_blue');
  candle(lx, lz, P(1) + 3, 6); candle(lx + 5, lz + 7, 0, 9); candle(lx - 2, lz + 12, 0, 5);
  // right stack: red books + lantern (iron frame, glowing core)
  const rx = P(112), rz = P(-14);
  book(rx - 4, rz - 4, 0, 9, 9, 'red'); book(rx - 4, rz - 4, 1, 9, 9, 'red'); book(rx - 3, rz - 3, 2, 8, 8, 'orange');
  for (let y = 3; y < 10; y++) for (let x = rx - 2; x <= rx + 2; x++) for (let z = rz - 2; z <= rz + 2; z++) {
    const corner = Math.abs(x - rx) === 2 && Math.abs(z - rz) === 2, rim = y === 3 || y === 9;
    if (corner || rim) props.set(x, y, z, B.dark_iron!); else if (Math.abs(x - rx) < 2 && Math.abs(z - rz) < 2) props.set(x, y, z, B.shroomlight!); else props.set(x, y, z, B.glass!);
  }
  props.set(rx, 10, rz, B.chain!); flames.push([rx * DESK.P + 3, 6.5 * DESK.P, rz * DESK.P + 3]);
  candle(rx + 6, rz + 10, 0, 7); candle(rx - 6, rz + 16, 0, 4, 'white');
  // ink bottle + quill (front right)
  const ix = P(100), iz = P(30);
  for (let y = 0; y < 5; y++) for (let x = ix - 2; x <= ix + 2; x++) for (let z = iz - 2; z <= iz + 2; z++) { const r = Math.hypot(x - ix, z - iz); if (r > 2.3 - (y === 4 ? 1 : 0)) continue; props.set(x, y, z, y === 4 ? B.black_concrete! : r < 1.2 ? B.blue_concrete! : B.light_blue_stained_glass!); }
  for (let k = 0; k < 16; k++) { const x = ix - 1 + Math.round(k * 0.45), y = 4 + k, z = iz - Math.round(k * 0.2); props.set(x, y, z, k < 3 ? B.light_gray_concrete! : B.white_wool!); if (k > 4 && k < 14) { props.set(x - 1, y, z, B.white_wool!); if (k > 6 && k < 12) props.set(x + 1, y - 1, z, B.white_concrete!); } }
  // sealed letter (front left) with a red heart seal
  const ex = P(-96), ez = P(34);
  for (let x = ex - 7; x <= ex + 7; x++) for (let z = ez - 5; z <= ez + 5; z++) props.set(x, 0, z, B.white_wool!);
  for (const [x, y] of heartMask(4)) props.set(ex + x, 1, ez - 2 + y, B.red_concrete!);
  // ---- shaft (x1) under the heart hole on the right page
  const [hx, hz] = DESK.hole, R = DESK.holeR;
  const hm = heartMask(40), holeCells = new Set<string>();
  // heart footprint in xz (mask rows map to +z, heart top toward -z): centred on the spine
  for (const [x, y] of hm) holeCells.add(`${hx + Math.round(x * 1.15)},${hz - 20 + y}`);
  const inside = (x: number, y: number, z: number) => (y > -24 ? holeCells.has(`${x},${z}`) : Math.hypot(x + 0.5 - hx, (z + 0.5 - hz) * 1.15) < R);
  for (let y = DESK.pageY - 1; y >= DESK.shaftBottom - 2; y--) for (let x = hx - R - 6; x <= hx + R + 6; x++) for (let z = hz - R - 8; z <= hz + R + 6; z++) {
    if (inside(x, y, z)) continue;
    let near = false; for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (inside(x + dx!, y, z + dz!)) { near = true; break; }
    if (!near) continue;
    const v = hash3(x, y, z), band = ((y + 400) % 9) === 0;
    shaft.set(x, y, z, y >= -4 ? (hash3(x, y, z) < 0.5 ? B.paper! : B.white_concrete!) : y >= -8 ? B.smooth_quartz! : band ? B.chiseled_stone_bricks! : v < 0.3 ? B.mossy_stone_bricks! : v < 0.42 ? B.cracked_stone_bricks! : B.stone_bricks!);
  }
  // wall dressing: bookshelves, lanterns on chains, flower pots, vines; floating books + shelves
  for (let y = -14; y > DESK.shaftBottom + 6; y -= 7) for (let k = 0; k < 5; k++) {
    const a = hash3(y, k, 3) * Math.PI * 2, d = R - 0.6, x = Math.floor(hx + Math.cos(a) * d), z = Math.floor(hz + Math.sin(a) * d);
    const v = hash3(y, k, 4);
    if (v < 0.35) { for (let j = 0; j < 3; j++) shaft.put(x, y - j, z, B.bookshelf!); }
    else if (v < 0.55) { shaft.put(x, y, z, B.chain!); shaft.put(x, y - 1, z, B.lantern!); flames.push([x + 0.5, y - 0.5, z + 0.5]); }
    else if (v < 0.7) { for (let j = 0; j < 4; j++) shaft.put(x, y - j, z, B.vine!, 1); }
    else shaft.put(x, y, z, B.flower_pot!);
  }
  for (let i = 0; i < 26; i++) {
    const y = -20 - Math.floor(hash3(i, 1, 9) * 44), a = hash3(i, 2, 9) * Math.PI * 2, d = 4 + hash3(i, 3, 9) * (R - 7);
    const x = Math.floor(hx + Math.cos(a) * d), z = Math.floor(hz + Math.sin(a) * d), v = hash3(i, 4, 9);
    if (v < 0.4) shaft.set(x, y, z, B.bookshelf!); else if (v < 0.6) { shaft.set(x, y, z, B.red_wool!); shaft.set(x + 1, y, z, B.white_concrete!); } else if (v < 0.8) shaft.set(x, y, z, B.lantern!); else shaft.set(x, y, z, B.crafting_table!);
  }
  // portal: obsidian ring + horizontal portal disc
  for (let x = hx - R; x <= hx + R; x++) for (let z = hz - R; z <= hz + R; z++) {
    const d = Math.hypot(x + 0.5 - hx, z + 0.5 - hz);
    if (d < R - 3) shaft.set(x, DESK.shaftBottom, z, B.portal!); else if (d < R + 0.5) { shaft.set(x, DESK.shaftBottom, z, hash3(x, 0, z) < 0.25 ? B.crying_obsidian! : B.obsidian!); shaft.set(x, DESK.shaftBottom + 1, z, d > R - 1.5 ? B.obsidian! : 0); }
  }
  // carve the desk + floor where the shaft passes (desk blocks are 24 units)
  for (let X = Math.floor((hx - R - 6) / 24); X <= Math.floor((hx + R + 6) / 24); X++) for (let Z = Math.floor((hz - R - 8) / 24); Z <= Math.floor((hz + R + 6) / 24); Z++) for (let Y = -6; Y <= -1; Y++) desk.set(X, Y, Z, 0);
  return { desk, props, shaft, flames, holeCells };
}
