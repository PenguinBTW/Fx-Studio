// Mixed-media 2D layer for voxel worlds (ICE layers flat motion graphics over the MC render): hand-drawn strokes that
// draw themselves on and "boil" at 12 fps like traditional animation, anchored to WORLD points (projected each frame,
// hidden when behind the camera), doodle hearts / stars / sparkles / scribble circles / arrows, radial speed lines,
// halftone shock rings, comic impact frames with ink bursts, and kinetic accent words. Pure f(t): every wobble is
// seeded from floor(t * 12). Drawn on an engine Layer2D and composited onto the frame by VoxelStage.
import * as THREE from 'three';
import { Layer2D, W, H } from '../../gl';
import type { V3 } from '../core/math';

type Anchor = V3 | ((t: number) => V3) | { screen: [number, number] };
export interface DoodleStyle { color?: string; width?: number; glow?: number; boil?: number; alpha?: number; fill?: string }
interface Item { t0: number; t1: number; tail?: number; draw: (c: CanvasRenderingContext2D, t: number, P: (a: Anchor, t: number) => [number, number, number] | null, k: number) => void }
const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

export class Doodles {
  layer = new Layer2D(W, H);
  items: Item[] = [];
  private cam: THREE.PerspectiveCamera | null = null;
  private proj(a: Anchor, t: number): [number, number, number] | null {
    if ('screen' in (a as any)) { const s = (a as any).screen as [number, number]; return [s[0] * W, s[1] * H, 1]; }
    const p = typeof a === 'function' ? a(t) : (a as V3), v = new THREE.Vector3(...p).project(this.cam!);
    if (v.z > 1 || v.z < -1) return null;
    const dist = this.cam!.position.distanceTo(new THREE.Vector3(...p));
    return [(v.x * 0.5 + 0.5) * W, (1 - (v.y * 0.5 + 0.5)) * H, dist];
  }
  private style(c: CanvasRenderingContext2D, s: DoodleStyle, a: number) {
    c.strokeStyle = s.color ?? '#fff'; c.fillStyle = s.fill ?? s.color ?? '#fff'; c.lineWidth = s.width ?? 5; c.lineCap = 'round'; c.lineJoin = 'round';
    c.globalAlpha = a * (s.alpha ?? 1); c.shadowColor = s.color ?? '#fff'; c.shadowBlur = s.glow ?? 0;
  }
  /** Wobbly polyline in screen space with draw-on fraction k (0..1) and boil seed. */
  private wobble(c: CanvasRenderingContext2D, pts: [number, number][], k: number, seed: number, amp: number) {
    const n = pts.length; if (n < 2) return; const m = Math.max(2, Math.floor(n * k));
    c.beginPath();
    for (let i = 0; i < m; i++) { const [x, y] = pts[i]!, j = amp * (h1(seed + i * 1.7) - 0.5), q = amp * (h1(seed + i * 2.3 + 9) - 0.5); if (i === 0) c.moveTo(x + j, y + q); else c.lineTo(x + j, y + q); }
    c.stroke();
  }
  private add(t0: number, t1: number, draw: Item['draw'], tail = 0.3) { this.items.push({ t0, t1, draw, tail }); return this; }
  /** World polyline drawn on over `dur`, held, faded at t1. */
  stroke(pts: V3[], t0: number, dur: number, t1: number, s: DoodleStyle = {}) {
    return this.add(t0, t1, (c, t, P, k) => { const sp = pts.map((p) => P(p, t)); if (sp.some((q) => !q)) return; this.style(c, s, k); this.wobble(c, sp.map((q) => [q![0], q![1]]), ease((t - t0) / dur), Math.floor(t * 12) * 13.1, s.boil ?? 3); });
  }
  /** Shape (unit outline in px around a world anchor, scaled by size px at 10 m), drawn on, boiling. */
  private shape(kind: (u: number) => [number, number], at: Anchor, size: number, t0: number, dur: number, t1: number, s: DoodleStyle, fixedPx = false, spin = 0) {
    return this.add(t0, t1, (c, t, P, k) => {
      const p = P(at, t); if (!p) return; const sc = fixedPx ? size : (size * 10) / Math.max(1, p[2]); const pts: [number, number][] = [];
      const pop = 1 + 0.25 * Math.exp(-(t - t0) * 8), rot = spin * (t - t0);
      for (let i = 0; i <= 48; i++) { const [x, y] = kind(i / 48); const cx = x * Math.cos(rot) - y * Math.sin(rot), cy = x * Math.sin(rot) + y * Math.cos(rot); pts.push([p[0] + cx * sc * pop, p[1] + cy * sc * pop]); }
      this.style(c, s, k); this.wobble(c, pts, ease((t - t0) / dur), Math.floor(t * 12) * 7.7 + size, s.boil ?? 2.5);
      if (s.fill && (t - t0) > dur) { c.globalAlpha *= 0.85; c.fill(); }
    });
  }
  heart(at: Anchor, size: number, t0: number, t1: number, s: DoodleStyle = {}, fixedPx = false) { return this.shape((u) => { const a = u * Math.PI * 2; return [Math.pow(Math.sin(a), 3), -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; }, at, size, t0, 0.35, t1, s, fixedPx); }
  star(at: Anchor, size: number, t0: number, t1: number, s: DoodleStyle = {}, fixedPx = false) { return this.shape((u) => { const a = u * Math.PI * 2 - Math.PI / 2, r = Math.floor(u * 10) % 2 ? 0.45 : 1; const a2 = Math.round(u * 10) / 10 * Math.PI * 2 - Math.PI / 2; void a; return [Math.cos(a2) * r, Math.sin(a2) * r]; }, at, size, t0, 0.3, t1, s, fixedPx, 0.6); }
  circle(at: Anchor, size: number, t0: number, t1: number, s: DoodleStyle = {}, fixedPx = false) { return this.shape((u) => { const a = u * Math.PI * 2.15; return [Math.cos(a) * (1 + u * 0.08), Math.sin(a) * 0.8 * (1 + u * 0.08)]; }, at, size, t0, 0.3, t1, s, fixedPx); }
  /** Four-point sparkle that pops and twinkles. */
  sparkle(at: Anchor, size: number, t0: number, t1: number, s: DoodleStyle = {}) {
    return this.add(t0, t1, (c, t, P, k) => { const p = P(at, t); if (!p) return; const tw = 0.6 + 0.4 * Math.sin((t - t0) * 18 + size), r = size * tw * (1 + 0.6 * Math.exp(-(t - t0) * 10)); this.style(c, { glow: 14, ...s }, k); c.beginPath(); c.moveTo(p[0], p[1] - r); c.quadraticCurveTo(p[0], p[1], p[0] + r, p[1]); c.quadraticCurveTo(p[0], p[1], p[0], p[1] + r); c.quadraticCurveTo(p[0], p[1], p[0] - r, p[1]); c.quadraticCurveTo(p[0], p[1], p[0], p[1] - r); c.fill(); });
  }
  arrow(a: Anchor, b: Anchor, t0: number, dur: number, t1: number, s: DoodleStyle = {}) {
    return this.add(t0, t1, (c, t, P, k) => { const pa = P(a, t), pb = P(b, t); if (!pa || !pb) return; const pts: [number, number][] = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u - Math.sin(u * Math.PI) * 40]); } this.style(c, s, k); const e = ease((t - t0) / dur); this.wobble(c, pts, e, Math.floor(t * 12) * 3.1, s.boil ?? 2); if (e >= 1) { const ang = Math.atan2(pb[1] - pts[22]![1], pb[0] - pts[22]![0]); c.beginPath(); c.moveTo(pb[0] - Math.cos(ang - 0.5) * 22, pb[1] - Math.sin(ang - 0.5) * 22); c.lineTo(pb[0], pb[1]); c.lineTo(pb[0] - Math.cos(ang + 0.5) * 22, pb[1] - Math.sin(ang + 0.5) * 22); c.stroke(); } });
  }
  /** Radial anime speed lines toward a screen point (0..1), density/strength envelope over [t0, t1]. */
  speedLines(t0: number, t1: number, centre: [number, number] = [0.5, 0.5], s: DoodleStyle & { n?: number; inner?: number } = {}) {
    return this.add(t0, t1, (c, t, _P, k) => {
      const f = Math.floor(t * 24), n = s.n ?? 70, cx = centre[0] * W, cy = centre[1] * H, R = Math.hypot(W, H) * 0.6;
      this.style(c, { color: '#fff', ...s, glow: 0 }, k * 0.9);
      for (let i = 0; i < n; i++) { const a = h1(f * 31 + i) * Math.PI * 2, r0 = R * ((s.inner ?? 0.45) + h1(f * 17 + i * 3) * 0.3), w = 1 + h1(i + f) * 4; c.lineWidth = w; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * R * 1.4, cy + Math.sin(a) * R * 1.4); c.stroke(); }
    });
  }
  /** Expanding halftone-dot shock ring around a world point. */
  halftoneRing(at: Anchor, t0: number, dur: number, maxR: number, s: DoodleStyle = {}) {
    return this.add(t0, t0 + dur, (c, t, P, k) => {
      const p = P(at, t); if (!p) return; const u = (t - t0) / dur, r = maxR * ease(u), wid = maxR * 0.18 * (1 - u * 0.5);
      this.style(c, { color: '#fff', ...s, glow: s.glow ?? 10 }, k * (1 - u));
      const step = 14; for (let y = -r - wid; y <= r + wid; y += step) for (let x = -r - wid; x <= r + wid; x += step) { const d = Math.hypot(x, y), q = 1 - Math.abs(d - r) / wid; if (q <= 0) continue; c.beginPath(); c.arc(p[0] + x, p[1] + y, (step * 0.45) * q, 0, Math.PI * 2); c.fill(); }
    });
  }
  /** Comic impact frame: 2-4 frames of paper-white wash with black ink burst lines from a screen point. */
  impact(t0: number, dur: number, centre: [number, number] = [0.5, 0.5], o: { ink?: string; paper?: string } = {}) {
    return this.add(t0, t0 + dur, (c, t) => {
      const u = (t - t0) / dur, cx = centre[0] * W, cy = centre[1] * H, f = Math.floor(t * 24);
      c.globalAlpha = 0.75 * (1 - u); c.shadowBlur = 0; c.fillStyle = o.paper ?? '#fff6e8'; c.fillRect(0, 0, W, H);
      c.globalAlpha = 1 - u * 0.6; c.fillStyle = o.ink ?? '#140c0c';
      for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2 + h1(f + i) * 0.1, r0 = 90 + h1(f * 7 + i) * 180, r1 = Math.hypot(W, H), wd = 0.012 + h1(i * 3 + f) * 0.03; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a - wd) * r1, cy + Math.sin(a - wd) * r1); c.lineTo(cx + Math.cos(a + wd) * r1, cy + Math.sin(a + wd) * r1); c.closePath(); c.fill(); }
    }, 0);
  }
  /** Kinetic accent word (hand-lettered style) popping at a world / screen anchor. */
  word(text: string, at: Anchor, t0: number, t1: number, s: DoodleStyle & { size?: number; rot?: number } = {}) {
    return this.add(t0, t1, (c, t, P, k) => {
      const p = P(at, t); if (!p) return; const pop = 1 + 0.5 * Math.exp(-(t - t0) * 12) * Math.cos((t - t0) * 30), sz = (s.size ?? 64) * pop, j = Math.floor(t * 12);
      c.save(); c.translate(p[0] + (h1(j) - 0.5) * 3, p[1] + (h1(j + 5) - 0.5) * 3); c.rotate((s.rot ?? -0.08) + (h1(j + 2) - 0.5) * 0.03);
      c.font = `900 ${sz}px "Arial Black", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.globalAlpha = k; c.lineWidth = sz * 0.16; c.strokeStyle = '#140c0c'; c.lineJoin = 'round'; c.shadowBlur = 0; c.strokeText(text, 0, 0);
      c.fillStyle = s.color ?? '#ffe14a'; c.shadowColor = s.color ?? '#ffe14a'; c.shadowBlur = s.glow ?? 18; c.fillText(text, 0, 0); c.restore();
    });
  }
  /** Draw every live item for time t with camera `cam`; returns the uploaded texture (or null when empty). */
  draw(t: number, cam: THREE.PerspectiveCamera): THREE.Texture | null {
    this.cam = cam; const live = this.items.filter((i) => t >= i.t0 && t < i.t1 + (i.tail ?? 0.3));
    if (!live.length) return null;
    const c = this.layer.ctx; this.layer.clear();
    for (const it of live) { const k = t < it.t1 ? 1 : 1 - (t - it.t1) / Math.max(1e-3, it.tail ?? 0.3); c.save(); it.draw(c, t, (a, tt) => this.proj(a, tt), Math.max(0, k)); c.restore(); }
    return this.layer.upload();
  }
}
