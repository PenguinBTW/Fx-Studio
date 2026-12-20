// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SKY + TOY WORLD (PURE), one coordinate frame (local; the act places it at O_TOY). The toy world is a playroom-scale
// metropolis on a plank floor: a ball pit (the landing), towers of stacked toy blocks, crayon spires, Rubik's-cube
// buildings, a giant teddy bear sitting like a mountain, an alarm-clock tower, a toy mountain with a tunnel and the
// train viaduct that runs into it. Above it: the pink-orange sky the couple fall through: a thin cloud layer they punch
// through (y 282), a canyon of cumulus towers with floating islands and hot-air balloons, and the cloud floor (y 75)
// where clouds gather into "PINK and ORANGE SKIES".
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { hash3, rng, fbm2, type V3 } from '../../../engine/voxel/core/math';
import { ellipsoid, cylinder, cone, sphere } from '../../../engine/voxel/gen/brush';
import { island } from '../../../engine/voxel/gen/island';
import { voxelText, type Font } from '../../icefairy/lib/vfont';
import './blocks';

export const O_TOY: V3 = [4000, 0, 0];
export const PIT = { c: [0, 0, 0] as V3, r: 10 };
export const TRACK = { z: -17, y: 12, x0: -140, x1: 72 };
export const TUNNEL_X = 58;
export const TEDDY: V3 = [-34, 0, -78];
export const CLOUD_FLOOR = 75, LAYER_Y = 282;
const TOYS = () => [B.gh_toy_red!, B.gh_toy_yellow!, B.gh_toy_blue!, B.gh_toy_green!, B.gh_toy_orange!, B.gh_toy_purple!, B.gh_toy_pink!, B.gh_toy_teal!];

export interface ToyOut {
  floor: Grid; toys: Grid; balls: Grid; sky: Grid; layer: Grid; words: { cells: V3[]; t: number; id: number; word: string }[];
  ballCells: V3[];
}

export function buildToy(F: { cloud: Font }): ToyOut {
  const floor = new Grid('toy_floor'), toys = new Grid('toy_toys'), balls = new Grid('toy_balls'), sky = new Grid('toy_sky'), layer = new Grid('toy_layer');
  const T = TOYS(), R = rng(7);
  // ---------------------------------------------------------------- plank floor + rug
  for (let x = -170; x <= 150; x++) for (let z = -160; z <= 90; z++) {
    const d = Math.hypot(x, z - 6);
    let id = ((Math.floor(z / 3) & 1) ? (Math.floor((x + 7) / 12) & 1) : (Math.floor(x / 12) & 1)) ? B.oak_planks! : B.birch_planks!;
    if (d < 34) id = [B.red_wool!, B.white_wool!, B.yellow_wool!, B.white_wool!, B.light_blue_wool!][Math.floor(d / 7) % 5]!;
    floor.set(x, 0, z, id);
  }
  // ---------------------------------------------------------------- ball pit
  for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) {
    const d = Math.hypot(x + 0.5, z + 0.5);
    if (d <= PIT.r + 1.2 && d > PIT.r - 0.2) for (let y = 1; y <= 4; y++) toys.set(x, y, z, y === 4 ? B.gh_toy_white! : (Math.floor(Math.atan2(z, x) * 4) & 1) ? B.gh_toy_blue! : B.gh_toy_yellow!);
  }
  const ballCells: V3[] = [];
  for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) { const d = Math.hypot(x + 0.5, z + 0.5); if (d > PIT.r - 0.3) continue; for (let y = 1; y <= 3; y++) { balls.set(x, y, z, [B.gh_toy_red!, B.gh_toy_yellow!, B.gh_toy_blue!, B.gh_toy_green!, B.gh_toy_pink!, B.gh_toy_orange!][Math.floor(hash3(x, y, z) * 6)]!); if (d < 7) ballCells.push([x, y, z]); } }
  // ---------------------------------------------------------------- the toy metropolis (behind: z < -25)
  const stack = (x: number, z: number, n: number) => { let y = 1; for (let k = 0; k < n; k++) { const s = 4 + Math.floor(hash3(x, k, z) * 5), id = T[Math.floor(hash3(z, k, x) * T.length)]!, ox = Math.round((hash3(x, z, k) - 0.5) * 2); for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) for (let c = 0; c < s; c++) { const edge = (a === 0 || a === s - 1) && (b === 0 || b === s - 1) || (a === 0 || a === s - 1) && (c === 0 || c === s - 1) || (b === 0 || b === s - 1) && (c === 0 || c === s - 1); toys.set(x + ox + a - (s >> 1), y + c, z + b - (s >> 1), edge ? B.gh_toy_white! : id); } y += s; } return y; };
  const crayon = (x: number, z: number, h: number, id: number) => { cylinder(toys, x, z, 1, h, 2.2, id); cylinder(toys, x, z, Math.round(h * 0.3), Math.round(h * 0.3) + 1, 2.4, B.black_concrete!); cone(toys, x, z, h + 1, h + 6, 2.2, 0.3, id); };
  const rubik = (x0: number, z0: number, y0: number, s: number) => { const cs = Math.floor(s / 3); for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) for (let c = 0; c < s; c++) { const onS = a === 0 || a === s - 1 || b === 0 || b === s - 1 || c === 0 || c === s - 1; if (!onS) continue; const seam = a % cs === 0 || b % cs === 0 || c % cs === 0; toys.set(x0 + a, y0 + c, z0 + b, seam ? B.black_concrete! : T[Math.floor(hash3(Math.floor(a / cs), Math.floor(c / cs) + (b === 0 ? 7 : 0), Math.floor(b / cs) + (a === 0 ? 3 : 0)) * 6)]!); } };
  for (let k = 0; k < 70; k++) {
    const x = Math.round(-150 + R() * 290), z = Math.round(-150 + R() * 118);
    if (Math.hypot(x - TEDDY[0], z - TEDDY[2]) < 42 || (x > TUNNEL_X - 8 && x < TUNNEL_X + 40 && z > -50)) continue;
    const r = R();
    if (r < 0.45) stack(x, z, 3 + Math.floor(R() * 8));
    else if (r < 0.7) crayon(x, z, 18 + Math.floor(R() * 40), T[k % T.length]!);
    else if (r < 0.85) rubik(x, z, 1 + (R() < 0.3 ? 20 : 0), 9 + 3 * Math.floor(R() * 3));
    else { // paper-cup / tin tower
      cylinder(toys, x, z, 1, 14 + Math.floor(R() * 20), 4, T[k % T.length]!, { inner: 3 });
    }
  }
  // teddy bear (sitting): body, head, ears, snout, arms, legs, belly
  { const [tx, , tz] = TEDDY, BR = B.brown_wool!, LB = B.orange_terracotta!;
    ellipsoid(toys, [tx, 26, tz], [20, 24, 17], BR); ellipsoid(toys, [tx, 25, tz + 9], [12, 15, 9], LB);
    sphere(toys, [tx, 58, tz], 15, BR); sphere(toys, [tx - 12, 70, tz], 6, BR); sphere(toys, [tx + 12, 70, tz], 6, BR); sphere(toys, [tx - 12, 70, tz + 2], 3.5, LB); sphere(toys, [tx + 12, 70, tz + 2], 3.5, LB);
    ellipsoid(toys, [tx, 54, tz + 13], [6, 4.5, 4], LB); sphere(toys, [tx, 56, tz + 17], 1.8, B.black_concrete!);
    for (const ex of [-6, 6]) { toys.set(tx + ex, 61, tz + 14, B.black_concrete!); toys.set(tx + ex, 62, tz + 14, B.black_concrete!); toys.set(tx + ex + 1, 61, tz + 14, B.black_concrete!); toys.set(tx + ex + 1, 62, tz + 13, B.white_concrete!); }
    ellipsoid(toys, [tx - 21, 30, tz + 6], [7, 14, 7], BR); ellipsoid(toys, [tx + 21, 30, tz + 6], [7, 14, 7], BR);
    ellipsoid(toys, [tx - 12, 7, tz + 18], [8, 7, 14], BR); ellipsoid(toys, [tx + 12, 7, tz + 18], [8, 7, 14], BR);
    ellipsoid(toys, [tx - 12, 7, tz + 31], [6, 6, 2], LB); ellipsoid(toys, [tx + 12, 7, tz + 31], [6, 6, 2], LB);
    for (let x = tx - 10; x <= tx + 10; x++) for (let y = 40; y <= 42; y++) toys.set(x, y, tz + 16 - Math.round(Math.abs(x - tx) * 0.3), B.gh_toy_red!); // bow ribbon band
  }
  // alarm-clock tower
  { const cx = 46, cz = -64; cylinder(toys, cx, cz, 1, 3, 8, B.gh_toy_red!); for (let y = 4; y <= 26; y++) for (let x = -12; x <= 12; x++) for (let zz = -3; zz <= 3; zz++) { const d = Math.hypot(x, y - 15); if (d <= 11.5) toys.set(cx + x, y, cz + zz, zz === 3 ? (d < 10 ? (d < 1.2 ? B.black_concrete! : B.gh_toy_white!) : B.gh_toy_red!) : B.gh_toy_red!); }
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; toys.set(cx + Math.round(Math.sin(a) * 8.5), 15 + Math.round(Math.cos(a) * 8.5), cz + 4, B.black_concrete!); }
    for (let k = 0; k < 7; k++) { toys.set(cx, 15 + k, cz + 4, B.black_concrete!); toys.set(cx + Math.round(k * 0.7), 15 - Math.round(k * 0.4), cz + 4, B.black_concrete!); }
    for (const sx of [-1, 1]) { sphere(toys, [cx + sx * 9, 28, cz], 4, B.gold_block!); } }
  // toy mountain with the tunnel (track enters at x = TUNNEL_X)
  { const mx = TUNNEL_X + 22, mz = TRACK.z - 2;
    for (let x = mx - 30; x <= mx + 30; x++) for (let z = mz - 30; z <= mz + 30; z++) { const d = Math.hypot(x - mx, z - mz) + fbm2(x * 0.1, z * 0.1, 3) * 4; const h = Math.round(46 * Math.max(0, 1 - d / 30)); for (let y = 1; y <= h; y++) { const inTunnel = Math.abs(z - TRACK.z) <= 3 && y <= TRACK.y + 6 && y >= TRACK.y - 1 && x >= TUNNEL_X - 1; if (inTunnel) continue; if (y < h - 2 && d < 26) continue; toys.set(x, y, z, y > 36 ? B.gh_toy_white! : y === h ? ((x + z) % 5 === 0 ? B.gh_toy_pink! : B.gh_toy_green!) : B.birch_planks!); } }
    // portal arch
    for (let dz = -4; dz <= 4; dz++) for (let y = TRACK.y - 1; y <= TRACK.y + 8; y++) { const inside = Math.abs(dz) <= 3 && y <= TRACK.y + 6; if (!inside) toys.set(TUNNEL_X - 1, y, TRACK.z + dz, (y + dz) & 1 ? B.gh_toy_pink! : B.gh_toy_white!); } }
  // train viaduct (wooden track on pillars) from far left to the tunnel and on through it
  for (let x = TRACK.x0; x <= TRACK.x1 + 30; x++) {
    for (let dz = -2; dz <= 2; dz++) toys.set(x, TRACK.y, TRACK.z + dz, Math.abs(dz) === 2 ? B.dark_oak_planks! : (x & 1 ? B.spruce_planks! : B.oak_planks!));
    if (((x % 10) + 10) % 10 === 0 && x < TUNNEL_X) for (let y = 1; y < TRACK.y; y++) for (const dz of [-2, 2]) toys.set(x, y, TRACK.z + dz, B.gh_toy_red!);
  }
  // jack-in-the-box (box closed, lid hinge on the back edge; the jack + glove are animated pieces in the act)
  for (let x = -24; x <= -18; x++) for (let z = -8; z <= -2; z++) for (let y = 1; y <= 7; y++) { const edge = x === -24 || x === -18 || z === -8 || z === -2; if (edge || y === 1) toys.set(x, y, z, (x + y + z) & 1 ? B.gh_toy_purple! : B.gh_toy_yellow!); }
  // ---------------------------------------------------------------- the sky: cumulus towers, islands, balloons
  const solid = new Grid('puffs');
  const puff = (c: V3, r: number, id: number) => ellipsoid(solid, c, [r, r * 0.75, r], id, 'put', (x, y, z) => fbm2(x * 0.15 + y * 0.1, z * 0.15, 21) * 0.35);
  for (let k = 0; k < 46; k++) {
    const a = R() * Math.PI * 2, rr = 46 + R() * 110, cx = Math.cos(a) * rr, cz = 20 + Math.sin(a) * rr, base = 95 + R() * 40, top = base + 60 + R() * 120;
    const id = [B.gh_cloud_white!, B.gh_cloud_pink!, B.gh_cloud_peach!, B.gh_cloud_white!][k % 4]!;
    for (let y = base; y < top; y += 9) puff([cx + (R() - 0.5) * 10, y, cz + (R() - 0.5) * 10], 8 + R() * 10 * (1 - (y - base) / (top - base) * 0.5), id);
  }
  for (let k = 0; k < 16; k++) { const a = k * 2.4, rr = 16 + (k % 4) * 7; puff([2 + Math.cos(a) * rr, 262 + (k % 5) * 12, 32 + Math.sin(a) * rr], 5 + (k % 3) * 2.5, [B.gh_cloud_pink!, B.gh_cloud_white!, B.gh_cloud_peach!][k % 3]!); }
  solid.each((x, y, z, id) => { if (!solid.get(x + 1, y, z) || !solid.get(x - 1, y, z) || !solid.get(x, y + 1, z) || !solid.get(x, y - 1, z) || !solid.get(x, y, z + 1) || !solid.get(x, y, z - 1)) sky.set(x, y, z, id); });
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.4, rr = 38 + (k % 3) * 22; island(sky, { c: [Math.round(Math.cos(a) * rr), Math.round(150 + k * 17), Math.round(20 + Math.sin(a) * rr)], r: 6 + (k % 3) * 2, seed: 30 + k, tree: k % 2 ? 'cherry' : 'oak', waterfall: k % 2 === 0 }); }
  for (let k = 0; k < 9; k++) { // hot-air balloons
    const a = k * 2.1, rr = 30 + (k % 4) * 18, bx = Math.round(Math.cos(a) * rr), bz = Math.round(20 + Math.sin(a) * rr), by = Math.round(120 + k * 18);
    const c1 = T[k % T.length]!, c2 = B.gh_toy_white!;
    ellipsoid(sky, [bx, by, bz], [4.5, 5.5, 4.5], (x, _y, z) => (Math.floor(Math.atan2(z - bz, x - bx) * 2.5) & 1 ? c1 : c2));
    for (let y = by - 8; y <= by - 5; y++) for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sky.set(bx + dx!, y, bz + dz!, y === by - 8 ? B.oak_planks! : B.chain!);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) sky.set(bx + dx, by - 9, bz + dz, B.oak_planks!);
  }
  for (let x = -70; x <= 70; x++) for (let z = -40; z <= 110; z++) if (Math.hypot(x, z - 34) < 72 + fbm2(x * 0.06, z * 0.06, 9) * 10) sky.set(x, 316, z, B.water!);
  // thin cloud layer they punch through at 22.47 (hole-free: the act blows a hole with flights)
  for (let x = -60; x <= 60; x++) for (let z = -40; z <= 80; z++) { const n = fbm2(x * 0.05, z * 0.05, 31); if (n < 0.45 && Math.hypot(x, z - 30) > 26) continue; layer.set(x, LAYER_Y + Math.round(n * 3), z, n > 0.6 ? B.gh_cloud_pink! : B.gh_cloud_white!); if (n > 0.55) layer.set(x, LAYER_Y + 1 + Math.round(n * 3), z, B.gh_cloud_white!); }
  // cloud floor (thick, lumpy) over the toy world with a gap ring so the world shows through
  const th = (x: number, z: number) => { const n = fbm2(x * 0.03, z * 0.03, 41), d = Math.hypot(x, z - 20); if (Math.abs(x) < 52 && z > -50 && z < 44) return 1; return n < 0.42 || d > 135 ? -1 : Math.round((n - 0.42) * 14); };
  for (let x = -130; x <= 130; x += 1) for (let z = -110; z <= 150; z += 1) {
    const t = th(x, z); if (t < 0) continue;
    const lo = CLOUD_FLOOR - t, hi = CLOUD_FLOOR + Math.round(t * 0.6), id = t > 3 ? B.gh_cloud_peach! : B.gh_cloud_white!;
    let mn = 99; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) mn = Math.min(mn, th(x + dx!, z + dz!));
    for (let y = lo; y <= hi; y++) if (y === lo || y === hi || mn < 0 || y > CLOUD_FLOOR + Math.round(mn * 0.6) || y < CLOUD_FLOOR - mn) sky.put(x, y, z, id);
  }
  // ---------------------------------------------------------------- cloud words on the cloud floor (read from above; screen up = -z)
  const words: ToyOut['words'] = [];
  const cw = (txt: string, t: number, id: number, size: number, cz: number, y: number) => {
    const vt = voxelText(F.cloud, txt, size, { letterSpacing: 0.04, bold: 0.6 }), x0 = -Math.round(vt.width / 2);
    const cells: V3[] = vt.cells.map(([cx, cy]) => [x0 + cx, y, cz - cy] as V3);
    words.push({ cells, t, id, word: txt });
  };
  cw('PINK', 23.55, B.gh_toy_pink!, 22, -26, CLOUD_FLOOR + 3);
  cw('and', 23.7, B.gh_toy_purple!, 13, -14, CLOUD_FLOOR + 3);
  cw('ORANGE', 23.96, B.gh_toy_orange!, 20, 10, CLOUD_FLOOR + 3);
  cw('SKIES', 24.09, B.gh_gold!, 22, 36, CLOUD_FLOOR + 3);
  void cone;
  return { floor, toys, balls, sky, layer, words, ballCells };
}
