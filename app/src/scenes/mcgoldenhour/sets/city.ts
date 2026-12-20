// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// NEON CITY + SANCTUARY (PURE), one frame (local; placed at O_CITY). D: an elevated rail running +x out of a tunnel portal
// through canyons of art-deco towers with neon windows, the MISSED CALL tower (window pixels spell the words, lit on the
// onsets), an LED ticker strip, the chat-bubble steps and the searchlight rooftop. Above the city: a low cloud base and,
// over it, E: a marble sanctuary floating on the cloud sea (colonnade ring, mirror pool, cherry tree, lanterns, rose
// arch) built twice: a grey moonlit version and the colour version the gold wave reveals block by block.
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { hash3, rng, fbm2, type V3 } from '../../../engine/voxel/core/math';
import { cylinder, ellipsoid } from '../../../engine/voxel/gen/brush';
import { decoTower2 } from '../../../engine/voxel/gen/skyscraper2';
import { tree } from '../../../engine/voxel/gen/trees';
import { voxelText, type Font } from '../../icefairy/lib/vfont';
import './blocks';

export const O_CITY: V3 = [8000, 0, 0];
export const RAIL_Y = 40, PORTAL_X = -34, CALL_X = 112, CLOUD_BASE = 120, CLOUD_TOP = 132;
export const SANC: V3 = [124, 140, 4];
export const SANC_R = 34, POOL_R = 19;
export const BUBBLES: V3[] = [[52, 50, 7], [62, 60, 3], [72, 71, 8], [82, 82, 4], [92, 94, 9]];
export const LAMP_ROOF: V3 = [150, 104, 44];
export const TREE_AT: V3 = [SANC[0] + 17, SANC[1] + 1, SANC[2] - 15];
export const ARCH_AT: V3 = [SANC[0], SANC[1] + 1, SANC[2] - 24];

export interface CityOut {
  city: Grid; call: Grid; callLit: Map<string, number>; clouds: Grid; sancGrey: Grid; sancColour: Grid; poolWords: { cells: [number, number, number][] };
  neon: Map<string, number>;
}

export function buildCity(F: { call: Font; pool: Font }): CityOut {
  const city = new Grid('city'), call = new Grid('call'), clouds = new Grid('city_clouds'), grey = new Grid('sanc_grey'), col = new Grid('sanc_col');
  const R = rng(19), neon = new Map<string, number>();
  // ---------------------------------------------------------------- ground + streets far below (dark, wet asphalt + street lamps)
  for (let x = -120; x <= 240; x++) for (let z = -120; z <= 120; z++) city.set(x, 0, z, (Math.abs(z) % 26 < 6 || (x + 400) % 34 < 6) ? B.asphalt! : B.polished_blackstone!);
  for (let x = -120; x <= 240; x += 10) for (const z of [-3, 3, -29, 29]) { city.set(x, 1, z, B.dark_iron_fence!); city.set(x, 2, z, B.lamp_warm!); }
  // ---------------------------------------------------------------- towers on both sides of the rail canyon
  const towers: [number, number, number, number][] = [];
  for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 9; k++) {
    const cx = -60 + k * 34 + Math.round(R() * 8), cz = side * (24 + Math.round(R() * 14)), half = 7 + Math.floor(R() * 5), h = 70 + Math.floor(R() * 100);
    if (Math.abs(cx - CALL_X) < 26) continue;
    towers.push([cx, cz, half, Math.hypot(cx - SANC[0], cz - SANC[2]) < 130 ? Math.min(h, 78) : h]);
  }
  for (let k = 0; k < 16; k++) { const cx = -80 + k * 22 + Math.round(R() * 6), cz = (k % 2 ? 1 : -1) * (64 + Math.round(R() * 30)); const hh = 90 + Math.floor(R() * 110); towers.push([cx, cz, 8 + Math.floor(R() * 6), Math.hypot(cx - SANC[0], cz - SANC[2]) < 150 ? Math.min(hh, 78) : hh]); }
  for (const [cx, cz, half, h] of towers) {
    const out = decoTower2(city, { cx, cz, y0: 1, half, height: h, seed: cx * 7 + cz });
    for (const w of out.windows) { const r = hash3(w.x, w.y, w.z); if (r < 0.55) { const id = r < 0.18 ? B.window_pink! : r < 0.34 ? B.window_cool! : B.window_warm!; city.set(w.x, w.y, w.z, id); } }
  }
  // neon signs on tower flanks (vertical strips of glowing blocks facing the rail)
  for (let k = 0; k < 22; k++) { const x = -40 + k * 13, side = k % 2 ? 1 : -1, z = side * (15 + (k % 3) * 2), y0 = 46 + (k % 4) * 9, id = [B.fx_neon_pink!, B.gh_neon_cyan!, B.fx_neon_purple!, B.fx_neon_orange!][k % 4]!; for (let y = y0; y < y0 + 10; y++) { city.set(x, y, z, id); neon.set(`${x},${y},${z}`, 1); } }
  // ---------------------------------------------------------------- the tunnel portal building + the elevated rail
  for (let x = PORTAL_X - 50; x <= PORTAL_X; x++) for (let z = -18; z <= 18; z++) for (let y = 1; y <= 70; y++) {
    const shell = x === PORTAL_X || Math.abs(z) === 18 || y === 70 || x === PORTAL_X - 50; if (!shell) continue;
    const tunnel = x === PORTAL_X && Math.abs(z) <= 4 && y >= RAIL_Y - 1 && y <= RAIL_Y + 7;
    if (tunnel) continue;
    city.set(x, y, z, x === PORTAL_X && (y % 6 === 3) && Math.abs(z) % 4 === 1 ? B.window_cool! : x === PORTAL_X && y === RAIL_Y + 8 && Math.abs(z) <= 6 ? B.fx_neon_red! : B.polished_deepslate!);
  }
  for (let x = PORTAL_X - 50; x <= 260; x++) {
    for (let dz = -3; dz <= 3; dz++) city.set(x, RAIL_Y, dz, Math.abs(dz) === 3 ? B.iron_block! : Math.abs(dz) === 1 ? B.dark_iron! : B.polished_andesite!);
    city.set(x, RAIL_Y + 1, 3, B.iron_bars!); city.set(x, RAIL_Y + 1, -3, B.iron_bars!);
    if (x > PORTAL_X && ((x % 18) + 18) % 18 === 0) for (let y = 1; y < RAIL_Y; y++) for (let dz = -1; dz <= 1; dz++) city.set(x, y, dz, B.polished_deepslate!);
    if (x > PORTAL_X && ((x % 9) + 9) % 9 === 0) { city.set(x, RAIL_Y + 1, 3, B.sea_lantern!); city.set(x, RAIL_Y + 1, -3, B.sea_lantern!); }
  }
  // ---------------------------------------------------------------- MISSED CALL tower (face at x = CALL_X facing -x), arch over the rail
  const callLit = new Map<string, number>();
  for (let x = CALL_X; x <= CALL_X + 30; x++) for (let z = -24; z <= 24; z++) for (let y = 1; y <= 116; y++) {
    const face = x === CALL_X, shell = face || x === CALL_X + 30 || Math.abs(z) === 24 || y === 116; if (!shell) continue;
    if (Math.abs(z) <= 5 && y >= RAIL_Y - 1 && y <= RAIL_Y + 9) continue;
    call.set(x, y, z, face && y > 50 && (z & 1) === 0 && (y & 1) === 0 ? B.black_stained_glass! : face ? B.polished_blackstone! : B.polished_deepslate!);
  }
  const pix = (txt: string, y0: number, t: number, id: number, size: number) => {
    const vt = voxelText(F.call, txt, size, { letterSpacing: 0.06 }), z0 = -Math.round(vt.width / 2);
    for (const [cx, cy] of vt.cells) { const z = z0 + cx, y = y0 + cy; call.set(CALL_X - 1, y, z, id); callLit.set(`${CALL_X - 1},${y},${z}`, t); }
  };
  pix('MISSED', 92, 27.38, B.gh_led_red!, 15);
  pix('CALL', 76, 27.47, B.gh_led_red!, 15);
  // phone icon above the words
  for (let y = 0; y < 8; y++) for (let z = -3; z <= 3; z++) { const handset = (y < 2 || y > 5) ? Math.abs(z) <= 3 : Math.abs(z) >= 2 && Math.abs(z) <= 3; if (handset && !(y > 1 && y < 6 && z > 0)) { call.set(CALL_X - 1, 104 + y, z, B.gh_led_white!); callLit.set(`${CALL_X - 1},${104 + y},${z}`, 27.38); } }
  // ticker strip (LED band) under the words
  for (let z = -22; z <= 22; z++) for (let y = 62; y <= 69; y++) call.set(CALL_X - 1, y, z, y === 62 || y === 69 ? B.iron_block! : B.black_concrete!);
  // ---------------------------------------------------------------- searchlight rooftop
  for (let x = LAMP_ROOF[0] - 6; x <= LAMP_ROOF[0] + 6; x++) for (let z = LAMP_ROOF[2] - 6; z <= LAMP_ROOF[2] + 6; z++) for (let y = 1; y <= LAMP_ROOF[1] - 2; y++) { const sh = Math.abs(x - LAMP_ROOF[0]) === 6 || Math.abs(z - LAMP_ROOF[2]) === 6 || y === LAMP_ROOF[1] - 2; if (sh) city.set(x, y, z, (y % 5 === 2 && !(y === LAMP_ROOF[1] - 2)) ? B.window_warm! : B.polished_deepslate!); }
  for (let y = LAMP_ROOF[1] - 1; y <= LAMP_ROOF[1]; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) city.set(LAMP_ROOF[0] + x, y, LAMP_ROOF[2] + z, y === LAMP_ROOF[1] ? B.gh_lamp! : B.iron_block!);
  // ---------------------------------------------------------------- cloud base (lumpy, lit from below by the city)
  for (let x = -60; x <= 260; x++) for (let z = -110; z <= 120; z++) {
    const n0 = fbm2(x * 0.035, z * 0.035, 61), n = Math.hypot(x - BUBBLES[4]![0] - 5, z - BUBBLES[4]![2] + 7) < 26 ? Math.max(n0, 0.5) : n0; if (n < 0.36) continue;
    const flat = Math.hypot(x - BUBBLES[4]![0] - 5, z - BUBBLES[4]![2] + 7) < 26, t = Math.round((n - 0.36) * 22), lo = flat ? CLOUD_BASE + 6 : CLOUD_BASE + 6 - t, hi = CLOUD_BASE + 6 + Math.round(t * 0.5);
    for (const y of [lo, hi]) clouds.set(x, y, z, n > 0.6 ? B.gh_cloud_silver! : B.gh_cloud_white!);
    if (flat) for (let y = lo; y < hi; y++) clouds.set(x, y, z, B.gh_cloud_white!);
  }
  // ---------------------------------------------------------------- the sanctuary (colour version)
  const [sx, sy, sz] = SANC;
  for (let x = sx - SANC_R - 2; x <= sx + SANC_R + 2; x++) for (let z = sz - SANC_R - 2; z <= sz + SANC_R + 2; z++) {
    const d = Math.hypot(x - sx, z - sz); if (d > SANC_R + 0.5) continue;
    const depth = Math.round(3 + Math.max(0, (SANC_R - d)) * 0.55 + fbm2(x * 0.1, z * 0.1, 3) * 4);
    for (let y = sy - depth; y <= sy; y++) col.set(x, y, z, y === sy ? (d < POOL_R + 1.5 ? B.smooth_quartz! : (Math.floor(d) % 6 === 0 ? B.gold_block! : ((x + z) & 1 ? B.quartz_bricks! : B.smooth_quartz!))) : y > sy - 3 ? B.quartz_bricks! : (hash3(x, y, z) < 0.5 ? B.calcite! : B.diorite!));
    if (d < POOL_R) { col.set(x, sy, z, B.water!); col.set(x, sy - 1, z, B.smooth_quartz!); }
  }
  // colonnade ring with arches
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2, cx = Math.round(sx + Math.cos(a) * (SANC_R - 4)), cz = Math.round(sz + Math.sin(a) * (SANC_R - 4)); if (Math.abs(Math.sin(a) + 1) < 0.35 || Math.sin(a) > 0.45) continue; for (let y = sy + 1; y <= sy + 14; y++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (y <= sy + 13 || Math.abs(dx) + Math.abs(dz) <= 1) col.set(cx + dx, y, cz + dz, y === sy + 1 || y === sy + 13 ? B.chiseled_quartz_block! : B.quartz_pillar!); }
  for (let k = 0; k < 360; k++) { const a = (k / 360) * Math.PI * 2; if (Math.abs(Math.sin(a) + 1) < 0.35 || Math.sin(a) > 0.45) continue; const x = Math.round(sx + Math.cos(a) * (SANC_R - 4)), z = Math.round(sz + Math.sin(a) * (SANC_R - 4)); for (let y = sy + 15; y <= sy + 16; y++) col.set(x, y, z, y === sy + 16 ? B.gold_block! : B.smooth_quartz!); }
  // rose arch (big ring window) at the back
  { const [ax, ay, az] = ARCH_AT; for (let x = -15; x <= 15; x++) for (let y = 0; y <= 30; y++) { const d = Math.hypot(x, y - 15); if (d <= 15 && d >= 12.6) for (let dz = 0; dz < 2; dz++) col.set(ax + x, ay + y, az + dz, d > 14 ? B.gold_block! : B.chiseled_quartz_block!); } for (let y = 0; y < 2; y++) for (let x = -6; x <= 6; x++) col.set(ax + x, ay + y, az, B.chiseled_quartz_block!);
    for (let x = -13; x <= 13; x++) for (let y = 2; y <= 28; y++) if (Math.hypot(x, y - 15) < 12.7) col.set(ax + x, ay + y, az - 1, (x + y) % 5 === 0 ? B.magenta_terracotta! : B.purple_terracotta!); }
  // cherry tree + lanterns ring + statues
  tree(col, 'cherry', TREE_AT[0], TREE_AT[1], TREE_AT[2], { size: 1.6, seed: 4 });
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, x = Math.round(sx + Math.cos(a) * (POOL_R + 4)), z = Math.round(sz + Math.sin(a) * (POOL_R + 4)); col.set(x, sy + 1, z, B.quartz_pillar!); col.set(x, sy + 2, z, B.lantern!); }
  for (const a of [0.4, 2.7]) { const x = Math.round(sx + Math.cos(a) * 20), z = Math.round(sz + Math.sin(a) * 20); for (let y = sy + 1; y <= sy + 3; y++) col.set(x, y, z, B.chiseled_quartz_block!); ellipsoid(col, [x, sy + 6, z], [1.5, 2.5, 1.5], B.smooth_quartz!); }
  // flower beds (blossom with the wave)
  for (let k = 0; k < 140; k++) { const a = R() * Math.PI * 2, d = POOL_R + 2 + R() * 9, x = Math.round(sx + Math.cos(a) * d), z = Math.round(sz + Math.sin(a) * d); if (col.get(x, sy + 1, z)) continue; col.set(x, sy + 1, z, [B.pink_petals!, B.allium!, B.tulip_pink!, B.oxeye_daisy!, B.pink_petals!][k % 5]!); }
  // "I was all alone" set into the pool floor (read from above, screen-up = -z): gold in colour, pale in grey
  const poolWords: CityOut['poolWords'] = { cells: [] };
  const line = (txt: string, size: number, zBase: number, g0: number) => { const vt = voxelText(F.pool, txt, size, { letterSpacing: 0.05, bold: 0.6 }), wx0 = sx - Math.round(vt.width / 2); for (const [cx, cy, gi] of vt.cells) { const x = wx0 + cx, z = sz + zBase - cy; if (Math.hypot(x - sx, z - sz) < POOL_R - 0.5) { col.set(x, sy, z, B.gh_gold!); poolWords.cells.push([x, z, g0 + gi]); } } };
  line('I was', 10.5, -7, 0); line('all', 10.5, 4, 10); line('alone', 10.5, 15, 20);
  // ---------------------------------------------------------------- grey version: same shapes, no leaves / flowers, unlit lanterns, pale stone
  const greyOf = (id: number) => {
    if (id === B.water) return B.water!; if (id === B.cherry_leaves || id === B.pink_petals || id === B.allium || id === B.tulip_pink || id === B.oxeye_daisy) return 0;
    if (id === B.lantern) return B.iron_bars!; if (id === B.gold_block) return B.light_gray_concrete!; if (id === B.cherry_log) return B.gray_concrete!;
    if (id === B.quartz_pillar || id === B.chiseled_quartz_block) return B.smooth_stone!; return B.light_gray_concrete!;
  };
  col.each((x, y, z, id) => { const g = greyOf(id); if (g) grey.set(x, y, z, g); });
  for (const c of poolWords.cells) grey.set(c[0], sy, c[1], B.fx_glow_white!);
  // cloud sea around the sanctuary
  for (let x = sx - 120; x <= sx + 120; x++) for (let z = sz - 120; z <= sz + 120; z++) { const d = Math.hypot(x - sx, z - sz); if (d < SANC_R - 2) continue; const n = fbm2(x * 0.04, z * 0.04, 71); if (n < 0.3) continue; const y = CLOUD_TOP + Math.round((n - 0.3) * 10); clouds.set(x, y, z, B.gh_cloud_white!); }
  void cylinder;
  return { city, call, callLit, clouds, sancGrey: grey, sancColour: col, poolWords, neon };
}
