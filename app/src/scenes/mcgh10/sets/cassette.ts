// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// THE GIANT CASSETTE (PURE, cassette-local; the stage places it at O_CAS): the tape the couple put in the deck, scaled x400 and
// floating in a pink/orange sky. Smoky translucent shell (front + back + rim walls) with screws, the label on the back wall seen
// from inside (cream with orange bands, "Blonde" mirrored), the front window open (it is the deck window the camera dives through),
// two reels (white hubs with teeth + brown tape packs) as separate pieces so they spin, white guide rollers in the bottom corners,
// the bottom tape run across the head opening (the couple ride it out into the sky).
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { hash3, type V3 } from '../../../engine/voxel/core/math';
import { voxelText, type Font } from '../../icefairy/lib/vfont';
import '../../mcgoldenhour/sets/blocks';

export const CAS = { hx: 80, hy: 52, hz: 10, win: { hx: 48, hy: 24 }, head: { hx: 40, y0: -52, y1: -44 } };
export const REELS: { c: V3; r: number }[] = [{ c: [-30, 4, 0], r: 25 }, { c: [30, 4, 0], r: 16 }];
export const HUB_R = 11;
export const TAPE_Y = -40;
export const ROLLERS: V3[] = [[-60, TAPE_Y + 3, 0], [60, TAPE_Y + 3, 0]];
export interface CassetteOut { shell: Grid; reels: Grid[]; rollers: Grid }

export function buildCassette(F: { script: Font }): CassetteOut {
  const shell = new Grid('cassette_shell'), rollers = new Grid('cassette_rollers');
  const { hx, hy, hz, win, head } = CAS, smoke = B.brown_stained_glass ?? B.gray_stained_glass!, smoke2 = B.gray_stained_glass ?? smoke;
  // front + back walls (z = -hz, +hz) and the rim (top, bottom, sides), rounded corners
  for (let x = -hx; x <= hx; x++) for (let y = -hy; y <= hy; y++) {
    const cx = Math.max(0, Math.abs(x) - (hx - 8)), cy = Math.max(0, Math.abs(y) - (hy - 8)); if (Math.hypot(cx, cy) > 8) continue;
    const inWin = Math.abs(x) <= win.hx && Math.abs(y) <= win.hy, inHead = Math.abs(x) <= head.hx && y >= head.y0 && y <= head.y1;
    if (!inWin && !inHead) shell.set(x, y, -hz, (x + y) % 9 === 0 ? smoke2 : smoke);
    shell.set(x, y, hz, smoke);
    const edge = Math.hypot(cx, cy) > 7 || Math.abs(x) === hx || Math.abs(y) === hy;
    if (edge) for (let z = -hz + 1; z < hz; z++) if (!(inHead && y < head.y1)) shell.set(x, y, z, B.gray_concrete ?? B.stone!);
  }
  // window frame (a thin white rim) + screws in the corners and the centre
  for (let x = -win.hx - 1; x <= win.hx + 1; x++) for (const y of [-win.hy - 1, win.hy + 1]) shell.set(x, y, -hz, B.white_concrete ?? B.white_wool!);
  for (let y = -win.hy - 1; y <= win.hy + 1; y++) for (const x of [-win.hx - 1, win.hx + 1]) shell.set(x, y, -hz, B.white_concrete ?? B.white_wool!);
  for (const [x, y] of [[-hx + 6, hy - 6], [hx - 6, hy - 6], [-hx + 6, -hy + 6], [hx - 6, -hy + 6], [0, hy - 8], [0, -hy + 10]] as [number, number][]) for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (dx * dx + dy * dy <= 5) { shell.set(x + dx, y + dy, -hz, dx === 0 || dy === 0 ? B.iron_block! : B.light_gray_concrete ?? B.iron_block!); shell.set(x + dx, y + dy, hz, B.iron_block!); }
  // the label on the back wall, seen from inside (one block in front of the back wall): cream with orange bands + "Blonde" mirrored
  for (let x = -hx + 10; x <= hx - 10; x++) for (let y = 8; y <= hy - 10; y++) shell.set(x, y, hz - 1, y > hy - 18 || y < 16 ? B.orange_concrete ?? B.orange_wool! : B.white_terracotta ?? B.white_wool!);
  { const vt = voxelText(F.script, 'Blonde', 26, { letterSpacing: 0.04, bold: 0.6 }); for (const [x, y] of vt.cells) shell.set(Math.round(vt.width / 2) - x, 18 + y, hz - 2, B.black_concrete ?? B.black_wool!); }
  // reels (each its own grid, centred on its axle, so the stage can spin them): hub ring with teeth + spokes, brown tape pack
  const reels = REELS.map(({ r }, i) => {
    const g = new Grid(`reel${i}`);
    for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) { const d = Math.hypot(x, y); if (d > r) continue;
      for (let z = -3; z <= 3; z++) {
        if (d > HUB_R + 1) { if (Math.abs(z) <= 2) g.set(x, y, z, (Math.round(d) % 4 === 0) ? B.brown_concrete ?? B.brown_wool! : B.brown_terracotta ?? B.brown_wool!); }
        else if (d > HUB_R - 2.5) g.set(x, y, z, B.white_concrete ?? B.white_wool!);
        else if (d > HUB_R - 5 && Math.abs(z) <= 1) { const a = Math.atan2(y, x), tooth = ((a / (Math.PI * 2)) * 6 + 6) % 1 < 0.22; if (tooth) g.set(x, y, z, B.white_concrete ?? B.white_wool!); }
      }
      // the clear flanges either side of the pack
      if (d > r - 1.2 && d <= r + 0.5) { g.set(x, y, -4, B.white_concrete ?? B.white_wool!); g.set(x, y, 4, B.white_concrete ?? B.white_wool!); } else if (d > HUB_R && d <= r && hash3(x, y, i) < 0.08) { g.set(x, y, -4, B.glass!); }
    }
    return g;
  });
  // guide rollers (white cylinders, axis z) + the bottom tape run (2 thick, 6 wide) from roller to roller
  for (const [rx, ry] of ROLLERS) for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (x * x + y * y <= 10) for (let z = -4; z <= 4; z++) rollers.set(rx + x, ry + y, z, B.white_concrete ?? B.white_wool!);
  for (let x = ROLLERS[0]![0]; x <= ROLLERS[1]![0]; x++) for (let z = -3; z <= 3; z++) rollers.set(x, TAPE_Y, z, B.brown_concrete ?? B.brown_wool!);
  // the two tangent runs from the packs down to the rollers
  for (const [i, sx] of [[0, -1], [1, 1]] as [number, number][]) { const R = REELS[i]!, ro = ROLLERS[i]!, a: V3 = [R.c[0] + sx * R.r * 0.92, R.c[1] - R.r * 0.4, 0], b: V3 = [ro[0] + sx * 3, ro[1], 0]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= L; t += 0.5) { const x = Math.round(a[0] + (b[0] - a[0]) * t / L), y = Math.round(a[1] + (b[1] - a[1]) * t / L); for (let z = -3; z <= 3; z++) rollers.set(x, y, z, B.brown_concrete ?? B.brown_wool!); } }
  return { shell, reels, rollers };
}
