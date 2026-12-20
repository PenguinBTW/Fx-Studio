// Vanilla block library (names + shapes only; no Mojang art in the repo). Registers the MC block palette under
// vanilla names so builds can texture properly with 5-8 related blocks per surface: 16 colours x 9 kinds, 12 woods x
// 12 kinds, every stone family with stairs / slabs / walls, copper in 4 oxidation stages, ores, nether + end blocks,
// workstations and props, crops, flowers, corals, doors (lower / upper). Textures come from the imported pack
// (render/pack.ts); without it each missing texture gets a keyword-coloured procedural fallback.
import type { Tile } from './tiles';
import { hash3 } from './math';

export interface VanillaApi {
  defineBlock: (name: string, tiles: string | [string, string, string] | [string, string, string, string, string, string], o?: any) => number;
  B: Record<string, number>;
  TILES: { add: (name: string, paint: (t: Tile) => void, o?: { frames?: number }) => unknown; has: (name: string) => boolean };
  Shape: Record<string, number>; Pass: Record<string, number>; Tint: Record<string, number>; Sway: Record<string, number>;
  CONN_FENCE: number; CONN_WALL: number; CONN_PANE: number;
}
export const COLOURS = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'] as const;
export const WOODS = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'cherry', 'pale_oak'] as const;
const COL: Record<string, [number, number, number]> = {
  white: [233, 236, 236], orange: [240, 118, 19], magenta: [189, 68, 179], light_blue: [58, 175, 217], yellow: [248, 197, 39], lime: [112, 185, 25], pink: [237, 141, 172], gray: [62, 68, 71],
  light_gray: [142, 142, 134], cyan: [21, 137, 145], purple: [121, 42, 172], blue: [53, 57, 157], brown: [114, 71, 40], green: [84, 109, 27], red: [161, 39, 34], black: [20, 21, 25],
  oak: [162, 130, 78], spruce: [114, 84, 48], birch: [192, 175, 121], jungle: [160, 115, 80], acacia: [168, 90, 50], dark_oak: [66, 43, 20], mangrove: [117, 54, 48], cherry: [226, 178, 172], pale_oak: [228, 217, 216],
  crimson: [101, 48, 70], warped: [43, 104, 99], bamboo: [194, 173, 80], stone: [125, 125, 125], deepslate: [80, 80, 82], tuff: [108, 109, 102], granite: [149, 103, 85], diorite: [188, 188, 188],
  andesite: [136, 136, 136], blackstone: [42, 36, 41], basalt: [80, 81, 86], quartz: [235, 229, 222], prismarine: [99, 156, 151], purpur: [169, 125, 169], end: [219, 222, 158], copper: [192, 107, 79],
  exposed: [161, 125, 103], weathered: [108, 153, 110], oxidized: [82, 162, 132], sand: [219, 207, 163], red_sand: [190, 102, 33], mud: [60, 57, 61], nether: [97, 38, 38], ice: [145, 183, 253],
  gold: [246, 208, 61], iron: [220, 220, 220], diamond: [98, 237, 228], emerald: [42, 203, 87], lapis: [30, 67, 140], redstone: [175, 24, 5], coal: [16, 15, 15], amethyst: [133, 97, 191],
};
const guess = (n: string): [number, number, number] => { for (const k of Object.keys(COL).sort((a, b) => b.length - a.length)) if (n.includes(k)) return COL[k]!; return [128, 128, 128]; };

export function registerVanilla(A: VanillaApi) {
  const { defineBlock: D, B, Shape: S, Pass: P, Tint: T, Sway: W } = A;
  const tex = (n: string, frames = 1) => { if (!A.TILES.has(n)) { const c = guess(n); A.TILES.add(n, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = 0.86 + hash3(x, y, n.length * 31 + n.charCodeAt(0)) * 0.24; t.set(x, y, [c[0] * k, c[1] * k, c[2] * k]); } }, { frames }); } return n; };
  const cube = (n: string, t: string | [string, string, string] = n, o: any = {}) => { if (B[n] !== undefined) return; const tt = typeof t === 'string' ? tex(t) : (t.map((x) => tex(x)) as [string, string, string]); D(n, tt, o); };
  const fam = (n: string, t: string, o: { stairs?: boolean; slab?: boolean; wall?: boolean } = { stairs: true, slab: true }) => {
    cube(n, t);
    if (o.stairs && B[`${n}_stairs`] === undefined) D(`${n}_stairs`, tex(t), { shape: S.Stair });
    if (o.slab && B[`${n}_slab`] === undefined) D(`${n}_slab`, tex(t), { shape: S.Slab });
    if (o.wall && B[`${n}_wall`] === undefined) D(`${n}_wall`, tex(t), { shape: S.Wall, connect: A.CONN_WALL });
  };
  // ---- colours
  for (const c of COLOURS) {
    cube(`${c}_wool`); cube(`${c}_concrete`); cube(`${c}_concrete_powder`); cube(`${c}_terracotta`); cube(`${c}_glazed_terracotta`); cube(`${c}_shulker_box`);
    if (B[`${c}_stained_glass`] === undefined) D(`${c}_stained_glass`, tex(`${c}_stained_glass`), { pass: P.Translucent, opaque: false, selfCull: true });
    if (B[`${c}_stained_glass_pane`] === undefined) D(`${c}_stained_glass_pane`, tex(`${c}_stained_glass`), { shape: S.Pane, pass: P.Translucent, opaque: false, connect: A.CONN_PANE });
    if (B[`${c}_carpet`] === undefined) D(`${c}_carpet`, tex(`${c}_wool`), { shape: S.Flat, height: 1, pass: P.Cutout, opaque: false, solid: false });
    if (B[`${c}_candle`] === undefined) D(`${c}_candle`, tex(`${c}_candle`), { shape: S.Candle, pass: P.Cutout, opaque: false, light: 9 });
  }
  cube('terracotta');
  // ---- woods
  const leafTint = new Set(['oak', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'spruce', 'birch']);
  for (const w of WOODS) {
    fam(`${w}_planks`, `${w}_planks`, { stairs: false, slab: false });
    cube(`${w}_log`, [`${w}_log_top`, `${w}_log_top`, `${w}_log`]); cube(`stripped_${w}_log`, [`stripped_${w}_log_top`, `stripped_${w}_log_top`, `stripped_${w}_log`]);
    cube(`${w}_wood`, `${w}_log`); cube(`stripped_${w}_wood`, `stripped_${w}_log`);
    if (B[`${w}_stairs`] === undefined) D(`${w}_stairs`, tex(`${w}_planks`), { shape: S.Stair });
    if (B[`${w}_slab`] === undefined) D(`${w}_slab`, tex(`${w}_planks`), { shape: S.Slab });
    if (B[`${w}_fence`] === undefined) D(`${w}_fence`, tex(`${w}_planks`), { shape: S.Fence, connect: A.CONN_FENCE });
    if (B[`${w}_fence_gate`] === undefined) D(`${w}_fence_gate`, tex(`${w}_planks`), { shape: S.Fence, connect: A.CONN_FENCE });
    if (B[`${w}_trapdoor`] === undefined) D(`${w}_trapdoor`, tex(`${w}_trapdoor`), { shape: S.Trapdoor, pass: P.Cutout, opaque: false });
    D(`${w}_door_lower`, tex(`${w}_door_bottom`), { shape: S.Trapdoor, pass: P.Cutout, opaque: false });
    D(`${w}_door_upper`, tex(`${w}_door_top`), { shape: S.Trapdoor, pass: P.Cutout, opaque: false });
    if (B[`${w}_leaves`] === undefined) D(`${w}_leaves`, tex(`${w}_leaves`), { pass: P.Cutout, opaque: false, tint: leafTint.has(w) ? T.Foliage : T.None, sway: W.Leaves, fancy: true });
    if (B[`${w}_sapling`] === undefined && w !== 'mangrove') D(`${w}_sapling`, tex(`${w}_sapling`), { shape: S.Cross, pass: P.Cutout, opaque: false, sway: W.Plant });
  }
  for (const w of ['crimson', 'warped']) { cube(`${w}_planks`); cube(`${w}_stem`, [`${w}_stem_top`, `${w}_stem_top`, `${w}_stem`]); D(`${w}_stairs`, tex(`${w}_planks`), { shape: S.Stair }); D(`${w}_slab`, tex(`${w}_planks`), { shape: S.Slab }); D(`${w}_fence`, tex(`${w}_planks`), { shape: S.Fence, connect: A.CONN_FENCE }); D(`${w}_trapdoor`, tex(`${w}_trapdoor`), { shape: S.Trapdoor, pass: P.Cutout, opaque: false }); D(`${w}_door_lower`, tex(`${w}_door_bottom`), { shape: S.Trapdoor, pass: P.Cutout, opaque: false }); D(`${w}_door_upper`, tex(`${w}_door_top`), { shape: S.Trapdoor, pass: P.Cutout, opaque: false }); cube(`${w}_wart_block`, w === 'crimson' ? 'nether_wart_block' : 'warped_wart_block'); D(`${w}_fungus`, tex(`${w}_fungus`), { shape: S.Cross, pass: P.Cutout, opaque: false }); D(`${w}_roots`, tex(`${w}_roots`), { shape: S.Cross, pass: P.Cutout, opaque: false, sway: W.Plant }); }
  cube('bamboo_planks'); cube('bamboo_mosaic'); D('bamboo_mosaic_slab', tex('bamboo_mosaic'), { shape: S.Slab }); cube('bamboo_block', ['bamboo_block_top', 'bamboo_block_top', 'bamboo_block']);
  for (const w of ['flowering_azalea_leaves', 'azalea_leaves']) if (B[w] === undefined) D(w, tex(w), { pass: P.Cutout, opaque: false, sway: W.Leaves, fancy: true });
  // ---- stone families
  for (const n of ['stone', 'cobblestone', 'mossy_cobblestone', 'stone_bricks', 'mossy_stone_bricks', 'granite', 'polished_granite', 'diorite', 'polished_diorite', 'andesite', 'polished_andesite', 'cobbled_deepslate', 'polished_deepslate', 'deepslate_bricks', 'deepslate_tiles', 'tuff', 'polished_tuff', 'tuff_bricks', 'bricks', 'mud_bricks', 'sandstone', 'smooth_sandstone', 'red_sandstone', 'smooth_red_sandstone', 'blackstone', 'polished_blackstone', 'polished_blackstone_bricks', 'nether_bricks', 'red_nether_bricks', 'end_stone_bricks', 'prismarine', 'prismarine_bricks', 'dark_prismarine', 'purpur_block', 'quartz_block', 'smooth_quartz', 'cut_copper', 'exposed_cut_copper', 'weathered_cut_copper', 'oxidized_cut_copper', 'resin_bricks']) {
    const t = n === 'smooth_sandstone' ? 'sandstone_top' : n === 'smooth_red_sandstone' ? 'red_sandstone_top' : n === 'sandstone' ? 'sandstone' : n === 'quartz_block' ? 'quartz_block_side' : n === 'smooth_quartz' ? 'quartz_block_bottom' : n === 'purpur_block' ? 'purpur_block' : n;
    fam(n, t, { stairs: true, slab: true, wall: /cobble|bricks|granite|diorite|andesite|tuff|blackstone|sandstone|prismarine|deepslate|mud/.test(n) && !/polished_andesite|polished_granite|polished_diorite|smooth/.test(n) });
  }
  for (const n of ['smooth_stone', 'cracked_stone_bricks', 'chiseled_stone_bricks', 'deepslate', 'cracked_deepslate_bricks', 'cracked_deepslate_tiles', 'chiseled_deepslate', 'chiseled_tuff', 'chiseled_tuff_bricks', 'calcite', 'dripstone_block', 'mud', 'packed_mud', 'cut_sandstone', 'chiseled_sandstone', 'cut_red_sandstone', 'chiseled_red_sandstone', 'gilded_blackstone', 'chiseled_polished_blackstone', 'cracked_polished_blackstone_bricks', 'smooth_basalt', 'netherrack', 'chiseled_nether_bricks', 'cracked_nether_bricks', 'end_stone', 'quartz_bricks', 'chiseled_quartz_block', 'obsidian', 'crying_obsidian', 'amethyst_block', 'budding_amethyst', 'copper_block', 'exposed_copper', 'weathered_copper', 'oxidized_copper', 'chiseled_copper', 'exposed_chiseled_copper', 'weathered_chiseled_copper', 'oxidized_chiseled_copper', 'packed_ice', 'blue_ice', 'snow_block', 'clay', 'gravel', 'sand', 'red_sand', 'dirt', 'coarse_dirt', 'rooted_dirt', 'moss_block', 'pale_moss_block', 'mud', 'honeycomb_block', 'bone_block', 'sculk', 'iron_block', 'gold_block', 'diamond_block', 'emerald_block', 'lapis_block', 'redstone_block', 'coal_block', 'raw_iron_block', 'raw_gold_block', 'raw_copper_block', 'netherite_block', 'coal_ore', 'iron_ore', 'gold_ore', 'diamond_ore', 'emerald_ore', 'lapis_ore', 'redstone_ore', 'copper_ore', 'deepslate_coal_ore', 'deepslate_iron_ore', 'deepslate_gold_ore', 'deepslate_diamond_ore', 'deepslate_emerald_ore', 'deepslate_lapis_ore', 'deepslate_redstone_ore', 'deepslate_copper_ore', 'nether_gold_ore', 'nether_quartz_ore', 'soul_sand', 'soul_soil', 'magma', 'sponge', 'wet_sponge', 'slime_block', 'note_block', 'target_side', 'mushroom_stem', 'red_mushroom_block', 'brown_mushroom_block', 'dried_kelp_side', 'ochre_froglight_side', 'verdant_froglight_side', 'pearlescent_froglight_side', 'tube_coral_block', 'brain_coral_block', 'bubble_coral_block', 'fire_coral_block', 'horn_coral_block', 'resin_block'])
    cube(n === 'deepslate' ? 'deepslate' : n.replace(/_side$/, ''), n === 'deepslate' ? ['deepslate_top', 'deepslate_top', 'deepslate'] : n, /froglight|magma/.test(n) ? { light: 15, emissive: true } : {});
  cube('basalt', ['basalt_top', 'basalt_top', 'basalt_side']); cube('polished_basalt', ['polished_basalt_top', 'polished_basalt_top', 'polished_basalt_side']); cube('quartz_pillar', ['quartz_pillar_top', 'quartz_pillar_top', 'quartz_pillar']); cube('purpur_pillar', ['purpur_pillar_top', 'purpur_pillar_top', 'purpur_pillar']);
  cube('mycelium', ['mycelium_top', 'dirt', 'mycelium_side']); cube('podzol', ['podzol_top', 'dirt', 'podzol_side']); cube('hay_block', ['hay_block_top', 'hay_block_top', 'hay_block_side']); cube('melon', ['melon_top', 'melon_top', 'melon_side']);
  cube('bookshelf', ['oak_planks', 'oak_planks', 'bookshelf']); cube('crafting_table', ['crafting_table_top', 'oak_planks', 'crafting_table_front']); cube('cartography_table', ['cartography_table_top', 'dark_oak_planks', 'cartography_table_side1']); cube('fletching_table', ['fletching_table_top', 'birch_planks', 'fletching_table_front']); cube('smithing_table', ['smithing_table_top', 'smithing_table_bottom', 'smithing_table_front']); cube('loom', ['loom_top', 'loom_bottom', 'loom_side']);
  D('furnace', [tex('furnace_side'), tex('furnace_side'), tex('furnace_top'), tex('furnace_top'), tex('furnace_front'), tex('furnace_side')]);
  D('smoker', [tex('smoker_side'), tex('smoker_side'), tex('smoker_top'), tex('smoker_bottom'), tex('smoker_front'), tex('smoker_side')]);
  D('blast_furnace', [tex('blast_furnace_side'), tex('blast_furnace_side'), tex('blast_furnace_top'), tex('blast_furnace_top'), tex('blast_furnace_front'), tex('blast_furnace_side')]);
  D('jack_o_lantern', [tex('pumpkin_side'), tex('pumpkin_side'), tex('pumpkin_top'), tex('pumpkin_top'), tex('jack_o_lantern'), tex('pumpkin_side')], { light: 15, emissive: true });
  D('carved_pumpkin', [tex('pumpkin_side'), tex('pumpkin_side'), tex('pumpkin_top'), tex('pumpkin_top'), tex('carved_pumpkin'), tex('pumpkin_side')]);
  D('beehive', [tex('beehive_side'), tex('beehive_side'), tex('beehive_end'), tex('beehive_end'), tex('beehive_front'), tex('beehive_side')]);
  cube('composter', ['composter_top', 'composter_bottom', 'composter_side']); cube('jukebox', ['jukebox_top', 'jukebox_side', 'jukebox_side']); cube('redstone_lamp_on', 'redstone_lamp_on', { light: 15, emissive: true }); cube('glass'); cube('tinted_glass', 'tinted_glass');
  if (B.glass_pane_v === undefined) D('glass_pane_v', tex('glass'), { shape: S.Pane, pass: P.Cutout, opaque: false, connect: A.CONN_PANE });
  D('iron_bars', tex('iron_bars'), { shape: S.Pane, pass: P.Cutout, opaque: false, connect: A.CONN_PANE });
  D('ladder', tex('ladder'), { shape: S.Vine, pass: P.Cutout, opaque: false });
  D('cobweb', tex('cobweb'), { shape: S.Cross, pass: P.Cutout, opaque: false });
  D('scaffolding', ['scaffolding_top', 'scaffolding_bottom', 'scaffolding_side'].map((x) => tex(x)) as [string, string, string], { pass: P.Cutout, opaque: false });
  D('ice', tex('ice'), { pass: P.Translucent, opaque: false, selfCull: true });
  D('honey_block', tex('honey_block_side'), { pass: P.Translucent, opaque: false, selfCull: true });
  D('soul_lantern', tex('soul_lantern'), { shape: S.Lantern, pass: P.Cutout, opaque: false, light: 10, emissive: true });
  D('soul_torch', tex('soul_torch'), { shape: S.Torch, pass: P.Cutout, opaque: false, light: 10, emissive: true });
  // ---- plants, crops, corals
  for (const n of ['wither_rose', 'torchflower', 'cactus_flower', 'open_eyeblossom', 'closed_eyeblossom', 'wildflowers', 'spore_blossom', 'nether_sprouts', 'twisting_vines', 'weeping_vines', 'wheat_stage7', 'carrots_stage3', 'potatoes_stage3', 'beetroots_stage3', 'sugar_cane', 'bamboo_stalk', 'seagrass', 'kelp', 'tube_coral', 'brain_coral', 'bubble_coral', 'fire_coral', 'horn_coral', 'tube_coral_fan', 'brain_coral_fan', 'bubble_coral_fan', 'fire_coral_fan', 'horn_coral_fan', 'large_fern_top', 'large_fern_bottom', 'lilac_top', 'lilac_bottom', 'peony_top', 'peony_bottom', 'rose_bush_top', 'rose_bush_bottom', 'sunflower_bottom', 'tall_seagrass_top', 'tall_seagrass_bottom', 'mangrove_propagule', 'firefly_bush', 'bush', 'short_dry_grass', 'tall_dry_grass'])
    if (B[n] === undefined) D(n, tex(n, /kelp|seagrass/.test(n) ? 1 : 1), { shape: S.Cross, pass: P.Cutout, opaque: false, solid: false, sway: W.Plant, tint: /large_fern|sugar_cane|bush$|seagrass/.test(n) && !/rose_bush/.test(n) ? T.Grass : T.None, light: /torchflower|firefly/.test(n) ? 6 : 0 });
  if (B.cactus === undefined) D('cactus', [tex('cactus_top'), tex('cactus_bottom'), tex('cactus_side')]);
  if (B.pumpkin === undefined) cube('pumpkin', ['pumpkin_top', 'pumpkin_top', 'pumpkin_side']);
  if (B.flower_pot === undefined) D('flower_pot', tex('flower_pot'), { shape: S.Candle, pass: P.Cutout, opaque: false });
  for (const n of ['mangrove_roots']) D(n, tex(n), { pass: P.Cutout, opaque: false });
}
