// Voxel subsystem unit tests (pure core): tiles, registry, grid, mesher culling / shapes / time-aware culling,
// light field, choreography + flights CPU mirror, fracture + rubble, lyric layout, QA queries.
// usage: bun scripts/test_voxel.ts
import { TILES } from '../src/engine/voxel/core/tiles';
import { B, BLOCKS } from '../src/engine/voxel/core/blocks';
import { Grid } from '../src/engine/voxel/core/grid';
import { meshGrid, meshStats } from '../src/engine/voxel/core/mesh';
import { LightField } from '../src/engine/voxel/core/light';
import { PATH, flightPose, rubbleFlights, heartMound, timeRemap, matchCells, quantize, type Debris } from '../src/engine/voxel/core/choreo';
import { wordWindow, layoutLine } from '../src/engine/voxel/core/lyrics';
import { partBoxes, POSES } from '../src/engine/voxel/core/rig';

let fails = 0, passes = 0;
const ok = (c: boolean, msg: string) => { if (c) passes++; else { fails++; console.log('FAIL', msg); } };
const eq = (a: number, b: number, msg: string) => ok(a === b, `${msg}: got ${a}, want ${b}`);

// ---- tiles + registry
const t0 = performance.now();
const P = TILES.paint();
console.log(`tiles: ${TILES.specs.length} specs, ${P.layers} layers, painted in ${(performance.now() - t0).toFixed(0)} ms; blocks: ${BLOCKS.length}`);
ok(P.layers > 200, 'tile layers > 200');
ok(BLOCKS.length > 250, 'blocks > 250');
for (const b of BLOCKS) ok(b.tiles.every((l) => l >= 0 && l < P.layers), `block ${b.name} tiles in range`);

// ---- mesher: cube culling
const quads = (g: Grid, o = {}) => meshStats(meshGrid(g, o)).quads;
{ const g = new Grid(); g.set(0, 0, 0, B.stone!); eq(quads(g), 6, 'single cube'); }
{ const g = new Grid(); g.set(0, 0, 0, B.stone!); g.set(1, 0, 0, B.stone!); eq(quads(g), 10, 'two adjacent cubes'); }
{ const g = new Grid(); g.box(0, 0, 0, 2, 2, 2, B.stone!); eq(quads(g), 54, '3x3x3 cube surface'); }
{ const g = new Grid(); g.set(-1, -1, -1, B.dirt!); g.set(-1, 0, -1, B.grass!); eq(quads(g), 10, 'negative coords + chunk border'); }
{ const g = new Grid(); g.set(15, 0, 0, B.stone!); g.set(16, 0, 0, B.stone!); g.set(31, 0, 0, B.stone!); g.set(32, 0, 0, B.stone!); eq(quads(g), 20, 'render-chunk borders cull'); }
{ const g = new Grid(); g.set(0, 0, 0, B.glass!); g.set(1, 0, 0, B.glass!); eq(quads(g), 10, 'glass self-cull'); }
{ const g = new Grid(); g.set(0, 0, 0, B.oak_leaves!); g.set(1, 0, 0, B.oak_leaves!); eq(quads(g), 12, 'fancy leaves keep inner faces'); }
{ const g = new Grid(); g.set(0, 0, 0, B.stone!); g.set(0, 1, 0, B.poppy!); eq(quads(g), 6 + 2, 'cross plant = 2 quads'); }
{ const g = new Grid(); g.set(0, 0, 0, B.stone!); g.set(0, 1, 0, B.stone_slab!); eq(quads(g), 6 + 5, 'slab on cube: slab bottom culled, cube top kept (slab is not a full occluder)'); }
{ const g = new Grid(); g.set(0, 0, 0, B.oak_stairs!); ok(quads(g) >= 10, 'stairs emit both boxes'); }
{ const g = new Grid(); g.set(0, 0, 0, B.oak_fence!); g.set(1, 0, 0, B.oak_fence!); const q = quads(g); ok(q > 12, `fences connect (${q} quads)`); }
// ---- time-aware culling: B arrives after A -> A keeps its face toward B
{
  const g = new Grid(); g.set(0, 0, 0, B.stone!); g.set(1, 0, 0, B.stone!);
  const span = (x: number) => (x === 0 ? [0, 1e9] as [number, number] : [5, 1e9] as [number, number]);
  eq(quads(g, { span }), 11, 'late neighbour: early block keeps its face (no hollow)');
  const span2 = (x: number) => (x === 0 ? [5, 1e9] as [number, number] : [0, 1e9] as [number, number]);
  eq(quads(g, { span: span2 }), 11, 'mirror case');
  const same = () => [2, 9] as [number, number];
  eq(quads(g, { span: same }), 10, 'equal spans cull');
}
// ---- light
{
  const g = new Grid();
  g.box(-5, 0, -5, 5, 0, 5, B.stone!); g.box(-5, 4, -5, 5, 4, 5, B.stone!); // floor + roof
  g.set(0, 1, 0, B.glowstone!);
  const lf = LightField.fromGrids([g], { region: [-8, -2, -8, 8, 8, 8] });
  eq(lf.blkAt(0, 2, 0), 14, 'block light next to glowstone');
  eq(lf.blkAt(3, 1, 0), 12, 'block light falls off by 1/step');
  ok(lf.skyAt(0, 2, 0) < 15, `covered cell sky < 15 (${lf.skyAt(0, 2, 0)})`);
  eq(lf.skyAt(0, 6, 0), 15, 'open sky above roof');
  ok(lf.skyAt(4, 2, 0) > 0, 'sky light leaks in from the open sides');
  const lt = LightField.fromGrids([g], { lights: [{ x: 0, y: 1, z: 0, level: 15, t0: 3, t1: 8 }] });
  const d = lt.dynAt(1, 1, 0); eq(d[0], 14, 'timed light level'); eq(d[1], 3, 'timed light t0'); eq(d[2], 8, 'timed light t1');
}
// ---- mesher speed
{
  const g = new Grid(); let n = 0;
  for (let x = 0; x < 160; x++) for (let z = 0; z < 160; z++) { const h = 4 + Math.floor(Math.sin(x * 0.1) * 3 + Math.cos(z * 0.13) * 3); for (let y = 0; y <= h; y++) { g.set(x, y, z, y === h ? B.grass! : B.dirt!); n++; } if ((x * 7 + z * 13) % 5 === 0) g.set(x, h + 1, z, B.short_grass!); }
  const t = performance.now(); const st = meshStats(meshGrid(g)); const ms = performance.now() - t;
  console.log(`mesh 160x160 terrain: ${n} blocks -> ${st.quads} quads in ${st.chunks} chunks, ${ms.toFixed(0)} ms`);
  ok(ms < 8000, 'mesher speed');
}

// ---- flights: endpoints, handoff, determinism
{
  for (const path of [PATH.Ease, PATH.Arc, PATH.Ballistic, PATH.Pop, PATH.Drop, PATH.Rattle] as const) {
    const f = { id: B.stone!, p0: [0, 10, 0] as [number, number, number], p1: [5, 2, 3] as [number, number, number], t0: 1, t1: 2, t2: 3, path, spin: 4, s0: 0.3, ax: [0, 1, 0, 0.2] as [number, number, number, number] };
    const a = flightPose(f, 2), b = flightPose(f, 2.999);
    ok(Math.hypot(a.p[0] - 5, a.p[1] - 2, a.p[2] - 3) < 1e-6 && Math.abs(a.s - 1) < 1e-6, `path ${path} arrives exactly at p1 with scale 1`);
    ok(!flightPose(f, 0.99).visible && !flightPose(f, 3).visible && b.visible, `path ${path} visible only in [t0, t2)`);
    ok(JSON.stringify(flightPose(f, 1.37)) === JSON.stringify(flightPose(f, 1.37)), `path ${path} deterministic`);
  }
  const s = flightPose({ id: 1, p0: [0, 0, 0], p1: [4, 0, 0], t0: 0, t1: 1, t2: 1, path: PATH.Pop }, 1); ok(!s.visible, 'handoff: flight hidden at t2 = t1 (chunk block appears)');
}
// ---- rubble pile respects capacity (heart), all debris placed, lands after release
{
  const cap = heartMound([0, 0], 12, 5), deb: Debris[] = [];
  for (let i = 0; i < 1500; i++) deb.push({ id: B.stone!, p: [Math.sin(i) * 10, 30 + (i % 20), Math.cos(i * 1.3) * 10], q: [0, 0, 0, 1], t: 5 + (i % 7) * 0.1 });
  const fl = rubbleFlights(deb, { capacity: cap, ground: () => 0 });
  const cnt = new Map<string, number>(); let bad = 0;
  for (const f of fl) { const k = `${Math.floor(f.p1[0])},${Math.floor(f.p1[2])}`; cnt.set(k, (cnt.get(k) ?? 0) + 1); if (f.t1 <= f.t0 || f.t2 !== Infinity) bad++; }
  for (const [k, n] of cnt) { const [x, z] = k.split(',').map(Number); if (n > cap(x! + 0.5, z! + 0.5)) bad++; }
  eq(fl.length, 1500, 'every debris block lands'); eq(bad, 0, 'pile within heart capacity, lands after release, stays');
}
// ---- time remap, matching, quantise
{ const w = timeRemap([{ t0: 10, t1: 12, rate: 0.25 }]); ok(Math.abs(w(11) - 10.25) < 1e-9 && Math.abs(w(14) - 12.5) < 1e-9, 'slow-motion remap'); }
{ const m = matchCells([{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }], [{ x: 5, y: 0, z: 0 }, { x: 6, y: 0, z: 0 }, { x: 7, y: 0, z: 0 }], (p) => p.x); eq(m.length, 3, 'matching covers every destination'); }
{ const q = quantize([0.1, 0.9], [0, 0.5, 1]); ok(q[0] === 0.5 && q[1] === 1, 'beat quantise to next beat'); }
// ---- lyrics timing + layout
{ const [a, b] = wordWindow({ text: 'x', start: 10, end: 10.6 }); ok(Math.abs(a - (10 - 0.045)) < 1e-9 && b - a <= 0.25 + 1e-9, 'word window: 2.7 frames early, <= 0.25 s'); }
{ const L = layoutLine(['ab', 'cd'], { rows: [[0], [1]], px: 2 }); ok(L.words[1]!.y0 < L.words[0]!.y0 && L.words[0]!.cells.length > 0, 'rows stack downward'); }
// ---- rig: MC height (2 blocks), feet on the placement point
{ const bx = partBoxes({ p: [0, 5, 0], yaw: 0.7 }, POSES.stand(0), 0); const minY = Math.min(...bx.map((b) => b.min[1])), maxY = Math.max(...bx.map((b) => b.max[1])); ok(Math.abs(minY - 5) < 0.02 && Math.abs(maxY - 7) < 0.05, `MC height 2 blocks (${minY.toFixed(2)}..${maxY.toFixed(2)})`); }

console.log(`\n${passes} passed, ${fails} failed`);
if (fails) process.exit(1);
