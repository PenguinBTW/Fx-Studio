// Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
// The car stereo + the "Blonde" cassette (scene-only, car-local space; parent = the car group, unscaled). A glossy black tape deck in
// the dashboard: smoky window (a live window into the giant cassette interior, see fx/window.ts), an amber pixel LED strip, chrome
// knobs. Juno brings a cassette up (label hand-written "Blonde"), holds it toward the camera, slides it in with a click; the LED
// spells BLONDE, the tiny reels behind the window start to spin, pixel music notes rise and a pixel speech bubble says
// "listening to". Everything is pure in song time.
import * as THREE from 'three';
import type { V3 } from '../../../engine/voxel/core/math';
import { clamp, smooth, easeOutBack, lerp } from '../../../engine/voxel/core/math';

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctex = (c: HTMLCanvasElement, nearest = false) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (nearest) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; } return t; };
/** a 5x7 pixel font for the LED + bubble (uppercase + lowercase via uppercase shapes) */
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'], I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'], O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
function pixelText(c: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, col: string, n = text.length) {
  c.fillStyle = col; let cx = x;
  for (const ch of text.toUpperCase().slice(0, n)) { const g = FONT[ch] ?? FONT[' ']!; g.forEach((row, ry) => [...row].forEach((b, rx) => { if (b === '1') c.fillRect(cx + rx * px, y + ry * px, px - 1, px - 1); })); cx += px * 6; }
  return cx - x;
}

export class Stereo {
  group = new THREE.Group(); cassette = new THREE.Group(); windowPlane: THREE.Mesh;
  private led: HTMLCanvasElement; private ledTex: THREE.CanvasTexture; private lastLed = -1; private reels: THREE.Mesh[] = [];
  private bubble: THREE.Sprite; private notes: THREE.Sprite[] = [];
  constructor(face: V3, private t: { bubble: number; blonde: number; insert: number }) {
    // the deck: glossy black panel with a bevelled frame, flush on the dashboard face (faces -z toward the seats)
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.03), new THREE.MeshPhysicalMaterial({ color: 0x0a0a0c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }));
    panel.position.set(face[0], face[1], face[2] - 0.012); this.group.add(panel);
    // smoky window (left half) = live view into the cassette interior; its material is set by the stage (window RT)
    this.windowPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), new THREE.MeshBasicMaterial({ color: 0x222222 })); this.windowPlane.rotation.y = Math.PI; this.windowPlane.position.set(face[0] + 0.11, face[1] + 0.01, face[2] - 0.03); this.group.add(this.windowPlane);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.012), new THREE.MeshPhysicalMaterial({ color: 0xd8dde4, metalness: 1, roughness: 0.2 })); rim.position.set(face[0] + 0.11, face[1] + 0.01, face[2] - 0.022); this.group.add(rim);
    // LED strip (right half)
    this.led = canvas(192, 40); this.ledTex = ctex(this.led, true);
    const ledM = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.042), new THREE.MeshBasicMaterial({ map: this.ledTex, color: new THREE.Color(1.6, 1.3, 0.9) })); ledM.rotation.y = Math.PI; ledM.position.set(face[0] - 0.14, face[1] + 0.045, face[2] - 0.031); this.group.add(ledM);
    for (const dx of [-0.06, -0.21]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 20), new THREE.MeshPhysicalMaterial({ color: 0xe4e8ee, metalness: 1, roughness: 0.25 })); k.rotation.x = Math.PI / 2; k.position.set(face[0] + dx, face[1] - 0.05, face[2] - 0.04); this.group.add(k); }
    // the cassette: smoky shell, orange label with "Blonde" in marker, two reel windows with white hubs
    const lab = canvas(256, 160), lc = lab.getContext('2d')!; lc.fillStyle = '#f4f0e6'; lc.fillRect(0, 0, 256, 160); lc.fillStyle = '#ff8a2a'; lc.fillRect(0, 0, 256, 34); lc.fillRect(0, 126, 256, 34);
    lc.fillStyle = '#1e2236'; lc.font = 'bold 54px "Segoe Script", "Ink Free", cursive'; lc.textAlign = 'center'; lc.fillText('Blonde', 128, 98); lc.strokeStyle = '#1e2236'; lc.lineWidth = 3; lc.beginPath(); lc.moveTo(50, 110); lc.quadraticCurveTo(128, 124, 206, 106); lc.stroke();
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.26, 0.05), new THREE.MeshPhysicalMaterial({ color: 0x3a3236, roughness: 0.3, transmission: 0.35, thickness: 0.05, clearcoat: 1 })); this.cassette.add(shell);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), new THREE.MeshStandardMaterial({ map: ctex(lab), roughness: 0.7 })); label.position.set(0, 0.02, 0.026); this.cassette.add(label);
    for (const dx of [-0.075, 0.075]) { const r = new THREE.Mesh(new THREE.CircleGeometry(0.028, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); r.position.set(dx, 0.0, 0.027); this.cassette.add(r); this.reels.push(r); }
    this.group.add(this.cassette);
    // pixel speech bubble "listening to" + pixel music notes
    const bc = canvas(160, 64), b = bc.getContext('2d')!; b.fillStyle = '#ffffff'; b.fillRect(6, 4, 148, 42); b.fillRect(2, 8, 156, 34); b.fillRect(30, 46, 10, 6); b.fillRect(24, 52, 8, 6); b.fillStyle = '#1e2236'; b.fillRect(6, 2, 148, 2); b.fillRect(6, 46, 148, 2); b.fillRect(0, 8, 2, 34); b.fillRect(158, 8, 2, 34); pixelText(b, 'LISTENING TO', 10, 15, 2, '#1e2236');
    this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex(bc, true), transparent: true, depthTest: false })); this.bubble.renderOrder = 10; this.group.add(this.bubble);
    const nc = canvas(32, 32), n = nc.getContext('2d')!; n.fillStyle = '#ffd166'; [[10, 4, 14, 4], [20, 4, 4, 18], [10, 4, 4, 18], [4, 18, 10, 8], [14, 18, 10, 8]].forEach(([x, y, w, h]) => n.fillRect(x!, y!, w!, h!));
    const nt = ctex(nc, true); for (let k = 0; k < 6; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: nt, transparent: true, color: new THREE.Color(1.6, 1.3, 0.9) })); s.scale.setScalar(0.07); this.group.add(s); this.notes.push(s); }
    this.face = face;
  }
  private face: V3;
  /** cassette path: from Juno's hand (right of the dash) up toward the camera, then into the slot on `insert` */
  update(s: number) {
    const { bubble, blonde, insert } = this.t, F = this.face;
    const show = smooth(20.42, 20.62, s), into = smooth(insert - 0.22, insert, s);
    const held: V3 = [F[0] - 0.05, F[1] + 0.18, F[2] - 0.38], slot: V3 = [F[0] + 0.11, F[1] + 0.01, F[2] - 0.035], start: V3 = [F[0] - 0.55, F[1] + 0.15, F[2] - 0.6];
    const p = into > 0 ? [lerp(held[0], slot[0], into), lerp(held[1], slot[1], into), lerp(held[2], slot[2], into)] : [lerp(start[0], held[0], show), lerp(start[1], held[1], show), lerp(start[2], held[2], show)];
    this.cassette.position.set(p[0]!, p[1]!, p[2]!); this.cassette.rotation.set(-0.35 * (1 - into), Math.PI + 0.25 * (1 - show), 0.12 * (1 - into)); this.cassette.scale.setScalar(Math.max(0.001, show) * (1 - smooth(insert, insert + 0.05, s) * 0.9));
    this.cassette.visible = s > 20.42 && s < insert + 0.06;
    for (const r of this.reels) r.rotation.z = -s * 6;
    // LED: "BLONDE" types on after the click, else a slow "88:88" idle dash
    const key = Math.round(s * 30); if (key !== this.lastLed) { this.lastLed = key; const c = this.led.getContext('2d')!; c.fillStyle = '#1a0c04'; c.fillRect(0, 0, 192, 40); const n = s < blonde ? 0 : Math.min(6, Math.floor((s - blonde) / 0.04) + 1); if (n > 0) pixelText(c, 'BLONDE', 8, 6, 4, '#ffb040', n); else { c.fillStyle = 'rgba(255,170,60,0.35)'; c.fillRect(8, 18, 170, 4); } c.fillStyle = 'rgba(0,0,0,0.004)'; c.fillRect(0, 0, 1, 1); this.ledTex.needsUpdate = true; }
    // bubble pops on "listening" (bounce), notes float up after the click
    const bk = easeOutBack(clamp((s - bubble) / 0.22), 2.2) * (1 - smooth(21.4, 21.55, s)); this.bubble.visible = bk > 0.01; this.bubble.position.set(F[0] - 0.02, F[1] + 0.32 + bk * 0.04, F[2] - 0.1); this.bubble.scale.set(0.42 * bk, 0.168 * bk, 1);
    this.notes.forEach((m, k) => { const u = (s - insert - 0.05 - k * 0.09) / 0.8; m.visible = u > 0 && u < 1; if (!m.visible) return; m.position.set(F[0] - 0.1 + Math.sin(u * 6 + k) * 0.08 + (k % 2 ? 0.12 : -0.12), F[1] + 0.12 + u * 0.5, F[2] - 0.08 - u * 0.15); (m.material as THREE.SpriteMaterial).opacity = 1 - u; });
  }
}
