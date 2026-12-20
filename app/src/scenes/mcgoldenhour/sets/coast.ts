// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// COAST (PURE): a sunset Amalfi-style coast in one coordinate frame (origin = world origin). Sea at y 0 toward -z (the sun
// sets over it), stratified cliffs, a terraced stucco town with a majolica dome, the coast road on the cliff edge that
// crosses coves on arches and then runs out to sea as an unfinished viaduct (the car flies off its end), a striped
// lighthouse on the western headland, and the hillside landmark letters "two lovers". Used at sunset (A), at night
// (A': lighthouse beam + town blackout) and at sunset again (A''). Every column is filled only where the camera can see
// (surface shell + exposed cliff faces) so compose stays fast.
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { fbm2, hash3, rng, type V3 } from '../../../engine/voxel/core/math';
import { cylinder, dome, sphere } from '../../../engine/voxel/gen/brush';
import { voxelText, type Font } from '../../icefairy/lib/vfont';
import './blocks';

export const X0 = -190, X1 = 200, Z0 = -80, Z1 = 160;
/** coastline z (land for z >= zc) of the main coast */
export const zc = (x: number) => 20 + 9 * Math.sin(x * 0.035 + 1) + 3 * Math.sin(x * 0.11);
/** road centreline z along the coast (x >= -48) */
export const zr = (x: number) => 25 + 3 * Math.sin(x * 0.02);
export const ROAD_Y = 34;
export const HEAD = { c: [-128, -6] as [number, number], r: [34, 42] as [number, number], top: 27 };
export const LIGHTHOUSE: V3 = [-128, 27, -24];
export const LAMP_Y = 64.5;
/** road polyline: coast run (east -> west) then the viaduct out to sea, ending mid-air */
export const ROAD: V3[] = (() => {
  const P: V3[] = [];
  for (let x = 170; x >= -44; x -= 6) P.push([x, ROAD_Y, zr(x)]);
  P.push([-52, ROAD_Y - 1, 16], [-58, ROAD_Y - 4, 4], [-62, ROAD_Y - 9, -10], [-64, ROAD_Y - 15, -24], [-65, ROAD_Y - 19, -36]);
  return P;
})();
export const ROAD_END = ROAD[ROAD.length - 1]!;
const segLen = ROAD.slice(1).map((p, i) => Math.hypot(p[0] - ROAD[i]![0], p[1] - ROAD[i]![1], p[2] - ROAD[i]![2]));
export const ROAD_LEN = segLen.reduce((a, b) => a + b, 0);
/** point + heading (yaw, atan2 of the travel direction) at arc length `d` from the road start */
export function roadAt(d: number): { p: V3; yaw: number; pitch: number } {
  let i = 0, acc = 0;
  d = Math.max(0, Math.min(ROAD_LEN - 1e-3, d));
  while (i < segLen.length - 1 && acc + segLen[i]! < d) { acc += segLen[i]!; i++; }
  const a = ROAD[i]!, b = ROAD[i + 1]!, f = (d - acc) / segLen[i]!;
  const p: V3 = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  // smooth the heading over a short window (polyline corners)
  const ahead = (k: number) => { let j = i, ac = acc, dd = Math.min(ROAD_LEN - 1e-3, Math.max(0, d + k)); while (j < segLen.length - 1 && ac + segLen[j]! < dd) { ac += segLen[j]!; j++; } while (j > 0 && ac > dd) { j--; ac -= segLen[j]!; } const A = ROAD[j]!, Bp = ROAD[j + 1]!, g = (dd - ac) / segLen[j]!; return [A[0] + (Bp[0] - A[0]) * g, A[1] + (Bp[1] - A[1]) * g, A[2] + (Bp[2] - A[2]) * g] as V3; };
  const q0 = ahead(-4), q1 = ahead(4), dx = q1[0] - q0[0], dz = q1[2] - q0[2], dy = q1[1] - q0[1];
  return { p, yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
}
/** the overlook lay-by (A'' ending): car parked facing the sea */
export const OVERLOOK: V3 = [22, ROAD_Y, zr(22) - 1];
/** sign letters: "two" higher up the hill, "lovers" below it, facing the sea (-z) */
export const SIGN = { two: [-44, 0, 56] as V3, lovers: [-46, 0, 45] as V3 };

const inHead = (x: number, z: number) => ((x - HEAD.c[0]) / HEAD.r[0]) ** 2 + ((z - HEAD.c[1]) / HEAD.r[1]) ** 2 <= 1 + fbm2(x * 0.08, z * 0.08, 7) * 0.25;
const townZone = (x: number, z: number) => x > -50 && x < 160 && z > zr(x) + 9 && z < 150;

export interface CoastOut {
  land: Grid; town: Grid; water: Grid; lamp: Grid; sign: { cells: { p: V3; id: number; word: 0 | 1; k: number }[] };
  height: (x: number, z: number) => number;
  windows: Map<string, number>;
  lamps: V3[];
  /** blackout time per world block (song s) for the night act: streets go dark outward from the lighthouse */
  blackout: (x: number, z: number) => number;
  /** sea-rise words + their spots */
}

export function buildCoast(F: { sign: Font }): CoastOut {
  const land = new Grid('coast_land'), town = new Grid('coast_town'), water = new Grid('coast_water'), lamp = new Grid('coast_lamp');
  const NX = X1 - X0 + 1, NZ = Z1 - Z0 + 1, H = new Int16Array(NX * NZ).fill(-99);
  const idx = (x: number, z: number) => (x - X0) * NZ + (z - Z0);
  const hAt = (x: number, z: number) => (x < X0 || x > X1 || z < Z0 || z > Z1 ? -99 : H[idx(x, z)]!);
  // ---------------------------------------------------------------- heights
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    let h = -99;
    const n = fbm2(x * 0.05, z * 0.05, 3) * 3;
    if (z >= zc(x) - 3 && x > -100) {
      const dz = z - zc(x), n1 = fbm2(x * 0.07, z * 0.07, 5), jag = fbm2(x * 0.21, z * 0.21, 8) * 4 * (1 - Math.min(1, Math.max(0, dz - 6) / 10));
      const cliff = 2 + 27 * Math.min(1, Math.max(0, (dz + 3 + jag) / (8 + n1 * 5)) ** 0.7);
      const rise = Math.min(60, Math.max(0, dz - 9) * 0.42);
      h = Math.round(cliff + rise + n * Math.min(1, Math.max(0, dz) / 8));
      if (townZone(x, z)) h = 31 + Math.floor((h - 31) / 4) * 4;
      if (x >= -48 && Math.abs(z - zr(x)) <= 4.5) h = ROAD_Y - 1;
      else if (x >= -48 && z > zr(x) + 4.5 && z < zr(x) + 12) h = Math.max(h, ROAD_Y + 1);
    }
    if (inHead(x, z)) h = Math.max(h, Math.round(HEAD.top + n * 0.6 - Math.max(0, Math.hypot((x - HEAD.c[0]) / HEAD.r[0], (z - HEAD.c[1]) / HEAD.r[1]) - 0.8) * 30));
    if (h > -99 && h < 2) h = -99;
    H[idx(x, z)] = h;
  }
  // ---------------------------------------------------------------- terrain shell + cliff faces
  const strata = (x: number, y: number, z: number) => {
    const k = Math.floor((y + fbm2(x * 0.04, z * 0.04, 11) * 5) / 4), r = hash3(x, y, z), m = fbm2(x * 0.09, y * 0.09 + z * 0.05, 13);
    if (m > 0.62 && r < 0.6) return B.mossy_cobble!; if (r < 0.06) return B.cobble!; if (r < 0.1) return B.andesite!;
    return [B.stone!, B.andesite!, B.stone!, B.tuff!, B.stone!, B.andesite!, B.stone!, B.diorite!][((k % 8) + 8) % 8]!;
  };
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    const h = hAt(x, z); if (h === -99) continue;
    let low = h;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) low = Math.min(low, hAt(x + dx!, z + dz!));
    const y0 = low === -99 ? -3 : Math.min(h - 3, low - 1);
    for (let y = y0; y <= h; y++) {
      const top = y === h, inRoad = x >= -48 && Math.abs(z - zr(x)) <= 4.5 && y === h;
      let id = strata(x, y, z);
      if (inRoad) id = Math.abs(z - zr(x)) < 0.6 && (Math.floor(x / 3) & 1) ? B.asphalt_line! : B.asphalt!;
      else if (top) id = y < 4 ? B.sand! : townZone(x, z) ? (hash3(x, z, 1) < 0.5 ? B.path! : B.grass_green!) : B.grass_green!;
      else if (y > h - 3 && h > 8 && low >= h - 1) id = B.dirt!;
      land.set(x, y, z, id);
    }
    if (low !== -99 && h - low >= 3 && h > 6 && hash3(x, h, z) < 0.25) { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (hAt(x + dx!, z + dz!) < h - 2) for (let y = h - 1; y > h - 1 - Math.floor(hash3(z, x, h) * 5); y--) land.put(x + dx!, y, z + dz!, B.vine!); }
    if (low !== -99 && h - low <= 2 && h > 5 && h < 33 && hash3(x, z, 12) < 0.12) { land.put(x, h + 1, z, hash3(x, z, 13) < 0.5 ? B.azalea_leaves! : B.oak_leaves!); if (hash3(x, z, 14) < 0.4) land.put(x, h + 2, z, B.flowering_azalea_leaves!); }
    if (h > 6 && !townZone(x, z) && !(x >= -48 && Math.abs(z - zr(x)) <= 6)) {
      const r = hash3(x, z, 9);
      if (r < 0.18) land.put(x, h + 1, z, B.short_grass!); else if (r < 0.22) land.put(x, h + 1, z, [B.poppy!, B.dandelion!, B.cornflower!, B.oxeye_daisy!][Math.floor(r * 100) % 4]!);
    }
  }
  // sea + shore rocks
  for (let x = X0 - 380; x <= X1 + 380; x++) for (let z = -620; z <= Z1; z++) {
    if (hAt(x, z) !== -99 && hAt(x, z) > 0) continue;
    if (z > 70) continue;
    water.set(x, 0, z, B.water!);
    const nearLand = hAt(x, z + 3) > -99 || hAt(x + 3, z) > -99 || hAt(x - 3, z) > -99 || hAt(x, z - 3) > -99;
    if (nearLand && hash3(x, z, 4) < 0.3) { const hh = Math.floor(hash3(z, x, 4) * 3); for (let y = -1; y <= hh; y++) land.set(x, y, z, hash3(x, y, z) < 0.3 ? B.mossy_cobble! : B.stone!); }
  }
  // ---------------------------------------------------------------- road: sea wall, arches over coves, lamps, the viaduct out to sea
  const lamps: V3[] = [];
  for (let x = -48; x <= 170; x++) {
    const zc0 = Math.round(zr(x));
    for (let dz = -4; dz <= 4; dz++) {
      const z = zc0 + dz;
      if (hAt(x, z) === -99 || hAt(x, z) < ROAD_Y - 1) { // over water / low ground: deck + arch piers
        land.set(x, ROAD_Y - 1, z, Math.abs(dz) < 0.6 && (Math.floor(x / 3) & 1) ? B.asphalt_line! : B.asphalt!);
        land.set(x, ROAD_Y - 2, z, B.stone_bricks!);
        const ph = ((x % 16) + 16) % 16, yS = ROAD_Y - 11, top = ph < 3 ? -99 : yS + Math.sqrt(Math.max(0, 6.6 ** 2 - (ph - 9) ** 2));
        const g0 = Math.max(-2, hAt(x, z) === -99 ? -2 : hAt(x, z));
        for (let y = g0; y < ROAD_Y - 2; y++) if (ph < 3 || y >= top) land.set(x, y, z, hash3(x, y, z) < 0.15 ? B.mossy_stone_bricks! : y >= ROAD_Y - 4 ? B.stone_bricks! : (ph === 0 || ph === 2) && y < yS ? B.chiseled_stone_bricks! : B.stone_bricks!);
      }
    }
    land.set(x, ROAD_Y, zc0 - 5, B.stone_bricks_wall!); land.set(x, ROAD_Y - 1, zc0 - 5, B.stone_bricks!);
    if (x % 12 === 0) { const lz = zc0 - 5; land.set(x, ROAD_Y + 1, lz, B.dark_iron_fence!); land.set(x, ROAD_Y + 2, lz, B.dark_iron_fence!); land.set(x, ROAD_Y + 3, lz, B.dark_iron_fence!); lamp.set(x, ROAD_Y + 4, lz, B.lantern!); lamps.push([x + 0.5, ROAD_Y + 4.5, lz + 0.5]); }
  }
  // viaduct out to sea (from x -44 along the last polyline points), tall arches standing in the water, broken end
  for (let d = 0; d < 80; d += 0.5) {
    const i0 = ROAD.findIndex((p) => p[0] < -44); const base = segLen.slice(0, Math.max(0, i0 - 1)).reduce((a, b) => a + b, 0);
    const dd = base + d; if (dd > ROAD_LEN) break;
    const R = roadAt(dd), sx = Math.cos(R.yaw), sz = -Math.sin(R.yaw);
    const broken = dd > ROAD_LEN - 7;
    for (let w = -4; w <= 4; w++) {
      const x = Math.round(R.p[0] + sx * w), z = Math.round(R.p[2] + sz * w), y = Math.round(R.p[1]) - 1;
      if (broken && hash3(x, w, z) < (dd - (ROAD_LEN - 7)) / 7) continue;
      land.set(x, y, z, Math.abs(w) < 1 && (Math.floor(dd / 3) & 1) ? B.asphalt_line! : B.asphalt!); land.set(x, y - 1, z, B.stone_bricks!);
      if (Math.abs(w) === 4) land.set(x, y + 1, z, B.stone_bricks_wall!);
      const ph = ((Math.floor(dd) % 16) + 16) % 16, yS = Math.max(2, y - 10), top = ph < 3 ? -99 : yS + Math.sqrt(Math.max(0, 6.6 ** 2 - (ph - 9) ** 2)) * Math.min(1, (y - 2) / 12);
      if (!broken) for (let yy = -2; yy < y - 1; yy++) if (ph < 3 || yy >= top) land.set(x, yy, z, hash3(x, yy, z) < 0.18 ? B.mossy_stone_bricks! : B.stone_bricks!);
    }
  }
  // scaffolding + loose blocks at the broken end
  { const E = ROAD_END; for (let k = 0; k < 6; k++) { const x = Math.round(E[0] + (k - 3) * 1.4), z = Math.round(E[2] + 6); for (let y = 0; y < E[1] - 1; y++) land.set(x, y, z, B.scaffolding!); } }
  // ---------------------------------------------------------------- town: stucco houses on terraces, majolica dome, bougainvillea, cypresses
  const windows = new Map<string, number>();
  const stucco = [B.gh_stucco_white!, B.gh_stucco_white!, B.gh_stucco_peach!, B.gh_stucco_pink!, B.gh_stucco_yellow!, B.gh_stucco_ochre!, B.gh_stucco_blue!];
  const R0 = rng(41);
  const occupied = new Set<string>();
  const house = (x0: number, z0: number, w: number, d: number, floors: number, seed: number) => {
    let y0 = -99, ymin = 999;
    for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) { const h = hAt(x, z); if (h === -99) return; y0 = Math.max(y0, h); ymin = Math.min(ymin, h); }
    if (y0 - ymin > 6) return;
    for (let x = x0 - 1; x <= x0 + w; x++) for (let z = z0 - 1; z <= z0 + d; z++) if (occupied.has(`${x >> 1},${z >> 1}`)) return;
    for (let x = x0 - 1; x <= x0 + w; x++) for (let z = z0 - 1; z <= z0 + d; z++) occupied.add(`${x >> 1},${z >> 1}`);
    const wall = stucco[seed % stucco.length]!, top = y0 + floors * 4;
    for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) for (let y = ymin - 1; y <= y0; y++) town.set(x, y, z, y === y0 ? B.smooth_stone! : B.stone_bricks!);
    for (let y = y0 + 1; y <= top; y++) for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) {
      const edgeX = x === x0 || x === x0 + w - 1, edgeZ = z === z0 || z === z0 + d - 1; if (!edgeX && !edgeZ) continue;
      const ly = (y - y0 - 1) % 4, corner = edgeX && edgeZ, along = edgeZ ? x - x0 : z - z0;
      const win = !corner && (ly === 1 || ly === 2) && along % 3 === 1;
      if (win) { const lit = hash3(x, y, z) < 0.62; town.set(x, y, z, lit ? B.window_warm! : B.black_stained_glass!); if (lit) windows.set(`${x},${y},${z}`, 1); }
      else town.set(x, y, z, ly === 0 && y > y0 + 1 ? B.smooth_sandstone! : wall);
    }
    // roof: flat terrace with parapet + pergola, or clay tile pyramid
    if (seed % 3) {
      for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) { town.set(x, top + 1, z, B.smooth_sandstone!); if (x === x0 || z === z0 || x === x0 + w - 1 || z === z0 + d - 1) town.set(x, top + 2, z, wall); }
      if (seed % 5 === 1) { for (const [px, pz] of [[x0 + 1, z0 + 1], [x0 + w - 2, z0 + 1], [x0 + 1, z0 + d - 2], [x0 + w - 2, z0 + d - 2]]) { town.set(px!, top + 2, pz!, B.oak_fence!); town.set(px!, top + 3, pz!, B.oak_fence!); } for (let x = x0 + 1; x < x0 + w - 1; x++) for (let z = z0 + 1; z < z0 + d - 1; z++) if (hash3(x, z, 3) < 0.7) town.set(x, top + 4, z, B.flowering_azalea_leaves!); }
    } else {
      for (let k = 0; k <= Math.ceil(Math.min(w, d) / 2); k++) for (let x = x0 - 1 + k; x <= x0 + w - k; x++) for (let z = z0 - 1 + k; z <= z0 + d - k; z++) {
        const ring = x === x0 - 1 + k || z === z0 - 1 + k || x === x0 + w - k || z === z0 + d - k; if (ring) town.set(x, top + 1 + k, z, B.clay_tile_roof!);
      }
    }
    // balcony with railing + flowers on the sea face (-z)
    if (floors > 1 && seed % 2 === 0) { const y = y0 + 5; for (let x = x0 + 1; x < x0 + w - 1; x++) { town.put(x, y - 1, z0 - 1, B.smooth_sandstone!); town.put(x, y, z0 - 1, hash3(x, y, 2) < 0.4 ? B.flowering_azalea_leaves! : B.iron_bars!); } }
    // bougainvillea clusters climbing a wall
    if (seed % 4 === 3) { const fx = x0 + Math.floor(hash3(seed, 1, 1) * w); for (let y = y0 + 1; y <= top + 1; y++) for (let dx = -1; dx <= 1; dx++) if (hash3(fx + dx, y, seed) < 0.75) town.put(fx + dx, y, z0 - 1, hash3(fx, y, dx) < 0.5 ? B.flowering_azalea_leaves! : B.pink_wool!); }
  };
  for (let gz = 0; gz < 34; gz++) for (let gx = 0; gx < 52; gx++) {
    const x0 = -50 + gx * 4 + Math.floor(R0() * 3), z0 = 30 + gz * 4 + Math.floor(R0() * 3);
    if (!townZone(x0, z0) || !townZone(x0 + 7, z0 + 7)) continue;
    if (Math.abs(x0 - SIGN.lovers[0]) < 34 && z0 > 34 && z0 < 66) continue;
    if (Math.hypot(x0 - 52, z0 - 70) < 14) continue;
    if (R0() < 0.18) continue;
    house(x0, z0, 5 + Math.floor(R0() * 4), 5 + Math.floor(R0() * 3), 1 + Math.floor(R0() * 2.6), gx * 7 + gz * 13);
  }
  // majolica-dome church on its own terrace
  { const cx = 52, cz = 70, y0 = hAt(cx, cz) === -99 ? 50 : hAt(cx, cz);
    for (let x = cx - 7; x <= cx + 7; x++) for (let z = cz - 9; z <= cz + 9; z++) for (let y = y0 - 6; y <= y0 + 12; y++) {
      const edge = x === cx - 7 || x === cx + 7 || z === cz - 9 || z === cz + 9; if (y <= y0) town.set(x, y, z, B.stone_bricks!); else if (edge) town.set(x, y, z, (y - y0) % 6 === 0 ? B.smooth_sandstone! : (y - y0) % 6 >= 2 && (y - y0) % 6 <= 4 && (x + z) % 4 === 0 ? B.window_warm! : B.gh_stucco_white!);
    }
    for (let x = cx - 7; x <= cx + 7; x++) for (let z = cz - 9; z <= cz + 9; z++) town.set(x, y0 + 13, z, B.smooth_sandstone!);
    cylinder(town, cx, cz, y0 + 14, y0 + 18, 5, B.gh_stucco_white!, { inner: 4 });
    dome(town, [cx, y0 + 19, cz], 6, (x, y, z) => (((x + y + z) & 1) ? B.yellow_glazed_terracotta! : B.lime_glazed_terracotta!), 1);
    for (let y = y0 + 25; y <= y0 + 28; y++) town.set(cx, y, cz, y === y0 + 28 ? B.gold_block! : B.gh_stucco_white!);
    for (let y = y0 + 1; y <= y0 + 26; y++) for (let x = cx + 9; x <= cx + 12; x++) for (let z = cz - 9; z <= cz - 6; z++) if (x === cx + 9 || x === cx + 12 || z === cz - 9 || z === cz - 6) town.set(x, y, z, y > y0 + 20 && (x === cx + 10 || x === cx + 11 || z === cz - 8 || z === cz - 7) ? B.air! : B.gh_stucco_yellow!);
    dome(town, [cx + 10.5, y0 + 27, cz - 7.5], 2.5, B.lime_glazed_terracotta!, 1);
  }
  // cypresses + umbrella pines on the slopes, lemon bushes
  for (let k = 0; k < 220; k++) {
    const x = Math.floor(-60 + hash3(k, 1, 7) * 230), z = Math.floor(zr(x) + 8 + hash3(k, 2, 7) * 130), h = hAt(x, z);
    if (h === -99 || town.get(x, h + 1, z) || town.get(x, h, z)) continue;
    if (hash3(k, 3, 7) < 0.55) { const th = 6 + Math.floor(hash3(k, 4, 7) * 5); for (let y = h + 1; y <= h + th; y++) { land.set(x, y, z, y < h + 2 ? B.spruce_log! : B.spruce_leaves!); if (y > h + 2 && y < h + th - 1) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) land.put(x + dx!, y, z + dz!, B.spruce_leaves!); } }
    else if (hash3(k, 3, 7) < 0.8) { const th = 5 + Math.floor(hash3(k, 5, 7) * 3); for (let y = h + 1; y <= h + th; y++) land.set(x, y, z, B.acacia_log!); for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if (dx * dx + dz * dz <= 10) { land.put(x + dx, h + th + 1, z + dz, B.dark_oak_leaves!); if (dx * dx + dz * dz <= 4) land.put(x + dx, h + th + 2, z + dz, B.dark_oak_leaves!); } }
    else { land.put(x, h + 1, z, B.oak_leaves!); land.put(x + 1, h + 1, z, B.oak_leaves!); land.put(x, h + 2, z, hash3(k, 6, 7) < 0.5 ? B.oak_leaves! : B.yellow_concrete_powder!); }
  }
  // ---------------------------------------------------------------- lighthouse on the headland
  { const [lx, ly, lz] = LIGHTHOUSE;
    for (let y = ly - 4; y <= ly + 1; y++) for (let x = lx - 6; x <= lx + 6; x++) for (let z = lz - 6; z <= lz + 6; z++) if ((x - lx) ** 2 + (z - lz) ** 2 <= 36) land.set(x, y, z, y === ly + 1 ? B.polished_andesite! : B.stone_bricks!);
    for (let y = ly + 2; y <= ly + 34; y++) { const r = 4 - (y - ly) * 0.022; cylinder(land, lx, lz, y, y, r, Math.floor((y - ly) / 6) % 2 ? B.red_concrete! : B.white_concrete!, { inner: r - 1.2 }); if ((y - ly) % 9 === 4) land.set(Math.round(lx - r), y, lz, B.window_warm!); }
    const gy = ly + 35; for (let x = lx - 5; x <= lx + 5; x++) for (let z = lz - 5; z <= lz + 5; z++) { const d2 = (x - lx) ** 2 + (z - lz) ** 2; if (d2 <= 25) land.set(x, gy, z, B.polished_blackstone!); if (d2 <= 25 && d2 > 16) land.set(x, gy + 1, z, B.iron_bars!); }
    for (let y = gy + 1; y <= gy + 4; y++) for (let x = lx - 3; x <= lx + 3; x++) for (let z = lz - 3; z <= lz + 3; z++) { const d2 = (x - lx) ** 2 + (z - lz) ** 2; if (d2 <= 9 && d2 > 5) land.set(x, y, z, y === gy + 4 ? B.gold_block! : (x === lx || z === lz) ? B.iron_bars! : B.glass_pane!); else if (d2 <= 2) lamp.set(x, y, z, B.gh_lamp!); }
    dome(land, [lx, gy + 5, lz], 3.2, B.red_concrete!, 1); land.set(lx, gy + 9, lz, B.lightning_rod ?? B.iron_bars!);
    for (let x = lx + 6; x <= lx + 13; x++) for (let z = lz + 2; z <= lz + 8; z++) for (let y = ly + 2; y <= ly + 6; y++) if (x === lx + 6 || x === lx + 13 || z === lz + 2 || z === lz + 8 || y === ly + 6) town.set(x, y, z, y === ly + 6 ? B.clay_tile_roof! : (y === ly + 4 && (x + z) % 3 === 0) ? B.window_warm! : B.gh_stucco_white!);
  }
  // ---------------------------------------------------------------- hillside landmark letters (rise out of the hill on their onsets)
  const cells: CoastOut['sign']['cells'] = []; const signBase: number[] = [0, 0];
  const word = (txt: string, at: V3, size: number, wi: 0 | 1, baseOver?: number) => {
    const vt = voxelText(F.sign, txt, size, { letterSpacing: 0.02 });
    const ox = Math.round(at[0] + vt.width / 2), hz = at[2];
    let base = -99; for (let f = 0; f <= 1; f += 0.05) for (let dz = -1; dz <= 6; dz++) base = Math.max(base, hAt(Math.round(ox - vt.width * f), Math.round(hz) + dz)); base += 1;
    if (baseOver !== undefined) {
      const ground = base; base = baseOver;
      // timber posts under the upper row (rise with it)
      for (const f of [0.15, 0.5, 0.85]) { const x = Math.round(ox - vt.width * f); for (let y = ground; y < base; y++) cells.push({ p: [x, y, hz + 2], id: B.dark_oak_fence!, word: wi, k: 0 }); }
    }
    signBase[wi] = base;
    const S = new Set(vt.cells.map((c) => `${c[0]},${c[1]}`));
    for (const [cx, cy, gi] of vt.cells) {
      const x = ox - cx, y = base + cy, edge = !S.has(`${cx + 1},${cy}`) || !S.has(`${cx - 1},${cy}`) || !S.has(`${cx},${cy + 1}`) || !S.has(`${cx},${cy - 1}`);
      for (let dz = 0; dz < 2; dz++) cells.push({ p: [x, y, hz + dz + Math.round(cy * 0.25)], id: edge ? B.orange_terracotta! : B.gh_stucco_white!, word: wi, k: gi });
    }
  };
  word('lovers', SIGN.lovers, 21, 1);
  word('two', [SIGN.lovers[0] + 2, 0, SIGN.lovers[2] + 1], 15, 0, signBase[1]! + 15);
  // blackout order: streets go dark outward from the lighthouse (43.40 -> 44.45)
  const blackout = (x: number, z: number) => 43.4 + Math.min(1.05, Math.max(0, (Math.hypot(x - LIGHTHOUSE[0], z - LIGHTHOUSE[2]) - 60) / 260) * 1.05) + hash3(x, z, 77) * 0.08;
  void sphere;
  return { land, town, water, lamp, sign: { cells }, height: (x, z) => hAt(Math.round(x), Math.round(z)), windows, lamps, blackout };
}
