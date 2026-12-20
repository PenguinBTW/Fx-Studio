// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// BEDROOM (PURE, frame O_ROOM): her room late at night, built for the opening macro + tilt to the corkboard. Plaster walls with a
// birch wainscot, dark-oak floor with a patterned rug, spruce ceiling beams; the desk on the back wall (record player spot, lamp,
// plants, mug); a corkboard frame above it (the board + polaroids are meshes, fx/corkboard.ts); a window with curtains onto a
// night town; the bed with a quilt on the left (foreground depth); shelves with books, vinyl crates and plants on the right;
// posters; a guitar against the bed. Fine props (record player body, mug, lamp) are a second grid at 1/8 scale.
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { hash3, rng, type V3 } from '../../../engine/voxel/core/math';
import '../../mcgoldenhour/sets/blocks';

export const ROOM = { x0: -8, x1: 8, z0: -6, z1: 7, h: 8 };
export const DESK = { x0: -3, x1: 4, z0: -5, z1: -4, top: 2.5 };
export const RECORD: V3 = [2.35, DESK.top + 0.26, -4.55];
export const LAMP_AT: V3 = [-2.3, DESK.top + 1.4, -4.7];
export const WINDOW = { x0: 4, x1: 7, y0: 3, y1: 6 };
export const BOARD = { x0: -2.4, x1: 2.4, y0: 3.15, y1: 5.85, z: -5.92 };
/** fine prop grid: 1 cell = 1/8 block, origin at FINE_O */
export const FINE = 1 / 8;
export const FINE_O: V3 = [1.6, DESK.top, -5.05];

export interface RoomOut { room: Grid; outside: Grid; fine: Grid; bulbs: V3[] }

export function buildBedroom(): RoomOut {
  const g = new Grid('bedroom'), out = new Grid('night_town'), fine = new Grid('room_fine'), R = rng(21);
  const { x0, x1, z0, z1, h } = ROOM;
  // floor + rug
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) g.set(x, 0, z, (x + z * 3) % 7 === 0 ? B.dark_oak_planks! : B.spruce_planks!);
  for (let x = -4; x <= 3; x++) for (let z = -2; z <= 3; z++) { const edge = x === -4 || x === 3 || z === -2 || z === 3, d = (Math.abs(x + 0.5) + Math.abs(z - 0.5)) | 0; g.set(x, 1, z, edge ? B.orange_carpet! : d % 3 === 0 ? B.pink_carpet! : d % 3 === 1 ? B.white_carpet! : B.magenta_carpet!); }
  // walls: birch wainscot (y 1-2), plaster above, a trim line at y 3
  const wall = (x: number, y: number, z: number) => g.set(x, y, z, y <= 2 ? B.birch_planks! : y === 3 ? B.stripped_birch_log ?? B.birch_planks! : (hash3(x, y, z) < 0.08 ? B.white_concrete_powder ?? B.white_terracotta! : B.white_terracotta!));
  for (let x = x0; x <= x1; x++) for (let y = 1; y < h; y++) { wall(x, y, z0 - 1); wall(x, y, z1 + 1); }
  for (let z = z0; z <= z1; z++) for (let y = 1; y < h; y++) { wall(x0 - 1, y, z); wall(x1 + 1, y, z); }
  // ceiling + beams
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) g.set(x, h, z, (x & 3) === 0 ? B.dark_oak_log ?? B.spruce_log! : B.spruce_planks!);
  // window (cut + frame + panes + sill + curtains)
  const { x0: wx0, x1: wx1, y0: wy0, y1: wy1 } = WINDOW;
  for (let x = wx0; x <= wx1; x++) for (let y = wy0; y <= wy1; y++) g.set(x, y, z0 - 1, x === wx0 || x === wx1 || y === wy0 || y === wy1 ? B.spruce_planks! : x === ((wx0 + wx1) >> 1) ? B.spruce_fence ?? B.spruce_planks! : B.glass_pane!);
  for (let x = wx0 - 1; x <= wx1 + 1; x++) g.set(x, wy0 - 1, z0, B.spruce_slab ?? B.spruce_planks!);
  for (const cx of [wx0 - 1, wx1 + 1]) for (let y = wy0 - 1; y <= wy1 + 1; y++) g.set(cx, y, z0, y % 2 ? B.pink_wool! : B.magenta_wool ?? B.pink_wool!);
  // desk: legs + top + a drawer block, a stool
  const { x0: dx0, x1: dx1, z0: dz0, z1: dz1 } = DESK;
  for (let x = dx0; x <= dx1; x++) for (let z = dz0; z <= dz1; z++) g.set(x, 2, z, B.spruce_slab ?? B.spruce_planks!);
  for (const [x, z] of [[dx0, dz0], [dx0, dz1], [dx1, dz0], [dx1, dz1]] as [number, number][]) g.set(x, 1, z, B.spruce_fence ?? B.spruce_planks!);
  g.set(-1, 1, dz0, B.chiseled_bookshelf ?? B.bookshelf!); g.set(0, 1, dz0, B.barrel ?? B.spruce_planks!);
  // plants on the desk + floor, a hanging vine
  for (const [x, z, p] of [[dx0, dz0, B.azalea], [dx1, dz0, B.fern], [-6, 6, B.flowering_azalea ?? B.azalea], [7, 6, B.fern]] as [number, number, number | undefined][]) { const y = x === dx0 || x === dx1 ? 3 : 1; g.set(x, y, z, B.flower_pot ?? B.terracotta!); if (p) g.set(x, y + 1, z, p); }
  // shelves on the right wall: books, vinyl crates, plants, a lava lamp glow
  for (let z = -4; z <= 4; z++) for (const y of [2, 4, 6]) { g.set(x1, y, z, B.spruce_slab ?? B.spruce_planks!); if (y < 6 && hash3(z, y, 1) < 0.7) g.set(x1, y + 1, z, hash3(z, y, 2) < 0.6 ? B.bookshelf! : B.chiseled_bookshelf ?? B.bookshelf!); }
  g.set(x1, 7, -3, B.potted_fern ?? B.fern!); g.set(x1, 7, 2, B.vine ?? B.fern!); g.set(x1, 5, 0, B.sea_lantern ?? B.glowstone!);
  for (let z = 1; z <= 4; z++) for (let y = 1; y <= 1; y++) g.set(x1, y, z, B.barrel ?? B.spruce_planks!);
  // the bed (left, foreground at the camera start): oak frame, white sheet, peach/pink quilt pattern, two pillows
  for (let x = -7; x <= -4; x++) for (let z = -5; z <= 1; z++) { g.set(x, 1, z, B.oak_planks!); const quilt = z > -4; g.set(x, 2, z, !quilt ? B.white_wool! : ((x + z) & 1) ? B.pink_wool! : B.white_wool!); }
  for (const x of [-7, -6, -5, -4]) g.set(x, 3, -5, x < -5 ? B.white_wool! : B.light_gray_wool ?? B.white_wool!);
  for (let x = -7; x <= -4; x++) g.set(x, 3, -6 + 0, B.oak_planks!);
  for (let x = -7; x <= -4; x++) for (const y of [3, 4]) g.set(x, y, z0 - 1, B.oak_planks!);
  // a guitar against the bed + sneakers (simple block props at the fine grid below)
  // corkboard frame (spruce) on the back wall
  const bx0 = Math.floor(BOARD.x0) - 1, bx1 = Math.ceil(BOARD.x1);
  for (let x = bx0; x <= bx1; x++) for (const y of [3, 6]) g.set(x, y, z0, B.spruce_slab ?? B.spruce_planks!);
  // fairy-light hooks along the top of the back wall
  const bulbs: V3[] = [];
  for (let k = 0; k <= 30; k++) { const u = k / 30, x = x0 + 0.5 + u * (x1 - x0 - 1), sag = Math.sin(((u * 3) % 1) * Math.PI) * 0.55; bulbs.push([x, 7.3 - sag, z0 - 0.3]); }
  // ---------------------------------------------------------------- the night town outside the window (rooftops with lit windows)
  for (let k = 0; k < 70; k++) {
    const cx = Math.round(-30 + R() * 70), cz = Math.round(-16 - R() * 50), w = 3 + Math.floor(R() * 4), d = 3 + Math.floor(R() * 4), ht = 4 + Math.floor(R() * 9), y0 = -4 - Math.floor((-cz - 16) * 0.05);
    const wallB = [B.gh_stucco_peach!, B.gh_stucco_white!, B.gh_stucco_pink!, B.gh_stucco_blue!, B.gh_stucco_yellow!][k % 5]!;
    for (let x = cx; x < cx + w; x++) for (let z = cz; z < cz + d; z++) for (let y = y0; y <= y0 + ht; y++) { const edge = x === cx || x === cx + w - 1 || z === cz || z === cz + d - 1; if (!edge && y < y0 + ht) continue; out.set(x, y, z, y === y0 + ht ? B.clay_tile_roof! : (y % 2 === 0 && (x + z) % 2 === 0 && hash3(x, y, z) < 0.55 ? B.window_warm! : wallB)); }
  }
  for (let x = -40; x <= 50; x++) for (let z = -70; z <= -14; z++) out.set(x, -6, z, B.dark_oak_planks ?? B.stone!);
  // ---------------------------------------------------------------- fine props (1/8 block): record player body, sleeve stand, mug, lamp
  // record player: walnut plinth 11 x 2 x 9 with a brushed top plate, feet, a speaker grille front
  for (let x = 0; x < 11; x++) for (let z = 0; z < 9; z++) for (let y = 0; y < 2; y++) fine.set(x, y, z, y === 1 ? (x === 0 || x === 10 || z === 0 || z === 8 ? B.dark_oak_planks! : B.gray_concrete ?? B.stone!) : B.dark_oak_planks!);
  for (let x = 1; x < 10; x += 2) fine.set(x, 0, 9, B.black_wool!);
  // mug (left of the record player) with steam later
  for (let y = 0; y < 3; y++) for (let x = -6; x <= -4; x++) for (let z = 3; z <= 5; z++) if (!(x === -5 && z === 4 && y > 0)) fine.set(x, y, z, B.white_concrete ?? B.white_wool!);
  fine.set(-3, 1, 4, B.white_concrete ?? B.white_wool!);
  // desk lamp (left end of the desk): base, arm, shade
  const lx = Math.round((LAMP_AT[0] - FINE_O[0]) / FINE), lz = Math.round((LAMP_AT[2] - FINE_O[2]) / FINE);
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) fine.set(lx + x, 0, lz + z, B.black_concrete ?? B.black_wool!);
  for (let y = 1; y <= 8; y++) fine.set(lx, y, lz, B.black_concrete ?? B.black_wool!);
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) for (let y = 9; y <= 11; y++) if (Math.abs(x) + Math.abs(z) <= 3 - (y - 9)) fine.set(lx + x, y, lz + z, y === 9 ? B.gh_lamp ?? B.glowstone! : B.orange_concrete ?? B.orange_wool!);
  // stacked books on the desk
  // (no books on the desk: the toy box stands there at the end)
  return { room: g, outside: out, fine, bulbs };
}
