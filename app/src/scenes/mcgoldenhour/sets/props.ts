// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Props (PURE grids). The convertible is built at quarter-block resolution (CAR_K = 0.25 block per cell) so it reads as a
// car, not a box: mint body with a cream belt line, chrome bumpers + trim, open cabin with two leather seats, a dashboard
// with the glowing orange radio, steering wheel, framed windshield with the gold rear-view mirror, white-wall tyres.
// Car-local axes: forward +z, up +y, left +x (driver on the left), origin = centre of the ground footprint.
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import type { V3 } from '../../../engine/voxel/core/math';
import './blocks';

export const CAR_K = 0.25;
/** seat placements in car-local BLOCKS (character feet point for POSES.sit) */
export const SEAT = { kai: [0.5, 0.95, -0.72] as V3, juno: [-0.5, 0.95, -0.72] as V3 };
/** rear-view mirror centre (car-local blocks) and the radio (car-local blocks) */
export const MIRROR: V3 = [-0.125, 2.125, 0.875];
export const RADIO: V3 = [0, 1.45, 0.62];

export function buildCar(): Grid {
  const g = new Grid('car');
  const X0 = -5, X1 = 4, Z0 = -11, Z1 = 10;
  const corner = (x: number, z: number, y: number) => { const dx = Math.min(x - X0, X1 - x), dz = Math.min(z - Z0, Z1 - z); return dx + dz < (y >= 5 ? 3 : 2); };
  const cabin = (x: number, z: number) => x >= X0 + 1 && x <= X1 - 1 && z >= -6 && z <= 3;
  // body
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) for (let y = 2; y <= 5; y++) {
    if (corner(x, z, y)) continue;
    if (y >= 4 && cabin(x, z)) continue;
    const side = x === X0 || x === X1, endz = z === Z0 || z === Z1;
    let id = B.gh_mint!;
    if (y === 4 && (side || endz)) id = B.gh_cream!;
    if (y === 2 && endz) id = B.gh_chrome!;
    if (y === 5 && !side && !endz && (x === -1 || x === 0) && (z > 3 || z < -6)) id = B.gh_mint_dark!;
    g.set(x, y, z, id);
  }
  // cabin floor + seats + dashboard + wheel
  for (let x = X0 + 1; x <= X1 - 1; x++) for (let z = -6; z <= 3; z++) g.set(x, 3, z, B.gh_dash!);
  for (const [sx0, sx1] of [[1, 3], [-4, -2]] as [number, number][]) {
    for (let x = sx0; x <= sx1; x++) { for (let z = -4; z <= -2; z++) g.set(x, 4, z, B.gh_leather!); for (let y = 4; y <= 6; y++) g.set(x, y, -5, y === 6 ? B.gh_cream! : B.gh_leather!); }
  }
  for (let x = X0 + 1; x <= X1 - 1; x++) for (let y = 4; y <= 5; y++) for (let z = 2; z <= 3; z++) g.set(x, y, z, y === 5 && z === 3 ? B.gh_chrome! : B.gh_dash!);
  g.set(-1, 5, 2, B.fx_neon_orange!); g.set(0, 5, 2, B.fx_neon_orange!);
  for (const [x, y] of [[1, 6], [2, 6]] as [number, number][]) g.set(x, y, 1, B.gh_tire!);
  // windshield frame + glass + mirror
  for (let x = X0; x <= X1; x++) for (let y = 6; y <= 9; y++) {
    const edge = x === X0 || x === X1 || y === 9;
    if (edge) g.set(x, y, 4, B.gh_tire!);
  }
  for (let x = -2; x <= 1; x++) for (let y = 7; y <= 9; y++) { const rim = x === -2 || x === 1 || y === 7 || y === 9; g.set(x, y, 3, rim ? B.gh_chrome! : B.gh_mirror!); }
  // rear deck: chrome trim + tail lights; front: headlights + grille
  for (const x of [X0 + 1, X1 - 1]) { g.set(x, 4, Z0, B.gh_taillight!); g.set(x, 4, Z1, B.gh_headlight!); }
  for (let x = -2; x <= 1; x++) g.set(x, 3, Z1, B.gh_chrome!);
  for (let z = Z0 + 1; z <= Z1 - 1; z++) { g.set(X0, 3, z, B.gh_chrome!); g.set(X1, 3, z, B.gh_chrome!); }
  // wheels (radius 1.8 cells) with chrome hubs
  for (const zc of [-7.5, 6.5]) for (const x of [X0 - 1, X0, X1, X1 + 1]) for (let y = 0; y <= 3; y++) for (let z = Math.floor(zc - 2); z <= Math.ceil(zc + 2); z++) {
    const d = Math.hypot(y + 0.5 - 1.8, z + 0.5 - zc - 0.5); if (d > 2.0) continue;
    const outer = x === X0 - 1 || x === X1 + 1;
    g.set(x, y, z, outer && d < 0.9 ? B.gh_chrome! : outer && d < 1.4 ? B.white_concrete! : B.gh_tire!);
  }
  return g;
}

/** ring gate (A' rise): a dark stone ring in the XY plane, radius r, thickness 2 */
export function buildRing(r: number, id: number, id2: number): Grid {
  const g = new Grid('ring');
  for (let x = -r - 2; x <= r + 2; x++) for (let y = -r - 2; y <= r + 2; y++) { const d = Math.hypot(x + 0.5, y + 0.5); if (d <= r + 1.5 && d >= r - 1) for (let z = 0; z < 2; z++) g.set(x, y, z, (Math.floor(Math.atan2(y, x) * 6) & 1) ? id : id2); }
  return g;
}
