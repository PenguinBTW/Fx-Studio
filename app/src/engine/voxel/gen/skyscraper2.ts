// Art-deco skyscraper v2 (pure), built the way MC builders build NYC towers — from vanilla blocks with 3 depths of
// relief: protruding quartz pilasters (+1), the wall plane with polished-deepslate spandrels and weathered-copper
// floor strips (0), and recessed framed windows with quartz sills (-1) showing lit / dark rooms behind. Chamfered gold
// corners, a gilded blackstone lobby with an arched entrance, copper canopy, banners and lanterns, louvred mechanical
// floors, setback terrace gardens, and a stepped steel-and-gold sunburst crown with triangular lit windows, a needle
// spire and beacon. Same TowerOut contract as decoTower (facade-addressed windows, curtain face, apartment, band).
import { Grid } from '../core/grid';
import { B } from '../core/blocks';
import { rng, hash3, type V3 } from '../core/math';
import type { TowerOpts, TowerOut, Window } from './skyscraper';
import { tree } from './trees';

export function decoTower2(g: Grid, o: TowerOpts): TowerOut {
  const r = rng(o.seed ?? 5), fh = o.floorH ?? 4, H = o.height, y0 = o.y0, cx = o.cx, cz = o.cz;
  const sets = (o.setbacks ?? [[0.6, 4], [0.8, 8]]).map(([f, i]) => [Math.round(y0 + H * f), i] as [number, number]);
  const insetAt = (y: number) => { let ins = 0; for (const [sy, i] of sets) if (y >= sy) ins = i; return ins; };
  const windows: Window[] = [], floors: number[] = [];
  const Q = () => (r() < 0.82 ? B.smooth_quartz! : r() < 0.6 ? B.quartz_bricks! : B.calcite!);
  const podTop = y0 + 3 * fh, ph = o.half + 4;
  // ---- lobby podium: gilded blackstone, arched entrances, copper canopy, banners, lanterns
  for (let y = y0; y <= podTop; y++) for (let x = cx - ph; x <= cx + ph; x++) for (let z = cz - ph; z <= cz + ph; z++) {
    const ex = Math.abs(x - cx) === ph, ez = Math.abs(z - cz) === ph; if (!ex && !ez) { if ((y - y0) % fh === 0) g.set(x, y, z, B.polished_blackstone_bricks!); continue; }
    const along = ex ? z - cz : x - cx, a = Math.abs(along), ly = y - y0;
    let id = (a % 6 === 0) ? B.gilded_blackstone! : ly % fh === 0 ? B.polished_blackstone! : (ly % fh === 2 || ly % fh === 1) && a % 6 !== 0 ? B.gray_stained_glass! : B.polished_blackstone_bricks!;
    if (a < 4 && ly < 7) { const arch = ly >= 5 + Math.floor((a * a) / 9); id = arch ? B.gold_block! : 0; }
    if (y === podTop) id = B.chiseled_quartz_block!;
    g.set(x, y, z, id);
  }
  for (const [fx, fz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { // canopies + lanterns + banners at each entrance
    for (let a = -5; a <= 5; a++) for (let k = 1; k <= 3; k++) { const X = cx + (fx ? fx * (ph + k) : a), Z = cz + (fz ? fz * (ph + k) : a); g.set(X, y0 + 7, Z, B.weathered_cut_copper_slab ?? B.smooth_stone_slab!, 1); if (k === 3 && Math.abs(a) % 5 === 0) { g.set(X, y0 + 6, Z, B.chain!); g.set(X, y0 + 5, Z, B.lantern!, 1); } }
    for (const s of [-8, 8]) for (let y = y0 + 4; y <= podTop - 1; y++) { const X = cx + (fx ? fx * (ph + 1) : s), Z = cz + (fz ? fz * (ph + 1) : s); g.set(X, y, Z, (y - y0) % 3 === 2 ? B.yellow_wool! : B.red_wool!); }
  }
  // ---- shaft with 3-depth facade
  const crownStart = y0 + H - 18;
  for (let y = podTop + 1; y < crownStart; y++) {
    const ins = insetAt(y), hw = o.half - ins, x0 = cx - hw, x1 = cx + hw, z0 = cz - hw, z1 = cz + hw;
    const ly = (y - podTop - 1) % fh, floor = Math.floor((y - podTop - 1) / fh), mech = floor % 9 === 8;
    if (ly === 0) floors.push(y);
    const atSet = sets.some(([sy]) => y >= sy && y < sy + 2);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const onX = x === x0 || x === x1, onZ = z === z0 || z === z1;
      if (!onX && !onZ) { const ring = x < x0 + 5 || x > x1 - 5 || z < z0 + 5 || z > z1 - 5; if (ly === 0 && ring) g.set(x, y, z, B.smooth_stone!); else if (ly === fh - 1 && ring && hash3(x >> 2, floor, z >> 2) < 0.35) g.set(x, y, z, B.glowstone!); else if (Math.abs(x - cx) < 4 && Math.abs(z - cz) < 4) g.set(x, y, z, B.polished_deepslate!); continue; }
      const face = x === x1 && !onZ ? 0 : x === x0 && !onZ ? 1 : z === z1 && !onX ? 2 : z === z0 && !onX ? 3 : -1;
      if (face < 0) { g.set(x, y, z, atSet || ly === 0 ? B.gold_block! : B.polished_deepslate!); continue; } // chamfer notch: dark corner w/ gold floor bands
      const nx = face === 0 ? 1 : face === 1 ? -1 : 0, nz = face === 2 ? 1 : face === 3 ? -1 : 0;
      const along = face < 2 ? z - z0 : x - x0, u = face === 2 ? x - x0 - 1 : face === 3 ? x1 - x - 1 : face === 0 ? z1 - z - 1 : z - z0 - 1;
      if (atSet) { g.set(x, y, z, B.chiseled_quartz_block!); g.set(x + nx, y, z + nz, B.smooth_quartz_slab!, 1); continue; }
      if (face === o.curtainFace) {
        const v = y - podTop - 1, band = v % 10 === 7;
        if (band) { g.set(x, y, z, along % 5 === 0 ? B.gold_block! : B.polished_deepslate!); g.set(x + nx, y, z + nz, B.smooth_quartz_slab!, 1); continue; }
        g.set(x, y, z, B.deco_window!); windows.push({ x, y, z, face, u, v });
        if (along === 1 || along === hw * 2 - 1) g.set(x + nx, y, z + nz, B.quartz_pillar!);
        continue;
      }
      const pil = along % 5 === 0;
      if (pil) { g.set(x, y, z, Q()); g.set(x + nx, y, z + nz, ly === 0 ? B.chiseled_quartz_block! : B.quartz_pillar!); continue; }
      if (mech) { g.set(x, y, z, ly === 0 || ly === fh - 1 ? B.polished_deepslate! : B.iron_bars!); continue; }
      if (ly === 0) { g.set(x, y, z, B.polished_deepslate!); if (along % 5 === 2) g.set(x + nx, y, z + nz, B.weathered_cut_copper_slab ?? B.smooth_stone_slab!, 1); continue; }
      if (ly === fh - 1) { g.set(x, y, z, B.polished_blackstone!); continue; }
      // recessed window (-1) behind a frame plane: the facade cell is the frame, the glass sits one block in
      const lit = hash3(x, floor, z) < 0.32;
      g.set(x, y, z, 0); g.set(x - nx, y, z - nz, lit ? B.deco_window_lit! : B.gray_stained_glass!);
      windows.push({ x: x - nx, y, z: z - nz, face, u, v: y - podTop - 1 });
      if (ly === 1) g.set(x, y - 1 + 0, z, B.smooth_quartz_slab!, 0);
    }
  }
  // ---- setback terraces: gardens with azalea, flowering leaves, lanterns, railings
  for (const [sy, i] of sets) {
    const prev = o.half - (sets.filter(([y2]) => y2 < sy).slice(-1)[0]?.[1] ?? 0), hw = o.half - i;
    for (let x = cx - prev; x <= cx + prev; x++) for (let z = cz - prev; z <= cz + prev; z++) {
      if (Math.abs(x - cx) <= hw && Math.abs(z - cz) <= hw) continue;
      const edge = Math.abs(x - cx) === prev || Math.abs(z - cz) === prev;
      g.set(x, sy, z, edge ? B.chiseled_quartz_block! : B.grass!);
      if (edge) { g.set(x, sy + 1, z, (x + z) % 4 === 0 ? B.lantern! : B.polished_blackstone_wall ?? B.dark_iron_fence!); continue; }
      const v = hash3(x, sy, z); if (v < 0.1) g.set(x, sy + 1, z, B.flowering_azalea_leaves ?? B.azalea_leaves!); else if (v < 0.3) g.set(x, sy + 1, z, B.short_grass!); else if (v < 0.4) g.set(x, sy + 1, z, [B.poppy!, B.allium!, B.oxeye_daisy!][Math.floor(v * 30) % 3]!);
    }
    for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) tree(g, 'azalea', cx + dx * (hw + 2), sy + 1, cz + dz * (hw + 2), { seed: sy + dx * 3 + dz });
  }
  // ---- crown: stepped steel + gold sunburst arches with triangular lit windows, needle spire, beacon
  let hw = o.half - insetAt(crownStart - 1), y = crownStart;
  for (let tier = 0; tier < 5; tier++) {
    const th = 4;
    for (let k = 0; k < th; k++, y++) for (let x = cx - hw; x <= cx + hw; x++) for (let z = cz - hw; z <= cz + hw; z++) {
      const e = Math.abs(x - cx) === hw || Math.abs(z - cz) === hw; if (!e) { if (k === 0) g.set(x, y, z, B.smooth_quartz!); continue; }
      const along = Math.abs(x - cx) === hw ? z - cz : x - cx, a = Math.abs(along) % 4;
      const tri = k >= 1 && a >= 1 && a <= 3 && k <= 3 - Math.abs(a - 2);
      g.set(x, y, z, k === 0 ? B.gold_block! : tri ? B.deco_window_lit! : a === 0 ? B.iron_block! : B.quartz_bricks!);
    }
    hw = Math.max(2, hw - 2);
  }
  for (let x = cx - hw; x <= cx + hw; x++) for (let z = cz - hw; z <= cz + hw; z++) g.set(x, y, z, B.gold_block!);
  const crownY = y, spireH = Math.round(H * 0.16);
  for (let k = 1; k <= spireH; k++) { const w2 = k < spireH * 0.3 ? 1 : 0; for (let dx = -w2; dx <= w2; dx++) for (let dz = -w2; dz <= w2; dz++) g.set(cx + dx, y + k, cz + dz, k % 6 === 0 ? B.gold_block! : w2 && (dx || dz) ? B.iron_block! : B.iron_bars!); }
  g.set(cx, y + spireH + 1, cz, B.sea_lantern!);
  // ---- apartment (same contract as decoTower)
  let apt: TowerOut['apartment'] = null;
  if (o.apartment) {
    const A = o.apartment, ay = Math.round(y0 + H * A.at), hw2 = o.half - insetAt(ay), aw = A.w ?? 7, ad = A.d ?? 9, ah = A.h ?? 6;
    const f = A.face, nx = f === 0 ? 1 : f === 1 ? -1 : 0, nz = f === 2 ? 1 : f === 3 ? -1 : 0, fx = nx ? cx + nx * hw2 : cx, fz = nz ? cz + nz * hw2 : cz;
    const x0 = nx ? Math.min(fx, fx - nx * ad) : fx - aw, x1 = nx ? Math.max(fx, fx - nx * ad) : fx + aw, z0 = nz ? Math.min(fz, fz - nz * ad) : fz - aw, z1 = nz ? Math.max(fz, fz - nz * ad) : fz + aw;
    for (let yy = ay; yy <= ay + ah; yy++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const wall = x === x0 || x === x1 || z === z0 || z === z1, onFace = (nx && x === fx) || (nz && z === fz);
      if (yy === ay) g.set(x, yy, z, B.dark_oak_planks!); else if (yy === ay + ah) g.set(x, yy, z, B.smooth_quartz!);
      else if (onFace) { const al = nx ? z - fz : x - fx; g.set(x, yy, z, Math.abs(al) <= 1 && yy <= ay + 3 ? 0 : Math.abs(al) % 3 === 0 ? B.quartz_pillar! : B.glass_pane!); g.set(x + nx, yy, z + nz, 0); }
      else if (wall) g.set(x, yy, z, yy === ay + 1 ? B.dark_oak_planks! : B.white_terracotta!); else g.set(x, yy, z, 0);
    }
    for (let k = 1; k <= 3; k++) for (let a = -3; a <= 3; a++) { const bx = nx ? fx + nx * k : fx + a, bz = nz ? fz + nz * k : fz + a; g.set(bx, ay, bz, B.smooth_quartz_slab!, 1); for (let yy = ay + 1; yy <= ay + 3; yy++) if (g.get(bx, yy, bz) !== B.dark_iron_fence) g.set(bx, yy, bz, 0); if (k === 3 || Math.abs(a) === 3) g.set(bx, ay + 1, bz, B.dark_iron_fence!); }
    apt = { x0, y0: ay, z0, x1, y1: ay + ah, z1, face: f, opening: [fx + 0.5, ay + 2, fz + 0.5], balcony: [fx + nx * 2 + 0.5, ay + 1, fz + nz * 2 + 0.5] };
  }
  const gridSz: [number, number][] = [[0, 0], [0, 0], [0, 0], [0, 0]]; for (const w of windows) { const s = gridSz[w.face]!; s[0] = Math.max(s[0], w.u + 1); s[1] = Math.max(s[1], w.v + 1); }
  const bandIns = insetAt(sets[sets.length - 1]![0] + 2), bh = o.half - bandIns;
  const spireTip: V3 = [cx + 0.5, y + spireH + 1.5, cz + 0.5];
  return { windows, grid: gridSz, top: y + spireH + 1, spireTip, crownY, setbackY: sets.map((s) => s[0]), floors, apartment: apt, band: { y0: sets[sets.length - 1]![0] + 3, y1: crownStart - 2, x0: cx - bh + 2, x1: cx + bh - 2, z: cz + bh + 1 } };
}
