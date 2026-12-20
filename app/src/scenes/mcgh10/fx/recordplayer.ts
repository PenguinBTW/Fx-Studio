// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The record player's moving parts (scene-only): a glossy vinyl with real grooves and an orange label on a chrome platter, the
// tone arm that swings in and drops on the needle beat, a soft groove sheen that rotates, and the orange sleeve leaning on the wall.
// Room scale: the record is 0.45 blocks in radius. Pure in song time.
import * as THREE from 'three';
import type { V3 } from '../../../engine/voxel/core/math';
import { smooth, clamp } from '../../../engine/voxel/core/math';

export class RecordPlayer {
  group = new THREE.Group(); private disc: THREE.Mesh; private arm = new THREE.Group(); private armPivot = new THREE.Group(); private sheen: THREE.Mesh;
  constructor(at: V3, private R = 0.45) {
    // grooves: fine rings on a canvas, slightly varying tone so the light rakes across them
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d')!;
    c.fillStyle = '#0c0b0f'; c.fillRect(0, 0, 1024, 1024);
    for (let r = 150; r < 508; r += 1.3) { const v = 22 + ((r * 7) % 11) * 2.4; c.strokeStyle = `rgb(${v},${v - 2},${v + 4})`; c.lineWidth = 0.7; c.beginPath(); c.arc(512, 512, r, 0, Math.PI * 2); c.stroke(); }
    for (const r of [262, 352, 430]) { c.strokeStyle = '#050407'; c.lineWidth = 3; c.beginPath(); c.arc(512, 512, r, 0, Math.PI * 2); c.stroke(); }
    // the label: warm orange with a hand-lettered title ring (no artwork)
    const g = c.createRadialGradient(512, 512, 10, 512, 512, 150); g.addColorStop(0, '#ffb24a'); g.addColorStop(1, '#f07a28'); c.fillStyle = g; c.beginPath(); c.arc(512, 512, 148, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff4e0'; c.font = 'italic bold 46px Georgia'; c.textAlign = 'center'; c.fillText('golden hour', 512, 470); c.font = '28px Georgia'; c.fillText('side A  ·  33⅓', 512, 600);
    c.fillStyle = '#1a1410'; c.beginPath(); c.arc(512, 512, 9, 0, Math.PI * 2); c.fill();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
    const top = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.5, sheenColor: new THREE.Color(0.5, 0.45, 0.6) });
    const side = new THREE.MeshStandardMaterial({ color: 0x0a090c, roughness: 0.4 });
    this.disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.012, 96), [side, top, side]);
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.03, 96), new THREE.MeshPhysicalMaterial({ color: 0xc8ccd2, metalness: 1, roughness: 0.25 }));
    platter.position.y = -0.02;
    // rotating anisotropic sheen (two soft light wedges across the grooves)
    const sc = document.createElement('canvas'); sc.width = sc.height = 256; { const q = sc.getContext('2d')!, gg = q.createConicGradient(0, 128, 128); gg.addColorStop(0, 'rgba(255,240,220,0.0)'); gg.addColorStop(0.05, 'rgba(255,240,220,0.55)'); gg.addColorStop(0.12, 'rgba(255,240,220,0.0)'); gg.addColorStop(0.5, 'rgba(255,240,220,0.0)'); gg.addColorStop(0.55, 'rgba(255,240,220,0.4)'); gg.addColorStop(0.62, 'rgba(255,240,220,0.0)'); gg.addColorStop(1, 'rgba(255,240,220,0)'); q.fillStyle = gg; q.beginPath(); q.arc(128, 128, 127, 0, Math.PI * 2); q.arc(128, 128, 40, 0, Math.PI * 2, true); q.fill(); }
    const st = new THREE.CanvasTexture(sc);
    this.sheen = new THREE.Mesh(new THREE.CircleGeometry(R * 0.99, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: st, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 }));
    this.sheen.position.y = 0.008;
    // tone arm: pivot post (back right), chrome S-arm, headshell with a glowing stylus tip
    const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe4e8ee, metalness: 1, roughness: 0.18 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.12, 24), chrome); post.position.set(0, 0.04, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, R * 1.25, 12), chrome); bar.rotation.x = Math.PI / 2; bar.position.set(0, 0.1, R * 0.62);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.09), new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.35 })); head.position.set(0, 0.09, R * 1.25);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2) })); tip.position.set(0, 0.075, R * 1.27);
    const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 16), chrome); cw.rotation.x = Math.PI / 2; cw.position.set(0, 0.1, -0.07);
    this.arm.add(bar, head, tip, cw); this.armPivot.add(post, this.arm); this.armPivot.position.set(R * 1.15, 0, -R * 0.75);
    this.group.add(platter, this.disc, this.sheen, this.armPivot); this.group.position.set(...at);
  }
  /** spin at 33 rpm; the arm swings in (needle - 0.6) and drops onto the groove on `needle` */
  update(s: number, needle: number) {
    const a = -s * 3.46; this.disc.rotation.y = a; this.sheen.rotation.y = 0;
    const swing = smooth(needle - 0.6, needle - 0.12, s), drop = smooth(needle - 0.12, needle, s);
    this.armPivot.rotation.y = 0.05 - swing * 0.62; this.arm.rotation.x = -(1 - drop) * 0.13; this.arm.position.y = (1 - drop) * 0.04;
    void clamp;
  }
  /** the stylus tip in world space (for the macro camera + the light ring) */
  needleTip(s: number, needle: number): V3 { this.update(s, needle); this.group.updateMatrixWorld(true); const v = new THREE.Vector3(0, 0.075, this.R * 1.27).applyMatrix4(this.arm.matrixWorld); return [v.x, v.y, v.z]; }
}
