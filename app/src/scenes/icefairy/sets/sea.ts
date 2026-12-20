// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// REEF + POND frames (PURE), ICE "Fairy" 32.0-40.7 s.
//  O  underwater reef: sand floor with gravel / prismarine rocks, coral blocks + coral plants + fans, kelp columns,
//     sea pickles, seagrass; the water surface sheet overhead (y = 34).
//  P/Q night pond in a lush cave: a round pool, mossy banks, dark-oak trunks, glow-berry curtains, "thrill" in mossy
//     cobblestone letters on the far bank (TTF voxels), lily pads.
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { hash3, fbm2, rng } from '../../../engine/voxel/core/math';
import { tree } from '../../../engine/voxel/gen/trees';
import { voxelText, type Font } from '../lib/vfont';
import './blocks';

export const REEF = { surface: 34 };
export const POND = { water: 0, r: 9 };
export interface SeaOut { reef: Grid; surface: Grid; pond: Grid; thrill: Grid }

export function buildSea(sans: Font): SeaOut {
  const reef = new Grid('reef'), surface = new Grid('surface'), pond = new Grid('pond'), thrill = new Grid('thrill');
  const r = rng(5);
  // ---- reef
  const H = (x: number, z: number) => Math.floor(fbm2(x / 14, z / 14, 2, 3) * 6) - 2;
  for (let x = -60; x <= 60; x++) for (let z = -60; z <= 60; z++) {
    const h = H(x, z); for (let y = h - 3; y <= h; y++) reef.set(x, y, z, y === h ? (hash3(x, y, z) < 0.12 ? B.gravel! : B.sand!) : B.sandstone!);
    const v = hash3(x, z, 3), y = h + 1, rock = fbm2(x / 9, z / 9, 8, 2);
    if (rock > 0.66) { const rh = Math.floor((rock - 0.66) * 30); for (let k = 0; k < rh; k++) reef.set(x, y + k, z, k === rh - 1 && v < 0.5 ? B.dark_prismarine! : hash3(x, k, z) < 0.5 ? B.prismarine! : B.stone!); continue; }
    const coral = fbm2(x / 6 + 10, z / 6, 9, 2);
    if (coral > 0.55) {
      const kinds = ['tube', 'brain', 'bubble', 'fire', 'horn'], k = kinds[Math.floor(hash3(x >> 2, 0, z >> 2) * 5)]!;
      const ch = Math.floor((coral - 0.55) * 14); for (let j = 0; j < ch; j++) reef.set(x, y + j, z, B[`${k}_coral_block`]!);
      if (v < 0.5) reef.set(x, y + ch, z, B[`${k}_coral${hash3(x, z, 7) < 0.4 ? '_fan' : ''}`]!);
    } else if (v < 0.06) { const L = 4 + Math.floor(hash3(x, z, 4) * 16); for (let j = 0; j < L; j++) reef.set(x, y + j, z, B.kelp!); }
    else if (v < 0.2) reef.set(x, y, z, B.seagrass!);
    else if (v < 0.23) reef.set(x, y, z, B.sea_pickle!);
  }
  for (let x = -70; x <= 70; x++) for (let z = -70; z <= 70; z++) surface.set(x, REEF.surface, z, hash3(x, 0, z) < 0.5 ? B.light_blue_stained_glass! : B.white_stained_glass!);
  void r;
  // ---- pond (night lush cave)
  const P = POND;
  for (let x = -40; x <= 40; x++) for (let z = -40; z <= 30; z++) {
    const d = Math.hypot(x, (z + 2) * 1.2), bank = d < P.r ? -3 : Math.min(4, Math.floor((d - P.r) / 3)) + (fbm2(x / 5, z / 5, 4, 2) > 0.6 ? 1 : 0);
    for (let y = -6; y <= bank; y++) pond.set(x, y, z, y === bank ? (d < P.r ? B.clay! : hash3(x, y, z) < 0.6 ? B.moss_block! : B.grass!) : y > bank - 3 ? B.dirt! : B.deepslate!);
    if (d < P.r) { for (let y = bank + 1; y <= 0; y++) pond.set(x, y, z, B.water!); if (hash3(x, z, 2) < 0.04 && d < P.r - 1) pond.set(x, 1, z, B.lily_pad!); continue; }
    const v = hash3(x, z, 5);
    if (v < 0.25) pond.set(x, bank + 1, z, B.moss_carpet!); else if (v < 0.4) pond.set(x, bank + 1, z, B.short_grass!); else if (v < 0.45) pond.set(x, bank + 1, z, B.fern!); else if (v < 0.48) pond.set(x, bank + 1, z, [B.azure_bluet!, B.lily_of_the_valley!, B.blue_orchid!][Math.floor(hash3(x, z, 6) * 3)]!);
  }
  // cave walls + ceiling around (dark), glow berry curtains, dark oak trunks
  for (let x = -44; x <= 44; x++) for (let z = -44; z <= 34; z++) {
    const d = Math.hypot(x / 40, (z + 5) / 36); if (d < 0.92) { for (let y = 26 + Math.floor(fbm2(x / 8, z / 8, 6, 2) * 8); y <= 34; y++) pond.set(x, y, z, hash3(x, y, z) < 0.3 ? B.moss_block! : B.deepslate!); continue; }
    for (let y = -6; y <= 34; y++) pond.set(x, y, z, hash3(x, y, z) < 0.25 ? B.moss_block! : B.deepslate!);
  }
  for (let x = -36; x <= 36; x++) for (let z = -38; z <= 28; z++) {
    let ceil = 0; for (let y = 22; y <= 34; y++) if (pond.get(x, y, z)) { ceil = y; break; } if (!ceil || pond.get(x, ceil - 1, z)) continue;
    if (hash3(x, z, 8) < 0.07) { const L = 4 + Math.floor(hash3(x, z, 9) * 18); for (let k = 1; k <= L && !pond.get(x, ceil - k, z); k++) pond.set(x, ceil - k, z, k === L ? B.cave_vines_lit! : k % 3 === 0 ? B.cave_vines_plant_lit! : B.cave_vines_plant!); }
  }
  for (const [x, z] of [[-18, -8], [17, -10], [-22, 8], [21, 6], [-10, -22], [11, -24]] as [number, number][]) { let y = 0; while (pond.get(x, y + 1, z) && y < 10) y++; tree(pond, 'dark_oak', x, y + 1, z, { size: 1.3, seed: x * 3 + z }); }
  // "thrill" in mossy cobblestone on the far bank (z = -16)
  const v = voxelText(sans, 'thrill', 6, { letterSpacing: 0.08 }), ox = -Math.round(v.width / 2);
  for (const [cx, cy] of v.cells) for (let d = 0; d < 2; d++) thrill.set(ox + cx, 2 + cy, -17 - d, hash3(cx, cy, d) < 0.45 ? B.mossy_cobblestone! : hash3(cx, cy, d) < 0.7 ? B.mossy_stone_bricks! : B.moss_block!);
  return { reef, surface, pond, thrill };
}
