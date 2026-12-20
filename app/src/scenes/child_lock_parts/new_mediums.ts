// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// New mediums (round 5), drawn full-frame on the theatre canvas, picked by params.style:
//   silent  : 1920s silent film: B&W, gate weave, flicker, scratches, ornate intertitles (the hook)
//   thermal : thermal camera, ironbow palette: the cold poison runs down a warm body; the gut flares late
//   ascii   : green-phosphor terminal: the body as a process you have no permission to kill
//   tarot   : woodcut tarot card "THE PASSENGER": a printed card that slowly turns in lamplight
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame } from '../../engine/scene';
import { tau, seg, easeOut, handheld, aim, fontCss, beatPost, type V3 } from '../child_lock_lab/lib/kit';
import { buildTheatre, drawFigure, giantHand, GROUND, CW, CH, type Theatre } from '../child_lock_wild/w5_shadowplay';

const DESIGN: Record<string, number> = { silent: 8, thermal: 8, ascii: 8, tarot: 7 };
const ST = new WeakMap<SceneContext, Theatre>();
const STAND = { lean: 0, aU: 0.15, aF: -0.2, bU: -0.1, bF: -0.2, walk: 0, head: 0 };
const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

function silent(c: CanvasRenderingContext2D, t: number) {
  const fr = Math.floor(t * 18);
  const flick = 0.88 + 0.12 * hash(fr);
  const card = t > 3.2 && t < 5.2;
  c.fillStyle = card ? '#0b0b0b' : `rgb(${200 * flick},${196 * flick},${186 * flick})`;
  c.fillRect(0, 0, CW, CH);
  c.save();
  c.translate((hash(fr + 3) - 0.5) * 4, (hash(fr + 7) - 0.5) * 5);
  if (card) {
    c.strokeStyle = '#d8d2c4'; c.lineWidth = 3;
    c.strokeRect(140, 110, 1000, 500); c.strokeRect(156, 126, 968, 468);
    c.fillStyle = '#e8e2d4'; c.textAlign = 'center';
    c.font = fontCss('CormorantItalic-600', 64); c.fillText('He knew at once what he had swallowed.', 640, 330);
    c.font = fontCss('Cormorant-600', 56); c.fillText('His body did not.', 640, 430);
  } else {
    c.fillStyle = '#1a1816'; c.strokeStyle = '#1a1816';
    c.fillRect(250, GROUND - 120, 230, 12); c.fillRect(268, GROUND - 110, 10, 110); c.fillRect(452, GROUND - 110, 10, 110);
    const lift = seg(t, 0.4, 1.4) * (1 - seg(t, 1.9, 2.2)), shock = seg(t, 2.2, 2.6);
    const late = seg(t, 5.2, 8);
    drawFigure(c, 560 + (hash(fr) - 0.5) * 2, t, { ...STAND, aU: -(0.4 + 1.9 * lift) - 2.2 * shock * (1 - late), aF: -0.6 * lift - 1.2 * shock, bU: -1.8 * shock, bF: -1.2 * shock, lean: -0.15 * shock + 0.1 * Math.sin(t * 12) * late, head: 0.4 * shock - 0.3 * lift });
  }
  c.restore();
  // scratches, dust, vignette
  for (let i = 0; i < 3; i++) { if (hash(fr * 3 + i) > 0.55) { c.fillStyle = 'rgba(240,240,235,0.5)'; c.fillRect(hash(fr * 5 + i) * CW, 0, 1.5, CH); } }
  for (let i = 0; i < 14; i++) { c.fillStyle = hash(fr + i * 9) > 0.5 ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(hash(fr * 2 + i) * CW, hash(fr * 4 + i) * CH, hash(i + fr) * 3, 0, 7); c.fill(); }
  const v = c.createRadialGradient(640, 360, 200, 640, 360, 760); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.85)');
  c.fillStyle = v; c.fillRect(0, 0, CW, CH);
}

function iron(x: number): string {
  const s: [number, number, number][] = [[0, 0, 10], [40, 0, 120], [140, 0, 160], [220, 40, 80], [255, 120, 0], [255, 210, 40], [255, 255, 230]];
  const k = Math.max(0, Math.min(0.9999, x)) * (s.length - 1);
  const i = Math.floor(k), f = k - i;
  const a = s[i]!, b = s[i + 1]!;
  return `rgb(${a[0] + (b[0] - a[0]) * f},${a[1] + (b[1] - a[1]) * f},${a[2] + (b[2] - a[2]) * f})`;
}
function thermal(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = iron(0.08); c.fillRect(0, 0, CW, CH);
  // a warm body: overlapping heat blobs (head, torso, gut)
  const blobs: [number, number, number, number][] = [[640, 170, 70, 0.78], [640, 330, 150, 0.7], [640, 470, 120, 0.68], [560, 610, 50, 0.55], [720, 610, 50, 0.55]];
  for (const [x, y, r, h] of blobs) {
    for (let k = 10; k >= 1; k--) { c.fillStyle = iron(h * (k / 10) ** 0.5 * (0.6 + 0.4 * (1 - k / 10)) + 0.1); c.beginPath(); c.ellipse(x, y, r * (k / 10) * 1.4, r * (k / 10) * 1.6, 0, 0, 7); c.fill(); }
  }
  // the cold liquid: a blue line creeping down the throat to the stomach
  const k = seg(t, 0.6, 5.2);
  c.strokeStyle = iron(0.15); c.lineWidth = 14; c.lineCap = 'round';
  c.beginPath(); c.moveTo(650, 190); c.quadraticCurveTo(630, 300, 645, 190 + 270 * k); c.stroke();
  // the late response: the gut flares hot only once it arrives
  const flare = seg(t, 5.4, 6.4);
  if (flare > 0) for (let r = 8; r >= 1; r--) { c.fillStyle = iron(0.75 + 0.25 * flare * (1 - r / 8)); c.globalAlpha = 0.25 * flare; c.beginPath(); c.arc(645, 470, r * 18 * (0.6 + 0.6 * flare), 0, 7); c.fill(); }
  c.globalAlpha = 1;
  // scale bar on the right edge (the camera's own colour key, part of the image)
  for (let y = 0; y < 300; y++) { c.fillStyle = iron(1 - y / 300); c.fillRect(1180, 200 + y, 24, 1); }
  c.fillStyle = '#ddd'; c.font = fontCss('Plex-500', 20); c.fillText('37.4°', 1110, 210); c.fillText('18.0°', 1110, 500);
  for (let y = 0; y < CH; y += 3) { c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, y, CW, 1); }
}

function ascii(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#020a04'; c.fillRect(0, 0, CW, CH);
  c.font = fontCss('Plex-500', 22); c.fillStyle = '#6dff8e';
  const lines = [
    '$ whoami', 'conscious_mind', '$ ps -body', '  PID  OWNER      PROCESS', '    1  brainstem  heartbeat        [running]', '    2  brainstem  breathing        [running]', '   17  immune     patrol           [running]',
    '   42  liver      detox --rampup   [waiting for input]', '$ kill -SIGHELP 42', 'kill: (42) - Operation not permitted', '$ sudo detox --now --reason "paracetamol, ~7 tablets"', 'sudo: conscious_mind is not in the sudoers file.', '      This incident will be reported to... no one.',
  ];
  const chars = Math.floor(t * 70);
  let used = 0;
  lines.forEach((ln, i) => {
    if (used >= chars) return;
    const n = Math.min(ln.length, chars - used);
    used += ln.length + 4;
    c.fillStyle = ln.startsWith('kill:') || ln.startsWith('sudo:') ? '#ff6b5a' : '#6dff8e';
    c.fillText(ln.slice(0, n), 90, 90 + i * 40);
    if (n < ln.length && Math.floor(t * 3) % 2 === 0) c.fillRect(90 + c.measureText(ln.slice(0, n)).width + 2, 70 + i * 40, 12, 24);
  });
  for (let y = 0; y < CH; y += 4) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, y, CW, 2); }
  const g = c.createRadialGradient(640, 360, 300, 640, 360, 800); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.7)'); c.fillStyle = g; c.fillRect(0, 0, CW, CH);
}

function tarot(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#1b120c'; c.fillRect(0, 0, CW, CH);
  const tilt = Math.sin(t * 0.6) * 0.04;
  c.save(); c.translate(640, 360); c.rotate(tilt);
  c.fillStyle = '#e9dcc0'; c.fillRect(-210, -320, 420, 640);
  c.strokeStyle = '#2a1a10'; c.lineWidth = 6; c.strokeRect(-190, -300, 380, 600); c.lineWidth = 2; c.strokeRect(-178, -288, 356, 576);
  c.fillStyle = '#2a1a10'; c.textAlign = 'center';
  c.font = fontCss('Cormorant-600', 34); c.fillText('XXII', 0, -250);
  c.font = fontCss('Cormorant-600', 40); c.fillText('THE PASSENGER', 0, 270);
  // woodcut: a figure in a carriage window, the reins held by a hand from the clouds
  c.save(); c.translate(0, 40); c.scale(0.75, 0.75);
  c.fillRect(-160, -40, 320, 160); c.fillStyle = '#e9dcc0'; c.fillRect(-120, -20, 110, 80); c.fillStyle = '#2a1a10';
  c.beginPath(); c.arc(-65, 10, 20, 0, 7); c.fill();
  for (const wx of [-110, 110]) { c.lineWidth = 8; c.beginPath(); c.arc(wx, 140, 40, 0, 7); c.stroke(); }
  c.restore();
  giantHand(c, 40, -330 + 30 * seg(t, 0.5, 3), 0.1, 1.2);
  for (let i = 0; i < 26; i++) { c.lineWidth = 1.5; c.beginPath(); c.moveTo(-180, -200 + i * 6); c.lineTo(180, -210 + i * 6 + Math.sin(i) * 3); c.globalAlpha = 0.35; c.stroke(); }
  c.globalAlpha = 1;
  c.restore();
}

export default defineScene({
  id: 'new_mediums',
  setup(ctx: SceneContext) {
    ST.set(ctx, buildTheatre(ctx));
  },
  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget) {
    const style = (ctx.sceneCtx.params.style as string) ?? 'silent';
    const t = tau(f, DESIGN[style] ?? 8);
    const st = ST.get(ctx)!;
    const c = st.c;
    c.save();
    c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.globalAlpha = 1;
    if (style === 'thermal') thermal(c, t);
    else if (style === 'ascii') ascii(c, t);
    else if (style === 'tarot') tarot(c, t);
    else silent(c, t);
    c.restore();
    st.tex.needsUpdate = true;
    st.screenLight.intensity = 6;
    const k = seg(t, 0, DESIGN[style] ?? 8);
    const hh = handheld(t, 0.004, 0.3);
    const p: V3 = [hh[0], 2.0 + hh[1], 2.95 - 0.12 * easeOut(t, 0, 8, 2) * (style === 'tarot' ? 3 : 1)];
    aim(ctx, f, p, [0, 2.0, 0], 31 + 2 * k);
    ctx.flush(out, true);
    return beatPost(ctx, f, { bloom: style === 'ascii' ? 0.5 : 0.15, bloomThreshold: 0.8, halation: style === 'silent' ? 0.3 : 0.1, grain: style === 'silent' ? 0.12 : 0.04, vignette: 0.2, ca: style === 'ascii' ? 0.8 : 0.2, toneMap: 'agx', exposure: 1.0, grade: style === 'silent' ? { saturation: 0 } : undefined });
  },
});
