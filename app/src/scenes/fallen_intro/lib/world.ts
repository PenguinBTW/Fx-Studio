// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Fallen Combat Arena world kit (units = Roblox studs): navy arena walls, Roblox grass, sharpened log walls, cyan sky,
// Roblox baseplate, BillboardGui labels, bubble chat, tracers. The 3D is only ever seen from altitude: the footage itself lives on
// each arena as its live screen (the frame with its full HUD), so the camera zooms straight out of a clip and straight into one.
import * as THREE from 'three';

export const KIT = 'footage/fallen_intro/kit';
export const C = {
  sky: new THREE.Color().setRGB(0.078, 0.858, 0.976, THREE.SRGBColorSpace),
};
export const ARENA = 200, FIELD_H = 55, PITCH = 260;
/** Arena screen: a 16:9 frame lying on the wall tops. Camera height above it at which it fills a 70-degree frame exactly. */
export const SCREEN_W = 192, SCREEN_H = 108, SCREEN_Y = FIELD_H + 1.5, FOV0 = 70;
export const D0 = SCREEN_H / 2 / Math.tan((FOV0 * Math.PI) / 360);

// ------------------------------------------------------------------ CCLIPZ layout (5x7 bitmap per letter, 1 cell gap)
const GLYPH: Record<string, string[]> = {
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
};
export interface Cell { i: number; col: number; row: number; x: number; z: number; letter: number; name: string; active: boolean }
export const WORD = 'CCLIPZ';
export const CELLS: Cell[] = [];
export const IDLE: Cell[] = [];
{
  const cols = WORD.length * 6 - 1;
  let n = 0;
  WORD.split('').forEach((ch, li) => GLYPH[ch]!.forEach((line, r) => line.split('').forEach((px, c) => {
    if (px !== '#') return;
    const col = li * 6 + c;
    // looking straight down with screen-up = +z, screen-right is -x: the word is laid out along -x
    CELLS.push({ i: n++, col, row: r, x: -(col - (cols - 1) / 2) * PITCH, z: (3 - r) * PITCH, letter: li, name: '', active: true });
  })));
  // every other slot of a wide grid is an idle arena (dark floor, no fights): the active ones spell the name
  for (let r = -7; r <= 13; r++) for (let col = -6; col <= cols + 5; col++) {
    if (CELLS.some((k) => k.col === col && k.row === r)) continue;
    IDLE.push({ i: 10000 + n++, col, row: r, x: -(col - (cols - 1) / 2) * PITCH, z: (3 - r) * PITCH, letter: -1, name: '', active: false });
  }
}
const cellAt = (letter: number, c: number, r: number) => CELLS.find((k) => k.col === letter * 6 + c && k.row === r)!;
/** Start arena: centre of the I (heh(11) was Small Arena #8). Target: centre of the Z (tuff(12) was Small Arena #4). */
export const START = cellAt(3, 2, 3);
export const TARGET = cellAt(5, 2, 3);
/** The arenas around the start whose screens play his other clips. */
export const NEIGHBOURS: Cell[] = [cellAt(3, 2, 2), cellAt(3, 2, 4), cellAt(3, 1, 0), cellAt(3, 3, 6), cellAt(3, 2, 1), cellAt(3, 2, 5)];
/** Mid-video echo: out of an arena in the first C, into one in the second C. */
export const HOP_A = cellAt(0, 0, 3), HOP_B = cellAt(1, 0, 3);
{
  START.name = 'SMALL ARENA #8'; TARGET.name = 'SMALL ARENA #4'; HOP_A.name = 'SMALL ARENA #1'; HOP_B.name = 'SMALL ARENA #2';
  const names = ['SMALL ARENA #7', 'SMALL ARENA #9', 'LARGE ARENA #2', 'SMALL ARENA #3', 'SMALL ARENA #6', 'SMALL ARENA #5'];
  NEIGHBOURS.forEach((k, i) => { k.name = names[i]!; });
}

export const hash = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ------------------------------------------------------------------ textures
export function loadTex(url: string, srgb = true): THREE.Texture {
  const t = new THREE.TextureLoader().load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}
export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!; draw(c);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Roblox baseplate: grey plastic with studs. */
function studTexture() {
  return canvasTexture(128, 128, (c) => {
    c.fillStyle = '#6b6e72'; c.fillRect(0, 0, 128, 128);
    const g = c.createRadialGradient(56, 56, 8, 64, 64, 40); g.addColorStop(0, '#80848a'); g.addColorStop(0.75, '#6f7377'); g.addColorStop(1, '#55585c');
    c.fillStyle = g; c.beginPath(); c.arc(64, 64, 36, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 3; c.stroke();
  });
}
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };

// ------------------------------------------------------------------ R6 fighters (specks from altitude: blocks are enough)
export interface Avatar { g: THREE.Group; armL: THREE.Object3D; armR: THREE.Object3D; legL: THREE.Object3D; legR: THREE.Object3D; flash: THREE.Mesh }
const SKIN = ['#f5cd98', '#cc8e69', '#7c5c46', '#eac8a5', '#a0785a'];
const SHIRT = ['#1b2a35', '#2d3b2a', '#c4281c', '#0d69ac', '#27292b', '#6b327c', '#f2f3f3', '#4b974b'];
function makeAvatar(seed: number): Avatar {
  const g = new THREE.Group();
  const pick = (a: string[], k: number) => a[Math.floor(hash(seed * 7.3 + k) * a.length)]!;
  const M = (c: string) => new THREE.MeshLambertMaterial({ color: c });
  const skin = M(pick(SKIN, 1)), shirt = M(pick(SHIRT, 2)), pants = M('#27292b');
  const box = (w: number, h: number, d: number, m: THREE.Material) => { const ms = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); ms.castShadow = true; return ms; };
  const torso = box(2, 2, 1, shirt); torso.position.y = 3; g.add(torso);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 16), skin); head.position.y = 4.6; g.add(head);
  const limb = (x: number, y: number, m: THREE.Material) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); const b = box(1, 2, 1, m); b.position.y = -1; piv.add(b); g.add(piv); return piv; };
  const armL = limb(-1.5, 4, skin), armR = limb(1.5, 4, skin), legL = limb(-0.5, 2, pants), legR = limb(0.5, 2, pants);
  const gun = box(0.32, 0.45, 2.6, M(hash(seed + 4) < 0.5 ? '#ff4fb8' : '#f6d21a')); gun.position.set(0.4, 3.75, 1.7); g.add(gun);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.6, 0.8) }));
  flash.position.set(0.4, 3.75, 3.4); flash.visible = false; g.add(flash);
  return { g, armL, armR, legL, legR, flash };
}
export function poseAvatar(a: Avatar, t: number, strafeV: number, dead: number) {
  a.armR.rotation.set(-Math.PI / 2 + 0.05, 0, -0.1); a.armL.rotation.set(-Math.PI / 2 + 0.15, 0, 0.55);
  const sw = Math.sin(t * 11) * Math.min(1, Math.abs(strafeV) * 0.12);
  a.legL.rotation.set(0, 0, sw * 0.5); a.legR.rotation.set(0, 0, -sw * 0.5);
  const k = Math.min(1, Math.max(0, dead));
  a.g.rotation.x = -k * k * Math.PI / 2 * 0.98; a.g.position.y = k * 0.5;
}

// ------------------------------------------------------------------ the world
export interface Fighter { av: Avatar; cell: Cell; base: THREE.Vector3; face: number; period: number; amp: number; phase: number; deathT: number; burst: number; foe: number }
export interface Bubble { spr: THREE.Sprite; fighter: number; w: number; h: number }
export interface Label { spr: THREE.Sprite; cell: Cell; w: number; h: number }
export interface Screen { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; cell: Cell; bezel: THREE.Mesh; lastMap: THREE.Texture | null }
export interface World {
  root: THREE.Group; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; floors: THREE.InstancedMesh; glow: THREE.InstancedMesh; fighters: Fighter[]; tracers: THREE.InstancedMesh;
  bubbles: Bubble[]; labels: Label[]; targetWalls: THREE.MeshLambertMaterial; screens: Map<Cell, Screen>;
}

export async function buildWorld(scene: THREE.Scene): Promise<World> {
  const root = new THREE.Group(); scene.add(root);
  const grassT = loadTex(`${KIT}/tex_grass.jpg`), woodT = loadTex(`${KIT}/tex_wood.jpg`), wallT = loadTex(`${KIT}/tex_wall.jpg`);

  // Roblox daylight
  const hemi = new THREE.HemisphereLight(new THREE.Color().setRGB(0.75, 0.9, 1.0), new THREE.Color().setRGB(0.42, 0.45, 0.38), 1.9); root.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.3); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3; root.add(sun, sun.target);

  // baseplate
  const st = studTexture(); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(4000, 4000);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), new THREE.MeshLambertMaterial({ map: st }));
  base.rotation.x = -Math.PI / 2; base.position.y = -0.2; base.receiveShadow = true; root.add(base);

  // instanced field: floors (active = grass, idle = dark baseplate), walls, log walls
  const all = [...CELLS, ...IDLE];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const fg = new THREE.PlaneGeometry(ARENA, ARENA); fg.rotateX(-Math.PI / 2);
  const floors = new THREE.InstancedMesh(fg, new THREE.MeshLambertMaterial({ map: rep(grassT, ARENA / 40, ARENA / 40) }), CELLS.length); floors.receiveShadow = true;
  CELLS.forEach((k, i) => { m4.makeTranslation(k.x, 0.02, k.z); floors.setMatrixAt(i, m4); floors.setColorAt(i, new THREE.Color(1, 1, 1)); });
  const idleT = studTexture(); idleT.wrapS = idleT.wrapT = THREE.RepeatWrapping; idleT.repeat.set(ARENA / 4, ARENA / 4);
  const idleFloors = new THREE.InstancedMesh(fg, new THREE.MeshLambertMaterial({ map: idleT, color: new THREE.Color().setRGB(0.3, 0.33, 0.38, THREE.SRGBColorSpace) }), IDLE.length); idleFloors.receiveShadow = true;
  IDLE.forEach((k, i) => { m4.makeTranslation(k.x, 0.02, k.z); idleFloors.setMatrixAt(i, m4); });
  const wallG = new THREE.BoxGeometry(ARENA + 4, FIELD_H, 4); wallG.translate(0, FIELD_H / 2, 0);
  const wT = rep(wallT, 4, 1);
  const walls = new THREE.InstancedMesh(wallG, new THREE.MeshLambertMaterial({ map: wT }), all.length * 4); walls.castShadow = walls.receiveShadow = true;
  const SIDES: [number, number, number][] = [[0, ARENA / 2, 0], [0, -ARENA / 2, 0], [ARENA / 2, 0, Math.PI / 2], [-ARENA / 2, 0, Math.PI / 2]];
  all.forEach((k, i) => SIDES.forEach(([dx, dz, ry], j) => {
    q.setFromEuler(new THREE.Euler(0, ry, 0)); m4.compose(p.set(k.x + dx, 0, k.z + dz), q, s.set(1, 1, 1)); walls.setMatrixAt(i * 4 + j, m4);
  }));
  const logG = new THREE.CylinderGeometry(1.2, 1.25, 1, 8); logG.translate(0, 0.5, 0);
  const tipG = new THREE.ConeGeometry(1.2, 3.8, 8); tipG.translate(0, 1.9, 0);
  const logPos: THREE.Matrix4[] = [], tipPos: THREE.Matrix4[] = [];
  CELLS.forEach((k) => {
    const nw = 2 + Math.floor(hash(k.i * 3.1) * 3);
    for (let w = 0; w < nw; w++) {
      const len = 30 + hash(k.i * 7 + w) * 60, rot = hash(k.i * 11 + w) < 0.5;
      const cx = k.x + (hash(k.i * 13 + w) - 0.5) * (ARENA - 60), cz = k.z + (hash(k.i * 17 + w) - 0.5) * (ARENA - 60);
      const h = 14 + hash(k.i * 19 + w) * 10, n = Math.round(len / 2.6);
      for (let l = 0; l < n; l++) {
        const off = -len / 2 + (l + 0.5) * (len / n), lx = cx + (rot ? 0 : off), lz = cz + (rot ? off : 0), hh = h * (0.9 + 0.15 * hash(k.i + w * 31 + l));
        logPos.push(new THREE.Matrix4().compose(new THREE.Vector3(lx, 0, lz), new THREE.Quaternion(), new THREE.Vector3(1, hh, 1)));
        tipPos.push(new THREE.Matrix4().makeTranslation(lx, hh, lz));
      }
    }
  });
  const logs = new THREE.InstancedMesh(logG, new THREE.MeshLambertMaterial({ map: rep(woodT, 1, 3) }), logPos.length); logPos.forEach((m, i) => logs.setMatrixAt(i, m)); logs.castShadow = logs.receiveShadow = true;
  const tips = new THREE.InstancedMesh(tipG, new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(0.62, 0.52, 0.36, THREE.SRGBColorSpace) }), tipPos.length); tipPos.forEach((m, i) => tips.setMatrixAt(i, m)); tips.castShadow = true;
  root.add(floors, idleFloors, walls, logs, tips);
  // outro: additive glow over the active (letter) floors, per-instance brightness (black = off)
  const glow = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ map: rep(grassT, ARENA / 40, ARENA / 40), color: new THREE.Color(1.3, 1.9, 1.0), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }), CELLS.length);
  CELLS.forEach((k, i) => { m4.makeTranslation(k.x, 0.6, k.z); glow.setMatrixAt(i, m4); glow.setColorAt(i, new THREE.Color(0, 0, 0)); });
  glow.renderOrder = 3; glow.visible = false; root.add(glow);
  // the target arena's walls light up (Roblox Highlight)
  const targetWalls = new THREE.MeshLambertMaterial({ map: wT, emissive: new THREE.Color(0, 0, 0) });
  SIDES.forEach(([dx, dz, ry]) => { const m = new THREE.Mesh(wallG, targetWalls); m.position.set(TARGET.x + dx, 0.05, TARGET.z + dz); m.rotation.y = ry; m.scale.set(1.002, 1.002, 1.3); root.add(m); });

  // ------------------------------------------------------------------ arena screens (image up = +z, image right = -x)
  const sg = new THREE.PlaneGeometry(SCREEN_W, SCREEN_H); sg.rotateX(-Math.PI / 2); sg.rotateY(Math.PI);
  const bg = new THREE.PlaneGeometry(SCREEN_W + 5, SCREEN_H + 5); bg.rotateX(-Math.PI / 2);
  const screens = new Map<Cell, Screen>();
  for (const k of [START, TARGET, HOP_A, HOP_B, ...NEIGHBOURS]) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(sg, mat); mesh.position.set(k.x, SCREEN_Y, k.z); mesh.renderOrder = 5;
    const bezel = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0x0b0d10, transparent: true, depthWrite: false })); bezel.position.set(k.x, SCREEN_Y - 0.3, k.z); bezel.renderOrder = 4;
    root.add(bezel, mesh); screens.set(k, { mesh, mat, cell: k, bezel, lastMap: null });
  }

  // fighters in the arenas around the start and the target
  const fighters: Fighter[] = [];
  CELLS.filter((k) => Math.hypot(k.x - START.x, k.z - START.z) < PITCH * 3.3 || Math.hypot(k.x - TARGET.x, k.z - TARGET.z) < PITCH * 1.1).forEach((k) => {
    const n = 2 + Math.floor(hash(k.i * 5.7) * 3);
    for (let j = 0; j < n; j++) {
      const seed = k.i * 31 + j, av = makeAvatar(seed), side = j % 2 === 0 ? -1 : 1;
      const base = new THREE.Vector3(k.x + (hash(seed * 1.3) - 0.5) * 80, 0, k.z + side * (25 + hash(seed * 1.7) * 45));
      root.add(av.g);
      fighters.push({ av, cell: k, base, face: side > 0 ? Math.PI : 0, period: 0.5 + hash(seed * 2.9) * 0.9, amp: 3 + hash(seed * 3.3) * 5, phase: hash(seed * 4.1) * 10,
        deathT: hash(seed * 5.3) < 0.45 ? 7.5 + hash(seed * 6.1) * 4 : 99, burst: hash(seed * 7.7) * 3, foe: -1 });
    }
  });
  fighters.forEach((f, i) => { f.foe = fighters.findIndex((g, j) => j !== i && g.cell === f.cell && Math.sign(g.base.z - g.cell.z) !== Math.sign(f.base.z - f.cell.z)); });

  // tracers (yellow, like the game's)
  const trG = new THREE.BoxGeometry(1, 1, 1); trG.translate(0, 0, 0.5);
  const tracers = new THREE.InstancedMesh(trG, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.8, 0.4) }), 360); tracers.frustumCulled = false; root.add(tracers);

  // BillboardGui labels (arena names) and Roblox bubble chat
  const labelTex = (txt: string) => canvasTexture(1024, 160, (c) => {
    c.font = '800 92px "FX-Montserrat", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 14; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.lineJoin = 'round'; c.strokeText(txt, 512, 84); c.fillStyle = '#ffffff'; c.fillText(txt, 512, 84);
  });
  const labels: Label[] = [START, TARGET, HOP_A, HOP_B, ...NEIGHBOURS.slice(0, 3)].map((k) => {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(k.name), transparent: true, depthWrite: false, depthTest: false }));
    spr.position.set(k.x, SCREEN_Y + 20, k.z - SCREEN_H / 2 - 22); spr.renderOrder = 20; root.add(spr); return { spr, cell: k, w: 1024, h: 160 };
  });
  const bubbleTex = (txt: string) => canvasTexture(640, 200, (c) => {
    c.font = '600 64px "FX-Montserrat", sans-serif';
    const w = Math.min(600, c.measureText(txt).width + 70), x0 = 320 - w / 2;
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.roundRect(x0 + 4, 14, w, 120, 40); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(x0, 8, w, 120, 40); c.fill();
    c.beginPath(); c.moveTo(300, 126); c.lineTo(340, 126); c.lineTo(320, 160); c.closePath(); c.fill();
    c.fillStyle = '#393b3d'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 320, 70);
  });
  // one bubble per arena, from arenas without a screen so they don't cover the clips
  const LINES = ['nice cheat', 'hacker', ';c', 'nice triple', 'silent aim', 'hacker'];
  const seen = new Set<Cell>();
  const pool = fighters.map((f, i) => [i, Math.hypot(f.base.x - START.x, f.base.z - START.z)] as const).sort((a, b) => a[1] - b[1])
    .filter(([i]) => { const c = fighters[i]!.cell; if (seen.has(c) || screens.has(c)) return false; seen.add(c); return true; });
  const bubbles: Bubble[] = [];
  LINES.forEach((txt, j) => {
    const fi = pool[j]?.[0]; if (fi === undefined) return;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex(txt), transparent: true, depthWrite: false, depthTest: false })); spr.renderOrder = 21; root.add(spr);
    bubbles.push({ spr, fighter: fi, w: 640, h: 200 });
  });

  return { root, sun, hemi, floors, glow, fighters, tracers, bubbles, labels, targetWalls, screens };
}
