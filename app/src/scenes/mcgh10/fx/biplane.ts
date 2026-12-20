// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The banner biplane (scene-only): a little red-and-cream voxel biplane (1/2-block cells) with a spinning prop, towing a cloth
// banner on a rope. The banner is a real waving cloth (travelling waves + flutter at the tail, rebuilt per frame) whose fabric is a
// canvas: cream canvas with a stitched border and sewn red letters; it unrolls from the rope end on "two" and the letters are sewn
// on in order (two on 18.19, lovers on 18.36). Pure in song time; the stage adds the voxel body as a grid on `body`.
import * as THREE from 'three';
import { Grid } from '../../../engine/voxel/core/grid';
import { B } from '../../../engine/voxel/core/blocks';
import type { V3 } from '../../../engine/voxel/core/math';
import { clamp, smooth } from '../../../engine/voxel/core/math';

export function biplaneGrid(): Grid {
  const g = new Grid('biplane');
  const red = B.red_concrete ?? B.red_wool!, cream = B.white_concrete ?? B.white_wool!, dark = B.gray_concrete ?? B.stone!;
  for (let z = -6; z <= 5; z++) { const r = z > 3 ? 0 : z < -3 ? 1 : 1; for (let x = -r; x <= r; x++) for (let y = 0; y <= (z < -3 ? 1 : 2); y++) g.set(x, y, z, (y === 2 && z < 1 && z > -2) ? B.glass ?? cream : red); }
  for (let x = -9; x <= 9; x++) for (let z = -1; z <= 1; z++) { g.set(x, 0, z, cream); g.set(x, 4, z, cream); }
  for (const x of [-6, 6]) for (let y = 1; y <= 3; y++) g.set(x, y, 0, dark);
  for (let x = -3; x <= 3; x++) g.set(x, 1, -6, cream); for (let y = 1; y <= 3; y++) g.set(0, y, -6, red);
  g.set(-2, -1, 2, dark); g.set(2, -1, 2, dark); g.set(-2, -2, 2, B.black_wool!); g.set(2, -2, 2, B.black_wool!);
  return g;
}

export class BannerPlane {
  group = new THREE.Group(); body = new THREE.Group(); private prop: THREE.Mesh; private cloth: THREE.Mesh; private rope: THREE.Line; private fabric: HTMLCanvasElement; private fabTex: THREE.CanvasTexture; private lastFab = -1;
  private geo: THREE.PlaneGeometry; private base: Float32Array; readonly L = 22; readonly Hh = 4.2;
  constructor(private path: (s: number) => { p: V3; yaw: number }, private t2: number, private t3: number) {
    this.body.scale.setScalar(0.5); this.group.add(this.body);
    this.prop = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.4, 0.12), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.6 })); this.prop.position.set(0, 0.6, 3.1); this.group.add(this.prop);
    this.fabric = document.createElement('canvas'); this.fabric.width = 1408; this.fabric.height = 270; this.fabTex = new THREE.CanvasTexture(this.fabric); this.fabTex.colorSpace = THREE.SRGBColorSpace; this.fabTex.anisotropy = 8;
    this.geo = new THREE.PlaneGeometry(this.L, this.Hh, 64, 6); this.geo.translate(-this.L / 2, 0, 0); this.base = Float32Array.from(this.geo.attributes.position!.array as Float32Array);
    this.cloth = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ map: this.fabTex, side: THREE.DoubleSide, roughness: 0.9 })); this.cloth.castShadow = true; this.group.add(this.cloth);
    this.rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x3a3028 })); this.group.add(this.rope);
  }
  private drawFabric(s: number) {
    const key = Math.round(s * 60); if (key === this.lastFab) return; this.lastFab = key;
    const c = this.fabric.getContext('2d')!, w = 1408, h = 270;
    c.fillStyle = '#f6ecd6'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(120,90,60,0.06)'; for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
    c.setLineDash([14, 10]); c.strokeStyle = '#c8303a'; c.lineWidth = 5; c.strokeRect(18, 18, w - 36, h - 36); c.setLineDash([]);
    c.font = 'bold 190px "Cooper Black", "Arial Rounded MT Bold", serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
    const words: [string, number, number][] = [['two', this.t2, 120], ['lovers', this.t3, 560]];
    for (const [txt, t0, x0] of words) { let x = x0; for (let i = 0; i < txt.length; i++) { const ch = txt[i]!, cw = c.measureText(ch).width, k = clamp((s - t0 - i * 0.045) / 0.09); if (k > 0) { c.save(); c.translate(x + cw / 2, h / 2 + 8); c.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); c.globalAlpha = k; c.fillStyle = '#d23a44'; c.fillText(ch, -cw / 2, 0); c.lineWidth = 4; c.setLineDash([9, 7]); c.strokeStyle = '#fff4e0'; c.strokeText(ch, -cw / 2, 0); c.setLineDash([]); c.restore(); } x += cw + 6; } }
    c.fillStyle = 'rgba(0,0,0,0.004)'; c.fillRect(0, 0, 1, 1); this.fabTex.needsUpdate = true;
  }
  update(s: number) {
    const P = this.path(s); this.group.position.set(...P.p); this.group.rotation.set(0, P.yaw, Math.sin(s * 1.3) * 0.05);
    this.prop.rotation.z = s * 60;
    // the banner hangs ~9 behind the plane on the rope; unrolls from the rope end on "two"
    const unroll = smooth(this.t2 - 0.35, this.t2 + 0.15, s), pos = this.geo.attributes.position! as THREE.BufferAttribute, a = pos.array as Float32Array;
    for (let i = 0; i < a.length; i += 3) { const x0 = this.base[i]!, y0 = this.base[i + 1]!, u = -x0 / this.L, xx = -9 - (x0 + this.L) * unroll; a[i] = 0; a[i + 1] = y0 * (0.25 + 0.75 * unroll) - 1.5 - u * 0.8; a[i + 2] = xx; const wv = Math.sin(u * 9 - s * 11) * (0.35 + u * 1.1) + Math.sin(u * 23 - s * 19) * 0.12 * u; a[i] = wv; }
    pos.needsUpdate = true; this.geo.computeVertexNormals();
    this.cloth.visible = unroll > 0.01;
    const rp = this.rope.geometry.attributes.position! as THREE.BufferAttribute; rp.setXYZ(0, 0, 0, -1.2); rp.setXYZ(1, 0, -1.3, -9); rp.needsUpdate = true;
    this.drawFabric(s);
  }
}
