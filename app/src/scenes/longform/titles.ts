// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// v2 TITLES for the long-form: every section card has its own look (glitch title, terminal decrypt, comic print, chalk/graffiti),
// and the hero lines drop in word by word with an RGB split that converges and a swipe underline under the key word.
import { C, FONT, MONO, HERO, env, easeOut, back, clamp01 } from './gfx';
import { scrawl, doodle, stroke, boilFrame, PINK, BLUE, CYAN, CHALK, type Pt } from '../arcane/handdrawn';

const h1 = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const ls = (c: CanvasRenderingContext2D, px: number) => { (c as unknown as { letterSpacing: string }).letterSpacing = `${px}px`; };

/** Hero slam v2. */
export function slam2(c: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, t: number, t0: number, t1: number, o: { hi?: string; hiCol?: string; col?: string; sub?: string } = {}) {
  const k = env(t, t0, t1, 0.08, 0.14); if (k <= 0) return; if (px >= 130 && k > 0.3) HERO.on = true;
  c.save(); c.font = FONT(900, px); c.textBaseline = 'middle'; ls(c, px * 0.02);
  const words = text.split(' '); const sp = c.measureText(' ').width; const ws = words.map((w) => c.measureText(w).width); const W = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const hiSet = new Set((o.hi ?? '').split(' ').filter(Boolean));
  let xx = x - W / 2;
  words.forEach((w, i) => {
    const lt = t - t0 - i * 0.045; if (lt < 0) { xx += ws[i]! + sp; return; }
    const e = back(lt / 0.2), drop = (1 - easeOut(lt / 0.18)) * px * 0.5, split = px * 0.08 * Math.exp(-lt / 0.07);
    const isHi = hiSet.has(w);
    c.save(); c.globalAlpha = k * clamp01(lt / 0.06); c.translate(xx + ws[i]! / 2, y - drop); c.scale(e, e); c.transform(1, 0, -0.1, 1, 0, 0); c.textAlign = 'center';
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillText(w, px * 0.05, px * 0.07);
    if (split > 0.5) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,40,120,0.85)'; c.fillText(w, -split, 0); c.fillStyle = 'rgba(40,220,255,0.85)'; c.fillText(w, split, 0); c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = isHi ? (o.hiCol ?? C.yellow) : (o.col ?? C.paper); c.fillText(w, 0, 0);
    if (isHi) { const u = easeOut((lt - 0.12) / 0.25); c.fillStyle = o.hiCol ?? C.yellow; c.fillRect(-ws[i]! / 2, px * 0.5, ws[i]! * u, px * 0.07); }
    c.restore(); xx += ws[i]! + sp;
  });
  if (o.sub) { c.globalAlpha = k * clamp01((t - t0 - 0.3) / 0.2); c.font = FONT(700, px * 0.26); ls(c, px * 0.06); c.fillStyle = C.dim; c.textAlign = 'center'; c.fillText(o.sub, x, y + px * 0.85); }
  c.restore();
}

/** Glitch title: slice-displaced, RGB-split, scanlined; it settles; a small line is typed above it with a cursor. */
export function glitchTitle(c: CanvasRenderingContext2D, t: number, t0: number, t1: number, small: string, big: string, accent = C.yellow, hi?: string) {
  const k = env(t, t0, t1, 0.06, 0.2); if (k <= 0) return; const lt = t - t0; HERO.on = true;
  c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(4,4,8,0.8)'; c.fillRect(0, 0, 1920, 1080);
  for (let yy = 0; yy < 1080; yy += 4) { c.fillStyle = 'rgba(255,255,255,0.025)'; c.fillRect(0, yy, 1920, 1); }
  c.font = MONO(34); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = C.dim;
  const n = Math.floor(clamp01(lt / 0.5) * small.length); c.fillText(small.slice(0, n) + (Math.floor(t * 4) % 2 ? '\u258c' : ' '), 960, 400);
  const glitch = Math.exp(-lt / 0.2);
  c.font = FONT(900, 190); ls(c, 6); { const w0 = c.measureText(big).width; if (w0 > 1700) { c.font = FONT(900, Math.floor(190 * 1700 / w0)); } }
  const bands = 14, W = c.measureText(big).width, wh = hi ? c.measureText(hi).width : 0;
  for (let b = 0; b < bands; b++) {
    const y0 = 420 + b * (260 / bands), hgt = 260 / bands + 1; const off = (h1(b, Math.floor(t * 30)) - 0.5) * 240 * glitch * (h1(b, 7) > 0.45 ? 1 : 0);
    c.save(); c.beginPath(); c.rect(0, y0, 1920, hgt); c.clip();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = 'rgba(255,40,120,0.9)'; c.fillText(big, 960 + off - 12 * glitch - 3, 550);
    c.fillStyle = 'rgba(40,220,255,0.9)'; c.fillText(big, 960 + off + 12 * glitch + 3, 550);
    c.globalCompositeOperation = 'source-over'; c.fillStyle = C.paper; c.fillText(big, 960 + off, 550);
    if (hi && big.endsWith(hi)) { c.fillStyle = accent; c.textAlign = 'left'; c.fillText(hi, 960 + W / 2 - wh + off, 550); c.textAlign = 'center'; }
    c.restore();
  }
  const u = easeOut((lt - 0.3) / 0.4); c.fillStyle = accent; c.fillRect(960 - 420 * u, 690, 840 * u, 6);
  c.restore();
}

/** Terminal card: a prompt is typed, logs scroll, then the big word decrypts out of random characters. */
export function terminalCard(c: CanvasRenderingContext2D, t: number, t0: number, t1: number, cmd: string, big: string, sub: string, accent = C.cyan) {
  const k = env(t, t0, t1, 0.1, 0.2); if (k <= 0) return; const lt = t - t0; HERO.on = true;
  c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(3,8,10,0.92)'; c.fillRect(0, 0, 1920, 1080);
  for (let yy = 0; yy < 1080; yy += 3) { c.fillStyle = 'rgba(120,255,220,0.02)'; c.fillRect(0, yy, 1920, 1); }
  c.font = MONO(30); c.textAlign = 'left'; c.textBaseline = 'middle';
  const typed = Math.floor(clamp01(lt / 0.45) * cmd.length);
  c.fillStyle = accent; c.fillText('$ ', 200, 200); c.fillStyle = C.paper; c.fillText(cmd.slice(0, typed) + (Math.floor(t * 4) % 2 ? '\u258c' : ''), 240, 200);
  const logs = ['load footage/spiderverse/*  \u2026 66 clips', 'analyse superhero.mp3  \u2026 117.17 bpm, drop @ 8.33 s', 'matte isnet-general + isnet-anime  \u2026 ok', 'compile sv4.ts  \u2026 0 errors', 'render 1968 frames @ 60 fps'];
  logs.forEach((l, i) => { const a = 0.5 + i * 0.12; if (lt < a) return; c.fillStyle = 'rgba(120,255,200,0.6)'; c.font = MONO(24); c.fillText('\u203a ' + l, 240, 252 + i * 38); });
  const chars = '01#$%&*+=<>/|{}[]ABCDEFXZ';
  c.font = FONT(900, 260); c.textAlign = 'center'; ls(c, 12);
  let s = ''; for (let i = 0; i < big.length; i++) { const lock = 0.7 + i * 0.12; s += lt > lock ? big[i] : chars[Math.floor(h1(i, Math.floor(t * 40)) * chars.length)]; }
  c.shadowColor = accent; c.shadowBlur = 50; c.fillStyle = C.paper; c.fillText(s, 960, 630); c.shadowBlur = 0;
  c.font = FONT(700, 38); ls(c, 8); c.fillStyle = accent; c.globalAlpha = k * clamp01((lt - 1.1) / 0.3); c.fillText(sub, 960, 810);
  c.restore();
}

/** Comic card (Spider-Verse): diagonal halftone panels slash in, starburst ROUND, CMY plates converge onto the black key. */
export function comicCard(c: CanvasRenderingContext2D, t: number, t0: number, t1: number, round: string, title: string, sub: string) {
  const k = env(t, t0, t1, 0.06, 0.2); if (k <= 0) return; const lt = t - t0; HERO.on = true;
  c.save(); c.globalAlpha = k; c.fillStyle = '#0c0610'; c.fillRect(0, 0, 1920, 1080);
  const panels: [number, string][] = [[0, '#e8182e'], [1, '#1a1a2e'], [2, '#f4d100']];
  for (const [i, col] of panels) {
    const e = easeOut((lt - i * 0.07) / 0.22); const xo = (1 - e) * 2200 * (i % 2 ? -1 : 1); const x0 = -200 + i * 760;
    c.save(); c.translate(xo, 0); c.beginPath(); c.moveTo(x0 + 300, 0); c.lineTo(x0 + 1000, 0); c.lineTo(x0 + 700, 1080); c.lineTo(x0, 1080); c.closePath();
    c.fillStyle = col; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,0.22)';
    for (let yy = 0; yy < 1080; yy += 24) for (let xx = x0; xx < x0 + 1000; xx += 24) { c.beginPath(); c.arc(xx + ((yy / 24) % 2) * 12, yy, 2 + 7 * (yy / 1080), 0, 7); c.fill(); }
    c.restore(); c.strokeStyle = '#000'; c.lineWidth = 14; c.stroke(); c.restore();
  }
  const sb = back((lt - 0.2) / 0.25);
  if (sb > 0) { c.save(); c.translate(560, 300); c.rotate(-0.12); c.scale(sb, sb); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 10; c.beginPath();
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = i % 2 ? 120 : 190; c.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke();
    c.font = FONT(900, 74); c.fillStyle = '#e8182e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(round, 0, 4); c.restore(); }
  const conv = Math.exp(-Math.max(0, lt - 0.15) / 0.12) * 26; c.font = FONT(900, 200); c.textAlign = 'center'; c.textBaseline = 'middle'; ls(c, 4);
  { const w0 = c.measureText(title).width; if (w0 > 1600) c.font = FONT(900, Math.floor(200 * 1600 / w0)); }
  c.save(); c.translate(960, 600); c.rotate(-0.04); const s = 1 + 0.25 * (1 - back((lt - 0.12) / 0.25)); c.scale(s, s);
  c.lineJoin = 'round'; c.lineWidth = 26; c.strokeStyle = '#000'; c.strokeText(title, 0, 0);
  // the CMY plates fly in misregistered and fade as they lock; the key plate (white with a black outline) stays readable
  const pa = clamp01(conv / 8);
  if (pa > 0.01) { c.globalAlpha = k * pa; c.globalCompositeOperation = 'lighter'; c.fillStyle = '#00d9ff'; c.fillText(title, -conv * 1.4, -conv * 0.5); c.fillStyle = '#ff2aa0'; c.fillText(title, conv * 1.4, conv * 0.4); c.fillStyle = '#ffe600'; c.fillText(title, 0, conv * 0.8); c.globalCompositeOperation = 'source-over'; }
  c.globalAlpha = k; c.fillStyle = '#ffffff'; c.fillText(title, 0, 0);
  c.fillStyle = 'rgba(232,24,46,0.9)'; c.fillText(title, 6, 7); c.fillStyle = '#ffffff'; c.fillText(title, 0, 0);
  c.restore();
  c.globalAlpha = k * clamp01((lt - 0.5) / 0.2); c.font = FONT(900, 40); ls(c, 6); c.lineJoin = 'round'; c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 8; c.strokeText(sub, 960, 860); c.fillText(sub, 960, 860);
  c.restore();
}

/** Chalk & graffiti card (Arcane): slate, chalk dust, the title scrawled on by hand with spray drips, doodles boiling. */
export function chalkCard(c: CanvasRenderingContext2D, t: number, t0: number, t1: number, round: string, title: string, sub: string) {
  const k = env(t, t0, t1, 0.1, 0.25); if (k <= 0) return; const lt = t - t0; const bf = boilFrame(t); HERO.on = true;
  c.save(); c.globalAlpha = k;
  const g = c.createRadialGradient(960, 540, 100, 960, 540, 1100); g.addColorStop(0, '#1b1622'); g.addColorStop(1, '#07050a'); c.fillStyle = g; c.fillRect(0, 0, 1920, 1080);
  for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(244,239,230,${0.02 + 0.05 * h1(i, 3)})`; c.fillRect(h1(i) * 1920, h1(i, 1) * 1080, 2 + 3 * h1(i, 2), 1 + h1(i, 4) * 2); }
  scrawl(c, round, 960, 330, 90, { col: CHALK, on: lt * 3, boil: bf, rot: -0.05 });
  scrawl(c, title, 960, 560, 300, { col: PINK, on: (lt - 0.25) * 1.6, boil: bf, outline: '#14030c', glow: 1.2, rot: -0.07 });
  // spray drips under the letters
  for (let i = 0; i < 9; i++) { const x = 600 + i * 90 + h1(i) * 40, y0 = 640 + h1(i, 2) * 30; const len = 40 + 140 * h1(i, 5) * clamp01((lt - 0.8 - i * 0.05) / 0.8);
    stroke(c, [[x, y0], [x + 2, y0 + len]] as Pt[], { w: 7 + 6 * h1(i, 6), col: PINK, boil: bf, jit: 0.8, chalk: 0.1, alpha: 0.9, seed: 50 + i }); }
  doodle(c, 'monkey', 1560, 250, 110, { w: 8, col: PINK, boil: bf, on: (lt - 0.8) * 1.5, glow: 1, seed: 2 });
  doodle(c, 'star', 330, 250, 70, { w: 7, col: BLUE, boil: bf, on: (lt - 1.0) * 2, glow: 1, seed: 3 });
  doodle(c, 'x', 380, 820, 60, { w: 9, col: PINK, boil: bf, on: (lt - 1.2) * 2, seed: 5 });
  doodle(c, 'teeth', 1450, 850, 140, { w: 7, col: CYAN, boil: bf, on: (lt - 1.4) * 2, glow: 1, seed: 7 });
  c.globalAlpha = k * clamp01((lt - 1.2) / 0.4); c.font = FONT(700, 38); ls(c, 8); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(244,239,230,0.7)'; c.fillText(sub, 960, 800);
  c.restore();
}
