// Art-deco skyscraper generator (pure): podium with gold entrance, shaft with protruding fluted piers + recessed
// window bays + dark spandrels, gold setback bands, a stepped sunburst crown, spire with a beacon, interior floor
// rings + core (so windows show depth), an optional pier-less glass "curtain face" for window typography, a top
// apartment with a balcony and a fly-through opening. Returns facade-addressed windows (face, u, v) and anchors.
import { Grid } from '../core/grid';
import { B } from '../core/blocks';
import { rng, type V3 } from '../core/math';

export interface TowerOpts {
  cx: number; cz: number; y0: number;
  /** half width of the shaft footprint (shaft spans cx-half..cx+half) */
  half: number; height: number;
  floorH?: number;
  /** setbacks: [fraction of height, inset] */
  setbacks?: [number, number][];
  /** face index 0:+x 1:-x 2:+z 3:-z rendered as a continuous window grid (no piers / spandrels) */
  curtainFace?: number;
  /** apartment: face it opens to and fraction of height */
  apartment?: { face: number; at: number; w?: number; d?: number; h?: number };
  seed?: number;
}
export interface Window { x: number; y: number; z: number; face: number; u: number; v: number }
export interface TowerOut {
  windows: Window[];
  /** window grid size per face [cols, rows] */
  grid: [number, number][];
  top: number; spireTip: V3; crownY: number;
  setbackY: number[]; floors: number[];
  apartment: { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; face: number; opening: V3; balcony: V3 } | null;
  /** lettering band on face 2 (+z): rows start y, left x, width */
  band: { y0: number; y1: number; x0: number; x1: number; z: number };
}

export function decoTower(g: Grid, o: TowerOpts): TowerOut {
  const r = rng(o.seed ?? 5), fh = o.floorH ?? 4, H = o.height, y0 = o.y0, yTop = y0 + H;
  const sets = (o.setbacks ?? [[0.62, 4], [0.8, 8]]).map(([f, i]) => [Math.round(y0 + H * f), i] as [number, number]);
  const insetAt = (y: number) => { let ins = 0; for (const [sy, i] of sets) if (y >= sy) ins = i; return ins; };
  const windows: Window[] = []; const gridSz: [number, number][] = [[0, 0], [0, 0], [0, 0], [0, 0]];
  const floors: number[] = [];
  const podTop = y0 + 3 * fh;
  // ---- podium (wider, gold entrance arches)
  const ph = o.half + 4;
  for (let y = y0; y < podTop; y++) for (let x = o.cx - ph; x <= o.cx + ph; x++) for (let z = o.cz - ph; z <= o.cz + ph; z++) {
    const e = x === o.cx - ph || x === o.cx + ph || z === o.cz - ph || z === o.cz + ph; if (!e) { if ((y - y0) % fh === 0) g.set(x, y, z, B.polished_blackstone_bricks!); continue; }
    const along = x === o.cx - ph || x === o.cx + ph ? z - o.cz : x - o.cx, ly = (y - y0) % fh;
    let id = B.deco_stone_dark!;
    if (Math.abs(along) % 6 === 0) id = B.deco_gold!; else if (ly > 0) id = Math.abs(along) < 5 && y < y0 + 2 * fh ? B.deco_window_lit! : B.deco_window!;
    if (Math.abs(along) < 3 && y < y0 + 5) id = y === y0 + 4 ? B.deco_gold! : 0; // entrance
    g.set(x, y, z, id);
  }
  for (let x = o.cx - ph - 1; x <= o.cx + ph + 1; x++) for (let z = o.cz - ph - 1; z <= o.cz + ph + 1; z++) { const e = x === o.cx - ph - 1 || x === o.cx + ph + 1 || z === o.cz - ph - 1 || z === o.cz + ph + 1; if (e) g.set(x, podTop, z, B.deco_gold!); else g.set(x, podTop, z, B.deco_stone!); }
  // ---- shaft
  const crownStart = yTop - 14;
  for (let y = podTop + 1; y < crownStart; y++) {
    const ins = insetAt(y), hw = o.half - ins, x0 = o.cx - hw, x1 = o.cx + hw, z0 = o.cz - hw, z1 = o.cz + hw;
    const ly = (y - podTop - 1) % fh, isSet = sets.some(([sy]) => y === sy || y === sy + 1);
    if (ly === 0) floors.push(y);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const onX = x === x0 || x === x1, onZ = z === z0 || z === z1;
      if (!onX && !onZ) {
        const ring = x < x0 + 4 || x > x1 - 4 || z < z0 + 4 || z > z1 - 4, core = Math.abs(x - o.cx) < 4 && Math.abs(z - o.cz) < 4;
        if (ly === 0 && ring) g.set(x, y, z, B.smooth_stone!); else if (core) g.set(x, y, z, B.deco_stone_dark!);
        continue;
      }
      const face = x === x1 && !onZ ? 0 : x === x0 && !onZ ? 1 : z === z1 && !onX ? 2 : z === z0 && !onX ? 3 : -1;
      if (face < 0) { g.set(x, y, z, isSet ? B.deco_gold! : B.deco_stone!); continue; } // corners
      const along = face < 2 ? z - z0 : x - x0, alongR = face === 0 || face === 3 ? (face === 0 ? z1 - z : x1 - x) : along;
      void alongR;
      if (isSet) { g.set(x, y, z, B.deco_gold!); continue; }
      if (face === o.curtainFace) {
        g.set(x, y, z, B.deco_window!);
        const u = face === 2 ? x - x0 - 1 : face === 3 ? x1 - x - 1 : face === 0 ? z1 - z - 1 : z - z0 - 1;
        windows.push({ x, y, z, face, u, v: y - podTop - 1 });
        continue;
      }
      const pier = along % 4 === 0;
      if (pier) { g.set(x, y, z, B.deco_stone!); const nx = face === 0 ? 1 : face === 1 ? -1 : 0, nz = face === 2 ? 1 : face === 3 ? -1 : 0; g.set(x + nx, y, z + nz, B.deco_pier!); continue; }
      if (ly === 0 || ly === 3) { g.set(x, y, z, B.deco_stone_dark!); continue; }
      g.set(x, y, z, B.deco_window!);
      const u = face === 2 ? x - x0 : face === 3 ? x1 - x : face === 0 ? z1 - z : z - z0;
      windows.push({ x, y, z, face, u, v: y - podTop - 1 });
    }
    // setback ledges
    for (const [sy, i] of sets) if (y === sy) { const hw0 = o.half - (i - 4 >= 0 ? i - 4 : 0) + (i === sets[0]![1] ? 0 : 0); void hw0; }
  }
  for (const w of windows) { const s = gridSz[w.face]!; s[0] = Math.max(s[0], w.u + 1); s[1] = Math.max(s[1], w.v + 1); }
  // ledge caps on setbacks (gold slabs ring)
  for (const [sy, i] of sets) { const hwPrev = o.half - (sets.filter(([y2]) => y2 < sy).slice(-1)[0]?.[1] ?? 0); for (let x = o.cx - hwPrev; x <= o.cx + hwPrev; x++) for (let z = o.cz - hwPrev; z <= o.cz + hwPrev; z++) { const hw = o.half - i; if (Math.abs(x - o.cx) > hw || Math.abs(z - o.cz) > hw) { g.set(x, sy, z, B.deco_gold_slab!); if (Math.abs(x - o.cx) === hwPrev || Math.abs(z - o.cz) === hwPrev) g.set(x, sy + 1, z, B.dark_iron_fence!); } } }
  // ---- crown: stepped sunburst tiers + spire
  const insTop = insetAt(crownStart - 1); let hw = o.half - insTop;
  let y = crownStart;
  for (let tier = 0; tier < 4; tier++) {
    const th = tier === 0 ? 4 : 3;
    for (let k = 0; k < th; k++, y++) for (let x = o.cx - hw; x <= o.cx + hw; x++) for (let z = o.cz - hw; z <= o.cz + hw; z++) {
      const e = Math.abs(x - o.cx) === hw || Math.abs(z - o.cz) === hw; if (!e) { if (k === 0) g.set(x, y, z, B.deco_stone!); continue; }
      const along = Math.abs(x - o.cx) === hw ? z - o.cz : x - o.cx;
      g.set(x, y, z, k === 0 ? B.deco_gold! : Math.abs(along) % 3 === 0 ? B.deco_crown! : k === th - 1 ? B.deco_gold! : B.deco_window_lit!);
    }
    hw = Math.max(2, hw - (tier === 0 ? 3 : 2));
  }
  for (let x = o.cx - hw; x <= o.cx + hw; x++) for (let z = o.cz - hw; z <= o.cz + hw; z++) g.set(x, y, z, B.deco_gold!);
  const crownY = y;
  const spireH = Math.round(H * 0.13);
  for (let k = 1; k <= spireH; k++) { const w2 = k < spireH * 0.35 ? 1 : 0; for (let dx = -w2; dx <= w2; dx++) for (let dz = -w2; dz <= w2; dz++) g.set(o.cx + dx, y + k, o.cz + dz, k % 5 === 0 ? B.deco_gold! : B.deco_spire!); }
  g.set(o.cx, y + spireH + 1, o.cz, B.sea_lantern!);
  const spireTip: V3 = [o.cx + 0.5, y + spireH + 1.5, o.cz + 0.5];
  // ---- top apartment (double-height room behind the face, balcony + fly-through opening)
  let apt: TowerOut['apartment'] = null;
  if (o.apartment) {
    const A = o.apartment, ay = Math.round(y0 + H * A.at), ins = insetAt(ay), hw2 = o.half - ins, aw = A.w ?? 7, ad = A.d ?? 9, ah = A.h ?? 6;
    const f = A.face, nx = f === 0 ? 1 : f === 1 ? -1 : 0, nz = f === 2 ? 1 : f === 3 ? -1 : 0;
    // room box inside the face
    const fx = nx ? o.cx + nx * hw2 : o.cx, fz = nz ? o.cz + nz * hw2 : o.cz;
    const x0 = nx ? Math.min(fx, fx - nx * ad) : fx - aw, x1 = nx ? Math.max(fx, fx - nx * ad) : fx + aw;
    const z0 = nz ? Math.min(fz, fz - nz * ad) : fz - aw, z1 = nz ? Math.max(fz, fz - nz * ad) : fz + aw;
    for (let yy = ay; yy <= ay + ah; yy++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const wall = x === x0 || x === x1 || z === z0 || z === z1, fl = yy === ay, cl = yy === ay + ah;
      const onFace = (nx && x === fx) || (nz && z === fz);
      if (fl) g.set(x, yy, z, B.dark_oak_planks!);
      else if (cl) g.set(x, yy, z, B.deco_stone!);
      else if (onFace) { const along = nx ? z - fz : x - fx; g.set(x, yy, z, Math.abs(along) <= 1 && yy <= ay + 3 ? 0 : Math.abs(along) % 3 === 0 ? B.deco_stone! : B.glass_pane!); }
      else if (wall) g.set(x, yy, z, yy === ay + 1 ? B.dark_oak_planks! : B.white_terracotta!);
      else g.set(x, yy, z, 0);
    }
    // balcony slab + rail outside the opening
    for (let k = 1; k <= 3; k++) for (let a = -3; a <= 3; a++) { const bx = nx ? fx + nx * k : fx + a, bz = nz ? fz + nz * k : fz + a; g.set(bx, ay, bz, B.deco_gold_slab!, 1); if (k === 3 || Math.abs(a) === 3) g.set(bx, ay + 1, bz, B.dark_iron_fence!); }
    apt = { x0, y0: ay, z0, x1, y1: ay + ah, z1, face: f, opening: [fx + 0.5, ay + 2, fz + 0.5], balcony: [fx + nx * 2 + 0.5, ay + 1, fz + nz * 2 + 0.5] };
  }
  const bandIns = insetAt(sets[sets.length - 1]![0] + 2), bh = o.half - bandIns;
  return { windows, grid: gridSz, top: y + spireH + 1, spireTip, crownY, setbackY: sets.map((s) => s[0]), floors, apartment: apt, band: { y0: sets[sets.length - 1]![0] + 3, y1: crownStart - 2, x0: o.cx - bh + 2, x1: o.cx + bh - 2, z: o.cz + bh + 1 } };
}
