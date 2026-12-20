// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// fallen_intro edit timeline (pure: no DOM / three.js, so bun scripts can import it for the game-audio mix and QA).
// Song "tongue tied" (otuka). Edit 0 = song 9.2463. 808 grid refit over the whole song: 0.165122 s per 16th (90.84 BPM).
import ACC from './accents.json';

export const A = ACC as unknown as { tier1: number[]; tier2: number[]; beat: number; bar: number };
export const T1 = A.tier1, T2 = A.tier2;
export const U16 = 0.165122, BAR = 16 * U16, BEAT = 4 * U16, DROP_GRID = 11.9052;
export const F = 1 / 60;
const snap = (g: number, tol = 0.05) => { let b = g, d = tol; for (const t of T1) if (Math.abs(t - g) < d) { d = Math.abs(t - g); b = t; } return b; };
/** Bar n after the drop (fractional allowed), snapped to the real transient within 50 ms. */
export const G = (n: number) => snap(DROP_GRID + n * BAR + 0.019);

export const K = {
  bass: 1.3228, hat: 2.1373, clap1: 2.6597, hands: 3.79, tongue: 4.55, clap2: 5.2952, bar2: 6.6142, clap3: 7.9365, bar3: 9.2542, clap4: 10.5835,
  hang0: 11.71, hang1: 11.87, drop: 11.9245, h1: 12.7546, h2: 13.248, h3: 13.5789, h4: 14.0723, h5: 17.2115, kill: 18.0416, h7: 18.535, h8: 18.8659, h8b: 19.1157,
  h9: 19.3593, h10: 19.8585, end: G(32),
};

// ------------------------------------------------------------------ sources: id -> [file in fallen stuff/vid1, extraction start (abs s)]
export const SRC = {
  tuff2: ['tuff (2)', 0.8], tuff6: ['tuff (6)', 0.3], heh11: ['heh (11)', 10.6], tuff12: ['tuff (12)', 1.9], tuff9: ['tuff (9)', 3.4], heh4: ['heh (4)', 9.0],
  tuff20: ['tuff (20)', 4.4], heh7: ['heh (7)', 9.0], tuff11: ['tuff (11)', 9.9], heh2: ['heh (2)', 9.6], tuff8: ['tuff (8)', 5.6], tuff2b: ['tuff (2)', 12.2],
  tuff3: ['tuff (3)', 11.5], heh9: ['heh (9)', 4.9], tuff13: ['tuff (13)', 3.8], tuff16: ['tuff (16)', 11.1], tuff7: ['tuff (7)', 9.8], heh5: ['heh (5)', 9.6],
  tuff14: ['tuff (14)', 12.2], tuff21: ['tuff (21)', 12.4], tuff10: ['tuff (10)', 9.1], tuff18: ['tuff (18)', 2.3], tuff19a: ['tuff (19)', 2.8],
  tuff19b: ['tuff (19)', 11.5], heh10: ['heh (10)', 8.5], tuff12b: ['tuff (12)', 12.0], tuff20b: ['tuff (20)', 9.0], heh11a: ['heh (11)', 0.1],
  tuff11o: ['tuff (11)', 7.2], heh4k: ['heh (4)', 7.5], tuff9a: ['tuff (9)', 1.7], tuff19f: ['tuff (19)', 7.9], heh7c: ['heh (7)', 8.0],
  tuff2k: ['tuff (2)', 10.4], tuff9k: ['tuff (9)', 11.2], tuff16k: ['tuff (16)', 9.2], tuff21k: ['tuff (21)', 10.3], tuff12k: ['tuff (12)', 9.5],
  tuff14k: ['tuff (14)', 10.3], tuff19k: ['tuff (19)', 10.6], tuff20k: ['tuff (20)', 9.1], tuff6k: ['tuff (6)', 8.8], heh6k: ['heh (6)', 8.8], tuff10k: ['tuff (10)', 9.9], tuff4k: ['tuff (4)', 9.0], heh8k: ['heh (8)', 8.0],
} as const;
export type Id = keyof typeof SRC;
export const L = (id: Id, abs: number) => abs - SRC[id][1];
/** Pre-roll before the old edit start (the opener needs a bar more): render/audio time t maps to edit time e = t - PRE. */
export const PRE = 2.6457;
/** Extracted window ends (abs s) so shots never run past their frames. */
export const WEND: Partial<Record<Id, number>> = { tuff6k: 13.2, tuff2k: 13.7, heh6k: 13.2, tuff12k: 13.7, tuff4k: 13.2, tuff10k: 13.95, tuff16k: 13.1, heh4k: 11.5,
  tuff9a: 5.8, tuff14k: 14.4, tuff9k: 14.95, tuff21k: 14.0, tuff19f: 12.0, tuff20k: 13.2, heh10: 13.65, heh11: 13.55, tuff11o: 13.4, heh8k: 13.05, heh7c: 10.5 };
/** Source time each chained shot ends on (for the holds that follow it). */
export const ENDS: Partial<Record<Id, number>> = {};
const LEAD = 1.7;
interface Seg { id: Id; f?: number; a0?: number; a1?: number; kills: number[]; tail?: number; fixedStart?: number; maxEnd?: number; p?: Partial<Shot> }
/** Real-speed shots laid end to end from t0 to t1. Each starts LEAD s before its first headshot (f) and ends `tail` after its last kill;
 *  inner cuts snap to the nearest heavy hit; the last shot fills to t1 by running longer after the kill (then, if out of frames, earlier). */
function chain(t0: number, t1: number, segs: Seg[]): Shot[] {
  const out: Shot[] = []; let t = t0;
  segs.forEach((g, i) => {
    const w0 = SRC[g.id][1] + 0.02, w1 = Math.min(g.maxEnd ?? 1e9, (WEND[g.id] ?? 1e9) - 0.03);
    let a0 = g.fixedStart ?? g.a0 ?? Math.max(w0, (g.f ?? g.kills[0]!) - LEAD);
    const kEnd = g.kills[g.kills.length - 1]! + (g.tail ?? 0.6);
    let e1: number;
    if (i < segs.length - 1) e1 = snap(t + (Math.min(w1, g.a1 ?? kEnd) - a0), 0.15);
    else { e1 = t1; if (a0 + (e1 - t) < kEnd) a0 = Math.max(w0, kEnd - (e1 - t)); if (a0 + (e1 - t) > w1) a0 = Math.max(w0, w1 - (e1 - t)); }
    const st = t, s0 = a0; ENDS[g.id] = s0 + (e1 - st);
    out.push({ t0: st, t1: e1, id: g.id, src: (e) => L(g.id, s0 + (e - st)), kills: g.kills.map((k) => st + (k - s0)), mode: 'full', zoom: 1.05, slam: 0.3, gain: -5, ...(g.p ?? {}) });
    t = e1;
  });
  return out;
}
/** v9: the first shot of a chained run gains one beat (its real kill), the middle shots move by exactly one beat (cuts stay on hits),
 *  the last shot keeps its start and gives the beat back from its tail. */
function beatShift(v: Shot[], kill0: number): Shot[] {
  const D = BEAT, f = v[0]!, l = v[v.length - 1]!, a = SRC[f.id][1];
  const out: Shot[] = [{ ...f, t1: f.t1 + D, kills: [f.t0 + (kill0 - (f.src(f.t0) + a))] }];
  for (const s of v.slice(1)) out.push({ ...s, t0: s.t0 + D, t1: s === l ? s.t1 : s.t1 + D, src: (e) => s.src(e - D), kills: (s.kills ?? []).map((k) => k + D) });
  ENDS[f.id] = ENDS[f.id]! + D; ENDS[l.id] = ENDS[l.id]! - D;
  return out;
}
/** Piecewise-linear source map through [edit, source-local] keys (held flat outside). */
const pw = (keys: [number, number][]) => (e: number) => {
  if (e <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) { const [e1, s1] = keys[i]!, [e0, s0] = keys[i - 1]!; if (e <= e1) return s0 + (s1 - s0) * (e - e0) / (e1 - e0); }
  return keys[keys.length - 1]![1];
};
const run = (id: Id, t0: number, t1: number, a0: number, a1: number) => pw([[t0, L(id, a0)], [t1, L(id, a1)]]);
const hold = (id: Id, abs: number) => () => L(id, abs);
/** Edit time at which a linear run [t0,t1] over source [a0,a1] shows source abs. */
export const kE = (t0: number, t1: number, a0: number, a1: number, abs: number) => t0 + (abs - a0) / (a1 - a0) * (t1 - t0);
/** Linear run with a 5-frame hit-stop on each kill; the rest of the run speeds up so it still ends on a1 at t1. */
const runK = (id: Id, t0: number, t1: number, a0: number, a1: number, ...kills: number[]) => {
  const HS = 0, keys: [number, number][] = [[t0, L(id, a0)]];
  const rate = (a1 - a0) / ((t1 - t0) - HS * kills.length);
  let e = t0, a = a0;
  for (const k of kills) { e += (k - a) / rate; keys.push([e, L(id, k)]); e += HS; keys.push([e, L(id, k)]); a = k; }
  keys.push([t1, L(id, a1)]);
  return pw(keys);
};
/** Edit times of the kills inside a runK shot. */
export const kT = (t0: number, t1: number, a0: number, a1: number, ...kills: number[]) => {
  const HS = 0, rate = (a1 - a0) / ((t1 - t0) - HS * kills.length); let e = t0, a = a0; const out: number[] = [];
  for (const k of kills) { e += (k - a) / rate; out.push(e); e += HS; a = k; }
  return out;
};

// ------------------------------------------------------------------ the intro's log-synced receipt (heh(7), offset 3243.382)
export const SHOT1 = 0.828, KILLSRC = 1.062, E1 = K.kill - (KILLSRC - SHOT1), SLOW = 1;
export const logT = (src: number) => E1 + (src - SHOT1) / SLOW;
export const TUFF6_END = 1.47;
/** 0:14 block (drop -> receipt kill beat): the 312 receipt at 1x shows v8's exact footage (8.17-10.062), tuff(20) keeps v8's 3.06 s,
 *  heh(8) gets the rest; its lead-in (out of cover, sighting up at 10.93) plays on the arena screen during the dive. */
export const R7 = K.kill - (10.062 - 8.17);
export const H8 = (() => { const e = R7 - ((K.h5 - 1.4) - K.h1), end = 12.24; return { e, end, a0: end - (e - K.drop), kill: 11.84 }; })();
export const DISCORD_BG: { id: 'tuff11'; abs: number } = { id: 'tuff11', abs: 12.85 };

// ------------------------------------------------------------------ the climax: heh(9) clutch, log-aligned (clip t = log t - 33.525)
// his hit 9.327 | dontrage headshots him 9.511 (58.7 HP) and 9.627 (17.4 HP) | his headshots 10.909, 11.027 (DOWNED), 11.144 (KILLED)
export const CL = { t0: G(25), kill: G(26.5), get s1() { return this.kill - 0.235 / 0.4; } };
export const FK = { hit2: G(25) + 0.677, get f1() { return this.hit2 + 0.45; }, get h1() { return this.f1 + 0.55; }, get r1() { return this.h1 + 0.35; } };
const CK: [number, number][] = [[CL.t0, 8.95], [FK.hit2, 9.627], [FK.f1, 9.70], [FK.h1, 9.70], [FK.r1, 9.48], [CL.s1, 10.909], [CL.kill, 11.144], [CL.kill + 0.36, 11.25], [G(27), 11.6]];
const clutchSrc = pw(CK.map(([e, a]) => [e, L('heh9', a)] as [number, number]));
export const clutchE = (abs: number) => { // edit time at which the clutch shot shows source abs (before the fake-out, or after the rewind)
  const seg: [number, number][] = abs <= 9.627 ? [CK[0]!, CK[1]!] : CK.slice(4);
  for (let i = 1; i < seg.length; i++) { const [e0, a0] = seg[i - 1]!, [e1, a1] = seg[i]!; if (abs <= a1) return e0 + (e1 - e0) * (abs - a0) / (a1 - a0); }
  return seg[seg.length - 1]![0];
};

// ------------------------------------------------------------------ the triple: kill 1 -> letter dive -> kill 2 -> letter dive -> kill 3
export const TR = (() => { const k1 = snap(G(16) + 1.7, 0.1), r1 = k1 + 0.9, k2 = r1 + 1.515, r2 = k2 + 0.9, end = r2 + 0.08; return { k1, r1, k2, r2, end }; })();
/** killfeed lines that land on each kill of the heh(10) triple (live, no freeze) */
export const KILLNAMES = [{ name: 'tyguhiyu', studs: '82' }, { name: 'citrus_famous', studs: '46' }, { name: 'Fossas', studs: '31' }];
/** Verse: the No Recoil pause comes after the tuff(12) triple. */
export const V = (() => { const acc0 = snap(G(8) + (12.086 + 0.6) - (11.804 - 1.7), 0.12); return { acc0, acc1: snap(acc0 + 1.98, 0.12) }; })();
export const LETTERS = [{ name: 'citrus_famous', studs: '46' }, { name: 'Fossas', studs: '31' }];
/** The cube: six fights around the camera; the camera ends framing the heh(2) face exactly (cut into the 137-stud kill). */
export const CUBE = (() => { const t0 = snap(G(18.5) + 5.65, 0.12), t1 = snap(t0 + 2.64, 0.12); return { t0, t1, target: 13.97 - (G(23) - t1), targetId: 'tuff21k' as Id,
  faces: [['tuff13', 3.85], ['tuff8', 5.7], ['heh11a', 0.15], ['tuff7', 9.9], ['heh5', 9.65], ['tuff21k', 0]] as [Id, number][] }; })();

// ------------------------------------------------------------------ shot list
export type Tr = 'zoom' | 'whipL' | 'whipR' | 'whipU' | 'none' | 'portal' | 'blood' | 'logs' | 'slice' | 'gun' | 'bricks';
export type Mode = 'full' | 'discord' | 'expand' | '3d' | 'console' | 'console2' | 'bullet' | 'cube' | 'letters';
export interface Lens { t0: number; t1: number; tag: string }
export interface Shot {
  t0: number; t1: number; id: Id; src: (e: number) => number; mode: Mode;
  zoom?: number; slam?: number; tin?: Tr; tout?: Tr; flash?: number;
  /** sight window for portal dives: centre (uv, y up), height and width (uv) */
  win?: [number, number, number, number];
  lens?: Lens; cam?: 'intro' | 'hop' | 'outro';
  /** edit times where an enemy goes down: impact frame on the hit-stop */
  kills?: number[];
  /** framing centre (uv, y up) for crops */
  c?: [number, number];
  replay?: boolean; letter?: number; fake?: boolean;
  fx?: { desat?: number; dim?: number; blur?: number; red?: number; redPulse?: boolean };
  /** game-audio gain in dB for this shot (default -9; kills come up) */
  gain?: number;
}
export const KF_SRC: [number, number, number, number] = [20, 770, 640, 880];
const lens = (t0: number, t1: number, tag = 'Kill  ·  Headshot'): Lens => ({ t0, t1, tag });

export const S: Shot[] = [
  // ---------------- intro (0 - 18.5)
  // opener (pre-roll): the tuff(11) triple - Kevin, then 007 on the bass-in, then cornbread as the Discord card lands
  { t0: -PRE, t1: K.clap1, id: 'tuff11o', src: run('tuff11o', -PRE, K.clap1, 8.09, 8.09 + PRE + K.clap1), kills: [9.889, 11.308, 12.562].map((k) => -PRE + k - 8.09), mode: 'full', zoom: 1.03, slam: 0.0, gain: -14 },
  { t0: K.clap1, t1: K.clap2, id: 'tuff11', src: () => L('tuff11', 12.85), mode: 'discord', gain: -99 },
  { t0: K.clap2, t1: K.bar2, id: 'heh11', src: (e) => 0.03 + (e - K.clap2), mode: 'expand', zoom: 1.0 },
  { t0: K.bar2, t1: K.drop, id: 'heh11', src: () => 1.35, mode: '3d', cam: 'intro', gain: -99 },
  { t0: K.drop, t1: H8.e, id: 'heh8k', src: run('heh8k', K.drop, H8.e, H8.a0, H8.end), kills: [K.drop + (H8.kill - H8.a0)], mode: 'full', zoom: 1.06, slam: 0.42, tin: 'zoom', flash: 0.6, gain: -5 },
  ...chain(H8.e, R7, [{ id: 'tuff20k', a0: 10.14, a1: 13.2, kills: [11.714, 13.0], p: { tin: 'whipR' } }]),
  { t0: R7, t1: K.h5, id: 'heh7c', src: run('heh7c', R7, K.h5, 8.17, 8.17 + (K.h5 - R7)), mode: 'full', zoom: 1.08, gain: -5 },
  { t0: K.h5, t1: K.kill, id: 'heh7c', src: run('heh7c', K.h5, K.kill, 8.17 + (K.h5 - R7), 10.062), mode: 'full', zoom: 1.12, slam: 0.2, tin: 'zoom', gain: -4 },
  { t0: K.kill, t1: K.h7, id: 'heh7', src: () => KILLSRC, mode: 'full', zoom: 1.2, slam: 0.3, flash: 0.35 },
  { t0: K.h7, t1: G(3.5), id: 'heh7', src: (e) => 3.2 + (e - K.h7) * 0.15, mode: 'console', slam: 0.25, gain: -99 },

  // ---------------- PROOF (G3.5 - G8): bullet ride into the heh(11) triple, then kill after kill at real speed
  { t0: G(3.5), t1: G(4), id: 'heh11', src: hold('heh11', 12.533), mode: 'bullet', gain: -99 },
  ...chain(G(4), G(7.5), [
    { id: 'heh11', f: 12.0, kills: [12.301], p: { slam: 0.4, flash: 0.25 } },
    { id: 'tuff6k', f: 11.088, kills: [11.172, 11.909], p: { tin: 'whipR' } },
    { id: 'tuff2k', f: 12.719, kills: [12.846], p: { tin: 'whipL' } },
    { id: 'heh6k', f: 11.07, kills: [11.604], p: { tout: 'slice' } },
  ]),
  { t0: G(7.5), t1: G(8), id: 'heh6k', src: (e) => L('heh6k', ENDS.heh6k!), mode: 'full', zoom: 1.05, fx: { desat: 0.85, dim: 0.6 }, gain: -99 },

  // ---------------- VERSE (G8 - G15): tuff(12) triple THEN the No Recoil accusation, then more kills
  ...chain(G(8), V.acc0, [{ id: 'tuff12k', f: 11.804, kills: [12.086], p: { slam: 0.36, flash: 0.2 } }]),
  { t0: V.acc0, t1: V.acc1, id: 'tuff12k', src: (e) => L('tuff12k', ENDS.tuff12k!), mode: 'full', zoom: 1.05, fx: { dim: 0.4, blur: 3.0 }, gain: -99 },
  ...beatShift(chain(V.acc1, G(15), [
    { id: 'tuff4k', f: 11.233, kills: [11.581], p: { tin: 'whipL', tout: 'logs' } },
    { id: 'tuff10k', f: 12.176, kills: [12.373] },
    { id: 'tuff16k', f: 11.401, kills: [11.566], p: { tin: 'whipR' } },
    { id: 'heh4k', f: 9.691, kills: [9.927], p: { tout: 'portal', win: [0.5, 0.505, 0.115, 0.29] } },
    { id: 'tuff9a', f: 3.9, kills: [4.191] },
  ]), 12.3),
  { t0: G(15), t1: G(16), id: 'tuff9a', src: (e) => L('tuff9a', ENDS.tuff9a!), mode: '3d', cam: 'hop', gain: -99 },

  // ---------------- CHORUS 2 (G16 - G23): the heh(10) triple live (killfeed lines land on each kill), nice triple, kills, the cube
  // heh(10): two kills, each followed by the v4-style letter dive frozen on its kill frame, then the nice-triple chat
  { t0: G(16), t1: TR.k1, id: 'heh10', src: run('heh10', G(16), TR.k1, 11.297 - (TR.k1 - G(16)), 11.297), kills: [TR.k1 - 1e-3], mode: 'full', zoom: 1.04, slam: 0.4, flash: 0.25, gain: -5 },
  { t0: TR.k1, t1: TR.r1, id: 'heh10', src: hold('heh10', 11.297), mode: 'letters', letter: 0, gain: -99 },
  { t0: TR.r1, t1: TR.k2, id: 'heh10', src: run('heh10', TR.r1, TR.k2, 11.297, 12.812), kills: [TR.k2 - 1e-3], mode: 'full', zoom: 1.04, slam: 0.3, gain: -5 },
  { t0: TR.k2, t1: TR.r2, id: 'heh10', src: hold('heh10', 12.812), mode: 'letters', letter: 1, gain: -99 },
  { t0: TR.r2, t1: TR.end, id: 'heh10', src: run('heh10', TR.r2, TR.end, 12.812, 12.812 + (TR.end - TR.r2)), mode: 'full', zoom: 1.04, slam: 0.25, gain: -5 },
  { t0: TR.end, t1: G(18.5), id: 'heh10', src: hold('heh10', 12.812 + (TR.end - TR.r2)), mode: 'full', zoom: 1.04, fx: { dim: 0.6, desat: 0.35 }, gain: -99 },
  ...chain(G(18.5), CUBE.t0, [
    { id: 'tuff14k', f: 12.4, kills: [12.809], p: { slam: 0.38, flash: 0.25, tin: 'zoom' } },
    { id: 'tuff9k', f: 13.418, kills: [14.057], p: { tin: 'whipL' } },
  ]),
  { t0: CUBE.t0, t1: CUBE.t1, id: 'tuff21k', src: () => L('tuff21k', CUBE.target), mode: 'cube', gain: -99 },
  ...chain(CUBE.t1, G(23), [{ id: 'tuff21k', f: 12.6, kills: [13.12], fixedStart: CUBE.target, p: { zoom: 1.0 } }]),
  { t0: G(23), t1: G(24), id: 'tuff21k', src: (e) => L('tuff21k', ENDS.tuff21k!), mode: 'full', zoom: 1.06, fx: { dim: 0.32, desat: 0.65 }, gain: -99 },

  // ---------------- FINAL (G24 - G27.75): tuff(19) first kill only, the clutch with the death fake-out, the health stamp
  ...chain(G(24), G(25), [{ id: 'tuff19f', fixedStart: 11.9 - (G(25) - G(24)), kills: [11.40], tail: 0.5, p: { slam: 0.42, flash: 0.3, fx: { desat: 0.25, red: 0.5, redPulse: true } } }]),
  { t0: G(25), t1: G(27), id: 'heh9', src: clutchSrc, kills: [CL.kill], mode: 'full', zoom: 1.08, slam: 0.3, tin: 'zoom', fx: { red: 0.45, redPulse: true }, fake: true, gain: -3 },
  { t0: G(27), t1: G(27.75), id: 'heh9', src: hold('heh9', 11.6), mode: 'full', zoom: 1.08, fx: { dim: 0.5, desat: 0.5 }, gain: -99 },

  // ---------------- OUTRO: out of the last clip's screen, the server goes dark, CCLIPZ lights up
  { t0: G(27.75), t1: K.end, id: 'heh9', src: hold('heh9', 11.6), mode: '3d', cam: 'outro', gain: -99 },
];
export const shotAt = (e: number) => S.find((s) => e >= s.t0 && e < s.t1) ?? S[S.length - 1]!;
export const nextOf = (s: Shot) => S[S.indexOf(s) + 1];

// ------------------------------------------------------------------ 2D events
export interface ChatEv { t0: number; t1: number; tag: string; name: string; msg: string; x: number; y: number; s: number; tagCol?: string }
export const CHATS: ChatEv[] = [
  { t0: 1.5, t1: K.tongue + 0.05, tag: 'VIP', name: 'alvinhasaura67', msg: 'nice cheat', x: 64, y: 112, s: 2.4 },
  // dropout: reactions to the headshots (new accusation set: 3b, 9b)
  { t0: G(7.5) + 0.02, t1: G(8) - 0.02, tag: 'VIP', name: 'ghfghf', msg: 'bru u give me 2 heads in pixel', x: 110, y: 420, s: 2.4 },
  { t0: G(7.5) + 0.5, t1: G(8) - 0.02, tag: '', name: 'iscot4', msg: 'only head bro nice', x: 110, y: 560, s: 2.4 },
  // after the triple (screenshot 04)
  { t0: TR.end + 0.05, t1: G(18.5) - 0.02, tag: 'VIP', name: 'LebronRaymoneJames', msg: ';c', x: 90, y: 250, s: 2.4 },
  { t0: TR.end + 0.36, t1: G(18.5) - 0.02, tag: 'VIP', name: 'LebronRaymoneJames', msg: 'nice triple', x: 90, y: 370, s: 2.4 },
];
/** The accusation wall (G23 - G24): every line, one per 8th note, then blown away on the bar. */
export const WALL: { name: string; tag: string; msg: string; x: number; y: number; s: number; r: number }[] = [
  { tag: 'VIP', name: 'alvinhasaura67', msg: 'nice cheat', x: 90, y: 70, s: 2.2, r: -0.03 },
  { tag: 'DISCORD', name: 'Waz1_XD', msg: 'you should know how EXACTLY silent aim works', x: 1100, y: 60, s: 1.5, r: 0.02 },
  { tag: 'VIP', name: 'ghfghf', msg: 'bru u give me 2 heads in pixel', x: 120, y: 230, s: 2.1, r: 0.025 },
  { tag: 'DISCORD', name: 'X_SayanTheGreat', msg: "you're a hacker using tools like No Recoil", x: 90, y: 470, s: 1.6, r: -0.02 },
  { tag: '', name: 'iscot4', msg: 'only head bro nice', x: 1290, y: 520, s: 2.3, r: -0.015 },
  { tag: 'VIP', name: 'LebronRaymoneJames', msg: 'nice triple', x: 180, y: 700, s: 2.0, r: 0.03 },
];
export const WALL_T0 = G(23);
export const DISCORD2 = { t0: V.acc0, t1: V.acc1 - 0.02, hl: V.acc0 + 0.55 };

// climax log rows (real values, heh(9) console)
export const CLUTCH_ROWS: { abs: number; ts: string; who: 'you' | 'them'; dist?: string; hp: string; hl?: boolean }[] = [
  { abs: 9.327, ts: '42.852', who: 'you', dist: '74.192', hp: '58.7' },
  { abs: 9.511, ts: '43.036', who: 'them', hp: '58.7' },
  { abs: 9.627, ts: '43.152', who: 'them', hp: '17.4', hl: true },
  { abs: 10.909, ts: '44.434', who: 'you', dist: '74.999', hp: '23.4' },
  { abs: 11.027, ts: '44.552', who: 'you', dist: '74.286', hp: '1.4 DOWNED' },
  { abs: 11.144, ts: '44.669', who: 'you', dist: '74.205', hp: '0 KILLED', hl: true },
];
/** Console #2 (heh(9) at abs 13.05+): boxes in source pixels, measured on the frame at abs 13.3. */
export const BOXES2: { t: number; r: [number, number, number, number]; col?: string }[] = [
  { t: G(27) + 0.02, r: [0, 940, 112, 958] }, { t: G(27) + 0.02, r: [664, 921, 792, 941], col: '#ffd23f' },
  { t: G(27.5), r: [0, 1025, 186, 1043] }, { t: G(27.5), r: [408, 1007, 518, 1027], col: '#ffd23f' },
];
export const STAMP2 = { t0: G(27) + 0.05, t1: G(27.75) - 0.02 };
export const OUTRO = { t0: G(27.75), letters0: G(29), cheating: 1e9, credit: G(30), fade0: G(31.25), musicFade: [G(30), G(32)] as [number, number] };

/** Fallen item-feed popups (kill confirmations without the killfeed zoom). */
const killAt = (id: Id) => S.find((x) => x.id === id && x.kills?.length)!.kills![0]!;
export const FEEDS: { t0: number; t1: number; rows: [string, string][]; s: number; x: number; y: number }[] = [
  { t0: killAt('tuff2k'), t1: killAt('tuff2k') + 1.2, rows: [['+1', 'Kill  ·  87 Studs  ·  Head']], s: 1.25, x: 1180, y: 300 },
  { t0: TR.end + 0.1, t1: G(18.5) - 0.02, rows: [['+1', 'Kill  ·  citrus_famous'], ['+1', 'Kill  ·  Fossas']], s: 1.3, x: 1120, y: 560 },
  { t0: killAt('heh4k'), t1: killAt('heh4k') + 1.2, rows: [['+1', 'Kill  ·  167 Studs  ·  Head']], s: 1.25, x: 1180, y: 300 },
];
export const REPLAY = { t0: -10, t1: -9 };
