// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// CAVE frame (PURE): the lush ravine of ICE "Fairy" 0-10.9 s. A tall cavern (deepslate/tuff bottom, dripstone +
// stone middle, moss + azalea + glow-berry curtains at the top, open crack to the sky), pointed-dripstone stalactites
// under every ledge, amethyst geodes, thin waterfalls into a pond, two oak rope walkways with lanterns, the glade on
// the floor (grass + pink petals, flower terraces, cherry trees) and the block letters built from TTF outlines:
// "Till" (sandstone, back wall), "I" (glowing purpur), "fell" (moss/lime), "straight" (oak, under the walkway),
// "down" (mossy stone bricks, in the pond), "she" (pink petals on the grass), "was" (blackstone) + "a" (cherry leaves).
import { Grid } from '../../../engine/voxel/core/grid';
import { B, STATE } from '../../../engine/voxel/core/blocks';
import { fbm2, hash3, rng, type V3 } from '../../../engine/voxel/core/math';
import { tree } from '../../../engine/voxel/gen/trees';
import { voxelText, type Font } from '../lib/vfont';
import './blocks';

export interface Fonts { serifB: Font; sans: Font; script: Font; harlow: Font; times: Font; timesI: Font; georgiaB: Font; round: Font }
export interface LetterSet { name: string; cells: { x: number; y: number; z: number; id: number; st?: number; g: number }[]; t: number; glyphs: number }
export interface CaveOut {
  rock: Grid; glade: Grid; letters: LetterSet[]; walk: Grid;
  /** per-block vanish time for the E break-up (song s) */
  vanish: (x: number, y: number, z: number) => number;
  lanterns: V3[]; falls: V3[];
  floorY: (x: number, z: number) => number;
  anchors: Record<string, V3>;
}
export const CAVE = { y0: 0, top: 104, land: [0.5, 1, 4.6] as V3 };

const cav = (x: number, y: number, z: number) => {
  // long, tall canyon: long axis along z (the camera looks down its length toward -z), open in the middle
  const cx = 2.5 * Math.sin(y / 19) + 1.5 * Math.sin(z / 13), cz = -2;
  let rx = 20 + 3 * Math.sin(y / 13) + 1.5 * Math.sin(z / 9 + y / 17), rz = 36 + 3 * Math.cos(y / 11);
  if (y > 84) { const s = 1 - ((y - 84) / 20) * 0.5; rx *= s; rz *= 0.85 + s * 0.15; }
  if (y < 8) { rx *= 1.2 - y * 0.02; }
  const n = fbm2((x + y * 0.7) / 9, (z - y * 0.5) / 9, 11, 3) - 0.5;
  const m = fbm2((x - y * 0.4) / 3.5, (z + y * 0.3) / 3.5, 23, 2) - 0.5;
  const e = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2;
  return e + (n * 0.5 + m * 0.14) * Math.min(1, e * 1.4);
};
/** ledge bands: rock shelves sticking out of the wall every ~13 blocks */
const ledge = (x: number, y: number, z: number, f: number) => {
  const band = ((y + 1000) % 13); if (band > 2) return false;
  const k = fbm2(x / 7 + Math.floor(y / 13) * 3.1, z / 7, 41, 2);
  return f > 0.78 && k > 0.55 + band * 0.04;
};

export function buildCave(F: Fonts): CaveOut {
  const rock = new Grid('cave'), glade = new Grid('glade'), walk = new Grid('walk');
  const r = rng(7);
  const X0 = -36, X1 = 36, Z0 = -46, Z1 = 44, Y0 = -6, Y1 = CAVE.top;
  const floorY = (x: number, z: number) => {
    // glade floor: flat around the landing, terraces at the sides, a rise behind the pond
    const sideL = x < -9 ? Math.min(5, Math.floor((-9 - x) / 2.5) + 1) : 0, sideR = x > 9 ? Math.min(5, Math.floor((x - 9) / 2.5) + 1) : 0;
    const back = z < -22 ? Math.min(6, Math.floor((-22 - z) / 2)) : 0;
    const flat = Math.abs(x) < 9 && z > -22;
    return Math.max(sideL, sideR, back) + (!flat && fbm2(x / 6, z / 6, 3, 2) > 0.62 ? 1 : 0);
  };
  const pond = (x: number, z: number) => Math.hypot((x - 0.5) / 12, (z + 16) / 6) < 1;
  // ---- rock shell
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) for (let y = Y0; y <= Y1; y++) {
    const f = cav(x, y, z), inside = f < 1 && !ledge(x, y, z, f);
    if (inside || f > 1.6) continue;
    const id = y < 22 ? (hash3(x >> 1, y >> 1, z >> 1) < 0.25 ? B.cobbled_deepslate! : hash3(x, y, z) < 0.12 ? B.tuff! : B.deepslate!)
      : y < 60 ? (fbm2(x / 5 + y / 7, z / 5, 5, 2) > 0.6 ? B.dripstone_block! : hash3(x, y, z) < 0.18 ? B.andesite! : hash3(x, y, z) < 0.3 ? B.tuff! : B.stone!)
      : (hash3(x, y, z) < 0.2 ? B.tuff! : B.stone!);
    rock.set(x, y, z, id);
  }
  // floor of the cavity (y <= floor) + pond
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    const fy = floorY(x, z);
    if (cav(x, 1, z) >= 1.05) continue;
    for (let y = Y0; y <= fy; y++) rock.set(x, y, z, y === fy ? B.grass! : y > fy - 3 ? B.dirt! : B.deepslate!);
    if (pond(x, z)) { rock.set(x, 0, z, B.water!); rock.set(x, -1, z, B.water!); rock.set(x, -2, z, B.clay!); for (let y = 1; y <= 3; y++) rock.set(x, y, z, 0); }
  }
  // ---- wall dressing: moss by height, glow lichen, cave vines + roots + stalactites under overhangs, stalagmites on ledges
  const surf: [number, number, number][] = [];
  rock.each((x, y, z, id) => {
    if (!id || id === B.water || id === B.grass || id === B.dirt) return;
    const airUp = !rock.get(x, y + 1, z), airDown = !rock.get(x, y - 1, z);
    const airSide = !rock.get(x + 1, y, z) || !rock.get(x - 1, y, z) || !rock.get(x, y, z + 1) || !rock.get(x, y, z - 1);
    if (!(airUp || airDown || airSide)) return;
    surf.push([x, y, z]);
  });
  for (const [x, y, z] of surf) {
    const id = rock.get(x, y, z); if (!id) continue;
    const airUp = !rock.get(x, y + 1, z), airDown = !rock.get(x, y - 1, z);
    const lush = (y > 70 ? 0.3 + (y - 70) / 25 : y < 8 ? 0.3 : 0.0) + (x > 11 && y > 50 ? 0.2 : 0);
    const mossy = fbm2(x / 6 + z / 9, y / 5, 13, 2) > 0.7 - lush * 0.6;
    if (mossy || (airUp && (y > 68 || (x > 11 && y > 50)))) rock.set(x, y, z, B.moss_block!);
    if (airUp && (mossy || y > 64) && hash3(x, y, z) < 0.35) {
      const v = hash3(x, y + 7, z);
      rock.put(x, y + 1, z, v < 0.4 ? B.moss_carpet! : v < 0.6 ? B.azalea_bush! : v < 0.75 ? B.flowering_azalea_leaves! : v < 0.9 ? B.fern! : B.short_grass!);
    }
    if (airUp && !mossy && y < 60 && y > 7 && hash3(x, y, z + 3) < 0.07) { // stalagmites
      const L = 1 + Math.floor(hash3(x, y, z + 5) * 4); const parts = ['base', 'middle', 'frustum', 'tip'].slice(4 - Math.min(4, L));
      parts.forEach((p, k) => rock.put(x, y + 1 + k, z, B[`pointed_dripstone_up_${p}`]!));
    }
    if (airDown && y > 8) {
      const v = hash3(x * 3, y, z * 5), wallness = cav(x, y, z);
      const maxL = wallness > 0.86 ? 26 : wallness > 0.72 ? 7 : 2;
      const lushV = y > 68 || (x > 10 && y > 46);
      if (v < (lushV ? 0.1 : 0.01)) { // glow berry curtain
        const L = Math.min(maxL, 3 + Math.floor(hash3(x, y, z * 7) * (lushV ? 24 : 8)));
        for (let k = 1; k <= L && !rock.get(x, y - k, z); k++) rock.set(x, y - k, z, k === L ? B.cave_vines_lit! : (k % 3 === 0 ? B.cave_vines_plant_lit! : B.cave_vines_plant!));
      } else if (v < (lushV ? 0.22 : 0.3)) { // stalactites
        const L = Math.min(maxL + 2, 1 + Math.floor(hash3(x, y + 1, z) * 5)); const parts = ['base', 'middle', 'middle', 'frustum', 'tip'].slice(5 - L);
        for (let k = 0; k < parts.length && !rock.get(x, y - 1 - k, z); k++) rock.set(x, y - 1 - k, z, B[`pointed_dripstone_down_${parts[k]}`]!);
      } else if (v < 0.28) rock.put(x, y - 1, z, B.hanging_roots!);
      else if (v < 0.3) rock.put(x, y - 1, z, B.spore_blossom!);
    }
    if (hash3(x, y * 3, z) < 0.025) for (const [dx, dz, st] of [[1, 0, 1], [-1, 0, 0], [0, 1, 3], [0, -1, 2]] as const) if (!rock.get(x + dx, y, z + dz)) { rock.set(x + dx, y, z + dz, B.glow_lichen!, st); break; }
  }
  // big dripstone columns (the pillar under "fell", and two at the sides)
  const column = (cx: number, cz: number, y0: number, y1: number, r0: number) => {
    for (let y = y0; y <= y1; y++) { const k = (y - y0) / (y1 - y0), rr = r0 * (1 - 0.6 * Math.sin(k * Math.PI)) + 0.4; for (let x = Math.floor(cx - rr - 1); x <= cx + rr + 1; x++) for (let z = Math.floor(cz - rr - 1); z <= cz + rr + 1; z++) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) < rr) rock.set(x, y, z, hash3(x, y, z) < 0.8 ? B.dripstone_block! : hash3(x, y, z) < 0.9 ? B.tuff! : B.calcite!); }
  };
  column(-3.5, -6.5, 1, 38, 2.0); column(-12.5, -26.5, 1, 80, 3.4); column(13.5, -20.5, 1, 60, 2.6);
  // amethyst geodes on the walls
  const geode = (c: V3, rad: number) => {
    for (let x = Math.floor(c[0] - rad - 1); x <= c[0] + rad + 1; x++) for (let y = Math.floor(c[1] - rad - 1); y <= c[1] + rad + 1; y++) for (let z = Math.floor(c[2] - rad - 1); z <= c[2] + rad + 1; z++) {
      const d = Math.hypot(x + 0.5 - c[0], y + 0.5 - c[1], z + 0.5 - c[2]);
      if (d < rad - 1) rock.set(x, y, z, 0); else if (d < rad) rock.set(x, y, z, hash3(x, y, z) < 0.2 ? B.budding_amethyst! : B.amethyst_block!); else if (d < rad + 1 && rock.get(x, y, z)) rock.set(x, y, z, B.calcite!);
    }
    for (let x = Math.floor(c[0] - rad); x <= c[0] + rad; x++) for (let y = Math.floor(c[1] - rad); y <= c[1] + rad; y++) for (let z = Math.floor(c[2] - rad); z <= c[2] + rad; z++)
      if (!rock.get(x, y, z) && (rock.get(x, y - 1, z) === B.amethyst_block || rock.get(x, y - 1, z) === B.budding_amethyst) && hash3(x, y, z) < 0.5) rock.set(x, y, z, hash3(x, y, z + 1) < 0.6 ? B.amethyst_cluster! : B.large_amethyst_bud!);
  };
  geode([-9, 31, -9], 2.4); geode([13, 47, -14], 2.6); geode([-14, 16, 10], 2.2); geode([10, 66, -26], 2.6);
  // waterfalls (thin columns from the back wall into the pond) + one at the side
  const falls: V3[] = [];
  for (const [fx, fz, top] of [[-4, -30, 88], [5, -30, 82], [10, -20, 74], [-9, -22, 66]] as [number, number, number][]) {
    let z = fz; for (; z > Z0; z--) if (rock.get(fx, top, z)) break;
    const zz = z + 1; for (let y = top; y >= 0; y--) { if (rock.get(fx, y, zz) && rock.get(fx, y, zz) !== B.water && y < top - 2) { rock.set(fx, y, zz, B.water!); } else if (!rock.get(fx, y, zz)) rock.set(fx, y, zz, B.water!); }
    falls.push([fx + 0.5, top, zz + 0.5]);
  }
  // ---- walkways: oak slab deck + fence posts + lanterns, spanning wall to wall diagonally
  const lanterns: V3[] = [];
  const walkway = (a: V3, b: V3) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]));
    const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
    for (let s = 0; s <= n; s++) {
      const u = s / n, fx = a[0] + dx * u, fz = a[2] + dz * u, X = Math.round(fx), Z = Math.round(fz), Y = Math.round(a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * -1.5);
      walk.set(X, Y, Z, B.oak_slab!, 1);
      if (s % 4 === 0) for (const sd of [1, -1]) {
        const PX = Math.round(fx + nx * sd * 1.0), PZ = Math.round(fz + nz * sd * 1.0);
        walk.set(PX, Y, PZ, B.oak_slab!, 1); walk.set(PX, Y + 1, PZ, B.oak_fence!);
        if (s % 8 === 0 && sd === 1) { walk.set(PX, Y + 2, PZ, B.lantern!); lanterns.push([PX + 0.5, Y + 2.5, PZ + 0.5]); }
      }
      if (s % 9 === 5) walk.put(X, Y - 1, Z, B.cobweb!);
    }
  };
  walkway([9, 36, -22], [11, 37, 24]);
  walkway([-9, 18, -20], [5, 20, 22]);
  for (const [px, pz, top] of [[-7, -15, 18], [3, 18, 20]] as [number, number, number][]) for (let y = top - 1; y > 0; y--) { if (rock.get(px, y, pz) && cav(px, y, pz) > 1) break; walk.set(px, y, pz, B.stripped_oak_log!); }
  // ---- glade dressing (floor): grass, petals, flowers, terraces, cherry trees, dripstone cones
  for (let x = -30; x <= 30; x++) for (let z = -40; z <= 46; z++) {
    const fy = floorY(x, z); if (rock.get(x, fy, z) !== B.grass || rock.get(x, fy + 1, z)) continue;
    if (pond(x, z)) continue;
    const near = Math.hypot(x - 0.5, z - 4) < 2.5, lane = Math.abs(x - 0.8) < 4 && z > 5 && z < 16, sheZone = Math.abs(x) < 9 && z <= 2 && z > -8;
    const v = hash3(x, z, 77), pet = fbm2(x / 4, z / 4, 9, 2);
    if (sheZone) { if (pet > 0.74) glade.set(x, fy + 1, z, B.white_petals!); continue; }
    if ((pet > 0.42 || Math.hypot(x - 0.5, z - 4.6) < 7) && !near) glade.set(x, fy + 1, z, hash3(x, z, 5) < 0.9 ? B.white_petals! : B.pink_petals!);
    else if (lane) continue;
    else if (v < 0.3) glade.set(x, fy + 1, z, B.short_grass!);
    else if (v < (Math.abs(x) > 9 ? 0.48 : 0.36)) glade.set(x, fy + 1, z, [B.poppy!, B.tulip_red!, B.cornflower!, B.allium!, B.azure_bluet!, B.oxeye_daisy!, B.tulip_pink!, B.tulip_orange!, B.tulip_white!, B.lily_of_the_valley!][Math.floor(hash3(x, z, 78) * 10)]!);
    else if (v < 0.5 && Math.abs(x) > 12) glade.set(x, fy + 1, z, B.fern!);
    else if (v < 0.505 && (Math.abs(x) > 16 || z < -12)) for (let k = 0; k < 2; k++) glade.set(x, fy + 1 + k, z, B[`pointed_dripstone_up_${k ? 'tip' : 'frustum'}`]!);
  }
  for (const [tx, tz, s] of [[13, -4, 0.95], [15, -14, 1.0], [-14, -10, 0.9], [-15, 6, 0.8]] as [number, number, number][]) tree(glade, 'cherry', tx, floorY(tx, tz) + 1, tz, { size: s, seed: tx * 7 + tz });
  for (const [tx, tz] of [[-15, -18], [16, -22], [-16, 18]] as [number, number][]) tree(glade, 'azalea', tx, floorY(tx, tz) + 1, tz, { size: 1.4, seed: tx });
  // ---- letters (TTF -> voxels)
  const letters: LetterSet[] = [];
  const place = (name: string, font: Font, text: string, size: number, o: { x: number; y: number; z: number; t: number; depth?: number; mat: (x: number, y: number, z: number, top: boolean, g: number, edge: boolean) => number; ls?: number; flat?: boolean; bold?: number; center?: boolean }) => {
    const v = voxelText(font, text, size, { letterSpacing: o.ls ?? 0.04, bold: o.bold });
    const cells: LetterSet['cells'] = [], S = new Set(v.cells.map((c) => c[0] + ',' + c[1]));
    const isEdge = (cx: number, cy: number) => !S.has(cx + 1 + ',' + cy) || !S.has(cx - 1 + ',' + cy) || !S.has(cx + ',' + (cy + 1)) || !S.has(cx + ',' + (cy - 1));
    const ox = o.center === false ? 0 : -Math.round(v.width / 2);
    for (const [cx, cy, g] of v.cells) {
      const top = !S.has(cx + ',' + (cy + 1));
      for (let d = 0; d < (o.depth ?? 2); d++) {
        const x = o.x + ox + cx, y = o.flat ? o.y : o.y + cy, z = o.flat ? o.z - cy : o.z - d;
        cells.push({ x, y: o.flat ? y : y, z, id: o.mat(x, y, z, top && d === 0, g, isEdge(cx, cy) || d > 0), g });
        if (o.flat) break;
      }
    }
    letters.push({ name, cells, t: o.t, glyphs: text.length });
    return v;
  };
  place('till', F.serifB, 'Till', 13, { x: -4, y: 49, z: -26, t: 0.0, depth: 2, mat: (x, y, z, top, g, edge) => (edge ? B.birch_planks! : B.white_concrete_powder!) });
  { // the serif "I": stem 3 x 13 with 8 x 2 serif bars, glowing purpur
    const cells: LetterSet['cells'] = [], ix = 4, iy = 46, iz = -9;
    for (let y = 0; y < 8; y++) for (let x = -2; x <= 2; x++) for (let d = 0; d < 2; d++) {
      const bar = y < 1 || y > 6, stem = x >= -1 && x <= 0; if (!bar && !stem) continue;
      cells.push({ x: ix + x, y: iy + y, z: iz - d, id: hash3(x, y, d) < 0.6 ? B.fx_glow_lavender! : B.purpur_block!, g: 0 });
    }
    letters.push({ name: 'i', cells, t: 0.42, glyphs: 1 });
  }
  place('fell', F.round, 'fell', 10, { x: -2, y: 38, z: -5, t: 0.8, depth: 2, ls: 0.06, mat: (x, y, z, top, g, edge) => (top ? B.moss_block! : edge ? B.lime_concrete! : B.lime_concrete_powder!) });
  place('straight', F.round, 'straight', 9, { x: 4, y: 27, z: -2, t: 1.48, depth: 2, ls: 0.05, mat: (x, y, z, top, g, edge) => (edge ? B.stripped_oak_log! : B.birch_planks!) });
  place('down', F.round, 'down', 12, { x: 0, y: 1, z: -15, t: 2.66, depth: 2, ls: 0.06, mat: (x, y, z, top, g, edge) => (top ? B.moss_block! : edge ? B.mossy_stone_bricks! : B.white_concrete_powder!) });
  place('she', F.harlow, 'she', 14, { x: 0, y: 1, z: 1, t: 3.52, flat: true, bold: 0.5, mat: () => B.pink_petals! });
  place('was', F.round, 'was', 12, { x: 0, y: 1, z: -9, t: 4.6, depth: 2, mat: (x, y, z, top, g, edge) => (top ? B.cherry_leaves! : edge ? B.polished_blackstone! : B.blackstone!) });
  place('a', F.round, 'a', 12, { x: 0, y: 8, z: -9, t: 6.0, depth: 2, mat: (x, y, z, top, g, edge) => (edge ? B.pink_wool! : B.cherry_leaves!) });
  // the letters own their cells: clear plants / petals underneath them
  for (const L of letters) for (const c of L.cells) { glade.set(c.x, c.y, c.z, 0); if (L.name !== 'she' && rock.get(c.x, c.y, c.z) && L.name !== 'till') rock.set(c.x, c.y, c.z, 0); }
  // E break-up: everything vanishes from the outside in, noisy, 8.5 -> 9.9 (pair at the glade centre)
  const vanish = (x: number, y: number, z: number) => 8.55 + Math.min(1, Math.hypot(x - 0.5, (y - 2) * 0.7, z - 4) / 50) * 0.5 + hash3(x, y, z) * 0.9;
  void r; void STATE;
  return { rock, glade, letters, walk, vanish, lanterns, falls, floorY, anchors: { land: CAVE.land } };
}
