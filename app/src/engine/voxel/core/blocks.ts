// Block registry: block id -> shape, per-face tiles (texture-array layers), render pass, collision, light emission,
// tint / sway / emissive flags. Pure TS. Ids fit in 12 bits; a 4-bit state (facing, half, axis) rides in the grid
// cell. The default palette covers the MC grammar (cubes, slabs, stairs, fences, walls, panes, plants, carpets,
// petals, vines, torches, lanterns, chains, candles, water, glass); projects add their own with defineBlock().
import { TILES, DYE_NAMES, WOODS, type C3 } from './tiles';
import { registerVanilla } from './vanilla';

export const Shape = { Cube: 0, Slab: 1, Stair: 2, Fence: 3, Wall: 4, Pane: 5, Cross: 6, Flat: 7, Vine: 8, Torch: 9, Lantern: 10, Chain: 11, Candle: 12, Water: 13, Trapdoor: 14 } as const;
export type Shape = (typeof Shape)[keyof typeof Shape];
export const Pass = { Opaque: 0, Cutout: 1, Translucent: 2 } as const;
export type Pass = (typeof Pass)[keyof typeof Pass];
export const Tint = { None: 0, Grass: 1, Foliage: 2, Water: 3 } as const;
export type Tint = (typeof Tint)[keyof typeof Tint];
export const Sway = { None: 0, Leaves: 1, Plant: 2, Water: 3 } as const;
export type Sway = (typeof Sway)[keyof typeof Sway];
/** Face order used everywhere: +x, -x, +y, -y, +z, -z. */
export const FACE_N: [number, number, number][] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

export interface BlockDef {
  id: number; name: string; shape: Shape;
  /** Texture-array layer per face (+x,-x,+y,-y,+z,-z) and the tile's frame count (animated tiles). */
  tiles: number[]; frames: number[];
  /** Full cube that hides neighbour faces, casts AO and stops light. */
  opaque: boolean;
  /** Collides (characters, camera, lyric QA). */
  solid: boolean;
  pass: Pass;
  /** Emitted block light 0..15 (flood fill). */
  light: number;
  tint: Tint; sway: Sway;
  /** Tiles carry emissive pixels. */
  emissive: boolean;
  /** Leaves: keep faces between same-id neighbours. */
  fancy: boolean;
  /** Glass / water: cull faces between same-id neighbours. */
  selfCull: boolean;
  /** Connection group for fences / walls / panes (0 = none). */
  connect: number;
  /** Height in px (16 = full) for flat / layer / water shapes; also the collision height. */
  height: number;
  /** Average sRGB colour 0..1 (mosaics, particles, debris tint). */
  color: C3;
}

export const BLOCKS: BlockDef[] = [];
export const B: Record<string, number> = {};
let version = 0;
export const blocksVersion = () => version;

type Six = [string, string, string, string, string, string];
export interface BlockOpts { shape?: Shape; opaque?: boolean; solid?: boolean; pass?: Pass; light?: number; tint?: Tint; sway?: Sway; emissive?: boolean; fancy?: boolean; selfCull?: boolean; connect?: number; height?: number }
/**
 * Register a block. `tiles`: one tile for all faces, [top, bottom, side], or six (+x,-x,+y,-y,+z,-z).
 * Defaults: cube shape, opaque + solid + opaque pass.
 */
export function defineBlock(name: string, tiles: string | [string, string, string] | Six, o: BlockOpts = {}): number {
  const tl: string[] = typeof tiles === 'string' ? [tiles, tiles, tiles, tiles, tiles, tiles] : tiles.length === 3 ? [tiles[2], tiles[2], tiles[0], tiles[1], tiles[2], tiles[2]] : tiles;
  const shape = o.shape ?? Shape.Cube;
  const isCube = shape === Shape.Cube;
  const pass = o.pass ?? Pass.Opaque;
  const def: BlockDef = {
    id: 0, name, shape,
    tiles: tl.map((n) => TILES.layer(n)), frames: tl.map((n) => TILES.frames(n)),
    opaque: o.opaque ?? (isCube && pass === Pass.Opaque),
    solid: o.solid ?? !(shape === Shape.Cross || shape === Shape.Vine || shape === Shape.Water || shape === Shape.Torch || shape === Shape.Chain || (shape === Shape.Flat && (o.height ?? 1) < 2)),
    pass, light: o.light ?? 0, tint: o.tint ?? Tint.None, sway: o.sway ?? Sway.None,
    emissive: o.emissive ?? false, fancy: o.fancy ?? false, selfCull: o.selfCull ?? false, connect: o.connect ?? 0,
    height: o.height ?? (shape === Shape.Slab ? 8 : shape === Shape.Water ? 14 : 16),
    color: [0.5, 0.5, 0.5],
  };
  const ex = B[name];
  if (ex !== undefined) { def.id = ex; BLOCKS[ex] = def; }
  else { def.id = BLOCKS.length; if (def.id >= 4096) throw new Error('voxel block ids exhausted (4096)'); B[name] = def.id; BLOCKS.push(def); }
  version++;
  return def.id;
}
/** Average colours need painted tiles: computed lazily on first request. */
let colorVersion = -1;
export function blockColor(id: number): C3 {
  if (colorVersion !== version) { for (const b of BLOCKS) { const L = b.tiles[2]!, S = b.tiles[0]!; const a = TILES.color(L), s = TILES.color(S); b.color = [(a[0] + s[0] * 2) / 3, (a[1] + s[1] * 2) / 3, (a[2] + s[2] * 2) / 3]; } colorVersion = version; }
  return BLOCKS[id]!.color;
}
export const isOpaque = (id: number) => id !== 0 && BLOCKS[id]!.opaque;
export const isSolid = (id: number) => id !== 0 && BLOCKS[id]!.solid;
export function blockId(name: string) { const id = B[name]; if (id === undefined) throw new Error(`voxel block '${name}' not registered`); return id; }

/** Fast lookup tables for the mesher / light / QA (rebuilt when the registry changes). */
export interface BlockTables { opaque: Uint8Array; solid: Uint8Array; light: Uint8Array; shape: Uint8Array; pass: Uint8Array; connect: Uint8Array; height: Uint8Array; selfCull: Uint8Array; fancy: Uint8Array }
let tables: BlockTables | null = null, tablesVersion = -1;
export function blockTables(): BlockTables {
  if (tables && tablesVersion === version) return tables;
  const n = BLOCKS.length, mk = () => new Uint8Array(4096);
  const t: BlockTables = { opaque: mk(), solid: mk(), light: mk(), shape: mk(), pass: mk(), connect: mk(), height: mk(), selfCull: mk(), fancy: mk() };
  for (let i = 1; i < n; i++) { const b = BLOCKS[i]!; t.opaque[i] = b.opaque ? 1 : 0; t.solid[i] = b.solid ? 1 : 0; t.light[i] = b.light; t.shape[i] = b.shape; t.pass[i] = b.pass; t.connect[i] = b.connect; t.height[i] = b.height; t.selfCull[i] = b.selfCull ? 1 : 0; t.fancy[i] = b.fancy ? 1 : 0; }
  tablesVersion = version; return (tables = t);
}

// state bits (4): stairs: facing 0..3 (+x,-x,+z,-z -> ascending toward), bit 2 upside-down. slab: bit 0 top half.
// logs/pillars: axis 0 y, 1 x, 2 z. vines: attached face 0..3 (+x,-x,+z,-z). lantern: bit 0 hanging.
export const STATE = { up: 4, top: 1, axisX: 1, axisZ: 2, hanging: 1, open: 4, trapTop: 8 } as const;
// trapdoors: bits 0-1 hinge side (+x,-x,+z,-z) when open, bit 2 open, bit 3 top half when closed.
export const FACING = { px: 0, nx: 1, pz: 2, nz: 3 } as const;

// ---------------------------------------------------------------- default palette
defineBlock('air', 'stone', { opaque: false, solid: false });
const CONN_FENCE = 1, CONN_WALL = 2, CONN_PANE = 3;
const cubes = ['stone', 'cobble', 'mossy_cobble', 'stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'chiseled_stone', 'smooth_stone', 'andesite', 'polished_andesite', 'granite', 'diorite', 'calcite',
  'deepslate', 'deepslate_bricks', 'deepslate_tiles', 'blackstone', 'polished_blackstone_bricks', 'dirt', 'coarse_dirt', 'gravel', 'sand', 'red_sand', 'clay', 'mud', 'mud_bricks', 'bricks', 'snow', 'ice', 'packed_ice', 'moss_block',
  'obsidian', 'prismarine', 'prismarine_bricks', 'dark_prismarine', 'gold_block', 'iron_block', 'dark_iron', 'copper_block', 'cut_copper', 'oxidized_copper', 'cut_sandstone', 'asphalt', 'asphalt_line', 'sidewalk',
  'clay_tile_roof', 'slate_roof', 'paper', 'black', 'banner_red', 'note_block', 'deco_stone', 'deco_stone_dark', 'deco_pier', 'deco_gold', 'deco_window', 'deco_crown', 'deco_spire', 'window_dark'];
for (const n of cubes) defineBlock(n, n);
defineBlock('amethyst', 'amethyst');
defineBlock('crying_obsidian', 'crying_obsidian', { emissive: true, light: 8 });
defineBlock('sandstone', ['sandstone_top', 'sandstone_top', 'sandstone']);
defineBlock('grass', ['grass_top', 'dirt', 'grass_side'], { tint: Tint.Grass });
defineBlock('grass_green', ['grass_top_green', 'dirt', 'grass_side']);
defineBlock('snowy_grass', ['snow', 'dirt', 'snow_side']);
defineBlock('podzol', ['podzol_top', 'dirt', 'dirt']);
defineBlock('path', ['path_top', 'dirt', 'dirt'], { height: 15 });
defineBlock('hay', ['hay_top', 'hay_top', 'hay_side']);
defineBlock('pumpkin', ['pumpkin_side', 'pumpkin_side', 'pumpkin_side']);
defineBlock('bookshelf', ['oak_planks', 'oak_planks', 'bookshelf']);
for (const w of Object.keys(WOODS)) {
  defineBlock(`${w}_planks`, `${w}_planks`);
  defineBlock(`${w}_log`, [`${w}_log_top`, `${w}_log_top`, `${w}_log`]);
  defineBlock(`${w}_leaves`, `${w}_leaves`, { pass: Pass.Cutout, opaque: false, fancy: true, sway: Sway.Leaves });
  defineBlock(`${w}_slab`, `${w}_planks`, { shape: Shape.Slab });
  defineBlock(`${w}_stairs`, `${w}_planks`, { shape: Shape.Stair });
  defineBlock(`${w}_fence`, `${w}_planks`, { shape: Shape.Fence, connect: CONN_FENCE });
}
defineBlock('azalea_leaves', 'azalea_leaves', { pass: Pass.Cutout, opaque: false, fancy: true, sway: Sway.Leaves });
for (const n of ['stone', 'cobble', 'stone_bricks', 'smooth_stone', 'bricks', 'deepslate_bricks', 'polished_blackstone_bricks', 'prismarine_bricks', 'mud_bricks', 'deco_stone', 'deco_stone_dark', 'cut_sandstone', 'sidewalk', 'clay_tile_roof', 'slate_roof', 'deco_gold', 'gold_block', 'sandstone_top']) {
  defineBlock(`${n}_slab`, n, { shape: Shape.Slab });
  defineBlock(`${n}_stairs`, n, { shape: Shape.Stair });
}
for (const n of ['cobble', 'stone_bricks', 'mossy_cobble', 'bricks', 'deepslate_bricks', 'deco_stone']) defineBlock(`${n}_wall`, n, { shape: Shape.Wall, connect: CONN_WALL });
defineBlock('dark_iron_fence', 'dark_iron', { shape: Shape.Fence, connect: CONN_FENCE });
for (const d of DYE_NAMES) {
  defineBlock(`${d}_wool`, `${d}_wool`);
  defineBlock(`${d}_concrete`, `${d}_concrete`);
  defineBlock(`${d}_terracotta`, `${d}_terracotta`);
  defineBlock(`${d}_glass`, `${d}_glass`, { pass: Pass.Translucent, opaque: false, selfCull: true });
  defineBlock(`${d}_pane`, `${d}_glass`, { shape: Shape.Pane, pass: Pass.Translucent, opaque: false, connect: CONN_PANE });
  defineBlock(`${d}_carpet`, `${d}_wool`, { shape: Shape.Flat, height: 1, solid: false });
}
defineBlock('glass', 'glass', { pass: Pass.Translucent, opaque: false, selfCull: true });
defineBlock('glass_pane', 'glass', { shape: Shape.Pane, pass: Pass.Translucent, opaque: false, connect: CONN_PANE });
defineBlock('iron_bars', 'iron_bars', { shape: Shape.Pane, pass: Pass.Cutout, opaque: false, connect: CONN_PANE });
defineBlock('water', 'water', { shape: Shape.Water, pass: Pass.Translucent, opaque: false, solid: false, selfCull: true, sway: Sway.Water, tint: Tint.Water });
defineBlock('lava', 'lava', { shape: Shape.Water, opaque: false, solid: false, selfCull: true, emissive: true, light: 15 });
defineBlock('portal', 'portal', { pass: Pass.Translucent, opaque: false, solid: false, selfCull: true, emissive: true, light: 11 });
// light sources
defineBlock('glowstone', 'glowstone', { emissive: true, light: 15 });
defineBlock('sea_lantern', 'sea_lantern', { emissive: true, light: 15 });
defineBlock('shroomlight', 'shroomlight', { emissive: true, light: 15 });
defineBlock('lamp_warm', 'lamp_warm', { emissive: true, light: 15 });
defineBlock('lantern', ['lantern_top', 'lantern_top', 'lantern'], { shape: Shape.Lantern, pass: Pass.Cutout, opaque: false, emissive: true, light: 15 });
defineBlock('torch', 'torch', { shape: Shape.Torch, pass: Pass.Cutout, opaque: false, emissive: true, light: 14 });
defineBlock('candle', 'candle', { shape: Shape.Candle, pass: Pass.Cutout, opaque: false, emissive: true, light: 10, solid: false });
defineBlock('chain', 'chain', { shape: Shape.Chain, pass: Pass.Cutout, opaque: false });
defineBlock('fire', 'fire', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, emissive: true, light: 15 });
// windows (emissive panes, no flood light: thousands of them)
for (const n of ['window_warm', 'window_warm2', 'window_cool', 'window_pink', 'deco_window_lit']) defineBlock(n, n, { emissive: true });
// letters: front face (+z local) cream/red/gold, edges dark wood / gold (outline read)
defineBlock('letter', ['dark_oak_planks', 'dark_oak_planks', 'dark_oak_planks', 'dark_oak_planks', 'letter_cream', 'dark_oak_planks'], { emissive: true });
defineBlock('letter_accent', ['gold_block', 'gold_block', 'gold_block', 'gold_block', 'letter_red', 'gold_block'], { emissive: true });
defineBlock('letter_cream', 'letter_cream', { emissive: true });
defineBlock('letter_red', 'letter_red', { emissive: true });
defineBlock('letter_gold', 'letter_gold', { emissive: true });
defineBlock('blueprint', 'blueprint', { pass: Pass.Cutout, opaque: false, solid: false, emissive: true });
// plants
const plant = (n: string, tint: Tint = Tint.None) => defineBlock(n, n, { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, sway: Sway.Plant, tint });
plant('short_grass', Tint.Grass); plant('tall_grass', Tint.Grass); plant('fern', Tint.Grass);
for (const n of ['poppy', 'dandelion', 'cornflower', 'allium', 'azure_bluet', 'oxeye_daisy', 'tulip_red', 'tulip_orange', 'tulip_white', 'tulip_pink', 'lily_of_the_valley', 'blue_orchid', 'rose_bush', 'dead_bush', 'sweet_berry_bush', 'red_mushroom', 'brown_mushroom', 'sugar_cane', 'kelp', 'seagrass']) plant(n);
for (const n of ['pink_petals', 'white_petals', 'leaf_litter']) defineBlock(n, n, { shape: Shape.Flat, height: 1, pass: Pass.Cutout, opaque: false, solid: false });
defineBlock('lily_pad', 'lily_pad', { shape: Shape.Flat, height: 1, pass: Pass.Cutout, opaque: false, solid: false });
defineBlock('snow_layer', 'snow_layer', { shape: Shape.Flat, height: 2, solid: true });
/** top-only snow cover (cheap: one quad per cell) for snowing whole cities */
defineBlock('snow_cover', 'snow_layer', { shape: Shape.Flat, height: 2, pass: Pass.Cutout, opaque: false, solid: false });
defineBlock('vine', 'vine', { shape: Shape.Vine, pass: Pass.Cutout, opaque: false, tint: Tint.Grass, sway: Sway.Leaves });


// detail blocks for real MC builds: trapdoors (shutters / frames / floor hatches), stripped logs, polished stones
for (const w of ['oak', 'spruce', 'dark_oak', 'birch', 'cherry']) defineBlock(`${w}_trapdoor`, `${w}_trapdoor`, { shape: Shape.Trapdoor, pass: Pass.Cutout, opaque: false });
defineBlock('iron_trapdoor', 'iron_trapdoor', { shape: Shape.Trapdoor, pass: Pass.Cutout, opaque: false });
for (const w of ['oak', 'spruce', 'dark_oak', 'birch', 'cherry']) defineBlock(`stripped_${w}_log`, [`stripped_${w}_top`, `stripped_${w}_top`, `stripped_${w}_log`]);
for (const n of ['polished_deepslate', 'tuff_bricks', 'smooth_sandstone', 'polished_granite', 'polished_diorite', 'quartz_bricks', 'chiseled_bricks']) { defineBlock(n, n); defineBlock(`${n}_slab`, n, { shape: Shape.Slab }); defineBlock(`${n}_stairs`, n, { shape: Shape.Stair }); }
defineBlock('polished_deepslate_wall', 'polished_deepslate', { shape: Shape.Wall, connect: 2 });
defineBlock('spruce_planks_wall', 'spruce_planks', { shape: Shape.Wall, connect: 2 });
defineBlock('barrel', ['barrel_top', 'barrel_top', 'barrel_side']);
defineBlock('crate', 'crate');
defineBlock('campfire', 'fire', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, emissive: true, light: 15 });

// lush caves
defineBlock('cave_vines_lit', 'cave_vines_lit', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, solid: false, light: 12, emissive: true, sway: Sway.Plant });
defineBlock('glow_lichen', 'glow_lichen', { shape: Shape.Vine, pass: Pass.Cutout, opaque: false, solid: false, light: 6, emissive: true });
defineBlock('moss_carpet', 'moss_carpet', { shape: Shape.Flat, height: 1, pass: Pass.Cutout, opaque: false, solid: false });
defineBlock('dripstone', 'dripstone', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, solid: false });
defineBlock('hanging_roots', 'hanging_roots', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, solid: false, sway: Sway.Plant });

export const FLOWERS = ['poppy', 'dandelion', 'cornflower', 'allium', 'azure_bluet', 'oxeye_daisy', 'tulip_red', 'tulip_orange', 'tulip_white', 'tulip_pink', 'lily_of_the_valley', 'blue_orchid'];

// the full vanilla palette (names + shapes; textures from the imported pack or keyword-coloured fallbacks)
registerVanilla({ defineBlock, B, TILES, Shape, Pass, Tint, Sway, CONN_FENCE, CONN_WALL, CONN_PANE } as any);
