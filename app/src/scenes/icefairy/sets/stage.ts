// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// STAGE frame (PURE), ICE "Fairy" 20.3-30.4 s. Local frame, y = 0 walking surface:
//  J  the purple portal tunnel (portal + crying obsidian + amethyst ring around a white quartz walkway, z -40..0),
//     the stage (smooth quartz deck x -4..30, z -6..4), the giant pixel moon (disc of white/pale blocks, craters) at
//     z -46 behind the stage;
//  K  the checker path (3 wide black/white wool, some segments sand / grass / cobweb / magma) from the stage's right
//     end into the void along -z, with floating mini islands (grass + cherry tree, red mushroom, blackstone obelisk);
//  L  the floating forest island at the end of the path (roses, oaks), heart-shaped hedge maze around a clearing.
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { hash3, fbm2, rng, type V3 } from '../../../engine/voxel/core/math';
import { tree } from '../../../engine/voxel/gen/trees';
import { heartMask } from './village';
import './blocks';

export const STG = { pathX: 424, pathZ0: -8, pathZ1: -214, islandC: [424, -270] as [number, number], islandR: 60, moon: [14, 14, -50] as V3, moonR: 17, moon2: [390, 15, -36] as V3 };
export interface StageOut { tunnel: Grid; stage: Grid; moon: Grid; path: Grid; islets: Grid; island: Grid; heartMaze: Grid; puffy: Grid; pathY: (z: number) => number; mazeC: V3 }

/** puffy voxel heart volume (front-facing +z): thickness grows toward the middle */
export function puffyHeart(g: Grid, c: V3, rows: number, mat: (x: number, y: number, z: number, surf: boolean) => number) {
  const hm = heartMask(rows), S = new Set(hm.map(([x, y]) => x + ',' + y));
  const dEdge = (x: number, y: number) => { for (let r = 1; r < rows; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (!S.has(x + dx! + ',' + (y + dy!))) return r; return rows; };
  for (const [x, y] of hm) {
    const th = Math.round(Math.sqrt(dEdge(x, y)) * 1.6);
    for (let z = -th; z <= th; z++) g.set(c[0] + x, c[1] + (rows - 1 - y), c[2] + z, mat(x, y, z, Math.abs(z) === th));
  }
}

export function buildStage(): StageOut {
  const tunnel = new Grid('tunnel'), stage = new Grid('stage'), moon = new Grid('moon'), path = new Grid('path'), islets = new Grid('islets'), island = new Grid('island'), heartMaze = new Grid('maze'), puffy = new Grid('puffy');
  const r = rng(17);
  // ---- J: portal tunnel around the walkway (z -44..-4), walkway quartz 3 wide
  for (let z = -46; z <= -14; z++) {
    for (let x = -1; x <= 1; x++) tunnel.set(x, 0, z, x === 0 ? B.quartz_bricks! : B.smooth_quartz!);
    for (let a = 0; a < 64; a++) {
      const th = (a / 64) * Math.PI * 2, rr = 11 + 2.5 * Math.sin(z * 0.3 + th * 3) + fbm2(a / 6, z / 6, 3, 2) * 3;
      const x = Math.round(Math.cos(th) * rr), y = Math.round(Math.sin(th) * rr * 0.8 + 3);
      if (y < -3) continue;
      const v = hash3(x, y, z); tunnel.set(x, y, z, v < 0.55 ? B.portal! : v < 0.75 ? B.crying_obsidian! : v < 0.88 ? B.obsidian! : B.amethyst_block!);
    }
  }
  for (let i = 0; i < 160; i++) { const z = -46 + Math.floor(r() * 32), th = r() * Math.PI * 2, rr = 4 + r() * 5; const x = Math.round(Math.cos(th) * rr), y = Math.round(Math.sin(th) * rr + 3); if (Math.abs(x) <= 2 && y <= 3) continue; tunnel.set(x, y, z, r() < 0.5 ? B.purple_stained_glass! : r() < 0.5 ? B.amethyst_block! : B.crying_obsidian!); }
  // ---- J: stage deck (smooth quartz, edge trim) at the end of the walkway
  for (let z = -13; z <= -7; z++) for (let x = -1; x <= 1; x++) stage.set(x, 0, z, x === 0 ? B.quartz_bricks! : B.smooth_quartz!);
  for (let x = -2; x <= 26; x++) for (let z = -6; z <= -2; z++) { const edge = z === -2 || z === -6; stage.set(x, 0, z, edge ? B.quartz_pillar! : hash3(x, 0, z) < 0.5 ? B.smooth_quartz! : B.quartz_block!); stage.set(x, -1, z, B.polished_blackstone!); }
  for (let z = -1; z <= 4; z++) for (let x = -1; x <= 1; x++) stage.set(x, 0, z, B.smooth_quartz!);
  for (let x = 18; x <= 26; x++) for (let z = -8; z <= -1; z++) stage.set(x, 0, z, (x + z) & 1 ? B.black_concrete! : B.white_concrete!);
  // ---- J: pixel moon (vertical disc facing +z) with pale craters, soft rim
  const [mx, my, mz] = STG.moon, R = STG.moonR;
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) {
    const d = Math.hypot(x, y); if (d > R) continue;
    const cr = [[-6, 5, 5], [7, -4, 4], [-3, -9, 3], [9, 8, 3], [-11, -2, 2.5], [2, 12, 2]].some(([cx, cy, rr]) => Math.hypot(x - cx!, y - cy!) < rr!);
    moon.set(mx + x, my + y, mz, d > R - 1.2 ? B.fx_moon_rim! : cr ? B.fx_moon_crater! : B.fx_moon!);
  }
  // second moon beside the start of the checker path (seen on the left as the hero lands, ICE 24.3)
  { const [mx2, my2, mz2] = STG.moon2; for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const d = Math.hypot(x, y); if (d > R) continue; const cr = [[-6, 5, 5], [7, -4, 4], [-3, -9, 3], [9, 8, 3]].some(([cx, cy, rr]) => Math.hypot(x - cx!, y - cy!) < rr!); moon.set(mx2 + x, my2 + y, mz2, d > R - 1.2 ? B.fx_moon_rim! : cr ? B.fx_moon_crater! : B.fx_moon!); } }
  // ---- K: checker path into the void (a new place: reached through the moon)
  const pathY = (z: number) => (z > -120 ? 0 : z > -170 ? Math.round(-(z + 120) * 0.12) : 6);
  for (let z = STG.pathZ0; z >= STG.pathZ1; z--) for (let x = STG.pathX - 1; x <= STG.pathX + 1; x++) {
    const seg = Math.floor(-z / 18) % 7, y = pathY(z);
    const id = seg === 3 ? (hash3(x, 0, z) < 0.5 ? B.sand! : B.sandstone!) : seg === 5 ? B.grass! : seg === 6 && hash3(x, 1, z) < 0.3 ? B.magma! : (x + z) & 1 ? B.black_wool! : B.white_wool!;
    path.set(x, y, z, id); if (seg === 5 && hash3(x, 2, z) < 0.3) path.set(x, y + 1, z, B.short_grass!); if (seg === 4 && hash3(x, 3, z) < 0.12) path.set(x, y + 1, z, B.cobweb!);
  }
  // floating mini islands + obelisks + floating item blocks around the path
  for (let i = 0; i < 46; i++) {
    const z = -20 - Math.floor(r() * 210), side = r() < 0.5 ? -1 : 1, x = STG.pathX + side * (9 + Math.floor(r() * 34)), y = -14 + Math.floor(r() * 30), k = r();
    if (k < 0.45) {
      const rr = 2 + Math.floor(r() * 3);
      for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) { const d = Math.hypot(dx, dz); if (d > rr + 0.3) continue; const depth = Math.ceil((rr - d) * 1.5) + 1; for (let k2 = 0; k2 < depth; k2++) islets.set(x + dx, y - k2, z + dz, k2 === 0 ? B.grass! : k2 < 2 ? B.dirt! : B.stone!); }
      if (r() < 0.6) tree(islets, 'cherry', x, y + 1, z, { size: 0.75, seed: i }); else { for (let k2 = 1; k2 <= 3; k2++) islets.set(x, y + k2, z, B.mushroom_stem!); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.abs(dx) + Math.abs(dz) < 4) islets.set(x + dx, y + 4, z + dz, B.red_mushroom_block!); }
    } else if (k < 0.65) {
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) islets.set(x + dx, y, z + dz, (dx + dz) & 1 ? B.black_concrete! : B.white_concrete!);
      for (let k2 = 1; k2 <= 6 + Math.floor(r() * 6); k2++) islets.set(x, y + k2, z, B.polished_blackstone!);
    } else {
      const items = ['diamond_block', 'emerald_block', 'gold_block', 'melon', 'pumpkin', 'redstone_block', 'lapis_block', 'amethyst_block', 'honey_block', 'red_mushroom_block'];
      islets.set(x, y, z, B[items[Math.floor(r() * items.length)]!]!);
    }
  }
  // ---- L: floating forest island at the end of the path
  const [ix, iz] = STG.islandC, IR = STG.islandR, top = 6;
  for (let x = ix - IR; x <= ix + IR; x++) for (let z = iz - IR; z <= iz + IR; z++) {
    const d = Math.hypot(x - ix, z - iz) / (IR * (0.88 + fbm2(x / 20, z / 20, 7, 2) * 0.24)); if (d > 1) continue;
    const depth = Math.ceil((1 - d) * 26) + 2;
    for (let k = 0; k < depth; k++) island.set(x, top - k, z, k === 0 ? B.grass! : k < 3 ? B.dirt! : k < depth - 2 ? B.stone! : B.andesite!);
  }
  // heart-shaped hedge maze (azalea hedges, pink/red heart border) around the clearing at the island centre
  const mz0 = iz + 8, hm = heartMask(40), HS = new Set(hm.map(([x, y]) => x + ',' + y));
  const mazeC: V3 = [ix, top + 1, mz0 - 20];
  for (const [hx, hy] of hm) {
    const x = ix + hx, z = mz0 - 40 + hy;
    const border = !HS.has(hx + 1 + ',' + hy) || !HS.has(hx - 1 + ',' + hy) || !HS.has(hx + ',' + (hy + 1)) || !HS.has(hx + ',' + (hy - 1));
    const border2 = !HS.has(hx + 2 + ',' + hy) || !HS.has(hx - 2 + ',' + hy) || !HS.has(hx + ',' + (hy + 2)) || !HS.has(hx + ',' + (hy - 2));
    const border3 = !HS.has(hx + 3 + ',' + hy) || !HS.has(hx - 3 + ',' + hy) || !HS.has(hx + ',' + (hy + 3)) || !HS.has(hx + ',' + (hy - 3));
    if (border) { heartMaze.set(x, top + 1, z, B.red_concrete!); heartMaze.set(x, top + 2, z, B.red_concrete!); heartMaze.set(x, top + 3, z, B.red_wool!); }
    else if (border2) { heartMaze.set(x, top + 1, z, B.pink_concrete!); heartMaze.set(x, top + 2, z, B.pink_concrete!); }
    else if (border3) heartMaze.set(x, top + 1, z, B.pink_terracotta!);
    else if (Math.abs(hx) > 2 && ((hy % 6 === 0 && Math.abs(hx) % 9 !== 4) || (Math.abs(hx) % 9 === 0 && hy % 12 < 7))) { heartMaze.set(x, top + 1, z, B.azalea_leaves!); heartMaze.set(x, top + 2, z, hash3(x, 0, z) < 0.2 ? B.flowering_azalea_leaves! : B.azalea_leaves!); }
    else island.set(x, top, z, Math.abs(hx) <= 1 ? B.stone_bricks! : B.moss_block!);
  }
  // forest everywhere else (oaks with roses), keep the path lane + maze clear
  for (let i = 0; i < 240; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (IR - 6), x = Math.round(ix + Math.cos(a) * d), z = Math.round(iz + Math.sin(a) * d);
    if (Math.abs(x - STG.pathX) < 5 && z > mz0 - 44) continue; if (Math.hypot(x - ix, z - (mz0 - 20)) < 30) continue;
    if (island.get(x, top, z) !== B.grass) continue;
    tree(island, r() < 0.25 ? 'dark_oak' : r() < 0.5 ? 'fancy_oak' : 'oak', x, top + 1, z, { size: 1 + r() * 0.7, seed: i });
  }
  // red roses sprinkled over the canopy tops (ICE's red forest)
  { const add: [number, number, number, number][] = []; island.each((x, y, z, id) => { if (y > top + 2 && (id === B.oak_leaves || id === B.dark_oak_leaves) && !island.get(x, y + 1, z) && hash3(x, y, z) < 0.16) add.push([x, y + 1, z, hash3(x, z, 2) < 0.6 ? B.red_wool! : B.rose_bush!]); }); for (const [x, y, z, id] of add) island.set(x, y, z, id); }
  for (let x = ix - IR; x <= ix + IR; x++) for (let z = iz - IR; z <= iz + IR; z++) { if (island.get(x, top, z) !== B.grass || island.get(x, top + 1, z)) continue; const v = hash3(x, z, 5); if (v < 0.2) island.set(x, top + 1, z, B.rose_bush!); else if (v < 0.3) island.set(x, top + 1, z, B.poppy!); else if (v < 0.45) island.set(x, top + 1, z, B.short_grass!); }
  // path lane through the forest to the maze (stone bricks)
  for (let z = iz + IR; z >= mz0 - 2; z--) for (let x = STG.pathX - 1; x <= STG.pathX + 1; x++) { island.set(x, top, z, hash3(x, 0, z) < 0.4 ? B.mossy_stone_bricks! : B.stone_bricks!); island.set(x, top + 1, z, 0); }
  // white voxel clouds drifting below / around the island
  for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = IR * (0.7 + r() * 0.9), cx = ix + Math.cos(a) * d, cz = iz + Math.sin(a) * d, cy = -30 + r() * 30, rx = 10 + r() * 14, ry = 3 + r() * 3;
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) for (let z = Math.floor(cz - rx * 0.7); z <= cz + rx * 0.7; z++) for (let y = Math.floor(cy - ry); y <= cy + ry; y++) { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / (rx * 0.7)) ** 2 + (fbm2(x / 5, z / 5 + y, 9, 2) - 0.5) * 0.8; if (q < 1 && !island.get(x, y, z)) island.set(x, y, z, B.white_wool!); } }
  // the puffy heart that rises from the clearing (built at the origin; posed as a rigid piece)
  puffyHeart(puffy, [0, 0, 0], 18, (x, y, z, surf) => (surf && x < -3 && y > 3 && y < 8 ? B.white_concrete! : surf ? B.pink_concrete! : B.pink_wool!));
  return { tunnel, stage, moon, path, islets, island, heartMaze, puffy, pathY, mazeC };
}
