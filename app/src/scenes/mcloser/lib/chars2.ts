// Original characters at standard Minecraft height (32 px = 2 blocks): Lou (lanky, oversized faded-purple hoodie,
// headphones round his neck, messy hair) and Dee (yellow raincoat, red boots, short black bob).
// Every mesh is also on layer 1 so the master scene can render a character mask for edit effects.
import * as THREE from 'three';

const PX = 1 / 16;
type Painter = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const tex = (w: number, h: number, p: Painter) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; p(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
};
const R = (g: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const fill = (c: string, n = 0.07): Painter => (g, w, h) => {
  R(g, c, 0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = ((x * 73 + y * 151 + x * y * 7) % 19) / 19 - 0.5; if (Math.abs(v) > 0.32) R(g, v > 0 ? `rgba(255,255,255,${n})` : `rgba(0,0,0,${n * 1.5})`, x, y, 1, 1); }
};
function box(w: number, h: number, d: number, faces: Painter[], pivot: 'top' | 'bottom') {
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const mats = faces.map((p, i) => new THREE.MeshStandardMaterial({ map: tex(dims[i]![0]!, dims[i]![1]!, p), roughness: 0.85 }));
  const m = new THREE.Mesh(new THREE.BoxGeometry(w * PX, h * PX, d * PX), mats); m.castShadow = true; m.receiveShadow = true; m.layers.enable(1);
  m.position.y = pivot === 'top' ? -h * PX / 2 : h * PX / 2;
  const g = new THREE.Group(); g.add(m); return g;
}

export interface Look { skin: string; hair: string; eye: string; top: string; topDark: string; legs: string; shoe: string; acc: string; accDark: string; kind: 'lou' | 'dee'; armW: number }
export const LOU: Look = { skin: '#e9bf98', hair: '#2a2228', eye: '#2b2f45', top: '#8a6fb5', topDark: '#6c5596', legs: '#3d4458', shoe: '#e8e6e0', acc: '#3a3a3f', accDark: '#1e1e22', kind: 'lou', armW: 4 };
export const DEE: Look = { skin: '#f3cfae', hair: '#17141a', eye: '#2a1e1a', top: '#f6c932', topDark: '#d9a91d', legs: '#2c3a5a', shoe: '#d6332c', acc: '#ffffff', accDark: '#c9c9c9', kind: 'dee', armW: 3 };

function head(L: Look): Painter[] {
  const front: Painter = (g) => {
    fill(L.skin)(g, 8, 8);
    if (L.kind === 'lou') { R(g, L.hair, 0, 0, 8, 2); R(g, L.hair, 0, 2, 1, 2); R(g, L.hair, 7, 2, 1, 1); R(g, L.hair, 2, 2, 3, 1); R(g, L.hair, 6, 2, 1, 1); }
    else { R(g, L.hair, 0, 0, 8, 2); R(g, L.hair, 0, 2, 1, 5); R(g, L.hair, 7, 2, 1, 5); R(g, L.hair, 1, 2, 6, 1); }
    R(g, '#ffffff', 1, 4, 2, 1); R(g, L.eye, 2, 4, 1, 1); R(g, '#ffffff', 5, 4, 2, 1); R(g, L.eye, 5, 4, 1, 1);
    if (L.kind === 'lou') { R(g, 'rgba(60,40,80,0.35)', 1, 5, 2, 1); R(g, 'rgba(60,40,80,0.35)', 5, 5, 2, 1); R(g, '#a0604c', 3, 6, 2, 1); }
    else { R(g, '#f0948a', 1, 5, 1, 1); R(g, '#f0948a', 6, 5, 1, 1); R(g, '#b0503c', 3, 6, 2, 1); }
  };
  const side: Painter = (g) => { fill(L.skin)(g, 8, 8); R(g, L.hair, 0, 0, 8, 3); R(g, L.hair, 4, 0, 4, L.kind === 'dee' ? 7 : 5); if (L.kind === 'lou') R(g, L.hair, 2, 3, 1, 1); };
  const back: Painter = (g) => { fill(L.hair)(g, 8, 8); if (L.kind === 'lou') R(g, L.skin, 1, 7, 6, 1); };
  return [side, side, fill(L.hair), fill(L.skin), front, back];
}
function body(L: Look): Painter[] {
  const front: Painter = (g) => {
    fill(L.top)(g, 8, 12); R(g, L.topDark, 0, 10, 8, 2);
    if (L.kind === 'lou') { R(g, L.topDark, 2, 6, 4, 3); R(g, L.topDark, 3, 0, 2, 1); R(g, L.acc, 1, 0, 6, 2); R(g, L.accDark, 0, 0, 2, 2); R(g, L.accDark, 6, 0, 2, 2); R(g, '#dcdcdc', 3, 2, 1, 3); R(g, '#dcdcdc', 5, 2, 1, 2); }
    else { R(g, L.topDark, 3, 1, 1, 9); for (const y of [3, 5, 7]) R(g, '#ffffff', 4, y, 1, 1); R(g, L.topDark, 0, 8, 8, 1); }
  };
  const side: Painter = (g) => { fill(L.top)(g, 4, 12); R(g, L.topDark, 0, 10, 4, 2); if (L.kind === 'lou') R(g, L.accDark, 0, 0, 4, 2); };
  const back: Painter = (g) => { fill(L.top)(g, 8, 12); R(g, L.topDark, 0, 10, 8, 2); if (L.kind === 'lou') { R(g, L.topDark, 1, 0, 6, 4); R(g, L.top, 2, 1, 4, 2); } else R(g, L.topDark, 1, 0, 6, 3); };
  return [side, side, fill(L.kind === 'lou' ? L.acc : L.top), fill(L.topDark), front, back];
}
function limb(L: Look, arm: boolean, w: number): Painter[] {
  const p: Painter = (g, ww, h) => {
    if (arm) { fill(L.top)(g, ww, h); R(g, L.topDark, 0, h - 4, ww, 1); R(g, L.kind === 'lou' ? L.topDark : L.skin, 0, h - 3, ww, 3); if (L.kind === 'lou') R(g, L.skin, 0, h - 1, ww, 1); }
    else { fill(L.legs)(g, ww, h); R(g, L.shoe, 0, h - (L.kind === 'dee' ? 4 : 2), ww, L.kind === 'dee' ? 4 : 2); if (L.kind === 'lou') R(g, '#c9c6bf', 0, h - 3, ww, 1); }
  };
  return [p, p, fill(arm ? L.top : L.legs), fill(arm ? L.skin : L.shoe), p, p];
}

export class McChar {
  readonly root = new THREE.Group(); readonly hips = new THREE.Group();
  readonly head: THREE.Group; readonly body: THREE.Group; readonly armL: THREE.Group; readonly armR: THREE.Group; readonly legL: THREE.Group; readonly legR: THREE.Group;
  constructor(readonly L: Look) {
    const aw = L.armW;
    this.legL = box(4, 12, 4, limb(L, false, 4), 'top'); this.legR = box(4, 12, 4, limb(L, false, 4), 'top');
    this.body = box(8, 12, 4, body(L), 'bottom'); this.head = box(8, 8, 8, head(L), 'bottom');
    this.armL = box(aw, 12, 4, limb(L, true, aw), 'top'); this.armR = box(aw, 12, 4, limb(L, true, aw), 'top');
    this.legL.position.set(-2 * PX, 12 * PX, 0); this.legR.position.set(2 * PX, 12 * PX, 0); this.body.position.set(0, 12 * PX, 0);
    this.head.position.set(0, 12 * PX, 0); this.body.add(this.head);
    this.armL.position.set(-(4 + aw / 2) * PX, 12 * PX, 0); this.armR.position.set((4 + aw / 2) * PX, 12 * PX, 0); this.body.add(this.armL, this.armR);
    this.hips.add(this.legL, this.legR, this.body); this.root.add(this.hips);
    if (L.kind === 'lou') { // headphones round the neck
      const hp = new THREE.MeshStandardMaterial({ color: 0x1e1e22, roughness: 0.5 });
      for (const sx of [-1, 1]) { const cup = new THREE.Mesh(new THREE.BoxGeometry(2 * PX, 3 * PX, 3 * PX), hp); cup.position.set(sx * 4.6 * PX, 10.8 * PX, 0.4 * PX); cup.layers.enable(1); cup.castShadow = true; this.body.add(cup); }
    } else { // raincoat hood folded back
      const hood = new THREE.Mesh(new THREE.BoxGeometry(8.4 * PX, 2.2 * PX, 2.4 * PX), new THREE.MeshStandardMaterial({ color: L.topDark, roughness: 0.8 }));
      hood.position.set(0, 11.6 * PX, -2.6 * PX); hood.layers.enable(1); hood.castShadow = true; this.body.add(hood);
    }
  }
  /** Closed-form poses. walk/run: phase in radians (advance with distance); amounts 0..1. sit/climb/fall are full-body poses. */
  pose(o: { walk?: number; walkAmt?: number; run?: number; wave?: number; t?: number; reach?: number; armsUp?: number; slouch?: number; headYaw?: number; headPitch?: number; jump?: number; fall?: number; hands?: number; bob?: number; sit?: number; climb?: number; dance?: number }) {
    const t = o.t ?? 0, w = o.walk ?? 0, run = o.run ?? 0, wa = Math.min(1, Math.max(o.walkAmt ?? 0, run));
    const amp = 0.55 + run * 0.4, sw = Math.sin(w) * amp * wa;
    // legs + arms swing opposite, torso counter-twists, hips sway, head bobs and stays level
    this.legL.rotation.set(sw, 0, 0); this.legR.rotation.set(-sw, 0, 0);
    this.armL.rotation.set(-sw * 0.85 - run * 0.25, 0, -0.06 - run * 0.08); this.armR.rotation.set(sw * 0.85 - run * 0.25, 0, 0.06 + run * 0.08);
    this.hips.position.set(Math.sin(w) * 0.025 * wa, Math.abs(Math.cos(w)) * (0.05 + run * 0.05) * wa + (o.bob ?? 0) + (o.jump ?? 0), 0);
    this.body.rotation.set((o.slouch ?? 0) * 0.16 + run * 0.18, Math.sin(w) * 0.12 * wa, Math.sin(w) * 0.03 * wa);
    this.head.rotation.set((o.headPitch ?? 0) + (o.slouch ?? 0) * 0.22 - run * 0.12 + Math.abs(Math.cos(w)) * 0.04 * wa, (o.headYaw ?? 0) - Math.sin(w) * 0.1 * wa, 0);
    if (o.dance) { const d = o.dance, ph = t * Math.PI * 2 * (83 / 60) * 0.5; this.hips.position.y += Math.abs(Math.sin(ph)) * 0.12 * d; this.body.rotation.z = Math.sin(ph) * 0.12 * d; this.armL.rotation.set(-0.4 * d, 0, -1.2 * d - Math.sin(ph) * 0.6 * d); this.armR.rotation.set(-0.4 * d, 0, 1.2 * d - Math.sin(ph) * 0.6 * d); this.legL.rotation.x = Math.max(0, Math.sin(ph)) * 0.5 * d; this.legR.rotation.x = Math.max(0, -Math.sin(ph)) * 0.5 * d; this.head.rotation.z = Math.sin(ph * 2) * 0.1 * d; }
    if (o.reach) { this.armR.rotation.set(-1.45 * o.reach, 0, 0.05); }
    if (o.wave) { this.armR.rotation.set(-0.15 * o.wave, 0, (2.5 + Math.sin(t * 10) * 0.35) * o.wave); }
    if (o.armsUp) { this.armL.rotation.z = -2.75 * o.armsUp; this.armR.rotation.z = 2.75 * o.armsUp; this.armL.rotation.x = this.armR.rotation.x = 0; }
    if (o.hands) { this.armL.rotation.set(-0.95 * o.hands, 0, 0.32 * o.hands); this.armR.rotation.set(-0.95 * o.hands, 0, -0.32 * o.hands); }
    if (o.sit) { const k = o.sit; this.legL.rotation.x = this.legR.rotation.x = -1.5 * k; this.legL.rotation.z = 0.06 * k; this.legR.rotation.z = -0.06 * k; this.hips.position.y -= 0.62 * k; this.body.rotation.x = 0.05 * k; }
    if (o.climb) { const c = Math.sin(t * 8) * o.climb; this.armL.rotation.set(-2.7 + c * 0.35, 0, -0.1); this.armR.rotation.set(-2.7 - c * 0.35, 0, 0.1); this.legL.rotation.set(-0.55 - c * 0.45, 0, 0); this.legR.rotation.set(-0.55 + c * 0.45, 0, 0); this.body.rotation.x = -0.05; this.head.rotation.x = -0.35; }
    if (o.fall) { const f = o.fall; this.armL.rotation.set(-0.3 * f, 0, -2.0 * f + Math.sin(t * 9) * 0.35 * f); this.armR.rotation.set(-0.3 * f, 0, 2.0 * f + Math.sin(t * 9 + 1.3) * 0.35 * f); this.legL.rotation.set(0.45 * f * Math.sin(t * 6), 0, -0.15 * f); this.legR.rotation.set(-0.45 * f * Math.sin(t * 6), 0, 0.15 * f); this.head.rotation.x = 0.25 * f; }
  }
  /** Put the feet exactly on the ground surface under the character (top of the highest solid block at x,z). */
  standOn(ground: (x: number, z: number) => number) { this.root.position.y = ground(this.root.position.x, this.root.position.z); }
}
