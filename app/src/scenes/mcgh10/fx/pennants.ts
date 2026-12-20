// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// Festa pennants (scene-only): strings hung across the street between the lamp posts, each carrying triangular cloth flags in
// warm festival colours. A string that carries a lyric has one letter per flag; those flags hang edge-on until their word is sung,
// then flip round on a little wave along the string to face the street (the letters "arrive" with the voice). All flags flutter.
import * as THREE from 'three';
import type { V3 } from '../../../engine/voxel/core/math';
import { clamp, easeOutBack, hash3 } from '../../../engine/voxel/core/math';

const COLS = ['#ff6f61', '#ffd166', '#06d6a0', '#4cc9f0', '#f78fb3', '#ffffff', '#f4a261'];
export interface PennantString { a: V3; b: V3; sag: number; text?: string; t0?: number; n?: number; scale?: number }

export class Pennants {
  group = new THREE.Group();
  private flags: { m: THREE.Mesh; base: THREE.Vector3; t0: number; seed: number; lettered: boolean; dir: THREE.Vector3 }[] = [];
  constructor(strings: PennantString[]) {
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.42, 0, 0, 0.42, 0, 0, 0, -0.95, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 0], 2)); tri.computeVertexNormals();
    const texCache = new Map<string, THREE.Texture>();
    const tex = (ch: string, col: string) => { const k = ch + col; if (texCache.has(k)) return texCache.get(k)!; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d')!; c.fillStyle = col; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 0; y < 128; y += 4) c.fillRect(0, y, 128, 1); if (ch.trim()) { c.fillStyle = col === '#fff6e6' ? '#d23a44' : col === '#ffffff' || col === '#ffd166' ? '#c8303a' : '#ffffff'; c.font = 'bold 74px "Cooper Black", "Arial Rounded MT Bold", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 64, 46); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; texCache.set(k, t); return t; };
    for (const S of strings) {
      const A = new THREE.Vector3(...S.a), Bv = new THREE.Vector3(...S.b), mid = A.clone().lerp(Bv, 0.5).add(new THREE.Vector3(0, -S.sag, 0));
      const curve = new THREE.QuadraticBezierCurve3(A, mid, Bv); this.group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.025, 4), new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.8 })));
      const letters = S.text ? [...S.text] : [], n = S.text ? letters.length + 2 : (S.n ?? 14), dir = Bv.clone().sub(A).normalize();
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, p = curve.getPoint(u), ch = S.text ? (i === 0 || i === n - 1 ? ' ' : letters[i - 1]!) : ' ', col = COLS[(i * 3 + Math.round(A.x)) % COLS.length]!;
        const lc = S.text ? (ch === ' ' ? col : '#fff6e6') : col, m = new THREE.Mesh(tri, new THREE.MeshStandardMaterial({ map: tex(ch, lc), side: THREE.DoubleSide, roughness: 0.85, emissive: S.text ? new THREE.Color(0.18, 0.14, 0.1) : new THREE.Color(0, 0, 0) })); m.position.copy(p); m.scale.setScalar(S.scale ?? 1); this.group.add(m);
        this.flags.push({ m, base: p, t0: S.t0 !== undefined ? S.t0 + i * 0.025 : -1e9, seed: hash3(i, Math.round(A.x), 3), lettered: !!S.text && ch !== ' ', dir });
      }
    }
  }
  update(s: number) {
    for (const f of this.flags) {
      const flip = f.lettered ? easeOutBack(clamp((s - f.t0) / 0.28), 1.8) : 1, flutter = Math.sin(s * 9 + f.seed * 20) * 0.25 + Math.sin(s * 17 + f.seed * 9) * 0.08;
      // face along the string (edge-on) before the word, then turn to face across the street (the string's normal)
      const yaw = Math.atan2(f.dir.x, f.dir.z);
      f.m.rotation.set(-(flutter * 0.6 + 0.15), yaw - flip * (Math.PI / 2), -flutter * 0.2);
      f.m.position.set(f.base.x, f.base.y + Math.sin(s * 3 + f.seed * 6) * 0.04, f.base.z);
    }
  }
}
