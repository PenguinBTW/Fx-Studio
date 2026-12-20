// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Our own two blocky characters (original designs, not Mojang's): Wren (amber hood, cream tunic, satchel) and
// Kit (teal scarf, navy coat, lantern). Pixel skins painted per face; closed-form poses.
import * as THREE from 'three';

type Painter = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const PX = 1 / 16;

function faceTex(w: number, h: number, paint: Painter) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; paint(g, w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const fill = (col: string, noise = 0.06): Painter => (g, w, h) => {
  g.fillStyle = col; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = ((x * 73 + y * 151) % 17) / 17 - 0.5; if (Math.abs(n) > 0.3) { g.fillStyle = n > 0 ? `rgba(255,255,255,${noise})` : `rgba(0,0,0,${noise * 1.4})`; g.fillRect(x, y, 1, 1); } }
};
const rect = (g: CanvasRenderingContext2D, col: string, x: number, y: number, w: number, h: number) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

/** Box part: size in pixels (w,h,d), faces painters [right,left,top,bottom,front,back]. Pivot at top centre (limbs) or bottom (head). */
function part(w: number, h: number, d: number, faces: Painter[], pivot: 'top' | 'bottom' | 'center') {
  const geo = new THREE.BoxGeometry(w * PX, h * PX, d * PX);
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const mats = faces.map((p, i) => new THREE.MeshStandardMaterial({ map: faceTex(dims[i]![0]!, dims[i]![1]!, p), roughness: 0.85 }));
  const mesh = new THREE.Mesh(geo, mats); mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.position.y = pivot === 'top' ? -h * PX / 2 : pivot === 'bottom' ? h * PX / 2 : 0;
  const piv = new THREE.Group(); piv.add(mesh);
  return piv;
}

export interface CharDesign {
  skin: string; hair: string; eye: string; top: string; topDark: string; legs: string; boots: string; accent: string; accentDark: string;
  hood?: boolean; scarf?: boolean; satchel?: boolean; lantern?: boolean;
}
export const WREN: CharDesign = { skin: '#f2c9a0', hair: '#7a4a2a', eye: '#3a2a20', top: '#f1e6cf', topDark: '#d8c9ab', legs: '#6b4f3a', boots: '#4a3222', accent: '#e8902e', accentDark: '#b9661c', hood: true, satchel: true };
export const KIT: CharDesign = { skin: '#e9b98f', hair: '#2b2230', eye: '#1e2a3a', top: '#2f3f6e', topDark: '#24315a', legs: '#3b3b46', boots: '#262229', accent: '#2fb3a6', accentDark: '#1f8a80', scarf: true, lantern: true };

function headFaces(D: CharDesign): Painter[] {
  const hairSide: Painter = (g, w, h) => { fill(D.skin)(g, w, h); rect(g, D.hair, 0, 0, w, 4); rect(g, D.hair, 0, 0, 3, h - 2); if (D.hood) { rect(g, D.accent, 0, 0, w, 3); rect(g, D.accent, 0, 0, 4, h); rect(g, D.accentDark, 4, 0, 1, h); } };
  const front: Painter = (g, w, h) => {
    fill(D.skin)(g, w, h);
    rect(g, D.hair, 0, 0, w, 3); rect(g, D.hair, 0, 3, 1, 2); rect(g, D.hair, w - 1, 3, 1, 2); rect(g, D.hair, 2, 3, 3, 1); rect(g, D.hair, 6, 3, 2, 1);
    if (D.hood) { rect(g, D.accent, 0, 0, w, 2); rect(g, D.accent, 0, 0, 1, h); rect(g, D.accent, w - 1, 0, 1, h); rect(g, D.accentDark, 1, 2, w - 2, 1); }
    // big friendly eyes with a highlight, blush, small smile
    rect(g, '#ffffff', 2, 5, 2, 2); rect(g, D.eye, 2, 5, 2, 2); rect(g, '#ffffff', 2, 5, 1, 1);
    rect(g, D.eye, w - 4, 5, 2, 2); rect(g, '#ffffff', w - 4, 5, 1, 1);
    rect(g, '#f29a8e', 1, 7, 2, 1); rect(g, '#f29a8e', w - 3, 7, 2, 1);
    rect(g, '#a0523c', Math.floor(w / 2) - 1, 8, 2, 1);
  };
  const back: Painter = (g, w, h) => { fill(D.hood ? D.accent : D.hair)(g, w, h); if (D.hood) { rect(g, D.accentDark, 0, h - 2, w, 2); rect(g, D.accentDark, Math.floor(w / 2), 0, 1, h - 2); } else rect(g, D.skin, 1, h - 1, w - 2, 1); };
  const top: Painter = (g, w, h) => { fill(D.hood ? D.accent : D.hair)(g, w, h); if (D.hood) rect(g, D.accentDark, Math.floor(w / 2), 0, 1, h); };
  const bottom: Painter = fill(D.skin);
  return [hairSide, hairSide, top, bottom, front, back];
}
function bodyFaces(D: CharDesign): Painter[] {
  const side: Painter = (g, w, h) => { fill(D.top)(g, w, h); rect(g, D.topDark, 0, h - 2, w, 2); if (D.scarf) rect(g, D.accent, 0, 0, w, 3); };
  const front: Painter = (g, w, h) => {
    fill(D.top)(g, w, h); rect(g, D.topDark, 0, h - 2, w, 2); rect(g, D.topDark, Math.floor(w / 2), 3, 1, h - 5);
    if (D.scarf) { rect(g, D.accent, 0, 0, w, 3); rect(g, D.accent, 1, 3, 2, 5); rect(g, D.accentDark, 1, 7, 2, 1); }
    if (D.satchel) { for (let i = 0; i < w; i++) rect(g, '#6b3f22', i, Math.min(h - 1, 1 + i), 1, 1); rect(g, D.accent, w - 3, h - 4, 2, 2); }
    if (D.hood) rect(g, D.accent, 1, 0, w - 2, 2);
  };
  const back: Painter = (g, w, h) => { fill(D.top)(g, w, h); if (D.scarf) rect(g, D.accent, 0, 0, w, 3); if (D.hood) rect(g, D.accent, 1, 0, w - 2, 4); };
  return [side, side, fill(D.scarf ? D.accent : D.top), fill(D.topDark), front, back];
}
function limbFaces(D: CharDesign, arm: boolean): Painter[] {
  const p: Painter = (g, w, h) => {
    if (arm) { fill(D.top)(g, w, h); rect(g, D.topDark, 0, h - 4, w, 1); rect(g, D.skin, 0, h - 3, w, 3); }
    else { fill(D.legs)(g, w, h); rect(g, D.boots, 0, h - 3, w, 3); rect(g, '#00000033', 0, h - 4, w, 1); }
  };
  return [p, p, fill(arm ? D.top : D.legs), fill(arm ? D.skin : D.boots), p, p];
}

export class BlockChar {
  readonly root = new THREE.Group();
  readonly hips = new THREE.Group();
  readonly head: THREE.Group; readonly body: THREE.Group;
  readonly armL: THREE.Group; readonly armR: THREE.Group; readonly legL: THREE.Group; readonly legR: THREE.Group;
  lanternLight?: THREE.PointLight;
  constructor(readonly D: CharDesign) {
    // proportions (px): head 10, body 8×9×5, arms 3×9×3, legs 4×7×4  → ~1.6 blocks tall
    this.legL = part(4, 7, 4, limbFaces(D, false), 'top'); this.legR = part(4, 7, 4, limbFaces(D, false), 'top');
    this.body = part(8, 9, 5, bodyFaces(D), 'bottom');
    this.head = part(10, 10, 10, headFaces(D), 'bottom');
    this.armL = part(3, 9, 3, limbFaces(D, true), 'top'); this.armR = part(3, 9, 3, limbFaces(D, true), 'top');
    this.legL.position.set(-2 * PX, 7 * PX, 0); this.legR.position.set(2 * PX, 7 * PX, 0);
    this.body.position.set(0, 7 * PX, 0);
    this.head.position.set(0, 9 * PX, 0); this.body.add(this.head);
    this.armL.position.set(-5.5 * PX, 8.5 * PX, 0); this.armR.position.set(5.5 * PX, 8.5 * PX, 0); this.body.add(this.armL, this.armR);
    this.hips.add(this.legL, this.legR, this.body); this.root.add(this.hips);
    if (D.lantern) {
      const lan = new THREE.Mesh(new THREE.BoxGeometry(3.5 * PX, 4.5 * PX, 3.5 * PX), new THREE.MeshStandardMaterial({ color: 0x3b2a1e, emissive: 0xffc35a, emissiveIntensity: 3.2 }));
      lan.position.set(0, -11 * PX, 1 * PX); this.armL.add(lan);
      this.lanternLight = new THREE.PointLight(0xffb84d, 2.2, 6, 1.6); this.lanternLight.position.copy(lan.position); this.armL.add(this.lanternLight);
    }
    if (D.hood) { // little hood tassel
      const tas = new THREE.Mesh(new THREE.BoxGeometry(2 * PX, 2 * PX, 2 * PX), new THREE.MeshStandardMaterial({ color: D.accentDark, roughness: 0.9 }));
      tas.position.set(0, 9 * PX, -6 * PX); this.head.add(tas);
    }
  }
  /** Closed-form pose. walk: phase (radians, advances with distance); amounts 0..1. */
  pose(o: { walk?: number; walkAmt?: number; wave?: number; waveT?: number; reach?: number; headYaw?: number; headPitch?: number; bob?: number; sit?: number; hug?: number; jump?: number; lean?: number; armsUp?: number }) {
    const w = o.walk ?? 0, wa = o.walkAmt ?? 0, sw = Math.sin(w) * 0.75 * wa;
    this.legL.rotation.x = sw; this.legR.rotation.x = -sw;
    this.armL.rotation.set(-sw * 0.8, 0, -0.06); this.armR.rotation.set(sw * 0.8, 0, 0.06);
    this.hips.position.y = Math.abs(Math.cos(w)) * 0.05 * wa + (o.bob ?? 0) + (o.jump ?? 0);
    if (o.sit) { const s = o.sit; this.legL.rotation.x = this.legR.rotation.x = -1.5 * s; this.hips.position.y -= 7 * PX * s; }
    if (o.reach) { this.armR.rotation.x = -1.4 * o.reach; this.armR.rotation.z = 0.05; }
    if (o.wave) { const t = o.waveT ?? 0; this.armR.rotation.x = -0.2 * o.wave; this.armR.rotation.z = (2.6 + Math.sin(t * 9) * 0.35) * o.wave; }
    if (o.hug) { this.armL.rotation.x = this.armR.rotation.x = -1.25 * o.hug; this.armL.rotation.z = 0.5 * o.hug; this.armR.rotation.z = -0.5 * o.hug; }
    if (o.armsUp) { this.armL.rotation.z = -2.7 * o.armsUp; this.armR.rotation.z = 2.7 * o.armsUp; }
    this.head.rotation.set(o.headPitch ?? 0, o.headYaw ?? 0, 0);
    this.body.rotation.x = o.lean ?? 0;
  }
}
