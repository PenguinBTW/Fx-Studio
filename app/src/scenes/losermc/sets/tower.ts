// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The Clock of Now-or-Never: static tower shell + interior (floor, beams, gantry, posts, brackets, shaft) written into
// the world grid, and separate grids for everything that moves or animates its build: gears, pendulum, hands,
// the dial (shatters ring by ring on the fill hits) and the spiral stair (flights pop on the riff notes).
import { BID, hash3 } from '../lib/blocks';
import { Grid, type LightSrc } from '../lib/voxel';
import type { LanternDef, ChainDef } from '../lib/props';
import { TOWER as T, M, helixStep, FLIGHTS, VIADUCT, stairBlocks } from './layout';

const B = BID;
export interface GearDef { cx: number; cy: number; z: number; r: number; dir: number; rim: number; spoke: number; tooth: number; spokes: number; ticks: number[]; built: boolean }
export const GEARS: GearDef[] = [
  { cx: 0, cy: 41, z: -13, r: 10, dir: 1, rim: B.cut_copper!, spoke: B.gold_block!, tooth: B.copper_block!, spokes: 6, ticks: [], built: true },
  { cx: 8, cy: 56, z: -11, r: 4, dir: -1, rim: B.gold_block!, spoke: B.cut_copper!, tooth: B.gold_block!, spokes: 5, ticks: [M.runA[0]!], built: false },
  { cx: -7, cy: 27, z: -11, r: 5, dir: -1, rim: B.exposed_copper!, spoke: B.gold_block!, tooth: B.exposed_copper!, spokes: 4, ticks: [M.runA[1]!], built: false },
  { cx: -8, cy: 56, z: -10, r: 4, dir: 1, rim: B.iron_block!, spoke: B.dark_iron!, tooth: B.iron_block!, spokes: 4, ticks: [M.runA[2]!], built: false },
  { cx: 8, cy: 27, z: -10, r: 4, dir: 1, rim: B.gold_block!, spoke: B.dark_iron!, tooth: B.gold_block!, spokes: 5, ticks: [M.runA[3]!], built: false },
  { cx: 2, cy: 63, z: -9, r: 3, dir: -1, rim: B.cut_copper!, spoke: B.gold_block!, tooth: B.cut_copper!, spokes: 3, ticks: [], built: false },
  { cx: 0, cy: 22, z: -9, r: 3, dir: -1, rim: B.oxidized_cut_copper!, spoke: B.gold_block!, tooth: B.oxidized_copper!, spokes: 4, ticks: [], built: false },
  { cx: 10, cy: 41, z: -8, r: 2, dir: -1, rim: B.gold_block!, spoke: B.cut_copper!, tooth: B.gold_block!, spokes: 3, ticks: [], built: false },
  { cx: -10, cy: 42, z: -9, r: 2, dir: 1, rim: B.cut_copper!, spoke: B.gold_block!, tooth: B.cut_copper!, spokes: 3, ticks: [], built: false },
  { cx: 7, cy: 65, z: -12, r: 3, dir: 1, rim: B.exposed_copper!, spoke: B.gold_block!, tooth: B.exposed_copper!, spokes: 4, ticks: [], built: false },
  { cx: -6, cy: 64, z: -12, r: 4, dir: -1, rim: B.gold_block!, spoke: B.cut_copper!, tooth: B.gold_block!, spokes: 5, ticks: [], built: false },
];

/** Gear voxels at HALF-block scale in local coords (voxel (0,0,*) centred on the axle); rendered with scale 0.5. */
export const GEAR_VOX = 0.5;
export function gearGrid(g: GearDef): Grid {
  const out = new Grid(), R = g.r * 2, N = Math.max(8, Math.round((2 * Math.PI * R) / 3.4));
  const ring = R >= 10 ? R * 0.56 : -10;
  for (let x = -R - 3; x <= R + 3; x++) for (let y = -R - 3; y <= R + 3; y++) {
    const r = Math.hypot(x, y), a = Math.atan2(y, x);
    let id = 0, z0 = 0, z1 = 1;
    if (r <= 2.2) { id = B.dark_iron!; z0 = -1; z1 = 3; }
    else if (r <= 3.6) { id = B.gold_block!; z0 = 0; z1 = 2; }
    else if (Math.abs(r - ring) < 0.8) { id = g.rim; z0 = 0; z1 = 2; }
    else if (r < R - 1.6) {
      const step = (2 * Math.PI) / g.spokes; let d = ((a % step) + step) % step; d = Math.min(d, step - d);
      if (d * r < 0.95) id = g.spoke;
    } else if (r <= R + 0.5) { id = r > R - 0.4 ? B.dark_iron! : g.rim; z0 = 0; z1 = 2; }
    else if (r <= R + 2.4) { const f = (((a / (2 * Math.PI)) * N) % 1 + 1) % 1; if (f < 0.46) { id = g.tooth; z0 = 0; z1 = 2; } }
    if (!id) continue;
    for (let z = z0; z <= z1; z++) out.set(x, y, z, id);
  }
  return out;
}
const tickSpring = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-11 * t) * Math.cos(26 * t));
/** Gear angle at world time w (continuous slow drive + stab jolts + its own riff tick). */
export function gearAngle(g: GearDef, w: number, idx: number) {
  const ratio = 10 / g.r;
  const drive = Math.max(0, w - M.stab[0]!) * 0.16;
  let jolt = 0; for (const s of M.stab) jolt += tickSpring(w - s) * 0.2;
  let own = 0; for (const s of g.ticks) own += tickSpring(w - s) * 0.5;
  return g.dir * (ratio * (drive + jolt) + own) + idx * 0.37;
}

/** Pendulum local grid: pivot at block (0,0); rod down; heart bob (gold with a red heart inside) centred at -len. */
export function pendulumGrid(): Grid {
  const g = new Grid(), L = T.pendulum.len;
  for (let y = -1; y >= -L + 4; y--) g.set(0, y, 0, y % 5 === 0 ? B.gold_block! : B.dark_iron!);
  g.set(0, 0, 0, B.gold_block!); g.set(-1, 0, 0, B.dark_iron!); g.set(1, 0, 0, B.dark_iron!);
  const heart = ['.###...###.', '#####.#####', '###########', '###########', '.#########.', '..#######..', '...#####...', '....###....', '.....#.....'];
  const inner = ['...........', '.##...##...', '.###.###...', '.#######...', '..#####....', '...###.....', '....#......', '...........', '...........'];
  heart.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c] === '#') { const x = c - 5, y = -L + 4 - r; const red = inner[r]![c + 1 - 1] === '#' && false; for (let z = -1; z <= 1; z++) g.set(x, y, z, z === 0 && Math.abs(x) < 4 && r > 0 && r < 6 && Math.abs(x) + (r - 1) * 0.8 < 4.2 ? B.letter_red! : red ? B.letter_red! : B.gold_block!); } });
  return g;
}
export function pendulumAngle(w: number) {
  const P = 2 * M.beat; const start = Math.min(1, Math.max(0, (w - 0.3) / 1.2));
  return T.pendulum.amp * Math.sin((2 * Math.PI * (w - M.beat0)) / P) * (0.35 + 0.65 * start);
}

/** Hand local grids (pivot block (0,0)): pointing +y. */
export function handGrid(len: number, width: number, id: number, tip: number): Grid {
  const g = new Grid();
  for (let y = -2; y <= len; y++) for (let x = -Math.floor(width / 2); x <= Math.floor((width - 1) / 2); x++) g.set(x, y, 0, id);
  for (let k = 0; k < 3; k++) for (let x = -2 + k; x <= 2 - k; x++) g.set(x, len - 2 + k, 0, tip);
  g.set(0, 0, 1, B.gold_block!); g.set(0, 0, -1, B.gold_block!);
  return g;
}
/** Minute/hour hand angles (radians clockwise from 12 as seen from OUTSIDE). */
export function handAngles(t: number) {
  const s = (x: number) => (x <= 0 ? 0 : 1 - Math.exp(-14 * x) * Math.cos(30 * x));
  const sl = (x: number) => (x <= 0 ? 0 : 1 - Math.exp(-18 * x) * Math.cos(38 * x) * 0.9);
  const min0 = -Math.PI / 2; // 11:45
  const m = min0 + (Math.PI / 6) * s(t - M.stab[2]!) + (Math.PI / 3) * sl(t - M.stab[3]!) + Math.max(0, t - 0.86) * 0.004;
  const h = -0.13 + 0.13 * sl(t - M.stab[3]!);
  return { m, h };
}

export interface TowerOut {
  gears: { def: GearDef; grid: Grid }[];
  pendulum: Grid;
  hands: { inner: [Grid, Grid]; outer: [Grid, Grid] };
  dial: Grid; stairs: Grid;
  lanterns: LanternDef[]; chains: ChainDef[]; lights: LightSrc[];
  /** world-space lantern positions inside (for dust/sparks) */
}

export function buildTower(W: Grid): TowerOut {
  const h = T.half, top = T.top;
  const rnd = (x: number, y: number, z: number, s = 0) => hash3(x * 3 + s, y * 7 - s, z * 11 + s * 5);
  const stone = (x: number, y: number, z: number) => {
    const r = rnd(x, y, z);
    if (y % 12 === 4) return B.chiseled_stone!;
    if (r < 0.07) return B.mossy_stone_bricks!;
    if (r < 0.12) return B.cracked_stone_bricks!;
    if (r < 0.15) return B.stone!;
    return B.stone_bricks!;
  };
  const inDial = (x: number, y: number) => Math.hypot(x - T.dial.cx, y - T.dial.cy) <= T.dial.r + 0.01;
  // plinth
  W.box(-h - 2, 0, -h - 2, h + 2, 3, h + 2, (x, y, z) => (y === 3 ? B.polished_andesite! : B.stone_bricks!));
  // shell
  for (let y = 4; y <= top; y++) for (let x = -h; x <= h; x++) for (let z = -h; z <= h; z++) {
    const shell = Math.abs(x) >= h - 1 || Math.abs(z) >= h - 1;
    if (!shell) continue;
    if (z >= h - 1 && Math.hypot(x - T.dial.cx, y - T.dial.cy) <= T.dial.r + 1.2) continue; // dial model (glass + frame ring)
    // crack (moonbeam) above-left of the dial
    if (z >= h - 1 && x >= -8 && x <= -4 && y >= 62 && y <= 66 && Math.abs(x + 6) + Math.abs(y - 64) < 3.6) continue;
    // tall gothic windows (both wall layers), not on the dial face above y 36
    const wx = Math.abs(x) >= h - 1 ? z : x, onSide = true;
    const winCol = Math.abs(wx) === 8 || Math.abs(wx) === 9;
    const winRow = (y >= 20 && y <= 30) || (y >= 46 && y <= 58 && !(z >= h - 1));
    if (onSide && winCol && winRow) { W.set(x, y, z, y === 30 || y === 58 ? B.chiseled_stone! : (hash3(x, y, z) < 0.5 ? B.window_cool! : B.window_dark!)); continue; }
    W.set(x, y, z, stone(x, y, z));
  }
  // exterior corner buttresses + mid pilasters
  for (let y = 0; y <= top + 2; y++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) W.set(sx * (h + 1 + a), y, sz * (h - 1 - b), y % 9 === 0 ? B.polished_andesite! : B.stone_bricks!), W.set(sx * (h - 1 - b), y, sz * (h + 1 + a), y % 9 === 0 ? B.polished_andesite! : B.stone_bricks!);
  for (let y = 4; y <= top; y++) for (const s of [-1, 1]) for (const p of [-13, 13]) { W.set(s * (h + 1), y, p, B.quartz_pillar!); W.set(p, y, s * (h + 1), B.quartz_pillar!); }
  // cornice + belfry + spire
  W.box(-h - 2, top + 1, -h - 2, h + 2, top + 2, h + 2, (x, y) => (y === top + 1 ? B.chiseled_stone! : B.polished_andesite!));
  for (let y = top + 3; y <= top + 16; y++) for (let x = -h + 1; x <= h - 1; x++) for (let z = -h + 1; z <= h - 1; z++) {
    if (!(Math.abs(x) >= h - 2 || Math.abs(z) >= h - 2)) continue;
    const u = Math.abs(x) >= h - 2 ? z : x; const arch = y < top + 13 && Math.abs(((u + 40) % 8) - 4) < 2.5 - Math.max(0, y - (top + 10)) * 0.8;
    if (arch) continue;
    W.set(x, y, z, Math.abs(u) % 8 === 0 ? B.quartz_pillar! : B.stone_bricks!);
  }
  W.box(-h + 1, top + 17, -h + 1, h - 1, top + 17, h - 1, B.polished_andesite!);
  for (let k = 0; k < 34; k++) { const s = h - 1 - Math.floor(k * 0.48); if (s < 0) break; const y = top + 18 + k; for (let x = -s; x <= s; x++) for (let z = -s; z <= s; z++) if (Math.abs(x) === s || Math.abs(z) === s) W.set(x, y, z, (k % 5 === 4) ? B.gold_block! : B.oxidized_cut_copper!); }
  for (let y = 0; y < 8; y++) W.set(0, top + 52 + y, 0, y > 5 ? B.lamp_warm! : B.gold_block!);
  // interior: floor, bands, pilasters, ceiling
  const I = T.inner;
  W.box(-I, T.floorY, -I, I, T.floorY, I, (x, y, z) => ((x + z) % 7 === 0 ? B.polished_andesite! : B.stone_bricks!));
  for (const y of [40, 64]) for (let x = -I; x <= I; x++) for (let z = -I; z <= I; z++) if ((Math.abs(x) === I || Math.abs(z) === I) && !(z === I && inDial(x, y))) W.set(x, y, z, B.chiseled_stone!);
  for (let y = T.floorY + 1; y <= 69; y++) {
    for (const z of [-5, 2, 9]) for (const s of [-1, 1]) W.set(s * I, y, z, y % 6 === 0 ? B.polished_andesite! : B.stone_bricks!);
    for (const x of [-7, 7]) W.set(x, y, -I, y % 6 === 0 ? B.polished_andesite! : B.stone_bricks!);
    for (const x of [-13, 13]) W.set(x, y, I, B.stone_bricks!);
  }
  W.box(-I, 70, -I, I, 70, I, (x, y, z) => (x % 5 === 0 || z % 5 === 0 ? B.spruce_log! : B.dark_oak_planks!));
  // lower beam (Kit sits on it), cross beams under the gantry
  W.box(-I, T.beam.y, T.beam.z0, I, T.beam.y, T.beam.z1, B.spruce_log!);
  W.box(-1, T.gantry.y - 1, -6, I, T.gantry.y - 1, -6, B.dark_oak_log!);
  W.box(-I, T.gantry.y - 1, 6, -2, T.gantry.y - 1, 6, B.dark_oak_log!); W.box(2, T.gantry.y - 1, 6, I, T.gantry.y - 1, 6, B.dark_oak_log!);
  // gantry deck: spruce planks with dark oak edges; posts
  for (let z = -6; z <= T.gantry.z1; z++) for (let x = T.gantry.x0; x <= T.gantry.x1; x++) W.set(x, T.gantry.y, z, x === 0 ? B.spruce_planks! : B.dark_oak_planks!);
  W.set(0, T.gantry.y - 1, 6, B.dark_oak_log!); W.set(-1, T.gantry.y - 1, 6, B.dark_oak_log!); W.set(1, T.gantry.y - 1, 6, B.dark_oak_log!);
  const lanterns: LanternDef[] = [], chains: ChainDef[] = [], lights: LightSrc[] = [];
  const ign = (x: number, y: number, z: number) => M.stab[0]! + 0.05 + ((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * 0.45 + (y - 20) * 0.004;
  const lan = (x: number, y: number, z: number, t = ign(x, y, z), hang = false) => { lanterns.push({ x, y, z, t, hang }); lights.push({ x, y: Math.floor(y), z, level: 15, t }); };
  for (const z of T.posts) for (const x of [-2, 2]) { if (x === -2 && z === -2) continue; W.set(x, T.gantry.y + 1, z, B.dark_oak_log!); W.set(x, T.gantry.y, z, B.dark_oak_log!); lan(x, T.gantry.y + 2, z); }
  // pendulum bracket + drive shaft + axles
  for (let x = T.pendulum.px - 2; x <= I; x++) { W.set(x, T.pendulum.py + 1, T.pendulum.pz, B.dark_oak_log!); }
  W.set(T.pendulum.px, T.pendulum.py + 1, T.pendulum.pz, B.gold_block!);
  for (let z = -6; z <= 12; z++) W.set(0, T.shaftY, z, z % 4 === 0 ? B.gold_block! : B.dark_iron!);
  // lanterns: on the lower beam, wall sconces, hanging near the walls
  for (const x of [-13, -3, 4, 11]) lan(x, T.beam.y + 1, -7.5 | 0);
  for (let y = 24; y <= 60; y += 12) for (const z of [-5, 2, 9]) for (const s of [-1, 1]) { const x = s * (I - 1); lan(x, y, z); }
  for (const [x, z, y0] of [[-12, 12, 50], [12, 12, 47], [-12, -12, 55], [12, -12, 52], [-12, 2, 36], [12, -2, 33]] as const) { chains.push({ x, y0: y0 + 0.6, y1: 70, z }); lan(x, y0, z, ign(x, y0, z), true); }
  // dial glow as dynamic light sources on the inner face
  for (const [dx, dy] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [5, 5], [-5, 5], [5, -5], [-5, -5]]) lights.push({ x: T.dial.cx + dx!, y: T.dial.cy + dy!, z: I, level: 13, t: M.stab[0]! + 0.25 });
  // ---- gears
  const gears = GEARS.map((def) => ({ def, grid: gearGrid(def) }));
  for (const g of GEARS) for (let z = -I; z < g.z; z++) W.set(g.cx, g.cy, z, B.dark_iron!);
  // ---- dial (glass + inner/outer frame + hour marks); shatter rings on the fill hits
  const dial = new Grid();
  for (let x = -T.dial.r - 2; x <= T.dial.r + 2; x++) for (let y = T.dial.cy - T.dial.r - 2; y <= T.dial.cy + T.dial.r + 2; y++) {
    const r = Math.hypot(x - T.dial.cx, y - T.dial.cy);
    if (r <= T.dial.r + 0.01) {
      const ang = Math.atan2(x - T.dial.cx, y - T.dial.cy), band = r < 3.6 ? 0 : r < 7.4 ? 1 : 2, nseg = band === 1 ? 12 : 24;
      const fs = (((ang / (2 * Math.PI)) * nseg) % 1 + 1) % 1, k = Math.floor((((ang / (2 * Math.PI)) * nseg) % nseg + nseg) % nseg);
      const lead = Math.abs(r - 3.6) < 0.55 || Math.abs(r - 7.4) < 0.55 || (band > 0 && Math.min(fs, 1 - fs) * ((2 * Math.PI) / nseg) * r < 0.5);
      const pane = band === 0 ? B.dial_amber! : band === 1 ? (k % 2 ? B.dial_glass! : B.dial_rose!) : (k % 4 === 0 ? B.dial_teal! : k % 2 ? B.dial_amber! : B.dial_glass!);
      const id = r < 1.3 ? B.gold_block! : lead ? B.dark_iron! : pane;
      dial.set(x, y, T.dial.z0, id); dial.set(x, y, T.dial.z1, id);
    }
    if (r > T.dial.r - 0.4 && r <= T.dial.r + 1.2) { dial.set(x, y, h + 1, B.gold_block!); dial.set(x, y, I, B.gold_block!); }
    if (r > T.dial.r + 0.01 && r <= T.dial.r + 1.2) { dial.set(x, y, T.dial.z0, B.gold_block!); dial.set(x, y, T.dial.z1, B.gold_block!); }
    const a = Math.atan2(x - T.dial.cx, y - T.dial.cy), hr = Math.round((a / (2 * Math.PI)) * 12), da = Math.abs(a - (hr * 2 * Math.PI) / 12) * r;
    const big = ((hr % 3) + 3) % 3 === 0;
    if (r >= T.dial.r - (big ? 3.2 : 2.4) && r <= T.dial.r - 0.8 && da < (big ? 1.0 : 0.55)) {
      dial.set(x, y, h + 1, B.dark_iron!);
      if (![9, 10, 11, 0].includes(((hr % 12) + 12) % 12)) dial.set(x, y, I, B.dark_iron!); // IX..XII are live hour-windows inside
    }
  }
  // ---- stairs (flights pop on the riff notes)
  const stairs = new Grid();
  for (const [x, y, z, k] of stairBlocks()) stairs.set(x, y, z, k % 2 ? B.spruce_planks! : B.dark_oak_planks!);
  // ---- viaduct start against the tower face (rest of the exterior in city.ts)
  void VIADUCT;
  return {
    gears, pendulum: pendulumGrid(),
    hands: { inner: [handGrid(9, 1, B.dark_iron!, B.dark_iron!), handGrid(6, 2, B.dark_iron!, B.dark_iron!)], outer: [handGrid(9, 1, B.dark_iron!, B.gold_block!), handGrid(6, 2, B.dark_iron!, B.gold_block!)] },
    dial, stairs, lanterns, chains, lights,
  };
}

/** Which flight (note index) builds a stair block, by its step index (nearest step centre). */
export function stairFlightTime(x: number, z: number, y: number) {
  const k = y - (T.beam.y + 1);
  for (let f = 0; f < FLIGHTS.length; f++) if (FLIGHTS[f]!.includes(k)) return M.runB[f]!;
  return M.runB[0]!;
}
/** Dial block shatter time (fill hit index by ring around the hole centre) or null (stays). */
export function dialShatter(x: number, y: number) {
  const d = Math.hypot(x + 0.5 - (T.hole.cx + 0.5), y + 0.5 - (T.hole.cy + 0.5));
  const k = Math.floor(d / T.hole.ring);
  if (k < M.fill.length) return M.fill[k]!;
  return null;
}
