// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// VILLAGE (PURE): the pop-up fairy village standing on the open book (ICE 10.9-15 s). Local frame: page surface y = 0,
// book centre (spine) at x = 0, the path runs from the glowing heart (z = -14) toward the book's front edge (+z).
// Mossy stone-brick path, flower beds, lantern posts, honey + hay, a stone tower house, mushroom houses, timber houses,
// striped market awnings, cherry trees, and big canopy trees whose crowns close over the village (cave vines hanging)
// so from above it reads as a pop-up forest with the heart in a clearing.
import { Grid } from '../../../engine/voxel/core/grid';
import { B, FLOWERS } from '../../../engine/voxel/core/blocks';
import { hash3, fbm2, rng, type V3 } from '../../../engine/voxel/core/math';
import { tree } from '../../../engine/voxel/gen/trees';
import { house, stall, roundTower } from '../../../engine/voxel/gen/buildings';
import './blocks';

export const VIL = { x0: -58, x1: 58, z0: -38, z1: 28, heartZ: -14, heartY: 1, heartH: 15 };
export interface VillageOut { g: Grid; heart: Grid; heartGlow: Grid; lanterns: V3[] }

/** pixel heart mask (rows top->bottom) scaled to `h` rows */
export function heartMask(h: number) {
  const cells: [number, number][] = [];
  for (let y = 0; y < h; y++) for (let x = -h; x <= h; x++) {
    const u = x / (h * 0.55), v = 1.1 - (y / h) * 2.25; // row 0 = top of the lobes // heart implicit: (u^2 + v^2 - 1)^3 - u^2 v^3 < 0
    const a = u * u + v * v - 1; if (a * a * a - u * u * v * v * v < 0) cells.push([x, y]);
  }
  return cells;
}

export function buildVillage(): VillageOut {
  const g = new Grid('village'), heart = new Grid('heart'), heartGlow = new Grid('heartGlow'), r = rng(31);
  const lanterns: V3[] = [];
  // base plate (the pop-up's ground): grass with dirt sides 2 deep; slightly rolling
  const H = (x: number, z: number) => (Math.abs(x) < 4 ? 0 : Math.floor(fbm2(x / 9, z / 9, 5, 2) * 2.2));
  for (let x = VIL.x0; x <= VIL.x1; x++) for (let z = VIL.z0; z <= VIL.z1; z++) {
    const e = Math.min(x - VIL.x0, VIL.x1 - x, z - VIL.z0, VIL.z1 - z); if (e < 0) continue;
    const h = e < 2 ? 0 : H(x, z);
    for (let y = 0; y <= h; y++) g.set(x, y, z, y === h ? B.grass! : B.dirt!);
  }
  const top = (x: number, z: number) => H(x, z);
  // path: 3 wide, mossy stone bricks / cobble / stone bricks, moss carpet patches; from the heart to the front edge
  for (let z = VIL.heartZ + 2; z <= VIL.z1; z++) for (let x = -2; x <= 2; x++) {
    const edge = Math.abs(x) === 2, v = hash3(x, 0, z);
    g.set(x, 0, z, edge ? (v < 0.5 ? B.mossy_cobblestone! : B.cobblestone!) : v < 0.35 ? B.mossy_stone_bricks! : v < 0.6 ? B.stone_bricks! : v < 0.8 ? B.cracked_stone_bricks! : B.cobblestone!);
    if (!edge && hash3(x, 1, z) < 0.12) g.set(x, 1, z, B.moss_carpet!);
  }
  // flower beds along the path + scattered grass/flowers
  for (let x = VIL.x0 + 2; x <= VIL.x1 - 2; x++) for (let z = VIL.z0 + 2; z <= VIL.z1 - 2; z++) {
    if (Math.abs(x) <= 2 && z >= VIL.heartZ + 2) continue;
    const y = top(x, z) + 1; if (g.get(x, y, z)) continue;
    const bed = Math.abs(x) >= 3 && Math.abs(x) <= 6 && z > VIL.heartZ;
    const v = hash3(x, z, 9);
    if (bed) { if (v < 0.85) g.set(x, y, z, B[[...FLOWERS, 'rose_bush', 'tulip_red', 'poppy', 'azure_bluet'][Math.floor(hash3(x, z, 10) * (FLOWERS.length + 4))]!]!); }
    else if (v < 0.35) g.set(x, y, z, B.short_grass!); else if (v < 0.45) g.set(x, y, z, B[FLOWERS[Math.floor(hash3(x, z, 11) * FLOWERS.length)]!]!); else if (v < 0.5) g.set(x, y, z, B.fern!);
  }
  // the glowing heart (portal frame + glowing fill), standing on the path end, facing +z
  const hm = heartMask(VIL.heartH), hz = VIL.heartZ;
  const set = new Set(hm.map(([x, y]) => x + ',' + y));
  for (const [x, y] of hm) {
    const rim = !set.has(x + 1 + ',' + y) || !set.has(x - 1 + ',' + y) || !set.has(x + ',' + (y + 1)) || !set.has(x + ',' + (y - 1));
    const rim2 = !set.has(x + 2 + ',' + y) || !set.has(x - 2 + ',' + y) || !set.has(x + ',' + (y + 2)) || !set.has(x + ',' + (y - 2));
    const Y = VIL.heartY + (VIL.heartH - 1 - y);
    const hi = x < -2 && x > -8 && y > 2 && y < 6 && !rim2;
    if (rim) { heart.set(x, Y, hz, hash3(x, y, 1) < 0.5 ? B.red_concrete! : B.red_wool!); heart.set(x, Y, hz - 1, B.red_terracotta!); }
    else if (rim2) heartGlow.set(x, Y, hz, B.fx_heart_inner!);
    else heartGlow.set(x, Y, hz - 1, hi ? B.fx_heart_hi! : B.fx_heart_fill!);
  }
  // heart garden: big oaks with vines, mushrooms, honey, hay
  const bigTree = (x: number, z: number, s: number, kind: 'oak' | 'dark_oak' | 'fancy_oak' = 'fancy_oak') => tree(g, kind, x, top(x, z) + 1, z, { size: s, seed: x * 13 + z });
  for (const [x, z, s] of [[-9, -18, 2.2], [10, -19, 2.4], [-12, -6, 1.8], [12, -4, 1.9]] as [number, number, number][]) bigTree(x, z, s);
  for (const [x, z] of [[-6, -9], [7, -10], [-8, 2], [8, 6]] as [number, number][]) { g.set(x, top(x, z) + 1, z, B.red_mushroom_block!); g.set(x + 1, top(x, z) + 1, z, B.red_mushroom!); }
  // lantern posts every 6 along both sides
  for (let z = VIL.heartZ + 6; z <= VIL.z1 - 2; z += 6) for (const sx of [-3, 3]) {
    const y = top(sx, z) + 1; for (let k = 0; k < 3; k++) g.set(sx, y + k, z, B.spruce_fence!); g.set(sx, y + 3, z, B.lantern!); lanterns.push([sx + 0.5, y + 3.5, z + 0.5]);
  }
  // left side: honey/hay stack, stone tower house, teal market awning, red mushroom house
  for (const [x, y, z, id] of [[-5, 1, 4, 'honey_block'], [-5, 2, 4, 'honey_block'], [-6, 1, 5, 'hay_block'], [-6, 1, 4, 'beehive'], [-5, 1, 5, 'hay_block'], [5, 1, 12, 'hay_block'], [6, 1, 12, 'hay_block'], [6, 2, 12, 'hay_block']] as [number, number, number, string][]) g.set(x, y, z, B[id]!);
  roundTower(g, -11, 10, 1, 3.5, 16, { seed: 4 });
  house(g, { x0: -20, z0: 2, x1: -13, z1: 9, y0: 1, floors: 2, seed: 7, lit: 0.6, door: 0 });
  house(g, { x0: 13, z0: 14, x1: 20, z1: 22, y0: 1, floors: 2, seed: 9, lit: 0.6, door: 1 });
  house(g, { x0: -21, z0: 16, x1: -14, z1: 23, y0: 1, floors: 2, seed: 12, lit: 0.6, door: 0 });
  house(g, { x0: 12, z0: 20, x1: 19, z1: 26, y0: 1, floors: 2, seed: 15, lit: 0.6, door: 1 });
  stall(g, -7, 14, 1, 0, r, 'cyan'); stall(g, 7, 18, 1, 1, r, 'red'); stall(g, -7, 24, 1, 0, r, 'lime');
  // mushroom houses (giant red mushroom with stem + door)
  const mush = (cx: number, cz: number, h: number, rad: number) => {
    const y0 = top(cx, cz) + 1;
    for (let y = y0; y < y0 + h; y++) for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) g.set(x, y, z, B.mushroom_stem!);
    g.set(cx, y0, cz + 1, B.spruce_door_lower!, 2); g.set(cx, y0 + 1, cz + 1, B.spruce_door_upper!, 2);
    for (let x = cx - rad; x <= cx + rad; x++) for (let z = cz - rad; z <= cz + rad; z++) for (let y = y0 + h - 1; y <= y0 + h + rad; y++) {
      const d = Math.hypot(x - cx, (y - (y0 + h - 1)) * 1.4, z - cz); if (d <= rad && d > rad - 1.3 && y >= y0 + h - 1) g.set(x, y, z, hash3(x, y, z) < 0.15 ? B.mushroom_stem! : B.red_mushroom_block!);
    }
    g.set(cx + 1, y0 + h - 2, cz + 2, B.lantern!); lanterns.push([cx + 1.5, y0 + h - 1.5, cz + 2.5]);
  };
  mush(-12, 10, 5, 5); mush(11, 3, 4, 4); mush(-10, 22, 4, 4);
  for (const [x, z, s] of [[13, 9, 1.0], [-13, 26, 0.9], [-10, -13, 0.8], [11, -12, 0.8]] as [number, number, number][]) tree(g, 'cherry', x, top(x, z) + 1, z, { size: s, seed: x + z * 3 });
  // canopy trees around: big crowns 22-34 high closing over the village
  for (let i = 0; i < 40; i++) {
    const x = Math.round((r() * 2 - 1) * 54), z = Math.round(-34 + r() * 58);
    if (Math.abs(x) < 9 && z > VIL.heartZ - 4) continue; if (Math.abs(x) < 24 && z > -2 && z < 36 && r() < 0.6) continue;
    const y = top(x, z) + 1, h = 16 + Math.floor(r() * 8);
    for (let k = 0; k < h; k++) { g.set(x, y + k, z, B.dark_oak_log!); g.set(x + 1, y + k, z, B.dark_oak_log!); g.set(x, y + k, z + 1, B.dark_oak_log!); g.set(x + 1, y + k, z + 1, B.dark_oak_log!); }
    const cr = 7 + r() * 5, cy = y + h;
    for (let X = Math.floor(x - cr); X <= x + cr; X++) for (let Z = Math.floor(z - cr); Z <= z + cr; Z++) for (let Y = Math.floor(cy - cr * 0.5); Y <= cy + cr * 0.45; Y++) {
      const d = Math.hypot((X - x) / cr, (Y - cy) / (cr * 0.55), (Z - z) / cr); if (d > 1 || (d > 0.8 && hash3(X, Y, Z) < 0.3)) continue;
      if (!g.get(X, Y, Z)) g.set(X, Y, Z, hash3(X, Y, Z) < 0.12 ? B.flowering_azalea_leaves! : hash3(X, Y, Z) < 0.5 ? B.oak_leaves! : B.jungle_leaves!);
    }
    for (let k = 0; k < 10; k++) { const X = Math.round(x + (r() * 2 - 1) * cr * 0.8), Z = Math.round(z + (r() * 2 - 1) * cr * 0.8), Y0 = Math.floor(cy - cr * 0.5) - 1; const L = 3 + Math.floor(r() * 9); for (let j = 0; j < L && !g.get(X, Y0 - j, Z); j++) g.set(X, Y0 - j, Z, j === L - 1 ? B.cave_vines_lit! : B.cave_vines_plant!); }
  }
  return { g, heart, heartGlow, lanterns };
}
