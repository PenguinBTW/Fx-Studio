// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// THE MEADOW + ITS MATCH-SWAPS (PURE, local coords around the landing spot, y 0 = ground top): a round floating meadow (grass, moss,
// clover-dense flowers, a few cherry saplings at the rim, a soft cliff edge) with a big heart outline of pink + orange flowers where
// they land; chunky block letters PINK / and / ORANGE / SKIES that rise out of the grass around them on their onsets. Two swap
// variants with the same footprint and the same heart: a pastel ball pit (24.42) and a toy-block floor (24.90).
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { hash3, fbm2, type V3 } from '../../../engine/voxel/core/math';
import { voxelText, type Font } from '../../icefairy/lib/vfont';
import '../../mcgoldenhour/sets/blocks';

export const MEAD_R = 46;
/** horizontal heart outline (top-down), tip toward +z (the camera's screen-down when it looks down with screen-up = -z) */
export function inHeartRing(x: number, z: number, k = 1.15, w = 1.6) {
  let best = 1e9; for (let i = 0; i <= 160; i++) { const t = (i / 160) * Math.PI * 2, hx = 16 * Math.sin(t) ** 3 * k, hz = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k + 3 * k; best = Math.min(best, Math.hypot(x - hx, z - hz)); }
  return best < w;
}
export interface LetterCell { p: V3; id: number; t: number; set: 0 | 1 }
export interface MeadowOut { meadow: Grid; pit: Grid; toys: Grid; letters: LetterCell[]; box: Grid; stamp: Map<string, number>; BX: number; BH: number }

export function buildMeadow(F: { round: Font }): MeadowOut {
  const meadow = new Grid('meadow'), pit = new Grid('ballpit'), toys = new Grid('toyfloor');
  const flowers = [B.pink_tulip ?? B.tulip_pink!, B.orange_tulip ?? B.tulip_pink!, B.allium!, B.oxeye_daisy!, B.azure_bluet!, B.dandelion ?? B.oxeye_daisy!, B.poppy ?? B.tulip_pink!, B.cornflower ?? B.allium!];
  const ringIds = [B.pink_concrete ?? B.pink_wool!, B.orange_concrete ?? B.orange_wool!];
  for (let x = -MEAD_R - 4; x <= MEAD_R + 4; x++) for (let z = -MEAD_R - 4; z <= MEAD_R + 4; z++) {
    const d = Math.hypot(x, z) + fbm2(x * 0.08, z * 0.08, 4) * 6; if (d > MEAD_R) continue;
    const ring = inHeartRing(x, z, 0.85, 1.4), edge = d > MEAD_R - 3;
    // the floating island: dirt underside tapering down (visible in the swoop), grass top
    const depth = Math.round((1 - d / MEAD_R) * 18 + 3); for (let y = -depth; y < 0; y++) meadow.set(x, y, z, y > -3 ? B.dirt! : hash3(x, y, z) < 0.3 ? B.stone! : B.dirt!);
    meadow.set(x, 0, z, hash3(x, z, 1) < 0.12 ? B.moss_block! : B.grass_green!);
    if (ring) { meadow.set(x, 1, z, (x + z) & 1 ? B.peony_bottom ?? flowers[0]! : flowers[(x + z * 3) & 1]!); meadow.set(x, 0, z, ringIds[(x + z) & 1]!); }
    else if (!edge && Math.hypot(x, z - 1) > 4.5) { const r = hash3(x, z, 2); if (r < 0.34) meadow.set(x, 1, z, flowers[Math.floor(hash3(x, z, 3) * flowers.length)]!); else if (r < 0.56) meadow.set(x, 1, z, B.short_grass!); else if (r < 0.6) meadow.set(x, 1, z, B.pink_petals!); }
    // swap variants share the footprint: ball pit (pastel balls 2 deep) and toy-block floor (checker + scattered blocks)
    pit.set(x, 0, z, ring ? B.gh_toy_red! : [B.gh_toy_pink!, B.gh_toy_yellow!, B.gh_toy_blue!, B.gh_toy_green!, B.gh_toy_orange!, B.gh_toy_white!][Math.floor(hash3(x, z, 5) * 6)]!);
    if (!ring && hash3(x, z, 6) < 0.22 && Math.hypot(x, z - 1) > 4) pit.set(x, 1, z, [B.gh_toy_pink!, B.gh_toy_yellow!, B.gh_toy_blue!, B.gh_toy_white!][Math.floor(hash3(x, z, 7) * 4)]!);
    toys.set(x, 0, z, ring ? B.gh_toy_red! : ((x >> 2) + (z >> 2)) & 1 ? B.gh_toy_white! : B.gh_toy_blue!);
    if (!ring && hash3(x, z, 8) < 0.025 && Math.hypot(x, z) > 12) for (let y = 1; y <= 1 + Math.floor(hash3(x, z, 9) * 3); y++) toys.set(x, y, z, [B.gh_toy_red!, B.gh_toy_yellow!, B.gh_toy_green!, B.gh_toy_purple!][Math.floor(hash3(x, y, z) * 4)]!);
  }
  // cherry saplings near the rim (only on the meadow)
  for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.3, r = MEAD_R - 8, x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r); if (Math.abs(z) < 14) continue; for (let y = 1; y <= 4; y++) meadow.set(x, y, z, B.cherry_log ?? B.oak_log!); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let y = 4; y <= 6; y++) if (Math.abs(dx) + Math.abs(dz) + Math.abs(y - 5) < 4) meadow.put(x + dx, y, z + dz, B.gh_blossom ?? B.pink_wool!); }
  // chunky block letters around them, rising out of the grass on their onsets (top-down reading: +x right, -z up)
  const letters: LetterCell[] = [];
  const word = (txt: string, size: number, cz: number, cx: number, t: number, id: number, h = 2, bold = 0.5, set: 0 | 1 = 0) => {
    const vt = voxelText(F.round, txt, size, { letterSpacing: 0.1, bold }); const x0 = Math.round(cx - vt.width / 2);
    for (const [x, y, gi] of vt.cells) for (let yy = 1; yy <= h; yy++) letters.push({ p: [x0 + x, yy, cz - y], id: yy === h ? id : B.white_concrete ?? B.white_wool!, t: t + gi * 0.035, set });
    if (set) { const S = new Set(vt.cells.map((c) => `${c[0]},${c[1]}`)), seen = new Set<string>(); for (const [x, y, gi] of vt.cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const k = `${x + dx!},${y + dy!}`; if (S.has(k) || seen.has(k)) continue; seen.add(k); letters.push({ p: [x0 + x + dx!, 1, cz - y - dy!], id: B.white_concrete ?? B.white_wool!, t: t + gi * 0.035, set }); } }
  };
  word('PINK', 8, -12, 0, 23.55, B.pink_concrete ?? B.pink_wool!, 2); word('and', 6, -3, 11, 23.70, B.white_concrete ?? B.white_wool!, 1, 1.0);
  word('ORANGE', 7, 9, 0, 23.96, B.orange_concrete ?? B.orange_wool!, 2); word('SKIES', 8, 17, 0, 24.09, B.light_blue_concrete ?? B.light_blue_wool!, 2);
  // on the toy floors: feelin' / super / childish as toy blocks
  word("feelin'", 7, -12, 0, 24.51, B.magenta_concrete ?? B.pink_concrete!, 2, 0.6, 1); word('super', 8, 9, 0, 24.69, B.orange_concrete ?? B.orange_wool!, 3, 0.6, 1); word('childish', 7, 18, 0, 25.02, B.blue_concrete ?? B.blue_wool!, 3, 0.6, 1);
  const box = new Grid('toybox'), BX = 50, BH = 34, stamp = new Map<string, number>();
  for (let x = -BX; x <= BX; x++) for (let z = -BX; z <= BX; z++) { const edge = Math.abs(x) >= BX - 1 || Math.abs(z) >= BX - 1; if (!edge) { box.set(x, -1, z, B.gh_toy_white!); continue; } for (let y = -2; y <= BH; y++) box.set(x, y, z, y >= BH - 1 ? B.gh_toy_yellow! : (Math.abs(x) >= BX - 1 && Math.abs(z) >= BX - 1) ? B.gh_toy_yellow! : B.gh_toy_red!); }
  for (let x = -BX; x <= BX; x++) for (let y = -3; y <= 0; y++) for (let z = -BX; z <= BX; z++) if (y < -1) box.set(x, y, z, B.gh_toy_red!);
  const lines: [string, number, number][] = [['NO', 24, 25.48], ['DONALD', 13, 25.64], ['GLOVER', 2, 25.95]];
  for (const [txt, y0, t] of lines) { const vt = voxelText(F.round, txt, txt === 'NO' ? 10 : 9, { letterSpacing: 0.1, bold: 0.5 }); const x0 = Math.round(-vt.width / 2); for (const [x, y, gi] of vt.cells) { const X = x0 + x, Y = y0 + y; box.set(X, Y, BX + 1, B.white_concrete ?? B.white_wool!); stamp.set(`${X},${Y}`, t + gi * 0.04); } }
  return { meadow, pit, toys, letters, box, stamp, BX, BH };
}
