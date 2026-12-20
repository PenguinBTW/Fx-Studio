// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// mcgoldenhour extra blocks (PURE). Reuses the icefairy registry (foliage-tinted leaves, fx_neon_*, fx_glow_white) and adds
// the golden-hour set: emissive gold, piano keys, toy plastics, stucco tones, a cloud wool, glitter and a lamp core.
import { TILES, hex, type Tile } from '../../../engine/voxel/core/tiles';
import { defineBlock, B } from '../../../engine/voxel/core/blocks';
import '../../../engine/voxel/core/vanilla';
import { registerFairyBlocks } from '../../icefairy/sets/blocks';

let done = false;
const flat = (t: Tile, c: number, edge = 0.86, glow = 0, noise = 0.05) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const e = x === 0 || y === 0 || x === 15 || y === 15 ? edge : 1, n = 1 + (((x * 7 + y * 13) % 5) / 5 - 0.5) * noise, C = hex(c);
    const cc: [number, number, number] = [Math.min(255, C[0] * e * n), Math.min(255, C[1] * e * n), Math.min(255, C[2] * e * n)];
    t.set(x, y, cc); if (glow) t.emit(x, y, [cc[0] * glow, cc[1] * glow, cc[2] * glow]);
  }
};

export function registerGoldenBlocks() {
  if (done) return; done = true;
  registerFairyBlocks();
  // emissive gold for block letters (faceted: lighter bevel ring) and a softer warm gold glow
  TILES.add('gh_gold', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const r = Math.min(x, y, 15 - x, 15 - y), k = r < 2 ? 1.18 : r < 4 ? 1.0 : 0.88 + ((x + y) % 4) * 0.03, C: [number, number, number] = [255 * Math.min(1, 0.98 * k), 196 * k, 72 * k]; t.set(x, y, C); t.emit(x, y, [C[0] * 0.55, C[1] * 0.5, C[2] * 0.3]); } });
  defineBlock('gh_gold', 'gh_gold', { emissive: true, light: 10 });
  TILES.add('gh_gold_dark', (t) => flat(t, 0x6a3a10, 0.8, 0.0, 0.1));
  defineBlock('gh_gold_dark', 'gh_gold_dark', {});
  TILES.add('gh_glitter', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const s = ((x * 11 + y * 7) % 9) === 0, C: [number, number, number] = s ? [255, 250, 220] : [255, 190 + ((x * y) % 40), 70]; t.set(x, y, C); t.emit(x, y, s ? [255, 245, 210] : [C[0] * 0.7, C[1] * 0.6, C[2] * 0.3]); } });
  defineBlock('gh_glitter', 'gh_glitter', { emissive: true, light: 12 });
  TILES.add('gh_amethyst_glow', (t) => flat(t, 0xc8a0ff, 0.8, 0.7, 0.12));
  defineBlock('gh_amethyst_glow', 'gh_amethyst_glow', { emissive: true, light: 9 });
  // piano keys (ivory with a soft top bevel, black lacquer) and a lit key
  TILES.add('gh_ivory', (t) => flat(t, 0xfff4e0, 0.9, 0, 0.03)); defineBlock('gh_ivory', 'gh_ivory', {});
  TILES.add('gh_ebony', (t) => flat(t, 0x15121a, 0.7, 0, 0.08)); defineBlock('gh_ebony', 'gh_ebony', {});
  TILES.add('gh_key_lit', (t) => flat(t, 0xffe6a0, 0.9, 1.0, 0.03)); defineBlock('gh_key_lit', 'gh_key_lit', { emissive: true, light: 12 });
  // toy plastics (glossy flat colours with a highlight corner)
  for (const [n, c] of [['gh_toy_red', 0xf2908c], ['gh_toy_yellow', 0xffe08c], ['gh_toy_blue', 0x96b8ee], ['gh_toy_green', 0xa6dca6], ['gh_toy_orange', 0xffc08e], ['gh_toy_purple', 0xc8b0f0], ['gh_toy_pink', 0xffb6d2], ['gh_toy_white', 0xfbf6ec], ['gh_toy_teal', 0x96dcd2]] as [string, number][]) {
    TILES.add(n, (t) => { flat(t, c, 0.8, 0, 0.02); for (let k = 2; k < 6; k++) t.set(k, 2, [255, 255, 255]); t.set(2, 3, [255, 255, 255]); });
    defineBlock(n, n, {});
  }
  // Mediterranean stucco tones
  for (const [n, c] of [['gh_stucco_white', 0xf3eee4], ['gh_stucco_peach', 0xf4c7a0], ['gh_stucco_pink', 0xf0a8a8], ['gh_stucco_yellow', 0xf4d68a], ['gh_stucco_ochre', 0xe0a860], ['gh_stucco_blue', 0xa8c8e8]] as [string, number][]) {
    TILES.add(n, (t) => flat(t, c, 0.93, 0, 0.09)); defineBlock(n, n, {});
  }
  // cloud wool: soft, no seams (sky set) in three tints
  for (const [n, c] of [['gh_cloud_white', 0xfff6f2], ['gh_cloud_pink', 0xffb6c8], ['gh_cloud_peach', 0xffdcc0], ['gh_cloud_gold', 0xffe2a0], ['gh_cloud_dark', 0x262634], ['gh_cloud_silver', 0xc8ccd8]] as [string, number][]) {
    TILES.add(n, (t) => flat(t, c, 0.97, 0, 0.04)); defineBlock(n, n, {});
  }
  // lighthouse lamp core + warm neon tube colours
  TILES.add('gh_lamp', (t) => flat(t, 0xfff2c8, 0.95, 1.4, 0.02)); defineBlock('gh_lamp', 'gh_lamp', { emissive: true, light: 15 });
  TILES.add('gh_neon_cyan', (t) => flat(t, 0x40f0ff, 0.85, 1.0, 0.02)); defineBlock('gh_neon_cyan', 'gh_neon_cyan', { emissive: true, light: 10 });
  TILES.add('gh_led_red', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const on = (x % 4 !== 3) && (y % 4 !== 3), C: [number, number, number] = on ? [255, 60, 70] : [60, 10, 14]; t.set(x, y, C); if (on) t.emit(x, y, [255, 70, 80]); } });
  defineBlock('gh_led_red', 'gh_led_red', { emissive: true, light: 9 });
  TILES.add('gh_led_white', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const on = (x % 4 !== 3) && (y % 4 !== 3), C: [number, number, number] = on ? [255, 250, 240] : [40, 40, 44]; t.set(x, y, C); if (on) t.emit(x, y, [255, 250, 240]); } });
  defineBlock('gh_led_white', 'gh_led_white', { emissive: true, light: 9 });
  TILES.add('gh_blossom', (t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const r = ((x * 7 + y * 11) % 13) / 13, gap = ((x * 3 + y * 5) % 11) === 0; if (gap) { t.set(x, y, [0, 0, 0, 0] as any); continue; } const C: [number, number, number] = r < 0.18 ? [255, 236, 248] : r < 0.55 ? [250, 178, 220] : r < 0.85 ? [236, 138, 200] : [196, 92, 160]; t.set(x, y, C); t.emit(x, y, [C[0] * 0.022, C[1] * 0.016, C[2] * 0.022]); } });
  defineBlock('gh_blossom', 'gh_blossom', { opaque: false, emissive: true });
  // convertible
  for (const [n, c] of [['gh_mint', 0x9fe3cc], ['gh_mint_dark', 0x6cc4a8], ['gh_cream', 0xf6ecd8], ['gh_chrome', 0xd8dde4], ['gh_leather', 0x9a4a2e], ['gh_tire', 0x1c1c22], ['gh_dash', 0x5a3a26]] as [string, number][]) {
    TILES.add(n, (t) => flat(t, c, n === 'gh_chrome' ? 0.75 : 0.9, 0, 0.04)); defineBlock(n, n, {});
  }
  TILES.add('gh_headlight', (t) => flat(t, 0xfff6d8, 0.8, 1.2, 0.02)); defineBlock('gh_headlight', 'gh_headlight', { emissive: true, light: 12 });
  TILES.add('gh_taillight', (t) => flat(t, 0xff3040, 0.8, 1.0, 0.02)); defineBlock('gh_taillight', 'gh_taillight', { emissive: true, light: 6 });
  TILES.add('gh_mirror', (t) => flat(t, 0xffc860, 0.6, 1.3, 0.02)); defineBlock('gh_mirror', 'gh_mirror', { emissive: true, light: 8 });
  void B;
}
registerGoldenBlocks();
