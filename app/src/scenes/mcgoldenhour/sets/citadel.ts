// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// THE GOLDEN CITY (PURE, local; placed at O_CIT). A floating citadel in an eternal golden hour over a sea of clouds:
// a main island (r 44) carrying a domed palace with four gold-spired towers, arcades and terrace gardens; six satellite
// islands with temples and towers joined by arched sky bridges; the landing island in the south and the piano-key bridge
// that climbs from it to the main plaza; the colossal clock ring standing behind the city (numerals; the hands are pieces
// in the act). Waterfalls of gold pour off the rims (flights in the act, so they freeze with the world).
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { hash3, rng, fbm2, type V3 } from '../../../engine/voxel/core/math';
import { cylinder, cone, dome, ellipsoid } from '../../../engine/voxel/gen/brush';
import { tree } from '../../../engine/voxel/gen/trees';
import './blocks';

export const O_CIT: V3 = [0, 0, 9000];
export const MAIN: V3 = [0, 40, 0];
export const MAIN_R = 44;
export const LANDING: V3 = [-18, 20, 132];
export const BRIDGE = { x: -18, z0: 124, z1: 46, y0: 21, y1: 41, w: 3 };
export const CLOCK: V3 = [0, 92, -150];
export const CLOCK_R = 78;
export const SATS: [V3, number][] = [[[-78, 52, -30], 15], [[74, 58, -26], 16], [[-64, 32, 54], 13], [[66, 36, 58], 14], [[-30, 70, -76], 12], [[36, 74, -80], 12]];
export const bridgeY = (z: number) => BRIDGE.y0 + (BRIDGE.y1 - BRIDGE.y0) * Math.min(1, Math.max(0, (BRIDGE.z0 - z) / (BRIDGE.z0 - BRIDGE.z1)));

export interface CitadelOut { world: Grid; keys: Grid; keyZ: Map<string, number>; clouds: Grid; rims: V3[] }

function isle(g: Grid, c: V3, r: number, seed: number, rims: V3[]) {
  const [cx, cy, cz] = c;
  for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x++) for (let z = Math.floor(cz - r - 2); z <= cz + r + 2; z++) {
    const d = Math.hypot(x - cx, z - cz) / r + fbm2(x * 0.08, z * 0.08, seed) * 0.12; if (d > 1) continue;
    const depth = Math.round((1 - d * d) * r * 0.9 + 2);
    for (let y = cy - depth; y <= cy; y++) g.set(x, y, z, y === cy ? (d > 0.92 ? B.gold_block! : (x + z) % 7 === 0 ? B.gold_block! : B.smooth_quartz!) : y > cy - 3 ? B.quartz_bricks! : y > cy - depth + 2 ? (hash3(x, y, z) < 0.5 ? B.sandstone! : B.smooth_sandstone!) : B.cut_sandstone!);
    if (d > 0.95 && hash3(x, z, seed) < 0.11) rims.push([x + 0.5, cy - 1, z + 0.5]);
  }
}
function tower(g: Grid, x: number, z: number, y0: number, h: number, r: number) {
  cylinder(g, x, z, y0, y0 + h, r, B.smooth_quartz!, { inner: r - 1 });
  for (let y = y0 + 3; y < y0 + h; y += 5) for (let a = 0; a < 8; a++) { const ang = (a / 8) * Math.PI * 2; g.set(Math.round(x + Math.cos(ang) * r), y, Math.round(z + Math.sin(ang) * r), B.window_warm!); }
  cylinder(g, x, z, y0 + h, y0 + h, r + 1, B.gold_block!);
  cone(g, x, z, y0 + h + 1, y0 + h + Math.round(r * 3.2), r + 0.5, 0.2, B.gh_gold!);
}

export function buildCitadel(): CitadelOut {
  const g = new Grid('citadel'), keys = new Grid('piano'), clouds = new Grid('cit_clouds'), keyZ = new Map<string, number>(), rims: V3[] = [];
  const R = rng(5);
  // ---------------------------------------------------------------- islands
  isle(g, MAIN, MAIN_R, 3, rims);
  for (const [c, r] of SATS) isle(g, c, r, Math.round(c[0]), rims);
  isle(g, LANDING, 11, 9, rims);
  // ---------------------------------------------------------------- the palace on the main island
  const [mx, my, mz] = MAIN;
  for (let x = mx - 22; x <= mx + 22; x++) for (let z = mz - 22; z <= mz + 22; z++) for (let y = my + 1; y <= my + 18; y++) {
    const edge = Math.abs(x - mx) === 22 || Math.abs(z - mz) === 22; if (!edge && y !== my + 18) continue;
    const ly = y - my, along = Math.abs(x - mx) === 22 ? z : x, arch = ly < 9 && ((along % 6) + 6) % 6 >= 2 && Math.hypot((((along % 6) + 6) % 6) - 3.5, Math.max(0, ly - 6)) < 2.2;
    g.set(x, y, z, arch && ly >= 1 ? B.air! : ly === 9 || ly === 18 ? B.gold_block! : ly > 10 && ly < 16 && ((along % 4) + 4) % 4 === 1 ? B.window_warm! : B.smooth_quartz!);
  }
  cylinder(g, mx, mz, my + 19, my + 27, 13, B.smooth_quartz!, { inner: 12 });
  for (let a = 0; a < 24; a++) { const ang = (a / 24) * Math.PI * 2; for (let y = my + 21; y <= my + 25; y++) g.set(Math.round(mx + Math.cos(ang) * 13), y, Math.round(mz + Math.sin(ang) * 13), B.window_warm!); }
  dome(g, [mx, my + 28, mz], 14, B.gh_gold!, 1);
  cylinder(g, mx, mz, my + 42, my + 46, 2, B.smooth_quartz!); cone(g, mx, mz, my + 47, my + 54, 2.5, 0.2, B.gh_gold!);
  for (const [dx, dz] of [[-22, -22], [22, -22], [-22, 22], [22, 22]] as [number, number][]) tower(g, mx + dx, mz + dz, my + 1, 30, 4);
  for (const [dx, dz] of [[-32, 0], [32, 0], [0, -32], [0, 32]] as [number, number][]) { dome(g, [mx + dx, my + 1, mz + dz], 6, B.gh_gold!, 1); cylinder(g, mx + dx, mz + dz, my + 1, my + 3, 6.5, B.smooth_quartz!, { inner: 5.5 }); }
  // gardens: cherry trees + gold lanterns + flowers on the main island
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, d = 34 + (k % 2) * 4; const x = Math.round(mx + Math.cos(a) * d), z = Math.round(mz + Math.sin(a) * d); if (Math.abs(x - BRIDGE.x) < 6 && z > 20) continue; tree(g, k % 3 ? 'cherry' : 'azalea', x, my + 1, z, { size: 1.1, seed: k }); }
  for (let k = 0; k < 120; k++) { const a = R() * Math.PI * 2, d = 24 + R() * 18, x = Math.round(mx + Math.cos(a) * d), z = Math.round(mz + Math.sin(a) * d); g.put(x, my + 1, z, [B.pink_petals!, B.allium!, B.tulip_pink!, B.oxeye_daisy!, B.sunflower_bottom ?? B.dandelion!][k % 5]!); }
  // satellites: temples / towers + arched sky bridges to the main island
  SATS.forEach(([c, r], i) => {
    if (i % 2) tower(g, c[0], c[2], c[1] + 1, 18 + i * 3, 3 + (i % 3));
    else { for (let x = c[0] - 6; x <= c[0] + 6; x++) for (let z = c[2] - 6; z <= c[2] + 6; z++) { if ((Math.abs(x - c[0]) === 6 || Math.abs(z - c[2]) === 6) && (x + z) % 3 === 0) for (let y = c[1] + 1; y <= c[1] + 8; y++) g.set(x, y, z, B.quartz_pillar!); g.set(x, c[1] + 9, z, B.smooth_quartz!); } dome(g, [c[0], c[1] + 10, c[2]], 6, B.gh_gold!, 1); }
    tree(g, 'cherry', c[0] + Math.round(r * 0.5), c[1] + 1, c[2] - Math.round(r * 0.4), { size: 0.9, seed: i + 7 });
    const a: V3 = [c[0], c[1], c[2]], b: V3 = [mx + (c[0] - mx) * (MAIN_R - 2) / Math.hypot(c[0] - mx, c[2] - mz), my, mz + (c[2] - mz) * (MAIN_R - 2) / Math.hypot(c[0] - mx, c[2] - mz)];
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    for (let t = 0; t <= L; t += 0.5) { const u = t / L, x = Math.round(a[0] + (b[0] - a[0]) * u), z = Math.round(a[2] + (b[2] - a[2]) * u), y = Math.round(a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * 6); for (let w = -1; w <= 1; w++) { const px = x + Math.round(w * (b[2] - a[2]) / L), pz = z - Math.round(w * (b[0] - a[0]) / L); g.set(px, y, pz, w === 0 ? B.smooth_quartz! : B.gold_block!); } if (Math.round(t) % 6 === 0) g.set(x, y - 1, z, B.gold_block!); }
  });
  // ---------------------------------------------------------------- the piano-key bridge (landing island -> main plaza)
  for (let z = BRIDGE.z1; z <= BRIDGE.z0; z++) {
    const y = Math.round(bridgeY(z)), key = Math.floor((BRIDGE.z0 - z) / 2), black = key % 7 === 1 || key % 7 === 2 || key % 7 === 4 || key % 7 === 5 || key % 7 === 6 ? (z % 2 === 0) : false;
    for (let dx = -BRIDGE.w; dx <= BRIDGE.w; dx++) {
      const x = BRIDGE.x + dx, edge = Math.abs(dx) === BRIDGE.w;
      if (edge) { g.set(x, y, z, B.gold_block!); if (z % 5 === 0) { g.set(x, y + 1, z, B.gold_block!); g.set(x, y + 2, z, B.lantern!); } continue; }
      keys.set(x, y, z, B.gh_key_lit!); keyZ.set(`${x},${y},${z}`, z);
      if (black && Math.abs(dx) <= 1) { keys.set(x, y + 1, z, B.gh_ebony!); }
      g.set(x, y - 1, z, B.gold_block!);
    }
    if (z % 9 === 0) for (let yy = y - 2; yy > y - 9; yy--) g.set(BRIDGE.x, yy, z, B.gold_block!);
  }
  // ---------------------------------------------------------------- the clock ring (vertical, facing +z)
  const [kx, ky, kz] = CLOCK;
  for (let x = -CLOCK_R - 3; x <= CLOCK_R + 3; x++) for (let y = -CLOCK_R - 3; y <= CLOCK_R + 3; y++) {
    const d = Math.hypot(x, y); if (d > CLOCK_R + 2.5 || d < CLOCK_R - 3) continue;
    for (let z = 0; z < 3; z++) g.set(kx + x, ky + y, kz + z, d > CLOCK_R + 1.2 || d < CLOCK_R - 1.8 ? B.gh_gold! : B.smooth_quartz!);
  }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, rr = CLOCK_R - 7; const x = Math.round(Math.sin(a) * rr), y = Math.round(Math.cos(a) * rr); for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (k % 3 === 0 || (Math.abs(dx) <= 1 && Math.abs(dy) <= 1)) g.set(kx + x + dx, ky + y + dy, kz + 1, B.gh_gold!); }
  for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (Math.hypot(x, y) <= 4.2) for (let z = 0; z < 3; z++) g.set(kx + x, ky + y, kz + z, B.gh_gold!);
  // ---------------------------------------------------------------- the cloud sea (shell), warm
  for (let x = -260; x <= 260; x++) for (let z = -260; z <= 260; z++) {
    const n = fbm2(x * 0.025, z * 0.025, 91), d = Math.hypot(x, z); if (d > 270 || n < 0.28) continue;
    const t = Math.round((n - 0.28) * 16), top = 6 + t;
    clouds.set(x, top, z, n > 0.62 ? B.gh_cloud_gold! : n > 0.45 ? B.gh_cloud_peach! : B.gh_cloud_white!);
    if (t > 1) clouds.set(x, top - 1, z, B.gh_cloud_white!);
  }
  void ellipsoid;
  return { world: g, keys, keyZ, clouds, rims };
}
