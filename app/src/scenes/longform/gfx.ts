// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Motion-graphics components for the long-form video ("I tried making edits with just an AI"), drawn into the 1920x1080 2D layer.
// Every component takes a local progress / time so it can slam in, live, and get out on cue.
export const FONT = (w: 700 | 900, px: number) => `${w} ${px}px "Archivo-1125-${w}", "Archivo-w1125-${w}", Impact, sans-serif`;
export const MONO = (px: number) => `${px}px Consolas, "Cascadia Mono", monospace`;
export const C = { ink: '#0b0b10', paper: '#f4f1ea', yellow: '#ffd84a', pink: '#ff4fb8', cyan: '#4fe3ff', red: '#ff3b4e', dim: 'rgba(244,241,234,0.55)', panel: 'rgba(14,14,20,0.86)' };
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeIn = (x: number) => Math.pow(clamp01(x), 3);
export const back = (x: number) => { const t = clamp01(x), s = 1.70158; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };
/** In/out envelope for a cue living in [t0,t1]: 0→1 over `a` s, holds, 1→0 over `b` s. */
export const env = (t: number, t0: number, t1: number, a = 0.18, b = 0.16) => clamp01((t - t0) / a) * clamp01((t1 - t) / b);

export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function spaced(c: CanvasRenderingContext2D, px: number) { (c as unknown as { letterSpacing: string }).letterSpacing = `${px}px`; }

/** Big kinetic slam: scales down from 1.35 with a back ease, slight skew, drop shadow, optional highlight word. */
/** Set by big slams so the captions step aside instead of repeating the same words underneath. */
export const HERO = { on: false };
export function slam(c: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, t: number, t0: number, t1: number, o: { col?: string; hi?: string; hiCol?: string; align?: CanvasTextAlign; sub?: string } = {}) {
  const k = env(t, t0, t1, 0.12, 0.14); if (k <= 0) return; if (px >= 130 && k > 0.3) HERO.on = true;
  const e = (t - t0) / 0.22; const s = 1 + 0.35 * (1 - back(e));
  c.save(); c.globalAlpha = k; c.translate(x, y); c.scale(s, s); c.transform(1, 0, -0.08, 1, 0, 0);
  c.font = FONT(900, px); c.textAlign = o.align ?? 'center'; c.textBaseline = 'middle'; spaced(c, px * 0.02);
  c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillText(text, px * 0.04, px * 0.06);
  if (o.hi && text.includes(o.hi)) {
    const [a, b] = text.split(o.hi); const wa = c.measureText(a!).width, wh = c.measureText(o.hi).width, W = c.measureText(text).width;
    const x0 = (o.align ?? 'center') === 'center' ? -W / 2 : 0; c.textAlign = 'left';
    c.fillStyle = o.col ?? C.paper; c.fillText(a!, x0, 0); c.fillStyle = o.hiCol ?? C.yellow; c.fillText(o.hi, x0 + wa, 0); c.fillStyle = o.col ?? C.paper; c.fillText(b!, x0 + wa + wh, 0);
  } else { c.fillStyle = o.col ?? C.paper; c.fillText(text, 0, 0); }
  if (o.sub) { c.font = FONT(700, px * 0.28); spaced(c, px * 0.05); c.fillStyle = C.dim; c.textAlign = 'center'; c.fillText(o.sub, 0, px * 0.78); }
  c.restore();
}

/** Word-by-word captions: the current phrase sits low centre, the spoken word pops yellow. */
export function captions(c: CanvasRenderingContext2D, vo: number, words: [number, number, string][], phrases: number[][], o: { y?: number; hide?: boolean } = {}) {
  if (o.hide || HERO.on) return;
  const p = phrases.find((ph) => vo >= words[ph[0]!]![0] - 0.08 && vo <= words[ph[ph.length - 1]!]![1] + 0.25); if (!p) return;
  const y = o.y ?? 930, px = 54;
  c.save(); c.font = FONT(900, px); c.textBaseline = 'middle'; spaced(c, 1);
  const toks = p.map((i) => words[i]![2].toUpperCase());
  const gap = c.measureText(' ').width * 1.9; const ww = toks.map((w) => c.measureText(w).width); const W = ww.reduce((a, b) => a + b, 0) + gap * (toks.length - 1);
  let x = 960 - W / 2;
  p.forEach((i, j) => {
    const [a] = words[i]!; const on = vo >= a - 0.04; const cur = on && (j === p.length - 1 || vo < words[p[j + 1]!]![0] - 0.04);
    const pop = cur ? 1 + 0.07 * Math.exp(-(vo - a) / 0.08) : 1;
    c.save(); c.translate(x + ww[j]! / 2, y); c.scale(pop, pop);
    c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.strokeText(toks[j]!, 0, 0);
    c.fillStyle = cur ? C.yellow : on ? C.paper : 'rgba(244,241,234,0.35)'; c.fillText(toks[j]!, 0, 0); c.restore();
    x += ww[j]! + gap;
  });
  c.restore();
}

/** Section / round card: big number + title + subtitle, wipes in with a bar. */
export function card(c: CanvasRenderingContext2D, t: number, t0: number, t1: number, num: string, title: string, sub: string, accent = C.yellow) {
  const k = env(t, t0, t1, 0.2, 0.2); if (k <= 0) return; const e = easeOut((t - t0) / 0.35);
  c.save(); c.globalAlpha = k;
  c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, 0, 1920, 1080);
  c.fillStyle = accent; c.fillRect(960 - 520 * e, 610, 1040 * e, 8);
  c.font = FONT(900, 70); c.textAlign = 'center'; c.textBaseline = 'middle'; spaced(c, 12); c.fillStyle = accent; c.fillText(num, 960, 380);
  c.font = FONT(900, 150); spaced(c, 4); c.fillStyle = C.paper; c.save(); c.translate(960, 505); c.scale(1 + 0.2 * (1 - e), 1 + 0.2 * (1 - e)); c.fillText(title, 0, 0); c.restore();
  c.font = FONT(700, 40); spaced(c, 6); c.fillStyle = C.dim; c.fillText(sub, 960, 680);
  c.restore();
}

/** Speech-bubble quote (real feedback), pops in with a back ease. */
export function bubble(c: CanvasRenderingContext2D, x: number, y: number, text: string, t: number, t0: number, t1: number, o: { col?: string; who?: string; w?: number } = {}) {
  const k = env(t, t0, t1, 0.12, 0.2); if (k <= 0) return; const s = back((t - t0) / 0.25);
  c.save(); c.globalAlpha = k; c.translate(x, y); c.scale(s, s);
  c.font = FONT(700, 34); const lines = wrap(c, text, o.w ?? 560); const h = 34 + lines.length * 44 + (o.who ? 34 : 0), w = Math.min(o.w ?? 560, Math.max(...lines.map((l) => c.measureText(l).width))) + 56;
  c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, 8, 10, w, h, 26); c.fill();
  c.fillStyle = o.col ?? C.paper; rr(c, 0, 0, w, h, 26); c.fill();
  c.beginPath(); c.moveTo(36, h - 2); c.lineTo(24, h + 26); c.lineTo(70, h - 2); c.fill();
  c.fillStyle = C.ink; c.textBaseline = 'top'; c.textAlign = 'left';
  if (o.who) { c.font = FONT(900, 22); spaced(c, 3); c.fillStyle = 'rgba(11,11,16,0.55)'; c.fillText(o.who, 28, 20); spaced(c, 0); }
  c.font = FONT(700, 34); c.fillStyle = C.ink; lines.forEach((l, i) => c.fillText(l, 28, (o.who ? 52 : 22) + i * 44));
  c.restore();
}
export function wrap(c: CanvasRenderingContext2D, text: string, w: number) {
  const out: string[] = []; let line = '';
  for (const word of text.split(' ')) { const t = line ? line + ' ' + word : word; if (c.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }
  if (line) out.push(line); return out;
}

/** A stamp ("v1", "AI SLOP") slammed at an angle. */
export function stamp(c: CanvasRenderingContext2D, x: number, y: number, text: string, t: number, t0: number, t1: number, col = C.red, px = 90, rot = -0.12) {
  const k = env(t, t0, t1, 0.06, 0.15); if (k <= 0) return; const s = 1 + 1.2 * Math.exp(-(t - t0) / 0.05);
  c.save(); c.globalAlpha = k; c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.font = FONT(900, px); c.textAlign = 'center'; c.textBaseline = 'middle'; spaced(c, px * 0.06);
  const w = c.measureText(text).width + px * 0.6, h = px * 1.15;
  c.lineWidth = px * 0.09; c.strokeStyle = col; rr(c, -w / 2, -h / 2, w, h, px * 0.12); c.stroke();
  c.fillStyle = col; c.fillText(text, 0, px * 0.04);
  c.restore();
}

/** Code editor panel with real code, typed on line by line, syntax-tinted. */
export function codePanel(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lines: string[], t: number, t0: number, t1: number, title = 'sv4.ts') {
  const k = env(t, t0, t1, 0.2, 0.2); if (k <= 0) return; const e = easeOut((t - t0) / 0.4);
  c.save(); c.globalAlpha = k; c.translate(x, y + 40 * (1 - e));
  c.fillStyle = 'rgba(0,0,0,0.45)'; rr(c, 12, 16, w, h, 18); c.fill();
  c.fillStyle = '#12131a'; rr(c, 0, 0, w, h, 18); c.fill(); c.fillStyle = '#1b1d27'; rr(c, 0, 0, w, 52, 18); c.fill(); c.fillRect(0, 34, w, 18);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(28 + i * 26, 26, 8, 0, 7); c.fill(); });
  c.font = MONO(22); c.fillStyle = C.dim; c.textBaseline = 'middle'; c.fillText(title, 120, 27);
  c.save(); rr(c, 0, 52, w, h - 52, 0); c.clip();
  const typed = (t - t0) * 70; let chars = 0; const lh = 31;
  const scroll = Math.max(0, lines.length * lh - (h - 80)) * clamp01((t - t0 - 1.2) / Math.max(1, t1 - t0 - 1.5));
  lines.forEach((ln, i) => {
    const yy = 80 + i * lh - scroll; if (yy < 40 || yy > h + 20) { chars += ln.length; return; }
    const vis = Math.max(0, Math.min(ln.length, typed - chars)); chars += ln.length; if (vis <= 0) return;
    c.fillStyle = 'rgba(244,241,234,0.25)'; c.font = MONO(20); c.fillText(String(i + 1).padStart(3), 14, yy);
    c.font = MONO(22); tint(c, ln.slice(0, Math.floor(vis)), 70, yy);
  });
  c.restore(); c.restore();
}
function tint(c: CanvasRenderingContext2D, s: string, x: number, y: number) {
  const re = /(\/\/.*$|'[^']*'|"[^"]*"|\b(?:const|let|function|return|if|else|for|new|export|import|from|true|false)\b|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*(?=\()|\S)/g;
  let m: RegExpExecArray | null, last = 0;
  while ((m = re.exec(s))) {
    const pre = s.slice(last, m.index); if (pre) { c.fillStyle = '#d6d6e0'; c.fillText(pre, x, y); x += c.measureText(pre).width; }
    const tok = m[0];
    c.fillStyle = tok.startsWith('//') ? '#6b7089' : /^['"]/.test(tok) ? '#9be37d' : /^(const|let|function|return|if|else|for|new|export|import|from|true|false)$/.test(tok) ? '#ff7ab6' : /^\d/.test(tok) ? '#ffc66d' : /\w/.test(tok) && s[m.index + tok.length] === '(' ? '#6fd3ff' : '#d6d6e0';
    c.fillText(tok, x, y); x += c.measureText(tok).width; last = m.index + tok.length;
  }
  const rest = s.slice(last); if (rest) { c.fillStyle = '#d6d6e0'; c.fillText(rest, x, y); }
}

/** Devin-style agent session recreated: user prompts, agent replies, tool calls; messages appear at their times. */
export interface Msg { at: number; who: 'you' | 'devin' | 'tool'; text: string }
export function chatPanel(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, msgs: Msg[], t: number, t0: number, t1: number) {
  const k = env(t, t0, t1, 0.25, 0.2); if (k <= 0) return; const e = easeOut((t - t0) / 0.4);
  c.save(); c.globalAlpha = k; c.translate(x + 60 * (1 - e), y);
  c.fillStyle = 'rgba(0,0,0,0.5)'; rr(c, 14, 18, w, h, 20); c.fill();
  c.fillStyle = '#0f1016'; rr(c, 0, 0, w, h, 20); c.fill();
  c.fillStyle = '#171923'; rr(c, 0, 0, w, 58, 20); c.fill(); c.fillRect(0, 38, w, 20);
  c.font = FONT(900, 26); c.fillStyle = C.paper; c.textBaseline = 'middle'; spaced(c, 3); c.fillText('DEVIN', 28, 30); spaced(c, 0);
  c.font = MONO(18); c.fillStyle = '#7d8199'; c.fillText('session · fx studio · opus 5.5', 132, 31);
  c.save(); rr(c, 0, 58, w, h - 58, 0); c.clip();
  // lay out bottom-up from the newest visible message
  const vis = msgs.filter((m) => t >= m.at);
  let yy = h - 24;
  for (let i = vis.length - 1; i >= 0 && yy > 70; i--) {
    const m = vis[i]!; const age = t - m.at; const a = clamp01(age / 0.15);
    c.font = m.who === 'tool' ? MONO(21) : FONT(700, 27);
    const lines = wrap(c, m.who === 'tool' ? '▸ ' + m.text : m.text, w - 150); const bh = lines.length * (m.who === 'tool' ? 28 : 36) + (m.who === 'tool' ? 18 : 30);
    yy -= bh; const bx = m.who === 'you' ? w - 40 - Math.max(...lines.map((l) => c.measureText(l).width)) - 40 : 28;
    c.globalAlpha = k * a;
    if (m.who === 'you') { c.fillStyle = '#2b3dff'; rr(c, bx, yy, w - 40 - bx, bh - 8, 16); c.fill(); c.fillStyle = '#fff'; }
    else if (m.who === 'devin') { c.fillStyle = '#1d2030'; rr(c, bx, yy, w - 150, bh - 8, 16); c.fill(); c.fillStyle = C.paper; }
    else c.fillStyle = '#8fd19e';
    c.textBaseline = 'top'; lines.forEach((l, j) => c.fillText(l, bx + 20, yy + (m.who === 'tool' ? 6 : 14) + j * (m.who === 'tool' ? 28 : 36)));
    yy -= 14;
  }
  c.restore(); c.restore();
}

/** Simple bar chart (value per label), bars grow in. */
export function bars(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, items: { label: string; v: number; col: string }[], vmax: number, t: number, t0: number, t1: number, unit = '') {
  const k = env(t, t0, t1, 0.2, 0.2); if (k <= 0) return;
  c.save(); c.globalAlpha = k; c.translate(x, y);
  const bw = w / items.length;
  items.forEach((it, i) => {
    const g = easeOut((t - t0 - 0.15 * i) / 0.6); const bh = h * (it.v / vmax) * g;
    c.fillStyle = it.col; rr(c, i * bw + bw * 0.18, h - bh, bw * 0.64, bh, 10); c.fill();
    c.font = FONT(900, 46); c.textAlign = 'center'; c.fillStyle = C.paper; c.textBaseline = 'bottom'; c.fillText((it.v * g).toFixed(1) + unit, i * bw + bw / 2, h - bh - 10);
    c.font = FONT(700, 26); c.textBaseline = 'top'; c.fillStyle = C.dim; wrap(c, it.label, bw * 0.9).forEach((l, j) => c.fillText(l, i * bw + bw / 2, h + 14 + j * 30));
  });
  c.restore();
}

/** Music as numbers: the song's energy envelope with the detected hits, and cut markers snapping onto them. */
export function waveform(c: CanvasRenderingContext2D, rms: number[], fps: number, hits: number[], win: [number, number], t: number, t0: number, t1: number, snap: number) {
  const k = env(t, t0, t1, 0.25, 0.2); if (k <= 0) return;
  const X = (s: number) => 160 + (s - win[0]) / (win[1] - win[0]) * 1600, base = 560;
  c.save(); c.globalAlpha = k;
  const reveal = easeOut((t - t0) / 1.0);
  c.beginPath(); for (let i = Math.floor(win[0] * fps); i < win[1] * fps; i++) { const s = i / fps; if (s > win[0] + (win[1] - win[0]) * reveal) break; const a = (rms[i] ?? 0) * 260; c.moveTo(X(s), base - a); c.lineTo(X(s), base + a); }
  c.strokeStyle = 'rgba(79,227,255,0.75)'; c.lineWidth = 2; c.stroke();
  hits.filter((h) => h >= win[0] && h <= win[1]).forEach((h, i) => {
    const on = clamp01((t - t0 - 0.6 - i * 0.05) / 0.2); if (on <= 0) return;
    c.fillStyle = C.yellow; c.globalAlpha = k * on; c.beginPath(); c.arc(X(h), base - 300, 9, 0, 7); c.fill();
    c.font = MONO(20); c.textAlign = 'center'; c.fillStyle = C.paper; c.fillText(h.toFixed(3), X(h), base - 330);
    // a cut marker sliding from the beat grid onto the real hit
    const grid = Math.round(h / 0.5127) * 0.5127; const cx = X(grid + (h - grid) * snap);
    c.globalAlpha = k * on; c.strokeStyle = C.pink; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, base - 270); c.lineTo(cx, base + 270); c.stroke();
  });
  c.restore();
}

/** Labelled callout with a leader line. */
export function callout(c: CanvasRenderingContext2D, x: number, y: number, tx: number, ty: number, text: string, t: number, t0: number, t1: number, col = C.yellow) {
  const k = env(t, t0, t1, 0.15, 0.15); if (k <= 0) return; const e = easeOut((t - t0) / 0.3);
  c.save(); c.globalAlpha = k; c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (tx - x) * e, y + (ty - y) * e); c.stroke();
  c.fillStyle = col; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill();
  c.font = FONT(900, 36); c.textBaseline = 'middle'; c.textAlign = tx < x ? 'right' : 'left'; spaced(c, 2);
  const w = c.measureText(text).width; c.fillStyle = 'rgba(0,0,0,0.7)'; rr(c, tx < x ? tx - w - 30 : tx + 10, ty - 30, w + 30, 60, 10); c.fill();
  c.fillStyle = col; c.fillText(text, tx < x ? tx - 15 : tx + 25, ty + 2);
  c.restore();
}

/** Subscribe button with a cursor click. */
export function subscribe(c: CanvasRenderingContext2D, x: number, y: number, t: number, t0: number, t1: number) {
  const k = env(t, t0, t1, 0.2, 0.2); if (k <= 0) return; const s = back((t - t0) / 0.3);
  const clicked = t - t0 > 0.9;
  c.save(); c.globalAlpha = k; c.translate(x, y); c.scale(s, s);
  c.fillStyle = clicked ? '#3a3a44' : '#ff0033'; rr(c, -190, -50, 380, 100, 50); c.fill();
  c.font = FONT(900, 42); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; spaced(c, 2); c.fillText(clicked ? 'SUBSCRIBED' : 'SUBSCRIBE', 0, 3);
  const ct = clamp01((t - t0 - 0.3) / 0.6); const cx = 260 - 180 * easeOut(ct), cy = 120 - 90 * easeOut(ct); const press = clicked && t - t0 < 1.05 ? 0.85 : 1;
  c.save(); c.translate(cx, cy); c.scale(press, press); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 46); c.lineTo(12, 35); c.lineTo(22, 58); c.lineTo(31, 54); c.lineTo(21, 32); c.lineTo(37, 32); c.closePath(); c.fill(); c.stroke(); c.restore();
  c.restore();
}

/** A phone feed of "AI slop" tiles (our own frames, melted), scrolling; images are pre-distorted canvases. */
export function phoneFeed(c: CanvasRenderingContext2D, tiles: CanvasImageSource[], t: number, t0: number, t1: number) {
  const k = env(t, t0, t1, 0.2, 0.2); if (k <= 0) return; const e = back((t - t0) / 0.35);
  c.save(); c.globalAlpha = k; c.translate(960, 560 + 300 * (1 - e)); c.rotate(-0.05);
  c.fillStyle = '#050507'; rr(c, -230, -440, 460, 880, 56); c.fill(); c.strokeStyle = '#2a2a33'; c.lineWidth = 10; rr(c, -230, -440, 460, 880, 56); c.stroke();
  c.save(); rr(c, -210, -420, 420, 840, 40); c.clip();
  const sc = (t - t0) * 260;
  for (let i = 0; i < 8; i++) { const yy = -420 + i * 300 - (sc % 300) - 300 * Math.floor(sc / 300) % (300 * tiles.length); const img = tiles[(i + Math.floor(sc / 300)) % tiles.length]!; c.drawImage(img, -210, -420 + i * 300 - (sc % 300), 420, 290); void yy; }
  c.restore(); c.restore();
}

