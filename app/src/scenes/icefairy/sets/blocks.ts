// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// icefairy extra blocks (PURE). Vanilla-named tiles get the user's pack texture at runtime (render/pack.ts matches by
// name); the procedural painters here are fallbacks + the emissive masks the pack derives glow from.
import { TILES, hex, type Tile } from '../../../engine/voxel/core/tiles';
import { defineBlock, B, Shape, Pass, Sway, Tint } from '../../../engine/voxel/core/blocks';
import '../../../engine/voxel/core/vanilla';

let done = false;
const cross = (t: Tile, col: number, glow = false, w = 3) => { t.clear(); for (let y = 0; y < 16; y++) { const ww = Math.max(0, Math.round(((16 - y) / 16) * w)); for (let x = 8 - ww; x <= 8 + ww; x++) { const c = hex(col); t.set(x, y, c); if (glow) t.emit(x, y, c); } } };

export function registerFairyBlocks() {
  if (done) return; done = true;
  // vanilla leaf textures are greyscale: with the pack they need the foliage tint (core blocks.ts defines them untinted)
  for (const w of ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove']) defineBlock(`${w}_leaves`, `${w}_leaves`, { pass: Pass.Cutout, opaque: false, fancy: true, sway: Sway.Leaves, tint: Tint.Foliage });
  // pointed dripstone (stacked stalactites / stalagmites like the ICE ravine)
  for (const dir of ['down', 'up']) for (const part of ['tip', 'frustum', 'middle', 'base']) {
    const n = `pointed_dripstone_${dir}_${part}`, w = { tip: 2, frustum: 3, middle: 4, base: 6 }[part]!;
    TILES.add(n, (t) => { t.clear(); for (let y = 0; y < 16; y++) { const k = dir === 'down' ? (16 - y) / 16 : y / 16, ww = Math.round(w * (0.4 + 0.6 * k)); for (let x = 8 - ww; x <= 8 + ww; x++) t.set(x, y, hex((x + y) % 3 ? 0x8a6a52 : 0x7a5c46)); } });
    defineBlock(n, n, { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, solid: false });
  }
  TILES.add('amethyst_cluster', (t) => cross(t, 0xc9a0f0, true, 4));
  defineBlock('amethyst_cluster', 'amethyst_cluster', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, solid: false, light: 5, emissive: true });
  TILES.add('large_amethyst_bud', (t) => cross(t, 0xb88ae8, true, 3));
  defineBlock('large_amethyst_bud', 'large_amethyst_bud', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, solid: false, light: 4, emissive: true });
  TILES.add('cave_vines_plant_lit', (t) => { t.clear(); for (const x0 of [4, 11]) for (let y = 0; y < 16; y++) { t.set(x0, y, hex(0x3f7a2a)); if (y % 5 === 2) { t.set(x0 + 1, y, hex(0xffb347)); t.emit(x0 + 1, y, hex(0xffa030)); } } });
  defineBlock('cave_vines_plant_lit', 'cave_vines_plant_lit', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, solid: false, light: 12, emissive: true, sway: Sway.Plant });
  TILES.add('cave_vines_plant', (t) => { t.clear(); for (const x0 of [4, 11]) for (let y = 0; y < 16; y++) t.set(x0, y, hex(0x3f7a2a)); });
  defineBlock('cave_vines_plant', 'cave_vines_plant', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, solid: false, sway: Sway.Plant });
  TILES.add('sea_pickle', (t) => cross(t, 0x8fae3a, true, 2));
  defineBlock('sea_pickle', 'sea_pickle', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, solid: false, light: 9, emissive: true });
  TILES.add('spore_blossom', (t) => cross(t, 0xd86aa8, false, 6));
  defineBlock('spore_blossom', 'spore_blossom', { shape: Shape.Cross, pass: Pass.Cutout, opaque: false, solid: false, sway: Sway.Plant });
  TILES.add('azalea_plant', (t) => cross(t, 0x6a8a30, false, 5));
  defineBlock('azalea_bush', 'azalea_leaves', { pass: Pass.Cutout, opaque: false, sway: Sway.Leaves });
  // ICE heart ribbon: white outlined cube (frame + dark core), glowing frame
  TILES.add('fx_outline', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = x < 2 || y < 2 || x > 13 || y > 13; if (e) { t.set(x, y, hex(0xffffff)); t.emit(x, y, hex(0xe8f0ff)); } else t.set(x, y, hex(0x0a0a12)); } });
  defineBlock('fx_outline', 'fx_outline', { emissive: true, solid: false });
  // glowing white text blocks (ending) + pastel neon letters
  TILES.add('fx_glow_lavender', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const sq = (x % 8 === 0 || y % 8 === 0) ? 0.78 : ((x >> 2) + (y >> 2)) % 2 ? 1 : 0.9; const c: [number, number, number] = [222 * sq, 196 * sq, 255 * sq]; t.set(x, y, c); t.emit(x, y, [c[0] * 0.9, c[1] * 0.8, c[2]]); } });
  defineBlock('fx_glow_lavender', 'fx_glow_lavender', { emissive: true, light: 12 });
  for (const [n, c] of [['fx_glow_white', 0xffffff], ['fx_neon_red', 0xff2a3a], ['fx_neon_pink', 0xff7ad8], ['fx_neon_purple', 0xb46cff], ['fx_neon_blue', 0x4aa8ff], ['fx_neon_orange', 0xffa040]] as [string, number][]) {
    TILES.add(n, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const edge = x === 0 || y === 0 || x === 15 || y === 15; const k = edge ? 0.82 : 1; const C = hex(c); const cc: [number, number, number] = [C[0] * k, C[1] * k, C[2] * k]; t.set(x, y, cc); t.emit(x, y, cc); } });
    defineBlock(n, n, { emissive: true, light: 10 });
  }
  for (const [n, c, k] of [['fx_moon', 0xf4f6ff, 0.7], ['fx_moon_crater', 0xc8e0ff, 0.5], ['fx_moon_rim', 0xdfe6f4, 0.42], ['fx_rose_pink', 0xff7fb0, 0.35], ['fx_heart_fill', 0xe8243c, 0.55], ['fx_heart_inner', 0xff6a8a, 0.8], ['fx_heart_hi', 0xffd0dc, 1.0]] as [string, number, number][]) {
    TILES.add(n, (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const C = hex(c), e = x === 0 || y === 0 || x === 15 || y === 15 ? 0.85 : 1; const cc: [number, number, number] = [C[0] * e, C[1] * e, C[2] * e]; t.set(x, y, cc); t.emit(x, y, [cc[0] * k, cc[1] * k, cc[2] * k]); } });
    defineBlock(n, n, { emissive: true, light: 8 });
  }
  void B;
}
registerFairyBlocks();
