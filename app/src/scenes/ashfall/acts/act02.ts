// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Act 2 (16.2 - 31.2 s, verse 1): Milo's rooftop workshop. "left to my own devices": he pulls the lever and every
// device switches on in a chain, one per beat, and the machines throw the line up onto the roof sign. "many days fell
// away": the sun races over three times while the second line drops off the sign letter by letter; last to go is the
// gold tile, and the camera follows it over the edge.
import { AshStage, GOLD, mixLook, bar, BEAT, BAR0 } from '../world/stage';
import { camTrack, type CamKey, type Shot } from '../../../engine/voxel/render/stage';
import { LOOKS, type Look } from '../../../engine/voxel/render/looks';
import { PK } from '../../../engine/voxel/render/particles';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import { PATH, type Flight } from '../../../engine/voxel/core/choreo';
import { POSES, lerpPose } from '../../../engine/voxel/core/rig';
import { VoxelCharacter } from '../../../engine/voxel/render/character';
import { wordCells } from '../../../engine/voxel/core/font';
import { hash3, norm, qAxis, qMul, smooth, type Q4, type V3 } from '../../../engine/voxel/core/math';
import { WORKSHOP, FORUM_Y } from '../world/vesper';
import { MILO } from '../world/cast';

const W = WORKSHOP, DECK = FORUM_Y + 21;          // y a character stands at on the roof
const SX = W.x0 + 8.6, CZ = (W.z0 + W.z1) / 2 + 0.5; // sign plane (faces +x), centre z
const T_LEVER = bar(8, 2);
const ON = { g1: T_LEVER, g2: bar(8, 3), g3: bar(9), ham: bar(9, 1), arm: bar(9, 2), mill: bar(9, 3), puff: bar(10) };
const L1 = [17.42, 17.74, 18.16, 18.76, 19.72, 19.96, 20.62];   // I was left to my own devices
const L2 = [25.06, 25.38, 26.1, 27.26];                         // many days fell away
const T_L1OUT = bar(12) - 0.25, T_FALL0 = 28.15, T_TILE = 30.0;
const TILE0: V3 = [SX - 1, DECK + 14.4, CZ], STREET: V3 = [W.x1 + 4.5, FORUM_Y + 1.3, CZ];
/** angle of a device that spins up from rest at t0 to 1 rad/s per unit speed */
const spun = (t: number, t0: number) => { const u = t - t0; return u <= 0 ? 0 : u < 0.6 ? (u * u) / 1.2 : u - 0.3; };
const qX = (a: number): Q4 => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];

function gear(r: number, teeth: number, id: number, hub: number) {
  const g = new Grid('gear'), R = Math.ceil(r + 2);
  for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
    const d = Math.hypot(y, z), a = Math.atan2(z, y);
    const tooth = d <= r + 1.3 && d > r - 0.5 && Math.cos(teeth * a) > 0.15, rim = d <= r && d > r - 1.6, spoke = d <= r && (Math.abs(y) < 0.6 || Math.abs(z) < 0.6), core = d < 1.6;
    if (tooth || rim || spoke || core) g.set(0, y, z, core ? hub : id);
  }
  return g;
}
function ring(r: number, id: number) {
  const g = new Grid('ring'), R = Math.ceil(r + 1);
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (Math.abs(Math.hypot(x, z) - r) < 0.55) g.set(x, 0, z, id);
  return g;
}
function blades() {
  const g = new Grid('mill');
  for (let k = 1; k <= 6; k++) for (let w = 0; w <= (k > 1 ? 1 : 0); w++) {
    const id = k === 1 ? B.spruce_planks! : (k + w) % 2 ? B.white_wool! : B.red_wool!;
    g.set(0, k, w, id); g.set(0, -k, -w, id); g.set(0, -w, k, id); g.set(0, w, -k, id);
  }
  g.set(0, 0, 0, B.copper_block!);
  return g;
}

export default class Act02 extends AshStage {
  private milo!: VoxelCharacter;
  protected build() {
    this.look = GOLD;
    this.city(); this.volcano();
    const cu = B.cut_copper!, wood = B.stripped_spruce_log!;
    // ---- static rig: dark sign board over the pergola, machine wall behind the gears, lever, stands
    const rig = new Grid('rig'), fx = W.x0 + 8, y0 = DECK + 7, zA = W.z0 - 2, zB = W.z1 + 2;
    for (let z = zA; z <= zB; z++) for (let y = y0; y <= y0 + 6; y++) {
      const edge = y === y0 || y === y0 + 6 || z === zA || z === zB;
      rig.set(fx - 1, y, z, edge ? wood : B.dark_oak_planks!); if (edge) rig.set(fx, y, z, (z + y) % 4 === 0 ? B.copper_block! : wood);
    }
    for (let z = W.z0 + 1; z <= W.z1 - 1; z++) for (let y = DECK; y <= DECK + 5; y++) rig.set(fx - 2, y, z, (y + z) % 5 === 0 ? B.polished_blackstone! : B.deepslate_bricks!);
    for (const z of [zA, zB]) for (let y = y0 + 7; y <= y0 + 9; y++) rig.set(fx - 1, y, z, wood);        // crown masts: mill + armillary
    rig.set(W.x1 - 2, DECK, W.z1 - 6, B.stone_bricks!); rig.set(W.x1 - 2, DECK + 1, W.z1 - 6, B.redstone_block!); // lever
    for (let y = y0 + 1; y <= y0 + 4; y++) rig.set(W.x0 + 4, y - 7 + 6, W.z0 + 2, B.bricks!);
    for (const z of [W.z1 - 1, W.z1 - 3]) rig.set(W.x1 - 5, DECK, z, B.stone_bricks!);                   // anvils under the hammers
    this.addGrid(rig, { constLight: [15, 0] });

    // ---- devices (rigid pieces, pose = f(t))
    const piece = (g: Grid, pose: (t: number) => { p: V3; q: Q4 }) => {
      const pc = this.addPiece((t) => ({ ...pose(t), s: 1 })); const ch = this.addGrid(g, { parent: pc.group, constLight: [15, 0] });
      ch.position.set(-0.5, -0.5, -0.5); ch.updateMatrix(); return pc;
    };
    const gx = fx - 0.5, GY = DECK + 3, G1: V3 = [gx, GY, CZ + 5.5], G2: V3 = [gx, GY + 0.3, CZ], G3: V3 = [gx, GY, CZ - 5.5];
    piece(gear(2.1, 6, B.orange_terracotta!, B.gold_block!), (t) => ({ p: G1, q: qX(spun(t, ON.g1) * 1.6) }));
    piece(gear(1.9, 5, B.gold_block!, B.orange_terracotta!), (t) => ({ p: G2, q: qX(-spun(t, ON.g2) * 1.6 * (6 / 5) + 0.3) }));
    piece(gear(2.1, 6, B.orange_terracotta!, B.gold_block!), (t) => ({ p: G3, q: qX(spun(t, ON.g3) * 1.6 + 0.26) }));
    const AC: V3 = [fx - 0.5, y0 + 12.5, zA + 0.5], MC: V3 = [fx + 0.6, y0 + 10.5, zB + 0.5];
    ([[2.7, [1, 0, 0.3], [0, 1, 0], 1.7, B.gold_block!], [2.1, [0, 0, 1], [1, 0.4, 0], -2.3, B.copper_block!], [1.5, [1, 0, 0], [0.2, 0, 1], 3.1, B.gold_block!]] as const).forEach(([r, tilt, ax, sp, id], i) =>
      piece(ring(r, id), (t) => ({ p: AC, q: qMul(qAxis(norm(ax as unknown as V3), spun(t, ON.arm) * sp), qAxis(norm(tilt as unknown as V3), 0.5 + i * 0.9)) })));
    { const g = new Grid('core'); g.set(0, 0, 0, B.glowstone!); piece(g, () => ({ p: AC, q: [0, 0, 0, 1] })); }
    piece(blades(), (t) => ({ p: MC, q: qX(spun(t, ON.mill) * 2.4) }));
    [W.z1 - 1, W.z1 - 3].forEach((z, i) => {
      const g = new Grid('ham'); g.set(0, 0, 0, B.iron_block!); g.set(0, 1, 0, wood); g.set(0, 2, 0, wood);
      piece(g, (t) => { let ph = (t - BAR0) / BEAT + 0.1 + i * 0.5; ph -= Math.floor(ph); const h = t < ON.ham ? 1.5 : ph < 0.1 ? 1.5 * (1 - ph / 0.1) : 1.5 * smooth(0.1, 0.95, ph); return { p: [W.x1 - 4.5, DECK + 1.5 + h, z + 0.5], q: [0, 0, 0, 1] }; });
    });

    // ---- the sign: sub-voxel copper letters thrown up by the machines (flights all the way: in, hold, out)
    const fl: Flight[] = [], srcs: V3[] = [G1, G2, G3, MC];
    const line = (rows: string[], S: number, times: number[], id: number, out: (wi: number, li: number, c: V3, n: number) => Flight | null) => {
      let wBase = 0, liBase = 0;
      rows.forEach((row, ri) => {
        const C = wordCells(row, 'block'), yb = y0 + 1.2 + (rows.length - 1 - ri) * (7 * S + 0.55), zl = CZ + (C.width * S) / 2;
        const chars = [...row], wOf: number[] = [], lOf: number[] = []; let w = 0, l = 0;
        chars.forEach((ch) => { if (ch === ' ') { w++; wOf.push(-1); lOf.push(-1); } else { wOf.push(w); lOf.push(l++); } });
        C.cells.forEach(([c, r], n) => {
          const ci = C.spans.findIndex(([a, ww]) => c >= a && c < a + ww), wi = wBase + wOf[ci]!, li = liBase + lOf[ci]!;
          const p1: V3 = [SX, yb + (r + 0.5) * S, zl - (c + 0.5) * S], h = hash3(c, r, ri * 7 + rows.length), src = srcs[(wi + ri) % srcs.length]!;
          const t1 = times[wi]! + 0.02 + h * 0.16, o = out(wi, li, p1, n + ri * 997);
          fl.push({ id, p0: [src[0] + 0.6, src[1], src[2]], p1, t0: t1 - 0.55 - h * 0.2, t1, t2: o ? o.t0 : 1e7, path: PATH.Arc, lift: 0.35, spin: 7, s0: 0.4, size: S, glow: 0.5, ax: [h - 0.5, 0.4, 0.3, 0.2], sky: 15 });
          if (o) fl.push(o);
        });
        wBase += w + 1; liBase += l;
      });
    };
    // line 1 is sucked into the armillary's core when the days start to run
    line(['I WAS LEFT TO', 'MY OWN DEVICES'], 0.22, L1, B.gold_block!, (_w, _l, c, n) => {
      const h = hash3(n, 3, 1), t0 = T_L1OUT + h * 0.35;
      return { id: B.gold_block!, p0: c, p1: [AC[0], AC[1], AC[2]], t0, t1: t0 + 0.75, t2: t0 + 0.75, path: PATH.Vortex, ax: [AC[0] + 1.5, AC[2] + 3, 1, 0], spin: 9, s0: 1, size: 0.22, glow: 0.8, sky: 15 };
    });
    // line 2 falls away one letter at a time and lies on the deck
    const NL = 16;
    line(['MANY DAYS', 'FELL AWAY'], 0.3, L2, B.gold_block!, (_w, li, c, n) => {
      const h = hash3(n, 5, 2), h2 = hash3(n, 9, 4), t0 = T_FALL0 + (li / NL) * (T_TILE - T_FALL0 - 0.1) + h * 0.12;
      const p1: V3 = [SX + 1.2 + h * 5.5, DECK + 0.15, c[2] + (h2 - 0.5) * 3], T = Math.sqrt((2 * (c[1] - p1[1])) / 30) * 1.1;
      return { id: B.gold_block!, p0: c, p1, t0, t1: t0 + T, t2: 1e7, path: PATH.Ballistic, spin: 6 + h2 * 8, ax: [h - 0.5, h2 - 0.5, 0.5, 0], size: 0.3, sky: 15, q1: qAxis([0, 1, 0], h * 6) };
    });
    // the gold tile rides the top of the sign until the last letter goes
    fl.push({ id: B.gold_block!, p0: TILE0, p1: TILE0, t0: -1, t1: -0.5, t2: T_TILE, path: PATH.Ease, size: 0.7, sky: 15 });
    fl.push({ id: B.gold_block!, p0: TILE0, p1: STREET, t0: T_TILE, t1: T_TILE + 1.5, t2: 1e7, path: PATH.Ballistic, spin: 14, ax: [0.3, 0.2, 0.9, 0], size: 0.7, glow: 0.6, sky: 15 });
    this.addFlights(fl);

    this.milo = new VoxelCharacter(MILO, 5); this.S.add(this.milo.root);

    // ---- air
    this.fx.field(PK.DUST, 900, [60, 34, 60], [1, 0.82, 0.55], 1.5, 0.05, 41);
    for (const [k, p] of Object.entries({ g1: G1, g2: G2, g3: G3, ham: [W.x1 - 4.5, DECK + 1.2, W.z1 - 1.5] as V3, arm: AC, mill: MC }))
      this.fx.burst([p[0] + 0.8, p[1], p[2]], ON[k as keyof typeof ON], 46, PK.SPARK, { speed: 6, dir: [1, 0.6, 0], spread: 0.8, life: 0.9, size: 0.1, col: [1, 0.72, 0.3], gain: 7 });
    for (let t = ON.puff; t < bar(16); t += BEAT) this.fx.burst([W.x0 + 4.5, y0 + 4.2, W.z0 + 2.5], t, 7, PK.PUFF, { speed: 2.4, dir: [0.1, 1, 0], spread: 0.25, life: 1.9, size: 1.3, col: [0.95, 0.92, 0.88], gain: 0.9, jitter: 0.2 });
    for (let i = 0; i < 2; i++) for (let t = ON.ham + ((i * 0.5 + 0.9) % 1) * BEAT; t < bar(16); t += BEAT) this.fx.burst([W.x1 - 4.5, DECK + 1.1, W.z1 - 0.5 - i * 2], t, 5, PK.SPARK, { speed: 3.5, dir: [0.4, 1, 0], spread: 0.7, life: 0.45, size: 0.07, col: [1, 0.8, 0.4], gain: 6 });
    this.fx.burst(AC, T_L1OUT + 0.9, 60, PK.SPARK, { speed: 7, spread: 1, life: 0.8, size: 0.1, col: [1, 0.85, 0.4], gain: 9 });
  }

  // three days in six seconds: sun (then moon) arcs across the frame, shadows sweep with it
  protected override lookAt(t: number): Look {
    const k = smooth(bar(12) + 0.1, bar(12) + 1.0, t) * (1 - smooth(bar(15) + 1.0, bar(16), t));
    if (k <= 0) return GOLD;
    const u = smooth(bar(12), bar(15) + 1.2, t), th = 0.35 + u * Math.PI * 2 * 3, sy = Math.sin(th);
    const sun = norm([-0.55, sy, Math.cos(th) * 0.9]), night = smooth(0.14, -0.1, sy);
    const up = Math.abs(sy), sg = sy < 0 ? -1 : 1, ld = norm([sun[0] * sg, Math.max(0.16, up), sun[2] * sg]);
    const N = LOOKS.nightSnow!, day = mixLook(GOLD, LOOKS.day!, smooth(0.25, 0.8, sy));
    const keep = { fogDensity: GOLD.fogDensity, clouds: GOLD.clouds, cloudCover: GOLD.cloudCover };
    const L = mixLook({ ...day, ...keep }, { ...N, ...keep, post: GOLD.post }, night);
    const dim = 0.25 + 0.75 * smooth(0.02, 0.22, up);
    const R: Look = { ...L, sunDir: sun, lightDir: ld, light: [L.light[0] * dim, L.light[1] * dim, L.light[2] * dim] };
    return mixLook(GOLD, R, k);
  }
  protected override update(t: number) {
    const pull = smooth(T_LEVER - 0.35, T_LEVER, t) * (1 - smooth(T_LEVER + 0.3, T_LEVER + 0.9, t)), joy = smooth(bar(9, 2), bar(10), t) * (1 - smooth(bar(11, 2), bar(12), t)), sit = smooth(bar(12), bar(12, 3), t), up = smooth(T_TILE - 0.2, T_TILE + 0.3, t);
    let P = lerpPose(POSES.stand(t), POSES.point(t), pull); P = lerpPose(P, POSES.cheer(t), joy); P = lerpPose(P, POSES.lookUp(t), smooth(bar(11, 2), bar(12), t)); P = lerpPose(P, POSES.sit(t), sit * (1 - up)); P = lerpPose(P, POSES.point(t), up);
    this.milo.set({ p: [W.x1 - 1.5, DECK, W.z1 - 4.2], yaw: -Math.PI / 2 - sit * 0.5 }, P, 1, 0);
    this.milo.setFace(t < T_LEVER ? 'smile' : joy > 0.3 ? 'open' : up > 0.5 ? 'surprise' : 'smile');
  }
  protected shot(t: number): Shot {
    const c: V3 = [SX, DECK + 10, CZ], fxc = W.x0 + 8;
    const K: CamKey[] = [
      { t: 16.2, p: [W.x1 + 6.5, DECK + 4.6, W.z1 + 1], l: [fxc, DECK + 4.6, CZ + 1], fov: 46 },
      { t: T_LEVER, p: [W.x1 + 7.2, DECK + 4.8, W.z1 - 1], l: [fxc, DECK + 5, CZ + 1], fov: 47 },
      { t: bar(9, 2), p: [W.x1 + 11, DECK + 6.5, CZ + 4], l: [c[0], c[1] - 2.5, c[2]], fov: 46 },
      { t: bar(10, 2), p: [W.x1 + 15, DECK + 9.5, CZ + 1], l: [c[0], c[1] + 0.3, c[2]], fov: 44 },
      { t: bar(11, 3), p: [W.x1 + 15, DECK + 10, CZ - 2], l: [c[0], c[1] + 0.3, c[2]], fov: 43 },
      { t: bar(12, 1), p: [W.x1 + 12, DECK + 15, CZ - 7], l: [c[0], c[1] + 2.5, c[2] - 4], fov: 44 },
      { t: bar(13), p: [W.x1 + 18, DECK + 11, CZ + 3], l: [c[0], c[1], c[2]], fov: 46 },
      { t: bar(15), p: [W.x1 + 21, DECK + 12, CZ - 4], l: [c[0], c[1] - 0.5, c[2]], fov: 44 },
      { t: T_TILE, p: [W.x1 + 13, DECK + 15, CZ - 1], l: [c[0], c[1] + 3, c[2]], fov: 46 },
      { t: T_TILE + 0.7, p: [W.x1 + 5, DECK + 13, CZ + 1.5], l: [W.x1 + 2, DECK + 6, CZ], fov: 54 },
      { t: bar(16), p: [W.x1 + 4.6, DECK + 4, CZ + 2.5], l: [W.x1 + 4.4, FORUM_Y + 6, CZ], fov: 60 },
      { t: bar(16) + 1, p: [W.x1 + 4.6, FORUM_Y + 8, CZ + 2.5], l: [W.x1 + 4.5, FORUM_Y + 1, CZ], fov: 60 },
    ];
    const k = camTrack(K, t);
    return { p: k.p, l: k.l, fov: k.fov, shadowAt: [W.x1, DECK, CZ], shadowExt: 90, aperture: t < bar(9) ? 1.6 : 0.6 };
  }
}
