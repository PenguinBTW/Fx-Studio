// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 9 (117.5 - 132.5 s, optimist x2 + chant): the archipelago of act 8 breaks up. The temple island's flank shears
// off and the question is cut into the cliff behind it; islands crumble from underneath; the roof goes and the kids
// fall, holding hands, smashing through the second question laid out as rubble sheets, through the cloud deck into
// the grey. Every chant syllable is a ring of colour through the falling blocks. They land in soft ash.
import Act08, { TOP, SKY_ROOF, SKY_TEMPLE } from './act08';
import { GOLD, ASH, mixLook, bar } from '../world/stage';
import type { Shot } from '../../../engine/voxel/render/stage';
import type { Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, type Flight } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose } from '../../../engine/voxel/core/rig';
import { wordCells } from '../../../engine/voxel/core/font';
import { clamp, fbm2, hash2, lerp, smooth, type V3 } from '../../../engine/voxel/core/math';

const T0 = bar(62), T_END = bar(70), PI = Math.PI;
const LTXT = [['HOW', 'AM', 'I'], ['GONNA', 'BE', 'AN'], ['OPTIMIST'], ['ABOUT', 'THIS']];
const W1 = [0, 0.46, 0.84, 1.08, 1.26, 1.42, 1.66, 2.32, 2.7].map((d) => 118.86 + d);
const T_SPLIT = 117.75, T_DROP = 121.3, T_PUNCH = 124.84, T_HIT = 131.71, VF = 20.7;
const RINGS = [126.3, 127.25, 127.92, 128.64, 129.83, 130.55, 131.04];
const KX = 0, KZ = SKY_ROOF.z - 4.6, Y0 = SKY_ROOF.y + 1;
const kidY = (t: number) => { const a = Math.max(0, Math.min(t, T_HIT) - T_DROP); return Y0 - VF * (a - (1 - Math.exp(-2 * a)) / 2); };
const FLOOR = kidY(T_HIT);
const WALL = { x: -90, zc: SKY_TEMPLE.z, hw: 44, y0: 5, y1: SKY_TEMPLE.y };
// the second question: four rubble sheets hanging in the fall line, each smashed as the line ends
const L2 = [122.44, 123.36, 123.98, 124.5], SMASH = [123.2, 123.85, 124.4, 124.84], SS = 0.42;
const backOut = (u: number) => { const q = clamp(u) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
const ring = (t: number) => { let r = 0; for (const tr of RINGS) if (t >= tr && t < tr + 0.7) r = (t - tr) * 85; return r; };
const kick = (t: number) => { let e = 0; for (const w of W1) if (t > w) e += Math.exp(-(t - w) * 8); for (const w of SMASH) if (t > w) e += 1.6 * Math.exp(-(t - w) * 7); for (const w of RINGS) if (t > w) e += 0.8 * Math.exp(-(t - w) * 7); return Math.min(2, e); };

/** when the block at a sky cell lets go */
function crumbleT(x: number, y: number, z: number): number {
  const h = hash2(x * 7 + y * 3, z * 5 - y, 301);
  if (x >= WALL.x - 2 && x <= WALL.x && Math.abs(z - WALL.zc) <= WALL.hw && y >= WALL.y0 && y <= WALL.y1) return 123.2 + h * 0.5;      // the cliff itself holds until they are gone
  if (x > WALL.x && x < -70 && Math.abs(z - WALL.zc) <= WALL.hw + 6) return T_SPLIT + (WALL.y1 + 20 - y) * 0.012 + Math.abs(z - WALL.zc) * 0.006 + h * 0.3;
  if (Math.abs(x) < 30 && z < -104 && z > -152) return T_DROP - 0.75 + (y - (SKY_ROOF.y - 34)) * 0.022 + h * 0.2;                   // their island: from underneath, the roof last
  if (x < WALL.x - 2 && x > -150 && Math.abs(z - WALL.zc) < 50) return 122.6 + (y - 0) * 0.02 + h * 0.5;
  const c = hash2(Math.floor((x + 400) / 44), Math.floor((z + 400) / 44), 302);
  return 118.2 + c * 4.6 + (y - (TOP - 50)) * 0.022 + h * 0.4;
}

export default class Act09 extends Act08 {
  protected override build() {
    this.tOff = T_DROP + 0.25;
    this.skySpan = (x, y, z) => [-1, crumbleT(x, y, z)];
    this.deckSpan = (x, _y, z) => (Math.hypot(x * 9 - KX, z * 9 - KZ) < 15 ? [-1, T_PUNCH - 0.12 + hash2(x, z, 5) * 0.1] : null);
    super.build();
    const R = Math.round, fl: Flight[] = [];

    // ---- the question, cut into the cliff: glowing letters that light a word at a time
    const txt = new Grid('q1'), wt = new Map<string, number>(); let wi = 0;
    LTXT.forEach((line, li) => {
      const Cs = line.map((w) => wordCells(w, 'block')), width = Cs.reduce((a, c) => a + c.width, 0) + (line.length - 1) * 4; let c0 = -R(width / 2);
      Cs.forEach((C) => { const tw = W1[wi++]!; for (const [c, r] of C.cells) { const y = 34 - li * 8 + r, z = WALL.zc - (c0 + c); txt.set(WALL.x + 1, y, z, B.glowstone!); wt.set(`${y},${z}`, tw - 0.06 + c * 0.004); }
        for (let k = 0; k < 4; k++) this.fx.burst([WALL.x + 3, 37 - li * 8, WALL.zc - (c0 + (k / 3) * C.width)], tw, 9, PK.SPARK, { speed: 16, dir: [1, 0.2, 0], spread: 0.8, life: 1.0, size: 0.7, col: [1, 0.75, 0.3], gain: 6, jitter: 0.04 });
        c0 += C.width + 4; });
    });
    this.addGrid(txt, { constLight: [15, 15], castShadow: false, span: (_x, y, z) => [wt.get(`${y},${z}`)!, 123.2] });

    // ---- everything that lets go falls: a sample of the crumbling cells as tumbling blocks, dust at the big breaks
    let n = 0;
    this.skyGrid.each((x, y, z, id) => {
      const near = (x > WALL.x - 3 && x < -70) || (Math.abs(x) < 30 && z < -104 && z > -152), q = hash2(x * 3 + z, y * 7 - z, 311);
      if (q > (near ? 0.3 : 0.07) || n > 26000) return; n++;
      const tc = crumbleT(x, y, z), T = 2.6 + q * 9, out = x > WALL.x && x < -70 ? 14 : 5;
      fl.push({ id, p0: [x + 0.5, y + 0.5, z + 0.5], p1: [x + 0.5 + (hash2(x, z, 312) - 0.3) * out, y - 110 - q * 200, z + 0.5 + (hash2(z, y, 313) - 0.5) * 8], t0: tc, t1: tc + T, t2: tc + T, path: PATH.Ease, spin: 3 + q * 30, ax: [q - 0.15, 0.4, hash2(x, y, 314) - 0.5, 0], sky: 15 });
    });
    for (let i = 0; i < 40; i++) { const z = WALL.zc + (hash2(i, 1, 320) - 0.5) * 2 * WALL.hw, y = WALL.y0 + hash2(i, 2, 320) * 40; this.fx.burst([WALL.x + 5, y, z], T_SPLIT + (WALL.y1 + 20 - y) * 0.012 + 0.2, 6, PK.PUFF, { speed: 9, dir: [1, -0.3, 0], spread: 0.7, life: 2.4, size: 7, col: [0.8, 0.72, 0.62], gain: 0.55, jitter: 0.2 }); }
    for (let i = 0; i < 30; i++) { const a = hash2(i, 1, 321) * 6.283, r = hash2(i, 2, 321) * 13; this.fx.burst([Math.cos(a) * r, SKY_ROOF.y - 6 - hash2(i, 3, 321) * 18, SKY_ROOF.z - 6 + Math.sin(a) * r], T_DROP - 0.5 + hash2(i, 4, 321) * 0.7, 6, PK.PUFF, { speed: 6, dir: [0, -0.4, 0], spread: 0.9, life: 1.6, size: 3.2, col: [0.78, 0.7, 0.6], gain: 0.6, jitter: 0.1 }); }

    // ---- the second question: rubble sheets in the fall line, smashed through one by one
    const slabId = [B.stone!, B.andesite!, B.cobble!, B.stone_bricks!];
    LTXT.forEach((line, li) => {
      const C = wordCells(line.join(' '), 'block'), g = new Grid('q2'), y = kidY(SMASH[li]!) - 0.4, hw = C.width / 2, on = new Set(C.cells.map(([c, r]) => `${c},${r}`));
      for (let c = -3; c < C.width + 3; c++) for (let r = -3; r < C.height + 3; r++) {
        const edge = Math.min(c + 3, C.width + 2 - c, r + 3, C.height + 2 - r), isT = on.has(`${c},${r}`);
        if (!isT && edge < 2 && hash2(c, r, 330 + li) < 0.45) continue;
        const id = isT ? B.glowstone! : slabId[Math.floor(hash2(c, r, 331 + li) * 4)]!;
        g.set(c, 0, -r, id);
        const wp: V3 = [KX + (c + 0.5 - hw) * SS, y, KZ - 1.5 + (-r + C.height / 2) * SS], d = Math.hypot(wp[0] - KX, wp[2] - KZ) + 0.6, q = hash2(c, r, 332 + li), ts = SMASH[li]!;
        fl.push({ id, p0: wp, p1: [wp[0] + (wp[0] - KX) / d * (10 + q * 16), wp[1] - 20 - q * 60 - VF * 1.6, wp[2] + (wp[2] - KZ) / d * (10 + q * 16)], t0: ts, t1: ts + 1.6 + q, t2: ts + 1.6 + q, path: PATH.Ease, spin: 8 + q * 20, size: SS, glow: isT ? 0.8 : 0, ax: [q - 0.5, 0.3, 0.5 - q, 0], sky: 15, blk: isT ? 15 : 0 });
      }
      const pc = this.addPiece((t) => { const u = backOut((t - L2[li]! + 0.1) / 0.28); return { p: [KX - hw * SS, y - 0.5 * SS, KZ - 1.5 + (C.height / 2 + 1) * SS], q: [0, 0, 0, 1], s: SS * (0.25 + 0.75 * u) }; }, { visible: (t) => t > L2[li]! - 0.1 && t < SMASH[li]! });
      this.addGrid(g, { parent: pc.group, constLight: [15, 6], castShadow: false });
      this.fx.burst([KX, y, KZ], SMASH[li]!, 50, PK.BIT, { speed: 22, dir: [0, -0.5, 0], spread: 0.9, life: 1.4, size: 0.5, col: [0.7, 0.66, 0.6], gain: 1, jitter: 0.02 });
      this.fx.burst([KX, y, KZ], SMASH[li]!, 30, PK.SPARK, { speed: 26, dir: [0, -0.3, 0], spread: 1, life: 0.8, size: 0.4, col: [1, 0.8, 0.35], gain: 6, jitter: 0.02 });
    });

    // ---- through the deck
    for (let i = 0; i < 30; i++) this.fx.burst([KX + (hash2(i, 1, 340) - 0.5) * 22, -8 + hash2(i, 2, 340) * 12, KZ + (hash2(i, 3, 340) - 0.5) * 22], T_PUNCH - 0.1 + hash2(i, 4, 340) * 0.2, 6, PK.CLOUD, { speed: 22, dir: [0, -1, 0], spread: 0.8, life: 2.6, size: 14, col: [0.9, 0.9, 0.92], gain: 0.8, jitter: 0.2 });

    // ---- the grey below: rubble falling with them (some faster, some slower), a ring of sparks on every chant
    const dId = [B.stone!, B.andesite!, B.cobble!, B.stone_bricks!, B.dirt!, B.cut_sandstone!, B.quartz_block!, B.terracotta ?? B.bricks!];
    for (let i = 0; i < 2600; i++) {
      const h = (k: number) => hash2(i, k, 350), t0 = T_PUNCH - 1.5 + h(1) * (T_HIT - T_PUNCH + 1), T = 1.6 + h(2) * 2.6, a = h(3) * 6.283, r = 3.5 + Math.pow(h(4), 0.7) * 46, rel = (h(5) < 0.5 ? 1 : -1) * (26 + h(6) * 30);
      const x = KX + Math.cos(a) * r, z = KZ + Math.sin(a) * r, t1 = Math.min(t0 + T, T_HIT + 3);
      if (t1 > T_HIT - 1.2 && r < 16) continue;
      fl.push({ id: dId[Math.floor(h(7) * dId.length)]!, p0: [x, kidY(t0) + rel, z], p1: [x + (h(8) - 0.5) * 6, Math.max(FLOOR - 2, kidY(t1) - rel), z + (h(9) - 0.5) * 6], t0, t1, t2: t1, path: PATH.Ease, spin: 4 + h(10) * 18, size: h(11) < 0.1 ? 3 : h(11) < 0.3 ? 2 : 1, ax: [h(12) - 0.5, 0.3, h(13) - 0.5, 0], sky: 12 });
    }
    this.addFlights(fl);
    RINGS.forEach((tr) => { const y = kidY(tr); for (let k = 0; k < 28; k++) { const a = (k / 28) * 6.283; this.fx.burst([KX + Math.cos(a) * 2, y - 1, KZ + Math.sin(a) * 2], tr, 5, PK.SPARK, { speed: 46, dir: [Math.cos(a), -0.42, Math.sin(a)], spread: 0.12, life: 0.7, size: 0.5, col: [1, 0.78, 0.32], gain: 7, jitter: 0.02 }); } });

    // ---- the ash plain they land in
    const ash = new Grid('ash'), powder = B.light_gray_concrete_powder ?? B.gravel ?? B.andesite!, grey = B.gravel ?? B.andesite!, AX = R(KX), AZ = R(KZ), AY = R(FLOOR) - 1;
    for (let x = -70; x <= 70; x++) for (let z = -70; z <= 70; z++) {
      const d = Math.hypot(x, z); if (d > 70) continue;
      const h = R((fbm2(x * 0.045, z * 0.045, 360, 3) - 0.5) * 9 * smooth(7, 34, d));
      for (let k = h - 2; k <= h; k++) ash.set(AX + x, AY + k, AZ + z, hash2(x, z, 361) < 0.16 ? grey : powder);
      if (d > 14 && hash2(x, z, 362) < 0.004) for (let k = 1, m = 2 + Math.floor(hash2(x, z, 363) * 7); k <= m; k++) ash.set(AX + x, AY + h + k, AZ + z, k === m && m > 4 ? B.chiseled_quartz_block! : B.quartz_pillar!);
    }
    this.addGrid(ash, { constLight: [13, 0] });
    for (let i = 0; i < 46; i++) { const a = hash2(i, 1, 370) * 6.283, r = hash2(i, 2, 370) * 5; this.fx.burst([KX + Math.cos(a) * r, FLOOR + 0.4, KZ + Math.sin(a) * r], T_HIT + hash2(i, 3, 370) * 0.05, 8, PK.PUFF, { speed: 13, dir: [Math.cos(a), 0.9, Math.sin(a)], spread: 0.5, life: 2.2, size: 2.6, col: [0.78, 0.78, 0.8], gain: 0.5, jitter: 0.1 }); }
    this.fx.burst([KX, FLOOR + 0.5, KZ], T_HIT, 120, PK.BIT, { speed: 17, dir: [0, 1, 0], spread: 0.8, life: 2, size: 0.45, col: [0.72, 0.72, 0.74], gain: 1, jitter: 0.02 });
  }

  protected override lookAt(t: number): Look {
    const k = kick(t);
    if (t < T_PUNCH) {
      const w = smooth(T_SPLIT, T_DROP + 2, t) * 0.55, L = mixLook(GOLD, ASH, w), c = smooth(T_PUNCH - 0.45, T_PUNCH, t);
      return { ...L, fog: [lerp(L.fog[0]!, 0.95, c), lerp(L.fog[1]!, 0.95, c), lerp(L.fog[2]!, 0.97, c)], fogDensity: 0.0016 + w * 0.002 + c * c * 0.2 };
    }
    const c = 1 - smooth(T_PUNCH, T_PUNCH + 0.5, t), hit = t > T_HIT ? Math.exp(-(t - T_HIT) * 2.2) : 0, g = 0.3 + k * 0.04;
    return { ...ASH, fog: [lerp(g, 0.95, c), lerp(g, 0.95, c), lerp(g + 0.02, 0.97, c)], fogDensity: 0.007 + c * c * 0.2 + hit * 0.02 + smooth(T_HIT - 2.5, T_HIT, t) * 0.004, rays: 0 };
  }

  protected override update(t: number) {
    const U = this.U, y = kidY(t), below = t >= T_PUNCH, r = ring(t);
    this.fx.u.uSat.value = below ? 0.45 : 1;
    if (below) { U.uWorldSat.value = 0.1; U.uMemOut.value.setRGB(0.8, 0.81, 0.84); U.uMem.value.set(KX, y, KZ, r); U.uMemEdge.value.set(1.2, 0.78, 0.28, 2.5 + r * 0.05); }
    else { U.uWorldSat.value = lerp(1, 0.6, smooth(T_SPLIT, T_PUNCH, t)); U.uMemOut.value.setRGB(1, 1, 1); U.uMem.value.set(0, 0, 0, 1e5); U.uMemEdge.value.set(0, 0, 0, 9); }
    const fall = smooth(T_DROP - 0.05, T_DROP + 0.45, t), hit = t >= T_HIT, look = smooth(T0 + 0.2, T0 + 0.9, t) * (1 - fall), sh = kick(t) * (1 - fall) + (t < T_DROP ? smooth(T_DROP - 1.2, T_DROP, t) * 1.4 : 0);
    const yaw = lerp(PI, PI + 1.15, look) + fall * (t - T_DROP) * 0.5, jx = Math.sin(t * 43) * 0.04 * sh, sep = lerp(0.9, 1.5, fall);
    const dive = (ph: number) => ({ ...POSES.fall(t * 1.4 + ph), tilt: [-1.15 + Math.sin(t * 2.3 + ph) * 0.12, Math.sin(t * 1.7 + ph) * 0.15] } as any);
    let pw = lerpPose(lerpPose(POSES.holdHand(t, -1), POSES.lookUp(t), 0.35), dive(0), fall), pm = lerpPose(lerpPose(POSES.holdHand(t, 1), POSES.lookUp(t + 1), 0.35), dive(1.7), fall);
    if (hit) { const l = Math.exp(-(t - T_HIT) * 3); pw = lerpPose(POSES.sit(t), POSES.land(1), l); pm = lerpPose(POSES.sit(t + 1), POSES.land(1), l); }
    const c = Math.cos(yaw), s = Math.sin(yaw), sink = hit ? -0.15 : 0, bob = fall * (1 - +hit);
    this.wren.set({ p: [KX + c * sep + jx, y + sink + bob * Math.sin(t * 3.1) * 0.25, KZ - s * sep], yaw: hit ? 0.3 : yaw }, pw, 1, 0);
    this.milo.set({ p: [KX - c * sep - jx, y + sink + bob * Math.sin(t * 2.7 + 1) * 0.25, KZ + s * sep], yaw: hit ? -0.3 : yaw }, pm, 1, 0);
    const face = hit ? 'blink' : t > T_SPLIT ? 'surprise' : 'smile'; this.wren.setFace(face); this.milo.setFace(face);
    this.doves.update(t); this.doves.mesh.visible = t < T_PUNCH;
  }

  protected override shot(t: number): Shot {
    const y = kidY(t), k = kick(t), F = 3000, mix = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
    const s0 = super.shot(T0 - 0.001);
    // B: over their shoulders at the cliff
    const ub = smooth(T0, T_DROP, t), pB: V3 = [lerp(-22, -36, ub), lerp(42, 30, ub), lerp(-110, -90, ub)], lB: V3 = [WALL.x, lerp(28, 23, ub), WALL.zc];
    // C: above them, falling, looking down the fall line
    const pC: V3 = [KX, y + 10.5, KZ + 6.5], lC: V3 = [KX, y - 8, KZ - 2.2];
    // D: orbiting them in the grey
    const a = 0.9 + (t - T_PUNCH) * 0.33, d = lerp(12, 6.2, smooth(T_PUNCH, T_PUNCH + 2.5, t)), pD: V3 = [KX + Math.sin(a) * d, y + lerp(5, -2.5, smooth(T_PUNCH, T_HIT - 1, t)), KZ + Math.cos(a) * d], lD: V3 = [KX, y + 1, KZ];
    // E: on the ash, looking up as they arrive
    const ae = 0.9 + (T_HIT - T_PUNCH) * 0.33, pE: V3 = [KX + Math.sin(ae) * 8.5, FLOOR + 1.7, KZ + Math.cos(ae) * 9.5], lE: V3 = [KX, Math.max(y, FLOOR) + 1.2, KZ];
    let p: V3, l: V3, fov: number;
    if (t < T_DROP) { const u = smooth(T0, T0 + 1.3, t), back = smooth(T_DROP - 0.45, T_DROP, t) * 0.5; p = mix(s0.p as V3, pB, u); l = mix(mix(s0.l as V3, lB, smooth(T0, T0 + 0.9, t)), [KX, y, KZ], back); fov = lerp(s0.fov ?? 60, lerp(52, 46, ub), u); }
    else if (t < T_PUNCH) { const u = smooth(T_DROP, T_DROP + 1.0, t); p = mix(pB, pC, u); l = mix(mix(lB, [KX, y, KZ], 0.5 + 0.5 * smooth(T_DROP, T_DROP + 0.3, t)), lC, smooth(T_DROP + 0.3, T_DROP + 1.0, t)); fov = lerp(46, 66, u); }
    else { const u = smooth(T_PUNCH, T_PUNCH + 0.9, t), e = smooth(T_HIT - 1.5, T_HIT - 0.35, t); p = mix(mix(pC, pD, u), pE, e); l = mix(mix(lC, lD, u), lE, e); fov = lerp(lerp(66, 56, u), 50, e); }
    const sh = k * 0.11 + (t < T_DROP ? smooth(T_DROP - 1.2, T_DROP, t) * 0.12 : 0) + (t > T_HIT ? Math.exp(-(t - T_HIT) * 5) * 0.5 : 0);
    p = [p[0] + Math.sin(t * 47) * sh, p[1] + Math.sin(t * 59 + 2) * sh, p[2] + Math.sin(t * 53 + 1) * sh * 0.5];
    return { p, l, fov, shadowAt: [KX, t < T_DROP + 0.5 ? TOP : y, KZ - (t < T_DROP + 0.5 ? 10 : 0)], shadowExt: t < T_DROP + 0.5 ? 120 : 60, aperture: 0, far: F };
  }
}
