// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Shadow-play chapters for the full video (favourite style from batch 2). One module, many entries:
// project.json picks the chapter with params.part. Recurring cast: the cut-out figure (YOU), the giant
// blurry hand near the lamp (THE BODY), the padlocked door (THE CHILD LOCK).
//   title   : cut-out title letters swing down on strings, a padlock drops in under them
//   breath  : you hold your breath; the clock ticks; the hand presses your back and forces the gasp
//   bladder : you hop in front of an OCCUPIED door; the hand reaches for a valve on your belly
//   sport   : a marionette with a dozen strings tries to kick a ball "manually"; autopilot just kicks
//   gateway : a key with a skull bow fits the padlock; the door opens; the hand pats you on the back
//   end     : the lamp gutters out; a candle relights; WHAT IF? swings in on strings
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { clamp } from '../../engine/util';
import { tau, seg, easeOut, easeIn, handheld, aim, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre, paintLamp, giantHand, drawFigure, GROUND, CW, CH, type Theatre } from '../child_lock_wild/w5_shadowplay';

const INK = 'rgba(24,12,6,0.93)';
const DESIGN: Record<string, number> = { title: 6.5, breath: 7.5, bladder: 7.5, sport: 8.5, gateway: 8.0, end: 6.5, words: 7.5, room: 7.0, cord: 7.5, heart: 8.5, scale: 7.5, planner: 7.5, replay: 8.0, generations: 8.5, fork: 7.5, blink: 6.5, pills: 7.0, passenger: 7.0, readonly: 6.5, checklist: 7.5, diaphragm: 7.0, cephalic: 7.0, lever: 7.0, misfire: 7.0, letterbox: 7.0, thumb: 3.0 };

// ------------------------------------------------------------------ alternate looks (params.look)
// Same choreography, different medium: the cut-outs become chalk, neon tube, cyanotype print, riso ink...
type Look = { bg: (c: CanvasRenderingContext2D, t: number, flick: number) => void; ink: string; blur: string; glow: number; weave: boolean };
const LOOKS: Record<string, Look> = {
  shadow: { bg: (c, t, f) => paintLamp(c, t, f), ink: 'rgba(24,12,6,0.93)', blur: 'blur(1.2px)', glow: 0, weave: true },
  darkroom: { bg: (c, _t, f) => { const g = c.createRadialGradient(640, 320, 30, 640, 360, 760); g.addColorStop(0, `rgb(${235 * f},${40 * f},${24 * f})`); g.addColorStop(1, 'rgb(40,4,2)'); c.fillStyle = g; c.fillRect(0, 0, CW, CH); }, ink: 'rgba(10,0,0,0.95)', blur: 'blur(1px)', glow: 0, weave: true },
  chalk: { bg: (c) => { c.fillStyle = '#1d2a23'; c.fillRect(0, 0, CW, CH); c.fillStyle = 'rgba(255,255,255,0.035)'; for (let i = 0; i < 90; i++) c.fillRect((i * 137) % CW, (i * 71) % CH, 160, 30); }, ink: 'rgba(236,236,226,0.9)', blur: 'blur(0.6px)', glow: 0, weave: false },
  neon: { bg: (c) => { c.fillStyle = '#05060a'; c.fillRect(0, 0, CW, CH); }, ink: 'rgba(90,235,255,1)', blur: 'none', glow: 22, weave: false },
  cyanotype: { bg: (c) => { const g = c.createLinearGradient(0, 0, CW, CH); g.addColorStop(0, '#0d4a86'); g.addColorStop(1, '#072a52'); c.fillStyle = g; c.fillRect(0, 0, CW, CH); }, ink: 'rgba(236,242,248,0.92)', blur: 'blur(0.8px)', glow: 0, weave: true },
  riso: { bg: (c) => { c.fillStyle = '#f1eadc'; c.fillRect(0, 0, CW, CH); }, ink: 'rgba(232,58,128,0.92)', blur: 'none', glow: 0, weave: true },
};
let CUR_LOOK: Look = LOOKS.shadow!;

const ST = new WeakMap<SceneContext, Theatre>();

const STAND = { lean: 0, aU: 0.15, aF: -0.2, bU: -0.1, bF: -0.2, walk: 0, head: 0 };

function swing(t: number, t0: number, amp = 0.5) {
  const d = t - t0;
  return d < 0 ? amp : amp * Math.cos(d * 7) * Math.exp(-d * 2.4);
}

/** A cut-out letter hanging from a string (pivot at the string's top). */
function hanging(c: CanvasRenderingContext2D, ch: string, x: number, yTop: number, len: number, ang: number, px: number) {
  c.save();
  c.translate(x, yTop);
  c.rotate(ang);
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, len);
  c.stroke();
  c.font = fontCss('Archivo-1125-900', px);
  c.textAlign = 'center';
  c.textBaseline = 'top';
  c.fillText(ch, 0, len);
  c.restore();
}

function letters(c: CanvasRenderingContext2D, t: number, text: string, cx: number, yTop: number, px: number, t0: number, stagger: number, len: number) {
  c.font = fontCss('Archivo-1125-900', px);
  const w = c.measureText(text).width;
  let x = cx - w / 2;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    const cw = c.measureText(ch).width;
    const ti = t0 + i * stagger;
    const drop = easeOut(t, ti, ti + 0.45, 3);
    if (ch !== ' ' && drop > 0) hanging(c, ch, x + cw / 2, yTop - (1 - drop) * 400, len + 10 * Math.sin(i * 1.7), swing(t, ti + 0.4, 0.35 * (i % 2 ? 1 : -1)), px);
    x += cw;
  }
}

function padlock(c: CanvasRenderingContext2D, x: number, y: number, s: number, open: number, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.lineWidth = 11;
  c.beginPath();
  c.arc(-11 * 0, -8 - 18 * open, 22, Math.PI, open > 0.5 ? Math.PI * 1.6 : 0);
  c.stroke();
  c.fillRect(-32, -8, 64, 54);
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.arc(0, 12, 6, 0, Math.PI * 2); c.fill(); c.fillRect(-2.5, 14, 5, 16);
  c.restore();
  c.restore();
}

function door(c: CanvasRenderingContext2D, x: number, open = 0) {
  // open: the leaf rotates away, its shadow narrows and the doorway fills with lamp light
  const w = 140 * (1 - 0.8 * open);
  c.beginPath();
  c.moveTo(x, GROUND); c.lineTo(x, GROUND - 260); c.quadraticCurveTo(x + w / 2, GROUND - 330 + 40 * open, x + w, GROUND - 260); c.lineTo(x + w, GROUND); c.closePath();
  c.fill();
  c.fillRect(x - 30, GROUND - 4, 210, 8);
  if (open > 0) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = `rgba(255,230,170,${0.55 * open})`;
    c.fillRect(x + w, GROUND - 270, 140 - w + 2, 270);
    c.restore();
  }
}

function clock(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
  c.lineWidth = 6;
  c.beginPath(); c.arc(x, y, 34, 0, Math.PI * 2); c.stroke();
  const a = Math.floor(t * 2) * (Math.PI / 30);
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * 28, y - Math.cos(a) * 28); c.stroke();
  c.lineWidth = 5;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y - 10); c.stroke();
}

function puff(c: CanvasRenderingContext2D, x: number, y: number, k: number) {
  if (k <= 0 || k >= 1) return;
  c.save();
  c.filter = 'blur(6px)';
  c.globalAlpha = 0.5 * (1 - k);
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.arc(x + k * 160 + i * 18, y - k * 40 + Math.sin(i * 2.1) * 14, 12 + k * 30 + i * 3, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}


/** A speech balloon cut from card; the text is cut out so the lamp shines through. Shatters on impact. */
function balloon(c: CanvasRenderingContext2D, x: number, y: number, text: string, k: number, shatter: number, seed: number) {
  c.font = fontCss('Archivo-1125-900', 26);
  const w = c.measureText(text).width + 36, h = 48;
  if (shatter <= 0) {
    c.save();
    c.translate(x, y);
    c.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, 22);
    c.moveTo(-w / 2 + 18, h / 2 - 4); c.lineTo(-w / 2 + 6, h / 2 + 16); c.lineTo(-w / 2 + 34, h / 2 - 4);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 0, 2);
    c.restore();
    return;
  }
  for (let i = 0; i < 7; i++) {
    const a = seed * 3.1 + i * 0.9;
    const sx = x + Math.cos(a) * 30 * shatter - 40 * shatter, sy = y + Math.sin(a) * 20 * shatter + 420 * shatter * shatter;
    c.save();
    c.translate(sx, Math.min(GROUND - 6, sy));
    c.rotate(a + shatter * 6);
    c.beginPath(); c.moveTo(-14, -8); c.lineTo(16, -4); c.lineTo(2, 12); c.closePath(); c.fill();
    c.restore();
  }
}

/** A tiny worker silhouette (the body's subsystems), bobbing at its task. */
function tiny(c: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, ph: number) {
  const b = Math.sin(t * 6 + ph);
  c.beginPath(); c.arc(x, y - 34 * s, 7 * s, 0, Math.PI * 2); c.fill();
  c.fillRect(x - 5 * s, y - 27 * s, 10 * s, 18 * s);
  c.save(); c.translate(x, y - 24 * s); c.rotate(-0.8 + 0.7 * b); c.fillRect(-2 * s, 0, 4 * s, 14 * s); c.restore();
  c.save(); c.translate(x, y - 9 * s); c.rotate(0.3 * b); c.fillRect(-4 * s, 0, 3.5 * s, 10 * s); c.restore();
  c.save(); c.translate(x, y - 9 * s); c.rotate(-0.3 * b); c.fillRect(0.5 * s, 0, 3.5 * s, 10 * s); c.restore();
}

function chest(c: CanvasRenderingContext2D, x: number, y: number, s: number, lid: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillRect(-30, -26, 60, 26);
  c.save(); c.translate(-30, -26); c.rotate(-lid); c.fillRect(0, -12, 60, 12); c.restore();
  c.lineWidth = 4; c.beginPath(); c.arc(0, -22, 6, Math.PI, 0); c.stroke();
  c.restore();
}

function pathLine(c: CanvasRenderingContext2D, pts: [number, number][], w: number) {
  c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
}

/** Manual heart-crank phase: you start at full speed, tire, nod off; after 5.6 s the body cranks at full speed. */
function heartPhase(t: number): number {
  const slow = (x: number) => 6 * x - (4.5 * Math.max(0, Math.min(x, 5.4) - 1.0) ** 2) / 8.8;
  return t < 5.6 ? slow(t) : slow(5.6) + 6 * (t - 5.6);
}

function drawPart(part: string, c: CanvasRenderingContext2D, t: number): number {
  let flick = 0.9 + 0.06 * Math.sin(t * 9.1) + 0.04 * Math.sin(t * 23.7);
  if (part === 'title') flick *= easeOut(t, 0, 1.1, 2) * (t < 1.1 ? 0.75 + 0.25 * Math.abs(Math.sin(t * 40)) : 1);
  if (part === 'end') flick *= t < 1.6 ? 1 - easeIn(t, 0.6, 1.6, 2) * 0.97 : 0.3 + 0.55 * easeOut(t, 2.2, 3.2, 2);
  CUR_LOOK.bg(c, t, flick);
  c.fillStyle = CUR_LOOK.ink;
  c.strokeStyle = CUR_LOOK.ink;
  c.filter = CUR_LOOK.blur;
  c.shadowColor = CUR_LOOK.ink;
  c.shadowBlur = CUR_LOOK.glow;
  if (part === 'title') {
    letters(c, t, 'YOUR BODY HAS A', 640, 0, 46, 0.9, 0.06, 150);
    letters(c, t, 'PERMANENT CHILD LOCK', 640, 0, 70, 1.7, 0.07, 230);
    const d = easeOut(t, 3.9, 4.5, 3);
    if (d > 0) {
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(640, 0); c.lineTo(640, 420 * d); c.stroke();
      padlock(c, 640, 440 * d + 30, 1.6, 0, swing(t, 4.5, 0.3));
    }
  } else if (part === 'breath') {
    const inhale = seg(t, 0.4, 1.3), hold = seg(t, 1.3, 1.6) * (1 - seg(t, 5.35, 5.6));
    const tremble = hold * seg(t, 2.5, 5.2) * Math.sin(t * 38) * 0.03;
    const press = easeOut(t, 4.2, 5.3, 2.5);
    c.save();
    c.translate(600, 0);
    c.scale(1 + 0.08 * inhale * (1 - seg(t, 5.4, 6.0)), 1);
    c.translate(-600, 0);
    drawFigure(c, 600, t, { ...STAND, lean: -0.06 * inhale + tremble + 0.18 * seg(t, 5.4, 5.8) * (1 - seg(t, 6.2, 7)), head: -0.15 * inhale + tremble * 2, aU: 0.15 + 0.2 * hold, bU: -0.1 - 0.2 * hold });
    c.restore();
    clock(c, 330, 200, t);
    if (press > 0) giantHand(c, 470 - 60 * press, -560 + 600 * press, -0.6, 3.0);
    puff(c, 650, GROUND - 255, seg(t, 5.4, 6.8));
  } else if (part === 'bladder') {
    door(c, 860);
    c.save();
    c.font = fontCss('Archivo-1125-900', 34);
    c.globalCompositeOperation = 'destination-out';
    c.fillText('WC', 905, GROUND - 200);
    c.restore();
    c.fillStyle = INK;
    c.fillRect(870, GROUND - 175, 120, 26);
    c.save(); c.globalCompositeOperation = 'destination-out'; c.font = fontCss('Archivo-1000-700', 18); c.fillText('OCCUPIED', 882, GROUND - 155); c.restore();
    c.fillStyle = INK;
    clock(c, 420, 210, t * 3);
    const hop = Math.abs(Math.sin(t * 7)) * 14 * (1 - seg(t, 5.2, 5.4));
    c.save();
    c.translate(0, -hop);
    const reach = easeOut(t, 3.6, 5.2, 2.4);
    drawFigure(c, 640, t, { ...STAND, walk: 0.5 + Math.sin(t * 7) * 0.25, lean: 0.12 * Math.sin(t * 7), aU: -0.4, aF: -1.2, bU: -0.5, bF: -1.0, head: 0.1 * Math.sin(t * 3.5) + 0.45 * seg(t, 5.2, 5.5) });
    // a little valve wheel on the belly
    c.save();
    c.translate(660, GROUND - 175);
    c.rotate(t > 5.2 ? (t - 5.2) * 6 : 0);
    c.lineWidth = 4;
    c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); c.stroke();
    for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(k * 1.57) * 13, Math.sin(k * 1.57) * 13); c.stroke(); }
    c.restore();
    c.restore();
    if (reach > 0) giantHand(c, 900 - 120 * reach, -520 + 560 * reach, 0.5, 2.8);
  } else if (part === 'sport') {
    // left: MANUAL (every muscle on its own string); right: AUTOPILOT
    const k = seg(t, 1.0, 3.0), fall = easeIn(t, 3.4, 4.4, 2);
    const jerk = Math.sin(t * 13) * 0.6 * k * (1 - fall);
    c.save();
    c.translate(380, GROUND);
    c.rotate(-1.35 * fall);
    c.translate(-380, -GROUND);
    drawFigure(c, 380, t, { lean: jerk * 0.3, aU: -1.2 + jerk, aF: 0.9 - jerk, bU: 0.8 * jerk, bF: -1.4, walk: 1.1 * Math.sin(t * 9) * k, head: jerk * 0.6 });
    c.restore();
    // control bar and strings (they cross and tangle as he fails)
    c.lineWidth = 9;
    const bx = 380 + Math.sin(t * 5) * 30 * k;
    c.beginPath(); c.moveTo(bx - 110, 120); c.lineTo(bx + 110, 120); c.moveTo(bx, 60); c.lineTo(bx, 180); c.stroke();
    c.lineWidth = 1.4;
    const pts: [number, number][] = [[380, GROUND - 250], [355, GROUND - 200], [405, GROUND - 200], [330, GROUND - 120], [430, GROUND - 120], [360, GROUND - 60], [400, GROUND - 60], [380, GROUND - 160], [345, GROUND - 25], [415, GROUND - 25], [370, GROUND - 90], [392, GROUND - 230]];
    pts.forEach(([x, y], i) => {
      const ex = x + (fall * (i - 6) * 18), ey = y + fall * 160;
      c.beginPath(); c.moveTo(bx - 100 + i * 18 + Math.sin(t * 11 + i) * 20 * k, 120); c.lineTo(ex, ey); c.stroke();
    });
    const kick = seg(t, 2.2, 2.6) * (1 - seg(t, 2.9, 3.5));
    drawFigure(c, 880, t, { ...STAND, lean: -0.12 * kick, aU: 0.5 * kick, bU: -0.6 * kick, walk: -1.6 * kick, head: 0 });
    const bt = t - 2.5;
    const ballX = bt < 0 ? 930 : 930 + bt * 520, ballY = bt < 0 ? GROUND - 16 : GROUND - 16 - (bt * 520 - 0.5 * 900 * bt * bt) * 0.9;
    c.beginPath(); c.arc(ballX, Math.min(GROUND - 16, ballY), 16, 0, Math.PI * 2); c.fill();
    c.fillRect(150, GROUND - 2, 980, 6);
  } else if (part === 'gateway') {
    const open = easeOut(t, 4.6, 6.0, 2.2);
    door(c, 860, open);
    const lockDrop = easeIn(t, 4.2, 4.7, 2);
    padlock(c, 872, GROUND - 150 + 420 * lockDrop, 1.15, seg(t, 3.5, 3.9), lockDrop * 2.2);
    const walk = seg(t, 0.3, 2.0);
    const fx = 520 + 250 * walk;
    const hold = seg(t, 1.8, 2.6), turn = seg(t, 3.0, 3.5);
    const hand = drawFigure(c, fx, t, { ...STAND, walk: walk < 1 ? walk * 16 : 0, aU: -1.35 * hold, aF: -0.2 * hold, head: -0.1 * hold + 0.4 * seg(t, 6.2, 6.8) });
    // the key: a skull-shaped bow (the one input the lock accepts)
    c.save();
    c.translate(hand[0] + 14 + 18 * seg(t, 2.6, 3.0), hand[1] - 4);
    c.rotate(turn * Math.PI / 2);
    c.beginPath(); c.arc(-14, 0, 13, 0, Math.PI * 2); c.fill();
    c.fillRect(-4, -3, 40, 6);
    c.fillRect(24, 3, 5, 7); c.fillRect(32, 3, 4, 5);
    c.save(); c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.arc(-18, -3, 3.5, 0, Math.PI * 2); c.arc(-10, -3, 3.5, 0, Math.PI * 2); c.fill();
    c.fillRect(-16, 5, 2, 4); c.fillRect(-12, 5, 2, 4);
    c.restore();
    c.restore();
    const pat = easeOut(t, 6.2, 7.2, 2.2);
    if (pat > 0) giantHand(c, 520 + 120 * pat, -480 + 470 * pat + Math.sin(t * 9) * 12 * seg(t, 7.0, 7.4), -0.35, 2.6);
  } else if (part === 'words') {
    // you try to TELL your body; the words shatter on the locked door; the clock keeps ticking
    door(c, 980);
    padlock(c, 992, GROUND - 150, 1.0, 0, Math.sin(t * 15) * 0.04);
    clock(c, 1050, 180, t * 2);
    const shouts = ["IT'S BLEACH!", 'DO SOMETHING!', 'THROW IT UP!', 'PLEASE!'];
    shouts.forEach((w, i) => {
      const t0 = 0.8 + i * 1.35;
      const k = seg(t, t0, t0 + 0.7);
      if (k <= 0) return;
      const x = 560 + (930 - 560) * k, y = GROUND - 270 - i * 6 - Math.sin(k * Math.PI) * 40;
      const sh = seg(t, t0 + 0.7, t0 + 1.6);
      if (sh < 1) balloon(c, x, y, w, k, sh, i);
    });
    const shout = shouts.reduce((a, _, i) => a + Math.exp(-Math.pow((t - 0.8 - i * 1.35) * 5, 2)), 0);
    drawFigure(c, 520, t, { ...STAND, lean: -0.1 * shout, aU: -0.6 - 0.9 * shout, aF: -0.9, bU: -0.3 - 0.6 * shout, bF: -0.8, head: -0.2 * shout });
  } else if (part === 'room') {
    // screaming into an empty room: you're in a glass box on the stage; the world walks past, unhearing
    const bx = 470, bw = 340, bh = 320;
    c.save(); c.globalAlpha = 0.22; c.fillRect(bx, GROUND - bh, bw, bh); c.restore();
    c.lineWidth = 6; c.strokeRect(bx, GROUND - bh, bw, bh);
    const bang = Math.abs(Math.sin(t * 5.5));
    drawFigure(c, bx + bw - 80, t, { ...STAND, lean: 0.12 * bang, aU: -1.9 + 0.4 * bang, aF: -0.6, bU: -1.7 + 0.3 * bang, bF: -0.7, head: -0.1 });
    for (let i = 0; i < 4; i++) {
      const x = ((t * 70 + i * 360) % 1600) - 160;
      if (x < bx - 60 || x > bx + bw + 60) tiny(c, x, GROUND, 2.4, t, i);
    }
    for (let k = 0; k < 3; k++) {
      const r = seg(t, 0.5 + k * 2, 2.0 + k * 2);
      if (r > 0 && r < 1) { c.save(); c.globalAlpha = 1 - r; c.lineWidth = 3; c.beginPath(); c.arc(bx + bw - 60, GROUND - 255, 20 + r * 90, -0.9, 0.9); c.stroke(); c.restore(); }
    }
  } else if (part === 'cord') {
    // words do nothing; a dedicated cord rings the bell at once (non-verbal, can't misfire)
    const bellX = 860, bellY = 170;
    const pull = seg(t, 3.6, 4.0) * (1 - seg(t, 4.3, 4.7));
    const ring = t > 4.0 ? Math.sin((t - 4.0) * 16) * Math.exp(-(t - 4.0) * 1.6) : 0;
    c.lineWidth = 2; c.beginPath(); c.moveTo(bellX, 0); c.lineTo(bellX, bellY - 40); c.stroke();
    c.save(); c.translate(bellX, bellY - 40); c.rotate(ring * 0.5);
    c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-46, 20, -50, 78); c.lineTo(50, 78); c.quadraticCurveTo(46, 20, 10, 0); c.closePath(); c.fill();
    c.beginPath(); c.arc(0, 86, 9, 0, Math.PI * 2); c.fill();
    c.restore();
    c.lineWidth = 2; c.beginPath(); c.moveTo(bellX + 40, bellY + 30); c.lineTo(700, 230 + 60 * pull); c.lineTo(700, GROUND - 230 + 60 * pull); c.stroke();
    if (t < 3.3) balloon(c, 760, 330, 'RING!', seg(t, 1.0, 1.6), seg(t, 2.2, 3.0), 2);
    for (let k = 0; k < 4; k++) {
      const r = seg(t, 4.0 + k * 0.25, 5.4 + k * 0.25);
      if (r > 0 && r < 1) { c.save(); c.globalAlpha = 0.8 * (1 - r); c.lineWidth = 4; c.beginPath(); c.arc(bellX, bellY + 30, 60 + r * 260, 0.2, Math.PI - 0.2); c.stroke(); c.restore(); }
    }
    drawFigure(c, 640, t, { ...STAND, aU: -0.8 - 1.6 * seg(t, 3.2, 3.6) + 0.5 * pull, aF: -0.4, head: -0.3 * seg(t, 3.0, 3.4) });
    const resp = easeOut(t, 4.6, 5.8, 2.2);
    if (resp > 0) giantHand(c, 1100 - 60 * resp, -520 + 480 * resp, 0.4, 2.6);
  } else if (part === 'heart') {
    // manual heartbeat: you crank the pump; you tire; it stutters; the body takes the handle back
    const phase = heartPhase(t);
    const beat = Math.pow(Math.max(0, Math.sin(phase)), 6);
    const hx = 760, hy = 360, hs = 1 + 0.12 * beat;
    c.save(); c.translate(hx, hy); c.scale(hs, hs);
    c.beginPath(); c.moveTo(0, 90); c.bezierCurveTo(-140, -10, -80, -110, 0, -40); c.bezierCurveTo(80, -110, 140, -10, 0, 90); c.fill();
    c.restore();
    c.fillRect(hx - 6, hy + 90, 12, GROUND - hy - 90);
    const cx = hx - 150, cy = hy + 40;
    c.lineWidth = 8; c.beginPath(); c.moveTo(hx - 60, hy + 20); c.lineTo(cx, cy); c.stroke();
    const hdx = cx + Math.cos(phase) * 34, hdy = cy + Math.sin(phase) * 34;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(hdx, hdy); c.stroke();
    c.beginPath(); c.arc(hdx, hdy, 7, 0, Math.PI * 2); c.fill();
    const tired = seg(t, 2.5, 5.4), asleep = seg(t, 5.0, 5.8) * (1 - seg(t, 7.2, 8.0));
    drawFigure(c, cx - 70, t, { ...STAND, lean: 0.1 + 0.3 * asleep, aU: -1.4 + Math.sin(phase) * 0.35 * (1 - seg(t, 5.0, 5.6)), aF: -0.5, bU: -0.2, bF: -0.3, head: 0.15 * tired + 0.5 * asleep });
    // pulse trace cut out along the top: steady, slowing, flat, then steady again
    c.save(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 3; c.beginPath();
    for (let x = 120; x <= 1160; x += 4) {
      const tt = t - (1160 - x) / 260;
      const y = 110 - 30 * Math.pow(Math.max(0, Math.sin(heartPhase(Math.max(0, tt)))), 12) * (tt > 0 ? 1 : 0);
      x === 120 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.stroke(); c.restore();
    const take = easeOut(t, 5.2, 6.2, 2.2);
    if (take > 0) giantHand(c, cx + 160 - 100 * take, -560 + 520 * take, -0.2, 2.4);
  } else if (part === 'scale') {
    // the scale: every reflex, hormone and immune patrol is a worker; there are thousands; you can't supervise
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 30; col++) {
        const x = 40 + col * 42 + (row % 2) * 21, y = 160 + row * 50;
        const d = Math.hypot(x - 640, y - 420) / 700;
        const appear = seg(t, 0.4 + d * 3.2 + ((col * 7 + row * 13) % 10) * 0.03, 0.8 + d * 3.2);
        if (appear <= 0 || (Math.abs(x - 640) < 60 && y > 360)) continue;
        tiny(c, x, y + (1 - appear) * 30, 0.9 + 0.1 * ((col + row) % 3), t, col * 1.7 + row);
      }
    }
    const over = seg(t, 2.0, 5.0);
    drawFigure(c, 640, t, { ...STAND, aU: -1.6 + Math.sin(t * 5) * 0.6 * over, aF: -0.2, bU: -1.2 + Math.cos(t * 4) * 0.5 * over, bF: -0.2, head: Math.sin(t * 3) * 0.4 * over, lean: Math.sin(t * 2) * 0.08 * over });
  } else if (part === 'planner') {
    // you, up on the balcony, hold the plan; the body below walks the route; the hand works its strings
    c.fillRect(120, 250, 380, 14);
    c.fillRect(140, 264, 12, 60); c.fillRect(470, 264, 12, 60);
    c.save(); c.translate(-40, -335);
    drawFigure(c, 300, t, { ...STAND, aU: -1.75, aF: -0.1, head: 0.15 });
    c.restore();
    c.save(); c.setLineDash([14, 12]); c.lineWidth = 3;
    c.beginPath(); c.moveTo(350, GROUND - 40); c.quadraticCurveTo(700, GROUND - 90, 1150, GROUND - 40); c.stroke(); c.restore();
    const walk = seg(t, 0.8, 6.8);
    const bx = 420 + 640 * walk;
    drawFigure(c, bx, t, { ...STAND, walk: walk * 40, aU: Math.sin(walk * 40) * 0.5, bU: -Math.sin(walk * 40) * 0.5 });
    c.lineWidth = 1.2;
    const barX = bx + 10 + Math.sin(t * 3) * 10;
    for (const [dx, dy] of [[0, 250], [-20, 200], [20, 200], [-12, 80], [12, 80]] as [number, number][]) {
      c.beginPath(); c.moveTo(barX + dx * 2, 70); c.lineTo(bx + dx, GROUND - dy); c.stroke();
    }
    giantHand(c, barX + 40, -260, 0.1, 2.2);
  } else if (part === 'replay') {
    // the hook again, with the gateway: drink, notice, use the key at once, the body acts, the clock stops early
    door(c, 860, easeOut(t, 4.0, 5.0, 2));
    padlock(c, 872, GROUND - 150 + 420 * easeIn(t, 3.5, 4.0, 2), 1.15, seg(t, 3.0, 3.3), 2 * easeIn(t, 3.5, 4.0, 2));
    clock(c, 330, 200, Math.min(t, 3.4) * 2);
    c.fillRect(250, GROUND - 120, 230, 12); c.fillRect(268, GROUND - 110, 10, 110); c.fillRect(452, GROUND - 110, 10, 110);
    const lift = seg(t, 0.3, 1.0) * (1 - seg(t, 1.3, 1.6));
    const walk = seg(t, 1.6, 2.7);
    const hand = drawFigure(c, 520 + 260 * walk, t, { ...STAND, walk: walk < 1 ? walk * 14 : 0, aU: -(0.4 + 1.9 * lift) - 1.35 * seg(t, 2.5, 2.9), aF: -0.6 * lift - 0.2, head: -0.35 * lift });
    if (t > 2.5 && t < 3.5) { c.save(); c.translate(hand[0] + 16, hand[1] - 4); c.rotate(seg(t, 2.9, 3.2) * 1.5); c.beginPath(); c.arc(-14, 0, 13, 0, Math.PI * 2); c.fill(); c.fillRect(-4, -3, 40, 6); c.restore(); }
    const help = easeOut(t, 4.2, 5.4, 2.2);
    if (help > 0) giantHand(c, 700 - 40 * help, -520 + 500 * help, -0.3, 2.6);
  } else if (part === 'generations') {
    // evolution's logic: the locked box is handed down a line of generations; nobody ever gets the key
    for (let i = 0; i < 5; i++) {
      const x = 200 + i * 220;
      const holding = seg(t, i * 1.5, i * 1.5 + 0.4) * (1 - seg(t, (i + 1) * 1.5, (i + 1) * 1.5 + 0.4));
      const tries = Math.sin(t * 12) * 0.2 * holding;
      const age = i < 4 ? seg(t, (i + 1) * 1.5 + 0.4, (i + 1) * 1.5 + 1.4) : 0;
      c.save();
      c.globalAlpha = 1 - 0.55 * age;
      drawFigure(c, x, t, { ...STAND, lean: 0.25 * age, aU: -1.2 * holding + tries, aF: -0.5 * holding, head: 0.3 * age + 0.2 * holding });
      c.restore();
    }
    const k = t / 1.5;
    const i0 = Math.min(4, Math.floor(k));
    const hop = i0 >= 4 ? 0 : Math.max(0, Math.min(1, (k - i0 - 0.65) / 0.35));
    const fromX = 200 + i0 * 220 + 40, toX = 200 + Math.min(4, i0 + 1) * 220 + 40;
    chest(c, fromX + (toX - fromX) * hop, GROUND - 175 - Math.sin(hop * Math.PI) * 90, 0.9, Math.max(0, Math.sin(t * 12)) * 0.15 * (1 - hop));
  } else if (part === 'fork') {
    // the fork: one road to the locked door, one to a door that opens
    pathLine(c, [[560, GROUND], [640, GROUND - 40], [700, GROUND - 70]], 10);
    pathLine(c, [[700, GROUND - 70], [520, GROUND - 160], [400, GROUND - 230]], 8);
    pathLine(c, [[700, GROUND - 70], [880, GROUND - 160], [1000, GROUND - 230]], 8);
    c.save(); c.translate(-560, -230); door(c, 880, 0); c.restore();
    padlock(c, 332, GROUND - 380, 0.8, 0);
    c.save(); c.translate(70, -230); door(c, 880, 0.75 * easeOut(t, 3.0, 4.5, 2)); c.restore();
    const walk = seg(t, 0.2, 2.6);
    drawFigure(c, 520 + 160 * walk, t, { ...STAND, walk: walk < 1 ? walk * 14 : 0, head: -0.3 * seg(t, 2.6, 3.2) + 0.25 * Math.sin(t * 1.5) * seg(t, 3.2, 4.0) });
    const hover = easeOut(t, 4.4, 6.0, 2.4);
    if (hover > 0) giantHand(c, 700 + Math.sin(t * 1.3) * 30, -600 + 400 * hover, 0, 2.4);
  } else if (part === 'blink') {
    // Beat 1 hook: "this is my body, I control it". Test: don't blink. A huge eye, you vs your own eyelid.
    const ex = 640, ey = 330;
    const fight = seg(t, 0.5, 4.6);
    const lose = t > 4.6 ? Math.exp(-Math.pow((t - 4.85) * 6, 2)) : 0;
    const twitch = fight * Math.max(0, Math.sin(t * 23)) * 0.12 * seg(t, 2.5, 4.6);
    const open = 1 - Math.min(1, lose * 1.1 + twitch);
    c.save(); c.translate(ex, ey);
    c.beginPath(); c.ellipse(0, 0, 300, 150, 0, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.ellipse(0, 0, 270, 125 * open, 0, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = INK;
    const pupil = 46 + 14 * Math.sin(t * 0.9);
    c.save(); c.beginPath(); c.ellipse(0, 0, 270, 125 * open, 0, 0, Math.PI * 2); c.clip();
    c.beginPath(); c.arc(0, 0, 110, 0, Math.PI * 2); c.lineWidth = 10; c.stroke();
    c.beginPath(); c.arc(0, 0, pupil, 0, Math.PI * 2); c.fill();
    c.restore();
    for (let i = -6; i <= 6; i++) { c.lineWidth = 5; c.beginPath(); c.moveTo(i * 40, -135 * open - 8); c.lineTo(i * 46, -175 * open - 30); c.stroke(); }
    c.restore();
    clock(c, 1120, 140, t * 6);
  } else if (part === 'pills') {
    // Beat 2 (long form substance per fact-check): paracetamol. A popped blister on the table; you count.
    c.fillRect(250, GROUND - 120, 620, 12); c.fillRect(268, GROUND - 110, 10, 110); c.fillRect(842, GROUND - 110, 10, 110);
    c.save(); c.translate(560, GROUND - 138); c.rotate(-0.06);
    c.fillRect(-150, -20, 300, 22);
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 10; i++) { const popped = i < Math.floor(seg(t, 1.2, 4.2) * 7) ; c.beginPath(); c.ellipse(-125 + i * 28, -9, 9, popped ? 6 : 3, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
    c.save(); c.globalCompositeOperation = 'destination-out'; c.font = fontCss('Archivo-1000-700', 18); c.fillText('PARACETAMOL 500 mg', 430, GROUND - 100); c.restore();
    clock(c, 1100, 170, t * 2);
    const realise = seg(t, 4.4, 5.0);
    drawFigure(c, 960, t, { ...STAND, lean: 0.1 * realise, aU: -0.5 - 0.8 * realise, aF: -0.9, bU: -0.2 - 1.4 * realise, bF: -0.6, head: 0.35 * realise - 0.15 });
    for (let k = 0; k < 7; k++) {
      const v = seg(t, 1.2 + k * 0.43, 1.5 + k * 0.43);
      if (v > 0) { c.save(); c.font = fontCss('Archivo-1125-900', 34); c.globalAlpha = 0.9 * v * (1 - seg(t, 5.2, 6.0)); c.fillText(String(k + 1), 330 + k * 60, GROUND - 230); c.restore(); }
    }
  } else if (part === 'passenger') {
    // Beat 3: "a passenger with a window, not a driver": you in the passenger seat; the body's hand drives
    const bump = Math.sin(t * 9) * 3;
    c.save(); c.translate(0, bump);
    c.beginPath(); c.moveTo(230, GROUND - 60); c.lineTo(300, GROUND - 230); c.lineTo(620, GROUND - 260); c.lineTo(900, GROUND - 170); c.lineTo(1060, GROUND - 150); c.lineTo(1060, GROUND - 60); c.closePath(); c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.moveTo(330, GROUND - 215); c.lineTo(600, GROUND - 240); c.lineTo(600, GROUND - 160); c.lineTo(330, GROUND - 160); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(625, GROUND - 238); c.lineTo(860, GROUND - 175); c.lineTo(860, GROUND - 160); c.lineTo(625, GROUND - 160); c.closePath(); c.fill();
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = INK;
    c.restore();
    for (const wx of [380, 940]) { c.beginPath(); c.arc(wx, GROUND - 50 + bump, 52, 0, Math.PI * 2); c.fill(); }
    c.save(); c.translate(0, bump); c.beginPath(); c.arc(430, GROUND - 195, 26, 0, Math.PI * 2); c.fill(); c.restore();
    c.save(); c.translate(0, bump);
    c.lineWidth = 7; c.beginPath(); c.arc(740, GROUND - 175, 24, 0, Math.PI * 2); c.stroke(); c.restore();
    giantHand(c, 760 + Math.sin(t * 0.8) * 15, -380 + bump, -0.15, 2.2);
    for (let i = 0; i < 6; i++) { const x = ((-t * 260 + i * 280) % 1500 + 1500) % 1500 - 100; c.fillRect(x, GROUND + 6, 120, 6); }
  } else if (part === 'readonly') {
    // Beat 3b: read, not write: big gauges behind glass; you can read every needle; your hand bounces off the glass
    const names = ['HEART', 'INSULIN', 'IMMUNE', 'LIVER'];
    names.forEach((nm, i) => {
      const gx = 300 + i * 230, gy = 290;
      c.lineWidth = 10; c.beginPath(); c.arc(gx, gy, 80, Math.PI, 0); c.stroke();
      const v = Math.sin(t * (0.7 + i * 0.3) + i) * 0.6;
      c.lineWidth = 6; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.sin(v) * 70, gy - Math.cos(v) * 70); c.stroke();
      c.save(); c.font = fontCss('Archivo-1125-900', 22); c.textAlign = 'center'; c.fillText(nm, gx, gy + 36); c.restore();
    });
    c.save(); c.globalAlpha = 0.18; c.fillRect(170, 170, 940, 200); c.restore();
    c.lineWidth = 4; c.strokeRect(170, 170, 940, 200);
    const reach = Math.abs(Math.sin(t * 2.2)) * seg(t, 1.5, 2.2);
    drawFigure(c, 640, t, { ...STAND, aU: -1.9 - 0.3 * reach, aF: -0.3, head: -0.3 });
  } else if (part === 'checklist') {
    // Beat 4: manual control means chores; you chat; sticky notes pile up; you miss one; everything sags
    const notes = ['RENEW HEARTBEAT', 'INSULIN +3', 'BLINK', 'DIGEST LUNCH', 'IMMUNE: CHECK THROAT', 'RENEW HEARTBEAT', 'BREATHE', 'RENEW HEARTBEAT', 'COOL DOWN 0.2°'];
    notes.forEach((n, i) => {
      const t0 = 0.4 + i * 0.55;
      const k = easeOut(t, t0, t0 + 0.3, 3);
      if (k <= 0) return;
      const x = 160 + (i % 3) * 260 + Math.sin(i * 3.1) * 30, y = 120 + Math.floor(i / 3) * 90;
      c.save(); c.translate(x, y - (1 - k) * 200); c.rotate(Math.sin(i * 2.3) * 0.12);
      c.fillRect(0, 0, 230, 62);
      c.globalCompositeOperation = 'destination-out'; c.font = fontCss('Archivo-1000-700', 20); c.fillText(n, 14, 38);
      c.restore();
    });
    const chat = Math.sin(t * 8) * 0.2 * (1 - seg(t, 5.4, 5.8));
    drawFigure(c, 520, t, { ...STAND, aU: -0.7 + chat, aF: -0.8, head: 0.2 * Math.sin(t * 4) * (1 - seg(t, 5.4, 5.8)) });
    drawFigure(c, 760, t, { ...STAND, head: -0.1, aU: 0.3, lean: 0 });
    const sag = seg(t, 5.6, 6.6);
    c.save(); c.translate(560, GROUND - 230); c.scale(1 - 0.3 * sag, 1 - 0.3 * sag);
    c.beginPath(); c.moveTo(0, 30); c.bezierCurveTo(-45, 0, -25, -32, 0, -12); c.bezierCurveTo(25, -32, 45, 0, 0, 30); c.fill(); c.restore();
  } else if (part === 'diaphragm') {
    // Beat 5c: the meeting point: the diaphragm takes a line from BOTH layers; one dome, two wires
    const br = Math.sin(t * 1.6) * 0.5 + 0.5;
    c.lineWidth = 12; c.beginPath(); c.moveTo(380, 420 - 30 * br); c.quadraticCurveTo(640, 250 - 60 * br, 900, 420 - 30 * br); c.stroke();
    c.lineWidth = 5; c.setLineDash([]);
    c.beginPath(); c.moveTo(420, 120); c.bezierCurveTo(430, 250, 520, 300, 600, 330 - 50 * br); c.stroke();
    c.setLineDash([16, 10]);
    c.beginPath(); c.moveTo(860, 120); c.bezierCurveTo(850, 250, 760, 300, 680, 330 - 50 * br); c.stroke();
    c.setLineDash([]);
    c.save(); c.font = fontCss('Archivo-1125-900', 24); c.fillText('AUTOMATIC', 330, 104); c.fillText('YOU', 840, 104); c.font = fontCss('Archivo-1000-700', 20); c.fillText('DIAPHRAGM', 585, 470); c.restore();
    const pulseA = (t * 0.9) % 1, pulseB = seg(t, 2.5, 3.2) * (t < 5.5 ? 1 : 0);
    c.beginPath(); c.arc(420 + 180 * pulseA, 120 + 210 * pulseA, 10, 0, Math.PI * 2); c.fill();
    if (pulseB > 0 && pulseB < 1) { c.beginPath(); c.arc(860 - 180 * pulseB, 120 + 210 * pulseB, 12, 0, Math.PI * 2); c.fill(); }
  } else if (part === 'cephalic') {
    // Beat 5b middle ground: sometimes the body DOES prepare: the smell of food arrives before the food
    c.fillRect(220, GROUND - 120, 260, 12); c.fillRect(238, GROUND - 110, 10, 110); c.fillRect(452, GROUND - 110, 10, 110);
    c.beginPath(); c.ellipse(350, GROUND - 140, 70, 18, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(350, GROUND - 160, 34, Math.PI, 0); c.fill();
    for (let k = 0; k < 3; k++) {
      c.save(); c.lineWidth = 5; c.globalAlpha = 0.8; c.beginPath();
      for (let i = 0; i <= 40; i++) { const u = i / 40; const x = 350 + u * (590 - 350) * seg(t, 0.4 + k * 0.3, 2.2 + k * 0.3); const y = GROUND - 200 - k * 18 - Math.sin(u * 9 + t * 4 + k) * 12 - u * 60; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke(); c.restore();
    }
    drawFigure(c, 700, t, { ...STAND, head: -0.3 * seg(t, 2.0, 2.5) });
    const ready = seg(t, 2.6, 3.4);
    for (let k = 0; k < 3; k++) { const r = seg(t, 2.6 + k * 0.4, 4.0 + k * 0.4); if (r > 0 && r < 1) { c.save(); c.globalAlpha = 1 - r; c.lineWidth = 3; c.beginPath(); c.arc(705, GROUND - 175, 20 + r * 70, 0, Math.PI * 2); c.stroke(); c.restore(); } }
    c.save(); c.globalAlpha = ready; c.font = fontCss('Archivo-1125-900', 30); c.fillText('INSULIN: READY', 760, GROUND - 330); c.restore();
  } else if (part === 'lever') {
    // Beat 6: what a safe door would look like: a lever that only moves slowly and springs back by itself
    c.fillRect(400, GROUND - 40, 480, 40);
    c.save(); c.font = fontCss('Archivo-1125-900', 22); c.globalCompositeOperation = 'destination-out'; c.fillText('SLOW · LIMITED · RESETS ITSELF', 470, GROUND - 13); c.restore();
    const push = seg(t, 1.0, 4.0), back = t > 4.6 ? 1 - Math.exp(-(t - 4.6) * 2.2) * Math.cos((t - 4.6) * 5) : 0;
    const ang = -0.6 + 0.9 * push * (1 - back);
    c.save(); c.translate(640, GROUND - 40); c.rotate(ang); c.fillRect(-9, -230, 18, 230); c.beginPath(); c.arc(0, -238, 24, 0, Math.PI * 2); c.fill(); c.restore();
    for (let i = 0; i < 9; i++) { c.save(); c.translate(560, GROUND - 120); c.rotate(-0.4); c.fillRect(i * 9, -4 + Math.sin(i) * 0, 4, 8 + 5 * (1 - push * (1 - back))); c.restore(); }
    drawFigure(c, 520, t, { ...STAND, aU: -1.3 - 0.4 * push * (1 - back), aF: -0.5, lean: 0.12 * push * (1 - back) });
  } else if (part === 'misfire') {
    // Beat 6 cost: a door that can be used can be misused: a worry balloon floods straight into the heart
    const worry = seg(t, 0.6, 2.0);
    if (t < 5.5) balloon(c, 560, 230, 'WHAT IF IT\'S SERIOUS?', worry, 0, 1);
    const rate = 1.2 + 4.5 * seg(t, 2.2, 4.5) * (1 - seg(t, 5.5, 7));
    const ph = t * rate * Math.PI * 2;
    const b = Math.pow(Math.max(0, Math.sin(ph)), 8);
    c.save(); c.translate(660, GROUND - 210); c.scale(1 + 0.25 * b, 1 + 0.25 * b);
    c.beginPath(); c.moveTo(0, 30); c.bezierCurveTo(-45, 0, -25, -32, 0, -12); c.bezierCurveTo(25, -32, 45, 0, 0, 30); c.fill(); c.restore();
    drawFigure(c, 620, t, { ...STAND, lean: 0.05 * Math.sin(t * 20) * seg(t, 2.5, 5), aU: -0.4, aF: -1.6 * seg(t, 3, 3.6), head: 0.1 * Math.sin(t * 14) * seg(t, 2.5, 5) });
  } else if (part === 'letterbox') {
    // Objection: "you can act": yes, but only from outside: locked out of your own house, posting the antidote in
    c.fillRect(660, GROUND - 330, 380, 330);
    c.beginPath(); c.moveTo(640, GROUND - 330); c.lineTo(850, GROUND - 470); c.lineTo(1060, GROUND - 330); c.closePath(); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-out';
    c.fillRect(760, GROUND - 150, 90, 14); c.fillRect(900, GROUND - 270, 90, 80); c.restore();
    c.fillStyle = INK;
    padlock(c, 726, GROUND - 120, 0.8, 0);
    const walk = seg(t, 0.4, 2.0), post = seg(t, 2.4, 3.6);
    const hand = drawFigure(c, 480 + 220 * walk, t, { ...STAND, walk: walk < 1 ? walk * 14 : 0, aU: -1.2 * seg(t, 2.0, 2.4), aF: -0.2 });
    if (t < 3.6) { c.save(); c.translate(hand[0] + 10 + 60 * post, hand[1] - 6); c.fillRect(-16, -9, 32, 18); c.save(); c.globalCompositeOperation = 'destination-out'; c.fillRect(-2, -6, 4, 12); c.fillRect(-6, -2, 12, 4); c.restore(); c.restore(); }
    const help = easeOut(t, 4.0, 5.2, 2.2);
    if (help > 0) giantHand(c, 960, -560 + 520 * help, 0.2, 2.2);
  } else if (part === 'thumb') {
    // Thumbnail plate: screaming in an empty room, one strong image (held still)
    const bx = 400, bw = 480, bh = 430;
    c.save(); c.globalAlpha = 0.25; c.fillRect(bx, GROUND - bh, bw, bh); c.restore();
    c.lineWidth = 9; c.strokeRect(bx, GROUND - bh, bw, bh);
    c.save(); c.translate(640, GROUND); c.scale(1.6, 1.6); c.translate(-640, -GROUND);
    drawFigure(c, 640, 0, { ...STAND, lean: -0.15, aU: -2.6, aF: -0.4, bU: -2.4, bF: -0.5, head: -0.45 });
    c.restore();
    c.save(); c.globalAlpha = 0.8; c.lineWidth = 4;
    for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(690, GROUND - 405, 40 + k * 34, -1.2, 0.2); c.stroke(); }
    c.restore();
  } else if (part === 'end') {
    drawFigure(c, 640, t, { ...STAND, head: -0.4 });
    if (t > 2.4) letters(c, t, 'WHAT IF?', 640, 0, 110, 2.5, 0.12, 210);
    puff(c, 640, 140, seg(t, 1.2, 2.6));
  }
  c.filter = 'none';
  return flick;
}

export default defineScene({
  id: 'shadow_parts',
  setup(ctx: SceneContext) {
    ST.set(ctx, buildTheatre(ctx));
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const part = (ctx.sceneCtx.params.part as string) ?? 'title';
    const t = tau(f, DESIGN[part] ?? 7);
    const st = ST.get(ctx)!;
    CUR_LOOK = LOOKS[(ctx.sceneCtx.params.look as string) ?? 'shadow'] ?? LOOKS.shadow!;
    const flick = drawPart(part, st.c, t);
    st.c.shadowBlur = 0;
    st.c.globalCompositeOperation = 'multiply';
    if (CUR_LOOK.weave) st.c.drawImage(st.weave, 0, 0);
    st.c.globalCompositeOperation = 'source-over';
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 18 * flick;
    // camera per chapter: always from the audience, different distance and drift
    const k = seg(t, 0, DESIGN[part] ?? 7);
    const hh = handheld(t, 0.008, 0.3);
    const cfg: Record<string, [number, number, number, number]> = { title: [6.6, 4.6, 34, 0], breath: [5.2, 4.4, 40, -0.4], bladder: [5.4, 4.6, 40, 0.5], sport: [6.4, 5.6, 34, -0.3], gateway: [5.6, 4.7, 38, 0.4], end: [7.6, 6.0, 32, 0], words: [5.8, 4.8, 36, 0.3], room: [6.2, 5.0, 36, -0.2], cord: [5.6, 4.6, 38, 0.3], heart: [5.4, 4.5, 38, 0.0], scale: [6.8, 5.8, 32, 0], planner: [6.2, 5.2, 34, -0.3], replay: [5.8, 4.8, 36, 0.3], generations: [6.8, 5.6, 32, 0], fork: [7.0, 5.4, 34, 0], blink: [5.2, 4.6, 40, 0], pills: [5.6, 4.8, 38, 0.2], passenger: [6.0, 5.0, 36, 0], readonly: [5.6, 4.8, 38, 0], checklist: [5.8, 4.8, 36, -0.2], diaphragm: [5.4, 4.8, 38, 0], cephalic: [5.6, 4.8, 38, -0.2], lever: [5.4, 4.6, 38, 0.1], misfire: [5.2, 4.6, 40, 0], letterbox: [5.8, 4.8, 36, 0.3], thumb: [4.4, 4.4, 44, 0] };
    const [z0, z1, lens, x0] = cfg[part] ?? [6, 5, 36, 0];
    const flat = ctx.sceneCtx.params.frame === 'flat';
    const p: V3 = flat ? [hh[0] * 0.5, 2.0 + hh[1] * 0.5, 2.95 - 0.15 * k] : [x0 * (1 - k) + hh[0], 1.8 + hh[1], z0 + (z1 - z0) * easeOut(t, 0, DESIGN[part] ?? 7, 1.6) + hh[2]];
    aim(ctx, f, p, flat ? [0, 2.0, 0] : [x0 * 0.3, 2.0, 0], flat ? 31 : lens + 6 * k);
    ctx.flush(out, true);
    void clamp;
    return beatPost(ctx, f, {
      bloom: 0.35, bloomThreshold: 0.9, halation: 0.4, grain: 0.06, vignette: 0.45, ca: 0.4, toneMap: 'agx', exposure: 1.0,
      depthFocusDist: Math.abs(p[2]), depthAperture: 16, depthDof: { enabled: true, near: 0.05, far: 60, maxRadius: 18, blades: 7 },
    });
  },
});
void CW; void CH;
