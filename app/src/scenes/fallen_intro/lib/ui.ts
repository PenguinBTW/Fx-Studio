// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// 2D layer for fallen_intro, drawn on the 1920x1080 logical Layer2D. Everything copies a real format:
// the Fallen HUD countdown, Roblox in-game chat ([VIP] lines), a Discord dark-theme message with the mention highlight,
// the F9 developer-console combat log. No invented sci-fi UI.
export const HUD_FONT = '"FX-Montserrat", "Archivo-1125-700", sans-serif';
export const DISCORD_FONT = '"FX-OpenSans", "Archivo-1000-500", sans-serif';
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeIn = (x: number) => Math.pow(clamp01(x), 3);
const backOut = (x: number) => { const t = clamp01(x) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };
const F = 1 / 60;

function outlined(c: CanvasRenderingContext2D, txt: string, x: number, y: number, fill: string, stroke = 'rgba(0,0,0,0.9)', lw = 8) {
  c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = stroke; c.strokeText(txt, x, y); c.fillStyle = fill; c.fillText(txt, x, y);
}

// ------------------------------------------------------------------ "MATCH STARTING IN 3 · 2 · 1" (quarter-note triplets)
export function drawCountdown(c: CanvasRenderingContext2D, e: number, ticks: number[], end: number) {
  if (e < 0 || e >= end) return;
  let i = 0; for (let k = 0; k < ticks.length; k++) if (e >= ticks[k]!) i = k;
  const lt = e - ticks[i]!;
  const x = 690, y = 520;
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 46px ${HUD_FONT}`; outlined(c, 'MATCH STARTING IN', x, y - 205, '#ffffff', 'rgba(0,0,0,0.85)', 9);
  const s = 1 + 0.35 * Math.exp(-lt / 0.05);
  c.translate(x, y + 10); c.scale(s, s);
  c.font = `800 300px ${HUD_FONT}`; outlined(c, String(3 - i), 0, 0, '#ffffff', 'rgba(0,0,0,0.9)', 18);
  c.restore();
}

// ------------------------------------------------------------------ Roblox in-game chat line
export function drawChat(c: CanvasRenderingContext2D, e: number, t0: number, t1: number, tag: string, name: string, msg: string, x = 64, y = 170, scale = 2.3) {
  if (e < t0 || e > t1) return;
  const k = backOut((e - t0) / (7 * F)), fade = 1 - clamp01((e - (t1 - 0.12)) / 0.12);
  c.save(); c.globalAlpha = fade; c.translate(x, y); c.scale(scale * (0.85 + 0.15 * k), scale * (0.85 + 0.15 * k));
  c.font = `700 26px ${HUD_FONT}`; c.textBaseline = 'middle'; c.textAlign = 'left';
  // the little avatar square Roblox chat shows next to the speaker
  c.fillStyle = 'rgba(25,25,25,0.55)'; c.fillRect(0, -17, 34, 34); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; c.strokeRect(0, -17, 34, 34);
  c.fillStyle = '#d9a35e'; c.fillRect(13, -10, 8, 20);
  let cx = 46;
  const seg = (s: string, col: string) => { c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.lineJoin = 'round'; c.strokeText(s, cx, 0); c.fillStyle = col; c.fillText(s, cx, 0); cx += c.measureText(s).width; };
  if (tag) seg(`[${tag}] `, '#f5b62a'); seg(`${name}: `, tag ? '#f3d36b' : '#ff6b5e'); seg(msg, '#ffffff');
  c.restore();
}

// ------------------------------------------------------------------ Discord message card (Waz1_XD, screenshot 01)
export interface DiscordGeo { w: number; h: number; hole: [number, number, number, number]; shots: [number, number, number, number] }
export function discordGeo(c: CanvasRenderingContext2D): DiscordGeo {
  c.save(); c.font = `600 30px ${DISCORD_FONT}`; const mw = c.measureText('@CClipz (@aidenas2011)').width + 18;
  c.font = `400 30px ${DISCORD_FONT}`; const tw = c.measureText('you should know how EXACTLY silent aim works').width; c.restore();
  const shotsW = 360 * (430 / 183);
  const w = Math.max(132 + mw + 12 + tw + 36, 132 + shotsW + 36);
  const shots: [number, number, number, number] = [132, 136, 132 + shotsW, 136 + 430];
  const hole: [number, number, number, number] = [132 + (233 - 50) * (430 / 183), 136, 132 + (410 - 50) * (430 / 183), 136 + 430];
  return { w, h: 136 + 430 + 30, hole, shots };
}
export interface CardT { x: number; y: number; s: number; ax: number; ay: number; rot: number }
export const cardToScreen = (T: CardT, px: number, py: number): [number, number] => {
  const dx = (px - T.ax) * T.s, dy = (py - T.ay) * T.s, cs = Math.cos(T.rot), sn = Math.sin(T.rot);
  return [T.x + dx * cs - dy * sn, T.y + dx * sn + dy * cs];
};
export function drawDiscord(c: CanvasRenderingContext2D, G: DiscordGeo, T: CardT, img: CanvasImageSource, opt: { shotAlpha: number; typing: number; time: number; clear?: [number, number, number, number] | null }) {
  c.save();
  c.translate(T.x, T.y); c.rotate(T.rot); c.scale(T.s, T.s); c.translate(-T.ax, -T.ay);
  // card + drop shadow
  c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 40; c.shadowOffsetY = 14;
  c.fillStyle = '#313338'; c.beginPath(); c.roundRect(0, 0, G.w, G.h, 14); c.fill();
  c.shadowColor = 'transparent';
  // mention highlight: gold tint + left bar
  c.fillStyle = 'rgba(240,178,50,0.10)'; c.beginPath(); c.roundRect(0, 0, G.w, G.h, 14); c.fill();
  c.fillStyle = '#f0b232'; c.fillRect(0, 10, 5, G.h - 20);
  // avatar (from the screenshot) in a circle
  c.save(); c.beginPath(); c.arc(64, 62, 38, 0, Math.PI * 2); c.clip(); c.drawImage(img, 5, 4, 26, 26, 26, 24, 76, 76); c.restore();
  // name row
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.font = `600 31px ${DISCORD_FONT}`; c.fillStyle = '#c7a2f2'; c.fillText('Waz1_XD', 132, 56); let x = 132 + c.measureText('Waz1_XD').width + 10;
  c.font = `400 25px ${DISCORD_FONT}`; c.fillStyle = '#949ba4'; c.fillText('(@divoc3617)', x, 56); x += c.measureText('(@divoc3617)').width + 14; c.fillText('02:51', x, 56);
  // message row: mention pill + text
  c.font = `600 30px ${DISCORD_FONT}`; const pill = '@CClipz (@aidenas2011)'; const pw = c.measureText(pill).width + 14;
  c.fillStyle = 'rgba(88,101,242,0.32)'; c.beginPath(); c.roundRect(130, 76, pw, 42, 6); c.fill();
  c.fillStyle = '#c9cdfb'; c.fillText(pill, 137, 108);
  c.font = `400 30px ${DISCORD_FONT}`; c.fillStyle = '#f2f3f5'; c.fillText('you should know how EXACTLY silent aim works', 130 + pw + 10, 108);
  // attachments: the real screenshots
  const [sx0, sy0, sx1, sy1] = G.shots;
  c.save(); c.beginPath(); c.roundRect(sx0, sy0, sx1 - sx0, sy1 - sy0, 10); c.clip();
  c.imageSmoothingQuality = 'high'; c.drawImage(img, 50, 39, 360, 183, sx0, sy0, sx1 - sx0, sy1 - sy0);
  c.restore();
  c.restore();
  // the right screenshot becomes a window onto the live clip: clear it (the compositor draws the footage underneath), then lay the
  // still screenshot back over it with shotAlpha so it can dissolve into the moving footage
  if (opt.clear) {
    const [x0, y0, x1, y1] = opt.clear;
    c.clearRect(x0, y0, x1 - x0, y1 - y0);
    if (opt.shotAlpha > 0) { c.save(); c.globalAlpha = opt.shotAlpha; c.drawImage(img, 233, 39, 177, 183, x0, y0, x1 - x0, y1 - y0); c.restore(); }
  }
  // typing indicator under the card
  if (opt.typing > 0) {
    const [tx, ty] = cardToScreen(T, 20, G.h + 46);
    c.save(); c.globalAlpha = opt.typing; c.translate(tx, ty); c.scale(T.s, T.s);
    for (let i = 0; i < 3; i++) { const b = Math.max(0, Math.sin(opt.time * 9 - i * 0.9)); c.fillStyle = `rgba(219,222,225,${0.45 + 0.55 * b})`; c.beginPath(); c.arc(14 + i * 20, -6 - 6 * b, 7, 0, Math.PI * 2); c.fill(); }
    c.font = `700 30px ${DISCORD_FONT}`; c.fillStyle = '#f2f3f5'; c.textBaseline = 'middle'; c.fillText('CClipz', 84, -4);
    const w = c.measureText('CClipz ').width; c.font = `400 30px ${DISCORD_FONT}`; c.fillStyle = '#b5bac1'; c.fillText('is typing...', 84 + w, -4);
    c.restore();
  }
}

// ------------------------------------------------------------------ combat-log lines (typed as each bullet lands)
export interface LogLine { t: number; ts: string; dist: string; hp: string; killed?: boolean }
export function drawLogLines(c: CanvasRenderingContext2D, e: number, lines: LogLine[], until: number) {
  const vis = lines.filter((l) => e >= l.t);
  if (!vis.length || e > until) return;
  const fade = 1 - clamp01((e - (until - 0.06)) / 0.06);
  c.save(); c.globalAlpha = fade;
  const x = 70, y0 = 585, lh = 70;
  c.fillStyle = 'rgba(8,10,12,0.66)'; c.fillRect(40, y0 - 48, 1840, lh * vis.length + 26);
  c.font = `700 40px ${HUD_FONT}`; c.textBaseline = 'middle'; c.textAlign = 'left';
  vis.forEach((l, i) => {
    const lt = e - l.t, y = y0 + i * lh;
    const parts: [string, string][] = [[`[21:54:${l.ts}] `, '#9aa3ad'], ['YOU HIT ', '#ffffff'], ['Rook ', '#ffffff'],
      ['(LIMB: Head) ', '#ffd23f'], [`(DISTANCE: ${l.dist}) `, '#ffffff'], [`(NEW HEALTH: ${l.hp}`, '#ffffff'], [l.killed ? ' KILLED)' : ')', l.killed ? '#ff3b30' : '#ffffff']];
    const total = parts.reduce((s, p) => s + p[0].length, 0);
    let shown = Math.floor(total * clamp01(lt / (5 * F)));
    let cx = x + 30 * Math.exp(-lt / 0.05);
    for (const [s, col] of parts) {
      if (shown <= 0) break; const txt = s.slice(0, shown); shown -= s.length;
      c.lineWidth = 7; c.strokeStyle = 'rgba(0,0,0,0.9)'; c.strokeText(txt, cx, y); c.fillStyle = col; c.fillText(txt, cx, y); cx += c.measureText(txt).width;
    }
    if (lt < 0.08) { c.fillStyle = `rgba(255,255,255,${0.35 * (1 - lt / 0.08)})`; c.fillRect(40, y - lh / 2, 1840, lh); }
  });
  c.restore();
}

// ------------------------------------------------------------------ boxes over the real console text (positions in source pixels)
export function drawBoxes(c: CanvasRenderingContext2D, e: number, boxes: { t: number; r: [number, number, number, number]; col?: string }[], map: (x: number, y: number) => [number, number]) {
  for (const b of boxes) {
    if (e < b.t) continue;
    const k = easeOut((e - b.t) / (6 * F));
    const [ax, ay] = map(b.r[0], b.r[1]), [bx, by] = map(b.r[2], b.r[3]);
    const cx = (ax + bx) / 2, cy = (ay + by) / 2, w = (bx - ax) * (1.25 - 0.25 * k) + 16, h = (by - ay) * (1.25 - 0.25 * k) + 14;
    c.save(); c.globalAlpha = k; c.strokeStyle = b.col ?? '#ff3b30'; c.lineWidth = 6; c.shadowColor = 'rgba(255,40,30,0.8)'; c.shadowBlur = 18;
    c.beginPath(); c.roundRect(cx - w / 2, cy - h / 2, w, h, 8); c.stroke(); c.restore();
  }
}

// ------------------------------------------------------------------ receipt stamp
export function drawStamp(c: CanvasRenderingContext2D, e: number, t0: number, t1: number) {
  if (e < t0 || e > t1) return;
  const lt = e - t0, k = backOut(lt / (8 * F));
  c.save(); c.translate(960, 470); c.rotate(-0.05); c.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(-640, -150, 1280, 300);
  c.font = `800 150px ${HUD_FONT}`; outlined(c, '3 HEADSHOTS', 0, -42, '#ffffff', '#000000', 16);
  c.font = `800 74px ${HUD_FONT}`; outlined(c, '312 STUDS  ·  0.234 s', 0, 88, '#ffd23f', '#000000', 12);
  c.restore();
}

// ------------------------------------------------------------------ generic console lines (log receipts). Each part: [text, colour]
export interface LogRow { t: number; parts: [string, string][]; bad?: boolean }
export function drawRows(c: CanvasRenderingContext2D, e: number, rows: LogRow[], until: number, y0 = 585, px = 40) {
  const vis = rows.filter((l) => e >= l.t);
  if (!vis.length || e > until) return;
  const fade = 1 - clamp01((e - (until - 0.06)) / 0.06), lh = px * 1.72;
  c.save(); c.globalAlpha = fade;
  c.fillStyle = 'rgba(8,10,12,0.3)'; c.fillRect(40, y0 - lh * 0.7, 1840, lh * vis.length + lh * 0.4);
  c.font = `700 ${px}px ${HUD_FONT}`; c.textBaseline = 'middle'; c.textAlign = 'left';
  vis.forEach((l, i) => {
    const lt = e - l.t, y = y0 + i * lh;
    const total = l.parts.reduce((s, p) => s + p[0].length, 0);
    let shown = Math.floor(total * clamp01(lt / (5 * F))), cx = 70 + 30 * Math.exp(-lt / 0.05);
    for (const [s, col] of l.parts) {
      if (shown <= 0) break; const txt = s.slice(0, shown); shown -= s.length;
      c.lineWidth = 7; c.strokeStyle = 'rgba(0,0,0,0.9)'; c.lineJoin = 'round'; c.strokeText(txt, cx, y); c.fillStyle = col; c.fillText(txt, cx, y); cx += c.measureText(txt).width;
    }
    if (lt < 0.08) { c.fillStyle = l.bad ? `rgba(255,40,30,${0.45 * (1 - lt / 0.08)})` : `rgba(255,255,255,${0.35 * (1 - lt / 0.08)})`; c.fillRect(40, y - lh / 2, 1840, lh); }
  });
  c.restore();
}

// ------------------------------------------------------------------ Discord text message (X_SayanTheGreat, screenshot 02), wrapped, with a highlight sweep
export function drawDiscordText(c: CanvasRenderingContext2D, e: number, t0: number, t1: number, hlT: number, avatar: CanvasImageSource) {
  if (e < t0 || e > t1) return;
  const lt = e - t0, k = 1 - Math.exp(-lt / 0.055), out = easeIn((e - (t1 - 0.2)) / 0.2);
  const W = 1500, msg = ["Even my friend told me that you're a hacker using tools like ", 'No Recoil', ' and a lot of other stuff — I already know everything about admin.'];
  const push = (1.18 - 0.18 * k) * (1 + 0.035 * lt) * (1 + 1.5 * out);
  c.save(); c.translate(960, 520 - 60 * out - 6 * lt); c.scale(push, push); c.rotate(0.03 * (1 - k) - 0.004 * lt); c.globalAlpha = 1 - out;
  c.font = `400 40px ${DISCORD_FONT}`;
  // wrap the three runs into lines of max width
  const words: [string, boolean][] = [];
  msg.forEach((s, i) => s.split(/(\s+)/).forEach((w) => { if (w) words.push([w, i === 1]); }));
  const lines: [string, boolean][][] = [[]]; let lw = 0;
  for (const w of words) { const ww = c.measureText(w[0]).width; if (lw + ww > W - 190 && w[0].trim()) { lines.push([]); lw = 0; if (!w[0].trim()) continue; } lines[lines.length - 1]!.push(w); lw += ww; }
  const H = 120 + lines.length * 56;
  c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 40; c.shadowOffsetY = 14;
  c.fillStyle = '#313338'; c.beginPath(); c.roundRect(-W / 2, -H / 2, W, H, 16); c.fill(); c.shadowColor = 'transparent';
  c.save(); c.beginPath(); c.arc(-W / 2 + 70, -H / 2 + 70, 40, 0, Math.PI * 2); c.clip(); c.drawImage(avatar, 6, 22, 24, 24, -W / 2 + 30, -H / 2 + 30, 80, 80); c.restore();
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.font = `600 36px ${DISCORD_FONT}`; c.fillStyle = '#6dc8f2'; c.fillText('X_SayanTheGreat', -W / 2 + 140, -H / 2 + 62);
  const nw = c.measureText('X_SayanTheGreat').width; c.font = `400 28px ${DISCORD_FONT}`; c.fillStyle = '#949ba4'; c.fillText('(@SAYANMOLPYUU)   10:32', -W / 2 + 150 + nw, -H / 2 + 62);
  c.font = `400 40px ${DISCORD_FONT}`;
  const hk = clamp01((e - hlT) / (8 * F));
  lines.forEach((ln, i) => {
    let x = -W / 2 + 140; const y = -H / 2 + 120 + i * 56;
    for (const [w, hl] of ln) {
      const ww = c.measureText(w).width;
      if (hl && hk > 0 && w.trim()) { c.fillStyle = 'rgba(255,210,63,0.92)'; c.fillRect(x - 4, y - 38, (ww + 8) * hk, 50); }
      c.fillStyle = hl && hk > 0.5 ? '#14161a' : '#f2f3f5'; c.fillText(w, x, y); x += ww;
    }
  });
  c.restore();
}

// ------------------------------------------------------------------ killfeed lens frame (the magnified real killfeed, drawn by the compositor inside)
export function drawLensFrame(c: CanvasRenderingContext2D, r: [number, number, number, number], k: number, tag: string) {
  if (k <= 0) return;
  const [x0, y0, x1, y1] = r;
  c.save(); c.globalAlpha = Math.min(1, k * 1.4);
  c.strokeStyle = 'rgba(20,20,22,0.9)'; c.lineWidth = 8; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = 'rgb(78,154,19)'; c.fillRect(x0 - 4, y1 + 4, (x1 - x0 + 8) * Math.min(1, k * 1.2), 7);
  c.font = `600 30px ${HUD_FONT}`; const tw = c.measureText(tag).width + 40;
  c.fillStyle = 'rgba(36,36,40,0.9)'; c.fillRect(x0 - 4, y0 - 58, tw + 66, 50); c.fillStyle = 'rgba(72,74,78,0.95)'; c.fillRect(x0 - 4, y0 - 58, 62, 50);
  c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 30px ${HUD_FONT}`; c.fillText('+1', x0 + 27, y0 - 32);
  c.textAlign = 'left'; c.font = `600 30px ${HUD_FONT}`; c.fillText(tag, x0 + 78, y0 - 32);
  c.restore();
}

// ------------------------------------------------------------------ generic stamp (two lines)
export function drawStamp2(c: CanvasRenderingContext2D, e: number, t0: number, t1: number, big: string, small: string, y = 470) {
  if (e < t0 || e > t1) return;
  const k = backOut((e - t0) / (8 * F)), out = easeIn((e - (t1 - 0.15)) / 0.15);
  c.save(); c.globalAlpha = 1 - out; c.translate(960, y); c.rotate(-0.05); c.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 150px ${HUD_FONT}`;
  const w = Math.max(c.measureText(big).width, 900) + 120;
  c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(-w / 2, -150, w, 300);
  outlined(c, big, 0, -42, '#ffffff', '#000000', 16);
  c.font = `800 74px ${HUD_FONT}`; outlined(c, small, 0, 88, '#ffd23f', '#000000', 12);
  c.restore();
}

// ------------------------------------------------------------------ outro credit
export function drawCredit(c: CanvasRenderingContext2D, e: number, t0: number) {
  if (e < t0) return;
  const lt = e - t0, k = easeOut(lt / 0.5);
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.globalAlpha = k;
  c.font = `600 34px ${HUD_FONT}`; (c as unknown as { letterSpacing: string }).letterSpacing = `${18 - 8 * k}px`;
  c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillText('EDIT BY', 960, 842);
  c.font = `800 76px ${HUD_FONT}`; (c as unknown as { letterSpacing: string }).letterSpacing = `${30 - 18 * k}px`;
  outlined(c, 'LEGIT / VIO', 960, 914, '#ffffff', 'rgba(0,0,0,0.85)', 10);
  c.fillStyle = '#ff3b30'; const w = 520 * easeOut((lt - 0.15) / 0.5); c.fillRect(960 - w / 2, 970, w, 6);
  c.restore();
}

// ------------------------------------------------------------------ Fallen HUD kit (measured from the footage): item-feed rows + health bar
const FEED_BG = 'rgba(36,36,40,0.84)', FEED_CNT = 'rgba(72,74,78,0.92)', FEED_GREEN = 'rgb(78,154,19)';
function feedRow(c: CanvasRenderingContext2D, x: number, y: number, s: number, count: string, label: string, life: number) {
  const h = 54 * s; c.font = `600 ${32 * s}px ${HUD_FONT}`; const lw = c.measureText(label).width;
  c.font = `700 ${32 * s}px ${HUD_FONT}`; const cw = Math.max(86 * s, c.measureText(count).width + 30 * s);
  const w = cw + lw + 40 * s;
  c.fillStyle = FEED_BG; c.fillRect(x, y, w, h);
  c.fillStyle = FEED_CNT; c.fillRect(x, y, cw, h);
  c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.font = `700 ${32 * s}px ${HUD_FONT}`; c.fillText(count, x + cw / 2, y + h / 2 + 1);
  c.textAlign = 'left'; c.font = `600 ${32 * s}px ${HUD_FONT}`; c.fillText(label, x + cw + 20 * s, y + h / 2 + 1);
  c.fillStyle = FEED_GREEN; c.fillRect(x, y + h, w * Math.max(0, 1 - life), 6 * s);
}
/** Fallen's item-feed rows ("+5 Metal Barricade"), sliding in one per 8th note, green pickup timer draining. */
export function drawFeedRows(c: CanvasRenderingContext2D, e: number, t0: number, t1: number, rows: [string, string][], s = 1.6, x = 1060, y = 380) {
  if (e < t0 || e > t1) return;
  const out = easeIn((e - (t1 - 0.12)) / 0.12);
  rows.forEach(([cnt, lab], i) => {
    const ti = t0 + i * 0.165; if (e < ti) return;
    const k = easeOut((e - ti) / (7 * F));
    c.save(); c.globalAlpha = 1 - out; c.translate((1 - k) * 700 + out * 300, 0);
    feedRow(c, x, y + i * 74 * s, s, cnt, lab, (e - ti) / Math.max(0.3, t1 - ti)); c.restore();
  });
}
/** Fallen's bottom health bar, scaled up: drains 100 -> 58.7 -> 17.4 with the hits, then the feed rows land the kill. */
export function drawHealthStamp(c: CanvasRenderingContext2D, e: number, t0: number, t1: number) {
  if (e < t0 || e > t1) return;
  const lt = e - t0, out = easeIn((e - (t1 - 0.12)) / 0.12);
  const hp = lt < 0.05 ? 100 : lt < 0.16 ? 58.7 : 17.4, shake = (lt > 0.05 && lt < 0.12) || (lt > 0.16 && lt < 0.24) ? Math.sin(lt * 120) * 10 : 0;
  c.save(); c.globalAlpha = 1 - out;
  const x = 220 + shake, y = 470, w = 720, h = 70;
  c.fillStyle = 'rgba(20,20,22,0.85)'; c.fillRect(x - 6, y - 6, w + 12, h + 12);
  c.fillStyle = 'rgba(90,20,20,0.9)'; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgb(208,38,38)'; c.fillRect(x, y, w * hp / 100, h);
  if (hp < 20) { c.fillStyle = `rgba(255,255,255,${0.25 * (0.5 + 0.5 * Math.sin(lt * 18))})`; c.fillRect(x, y, w * hp / 100, h); }
  c.font = `700 52px ${HUD_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; c.fillText(hp >= 100 ? '100' : String(Math.floor(hp)), x + w / 2, y + h / 2 + 2);
  c.font = `700 30px ${HUD_FONT}`; c.textAlign = 'left'; c.fillStyle = '#ff5a4f'; c.fillText(hp < 20 ? 'BLEEDING  ·  IN COMBAT' : 'IN COMBAT', x, y + h + 36);
  c.restore();
  drawFeedRows(c, e, t0 + 0.33, t1, [['+1', 'Kill  ·  dontrage'], ['+3', 'Headshots'], ['0.235', 'Seconds']], 1.55, 1060, 400);
}


// ------------------------------------------------------------------ the user's real accusation screenshots (v5): drawn as-is, scaled up
export type Crop = [number, number, number, number];
/** Draws one screenshot (or several crops of it stacked) with its own background, popping in and fading out. */
export function drawAcc(c: CanvasRenderingContext2D, img: HTMLImageElement, e: number, t0: number, t1: number, x: number, y: number, s: number, crops?: Crop[], rot = 0) {
  if (e < t0 || e > t1) return;
  const cs: Crop[] = crops ?? [[0, 0, img.naturalWidth, img.naturalHeight]];
  const w = Math.max(...cs.map((q) => q[2])), h = cs.reduce((a, q) => a + q[3], 0);
  const k = backOut((e - t0) / (7 * F)), fade = 1 - clamp01((e - (t1 - 0.12)) / 0.12), lt = e - t0;
  c.save(); c.globalAlpha = fade; c.translate(x, y); c.rotate(rot); const sc = s * (0.86 + 0.14 * k) * (1 + 0.012 * lt); c.scale(sc, sc);
  c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 30 / s; c.shadowOffsetY = 8 / s;
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.shadowColor = 'transparent';
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  let yy = 0; for (const [sx, sy, sw, sh] of cs) { c.drawImage(img, sx, sy, sw, sh, 0, yy, sw, sh); yy += sh; }
  c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1.5 / s; c.strokeRect(0, 0, w, h);
  c.restore();
}
/** Waz1's real Discord screenshot as the card (the right attachment becomes the window onto the live clip). */
export function imageGeo(img: HTMLImageElement): DiscordGeo {
  return { w: img.naturalWidth, h: img.naturalHeight, hole: [233, 39, 410, 222], shots: [50, 39, 410, 222] };
}
export function drawImageCard(c: CanvasRenderingContext2D, G: DiscordGeo, T: CardT, img: HTMLImageElement, opt: { shotAlpha: number; typing: number; time: number; clear?: [number, number, number, number] | null }) {
  c.save();
  c.translate(T.x, T.y); c.rotate(T.rot); c.scale(T.s, T.s); c.translate(-T.ax, -T.ay);
  c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 40 / T.s; c.shadowOffsetY = 12 / T.s; c.fillStyle = '#000'; c.fillRect(0, 0, G.w, G.h); c.shadowColor = 'transparent';
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0);
  c.restore();
  if (opt.clear) {
    const [x0, y0, x1, y1] = opt.clear;
    c.clearRect(x0, y0, x1 - x0, y1 - y0);
    if (opt.shotAlpha > 0) { c.save(); c.globalAlpha = opt.shotAlpha; c.imageSmoothingQuality = 'high'; c.drawImage(img, 233, 39, 177, 183, x0, y0, x1 - x0, y1 - y0); c.restore(); }
  }
  if (opt.typing > 0) {
    const [tx, ty] = cardToScreen(T, 10, G.h + 20);
    c.save(); c.globalAlpha = opt.typing; c.translate(tx, ty); c.scale(1.6, 1.6);
    for (let i = 0; i < 3; i++) { const b = Math.max(0, Math.sin(opt.time * 9 - i * 0.9)); c.fillStyle = `rgba(219,222,225,${0.45 + 0.55 * b})`; c.beginPath(); c.arc(14 + i * 20, -6 - 6 * b, 7, 0, Math.PI * 2); c.fill(); }
    c.font = `700 30px ${DISCORD_FONT}`; c.fillStyle = '#f2f3f5'; c.textBaseline = 'middle'; c.fillText('CClipz', 84, -4);
    const w = c.measureText('CClipz ').width; c.font = `400 30px ${DISCORD_FONT}`; c.fillStyle = '#b5bac1'; c.fillText('is typing...', 84 + w, -4);
    c.restore();
  }
}

/** A real killfeed line slammed in big on the kill frame over the live clip (Fallen killfeed colours, extruded), gone in ~0.7 s. */
export function drawKillLine(c: CanvasRenderingContext2D, e: number, t0: number, name: string, studs: string, y = 800) {
  const lt = e - t0; if (lt < 0 || lt > 0.75) return;
  const k = backOut(lt / (6 * F)), out = easeIn((lt - 0.55) / 0.2), sc = (1.25 - 0.25 * k) * (1 - 0.1 * out);
  const segs: [string, string][] = [['SYSTEM: ', '#ff3b30'], ['CClipz', '#ff3b30'], [' KILLED ', '#ffffff'], [name, '#3d7bff'], [` (${studs} STUDS, HIT HEAD)`, '#ffffff']];
  c.save(); c.globalAlpha = 1 - out; c.font = `800 54px ${HUD_FONT}`; c.textBaseline = 'middle';
  const w = segs.reduce((a, [s]) => a + c.measureText(s).width, 0);
  c.translate(960, y); c.rotate(-0.03); c.scale(sc, sc); c.translate(-w / 2, 0);
  for (let d = 8; d >= 0; d -= 2) { let x = 0; for (const [s, col] of segs) { c.fillStyle = d > 0 ? 'rgba(10,10,14,0.7)' : col; if (d === 0) { c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.9)'; c.strokeText(s, x, 0); } c.fillText(s, x + d * 0.8, d); x += c.measureText(s).width; } }
  c.restore();
}
