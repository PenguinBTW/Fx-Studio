// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// SEEK sound design + mix, generated in code (no samples, deterministic): the nail scratching the count into the
// wallpaper, the Seeker's joints, feet, sniffing and throat-rasp, your breath and heart in the wardrobe, slats, coats,
// hangers, doors, the Lull lullaby on a music box winding down in another room, and the impact. Reads film.ts (one clock).
// Everything outside the wardrobe is heard through its doors (muffled) until you crawl out under the bed. The mix is
// circular: whatever rings past FILM_END is folded onto the start, so the end plays straight into the opening.
//   bun scripts/seek/sound.ts   →  app/public/audio/seek_mix.wav (gitignored)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodeWav, SVF, Noise } from '../sfx/synth';
import { CUE, FILM_END, film, rate, story } from '../../src/scenes/seek/film';
import { Bus, LULLABY, MUSICBOX, N, SR, db, expEnv, fnoise, freeverb, gen, limit, lufs, mtof, rngOf, struck, knock, thud } from './sound_lib';

const TAU = Math.PI * 2, L = FILM_END, NL = N(L), LEN = N(L + 3);
const room = new Bus(LEN), roomW = new Bus(LEN), body = new Bus(LEN), bodyW = new Bus(LEN), post = new Bus(LEN);
let seed = 17; const R = () => rngOf(seed++);
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const ramp = (a: number, b: number, x: number) => c01((x - a) / (b - a));
const norm = (s: Float32Array) => { let p = 0; for (const v of s) p = Math.max(p, Math.abs(v)); if (p > 0) for (let i = 0; i < s.length; i++) s[i]! /= p; return s; };
/** A sound in the room (peak-normalised, gain in dB of peak). */
const out = (s: Float32Array, t: number, g: number, pan = 0, send = 0.3) => { norm(s); room.put(s, film(t), db(g), pan); roomW.put(s, film(t), db(g) * send, pan); };
/** A sound on your own body / in the wardrobe with you. */
const me = (s: Float32Array, t: number, g: number, pan = 0, send = 0.15) => { norm(s); body.put(s, film(t), db(g), pan); bodyW.put(s, film(t), db(g) * send, pan); };

// ---------------------------------------------------------------- voices
/** Nail on wallpaper over plaster: stick-slip squeal on the paper fibres, plaster grit, the paper tearing. */
function scratch(t: number, dur: number, g: number, bright = 1, pan = 0.22) {
  // granular stick-slip: hundreds of 2-8 ms grains of fixed-band noise (no pitch, no sweep), paper tear and plaster crumble under it
  dur *= rate(t);
  const r = R(), nz = new Noise(r, 'white'), a = new SVF(), b = new SVF(), c = new SVF(), d = new SVF(), e2 = new SVF(); let ph = 0, wd = r();
  const n = Math.floor(dur * 320), gt = Array.from({ length: n }, () => r() * dur).sort((x, y) => x - y), gl = gt.map(() => 0.002 + 0.006 * r()), ga = gt.map(() => 0.3 + 0.7 * r() ** 2);
  let gi = 0;
  out(gen(dur + 0.1, (x) => {
    while (gi < n && gt[gi]! + gl[gi]! < x) gi++;
    let e = 0; for (let k = gi; k < n && gt[k]! <= x; k++) { const y = (x - gt[k]!) / gl[k]!; if (y < 1) e += ga[k]! * Math.sin(Math.PI * y); }
    const w = nz.next(), env = x < dur ? Math.min(1, x / 0.01) * (1 - 0.2 * x / dur) : Math.exp(-(x - dur) / 0.012);
    const hi = a.process(w, 2600, 1.4, 'bp') + 0.7 * bright * b.process(w, 4200, 1.8, 'bp'), paper = d.process(w, 1150, 0.9, 'bp'), crumble = c.process(r() < 0.004 ? 6 * (r() - 0.5) : 0, 700, 3, 'bp');
    // the nail itself: a narrow stick-slip squeal whose pitch wanders with the stroke
    wd = Math.max(0, Math.min(1, wd + (r() - 0.5) * 0.01)); ph += (480 + 420 * wd) / SR; let imp = 0; if (ph >= 1) { ph -= 1; if (r() > 0.15) imp = (0.5 + 0.5 * r()) * (r() < 0.5 ? 1 : -1); }
    const sq = e2.process(imp, 1800 + 1400 * wd, 5, 'bp');
    return (0.5 * hi * Math.min(1.5, e) + 0.4 * paper * Math.min(1, e) + 0.5 * crumble + 0.9 * sq * Math.min(1, 0.3 + e)) * env;
  }), t, g, pan, 0.22);
  out(thud(r, 260, 150, 0.012, 0.6), t - 0.006, g - 9, pan, 0.2);   // the fingertip landing on the wall
}
/** Friction creak (stick-slip train through the material's body resonances); low rates groan, high rates squeak. */
function creak(t: number, dur: number, f0: number, f1: number, g: number, pan = 0, send = 0.4, onMe = false) {
  // wood: irregular stick-slip (each slip a soft, band-limited grab, never a click) ringing a handful of inharmonic modes
  const r = R(), bd = 140 + 2.1 * (f0 + f1) / 2, modes = [[1, 8, 1], [1.73, 9, 0.7], [2.41, 10, 0.5], [3.18, 9, 0.32], [4.47, 11, 0.2]].map(([k, q, a]) => ({ f: new SVF(), k: k! * (1 + 0.12 * (r() - 0.5)), q: q!, a: a! }));
  const ex = new SVF(), ex2 = new SVF(), lp = new SVF(); let ph = 0, slow = 0, gap = 1;
  const s = gen(dur, (x) => {
    slow += ((r() - 0.5) * 2 - slow) * 0.0008;
    ph += (20 + 0.35 * (f0 + (f1 - f0) * x / dur)) * (1 + 0.6 * slow) / SR; let imp = 0;
    if (ph >= gap) { ph -= gap; gap = 0.55 + 0.9 * r(); if (r() > 0.2) imp = (0.35 + 0.65 * r()) * (r() < 0.5 ? 1 : -1); }
    const e = ex2.process(ex.process(imp, 2600, 0.7, 'lp'), 2600, 0.7, 'lp'); let y = 0;
    for (const m of modes) y += m.f.process(e, bd * m.k * (1 + 0.05 * slow), m.q, 'bp') * m.a;
    return lp.process(y, 4200, 0.6, 'lp') * Math.sin(Math.PI * Math.min(1, x / dur)) ** 0.7;
  });
  (onMe ? me : out)(s, t, g, pan, send);
}
/** A joint popping: a dry knuckle-crack and a small knock in the bone. */
const pop = (t: number, g: number, pan = 0) => { const r = R(), tt = t + 0.06 * (r() - 0.5); for (let k = 0, n = 1 + Math.floor(2 * r()), o = 0; k < n; k++, o += 0.01 + 0.02 * r()) out(fnoise(r, 0.03, () => 1300 + 1400 * r(), 1.4, 'bp', expEnv(0.0006, 0.006 + 0.006 * r()), 'pink'), tt + o, g - 6 - 4 * r(), pan, 0.3); out(thud(r, 140, 85, 0.05, 0.15), tt, g - 5, pan, 0.3); };   // a cluster of dry cracks and a wet knock in the joint
/** Throat rasp (vocal fry: irregular glottal clicks through a long throat); `open` widens it toward a roar. */
function rasp(t: number, dur: number, f0: number, f1: number, g: number, pan = 0, open = 0.3, send = 0.4) {
  const r = R(), a = new SVF(), b = new SVF(), c = new SVF(), lp = new SVF(), nz = new Noise(r, 'pink'); let ph = 0;
  out(gen(dur, (x) => {
    const u = x / dur, f = (f0 + (f1 - f0) * u) * (1 + 0.5 * (r() - 0.5)); ph += f / SR; let p = 0;
    if (ph >= 1) { ph -= 1; p = 0.5 + r(); }
    const src = p + nz.next() * 0.25 * (0.4 + open), env = Math.min(1, x / 0.06) * Math.min(1, (dur - x) / 0.12);
    return lp.process(a.process(src, 380 + 260 * open, 5, 'bp') * 1.3 + b.process(src, 1000 + 600 * open, 7, 'bp') * (0.3 + 0.6 * open) + c.process(src, 2700, 9, 'bp') * 0.3 * open, 5200, 0.7, 'lp') * env;
  }), t, g, pan, send);
}
const sniff = (t: number, g: number, pan = 0) => { const r = R(); out(fnoise(r, 0.13, (x) => 2200 + 2000 * x, 1.1, 'bp', (x) => Math.sin(Math.PI * x / 0.13) ** 2), t, g, pan, 0.25); };
/** A heavy bare foot on old boards (heel knock, skin slap, sometimes the board answering). */
const step = (t: number, g: number, pan = 0, board = false) => {
  const r = R(); out(thud(r, 110, 58, 0.06, 0.1), t, g, pan, 0.3); out(fnoise(r, 0.12, () => 700, 0.8, 'bp', expEnv(0.004, 0.04), 'pink'), t + 0.006, g - 14, pan, 0.3);   // a heavy bare sole: weight, then a soft board give
  if (board) creak(t + 0.05, 0.4, 45, 62, g - 6, pan, 0.35);
};
/** Your breath: inhale/exhale through the mouth, `shake` = trembling. */
function breath(t: number, dur: number, inh: boolean, g: number, shake = 0) {
  const r = R(), nz = new Noise(r, 'pink'), f = new SVF(), f2 = new SVF();
  me(gen(dur, (x) => {
    const u = x / dur, env = Math.max(0, Math.sin(Math.PI * u) ** (inh ? 0.8 : 1.3) * (1 + shake * 0.55 * Math.sin(TAU * 8.5 * x)));
    const w = nz.next(); return (f.process(w, inh ? 1600 + 700 * u : 1050 - 350 * u, 1.2, 'bp') + 0.35 * f2.process(w, 520, 0.8, 'lp')) * env;
  }), t, g, 0, 0.12);
}
/** Coat fabric dragged over you: a stream of soft cloth grains. */
function rustle(t: number, dur: number, g: number, pan = 0) {
  const r = R(), nz = new Noise(r, 'white'), f = new SVF(); let a = 0;
  let tg = r(); const f2 = new SVF();
  me(gen(dur, (x) => { if (r() < 0.0004) tg = r(); a += (tg - a) * 0.0006; const env = Math.sin(Math.PI * x / dur) * (0.25 + 1.2 * a); return f.process(f2.process(nz.next(), 2800, 0.6, 'lp'), 700 + 500 * a, 0.45, 'bp') * env; }), t + 0.12 * (r() - 0.5), g, pan, 0.1);
}
const clink = (t: number, g: number, pan = 0) => { g -= 8; const r = R(); me(knock(1700 + 300 * r(), [[1, 1, 0.25], [2.76, 0.5, 0.12], [5.4, 0.3, 0.06]], 0.6, r, 0.3), t, g - 10, pan, 0.25); };
const tick = (t: number, g: number, pan = 0) => { g -= 8; const r = R(); out(knock(1700 + 500 * r(), [[1, 1, 0.012], [2.3, 0.5, 0.008]], 0.05, r, 0.8), t, g, pan, 0.2); };
function heart(t: number, g: number) { const r = R(), j = 0.04 * (r() - 0.5); for (const [d, k] of [[0, 0], [0.16 + 0.02 * r(), -5]] as const) { me(thud(r, 70, 66, 0.07, 0), t + j + d, g + k, 0, 0); me(thud(r, 420, 400, 0.02, 0.05), t + j + d, g + k - 9, 0, 0); me(thud(r, 170, 160, 0.03, 0.05), t + j + d, g + k - 4, 0, 0); } }   // the 150 Hz knock is what a phone speaker can play
const whoosh = (t: number, dur: number, g: number, pan = 0) => { const r = R(); out(fnoise(r, dur, (x) => 250 + 1800 * (x / dur) ** 2, 0.9, 'bp', (x) => (x / dur) ** 2.2 * Math.min(1, (dur - x) / 0.04), 'pink'), t, g, pan, 0.2); };

// ---------------------------------------------------------------- the count (scratches) and the Seeker
CUE.scratch.forEach((t, i) => scratch(t, i === 3 ? 0.5 : 0.42, i === 3 ? -16 : i === 1 ? -14 : -15, i === 1 ? 1.4 : 1.2));
scratch(CUE.scratchEnd, 0.42, -13, 1.2);
// the held stare is not dead air: one wet breath and a slow nail tick on the plaster above you
rustle(CUE.lunge - 0.75, 0.45, -15, 0.1); scratch(CUE.lunge - 0.45, 0.22, -16, 0.7, 0.15);
// the search in the phone band: cloth dragging, nails ticking the boards, a joint going
creak(7.8, 0.4, 420, 330, -19, 0.2, 0.3);
CUE.steps.forEach((t, k) => rustle(t - 0.05, 0.55, -18 - k, 0.15 - 0.15 * k));
scratch(CUE.fold + 0.25, 0.35, -23, 0.8, 0.3); scratch(CUE.underBed + 0.2, 0.5, -24, 0.8, 0.1); scratch(CUE.underBed + 0.9, 0.4, -25, 0.7, -0.1);
rustle(CUE.underBed - 0.1, 1.2, -23, 0); CUE.approach.forEach((t, k) => rustle(t, 0.5, -19 - k, -0.1));                                        // #6 after the loop → #7 at frame 0
rasp(CUE.scratch[3]! + 0.55, 0.9, 32, 26, -24, 0.2, 0.15);                 // after ten: a long dry exhale
pop(CUE.headTurn, -18, 0.2); pop(CUE.headTurn + 0.21, -21, 0.2); creak(CUE.headTurn + 0.05, 0.7, 60, 40, -26, 0.2, 0.3);
pop(CUE.bodyTurn, -19, 0.15); pop(CUE.bodyTurn + 0.33, -22, 0.1); creak(CUE.bodyTurn + 0.02, 0.55, 280, 210, -21, 0.15, 0.3);
// unfolding to full height: vertebrae going off one by one, faster, and the sinew groan under them
for (let k = 0; k < 9; k++) pop(CUE.stand + 1.6 * Math.pow(k / 9, 0.75), -15 - (k % 3) * 2, 0.1 - 0.02 * k);
creak(CUE.stand + 0.1, 1.6, 34, 24, -22, 0.05, 0.45);
CUE.steps.forEach((t, k) => step(t, -12 - 2 * k, 0.05 * k, k !== 1));
CUE.steps.forEach((t, k) => creak(t + 0.04, 0.32, 300 + 40 * k, 250, -21 - k, 0.1 * k, 0.3));   // the boards answer each step, up where a phone can hear them
{ const r = R(); for (let k = 0; k < 6; k++) out(knock(900 + 1100 * r(), [[1, 1, 0.02], [2.6 + 0.3 * r(), 0.5, 0.015]], 0.05, r, 0.6), CUE.fold + 0.11 * k + 0.05 * r(), -17 - k, 0.25 - 0.1 * k, 0.3); }   // joints popping as it folds
pop(CUE.fold, -17, -0.1); pop(CUE.fold + 0.12, -19, -0.1);
// searching under the bed: palm slapped on the boards, the bed's springs, sniffing
{ const r = R(); out(thud(r, 180, 90, 0.03, 0.8), CUE.underBed, -14, -0.25, 0.3); out(fnoise(r, 0.06, () => 1600, 1, 'bp', expEnv(0.001, 0.01)), CUE.underBed, -18, -0.25, 0.3); }
for (let k = 0; k < 4; k++) out(knock(780 + 90 * k, [[1, 1, 0.2], [2.4, 0.4, 0.1], [4.1, 0.2, 0.05]], 0.5, R(), 0.1), CUE.underBed + 0.25 + 0.11 * k, -27 - 2 * k, -0.3, 0.35);
creak(CUE.underBed + 0.2, 0.6, 140, 180, -24, -0.3, 0.3);
[0.5, 1.3].forEach((d, k) => sniff(CUE.underBed + d, -19 - 3 * k, -0.25));
pop(CUE.rise, -18, -0.15); creak(CUE.rise, 1.0, 40, 30, -24, -0.1, 0.4);
CUE.approach.forEach((t, k) => step(t, -10 + 2 * k, 0, true));
// at the slats: nails ticking on the wood, sniffing through the gaps, the slats bending, the eye
[0, 0.07, 0.19].forEach((d, k) => tick(CUE.fingers + d, -14 - k, 0));
creak(CUE.fingers + 0.25, 0.5, 260, 330, -21, 0, 0.15, true);
[0.7, 1.02].forEach((d) => sniff(CUE.fingers + d, -14, 0));
creak(CUE.part, 0.45, 300, 420, -18, 0, 0.15, true);
rasp(CUE.part + 0.05, 0.25, 28, 30, -26, 0, 0.1, 0.15);
{ const r = R(); me(fnoise(r, 0.05, () => 2800, 2.2, 'bp', expEnv(0.0008, 0.008)), CUE.eyeOpen - 0.02, -16, 0, 0.1); me(fnoise(r, 0.16, (x) => 500 + 1400 * x, 2.5, 'bp', (x) => Math.sin(Math.PI * x / 0.16)), CUE.eyeOpen, -20, 0, 0.1); }   // wet lid unsticking
{ const r = R(); me(fnoise(r, 0.04, () => 3000, 2.2, 'bp', expEnv(0.0006, 0.006)), CUE.blink, -17, 0, 0.1); me(fnoise(r, 0.04, () => 2600, 2.2, 'bp', expEnv(0.0006, 0.006)), CUE.blink + 0.13, -19, 0, 0.1); }
creak(CUE.close, 0.35, 380, 300, -21, 0, 0.15, true);
[0.12, 0.75, 1.4].forEach((d, k) => step(CUE.away + d, -14 - 4 * k, 0.15 + 0.15 * k, k === 2));
// torches at your feet: plastic knocking together as your knee moves them
for (let k = 0; k < 5; k++) { const r = R(); me(knock(1300 + 900 * r(), [[1, 1, 0.02], [2.9, 0.4, 0.01]], 0.06, r, 0.6), CUE.torches + 0.04 * k + 0.03 * r(), -24 - 2 * k, -0.1, 0.2); }
rustle(CUE.turnBack - 0.1, 0.7, -24, 0);
// you take the one that still works: a stiff plastic switch, and later the same switch off
const click = (t: number, g: number) => { g -= 8; const r = R(); me(knock(1400 + 200 * r(), [[1, 1, 0.012], [2.7, 0.5, 0.006]], 0.04, r, 0.9), t, g - 10, 0.12, 0.1); me(thud(r, 400, 200, 0.01, 0.6), t + 0.004, g - 6, 0.12, 0.1); };
click(CUE.torches + 0.3, -16); click(CUE.underBedPov - 0.15, -19);
click(CUE.gap - 0.36, -23);   // shaking it when it sputters
// the back of the wardrobe gives: a long panel groan and colder air from somewhere big
creak(CUE.backOpen, 1.1, 80, 55, -15, 0, 0.3, true); { const r = R(); me(thud(r, 140, 90, 0.04, 0.6), CUE.backOpen + 1.1, -20, 0, 0.3); }
me(fnoise(R(), 4.8, () => 650, 2.5, 'bp', (x) => ramp(0, 1.2, x) * (1 - ramp(3.8, 4.8, x)) * (0.6 + 0.4 * Math.sin(x * 1.7))), CUE.backOpen + 0.5, -34, 0, 0.5);
// the crawl through the coats: cloth over you, knees on boards, hangers
for (let k = 0; k < 6; k++) { rustle(CUE.crawl + [0, 0.38, 0.95, 1.3, 1.9, 2.45][k]!, [0.7, 0.5, 0.9, 0.45, 0.8, 0.6][k]!, -25 - (k % 2) * 2, (k % 2 ? 0.25 : -0.25)); me(thud(R(), 150, 95, 0.03, 0.4), CUE.crawl + 0.2 + [0, 0.38, 0.95, 1.3, 1.9, 2.45][k]!, -22, (k % 2 ? 0.1 : -0.1), 0.2); }
[0.3, 1.1, 1.7].forEach((d, k) => clink(CUE.crawl + d, -26 - k, k % 2 ? 0.4 : -0.3));
clink(CUE.gap, -23, 0.2); clink(CUE.gap + 0.05, -26, -0.2); clink(CUE.gap + 0.13, -29, 0.3);  // hangers swinging into each other
// under the bed: it opens the wardrobe you were in
rustle(CUE.underBedPov, 0.5, -24, 0);
// something passes the light at the end of the coats
{ const r = R(); out(thud(r, 90, 70, 0.1, 0.5), 23.12, -38, 0.1, 0.8); } clink(23.26, -37, 0.15); clink(23.33, -39, -0.1);   // far down the coats, something passes the light
{ const r = R(); out(thud(r, 110, 80, 0.12, 0.5), 25.3, -26, 0, 0.5); creak(25.32, 0.35, 30, 26, -25, 0, 0.5); for (let k = 0; k < 6; k++) rustle(25.45 + 0.14 * k, 0.45, -34 + 1.5 * k, k % 2 ? 0.35 : -0.35); }
tick(CUE.doorsOpen - 0.05, -18, 0.3); creak(CUE.doorsOpen, 1.4, 42, 30, -13, 0.3, 0.35);
[0.6, 1.2].forEach((d, k) => step(CUE.doorsOpen + d, -9 - k, 0.25, k === 1));
pop(CUE.doorsOpen + 1.55, -17, 0.3); sniff(CUE.doorsOpen + 1.8, -18, 0.3);
rasp(CUE.doorsOpen + 2.1, 0.5, 30, 22, -22, 0.3, 0.2);
rustle(CUE.crawlOut, 0.8, -22, -0.1);
// gone. somewhere else in the house it has started counting again
scratch(CUE.doorTally + 0.3, 0.42, -27, 0.6, -0.65); scratch(CUE.doorTally + 1.35, 0.42, -28, 0.6, -0.65);
{ const r = R(); out(knock(1100, [[1, 1, 0.08], [2.7, 0.5, 0.04], [5.2, 0.2, 0.02]], 0.25, r, 0.5), CUE.reach + 0.3, -20, 0.1, 0.25); out(fnoise(r, 0.2, () => 2500, 1.5, 'bp', (x) => Math.sin(Math.PI * x / 0.2) * (0.6 + 0.4 * Math.sin(x * 160))), CUE.reach + 0.32, -24, 0.1, 0.25); }
// the ceiling: wood groaning above you, then the clicking
creak(CUE.creak - 0.05, 0.75, 36, 28, -13, 0, 0.5);
for (let k = 0; k < 7; k++) pop(CUE.ceiling + 0.08 * k + 0.03 * (k % 2), -16 - (k % 3), -0.05);
rasp(CUE.ceiling + 0.1, 0.45, 26, 30, -24, 0, 0.1);
// the lunge: no voice. the ceiling cracks as it lets go, then a rush of air and cloth straight at you
{
  const r = R(), D = CUE.black - CUE.lunge;
  const Dw = D - 0.19; out(fnoise(r, Dw, (x) => 300 + 2500 * (x / Dw) ** 1.5, 0.5, 'bp', (x) => (x / Dw) ** 2.5 * Math.min(1, (Dw - x) / 0.02), 'pink'), CUE.lunge + 0.02, -27, 0, 0.25);   // rises, then a 0.17 s vacuum before the hit
  out(fnoise(r, 0.42, (x) => 2200 - 1200 * Math.min(1, x / 0.42), 0.45, 'bp', (x) => Math.min(1, x / 0.003) * Math.exp(-x / 0.3) * Math.min(1, (0.42 - x) / 0.06), 'pink'), CUE.black, -8, 0, 0.3);   // the hit's body lives where a phone speaker can play it
  out(knock(170, [[1, 1, 0.08], [2.3, 0.6, 0.05], [3.9, 0.3, 0.03]], 0.3, r, 0.5), CUE.lunge, -31, 0, 0.4);
  out(fnoise(r, 0.08, () => 2400, 1.2, 'bp', expEnv(0.001, 0.02)), CUE.lunge, -24, 0, 0.4);
}
// impact (post: not hit by the blackout), then nothing but your ears ringing as the world comes back mid-count
{
  const r = R(), add = (s: Float32Array, t: number, g: number) => { norm(s); post.put(s, film(t), db(g), 0); };
  add(thud(r, 95, 32, 0.22, 0.9), CUE.black, -8); add(thud(r, 260, 140, 0.3, 0.4), CUE.black, -6);   // a body you hear on a phone, not just feel
  add(fnoise(r, 0.5, (x) => 1800 - 900 * x / 0.5, 1.1, 'bp', (x) => Math.min(1, x / 0.002) * Math.exp(-x / 0.07), 'pink'), CUE.black, 1);   // the crack of wood and bone in it
  // the tear: a dry ripping shriek of cloth and wood in the phone band, held under the crack
  add(fnoise(r, 0.45, (x) => 2600 - 1300 * Math.min(1, x / 0.4), 2.2, 'bp', (x) => Math.min(1, x / 0.004) * (0.55 + 0.45 * Math.exp(-x / 0.05)) * Math.exp(-x / 0.14), 'pink'), CUE.black, 7); add(fnoise(r, 0.04, () => 3200, 0.6, 'bp', (x) => Math.min(1, x / 0.0004) * Math.exp(-x / 0.008), 'white'), CUE.black, 19);   // the snap itself: a hard attack over the body
  add(fnoise(r, 0.4, (x) => 1700 - 700 * Math.min(1, x / 0.35), 5, 'bp', (x) => Math.min(1, x / 0.006) * Math.exp(-x / 0.12), 'white'), CUE.black + 0.01, 1);
  add(fnoise(r, 0.4, () => 450, 1.2, 'bp', (x) => Math.min(1, x / 0.003) * Math.exp(-x / 0.12), 'brown'), CUE.black, -6);
  add(fnoise(r, 0.9, (x) => 3400 - 1100 * x / 0.9 + 140 * Math.sin(2 * Math.PI * 7 * x), 5, 'bp', (x) => Math.min(1, x / 0.005) * Math.min(1, (0.9 - x) / 0.3) * (0.75 + 0.25 * Math.exp(-x / 0.08)), 'pink'), CUE.black, 8); add(fnoise(r, 0.9, (x) => 2300 - 700 * x / 0.9 + 90 * Math.sin(2 * Math.PI * 5.3 * x + 1), 6, 'bp', (x) => Math.min(1, x / 0.008) * Math.min(1, (0.9 - x) / 0.35), 'pink'), CUE.black + 0.01, 5);   // its shriek: 2-4 kHz held for half a second, where a phone speaker lives   // the wood body of the crack
  add(fnoise(r, 0.35, () => 1500, 0.6, 'bp', (x) => Math.min(1, x / 0.002) * Math.exp(-x / 0.09), 'pink'), CUE.black, 4);   // and its split, where a phone can hear it
  for (let k = 0; k < 14; k++) add(knock(500 + 1100 * r(), [[1, 1, 0.03], [2.3 + 0.4 * r(), 0.5, 0.02]], 0.08, r, 0.5), CUE.black + 0.05 + 0.028 * k + 0.012 * r(), -12 - 0.7 * k);   // splinters falling
  for (let k = 0; k < 7; k++) add(fnoise(r, 0.05, () => 1600 + 2400 * r(), 1.4, 'bp', expEnv(0.0008, 0.008 + 0.01 * r()), 'white'), CUE.black + 0.012 * k + 0.02 * r(), -6 - 2 * k);   // splinters
  add(fnoise(r, 0.6, (x) => 320 + 200 * Math.exp(-x * 6), 1.6, 'bp', (x) => Math.min(1, x / 0.004) * Math.exp(-x / 0.18), 'brown'), CUE.black + 0.003, -13); add(fnoise(r, 1.4, () => 300, 0.4, 'bp', (x) => Math.min(1, x / 0.01) * Math.exp(-x / 0.45)), CUE.black + 0.01, -24); add(fnoise(r, 0.22, (x) => 3000 - 2500 * x / 0.22, 0.8, 'bp', expEnv(0.001, 0.05)), CUE.black, -6);
}

// ---------------------------------------------------------------- you: breath and heart
{
  const B: [number, number, boolean, number, number][] = [];   // [t, dur, inhale, gain, shake]
  const shallow = (a: number, b: number, g: number, per = 1.15) => { for (let t = a; t < b - 0.6; t += per) { B.push([t, 0.38, true, g, 0]); B.push([t + 0.44, 0.5, false, g - 2, 0]); } };
  shallow(CUE.loop + 0.6, 40.5 + 0.9, -23); shallow(0.9, CUE.listen - 0.2, -27);      // circular: the loop's breaths run into the opening
  B.push([CUE.silence - 0.05, 0.3, true, -24, 0]);                                     // the catch, then held
  B.push([CUE.fold + 0.05, 0.9, false, -30, 0.5]);                                     // let out under the bed noise
  B.push([CUE.rise - 0.4, 0.3, true, -26, 0]);
  B.push([CUE.away + 0.25, 1.4, false, -20, 1]); B.push([CUE.away + 1.75, 0.5, true, -23, 0.4]);
  shallow(CUE.lookDown + 1.4, CUE.crawl, -24, 0.85);
  for (let t = CUE.crawl; t < CUE.underBedPov - 0.4; t += 1.1) { B.push([t, 0.3, true, -26, 0]); B.push([t + 0.45, 0.35, false, -28, 0]); }
  B.push([CUE.gap + 0.08, 0.25, true, -22, 0]);
  B.push([CUE.lookBack + 0.05, 1.1, false, -21, 0.9]); shallow(CUE.gone + 1.0, CUE.creak - 0.2, -25, 0.9);
  B.push([CUE.lookUp - 0.05, 0.32, true, -17, 0.3]);                                    // the gasp
  for (const [t, d, i, g, s] of B) breath(t, d, i, g, s);
  // heart: only once you start holding your breath; races at the slats and under the ceiling
  const bpm = (t: number) => (t < CUE.silence ? 0 : t < CUE.fingers ? 70 + 25 * ramp(CUE.silence, CUE.fingers, t) : t < CUE.away ? 120 : t < CUE.crawl ? 110 - 20 * ramp(CUE.away, CUE.crawl, t) : t < CUE.creak ? 95 : t < CUE.black ? 140 : 0);
  const lvl = (t: number) => (t < CUE.fingers ? -26 + 6 * ramp(CUE.silence, CUE.fingers, t) : t < CUE.away ? -14 : t < CUE.crawl ? -20 - 6 * ramp(CUE.away, CUE.crawl, t) : t < CUE.underBedPov ? -28 : t < CUE.gone ? -18 : t < CUE.creak ? -24 : -12);
  for (let t = CUE.silence + 0.25; t < CUE.black - 0.2;) { const b = bpm(t); if (!b) break; if (((t > CUE.fingers && t < CUE.away) || (t > CUE.creak && t < CUE.lunge - 0.6)) && !(t > CUE.eyeOpen - 0.6 && t < CUE.eyeOpen + 0.55)) heart(t, lvl(t) - 12); t += 60 / b; }   // only when it is close; it skips when the eye opens
}

// ---------------------------------------------------------------- tension: bowed tones (high-Q noise bands), never a synth pad
function bowed(a: number, b: number, notes: number[], lvl: (t: number) => number, g: number, pan = 0) {
  const r = R(), nz = new Noise(r, 'pink'), fs = notes.map(() => [new SVF(), new SVF()] as const);
  out(gen(film(b) - film(a), (x) => {
    const t = story(film(a) + x), v = lvl(t), w = nz.next(); let s = 0;
    for (let k = 0; k < notes.length; k++) { const f = mtof(notes[k]!) * (1 + 0.012 * Math.sin(t * (0.31 + 0.17 * k) + k) + 0.006 * Math.sin(t * (1.7 + 0.4 * k))); s += 1.8 * fs[k]![0].process(fs[k]![1].process(w, f, 12, 'bp'), f, 12, 'bp') / (1 + 0.35 * k); }
    return s * v;
  }), a, g, pan, 0.6);
}
// the eye: no sting. your sharp inhale, and the wet lid
{ const r = R(); me(fnoise(r, 0.3, () => 1500, 0.9, 'bp', (x) => Math.min(1, x / 0.025) * Math.exp(-x / 0.1)), CUE.eyeOpen + 0.03, -13, 0, 0.1); out(fnoise(r, 0.05, () => 900, 2, 'bp', expEnv(0.002, 0.012)), CUE.eyeOpen, -24, -0.05, 0.1); }

// the flash of the eye at frame 0 (a flash-forward: placed in film time) - your gasp, the lid, a dull knock in the wood
{ const r = R(), at = (b: Bus, x: Float32Array, ft: number, g: number) => { norm(x); b.put(x, ft, db(g), 0); };
  at(body, fnoise(r, 0.34, () => 1700, 0.5, 'lp', (x) => Math.min(1, x / 0.03) * Math.exp(-x / 0.1), 'pink'), 0.0, -17); at(body, fnoise(r, 0.12, () => 2200, 0.8, 'bp', expEnv(0.001, 0.03), 'pink'), 0.0, -16); at(room, thud(r, 120, 70, 0.08, 0.1), 0.0, -14); }

// the hand in the coats: cloth dragged, then the knuckles as it snatches
out(fnoise(R(), 0.5, () => 1100, 0.7, 'bp', (x) => Math.sin(Math.PI * x / 0.5) ** 2 * (0.6 + 0.4 * Math.sin(x * 47)), 'pink'), 24.3, -25, 0.3, 0.2);
for (let k = 0; k < 3; k++) pop(25.25 + 0.05 * k, -23 - 2 * k, 0.15);

// ---------------------------------------------------------------- beds (made circular so the seam has no join)
function loopBed(gDb: number, f: (t: number) => number, target: Bus) {
  const X = N(1.5), raw = norm(gen(L + 1.5, (t) => f(t))), s = new Float32Array(NL);
  for (let i = 0; i < NL; i++) s[i] = i < X ? raw[i]! * Math.sin((Math.PI / 2) * (i / X)) + raw[NL + i]! * Math.cos((Math.PI / 2) * (i / X)) : raw[i]!;
  target.put(s, 0, db(gDb), 0);
}
{
  const nz = new Noise(R(), 'brown'), f = new SVF(), nz2 = new Noise(R(), 'pink'), f2 = new SVF(); let ph = 0;
  loopBed(-41, (t) => {
    ph += 50 / SR; const tl = story(t % L), listen = 1 - 0.5 * ramp(CUE.scratch[3]!, CUE.silence, tl) * (1 - ramp(CUE.stand, CUE.stand + 1, tl));
    return (f.process(nz.next(), 160, 0.7, 'lp') + 0.03 * f2.process(nz2.next(), 6000, 0.6, 'hp')) * listen;
  }, room);
  const nz3 = new Noise(R(), 'pink'), f3 = new SVF();
  loopBed(-42, () => f3.process(nz3.next(), 380, 0.7, 'lp'), body);   // the close, dead air of a wardrobe full of coats
}

// ---------------------------------------------------------------- assembly
const mixInto = (dst: Bus, l: Float32Array, r: Float32Array) => { for (let i = 0; i < LEN; i++) { dst.l[i] += l[i]!; dst.r[i] += r[i]!; } };
{ const [l, r] = freeverb(roomW.l, roomW.r, 0.78, 0.45, 1); mixInto(room, l, r); }
{ const [l, r] = freeverb(bodyW.l, bodyW.r, 0.35, 0.8, 1); mixInto(body, l, r); }
// the room is around you, not in front of you: a short decorrelated side signal (no lows) widens room and coats
for (const [b, ms, k] of [[room, 0.011, 0.45], [body, 0.017, 0.3]] as [Bus, number, number][]) {
  const d = Math.round(ms * SR), f = new SVF(), m = new Float32Array(LEN); for (let i = 0; i < LEN; i++) m[i] = 0.5 * (b.l[i]! + b.r[i]!);
  for (let i = 0; i < LEN; i++) { const x = f.process(i >= d ? m[i - d]! : 0, 350, 0.7, 'hp') * k; b.l[i]! += x; b.r[i]! -= x; }
}
// silence first: everything drops to near silence for half a second before each scare, then it hits
for (let i = 0; i < LEN; i++) {
  const t = story((i / SR) % L), w = (a: number) => ramp(a - 0.9, a - 0.8, t) * (1 - ramp(a, a + 0.02, t)), v = 1 - 0.94 * Math.max(w(CUE.eyeOpen), w(CUE.lunge));   // not dead air: the wardrobe's own hush stays
  room.l[i]! *= v; room.r[i]! *= v; body.l[i]! *= v; body.r[i]! *= v;
}
// ...but the held breath is not a dropout: low wardrobe air (~-50 dBFS) under each gap
{ const r = R(), nz = new Noise(r, 'pink'), f = new SVF(); for (let i = 0; i < LEN; i++) { const t = story((i / SR) % L), w = (a: number) => ramp(a - 0.9, a - 0.8, t) * (1 - ramp(a, a + 0.02, t)), a = 0.0015 * Math.max(w(CUE.eyeOpen), w(CUE.lunge)), y = f.process(nz.next(), 420, 0.6, 'lp') * a; body.l[i] += y; body.r[i] += y * 0.9; } }
// heard through the doors until you come out under the bed (darker still from behind the coats)
{
  const fl = [new SVF(), new SVF()], fc = (t: number) => {
    const shut = t < CUE.underBedPov || t >= CUE.loop, tunnel = ramp(CUE.backOpen, CUE.crawl, t) * (1 - ramp(CUE.underBedPov - 0.3, CUE.underBedPov, t));
    return shut ? 5200 - 3400 * tunnel : 16000;
  };
  for (let i = 0; i < LEN; i++) { const c = fc(story((i / SR) % L)); room.l[i] = fl[0]!.process(room.l[i]!, c, 0.7, 'lp'); room.r[i] = fl[1]!.process(room.r[i]!, c, 0.7, 'lp'); }
}
// everything but the impact sits 6 dB under it, so only the scares reach the limiter
for (let i = 0; i < LEN; i++) { room.l[i]! *= 2.2; room.r[i]! *= 2.2; body.l[i]! *= 2.2; body.r[i]! *= 2.2; }
{ let p0 = 0; for (let i = 0; i < LEN; i++) p0 = Math.max(p0, Math.abs(post.l[i]!), Math.abs(post.r[i]!)); limit(post.l, post.r, 20 * Math.log10(p0) - 5, 2, 120); }   // the hit's crack is all crest: tame it so its body is what reaches the ceiling
{ let p = 0; for (let i = 0; i < LEN; i++) p = Math.max(p, Math.abs(post.l[i]!), Math.abs(post.r[i]!)); const fc = 20 * Math.log10(p) - 13;
  const fol = new Bus(LEN); mixInto(fol, room.l, room.r); mixInto(fol, body.l, body.r); limit(fol.l, fol.r, fc, 3, 160); room.l.set(fol.l); room.r.set(fol.r); body.l.fill(0); body.r.fill(0); }   // foley transients held 10 dB under the hit
const mix = new Bus(LEN); mixInto(mix, room.l, room.r); mixInto(mix, body.l, body.r);
// the vacuum before the hit, then dead silence until the world comes back at the loop
for (let i = 0; i < LEN; i++) {
  const t = story(i / SR), v = t < CUE.black - 0.07 ? 1 : t < CUE.black ? 1 - (t - CUE.black + 0.07) / 0.07 : t < CUE.loop ? 0 : Math.min(1, (t - CUE.loop) / 0.004);
  mix.l[i]! *= v; mix.r[i]! *= v;
}
mixInto(mix, post.l, post.r);
// circular: everything ringing past the end lands on the start
for (let i = NL; i < LEN; i++) { mix.l[i - NL] += mix.l[i]!; mix.r[i - NL] += mix.r[i]!; }
const l = mix.l.slice(0, NL), r = mix.r.slice(0, NL);
{ const h = [new SVF(), new SVF()]; for (let i = 0; i < NL; i++) { l[i] = h[0]!.process(l[i]!, 40, 0.7, 'hp'); r[i] = h[1]!.process(r[i]!, 40, 0.7, 'hp'); } }
{ const s = [new SVF(), new SVF()]; for (let i = 0; i < NL; i++) { l[i] -= 0.4 * s[0]!.process(l[i]!, 110, 0.6, 'lp'); r[i] -= 0.4 * s[1]!.process(r[i]!, 110, 0.6, 'lp'); } }   // ~-4.4 dB low shelf: phones can't play it, it only eats headroom
// fixed gain, no loudness chase: the hit takes the ceiling unlimited, everything else stays where the mix put it (>= 12 dB under)
const L0 = lufs(l, r); let pk = 0; for (let i = 0; i < NL; i++) pk = Math.max(pk, Math.abs(l[i]!), Math.abs(r[i]!)); const gain = db(-1.5 + 3.5) / pk, target = 0;   // +3.5 dB into the limiter: only the hit's first transient is touched
for (let i = 0; i < NL; i++) { l[i]! *= gain; r[i]! *= gain; }
limit(l, r, -1.8);
const iHit = Math.floor(film(CUE.black) * SR) - Math.floor(0.03 * SR), capPre = (c: number) => { const a = l.slice(0, iHit), b = r.slice(0, iHit); limit(a, b, c); for (let i = 0; i < iHit; i++) { l[i] = a[i]!; r[i] = b[i]!; } };
for (let pass = 0; pass < 4; pass++) { const g2 = db(Math.max(0, Math.min(8, -17.5 - lufs(l, r)))); for (let i = 0; i < NL; i++) { l[i]! *= g2; r[i]! *= g2; } limit(l, r, -2.0); capPre(-9.0); }
{ const g3 = db(-2); for (let i = 0; i < iHit; i++) { l[i]! *= g3; r[i]! *= g3; } }
{ const i0 = Math.floor(film(CUE.loop) * SR), g4 = db(-5); for (let i = i0; i < NL; i++) { const k = g4 * Math.min(1, (i - i0) / (0.3 * SR)); l[i]! *= k; r[i]! *= k; } }   // the loop re-enters at the opening's level, not as a second bang
{ const rr = R(), f = new SVF(), n = Math.floor(0.2 * SR), i0 = Math.floor(0.015 * SR); for (let i = 0; i < n; i++) { const x = i / SR, y = (1.2 * Math.exp(-x / 0.012) + 1.3 * Math.exp(-x / 0.08)) * f.process(rr() * 2 - 1, 1900, 1.2, 'bp') * Math.min(1, x / 0.0008); l[i0 + i]! += y; r[i0 + i]! += 0.9 * y; } }   // the lid snapping open on the hook: a click a phone can play
limit(l, r, -2.0);   // gentle: the hit owns the top 6 dB, the rest keeps its quiet   // the hit owns the top 3 dB; sample ceiling -2 keeps true peak under -1   // up to Shorts level; only the hit meets the limiter
const dir = join(import.meta.dir, '../../public/audio'); mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'seek_mix.wav'), encodeWav({ l: Float64Array.from(l), r: Float64Array.from(r) }));
console.log(`[seek sound] ${L} s, ${L0.toFixed(1)} LUFS → ${target}; after limiter ${lufs(l, r).toFixed(1)} LUFS → ${join(dir, 'seek_mix.wav')}`);
