// Optional texture pack (browser): when app/public/<base>/index.json exists (vanilla textures imported from the
// user's own client jar by scripts/mc_textures.py, gitignored, personal use only) every procedural tile whose name
// maps to a pack texture is replaced in the atlas layers — animated strips resampled to the tile's frame count,
// emissive maps derived for light-emitting blocks. Missing pack = procedural tiles, nothing else changes.
import { TILES, TS, bleed } from '../core/tiles';

/** our tile name -> vanilla texture name (when they differ). */
export const PACK_ALIAS: Record<string, string> = {
  cobble: 'cobblestone', mossy_cobble: 'mossy_cobblestone', grass_top: 'grass_block_top', grass_side: 'grass_block_side', snowy_grass_side: 'grass_block_snow',
  water: 'water_still', lava: 'lava_still', portal: 'nether_portal', path: 'dirt_path_top', path_side: 'dirt_path_side', podzol_top: 'podzol_top',
  tulip_red: 'red_tulip', tulip_orange: 'orange_tulip', tulip_white: 'white_tulip', tulip_pink: 'pink_tulip', smooth_stone: 'smooth_stone',
  polished_andesite: 'polished_andesite', deepslate_tiles: 'deepslate_tiles', slate_roof: 'deepslate_tiles', clay_tile_roof: 'bricks', hay_top: 'hay_block_top', hay_side: 'hay_block_side',
  pumpkin_side: 'pumpkin_side', pumpkin_top: 'pumpkin_top', snow: 'snow', snow_layer: 'snow', iron_trapdoor: 'iron_trapdoor', crate: 'barrel_side', sweet_berry_bush: 'sweet_berry_bush_stage3',
  cave_vines_lit: 'cave_vines_lit', glow_lichen: 'glow_lichen', moss_carpet: 'moss_block', dripstone: 'pointed_dripstone_down_tip', smooth_sandstone: 'sandstone_top', mud_bricks: 'mud_bricks',
  quartz_bricks: 'quartz_bricks', chiseled_bricks: 'chiseled_stone_bricks', polished_deepslate: 'polished_deepslate', barrel_side: 'barrel_side', barrel_top: 'barrel_top',
};
const FULL_EMISSIVE = new Set(['glowstone', 'sea_lantern', 'shroomlight', 'lava_still', 'nether_portal', 'jack_o_lantern', 'redstone_lamp_on', 'ochre_froglight_side', 'verdant_froglight_side', 'pearlescent_froglight_side']);
/** vanilla ships these greyscale (biome-tinted in game): bake a foliage colour into the tile. */
const GREY_TINT: Record<string, [number, number, number]> = {
  oak_leaves: [0.36, 0.66, 0.2], spruce_leaves: [0.36, 0.6, 0.3], birch_leaves: [0.5, 0.65, 0.33], jungle_leaves: [0.3, 0.75, 0.16], acacia_leaves: [0.5, 0.66, 0.2],
  dark_oak_leaves: [0.28, 0.56, 0.16], mangrove_leaves: [0.42, 0.66, 0.14], lily_pad: [0.13, 0.5, 0.19],
};
const tryNames = (n: string) => [PACK_ALIAS[n], n, n.replace(/_glass$/, '_stained_glass'), n.replace(/^(\w+)_tulip$/, '$1_tulip'), n.replace(/_top$/, ''), n + '_side'].filter(Boolean) as string[];

export interface PackStats { replaced: number; total: number }
/** Overwrite atlas layer data (RGBA) for tiles found in the pack. Returns stats (replaced 0 if no pack). */
export async function applyPack(albedo: Uint8Array, emis: Uint8Array, base = 'mcpack'): Promise<PackStats> {
  let index: { blocks: Record<string, { frames: number }> };
  try { const r = await fetch(`${base}/index.json`); if (!r.ok) return { replaced: 0, total: 0 }; index = await r.json(); } catch { return { replaced: 0, total: 0 }; }
  const cv = new OffscreenCanvas(TS, TS * 64), c = cv.getContext('2d', { willReadFrequently: true })!;
  let overlay: Uint8ClampedArray | null = null;
  if (index.blocks.grass_block_side_overlay) { const ob = await createImageBitmap(await (await fetch(`${base}/block/grass_block_side_overlay.png`)).blob()); const oc = new OffscreenCanvas(TS, TS).getContext('2d', { willReadFrequently: true })!; oc.drawImage(ob, 0, 0); overlay = oc.getImageData(0, 0, TS, TS).data; }
  let replaced = 0;
  await Promise.all(TILES.specs.map(async (s) => {
    const vn = tryNames(s.name).find((n) => index.blocks[n]); if (!vn) return;
    try {
      const bmp = await createImageBitmap(await (await fetch(`${base}/block/${vn}.png`)).blob());
      const frames = Math.max(1, Math.floor(bmp.height / TS));
      for (let f = 0; f < s.frames; f++) {
        const src = Math.floor((f * frames) / s.frames);
        c.clearRect(0, 0, TS, TS); c.drawImage(bmp, 0, src * TS, TS, TS, 0, 0, TS, TS);
        const px = c.getImageData(0, 0, TS, TS).data, off = (s.layer + f) * TS * TS * 4;
        const hadEm = (() => { for (let i = 3; i < TS * TS * 4; i += 4) if (emis[off + i]) return true; return false; })();
        const gt = GREY_TINT[vn]; if (gt && px[0] === px[1] && px[1] === px[2]) for (let i = 0; i < TS * TS * 4; i += 4) { px[i] = px[i]! * gt[0]; px[i + 1] = px[i + 1]! * gt[1]; px[i + 2] = px[i + 2]! * gt[2]; }
        for (let i = 0; i < TS * TS * 4; i++) albedo[off + i] = px[i]!;
        if (vn === 'grass_block_side' && overlay) for (let i = 0; i < TS * TS; i++) { const a = overlay[i * 4 + 3]! / 255; if (a < 0.5) continue; for (let k = 0; k < 3; k++) albedo[off + i * 4 + k] = Math.min(255, overlay[i * 4 + k]! * [0.55, 0.78, 0.33][k]!); }
        bleed(albedo.subarray(off, off + TS * TS * 4));
        if (hadEm || FULL_EMISSIVE.has(vn)) for (let i = 0; i < TS * TS; i++) { const r = px[i * 4]!, g = px[i * 4 + 1]!, b = px[i * 4 + 2]!, l = 0.3 * r + 0.59 * g + 0.11 * b, on = FULL_EMISSIVE.has(vn) || l > 150; emis[off + i * 4] = on ? r : 0; emis[off + i * 4 + 1] = on ? g : 0; emis[off + i * 4 + 2] = on ? b : 0; emis[off + i * 4 + 3] = on ? 255 : 0; }
      }
      replaced++;
    } catch { /* keep procedural */ }
  }));
  return { replaced, total: TILES.specs.length };
}
