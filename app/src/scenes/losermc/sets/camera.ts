// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Camera choreography for the losermc intro: per-shot keyed Hermite splines (non-uniform Catmull-Rom tangents) +
// follow cams locked to Kit's closed-form path + an energy layer (handheld drift, stab kicks). Pure: QA imports it.
// Hard cuts: 3.78 (stab 2), 4.92 (run B into the stair column), 9.68 is an impact frame (same camera).
import { kitAt, M, TOWER as T, KIT_E, MON_CX } from './layout';

export type V3 = [number, number, number];
export interface Key { t: number; p: V3; l: V3; fov: number; roll?: number }
export interface Cam { p: V3; l: V3; fov: number; roll: number; focus: number; aperture: number; shot: string }

function herm(keys: Key[], t: number, get: (k: Key) => number) {
  const n = keys.length;
  if (t <= keys[0]!.t) return get(keys[0]!);
  if (t >= keys[n - 1]!.t) return get(keys[n - 1]!);
  let i = 0; while (i < n - 2 && t > keys[i + 1]!.t) i++;
  const a = keys[i]!, b = keys[i + 1]!, h = b.t - a.t, u = (t - a.t) / h;
  const tan = (j: number) => { const p = keys[Math.max(0, j - 1)]!, q = keys[Math.min(n - 1, j + 1)]!; return (get(q) - get(p)) / Math.max(1e-6, q.t - p.t); };
  const m0 = (i === 0 ? 0 : tan(i)) * h, m1 = (i + 1 === n - 1 ? 0 : tan(i + 1)) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * get(b) + (u3 - u2) * m1;
}
function track(keys: Key[], t: number) {
  return {
    p: [herm(keys, t, (k) => k.p[0]), herm(keys, t, (k) => k.p[1]), herm(keys, t, (k) => k.p[2])] as V3,
    l: [herm(keys, t, (k) => k.l[0]), herm(keys, t, (k) => k.l[1]), herm(keys, t, (k) => k.l[2])] as V3,
    fov: herm(keys, t, (k) => k.fov), roll: herm(keys, t, (k) => k.roll ?? 0),
  };
}
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sm = (a: number, b: number, t: number) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const kitHead = (t: number, dy = 1.6): V3 => { const k = kitAt(t); return [k.x, k.y + dy, k.z]; };

// S1 -> S2 -> S4: macro creep on the main wheel's teeth in the moonbeam, pull-back reveal, swing over the gantry, down to Kit
const A: Key[] = [
  { t: 0.0, p: [3.6, 49.8, 2.6], l: [0.6, 54.6, -5.5], fov: 46, roll: 0.05 },
  { t: 0.86, p: [3.0, 50.3, 1.0], l: [1.6, 52.4, -8.8], fov: 44, roll: 0.03 },
  { t: 1.5, p: [-1.0, 49.6, -1.0], l: [0.3, 46.0, -12.0], fov: 52, roll: 0.02 },
  { t: 2.39, p: [-0.9, 48.9, 9.6], l: [0.0, 42.0, -11.5], fov: 62, roll: 0.0 },
  { t: 2.95, p: [-2.6, 47.6, 6.2], l: [-6.5, 39.0, -6.5], fov: 56, roll: -0.03 },
  { t: 3.78, p: [-6.4, 40.0, 1.6], l: [-8.4, 37.3, -5.9], fov: 46, roll: -0.01 },
];
// S5: hard cut, low under the pendulum: the heart bob sweeps through the foreground, Kit high above looks up
const B5: Key[] = [
  { t: 3.78, p: [12.2, 38.6, 7.6], l: [-8.2, 37.6, -5.8], fov: 56, roll: -0.04 },
  { t: 4.92, p: [11.4, 38.9, 6.8], l: [-8.3, 37.9, -5.9], fov: 52, roll: -0.02 },
];
// S7: rise out of the stair column, over the post lanterns, settle behind Kit -> the dial
const C7: Key[] = [
  { t: 6.62, p: [-5.2, 46.0, -1.3], l: [-1.0, 46.0, -0.6], fov: 60 },
  { t: 6.86, p: [-2.6, 47.8, -3.8], l: [0.5, 47.5, 6], fov: 58 },
  { t: 7.15, p: [0.5, 47.2, -5.7], l: [0.5, 50.0, 15], fov: 56 },
  { t: 8.1, p: [0.5, 47.1, -3.9], l: [0.5, 50.2, 15], fov: 52 },
];

/** World-space centres + onsets of the lyric words (set by the scene / QA); S12 leads with the forming word. */
let ANCH: { t: number; p: V3 }[] = [];
export function setWordAnchors(a: { t: number; p: V3 }[]) { ANCH = a.slice().sort((x, y) => x.t - y.t); }
function activeAnchor(t: number): V3 | null {
  let cur: V3 | null = null, prev: V3 | null = null, tc = 0;
  for (const a of ANCH) if (a.t - 0.35 <= t) { prev = cur; cur = a.p; tc = a.t; }
  if (!cur) return ANCH[0]?.p ?? null;
  if (!prev) return cur;
  return lerp3(prev, cur, sm(tc - 0.35, tc - 0.05, t));
}

export function camAt(t: number): Cam {
  let c: { p: V3; l: V3; fov: number; roll: number }, shot = '', focus = 6, aperture = 10;
  if (t < 3.78) {
    c = track(A, t); shot = t < 0.86 ? 'S1' : t < 2.39 ? 'S2' : 'S4';
    focus = t < 0.95 ? 9 : t < 2.5 ? 14 : dist(c.p, [-8.5, 37.3, -5.9]); aperture = t < 0.95 ? 12 : 7;
  } else if (t < 4.92) {
    c = track(B5, t); shot = 'S5'; focus = dist(c.p, [-8.5, 37.5, -5.9]); aperture = 6;
  } else if (t < 6.62) {
    // S6: inside the spiral-stair column: Kit circles the camera as the flights pop around it
    shot = 'S6';
    const k = kitAt(t), h = T.helix;
    const away = Math.atan2(k.z - h.cz, k.x - h.cx) + Math.PI;
    const y = Math.max(37.4, k.y + 1.9);
    c = { p: [h.cx + Math.cos(away) * 0.9, y, h.cz + Math.sin(away) * 0.9], l: kitHead(t, 1.3), fov: 64, roll: 0.05 * Math.sin(t * 2.1) };
    if (t < 5.0) c.l = lerp3([-7.4, 37.0, -4.4], c.l, sm(4.92, 5.0, t));
    focus = dist(c.p, c.l); aperture = 5;
  } else if (t < 8.1) {
    c = track(C7, t); shot = 'S7'; focus = t < 7.0 ? 4 : 17; aperture = 4;
  } else if (t < 9.54) {
    shot = 'S8';
    const u = sm(8.1, 9.54, t);
    c = { p: lerp3([0.45, 45.1, -5.4], [0.6, 45.3, -2.6], u), l: lerp3([0.3, 47.6, 14], [0.4, 47.2, 14], u), fov: 50, roll: -0.02 };
    focus = Math.abs(c.p[2] - kitAt(t).z); aperture = 9;
  } else if (t < 10.72) {
    // S9: push in, impact frame on the slam; bullet-time orbit through the freeze
    shot = 'S9';
    const kh = kitHead(t, 1.45);
    if (t < 10.0) {
      const u = sm(9.54, 10.0, t);
      c = { p: lerp3([0.7, 45.4, -1.8], [1.5, 45.6, 2.0], u), l: lerp3([0.5, 46.6, 9], kh, u), fov: 48 - u * 6, roll: 0 };
    } else {
      const u = sm(10.0, 10.72, t), phi = 1.05 - u * 2.1, R = 3.3;
      c = { p: [kh[0] + R * Math.sin(phi), kh[1] + 0.05, kh[2] + R * Math.cos(phi)], l: [kh[0], kh[1] - 0.25, kh[2]], fov: 46, roll: 0.05 * Math.sin(u * 3.1) };
    }
    focus = t < 10.0 ? 2.6 : 3.3; aperture = 12;
  } else if (t < 12.62) {
    // S10/S11: follow behind the sprint, through the shattering dial, out over the city
    shot = t < M.drop ? 'S10' : 'S11';
    const k = kitAt(t);
    const lag = Math.min(1, (t - 10.72) / 0.35);
    const fp: V3 = [k.x + 0.8, Math.max(k.y + 1.9, 45.7), k.z - 3.7];
    const from = camAt(10.7199).p;
    c = { p: lerp3(from, fp, sm(0, 1, lag)), l: [k.x - 0.2, k.y + 1.3, k.z + 7], fov: 58 + sm(11.6, 12.4, t) * 10, roll: -0.03 * sm(11.8, 12.3, t) };
    focus = 3.9; aperture = 5;
  } else {
    // S12/S13: chase along the viaduct watching the floating rows assemble, then crane up/back to the hero wide
    shot = t < M.bar5 ? 'S12' : 'S13';
    const k = kitAt(Math.min(t, 16.15));
    const chase: V3 = [k.x + 1.3, k.y + 5.6, k.z - 6.4];
    const look = sm(12.5, 12.85, t);
    const wa = activeAnchor(t) ?? [MON_CX, 60, 51];
    const chaseL: V3 = lerp3([k.x - 1.5, k.y + 2.4, k.z + 12], lerp3([k.x, k.y + 1, k.z + 4], wa, 0.8), look);
    chase[2] = Math.max(chase[2], 18.6);
    const emerge = sm(12.42, 13.05, t);
    const from = camAt(12.6199);
    let p = lerp3(from.p, chase, emerge), l = lerp3(from.l, chaseL, emerge);
    // the lift: swoop round his right side to a low angle as the last word erupts under him
    const lk = kitAt(t);
    const liftP: V3 = [2.2, 48.6 + sm(16.3, 16.8, t) * 4.2, 32.6], liftL: V3 = [lk.x, lk.y + 0.9, lk.z];
    const li = sm(16.17, 16.42, t) * (1 - sm(16.95, 17.6, t));
    p = lerp3(p, liftP, li); l = lerp3(l, liftL, li);
    // then the reveal: pull back and up to the end card with the whole line
    const hero: V3 = [11.5, 56.5, 20.6], heroL: V3 = [11.5, 55.5, 50];
    const hk = sm(16.95, 17.6, t);
    p = lerp3(p, hero, hk); l = lerp3(l, heroL, hk);
    const creep = Math.max(0, t - 17.6);
    p = add(p, [0, 0.35 * creep, 0.25 * creep]);
    c = { p, l, fov: 62 + 6 * sm(12.6, 13.2, t) * (1 - li) + 6 * hk - creep * 1.2 - li * 4, roll: 0.012 * Math.sin(t * 0.9) * hk - 0.06 * li };
    if (li > 0.5) { focus = dist(p, liftL); aperture = 6; }
    else { focus = dist(p, [KIT_E.x, 51, KIT_E.z]) * hk + 8 * (1 - hk); aperture = 3 + 2 * (1 - hk); }
  }
  // energy layer: handheld drift + kicks on the stabs and the drop (calmer in the macro and the bullet-time)
  const amp = shot === 'S9' && t >= 10.0 ? 0.01 : shot === 'S1' ? 0.015 : shot === 'S6' ? 0.025 : 0.05;
  const n = (f: number, ph: number) => Math.sin(t * f * 0.7 + ph) * 0.8 + Math.sin(t * f * 1.13 + ph * 1.7) * 0.2;
  c.p = add(c.p, [n(1.3, 0.2) * amp, n(1.7, 1.1) * amp * 0.7, n(1.1, 2.3) * amp]);
  c.l = add(c.l, [n(0.9, 3.1) * amp * 1.5, n(1.2, 0.7) * amp, 0]);
  // smooth 'breath' on the stabs (eased in and out — no instantaneous FOV punch)
  let kick = 0; for (const s of [...M.stab, M.drop]) { const d = t - s + 0.06; if (d > 0 && d < 0.9) kick += Math.sin(Math.PI * Math.min(1, d / 0.9)) ** 2 * 1.6; }
  return { p: c.p, l: c.l, fov: c.fov - kick, roll: c.roll, focus, aperture, shot };
}
