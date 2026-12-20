// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// fallentest intro draft: real Fallen gameplay pops out into a recreated server-grid of simultaneous
// custom arenas, reveals the client name + cheat accusations as holographic server chatter, then dives
// back into a live fight exactly on the drop. Planning: PLAN.md.
import * as THREE from 'three';
import { defineScene, type SceneContext } from '../../engine/dsl';
import type { Frame, PostOverrides } from '../../engine/scene';
import { FootageSource } from '../../engine/footage';
import { ExtrudedText } from '../../engine/text3d';
import { clamp, ease, frameIdx, hash, lerp, noise1, prog, smoothstep, window01 } from '../../engine/util';

const DROP = 10.46;
const END = 15.0;
const SCREEN_W = 10.0;
const SCREEN_H = 5.625;
const SCREEN_DIST = 5.8;
const START_SCREEN_POS = new THREE.Vector3(0, 3, 4.2);
const TARGET_CELL = { x: 11, z: -33 };
// Keep the viewport in front of the arena boundary wall; otherwise the wall physically occludes the final slam.
const TARGET_SCREEN_POS = new THREE.Vector3(TARGET_CELL.x, 3, TARGET_CELL.z + 8.5);

interface HitDef {
  id: string;
  cut: number;
  peak: number;
  speed: number;
  label?: string;
  big?: boolean;
}
const HITS: HitDef[] = [
  { id: 'hit_heh11', cut: DROP, peak: 0.86, speed: 1.0, label: 'SILENT AIM' },
  { id: 'hit_tuff12', cut: DROP + 0.5, peak: 0.76, speed: 1.05 },
  { id: 'hit_tuff14', cut: DROP + 1.0, peak: 0.70, speed: 1.05, label: 'NO RECOIL' },
  { id: 'hit_tuff21', cut: DROP + 1.5, peak: 0.80, speed: 1.05 },
  { id: 'hit_tuff19', cut: DROP + 2.0, peak: 0.72, speed: 0.9, label: 'CHEATING', big: true },
  { id: 'hit_tuff16', cut: DROP + 2.5, peak: 0.70, speed: 1.05 },
  { id: 'hit_heh9', cut: DROP + 3.0, peak: 0.80, speed: 1.0, label: 'NICE TRIPLE' },
  { id: 'hit_heh2', cut: DROP + 3.5, peak: 0.70, speed: 0.85 },
];

// ------------------------------------------------------------------ small math / camera splines
type V3 = [number, number, number];
class VecSpline {
  constructor(public keys: { t: number; p: V3 }[]) {}
  private tan(i: number): V3 {
    const k = this.keys, n = k.length;
    const a = k[Math.max(0, i - 1)]!, b = k[Math.min(n - 1, i + 1)]!;
    const dt = b.t - a.t || 1;
    return [(b.p[0] - a.p[0]) / dt, (b.p[1] - a.p[1]) / dt, (b.p[2] - a.p[2]) / dt];
  }
  at(t: number, out = new THREE.Vector3()): THREE.Vector3 {
    const k = this.keys, n = k.length;
    if (t <= k[0]!.t) return out.set(...k[0]!.p);
    if (t >= k[n - 1]!.t) return out.set(...k[n - 1]!.p);
    let i = 0;
    while (i < n - 2 && t > k[i + 1]!.t) i++;
    const a = k[i]!, b = k[i + 1]!, h = b.t - a.t, u = (t - a.t) / h;
    const m0 = this.tan(i), m1 = this.tan(i + 1);
    const u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    return out.set(
      h00 * a.p[0] + h10 * h * m0[0] + h01 * b.p[0] + h11 * h * m1[0],
      h00 * a.p[1] + h10 * h * m0[1] + h01 * b.p[1] + h11 * h * m1[1],
      h00 * a.p[2] + h10 * h * m0[2] + h01 * b.p[2] + h11 * h * m1[2],
    );
  }
}
const pulse = (t: number, at: number, tau = 0.1) => (t < at ? 0 : Math.exp(-(t - at) / tau));
const hitPulse = (t: number) => Math.max(...HITS.map((h) => pulse(t, h.cut, 0.09)));
const activeHit = (t: number) => {
  let idx = 0;
  for (let i = 0; i < HITS.length; i++) if (t >= HITS[i]!.cut) idx = i;
  return HITS[idx]!;
};
const hitSourceTime = (h: HitDef, t: number) => Math.max(0, h.peak + (t - h.cut) * h.speed);

// ------------------------------------------------------------------ canvas panel helpers
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}
function panelTexture(lines: string[], o: { w?: number; h?: number; fg?: string; accent?: string; bg?: string; font?: number; small?: boolean } = {}) {
  const w = o.w ?? 1024, h = o.h ?? 256;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!;
  c.clearRect(0, 0, w, h);
  c.save();
  rr(c, 8, 8, w - 16, h - 16, 28);
  c.fillStyle = o.bg ?? 'rgba(2,12,22,0.72)';
  c.fill();
  c.strokeStyle = o.accent ?? 'rgba(30,220,255,0.9)';
  c.lineWidth = 5;
  c.stroke();
  c.shadowColor = o.accent ?? 'rgba(30,220,255,0.9)';
  c.shadowBlur = 18;
  c.strokeStyle = o.accent ?? 'rgba(30,220,255,0.9)';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
  const fg = o.fg ?? '#e9fbff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (lines.length === 1) {
    c.font = `900 ${o.font ?? Math.floor(h * 0.46)}px "Archivo-1125-900", "Arial Black", sans-serif`;
    c.lineWidth = 10;
    c.strokeStyle = 'rgba(0,0,0,0.86)';
    c.strokeText(lines[0]!, w / 2, h / 2 + 2);
    c.fillStyle = fg;
    c.fillText(lines[0]!, w / 2, h / 2 + 2);
  } else {
    lines.forEach((line, i) => {
      const px = i === 0 ? (o.font ?? 72) : Math.floor((o.font ?? 72) * 0.55);
      c.font = `${i === 0 ? 900 : 700} ${px}px "Archivo-1125-${i === 0 ? '900' : '700'}", "Arial Black", sans-serif`;
      const y = h * (0.34 + i * 0.32) - (lines.length - 2) * h * 0.12;
      c.lineWidth = 7;
      c.strokeStyle = 'rgba(0,0,0,0.82)';
      c.strokeText(line, w / 2, y);
      c.fillStyle = i === 0 ? fg : (o.accent ?? '#62eaff');
      c.fillText(line, w / 2, y);
    });
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}
function makePanel(lines: string[] | string, width: number, o: Parameters<typeof panelTexture>[1] = {}) {
  const arr = Array.isArray(lines) ? lines : [lines];
  const tex = panelTexture(arr, o);
  const aspect = (o.w ?? 1024) / (o.h ?? 256);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width / aspect), mat);
  mesh.renderOrder = 5;
  return { mesh, mat, tex };
}

// ------------------------------------------------------------------ world building types/helpers
interface ScreenRig {
  group: THREE.Group;
  mat: THREE.MeshBasicMaterial;
  glowMat: MeshBasicMaterialFixed;
  frameMats: THREE.MeshBasicMaterial[];
}
type MeshBasicMaterialFixed = THREE.MeshBasicMaterial;
interface PanelRec {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  base: THREE.Vector3;
  out: THREE.Vector3;
  rot: THREE.Euler;
}
interface AccusationRec {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  base: THREE.Vector3;
  start: number;
  end: number;
  seed: number;
}
interface FighterRec {
  root: THREE.Group;
  baseX: number;
  baseZ: number;
  seed: number;
  flashMat: THREE.MeshBasicMaterial;
  tracerMat: THREE.MeshBasicMaterial;
}
interface State {
  introSrc: FootageSource;
  hitSrcs: Map<string, FootageSource>;
  startScreen: ScreenRig;
  targetScreen: ScreenRig;
  hudPanels: PanelRec[];
  accusations: AccusationRec[];
  fighters: FighterRec[];
  nameGroup: THREE.Group;
  targetFrameMats: THREE.MeshBasicMaterial[];
  targetLabel: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial };
  holoMats: THREE.MeshBasicMaterial[];
  dust: THREE.Points;
  camPos: VecSpline;
  camTgt: VecSpline;
  lastTargetMap: THREE.Texture | null;
}
const ST = new WeakMap<SceneContext, State>();

function makeScreenRig(pos: THREE.Vector3, borderColor = 0x23d9ff): ScreenRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, toneMapped: false });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), mat);
  plane.renderOrder = 2;
  group.add(plane);

  const glowMat = new THREE.MeshBasicMaterial({ color: borderColor, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W * 1.045, SCREEN_H * 1.055), glowMat);
  glow.position.z = -0.055;
  glow.renderOrder = 1;
  group.add(glow);

  const frameMats: THREE.MeshBasicMaterial[] = [];
  const frameMat = new THREE.MeshBasicMaterial({ color: borderColor, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  frameMats.push(frameMat);
  const thick = 0.055;
  const mk = (w: number, h: number, x: number, y: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), frameMat);
    m.position.set(x, y, 0.055);
    group.add(m);
  };
  mk(SCREEN_W + 0.18, thick, 0, SCREEN_H / 2 + thick / 2);
  mk(SCREEN_W + 0.18, thick, 0, -SCREEN_H / 2 - thick / 2);
  mk(thick, SCREEN_H + 0.18, -SCREEN_W / 2 - thick / 2, 0);
  mk(thick, SCREEN_H + 0.18, SCREEN_W / 2 + thick / 2, 0);
  return { group, mat, glowMat, frameMats };
}

function buildFighter(bodyColor: number, seed: number): FighterRec {
  const root = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xd8c7a3, roughness: 0.55, metalness: 0.02 });
  const shirt = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.48, metalness: 0.03 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.42, metalness: 0.18 });
  const torsoG = new THREE.BoxGeometry(0.55, 0.72, 0.32);
  const headG = new THREE.BoxGeometry(0.43, 0.43, 0.43);
  const limbG = new THREE.BoxGeometry(0.19, 0.68, 0.22);
  const armG = new THREE.BoxGeometry(0.17, 0.62, 0.2);
  const gunG = new THREE.BoxGeometry(0.12, 0.13, 0.82);
  const torso = new THREE.Mesh(torsoG, shirt); torso.position.y = 1.02; root.add(torso);
  const head = new THREE.Mesh(headG, skin); head.position.y = 1.62; root.add(head);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(limbG, dark); leg.position.set(sx * 0.15, 0.38, 0); root.add(leg);
    const arm = new THREE.Mesh(armG, shirt); arm.position.set(sx * 0.39, 1.03, 0.05); arm.rotation.x = -0.45; root.add(arm);
  }
  const gun = new THREE.Mesh(gunG, dark); gun.position.set(0.18, 1.18, 0.46); root.add(gun);
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffc13a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), flashMat);
  flash.position.set(0.18, 1.18, 0.93); root.add(flash);
  const tracerMat = new THREE.MeshBasicMaterial({ color: 0xff2d2d, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const tracer = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 2.8), tracerMat);
  tracer.position.set(0.18, 1.18, 2.15); root.add(tracer);
  return { root, baseX: 0, baseZ: 0, seed, flashMat, tracerMat };
}

function addFort(parent: THREE.Group, x: number, z: number, len: number, vertical: boolean, seed: number, mats: { wood: THREE.Material; tip: THREE.Material }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = vertical ? Math.PI / 2 : 0;
  const postG = new THREE.CylinderGeometry(0.11, 0.13, 1.12, 6);
  const tipG = new THREE.ConeGeometry(0.14, 0.46, 6);
  const beamG = new THREE.BoxGeometry(len, 0.18, 0.18);
  const n = Math.max(4, Math.floor(len / 0.58));
  for (let i = 0; i < n; i++) {
    const px = -len / 2 + (i + 0.5) * (len / n);
    const jitter = (hash(seed, i) - 0.5) * 0.06;
    const post = new THREE.Mesh(postG, mats.wood);
    post.position.set(px + jitter, 0.56, 0);
    post.rotation.z = (hash(seed + 9, i) - 0.5) * 0.08;
    g.add(post);
    const tip = new THREE.Mesh(tipG, mats.tip);
    tip.position.set(px + jitter, 1.34, 0);
    g.add(tip);
  }
  for (const y of [0.45, 0.9]) {
    const beam = new THREE.Mesh(beamG, mats.wood);
    beam.position.set(0, y, -0.1);
    g.add(beam);
  }
  parent.add(g);
}

function buildWorld(ctx: SceneContext, st: State) {
  const s = ctx.scene3D;
  s.background = new THREE.Color(0x020711);
  s.fog = new THREE.FogExp2(0x03111f, 0.013);

  const ambient = new THREE.AmbientLight(0x86a9c9, 0.82);
  s.add(ambient);
  const key = new THREE.DirectionalLight(0xbfeaff, 2.8);
  key.position.set(-10, 18, 12);
  s.add(key);
  const magenta = new THREE.PointLight(0xff2f92, 28, 42, 1.8);
  magenta.position.set(-10, 7, -12);
  s.add(magenta);
  const cyan = new THREE.PointLight(0x24dfff, 34, 55, 1.7);
  cyan.position.set(13, 8, -26);
  s.add(cyan);

  // Server-grid floor lines in the void.
  const grid = new THREE.GridHelper(86, 43, 0x1d9fc7, 0x08314f);
  grid.position.set(0, -0.32, -16.5);
  const gm = grid.material as THREE.LineBasicMaterial;
  gm.transparent = true;
  gm.opacity = 0.32;
  s.add(grid);

  const floorMat = new THREE.MeshStandardMaterial({ color: 0x446f43, roughness: 0.66, metalness: 0.02 });
  const floorAltMat = new THREE.MeshStandardMaterial({ color: 0x385f3e, roughness: 0.7, metalness: 0.02 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x10243f, roughness: 0.5, metalness: 0.08 });
  const wallTopMat = new THREE.MeshBasicMaterial({ color: 0x176d9c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, toneMapped: false });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4a25, roughness: 0.82, metalness: 0.01 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xa98858, roughness: 0.78, metalness: 0.01 });
  const holoBase = new THREE.MeshBasicMaterial({ color: 0x19cfff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });

  const cols = [-22, -11, 0, 11, 22];
  const rows = [0, -11, -22, -33];
  let arenaIndex = 0;
  for (const z of rows) {
    for (const x of cols) {
      const idx = arenaIndex++;
      const isFlightCorridor = x === TARGET_CELL.x && z === TARGET_CELL.z + 11;
      const cell = new THREE.Group();
      cell.position.set(x, 0, z);
      s.add(cell);

      const floor = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.22, 8.0), hash(idx, 2) > 0.5 ? floorMat : floorAltMat);
      floor.position.y = -0.11;
      cell.add(floor);

      // Blue boundary walls with cyan top strips: the dominant Fallen custom-arena read.
      const wallH = 1.52, thick = 0.18, half = 4.0;
      const wallGeoms = [
        { w: 8.2, d: thick, x: 0, z: -half },
        { w: 8.2, d: thick, x: 0, z: half },
        { w: thick, d: 8.2, x: -half, z: 0 },
        { w: thick, d: 8.2, x: half, z: 0 },
      ];
      for (const wd of wallGeoms) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(wd.w, wallH, wd.d), wallMat);
        wall.position.set(wd.x, wallH / 2, wd.z);
        cell.add(wall);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(wd.w + 0.02, 0.045, wd.d + 0.02), wallTopMat);
        strip.position.set(wd.x, wallH + 0.03, wd.z);
        cell.add(strip);
      }

      // Wooden spike fortifications: 2-3 short rows per arena.
      const fortCount = isFlightCorridor ? 0 : 2 + (hash(idx, 5) > 0.55 ? 1 : 0);
      for (let k = 0; k < fortCount; k++) {
        const len = 3.2 + hash(idx, k, 11) * 2.2;
        const px = (hash(idx, k, 12) - 0.5) * 3.4;
        const pz = (hash(idx, k, 13) - 0.5) * 3.4;
        addFort(cell, px, pz, len, hash(idx, k, 14) > 0.5, idx * 31 + k, { wood: woodMat, tip: tipMat });
      }

      // Hologram build panels in some cells.
      if (!isFlightCorridor && hash(idx, 21) > 0.42) {
        const hm = holoBase.clone();
        st.holoMats.push(hm);
        const holo = new THREE.Mesh(new THREE.BoxGeometry(2.2 + hash(idx, 22) * 1.4, 1.25, 0.045), hm);
        holo.position.set((hash(idx, 23) - 0.5) * 3.4, 0.68, (hash(idx, 24) - 0.5) * 3.4);
        holo.rotation.y = hash(idx, 25) * Math.PI;
        cell.add(holo);
      }

      // Tiny blocky fighters: the simultaneous 1v1 read. Two per arena, strafing around cover.
      const colors = hash(idx, 30) > 0.5 ? [0x1b75ff, 0xd72828] : [0x26a85c, 0xd72828];
      for (let k = 0; k < (isFlightCorridor ? 0 : 2); k++) {
        const f = buildFighter(colors[k]!, idx * 17 + k * 101);
        f.baseX = (hash(idx, k, 31) - 0.5) * 4.6;
        f.baseZ = (hash(idx, k, 32) - 0.5) * 4.6;
        f.root.position.set(f.baseX, 0, f.baseZ);
        f.root.scale.setScalar(1.22);
        f.root.rotation.y = hash(idx, k, 33) * Math.PI * 2;
        cell.add(f.root);
        st.fighters.push(f);
      }

      // Small floating arena labels on a subset, so the grid reads as numbered custom servers.
      const isTargetCell = x === TARGET_CELL.x && z === TARGET_CELL.z;
      if (!isTargetCell && idx % 3 !== 1) {
        const label = makePanel([`ARENA ${String(idx + 1).padStart(2, '0')}`, 'READY: YES'], 2.4, { w: 768, h: 256, font: 72, accent: idx === 13 ? '#ff3a4d' : '#23d9ff', bg: 'rgba(0,10,18,0.52)' });
        label.mesh.position.set(0, 2.72, 3.88);
        cell.add(label.mesh);
      }

      // Distant holographic viewport placeholders in some non-hero arenas.
      if ((idx === 2 || idx === 6 || idx === 9 || idx === 15 || idx === 18) && !(x === TARGET_CELL.x && z === TARGET_CELL.z)) {
        const wm = new THREE.MeshBasicMaterial({ color: 0x0bc9ff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
        const wp = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.0), wm);
        wp.position.set(0, 2.9, 3.82);
        cell.add(wp);
      }
    }
  }

  // Target arena floor frame / lock-on bracket.
  const frameGroup = new THREE.Group();
  frameGroup.position.set(TARGET_CELL.x, 0.07, TARGET_CELL.z);
  s.add(frameGroup);
  const mkBar = (w: number, d: number, x: number, z: number) => {
    const m = new THREE.MeshBasicMaterial({ color: 0xff2b45, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    st.targetFrameMats.push(m);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, d), m);
    bar.position.set(x, 0, z);
    frameGroup.add(bar);
  };
  mkBar(8.7, 0.12, 0, -4.35); mkBar(8.7, 0.12, 0, 4.35); mkBar(0.12, 8.7, -4.35, 0); mkBar(0.12, 8.7, 4.35, 0);
  const targetLabel = makePanel(['TARGET LOCK', 'ARENA 08 // LIVE'], 4.2, { w: 1024, h: 256, font: 82, fg: '#ffffff', accent: '#ff344c', bg: 'rgba(32,0,8,0.66)' });
  targetLabel.mesh.position.set(TARGET_CELL.x, 5.8, TARGET_CELL.z + 3.5);
  targetLabel.mat.opacity = 0;
  s.add(targetLabel.mesh);
  st.targetLabel = targetLabel;

  // Dust / server motes.
  const dustN = 700;
  const pos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    pos[i * 3] = (hash(i, 1) - 0.5) * 72;
    pos[i * 3 + 1] = hash(i, 2) * 17 + 0.4;
    pos[i * 3 + 2] = -42 + hash(i, 3) * 52;
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dm = new THREE.PointsMaterial({ color: 0x7ceeff, size: 0.055, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false });
  const dust = new THREE.Points(dg, dm);
  s.add(dust);
  st.dust = dust;
}

function makeHudPanels(st: State) {
  const defs: { lines: string[]; size: number; start: [number, number, number]; out: [number, number, number]; accent: string }[] = [
    { lines: ['260  W  270  280  290  N  310'], size: 4.8, start: [0, 5.45, 4.31], out: [-1.8, 7.0, 6.8], accent: '#d7f6ff' },
    { lines: ['35   x20   x100   x2   x5'], size: 3.8, start: [0, 0.55, 4.31], out: [2.8, -1.35, 5.7], accent: '#ffd44a' },
    { lines: ['KILLFEED', 'nice cheat   cheating'], size: 2.8, start: [-3.9, 3.4, 4.32], out: [-6.7, 4.2, 6.7], accent: '#ff334e' },
    { lines: ['TEAM', 'aidenas2011   tyguhiyu'], size: 2.7, start: [3.85, 3.7, 4.32], out: [6.5, 5.0, 6.3], accent: '#2fd7ff' },
    { lines: ['100 HP     54     55'], size: 3.4, start: [0, 0.9, 4.33], out: [-1.6, -0.8, 5.9], accent: '#59ff6d' },
  ];
  for (const d of defs) {
    const p = makePanel(d.lines, d.size, { w: 1024, h: 256, font: 64, accent: d.accent, bg: 'rgba(0,10,18,0.58)' });
    p.mesh.position.set(...d.start);
    p.mat.opacity = 0;
    st.startScreen.group.parent?.add(p.mesh);
    st.hudPanels.push({ mesh: p.mesh, mat: p.mat, base: new THREE.Vector3(...d.start), out: new THREE.Vector3(...d.out), rot: new THREE.Euler((hash(d.size, 1) - 0.5) * 0.34, (hash(d.size, 2) - 0.5) * 0.42, (hash(d.size, 3) - 0.5) * 0.24) });
  }
}

function makeAccusations(st: State) {
  const defs: [string, string, [number, number, number], number, number, number][] = [
    ['CHEATING', '#ff344c', [-8.5, 6.0, -5.5], 4.15, 8.4, 6.5],
    ['SILENT AIM', '#ffffff', [6.8, 5.2, -12.5], 4.85, 9.0, 6.2],
    ['NO RECOIL', '#ff344c', [-4.5, 4.7, -20.0], 5.55, 9.65, 6.4],
    ['NICE TRIPLE', '#59e6ff', [15.0, 4.6, -27.5], 6.15, 10.0, 5.8],
  ];
  defs.forEach(([txt, col, p, a, b, width], i) => {
    const pan = makePanel(txt, width, { w: 1024, h: 256, font: 112, fg: col, accent: col, bg: 'rgba(4,5,12,0.54)' });
    pan.mesh.position.set(...p);
    pan.mat.opacity = 0;
    st.startScreen.group.parent?.add(pan.mesh);
    st.accusations.push({ mesh: pan.mesh, mat: pan.mat, base: new THREE.Vector3(...p), start: a, end: b, seed: i * 19 + 3 });
  });
}

function overlayText(c: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, lt: number, color = '#ffffff') {
  if (lt < 0 || lt > 0.75) return;
  const a = Math.min(1, lt * 18) * (1 - smoothstep(0.52, 0.75, lt));
  const sc = 1 + 0.8 * Math.exp(-lt * 15);
  const j = 8 * Math.exp(-lt * 8);
  c.save();
  c.globalAlpha = a;
  c.translate(x + (hash(frameIdx(lt * 60), 3) - 0.5) * j, y + (hash(frameIdx(lt * 60), 4) - 0.5) * j);
  c.scale(sc, sc);
  c.rotate(-0.025);
  c.font = `900 ${px}px "Archivo-1125-900", "Arial Black", sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = 'rgba(255,0,55,0.72)';
  c.fillText(text, -5 * Math.exp(-lt * 10), 0);
  c.fillStyle = 'rgba(0,225,255,0.72)';
  c.fillText(text, 5 * Math.exp(-lt * 10), 0);
  c.globalCompositeOperation = 'source-over';
  c.lineWidth = Math.max(6, px * 0.09);
  c.strokeStyle = 'rgba(0,0,0,0.9)';
  c.strokeText(text, 0, 0);
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
}

// ------------------------------------------------------------------ scene
export default defineScene({
  id: 'fallentest_intro',
  rigMode: 'perspective',
  async setup(ctx: SceneContext) {
    const introSrc = await FootageSource.load('footage/fallentest/intro_tuff11', 24);
    const hitSrcs = new Map<string, FootageSource>();
    for (const h of HITS) hitSrcs.set(h.id, await FootageSource.load(`footage/fallentest/${h.id}`, 24));

    const st = {
      introSrc,
      hitSrcs,
      startScreen: makeScreenRig(START_SCREEN_POS, 0x23d9ff),
      targetScreen: makeScreenRig(TARGET_SCREEN_POS, 0xff3149),
      hudPanels: [],
      accusations: [],
      fighters: [],
      nameGroup: new THREE.Group(),
      targetFrameMats: [],
      targetLabel: undefined as never,
      holoMats: [],
      dust: undefined as never,
      camPos: new VecSpline([
        { t: 0.0, p: [0, 3, START_SCREEN_POS.z + SCREEN_DIST] },
        { t: 1.45, p: [0, 3, START_SCREEN_POS.z + SCREEN_DIST + 0.03] },
        { t: 2.3, p: [0.55, 4.65, START_SCREEN_POS.z + 7.4] },
        { t: 4.1, p: [5.5, 10.5, 25.0] },
        { t: 5.8, p: [13.0, 15.0, 31.0] },
        { t: 7.1, p: [4.0, 9.0, 10.0] },
        { t: 8.4, p: [-5.0, 5.2, -4.0] },
        { t: 9.35, p: [4.0, 3.8, -13.0] },
        { t: DROP, p: [TARGET_SCREEN_POS.x, TARGET_SCREEN_POS.y, TARGET_SCREEN_POS.z + SCREEN_DIST] },
      ]),
      camTgt: new VecSpline([
        { t: 0.0, p: [START_SCREEN_POS.x, START_SCREEN_POS.y, START_SCREEN_POS.z] },
        { t: 1.45, p: [START_SCREEN_POS.x, START_SCREEN_POS.y, START_SCREEN_POS.z] },
        { t: 2.3, p: [0, 2.8, 3.8] },
        { t: 4.1, p: [0, 1.0, -4.0] },
        { t: 5.8, p: [0, 0.4, -14.0] },
        { t: 7.1, p: [5.0, 1.0, -17.0] },
        { t: 8.4, p: [7.0, 1.5, -25.0] },
        { t: 9.35, p: [TARGET_SCREEN_POS.x, 2.8, TARGET_SCREEN_POS.z] },
        { t: DROP, p: [TARGET_SCREEN_POS.x, TARGET_SCREEN_POS.y, TARGET_SCREEN_POS.z] },
      ]),
      lastTargetMap: null,
    } as State;

    ctx.scene3D.add(st.startScreen.group);
    ctx.scene3D.add(st.targetScreen.group);
    st.targetScreen.mat.opacity = 0.55;
    st.targetScreen.glowMat.opacity = 0.035;

    buildWorld(ctx, st);
    makeHudPanels(st);
    makeAccusations(st);

    // Client name: smooth cyan/magenta diegetic 3D signage over the arena matrix.
    const nameMat = new THREE.MeshStandardMaterial({ color: 0x9ceeff, emissive: 0x087ea8, emissiveIntensity: 1.0, roughness: 0.24, metalness: 0.28 });
    const nameGroup = ExtrudedText.create('CCLIPZ', { size: 3.15, depth: 0.48, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.035, bevelSegments: 3, letterSpacing: 0.16, material: nameMat });
    nameGroup.position.set(0, 7.1, -16.0);
    nameGroup.rotation.x = -0.08;
    ctx.scene3D.add(nameGroup);
    st.nameGroup = nameGroup;
    const sub = makePanel('FALLEN SURVIVAL // SERVER GRID', 10.5, { w: 1400, h: 180, font: 68, fg: '#d8fbff', accent: '#ff3f7d', bg: 'rgba(1,8,16,0.46)' });
    sub.mesh.position.set(0, 4.6, -15.7);
    sub.mat.opacity = 0;
    ctx.scene3D.add(sub.mesh);
    st.accusations.push({ mesh: sub.mesh, mat: sub.mat, base: sub.mesh.position.clone(), start: 4.55, end: 8.2, seed: 99 });

    ST.set(ctx, st);
  },

  async prepare(ctx: SceneContext, fromLt: number, toLt: number) {
    const st = ST.get(ctx);
    if (!st) return;
    const jobs: Promise<void>[] = [];
    if (toLt >= -0.1 && fromLt <= 2.8) jobs.push(st.introSrc.prefetch(0, 1.9));
    for (const h of HITS) {
      const a = Math.max(fromLt, h.cut - 1.35);
      const b = Math.min(toLt, Math.min(END, h.cut + 1.6));
      if (b >= a) {
        const s0 = hitSourceTime(h, a);
        const s1 = hitSourceTime(h, b);
        const src = st.hitSrcs.get(h.id)!;
        jobs.push(src.prefetch(Math.min(s0, s1), Math.max(s0, s1)));
      }
    }
    await Promise.all(jobs);
  },

  render(ctx: SceneContext, f: Frame, out: THREE.WebGLRenderTarget): PostOverrides {
    const st = ST.get(ctx)!;
    const t = f.lt;

    // ---------------- footage textures / screen state
    const frozen = smoothstep(1.42, 1.55, t);
    const introSrcT = Math.min(1.9, 0.12 + Math.min(t, 1.45) * 0.92);
    st.startScreen.mat.map = st.introSrc.frame(introSrcT);
    st.startScreen.mat.needsUpdate = true;
    const tilt = smoothstep(1.45, 3.0, t);
    st.startScreen.group.rotation.y = -0.24 * tilt;
    st.startScreen.group.rotation.x = 0.08 * tilt;
    st.startScreen.group.position.y = START_SCREEN_POS.y + 0.2 * tilt;
    st.startScreen.glowMat.opacity = 0.045 + 0.045 * pulse(t, 1.45, 0.18);

    const ah = activeHit(t);
    const ahSrc = st.hitSrcs.get(ah.id)!;
    const targetTex = ahSrc.frame(hitSourceTime(ah, t));
    if (st.targetScreen.mat.map !== targetTex) {
      st.targetScreen.mat.map = targetTex;
      st.targetScreen.mat.needsUpdate = true;
      st.lastTargetMap = targetTex;
    }
    st.targetScreen.mat.opacity = lerp(0.45, 1.0, smoothstep(8.65, 9.7, t));
    const targetClose = smoothstep(9.72, DROP, t);
    st.targetScreen.group.scale.setScalar(1 + 0.11 * targetClose);
    st.targetScreen.glowMat.opacity = (lerp(0.035, 0.09, smoothstep(8.65, DROP, t)) + 0.08 * pulse(t, DROP, 0.18)) * (1 - targetClose);
    for (const fm of st.targetScreen.frameMats) fm.opacity = 0.95 * (1 - targetClose);

    // ---------------- world animation
    for (const p of st.hudPanels) {
      const u = smoothstep(1.45, 2.45, t);
      const fade = 1 - smoothstep(5.2, 6.4, t);
      p.mesh.position.lerpVectors(p.base, p.out, u);
      p.mesh.rotation.set(p.rot.x * u, p.rot.y * u, p.rot.z * u);
      p.mat.opacity = u * fade * 0.68;
    }
    for (const a of st.accusations) {
      const alpha = window01(t, a.start, a.end, 0.35, 0.55);
      a.mat.opacity = alpha * 0.92;
      a.mesh.position.copy(a.base);
      a.mesh.position.y += Math.sin(t * 1.4 + a.seed) * 0.08 + (1 - alpha) * 0.25;
      a.mesh.lookAt(ctx.threeCam.position);
    }
    for (const fr of st.fighters) {
      const tt = t * (1.1 + hash(fr.seed, 5) * 0.55) + fr.seed;
      fr.root.position.x = fr.baseX + Math.sin(tt) * (0.35 + hash(fr.seed, 6) * 0.45);
      fr.root.position.z = fr.baseZ + Math.cos(tt * 0.71) * (0.25 + hash(fr.seed, 7) * 0.35);
      fr.root.rotation.y = Math.atan2(Math.cos(tt), Math.sin(tt * 0.7)) + Math.PI * 0.5 + Math.sin(tt * 0.4) * 0.35;
      const firing = hash(frameIdx(t), fr.seed) > 0.58 && t > 2.2 && t < DROP + 0.1;
      fr.flashMat.opacity = firing ? 0.85 : 0;
      fr.tracerMat.opacity = firing ? 0.52 : 0;
    }
    for (const [i, m] of st.holoMats.entries()) m.opacity = 0.16 + 0.08 * Math.sin(t * 2.5 + i);
    if (st.dust) st.dust.rotation.y = t * 0.006;

    // Name reveal.
    ExtrudedText.reveal(st.nameGroup, t, { unit: 'char', start: 4.0, interval: 0.085, inDuration: 0.55, motion: 'scale-pop', ease: ease.outBack });
    st.nameGroup.position.y = 7.1 + Math.sin(t * 1.3) * 0.08;
    st.nameGroup.rotation.y = Math.sin(t * 0.55) * 0.045;
    const nameFade = 1 - smoothstep(7.85, 8.65, t);
    st.nameGroup.visible = nameFade > 0.01;
    st.nameGroup.scale.setScalar(Math.max(0.001, nameFade));

    // Target lock pulse.
    const lock = smoothstep(8.35, 9.0, t) * (1 - smoothstep(DROP + 0.12, DROP + 0.5, t));
    const lockPulse = 0.72 + 0.28 * Math.sin(t * 12);
    for (const m of st.targetFrameMats) m.opacity = lock * lockPulse;
    st.targetLabel.mat.opacity = lock * (1 - smoothstep(9.45, 9.9, t)) * 0.94;
    st.targetLabel.mesh.lookAt(ctx.threeCam.position);
    st.targetLabel.mesh.position.y = 5.8 + Math.sin(t * 2.2) * 0.08;

    // ---------------- camera: continuous pull-out / server-grid dive
    const cam = ctx.threeCam as THREE.PerspectiveCamera;
    const ct = Math.min(t, DROP);
    const pos = st.camPos.at(ct);
    const tgt = st.camTgt.at(ct);
    if (t > DROP) {
      const u = clamp((t - DROP) / (END - DROP));
      const dist = SCREEN_DIST - 0.36 * u;
      pos.set(TARGET_SCREEN_POS.x, TARGET_SCREEN_POS.y, TARGET_SCREEN_POS.z + dist);
      tgt.copy(TARGET_SCREEN_POS);
    }
    const shakeAmp = t < 1.45 ? 0.006 : t < DROP ? 0.018 : 0.008;
    pos.x += noise1(t * 16.2, 4) * shakeAmp;
    pos.y += noise1(t * 18.7, 8) * shakeAmp;
    cam.position.copy(pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(tgt);
    const roll = t < 2 ? 0 : noise1(t * 0.65, 12) * 0.035 * smoothstep(2, 5.5, t) * (1 - smoothstep(9.2, DROP, t));
    cam.rotateZ(roll);
    let fov = 50;
    fov = lerp(fov, 58, smoothstep(2.0, 4.6, t));
    fov = lerp(fov, 63, smoothstep(5.6, 8.0, t));
    fov = lerp(fov, 50, smoothstep(8.8, DROP, t));
    fov -= 3.2 * pulse(t, DROP, 0.13);
    cam.fov = fov;
    cam.updateProjectionMatrix();

    // ---------------- 2D accusation / hit overlays
    const c = ctx.layer2d.ctx;
    c.clearRect(0, 0, 1920, 1080);
    if (t > DROP - 0.05) {
      for (const h of HITS) {
        if (!h.label) continue;
        const lt = t - h.cut;
        if (lt >= 0 && lt < 0.75) {
          const big = !!h.big;
          overlayText(c, h.label, big ? 960 : 1450, big ? 245 : 175, big ? 78 : 58, lt, big ? '#ff344c' : '#ffffff');
        }
      }
      c.save();
      c.globalAlpha = 0.72 * (1 - smoothstep(14.55, 15, t));
      c.font = '700 24px "Archivo-1125-700", sans-serif';
      c.fillStyle = '#8ceeff';
      c.textAlign = 'left';
      c.fillText('ARENA 08 // LIVE FEED', 46, 1030);
      c.fillStyle = '#ff344c';
      c.fillText('SPECTATOR REPORTS: 5', 46, 996);
      c.restore();
    }
    if (t > 8.55 && t < DROP) {
      c.save();
      c.globalAlpha = 0.7 * window01(t, 8.55, DROP, 0.25, 0.25);
      c.strokeStyle = '#ff344c';
      c.lineWidth = 3;
      const m = 72 + 10 * Math.sin(t * 10);
      for (const [x, y, sx, sy] of [[m, m, 1, 1], [1920 - m, m, -1, 1], [m, 1080 - m, 1, -1], [1920 - m, 1080 - m, -1, -1]] as number[][]) {
        c.beginPath(); c.moveTo(x!, y! + 54 * sy!); c.lineTo(x!, y!); c.lineTo(x! + 54 * sx!, y!); c.stroke();
      }
      c.font = '800 28px "Archivo-1125-800", sans-serif';
      c.textAlign = 'center';
      c.fillStyle = '#ffeff2';
      c.fillText('LOCKING ARENA 08', 960, 88);
      c.restore();
    }

    ctx.flush(out, true);

    // ---------------- post: impact frames and end fade
    const hp = hitPulse(t);
    const dp = pulse(t, DROP, 0.16);
    const endFade = smoothstep(14.72, 15.0, t);
    return {
      toneMap: 'agx',
      exposure: 1.1,
      bloom: 0.28 + 0.12 * hp,
      bloomThreshold: 0.72,
      bloomRadius: 0.55,
      halation: 0.08,
      ca: 0.04 + 0.22 * hp,
      grain: 0.035,
      vignette: 0.32,
      flash: Math.min(0.14, 0.07 * dp + 0.015 * hp + 0.06 * pulse(t, 1.45, 0.16)),
      zoom: 1 + 0.035 * hp,
      shake: [noise1(t * 41, 21) * (2 + 12 * hp), noise1(t * 43, 22) * (1.5 + 9 * hp)],
      fade: endFade,
      volumetric: 0.12,
    };
  },
});
